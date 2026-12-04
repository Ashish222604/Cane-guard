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
    return {
        "name": "CaneGuard AI",
        "model_name": runtime.architecture,
        "architecture": runtime.architecture,
        "version": runtime.version,
        "classes": runtime.class_names,
        "class_count": len(runtime.class_names),
        "device": str(runtime.device),
        "image_size": runtime.image_size,
        "checkpoint_loaded": runtime.checkpoint_path is not None,
        "metrics": runtime.metadata.get("metrics", {}),
    }
