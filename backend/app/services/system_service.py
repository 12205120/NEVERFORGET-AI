"""Application service layer for health and system information."""

from datetime import datetime, timezone

import fastapi

from app.core.config import Settings
from app.schemas.health import HealthResponse
from app.schemas.system import CapabilityStatus, SystemInfoResponse


# Single centralized source of truth for Phase 2.2 backend capabilities.
# database_persistence is "configured" (SQLAlchemy + Alembic + psycopg ready),
# not "available" until a PostgreSQL instance is provisioned and migrated.
PHASE_2_2_CAPABILITIES: tuple[CapabilityStatus, ...] = (
    CapabilityStatus(
        key="api_foundation",
        label="API foundation",
        status="available",
    ),
    CapabilityStatus(
        key="database_persistence",
        label="Database persistence",
        status="configured",
    ),
    CapabilityStatus(
        key="dataset_management",
        label="Dataset management",
        status="configured",
    ),
    CapabilityStatus(
        key="experiment_execution",
        label="Experiment execution",
        status="configured",
    ),
    CapabilityStatus(
        key="pytorch_integration",
        label="PyTorch integration",
        status="configured",
    ),
    CapabilityStatus(
        key="gpu_execution",
        label="GPU execution",
        status="not implemented",
    ),
)


def build_health_response(settings: Settings) -> HealthResponse:
    """Return a live UTC health check payload for the FastAPI application."""
    return HealthResponse(
        status="healthy",
        application=settings.APP_NAME,
        version=settings.APP_VERSION,
        api="operational",
        timestamp=datetime.now(timezone.utc),
    )


def build_system_info_response(settings: Settings) -> SystemInfoResponse:
    """Return backend metadata and centralized capability statuses."""
    return SystemInfoResponse(
        application=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        backend_framework=f"FastAPI {fastapi.__version__}",
        api_version=settings.API_V1_PREFIX,
        capabilities=list(PHASE_2_2_CAPABILITIES),
    )
