"""Format-specific dataset validation & metadata extraction (non-destructive)."""

import csv
from dataclasses import dataclass, field
import json
from pathlib import Path
from typing import Any

from app.models.dataset import DatasetFileFormat, ValidationStatus


MAX_MISSING_SCAN_ROWS = 500
MAX_INVALID_LINE_REPORTS = 50


@dataclass
class ValidationResult:
    status: ValidationStatus
    sample_count: int | None = None
    feature_count: int | None = None
    columns: list[dict[str, Any]] = field(default_factory=list)
    labels: list[str] = field(default_factory=list)
    details: dict[str, Any] = field(default_factory=dict)


def _infer_scalar_type(values: list[str]) -> str:
    non_empty = [v.strip() for v in values if v is not None and v.strip() != ""]
    if not non_empty:
        return "unknown"
    all_int = True
    all_float = True
    all_bool = True
    for v in non_empty:
        low = v.lower()
        if low not in ("true", "false"):
            all_bool = False
        try:
            int(v)
        except ValueError:
            all_int = False
        try:
            float(v)
        except ValueError:
            all_float = False
    if all_bool:
        return "boolean"
    if all_int:
        return "integer"
    if all_float:
        return "float"
    return "string"


def validate_csv(path: Path) -> ValidationResult:
    try:
        with path.open("r", encoding="utf-8-sig", newline="") as handle:
            reader = csv.reader(handle)
            header = next(reader, None)
            if not header or all(not col.strip() for col in header):
                return ValidationResult(
                    status=ValidationStatus.INVALID,
                    details={"error": "CSV file has no readable header row."},
                )

            col_names = [col.strip() or f"col_{idx}" for idx, col in enumerate(header)]
            expected_len = len(col_names)
            row_count = 0
            malformed_rows: list[int] = []
            missing_counts = [0] * expected_len
            sample_values: list[list[str]] = [[] for _ in range(expected_len)]

            for line_idx, row in enumerate(reader, start=2):
                if not row:
                    continue
                row_count += 1
                if len(row) != expected_len:
                    if len(malformed_rows) < MAX_INVALID_LINE_REPORTS:
                        malformed_rows.append(line_idx)
                    continue
                if row_count <= MAX_MISSING_SCAN_ROWS:
                    for col_idx, val in enumerate(row):
                        if val.strip() == "":
                            missing_counts[col_idx] += 1
                        else:
                            sample_values[col_idx].append(val)

            columns = [
                {
                    "name": name,
                    "inferred_type": _infer_scalar_type(sample_values[idx]),
                    "missing_in_sample": missing_counts[idx],
                }
                for idx, name in enumerate(col_names)
            ]

            status = (
                ValidationStatus.VALID if len(malformed_rows) == 0 else ValidationStatus.INVALID
            )
            return ValidationResult(
                status=status,
                sample_count=row_count,
                feature_count=expected_len,
                columns=columns,
                details={
                    "format": "csv",
                    "rows_scanned_for_missing": min(row_count, MAX_MISSING_SCAN_ROWS),
                    "malformed_row_count": len(malformed_rows),
                    "malformed_row_lines": malformed_rows,
                },
            )
    except UnicodeDecodeError:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            details={"error": "CSV file is not valid UTF-8 text."},
        )
    except csv.Error as exc:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            details={"error": f"CSV parsing error: {exc}"},
        )


def validate_json(path: Path) -> ValidationResult:
    try:
        with path.open("r", encoding="utf-8") as handle:
            data = json.load(handle)
    except UnicodeDecodeError:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            details={"error": "JSON file is not valid UTF-8 text."},
        )
    except json.JSONDecodeError as exc:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            details={"error": f"Invalid JSON syntax at line {exc.lineno}, column {exc.colno}."},
        )

    if isinstance(data, list):
        sample_count = len(data)
        first = data[0] if data else None
        columns: list[dict[str, Any]] = []
        feature_count: int | None = None
        if isinstance(first, dict):
            keys = list(first.keys())
            feature_count = len(keys)
            columns = [{"name": str(k), "inferred_type": type(first[k]).__name__} for k in keys]
        return ValidationResult(
            status=ValidationStatus.VALID,
            sample_count=sample_count,
            feature_count=feature_count,
            columns=columns,
            details={"format": "json", "structure": "array"},
        )

    if isinstance(data, dict):
        keys = list(data.keys())
        return ValidationResult(
            status=ValidationStatus.VALID,
            sample_count=None,
            feature_count=len(keys),
            columns=[{"name": str(k), "inferred_type": type(data[k]).__name__} for k in keys],
            details={"format": "json", "structure": "object", "top_level_keys": len(keys)},
        )

    return ValidationResult(
        status=ValidationStatus.INVALID,
        details={"error": "JSON root must be an array or object."},
    )


