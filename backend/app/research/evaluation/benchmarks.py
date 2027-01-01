"""Extensible local/synthetic benchmark registry for reproducible evaluation (Phase 3.7).

NO automatic external dataset downloads. NO fabricated/cached benchmark results.
"""

from dataclasses import dataclass
from typing import Any

import numpy as np


@dataclass(frozen=True)
class BenchmarkDefinition:
    benchmark_id: str
    name: str
    description: str
    scenario: str
    task_type: str
    metric_name: str
    metric_direction: str
    input_dim: int
    output_dim: int
    class_labels: tuple[str, ...] | None
    task_names: tuple[str, ...]
    supported_algorithms: tuple[str, ...]
    default_model_id: str
    default_model_hyperparameters: dict[str, Any]
    default_epochs_per_task: int
    default_batch_size: int
    default_learning_rate: float
    default_seeds: tuple[int, ...]
    data_source: str
    notes: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "benchmark_id": self.benchmark_id,
            "name": self.name,
            "description": self.description,
            "scenario": self.scenario,
            "task_type": self.task_type,
            "metric_name": self.metric_name,
            "metric_direction": self.metric_direction,
            "input_dim": self.input_dim,
            "output_dim": self.output_dim,
            "class_labels": list(self.class_labels) if self.class_labels else None,
            "task_names": list(self.task_names),
            "supported_algorithms": list(self.supported_algorithms),
            "default_model_id": self.default_model_id,
            "default_model_hyperparameters": dict(self.default_model_hyperparameters),
            "default_epochs_per_task": self.default_epochs_per_task,
            "default_batch_size": self.default_batch_size,
            "default_learning_rate": self.default_learning_rate,
            "default_seeds": list(self.default_seeds),
            "data_source": self.data_source,
            "notes": self.notes,
        }


