"""Risk-aware forgetting estimator, allocation policies & ablation config (Phase 3.8).

IMPORTANT:
- Estimates task-specific degradation strictly on RETAINED buffer probe examples
  (or explicitly permitted monitoring splits), NEVER on final test data.
- Retained-probe degradation is a biased PROXY signal (NOT calibrated population
  forgetting probability and NOT guaranteed to detect overfitting on replayed samples).
- Every allocation policy enforces:
      sum(b_t) <= total_budget
      min_quota <= b_t <= max_quota  (when budget permits; otherwise deterministic shrink)
"""

from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass
import math
from typing import Any

import numpy as np


ALLOWED_ALLOCATION_POLICIES: frozenset[str] = frozenset(
    {"uniform", "risk_aware", "random"}
)


class AllocationError(Exception):
    """Raised on invalid risk-estimator or allocation-policy configuration."""


@dataclass(frozen=True)
class AblationConfig:
    """Independently toggleable RAAMA components for controlled ablation studies."""

    policy_type: str = "risk_aware"
    enable_risk_estimation: bool = True
    risk_smoothing_beta: float = 0.5
    enable_task_age: bool = False
    task_age_weight: float = 0.15
    min_quota_per_task: int = 1
    max_quota_per_task: int | None = None
    risk_sensitivity: float = 1.0
    epsilon: float = 0.05
    update_frequency: int = 1
    enable_dynamic_rebalancing: bool = True

    def validate(self) -> None:
        if self.policy_type not in ALLOWED_ALLOCATION_POLICIES:
            raise AllocationError(
                f"Unsupported policy_type '{self.policy_type}'. "
                f"Allowed: {', '.join(sorted(ALLOWED_ALLOCATION_POLICIES))}."
            )
        if not math.isfinite(self.risk_smoothing_beta) or not (0.0 <= self.risk_smoothing_beta < 1.0):
            raise AllocationError("risk_smoothing_beta must be in [0.0, 1.0).")
        if not math.isfinite(self.task_age_weight) or self.task_age_weight < 0.0:
            raise AllocationError("task_age_weight must be a finite float >= 0.0.")
        if not isinstance(self.min_quota_per_task, int) or self.min_quota_per_task < 0:
            raise AllocationError("min_quota_per_task must be an integer >= 0.")
        if self.max_quota_per_task is not None and (
            not isinstance(self.max_quota_per_task, int) or self.max_quota_per_task < 1
        ):
            raise AllocationError("max_quota_per_task must be a positive integer (>= 1) or None.")
        if (
            self.max_quota_per_task is not None
            and self.max_quota_per_task < self.min_quota_per_task
        ):
            raise AllocationError("max_quota_per_task must be >= min_quota_per_task.")
        if not math.isfinite(self.risk_sensitivity) or self.risk_sensitivity < 0.0 or self.risk_sensitivity > 10.0:
            raise AllocationError("risk_sensitivity must be a finite float in [0.0, 10.0].")
        if not math.isfinite(self.epsilon) or self.epsilon <= 0.0:
            raise AllocationError("epsilon must be a strictly positive finite float.")
        if not isinstance(self.update_frequency, int) or self.update_frequency < 1:
            raise AllocationError("update_frequency must be an integer >= 1.")

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "AblationConfig":
        cfg = cls(
            policy_type=str(data.get("policy_type", "risk_aware")),
            enable_risk_estimation=bool(data.get("enable_risk_estimation", True)),
            risk_smoothing_beta=float(data.get("risk_smoothing_beta", 0.5)),
            enable_task_age=bool(data.get("enable_task_age", False)),
            task_age_weight=float(data.get("task_age_weight", 0.15)),
            min_quota_per_task=int(data.get("min_quota_per_task", 1)),
            max_quota_per_task=(
                int(data["max_quota_per_task"])
                if data.get("max_quota_per_task") is not None
                else None
            ),
            risk_sensitivity=float(data.get("risk_sensitivity", 1.0)),
            epsilon=float(data.get("epsilon", 0.05)),
            update_frequency=int(data.get("update_frequency", 1)),
            enable_dynamic_rebalancing=bool(data.get("enable_dynamic_rebalancing", True)),
        )
        cfg.validate()
        return cfg


