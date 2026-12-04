from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from ..config import MAX_BATCH_FILES
from ..database import get_db
from ..security import get_current_user_optional
from ..services.inference import PredictionError, predict_image

router = APIRouter()


def _runtime(request: Request):
    runtime = getattr(request.app.state, "model_runtime", None)
    if runtime is None:
        raise HTTPException(status_code=503, detail="Model is not loaded.")
    return runtime


@router.post("/predict")
async def predict(
    request: Request,
    file: UploadFile = File(...),
    state: str = Form(""),
    variety: str = Form(""),
    growth_stage: str = Form(""),
    db: Session = Depends(get_db),
    user=Depends(get_current_user_optional),
):
    content = await file.read()
    context = {
        "state": state,
        "variety": variety,
        "growth_stage": growth_stage,
        "user_id": user.id if user else None,
    }
    try:
        return predict_image(file=file, content=content, runtime=_runtime(request), db=db, context=context)
    except PredictionError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}") from exc


@router.post("/predict/batch")
async def predict_batch(
    request: Request,
    files: list[UploadFile] = File(...),
    state: str = Form(""),
    variety: str = Form(""),
    growth_stage: str = Form(""),
    db: Session = Depends(get_db),
    user=Depends(get_current_user_optional),
):
    if not files:
        raise HTTPException(status_code=400, detail="No files were uploaded.")
    if len(files) > MAX_BATCH_FILES:
        raise HTTPException(status_code=400, detail=f"Batch mode supports up to {MAX_BATCH_FILES} images.")

    results = []
    errors = []
    runtime = _runtime(request)
    for index, file in enumerate(files):
        content = await file.read()
        context = {
            "state": state,
            "variety": variety,
            "growth_stage": growth_stage,
            "user_id": user.id if user else None,
        }
        try:
            result = predict_image(file=file, content=content, runtime=runtime, db=db, context=context)
            result["filename"] = file.filename
            results.append(result)
        except PredictionError as exc:
            errors.append({"index": index, "filename": file.filename, "error": str(exc)})
        except Exception as exc:
            errors.append({"index": index, "filename": file.filename, "error": f"Prediction failed: {exc}"})

    if not results:
        detail = errors[0]["error"] if errors else "No predictions were produced."
        raise HTTPException(status_code=400, detail=detail)

    return {"results": results, "errors": errors, "count": len(results)}
