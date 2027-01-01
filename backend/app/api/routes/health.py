"""Health check route."""

from fastapi import APIRouter, Depends, status

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse
from app.services.system_service import build_health_response


router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="API Health Check",
    description=(
        "Confirms the FastAPI application is running and serving HTTP requests. "
        "Does not imply database, GPU, or ML engine readiness."
    ),
)
def get_health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return structured API health payload with dynamic UTC timestamp."""
    return build_health_response(settings)
