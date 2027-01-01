"""Pydantic schemas for TaskSequence persistence endpoints."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator


class TaskDefinition(BaseModel):
    """Structured definition of a single ordered task inside a TaskSequence."""

    name: str = Field(..., min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    classes: list[str] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("name")
    @classmethod
    def validate_task_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Task name cannot be empty.")
        return cleaned


class TaskSequenceCreate(BaseModel):
    """Payload to create a persistent TaskSequence."""

    name: str = Field(..., min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    tasks: list[TaskDefinition] = Field(default_factory=list)
    configuration: dict[str, Any] = Field(default_factory=dict)
    sequence_version: int = Field(default=1, ge=1)
    scenario: str | None = Field(default=None, max_length=40)
    random_seed: int | None = Field(default=None, ge=0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Task sequence name cannot be empty.")
        return cleaned


class TaskSequenceUpdate(BaseModel):
    """Partial update payload for a TaskSequence."""

    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    tasks: list[TaskDefinition] | None = None
    configuration: dict[str, Any] | None = None
    sequence_version: int | None = Field(default=None, ge=1)
    scenario: str | None = Field(default=None, max_length=40)
    random_seed: int | None = Field(default=None, ge=0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Task sequence name cannot be empty.")
        return cleaned


class TaskSequenceRead(BaseModel):
    """Serialized TaskSequence response preserving task order."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    tasks: list[dict[str, Any]]
    configuration: dict[str, Any]
    sequence_version: int = 1
    scenario: str | None = None
    random_seed: int | None = None
    validation_status: str = "unvalidated"
    validation_report: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime
