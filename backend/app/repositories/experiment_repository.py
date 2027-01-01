"""Experiment repository encapsulating SQLAlchemy persistence queries."""

from typing import Any
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.experiment import Experiment


class ExperimentRepository:
    """Repository for CRUD operations on Experiment records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, payload: dict[str, Any]) -> Experiment:
        experiment = Experiment(**payload)
        self.db.add(experiment)
        self.db.commit()
        self.db.refresh(experiment)
        return experiment

    def get_by_id(self, experiment_id: uuid.UUID) -> Experiment | None:
        stmt = select(Experiment).where(Experiment.id == experiment_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def list_paginated(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        status: str | None = None,
        method: str | None = None,
    ) -> tuple[list[Experiment], int]:
        stmt = select(Experiment)
        count_stmt = select(func.count()).select_from(Experiment)

        if status:
            stmt = stmt.where(Experiment.status == status)
            count_stmt = count_stmt.where(Experiment.status == status)
        if method:
            stmt = stmt.where(Experiment.method == method)
            count_stmt = count_stmt.where(Experiment.method == method)

        stmt = stmt.order_by(Experiment.created_at.desc()).limit(limit).offset(offset)
        items = list(self.db.execute(stmt).scalars().all())
        total = int(self.db.execute(count_stmt).scalar_one())
        return items, total

    def update(self, experiment: Experiment, updates: dict[str, Any]) -> Experiment:
        for field, value in updates.items():
            setattr(experiment, field, value)
        self.db.add(experiment)
        self.db.commit()
        self.db.refresh(experiment)
        return experiment

    def delete(self, experiment: Experiment) -> None:
        self.db.delete(experiment)
        self.db.commit()
