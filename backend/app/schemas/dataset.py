"""Pydantic schemas for Dataset registry, versions, and bounded previews."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator

from app.models.dataset import DatasetFileFormat, DatasetType, ValidationStatus


class DatasetVersionRead(BaseModel):
    """Public metadata for an immutable dataset version (excludes internal storage_path)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    dataset_id: uuid.UUID
    version_number: int
    file_format: DatasetFileFormat
    original_filename: str
    file_size_bytes: int
    checksum_sha256: str
    sample_count: int | None
    feature_count: int | None
    target_column: str | None
    columns: list[dict[str, Any]]
    labels: list[str]
    validation_status: ValidationStatus
    validation_details: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class DatasetRead(BaseModel):
    """Public metadata summary for a registered Dataset + its current version snapshot."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID
    name: str
    description: str | None
    dataset_type: DatasetType
    current_version: int
    target_column: str | None
    metadata: dict[str, Any]
    created_at: datetime
    updated_at: datetime

    # Flattened current-version fields for fast registry display (never leaks server path).
    file_format: DatasetFileFormat | None = None
    original_filename: str | None = None
    file_size_bytes: int | None = None
    checksum_sha256: str | None = None
    sample_count: int | None = None
    feature_count: int | None = None
    columns: list[dict[str, Any]] = Field(default_factory=list)
    labels: list[str] = Field(default_factory=list)
    validation_status: ValidationStatus | None = None
    validation_details: dict[str, Any] = Field(default_factory=dict)
    current_version_id: uuid.UUID | None = None


class DatasetUpdate(BaseModel):
    """Mutable dataset metadata (never overwrites immutable file versions)."""

    model_config = ConfigDict(populate_by_name=True)

    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    dataset_type: DatasetType | None = None
    target_column: str | None = Field(default=None, max_length=160)
    dataset_metadata: dict[str, Any] | None = Field(
        default=None,
        alias="metadata",
        validation_alias=AliasChoices("metadata", "dataset_metadata"),
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Dataset name cannot be empty.")
        return cleaned


class DatasetPreviewResponse(BaseModel):
    """Strictly bounded preview payload (never dumps the full dataset)."""

    dataset_id: uuid.UUID
    version_id: uuid.UUID
    version_number: int
    file_format: DatasetFileFormat
    limit: int
    columns: list[str] = Field(default_factory=list)
    inferred_types: dict[str, str] = Field(default_factory=dict)
    rows: list[Any] = Field(default_factory=list)
    structure: str | None = None
    truncated: bool = False
    warnings: list[str] = Field(default_factory=list)
