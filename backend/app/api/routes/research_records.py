"""CRUD REST endpoints for Research Records (/api/v1/research-records)."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.repositories.experiment_repository import ExperimentRepository
from app.repositories.research_record_repository import ResearchRecordRepository
from app.schemas.common import PaginatedResponse
from app.schemas.research_record import (
    ResearchRecordCreate,
    ResearchRecordRead,
    ResearchRecordUpdate,
)


router = APIRouter(prefix="/research-records", tags=["Research Records"])


@router.post(
    "",
    response_model=ResearchRecordRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Research Record",
)
def create_research_record(
    payload: ResearchRecordCreate,
    db: Session = Depends(get_db),
) -> ResearchRecordRead:
    if payload.experiment_id is not None:
        exp_repo = ExperimentRepository(db)
        if exp_repo.get_by_id(payload.experiment_id) is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Referenced experiment '{payload.experiment_id}' not found.",
            )

    repo = ResearchRecordRepository(db)
    record = repo.create(payload.model_dump(by_alias=False))
    return ResearchRecordRead.model_validate(record)


@router.get(
    "",
    response_model=PaginatedResponse[ResearchRecordRead],
    status_code=status.HTTP_200_OK,
    summary="List Research Records",
)
def list_research_records(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    record_type: str | None = Query(default=None, max_length=80),
    experiment_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ResearchRecordRead]:
    repo = ResearchRecordRepository(db)
    items, total = repo.list_paginated(
        limit=limit,
        offset=offset,
        record_type=record_type,
        experiment_id=experiment_id,
    )
    return PaginatedResponse(
        items=[ResearchRecordRead.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{record_id}",
    response_model=ResearchRecordRead,
    status_code=status.HTTP_200_OK,
    summary="Get Research Record",
)
def get_research_record(
    record_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> ResearchRecordRead:
    repo = ResearchRecordRepository(db)
    record = repo.get_by_id(record_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Research record '{record_id}' not found.",
        )
    return ResearchRecordRead.model_validate(record)


@router.patch(
    "/{record_id}",
    response_model=ResearchRecordRead,
    status_code=status.HTTP_200_OK,
    summary="Update Research Record",
)
def update_research_record(
    record_id: uuid.UUID,
    payload: ResearchRecordUpdate,
    db: Session = Depends(get_db),
) -> ResearchRecordRead:
    repo = ResearchRecordRepository(db)
    record = repo.get_by_id(record_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Research record '{record_id}' not found.",
        )

    updates = payload.model_dump(exclude_unset=True, by_alias=False)
    if "experiment_id" in updates and updates["experiment_id"] is not None:
        exp_repo = ExperimentRepository(db)
        if exp_repo.get_by_id(updates["experiment_id"]) is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Referenced experiment '{updates['experiment_id']}' not found.",
            )

    updated = repo.update(record, updates)
    return ResearchRecordRead.model_validate(updated)


@router.delete(
    "/{record_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Research Record",
)
def delete_research_record(
    record_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> Response:
    repo = ResearchRecordRepository(db)
    record = repo.get_by_id(record_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Research record '{record_id}' not found.",
        )
    repo.delete(record)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
