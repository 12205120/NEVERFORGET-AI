"""Health check response schema."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Structured API liveness payload (does not assert DB/GPU/ML readiness)."""

    status: Literal["healthy"] = Field(
        default="healthy",
        description="Application liveness status.",
    )
    application: str = Field(..., description="Configured application name.")
    version: str = Field(..., description="Configured application version.")
    api: Literal["operational"] = Field(
        default="operational",
        description="HTTP API router operational state.",
    )
    timestamp: datetime = Field(
        ...,
        description="Dynamically generated UTC ISO-8601 timestamp.",
    )
