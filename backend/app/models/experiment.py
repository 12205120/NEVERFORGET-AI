"""Experiment ORM model (Phase 2.2)."""

from enum import StrEnum
from typing import TYPE_CHECKING, Any
import uuid

from sqlalchemy import CheckConstraint, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JsonType, TimestampMixin

if TYPE_CHECKING:
    from app.models.research_record import ResearchRecord


class ExperimentStatus(StrEnum):
    """Controlled lifecycle statuses for continual-learning experiments."""

    DRAFT = "draft"
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


ALLOWED_STATUS_VALUES = tuple(status.value for status in ExperimentStatus)
_STATUS_CHECK_SQL = f"status IN ({', '.join(repr(s) for s in ALLOWED_STATUS_VALUES)})"


class Experiment(TimestampMixin, Base):
    """Persistent configuration and metadata for a continual-learning experiment."""

    __tablename__ = "experiments"
    __table_args__ = (
        CheckConstraint(_STATUS_CHECK_SQL, name="valid_experiment_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=ExperimentStatus.DRAFT.value,
        index=True,
    )
    method: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    configuration: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    random_seed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Deleting an experiment sets research_records.experiment_id to NULL rather than
    # silently destroying standalone or linked research records.
    research_records: Mapped[list["ResearchRecord"]] = relationship(
        "ResearchRecord",
        back_populates="experiment",
        passive_deletes=True,
    )
