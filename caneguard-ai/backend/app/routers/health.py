from __future__ import annotations

from fastapi import APIRouter, Request

from ..config import MODEL_VERSION

router = APIRouter()


@router.get("/health")
def health(request: Request):
    runtime = getattr(request.app.state, "model_runtime", None)
    model_loaded = runtime is not None and runtime.checkpoint_path is not None
    return {
        "status": "ok",
        "service": "caneguard-ai",
        "model_loaded": model_loaded,
        "model_version": runtime.version if runtime else MODEL_VERSION,
        "device": str(runtime.device) if runtime else "unavailable",
        "database": "ok",
    }


@router.get("/model-info")
def model_info(request: Request):
    runtime = getattr(request.app.state, "model_runtime", None)
    if runtime is None:
        return {
            "name": "CaneGuard model",
            "version": MODEL_VERSION,
            "architecture": "Not loaded",
            "classes": [],
            "class_count": 0,
            "device": "unavailable",
        }
    dataset = runtime.metadata.get("dataset", {}) or {}
    metrics = runtime.metadata.get("metrics", {}) or {}
    return {
        "name": "CaneGuard AI",
        "model_name": runtime.architecture,
        "architecture": runtime.architecture,
        "version": runtime.version,
        "classes": runtime.class_names,
        "class_count": len(runtime.class_names),
        "num_classes": len(runtime.class_names),
        "device": str(runtime.device),
        "image_size": runtime.image_size,
        "checkpoint_loaded": runtime.checkpoint_path is not None,
        "dataset_size": dataset.get("dataset_size"),
        "num_images": dataset.get("dataset_size"),
        "dataset": dataset,
        "metrics": metrics,
        "val_accuracy": metrics.get("validation", {}).get("accuracy"),
        "accuracy": metrics.get("accuracy"),
        "inference_ms": getattr(request.app.state, "inference_ms", None),
    }
