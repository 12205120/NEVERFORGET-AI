"""Research Record ORM model (Phase 2.2)."""

from typing import TYPE_CHECKING, Any
import uuid

from sqlalchemy import ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JsonType, TimestampMixin

if TYPE_CHECKING:
    from app.models.experiment import Experiment


class ResearchRecord(TimestampMixin, Base):
    """Research note/record that can exist standalone or link to an Experiment."""

    __tablename__ = "research_records"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    title: Mapped[str] = mapped_column(String(250), nullable=False, index=True)
    content: Mapped[str | None] = mapped_column(Text, nullable=True)
    record_type: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    tags: Mapped[list[str]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    # Column is named "metadata" in SQL while the Python attribute avoids shadowing Base.metadata.
    record_metadata: Mapped[dict[str, Any]] = mapped_column(
        "metadata",
        JsonType,
        nullable=False,
        default=dict,
    )

    # Nullable FK with SET NULL ensures deleting an experiment preserves research records.
    experiment_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("experiments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    experiment: Mapped["Experiment | None"] = relationship(
        "Experiment",
        back_populates="research_records",
    )
