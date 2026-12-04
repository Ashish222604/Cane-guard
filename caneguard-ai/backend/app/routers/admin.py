from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Scan
from ..security import require_admin

router = APIRouter()


@router.get("/admin/stats")
def admin_stats(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    total = db.scalar(select(func.count()).select_from(Scan)) or 0
    avg_latency = db.scalar(select(func.avg(Scan.latency_ms))) or 0
    recent = db.scalars(select(Scan).order_by(desc(Scan.created_at)).limit(10)).all()
    by_disease = db.execute(
        select(Scan.disease_name, func.count(Scan.id)).group_by(Scan.disease_name).order_by(desc(func.count(Scan.id)))
    ).all()
    return {
        "total_predictions": int(total),
        "avg_latency_ms": round(float(avg_latency), 2),
        "by_disease": [{"name": name, "count": count} for name, count in by_disease],
        "recent_uploads": [scan.to_result() for scan in recent],
        "recent": [scan.to_result() for scan in recent],
    }
