"""Controlled random seed and determinism configuration (Phase 2.6)."""

from dataclasses import dataclass
import random
from typing import Any


@dataclass(frozen=True)
class SeedState:
    seed: int | None
    deterministic: bool
    python_seeded: bool
    numpy_seeded: bool
    torch_cpu_seeded: bool
    torch_cuda_seeded: bool
    bitwise_reproducibility_guaranteed: bool
    note: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "seed": self.seed,
            "deterministic": self.deterministic,
            "python_seeded": self.python_seeded,
            "numpy_seeded": self.numpy_seeded,
            "torch_cpu_seeded": self.torch_cpu_seeded,
            "torch_cuda_seeded": self.torch_cuda_seeded,
            "bitwise_reproducibility_guaranteed": self.bitwise_reproducibility_guaranteed,
            "note": self.note,
        }


def configure_random_seed(seed: int | None, deterministic: bool = False) -> SeedState:
    """
    Seed Python random, NumPy, PyTorch CPU, and CUDA RNGs (when available).
    Honesty note: never claims strict bitwise reproducibility across hardware/drivers.
    """
    python_seeded = False
    numpy_seeded = False
    torch_cpu_seeded = False
    torch_cuda_seeded = False

    if seed is not None:
        if not isinstance(seed, int) or seed < 0 or seed > 2**32 - 1:
            raise ValueError("random_seed must be an integer between 0 and 4294967295.")
        random.seed(seed)
        python_seeded = True

        try:
            import numpy as np  # noqa: PLC0415

            np.random.seed(seed)
            numpy_seeded = True
        except Exception:
            pass

        import torch  # noqa: PLC0415

        torch.manual_seed(seed)
        torch_cpu_seeded = True
        try:
            if torch.cuda.is_available():
                torch.cuda.manual_seed_all(seed)
                torch_cuda_seeded = True
        except Exception:
            torch_cuda_seeded = False

    import torch  # noqa: PLC0415

    if deterministic:
        try:
            torch.use_deterministic_algorithms(True, warn_only=True)
        except Exception:
            pass
        if hasattr(torch.backends, "cudnn"):
            torch.backends.cudnn.deterministic = True
            torch.backends.cudnn.benchmark = False
        note = (
            "Deterministic mode enabled (use_deterministic_algorithms(warn_only=True), "
            "cudnn.deterministic=True, cudnn.benchmark=False). May reduce throughput on GPU; "
            "bitwise reproducibility across differing hardware/library builds is NOT guaranteed."
        )
    else:
        try:
            torch.use_deterministic_algorithms(False)
        except Exception:
            pass
        note = (
            "Standard RNG seeding applied without strict deterministic algorithm enforcement. "
            "Bitwise reproducibility is NOT guaranteed."
        )

    return SeedState(
        seed=seed,
        deterministic=deterministic,
        python_seeded=python_seeded,
        numpy_seeded=numpy_seeded,
        torch_cpu_seeded=torch_cpu_seeded,
        torch_cuda_seeded=torch_cuda_seeded,
        bitwise_reproducibility_guaranteed=False,
        note=note,
    )
