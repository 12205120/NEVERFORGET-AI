"""Formal sequential task definition & ordered sequence membership models (Phase 3.2)."""

from typing import Any
import uuid

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonType, TimestampMixin


class SequentialTask(TimestampMixin, Base):
    """
    Reusable formal task referencing an existing registered Dataset and DatasetVersion.
    Avoids duplicating dataset rows or files.
    """

    __tablename__ = "sequential_tasks"
    __table_args__ = (
        CheckConstraint(
            "task_type IN ('classification', 'regression')",
            name="valid_sequential_task_type",
        ),
        UniqueConstraint("task_key", name="uq_sequential_tasks_task_key"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    task_key: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    dataset_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("datasets.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    dataset_version_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("dataset_versions.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    task_type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    feature_columns: Mapped[list[str]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    target_column: Mapped[str] = mapped_column(String(160), nullable=False)
    class_mapping: Mapped[dict[str, int] | None] = mapped_column(
        JsonType,
        nullable=True,
    )
    preprocessing_config: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    split_config: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    random_seed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    task_metadata: Mapped[dict[str, Any]] = mapped_column(
        "metadata",
        JsonType,
        nullable=False,
        default=dict,
    )


class TaskSequenceMember(Base):
    """Explicit ordered link between a TaskSequence and a reusable SequentialTask."""

    __tablename__ = "task_sequence_members"
    __table_args__ = (
        UniqueConstraint(
            "sequence_id",
            "position",
            name="uq_task_sequence_members_sequence_position",
        ),
        UniqueConstraint(
            "sequence_id",
            "task_id",
            name="uq_task_sequence_members_sequence_task",
        ),
        CheckConstraint("position >= 0", name="non_negative_position"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    sequence_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("task_sequences.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("sequential_tasks.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
