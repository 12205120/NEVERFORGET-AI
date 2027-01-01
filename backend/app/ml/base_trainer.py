"""Reusable PyTorch training & evaluation loop abstraction (Phase 2.6)."""

from dataclasses import dataclass
import threading
from typing import Any

import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

from app.ml.metrics import compute_classification_metrics, compute_regression_metrics
from app.services.execution_adapter import ExecutionCancelledError, ExecutionReporter


class TrainerConfigError(Exception):
    """Raised on unsupported loss, optimizer, or invalid training hyperparameters."""


ALLOWED_LOSSES: dict[str, tuple[str, ...]] = {
    "classification": ("cross_entropy",),
    "binary_classification": ("bce_with_logits",),
    "regression": ("mse",),
}
ALLOWED_OPTIMIZERS: frozenset[str] = frozenset({"sgd", "adam", "adamw"})


@dataclass(frozen=True)
class TrainingConfig:
    task_type: str
    epochs: int
    batch_size: int
    learning_rate: float
    optimizer_name: str = "adam"
    loss_name: str | None = None
    weight_decay: float = 0.0
    momentum: float = 0.9

    def resolved_loss_name(self) -> str:
        if self.loss_name:
            return self.loss_name.strip().lower()
        if self.task_type == "classification":
            return "cross_entropy"
        if self.task_type == "binary_classification":
            return "bce_with_logits"
        if self.task_type == "regression":
            return "mse"
        raise TrainerConfigError(f"Unsupported task_type '{self.task_type}'.")


@dataclass(frozen=True)
class EpochResult:
    epoch: int
    train_metrics: dict[str, Any]
    val_metrics: dict[str, Any]


@dataclass(frozen=True)
class TrainingOutcome:
    training_history: list[dict[str, Any]]
    validation_history: list[dict[str, Any]]
    final_train_metrics: dict[str, Any]
    final_val_metrics: dict[str, Any]
    best_epoch: int
    best_val_metrics: dict[str, Any]
    best_model_state_dict: dict[str, Any]
    latest_model_state_dict: dict[str, Any]
    latest_optimizer_state_dict: dict[str, Any]
    optimizer_name: str
    loss_name: str


def _validate_config(config: TrainingConfig, *, max_epochs: int, max_batch_size: int) -> str:
    if config.task_type not in ALLOWED_LOSSES:
        raise TrainerConfigError(
            f"Unsupported task_type '{config.task_type}'. Supported: {', '.join(sorted(ALLOWED_LOSSES))}."
        )
    loss_name = config.resolved_loss_name()
    if loss_name not in ALLOWED_LOSSES[config.task_type]:
        raise TrainerConfigError(
            f"Loss '{loss_name}' is incompatible with task_type '{config.task_type}'. "
            f"Allowed: {', '.join(ALLOWED_LOSSES[config.task_type])}."
        )
    opt = config.optimizer_name.strip().lower()
    if opt not in ALLOWED_OPTIMIZERS:
        raise TrainerConfigError(
            f"Unsupported optimizer '{config.optimizer_name}'. Allowed: {', '.join(sorted(ALLOWED_OPTIMIZERS))}."
        )
    if config.epochs < 1 or config.epochs > max_epochs:
        raise TrainerConfigError(f"epochs must be between 1 and {max_epochs}.")
    if config.batch_size < 1 or config.batch_size > max_batch_size:
        raise TrainerConfigError(f"batch_size must be between 1 and {max_batch_size}.")
    if not (0.0 < config.learning_rate <= 10.0):
        raise TrainerConfigError("learning_rate must be in (0.0, 10.0].")
    if config.weight_decay < 0.0 or config.weight_decay > 1.0:
        raise TrainerConfigError("weight_decay must be in [0.0, 1.0].")
    return loss_name


def _build_loss(loss_name: str) -> nn.Module:
    if loss_name == "cross_entropy":
        return nn.CrossEntropyLoss()
    if loss_name == "bce_with_logits":
        return nn.BCEWithLogitsLoss()
    if loss_name == "mse":
        return nn.MSELoss()
    raise TrainerConfigError(f"Unsupported loss '{loss_name}'.")


def _build_optimizer(model: nn.Module, config: TrainingConfig) -> torch.optim.Optimizer:
    opt = config.optimizer_name.strip().lower()
    if opt == "sgd":
        return torch.optim.SGD(
            model.parameters(),
            lr=config.learning_rate,
            momentum=config.momentum,
            weight_decay=config.weight_decay,
        )
    if opt == "adam":
        return torch.optim.Adam(
            model.parameters(),
            lr=config.learning_rate,
            weight_decay=config.weight_decay,
        )
    if opt == "adamw":
        return torch.optim.AdamW(
            model.parameters(),
            lr=config.learning_rate,
            weight_decay=config.weight_decay,
        )
    raise TrainerConfigError(f"Unsupported optimizer '{config.optimizer_name}'.")


