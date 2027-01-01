"""Pre-flight experiment configuration & integrity validation + reproducibility snapshots."""

from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import platform
import sys
from typing import Any
import uuid

import fastapi
import pydantic
import sqlalchemy
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.dataset import ValidationStatus
from app.models.experiment import Experiment
from app.repositories.dataset_repository import DatasetRepository
from app.repositories.model_configuration_repository import (
    ModelConfigurationRepository,
)
from app.repositories.task_sequence_repository import TaskSequenceRepository
from app.services.dataset_storage import PathTraversalError, resolve_managed_path


# Strictly allowlisted executors — users cannot pass arbitrary scripts/paths/commands.
ALLOWED_EXECUTOR_TYPES: frozenset[str] = frozenset(
    {"test_lifecycle", "pytorch_trainer", "sequential_cl"}
)


class RunValidationError(Exception):
    """Raised when pre-flight experiment run validation fails."""


@dataclass(frozen=True)
class ValidatedRunBundle:
    configuration_snapshot: dict[str, Any]
    environment_snapshot: dict[str, Any]
    reproducibility_snapshot: dict[str, Any]
    random_seed: int | None


def _try_parse_uuid(value: Any) -> uuid.UUID | None:
    if not isinstance(value, str):
        return None
    try:
        return uuid.UUID(value)
    except ValueError:
        return None


def _compute_file_sha256(path: Any) -> str:
    sha = hashlib.sha256()
    with path.open("rb") as handle:
        while True:
            chunk = handle.read(65_536)
            if not chunk:
                break
            sha.update(chunk)
    return sha.hexdigest()


def build_environment_snapshot(settings: Settings) -> dict[str, Any]:
    return {
        "application_name": settings.APP_NAME,
        "application_version": settings.APP_VERSION,
        "environment": settings.APP_ENV,
        "python_version": sys.version.split()[0],
        "platform": platform.platform(),
        "dependencies": {
            "fastapi": fastapi.__version__,
            "sqlalchemy": sqlalchemy.__version__,
            "pydantic": pydantic.__version__,
        },
        "captured_at": datetime.now(timezone.utc).isoformat(),
    }


