"""Paths and runtime settings for the CaneGuard AI backend."""

from __future__ import annotations

import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DATA_DIR = BASE_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
UPLOADS_DIR = BASE_DIR / "uploads"
STATIC_DIR = BASE_DIR / "static"
HEATMAPS_DIR = STATIC_DIR / "heatmaps"
REPORTS_DIR = STATIC_DIR / "reports"
DISEASE_IMAGES_DIR = STATIC_DIR / "diseases"
MODELS_DIR = BASE_DIR / "models"
CHECKPOINT_PATH = MODELS_DIR / "caneguard.pt"
METADATA_PATH = MODELS_DIR / "metadata.json"
DATABASE_PATH = BASE_DIR / "caneguard.db"


def _ensure_dirs() -> None:
    for path in (
        DATA_DIR,
        RAW_DIR,
        PROCESSED_DIR,
        UPLOADS_DIR,
        STATIC_DIR,
        HEATMAPS_DIR,
        REPORTS_DIR,
        DISEASE_IMAGES_DIR,
        MODELS_DIR,
    ):
        path.mkdir(parents=True, exist_ok=True)


_ensure_dirs()

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATABASE_PATH.as_posix()}")
MODEL_VERSION = os.getenv("MODEL_VERSION", "1.0.0")

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "10"))
MAX_BATCH_FILES = int(os.getenv("MAX_BATCH_FILES", "10"))
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    ).split(",")
    if origin.strip()
]


def _load_secret() -> str:
    env_secret = os.getenv("SECRET_KEY")
    if env_secret:
        return env_secret
    secret_path = BASE_DIR / ".secret_key"
    if secret_path.exists():
        return secret_path.read_text(encoding="utf-8").strip()
    value = secrets.token_urlsafe(48)
    secret_path.write_text(value, encoding="utf-8")
    return value


SECRET_KEY = _load_secret()
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))  # 7 days
