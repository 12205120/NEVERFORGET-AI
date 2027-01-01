"""Learning without Forgetting (LwF) continual-learning algorithm (Phase 3.6).

Preserves prior model behavior across sequential classification tasks with a
COMPATIBLE SHARED OUTPUT SPACE using temperature-scaled KL divergence knowledge
distillation on current-task inputs only (zero historical training exemplars):

    L_KD    = T^2 * D_KL( p_teacher^T || p_student^T )
    L_total = L_current + alpha * L_KD

Loss convention:
- Teacher probabilities: p_teacher^T = softmax(teacher_logits.detach() / T, dim=-1)
- Student log-probs:     log p_student^T = log_softmax(student_logits / T, dim=-1)
- Reduction:             F.kl_div(log_p_student, p_teacher, reduction="batchmean")
                         computes mean per-example KL divergence across the batch.
- Scaling:               Multiplied by T^2 to preserve gradient magnitude (Hinton et al., 2015).

Supported task settings (strictly enforced):
- Classification only (`task_type == "classification"`, `output_dim >= 2`).
- Shared output spaces (`domain_incremental`, or `task_incremental` with identical
  class mappings and label semantics across tasks).
- Explicitly rejects disjoint `class_incremental` sequences, `regression`,
  mismatched output dimensions, or mismatched class semantics with clear errors.

Limitation documented honestly:
- Distillation uses ONLY current-task inputs, which may not cover the previous
  task input distribution. Does NOT store or replay previous-task examples.
- Does NOT implement adaptive memory allocation.
"""

import math
import threading
import time
from typing import Any

import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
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


ALLOWED_LWF_SCENARIOS: frozenset[str] = frozenset({"domain_incremental", "task_incremental"})


class LwFError(Exception):
    """Raised on invalid LwF configuration, incompatible outputs, or corrupted state."""


def _clone_state_to_cpu(state_dict: dict[str, Any]) -> dict[str, Any]:
    return {
        k: v.detach().cpu().clone() if isinstance(v, torch.Tensor) else v
        for k, v in state_dict.items()
    }


def _tensor_dict_bytes(d: dict[str, Any]) -> int:
    return int(
        sum(
            v.numel() * v.element_size()
            for v in d.values()
            if isinstance(v, torch.Tensor)
        )
    )


def compute_distillation_loss(
    student_logits: torch.Tensor,
    teacher_logits: torch.Tensor,
    *,
    temperature: float,
    alpha: float = 1.0,
) -> tuple[torch.Tensor, torch.Tensor]:
    """
    Compute numerically stable temperature-scaled KL divergence distillation loss:

        L_KD = T^2 * KL( softmax(z_t / T) || softmax(z_s / T) )

    Teacher logits are defensively detached so gradients flow strictly through
    the student. Returns `(kd_loss_scaled, kl_raw_detached)`.
    """
    if not math.isfinite(temperature) or temperature <= 0.0 or temperature > 100.0:
        raise LwFError("temperature must be a finite float in (0.0, 100.0].")
    if not math.isfinite(alpha) or alpha < 0.0 or alpha > 1000.0:
        raise LwFError("distill_weight (alpha) must be a finite float in [0.0, 1000.0].")
    if student_logits.ndim != 2 or teacher_logits.ndim != 2:
        raise LwFError(
            f"Distillation expects 2D logits (batch, classes); got "
            f"student={tuple(student_logits.shape)}, teacher={tuple(teacher_logits.shape)}."
        )
    if student_logits.shape != teacher_logits.shape:
        raise LwFError(
            f"Incompatible teacher/student logit shapes: "
            f"student={tuple(student_logits.shape)} vs teacher={tuple(teacher_logits.shape)}."
        )
    if student_logits.shape[1] < 2:
        raise LwFError(
            f"Classification KL distillation requires at least 2 output classes (got {student_logits.shape[1]})."
        )

    t_logits = teacher_logits.detach()
    t_probs = F.softmax(t_logits / temperature, dim=-1)
    s_log_probs = F.log_softmax(student_logits / temperature, dim=-1)
    kl_raw = F.kl_div(s_log_probs, t_probs, reduction="batchmean")
    kd_loss = (temperature * temperature) * kl_raw
    return kd_loss, kl_raw.detach()


