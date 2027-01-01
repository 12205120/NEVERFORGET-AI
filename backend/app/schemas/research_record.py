"""Pydantic schemas for ResearchRecord persistence endpoints."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator


class ResearchRecordCreate(BaseModel):
    """Payload to create a standalone or experiment-linked ResearchRecord."""

    model_config = ConfigDict(populate_by_name=True)

    title: str = Field(..., min_length=1, max_length=250)
    content: str | None = Field(default=None, max_length=20000)
    record_type: str | None = Field(default=None, max_length=80)
    tags: list[str] = Field(default_factory=list)
    record_metadata: dict[str, Any] = Field(
        default_factory=dict,
        alias="metadata",
        validation_alias=AliasChoices("metadata", "record_metadata"),
    )
    experiment_id: uuid.UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Research record title cannot be empty.")
        return cleaned


class ResearchRecordUpdate(BaseModel):
    """Partial update payload for a ResearchRecord."""

    model_config = ConfigDict(populate_by_name=True)

    title: str | None = Field(default=None, min_length=1, max_length=250)
    content: str | None = Field(default=None, max_length=20000)
    record_type: str | None = Field(default=None, max_length=80)
    tags: list[str] | None = None
    record_metadata: dict[str, Any] | None = Field(
        default=None,
        alias="metadata",
        validation_alias=AliasChoices("metadata", "record_metadata"),
    )
    experiment_id: uuid.UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Research record title cannot be empty.")
        return cleaned


class ResearchRecordRead(BaseModel):
    """Serialized ResearchRecord response exposing SQL `metadata` as JSON `metadata`."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID
    title: str
    content: str | None
    record_type: str | None
    tags: list[str]
    record_metadata: dict[str, Any] = Field(..., serialization_alias="metadata")
    experiment_id: uuid.UUID | None
    created_at: datetime
    updated_at: datetime
