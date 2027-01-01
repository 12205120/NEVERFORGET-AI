"""Mathematically explicit continual-learning metric definitions & evaluators."""

from dataclasses import dataclass
import math
from typing import Any

from app.research.core.abstractions import KnowledgeRetentionMeasurement


ALLOWED_METRIC_DIRECTIONS: frozenset[str] = frozenset({"higher_is_better", "lower_is_better"})


class MetricValidationError(ValueError):
    """Raised when an evaluation matrix or metric direction violates contract rules."""


@dataclass(frozen=True)
class MetricDefinitionSpec:
    metric_id: str
    name: str
    symbol: str
    formula: str
    interpretation: str
    unit: str
    requires_prior_tasks: bool
    requires_baseline_vector: bool
    limitations: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "metric_id": self.metric_id,
            "name": self.name,
            "symbol": self.symbol,
            "formula": self.formula,
            "interpretation": self.interpretation,
            "unit": self.unit,
            "requires_prior_tasks": self.requires_prior_tasks,
            "requires_baseline_vector": self.requires_baseline_vector,
            "limitations": self.limitations,
        }


METRIC_DEFINITIONS: dict[str, MetricDefinitionSpec] = {
    "average_accuracy": MetricDefinitionSpec(
        metric_id="average_accuracy",
        name="Average Accuracy",
        symbol="A_T",
        formula="A_T = (1 / (T + 1)) * sum_{j=0}^{T} R_{T, j}",
        interpretation="Mean accuracy across all tasks observed up through stage T.",
        unit="ratio [0, 1]",
        requires_prior_tasks=False,
        requires_baseline_vector=False,
        limitations="Weights every task equally regardless of sample count or task difficulty.",
    ),
    "backward_transfer": MetricDefinitionSpec(
        metric_id="backward_transfer",
        name="Backward Transfer",
        symbol="BWT_T",
        formula="BWT_T = (1 / T) * sum_{j=0}^{T-1} (R_{T, j} - R_{j, j})",
        interpretation="Negative values indicate forgetting relative to initial post-task performance; positive indicates retroactive improvement.",
        unit="delta [-1, 1]",
        requires_prior_tasks=True,
        requires_baseline_vector=False,
        limitations="Undefined for T = 0. Uses R_{j,j}, which misses intermediate peaks.",
    ),
    "forgetting_measure": MetricDefinitionSpec(
        metric_id="forgetting_measure",
        name="Forgetting Measure",
        symbol="F_T",
        formula="f_j^{(T)} = max_{k in {j..T-1}} R_{k, j} - R_{T, j};  F_T = (1 / T) * sum_{j=0}^{T-1} f_j^{(T)}",
        interpretation="Signed mean drop from each prior task's highest previously observed score (positive = forgetting).",
        unit="delta [-1, 1]",
        requires_prior_tasks=True,
        requires_baseline_vector=False,
        limitations="Undefined for T = 0. Some papers clamp f_j^{(T)} >= 0; this engine preserves signed values and documents the convention.",
    ),
    "forward_transfer": MetricDefinitionSpec(
        metric_id="forward_transfer",
        name="Forward Transfer",
        symbol="FWT",
        formula="FWT = (1 / (N - 1)) * sum_{j=1}^{N-1} (R_{j-1, j} - b_j)",
        interpretation="Zero-shot gain on future unobserved task j relative to scratch/random baseline b_j.",
        unit="delta [-1, 1]",
        requires_prior_tasks=True,
        requires_baseline_vector=True,
        limitations="Requires upper-triangular evaluations R_{j-1,j} and valid reference scores b_j; returns None otherwise.",
    ),
    "per_task_accuracy": MetricDefinitionSpec(
        metric_id="per_task_accuracy",
        name="Per-Task Accuracy",
        symbol="R_{T, j}",
        formula="R_{T, j} = eval_accuracy(theta_T, D_eval^{(j)})",
        interpretation="Individual task score at evaluation stage T.",
        unit="ratio [0, 1]",
        requires_prior_tasks=False,
        requires_baseline_vector=False,
        limitations="Sensitive to class imbalance unless paired with macro-F1.",
    ),
    "learning_curves": MetricDefinitionSpec(
        metric_id="learning_curves",
        name="Learning Curves",
        symbol="{A_t}_{t=0}^{T}",
        formula="[(t, A_t) for t in 0..T]",
        interpretation="Trajectory of average observed accuracy across sequential stages.",
        unit="series",
        requires_prior_tasks=False,
        requires_baseline_vector=False,
        limitations="Hides per-task trade-offs when inspected without R_{t,j}.",
    ),
    "parameter_count": MetricDefinitionSpec(
        metric_id="parameter_count",
        name="Model Parameter Count",
        symbol="|theta|",
        formula="sum(p.numel() for p in model.parameters())",
        interpretation="Total model capacity for fair comparison across architectures.",
        unit="count",
        requires_prior_tasks=False,
        requires_baseline_vector=False,
        limitations="Does not reflect activation memory or optimizer state overhead.",
    ),
    "memory_consumption": MetricDefinitionSpec(
        metric_id="memory_consumption",
        name="Memory Consumption",
        symbol="M",
        formula="(samples_stored, estimated_bytes, parameter_state_bytes)",
        interpretation="External replay buffer and parameter-snapshot footprint.",
        unit="samples / bytes",
        requires_prior_tasks=False,
        requires_baseline_vector=False,
        limitations="Estimated byte counts depend on tensor dtype and serialization overhead.",
    ),
}


