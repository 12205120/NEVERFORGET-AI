"""System information route."""

from fastapi import APIRouter, Depends, status

from app.core.config import Settings, get_settings
from app.schemas.system import (
    HardwareInfoResponse,
    RegisteredModelSpecSchema,
    SystemInfoResponse,
)
from app.services.system_service import build_system_info_response


router = APIRouter(prefix="/system", tags=["System"])


@router.get(
    "/info",
    response_model=SystemInfoResponse,
    status_code=status.HTTP_200_OK,
    summary="System Information",
    description=(
        "Returns backend metadata and honest capability statuses for the current "
        "phase without probing hardware or claiming unimplemented integrations."
    ),
)
def get_system_info(settings: Settings = Depends(get_settings)) -> SystemInfoResponse:
    """Return centralized backend metadata and capability flags."""
    return build_system_info_response(settings)


@router.get(
    "/hardware",
    response_model=HardwareInfoResponse,
    status_code=status.HTTP_200_OK,
    summary="Runtime Hardware & PyTorch Device Detection",
    description=(
        "Performs live PyTorch runtime checks for CPU/CUDA availability without "
        "exposing sensitive host details or inferring CUDA from OS drivers alone."
    ),
)
def get_system_hardware() -> HardwareInfoResponse:
    from app.ml.device_manager import probe_hardware  # noqa: PLC0415

    info = probe_hardware()
    return HardwareInfoResponse(**info.to_dict())


@router.get(
    "/ml-models",
    response_model=list[RegisteredModelSpecSchema],
    status_code=status.HTTP_200_OK,
    summary="List Registered Executable PyTorch Models",
)
def get_registered_ml_models() -> list[RegisteredModelSpecSchema]:
    from app.ml.model_registry import list_registered_models  # noqa: PLC0415

    return [RegisteredModelSpecSchema(**spec.to_dict()) for spec in list_registered_models()]
