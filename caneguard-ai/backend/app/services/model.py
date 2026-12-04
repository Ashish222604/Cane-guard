"""Model loading and Grad-CAM generation."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import cv2
import numpy as np
import torch
from PIL import Image
from torchvision import models, transforms

from ..config import CHECKPOINT_PATH, METADATA_PATH, MODEL_VERSION
from .disease_data import disease_id_for_class

DEFAULT_CLASSES = ["Healthy", "Mosaic", "RedRot", "Rust", "Yellow"]
IMAGE_SIZE = 224


@dataclass
class LoadedModel:
    model: torch.nn.Module
    device: torch.device
    class_names: list[str]
    version: str
    architecture: str
    image_size: int
    checkpoint_path: Path | None
    metadata: dict[str, Any]


def build_model(num_classes: int) -> torch.nn.Module:
    try:
        weights = models.EfficientNet_B0_Weights.DEFAULT
        model = models.efficientnet_b0(weights=weights)
    except Exception:
        model = models.efficientnet_b0(weights=None)
    in_features = model.classifier[1].in_features
    model.classifier[1] = torch.nn.Linear(in_features, num_classes)
    return model


def _load_metadata() -> dict[str, Any]:
    if METADATA_PATH.exists():
        try:
            return json.loads(METADATA_PATH.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def load_runtime_model() -> LoadedModel:
    metadata = _load_metadata()
    class_names = metadata.get("class_names") or DEFAULT_CLASSES
    image_size = int(metadata.get("image_size") or IMAGE_SIZE)
    architecture = metadata.get("architecture") or "EfficientNet-B0"
    version = metadata.get("version") or MODEL_VERSION

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = build_model(len(class_names))

    checkpoint = CHECKPOINT_PATH if CHECKPOINT_PATH.exists() else None
    if checkpoint:
        payload = torch.load(checkpoint, map_location=device)
        state = payload.get("state_dict", payload)
        model.load_state_dict(state, strict=False)
        metadata.setdefault("checkpoint", checkpoint.name)

    model.to(device)
    model.eval()
    return LoadedModel(
        model=model,
        device=device,
        class_names=list(class_names),
        version=str(version),
        architecture=architecture,
        image_size=image_size,
        checkpoint_path=checkpoint,
        metadata=metadata,
    )


def preprocess_image(image: Image.Image, image_size: int) -> torch.Tensor:
    transform = transforms.Compose(
        [
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ]
    )
    return transform(image.convert("RGB")).unsqueeze(0)


class GradCAM:
    def __init__(self, model: torch.nn.Module):
        self.model = model
        self.activations: torch.Tensor | None = None
        self.gradients: torch.Tensor | None = None
        target = self._find_target_layer(model)
        self.handles = [
            target.register_forward_hook(self._forward_hook),
            target.register_full_backward_hook(self._backward_hook),
        ]

    @staticmethod
    def _find_target_layer(model: torch.nn.Module) -> torch.nn.Module:
        if hasattr(model, "features"):
            features = model.features
            # EfficientNet: last block
            if hasattr(features, "__getitem__"):
                return features[-1]
        # Fallback: last Conv2d
        last_conv = None
        for module in model.modules():
            if isinstance(module, torch.nn.Conv2d):
                last_conv = module
        if last_conv is None:
            raise RuntimeError("No convolutional layer found for Grad-CAM.")
        return last_conv

    def _forward_hook(self, _module, _inp, output):
        self.activations = output.detach()

    def _backward_hook(self, _module, _grad_in, grad_out):
        self.gradients = grad_out[0].detach()

    def close(self) -> None:
        for handle in self.handles:
            handle.remove()

    def __call__(self, input_tensor: torch.Tensor, class_index: int) -> tuple[np.ndarray, list[float]]:
        self.model.zero_grad(set_to_none=True)
        input_tensor = input_tensor.requires_grad_(True)
        scores = self.model(input_tensor)
        probabilities = torch.softmax(scores, dim=1)[0]
        score = scores[:, class_index]
        score.backward(retain_graph=False)

        if self.activations is None or self.gradients is None:
            raise RuntimeError("Grad-CAM hooks did not capture activations.")

        weights = self.gradients.mean(dim=(2, 3), keepdim=True)
        cam = (weights * self.activations).sum(dim=1).squeeze(0)
        cam = torch.relu(cam)
        cam = cam - cam.min()
        if cam.max() > 0:
            cam = cam / cam.max()
        return cam.cpu().numpy(), probabilities.detach().cpu().tolist()


def make_heatmap_overlay(
    image: Image.Image, cam: np.ndarray, *, alpha: float = 0.45
) -> tuple[Image.Image, float]:
    rgb = np.array(image.convert("RGB"))
    heat = cv2.resize(cam, (rgb.shape[1], rgb.shape[0]))
    heat_uint8 = np.uint8(255 * np.clip(heat, 0, 1))
    heat_color = cv2.applyColorMap(heat_uint8, cv2.COLORMAP_JET)
    heat_color = cv2.cvtColor(heat_color, cv2.COLOR_BGR2RGB)
    overlay = np.clip((1 - alpha) * rgb + alpha * heat_color, 0, 255).astype(np.uint8)

    # Estimate affected area as the proportion of strong activations.
    threshold = float(np.quantile(heat, 0.75))
    active = heat >= max(0.35, threshold)
    area_ratio = float(active.mean() * 100.0)
    return Image.fromarray(overlay), area_ratio


def severity_from(area_ratio: float, confidence_pct: float, status: str) -> str:
    if status != "diseased":
        return "None"
    if area_ratio >= 35 or (confidence_pct >= 90 and area_ratio >= 20):
        return "High"
    if area_ratio >= 12 or confidence_pct >= 75:
        return "Medium"
    return "Low"
