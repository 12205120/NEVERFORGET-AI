"""CRUD REST endpoints for Task Sequences (/api/v1/task-sequences)."""

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models.dataset import Dataset, DatasetVersion
from app.models.sequential_task import SequentialTask, TaskSequenceMember
from app.repositories.task_sequence_repository import TaskSequenceRepository
from app.research.tasks.sequence_validator import validate_task_sequence_record
from app.schemas.common import PaginatedResponse
from app.schemas.sequential_task import (
    SequenceMemberTaskRead,
    SequenceMembersReplaceRequest,
    SequentialTaskRead,
)
from app.schemas.task_sequence import (
    TaskSequenceCreate,
    TaskSequenceRead,
    TaskSequenceUpdate,
)


router = APIRouter(prefix="/task-sequences", tags=["Task Sequences"])


@router.post(
    "",
    response_model=TaskSequenceRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Task Sequence",
)
def create_task_sequence(
    payload: TaskSequenceCreate,
    db: Session = Depends(get_db),
) -> TaskSequenceRead:
    repo = TaskSequenceRepository(db)
    record = repo.create(payload.model_dump())
    return TaskSequenceRead.model_validate(record)


@router.get(
    "",
    response_model=PaginatedResponse[TaskSequenceRead],
    status_code=status.HTTP_200_OK,
    summary="List Task Sequences",
)
def list_task_sequences(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> PaginatedResponse[TaskSequenceRead]:
    repo = TaskSequenceRepository(db)
    items, total = repo.list_paginated(limit=limit, offset=offset)
    return PaginatedResponse(
        items=[TaskSequenceRead.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{sequence_id}",
    response_model=TaskSequenceRead,
    status_code=status.HTTP_200_OK,
    summary="Get Task Sequence",
)
def get_task_sequence(
    sequence_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> TaskSequenceRead:
    repo = TaskSequenceRepository(db)
    record = repo.get_by_id(sequence_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task sequence '{sequence_id}' not found.",
        )
    return TaskSequenceRead.model_validate(record)


@router.patch(
    "/{sequence_id}",
    response_model=TaskSequenceRead,
    status_code=status.HTTP_200_OK,
    summary="Update Task Sequence",
)
def update_task_sequence(
    sequence_id: uuid.UUID,
    payload: TaskSequenceUpdate,
    db: Session = Depends(get_db),
) -> TaskSequenceRead:
    repo = TaskSequenceRepository(db)
    record = repo.get_by_id(sequence_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task sequence '{sequence_id}' not found.",
        )
    updates = payload.model_dump(exclude_unset=True)
    updated = repo.update(record, updates)
    return TaskSequenceRead.model_validate(updated)


@router.delete(
    "/{sequence_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Task Sequence",
)
def delete_task_sequence(
    sequence_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> Response:
    repo = TaskSequenceRepository(db)
    record = repo.get_by_id(sequence_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task sequence '{sequence_id}' not found.",
        )
    repo.delete(record)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{sequence_id}/members",
    response_model=list[SequenceMemberTaskRead],
    status_code=status.HTTP_200_OK,
    summary="Set Ordered Formal Tasks for a Sequence",
)
def replace_sequence_members(
    sequence_id: uuid.UUID,
    payload: SequenceMembersReplaceRequest,
    db: Session = Depends(get_db),
) -> list[SequenceMemberTaskRead]:
    repo = TaskSequenceRepository(db)
    seq = repo.get_by_id(sequence_id)
    if seq is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task sequence '{sequence_id}' not found.",
        )
    if len(set(payload.task_ids)) != len(payload.task_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate task IDs are not allowed inside a single sequence.",
        )

    tasks_ordered: list[SequentialTask] = []
    for tid in payload.task_ids:
        t = db.get(SequentialTask, tid)
        if t is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"SequentialTask '{tid}' not found.",
            )
        tasks_ordered.append(t)

    db.execute(delete(TaskSequenceMember).where(TaskSequenceMember.sequence_id == seq.id))
    for pos, task in enumerate(tasks_ordered):
        db.add(TaskSequenceMember(sequence_id=seq.id, task_id=task.id, position=pos))

    if payload.scenario is not None:
        seq.scenario = payload.scenario.strip().lower()
    if payload.random_seed is not None:
        seq.random_seed = payload.random_seed
    if payload.bump_version:
        seq.sequence_version = int(seq.sequence_version or 1) + 1
    # Any membership mutation invalidates prior validation until re-validated!
    seq.validation_status = "unvalidated"
    seq.validation_report = {}
    seq.tasks = [
        {"name": t.name, "description": t.description, "metadata": {"task_key": t.task_key, "task_id": str(t.id)}}
        for t in tasks_ordered
    ]
    db.add(seq)
    db.commit()
    return get_sequence_tasks(sequence_id, db=db)


@router.get(
    "/{sequence_id}/tasks",
    response_model=list[SequenceMemberTaskRead],
    status_code=status.HTTP_200_OK,
    summary="Retrieve Ordered Formal Tasks with Dataset Provenance",
)
def get_sequence_tasks(
    sequence_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> list[SequenceMemberTaskRead]:
    repo = TaskSequenceRepository(db)
    if repo.get_by_id(sequence_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task sequence '{sequence_id}' not found.",
        )

    members = list(
        db.execute(
            select(TaskSequenceMember)
            .where(TaskSequenceMember.sequence_id == sequence_id)
            .order_by(TaskSequenceMember.position.asc())
        )
        .scalars()
        .all()
    )
    out: list[SequenceMemberTaskRead] = []
    for m in members:
        task = db.get(SequentialTask, m.task_id)
        if task is None:
            continue
        ds = db.get(Dataset, task.dataset_id)
        dv = db.get(DatasetVersion, task.dataset_version_id)
        out.append(
            SequenceMemberTaskRead(
                position=m.position,
                task=SequentialTaskRead.model_validate(task),
                dataset_name=ds.name if ds else None,
                dataset_version_number=dv.version_number if dv else None,
                dataset_file_format=dv.file_format if dv else None,
                dataset_checksum_sha256=dv.checksum_sha256 if dv else None,
            )
        )
    return out


@router.post(
    "/{sequence_id}/validate",
    status_code=status.HTTP_200_OK,
    summary="Validate Task Sequence & Persist Validation Report",
)
def validate_task_sequence_endpoint(
    sequence_id: uuid.UUID,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    repo = TaskSequenceRepository(db)
    seq = repo.get_by_id(sequence_id)
    if seq is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task sequence '{sequence_id}' not found.",
        )
    report = validate_task_sequence_record(db=db, settings=settings, sequence=seq, load_data_checks=True)
    seq.validation_status = report["validation_status"]
    seq.validation_report = report
    db.add(seq)
    db.commit()
    return report


@router.get(
    "/{sequence_id}/validation-report",
    status_code=status.HTTP_200_OK,
    summary="Retrieve Latest Task Sequence Validation Report",
)
def get_sequence_validation_report(
    sequence_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    repo = TaskSequenceRepository(db)
    seq = repo.get_by_id(sequence_id)
    if seq is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task sequence '{sequence_id}' not found.",
        )
    return {
        "sequence_id": str(seq.id),
        "sequence_version": seq.sequence_version,
        "validation_status": seq.validation_status,
        "report": seq.validation_report or {},
    }
