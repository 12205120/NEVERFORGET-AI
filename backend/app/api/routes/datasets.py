"""Dataset registry, version upload, bounded preview, and safe delete endpoints."""

import json
import uuid

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Response,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models.dataset import (
    Dataset,
    DatasetFileFormat,
    DatasetType,
    DatasetVersion,
    ValidationStatus,
)
from app.repositories.dataset_repository import DatasetRepository
from app.schemas.common import PaginatedResponse
from app.schemas.dataset import (
    DatasetPreviewResponse,
    DatasetRead,
    DatasetUpdate,
    DatasetVersionRead,
)
from app.services.dataset_preview import build_dataset_preview
from app.services.dataset_storage import (
    EmptyFileError,
    PathTraversalError,
    UnsupportedFormatError,
    UploadTooLargeError,
    delete_managed_relative_path,
    resolve_managed_path,
    save_upload_streaming,
)
from app.services.dataset_validation import validate_dataset_file


router = APIRouter(prefix="/datasets", tags=["Datasets"])


def _to_dataset_read(dataset: Dataset) -> DatasetRead:
    current = next(
        (v for v in dataset.versions if v.version_number == dataset.current_version),
        dataset.versions[0] if dataset.versions else None,
    )
    return DatasetRead(
        id=dataset.id,
        name=dataset.name,
        description=dataset.description,
        dataset_type=DatasetType(dataset.dataset_type),
        current_version=dataset.current_version,
        target_column=dataset.target_column,
        metadata=dataset.dataset_metadata or {},
        created_at=dataset.created_at,
        updated_at=dataset.updated_at,
        file_format=DatasetFileFormat(current.file_format) if current else None,
        original_filename=current.original_filename if current else None,
        file_size_bytes=current.file_size_bytes if current else None,
        checksum_sha256=current.checksum_sha256 if current else None,
        sample_count=current.sample_count if current else None,
        feature_count=current.feature_count if current else None,
        columns=current.columns if current else [],
        labels=current.labels if current else [],
        validation_status=(
            ValidationStatus(current.validation_status) if current else None
        ),
        validation_details=current.validation_details if current else {},
        current_version_id=current.id if current else None,
    )


def _parse_json_object(raw: str | None) -> dict[str, object]:
    if not raw or not raw.strip():
        return {}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid metadata JSON: {exc.msg}",
        ) from exc
    if not isinstance(parsed, dict):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Dataset metadata must be a JSON object.",
        )
    return parsed


@router.post(
    "/upload",
    response_model=DatasetRead,
    status_code=status.HTTP_201_CREATED,
    summary="Upload New Dataset (Creates Version 1)",
)
async def upload_dataset(
    file: UploadFile = File(...),
    name: str = Form(..., min_length=1, max_length=200),
    description: str | None = Form(default=None, max_length=4000),
    dataset_type: DatasetType = Form(default=DatasetType.OTHER),
    target_column: str | None = Form(default=None, max_length=160),
    metadata: str | None = Form(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> DatasetRead:
    cleaned_name = name.strip()
    if not cleaned_name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Dataset name cannot be empty.",
        )
    parsed_meta = _parse_json_object(metadata)
    dataset_id = uuid.uuid4()

    try:
        stored = await save_upload_streaming(
            file,
            dataset_id=dataset_id,
            version_number=1,
            settings=settings,
        )
    except UnsupportedFormatError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except EmptyFileError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except UploadTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=str(exc),
        ) from exc

    validation = validate_dataset_file(stored.absolute_path, stored.file_format)
    repo = DatasetRepository(db)

    try:
        dataset, _version = repo.create_dataset_with_version(
            dataset_data={
                "id": dataset_id,
                "name": cleaned_name,
                "description": description.strip() if description and description.strip() else None,
                "dataset_type": dataset_type.value,
                "current_version": 1,
                "target_column": target_column.strip() if target_column and target_column.strip() else None,
                "dataset_metadata": parsed_meta,
            },
            version_data={
                "version_number": 1,
                "file_format": stored.file_format.value,
                "storage_path": stored.relative_path,
                "original_filename": stored.original_filename,
                "file_size_bytes": stored.file_size_bytes,
                "checksum_sha256": stored.checksum_sha256,
                "sample_count": validation.sample_count,
                "feature_count": validation.feature_count,
                "target_column": target_column.strip() if target_column and target_column.strip() else None,
                "columns": validation.columns,
                "labels": validation.labels,
                "validation_status": validation.status.value,
                "validation_details": validation.details,
            },
        )
    except Exception:
        # Prevent orphaned file if DB persistence fails.
        delete_managed_relative_path(stored.relative_path, settings)
        raise

    loaded = repo.get_by_id(dataset.id) or dataset
    return _to_dataset_read(loaded)


@router.post(
    "/{dataset_id}/versions",
    response_model=DatasetVersionRead,
    status_code=status.HTTP_201_CREATED,
    summary="Upload New Immutable Dataset Version",
)
async def upload_dataset_version(
    dataset_id: uuid.UUID,
    file: UploadFile = File(...),
    target_column: str | None = Form(default=None, max_length=160),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> DatasetVersionRead:
    repo = DatasetRepository(db)
    dataset = repo.get_by_id(dataset_id)
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset '{dataset_id}' not found.",
        )

    next_version = dataset.current_version + 1
    try:
        stored = await save_upload_streaming(
            file,
            dataset_id=dataset.id,
            version_number=next_version,
            settings=settings,
        )
    except UnsupportedFormatError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except EmptyFileError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except UploadTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=str(exc),
        ) from exc

    validation = validate_dataset_file(stored.absolute_path, stored.file_format)
    try:
        version = repo.add_version(
            dataset,
            {
                "file_format": stored.file_format.value,
                "storage_path": stored.relative_path,
                "original_filename": stored.original_filename,
                "file_size_bytes": stored.file_size_bytes,
                "checksum_sha256": stored.checksum_sha256,
                "sample_count": validation.sample_count,
                "feature_count": validation.feature_count,
                "target_column": (
                    target_column.strip()
                    if target_column and target_column.strip()
                    else dataset.target_column
                ),
                "columns": validation.columns,
                "labels": validation.labels,
                "validation_status": validation.status.value,
                "validation_details": validation.details,
            },
        )
    except Exception:
        delete_managed_relative_path(stored.relative_path, settings)
        raise

    return DatasetVersionRead.model_validate(version)


