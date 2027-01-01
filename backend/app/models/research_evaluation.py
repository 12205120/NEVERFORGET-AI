"""Relational extension attaching continual-learning evaluations to ExperimentRun."""

from typing import Any
import uuid

from sqlalchemy import ForeignKey, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonType, TimestampMixin


class ResearchEvaluation(TimestampMixin, Base):
    """
    Stores sequential continual-learning evaluation artifacts strictly keyed to an
    existing ExperimentRun — zero duplication of Experiment, TaskSequence, or Model rows.
    """

    __tablename__ = "research_evaluations"
    __table_args__ = (
        UniqueConstraint("run_id", name="uq_research_evaluations_run_id"),
    )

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
    protocol_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    protocol_version: Mapped[str] = mapped_column(String(32), nullable=False)
    algorithm_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    scenario: Mapped[str] = mapped_column(String(40), nullable=False)
    memory_strategy_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    evaluation_matrix: Mapped[list[list[float | None]]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    stage_metrics: Mapped[list[dict[str, Any]]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    learning_curve: Mapped[list[dict[str, Any]]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    protocol_snapshot: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
