"""Dataset and DatasetVersion ORM models (Phase 2.4)."""

from enum import StrEnum
from typing import Any
import uuid

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JsonType, TimestampMixin


class DatasetType(StrEnum):
    CLASSIFICATION = "classification"
    REGRESSION = "regression"
    TEXT = "text"
    IMAGE = "image"
    OTHER = "other"


class DatasetFileFormat(StrEnum):
    CSV = "csv"
    JSON = "json"
    JSONL = "jsonl"
    TXT = "txt"
    PARQUET = "parquet"


class ValidationStatus(StrEnum):
    PENDING = "pending"
    VALID = "valid"
    INVALID = "invalid"


_TYPE_CHECK_SQL = (
    "dataset_type IN ('classification', 'regression', 'text', 'image', 'other')"
)
_FORMAT_CHECK_SQL = (
    "file_format IN ('csv', 'json', 'jsonl', 'txt', 'parquet')"
)
_VALIDATION_CHECK_SQL = (
    "validation_status IN ('pending', 'valid', 'invalid')"
)


class Dataset(TimestampMixin, Base):
    """Logical dataset registry entry (raw files live on local managed storage)."""

    __tablename__ = "datasets"
    __table_args__ = (
        CheckConstraint(_TYPE_CHECK_SQL, name="valid_dataset_type"),
        CheckConstraint("current_version >= 1", name="positive_current_version"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    dataset_type: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=DatasetType.OTHER.value,
        index=True,
    )
    current_version: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=1,
    )
    target_column: Mapped[str | None] = mapped_column(String(160), nullable=True)
    # Mapped to SQL "metadata" column without shadowing Base.metadata.
    dataset_metadata: Mapped[dict[str, Any]] = mapped_column(
        "metadata",
        JsonType,
        nullable=False,
        default=dict,
    )

    versions: Mapped[list["DatasetVersion"]] = relationship(
        "DatasetVersion",
        back_populates="dataset",
        order_by="DatasetVersion.version_number.desc()",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class DatasetVersion(TimestampMixin, Base):
    """Immutable version snapshot storing file metadata, checksum, and validation output."""

    __tablename__ = "dataset_versions"
    __table_args__ = (
        UniqueConstraint(
            "dataset_id",
            "version_number",
            name="uq_dataset_versions_dataset_id_version_number",
        ),
        CheckConstraint(_FORMAT_CHECK_SQL, name="valid_file_format"),
        CheckConstraint(_VALIDATION_CHECK_SQL, name="valid_validation_status"),
        CheckConstraint("version_number >= 1", name="positive_version_number"),
        CheckConstraint("file_size_bytes > 0", name="positive_file_size"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    dataset_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("datasets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    file_format: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    # Internal managed relative path ONLY (never exposed in API responses).
    storage_path: Mapped[str] = mapped_column(String(500), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    checksum_sha256: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
        index=True,
    )
    sample_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    feature_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    target_column: Mapped[str | None] = mapped_column(String(160), nullable=True)
    columns: Mapped[list[dict[str, Any]]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    labels: Mapped[list[str]] = mapped_column(
        JsonType,
        nullable=False,
        default=list,
    )
    validation_status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default=ValidationStatus.PENDING.value,
        index=True,
    )
    validation_details: Mapped[dict[str, Any]] = mapped_column(
        JsonType,
        nullable=False,
        default=dict,
    )

    dataset: Mapped["Dataset"] = relationship("Dataset", back_populates="versions")
