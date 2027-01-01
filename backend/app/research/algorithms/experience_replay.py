"""Reproducible Experience Replay (ER) continual-learning algorithm (Phase 3.4).

Reuses the shared Phase 3.3 optimizer policy (`fresh_optimizer_per_task`), Phase 2.6
PyTorch model registry/losses/metrics, and a strictly bounded `ReplayBuffer`.
Does NOT implement EWC, LwF, or adaptive memory allocation.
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
from app.ml.metrics import compute_classification_metrics, compute_regression_metrics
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
from app.research.memory.replay_buffer import ReplayBuffer, ReplayBufferError
from app.research.tasks.task_definition import ResearchTask
from app.services.execution_adapter import ExecutionCancelledError


def _clone_state_to_cpu(state_dict: dict[str, Any]) -> dict[str, Any]:
    return {
        k: v.detach().cpu().clone() if isinstance(v, torch.Tensor) else v
        for k, v in state_dict.items()
    }


class ExperienceReplayAlgorithm(ContinualLearningAlgorithm):
    """Bounded-memory Experience Replay baseline with deterministic sampling."""

    VERSION = "1.0.0"

    def __init__(self) -> None:
        self._model: nn.Module | None = None
        self._buffer: ReplayBuffer | None = None
        self._device: torch.device = torch.device("cpu")
        self._config: ResearchRunConfig | None = None
        self._task_type: str = "classification"
        self._input_dim: int = 0
        self._output_dim: int = 0
        self._optimizer_name: str = "adam"
        self._loss_name: str = "cross_entropy"
        self._weight_decay: float = 0.0
        self._replay_batch_size: int | None = None
        self._replay_ratio: float = 1.0
        self._init_count: int = 0
        self._last_completed_task_index: int = -1
        self._completed_task_ids: list[str] = []
        self._class_labels: list[str] | None = None
        self._parameter_count: int = 0
        self._parameter_bytes: int = 0

    @property
    def algorithm_id(self) -> str:
        return "experience_replay"

    @property
    def init_count(self) -> int:
        return self._init_count

    @property
    def model(self) -> nn.Module:
        if self._model is None:
            raise RuntimeError("ExperienceReplayAlgorithm has not been initialized.")
        return self._model

    @property
    def replay_buffer(self) -> ReplayBuffer:
        if self._buffer is None:
            raise RuntimeError("ReplayBuffer has not been initialized.")
        return self._buffer

    def initialize(
        self,
        config: ResearchRunConfig,
        initial_model_state: dict[str, Any],
    ) -> None:
        if self._model is not None:
            raise RuntimeError(
                "ExperienceReplayAlgorithm.initialize() must be called only ONCE per run."
            )

        self._config = config
        hp = config.algorithm_hyperparameters or {}
        self._task_type = str(hp.get("task_type", "classification"))
        self._input_dim = int(hp["input_dim"])
        self._output_dim = int(hp["output_dim"])
        self._optimizer_name = str(hp.get("optimizer", "adam")).strip().lower()
        self._loss_name = "mse" if self._task_type == "regression" else "cross_entropy"
        self._weight_decay = float(hp.get("weight_decay", 0.0))
        self._class_labels = list(hp["class_labels"]) if hp.get("class_labels") else None

        capacity = int(config.memory_budget_samples or hp.get("memory_capacity") or 0)
        if capacity < 1:
            raise ReplayBufferError("Experience Replay requires memory_capacity >= 1.")
        selection_strategy = str(hp.get("selection_strategy", "reservoir_sampling")).strip()
        rbs = hp.get("replay_batch_size")
        self._replay_batch_size = int(rbs) if rbs is not None else None
        if self._replay_batch_size is not None and self._replay_batch_size < 1:
            raise ReplayBufferError("replay_batch_size must be >= 1.")
        self._replay_ratio = float(hp.get("replay_ratio", 1.0))
        if not (0.0 < self._replay_ratio <= 5.0):
            raise ReplayBufferError("replay_ratio must be in (0.0, 5.0].")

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
        self._buffer = ReplayBuffer(
            max_capacity=capacity,
            selection_strategy=selection_strategy,
            task_type=self._task_type,
            input_dim=self._input_dim,
            seed=config.random_seed,
        )
        self._init_count += 1

    def train_on_task(
        self,
        task: ResearchTask,
        train_data: Any,
        context: dict[str, Any] | None = None,
    ) -> TaskTrainingReport:
        if self._model is None or self._config is None or self._buffer is None:
            raise RuntimeError("Algorithm must be initialized before train_on_task().")

        x_train, y_train = train_data
        ctx = context or {}
        val_data = ctx.get("val_data")
        cancel_event: threading.Event | None = ctx.get("cancel_event")
        epoch_callback = ctx.get("epoch_callback")

        x_tr_t = torch.from_numpy(np.ascontiguousarray(x_train, dtype=np.float32))
        if self._task_type == "regression":
            y_tr_t = torch.from_numpy(np.ascontiguousarray(y_train, dtype=np.float32)).view(-1, 1)
        else:
            y_tr_t = torch.from_numpy(np.ascontiguousarray(y_train, dtype=np.int64))

        gen = torch.Generator()
        gen.manual_seed(self._config.random_seed + task.task_index)
        loader = DataLoader(
            TensorDataset(x_tr_t, y_tr_t),
            batch_size=self._config.batch_size,
            shuffle=True,
            generator=gen,
        )

        # Identical optimizer policy to Naive Fine-tuning for fair comparisons!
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
        replayed_before = self._buffer._total_replayed
        epoch_history: list[dict[str, Any]] = []
        last_train_loss: float | None = None
        last_train_acc: float | None = None

        for epoch in range(1, self._config.epochs_per_task + 1):
            if cancel_event and cancel_event.is_set():
                raise ExecutionCancelledError(
                    f"Cancelled before task '{task.task_id}' epoch {epoch}."
                )
            self._model.train()
            loss_sum = 0.0
            n_items = 0
            tr_true: list[np.ndarray] = []
            tr_pred: list[np.ndarray] = []

            for xb, yb in loader:
                if cancel_event and cancel_event.is_set():
                    raise ExecutionCancelledError(
                        f"Cancelled during task '{task.task_id}' epoch {epoch}."
                    )

                cur_n = int(xb.shape[0])
                if len(self._buffer) > 0:
                    req_replay = (
                        self._replay_batch_size
                        if self._replay_batch_size is not None
                        else max(1, int(round(cur_n * self._replay_ratio)))
                    )
                    rx_np, ry_np = self._buffer.sample_batch(req_replay)
                    if rx_np is not None and ry_np is not None:
                        rx_t = torch.from_numpy(rx_np)
                        if self._task_type == "regression":
                            ry_t = torch.from_numpy(ry_np).view(-1, 1)
                        else:
                            ry_t = torch.from_numpy(ry_np)
                        xb = torch.cat([xb, rx_t], dim=0)
                        yb = torch.cat([yb, ry_t], dim=0)

                xb = xb.to(self._device)
                yb = yb.to(self._device)
                optimizer.zero_grad()
                out = self._model(xb)
                loss = criterion(out, yb)
                loss.backward()
                optimizer.step()

                bn = int(xb.shape[0])
                loss_sum += float(loss.item()) * bn
                n_items += bn
                if self._task_type == "regression":
                    tr_true.append(yb.detach().cpu().numpy().reshape(-1))
                    tr_pred.append(out.detach().cpu().numpy().reshape(-1))
                else:
                    tr_true.append(yb.detach().cpu().numpy())
                    tr_pred.append(torch.argmax(out, dim=1).detach().cpu().numpy())

            avg_loss = loss_sum / max(1, n_items)
            last_train_loss = round(avg_loss, 6)
            yt = np.concatenate(tr_true)
            yp = np.concatenate(tr_pred)

            row: dict[str, Any] = {"epoch": epoch, "train_loss": last_train_loss}
            if self._task_type == "regression":
                rm = compute_regression_metrics(y_true=yt, y_pred=yp, loss=avg_loss)
                row["train_mse"] = rm["mse"]
                row["train_rmse"] = rm["rmse"]
                row["train_mae"] = rm["mae"]
            else:
                last_train_acc = round(float(np.mean(yt == yp)), 6)
                row["train_accuracy"] = last_train_acc

            if val_data is not None:
                val_rep = self.evaluate_on_task(task, val_data, stage_index=task.task_index)
                row["val_loss"] = val_rep.loss
                if self._task_type == "regression":
                    row["val_rmse"] = val_rep.metadata.get("rmse")
                else:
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
                "replayed_samples_during_task": self._buffer._total_replayed - replayed_before,
                "epoch_history": epoch_history,
            },
        )

    def after_task_complete(
        self,
        task: ResearchTask,
        train_data: Any,
        *,
        dataset_id: str = "",
        dataset_version_id: str = "",
    ) -> None:
        """Insert eligible current-task TRAINING examples only into the bounded buffer."""
        if self._buffer is None:
            raise RuntimeError("ReplayBuffer not initialized.")
        self._buffer.update_after_task(
            task.task_index,
            train_data,
            task_id=task.task_id,
            dataset_id=dataset_id or (task.dataset_id or ""),
            dataset_version_id=dataset_version_id,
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
        """Strictly read-only evaluation — NEVER mutates model weights or replay buffer."""
        if self._model is None:
            raise RuntimeError("Algorithm not initialized.")
        x_eval, y_eval = eval_data
        x_t = torch.from_numpy(np.ascontiguousarray(x_eval, dtype=np.float32)).to(self._device)
        criterion = _build_loss(self._loss_name)

        self._model.eval()
        with torch.inference_mode():
            logits = self._model(x_t)
            if self._task_type == "regression":
                y_t = torch.from_numpy(np.ascontiguousarray(y_eval, dtype=np.float32)).view(-1, 1).to(self._device)
                loss = float(criterion(logits, y_t).item())
                metrics = compute_regression_metrics(
                    y_true=y_eval,
                    y_pred=logits.detach().cpu().numpy(),
                    loss=loss,
                )
                return TaskEvaluationReport(
                    stage_index=stage_index,
                    task_index=task.task_index,
                    task_id=task.task_id,
                    accuracy=None,
                    loss=metrics["loss"],
                    sample_count=metrics["sample_count"],
                    metadata=metrics,
                )

            y_t = torch.from_numpy(np.ascontiguousarray(y_eval, dtype=np.int64)).to(self._device)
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
        buffer_dict = self.replay_buffer.to_serializable_dict()
        return AlgorithmStateSnapshot(
            algorithm_id=self.algorithm_id,
            last_completed_task_index=self._last_completed_task_index,
            state_dict=_clone_state_to_cpu(self.model.state_dict()),
            memory_metadata=self.replay_buffer.detailed_stats(
                parameter_state_bytes=self._parameter_bytes
            ),
            extra_metadata={
                "algorithm_version": self.VERSION,
                "completed_task_ids": list(self._completed_task_ids),
                "optimizer_policy": "fresh_optimizer_per_task",
                "replay_buffer_state": buffer_dict,
                "task_type": self._task_type,
                "input_dim": self._input_dim,
                "output_dim": self._output_dim,
            },
        )

    def load_state(self, snapshot: AlgorithmStateSnapshot) -> None:
        self.model.load_state_dict(snapshot.state_dict)
        buf_state = snapshot.extra_metadata.get("replay_buffer_state")
        if isinstance(buf_state, dict):
            self.replay_buffer.load_serializable_dict(buf_state)
        self._last_completed_task_index = snapshot.last_completed_task_index
        self._completed_task_ids = list(snapshot.extra_metadata.get("completed_task_ids", []))

    def report_memory_usage(self) -> MemoryUsageReport:
        return self.replay_buffer.report_usage(parameter_state_bytes=self._parameter_bytes)
