from __future__ import annotations

import csv
import io
from collections import Counter, defaultdict

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Scan

router = APIRouter()


def _severity_risk(levels: list[str]) -> str:
    score = sum({"High": 3, "Medium": 2, "Low": 1}.get(level, 0) for level in levels)
    if score >= 6:
        return "High"
    if score >= 3:
        return "Moderate"
    return "Low"


@router.get("/analytics")
def analytics(db: Session = Depends(get_db)):
    scans = db.scalars(select(Scan).order_by(desc(Scan.created_at)).limit(2000)).all()
    total = len(scans)
    diseased = [scan for scan in scans if scan.status == "diseased"]
    healthy = [scan for scan in scans if scan.status == "healthy"]

    disease_counts = Counter(scan.disease_name for scan in scans if scan.disease_name)
    distribution = [{"name": name, "value": count} for name, count in disease_counts.most_common(8)]

    monthly = defaultdict(lambda: {"total": 0})
    for scan in scans:
        key = scan.created_at.strftime("%Y-%m") if scan.created_at else "Unknown"
        monthly[key]["month"] = key
        monthly[key]["total"] += 1
        name = scan.disease_name or "Unknown"
        monthly[key][name] = monthly[key].get(name, 0) + 1
    monthly_series = [monthly[key] for key in sorted(monthly.keys())[-8:]]

    regions_map: dict[str, dict] = {}
    for scan in scans:
        state = (scan.state or "").strip()
        if not state:
            continue
        entry = regions_map.setdefault(state, {"state": state, "scans": 0, "diseases": Counter(), "severities": []})
        entry["scans"] += 1
        entry["diseases"][scan.disease_name] += 1
        entry["severities"].append(scan.severity)

    regions = []
    for state, entry in regions_map.items():
        top = entry["diseases"].most_common(1)[0][0] if entry["diseases"] else "—"
        regions.append(
            {
                "state": state,
                "region": state,
                "scans": entry["scans"],
                "top_disease": top,
                "disease": top,
                "risk_level": _severity_risk(entry["severities"]),
            }
        )
    regions.sort(key=lambda item: item["scans"], reverse=True)

    top_disease = distribution[0]["name"] if distribution else None
    top_region = regions[0]["state"] if regions else None
    risk = None
    if top_region and top_disease:
        risk = {
            "title": f"{top_disease} monitoring recommended in {top_region}",
            "region": top_region,
            "level": regions[0]["risk_level"],
            "message": f"Recent scans show {top_disease} as the most common condition in {top_region}. Continue field scouting and use the disease guide for next steps.",
        }

    return {
        "summary": {
            "total_scans": total,
            "healthy_scans": len(healthy),
            "diseased_scans": len(diseased),
            "top_disease": top_disease,
            "regions": len(regions),
        },
        "monthly": monthly_series,
        "distribution": distribution,
        "regions": regions,
        "risk_alert": risk,
        "weather": {},
    }


@router.get("/analytics/export")
def export_analytics(format: str = Query("csv", pattern="^(csv)$"), db: Session = Depends(get_db)):
    data = analytics(db)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["metric", "value"])
    for key, value in data["summary"].items():
        writer.writerow([key, value])
    writer.writerow([])
    writer.writerow(["region", "scans", "top_disease", "risk_level"])
    for region in data["regions"]:
        writer.writerow([region["state"], region["scans"], region["top_disease"], region["risk_level"]])
    return Response(
        content=buffer.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="caneguard-analytics.csv"'},
    )