def validate_and_snapshot_run(
    *,
    db: Session,
    experiment: Experiment,
    execution_mode: str,
    executor_type: str,
    random_seed_override: int | None,
    settings: Settings,
    training_config: dict[str, Any] | None = None,
    sequential_config: dict[str, Any] | None = None,
) -> ValidatedRunBundle:
    """Validate configuration, linked dataset/sequence/model refs, and build snapshots."""
    if execution_mode != "local":
        raise RunValidationError(
            f"Unsupported execution_mode '{execution_mode}'. Only 'local' is supported in Phase 2.5."
        )

    if executor_type not in ALLOWED_EXECUTOR_TYPES:
        raise RunValidationError(
            f"Unsupported executor_type '{executor_type}'. Allowed executors: "
            f"{', '.join(sorted(ALLOWED_EXECUTOR_TYPES))}."
        )

    cfg = experiment.configuration
    if not isinstance(cfg, dict):
        raise RunValidationError("Experiment configuration must be a valid JSON object.")

    effective_seed = (
        random_seed_override if random_seed_override is not None else experiment.random_seed
    )
    if effective_seed is not None and (not isinstance(effective_seed, int) or effective_seed < 0):
        raise RunValidationError("random_seed must be a non-negative integer.")

    dataset_snapshot: dict[str, Any] | None = None
    dataset_cfg = cfg.get("dataset")
    ds_uuid: uuid.UUID | None = None
    if isinstance(training_config, dict) and training_config.get("dataset_id"):
        ds_uuid = _try_parse_uuid(str(training_config["dataset_id"]))
    elif isinstance(dataset_cfg, dict):
        ds_uuid = _try_parse_uuid(dataset_cfg.get("id"))
    if ds_uuid is not None:
        ds_repo = DatasetRepository(db)
        dataset = ds_repo.get_by_id(ds_uuid)
        if dataset is None:
            raise RunValidationError(
                f"Referenced dataset '{ds_uuid}' does not exist."
            )
        current = next(
            (v for v in dataset.versions if v.version_number == dataset.current_version),
            None,
        )
        if current is None:
            raise RunValidationError(
                f"Referenced dataset '{dataset.name}' has no stored version."
            )
        if current.validation_status != ValidationStatus.VALID.value:
            raise RunValidationError(
                f"Referenced dataset '{dataset.name}' (v{current.version_number}) has validation status "
                f"'{current.validation_status}'. Only 'valid' datasets can be executed."
            )
        try:
            file_path = resolve_managed_path(settings, current.storage_path)
        except PathTraversalError as exc:
            raise RunValidationError(f"Dataset storage path error: {exc}") from exc
        if not file_path.exists():
            raise RunValidationError(
                f"Stored file for dataset '{dataset.name}' (v{current.version_number}) is missing."
            )
        actual_sha = _compute_file_sha256(file_path)
        if actual_sha != current.checksum_sha256:
            raise RunValidationError(
                f"Checksum mismatch for dataset '{dataset.name}' (v{current.version_number})."
            )
        dataset_snapshot = {
            "id": str(dataset.id),
            "name": dataset.name,
            "version_id": str(current.id),
            "version_number": current.version_number,
            "checksum_sha256": current.checksum_sha256,
            "file_format": current.file_format,
        }

    sequence_snapshot: dict[str, Any] | None = None
    seq_uuid = _try_parse_uuid(cfg.get("taskSequenceId"))
    if seq_uuid is not None:
        seq_repo = TaskSequenceRepository(db)
        sequence = seq_repo.get_by_id(seq_uuid)
        if sequence is None:
            raise RunValidationError(f"Referenced task sequence '{seq_uuid}' does not exist.")
        if not isinstance(sequence.tasks, list) or len(sequence.tasks) == 0:
            raise RunValidationError(
                f"Referenced task sequence '{sequence.name}' has no valid tasks."
            )
        sequence_snapshot = {
            "id": str(sequence.id),
            "name": sequence.name,
            "task_count": len(sequence.tasks),
            "tasks": sequence.tasks,
        }

    model_snapshot: dict[str, Any] | None = None
    model_uuid = _try_parse_uuid(cfg.get("modelConfigId"))
    if model_uuid is not None:
        model_repo = ModelConfigurationRepository(db)
        model_cfg = model_repo.get_by_id(model_uuid)
        if model_cfg is None:
            raise RunValidationError(
                f"Referenced model configuration '{model_uuid}' does not exist."
            )
        model_snapshot = {
            "id": str(model_cfg.id),
            "name": model_cfg.name,
            "architecture": model_cfg.architecture,
            "framework": model_cfg.framework,
            "hyperparameters": model_cfg.hyperparameters,
        }

    # Strict PyTorch pre-flight validation when executor_type='pytorch_trainer'
    validated_training_cfg: dict[str, Any] | None = None
    is_ml_training = executor_type == "pytorch_trainer"
    if is_ml_training:
        if not isinstance(training_config, dict):
            raise RunValidationError(
                "training_config is required when executor_type='pytorch_trainer'."
            )
        if dataset_snapshot is None:
            raise RunValidationError(
                "PyTorch training requires a valid dataset UUID from the managed dataset registry "
                "(pass training_config.dataset_id or link a managed dataset on the experiment)."
            )
        if dataset_snapshot["file_format"] not in {"csv", "jsonl"}:
            raise RunValidationError(
                f"Dataset format '{dataset_snapshot['file_format']}' is not supported for PyTorch "
                "training yet. Supported formats: csv, jsonl."
            )

        from app.ml.base_trainer import ALLOWED_LOSSES, ALLOWED_OPTIMIZERS  # noqa: PLC0415
        from app.ml.device_manager import DeviceSelectionError, select_device  # noqa: PLC0415
        from app.ml.model_registry import ModelRegistryError, get_model_spec  # noqa: PLC0415

        model_id = str(training_config.get("model_id", "")).strip()
        task_type = str(training_config.get("task_type", "")).strip()
        target_col = str(training_config.get("target_column", "")).strip()
        if not target_col:
            raise RunValidationError("training_config.target_column must be explicitly specified.")

        try:
            spec = get_model_spec(model_id)
        except ModelRegistryError as exc:
            raise RunValidationError(str(exc)) from exc

        if task_type not in spec.supported_tasks or task_type not in ALLOWED_LOSSES:
            raise RunValidationError(
                f"Model '{spec.name}' does not support task_type '{task_type}'. "
                f"Supported: {', '.join(spec.supported_tasks)}."
            )

        optimizer_name = str(training_config.get("optimizer", "adam")).strip().lower()
        if optimizer_name not in ALLOWED_OPTIMIZERS:
            raise RunValidationError(
                f"Unsupported optimizer '{optimizer_name}'. Allowed: {', '.join(sorted(ALLOWED_OPTIMIZERS))}."
            )

        epochs = int(training_config.get("epochs", 5))
        batch_size = int(training_config.get("batch_size", 32))
        if epochs < 1 or epochs > settings.ML_MAX_EPOCHS:
            raise RunValidationError(f"epochs must be between 1 and {settings.ML_MAX_EPOCHS}.")
        if batch_size < 1 or batch_size > settings.ML_MAX_BATCH_SIZE:
            raise RunValidationError(
                f"batch_size must be between 1 and {settings.ML_MAX_BATCH_SIZE}."
            )

        loss_name = training_config.get("loss")
        if loss_name:
            ln = str(loss_name).strip().lower()
            if ln not in ALLOWED_LOSSES[task_type]:
                raise RunValidationError(
                    f"Loss '{ln}' is incompatible with task_type '{task_type}'."
                )

        device_pref = str(training_config.get("device", "auto")).strip().lower()
        try:
            resolved_device = select_device(device_pref)
        except DeviceSelectionError as exc:
            raise RunValidationError(str(exc)) from exc

        validated_training_cfg = dict(training_config)
        validated_training_cfg["dataset_id"] = dataset_snapshot["id"]
        validated_training_cfg["resolved_device"] = str(resolved_device)

    # Strict sequential CL pre-flight validation when executor_type='sequential_cl'
    validated_sequential_cfg: dict[str, Any] | None = None
    is_sequential_cl = executor_type == "sequential_cl"
    if is_sequential_cl:
        if not isinstance(sequential_config, dict):
            raise RunValidationError(
                "sequential_config is required when executor_type='sequential_cl'."
            )
        alg_id = str(sequential_config.get("algorithm_id", "")).strip()
        if alg_id not in {
            "naive_finetuning",
            "experience_replay",
            "ewc",
            "learning_without_forgetting",
            "risk_aware_adaptive_memory",
        }:
            raise RunValidationError(
                f"Algorithm '{alg_id}' is not implemented for execution in Phase 3.8. "
                "Implemented algorithms: naive_finetuning, experience_replay, ewc, "
                "learning_without_forgetting, risk_aware_adaptive_memory."
            )
        if alg_id == "experience_replay":
            from app.research.memory.replay_buffer import ALLOWED_SELECTION_STRATEGIES  # noqa: PLC0415

            mem_cap = sequential_config.get("memory_capacity")
            if not isinstance(mem_cap, int) or mem_cap < 1:
                raise RunValidationError(
                    "Experience Replay requires a positive integer memory_capacity (>= 1)."
                )
            strat = str(sequential_config.get("selection_strategy") or "reservoir_sampling").strip()
            if strat not in ALLOWED_SELECTION_STRATEGIES:
                raise RunValidationError(
                    f"Unsupported selection_strategy '{strat}'. "
                    f"Allowed: {', '.join(sorted(ALLOWED_SELECTION_STRATEGIES))}."
                )
            rbs = sequential_config.get("replay_batch_size")
            if rbs is not None and (not isinstance(rbs, int) or rbs < 1):
                raise RunValidationError("replay_batch_size must be a positive integer.")
            rr = sequential_config.get("replay_ratio")
            if rr is not None and not (0.0 < float(rr) <= 5.0):
                raise RunValidationError("replay_ratio must be in (0.0, 5.0].")
        if alg_id == "ewc":
            import math  # noqa: PLC0415

            from app.research.algorithms.ewc import ALLOWED_EWC_STRATEGIES  # noqa: PLC0415

            ewc_strat = str(sequential_config.get("ewc_strategy") or "separate").strip().lower()
            if ewc_strat not in ALLOWED_EWC_STRATEGIES:
                raise RunValidationError(
                    f"Unsupported ewc_strategy '{ewc_strat}'. "
                    f"Allowed: {', '.join(sorted(ALLOWED_EWC_STRATEGIES))}."
                )
            lam_raw = sequential_config.get("ewc_lambda")
            lam = 100.0 if lam_raw is None else float(lam_raw)
            if not math.isfinite(lam) or lam < 0.0 or lam > 1_000_000.0:
                raise RunValidationError("ewc_lambda must be a finite number in [0.0, 1000000.0].")
            fs = sequential_config.get("fisher_samples")
            if fs is not None and (not isinstance(fs, int) or fs < 1):
                raise RunValidationError("fisher_samples must be a positive integer (>= 1).")
            decay_raw = sequential_config.get("online_decay")
            decay = 0.9 if decay_raw is None else float(decay_raw)
            if not math.isfinite(decay) or not (0.0 < decay <= 1.0):
                raise RunValidationError("online_decay must be in (0.0, 1.0].")
        if alg_id == "learning_without_forgetting":
            import math  # noqa: PLC0415

            t_raw = sequential_config.get("temperature")
            temp = 2.0 if t_raw is None else float(t_raw)
            if not math.isfinite(temp) or temp <= 0.0 or temp > 100.0:
                raise RunValidationError("temperature must be a finite float in (0.0, 100.0].")
            a_raw = sequential_config.get("distill_weight")
            alpha = 1.0 if a_raw is None else float(a_raw)
            if not math.isfinite(alpha) or alpha < 0.0 or alpha > 1000.0:
                raise RunValidationError("distill_weight must be a finite float in [0.0, 1000.0].")
        if alg_id == "risk_aware_adaptive_memory":
            from app.research.memory.adaptive_allocation import AblationConfig, AllocationError  # noqa: PLC0415

            mem_cap = sequential_config.get("memory_capacity")
            if not isinstance(mem_cap, int) or mem_cap < 1:
                raise RunValidationError(
                    "RAAMA requires a positive integer memory_capacity (>= 1)."
                )
            try:
                AblationConfig.from_dict(sequential_config).validate()
            except AllocationError as exc:
                raise RunValidationError(str(exc)) from exc
        seq_id_val = _try_parse_uuid(str(sequential_config.get("sequence_id", "")))
        if seq_id_val is None:
            raise RunValidationError("sequential_config.sequence_id must be a valid UUID.")
        seq_obj = TaskSequenceRepository(db).get_by_id(seq_id_val)
        if seq_obj is None:
            raise RunValidationError(f"Task sequence '{seq_id_val}' not found.")

        from app.research.tasks.sequence_validator import validate_task_sequence_record  # noqa: PLC0415

        seq_report = validate_task_sequence_record(
            db=db,
            settings=settings,
            sequence=seq_obj,
            load_data_checks=True,
        )
        if not seq_report["valid"]:
            raise RunValidationError(
                f"Task sequence '{seq_obj.name}' is invalid for execution: {'; '.join(seq_report['errors'])}"
            )
        if alg_id == "ewc":
            non_cls = [
                tr.get("task_key", "unknown")
                for tr in seq_report.get("task_reports", [])
                if tr.get("task_type") != "classification"
            ]
            if non_cls:
                raise RunValidationError(
                    "EWC diagonal empirical Fisher currently supports 'classification' sequences only "
                    f"(unsupported task(s): {', '.join(non_cls)})."
                )
        if alg_id == "learning_without_forgetting":
            from app.research.algorithms.lwf import ALLOWED_LWF_SCENARIOS  # noqa: PLC0415

            if seq_obj.scenario not in ALLOWED_LWF_SCENARIOS:
                raise RunValidationError(
                    f"LwF currently supports shared-output classification scenarios "
                    f"({', '.join(sorted(ALLOWED_LWF_SCENARIOS))}) only; received '{seq_obj.scenario}'. "
                    "Disjoint class-incremental logit distillation requires dedicated old/new class head "
                    "handling and is rejected rather than comparing mismatched classes."
                )
            non_cls = [
                tr.get("task_key", "unknown")
                for tr in seq_report.get("task_reports", [])
                if tr.get("task_type") != "classification"
            ]
            if non_cls:
                raise RunValidationError(
                    "LwF KL-divergence distillation supports 'classification' sequences only "
                    f"(unsupported task(s): {', '.join(non_cls)})."
                )

        from app.ml.base_trainer import ALLOWED_OPTIMIZERS  # noqa: PLC0415
        from app.ml.device_manager import DeviceSelectionError, select_device  # noqa: PLC0415
        from app.ml.model_registry import ModelRegistryError, get_model_spec  # noqa: PLC0415

        model_id = str(sequential_config.get("model_id", "")).strip()
        try:
            get_model_spec(model_id)
        except ModelRegistryError as exc:
            raise RunValidationError(str(exc)) from exc

        opt_name = str(sequential_config.get("optimizer", "adam")).strip().lower()
        if opt_name not in ALLOWED_OPTIMIZERS:
            raise RunValidationError(
                f"Unsupported optimizer '{opt_name}'. Allowed: {', '.join(sorted(ALLOWED_OPTIMIZERS))}."
            )

        epochs_pt = int(sequential_config.get("epochs_per_task", 5))
        batch_sz = int(sequential_config.get("batch_size", 16))
        if epochs_pt < 1 or epochs_pt > settings.ML_MAX_EPOCHS:
            raise RunValidationError(f"epochs_per_task must be between 1 and {settings.ML_MAX_EPOCHS}.")
        if batch_sz < 1 or batch_sz > settings.ML_MAX_BATCH_SIZE:
            raise RunValidationError(f"batch_size must be between 1 and {settings.ML_MAX_BATCH_SIZE}.")

        device_pref = str(sequential_config.get("device", "auto")).strip().lower()
        try:
            resolved_dev = select_device(device_pref)
        except DeviceSelectionError as exc:
            raise RunValidationError(str(exc)) from exc

        validated_sequential_cfg = dict(sequential_config)
        validated_sequential_cfg["sequence_id"] = str(seq_id_val)
        validated_sequential_cfg["resolved_device"] = str(resolved_dev)
        validated_sequential_cfg["validated_sequence_version"] = seq_obj.sequence_version
        validated_sequential_cfg["scenario"] = seq_obj.scenario

    config_snapshot: dict[str, Any] = {
        "experiment_id": str(experiment.id),
        "experiment_name": experiment.name,
        "method": experiment.method,
        "random_seed": effective_seed,
        "configuration": cfg,
        "training_config": validated_training_cfg,
        "sequential_config": validated_sequential_cfg,
        "linked_dataset": dataset_snapshot,
        "linked_task_sequence": sequence_snapshot,
        "linked_model_configuration": model_snapshot,
    }
    env_snapshot = build_environment_snapshot(settings)
    if is_ml_training or is_sequential_cl:
        try:
            import torch  # noqa: PLC0415

            env_snapshot["dependencies"]["torch"] = str(torch.__version__)
            env_snapshot["cuda_available"] = bool(torch.cuda.is_available())
        except Exception:
            pass
    repro_snapshot: dict[str, Any] = {
        "execution_mode": execution_mode,
        "executor_type": executor_type,
        "is_ml_training": is_ml_training or is_sequential_cl,
        "bitwise_reproducibility_guaranteed": False,
        "note": (
            "Records exact configuration, dataset hash, seed, and environment metadata. "
            "Does NOT guarantee strict bitwise reproducibility across differing hardware/drivers."
        ),
        "experiment_id": str(experiment.id),
        "random_seed": effective_seed,
        "training_config": validated_training_cfg,
        "sequential_config": validated_sequential_cfg,
        "dataset": dataset_snapshot,
        "task_sequence": sequence_snapshot,
        "model_configuration": model_snapshot,
        "environment": env_snapshot,
        "captured_at": datetime.now(timezone.utc).isoformat(),
    }

    return ValidatedRunBundle(
        configuration_snapshot=config_snapshot,
        environment_snapshot=env_snapshot,
        reproducibility_snapshot=repro_snapshot,
        random_seed=effective_seed,
    )