@router.get(
    "",
    response_model=PaginatedResponse[DatasetRead],
    status_code=status.HTTP_200_OK,
    summary="List Registered Datasets",
)
def list_datasets(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    dataset_type: DatasetType | None = Query(default=None),
    validation_status: ValidationStatus | None = Query(default=None),
    db: Session = Depends(get_db),
) -> PaginatedResponse[DatasetRead]:
    repo = DatasetRepository(db)
    items, total = repo.list_paginated(
        limit=limit,
        offset=offset,
        dataset_type=dataset_type.value if dataset_type else None,
        validation_status=validation_status.value if validation_status else None,
    )
    return PaginatedResponse(
        items=[_to_dataset_read(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{dataset_id}",
    response_model=DatasetRead,
    status_code=status.HTTP_200_OK,
    summary="Get Dataset Metadata",
)
def get_dataset(
    dataset_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> DatasetRead:
    repo = DatasetRepository(db)
    dataset = repo.get_by_id(dataset_id)
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset '{dataset_id}' not found.",
        )
    return _to_dataset_read(dataset)


@router.patch(
    "/{dataset_id}",
    response_model=DatasetRead,
    status_code=status.HTTP_200_OK,
    summary="Update Dataset Metadata",
)
def update_dataset(
    dataset_id: uuid.UUID,
    payload: DatasetUpdate,
    db: Session = Depends(get_db),
) -> DatasetRead:
    repo = DatasetRepository(db)
    dataset = repo.get_by_id(dataset_id)
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset '{dataset_id}' not found.",
        )
    updates = payload.model_dump(exclude_unset=True, by_alias=False)
    if "dataset_type" in updates and updates["dataset_type"] is not None:
        updates["dataset_type"] = updates["dataset_type"].value
    updated = repo.update(dataset, updates)
    return _to_dataset_read(updated)


@router.delete(
    "/{dataset_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Safely Delete Unreferenced Dataset & Managed Files",
)
def delete_dataset(
    dataset_id: uuid.UUID,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> Response:
    repo = DatasetRepository(db)
    dataset = repo.get_by_id(dataset_id)
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset '{dataset_id}' not found.",
        )

    references = repo.find_references(dataset_id)
    if references:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Cannot delete dataset because it is referenced by existing records: "
                + ", ".join(references)
            ),
        )

    relative_paths = repo.delete(dataset)
    for rel_path in relative_paths:
        delete_managed_relative_path(rel_path, settings)

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/{dataset_id}/versions",
    response_model=list[DatasetVersionRead],
    status_code=status.HTTP_200_OK,
    summary="List Dataset Version History",
)
def list_dataset_versions(
    dataset_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> list[DatasetVersionRead]:
    repo = DatasetRepository(db)
    if repo.get_by_id(dataset_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset '{dataset_id}' not found.",
        )
    versions = repo.list_versions(dataset_id)
    return [DatasetVersionRead.model_validate(v) for v in versions]


@router.get(
    "/{dataset_id}/versions/{version_id}",
    response_model=DatasetVersionRead,
    status_code=status.HTTP_200_OK,
    summary="Get Specific Dataset Version",
)
def get_dataset_version(
    dataset_id: uuid.UUID,
    version_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> DatasetVersionRead:
    repo = DatasetRepository(db)
    version = repo.get_version(dataset_id, version_id)
    if version is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Version '{version_id}' not found for dataset '{dataset_id}'.",
        )
    return DatasetVersionRead.model_validate(version)


@router.get(
    "/{dataset_id}/preview",
    response_model=DatasetPreviewResponse,
    status_code=status.HTTP_200_OK,
    summary="Bounded Dataset Preview",
)
def preview_dataset(
    dataset_id: uuid.UUID,
    limit: int = Query(default=10, ge=1),
    version_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> DatasetPreviewResponse:
    repo = DatasetRepository(db)
    dataset = repo.get_by_id(dataset_id)
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset '{dataset_id}' not found.",
        )

    bounded_limit = min(limit, settings.DATASET_PREVIEW_MAX_ROWS)

    version: DatasetVersion | None
    if version_id is not None:
        version = repo.get_version(dataset_id, version_id)
    else:
        version = next(
            (v for v in dataset.versions if v.version_number == dataset.current_version),
            dataset.versions[0] if dataset.versions else None,
        )

    if version is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Requested dataset version not found.",
        )

    try:
        file_path = resolve_managed_path(settings, version.storage_path)
    except PathTraversalError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stored dataset file could not be found in managed storage.",
        )

    return build_dataset_preview(
        dataset_id=dataset.id,
        version_id=version.id,
        version_number=version.version_number,
        file_format=DatasetFileFormat(version.file_format),
        path=file_path,
        limit=bounded_limit,
        known_columns=version.columns or [],
    )
