"""Task Sequence repository encapsulating SQLAlchemy persistence queries."""

from typing import Any
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.task_sequence import TaskSequence


class TaskSequenceRepository:
    """Repository for CRUD operations on TaskSequence records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, payload: dict[str, Any]) -> TaskSequence:
        sequence = TaskSequence(**payload)
        self.db.add(sequence)
        self.db.commit()
        self.db.refresh(sequence)
        return sequence

    def get_by_id(self, sequence_id: uuid.UUID) -> TaskSequence | None:
        stmt = select(TaskSequence).where(TaskSequence.id == sequence_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def list_paginated(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[TaskSequence], int]:
        stmt = (
            select(TaskSequence)
            .order_by(TaskSequence.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        count_stmt = select(func.count()).select_from(TaskSequence)
        items = list(self.db.execute(stmt).scalars().all())
        total = int(self.db.execute(count_stmt).scalar_one())
        return items, total

    def update(
        self,
        sequence: TaskSequence,
        updates: dict[str, Any],
    ) -> TaskSequence:
        for field, value in updates.items():
            setattr(sequence, field, value)
        self.db.add(sequence)
        self.db.commit()
        self.db.refresh(sequence)
        return sequence

    def delete(self, sequence: TaskSequence) -> None:
        self.db.delete(sequence)
        self.db.commit()