def compute_average_accuracy(
    matrix: list[list[float | None]],
    stage_index: int,
) -> float | None:
    if not matrix or stage_index < 0 or stage_index >= len(matrix):
        return None
    row = matrix[stage_index]
    values: list[float] = []
    for j in range(stage_index + 1):
        if j >= len(row) or row[j] is None:
            return None
        values.append(float(row[j]))  # type: ignore[arg-type]
    return sum(values) / len(values) if values else None


def compute_backward_transfer(
    matrix: list[list[float | None]],
    stage_index: int,
) -> float | None:
    if stage_index < 1 or stage_index >= len(matrix):
        return None
    diffs: list[float] = []
    for j in range(stage_index):
        r_tj = matrix[stage_index][j] if j < len(matrix[stage_index]) else None
        r_jj = matrix[j][j] if j < len(matrix[j]) else None
        if r_tj is None or r_jj is None:
            return None
        diffs.append(float(r_tj) - float(r_jj))
    return sum(diffs) / len(diffs) if diffs else None


def compute_forgetting_per_task(
    matrix: list[list[float | None]],
    stage_index: int,
    *,
    clamp_non_negative: bool = False,
) -> dict[int, float | None]:
    if stage_index < 1 or stage_index >= len(matrix):
        return {}
    result: dict[int, float | None] = {}
    for j in range(stage_index):
        r_tj = matrix[stage_index][j] if j < len(matrix[stage_index]) else None
        if r_tj is None:
            result[j] = None
            continue
        prior_scores: list[float] = []
        for k in range(j, stage_index):
            val = matrix[k][j] if j < len(matrix[k]) else None
            if val is not None:
                prior_scores.append(float(val))
        if not prior_scores:
            result[j] = None
            continue
        drop = max(prior_scores) - float(r_tj)
        result[j] = max(0.0, drop) if clamp_non_negative else drop
    return result


def compute_forgetting_measure(
    matrix: list[list[float | None]],
    stage_index: int,
    *,
    clamp_non_negative: bool = False,
) -> float | None:
    per_task = compute_forgetting_per_task(
        matrix,
        stage_index,
        clamp_non_negative=clamp_non_negative,
    )
    if not per_task:
        return None
    vals = list(per_task.values())
    if any(v is None for v in vals):
        return None
    return sum(float(v) for v in vals) / len(vals)  # type: ignore[arg-type]


def compute_forward_transfer(
    matrix: list[list[float | None]],
    baseline_scores: list[float | None] | None,
) -> float | None:
    n = len(matrix)
    if n < 2 or not baseline_scores or len(baseline_scores) < n:
        return None
    diffs: list[float] = []
    for j in range(1, n):
        r_prev = matrix[j - 1][j] if j < len(matrix[j - 1]) else None
        b_j = baseline_scores[j]
        if r_prev is None or b_j is None:
            return None
        diffs.append(float(r_prev) - float(b_j))
    return sum(diffs) / len(diffs) if diffs else None