def _clone_state_to_cpu(state_dict: dict[str, Any]) -> dict[str, Any]:
    return {
        key: value.detach().cpu().clone() if isinstance(value, torch.Tensor) else value
        for key, value in state_dict.items()
    }


class PyTorchTrainer:
    """Standard reusable PyTorch train/eval loop with real metric collection and cancellation."""

    def __init__(
        self,
        *,
        model: nn.Module,
        device: torch.device,
        config: TrainingConfig,
        num_classes: int | None = None,
        class_labels: list[str] | None = None,
        max_epochs: int = 200,
        max_batch_size: int = 1024,
        seed: int | None = None,
    ) -> None:
        self.loss_name = _validate_config(
            config,
            max_epochs=max_epochs,
            max_batch_size=max_batch_size,
        )
        self.model = model.to(device)
        self.device = device
        self.config = config
        self.num_classes = num_classes
        self.class_labels = class_labels
        self.seed = seed
        self.criterion = _build_loss(self.loss_name)
        self.optimizer = _build_optimizer(self.model, config)

    def _evaluate_split(self, loader: DataLoader[tuple[torch.Tensor, ...]]) -> dict[str, Any]:
        self.model.eval()
        total_loss = 0.0
        total_items = 0
        all_true: list[np.ndarray] = []
        all_pred: list[np.ndarray] = []

        with torch.inference_mode():
            for xb, yb in loader:
                xb = xb.to(self.device)
                yb = yb.to(self.device)
                logits = self.model(xb)
                loss = self.criterion(logits, yb)
                batch_n = int(xb.shape[0])
                total_loss += float(loss.item()) * batch_n
                total_items += batch_n

                if self.config.task_type == "classification":
                    preds = torch.argmax(logits, dim=1)
                    all_true.append(yb.detach().cpu().numpy())
                    all_pred.append(preds.detach().cpu().numpy())
                elif self.config.task_type == "binary_classification":
                    probs = torch.sigmoid(logits)
                    preds = (probs >= 0.5).to(torch.int64).view(-1)
                    all_true.append(yb.detach().cpu().to(torch.int64).view(-1).numpy())
                    all_pred.append(preds.detach().cpu().numpy())
                else:
                    all_true.append(yb.detach().cpu().numpy().reshape(-1))
                    all_pred.append(logits.detach().cpu().numpy().reshape(-1))

        if total_items == 0:
            raise ValueError("Evaluation split is empty.")
        avg_loss = total_loss / total_items
        y_true = np.concatenate(all_true, axis=0)
        y_pred = np.concatenate(all_pred, axis=0)

        if self.config.task_type in {"classification", "binary_classification"}:
            n_cls = 2 if self.config.task_type == "binary_classification" else int(self.num_classes or 2)
            return compute_classification_metrics(
                y_true=y_true,
                y_pred=y_pred,
                num_classes=n_cls,
                class_labels=self.class_labels,
                loss=avg_loss,
            )
        return compute_regression_metrics(
            y_true=y_true,
            y_pred=y_pred,
            loss=avg_loss,
        )

    def fit(
        self,
        *,
        x_train: torch.Tensor,
        y_train: torch.Tensor,
        x_val: torch.Tensor,
        y_val: torch.Tensor,
        reporter: ExecutionReporter | None = None,
        cancel_event: threading.Event | None = None,
    ) -> TrainingOutcome:
        if x_train.shape[0] == 0 or x_val.shape[0] == 0:
            raise ValueError("Train and validation splits must both be non-empty.")

        generator = torch.Generator()
        if self.seed is not None:
            generator.manual_seed(self.seed)

        train_ds = TensorDataset(x_train, y_train)
        val_ds = TensorDataset(x_val, y_val)
        train_loader = DataLoader(
            train_ds,
            batch_size=self.config.batch_size,
            shuffle=True,
            generator=generator,
        )
        val_loader = DataLoader(
            val_ds,
            batch_size=self.config.batch_size,
            shuffle=False,
        )

        training_history: list[dict[str, Any]] = []
        validation_history: list[dict[str, Any]] = []
        best_score: float | None = None
        best_epoch = 1
        best_val_metrics: dict[str, Any] = {}
        best_state: dict[str, Any] = _clone_state_to_cpu(self.model.state_dict())

        is_clf = self.config.task_type in {"classification", "binary_classification"}

        for epoch in range(1, self.config.epochs + 1):
            if cancel_event and cancel_event.is_set():
                raise ExecutionCancelledError(f"Cancellation requested before epoch {epoch}.")

            self.model.train()
            train_loss_sum = 0.0
            train_items = 0
            tr_true: list[np.ndarray] = []
            tr_pred: list[np.ndarray] = []

            for xb, yb in train_loader:
                if cancel_event and cancel_event.is_set():
                    raise ExecutionCancelledError(f"Cancellation observed during epoch {epoch}.")

                xb = xb.to(self.device)
                yb = yb.to(self.device)
                self.optimizer.zero_grad()
                logits = self.model(xb)
                loss = self.criterion(logits, yb)
                loss.backward()
                self.optimizer.step()

                batch_n = int(xb.shape[0])
                train_loss_sum += float(loss.item()) * batch_n
                train_items += batch_n

                if is_clf:
                    if self.config.task_type == "classification":
                        preds = torch.argmax(logits, dim=1)
                        tr_true.append(yb.detach().cpu().numpy())
                        tr_pred.append(preds.detach().cpu().numpy())
                    else:
                        preds = (torch.sigmoid(logits) >= 0.5).to(torch.int64).view(-1)
                        tr_true.append(yb.detach().cpu().to(torch.int64).view(-1).numpy())
                        tr_pred.append(preds.detach().cpu().numpy())
                else:
                    tr_true.append(yb.detach().cpu().numpy().reshape(-1))
                    tr_pred.append(logits.detach().cpu().numpy().reshape(-1))

            if train_items == 0:
                raise RuntimeError("No training batches were processed.")
            train_avg_loss = train_loss_sum / train_items
            y_tr_np = np.concatenate(tr_true, axis=0)
            y_tr_pred_np = np.concatenate(tr_pred, axis=0)
            if is_clf:
                n_cls = 2 if self.config.task_type == "binary_classification" else int(self.num_classes or 2)
                train_metrics = compute_classification_metrics(
                    y_true=y_tr_np,
                    y_pred=y_tr_pred_np,
                    num_classes=n_cls,
                    class_labels=self.class_labels,
                    loss=train_avg_loss,
                )
            else:
                train_metrics = compute_regression_metrics(
                    y_true=y_tr_np,
                    y_pred=y_tr_pred_np,
                    loss=train_avg_loss,
                )

            val_metrics = self._evaluate_split(val_loader)
            # Strip confusion matrix from per-epoch history to keep JSON compact; kept on final summary/artifact.
            tr_row = {"epoch": epoch, **{k: v for k, v in train_metrics.items() if k != "confusion_matrix"}}
            va_row = {"epoch": epoch, **{k: v for k, v in val_metrics.items() if k != "confusion_matrix"}}
            training_history.append(tr_row)
            validation_history.append(va_row)

            # Higher accuracy is better for classification; lower MSE/loss is better for regression.
            candidate = float(val_metrics["accuracy"]) if is_clf else -float(val_metrics["mse"])
            if best_score is None or candidate > best_score:
                best_score = candidate
                best_epoch = epoch
                best_val_metrics = dict(val_metrics)
                best_state = _clone_state_to_cpu(self.model.state_dict())

            if reporter is not None:
                pct = round((epoch / self.config.epochs) * 90.0 + 5.0, 2)
                if is_clf:
                    msg = (
                        f"Epoch {epoch}/{self.config.epochs} — "
                        f"train_loss={train_metrics['loss']:.4f}, train_acc={train_metrics['accuracy']:.4f}, "
                        f"val_loss={val_metrics['loss']:.4f}, val_acc={val_metrics['accuracy']:.4f}"
                    )
                else:
                    msg = (
                        f"Epoch {epoch}/{self.config.epochs} — "
                        f"train_loss={train_metrics['loss']:.4f}, "
                        f"val_loss={val_metrics['loss']:.4f}, val_rmse={val_metrics['rmse']:.4f}"
                    )
                reporter.report_progress(
                    progress=pct,
                    stage=f"training_epoch_{epoch}",
                    description=msg,
                )
                reporter.log("INFO", msg)

        return TrainingOutcome(
            training_history=training_history,
            validation_history=validation_history,
            final_train_metrics=training_history[-1],
            final_val_metrics=val_metrics,
            best_epoch=best_epoch,
            best_val_metrics=best_val_metrics,
            best_model_state_dict=best_state,
            latest_model_state_dict=_clone_state_to_cpu(self.model.state_dict()),
            latest_optimizer_state_dict=self.optimizer.state_dict(),
            optimizer_name=self.config.optimizer_name.strip().lower(),
            loss_name=self.loss_name,
        )
