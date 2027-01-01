"""Elastic Weight Consolidation (EWC) continual-learning algorithm (Phase 3.5).

Implements diagonal empirical Fisher Information estimation using per-example
classification NLL gradients from TRAINING data only:

    F_i = (1 / N) * sum_{n=1}^{N} (d log p(y_n | x_n, theta) / d theta_i)^2

and quadratic regularization penalty:

    L_total = L_current + (lambda / 2) * sum F_i * (theta_i - theta_i^*)^2

Supports two explicitly separated variants:
- `separate` (Kirkpatrick et al., 2017): stores per-task Fisher & anchor snapshots (O(T * |theta|)).
- `online` (Schwarz et al., 2018): maintains one decayed consolidated Fisher & latest anchor (O(|theta|)).

Does NOT implement LwF or adaptive memory allocation.
"""

import threading
import time
from typing import Any

import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

from app.ml.base_trainer import TrainingConfig, _build_loss, _build_optimizer
from app.ml.device_manager import select_device
from app.ml.metrics import compute_classification_metrics
from app.ml.model_registry import build_model
from app.ml.random_state import configure_random_seed
from app.research.algorithms.interface import ContinualLearningAlgorithm
from app.research.core.abstractions import (
    AlgorithmStateSnapshot,
    ResearchRunConfig,
    TaskEvaluationReport,
    TaskTrainingReport,
)
from app.research.memory.interface import MemoryUsageReport
from app.research.tasks.task_definition import ResearchTask
from app.services.execution_adapter import ExecutionCancelledError


ALLOWED_EWC_STRATEGIES: frozenset[str] = frozenset({"separate", "online"})


class EWCError(Exception):
    """Raised on invalid EWC configuration, unsupported tasks, or corrupted state."""


def _clone_state_to_cpu(state_dict: dict[str, Any]) -> dict[str, Any]:
    return {
        k: v.detach().cpu().clone() if isinstance(v, torch.Tensor) else v
        for k, v in state_dict.items()
    }


def _tensor_dict_bytes(d: dict[str, torch.Tensor]) -> int:
    return int(sum(t.numel() * t.element_size() for t in d.values()))