class LearningWithoutForgettingAlgorithm(ContinualLearningAlgorithm):
    """Knowledge-distillation continual learning with frozen previous-task teacher."""

    VERSION = "1.0.0"

    def __init__(self) -> None:
        self._model: nn.Module | None = None
        self._teacher: nn.Module | None = None
        self._device: torch.device = torch.device("cpu")
        self._config: ResearchRunConfig | None = None
        self._model_id: str = "simple_mlp"
        self._model_hyperparameters: dict[str, Any] = {}
        self._task_type: str = "classification"
        self._input_dim: int = 0
        self._output_dim: int = 0
        self._optimizer_name: str = "adam"
        self._loss_name: str = "cross_entropy"
        self._weight_decay: float = 0.0
        self._class_labels: list[str] | None = None

        # LwF hyperparameters
        self.temperature: float = 2.0
        self.distill_weight: float = 1.0

        # Telemetry & provenance
        self._init_count: int = 0
        self._last_completed_task_index: int = -1
        self._completed_task_ids: list[str] = []
        self._parameter_count: int = 0
        self._parameter_bytes: int = 0
        self._teacher_meta: dict[str, Any] | None = None
        self._teacher_history: list[dict[str, Any]] = []
        self._last_supervised_loss: float = 0.0
        self._last_distill_loss: float = 0.0
        self._last_total_loss: float = 0.0

    @property
    def algorithm_id(self) -> str:
        return "learning_without_forgetting"

    @property
    def init_count(self) -> int:
        return self._init_count

    @property
    def model(self) -> nn.Module:
        if self._model is None:
            raise RuntimeError("LearningWithoutForgettingAlgorithm has not been initialized.")
        return self._model

    @property
    def teacher(self) -> nn.Module | None:
        return self._teacher

    def _build_frozen_teacher(self, state_dict: dict[str, Any]) -> nn.Module:
        """Instantiate an isolated frozen teacher with zero gradient tracking."""
        teacher = build_model(
            model_id=self._model_id,
            task_type=self._task_type,
            input_dim=self._input_dim,
            output_dim=self._output_dim,
            hyperparameters=dict(self._model_hyperparameters),
        )
        teacher.load_state_dict(_clone_state_to_cpu(state_dict))
        teacher = teacher.to(self._device)
        teacher.eval()
        for param in teacher.parameters():
            param.requires_grad_(False)
        return teacher

    def _validate_teacher_compatibility(self, context: dict[str, Any] | None = None) -> None:
        if self._teacher is None:
            return
        ctx = context or {}
        if "class_labels" in ctx and ctx["class_labels"] is not None:
            incoming = list(ctx["class_labels"])
            if self._class_labels is not None and incoming != self._class_labels:
                raise LwFError(
                    f"Incompatible class semantics between teacher ({self._class_labels}) "
                    f"and incoming task ({incoming}). LwF refuses to distill mismatched class logits."
                )
        if "output_dim" in ctx and ctx["output_dim"] is not None:
            inc_dim = int(ctx["output_dim"])
            if inc_dim != self._output_dim:
                raise LwFError(
                    f"Incompatible output dimension between teacher ({self._output_dim}) "
                    f"and incoming task ({inc_dim})."
                )
        # Ensure teacher remains strictly frozen
        for name, param in self._teacher.named_parameters():
            if param.requires_grad:
                raise LwFError(f"Frozen teacher invariant violated: parameter '{name}' has requires_grad=True.")

    def initialize(
        self,
        config: ResearchRunConfig,
        initial_model_state: dict[str, Any],
    ) -> None:
        if self._model is not None:
            raise RuntimeError("LearningWithoutForgettingAlgorithm.initialize() must be called only ONCE per run.")

        self._config = config
        hp = config.algorithm_hyperparameters or {}
        scenario_val = config.scenario.value
        if scenario_val not in ALLOWED_LWF_SCENARIOS:
            raise LwFError(
                f"LwF currently supports shared-output classification scenarios "
                f"({', '.join(sorted(ALLOWED_LWF_SCENARIOS))}) only; received '{scenario_val}'. "
                "Disjoint class-incremental logit distillation requires dedicated old/new class head "
                "handling and is rejected rather than silently comparing mismatched classes."
            )

        task_type = str(hp.get("task_type", "classification")).strip()
        if task_type != "classification":
            raise LwFError(
                f"LwF KL-divergence distillation supports 'classification' only "
                f"(received task_type='{task_type}'). Regression requires a separate justified "
                "distillation objective."
            )

        self._model_id = str(config.model_id).strip()
        self._model_hyperparameters = dict(hp.get("model_hyperparameters", {}))
        self._task_type = task_type
        self._input_dim = int(hp["input_dim"])
        self._output_dim = int(hp["output_dim"])
        if self._output_dim < 2:
            raise LwFError(
                f"LwF classification KL distillation requires output_dim >= 2 (got {self._output_dim})."
            )
        self._optimizer_name = str(hp.get("optimizer", "adam")).strip().lower()
        self._loss_name = "cross_entropy"
        self._weight_decay = float(hp.get("weight_decay", 0.0))
        self._class_labels = list(hp["class_labels"]) if hp.get("class_labels") else None

        temp = float(hp.get("temperature", 2.0))
        if not math.isfinite(temp) or temp <= 0.0 or temp > 100.0:
            raise LwFError("temperature must be a finite float in (0.0, 100.0].")
        self.temperature = temp

        alpha = float(hp.get("distill_weight", 1.0))
        if not math.isfinite(alpha) or alpha < 0.0 or alpha > 1000.0:
            raise LwFError("distill_weight must be a finite float in [0.0, 1000.0].")
        self.distill_weight = alpha

        configure_random_seed(config.random_seed, deterministic=config.deterministic)
        self._device = select_device(str(hp.get("device", "auto")))

        model = build_model(
            model_id=self._model_id,
            task_type=self._task_type,
            input_dim=self._input_dim,
            output_dim=self._output_dim,
            hyperparameters=dict(self._model_hyperparameters),
        )
        if initial_model_state:
            model.load_state_dict(initial_model_state)

        self._model = model.to(self._device)
        self._teacher = None
        self._parameter_count = int(sum(p.numel() for p in self._model.parameters()))
        self._parameter_bytes = int(
            sum(p.numel() * p.element_size() for p in self._model.parameters())
        )
        self._init_count += 1

    def teacher_state_bytes(self) -> int:
        if self._teacher is None:
            return 0
        return _tensor_dict_bytes(self._teacher.state_dict())

    def lwf_state_summary(self) -> dict[str, Any]:
        return {
            "temperature": self.temperature,
            "distill_weight": self.distill_weight,
            "output_compatibility": "shared_classification_head",
            "distillation_inputs": "current_task_inputs_only",
            "has_frozen_teacher": self._teacher is not None,
            "teacher_state_bytes": self.teacher_state_bytes(),
            "teacher_meta": dict(self._teacher_meta) if self._teacher_meta else None,
            "teacher_history": list(self._teacher_history),
            "last_supervised_loss": round(self._last_supervised_loss, 6),
            "last_distill_loss": round(self._last_distill_loss, 6),
            "last_total_loss": round(self._last_total_loss, 6),
        }

    def train_on_task(
        self,
        task: ResearchTask,
        train_data: Any,
        context: dict[str, Any] | None = None,
    ) -> TaskTrainingReport:
        if self._model is None or self._config is None:
            raise RuntimeError("Algorithm must be initialized before train_on_task().")

        ctx = context or {}
        self._validate_teacher_compatibility(ctx)

        x_train, y_train = train_data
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

        use_distillation = self._teacher is not None
        if self._teacher is not None:
            self._teacher.eval()

        started = time.perf_counter()
        epoch_history: list[dict[str, Any]] = []
        last_sup: float | None = None
        last_kd: float = 0.0
        last_tot: float = 0.0
        last_acc: float | None = None

        for epoch in range(1, self._config.epochs_per_task + 1):
            if cancel_event and cancel_event.is_set():
                raise ExecutionCancelledError(
                    f"Cancelled before task '{task.task_id}' epoch {epoch}."
                )
            self._model.train()
            sup_sum = 0.0
            kd_sum = 0.0
            tot_sum = 0.0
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

                student_logits = self._model(xb)
                sup_loss = criterion(student_logits, yb)
                if use_distillation and self._teacher is not None:
                    with torch.no_grad():
                        teacher_logits = self._teacher(xb)
                    kd_loss, _ = compute_distillation_loss(
                        student_logits,
                        teacher_logits,
                        temperature=self.temperature,
                        alpha=self.distill_weight,
                    )
                    total_loss = sup_loss + self.distill_weight * kd_loss
                    kd_val = float(kd_loss.detach().item())
                else:
                    kd_loss = torch.zeros((), device=self._device, dtype=torch.float32)
                    total_loss = sup_loss
                    kd_val = 0.0

                total_loss.backward()
                optimizer.step()

                bn = int(xb.shape[0])
                sup_val = float(sup_loss.detach().item())
                tot_val = float(total_loss.detach().item())
                sup_sum += sup_val * bn
                kd_sum += kd_val * bn
                tot_sum += tot_val * bn
                n_items += bn
                tr_true.append(yb.detach().cpu().numpy())
                tr_pred.append(torch.argmax(student_logits, dim=1).detach().cpu().numpy())

            avg_sup = sup_sum / max(1, n_items)
            avg_kd = kd_sum / max(1, n_items)
            avg_tot = tot_sum / max(1, n_items)
            self._last_supervised_loss = avg_sup
            self._last_distill_loss = avg_kd
            self._last_total_loss = avg_tot
            last_sup = round(avg_sup, 6)
            last_kd = round(avg_kd, 6)
            last_tot = round(avg_tot, 6)
            last_acc = round(float(np.mean(np.concatenate(tr_true) == np.concatenate(tr_pred))), 6)

            row: dict[str, Any] = {
                "epoch": epoch,
                "train_loss": last_sup,
                "supervised_loss": last_sup,
                "distill_loss": last_kd,
                "weighted_distill_loss": round(self.distill_weight * avg_kd, 6),
                "total_loss": last_tot,
                "train_accuracy": last_acc,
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
            train_loss=last_sup,
            train_accuracy=last_acc,
            duration_seconds=duration,
            parameter_count=self._parameter_count,
            metadata={
                "optimizer_policy": "fresh_optimizer_per_task",
                "optimizer": self._optimizer_name,
                "learning_rate": self._config.learning_rate,
                "random_seed": self._config.random_seed + task.task_index,
                "device_used": str(self._device),
                "distillation_applied": use_distillation,
                "temperature": self.temperature,
                "distill_weight": self.distill_weight,
                "final_supervised_loss": last_sup,
                "final_distill_loss": last_kd,
                "final_total_loss": last_tot,
                "epoch_history": epoch_history,
            },
        )

    def after_task_complete(self, task: ResearchTask, train_data: Any) -> None:
        """
        Freeze the updated student snapshot as the immutable teacher for the NEXT task.
        Never reads or retains historical training data.
        """
        _ = train_data
        snap_cpu = _clone_state_to_cpu(self.model.state_dict())
        self._teacher = self._build_frozen_teacher(snap_cpu)
        meta = {
            "source_task_index": task.task_index,
            "source_task_id": task.task_id,
            "parameter_count": self._parameter_count,
            "teacher_state_bytes": self.teacher_state_bytes(),
            "output_dim": self._output_dim,
            "class_labels": list(self._class_labels) if self._class_labels else None,
        }
        self._teacher_meta = meta
        self._teacher_history.append(meta)
        self._last_completed_task_index = task.task_index
        if task.task_id not in self._completed_task_ids:
            self._completed_task_ids.append(task.task_id)

    def evaluate_on_task(
        self,
        task: ResearchTask,
        eval_data: Any,
        stage_index: int,
    ) -> TaskEvaluationReport:
        """Strictly read-only student evaluation under `model.eval()` and `torch.inference_mode()`."""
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
        teacher_state = (
            _clone_state_to_cpu(self._teacher.state_dict())
            if self._teacher is not None
            else None
        )
        lwf_payload: dict[str, Any] = {
            "temperature": self.temperature,
            "distill_weight": self.distill_weight,
            "model_id": self._model_id,
            "model_hyperparameters": dict(self._model_hyperparameters),
            "task_type": self._task_type,
            "input_dim": self._input_dim,
            "output_dim": self._output_dim,
            "class_labels": list(self._class_labels) if self._class_labels else None,
            "teacher_state_dict": teacher_state,
            "teacher_meta": dict(self._teacher_meta) if self._teacher_meta else None,
            "teacher_history": list(self._teacher_history),
        }
        return AlgorithmStateSnapshot(
            algorithm_id=self.algorithm_id,
            last_completed_task_index=self._last_completed_task_index,
            state_dict=_clone_state_to_cpu(self.model.state_dict()),
            memory_metadata=self.lwf_state_summary(),
            extra_metadata={
                "algorithm_version": self.VERSION,
                "completed_task_ids": list(self._completed_task_ids),
                "optimizer_policy": "fresh_optimizer_per_task",
                "lwf_state": lwf_payload,
                "task_type": self._task_type,
                "input_dim": self._input_dim,
                "output_dim": self._output_dim,
            },
        )

    def load_state(self, snapshot: AlgorithmStateSnapshot) -> None:
        st = snapshot.extra_metadata.get("lwf_state")
        if not isinstance(st, dict):
            raise LwFError("Missing lwf_state inside snapshot.")

        if str(st.get("model_id", self._model_id)) != self._model_id:
            raise LwFError(
                f"Model mismatch in LwF checkpoint: got '{st.get('model_id')}', expected '{self._model_id}'."
            )
        if int(st.get("input_dim", self._input_dim)) != self._input_dim or int(
            st.get("output_dim", self._output_dim)
        ) != self._output_dim:
            raise LwFError(
                f"Dimension mismatch in LwF checkpoint: got ({st.get('input_dim')}, {st.get('output_dim')}), "
                f"expected ({self._input_dim}, {self._output_dim})."
            )
        ckpt_labels = st.get("class_labels")
        if ckpt_labels is not None and self._class_labels is not None and list(ckpt_labels) != self._class_labels:
            raise LwFError(
                f"Class semantics mismatch in LwF checkpoint: got {ckpt_labels}, expected {self._class_labels}."
            )

        temp = float(st["temperature"])
        alpha = float(st["distill_weight"])
        if not math.isfinite(temp) or temp <= 0.0 or temp > 100.0:
            raise LwFError(f"Invalid temperature {temp} in LwF checkpoint.")
        if not math.isfinite(alpha) or alpha < 0.0 or alpha > 1000.0:
            raise LwFError(f"Invalid distill_weight {alpha} in LwF checkpoint.")

        student_shapes = {k: tuple(v.shape) for k, v in self.model.state_dict().items()}
        for name, tensor in snapshot.state_dict.items():
            if name not in student_shapes:
                raise LwFError(f"Student checkpoint references unknown parameter '{name}'.")
            if tuple(tensor.shape) != student_shapes[name]:
                raise LwFError(
                    f"Student tensor shape mismatch for '{name}': got {tuple(tensor.shape)}, expected {student_shapes[name]}."
                )
        self.model.load_state_dict(snapshot.state_dict)

        t_sd = st.get("teacher_state_dict")
        if t_sd is not None:
            if not isinstance(t_sd, dict):
                raise LwFError("Invalid teacher_state_dict in LwF checkpoint.")
            for name, tensor in t_sd.items():
                if name not in student_shapes:
                    raise LwFError(f"Teacher checkpoint references unknown parameter '{name}'.")
                if tuple(tensor.shape) != student_shapes[name]:
                    raise LwFError(
                        f"Teacher tensor shape mismatch for '{name}': got {tuple(tensor.shape)}, expected {student_shapes[name]}."
                    )
            self._teacher = self._build_frozen_teacher(t_sd)
        else:
            self._teacher = None

        self.temperature = temp
        self.distill_weight = alpha
        self._teacher_meta = dict(st["teacher_meta"]) if st.get("teacher_meta") else None
        self._teacher_history = list(st.get("teacher_history", []))
        self._last_completed_task_index = snapshot.last_completed_task_index
        self._completed_task_ids = list(snapshot.extra_metadata.get("completed_task_ids", []))

    def report_memory_usage(self) -> MemoryUsageReport:
        """Zero raw training examples stored; tracks frozen teacher model bytes honestly."""
        t_bytes = self.teacher_state_bytes()
        return MemoryUsageReport(
            samples_stored=0,
            estimated_bytes=t_bytes,
            parameter_state_bytes=self._parameter_bytes,
            budget_samples=0,
            notes=(
                f"temperature={self.temperature}, distill_weight={self.distill_weight}, "
                f"has_teacher={self._teacher is not None}, teacher_state_bytes={t_bytes}"
            ),
        )