BENCHMARK_REGISTRY: dict[str, BenchmarkDefinition] = {
    "synthetic_domain_il_shifted_2task": BenchmarkDefinition(
        benchmark_id="synthetic_domain_il_shifted_2task",
        name="Synthetic Shifted Binary Domain-IL (2 Tasks)",
        description=(
            "Controlled R^4 Gaussian binary classification with cue inversion on dims 0-1 "
            "and shared informative cues on dims 2-3. Compatible with ALL FOUR algorithms."
        ),
        scenario="domain_incremental",
        task_type="classification",
        metric_name="accuracy",
        metric_direction="higher_is_better",
        input_dim=4,
        output_dim=2,
        class_labels=("d0", "d1"),
        task_names=("domain_t0", "domain_t1"),
        supported_algorithms=(
            "naive_finetuning",
            "experience_replay",
            "ewc",
            "learning_without_forgetting",
            "risk_aware_adaptive_memory",
        ),
        default_model_id="simple_mlp",
        default_model_hyperparameters={"hidden_dims": [32, 16]},
        default_epochs_per_task=10,
        default_batch_size=16,
        default_learning_rate=0.01,
        default_seeds=(42, 43, 44, 45, 46),
        data_source="synthetic_deterministic_numpy",
        notes="Primary 4-way benchmark because shared class semantics hold across both tasks.",
    ),
    "synthetic_class_il_disjoint_2task": BenchmarkDefinition(
        benchmark_id="synthetic_class_il_disjoint_2task",
        name="Synthetic Disjoint Class-IL (2 Tasks, 4 Classes)",
        description=(
            "Noisy overlapping R^4 Gaussian clusters split into disjoint class pairs "
            "(c0,c1) then (c2,c3). LwF is intentionally excluded because disjoint Class-IL "
            "distillation is not implemented in Phase 3.6."
        ),
        scenario="class_incremental",
        task_type="classification",
        metric_name="accuracy",
        metric_direction="higher_is_better",
        input_dim=4,
        output_dim=4,
        class_labels=("c0", "c1", "c2", "c3"),
        task_names=("class_t0", "class_t1"),
        supported_algorithms=(
            "naive_finetuning",
            "experience_replay",
            "ewc",
            "risk_aware_adaptive_memory",
        ),
        default_model_id="simple_mlp",
        default_model_hyperparameters={"hidden_dims": [32, 16]},
        default_epochs_per_task=10,
        default_batch_size=16,
        default_learning_rate=0.01,
        default_seeds=(42, 43, 44, 45, 46),
        data_source="synthetic_deterministic_numpy",
        notes="Demonstrates non-saturated empirical Fisher behavior in noisy Class-IL.",
    ),
    "synthetic_regression_domain_il_2task": BenchmarkDefinition(
        benchmark_id="synthetic_regression_domain_il_2task",
        name="Synthetic Shifted Regression Domain-IL (2 Tasks)",
        description=(
            "Two-task linear-shift tabular regression evaluated using bounded normalized "
            "score 1/(1+RMSE) (higher_is_better) alongside raw MSE, RMSE, MAE, and R^2."
        ),
        scenario="domain_incremental",
        task_type="regression",
        metric_name="normalized_rmse_score",
        metric_direction="higher_is_better",
        input_dim=3,
        output_dim=1,
        class_labels=None,
        task_names=("reg_t0", "reg_t1"),
        supported_algorithms=(
            "naive_finetuning",
            "experience_replay",
            "risk_aware_adaptive_memory",
        ),
        default_model_id="simple_mlp",
        default_model_hyperparameters={"hidden_dims": [32, 16]},
        default_epochs_per_task=12,
        default_batch_size=16,
        default_learning_rate=0.02,
        default_seeds=(42, 43, 44),
        data_source="synthetic_deterministic_numpy",
        notes="EWC and LwF are excluded because Phase 3.5/3.6 support classification only.",
    ),
    "synthetic_domain_il_heterogeneous_3task": BenchmarkDefinition(
        benchmark_id="synthetic_domain_il_heterogeneous_3task",
        name="Synthetic Heterogeneous Domain-IL (3 Tasks)",
        description=(
            "Three-task R^4 binary Domain-IL with asymmetric task interference: Task 0 "
            "experiences strong reversal under Task 2 while Task 1 stays moderately aligned. "
            "Designed specifically to test dynamic RAAMA quota reallocation across T>=3 tasks."
        ),
        scenario="domain_incremental",
        task_type="classification",
        metric_name="accuracy",
        metric_direction="higher_is_better",
        input_dim=4,
        output_dim=2,
        class_labels=("d0", "d1"),
        task_names=("het_t0", "het_t1", "het_t2"),
        supported_algorithms=(
            "naive_finetuning",
            "experience_replay",
            "ewc",
            "learning_without_forgetting",
            "risk_aware_adaptive_memory",
        ),
        default_model_id="simple_mlp",
        default_model_hyperparameters={"hidden_dims": [32, 16]},
        default_epochs_per_task=10,
        default_batch_size=16,
        default_learning_rate=0.015,
        default_seeds=(42, 43, 44, 45, 46),
        data_source="synthetic_deterministic_numpy",
        notes="All 5 algorithms supported under shared binary output head.",
    ),
}


def list_benchmarks() -> list[BenchmarkDefinition]:
    return list(BENCHMARK_REGISTRY.values())


def get_benchmark(benchmark_id: str) -> BenchmarkDefinition:
    spec = BENCHMARK_REGISTRY.get(benchmark_id)
    if spec is None:
        raise KeyError(
            f"Unknown benchmark_id '{benchmark_id}'. Available: {', '.join(sorted(BENCHMARK_REGISTRY))}."
        )
    return spec


