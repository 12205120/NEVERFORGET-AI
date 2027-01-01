"""Safe state_dict-based PyTorch checkpoint manager (Phase 2.6)."""

from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
from pathlib import Path
from typing import Any
import uuid

import torch

from app.core.config import Settings
from app.services.run_artifacts import (
    ArtifactPathError,
    RunDirectories,
    WrittenArtifact,
    get_experiments_storage_root,
)


class CheckpointError(Exception):
    """Raised on invalid checkpoint paths, overwrites, or unsafe loads."""


@dataclass(frozen=True)
class CheckpointMetadata:
    artifact: WrittenArtifact
    epoch: int
    kind: str


def _resolve_checkpoint_path(dirs: RunDirectories, filename: str) -> Path:
    if not filename or "/" in filename or "\\" in filename or ".." in filename:
        raise CheckpointError("Invalid checkpoint filename.")
    if not filename.endswith(".pt"):
        raise CheckpointError("Checkpoint filename must end with '.pt'.")
    ckpts_root = dirs.checkpoints_dir.resolve()
    target = (ckpts_root / filename).resolve()
    if not target.is_relative_to(ckpts_root) or target == ckpts_root:
        raise CheckpointError("Checkpoint path escapes run checkpoints directory.")
    return target


def save_checkpoint(
    *,
    dirs: RunDirectories,
    settings: Settings,
    filename: str,
    kind: str,
    model_state_dict: dict[str, Any],
    optimizer_state_dict: dict[str, Any] | None,
    epoch: int,
    random_seed: int | None,
    experiment_id: uuid.UUID,
    run_id: uuid.UUID,
    model_id: str,
    task_type: str,
    input_dim: int,
    output_dim: int,
    hyperparameters: dict[str, Any],
    label_mapping: dict[str, int] | None,
    metrics_snapshot: dict[str, Any],
    allow_overwrite: bool = False,
) -> CheckpointMetadata:
    """
    Save a pure state_dict checkpoint using safe primitive metadata so reloading
    succeeds cleanly with `torch.load(..., weights_only=True)`.
    Refuses to overwrite an existing checkpoint unless explicitly requested.
    """
    target = _resolve_checkpoint_path(dirs, filename)
    if target.exists() and not allow_overwrite:
        raise CheckpointError(
            f"Checkpoint '{filename}' already exists and will not be overwritten."
        )

    payload: dict[str, Any] = {
        "checkpoint_format_version": "1.0",
        "kind": kind,
        "experiment_id": str(experiment_id),
        "run_id": str(run_id),
        "model_id": model_id,
        "task_type": task_type,
        "input_dim": int(input_dim),
        "output_dim": int(output_dim),
        "epoch": int(epoch),
        "random_seed": random_seed,
        "hyperparameters": dict(hyperparameters),
        "label_mapping": dict(label_mapping) if label_mapping is not None else None,
        "metrics_snapshot": dict(metrics_snapshot),
        "saved_at": datetime.now(timezone.utc).isoformat(),
        "model_state_dict": model_state_dict,
        "optimizer_state_dict": optimizer_state_dict,
    }

    torch.save(payload, target)
    raw = target.read_bytes()
    checksum = hashlib.sha256(raw).hexdigest()
    root = get_experiments_storage_root(settings)
    try:
        relative_path = target.relative_to(root).as_posix()
    except ValueError as exc:
        raise ArtifactPathError("Checkpoint escapes managed experiments root.") from exc

    artifact = WrittenArtifact(
        name=filename,
        artifact_type=f"checkpoint_{kind}",
        relative_path=relative_path,
        size_bytes=len(raw),
        checksum_sha256=checksum,
    )
    return CheckpointMetadata(artifact=artifact, epoch=epoch, kind=kind)


def load_checkpoint_safely(
    *,
    checkpoint_path: Path,
    allowed_root: Path,
    map_location: str = "cpu",
) -> dict[str, Any]:
    """
    Safely reload a state_dict checkpoint strictly within `allowed_root`
    using `weights_only=True` (rejects untrusted pickled Python objects).
    """
    resolved_root = allowed_root.resolve()
    resolved_target = checkpoint_path.resolve()
    if not resolved_target.is_relative_to(resolved_root):
        raise CheckpointError("Checkpoint path escapes allowed managed directory.")
    if not resolved_target.exists() or not resolved_target.is_file():
        raise CheckpointError("Checkpoint file does not exist.")

    data = torch.load(resolved_target, map_location=map_location, weights_only=True)
    if not isinstance(data, dict) or "model_state_dict" not in data:
        raise CheckpointError("Invalid checkpoint structure: missing model_state_dict.")
    return data
