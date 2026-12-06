"""Train the CaneGuard AI EfficientNet-B0 classifier.

Dataset layout (created by scripts/download_dataset.py):
    data/raw/sugarcane-leaf/{train,val,test}/{class}/*.jpg

The official 5-class public dataset already provides train/validation/test
splits. The script fine-tunes an ImageNet-pretrained EfficientNet-B0, selects
the best checkpoint by validation macro-F1, evaluates once on the held-out test
split, and writes real metrics to models/metadata.json.

Usage:
    python scripts/train.py --epochs 18 --batch-size 32
"""

from __future__ import annotations

import argparse
import json
import math
import random
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, models, transforms

BACKEND_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BACKEND_DIR / "data" / "raw" / "sugarcane-leaf"
MODELS_DIR = BACKEND_DIR / "models"
CHECKPOINT_PATH = MODELS_DIR / "caneguard.pt"
METADATA_PATH = MODELS_DIR / "metadata.json"
METRICS_PATH = MODELS_DIR / "metrics.json"
CURVE_PATH = MODELS_DIR / "training_curve.json"

CLASS_NAMES = ["Healthy", "Mosaic", "RedRot", "Rust", "Yellow"]
IMAGE_SIZE = 224


@dataclass
class TrainConfig:
    architecture: str = "EfficientNet-B0"
    epochs: int = 18
    batch_size: int = 32
    learning_rate: float = 3e-4
    weight_decay: float = 1e-4
    label_smoothing: float = 0.1
    freeze_epochs: int = 2
    seed: int = 42
    image_size: int = IMAGE_SIZE


def seed_everything(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)


def build_transforms(image_size: int):
    normalize = transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    train_tf = transforms.Compose(
        [
            transforms.RandomResizedCrop(image_size, scale=(0.65, 1.0), ratio=(0.85, 1.15)),
            transforms.RandomHorizontalFlip(),
            transforms.RandomRotation(18),
            transforms.ColorJitter(brightness=0.25, contrast=0.25, saturation=0.2, hue=0.03),
            transforms.ToTensor(),
            normalize,
            transforms.RandomErasing(p=0.2, scale=(0.02, 0.12)),
        ]
    )
    eval_tf = transforms.Compose(
        [
            transforms.Resize(int(image_size * 1.15)),
            transforms.CenterCrop(image_size),
            transforms.ToTensor(),
            normalize,
        ]
    )
    return train_tf, eval_tf


def build_loaders(config: TrainConfig, workers: int):
    train_tf, eval_tf = build_transforms(config.image_size)
    paths = {split: DATA_DIR / split for split in ("train", "val", "test")}
    for split, path in paths.items():
        if not path.is_dir():
            raise SystemExit(f"Missing dataset split '{split}': {path}\nRun scripts/download_dataset.py first.")

    train_ds = datasets.ImageFolder(paths["train"], transform=train_tf)
    val_ds = datasets.ImageFolder(paths["val"], transform=eval_tf)
    test_ds = datasets.ImageFolder(paths["test"], transform=eval_tf)

    expected = [name.lower() for name in CLASS_NAMES]
    for split_name, dataset in (("train", train_ds), ("val", val_ds), ("test", test_ds)):
        if dataset.classes != expected:
            raise SystemExit(
                f"Unexpected {split_name} classes {dataset.classes}; expected {expected}. "
                "Class-folder order decides the label index, so all splits must match."
            )

    pin = torch.cuda.is_available()
    common = dict(
        num_workers=workers,
        pin_memory=pin,
        persistent_workers=workers > 0,
    )
    train_loader = DataLoader(train_ds, batch_size=config.batch_size, shuffle=True, drop_last=True, **common)
    val_loader = DataLoader(val_ds, batch_size=config.batch_size, shuffle=False, **common)
    test_loader = DataLoader(test_ds, batch_size=config.batch_size, shuffle=False, **common)
    return train_loader, val_loader, test_loader, train_ds, val_ds, test_ds


def build_model(num_classes: int, pretrained: bool = True) -> nn.Module:
    weights = models.EfficientNet_B0_Weights.DEFAULT if pretrained else None
    model = models.efficientnet_b0(weights=weights)
    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Linear(in_features, num_classes)
    return model


def set_backbone_frozen(model: nn.Module, frozen: bool) -> None:
    for parameter in model.features.parameters():
        parameter.requires_grad = not frozen


