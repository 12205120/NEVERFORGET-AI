"""Pydantic schemas for Experiment persistence endpoints."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.experiment import ExperimentStatus


# Explicit allowed transitions keep experiment state changes honest when no execution
# engine is present (e.g., draft records cannot jump directly to completed).
ALLOWED_STATUS_TRANSITIONS: dict[ExperimentStatus, set[ExperimentStatus]] = {
    ExperimentStatus.DRAFT: {
        ExperimentStatus.DRAFT,
        ExperimentStatus.QUEUED,
        ExperimentStatus.CANCELLED,
    },
    ExperimentStatus.QUEUED: {
        ExperimentStatus.QUEUED,
        ExperimentStatus.DRAFT,
        ExperimentStatus.RUNNING,
        ExperimentStatus.CANCELLED,
    },
    ExperimentStatus.RUNNING: {
        ExperimentStatus.RUNNING,
        ExperimentStatus.COMPLETED,
        ExperimentStatus.FAILED,
        ExperimentStatus.CANCELLED,
    },
    ExperimentStatus.COMPLETED: {ExperimentStatus.COMPLETED},
    ExperimentStatus.FAILED: {ExperimentStatus.FAILED, ExperimentStatus.DRAFT},
    ExperimentStatus.CANCELLED: {ExperimentStatus.CANCELLED, ExperimentStatus.DRAFT},
}


class ExperimentCreate(BaseModel):
    """Payload to create a new persistent Experiment configuration."""

    name: str = Field(..., min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    # Default to draft; direct creation into running/completed is blocked.
    status: ExperimentStatus = Field(default=ExperimentStatus.DRAFT)
    method: str | None = Field(default=None, max_length=120)
    configuration: dict[str, Any] = Field(default_factory=dict)
    random_seed: int | None = Field(default=None, ge=0)
    notes: str | None = Field(default=None, max_length=8000)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Experiment name cannot be empty.")
        return cleaned

    @field_validator("status")
    @classmethod
    def validate_initial_status(cls, value: ExperimentStatus) -> ExperimentStatus:
        if value != ExperimentStatus.DRAFT:
            raise ValueError(
                "Experiments must be created with status 'draft' because no execution engine is active."
            )
        return value


class ExperimentUpdate(BaseModel):
    """Partial update payload for an existing Experiment."""

    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    status: ExperimentStatus | None = None
    method: str | None = Field(default=None, max_length=120)
    configuration: dict[str, Any] | None = None
    random_seed: int | None = Field(default=None, ge=0)
    notes: str | None = Field(default=None, max_length=8000)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Experiment name cannot be empty.")
        return cleaned


class ExperimentRead(BaseModel):
    """Serialized Experiment response."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    status: ExperimentStatus
    method: str | None
    configuration: dict[str, Any]
    random_seed: int | None
    notes: str | None
    created_at: datetime
    updated_at: datetime
