"""System information response schemas."""

from typing import Literal

from pydantic import BaseModel, Field


CapabilityState = Literal["available", "configured", "not implemented"]


class CapabilityStatus(BaseModel):
    """Single backend capability status reported honestly without probing hardware."""

    key: str = Field(..., description="Machine-readable capability identifier.")
    label: str = Field(..., description="Human-readable capability name.")
    status: CapabilityState = Field(..., description="Current implementation state.")


class SystemInfoResponse(BaseModel):
    """Metadata describing the current backend phase and implemented capabilities."""

    application: str = Field(..., description="Configured application name.")
    version: str = Field(..., description="Configured application version.")
    environment: str = Field(..., description="Active deployment environment name.")
    backend_framework: str = Field(..., description="Primary backend web framework.")
    api_version: str = Field(..., description="Active versioned API path prefix.")
    capabilities: list[CapabilityStatus] = Field(
        ...,
        description="Honest capability matrix reflecting the current backend phase.",
    )


class GpuDeviceInfoSchema(BaseModel):
    index: int
    name: str
    total_memory_bytes: int | None = None
    allocated_memory_bytes: int | None = None
    reserved_memory_bytes: int | None = None


class HardwareInfoResponse(BaseModel):
    """Runtime PyTorch CPU/CUDA detection payload (no sensitive host paths/secrets)."""

    pytorch_installed: bool
    pytorch_version: str | None = None
    cpu_available: bool
    cuda_available: bool
    cuda_version: str | None = None
    gpu_count: int
    gpus: list[GpuDeviceInfoSchema]
    default_device: str
    device_note: str
    probe_error: str | None = None


class RegisteredModelSpecSchema(BaseModel):
    """Metadata for an explicitly registered PyTorch model implementation."""

    model_id: str
    name: str
    description: str
    supported_tasks: list[str]
    input_format: str
    output_format: str
    default_hyperparameters: dict[str, object]