class EWCAlgorithm(ContinualLearningAlgorithm):
    """Regularization-based continual learning with diagonal empirical Fisher."""

    VERSION = "1.0.0"

    def __init__(self) -> None:
        self._model: nn.Module | None = None
        self._device: torch.device = torch.device("cpu")
        self._config: ResearchRunConfig | None = None
        self._task_type: str = "classification"
        self._input_dim: int = 0
        self._output_dim: int = 0
        self._optimizer_name: str = "adam"
        self._loss_name: str = "cross_entropy"
        self._weight_decay: float = 0.0
        self._class_labels: list[str] | None = None

        # EWC hyperparameters
        self.ewc_strategy: str = "separate"
        self.ewc_lambda: float = 100.0
        self.fisher_samples: int | None = None
        self.online_decay: float = 0.9

        # Separate-task EWC state: list of {task_id, fisher, anchor, num_samples}
        self._separate_entries: list[dict[str, Any]] = []
        # Online EWC state
        self._online_fisher: dict[str, torch.Tensor] | None = None
        self._online_anchor: dict[str, torch.Tensor] | None = None

        # Telemetry
        self._init_count: int = 0
        self._last_completed_task_index: int = -1
        self._completed_task_ids: list[str] = []
        self._parameter_count: int = 0
        self._parameter_bytes: int = 0
        self._fisher_history: list[dict[str, Any]] = []
        self._last_penalty_value: float = 0.0

    @property
    def algorithm_id(self) -> str:
        return "ewc"

    @property
    def init_count(self) -> int:
        return self._init_count

    @property
    def model(self) -> nn.Module:
        if self._model is None:
            raise RuntimeError("EWCAlgorithm has not been initialized.")
        return self._model

    def initialize(
        self,
        config: ResearchRunConfig,
        initial_model_state: dict[str, Any],
    ) -> None:
        if self._model is not None:
            raise RuntimeError("EWCAlgorithm.initialize() must be called only ONCE per run.")

        self._config = config
        hp = config.algorithm_hyperparameters or {}
        task_type = str(hp.get("task_type", "classification")).strip()
        if task_type != "classification":
            raise EWCError(
                f"EWC diagonal empirical Fisher currently supports 'classification' only "
                f"(received task_type='{task_type}'). Regression likelihood estimation is not "
                "implemented without explicit variance assumptions."
            )
        self._task_type = task_type
        self._input_dim = int(hp["input_dim"])
        self._output_dim = int(hp["output_dim"])
        self._optimizer_name = str(hp.get("optimizer", "adam")).strip().lower()
        self._loss_name = "cross_entropy"
        self._weight_decay = float(hp.get("weight_decay", 0.0))
        self._class_labels = list(hp["class_labels"]) if hp.get("class_labels") else None

        strategy = str(hp.get("ewc_strategy", "separate")).strip().lower()
        if strategy not in ALLOWED_EWC_STRATEGIES:
            raise EWCError(
                f"Unsupported ewc_strategy '{strategy}'. Allowed: {', '.join(sorted(ALLOWED_EWC_STRATEGIES))}."
            )
        self.ewc_strategy = strategy

        lam = float(hp.get("ewc_lambda", 100.0))
        if not np.isfinite(lam) or lam < 0.0 or lam > 1_000_000.0:
            raise EWCError("ewc_lambda must be a finite number in [0.0, 1000000.0].")
        self.ewc_lambda = lam

        fs = hp.get("fisher_samples")
        if fs is not None:
            fs_int = int(fs)
            if fs_int < 1:
                raise EWCError("fisher_samples must be a positive integer (>= 1).")
            self.fisher_samples = fs_int
        else:
            self.fisher_samples = None

        decay = float(hp.get("online_decay", 0.9))
        if not (0.0 < decay <= 1.0):
            raise EWCError("online_decay must be in (0.0, 1.0].")
        self.online_decay = decay

        configure_random_seed(config.random_seed, deterministic=config.deterministic)
        self._device = select_device(str(hp.get("device", "auto")))

        model = build_model(
            model_id=config.model_id,
            task_type=self._task_type,
            input_dim=self._input_dim,
            output_dim=self._output_dim,
            hyperparameters=dict(hp.get("model_hyperparameters", {})),
        )
        if initial_model_state:
            model.load_state_dict(initial_model_state)

        self._model = model.to(self._device)
        self._parameter_count = int(sum(p.numel() for p in self._model.parameters()))
        self._parameter_bytes = int(
            sum(p.numel() * p.element_size() for p in self._model.parameters())
        )
        self._init_count += 1

    def estimate_empirical_fisher(
        self,
        train_data: Any,
        *,
        seed: int | None = None,
    ) -> tuple[dict[str, torch.Tensor], dict[str, Any]]:
        """
        Estimate diagonal empirical Fisher Information using TRAINING data only.
        Temporarily switches model to `eval()` and restores previous mode afterwards.
        Never steps the optimizer or mutates parameter values.
        """
        model = self.model
        x_raw, y_raw = train_data
        x_np = np.asarray(x_raw, dtype=np.float32)
        y_np = np.asarray(y_raw, dtype=np.int64).reshape(-1)
        total_avail = int(x_np.shape[0])
        if total_avail == 0:
            raise EWCError("Cannot estimate Fisher information on an empty training dataset.")

        if self.fisher_samples is not None and total_avail > self.fisher_samples:
            rng = np.random.default_rng(seed if seed is not None else 42)
            idx = rng.choice(total_avail, size=self.fisher_samples, replace=False)
            x_np = x_np[idx]
            y_np = y_np[idx]
        n_samples = int(x_np.shape[0])

        # Track ONLY trainable parameters; safely skip frozen/unused ones
        fisher: dict[str, torch.Tensor] = {
            name: torch.zeros_like(param.detach(), device="cpu", dtype=torch.float32)
            for name, param in model.named_parameters()
            if param.requires_grad
        }
        criterion = nn.CrossEntropyLoss(reduction="sum")
        was_training = model.training
        model.eval()
        started = time.perf_counter()
        try:
            for i in range(n_samples):
                model.zero_grad(set_to_none=True)
                xi = torch.from_numpy(x_np[i : i + 1]).to(self._device)
                yi = torch.from_numpy(y_np[i : i + 1]).to(self._device)
                logits = model(xi)
                # Negative log-likelihood gradient has identical squared magnitude to log p(y|x,theta)
                nll = criterion(logits, yi)
                nll.backward()
                for name, param in model.named_parameters():
                    if not param.requires_grad or param.grad is None:
                        continue
                    g = param.grad.detach().to("cpu", dtype=torch.float32)
                    fisher[name].add_(g * g)
            model.zero_grad(set_to_none=True)
        finally:
            model.train(was_training)

        for name in fisher:
            fisher[name].div_(float(n_samples))

        duration = round(time.perf_counter() - started, 4)
        tracked_params = int(sum(t.numel() for t in fisher.values()))
        meta = {
            "num_samples_used": n_samples,
            "total_train_samples": total_avail,
            "estimation_seconds": duration,
            "tracked_parameter_tensors": len(fisher),
            "tracked_parameter_count": tracked_params,
            "fisher_mean": round(
                float(sum(t.sum().item() for t in fisher.values()) / max(1, tracked_params)),
                8,
            ),
            "fisher_max": round(
                float(max((t.max().item() for t in fisher.values()), default=0.0)),
                8,
            ),
        }
        return fisher, meta

    def compute_penalty(self) -> torch.Tensor:
        """
        Compute differentiable EWC quadratic penalty keeping stored Fisher and
        anchor tensors strictly detached from autograd.
        """
        model = self.model
        if self.ewc_lambda == 0.0:
            return torch.zeros((), device=self._device, dtype=torch.float32)

        if self.ewc_strategy == "separate":
            if not self._separate_entries:
                return torch.zeros((), device=self._device, dtype=torch.float32)
            penalty = torch.zeros((), device=self._device, dtype=torch.float32)
            for entry in self._separate_entries:
                fisher_map: dict[str, torch.Tensor] = entry["fisher"]
                anchor_map: dict[str, torch.Tensor] = entry["anchor"]
                for name, param in model.named_parameters():
                    if not param.requires_grad or name not in fisher_map:
                        continue
                    f_t = fisher_map[name].to(self._device)
                    a_t = anchor_map[name].to(self._device)
                    diff = param - a_t
                    penalty = penalty + (f_t * diff * diff).sum()
            return 0.5 * self.ewc_lambda * penalty

        # Online EWC
        if self._online_fisher is None or self._online_anchor is None:
            return torch.zeros((), device=self._device, dtype=torch.float32)
        penalty = torch.zeros((), device=self._device, dtype=torch.float32)
        for name, param in model.named_parameters():
            if not param.requires_grad or name not in self._online_fisher:
                continue
            f_t = self._online_fisher[name].to(self._device)
            a_t = self._online_anchor[name].to(self._device)
            diff = param - a_t
            penalty = penalty + (f_t * diff * diff).sum()
        return 0.5 * self.ewc_lambda * penalty

    def has_importance_state(self) -> bool:
        return bool(self._separate_entries) or (self._online_fisher is not None)

    def ewc_state_bytes(self) -> int:
        if self.ewc_strategy == "separate":
            return int(
                sum(
                    _tensor_dict_bytes(e["fisher"]) + _tensor_dict_bytes(e["anchor"])
                    for e in self._separate_entries
                )
            )
        total = 0
        if self._online_fisher is not None:
            total += _tensor_dict_bytes(self._online_fisher)
        if self._online_anchor is not None:
            total += _tensor_dict_bytes(self._online_anchor)
        return int(total)

    def ewc_state_summary(self) -> dict[str, Any]:
        tracked = 0
        if self.ewc_strategy == "separate" and self._separate_entries:
            tracked = int(sum(t.numel() for t in self._separate_entries[0]["fisher"].values()))
        elif self._online_fisher is not None:
            tracked = int(sum(t.numel() for t in self._online_fisher.values()))
        return {
            "ewc_strategy": self.ewc_strategy,
            "ewc_lambda": self.ewc_lambda,
            "online_decay": self.online_decay if self.ewc_strategy == "online" else None,
            "fisher_samples_limit": self.fisher_samples,
            "stored_task_estimates": (
                len(self._separate_entries)
                if self.ewc_strategy == "separate"
                else (1 if self._online_fisher is not None else 0)
            ),
            "tracked_parameter_count": tracked,
            "ewc_state_bytes": self.ewc_state_bytes(),
            "last_penalty_value": round(self._last_penalty_value, 6),
            "fisher_history": list(self._fisher_history),
        }

    def train_on_task(
        self,
        task: ResearchTask,
        train_data: Any,
        context: dict[str, Any] | None = None,
    ) -> TaskTrainingReport:
        if self._model is None or self._config is None:
            raise RuntimeError("Algorithm must be initialized before train_on_task().")

        x_train, y_train = train_data
        ctx = context or {}
        val_data = ctx.get("val_data")
        cancel_event: threading.Event | None = ctx.get("cancel_event")
        epoch_callback = ctx.get("epoch_callback")

        x_tr_t = torch.from_numpy(np.ascontiguousarray(x_train, dtype=np.float32))
        y_tr_t = torch.from_numpy(np.ascontiguousarray(y_train, dtype=np.int64))
        gen = torch.Generator()
        gen.manual_seed(self._config.random_seed + task.task_index)
        loader = DataLoader(
            TensorDataset(x_tr_t, y_tr_t),
            batch_size=self._config.batch_size,
            shuffle=True,
            generator=gen,
        )

        criterion = _build_loss(self._loss_name)
        optimizer = _build_optimizer(
            self._model,
            TrainingConfig(
                task_type=self._task_type,
                epochs=self._config.epochs_per_task,
                batch_size=self._config.batch_size,
                learning_rate=self._config.learning_rate,
                optimizer_name=self._optimizer_name,
                loss_name=self._loss_name,
                weight_decay=self._weight_decay,
            ),
        )

        started = time.perf_counter()
        epoch_history: list[dict[str, Any]] = []
        last_train_loss: float | None = None
        last_train_acc: float | None = None
        apply_ewc = self.has_importance_state()

        for epoch in range(1, self._config.epochs_per_task + 1):
            if cancel_event and cancel_event.is_set():
                raise ExecutionCancelledError(
                    f"Cancelled before task '{task.task_id}' epoch {epoch}."
                )
            self._model.train()
            task_loss_sum = 0.0
            pen_sum = 0.0
            n_items = 0
            tr_true: list[np.ndarray] = []
            tr_pred: list[np.ndarray] = []

            for xb, yb in loader:
                if cancel_event and cancel_event.is_set():
                    raise ExecutionCancelledError(
                        f"Cancelled during task '{task.task_id}' epoch {epoch}."
                    )
                xb = xb.to(self._device)
                yb = yb.to(self._device)
                optimizer.zero_grad()
                logits = self._model(xb)
                task_loss = criterion(logits, yb)
                penalty = self.compute_penalty() if apply_ewc else torch.zeros((), device=self._device)
                total_loss = task_loss + penalty
                total_loss.backward()
                optimizer.step()

                bn = int(xb.shape[0])
                task_loss_sum += float(task_loss.item()) * bn
                pen_sum += float(penalty.detach().item()) * bn
                n_items += bn
                tr_true.append(yb.detach().cpu().numpy())
                tr_pred.append(torch.argmax(logits, dim=1).detach().cpu().numpy())

            avg_task_loss = task_loss_sum / max(1, n_items)
            avg_pen = pen_sum / max(1, n_items)
            self._last_penalty_value = avg_pen
            last_train_loss = round(avg_task_loss, 6)
            last_train_acc = round(float(np.mean(np.concatenate(tr_true) == np.concatenate(tr_pred))), 6)

            row: dict[str, Any] = {
                "epoch": epoch,
                "train_loss": last_train_loss,
                "ewc_penalty": round(avg_pen, 6),
                "total_loss": round(avg_task_loss + avg_pen, 6),
                "train_accuracy": last_train_acc,
            }
            if val_data is not None:
                val_rep = self.evaluate_on_task(task, val_data, stage_index=task.task_index)
                row["val_loss"] = val_rep.loss
                row["val_accuracy"] = val_rep.accuracy

            epoch_history.append(row)
            if epoch_callback is not None:
                epoch_callback(epoch, self._config.epochs_per_task, row)

        duration = round(time.perf_counter() - started, 4)
        return TaskTrainingReport(
            task_index=task.task_index,
            task_id=task.task_id,
            epochs_completed=self._config.epochs_per_task,
            train_loss=last_train_loss,
            train_accuracy=last_train_acc,
            duration_seconds=duration,
            parameter_count=self._parameter_count,
            metadata={
                "optimizer_policy": "fresh_optimizer_per_task",
                "optimizer": self._optimizer_name,
                "learning_rate": self._config.learning_rate,
                "random_seed": self._config.random_seed + task.task_index,
                "device_used": str(self._device),
                "ewc_penalty_applied": apply_ewc,
                "final_ewc_penalty": round(self._last_penalty_value, 6),
                "epoch_history": epoch_history,
            },
        )

    def after_task_complete(self, task: ResearchTask, train_data: Any) -> None:
        """
        Estimate diagonal empirical Fisher using ONLY task training data and update
        separate or online EWC consolidation state without mutating model weights.
        """
        seed = (self._config.random_seed if self._config else 42) + task.task_index
        fisher, meta = self.estimate_empirical_fisher(train_data, seed=seed)
        anchor = {
            name: param.detach().to("cpu", dtype=torch.float32).clone()
            for name, param in self.model.named_parameters()
            if param.requires_grad and name in fisher
        }

        if self.ewc_strategy == "separate":
            self._separate_entries.append(
                {
                    "task_id": task.task_id,
                    "fisher": fisher,
                    "anchor": anchor,
                    "num_samples": meta["num_samples_used"],
                }
            )
        else:
            if self._online_fisher is None:
                self._online_fisher = fisher
            else:
                updated: dict[str, torch.Tensor] = {}
                for name, f_new in fisher.items():
                    f_old = self._online_fisher.get(name)
                    updated[name] = (
                        self.online_decay * f_old + f_new if f_old is not None else f_new
                    )
                self._online_fisher = updated
            self._online_anchor = anchor

        self._fisher_history.append(
            {
                "task_index": task.task_index,
                "task_id": task.task_id,
                "ewc_strategy": self.ewc_strategy,
                **meta,
            }
        )
        self._last_completed_task_index = task.task_index
        if task.task_id not in self._completed_task_ids:
            self._completed_task_ids.append(task.task_id)

    def evaluate_on_task(
        self,
        task: ResearchTask,
        eval_data: Any,
        stage_index: int,
    ) -> TaskEvaluationReport:
        """Strictly read-only evaluation under `model.eval()` and `torch.inference_mode()`."""
        x_eval, y_eval = eval_data
        x_t = torch.from_numpy(np.ascontiguousarray(x_eval, dtype=np.float32)).to(self._device)
        y_t = torch.from_numpy(np.ascontiguousarray(y_eval, dtype=np.int64)).to(self._device)
        criterion = _build_loss(self._loss_name)

        self.model.eval()
        with torch.inference_mode():
            logits = self.model(x_t)
            loss = float(criterion(logits, y_t).item())
            preds = torch.argmax(logits, dim=1).detach().cpu().numpy()
            metrics = compute_classification_metrics(
                y_true=np.asarray(y_eval, dtype=np.int64),
                y_pred=preds,
                num_classes=self._output_dim,
                class_labels=self._class_labels,
                loss=loss,
            )
        return TaskEvaluationReport(
            stage_index=stage_index,
            task_index=task.task_index,
            task_id=task.task_id,
            accuracy=metrics["accuracy"],
            loss=metrics["loss"],
            sample_count=metrics["sample_count"],
            metadata=metrics,
        )

    def save_state(self) -> AlgorithmStateSnapshot:
        ewc_payload: dict[str, Any] = {
            "ewc_strategy": self.ewc_strategy,
            "ewc_lambda": self.ewc_lambda,
            "online_decay": self.online_decay,
            "fisher_samples": self.fisher_samples,
            "separate_entries": self._separate_entries if self.ewc_strategy == "separate" else [],
            "online_fisher": self._online_fisher if self.ewc_strategy == "online" else None,
            "online_anchor": self._online_anchor if self.ewc_strategy == "online" else None,
            "fisher_history": list(self._fisher_history),
        }
        return AlgorithmStateSnapshot(
            algorithm_id=self.algorithm_id,
            last_completed_task_index=self._last_completed_task_index,
            state_dict=_clone_state_to_cpu(self.model.state_dict()),
            memory_metadata=self.ewc_state_summary(),
            extra_metadata={
                "algorithm_version": self.VERSION,
                "completed_task_ids": list(self._completed_task_ids),
                "optimizer_policy": "fresh_optimizer_per_task",
                "ewc_state": ewc_payload,
                "task_type": self._task_type,
                "input_dim": self._input_dim,
                "output_dim": self._output_dim,
            },
        )

    def load_state(self, snapshot: AlgorithmStateSnapshot) -> None:
        self.model.load_state_dict(snapshot.state_dict)
        st = snapshot.extra_metadata.get("ewc_state")
        if not isinstance(st, dict):
            raise EWCError("Missing ewc_state inside snapshot.")

        strategy = str(st["ewc_strategy"])
        if strategy not in ALLOWED_EWC_STRATEGIES:
            raise EWCError(f"Invalid ewc_strategy '{strategy}' in checkpoint.")
        self.ewc_strategy = strategy
        self.ewc_lambda = float(st["ewc_lambda"])
        self.online_decay = float(st.get("online_decay", 0.9))
        self.fisher_samples = st.get("fisher_samples")
        self._fisher_history = list(st.get("fisher_history", []))

        param_shapes = {n: tuple(p.shape) for n, p in self.model.named_parameters()}

        def _validate_map(t_map: dict[str, torch.Tensor], label: str) -> None:
            for name, tensor in t_map.items():
                if name not in param_shapes:
                    raise EWCError(f"{label} references unknown parameter '{name}'.")
                if tuple(tensor.shape) != param_shapes[name]:
                    raise EWCError(
                        f"{label} shape mismatch for '{name}': got {tuple(tensor.shape)}, expected {param_shapes[name]}."
                    )

        if strategy == "separate":
            entries = list(st.get("separate_entries", []))
            for e in entries:
                _validate_map(e["fisher"], "Fisher")
                _validate_map(e["anchor"], "Anchor")
            self._separate_entries = entries
            self._online_fisher = None
            self._online_anchor = None
        else:
            of = st.get("online_fisher")
            oa = st.get("online_anchor")
            if of is not None and oa is not None:
                _validate_map(of, "OnlineFisher")
                _validate_map(oa, "OnlineAnchor")
            self._online_fisher = of
            self._online_anchor = oa
            self._separate_entries = []

        self._last_completed_task_index = snapshot.last_completed_task_index
        self._completed_task_ids = list(snapshot.extra_metadata.get("completed_task_ids", []))

    def report_memory_usage(self) -> MemoryUsageReport:
        """Zero raw training examples stored; tracks Fisher & anchor tensor bytes honestly."""
        ewc_bytes = self.ewc_state_bytes()
        return MemoryUsageReport(
            samples_stored=0,
            estimated_bytes=ewc_bytes,
            parameter_state_bytes=self._parameter_bytes,
            budget_samples=0,
            notes=f"strategy={self.ewc_strategy}, lambda={self.ewc_lambda}, ewc_state_bytes={ewc_bytes}",
        )
