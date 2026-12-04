from __future__ import annotations

import csv
import io
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import case, desc, func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Scan
from ..schemas import BulkDeleteRequest

router = APIRouter()


def _scan_query(db: Session, *, search: str = "", status: str = ""):
    stmt = select(Scan)
    if search:
        like = f"%{search.lower()}%"
        stmt = stmt.where(
            func.lower(Scan.disease_name).like(like)
            | func.lower(Scan.state).like(like)
            | func.lower(Scan.variety).like(like)
            | func.lower(Scan.id).like(like)
        )
    if status:
        stmt = stmt.where(Scan.status == status.lower())
    return stmt


@router.get("/history")
def list_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str = "",
    status: str = "",
    db: Session = Depends(get_db),
):
    stmt = _scan_query(db, search=search, status=status)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(stmt.order_by(desc(Scan.created_at)).offset((page - 1) * page_size).limit(page_size)).all()

    summary_stmt = select(
        func.count(Scan.id),
        func.avg(Scan.confidence),
        func.sum(case((Scan.status == "healthy", 1), else_=0)),
        func.sum(case((Scan.status == "diseased", 1), else_=0)),
    )
    count, avg_confidence, healthy_count, diseased_count = db.execute(summary_stmt).one()
    top = db.execute(
        select(Scan.disease_name, func.count(Scan.id).label("n"))
        .group_by(Scan.disease_name)
        .order_by(func.count(Scan.id).desc())
        .limit(1)
    ).first()

    return {
        "items": [scan.to_result() for scan in items],
        "total": int(total),
        "page": page,
        "page_size": page_size,
        "pages": max(1, (int(total) + page_size - 1) // page_size),
        "summary": {
            "total_scans": int(count or 0),
            "avg_confidence": round(float(avg_confidence or 0), 2),
            "healthy_count": int(healthy_count or 0),
            "diseased_count": int(diseased_count or 0),
            "most_common_disease": top[0] if top else None,
        },
    }


@router.get("/history/export")
def export_history(
    format: str = Query("csv", pattern="^(csv|pdf)$"),
    search: str = "",
    status: str = "",
    db: Session = Depends(get_db),
):
    items = db.scalars(
        _scan_query(db, search=search, status=status).order_by(desc(Scan.created_at)).limit(1000)
    ).all()
    rows = [scan.to_result() for scan in items]

    if format == "pdf":
        from reportlab.lib.pagesizes import A4
        from reportlab.pdfgen import canvas

        buffer = io.BytesIO()
        pdf = canvas.Canvas(buffer, pagesize=A4)
        width, height = A4
        y = height - 40
        pdf.setFont("Helvetica-Bold", 14)
        pdf.drawString(40, y, "CaneGuard AI - Scan History")
        y -= 24
        pdf.setFont("Helvetica", 9)
        for row in rows[:60]:
            line = f"{row.get('created_at','')[:19]} | {row.get('disease_name','')} | {row.get('status','')} | {row.get('confidence',0)}% | {row.get('state','')}"
            pdf.drawString(40, y, line[:110])
            y -= 14
            if y < 40:
                pdf.showPage()
                y = height - 40
                pdf.setFont("Helvetica", 9)
        pdf.save()
        return Response(
            content=buffer.getvalue(),
            media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="caneguard-history.pdf"'},
        )

    buffer = io.StringIO()
    writer = csv.DictWriter(
        buffer,
        fieldnames=["scan_id", "created_at", "disease_name", "status", "severity", "confidence", "state", "variety", "growth_stage"],
    )
    writer.writeheader()
    for row in rows:
        writer.writerow({key: row.get(key, "") for key in writer.fieldnames})
    return Response(
        content=buffer.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="caneguard-history.csv"'},
    )


@router.get("/history/{scan_id}")
def get_history_item(scan_id: str, db: Session = Depends(get_db)):
    scan = db.get(Scan, scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found.")
    return scan.to_result()


@router.delete("/history/{scan_id}")
def delete_history_item(scan_id: str, db: Session = Depends(get_db)):
    scan = db.get(Scan, scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found.")
    db.delete(scan)
    db.commit()
    return {"deleted": True, "id": scan_id}


@router.post("/history/bulk-delete")
def bulk_delete(payload: BulkDeleteRequest, db: Session = Depends(get_db)):
    ids = [item for item in payload.ids if item]
    if not ids:
        return {"deleted": 0}
    deleted = 0
    for scan_id in ids:
        scan = db.get(Scan, scan_id)
        if scan:
            db.delete(scan)
            deleted += 1
    db.commit()
    return {"deleted": deleted}
