"""Run-specific managed artifact and structured JSONL log storage (Phase 2.5)."""

from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import uuid

from app.core.config import Settings


class ArtifactPathError(Exception):
    """Raised when an artifact path attempts to escape managed experiment storage."""


@dataclass(frozen=True)
class RunDirectories:
    run_root: Path
    logs_dir: Path
    artifacts_dir: Path
    checkpoints_dir: Path
    relative_run_root: str


@dataclass(frozen=True)
class WrittenArtifact:
    name: str
    artifact_type: str
    relative_path: str
    size_bytes: int
    checksum_sha256: str


def get_experiments_storage_root(settings: Settings) -> Path:
    return Path(settings.EXPERIMENT_STORAGE_DIR).resolve()


def _sanitize_artifact_name(raw_name: str) -> str:
    cleaned = raw_name.replace("\\", "/").split("/")[-1].strip()
    cleaned = re.sub(r"[^A-Za-z0-9._\-]+", "_", cleaned)
    if not cleaned or cleaned in (".", ".."):
        raise ArtifactPathError("Invalid artifact filename.")
    return cleaned[:180]


def ensure_run_directories(
    *,
    settings: Settings,
    experiment_id: uuid.UUID,
    run_id: uuid.UUID,
) -> RunDirectories:
    """Create managed run directory layout: <root>/<exp_id>/runs/<run_id>/{logs,artifacts,checkpoints}."""
    root = get_experiments_storage_root(settings)
    relative_root = f"{experiment_id}/runs/{run_id}"
    run_root = (root / relative_root).resolve()
    if not run_root.is_relative_to(root) or run_root == root:
        raise ArtifactPathError("Run directory escapes managed experiment storage.")

    logs_dir = run_root / "logs"
    artifacts_dir = run_root / "artifacts"
    checkpoints_dir = run_root / "checkpoints"
    logs_dir.mkdir(parents=True, exist_ok=True)
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    checkpoints_dir.mkdir(parents=True, exist_ok=True)

    return RunDirectories(
        run_root=run_root,
        logs_dir=logs_dir,
        artifacts_dir=artifacts_dir,
        checkpoints_dir=checkpoints_dir,
        relative_run_root=relative_root,
    )


def append_run_log_line(
    *,
    logs_dir: Path,
    level: str,
    source: str,
    message: str,
) -> None:
    """Append a structured JSONL log line safely (bounded message length)."""
    log_path = logs_dir / "run.log.jsonl"
    record = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "level": level,
        "source": source,
        "message": message[:4000],
    }
    with log_path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record) + "\n")


def write_json_artifact(
    *,
    dirs: RunDirectories,
    settings: Settings,
    filename: str,
    artifact_type: str,
    payload: dict[str, object],
) -> WrittenArtifact:
    """Write a JSON artifact strictly inside the run's artifacts directory."""
    safe_name = _sanitize_artifact_name(filename)
    root = get_experiments_storage_root(settings)
    target = (dirs.artifacts_dir / safe_name).resolve()
    if not target.is_relative_to(dirs.artifacts_dir.resolve()):
        raise ArtifactPathError("Artifact path escapes run artifacts directory.")

    raw = json.dumps(payload, indent=2, default=str).encode("utf-8")
    target.write_bytes(raw)
    checksum = hashlib.sha256(raw).hexdigest()
    relative_path = target.relative_to(root).as_posix()

    return WrittenArtifact(
        name=safe_name,
        artifact_type=artifact_type,
        relative_path=relative_path,
        size_bytes=len(raw),
        checksum_sha256=checksum,
    )
