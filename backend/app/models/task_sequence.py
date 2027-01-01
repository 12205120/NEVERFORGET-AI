"""Task Sequence ORM model (Phase 2.2, extended in Phase 3.2)."""

from typing import Any
import uuid

from sqlalchemy import Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonType, TimestampMixin


class TaskSequence(TimestampMixin, Base):
    """Independently reusable ordered sequential task definition."""

    __tablename__ = "task_sequences"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    tasks: Mapped[list[dict[str, Any]]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    configuration: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
    # Phase 3.2 extensions (backward-compatible defaults for existing sequences)
    sequence_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    scenario: Mapped[str | None] = mapped_column(String(40), nullable=True, index=True)
    random_seed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    validation_status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="unvalidated",
        index=True,
    )
    validation_report: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )
