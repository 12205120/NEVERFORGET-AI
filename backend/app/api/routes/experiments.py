"""CRUD REST endpoints for Experiments (/api/v1/experiments)."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.experiment import ExperimentStatus
from app.repositories.experiment_repository import ExperimentRepository
from app.repositories.experiment_run_repository import ExperimentRunRepository
from app.schemas.common import PaginatedResponse
from app.schemas.experiment import (
    ALLOWED_STATUS_TRANSITIONS,
    ExperimentCreate,
    ExperimentRead,
    ExperimentUpdate,
)


router = APIRouter(prefix="/experiments", tags=["Experiments"])


@router.post(
    "",
    response_model=ExperimentRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Experiment",
)
def create_experiment(
    payload: ExperimentCreate,
    db: Session = Depends(get_db),
) -> ExperimentRead:
    repo = ExperimentRepository(db)
    data = payload.model_dump()
    data["status"] = payload.status.value
    record = repo.create(data)
    return ExperimentRead.model_validate(record)


@router.get(
    "",
    response_model=PaginatedResponse[ExperimentRead],
    status_code=status.HTTP_200_OK,
    summary="List Experiments",
)
def list_experiments(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    experiment_status: ExperimentStatus | None = Query(default=None, alias="status"),
    method: str | None = Query(default=None, max_length=120),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ExperimentRead]:
    repo = ExperimentRepository(db)
    items, total = repo.list_paginated(
        limit=limit,
        offset=offset,
        status=experiment_status.value if experiment_status else None,
        method=method,
    )
    return PaginatedResponse(
        items=[ExperimentRead.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{experiment_id}",
    response_model=ExperimentRead,
    status_code=status.HTTP_200_OK,
    summary="Get Experiment",
)
def get_experiment(
    experiment_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> ExperimentRead:
    repo = ExperimentRepository(db)
    record = repo.get_by_id(experiment_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experiment '{experiment_id}' not found.",
        )
    return ExperimentRead.model_validate(record)


@router.patch(
    "/{experiment_id}",
    response_model=ExperimentRead,
    status_code=status.HTTP_200_OK,
    summary="Update Experiment",
)
def update_experiment(
    experiment_id: uuid.UUID,
    payload: ExperimentUpdate,
    db: Session = Depends(get_db),
) -> ExperimentRead:
    repo = ExperimentRepository(db)
    record = repo.get_by_id(experiment_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experiment '{experiment_id}' not found.",
        )

    updates = payload.model_dump(exclude_unset=True)
    if "status" in updates and updates["status"] is not None:
        current_status = ExperimentStatus(record.status)
        next_status: ExperimentStatus = updates["status"]
        if next_status not in ALLOWED_STATUS_TRANSITIONS[current_status]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Invalid experiment status transition from '{current_status.value}' "
                    f"to '{next_status.value}'."
                ),
            )
        updates["status"] = next_status.value

    updated = repo.update(record, updates)
    return ExperimentRead.model_validate(updated)


@router.delete(
    "/{experiment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Experiment",
)
def delete_experiment(
    experiment_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> Response:
    repo = ExperimentRepository(db)
    record = repo.get_by_id(experiment_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experiment '{experiment_id}' not found.",
        )
    run_repo = ExperimentRunRepository(db)
    if run_repo.count_for_experiment(experiment_id) > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete experiment with historical execution runs. Preserve run history for provenance.",
        )
    repo.delete(record)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
