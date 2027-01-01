"""Shared API response schemas."""

from typing import Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ErrorResponse(BaseModel):
    """Consistent JSON error payload returned by exception handlers."""

    status: str = Field(default="error", description="Error status marker.")
    detail: str = Field(..., description="Human-readable error description.")
    path: str = Field(..., description="Request path that triggered the error.")


class PaginatedResponse(BaseModel, Generic[T]):
    """Consistent paginated collection envelope for REST list endpoints."""

    items: list[T]
    total: int = Field(..., ge=0, description="Total matching records.")
    limit: int = Field(..., ge=1, le=100, description="Maximum items returned.")
    offset: int = Field(..., ge=0, description="Number of skipped items.")