def validate_jsonl(path: Path) -> ValidationResult:
    valid_count = 0
    invalid_lines: list[int] = []
    columns: list[dict[str, Any]] = []
    feature_count: int | None = None

    try:
        with path.open("r", encoding="utf-8") as handle:
            for line_num, raw_line in enumerate(handle, start=1):
                stripped = raw_line.strip()
                if not stripped:
                    continue
                try:
                    parsed = json.loads(stripped)
                except json.JSONDecodeError:
                    if len(invalid_lines) < MAX_INVALID_LINE_REPORTS:
                        invalid_lines.append(line_num)
                    continue

                valid_count += 1
                if feature_count is None and isinstance(parsed, dict):
                    keys = list(parsed.keys())
                    feature_count = len(keys)
                    columns = [
                        {"name": str(k), "inferred_type": type(parsed[k]).__name__}
                        for k in keys
                    ]
    except UnicodeDecodeError:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            details={"error": "JSONL file is not valid UTF-8 text."},
        )

    if valid_count == 0 and invalid_lines:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            sample_count=0,
            details={
                "format": "jsonl",
                "error": "No valid JSONL records found.",
                "invalid_line_numbers": invalid_lines,
            },
        )

    return ValidationResult(
        status=(
            ValidationStatus.VALID if len(invalid_lines) == 0 else ValidationStatus.INVALID
        ),
        sample_count=valid_count,
        feature_count=feature_count,
        columns=columns,
        details={
            "format": "jsonl",
            "invalid_line_count": len(invalid_lines),
            "invalid_line_numbers": invalid_lines,
        },
    )


def validate_txt(path: Path) -> ValidationResult:
    non_empty_lines = 0
    total_lines = 0
    try:
        with path.open("r", encoding="utf-8") as handle:
            for line in handle:
                total_lines += 1
                if line.strip():
                    non_empty_lines += 1
    except UnicodeDecodeError:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            details={"error": "TXT file is not valid UTF-8 text."},
        )

    return ValidationResult(
        status=ValidationStatus.VALID if non_empty_lines > 0 else ValidationStatus.INVALID,
        sample_count=non_empty_lines,
        feature_count=None,
        details={
            "format": "txt",
            "encoding": "utf-8",
            "total_lines": total_lines,
            "non_empty_lines": non_empty_lines,
            "record_rule": "Each non-empty line is counted as one text record.",
        },
    )


def validate_parquet(path: Path) -> ValidationResult:
    try:
        import pyarrow.parquet as pq  # type: ignore[import-not-found]
    except ImportError:
        return ValidationResult(
            status=ValidationStatus.PENDING,
            details={
                "format": "parquet",
                "note": (
                    "Optional dependency 'pyarrow' is not installed in this Python environment. "
                    "File was stored safely with checksum verification; schema inspection is pending."
                ),
            },
        )

    try:
        parquet_file = pq.ParquetFile(path)
        schema = parquet_file.schema_arrow
        columns = [
            {"name": field.name, "inferred_type": str(field.type)}
            for field in schema
        ]
        return ValidationResult(
            status=ValidationStatus.VALID,
            sample_count=int(parquet_file.metadata.num_rows),
            feature_count=len(columns),
            columns=columns,
            details={"format": "parquet", "row_groups": int(parquet_file.num_row_groups)},
        )
    except Exception as exc:
        return ValidationResult(
            status=ValidationStatus.INVALID,
            details={"format": "parquet", "error": f"Invalid Parquet file: {exc}"},
        )


def validate_dataset_file(path: Path, file_format: DatasetFileFormat) -> ValidationResult:
    """Run non-destructive format-specific validation on a managed local file."""
    if file_format == DatasetFileFormat.CSV:
        return validate_csv(path)
    if file_format == DatasetFileFormat.JSON:
        return validate_json(path)
    if file_format == DatasetFileFormat.JSONL:
        return validate_jsonl(path)
    if file_format == DatasetFileFormat.TXT:
        return validate_txt(path)
    if file_format == DatasetFileFormat.PARQUET:
        return validate_parquet(path)
    return ValidationResult(
        status=ValidationStatus.INVALID,
        details={"error": f"Unsupported validation format: {file_format.value}"},
    )
