"""Leak-free dataset task adapters with explicit train/val/test separation (Phase 3.2)."""

from dataclasses import dataclass, field
import hashlib
import json
from pathlib import Path
from typing import Any
import uuid

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.dataset import Dataset, DatasetVersion, ValidationStatus
from app.models.sequential_task import SequentialTask
from app.services.dataset_storage import PathTraversalError, resolve_managed_path


class TaskAdapterError(Exception):
    """Raised when a task dataset cannot be loaded, validated, or transformed safely."""


@dataclass
class FittedPreprocessor:
    """
    Preprocessing statistics fitted STRICTLY on training rows ONLY.
    Applied unchanged to validation and final test splits to prevent data leakage.
    """

    numeric_columns: list[str]
    categorical_columns: list[str]
    missing_strategy: str
    standardize: bool
    unknown_category_policy: str
    numeric_means: dict[str, float] = field(default_factory=dict)
    numeric_stds: dict[str, float] = field(default_factory=dict)
    category_vocab: dict[str, dict[str, int]] = field(default_factory=dict)
    output_feature_names: list[str] = field(default_factory=list)
    fitted_on_rows: int = 0

    def to_metadata(self) -> dict[str, Any]:
        return {
            "fitted_on_split": "train_only",
            "fitted_on_rows": self.fitted_on_rows,
            "numeric_columns": list(self.numeric_columns),
            "categorical_columns": list(self.categorical_columns),
            "missing_strategy": self.missing_strategy,
            "standardize": self.standardize,
            "unknown_category_policy": self.unknown_category_policy,
            "numeric_means": dict(self.numeric_means),
            "numeric_stds": dict(self.numeric_stds),
            "category_vocab_sizes": {k: len(v) for k, v in self.category_vocab.items()},
            "output_feature_count": len(self.output_feature_names),
        }

    def transform(self, x_df: pd.DataFrame) -> np.ndarray:
        """Apply training-fitted transforms without mutating or refitting statistics."""
        arrays: list[np.ndarray] = []

        for col in self.numeric_columns:
            series = pd.to_numeric(x_df[col], errors="coerce").astype(np.float64)
            if series.isna().any():
                if self.missing_strategy == "mean":
                    series = series.fillna(self.numeric_means[col])
                elif self.missing_strategy == "error":
                    raise TaskAdapterError(
                        f"Missing/non-numeric value encountered in column '{col}' under missing_strategy='error'."
                    )
            arr = series.to_numpy(dtype=np.float64)
            if self.standardize:
                std = self.numeric_stds[col]
                mean = self.numeric_means[col]
                arr = (arr - mean) / std if std > 1e-12 else (arr - mean)
            arrays.append(arr.reshape(-1, 1))

        for col in self.categorical_columns:
            vocab = self.category_vocab[col]
            width = len(vocab)
            one_hot = np.zeros((len(x_df), width), dtype=np.float64)
            for row_i, raw_val in enumerate(x_df[col].tolist()):
                if pd.isna(raw_val):
                    if self.missing_strategy == "error":
                        raise TaskAdapterError(
                            f"Missing categorical value in column '{col}' under missing_strategy='error'."
                        )
                    continue
                key = str(raw_val)
                idx = vocab.get(key)
                if idx is None:
                    if self.unknown_category_policy == "error":
                        raise TaskAdapterError(
                            f"Unseen category '{key}' in column '{col}' during transform."
                        )
                    continue
                one_hot[row_i, idx] = 1.0
            arrays.append(one_hot)

        if not arrays:
            raise TaskAdapterError("No transformed feature columns were produced.")
        out = np.hstack(arrays).astype(np.float32)
        if not np.isfinite(out).all():
            raise TaskAdapterError("Transformed feature matrix contains non-finite values (NaN/Inf).")
        return out