@torch.no_grad()
def evaluate(model: nn.Module, loader: DataLoader, criterion: nn.Module, device: torch.device):
    model.eval()
    loss_sum = 0.0
    total = 0
    all_true: list[int] = []
    all_pred: list[int] = []

    for images, targets in loader:
        images = images.to(device, non_blocking=True)
        targets = targets.to(device, non_blocking=True)
        with torch.amp.autocast(device_type=device.type, enabled=device.type == "cuda"):
            logits = model(images)
            loss = criterion(logits, targets)
        loss_sum += loss.item() * targets.size(0)
        predictions = logits.argmax(dim=1)
        all_true.extend(targets.cpu().tolist())
        all_pred.extend(predictions.cpu().tolist())
        total += targets.size(0)

    return loss_sum / max(total, 1), compute_metrics(all_true, all_pred, len(CLASS_NAMES))


def compute_metrics(y_true: list[int], y_pred: list[int], num_classes: int) -> dict:
    y_true_arr = np.asarray(y_true, dtype=np.int64)
    y_pred_arr = np.asarray(y_pred, dtype=np.int64)
    cm = np.zeros((num_classes, num_classes), dtype=np.int64)
    for truth, pred in zip(y_true_arr, y_pred_arr):
        cm[truth, pred] += 1

    per_class = []
    precisions, recalls, f1s = [], [], []
    for index, name in enumerate(CLASS_NAMES):
        tp = int(cm[index, index])
        fp = int(cm[:, index].sum() - tp)
        fn = int(cm[index, :].sum() - tp)
        support = int(cm[index, :].sum())
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        precisions.append(precision)
        recalls.append(recall)
        f1s.append(f1)
        per_class.append(
            {
                "class": name,
                "precision": round(precision, 4),
                "recall": round(recall, 4),
                "f1": round(f1, 4),
                "support": support,
            }
        )

    accuracy = float((y_true_arr == y_pred_arr).mean()) if len(y_true_arr) else 0.0
    macro_precision = float(np.mean(precisions))
    macro_recall = float(np.mean(recalls))
    macro_f1 = float(np.mean(f1s))
    weights = cm.sum(axis=1)
    weighted_f1 = float((np.asarray(f1s) * weights).sum() / max(int(weights.sum()), 1))

    return {
        "accuracy": round(accuracy, 4),
        "precision": round(macro_precision, 4),
        "recall": round(macro_recall, 4),
        "f1": round(macro_f1, 4),
        "weighted_f1": round(weighted_f1, 4),
        "support": int(len(y_true_arr)),
        "per_class": per_class,
        "confusion_matrix": cm.tolist(),
        "class_order": CLASS_NAMES,
    }