def generate_benchmark_data(
    benchmark_id: str,
    seed: int,
) -> list[tuple[tuple[np.ndarray, np.ndarray], tuple[np.ndarray, np.ndarray], tuple[np.ndarray, np.ndarray]]]:
    """Deterministically generate train/val/test tuples for built-in synthetic benchmarks."""
    def _split(X: np.ndarray, y: np.ndarray, rng: np.random.Generator):
        perm = rng.permutation(len(X))
        X, y = X[perm], y[perm]
        n_tr = int(0.6 * len(X))
        n_va = int(0.2 * len(X))
        n_end = n_tr + n_va
        return (X[:n_tr], y[:n_tr]), (X[n_tr:n_end], y[n_tr:n_end]), (X[n_end:], y[n_end:])

    if benchmark_id == "synthetic_domain_il_shifted_2task":
        def _gen(mu0: list[float], mu1: list[float], s: int):
            rng = np.random.default_rng(s)
            x0 = rng.normal(mu0, 1.0, size=(100, 4)).astype(np.float32)
            x1 = rng.normal(mu1, 1.0, size=(100, 4)).astype(np.float32)
            X = np.vstack([x0, x1])
            y = np.concatenate([np.zeros(100, dtype=np.int64), np.ones(100, dtype=np.int64)])
            return _split(X, y, rng)

        return [
            _gen([-1.2, 0.0, -0.8, 0.0], [1.2, 0.0, 0.8, 0.0], seed * 10 + 1),
            _gen([1.2, -1.0, -0.8, 0.0], [-1.2, 1.0, 0.8, 0.0], seed * 10 + 2),
        ]

    if benchmark_id == "synthetic_class_il_disjoint_2task":
        def _gen_c(centers: list[list[float]], labels: list[int], s: int):
            rng = np.random.default_rng(s)
            xs, ys = [], []
            for c, lbl in zip(centers, labels, strict=True):
                xs.append(rng.normal(c, 1.0, size=(100, 4)).astype(np.float32))
                ys.append(np.full(100, lbl, dtype=np.int64))
            return _split(np.vstack(xs), np.concatenate(ys), rng)

        return [
            _gen_c([[-1.0, -1.0, 0.5, -0.5], [1.0, -1.0, -0.5, 0.5]], [0, 1], seed * 10 + 1),
            _gen_c([[-1.0, 1.0, 0.5, 0.5], [1.0, 1.0, -0.5, -0.5]], [2, 3], seed * 10 + 2),
        ]

    if benchmark_id == "synthetic_regression_domain_il_2task":
        def _gen_r(weights: list[float], s: int):
            rng = np.random.default_rng(s)
            X = rng.uniform(-1.5, 1.5, size=(160, 3)).astype(np.float32)
            w = np.asarray(weights, dtype=np.float32)
            noise = rng.normal(0.0, 0.15, size=(160,)).astype(np.float32)
            y = (X @ w + noise).astype(np.float32)
            return _split(X, y, rng)

        return [
            _gen_r([1.5, -0.8, 0.5], seed * 10 + 1),
            _gen_r([-0.8, 1.5, 0.5], seed * 10 + 2),
        ]

    if benchmark_id == "synthetic_domain_il_heterogeneous_3task":
        def _gen_h(mu0: list[float], mu1: list[float], s: int):
            rng = np.random.default_rng(s)
            x0 = rng.normal(mu0, 0.9, size=(100, 4)).astype(np.float32)
            x1 = rng.normal(mu1, 0.9, size=(100, 4)).astype(np.float32)
            X = np.vstack([x0, x1])
            y = np.concatenate([np.zeros(100, dtype=np.int64), np.ones(100, dtype=np.int64)])
            return _split(X, y, rng)

        return [
            _gen_h([-1.5, 0.0, -0.6, 0.0], [1.5, 0.0, 0.6, 0.0], seed * 10 + 1),
            _gen_h([0.2, -1.5, -0.6, 0.0], [-0.2, 1.5, 0.6, 0.0], seed * 10 + 2),
            _gen_h([1.6, 0.4, -0.5, 0.2], [-1.6, -0.4, 0.5, -0.2], seed * 10 + 3),
        ]

    raise KeyError(f"No synthetic generator registered for benchmark_id '{benchmark_id}'.")