@dataclass(frozen=True)
class TaskSplitBundle:
    """
    Strictly separated train / validation / test accessors.
    Training code accesses `get_train_split()`, `get_val_split()`, and
    `get_test_features()` (NO labels). Final evaluation code explicitly calls
    `get_test_split_for_evaluation()` (reserved for Phase 3.7 evaluation matrix).
    """

    task_id: str
    task_key: str
    dataset_id: str
    dataset_version_id: str
    dataset_checksum_sha256: str
    task_type: str
    target_column: str
    feature_names: list[str]
    label_mapping: dict[str, int] | None
    preprocessor_metadata: dict[str, Any]
    dropped_rows_by_split: dict[str, int]
    _x_train: np.ndarray
    _y_train: np.ndarray
    _x_val: np.ndarray
    _y_val: np.ndarray
    _x_test: np.ndarray
    _y_test: np.ndarray

    @property
    def input_dim(self) -> int:
        return int(self._x_train.shape[1])

    @property
    def output_dim(self) -> int:
        if self.task_type == "regression":
            return 1
        return len(self.label_mapping) if self.label_mapping else 0

    def get_train_split(self) -> tuple[np.ndarray, np.ndarray]:
        return self._x_train.copy(), self._y_train.copy()

    def get_val_split(self) -> tuple[np.ndarray, np.ndarray]:
        return self._x_val.copy(), self._y_val.copy()

    def get_test_features(self) -> np.ndarray:
        """Returns test inputs ONLY — final test labels are withheld from training workflows."""
        return self._x_test.copy()

    def get_test_split_for_evaluation(self) -> tuple[np.ndarray, np.ndarray]:
        """Evaluation-only accessor for final reporting & Phase 3.7 evaluation matrix."""
        return self._x_test.copy(), self._y_test.copy()

    def summary(self) -> dict[str, Any]:
        return {
            "task_id": self.task_id,
            "task_key": self.task_key,
            "dataset_id": self.dataset_id,
            "dataset_version_id": self.dataset_version_id,
            "dataset_checksum_sha256": self.dataset_checksum_sha256,
            "task_type": self.task_type,
            "target_column": self.target_column,
            "input_dim": self.input_dim,
            "output_dim": self.output_dim,
            "train_samples": int(self._x_train.shape[0]),
            "val_samples": int(self._x_val.shape[0]),
            "test_samples": int(self._x_test.shape[0]),
            "label_mapping": self.label_mapping,
            "dropped_rows_by_split": dict(self.dropped_rows_by_split),
            "preprocessor": self.preprocessor_metadata,
        }


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(65_536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def read_dataset_dataframe(
    *,
    file_path: Path,
    file_format: str,
    max_samples: int,
) -> pd.DataFrame:
    """Load CSV, JSON, or JSONL tabular records with explicit row limits."""
    if file_format == "csv":
        df = pd.read_csv(file_path, nrows=max_samples + 1)
    elif file_format == "json":
        raw = json.loads(file_path.read_text(encoding="utf-8"))
        if isinstance(raw, list):
            rows = raw
        elif isinstance(raw, dict) and isinstance(raw.get("data"), list):
            rows = raw["data"]
        else:
            raise TaskAdapterError(
                "JSON dataset must be a list of objects or an object containing a 'data' list."
            )
        if len(rows) > max_samples:
            raise TaskAdapterError(f"JSON dataset exceeds max_samples limit ({max_samples}).")
        df = pd.DataFrame(rows)
    elif file_format == "jsonl":
        rows: list[dict[str, Any]] = []
        with file_path.open("r", encoding="utf-8") as fh:
            for line_no, line in enumerate(fh, start=1):
                s = line.strip()
                if not s:
                    continue
                if len(rows) >= max_samples:
                    raise TaskAdapterError(
                        f"JSONL dataset exceeds max_samples limit ({max_samples})."
                    )
                obj = json.loads(s)
                if not isinstance(obj, dict):
                    raise TaskAdapterError(f"JSONL line {line_no} must be a JSON object.")
                rows.append(obj)
        df = pd.DataFrame(rows)
    else:
        raise TaskAdapterError(
            f"Format '{file_format}' is not supported by sequential task adapters. "
            "Supported formats: csv, json, jsonl."
        )

    if len(df) > max_samples:
        raise TaskAdapterError(f"Dataset exceeds max_samples limit ({max_samples}).")
    if df.empty:
        raise TaskAdapterError("Dataset contains zero rows.")
    return df


def _split_indices(
    n_rows: int,
    *,
    train_ratio: float,
    val_ratio: float,
    test_ratio: float,
    seed: int,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    total_ratio = train_ratio + val_ratio + test_ratio
    if abs(total_ratio - 1.0) > 1e-4:
        raise TaskAdapterError(
            f"Split ratios must sum to 1.0 (got train={train_ratio}, val={val_ratio}, test={test_ratio})."
        )
    if train_ratio <= 0 or val_ratio <= 0 or test_ratio <= 0:
        raise TaskAdapterError("train_ratio, val_ratio, and test_ratio must all be strictly > 0.")
    if n_rows < 6:
        raise TaskAdapterError(
            f"Task dataset has {n_rows} rows; at least 6 rows are required for train/val/test separation."
        )

    rng = np.random.default_rng(seed)
    perm = rng.permutation(n_rows)
    n_val = max(1, int(round(n_rows * val_ratio)))
    n_test = max(1, int(round(n_rows * test_ratio)))
    if n_val + n_test >= n_rows:
        n_val = 1
        n_test = 1
    n_train = n_rows - n_val - n_test
    return perm[:n_train], perm[n_train : n_train + n_val], perm[n_train + n_val :]


def fit_preprocessor_on_train(
    *,
    x_train_df: pd.DataFrame,
    feature_columns: list[str],
    categorical_columns: list[str],
    missing_strategy: str,
    standardize: bool,
    unknown_category_policy: str,
) -> FittedPreprocessor:
    """Fit imputation, standardization, and categorical vocabularies on TRAIN split ONLY."""
    if missing_strategy not in {"drop", "mean", "error"}:
        raise TaskAdapterError(
            f"Unsupported missing_strategy '{missing_strategy}'. Choose 'drop', 'mean', or 'error'."
        )
    if unknown_category_policy not in {"ignore", "error"}:
        raise TaskAdapterError(
            f"Unsupported unknown_category_policy '{unknown_category_policy}'. Choose 'ignore' or 'error'."
        )

    cat_set = set(categorical_columns)
    unknown_cats = cat_set - set(feature_columns)
    if unknown_cats:
        raise TaskAdapterError(
            f"Categorical columns {sorted(unknown_cats)} are not listed in feature_columns."
        )

    numeric_cols = [c for c in feature_columns if c not in cat_set]
    num_means: dict[str, float] = {}
    num_stds: dict[str, float] = {}
    cat_vocabs: dict[str, dict[str, int]] = {}
    output_names: list[str] = []

    for col in numeric_cols:
        series = pd.to_numeric(x_train_df[col], errors="coerce").astype(np.float64)
        non_null = series.dropna()
        if non_null.empty:
            raise TaskAdapterError(
                f"Numeric column '{col}' has zero valid numeric values in the training split."
            )
        mean_val = float(non_null.mean())
        std_val = float(non_null.std(ddof=0))
        num_means[col] = mean_val
        num_stds[col] = std_val if std_val > 1e-12 else 1.0
        output_names.append(col)

    for col in categorical_columns:
        non_null = x_train_df[col].dropna().astype(str)
        categories = sorted(non_null.unique().tolist())
        if not categories:
            raise TaskAdapterError(
                f"Categorical column '{col}' has zero observed categories in the training split."
            )
        cat_vocabs[col] = {cat: idx for idx, cat in enumerate(categories)}
        output_names.extend([f"{col}={cat}" for cat in categories])

    return FittedPreprocessor(
        numeric_columns=numeric_cols,
        categorical_columns=list(categorical_columns),
        missing_strategy=missing_strategy,
        standardize=standardize,
        unknown_category_policy=unknown_category_policy,
        numeric_means=num_means,
        numeric_stds=num_stds,
        category_vocab=cat_vocabs,
        output_feature_names=output_names,
        fitted_on_rows=int(len(x_train_df)),
    )


def build_task_split_bundle_from_dataframe(
    *,
    df: pd.DataFrame,
    task_id: str,
    task_key: str,
    dataset_id: str,
    dataset_version_id: str,
    checksum_sha256: str,
    task_type: str,
    feature_columns: list[str],
    target_column: str,
    categorical_columns: list[str] | None = None,
    missing_strategy: str = "drop",
    standardize: bool = False,
    unknown_category_policy: str = "ignore",
    class_mapping: dict[str, int] | None = None,
    train_ratio: float = 0.7,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    seed: int = 42,
) -> TaskSplitBundle:
    """
    Validate columns, split FIRST into train/val/test, fit preprocessing ONLY on
    train, and transform val/test without leakage.
    """
    if task_type not in {"classification", "regression"}:
        raise TaskAdapterError(
            f"Unsupported task_type '{task_type}'. Supported: classification, regression."
        )
    if target_column not in df.columns:
        raise TaskAdapterError(
            f"Target column '{target_column}' missing from dataset. Available: {list(df.columns)}."
        )
    resolved_features = list(feature_columns) if feature_columns else [
        str(c) for c in df.columns if str(c) != target_column
    ]
    if not resolved_features:
        raise TaskAdapterError("Task must specify at least one feature column.")
    missing_feats = [c for c in resolved_features if c not in df.columns]
    if missing_feats:
        raise TaskAdapterError(
            f"Feature columns {missing_feats} missing from dataset. Available: {list(df.columns)}."
        )
    if target_column in resolved_features:
        raise TaskAdapterError(
            f"Target column '{target_column}' must not also appear in feature_columns (target leakage)."
        )

    cat_cols = list(categorical_columns or [])

    # 1. Deterministic split BEFORE fitting any preprocessing!
    tr_idx, va_idx, te_idx = _split_indices(
        len(df),
        train_ratio=train_ratio,
        val_ratio=val_ratio,
        test_ratio=test_ratio,
        seed=seed,
    )
    splits: dict[str, pd.DataFrame] = {
        "train": df.iloc[tr_idx].reset_index(drop=True),
        "val": df.iloc[va_idx].reset_index(drop=True),
        "test": df.iloc[te_idx].reset_index(drop=True),
    }

    dropped_by_split: dict[str, int] = {"train": 0, "val": 0, "test": 0}
    if missing_strategy == "drop":
        for name in ("train", "val", "test"):
            part = splits[name]
            before = len(part)
            mask = ~part[target_column].isna()
            for col in resolved_features:
                if col in cat_cols:
                    mask &= ~part[col].isna()
                else:
                    mask &= ~pd.to_numeric(part[col], errors="coerce").isna()
            splits[name] = part.loc[mask].reset_index(drop=True)
            dropped_by_split[name] = before - len(splits[name])
    else:
        for name in ("train", "val", "test"):
            part = splits[name]
            before = len(part)
            mask = ~part[target_column].isna()
            if missing_strategy == "error" and (~mask).any():
                raise TaskAdapterError(
                    f"Missing target values in '{name}' split under missing_strategy='error'."
                )
            splits[name] = part.loc[mask].reset_index(drop=True)
            dropped_by_split[name] = before - len(splits[name])

    for name in ("train", "val", "test"):
        if len(splits[name]) == 0:
            raise TaskAdapterError(
                f"Split '{name}' became empty after applying missing_strategy='{missing_strategy}'."
            )

    # 2. Fit preprocessing strictly on TRAIN split ONLY
    preprocessor = fit_preprocessor_on_train(
        x_train_df=splits["train"][resolved_features],
        feature_columns=resolved_features,
        categorical_columns=cat_cols,
        missing_strategy=missing_strategy,
        standardize=standardize,
        unknown_category_policy=unknown_category_policy,
    )

    x_train = preprocessor.transform(splits["train"][resolved_features])
    x_val = preprocessor.transform(splits["val"][resolved_features])
    x_test = preprocessor.transform(splits["test"][resolved_features])

    # 3. Encode targets cleanly
    resolved_mapping: dict[str, int] | None = None
    if task_type == "regression":
        y_arrays: dict[str, np.ndarray] = {}
        for name in ("train", "val", "test"):
            y_num = pd.to_numeric(splits[name][target_column], errors="coerce")
            if y_num.isna().any():
                raise TaskAdapterError(
                    f"Non-numeric regression target encountered in '{name}' split."
                )
            y_arrays[name] = y_num.to_numpy(dtype=np.float32).reshape(-1, 1)
    else:
        if class_mapping is not None:
            resolved_mapping = {str(k): int(v) for k, v in class_mapping.items()}
        else:
            # Derive class mapping from TRAIN labels ONLY to avoid leaking unseen test classes!
            train_classes = sorted(splits["train"][target_column].astype(str).unique().tolist())
            if len(train_classes) < 2:
                raise TaskAdapterError(
                    f"Classification task '{task_key}' requires at least 2 classes in training split."
                )
            resolved_mapping = {label: idx for idx, label in enumerate(train_classes)}

        y_arrays = {}
        for name in ("train", "val", "test"):
            raw_labels = splits[name][target_column].astype(str).tolist()
            unseen = sorted({lbl for lbl in raw_labels if lbl not in resolved_mapping})
            if unseen:
                raise TaskAdapterError(
                    f"Split '{name}' contains class labels {unseen} not present in class_mapping "
                    f"({sorted(resolved_mapping.keys())}). Supply an explicit class_mapping or adjust split."
                )
            y_arrays[name] = np.asarray([resolved_mapping[lbl] for lbl in raw_labels], dtype=np.int64)

    return TaskSplitBundle(
        task_id=task_id,
        task_key=task_key,
        dataset_id=dataset_id,
        dataset_version_id=dataset_version_id,
        dataset_checksum_sha256=checksum_sha256,
        task_type=task_type,
        target_column=target_column,
        feature_names=preprocessor.output_feature_names,
        label_mapping=resolved_mapping,
        preprocessor_metadata=preprocessor.to_metadata(),
        dropped_rows_by_split=dropped_by_split,
        _x_train=x_train,
        _y_train=y_arrays["train"],
        _x_val=x_val,
        _y_val=y_arrays["val"],
        _x_test=x_test,
        _y_test=y_arrays["test"],
    )


def load_sequential_task_bundle(
    *,
    db: Session,
    settings: Settings,
    task: SequentialTask,
    sequence_seed: int | None = None,
) -> TaskSplitBundle:
    """Resolve managed Dataset + DatasetVersion rows and load a leak-free TaskSplitBundle."""
    dataset = db.get(Dataset, task.dataset_id)
    version = db.get(DatasetVersion, task.dataset_version_id)
    if dataset is None or version is None or version.dataset_id != dataset.id:
        raise TaskAdapterError(
            f"Task '{task.task_key}' references an invalid Dataset/DatasetVersion pair."
        )
    if version.validation_status != ValidationStatus.VALID.value:
        raise TaskAdapterError(
            f"Dataset '{dataset.name}' v{version.version_number} has status "
            f"'{version.validation_status}'; only 'valid' datasets can be loaded."
        )
    try:
        path = resolve_managed_path(settings, version.storage_path)
    except PathTraversalError as exc:
        raise TaskAdapterError(f"Storage path error: {exc}") from exc
    if not path.exists():
        raise TaskAdapterError(
            f"Managed dataset file missing for '{dataset.name}' v{version.version_number}."
        )
    actual_sha = _sha256(path)
    if actual_sha != version.checksum_sha256:
        raise TaskAdapterError(
            f"Checksum mismatch for dataset '{dataset.name}' v{version.version_number}."
        )

    df = read_dataset_dataframe(
        file_path=path,
        file_format=version.file_format,
        max_samples=settings.ML_MAX_DATASET_SAMPLES,
    )
    pp = task.preprocessing_config or {}
    sp = task.split_config or {}
    seed = task.random_seed if task.random_seed is not None else (sequence_seed if sequence_seed is not None else 42)

    return build_task_split_bundle_from_dataframe(
        df=df,
        task_id=str(task.id),
        task_key=task.task_key,
        dataset_id=str(dataset.id),
        dataset_version_id=str(version.id),
        checksum_sha256=version.checksum_sha256,
        task_type=task.task_type,
        feature_columns=list(task.feature_columns or []),
        target_column=task.target_column,
        categorical_columns=list(pp.get("categorical_columns", [])),
        missing_strategy=str(pp.get("missing_strategy", "drop")),
        standardize=bool(pp.get("standardize", False)),
        unknown_category_policy=str(pp.get("unknown_category_policy", "ignore")),
        class_mapping=task.class_mapping,
        train_ratio=float(sp.get("train_ratio", 0.7)),
        val_ratio=float(sp.get("val_ratio", 0.15)),
        test_ratio=float(sp.get("test_ratio", 0.15)),
        seed=int(seed),
    )
