"""Abstract continual-learning algorithm interface & planned metadata catalog."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

from app.research.core.abstractions import (
    AlgorithmStateSnapshot,
    ContinualScenario,
    ImplementationStatus,
    ResearchRunConfig,
    TaskEvaluationReport,
    TaskTrainingReport,
)
from app.research.memory.interface import MemoryUsageReport
from app.research.tasks.task_definition import ResearchTask


@dataclass(frozen=True)
class AlgorithmMetadata:
    """
    Declarative registry metadata for continual-learning algorithms.
    NOTE: In Phase 3.1 ALL research algorithms are marked 'planned' (implemented=False).
    """

    algorithm_id: str
    name: str
    family: str
    description: str
    supported_scenarios: tuple[ContinualScenario, ...]
    supports_memory_strategy: bool
    default_hyperparameters: dict[str, Any]
    status: ImplementationStatus
    implemented: bool

    def to_dict(self) -> dict[str, Any]:
        return {
            "algorithm_id": self.algorithm_id,
            "name": self.name,
            "family": self.family,
            "description": self.description,
            "supported_scenarios": [s.value for s in self.supported_scenarios],
            "supports_memory_strategy": self.supports_memory_strategy,
            "default_hyperparameters": dict(self.default_hyperparameters),
            "status": self.status.value,
            "implemented": self.implemented,
        }


class ContinualLearningAlgorithm(ABC):
    """
    Common abstract contract every future continual-learning algorithm must implement
    to execute inside the NEVERFORGET AI benchmark protocol.
    """

    @property
    @abstractmethod
    def algorithm_id(self) -> str: ...

    @abstractmethod
    def initialize(self, config: ResearchRunConfig, initial_model_state: dict[str, Any]) -> None:
        """Prepare model, optimizer, seed state, and optional memory policy."""

    @abstractmethod
    def train_on_task(
        self,
        task: ResearchTask,
        train_data: Any,
        context: dict[str, Any] | None = None,
    ) -> TaskTrainingReport:
        """Execute training on the current sequential task and return structured stats."""

    @abstractmethod
    def after_task_complete(self, task: ResearchTask, train_data: Any) -> None:
        """Consolidation hook (e.g., update replay buffer, Fisher matrix, distillation teacher)."""

    @abstractmethod
    def evaluate_on_task(
        self,
        task: ResearchTask,
        eval_data: Any,
        stage_index: int,
    ) -> TaskEvaluationReport:
        """Evaluate current model state on any specified task without mutating parameters."""

    @abstractmethod
    def save_state(self) -> AlgorithmStateSnapshot:
        """Return a serializable snapshot of model and algorithm-specific state."""

    @abstractmethod
    def load_state(self, snapshot: AlgorithmStateSnapshot) -> None:
        """Restore algorithm state from a previously saved snapshot."""

    @abstractmethod
    def report_memory_usage(self) -> MemoryUsageReport:
        """Report honest memory usage (exemplars stored, parameter snapshots, estimated bytes)."""


_ALL_SCENARIOS = (
    ContinualScenario.TASK_INCREMENTAL,
    ContinualScenario.CLASS_INCREMENTAL,
    ContinualScenario.DOMAIN_INCREMENTAL,
)

# Phase 3.8: all 4 baselines + experimental risk_aware_adaptive_memory (RAAMA) implemented!
REGISTERED_ALGORITHMS: dict[str, AlgorithmMetadata] = {
    "naive_finetuning": AlgorithmMetadata(
        algorithm_id="naive_finetuning",
        name="Naive Fine-tuning (Baseline)",
        family="Baseline",
        description=(
            "Sequential training on one shared model with fresh optimizer per task "
            "and zero anti-forgetting mitigation (Phase 3.3 reference baseline)."
        ),
        supported_scenarios=_ALL_SCENARIOS,
        supports_memory_strategy=False,
        default_hyperparameters={"optimizer_policy": "fresh_optimizer_per_task"},
        status=ImplementationStatus.IMPLEMENTED,
        implemented=True,
    ),
    "experience_replay": AlgorithmMetadata(
        algorithm_id="experience_replay",
        name="Experience Replay",
        family="Replay",
        description=(
            "A memory-based continual-learning baseline that reuses selected examples "
            "from previous tasks during training on new tasks."
        ),
        supported_scenarios=_ALL_SCENARIOS,
        supports_memory_strategy=True,
        default_hyperparameters={
            "memory_capacity": 40,
            "selection_strategy": "reservoir_sampling",
            "replay_ratio": 1.0,
        },
        status=ImplementationStatus.IMPLEMENTED,
        implemented=True,
    ),
    "ewc": AlgorithmMetadata(
        algorithm_id="ewc",
        name="Elastic Weight Consolidation",
        family="Regularization",
        description=(
            "A regularization-based continual-learning algorithm that penalizes changes "
            "to parameters important for previously learned tasks."
        ),
        supported_scenarios=_ALL_SCENARIOS,
        supports_memory_strategy=True,
        default_hyperparameters={
            "ewc_strategy": "separate",
            "ewc_lambda": 100.0,
            "online_decay": 0.9,
        },
        status=ImplementationStatus.IMPLEMENTED,
        implemented=True,
    ),
    "learning_without_forgetting": AlgorithmMetadata(
        algorithm_id="learning_without_forgetting",
        name="Learning without Forgetting (LwF)",
        family="Distillation",
        description=(
            "A knowledge-distillation-based continual-learning method that encourages the "
            "updated model to preserve previous model behavior while learning new tasks."
        ),
        supported_scenarios=(
            ContinualScenario.DOMAIN_INCREMENTAL,
            ContinualScenario.TASK_INCREMENTAL,
        ),
        supports_memory_strategy=False,
        default_hyperparameters={"temperature": 2.0, "distill_weight": 1.0},
        status=ImplementationStatus.IMPLEMENTED,
        implemented=True,
    ),
    "risk_aware_adaptive_memory": AlgorithmMetadata(
        algorithm_id="risk_aware_adaptive_memory",
        name="Risk-Aware Adaptive Memory Allocation (RAAMA)",
        family="Adaptive Replay (Experimental)",
        description=(
            "Experimental hypothesis allocating a fixed replay budget dynamically using "
            "smoothed retained-probe degradation proxies. Not claimed novel or superior."
        ),
        supported_scenarios=_ALL_SCENARIOS,
        supports_memory_strategy=True,
        default_hyperparameters={
            "memory_capacity": 30,
            "policy_type": "risk_aware",
            "risk_smoothing_beta": 0.5,
            "risk_sensitivity": 1.0,
            "min_quota_per_task": 1,
            "enable_task_age": False,
            "update_frequency": 1,
            "enable_dynamic_rebalancing": True,
        },
        status=ImplementationStatus.IMPLEMENTED,
        implemented=True,
    ),
}
