"""Research Record repository encapsulating SQLAlchemy persistence queries."""

from typing import Any
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.research_record import ResearchRecord


class ResearchRecordRepository:
    """Repository for CRUD operations on ResearchRecord entries."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, payload: dict[str, Any]) -> ResearchRecord:
        record = ResearchRecord(**payload)
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def get_by_id(self, record_id: uuid.UUID) -> ResearchRecord | None:
        stmt = select(ResearchRecord).where(ResearchRecord.id == record_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def list_paginated(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        record_type: str | None = None,
        experiment_id: uuid.UUID | None = None,
    ) -> tuple[list[ResearchRecord], int]:
        stmt = select(ResearchRecord)
        count_stmt = select(func.count()).select_from(ResearchRecord)

        if record_type:
            stmt = stmt.where(ResearchRecord.record_type == record_type)
            count_stmt = count_stmt.where(ResearchRecord.record_type == record_type)
        if experiment_id is not None:
            stmt = stmt.where(ResearchRecord.experiment_id == experiment_id)
            count_stmt = count_stmt.where(
                ResearchRecord.experiment_id == experiment_id
            )

        stmt = (
            stmt.order_by(ResearchRecord.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        items = list(self.db.execute(stmt).scalars().all())
        total = int(self.db.execute(count_stmt).scalar_one())
        return items, total

    def update(
        self,
        record: ResearchRecord,
        updates: dict[str, Any],
    ) -> ResearchRecord:
        for field, value in updates.items():
            setattr(record, field, value)
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def delete(self, record: ResearchRecord) -> None:
        self.db.delete(record)
        self.db.commit()