class ForgettingRiskEstimator:
    """
    Interpretable retained-probe forgetting-risk estimator.

    For each previously stored task t:
      - Higher-is-better metric: d_t = max(0, p_before - p_after)
      - Lower-is-better metric:  d_t = max(0, p_after  - p_before)
      - Smoothed risk (EMA):     r_t <- beta * r_{t,prev} + (1 - beta) * d_t
      - Optional age bonus:      r_eff = r_t + age_weight * log1p(age)

    Note: r_eff is an uncalibrated relative priority score, NOT a probability.
    """

    def __init__(self, config: AblationConfig, *, metric_direction: str = "higher_is_better") -> None:
        config.validate()
        if metric_direction not in {"higher_is_better", "lower_is_better"}:
            raise AllocationError(f"Unsupported metric_direction '{metric_direction}'.")
        self.config = config
        self.metric_direction = metric_direction
        self._risk_scores: dict[str, float] = {}
        self._first_seen_stage: dict[str, int] = {}
        self._history: list[dict[str, Any]] = []

    def register_task(self, task_id: str, stage_index: int) -> None:
        if task_id not in self._first_seen_stage:
            self._first_seen_stage[task_id] = int(stage_index)
        if task_id not in self._risk_scores:
            self._risk_scores[task_id] = 0.0

    def compute_degradation(self, p_before: float, p_after: float) -> float:
        if not math.isfinite(p_before) or not math.isfinite(p_after):
            raise AllocationError(
                f"Non-finite probe performance detected (before={p_before}, after={p_after})."
            )
        if self.metric_direction == "higher_is_better":
            return max(0.0, float(p_before) - float(p_after))
        return max(0.0, float(p_after) - float(p_before))

    def update(
        self,
        *,
        task_id: str,
        stage_index: int,
        p_before: float,
        p_after: float,
        probe_sample_count: int,
        metric_name: str = "accuracy",
    ) -> dict[str, Any]:
        self.register_task(task_id, stage_index)
        degradation = self.compute_degradation(p_before, p_after)
        prev_risk = self._risk_scores.get(task_id, 0.0)
        beta = self.config.risk_smoothing_beta
        if self.config.enable_risk_estimation:
            if task_id in self._risk_scores and any(
                h["task_id"] == task_id for h in self._history
            ):
                new_risk = beta * prev_risk + (1.0 - beta) * degradation
            else:
                # First observed degradation signal initializes without artificial attenuation
                new_risk = degradation
        else:
            new_risk = 0.0

        self._risk_scores[task_id] = float(new_risk)
        age = max(0, int(stage_index) - self._first_seen_stage[task_id])
        eff_score = self.effective_risk(task_id, current_stage=stage_index)
        record = {
            "stage_index": int(stage_index),
            "task_id": task_id,
            "metric_name": metric_name,
            "metric_direction": self.metric_direction,
            "probe_sample_count": int(probe_sample_count),
            "p_before": round(float(p_before), 6),
            "p_after": round(float(p_after), 6),
            "observed_degradation": round(float(degradation), 6),
            "smoothed_risk": round(float(new_risk), 6),
            "task_age": age,
            "effective_risk_score": round(float(eff_score), 6),
        }
        self._history.append(record)
        return record

    def effective_risk(self, task_id: str, *, current_stage: int) -> float:
        base = self._risk_scores.get(task_id, 0.0) if self.config.enable_risk_estimation else 0.0
        if self.config.enable_task_age and task_id in self._first_seen_stage:
            age = max(0, int(current_stage) - self._first_seen_stage[task_id])
            return float(base + self.config.task_age_weight * math.log1p(age))
        return float(base)

    def current_risks(self, *, current_stage: int) -> dict[str, float]:
        return {
            tid: round(self.effective_risk(tid, current_stage=current_stage), 6)
            for tid in sorted(self._first_seen_stage.keys())
        }

    @property
    def history(self) -> list[dict[str, Any]]:
        return list(self._history)

    def to_serializable_dict(self) -> dict[str, Any]:
        return {
            "metric_direction": self.metric_direction,
            "risk_scores": dict(self._risk_scores),
            "first_seen_stage": dict(self._first_seen_stage),
            "history": list(self._history),
        }

    def load_serializable_dict(self, data: dict[str, Any]) -> None:
        self.metric_direction = str(data.get("metric_direction", self.metric_direction))
        self._risk_scores = {str(k): float(v) for k, v in (data.get("risk_scores") or {}).items()}
        self._first_seen_stage = {
            str(k): int(v) for k, v in (data.get("first_seen_stage") or {}).items()
        }
        self._history = list(data.get("history") or [])


