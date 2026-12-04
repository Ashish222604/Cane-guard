"""Prediction pipeline: quality check, model inference, Grad-CAM, persistence."""

from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile
from PIL import Image, ImageOps
from sqlalchemy.orm import Session

from ..config import (
    ALLOWED_CONTENT_TYPES,
    ALLOWED_EXTENSIONS,
    HEATMAPS_DIR,
    MAX_UPLOAD_MB,
    MODEL_VERSION,
    UPLOADS_DIR,
)
from ..models import Scan, utcnow
from .disease_data import disease_id_for_class, get_disease
from .image_quality import assess_image_quality
from .model import GradCAM, LoadedModel, make_heatmap_overlay, preprocess_image, severity_from


class PredictionError(ValueError):
    pass


def _validate_upload(file: UploadFile, content: bytes) -> None:
    suffix = Path(file.filename or "upload.jpg").suffix.lower()
    if suffix and suffix not in ALLOWED_EXTENSIONS:
        raise PredictionError("Only JPG, PNG, and WebP images are supported.")
    if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        # Some clients omit/alter content-type; extension/bytes are the real check.
        if suffix not in ALLOWED_EXTENSIONS:
            raise PredictionError("Only JPG, PNG, and WebP images are supported.")
    if not content:
        raise PredictionError("The uploaded file is empty.")
    if len(content) > MAX_UPLOAD_MB * 1024 * 1024:
        raise PredictionError(f"Image is larger than {MAX_UPLOAD_MB} MB.")


def _open_image(content: bytes) -> Image.Image:
    try:
        image = Image.open(BytesIO(content))
        image = ImageOps.exif_transpose(image)
        return image.convert("RGB")
    except Exception as exc:
        raise PredictionError("The uploaded file could not be read as an image.") from exc


def _save_upload(image: Image.Image, scan_id: str) -> str:
    name = f"{scan_id}.jpg"
    path = UPLOADS_DIR / name
    image.save(path, format="JPEG", quality=92, optimize=True)
    return f"/static/uploads/{name}"


def _save_heatmap(image: Image.Image, scan_id: str) -> str:
    name = f"{scan_id}.jpg"
    path = HEATMAPS_DIR / name
    image.save(path, format="JPEG", quality=90, optimize=True)
    return f"/static/heatmaps/{name}"


def _status_for(disease_id: str, confidence_pct: float) -> str:
    if disease_id == "healthy-leaf":
        return "healthy" if confidence_pct >= 55 else "uncertain"
    return "diseased" if confidence_pct >= 55 else "uncertain"


def _normalize_predictions(probabilities: list[float], class_names: list[str]) -> list[dict]:
    rows = []
    for index, score in enumerate(probabilities):
        label = class_names[index] if index < len(class_names) else f"class-{index}"
        disease = get_disease(disease_id_for_class(label))
        confidence = round(float(score) * 100, 2)
        rows.append(
            {
                "disease_id": disease["id"] if disease else disease_id_for_class(label),
                "disease_name": disease["name"] if disease else label,
                "label": label,
                "confidence": confidence,
            }
        )
    rows.sort(key=lambda item: item["confidence"], reverse=True)
    return rows


def predict_image(
    *,
    file: UploadFile,
    content: bytes,
    runtime: LoadedModel,
    db: Session,
    context: dict | None = None,
) -> dict:
    context = context or {}
    _validate_upload(file, content)

    quality = assess_image_quality(content)
    if not quality["ok"]:
        raise PredictionError(quality["message"])

    image = _open_image(content)
    scan_id = uuid4().hex[:16]
    started = time.perf_counter()

    input_tensor = preprocess_image(image, runtime.image_size).to(runtime.device)
    cam_engine = GradCAM(runtime.model)
    try:
        cam, probabilities = cam_engine(input_tensor, class_index=0)
        # pick top class after forward pass by running softmax on returned probs
        top_index = max(range(len(probabilities)), key=lambda i: probabilities[i])
        # recompute cam for actual top class
        runtime.model.zero_grad(set_to_none=True)
        input_tensor = preprocess_image(image, runtime.image_size).to(runtime.device)
        cam, probabilities = cam_engine(input_tensor, top_index)
    finally:
        cam_engine.close()

    predictions = _normalize_predictions(probabilities, runtime.class_names)
    top = predictions[0]
    disease = get_disease(top["disease_id"]) or {}
    confidence = float(top["confidence"])
    status = _status_for(top["disease_id"], confidence)

    overlay, area_ratio = make_heatmap_overlay(image, cam)
    severity = severity_from(area_ratio, confidence, status)

    image_path = _save_upload(image, scan_id)
    heatmap_path = _save_heatmap(overlay, scan_id)

    now = utcnow()
    latency_ms = (time.perf_counter() - started) * 1000

    result = {
        "scan_id": scan_id,
        "id": scan_id,
        "disease_id": disease.get("id", top["disease_id"]),
        "disease_name": disease.get("name", top["disease_name"]),
        "status": status,
        "severity": severity,
        "confidence": confidence,
        "area_ratio": round(area_ratio, 2),
        "image_url": image_path,
        "heatmap_url": heatmap_path,
        "image_path": image_path,
        "heatmap_path": heatmap_path,
        "predictions": predictions[:3],
        "top_predictions": predictions[:3],
        "symptoms": disease.get("symptoms", []),
        "causes": disease.get("causes", []),
        "prevention": disease.get("prevention", []),
        "treatment": disease.get("treatment", {"organic": [], "chemical": [], "products": []}),
        "action_plan": disease.get("action_plan", []),
        "products": disease.get("treatment", {}).get("products", []),
        "type": disease.get("type", ""),
        "organism": disease.get("organism", ""),
        "description": disease.get("description", ""),
        "similar": [
            {
                "disease_id": item["id"],
                "disease_name": item["name"],
                "image_url": item.get("image"),
            }
            for item in [get_disease(did) for did in ["rust", "mosaic", "red-rot", "yellow-leaf-disease"]]
            if item and item["id"] != disease.get("id")
        ][:3],
        "low_confidence": confidence < 60 or status == "uncertain",
        "quality": quality,
        "model_version": runtime.version or MODEL_VERSION,
        "model_name": runtime.architecture,
        "latency_ms": round(latency_ms, 2),
        "created_at": now.isoformat(),
        "context": {
            "state": str(context.get("state") or ""),
            "variety": str(context.get("variety") or ""),
            "growth_stage": str(context.get("growth_stage") or ""),
        },
    }

    scan = Scan(
        id=scan_id,
        user_id=context.get("user_id"),
        disease_id=result["disease_id"],
        disease_name=result["disease_name"],
        status=result["status"],
        severity=result["severity"],
        confidence=result["confidence"],
        area_ratio=result["area_ratio"],
        state=result["context"]["state"],
        variety=result["context"]["variety"],
        growth_stage=result["context"]["growth_stage"],
        image_path=image_path,
        heatmap_path=heatmap_path,
        latency_ms=result["latency_ms"],
        result_json=json.dumps(result),
        created_at=now,
    )
    db.add(scan)
    db.commit()

    return result