def train(config: TrainConfig, workers: int, pretrained: bool) -> dict:
    seed_everything(config.seed)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if device.type == "cuda":
        print(f"Device: {torch.cuda.get_device_name(0)}")
    else:
        print("Device: CPU (CUDA is unavailable)")

    train_loader, val_loader, test_loader, train_ds, val_ds, test_ds = build_loaders(config, workers)
    print(f"Images: train={len(train_ds)} val={len(val_ds)} test={len(test_ds)}")
    print(f"Classes: {train_ds.classes}")

    model = build_model(len(CLASS_NAMES), pretrained=pretrained).to(device)
    criterion = nn.CrossEntropyLoss(label_smoothing=config.label_smoothing)

    def make_optimizer(lr: float):
        return torch.optim.AdamW(
            [p for p in model.parameters() if p.requires_grad],
            lr=lr,
            weight_decay=config.weight_decay,
        )

    set_backbone_frozen(model, True)
    optimizer = make_optimizer(config.learning_rate)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=config.epochs, eta_min=config.learning_rate * 0.01)
    scaler = torch.amp.GradScaler("cuda", enabled=device.type == "cuda")

    history = []
    best = {"f1": -1.0, "epoch": 0, "val": None}
    started = time.time()

    for epoch in range(1, config.epochs + 1):
        if epoch == config.freeze_epochs + 1 and config.freeze_epochs > 0:
            print("Unfreezing backbone for fine-tuning...")
            set_backbone_frozen(model, False)
            optimizer = make_optimizer(config.learning_rate * 0.35)
            scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
                optimizer,
                T_max=config.epochs - config.freeze_epochs,
                eta_min=config.learning_rate * 0.005,
            )

        model.train()
        running_loss = 0.0
        seen = 0
        correct = 0
        for images, targets in train_loader:
            images = images.to(device, non_blocking=True)
            targets = targets.to(device, non_blocking=True)
            optimizer.zero_grad(set_to_none=True)
            with torch.amp.autocast(device_type=device.type, enabled=device.type == "cuda"):
                logits = model(images)
                loss = criterion(logits, targets)
            scaler.scale(loss).backward()
            if scaler.is_enabled():
                scaler.unscale_(optimizer)
            torch.nn.utils.clip_grad_norm_(model.parameters(), 5.0)
            scaler.step(optimizer)
            scaler.update()

            running_loss += loss.item() * targets.size(0)
            seen += targets.size(0)
            correct += int((logits.argmax(dim=1) == targets).sum().item())

        scheduler.step()
        train_loss = running_loss / max(seen, 1)
        train_acc = correct / max(seen, 1)
        val_loss, val_metrics = evaluate(model, val_loader, criterion, device)

        row = {
            "epoch": epoch,
            "train_loss": round(train_loss, 4),
            "train_accuracy": round(train_acc, 4),
            "val_loss": round(val_loss, 4),
            "val_accuracy": val_metrics["accuracy"],
            "val_f1": val_metrics["f1"],
            "lr": optimizer.param_groups[0]["lr"],
        }
        history.append(row)
        stamp = time.strftime("%H:%M:%S")
        print(
            f"[{stamp}] epoch {epoch:02d}/{config.epochs} "
            f"train_loss={train_loss:.4f} train_acc={train_acc:.4f} "
            f"val_loss={val_loss:.4f} val_acc={val_metrics['accuracy']:.4f} val_f1={val_metrics['f1']:.4f}"
        )

        if val_metrics["f1"] > best["f1"]:
            best = {"f1": val_metrics["f1"], "epoch": epoch, "val": val_metrics}
            torch.save(
                {
                    "state_dict": {key: value.detach().cpu() for key, value in model.state_dict().items()},
                    "class_names": CLASS_NAMES,
                    "image_size": config.image_size,
                    "architecture": "EfficientNet-B0",
                    "epoch": epoch,
                    "val_f1": val_metrics["f1"],
                },
                CHECKPOINT_PATH,
            )
            print(f"  saved new best checkpoint (val macro-F1={val_metrics['f1']:.4f})")

    elapsed = time.time() - started
    # Restore the best checkpoint and evaluate both splits once.
    checkpoint = torch.load(CHECKPOINT_PATH, map_location=device)
    model.load_state_dict(checkpoint["state_dict"])
    val_loss, val_metrics = evaluate(model, val_loader, criterion, device)
    test_loss, test_metrics = evaluate(model, test_loader, criterion, device)

    print(f"\nBest epoch {best['epoch']} | val macro-F1 {val_metrics['f1']:.4f}")
    print(f"Held-out test accuracy {test_metrics['accuracy']:.4f} | macro-F1 {test_metrics['f1']:.4f}")
    for row in test_metrics["per_class"]:
        print(f"  {row['class']:<8} precision={row['precision']:.3f} recall={row['recall']:.3f} f1={row['f1']:.3f} n={row['support']}")

    metadata = {
        "name": "CaneGuard AI",
        "version": "1.0.0",
        "architecture": config.architecture,
        "image_size": config.image_size,
        "class_names": CLASS_NAMES,
        "checkpoint": CHECKPOINT_PATH.name,
        "dataset": {
            "name": "YaswanthReddy23/Sugarcane_leaf",
            "source": "https://huggingface.co/datasets/YaswanthReddy23/Sugarcane_leaf",
            "license": "Not stated on dataset card; local research/demo use",
            "train": len(train_ds),
            "val": len(val_ds),
            "test": len(test_ds),
            "dataset_size": len(train_ds) + len(val_ds) + len(test_ds),
            "classes": CLASS_NAMES,
        },
        "training": {**asdict(config), "device": str(device), "duration_seconds": round(elapsed, 1)},
        "metrics": {
            "accuracy": test_metrics["accuracy"],
            "precision": test_metrics["precision"],
            "recall": test_metrics["recall"],
            "f1": test_metrics["f1"],
            "weighted_f1": test_metrics["weighted_f1"],
            "test": test_metrics,
            "validation": val_metrics,
            "best_epoch": best["epoch"],
            "val_loss": round(val_loss, 4),
            "test_loss": round(test_loss, 4),
        },
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }

    METADATA_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    METRICS_PATH.write_text(json.dumps({"history": history, **{k: metadata["metrics"][k] for k in ("accuracy", "precision", "recall", "f1", "weighted_f1")}}, indent=2), encoding="utf-8")
    CURVE_PATH.write_text(json.dumps(history, indent=2), encoding="utf-8")
    print(f"\nSaved: {CHECKPOINT_PATH}\nSaved: {METADATA_PATH}")
    return metadata


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epochs", type=int, default=18)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=3e-4)
    parser.add_argument("--image-size", type=int, default=IMAGE_SIZE)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--freeze-epochs", type=int, default=2)
    parser.add_argument("--no-pretrained", action="store_true")
    args = parser.parse_args()

    if args.workers < 0:
        raise SystemExit("--workers must be zero or greater")
    config = TrainConfig(
        epochs=args.epochs,
        batch_size=args.batch_size,
        learning_rate=args.lr,
        image_size=args.image_size,
        freeze_epochs=args.freeze_epochs,
    )
    train(config, workers=args.workers, pretrained=not args.no_pretrained)


if __name__ == "__main__":
    main()
