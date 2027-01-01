"""Repository encapsulating SQLAlchemy queries for Dataset and DatasetVersion."""

from typing import Any
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.dataset import Dataset, DatasetVersion
from app.models.experiment import Experiment
from app.models.sequential_task import SequentialTask
from app.models.task_sequence import TaskSequence


class DatasetRepository:
    """Repository for persistent Dataset registry and DatasetVersion records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create_dataset_with_version(
        self,
        *,
        dataset_data: dict[str, Any],
        version_data: dict[str, Any],
    ) -> tuple[Dataset, DatasetVersion]:
        dataset = Dataset(**dataset_data)
        self.db.add(dataset)
        self.db.flush()

        version = DatasetVersion(dataset_id=dataset.id, **version_data)
        self.db.add(version)
        self.db.commit()
        self.db.refresh(dataset)
        self.db.refresh(version)
        return dataset, version

    def add_version(
        self,
        dataset: Dataset,
        version_data: dict[str, Any],
    ) -> DatasetVersion:
        next_version = dataset.current_version + 1
        version = DatasetVersion(
            dataset_id=dataset.id,
            version_number=next_version,
            **version_data,
        )
        dataset.current_version = next_version
        self.db.add(version)
        self.db.add(dataset)
        self.db.commit()
        self.db.refresh(dataset)
        self.db.refresh(version)
        return version

    def get_by_id(self, dataset_id: uuid.UUID) -> Dataset | None:
        stmt = (
            select(Dataset)
            .options(selectinload(Dataset.versions))
            .where(Dataset.id == dataset_id)
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def get_version(
        self,
        dataset_id: uuid.UUID,
        version_id: uuid.UUID,
    ) -> DatasetVersion | None:
        stmt = select(DatasetVersion).where(
            DatasetVersion.dataset_id == dataset_id,
            DatasetVersion.id == version_id,
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def list_versions(self, dataset_id: uuid.UUID) -> list[DatasetVersion]:
        stmt = (
            select(DatasetVersion)
            .where(DatasetVersion.dataset_id == dataset_id)
            .order_by(DatasetVersion.version_number.desc())
        )
        return list(self.db.execute(stmt).scalars().all())

    def list_paginated(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        dataset_type: str | None = None,
        validation_status: str | None = None,
    ) -> tuple[list[Dataset], int]:
        stmt = select(Dataset).options(selectinload(Dataset.versions))
        count_stmt = select(func.count()).select_from(Dataset)

        if dataset_type:
            stmt = stmt.where(Dataset.dataset_type == dataset_type)
            count_stmt = count_stmt.where(Dataset.dataset_type == dataset_type)
        if validation_status:
            subq = (
                select(DatasetVersion.dataset_id)
                .where(DatasetVersion.validation_status == validation_status)
                .subquery()
            )
            stmt = stmt.where(Dataset.id.in_(select(subq.c.dataset_id)))
            count_stmt = count_stmt.where(Dataset.id.in_(select(subq.c.dataset_id)))

        stmt = stmt.order_by(Dataset.created_at.desc()).limit(limit).offset(offset)
        items = list(self.db.execute(stmt).scalars().unique().all())
        total = int(self.db.execute(count_stmt).scalar_one())
        return items, total

    def update(self, dataset: Dataset, updates: dict[str, Any]) -> Dataset:
        for field, value in updates.items():
            setattr(dataset, field, value)
        self.db.add(dataset)
        self.db.commit()
        self.db.refresh(dataset)
        return dataset

    def find_references(self, dataset_id: uuid.UUID) -> list[str]:
        """Inspect Experiments, TaskSequences, and SequentialTasks for references to this dataset ID."""
        needle = str(dataset_id)
        refs: list[str] = []

        experiments = self.db.execute(select(Experiment)).scalars().all()
        for exp in experiments:
            dataset_cfg = (exp.configuration or {}).get("dataset")
            if isinstance(dataset_cfg, dict) and str(dataset_cfg.get("id")) == needle:
                refs.append(f"experiment:{exp.name}")

        sequences = self.db.execute(select(TaskSequence)).scalars().all()
        for seq in sequences:
            dataset_cfg = (seq.configuration or {}).get("dataset")
            if isinstance(dataset_cfg, dict) and str(dataset_cfg.get("id")) == needle:
                refs.append(f"task_sequence:{seq.name}")

        tasks = (
            self.db.execute(select(SequentialTask).where(SequentialTask.dataset_id == dataset_id))
            .scalars()
            .all()
        )
        for task in tasks:
            refs.append(f"sequential_task:{task.task_key}")

        return refs

    def delete(self, dataset: Dataset) -> list[str]:
        """Delete dataset and cascade version rows; returns managed relative storage paths for cleanup."""
        paths = [v.storage_path for v in dataset.versions]
        self.db.delete(dataset)
        self.db.commit()
        return paths
