"""Future continual-learning memory-strategy interfaces (Phase 3.1 contract only)."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

from app.research.core.abstractions import ImplementationStatus


@dataclass(frozen=True)
class MemoryUsageReport:
    """Honest accounting of memory consumed by a continual-learning algorithm/buffer."""

    samples_stored: int
    estimated_bytes: int
    parameter_state_bytes: int
    budget_samples: int | None = None
    notes: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "samples_stored": self.samples_stored,
            "estimated_bytes": self.estimated_bytes,
            "parameter_state_bytes": self.parameter_state_bytes,
            "budget_samples": self.budget_samples,
            "notes": self.notes,
        }


@dataclass(frozen=True)
class MemoryStrategySpec:
    strategy_id: str
    name: str
    description: str
    requires_sample_storage: bool
    requires_parameter_snapshot: bool
    status: ImplementationStatus


class MemoryStrategyInterface(ABC):
    """
    Abstract contract for future memory management policies (replay buffers,
    reservoir sampling, importance-weighted allocation).
    NO adaptive memory allocation algorithm is implemented in Phase 3.1.
    """

    @property
    @abstractmethod
    def strategy_id(self) -> str: ...

    @abstractmethod
    def initialize(self, budget_samples: int | None, seed: int | None) -> None: ...

    @abstractmethod
    def update_after_task(self, task_index: int, task_data: Any) -> None: ...

    @abstractmethod
    def sample_batch(self, batch_size: int) -> Any: ...

    @abstractmethod
    def report_usage(self) -> MemoryUsageReport: ...


PLANNED_MEMORY_STRATEGIES: dict[str, MemoryStrategySpec] = {
    "none": MemoryStrategySpec(
        strategy_id="none",
        name="No External Memory",
        description="Zero exemplar buffer or parameter importance snapshot retained.",
        requires_sample_storage=False,
        requires_parameter_snapshot=False,
        status=ImplementationStatus.CONTRACT_ONLY,
    ),
    "uniform_replay_buffer": MemoryStrategySpec(
        strategy_id="uniform_replay_buffer",
        name="Uniform Experience Replay Buffer",
        description="Fixed-budget exemplar buffer storing historical task samples (planned).",
        requires_sample_storage=True,
        requires_parameter_snapshot=False,
        status=ImplementationStatus.PLANNED,
    ),
    "reservoir_sampling": MemoryStrategySpec(
        strategy_id="reservoir_sampling",
        name="Reservoir Sampling Memory",
        description="Stream-balanced fixed-budget exemplar retention policy (planned).",
        requires_sample_storage=True,
        requires_parameter_snapshot=False,
        status=ImplementationStatus.PLANNED,
    ),
    "parameter_importance": MemoryStrategySpec(
        strategy_id="parameter_importance",
        name="Parameter Importance Snapshot",
        description="Stores anchor weights and diagonal importance estimates (planned).",
        requires_sample_storage=False,
        requires_parameter_snapshot=True,
        status=ImplementationStatus.PLANNED,
    ),
}
