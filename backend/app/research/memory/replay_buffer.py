"""Bounded, reproducible replay buffer for Experience Replay (Phase 3.4)."""

from collections import Counter
from typing import Any

import numpy as np
import torch

from app.research.memory.interface import MemoryStrategyInterface, MemoryUsageReport


ALLOWED_SELECTION_STRATEGIES: frozenset[str] = frozenset(
    {"reservoir_sampling", "random_per_task"}
)


class ReplayBufferError(Exception):
    """Raised when replay buffer capacity, schema, or serialization rules are violated."""


class ReplayBuffer(MemoryStrategyInterface):
    """
    Strictly bounded replay buffer storing eligible historical TRAINING examples only.

    Supports two deterministic selection strategies:
    - `reservoir_sampling`: Vitter's Algorithm R across the full observed stream.
    - `random_per_task`: Balanced quota across previously observed tasks.

    Never exceeds `max_capacity` and never silently mixes incompatible feature shapes
    or task types.
    """

    def __init__(
        self,
        *,
        max_capacity: int,
        selection_strategy: str = "reservoir_sampling",
        task_type: str = "classification",
        input_dim: int | None = None,
        seed: int = 42,
    ) -> None:
        if not isinstance(max_capacity, int) or max_capacity < 1:
            raise ReplayBufferError("max_capacity must be a positive integer (>= 1).")
        if selection_strategy not in ALLOWED_SELECTION_STRATEGIES:
            raise ReplayBufferError(
                f"Unsupported selection_strategy '{selection_strategy}'. "
                f"Allowed: {', '.join(sorted(ALLOWED_SELECTION_STRATEGIES))}."
            )
        if task_type not in {"classification", "regression"}:
            raise ReplayBufferError(f"Unsupported task_type '{task_type}'.")

        self.max_capacity = max_capacity
        self.selection_strategy = selection_strategy
        self.task_type = task_type
        self.input_dim = input_dim
        self.seed = seed
        self._rng = np.random.default_rng(seed)

        self._features: list[np.ndarray] = []
        self._targets: list[Any] = []
        self._task_ids: list[str] = []
        self._dataset_ids: list[str] = []
        self._dataset_version_ids: list[str] = []
        self._insertion_order: list[int] = []
        self._stream_seen: int = 0
        self._total_replayed: int = 0
        self._seen_tasks: list[str] = []
        # Dynamic allocation tracking (Phase 3.8 RAAMA; zero hidden candidate pool)
        self._current_quotas: dict[str, int] = {}
        self._total_inserted: int = 0
        self._total_evicted: int = 0
        self._last_rebalance_temp_bytes: int = 0
        self._allocation_history: list[dict[str, Any]] = []

    @property
    def strategy_id(self) -> str:
        return self.selection_strategy

    def __len__(self) -> int:
        return len(self._features)

    def initialize(self, budget_samples: int | None, seed: int | None) -> None:
        if budget_samples is not None:
            if budget_samples < 1:
                raise ReplayBufferError("budget_samples must be >= 1.")
            self.max_capacity = int(budget_samples)
        if seed is not None:
            self.seed = int(seed)
            self._rng = np.random.default_rng(self.seed)

    def _validate_incoming(self, x_arr: np.ndarray, y_arr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        x = np.asarray(x_arr, dtype=np.float32)
        if x.ndim != 2:
            raise ReplayBufferError(f"Replay features must be 2D (N, D), got shape {x.shape}.")
        if self.input_dim is None:
            self.input_dim = int(x.shape[1])
        elif int(x.shape[1]) != self.input_dim:
            raise ReplayBufferError(
                f"Incompatible feature dimension {x.shape[1]}; buffer expects {self.input_dim}."
            )
        if self.task_type == "regression":
            y = np.asarray(y_arr, dtype=np.float32).reshape(-1)
        else:
            y = np.asarray(y_arr, dtype=np.int64).reshape(-1)
        if x.shape[0] != y.shape[0]:
            raise ReplayBufferError("Mismatched feature and target sample counts for replay buffer.")
        return x, y

    def update_after_task(
        self,
        task_index: int,
        task_data: Any,
        *,
        task_id: str | None = None,
        dataset_id: str = "",
        dataset_version_id: str = "",
    ) -> None:
        _ = task_index
        x_raw, y_raw = task_data
        x, y = self._validate_incoming(x_raw, y_raw)
        n = int(x.shape[0])
        if n == 0:
            return
        resolved_tid = task_id or f"task_{task_index}"

        if self.selection_strategy == "reservoir_sampling":
            if resolved_tid not in self._seen_tasks:
                self._seen_tasks.append(resolved_tid)
            for i in range(n):
                self._stream_seen += 1
                if len(self._features) < self.max_capacity:
                    self._features.append(x[i].copy())
                    self._targets.append(y[i].item())
                    self._task_ids.append(resolved_tid)
                    self._dataset_ids.append(dataset_id)
                    self._dataset_version_ids.append(dataset_version_id)
                    self._insertion_order.append(self._stream_seen)
                else:
                    slot = int(self._rng.integers(0, self._stream_seen))
                    if slot < self.max_capacity:
                        self._features[slot] = x[i].copy()
                        self._targets[slot] = y[i].item()
                        self._task_ids[slot] = resolved_tid
                        self._dataset_ids[slot] = dataset_id
                        self._dataset_version_ids[slot] = dataset_version_id
                        self._insertion_order[slot] = self._stream_seen
            return

        # random_per_task: balanced quota across seen tasks, strictly <= max_capacity
        if resolved_tid not in self._seen_tasks:
            self._seen_tasks.append(resolved_tid)
        num_tasks = len(self._seen_tasks)
        base_quota = self.max_capacity // num_tasks
        remainder = self.max_capacity % num_tasks
        quotas = {
            tid: base_quota + (1 if idx < remainder else 0)
            for idx, tid in enumerate(self._seen_tasks)
        }

        # Shrink existing tasks down to their new quotas deterministically
        kept_indices: list[int] = []
        by_task: dict[str, list[int]] = {}
        for idx, tid in enumerate(self._task_ids):
            by_task.setdefault(tid, []).append(idx)
        for tid, indices in by_task.items():
            q = quotas.get(tid, 0)
            if len(indices) <= q:
                kept_indices.extend(indices)
            elif q > 0:
                chosen = self._rng.choice(indices, size=q, replace=False)
                kept_indices.extend(int(c) for c in sorted(chosen))
        kept_indices.sort()

        self._features = [self._features[i] for i in kept_indices]
        self._targets = [self._targets[i] for i in kept_indices]
        self._task_ids = [self._task_ids[i] for i in kept_indices]
        self._dataset_ids = [self._dataset_ids[i] for i in kept_indices]
        self._dataset_version_ids = [self._dataset_version_ids[i] for i in kept_indices]
        self._insertion_order = [self._insertion_order[i] for i in kept_indices]

        # Insert random subset of new task up to its quota
        new_quota = quotas[resolved_tid]
        existing_new = sum(1 for t in self._task_ids if t == resolved_tid)
        slots_left = max(0, min(new_quota - existing_new, self.max_capacity - len(self._features)))
        take = min(n, slots_left)
        if take > 0:
            selected = self._rng.choice(n, size=take, replace=False)
            for idx in selected:
                self._stream_seen += 1
                self._features.append(x[int(idx)].copy())
                self._targets.append(y[int(idx)].item())
                self._task_ids.append(resolved_tid)
                self._dataset_ids.append(dataset_id)
                self._dataset_version_ids.append(dataset_version_id)
                self._insertion_order.append(self._stream_seen)
        self._stream_seen += max(0, n - take)

    def sample_batch(self, batch_size: int) -> tuple[np.ndarray, np.ndarray] | tuple[None, None]:
        """
        Deterministically sample up to `min(batch_size, len(buffer))` examples
        WITHOUT replacement (never silently oversamples beyond occupancy).
        """
        if len(self._features) == 0 or batch_size <= 0:
            return None, None
        take = min(int(batch_size), len(self._features))
        chosen = self._rng.choice(len(self._features), size=take, replace=False)
        x_batch = np.stack([self._features[int(i)] for i in chosen], axis=0).astype(np.float32)
        dtype = np.float32 if self.task_type == "regression" else np.int64
        y_batch = np.asarray([self._targets[int(i)] for i in chosen], dtype=dtype)
        self._total_replayed += take
        return x_batch, y_batch

    def per_task_counts(self) -> dict[str, int]:
        counts = Counter(self._task_ids)
        return dict(sorted(counts.items()))

    def get_task_slice(self, task_id: str) -> tuple[np.ndarray, np.ndarray] | tuple[None, None]:
        """Read-only slice of retained training examples for a task (probe evaluation only)."""
        idx = [i for i, t in enumerate(self._task_ids) if t == task_id]
        if not idx:
            return None, None
        x_arr = np.stack([self._features[i] for i in idx], axis=0).astype(np.float32)
        dtype = np.float32 if self.task_type == "regression" else np.int64
        y_arr = np.asarray([self._targets[i] for i in idx], dtype=dtype)
        return x_arr, y_arr

    def rebalance_to_quotas(
        self,
        quotas: dict[str, int],
        *,
        stage_index: int,
        reason: str = "adaptive_rebalance",
    ) -> dict[str, Any]:
        """
        Shrink existing retained examples to respect target `quotas` strictly within
        `max_capacity`. NEVER recovers previously evicted examples and uses NO hidden
        candidate pool. Measures temporary byte overhead honestly.
        """
        if sum(max(0, int(v)) for v in quotas.values()) > self.max_capacity:
            raise ReplayBufferError(
                f"Target quotas sum ({sum(quotas.values())}) exceeds max_capacity ({self.max_capacity})."
            )
        before_counts = self.per_task_counts()
        temp_bytes = self.estimated_bytes()  # temporary index/copy snapshot footprint upper bound

        by_task: dict[str, list[int]] = {}
        for idx, tid in enumerate(self._task_ids):
            by_task.setdefault(tid, []).append(idx)

        kept_indices: list[int] = []
        evicted_by_task: dict[str, int] = {}
        for tid, indices in by_task.items():
            q = max(0, int(quotas.get(tid, 0)))
            if len(indices) <= q:
                kept_indices.extend(indices)
            elif q > 0:
                chosen = self._rng.choice(indices, size=q, replace=False)
                kept_indices.extend(int(c) for c in sorted(chosen))
                evicted_by_task[tid] = len(indices) - q
            else:
                evicted_by_task[tid] = len(indices)
        kept_indices.sort()

        evicted_total = len(self._features) - len(kept_indices)
        self._features = [self._features[i] for i in kept_indices]
        self._targets = [self._targets[i] for i in kept_indices]
        self._task_ids = [self._task_ids[i] for i in kept_indices]
        self._dataset_ids = [self._dataset_ids[i] for i in kept_indices]
        self._dataset_version_ids = [self._dataset_version_ids[i] for i in kept_indices]
        self._insertion_order = [self._insertion_order[i] for i in kept_indices]
        self._total_evicted += evicted_total
        self._current_quotas = {k: int(v) for k, v in sorted(quotas.items())}
        self._last_rebalance_temp_bytes = int(temp_bytes)

        event = {
            "stage_index": int(stage_index),
            "before_counts": before_counts,
            "target_quotas": dict(self._current_quotas),
            "after_counts": self.per_task_counts(),
            "evicted_by_task": evicted_by_task,
            "evicted_total": int(evicted_total),
            "temp_rebalance_bytes": int(temp_bytes),
            "reason": reason,
        }
        self._allocation_history.append(event)
        assert len(self._features) <= self.max_capacity
        return event

    def insert_task_with_quota(
        self,
        task_index: int,
        task_data: Any,
        *,
        task_id: str,
        quota: int,
        dataset_id: str = "",
        dataset_version_id: str = "",
    ) -> int:
        """Insert incoming task examples strictly up to min(quota, remaining capacity)."""
        _ = task_index
        x_raw, y_raw = task_data
        x, y = self._validate_incoming(x_raw, y_raw)
        n = int(x.shape[0])
        if task_id not in self._seen_tasks:
            self._seen_tasks.append(task_id)
        existing = sum(1 for t in self._task_ids if t == task_id)
        allowed = max(0, min(int(quota) - existing, self.max_capacity - len(self._features)))
        take = min(n, allowed)
        if take > 0:
            chosen = self._rng.choice(n, size=take, replace=False)
            for idx in sorted(int(c) for c in chosen):
                self._stream_seen += 1
                self._total_inserted += 1
                self._features.append(x[idx].copy())
                self._targets.append(y[idx].item())
                self._task_ids.append(task_id)
                self._dataset_ids.append(dataset_id)
                self._dataset_version_ids.append(dataset_version_id)
                self._insertion_order.append(self._stream_seen)
        self._stream_seen += max(0, n - take)
        assert len(self._features) <= self.max_capacity
        return take

    @property
    def allocation_history(self) -> list[dict[str, Any]]:
        return list(self._allocation_history)

    def estimated_bytes(self) -> int:
        feat_bytes = sum(int(arr.nbytes) for arr in self._features)
        target_bytes = len(self._targets) * (4 if self.task_type == "regression" else 8)
        meta_bytes = len(self._features) * 64  # approx string provenance refs
        return feat_bytes + target_bytes + meta_bytes

    def report_usage(self, *, parameter_state_bytes: int = 0) -> MemoryUsageReport:
        occ = len(self._features)
        return MemoryUsageReport(
            samples_stored=occ,
            estimated_bytes=self.estimated_bytes(),
            parameter_state_bytes=parameter_state_bytes,
            budget_samples=self.max_capacity,
            notes=(
                f"strategy={self.selection_strategy}, occupancy={occ}/{self.max_capacity}, "
                f"replayed={self._total_replayed}"
            ),
        )

    def detailed_stats(self, *, parameter_state_bytes: int = 0) -> dict[str, Any]:
        occ = len(self._features)
        return {
            "max_capacity": self.max_capacity,
            "occupancy": occ,
            "utilization_ratio": round(occ / self.max_capacity, 6) if self.max_capacity > 0 else 0.0,
            "selection_strategy": self.selection_strategy,
            "per_task_counts": self.per_task_counts(),
            "total_stream_seen": self._stream_seen,
            "total_replayed_samples": self._total_replayed,
            "total_inserted": self._total_inserted,
            "total_evicted": self._total_evicted,
            "current_quotas": dict(self._current_quotas),
            "last_rebalance_temp_bytes": self._last_rebalance_temp_bytes,
            "estimated_bytes": self.estimated_bytes(),
            "parameter_state_bytes": parameter_state_bytes,
        }

    def to_serializable_dict(self) -> dict[str, Any]:
        """Pure tensors + primitives compatible with `torch.load(..., weights_only=True)`."""
        if len(self._features) > 0:
            feat_tensor = torch.from_numpy(np.stack(self._features, axis=0).astype(np.float32))
            t_dtype = torch.float32 if self.task_type == "regression" else torch.int64
            target_tensor = torch.tensor(self._targets, dtype=t_dtype)
        else:
            feat_tensor = torch.empty((0, int(self.input_dim or 0)), dtype=torch.float32)
            t_dtype = torch.float32 if self.task_type == "regression" else torch.int64
            target_tensor = torch.empty((0,), dtype=t_dtype)

        return {
            "max_capacity": self.max_capacity,
            "selection_strategy": self.selection_strategy,
            "task_type": self.task_type,
            "input_dim": self.input_dim,
            "seed": self.seed,
            "stream_seen": self._stream_seen,
            "total_replayed": self._total_replayed,
            "seen_tasks": list(self._seen_tasks),
            "task_ids": list(self._task_ids),
            "dataset_ids": list(self._dataset_ids),
            "dataset_version_ids": list(self._dataset_version_ids),
            "insertion_order": list(self._insertion_order),
            "current_quotas": dict(self._current_quotas),
            "total_inserted": self._total_inserted,
            "total_evicted": self._total_evicted,
            "last_rebalance_temp_bytes": self._last_rebalance_temp_bytes,
            "allocation_history": list(self._allocation_history),
            "rng_state": self._rng.bit_generator.state,
            "features": feat_tensor,
            "targets": target_tensor,
        }

    def load_serializable_dict(self, data: dict[str, Any]) -> None:
        cap = int(data["max_capacity"])
        feat_t: torch.Tensor = data["features"]
        target_t: torch.Tensor = data["targets"]
        if int(feat_t.shape[0]) > cap:
            raise ReplayBufferError(
                f"Serialized buffer occupancy ({feat_t.shape[0]}) exceeds max_capacity ({cap})."
            )
        self.max_capacity = cap
        self.selection_strategy = str(data["selection_strategy"])
        self.task_type = str(data["task_type"])
        self.input_dim = int(data["input_dim"]) if data.get("input_dim") is not None else None
        self.seed = int(data.get("seed", 42))
        self._stream_seen = int(data.get("stream_seen", 0))
        self._total_replayed = int(data.get("total_replayed", 0))
        self._seen_tasks = list(data.get("seen_tasks", []))
        self._task_ids = list(data.get("task_ids", []))
        self._dataset_ids = list(data.get("dataset_ids", []))
        self._dataset_version_ids = list(data.get("dataset_version_ids", []))
        self._insertion_order = list(data.get("insertion_order", []))
        self._current_quotas = {str(k): int(v) for k, v in (data.get("current_quotas") or {}).items()}
        self._total_inserted = int(data.get("total_inserted", 0))
        self._total_evicted = int(data.get("total_evicted", 0))
        self._last_rebalance_temp_bytes = int(data.get("last_rebalance_temp_bytes", 0))
        self._allocation_history = list(data.get("allocation_history") or [])
        if data.get("rng_state") is not None:
            self._rng.bit_generator.state = data["rng_state"]

        feats_np = feat_t.detach().cpu().numpy().astype(np.float32)
        targets_np = target_t.detach().cpu().numpy()
        self._features = [feats_np[i].copy() for i in range(feats_np.shape[0])]
        self._targets = [targets_np[i].item() for i in range(targets_np.shape[0])]