def compute_learning_curve(matrix: list[list[float | None]]) -> list[dict[str, float | int | None]]:
    return [
        {"stage_index": stage, "average_accuracy": compute_average_accuracy(matrix, stage)}
        for stage in range(len(matrix))
    ]


def summarize_stage(
    matrix: list[list[float | None]],
    task_ids: list[str],
    stage_index: int,
    *,
    baseline_scores: list[float | None] | None = None,
    clamp_forgetting: bool = False,
) -> KnowledgeRetentionMeasurement:
    """Compute standardized retention measurements for a single stage index."""
    if stage_index < 0 or stage_index >= len(matrix):
        raise ValueError(f"stage_index {stage_index} out of bounds for matrix of size {len(matrix)}.")
    per_task_acc: dict[str, float | None] = {}
    for j in range(stage_index + 1):
        tid = task_ids[j] if j < len(task_ids) else f"task_{j}"
        per_task_acc[tid] = matrix[stage_index][j] if j < len(matrix[stage_index]) else None

    f_raw = compute_forgetting_per_task(
        matrix,
        stage_index,
        clamp_non_negative=clamp_forgetting,
    )
    per_task_forg: dict[str, float | None] = {
        (task_ids[j] if j < len(task_ids) else f"task_{j}"): val
        for j, val in f_raw.items()
    }
    fwt = (
        compute_forward_transfer(matrix, baseline_scores)
        if stage_index == len(matrix) - 1
        else None
    )
    notes: list[str] = []
    if stage_index == 0:
        notes.append("BWT and Forgetting Measure are undefined at stage 0 (no prior tasks).")
    if fwt is None:
        notes.append("FWT unavailable (requires final stage, upper-triangle evals, and baseline b_j).")

    return KnowledgeRetentionMeasurement(
        stage_index=stage_index,
        average_accuracy=compute_average_accuracy(matrix, stage_index),
        backward_transfer=compute_backward_transfer(matrix, stage_index),
        forward_transfer=fwt,
        forgetting_measure=compute_forgetting_measure(
            matrix,
            stage_index,
            clamp_non_negative=clamp_forgetting,
        ),
        per_task_accuracy=per_task_acc,
        per_task_forgetting=per_task_forg,
        notes=tuple(notes),
    )


def validate_evaluation_matrix(
    matrix: list[list[float | None]],
    *,
    task_ids: list[str] | None = None,
    metric_direction: str = "higher_is_better",
    task_type: str = "classification",
) -> dict[str, Any]:
    """
    Strictly validate an R[stage_index][task_index] evaluation matrix.
    Never replaces missing entries (None) with zero.
    """
    errors: list[str] = []
    warnings: list[str] = []

    if metric_direction not in ALLOWED_METRIC_DIRECTIONS:
        errors.append(
            f"Invalid metric_direction '{metric_direction}'. "
            f"Allowed: {', '.join(sorted(ALLOWED_METRIC_DIRECTIONS))}."
        )
    if not matrix:
        errors.append("Evaluation matrix is empty.")
        return {"valid": False, "errors": errors, "warnings": warnings, "num_tasks": 0}

    n_rows = len(matrix)
    if task_ids is not None and len(task_ids) != n_rows:
        errors.append(
            f"Unequal task count: task_ids has {len(task_ids)} items, matrix has {n_rows} rows."
        )

    for i, row in enumerate(matrix):
        if len(row) != n_rows:
            errors.append(
                f"Ragged matrix row {i}: expected {n_rows} columns, got {len(row)}."
            )
            continue
        for j, val in enumerate(row):
            if val is None:
                if j <= i:
                    warnings.append(
                        f"Missing evaluation entry at R[{i},{j}] (past/current task)."
                    )
                continue
            if not isinstance(val, (int, float)) or not math.isfinite(float(val)):
                errors.append(f"Non-finite value '{val}' at R[{i},{j}].")
            elif task_type == "classification" and not (-1e-6 <= float(val) <= 1.0 + 1e-6):
                warnings.append(
                    f"Classification metric R[{i},{j}]={val} falls outside [0, 1]."
                )

    if n_rows == 1:
        warnings.append(
            "Single-task matrix (N=1): BWT, Forgetting Measure, and Forward Transfer are undefined."
        )

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "num_tasks": n_rows,
        "metric_direction": metric_direction,
        "task_type": task_type,
    }


