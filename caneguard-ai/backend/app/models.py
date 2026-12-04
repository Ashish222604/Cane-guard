"""Database models."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    disease_id: Mapped[str] = mapped_column(String(80), index=True, nullable=False, default="")
    disease_name: Mapped[str] = mapped_column(String(120), index=True, nullable=False, default="")
    status: Mapped[str] = mapped_column(String(20), index=True, nullable=False, default="uncertain")
    severity: Mapped[str] = mapped_column(String(20), index=True, nullable=False, default="None")
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    area_ratio: Mapped[float | None] = mapped_column(Float, nullable=True)
    state: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    variety: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    growth_stage: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    image_path: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    heatmap_path: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    latency_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    result_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, index=True, nullable=False
    )

    def to_result(self) -> dict:
        import json

        data = json.loads(self.result_json or "{}")
        data.setdefault("scan_id", self.id)
        data.setdefault("id", self.id)
        data.setdefault("created_at", self.created_at.isoformat())
        return data
