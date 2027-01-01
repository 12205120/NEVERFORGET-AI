"""Dataset loading adapters connected to the Phase 2.4 dataset registry."""

from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
from typing import Any
import uuid

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session
import torch

from app.core.config import Settings
from app.models.dataset import ValidationStatus
from app.repositories.dataset_repository import DatasetRepository
from app.services.dataset_storage import PathTraversalError, resolve_managed_path


class DatasetLoadError(Exception):
    """Raised when a dataset cannot be validated, resolved, or converted to tensors."""


@dataclass(frozen=True)
class LoadedDataset:
    dataset_id: str
    dataset_name: str
    version_number: int
    file_format: str
    checksum_sha256: str
    task_type: str
    target_column: str
    feature_names: list[str]
    input_dim: int
    output_dim: int
    label_mapping: dict[str, int] | None
    class_labels: list[str] | None
    x_train: torch.Tensor
    y_train: torch.Tensor
    x_val: torch.Tensor
    y_val: torch.Tensor
    total_samples_loaded: int
    dropped_rows: int
    imputed_cells: int
    val_split: float
    tokenizer_note: str | None = None

    def summary(self) -> dict[str, Any]:
        return {
            "dataset_id": self.dataset_id,
            "dataset_name": self.dataset_name,
            "version_number": self.version_number,
            "file_format": self.file_format,
            "checksum_sha256": self.checksum_sha256,
            "task_type": self.task_type,
            "target_column": self.target_column,
            "feature_count": self.input_dim,
            "output_dim": self.output_dim,
            "train_samples": int(self.x_train.shape[0]),
            "val_samples": int(self.x_val.shape[0]),
            "total_samples_loaded": self.total_samples_loaded,
            "dropped_rows": self.dropped_rows,
            "imputed_cells": self.imputed_cells,
            "val_split": self.val_split,
            "class_labels": self.class_labels,
            "tokenizer_note": self.tokenizer_note,
        }


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(65_536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def _deterministic_split(
    x_arr: np.ndarray,
    y_arr: np.ndarray,
    *,
    val_split: float,
    seed: int | None,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    if not (0.05 <= val_split <= 0.5):
        raise DatasetLoadError("val_split must be between 0.05 and 0.50.")
    n = int(x_arr.shape[0])
    if n < 4:
        raise DatasetLoadError(
            f"Dataset has only {n} valid sample(s); at least 4 samples are required for train/val split."
        )

    rng = np.random.default_rng(seed if seed is not None else 0)
    indices = rng.permutation(n)
    val_count = max(1, int(round(n * val_split)))
    if val_count >= n:
        val_count = n - 1
    val_idx = indices[:val_count]
    train_idx = indices[val_count:]
    return x_arr[train_idx], y_arr[train_idx], x_arr[val_idx], y_arr[val_idx]


def _load_csv_dataset(
    *,
    file_path: Path,
    task_type: str,
    target_column: str,
    missing_strategy: str,
    max_samples: int,
) -> tuple[np.ndarray, np.ndarray, list[str], int, dict[str, int] | None, list[str] | None, int, int]:
    try:
        df = pd.read_csv(file_path, nrows=max_samples + 1)
    except Exception as exc:
        raise DatasetLoadError(f"Failed to read CSV file: {exc}") from exc

    if len(df) > max_samples:
        raise DatasetLoadError(
            f"Dataset exceeds configured ML_MAX_DATASET_SAMPLES limit ({max_samples})."
        )
    if df.empty:
        raise DatasetLoadError("CSV dataset contains zero rows.")
    if target_column not in df.columns:
        raise DatasetLoadError(
            f"Target column '{target_column}' not found in CSV. "
            f"Available columns: {', '.join(str(c) for c in df.columns)}."
        )

    feature_cols = [str(c) for c in df.columns if str(c) != target_column]
    if not feature_cols:
        raise DatasetLoadError("CSV dataset must contain at least one feature column besides the target.")

    # Coerce feature columns strictly to numeric.
    x_df = pd.DataFrame(index=df.index)
    for col in feature_cols:
        coerced = pd.to_numeric(df[col], errors="coerce")
        if coerced.isna().all():
            raise DatasetLoadError(
                f"Feature column '{col}' contains no numeric values and cannot be converted to float tensors."
            )
        x_df[col] = coerced

    y_series = df[target_column]
    dropped_rows = 0
    imputed_cells = 0

    if missing_strategy == "error":
        if x_df.isna().any().any() or y_series.isna().any():
            raise DatasetLoadError(
                "Missing values detected and missing_strategy='error'. "
                "Use 'drop' or 'mean' (features only) to handle missing values explicitly."
            )
    elif missing_strategy == "drop":
        mask = ~(x_df.isna().any(axis=1) | y_series.isna())
        dropped_rows = int((~mask).sum())
        x_df = x_df.loc[mask].reset_index(drop=True)
        y_series = y_series.loc[mask].reset_index(drop=True)
    elif missing_strategy == "mean":
        # Drop rows with missing target; impute missing numeric features with column mean.
        t_mask = ~y_series.isna()
        dropped_rows = int((~t_mask).sum())
        x_df = x_df.loc[t_mask].reset_index(drop=True)
        y_series = y_series.loc[t_mask].reset_index(drop=True)
        imputed_cells = int(x_df.isna().sum().sum())
        if imputed_cells > 0:
            x_df = x_df.fillna(x_df.mean(numeric_only=True))
    else:
        raise DatasetLoadError(
            f"Unsupported missing_strategy '{missing_strategy}'. Choose 'drop', 'mean', or 'error'."
        )

    if len(x_df) == 0:
        raise DatasetLoadError("No valid rows remained after handling missing values.")

    x_arr = x_df.to_numpy(dtype=np.float32)
    if not np.isfinite(x_arr).all():
        raise DatasetLoadError("Feature matrix contains non-finite values (NaN/Inf).")

    if task_type == "regression":
        y_num = pd.to_numeric(y_series, errors="coerce")
        if y_num.isna().any():
            raise DatasetLoadError("Regression target column contains non-numeric values.")
        y_arr = y_num.to_numpy(dtype=np.float32).reshape(-1, 1)
        return x_arr, y_arr, feature_cols, 1, None, None, dropped_rows, imputed_cells

    # classification / binary_classification
    raw_labels = [str(v) for v in y_series.tolist()]
    unique_labels = sorted(set(raw_labels))
    if len(unique_labels) < 2:
        raise DatasetLoadError(
            f"Classification target '{target_column}' has fewer than 2 distinct classes ({unique_labels})."
        )
    if task_type == "binary_classification" and len(unique_labels) != 2:
        raise DatasetLoadError(
            f"binary_classification requires exactly 2 distinct classes, found {len(unique_labels)}."
        )
    label_mapping = {label: idx for idx, label in enumerate(unique_labels)}
    encoded = np.asarray([label_mapping[lbl] for lbl in raw_labels], dtype=np.int64)
    output_dim = 1 if task_type == "binary_classification" else len(unique_labels)
    return x_arr, encoded, feature_cols, output_dim, label_mapping, unique_labels, dropped_rows, imputed_cells


def _hash_tokenize(texts: list[str], feature_dim: int = 128) -> np.ndarray:
    """Deterministic lightweight hashed bag-of-words vectorizer (zero external downloads)."""
    matrix = np.zeros((len(texts), feature_dim), dtype=np.float32)
    for row_idx, text in enumerate(texts):
        tokens = [tok.lower() for tok in text.split() if tok]
        if not tokens:
            continue
        for tok in tokens:
            digest = hashlib.blake2b(tok.encode("utf-8"), digest_size=4).digest()
            bucket = int.from_bytes(digest, "little") % feature_dim
            matrix[row_idx, bucket] += 1.0
        norm = float(np.linalg.norm(matrix[row_idx]))
        if norm > 0.0:
            matrix[row_idx] /= norm
    return matrix


def _load_jsonl_text_dataset(
    *,
    file_path: Path,
    task_type: str,
    text_column: str,
    target_column: str,
    max_samples: int,
    feature_dim: int = 128,
) -> tuple[np.ndarray, np.ndarray, list[str], int, dict[str, int], list[str], int, int]:
    if task_type not in {"classification", "binary_classification"}:
        raise DatasetLoadError(
            "JSONL text adapter currently supports 'classification' and 'binary_classification' only."
        )
    texts: list[str] = []
    labels: list[str] = []
    dropped = 0
    with file_path.open("r", encoding="utf-8") as handle:
        for line_no, line in enumerate(handle, start=1):
            stripped = line.strip()
            if not stripped:
                continue
            if len(texts) >= max_samples:
                raise DatasetLoadError(
                    f"JSONL dataset exceeds configured ML_MAX_DATASET_SAMPLES limit ({max_samples})."
                )
            try:
                obj = json.loads(stripped)
            except json.JSONDecodeError as exc:
                raise DatasetLoadError(f"Invalid JSONL at line {line_no}: {exc}") from exc
            if not isinstance(obj, dict):
                raise DatasetLoadError(f"JSONL line {line_no} must be a JSON object.")
            if text_column not in obj or target_column not in obj:
                raise DatasetLoadError(
                    f"JSONL line {line_no} missing required keys '{text_column}' or '{target_column}'."
                )
            tv = obj[text_column]
            lv = obj[target_column]
            if tv is None or lv is None or not str(tv).strip():
                dropped += 1
                continue
            texts.append(str(tv))
            labels.append(str(lv))

    unique_labels = sorted(set(labels))
    if len(unique_labels) < 2:
        raise DatasetLoadError(
            f"JSONL target '{target_column}' requires at least 2 distinct classes."
        )
    if task_type == "binary_classification" and len(unique_labels) != 2:
        raise DatasetLoadError(
            f"binary_classification requires exactly 2 distinct classes, found {len(unique_labels)}."
        )
    mapping = {lbl: idx for idx, lbl in enumerate(unique_labels)}
    x_arr = _hash_tokenize(texts, feature_dim=feature_dim)
    y_arr = np.asarray([mapping[lbl] for lbl in labels], dtype=np.int64)
    output_dim = 1 if task_type == "binary_classification" else len(unique_labels)
    feature_names = [f"hash_bow_{i}" for i in range(feature_dim)]
    return x_arr, y_arr, feature_names, output_dim, mapping, unique_labels, dropped, 0


def load_image_tensor_via_pillow(image_path: Path) -> torch.Tensor:
    """
    Extensible Pillow helper returning a float32 (C, H, W) tensor scaled to [0, 1].
    Note: multi-file image dataset ingestion is planned for a later phase.
    """
    from PIL import Image  # noqa: PLC0415

    with Image.open(image_path) as img:
        rgb = img.convert("RGB")
        arr = np.asarray(rgb, dtype=np.float32) / 255.0
    return torch.from_numpy(arr).permute(2, 0, 1).contiguous()


def load_dataset_for_training(
    *,
    db: Session,
    settings: Settings,
    dataset_id: uuid.UUID,
    task_type: str,
    target_column: str,
    val_split: float = 0.2,
    missing_strategy: str = "drop",
    text_column: str = "text",
    seed: int | None = None,
) -> LoadedDataset:
    """Resolve a persisted Dataset record, verify storage integrity, and build PyTorch tensors."""
    if not target_column or not target_column.strip():
        raise DatasetLoadError(
            "target_column must be explicitly specified (silent column guessing is disabled)."
        )
    target_col = target_column.strip()

    repo = DatasetRepository(db)
    dataset = repo.get_by_id(dataset_id)
    if dataset is None:
        raise DatasetLoadError(f"Dataset '{dataset_id}' not found in registry.")

    current = next(
        (v for v in dataset.versions if v.version_number == dataset.current_version),
        None,
    )
    if current is None:
        raise DatasetLoadError(f"Dataset '{dataset.name}' has no stored version.")
    if current.validation_status != ValidationStatus.VALID.value:
        raise DatasetLoadError(
            f"Dataset '{dataset.name}' (v{current.version_number}) has validation status "
            f"'{current.validation_status}'. Only 'valid' datasets can be loaded for training."
        )

    try:
        file_path = resolve_managed_path(settings, current.storage_path)
    except PathTraversalError as exc:
        raise DatasetLoadError(f"Managed dataset storage error: {exc}") from exc
    if not file_path.exists():
        raise DatasetLoadError(
            f"Dataset file for '{dataset.name}' (v{current.version_number}) is missing from managed storage."
        )
    actual_sha = _sha256_file(file_path)
    if actual_sha != current.checksum_sha256:
        raise DatasetLoadError(
            f"Checksum mismatch for dataset '{dataset.name}' (v{current.version_number})."
        )

    tokenizer_note: str | None = None
    if current.file_format == "csv":
        (
            x_arr,
            y_arr,
            feature_names,
            output_dim,
            label_mapping,
            class_labels,
            dropped,
            imputed,
        ) = _load_csv_dataset(
            file_path=file_path,
            task_type=task_type,
            target_column=target_col,
            missing_strategy=missing_strategy,
            max_samples=settings.ML_MAX_DATASET_SAMPLES,
        )
    elif current.file_format == "jsonl":
        (
            x_arr,
            y_arr,
            feature_names,
            output_dim,
            label_mapping,
            class_labels,
            dropped,
            imputed,
        ) = _load_jsonl_text_dataset(
            file_path=file_path,
            task_type=task_type,
            text_column=text_column,
            target_column=target_col,
            max_samples=settings.ML_MAX_DATASET_SAMPLES,
        )
        tokenizer_note = (
            "Text records vectorized using deterministic hashed bag-of-words (128 dims) "
            "for baseline pipeline verification (no pretrained language model embeddings)."
        )
    else:
        raise DatasetLoadError(
            f"Format '{current.file_format}' is not supported for PyTorch training in Phase 2.6. "
            "Supported formats: csv (classification/regression), jsonl (text classification)."
        )

    x_tr, y_tr, x_va, y_va = _deterministic_split(
        x_arr,
        y_arr,
        val_split=val_split,
        seed=seed,
    )

    x_train_t = torch.from_numpy(np.ascontiguousarray(x_tr, dtype=np.float32))
    x_val_t = torch.from_numpy(np.ascontiguousarray(x_va, dtype=np.float32))
    if task_type == "regression":
        y_train_t = torch.from_numpy(np.ascontiguousarray(y_tr, dtype=np.float32))
        y_val_t = torch.from_numpy(np.ascontiguousarray(y_va, dtype=np.float32))
    elif task_type == "binary_classification":
        y_train_t = torch.from_numpy(np.ascontiguousarray(y_tr, dtype=np.float32)).view(-1, 1)
        y_val_t = torch.from_numpy(np.ascontiguousarray(y_va, dtype=np.float32)).view(-1, 1)
    else:
        y_train_t = torch.from_numpy(np.ascontiguousarray(y_tr, dtype=np.int64))
        y_val_t = torch.from_numpy(np.ascontiguousarray(y_va, dtype=np.int64))

    return LoadedDataset(
        dataset_id=str(dataset.id),
        dataset_name=dataset.name,
        version_number=current.version_number,
        file_format=current.file_format,
        checksum_sha256=current.checksum_sha256,
        task_type=task_type,
        target_column=target_col,
        feature_names=feature_names,
        input_dim=int(x_train_t.shape[1]),
        output_dim=output_dim,
        label_mapping=label_mapping,
        class_labels=class_labels,
        x_train=x_train_t,
        y_train=y_train_t,
        x_val=x_val_t,
        y_val=y_val_t,
        total_samples_loaded=int(x_arr.shape[0]),
        dropped_rows=dropped,
        imputed_cells=imputed,
        val_split=val_split,
        tokenizer_note=tokenizer_note,
    )
