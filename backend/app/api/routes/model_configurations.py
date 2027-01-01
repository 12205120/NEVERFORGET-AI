"""CRUD REST endpoints for Model Configurations (/api/v1/model-configurations)."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.repositories.model_configuration_repository import (
    ModelConfigurationRepository,
)
from app.schemas.common import PaginatedResponse
from app.schemas.model_configuration import (
    ModelConfigurationCreate,
    ModelConfigurationRead,
    ModelConfigurationUpdate,
)


router = APIRouter(prefix="/model-configurations", tags=["Model Configurations"])


@router.post(
    "",
    response_model=ModelConfigurationRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Model Configuration",
)
def create_model_configuration(
    payload: ModelConfigurationCreate,
    db: Session = Depends(get_db),
) -> ModelConfigurationRead:
    repo = ModelConfigurationRepository(db)
    record = repo.create(payload.model_dump())
    return ModelConfigurationRead.model_validate(record)


@router.get(
    "",
    response_model=PaginatedResponse[ModelConfigurationRead],
    status_code=status.HTTP_200_OK,
    summary="List Model Configurations",
)
def list_model_configurations(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    architecture: str | None = Query(default=None, max_length=120),
    framework: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ModelConfigurationRead]:
    repo = ModelConfigurationRepository(db)
    items, total = repo.list_paginated(
        limit=limit,
        offset=offset,
        architecture=architecture,
        framework=framework,
    )
    return PaginatedResponse(
        items=[ModelConfigurationRead.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{configuration_id}",
    response_model=ModelConfigurationRead,
    status_code=status.HTTP_200_OK,
    summary="Get Model Configuration",
)
def get_model_configuration(
    configuration_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> ModelConfigurationRead:
    repo = ModelConfigurationRepository(db)
    record = repo.get_by_id(configuration_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Model configuration '{configuration_id}' not found.",
        )
    return ModelConfigurationRead.model_validate(record)


@router.patch(
    "/{configuration_id}",
    response_model=ModelConfigurationRead,
    status_code=status.HTTP_200_OK,
    summary="Update Model Configuration",
)
def update_model_configuration(
    configuration_id: uuid.UUID,
    payload: ModelConfigurationUpdate,
    db: Session = Depends(get_db),
) -> ModelConfigurationRead:
    repo = ModelConfigurationRepository(db)
    record = repo.get_by_id(configuration_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Model configuration '{configuration_id}' not found.",
        )
    updates = payload.model_dump(exclude_unset=True)
    updated = repo.update(record, updates)
    return ModelConfigurationRead.model_validate(updated)


@router.delete(
    "/{configuration_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Model Configuration",
)
def delete_model_configuration(
    configuration_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> Response:
    repo = ModelConfigurationRepository(db)
    record = repo.get_by_id(configuration_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Model configuration '{configuration_id}' not found.",
        )
    repo.delete(record)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
