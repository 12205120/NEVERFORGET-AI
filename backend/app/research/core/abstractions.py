"""Shared continual-learning domain abstractions and state contracts (Phase 3.1)."""

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any


class ContinualScenario(StrEnum):
    """Standard continual-learning evaluation regimes."""

    TASK_INCREMENTAL = "task_incremental"
    CLASS_INCREMENTAL = "class_incremental"
    DOMAIN_INCREMENTAL = "domain_incremental"


class ModelInitPolicy(StrEnum):
    """How the backbone/classifier parameters are initialized before task 0."""

    SCRATCH_SEEDED = "scratch_seeded"
    FIXED_PRETRAINED_CHECKPOINT = "fixed_pretrained_checkpoint"
    SHARED_INITIAL_STATE_SNAPSHOT = "shared_initial_state_snapshot"


class ImplementationStatus(StrEnum):
    """Honest readiness state for research-engine components."""

    IMPLEMENTED = "implemented"
    CONTRACT_ONLY = "contract_only"
    PLANNED = "planned"
    UNAVAILABLE = "unavailable"


@dataclass(frozen=True)
class TaskTrainingReport:
    """Structured result emitted by an algorithm after training on a single task."""

    task_index: int
    task_id: str
    epochs_completed: int
    train_loss: float | None
    train_accuracy: float | None
    duration_seconds: float | None
    parameter_count: int
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class TaskEvaluationReport:
    """Structured evaluation score on one task after observing a given training stage."""

    stage_index: int
    task_index: int
    task_id: str
    accuracy: float | None
    loss: float | None
    sample_count: int
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class KnowledgeRetentionMeasurement:
    """Standardized continual-learning summary derived from an evaluation matrix."""

    stage_index: int
    average_accuracy: float | None
    backward_transfer: float | None
    forward_transfer: float | None
    forgetting_measure: float | None
    per_task_accuracy: dict[str, float | None]
    per_task_forgetting: dict[str, float | None]
    notes: tuple[str, ...] = ()


@dataclass(frozen=True)
class AlgorithmStateSnapshot:
    """Serializable algorithm-state envelope (tensors + pure metadata only)."""

    algorithm_id: str
    last_completed_task_index: int
    state_dict: dict[str, Any]
    memory_metadata: dict[str, Any] = field(default_factory=dict)
    extra_metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class ResearchRunConfig:
    """
    Validated configuration blueprint binding an experiment run to a sequential
    benchmark protocol, algorithm identifier, memory policy, and seed metadata.
    """

    experiment_name: str
    protocol_id: str
    algorithm_id: str
    scenario: ContinualScenario
    task_sequence_id: str | None
    dataset_id: str | None
    model_id: str
    random_seed: int
    deterministic: bool
    model_init_policy: ModelInitPolicy
    memory_strategy_id: str | None = None
    memory_budget_samples: int | None = None
    epochs_per_task: int = 1
    batch_size: int = 32
    learning_rate: float = 0.001
    algorithm_hyperparameters: dict[str, Any] = field(default_factory=dict)
