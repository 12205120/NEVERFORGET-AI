"""PyTorch ExecutionAdapter plugging directly into Phase 2.5 orchestration."""

import threading
from typing import Any
import uuid

from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.ml.base_trainer import PyTorchTrainer, TrainingConfig
from app.ml.checkpoint_manager import save_checkpoint
from app.ml.dataset_loader import load_dataset_for_training
from app.ml.device_manager import select_device
from app.ml.model_registry import build_model
from app.ml.random_state import configure_random_seed
from app.repositories.experiment_run_repository import ExperimentRunRepository
from app.services.execution_adapter import (
    ExecutionAdapter,
    ExecutionCancelledError,
    ExecutionContext,
    ExecutionReporter,
)
from app.services.run_artifacts import ensure_run_directories, write_json_artifact


class PyTorchExecutionAdapter(ExecutionAdapter):
    """
    Executes a genuine PyTorch training & validation loop inside the existing
    Phase 2.5 LocalExecutionManager lifecycle. Records real measured metrics,
    saves state_dict checkpoints, and registers all artifacts honestly.
    """

    def __init__(
        self,
        *,
        session_factory: sessionmaker[Session],
        settings: Settings,
    ) -> None:
        self._session_factory = session_factory
        self._settings = settings

    def _register_artifact(
        self,
        *,
        run_id: uuid.UUID,
        name: str,
        artifact_type: str,
        relative_path: str,
        size_bytes: int,
        checksum_sha256: str,
    ) -> None:
        with self._session_factory() as db:
            repo = ExperimentRunRepository(db)
            repo.add_artifact(
                {
                    "run_id": run_id,
                    "name": name,
                    "artifact_type": artifact_type,
                    "relative_path": relative_path,
                    "size_bytes": size_bytes,
                    "checksum_sha256": checksum_sha256,
                }
            )

    def execute(
        self,
        context: ExecutionContext,
        reporter: ExecutionReporter,
        cancel_event: threading.Event,
    ) -> dict[str, Any]:
        tc = context.configuration_snapshot.get("training_config")
        if not isinstance(tc, dict):
            raise ValueError("Missing required 'training_config' in run configuration snapshot.")

        linked_ds = context.configuration_snapshot.get("linked_dataset")
        if not isinstance(linked_ds, dict) or not linked_ds.get("id"):
            raise ValueError("PyTorch training requires a valid dataset linked in the experiment.")

        model_id = str(tc.get("model_id", "")).strip()
        task_type = str(tc.get("task_type", "")).strip()
        target_column = str(tc.get("target_column", "")).strip()
        val_split = float(tc.get("val_split", 0.2))
        missing_strategy = str(tc.get("missing_strategy", "drop")).strip()
        text_column = str(tc.get("text_column", "text")).strip()
        optimizer_name = str(tc.get("optimizer", "adam")).strip().lower()
        loss_name = str(tc["loss"]).strip().lower() if tc.get("loss") else None
        learning_rate = float(tc.get("learning_rate", 0.001))
        batch_size = int(tc.get("batch_size", 32))
        epochs = int(tc.get("epochs", 5))
        weight_decay = float(tc.get("weight_decay", 0.0))
        device_pref = str(tc.get("device", "auto")).strip().lower()
        deterministic = bool(tc.get("deterministic", False))
        model_hyperparams = (
            dict(tc["model_hyperparameters"])
            if isinstance(tc.get("model_hyperparameters"), dict)
            else {}
        )
        seed_raw = context.configuration_snapshot.get("random_seed")
        random_seed = int(seed_raw) if seed_raw is not None else None

        dirs = ensure_run_directories(
            settings=self._settings,
            experiment_id=context.experiment_id,
            run_id=context.run_id,
        )

        # 1. Device selection
        device = select_device(device_pref)
        reporter.log("INFO", f"Selected PyTorch device: {device} (requested='{device_pref}').")

        # 2. Seed configuration
        seed_state = configure_random_seed(random_seed, deterministic=deterministic)
        reporter.log(
            "INFO",
            f"Seed configured (seed={seed_state.seed}, deterministic={seed_state.deterministic}).",
        )

        if cancel_event.is_set():
            raise ExecutionCancelledError("Cancelled prior to dataset loading.")

        # 3. Dataset loading
        reporter.report_progress(
            progress=3.0,
            stage="loading_dataset",
            description=f"Loading dataset '{linked_ds.get('name', linked_ds['id'])}'",
        )
        with self._session_factory() as db:
            loaded = load_dataset_for_training(
                db=db,
                settings=self._settings,
                dataset_id=uuid.UUID(str(linked_ds["id"])),
                task_type=task_type,
                target_column=target_column,
                val_split=val_split,
                missing_strategy=missing_strategy,
                text_column=text_column,
                seed=random_seed,
            )
        reporter.log(
            "INFO",
            f"Dataset loaded: {loaded.x_train.shape[0]} train / {loaded.x_val.shape[0]} val samples "
            f"(features={loaded.input_dim}, output_dim={loaded.output_dim}, dropped={loaded.dropped_rows}).",
        )

        # 4. Model construction
        model = build_model(
            model_id=model_id,
            task_type=task_type,
            input_dim=loaded.input_dim,
            output_dim=loaded.output_dim,
            hyperparameters=model_hyperparams,
        )
        param_count = int(sum(p.numel() for p in model.parameters()))
        reporter.log(
            "INFO",
            f"Initialized registered model '{model_id}' ({param_count:,} trainable parameters).",
        )

        # 5. Trainer initialization & fit
        training_cfg = TrainingConfig(
            task_type=task_type,
            epochs=epochs,
            batch_size=batch_size,
            learning_rate=learning_rate,
            optimizer_name=optimizer_name,
            loss_name=loss_name,
            weight_decay=weight_decay,
        )
        trainer = PyTorchTrainer(
            model=model,
            device=device,
            config=training_cfg,
            num_classes=len(loaded.class_labels) if loaded.class_labels else None,
            class_labels=loaded.class_labels,
            max_epochs=self._settings.ML_MAX_EPOCHS,
            max_batch_size=self._settings.ML_MAX_BATCH_SIZE,
            seed=random_seed,
        )
        outcome = trainer.fit(
            x_train=loaded.x_train,
            y_train=loaded.y_train,
            x_val=loaded.x_val,
            y_val=loaded.y_val,
            reporter=reporter,
            cancel_event=cancel_event,
        )

        # 6. Checkpoints (best & latest) — unique filenames, never silently overwritten
        reporter.report_progress(
            progress=96.0,
            stage="saving_checkpoints",
            description="Saving state_dict checkpoints and registering artifacts",
        )
        best_ckpt = save_checkpoint(
            dirs=dirs,
            settings=self._settings,
            filename=f"best_epoch_{outcome.best_epoch}.pt",
            kind="best",
            model_state_dict=outcome.best_model_state_dict,
            optimizer_state_dict=None,
            epoch=outcome.best_epoch,
            random_seed=random_seed,
            experiment_id=context.experiment_id,
            run_id=context.run_id,
            model_id=model_id,
            task_type=task_type,
            input_dim=loaded.input_dim,
            output_dim=loaded.output_dim,
            hyperparameters=model_hyperparams,
            label_mapping=loaded.label_mapping,
            metrics_snapshot=outcome.best_val_metrics,
        )
        self._register_artifact(
            run_id=context.run_id,
            name=best_ckpt.artifact.name,
            artifact_type=best_ckpt.artifact.artifact_type,
            relative_path=best_ckpt.artifact.relative_path,
            size_bytes=best_ckpt.artifact.size_bytes,
            checksum_sha256=best_ckpt.artifact.checksum_sha256,
        )

        latest_ckpt = save_checkpoint(
            dirs=dirs,
            settings=self._settings,
            filename=f"latest_epoch_{epochs}.pt",
            kind="latest",
            model_state_dict=outcome.latest_model_state_dict,
            optimizer_state_dict=outcome.latest_optimizer_state_dict,
            epoch=epochs,
            random_seed=random_seed,
            experiment_id=context.experiment_id,
            run_id=context.run_id,
            model_id=model_id,
            task_type=task_type,
            input_dim=loaded.input_dim,
            output_dim=loaded.output_dim,
            hyperparameters=model_hyperparams,
            label_mapping=loaded.label_mapping,
            metrics_snapshot=outcome.final_val_metrics,
        )
        self._register_artifact(
            run_id=context.run_id,
            name=latest_ckpt.artifact.name,
            artifact_type=latest_ckpt.artifact.artifact_type,
            relative_path=latest_ckpt.artifact.relative_path,
            size_bytes=latest_ckpt.artifact.size_bytes,
            checksum_sha256=latest_ckpt.artifact.checksum_sha256,
        )

        # 7. Training / Validation history & metric summary artifacts
        tr_hist_art = write_json_artifact(
            dirs=dirs,
            settings=self._settings,
            filename="training_history.json",
            artifact_type="training_history",
            payload={"epochs": outcome.training_history},
        )
        self._register_artifact(run_id=context.run_id, **tr_hist_art.__dict__)

        va_hist_art = write_json_artifact(
            dirs=dirs,
            settings=self._settings,
            filename="validation_history.json",
            artifact_type="validation_history",
            payload={"epochs": outcome.validation_history},
        )
        self._register_artifact(run_id=context.run_id, **va_hist_art.__dict__)

        if outcome.final_val_metrics.get("confusion_matrix") is not None:
            cm_art = write_json_artifact(
                dirs=dirs,
                settings=self._settings,
                filename="confusion_matrix.json",
                artifact_type="confusion_matrix",
                payload={
                    "class_labels": outcome.final_val_metrics.get("class_labels"),
                    "matrix": outcome.final_val_metrics.get("confusion_matrix"),
                },
            )
            self._register_artifact(run_id=context.run_id, **cm_art.__dict__)

        summary: dict[str, Any] = {
            "executor_type": "pytorch_trainer",
            "is_ml_training": True,
            "orchestration_test_only": False,
            "metrics_source": "measured_pytorch_execution",
            "device_used": str(device),
            "device_requested": device_pref,
            "model_id": model_id,
            "parameter_count": param_count,
            "task_type": task_type,
            "optimizer": outcome.optimizer_name,
            "loss": outcome.loss_name,
            "epochs_completed": epochs,
            "best_epoch": outcome.best_epoch,
            "dataset": loaded.summary(),
            "seed_state": seed_state.to_dict(),
            "final_train_metrics": outcome.final_train_metrics,
            "final_val_metrics": {
                k: v for k, v in outcome.final_val_metrics.items() if k != "confusion_matrix"
            },
            "best_val_metrics": {
                k: v for k, v in outcome.best_val_metrics.items() if k != "confusion_matrix"
            },
            "training_history": outcome.training_history,
            "validation_history": outcome.validation_history,
            "confusion_matrix": outcome.final_val_metrics.get("confusion_matrix"),
            "class_labels": outcome.final_val_metrics.get("class_labels"),
            "note": (
                "Measured single-task PyTorch training/validation run. "
                "Continual-learning retention/forgetting metrics are NOT implemented in Phase 2.6."
            ),
        }

        metric_summary_art = write_json_artifact(
            dirs=dirs,
            settings=self._settings,
            filename="metric_summary.json",
            artifact_type="metric_summary",
            payload=summary,
        )
        self._register_artifact(run_id=context.run_id, **metric_summary_art.__dict__)

        reporter.log("INFO", "PyTorch training completed; checkpoints and metrics persisted.")
        return summary
