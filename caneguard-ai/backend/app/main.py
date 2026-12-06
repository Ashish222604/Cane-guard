from __future__ import annotations

import shutil
import time
from contextlib import asynccontextmanager
from pathlib import Path

import torch
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import (
    CORS_ORIGINS,
    DISEASE_IMAGES_DIR,
    HEATMAPS_DIR,
    REPORTS_DIR,
    STATIC_DIR,
    UPLOADS_DIR,
)
from .database import init_db
from .routers import admin, analytics, auth, chat, diseases, health, history, predict, report
from .services.model import load_runtime_model


def _seed_disease_images() -> None:
    """Copy frontend reference images into backend static dir when available."""
    source_dir = Path(__file__).resolve().parents[2] / "frontend" / "src" / "assets" / "stitch"
    mapping = {
        "leaf_red_rot.jpg": "red-rot.jpg",
        "leaf_rust.jpg": "rust.jpg",
        "leaf_mosaic.jpg": "mosaic.jpg",
        "leaf_yellow.jpg": "yellow-leaf-disease.jpg",
        "leaf_healthy.jpg": "healthy-leaf.jpg",
        "leaf_ring_spot.jpg": "ring-spot.jpg",
        "leaf_field.jpg": "field.jpg",
    }
    if not source_dir.exists():
        return
    for src_name, dest_name in mapping.items():
        src = source_dir / src_name
        dest = DISEASE_IMAGES_DIR / dest_name
        if src.exists() and not dest.exists():
            shutil.copy2(src, dest)


def _benchmark_inference(runtime) -> float | None:
    """Measure one real forward pass so the UI can show a measured latency.

    This is a model forward pass on a synthetic 224x224 tensor, not a full
    upload pipeline. It is only reported when a trained checkpoint is loaded.
    """
    if runtime is None or runtime.checkpoint_path is None:
        return None
    try:
        tensor = torch.randn(1, 3, runtime.image_size, runtime.image_size).to(runtime.device)
        if runtime.device.type == "cuda":
            torch.cuda.synchronize()
        warmup = time.perf_counter()
        with torch.no_grad():
            runtime.model(tensor)
        if runtime.device.type == "cuda":
            torch.cuda.synchronize()
        elapsed = time.perf_counter() - warmup
        return round(elapsed * 1000, 2)
    except Exception:
        return None


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    _seed_disease_images()
    app.state.model_runtime = load_runtime_model()
    app.state.inference_ms = _benchmark_inference(app.state.model_runtime)
    yield


app = FastAPI(title="CaneGuard AI API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS or ["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static mounts. /static/uploads is served from backend/uploads.
app.mount("/static/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(predict.router, prefix="/api", tags=["predict"])
app.include_router(diseases.router, prefix="/api", tags=["diseases"])
app.include_router(history.router, prefix="/api", tags=["history"])
app.include_router(analytics.router, prefix="/api", tags=["analytics"])
app.include_router(chat.router, prefix="/api", tags=["chat"])
app.include_router(auth.router, prefix="/api", tags=["auth"])
app.include_router(admin.router, prefix="/api", tags=["admin"])
app.include_router(report.router, prefix="/api", tags=["report"])


@app.get("/")
def root():
    return {"service": "CaneGuard AI API", "docs": "/docs", "health": "/api/health"}