def _orient_matrix(
    matrix: list[list[float | None]],
    metric_direction: str,
) -> list[list[float | None]]:
    """Orient scores so higher values always mean better performance."""
    if metric_direction == "higher_is_better":
        return matrix
    if metric_direction == "lower_is_better":
        return [[(-float(v) if v is not None else None) for v in row] for row in matrix]
    raise MetricValidationError(f"Invalid metric_direction '{metric_direction}'.")


def compute_retention_per_task(
    matrix: list[list[float | None]],
    stage_index: int,
    *,
    mode: str = "best",
    metric_direction: str = "higher_is_better",
) -> dict[int, dict[str, Any]]:
    """
    Compute per-task retention ratio at stage_index relative to either:
    - `initial`: R_{i,j} / R_{j,j}
    - `best`:    R_{i,j} / max_{k in j..i-1} R_{k,j}

    Explicitly marks denominators <= 0 or missing values as `unavailable` (never 0.0).
    """
    if mode not in {"initial", "best"}:
        raise MetricValidationError(f"Invalid retention mode '{mode}'. Allowed: initial, best.")
    if stage_index < 1 or stage_index >= len(matrix):
        return {}
    if metric_direction != "higher_is_better":
        return {
            j: {
                "value": None,
                "status": "unavailable",
                "reason": "Retention ratio requires a non-negative higher_is_better metric.",
            }
            for j in range(stage_index)
        }

    out: dict[int, dict[str, Any]] = {}
    for j in range(stage_index):
        r_tj = matrix[stage_index][j] if j < len(matrix[stage_index]) else None
        if r_tj is None or not math.isfinite(float(r_tj)):
            out[j] = {
                "value": None,
                "status": "unavailable",
                "reason": f"Missing evaluation R[{stage_index},{j}].",
            }
            continue

        if mode == "initial":
            denom_raw = matrix[j][j] if j < len(matrix[j]) else None
            if denom_raw is None or not math.isfinite(float(denom_raw)):
                out[j] = {
                    "value": None,
                    "status": "unavailable",
                    "reason": f"Missing initial reference R[{j},{j}].",
                }
                continue
            denom = float(denom_raw)
        else:
            priors = [
                float(matrix[k][j])
                for k in range(j, stage_index)
                if j < len(matrix[k]) and matrix[k][j] is not None and math.isfinite(float(matrix[k][j]))
            ]
            if not priors:
                out[j] = {
                    "value": None,
                    "status": "unavailable",
                    "reason": f"No valid prior evaluations for task {j}.",
                }
                continue
            denom = max(priors)

        if denom <= 1e-12:
            out[j] = {
                "value": None,
                "status": "unavailable",
                "reason": f"Non-positive reference denominator ({denom}) for task {j}.",
            }
            continue

        out[j] = {
            "value": float(r_tj) / denom,
            "status": "available",
            "reason": None,
            "denominator": denom,
        }
    return out


def compute_retention_measure(
    matrix: list[list[float | None]],
    stage_index: int,
    *,
    mode: str = "best",
    metric_direction: str = "higher_is_better",
) -> dict[str, Any]:
    if stage_index < 1:
        return {
            "value": None,
            "status": "unavailable",
            "reason": "Retention is undefined at stage 0 (no previously learned tasks).",
            "mode": mode,
        }
    per_task = compute_retention_per_task(
        matrix, stage_index, mode=mode, metric_direction=metric_direction
    )
    if not per_task:
        return {
            "value": None,
            "status": "unavailable",
            "reason": "No prior tasks available for retention calculation.",
            "mode": mode,
        }
    vals = [entry["value"] for entry in per_task.values()]
    if any(v is None for v in vals):
        reasons = [entry["reason"] for entry in per_task.values() if entry["reason"]]
        return {
            "value": None,
            "status": "unavailable",
            "reason": reasons[0] if reasons else "Incomplete task retention entries.",
            "mode": mode,
        }
    return {
        "value": sum(float(v) for v in vals) / len(vals),
        "status": "available",
        "reason": None,
        "mode": mode,
    }


