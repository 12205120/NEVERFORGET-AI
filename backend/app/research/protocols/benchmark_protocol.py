"""Reproducible continual-learning benchmark & evaluation protocol definitions."""

from dataclasses import dataclass
from typing import Any

from app.research.core.abstractions import ContinualScenario, ModelInitPolicy


@dataclass(frozen=True)
class BenchmarkProtocol:
    """
    Defines the invariant evaluation contract ensuring different continual-learning
    algorithms can be compared fairly under identical conditions.
    """

    protocol_id: str
    name: str
    version: str
    scenario: ContinualScenario
    description: str
    task_ordering_policy: str
    requires_disjoint_classes: bool
    requires_task_id_at_inference: bool
    train_eval_separation_rule: str
    evaluate_after_each_task: bool
    evaluate_all_prior_tasks: bool
    supports_forward_transfer: bool
    model_init_policy: ModelInitPolicy
    checkpoint_after_each_task: bool
    required_metrics: tuple[str, ...]
    reproducibility_fields: tuple[str, ...]

    def to_dict(self) -> dict[str, Any]:
        return {
            "protocol_id": self.protocol_id,
            "name": self.name,
            "version": self.version,
            "scenario": self.scenario.value,
            "description": self.description,
            "task_ordering_policy": self.task_ordering_policy,
            "requires_disjoint_classes": self.requires_disjoint_classes,
            "requires_task_id_at_inference": self.requires_task_id_at_inference,
            "train_eval_separation_rule": self.train_eval_separation_rule,
            "evaluate_after_each_task": self.evaluate_after_each_task,
            "evaluate_all_prior_tasks": self.evaluate_all_prior_tasks,
            "supports_forward_transfer": self.supports_forward_transfer,
            "model_init_policy": self.model_init_policy.value,
            "checkpoint_after_each_task": self.checkpoint_after_each_task,
            "required_metrics": list(self.required_metrics),
            "reproducibility_fields": list(self.reproducibility_fields),
        }


_COMMON_REPRO_FIELDS: tuple[str, ...] = (
    "protocol_id",
    "protocol_version",
    "random_seed",
    "deterministic_mode",
    "task_sequence_id",
    "task_order",
    "dataset_checksum_sha256",
    "model_id",
    "model_init_policy",
    "algorithm_id",
    "algorithm_hyperparameters",
    "memory_strategy_id",
    "memory_budget",
    "pytorch_version",
    "device_used",
)

_CORE_METRICS: tuple[str, ...] = (
    "average_accuracy",
    "backward_transfer",
    "forgetting_measure",
    "per_task_accuracy",
    "learning_curves",
    "parameter_count",
    "memory_consumption",
)

BENCHMARK_PROTOCOLS: dict[str, BenchmarkProtocol] = {
    "standard_class_il_v1": BenchmarkProtocol(
        protocol_id="standard_class_il_v1",
        name="Standard Class-Incremental Protocol (v1)",
        version="1.0.0",
        scenario=ContinualScenario.CLASS_INCREMENTAL,
        description=(
            "Sequential disjoint class groups evaluated with a shared head and NO "
            "task identity supplied at inference. Full prior-task evaluation runs "
            "immediately after each task."
        ),
        task_ordering_policy="fixed_seeded_order",
        requires_disjoint_classes=True,
        requires_task_id_at_inference=False,
        train_eval_separation_rule="strict_per_task_train_eval_split_no_overlap",
        evaluate_after_each_task=True,
        evaluate_all_prior_tasks=True,
        supports_forward_transfer=False,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
        checkpoint_after_each_task=True,
        required_metrics=_CORE_METRICS,
        reproducibility_fields=_COMMON_REPRO_FIELDS,
    ),
    "standard_task_il_v1": BenchmarkProtocol(
        protocol_id="standard_task_il_v1",
        name="Standard Task-Incremental Protocol (v1)",
        version="1.0.0",
        scenario=ContinualScenario.TASK_INCREMENTAL,
        description=(
            "Sequential tasks where task identity IS supplied at inference time "
            "(e.g., multi-head evaluation). Evaluates all observed tasks after each "
            "stage and optionally supports zero-shot FWT when baseline scores b_j exist."
        ),
        task_ordering_policy="explicit_sequential",
        requires_disjoint_classes=False,
        requires_task_id_at_inference=True,
        train_eval_separation_rule="strict_per_task_train_eval_split_no_overlap",
        evaluate_after_each_task=True,
        evaluate_all_prior_tasks=True,
        supports_forward_transfer=True,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
        checkpoint_after_each_task=True,
        required_metrics=(*_CORE_METRICS, "forward_transfer"),
        reproducibility_fields=_COMMON_REPRO_FIELDS,
    ),
    "standard_domain_il_v1": BenchmarkProtocol(
        protocol_id="standard_domain_il_v1",
        name="Standard Domain-Incremental Protocol (v1)",
        version="1.0.0",
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        description=(
            "Sequential distribution/domain shifts sharing identical output label space "
            "with NO task identity supplied at inference. Tracks accuracy stability and "
            "forgetting across domains."
        ),
        task_ordering_policy="explicit_sequential",
        requires_disjoint_classes=False,
        requires_task_id_at_inference=False,
        train_eval_separation_rule="strict_per_task_train_eval_split_no_overlap",
        evaluate_after_each_task=True,
        evaluate_all_prior_tasks=True,
        supports_forward_transfer=True,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
        checkpoint_after_each_task=True,
        required_metrics=(*_CORE_METRICS, "forward_transfer"),
        reproducibility_fields=_COMMON_REPRO_FIELDS,
    ),
}
