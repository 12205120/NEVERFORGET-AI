"""CRUD & preview REST endpoints for formal SequentialTask records (/api/v1/tasks)."""

from typing import Any
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models.dataset import Dataset, DatasetVersion
from app.models.sequential_task import SequentialTask
from app.research.tasks.adapters import TaskAdapterError, load_sequential_task_bundle
from app.schemas.common import PaginatedResponse
from app.schemas.sequential_task import (
    SequentialTaskCreate,
    SequentialTaskRead,
    SequentialTaskUpdate,
)


router = APIRouter(prefix="/tasks", tags=["Sequential Tasks"])


def _verify_dataset_pair(db: Session, dataset_id: uuid.UUID, version_id: uuid.UUID) -> tuple[Dataset, DatasetVersion]:
    ds = db.get(Dataset, dataset_id)
    if ds is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset '{dataset_id}' not found.",
        )
    dv = db.get(DatasetVersion, version_id)
    if dv is None or dv.dataset_id != ds.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Dataset version '{version_id}' does not belong to dataset '{ds.name}'.",
        )
    if dv.file_format not in {"csv", "json", "jsonl"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Dataset format '{dv.file_format}' is unsupported for sequential tasks (supported: csv, json, jsonl).",
        )
    return ds, dv


@router.post(
    "",
    response_model=SequentialTaskRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Formal Sequential Task Definition",
)
def create_sequential_task(
    payload: SequentialTaskCreate,
    db: Session = Depends(get_db),
) -> SequentialTaskRead:
    _verify_dataset_pair(db, payload.dataset_id, payload.dataset_version_id)

    task = SequentialTask(
        task_key=payload.task_key,
        name=payload.name,
        description=payload.description,
        dataset_id=payload.dataset_id,
        dataset_version_id=payload.dataset_version_id,
        task_type=payload.task_type,
        feature_columns=payload.feature_columns,
        target_column=payload.target_column,
        class_mapping=payload.class_mapping,
        preprocessing_config=payload.preprocessing_config,
        split_config=payload.split_config,
        random_seed=payload.random_seed,
        task_metadata=payload.metadata,
    )
    db.add(task)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A task with task_key '{payload.task_key}' already exists.",
        ) from exc
    db.refresh(task)
    return SequentialTaskRead.model_validate(task)


@router.get(
    "",
    response_model=PaginatedResponse[SequentialTaskRead],
    status_code=status.HTTP_200_OK,
    summary="List Formal Sequential Tasks",
)
def list_sequential_tasks(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> PaginatedResponse[SequentialTaskRead]:
    items = list(
        db.execute(
            select(SequentialTask)
            .order_by(SequentialTask.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        .scalars()
        .all()
    )
    total = int(db.execute(select(func.count()).select_from(SequentialTask)).scalar_one())
    return PaginatedResponse(
        items=[SequentialTaskRead.model_validate(t) for t in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{task_id}",
    response_model=SequentialTaskRead,
    status_code=status.HTTP_200_OK,
    summary="Get Formal Sequential Task",
)
def get_sequential_task(
    task_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> SequentialTaskRead:
    task = db.get(SequentialTask, task_id)
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task '{task_id}' not found.",
        )
    return SequentialTaskRead.model_validate(task)


@router.patch(
    "/{task_id}",
    response_model=SequentialTaskRead,
    status_code=status.HTTP_200_OK,
    summary="Update Formal Sequential Task",
)
def update_sequential_task(
    task_id: uuid.UUID,
    payload: SequentialTaskUpdate,
    db: Session = Depends(get_db),
) -> SequentialTaskRead:
    task = db.get(SequentialTask, task_id)
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task '{task_id}' not found.",
        )
    updates = payload.model_dump(exclude_unset=True)
    if "metadata" in updates:
        task.task_metadata = updates.pop("metadata")
    for field_name, val in updates.items():
        setattr(task, field_name, val)
    db.add(task)
    db.commit()
    db.refresh(task)
    return SequentialTaskRead.model_validate(task)


@router.get(
    "/{task_id}/preview",
    status_code=status.HTTP_200_OK,
    summary="Preview Validated Task Split & Preprocessing Metadata (No Test Labels Exposed)",
)
def preview_sequential_task(
    task_id: uuid.UUID,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    task = db.get(SequentialTask, task_id)
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task '{task_id}' not found.",
        )
    try:
        bundle = load_sequential_task_bundle(db=db, settings=settings, task=task)
    except TaskAdapterError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    summary = bundle.summary()
    summary["test_labels_exposed"] = False
    summary["feature_names"] = bundle.feature_names
    return summary
