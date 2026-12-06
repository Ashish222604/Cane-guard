from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from ..config import MODEL_VERSION
from ..database import get_db
from ..models import Scan
from ..security import require_admin

router = APIRouter()


@router.get("/admin/stats")
def admin_stats(
    request: Request,
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    total = db.scalar(select(func.count()).select_from(Scan)) or 0
    avg_latency = db.scalar(select(func.avg(Scan.latency_ms))) or 0
    today = func.date(Scan.created_at) == func.date("now")
    daily_scans = db.scalar(select(func.count()).select_from(Scan).where(today)) or 0
    recent = db.scalars(select(Scan).order_by(desc(Scan.created_at)).limit(10)).all()
    by_disease = db.execute(
        select(Scan.disease_name, func.count(Scan.id)).group_by(Scan.disease_name).order_by(desc(func.count(Scan.id)))
    ).all()

    runtime = getattr(request.app.state, "model_runtime", None)
    metadata = runtime.metadata if runtime else {}
    metrics = metadata.get("metrics", {}) or {}
    model_info = {
        "name": runtime.architecture if runtime else "CaneGuard AI",
        "architecture": runtime.architecture if runtime else "Not loaded",
        "version": runtime.version if runtime else MODEL_VERSION,
        "class_count": len(runtime.class_names) if runtime else 0,
        "checkpoint_loaded": bool(runtime and runtime.checkpoint_path),
        "accuracy": metrics.get("accuracy"),
        "val_accuracy": metrics.get("validation", {}).get("accuracy"),
        "precision": metrics.get("precision"),
        "recall": metrics.get("recall"),
        "f1": metrics.get("f1"),
        "dataset_size": (metadata.get("dataset", {}) or {}).get("dataset_size"),
    }

    return {
        "total_predictions": int(total),
        "daily_scans": int(daily_scans),
        "avg_latency_ms": round(float(avg_latency), 2),
        "model": model_info,
        "by_disease": [{"name": name, "count": count} for name, count in by_disease],
        "recent_uploads": [scan.to_result() for scan in recent],
        "recent": [scan.to_result() for scan in recent],
    }
