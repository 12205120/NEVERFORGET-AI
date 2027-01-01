"""Pydantic schemas for formal SequentialTask definitions and sequence membership."""

from datetime import datetime
from typing import Any, Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SequentialTaskCreate(BaseModel):
    task_key: str = Field(..., min_length=1, max_length=120)
    name: str = Field(..., min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    dataset_id: uuid.UUID
    dataset_version_id: uuid.UUID
    task_type: Literal["classification", "regression"]
    feature_columns: list[str] = Field(default_factory=list)
    target_column: str = Field(..., min_length=1, max_length=160)
    class_mapping: dict[str, int] | None = None
    preprocessing_config: dict[str, Any] = Field(default_factory=dict)
    split_config: dict[str, Any] = Field(default_factory=dict)
    random_seed: int | None = Field(default=None, ge=0)
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("task_key", "name", "target_column")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace.")
        return cleaned


class SequentialTaskUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    feature_columns: list[str] | None = None
    target_column: str | None = Field(default=None, min_length=1, max_length=160)
    class_mapping: dict[str, int] | None = None
    preprocessing_config: dict[str, Any] | None = None
    split_config: dict[str, Any] | None = None
    random_seed: int | None = Field(default=None, ge=0)
    metadata: dict[str, Any] | None = None


class SequentialTaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID
    task_key: str
    name: str
    description: str | None
    dataset_id: uuid.UUID
    dataset_version_id: uuid.UUID
    task_type: str
    feature_columns: list[str]
    target_column: str
    class_mapping: dict[str, int] | None
    preprocessing_config: dict[str, Any]
    split_config: dict[str, Any]
    random_seed: int | None
    metadata: dict[str, Any] = Field(validation_alias="task_metadata")
    created_at: datetime
    updated_at: datetime


class SequenceMembersReplaceRequest(BaseModel):
    """Explicit ordered list of formal SequentialTask UUIDs for a TaskSequence."""

    task_ids: list[uuid.UUID] = Field(default_factory=list)
    scenario: str | None = Field(default=None, max_length=40)
    random_seed: int | None = Field(default=None, ge=0)
    bump_version: bool = False


class SequenceMemberTaskRead(BaseModel):
    position: int
    task: SequentialTaskRead
    dataset_name: str | None = None
    dataset_version_number: int | None = None
    dataset_file_format: str | None = None
    dataset_checksum_sha256: str | None = None
