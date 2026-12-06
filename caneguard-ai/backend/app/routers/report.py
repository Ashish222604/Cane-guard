from __future__ import annotations

import io

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Scan
from ..config import HEATMAPS_DIR, UPLOADS_DIR

router = APIRouter()


@router.get("/report/{scan_id}")
def report(scan_id: str, db: Session = Depends(get_db)):
    scan = db.get(Scan, scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found.")
    result = scan.to_result()

    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import cm
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfgen import canvas

    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    def draw_thumbnail(path, x, y, box):
        """Draw an image inside a square box, preserving aspect ratio."""
        try:
            if not path.exists():
                return
            image = ImageReader(str(path))
            iw, ih = image.getSize()
            scale = min(box / iw, box / ih)
            pdf.drawImage(
                image,
                x + (box - iw * scale) / 2,
                y + (box - ih * scale) / 2,
                iw * scale,
                ih * scale,
                preserveAspectRatio=True,
                mask="auto",
            )
        except Exception:
            # A missing or unreadable image must never break the report.
            return

    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(2 * cm, height - 2 * cm, "CaneGuard AI - Diagnosis Report")
    draw_thumbnail(UPLOADS_DIR / f"{scan_id}.jpg", width - 5.5 * cm, height - 5.2 * cm, 3.2 * cm)
    draw_thumbnail(HEATMAPS_DIR / f"{scan_id}.jpg", width - 5.5 * cm, height - 8.6 * cm, 3.2 * cm)
    pdf.setFont("Helvetica", 7)
    pdf.drawString(width - 5.5 * cm, height - 8.9 * cm, "Leaf (top) / Grad-CAM (bottom)")
    pdf.setFont("Helvetica", 10)
    y = height - 3 * cm
    for label, value in [
        ("Scan ID", result.get("scan_id")),
        ("Date", str(result.get("created_at", ""))[:19]),
        ("Disease", result.get("disease_name")),
        ("Status", result.get("status")),
        ("Severity", result.get("severity")),
        ("Confidence", f"{result.get('confidence', 0)}%"),
        ("Model", result.get("model_version", "")),
        ("State", (result.get("context") or {}).get("state", "")),
    ]:
        pdf.drawString(2 * cm, y, f"{label}: {value}")
        y -= 0.55 * cm

    y -= 0.3 * cm
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(2 * cm, y, "Top predictions")
    y -= 0.6 * cm
    pdf.setFont("Helvetica", 10)
    for pred in result.get("predictions", [])[:3]:
        pdf.drawString(2 * cm, y, f"- {pred.get('disease_name')}: {pred.get('confidence')}%")
        y -= 0.5 * cm

    def section(title: str, items: list[str]):
        nonlocal y
        if not items:
            return
        y -= 0.2 * cm
        if y < 3 * cm:
            pdf.showPage()
            y = height - 2 * cm
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(2 * cm, y, title)
        y -= 0.55 * cm
        pdf.setFont("Helvetica", 10)
        for item in items[:8]:
            text = str(item)
            for line in [text[i : i + 95] for i in range(0, len(text), 95)]:
                if y < 2 * cm:
                    pdf.showPage()
                    y = height - 2 * cm
                    pdf.setFont("Helvetica", 10)
                pdf.drawString(2.2 * cm, y, f"- {line}")
                y -= 0.45 * cm

    section("Symptoms", result.get("symptoms") or [])
    treatment = result.get("treatment") or {}
    section("Organic treatment", treatment.get("organic") or [])
    section("Chemical treatment", treatment.get("chemical") or [])
    section("Prevention", result.get("prevention") or [])

    y -= 0.3 * cm
    if y < 2 * cm:
        pdf.showPage()
        y = height - 2 * cm
    pdf.setFont("Helvetica-Oblique", 8)
    pdf.drawString(2 * cm, y, "CaneGuard AI is decision-support software, not a substitute for expert agronomist diagnosis.")

    pdf.save()
    return Response(
        content=buffer.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="caneguard-report-{scan_id}.pdf"'},
    )