def _allocate_integers_with_bounds(
    *,
    task_ids: list[str],
    weights: dict[str, float],
    total_budget: int,
    min_quota: int,
    max_quota: int | None,
) -> dict[str, int]:
    """
    Deterministic bounded integer allocation guaranteeing:
        sum(alloc.values()) <= total_budget
        alloc[t] >= 0 for all t
        alloc[t] <= max_quota (when specified)
    Uses largest-remainder rounding with lexicographic tie-breaking.
    """
    if total_budget < 0:
        raise AllocationError("total_budget must be >= 0.")
    ordered = list(task_ids)
    n = len(ordered)
    if n == 0 or total_budget == 0:
        return {t: 0 for t in ordered}

    cap_each = max_quota if max_quota is not None else total_budget
    effective_min = min(min_quota, cap_each)

    # If budget cannot satisfy effective_min for every task, distribute 1 slot deterministically
    if effective_min * n > total_budget:
        alloc = {t: 0 for t in ordered}
        # Give priority to higher weight, then lexicographic task_id
        ranked = sorted(ordered, key=lambda t: (-weights.get(t, 0.0), t))
        for t in ranked[:total_budget]:
            alloc[t] = 1
        return alloc

    alloc = {t: effective_min for t in ordered}
    remaining = total_budget - effective_min * n
    if remaining == 0:
        return alloc

    # Iteratively distribute remaining capacity respecting max_quota caps
    while remaining > 0:
        eligible = [t for t in ordered if alloc[t] < cap_each]
        if not eligible:
            break
        w_sum = sum(max(0.0, float(weights.get(t, 0.0))) for t in eligible)
        if w_sum <= 1e-12:
            raw_shares = {t: remaining / len(eligible) for t in eligible}
        else:
            raw_shares = {
                t: remaining * (max(0.0, float(weights.get(t, 0.0))) / w_sum)
                for t in eligible
            }

        floored = {
            t: min(cap_each - alloc[t], int(math.floor(raw_shares[t])))
            for t in eligible
        }
        used = sum(floored.values())
        for t, inc in floored.items():
            alloc[t] += inc
        remaining -= used

        if remaining > 0:
            still_eligible = [t for t in eligible if alloc[t] < cap_each]
            if not still_eligible:
                break
            if used == 0:
                # Assign single leftover slots by largest fractional remainder, tie-break by task_id
                still_eligible.sort(
                    key=lambda t: (-(raw_shares[t] - math.floor(raw_shares[t])), -weights.get(t, 0.0), t)
                )
                for t in still_eligible:
                    if remaining <= 0:
                        break
                    alloc[t] += 1
                    remaining -= 1
            else:
                # Leftover handled on next pass so capped slack redistributes proportionally
                continue

    assert sum(alloc.values()) <= total_budget
    return alloc


