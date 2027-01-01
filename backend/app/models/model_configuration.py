"""Model Configuration ORM model (Phase 2.2)."""

from typing import Any
import uuid

from sqlalchemy import String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonType, TimestampMixin


class ModelConfiguration(TimestampMixin, Base):
    """Independently reusable model architecture and hyperparameter specification."""

    __tablename__ = "model_configurations"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    architecture: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    framework: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    hyperparameters: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    model_metadata: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
