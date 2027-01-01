"""Experiment execution run, structured log, and artifact ORM models (Phase 2.5)."""

from datetime import datetime
from enum import StrEnum
from typing import Any
import uuid

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JsonType, TimestampMixin, utc_now


class RunStatus(StrEnum):
    """Controlled lifecycle statuses for an ExperimentRun."""

    QUEUED = "queued"
    VALIDATING = "validating"
    PREPARING = "preparing"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLING = "cancelling"
    CANCELLED = "cancelled"


_RUN_STATUS_SQL = (
    "status IN ('queued', 'validating', 'preparing', 'running', "
    "'completed', 'failed', 'cancelling', 'cancelled')"
)
_LOG_LEVEL_SQL = "level IN ('INFO', 'WARNING', 'ERROR')"
_LOG_SOURCE_SQL = "source IN ('system', 'executor')"


class ExperimentRun(TimestampMixin, Base):
    """Immutable historical record for a single execution attempt of an Experiment."""

    __tablename__ = "experiment_runs"
    __table_args__ = (
        UniqueConstraint(
            "experiment_id",
            "run_number",
            name="uq_experiment_runs_experiment_id_run_number",
        ),
        CheckConstraint(_RUN_STATUS_SQL, name="valid_run_status"),
        CheckConstraint("run_number >= 1", name="positive_run_number"),
        CheckConstraint("progress >= 0 AND progress <= 100", name="valid_run_progress"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    experiment_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("experiments.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    run_number: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=RunStatus.QUEUED.value,
        index=True,
    )
    execution_mode: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="local",
    )
    executor_type: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
        default="test_lifecycle",
    )
    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    finished_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    progress: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    current_stage: Mapped[str | None] = mapped_column(String(120), nullable=True)
    stage_description: Mapped[str | None] = mapped_column(String(400), nullable=True)
    progress_updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    configuration_snapshot: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    environment_snapshot: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    reproducibility_snapshot: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    random_seed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    result_summary: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )

    logs: Mapped[list["RunLogEntry"]] = relationship(
        "RunLogEntry",
        back_populates="run",
        order_by="RunLogEntry.id.asc()",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    artifacts: Mapped[list["RunArtifact"]] = relationship(
        "RunArtifact",
        back_populates="run",
        order_by="RunArtifact.created_at.asc()",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class RunLogEntry(Base):
    """Structured per-run execution log row (bounded on retrieval)."""

    __tablename__ = "run_logs"
    __table_args__ = (
        CheckConstraint(_LOG_LEVEL_SQL, name="valid_log_level"),
        CheckConstraint(_LOG_SOURCE_SQL, name="valid_log_source"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    run_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("experiment_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )
    level: Mapped[str] = mapped_column(String(16), nullable=False, default="INFO")
    source: Mapped[str] = mapped_column(String(16), nullable=False, default="system")
    message: Mapped[str] = mapped_column(Text, nullable=False)

    run: Mapped["ExperimentRun"] = relationship("ExperimentRun", back_populates="logs")


class RunArtifact(Base):
    """Registered run-specific artifact metadata (excludes raw server paths in API)."""

    __tablename__ = "run_artifacts"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    run_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("experiment_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    artifact_type: Mapped[str] = mapped_column(String(64), nullable=False)
    # Internal managed relative path ONLY (never exposed in API responses).
    relative_path: Mapped[str] = mapped_column(String(500), nullable=False)
    size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    checksum_sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )

    run: Mapped["ExperimentRun"] = relationship(
        "ExperimentRun",
        back_populates="artifacts",
    )
