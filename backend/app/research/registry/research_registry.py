"""Centralized research registry & configuration validator (Phase 3.1)."""

from typing import Any

from app.research.algorithms.interface import (
    REGISTERED_ALGORITHMS,
    AlgorithmMetadata,
)
from app.research.core.abstractions import ImplementationStatus
from app.research.memory.interface import PLANNED_MEMORY_STRATEGIES, MemoryStrategySpec
from app.research.metrics.definitions import METRIC_DEFINITIONS, MetricDefinitionSpec
from app.research.protocols.benchmark_protocol import (
    BENCHMARK_PROTOCOLS,
    BenchmarkProtocol,
)


def list_protocols() -> list[BenchmarkProtocol]:
    return list(BENCHMARK_PROTOCOLS.values())


def list_algorithms() -> list[AlgorithmMetadata]:
    return list(REGISTERED_ALGORITHMS.values())


def list_metrics() -> list[MetricDefinitionSpec]:
    return list(METRIC_DEFINITIONS.values())


def list_memory_strategies() -> list[MemoryStrategySpec]:
    return list(PLANNED_MEMORY_STRATEGIES.values())


def get_research_capabilities() -> dict[str, Any]:
    return {
        "engine_version": "0.8.0",
        "phase": "3.9",
        "summary": (
            "Rigorous ablation, task-order robustness, memory-budget sweep, causal risk-estimator "
            "validation, failure analysis, and 16-section research reporting across all 5 "
            "algorithms. No novelty or superiority claims."
        ),
        "components": [
            {
                "key": "research_abstractions",
                "label": "Core research abstractions & task contracts",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "benchmark_protocols",
                "label": "Sequential benchmark protocols (Class-IL, Task-IL, Domain-IL)",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "metric_definitions",
                "label": "Metric equations & evaluation matrix evaluators",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "algorithm_interface",
                "label": "ContinualLearningAlgorithm abstract interface",
                "status": ImplementationStatus.CONTRACT_ONLY.value,
            },
            {
                "key": "memory_strategy_interface",
                "label": "MemoryStrategyInterface abstract contract",
                "status": ImplementationStatus.CONTRACT_ONLY.value,
            },
            {
                "key": "naive_finetuning",
                "label": "Naive Fine-tuning sequential baseline",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "experience_replay",
                "label": "Experience Replay bounded memory baseline",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "ewc",
                "label": "Elastic Weight Consolidation (Separate & Online)",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "learning_without_forgetting",
                "label": "Learning without Forgetting (LwF) distillation",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "adaptive_memory",
                "label": "Risk-Aware Adaptive Memory Allocation (RAAMA, experimental)",
                "status": ImplementationStatus.IMPLEMENTED.value,
            },
            {
                "key": "gpu_execution",
                "label": "CUDA GPU acceleration (requires CUDA PyTorch wheel)",
                "status": ImplementationStatus.UNAVAILABLE.value,
            },
        ],
    }


def validate_research_configuration(payload: dict[str, Any]) -> dict[str, Any]:
    """
    Validate a proposed continual-learning research configuration strictly against
    registered protocols, algorithm metadata, scenarios, memory strategies, and
    Phase 2.6 approved PyTorch models.
    """
    errors: list[str] = []
    warnings: list[str] = []

    protocol_id = str(payload.get("protocol_id", "")).strip()
    algorithm_id = str(payload.get("algorithm_id", "")).strip()
    model_id = str(payload.get("model_id", "")).strip()
    memory_strategy_id = str(payload.get("memory_strategy_id") or "none").strip()
    epochs_per_task = payload.get("epochs_per_task", 1)
    batch_size = payload.get("batch_size", 32)
    learning_rate = payload.get("learning_rate", 0.001)
    random_seed = payload.get("random_seed")
    memory_budget = payload.get("memory_budget_samples")

    protocol = BENCHMARK_PROTOCOLS.get(protocol_id)
    if protocol is None:
        errors.append(
            f"Unknown protocol_id '{protocol_id}'. Supported: {', '.join(sorted(BENCHMARK_PROTOCOLS))}."
        )

    algorithm = REGISTERED_ALGORITHMS.get(algorithm_id)
    if algorithm is None:
        errors.append(
            f"Unknown algorithm_id '{algorithm_id}'. Registered: {', '.join(sorted(REGISTERED_ALGORITHMS))}."
        )
    else:
        if protocol is not None and protocol.scenario not in algorithm.supported_scenarios:
            errors.append(
                f"Algorithm '{algorithm.name}' does not support scenario '{protocol.scenario.value}'."
            )
        if not algorithm.implemented:
            warnings.append(
                f"Algorithm '{algorithm.name}' is registered as '{algorithm.status.value}' "
                "and is NOT executable yet (deferred to Phase 3.2+)."
            )

    mem_spec = PLANNED_MEMORY_STRATEGIES.get(memory_strategy_id)
    if mem_spec is None:
        errors.append(
            f"Unknown memory_strategy_id '{memory_strategy_id}'. "
            f"Supported: {', '.join(sorted(PLANNED_MEMORY_STRATEGIES))}."
        )
    else:
        if algorithm and not algorithm.supports_memory_strategy and memory_strategy_id != "none":
            errors.append(
                f"Algorithm '{algorithm.name}' does not support external memory strategy '{memory_strategy_id}'."
            )
        if mem_spec.requires_sample_storage and (
            memory_budget is None or not isinstance(memory_budget, int) or memory_budget < 1
        ):
            errors.append(
                f"Memory strategy '{mem_spec.name}' requires a positive integer memory_budget_samples."
            )
        if mem_spec.status == ImplementationStatus.PLANNED:
            warnings.append(
                f"Memory strategy '{mem_spec.name}' is planned only and not yet executable."
            )

    # Cross-check against Phase 2.6 allowlisted PyTorch model registry without forcing eager import on module load
    approved_models = {"simple_mlp", "logistic_regression", "small_cnn"}
    if model_id not in approved_models:
        errors.append(
            f"Model '{model_id}' is not in the approved Phase 2.6 executable registry "
            f"({', '.join(sorted(approved_models))})."
        )

    if random_seed is None or not isinstance(random_seed, int) or random_seed < 0:
        errors.append("random_seed must be a non-negative integer for reproducible protocols.")
    if not isinstance(epochs_per_task, int) or epochs_per_task < 1 or epochs_per_task > 200:
        errors.append("epochs_per_task must be an integer between 1 and 200.")
    if not isinstance(batch_size, int) or batch_size < 1 or batch_size > 1024:
        errors.append("batch_size must be an integer between 1 and 1024.")
    if not isinstance(learning_rate, (int, float)) or not (0.0 < float(learning_rate) <= 10.0):
        errors.append("learning_rate must be in (0.0, 10.0].")

    is_exec_now = (
        len(errors) == 0
        and algorithm is not None
        and algorithm.implemented is True
    )
    return {
        "valid": len(errors) == 0,
        "executable_now": is_exec_now,
        "errors": errors,
        "warnings": warnings,
        "normalized_config": {
            "protocol_id": protocol_id,
            "algorithm_id": algorithm_id,
            "model_id": model_id,
            "memory_strategy_id": memory_strategy_id,
            "memory_budget_samples": memory_budget,
            "random_seed": random_seed,
            "epochs_per_task": epochs_per_task,
            "batch_size": batch_size,
            "learning_rate": learning_rate,
        }
        if len(errors) == 0
        else None,
    }