class AllocationPolicy(ABC):
    @property
    @abstractmethod
    def policy_id(self) -> str: ...

    @abstractmethod
    def compute_quotas(
        self,
        *,
        task_ids: list[str],
        total_budget: int,
        risk_scores: dict[str, float],
        config: AblationConfig,
        rng: np.random.Generator | None = None,
    ) -> tuple[dict[str, int], str]: ...


class UniformAllocationPolicy(AllocationPolicy):
    @property
    def policy_id(self) -> str:
        return "uniform"

    def compute_quotas(
        self,
        *,
        task_ids: list[str],
        total_budget: int,
        risk_scores: dict[str, float],
        config: AblationConfig,
        rng: np.random.Generator | None = None,
    ) -> tuple[dict[str, int], str]:
        _ = (risk_scores, rng)
        weights = {t: 1.0 for t in task_ids}
        quotas = _allocate_integers_with_bounds(
            task_ids=task_ids,
            weights=weights,
            total_budget=total_budget,
            min_quota=config.min_quota_per_task,
            max_quota=config.max_quota_per_task,
        )
        return quotas, "Uniform equal allocation across eligible tasks with deterministic tie-breaking."


class RiskAwareAllocationPolicy(AllocationPolicy):
    @property
    def policy_id(self) -> str:
        return "risk_aware"

    def compute_quotas(
        self,
        *,
        task_ids: list[str],
        total_budget: int,
        risk_scores: dict[str, float],
        config: AblationConfig,
        rng: np.random.Generator | None = None,
    ) -> tuple[dict[str, int], str]:
        _ = rng
        weights = {
            t: math.pow(max(0.0, float(risk_scores.get(t, 0.0))) + config.epsilon, config.risk_sensitivity)
            for t in task_ids
        }
        quotas = _allocate_integers_with_bounds(
            task_ids=task_ids,
            weights=weights,
            total_budget=total_budget,
            min_quota=config.min_quota_per_task,
            max_quota=config.max_quota_per_task,
        )
        if all(float(risk_scores.get(t, 0.0)) <= 1e-12 for t in task_ids):
            reason = (
                "All tasks have zero observed forgetting risk; fell back smoothly to equal weights "
                f"(epsilon={config.epsilon})."
            )
        else:
            reason = (
                f"Risk-weighted allocation w_t = (r_t + {config.epsilon})^{config.risk_sensitivity} "
                f"with min_quota={config.min_quota_per_task}, max_quota={config.max_quota_per_task}."
            )
        return quotas, reason


class RandomAllocationPolicy(AllocationPolicy):
    @property
    def policy_id(self) -> str:
        return "random"

    def compute_quotas(
        self,
        *,
        task_ids: list[str],
        total_budget: int,
        risk_scores: dict[str, float],
        config: AblationConfig,
        rng: np.random.Generator | None = None,
    ) -> tuple[dict[str, int], str]:
        _ = risk_scores
        gen = rng if rng is not None else np.random.default_rng(42)
        raw = gen.uniform(0.1, 1.0, size=len(task_ids)) if task_ids else np.array([])
        weights = {t: float(raw[i]) for i, t in enumerate(task_ids)}
        quotas = _allocate_integers_with_bounds(
            task_ids=task_ids,
            weights=weights,
            total_budget=total_budget,
            min_quota=config.min_quota_per_task,
            max_quota=config.max_quota_per_task,
        )
        return quotas, "Seeded random Dirichlet-like control allocation respecting budget and quota bounds."


def build_allocation_policy(policy_type: str) -> AllocationPolicy:
    if policy_type == "uniform":
        return UniformAllocationPolicy()
    if policy_type == "risk_aware":
        return RiskAwareAllocationPolicy()
    if policy_type == "random":
        return RandomAllocationPolicy()
    raise AllocationError(f"Unsupported policy_type '{policy_type}'.")
