"""Pydantic schemas for ModelConfiguration persistence endpoints."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ModelConfigurationCreate(BaseModel):
    """Payload to create a reusable ModelConfiguration record."""

    name: str = Field(..., min_length=1, max_length=200)
    architecture: str | None = Field(default=None, max_length=120)
    framework: str | None = Field(default=None, max_length=80)
    hyperparameters: dict[str, Any] = Field(default_factory=dict)
    model_metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Model configuration name cannot be empty.")
        return cleaned


class ModelConfigurationUpdate(BaseModel):
    """Partial update payload for a ModelConfiguration."""

    name: str | None = Field(default=None, min_length=1, max_length=200)
    architecture: str | None = Field(default=None, max_length=120)
    framework: str | None = Field(default=None, max_length=80)
    hyperparameters: dict[str, Any] | None = None
    model_metadata: dict[str, Any] | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Model configuration name cannot be empty.")
        return cleaned


class ModelConfigurationRead(BaseModel):
    """Serialized ModelConfiguration response."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    architecture: str | None
    framework: str | None
    hyperparameters: dict[str, Any]
    model_metadata: dict[str, Any]
    created_at: datetime
    updated_at: datetime