def compute_metric_bundle(
    matrix: list[list[float | None]],
    *,
    task_ids: list[str] | None = None,
    stage_index: int | None = None,
    metric_name: str = "accuracy",
    metric_direction: str = "higher_is_better",
    task_type: str = "classification",
    baseline_scores: list[float | None] | None = None,
    clamp_forgetting: bool = False,
) -> dict[str, Any]:
    """
    Unified Phase 3.7 metric evaluator returning explicit `status` and `reason`
    for every continual-learning metric. Never substitutes None with 0.0.
    """
    validation = validate_evaluation_matrix(
        matrix,
        task_ids=task_ids,
        metric_direction=metric_direction,
        task_type=task_type,
    )
    if not validation["valid"]:
        return {
            "valid": False,
            "validation": validation,
            "metrics": {},
        }

    n = len(matrix)
    resolved_ids = list(task_ids) if task_ids else [f"task_{j}" for j in range(n)]
    target_stage = n - 1 if stage_index is None else stage_index
    if target_stage < 0 or target_stage >= n:
        return {
            "valid": False,
            "validation": {
                **validation,
                "valid": False,
                "errors": [f"stage_index {target_stage} out of bounds for matrix size {n}."],
            },
            "metrics": {},
        }

    oriented = _orient_matrix(matrix, metric_direction)
    avg_score_raw = compute_average_accuracy(matrix, target_stage)
    bwt_val = compute_backward_transfer(oriented, target_stage)
    forg_val = compute_forgetting_measure(
        oriented, target_stage, clamp_non_negative=clamp_forgetting
    )
    fwt_val = (
        compute_forward_transfer(
            oriented,
            (
                [(-float(b) if b is not None else None) for b in baseline_scores]
                if baseline_scores and metric_direction == "lower_is_better"
                else baseline_scores
            ),
        )
        if target_stage == n - 1
        else None
    )
    ret_best = compute_retention_measure(
        matrix, target_stage, mode="best", metric_direction=metric_direction
    )
    ret_init = compute_retention_measure(
        matrix, target_stage, mode="initial", metric_direction=metric_direction
    )
    per_task_forg = compute_forgetting_per_task(
        oriented, target_stage, clamp_non_negative=clamp_forgetting
    )

    def _entry(val: float | None, unavailable_reason: str) -> dict[str, Any]:
        if val is None or not math.isfinite(float(val)):
            return {"value": None, "status": "unavailable", "reason": unavailable_reason}
        return {"value": round(float(val), 6), "status": "available", "reason": None}

    def _round_ret(r: dict[str, Any]) -> dict[str, Any]:
        if r["value"] is not None:
            return {**r, "value": round(float(r["value"]), 6)}
        return r

    return {
        "valid": True,
        "validation": validation,
        "metric_name": metric_name,
        "metric_direction": metric_direction,
        "task_type": task_type,
        "stage_index": target_stage,
        "task_ids": resolved_ids,
        "metrics": {
            "average_performance": _entry(
                avg_score_raw,
                f"Incomplete evaluations in row {target_stage}.",
            ),
            "backward_transfer": _entry(
                bwt_val,
                "Requires at least 2 tasks (stage >= 1) with complete diagonal/prior entries.",
            ),
            "forgetting_measure": _entry(
                forg_val,
                "Requires at least 2 tasks (stage >= 1) with valid prior evaluations.",
            ),
            "forward_transfer": _entry(
                fwt_val,
                "Requires final stage, upper-triangle zero-shot evaluations, and baseline reference scores b_j.",
            ),
            "retention_best": _round_ret(ret_best),
            "retention_initial": _round_ret(ret_init),
        },
        "per_task_performance": {
            resolved_ids[j]: (
                round(float(matrix[target_stage][j]), 6)
                if j < len(matrix[target_stage]) and matrix[target_stage][j] is not None
                else None
            )
            for j in range(target_stage + 1)
        },
        "per_task_forgetting": {
            resolved_ids[j]: (round(float(v), 6) if v is not None else None)
            for j, v in per_task_forg.items()
        },
        "learning_curve": compute_learning_curve(matrix),
    }
