"""Managed local dataset file storage with strict path-traversal guards."""

from dataclasses import dataclass
import hashlib
from pathlib import Path
import re
import uuid

from fastapi import UploadFile

from app.core.config import Settings
from app.core.logging import get_logger
from app.models.dataset import DatasetFileFormat


logger = get_logger("neverforget.storage")

CHUNK_SIZE_BYTES = 64 * 1024  # 64 KiB streaming chunks
ALLOWED_EXTENSIONS: dict[str, DatasetFileFormat] = {
    ".csv": DatasetFileFormat.CSV,
    ".json": DatasetFileFormat.JSON,
    ".jsonl": DatasetFileFormat.JSONL,
    ".txt": DatasetFileFormat.TXT,
    ".parquet": DatasetFileFormat.PARQUET,
}


class StorageError(Exception):
    """Base error for managed dataset storage operations."""


class UnsupportedFormatError(StorageError):
    """Raised when the uploaded file extension is not in the allowlist."""


class EmptyFileError(StorageError):
    """Raised when an uploaded file has zero bytes."""


class UploadTooLargeError(StorageError):
    """Raised when a streaming upload exceeds DATASET_MAX_UPLOAD_BYTES."""


class PathTraversalError(StorageError):
    """Raised when a storage path escapes the configured root directory."""


@dataclass(frozen=True)
class StoredFileInfo:
    relative_path: str
    absolute_path: Path
    original_filename: str
    file_format: DatasetFileFormat
    file_size_bytes: int
    checksum_sha256: str


def get_storage_root(settings: Settings) -> Path:
    """Return resolved absolute root directory for managed dataset files."""
    return Path(settings.DATASET_STORAGE_DIR).resolve()


def sanitize_original_filename(raw_filename: str | None) -> str:
    """Keep only a safe display basename as metadata (never used as a storage path)."""
    if not raw_filename:
        return "unnamed_dataset"
    # Strip any Windows/POSIX directory components and control chars.
    name = raw_filename.replace("\\", "/").split("/")[-1]
    name = name.replace("\x00", "").strip()
    name = re.sub(r"[^A-Za-z0-9._\- ]+", "_", name)
    return (name[:255] or "unnamed_dataset").strip()


def detect_file_format(filename: str) -> DatasetFileFormat:
    """Validate and resolve file extension against the strict allowlist."""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS.keys()))
        raise UnsupportedFormatError(
            f"Unsupported file extension '{ext or '(none)'}'. Allowed formats: {allowed}."
        )
    return ALLOWED_EXTENSIONS[ext]


def resolve_managed_path(settings: Settings, relative_path: str) -> Path:
    """Resolve a stored relative path and verify it stays strictly inside storage root."""
    root = get_storage_root(settings)
    if not relative_path or relative_path.startswith(("/", "\\")) or "\x00" in relative_path:
        raise PathTraversalError("Invalid managed storage path.")
    candidate = (root / relative_path).resolve()
    if not candidate.is_relative_to(root) or candidate == root:
        raise PathTraversalError("Attempted access outside managed dataset storage.")
    return candidate


async def save_upload_streaming(
    upload_file: UploadFile,
    *,
    dataset_id: uuid.UUID,
    version_number: int,
    settings: Settings,
) -> StoredFileInfo:
    """Stream an uploaded file into managed storage while computing SHA-256."""
    safe_original = sanitize_original_filename(upload_file.filename)
    file_format = detect_file_format(safe_original)

    root = get_storage_root(settings)
    internal_name = f"{uuid.uuid4().hex}.{file_format.value}"
    relative_path = f"{dataset_id}/v{version_number}/{internal_name}"
    target_path = resolve_managed_path(settings, relative_path)
    target_path.parent.mkdir(parents=True, exist_ok=True)

    sha256 = hashlib.sha256()
    total_bytes = 0
    max_bytes = settings.DATASET_MAX_UPLOAD_BYTES

    try:
        with target_path.open("wb") as handle:
            while True:
                chunk = await upload_file.read(CHUNK_SIZE_BYTES)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    raise UploadTooLargeError(
                        f"File exceeds maximum allowed upload size of {max_bytes} bytes."
                    )
                sha256.update(chunk)
                handle.write(chunk)

        if total_bytes == 0:
            raise EmptyFileError("Uploaded file is empty (0 bytes).")
    except Exception:
        # Clean up partial file and empty directory immediately on any failure.
        safe_remove_file(target_path, root)
        raise

    return StoredFileInfo(
        relative_path=relative_path,
        absolute_path=target_path,
        original_filename=safe_original,
        file_format=file_format,
        file_size_bytes=total_bytes,
        checksum_sha256=sha256.hexdigest(),
    )


def safe_remove_file(path: Path, root: Path) -> None:
    """Safely delete a file strictly inside `root` and prune empty parent dirs."""
    try:
        resolved = path.resolve()
        resolved_root = root.resolve()
        if not resolved.is_relative_to(resolved_root) or resolved == resolved_root:
            logger.error("Refused to delete path outside managed storage root.")
            return
        if resolved.exists():
            resolved.unlink()
        parent = resolved.parent
        while parent != resolved_root and parent.is_relative_to(resolved_root):
            try:
                parent.rmdir()
            except OSError:
                break
            parent = parent.parent
    except OSError as exc:
        logger.warning("Cleanup failed for managed dataset file: %s", type(exc).__name__)


def delete_managed_relative_path(relative_path: str, settings: Settings) -> None:
    """Remove a registered dataset file by relative path, guarding against traversal."""
    root = get_storage_root(settings)
    try:
        target = resolve_managed_path(settings, relative_path)
    except PathTraversalError:
        logger.error("Refused cleanup for invalid managed relative path.")
        return
    safe_remove_file(target, root)
