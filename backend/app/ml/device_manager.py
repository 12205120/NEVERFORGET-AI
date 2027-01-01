"""PyTorch hardware detection and safe device selection (Phase 2.6)."""

from dataclasses import dataclass
from typing import Any


class DeviceSelectionError(Exception):
    """Raised when the requested execution device is invalid or unavailable."""


@dataclass(frozen=True)
class GpuDeviceInfo:
    index: int
    name: str
    total_memory_bytes: int | None
    allocated_memory_bytes: int | None
    reserved_memory_bytes: int | None


@dataclass(frozen=True)
class HardwareInfo:
    pytorch_installed: bool
    pytorch_version: str | None
    cpu_available: bool
    cuda_available: bool
    cuda_version: str | None
    gpu_count: int
    gpus: tuple[GpuDeviceInfo, ...]
    default_device: str
    device_note: str
    probe_error: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "pytorch_installed": self.pytorch_installed,
            "pytorch_version": self.pytorch_version,
            "cpu_available": self.cpu_available,
            "cuda_available": self.cuda_available,
            "cuda_version": self.cuda_version,
            "gpu_count": self.gpu_count,
            "gpus": [
                {
                    "index": g.index,
                    "name": g.name,
                    "total_memory_bytes": g.total_memory_bytes,
                    "allocated_memory_bytes": g.allocated_memory_bytes,
                    "reserved_memory_bytes": g.reserved_memory_bytes,
                }
                for g in self.gpus
            ],
            "default_device": self.default_device,
            "device_note": self.device_note,
            "probe_error": self.probe_error,
        }


def probe_hardware() -> HardwareInfo:
    """
    Inspect runtime PyTorch CPU/CUDA availability honestly.
    Never infers CUDA support from OS drivers or GPU names alone.
    """
    try:
        import torch  # noqa: PLC0415
    except Exception as exc:
        return HardwareInfo(
            pytorch_installed=False,
            pytorch_version=None,
            cpu_available=True,
            cuda_available=False,
            cuda_version=None,
            gpu_count=0,
            gpus=(),
            default_device="cpu",
            device_note="PyTorch is not installed in the active backend environment.",
            probe_error=type(exc).__name__,
        )

    pytorch_version = str(getattr(torch, "__version__", "unknown"))
    cuda_available = False
    cuda_version: str | None = None
    gpu_count = 0
    gpus: list[GpuDeviceInfo] = []
    probe_error: str | None = None

    try:
        cuda_version = torch.version.cuda
        cuda_available = bool(torch.cuda.is_available())
        if cuda_available:
            gpu_count = int(torch.cuda.device_count())
            for idx in range(gpu_count):
                name = str(torch.cuda.get_device_name(idx))
                total_mem: int | None = None
                alloc_mem: int | None = None
                res_mem: int | None = None
                try:
                    props = torch.cuda.get_device_properties(idx)
                    total_mem = int(props.total_memory)
                    alloc_mem = int(torch.cuda.memory_allocated(idx))
                    res_mem = int(torch.cuda.memory_reserved(idx))
                except Exception:
                    pass
                gpus.append(
                    GpuDeviceInfo(
                        index=idx,
                        name=name,
                        total_memory_bytes=total_mem,
                        allocated_memory_bytes=alloc_mem,
                        reserved_memory_bytes=res_mem,
                    )
                )
    except Exception as exc:
        cuda_available = False
        gpu_count = 0
        gpus = []
        probe_error = f"CUDA runtime probe failed: {type(exc).__name__}"

    if cuda_available and gpu_count > 0:
        default_device = "cuda"
        device_note = (
            f"PyTorch {pytorch_version} detected {gpu_count} usable CUDA device(s) "
            f"(CUDA runtime {cuda_version or 'unknown'})."
        )
    else:
        default_device = "cpu"
        if cuda_version is None:
            device_note = (
                f"PyTorch {pytorch_version} is installed as a CPU build "
                "(CUDA runtime not bundled). CPU execution is active; install a "
                "CUDA-enabled PyTorch wheel to run GPU workloads."
            )
        else:
            device_note = (
                f"PyTorch {pytorch_version} (CUDA {cuda_version}) reports no usable "
                "CUDA device at runtime. Falling back to CPU execution."
            )

    return HardwareInfo(
        pytorch_installed=True,
        pytorch_version=pytorch_version,
        cpu_available=True,
        cuda_available=cuda_available and gpu_count > 0,
        cuda_version=cuda_version,
        gpu_count=gpu_count,
        gpus=tuple(gpus),
        default_device=default_device,
        device_note=device_note,
        probe_error=probe_error,
    )


def select_device(preference: str = "auto") -> Any:
    """
    Resolve an execution device ('auto', 'cpu', or 'cuda') using live PyTorch checks.
    Raises DeviceSelectionError if 'cuda' is explicitly requested when unavailable.
    """
    import torch  # noqa: PLC0415

    normalized = preference.strip().lower()
    if normalized not in {"auto", "cpu", "cuda"}:
        raise DeviceSelectionError(
            f"Unsupported device preference '{preference}'. Choose 'auto', 'cpu', or 'cuda'."
        )

    if normalized == "cpu":
        return torch.device("cpu")

    cuda_ok = False
    try:
        cuda_ok = bool(torch.cuda.is_available()) and int(torch.cuda.device_count()) > 0
    except Exception:
        cuda_ok = False

    if normalized == "cuda":
        if not cuda_ok:
            raise DeviceSelectionError(
                "CUDA was explicitly requested, but PyTorch reports CUDA is unavailable "
                "in this runtime environment. Select 'cpu' or 'auto', or install a "
                "CUDA-compatible PyTorch build."
            )
        return torch.device("cuda:0")

    # 'auto'
    return torch.device("cuda:0" if cuda_ok else "cpu")
