from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..services.disease_data import disease_summaries, get_disease

router = APIRouter()


@router.get("/diseases")
def list_diseases():
    return {"diseases": disease_summaries(), "total": len(disease_summaries())}


@router.get("/diseases/{disease_id}")
def disease_detail(disease_id: str):
    disease = get_disease(disease_id)
    if not disease:
        raise HTTPException(status_code=404, detail="Disease not found.")
    if disease.get("image"):
        disease["gallery"] = [disease["image"]]
    return disease
