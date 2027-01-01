"""Bounded streaming dataset preview service (never returns entire datasets)."""

import csv
import json
from pathlib import Path
from typing import Any
import uuid

from app.models.dataset import DatasetFileFormat
from app.schemas.dataset import DatasetPreviewResponse


def build_dataset_preview(
    *,
    dataset_id: uuid.UUID,
    version_id: uuid.UUID,
    version_number: int,
    file_format: DatasetFileFormat,
    path: Path,
    limit: int,
    known_columns: list[dict[str, Any]],
) -> DatasetPreviewResponse:
    """Read at most `limit` rows/records/lines safely from a managed file."""
    if file_format == DatasetFileFormat.CSV:
        return _preview_csv(dataset_id, version_id, version_number, path, limit, known_columns)
    if file_format == DatasetFileFormat.JSON:
        return _preview_json(dataset_id, version_id, version_number, path, limit)
    if file_format == DatasetFileFormat.JSONL:
        return _preview_jsonl(dataset_id, version_id, version_number, path, limit)
    if file_format == DatasetFileFormat.TXT:
        return _preview_txt(dataset_id, version_id, version_number, path, limit)
    return _preview_parquet(dataset_id, version_id, version_number, path, limit)


def _preview_csv(
    dataset_id: uuid.UUID,
    version_id: uuid.UUID,
    version_number: int,
    path: Path,
    limit: int,
    known_columns: list[dict[str, Any]],
) -> DatasetPreviewResponse:
    rows: list[dict[str, str]] = []
    warnings: list[str] = []
    truncated = False
    columns: list[str] = []
    inferred_types = {
        str(c.get("name")): str(c.get("inferred_type", "unknown"))
        for c in known_columns
        if isinstance(c, dict) and c.get("name")
    }

    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.reader(handle)
        header = next(reader, None) or []
        columns = [h.strip() or f"col_{i}" for i, h in enumerate(header)]
        for raw_row in reader:
            if not raw_row:
                continue
            if len(rows) >= limit:
                truncated = True
                break
            if len(raw_row) != len(columns):
                warnings.append("Encountered malformed CSV row in preview window.")
                continue
            rows.append({columns[i]: raw_row[i] for i in range(len(columns))})

    return DatasetPreviewResponse(
        dataset_id=dataset_id,
        version_id=version_id,
        version_number=version_number,
        file_format=DatasetFileFormat.CSV,
        limit=limit,
        columns=columns,
        inferred_types=inferred_types,
        rows=rows,
        structure="table",
        truncated=truncated,
        warnings=warnings,
    )


def _preview_json(
    dataset_id: uuid.UUID,
    version_id: uuid.UUID,
    version_number: int,
    path: Path,
    limit: int,
) -> DatasetPreviewResponse:
    try:
        with path.open("r", encoding="utf-8") as handle:
            data = json.load(handle)
    except Exception as exc:
        return DatasetPreviewResponse(
            dataset_id=dataset_id,
            version_id=version_id,
            version_number=version_number,
            file_format=DatasetFileFormat.JSON,
            limit=limit,
            warnings=[f"Unable to parse JSON preview: {type(exc).__name__}"],
        )

    if isinstance(data, list):
        return DatasetPreviewResponse(
            dataset_id=dataset_id,
            version_id=version_id,
            version_number=version_number,
            file_format=DatasetFileFormat.JSON,
            limit=limit,
            rows=data[:limit],
            structure="array",
            truncated=len(data) > limit,
        )

    return DatasetPreviewResponse(
        dataset_id=dataset_id,
        version_id=version_id,
        version_number=version_number,
        file_format=DatasetFileFormat.JSON,
        limit=limit,
        rows=[data] if isinstance(data, dict) else [],
        structure="object",
        truncated=False,
    )


def _preview_jsonl(
    dataset_id: uuid.UUID,
    version_id: uuid.UUID,
    version_number: int,
    path: Path,
    limit: int,
) -> DatasetPreviewResponse:
    rows: list[Any] = []
    warnings: list[str] = []
    truncated = False

    with path.open("r", encoding="utf-8") as handle:
        for line_num, raw_line in enumerate(handle, start=1):
            stripped = raw_line.strip()
            if not stripped:
                continue
            if len(rows) >= limit:
                truncated = True
                break
            try:
                rows.append(json.loads(stripped))
            except json.JSONDecodeError:
                warnings.append(f"Skipped malformed JSONL record on line {line_num}.")

    return DatasetPreviewResponse(
        dataset_id=dataset_id,
        version_id=version_id,
        version_number=version_number,
        file_format=DatasetFileFormat.JSONL,
        limit=limit,
        rows=rows,
        structure="records",
        truncated=truncated,
        warnings=warnings,
    )


def _preview_txt(
    dataset_id: uuid.UUID,
    version_id: uuid.UUID,
    version_number: int,
    path: Path,
    limit: int,
) -> DatasetPreviewResponse:
    lines: list[str] = []
    truncated = False
    with path.open("r", encoding="utf-8") as handle:
        for line in handle:
            stripped = line.rstrip("\r\n")
            if not stripped.strip():
                continue
            if len(lines) >= limit:
                truncated = True
                break
            lines.append(stripped)

    return DatasetPreviewResponse(
        dataset_id=dataset_id,
        version_id=version_id,
        version_number=version_number,
        file_format=DatasetFileFormat.TXT,
        limit=limit,
        rows=lines,
        structure="lines",
        truncated=truncated,
    )


def _preview_parquet(
    dataset_id: uuid.UUID,
    version_id: uuid.UUID,
    version_number: int,
    path: Path,
    limit: int,
) -> DatasetPreviewResponse:
    try:
        import pyarrow.parquet as pq  # type: ignore[import-not-found]
    except ImportError:
        return DatasetPreviewResponse(
            dataset_id=dataset_id,
            version_id=version_id,
            version_number=version_number,
            file_format=DatasetFileFormat.PARQUET,
            limit=limit,
            warnings=[
                "Parquet preview requires optional dependency 'pyarrow', which is not installed in this environment."
            ],
        )

    parquet_file = pq.ParquetFile(path)
    schema = parquet_file.schema_arrow
    columns = [field.name for field in schema]
    inferred_types = {field.name: str(field.type) for field in schema}

    rows: list[dict[str, Any]] = []
    for batch in parquet_file.iter_batches(batch_size=limit):
        rows.extend(batch.to_pylist())
        if len(rows) >= limit:
            break

    total_rows = int(parquet_file.metadata.num_rows)
    return DatasetPreviewResponse(
        dataset_id=dataset_id,
        version_id=version_id,
        version_number=version_number,
        file_format=DatasetFileFormat.PARQUET,
        limit=limit,
        columns=columns,
        inferred_types=inferred_types,
        rows=rows[:limit],
        structure="table",
        truncated=total_rows > limit,
    )
