"""Repository encapsulating SQLAlchemy queries for ExperimentRun, logs, and artifacts."""

from typing import Any
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.experiment_run import ExperimentRun, RunArtifact, RunLogEntry, RunStatus


ACTIVE_STATUS_VALUES: tuple[str, ...] = (
    RunStatus.QUEUED.value,
    RunStatus.VALIDATING.value,
    RunStatus.PREPARING.value,
    RunStatus.RUNNING.value,
    RunStatus.CANCELLING.value,
)


class ExperimentRunRepository:
    """Repository managing immutable historical experiment runs, logs, and artifacts."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def next_run_number(self, experiment_id: uuid.UUID) -> int:
        stmt = select(func.max(ExperimentRun.run_number)).where(
            ExperimentRun.experiment_id == experiment_id
        )
        current_max = self.db.execute(stmt).scalar_one_or_none()
        return int(current_max or 0) + 1

    def create(self, payload: dict[str, Any]) -> ExperimentRun:
        run = ExperimentRun(**payload)
        self.db.add(run)
        self.db.commit()
        self.db.refresh(run)
        return run

    def get_by_id(self, run_id: uuid.UUID) -> ExperimentRun | None:
        stmt = select(ExperimentRun).where(ExperimentRun.id == run_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def list_for_experiment(
        self,
        experiment_id: uuid.UUID,
        *,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ExperimentRun], int]:
        stmt = (
            select(ExperimentRun)
            .where(ExperimentRun.experiment_id == experiment_id)
            .order_by(ExperimentRun.run_number.desc())
            .limit(limit)
            .offset(offset)
        )
        count_stmt = (
            select(func.count())
            .select_from(ExperimentRun)
            .where(ExperimentRun.experiment_id == experiment_id)
        )
        items = list(self.db.execute(stmt).scalars().all())
        total = int(self.db.execute(count_stmt).scalar_one())
        return items, total

    def count_for_experiment(self, experiment_id: uuid.UUID) -> int:
        stmt = (
            select(func.count())
            .select_from(ExperimentRun)
            .where(ExperimentRun.experiment_id == experiment_id)
        )
        return int(self.db.execute(stmt).scalar_one())

    def count_active(self) -> int:
        stmt = (
            select(func.count())
            .select_from(ExperimentRun)
            .where(ExperimentRun.status.in_(ACTIVE_STATUS_VALUES))
        )
        return int(self.db.execute(stmt).scalar_one())

    def list_active_runs(self) -> list[ExperimentRun]:
        stmt = select(ExperimentRun).where(
            ExperimentRun.status.in_(ACTIVE_STATUS_VALUES)
        )
        return list(self.db.execute(stmt).scalars().all())

    def has_active_run_for_experiment(self, experiment_id: uuid.UUID) -> bool:
        stmt = (
            select(func.count())
            .select_from(ExperimentRun)
            .where(
                ExperimentRun.experiment_id == experiment_id,
                ExperimentRun.status.in_(ACTIVE_STATUS_VALUES),
            )
        )
        return int(self.db.execute(stmt).scalar_one()) > 0

    def update(self, run: ExperimentRun, updates: dict[str, Any]) -> ExperimentRun:
        for field, value in updates.items():
            setattr(run, field, value)
        self.db.add(run)
        self.db.commit()
        self.db.refresh(run)
        return run

    def add_log(
        self,
        *,
        run_id: uuid.UUID,
        level: str,
        source: str,
        message: str,
    ) -> RunLogEntry:
        entry = RunLogEntry(
            run_id=run_id,
            level=level,
            source=source,
            message=message[:4000],
        )
        self.db.add(entry)
        self.db.commit()
        self.db.refresh(entry)
        return entry

    def list_logs(
        self,
        run_id: uuid.UUID,
        *,
        limit: int = 100,
        offset: int = 0,
    ) -> tuple[list[RunLogEntry], int]:
        stmt = (
            select(RunLogEntry)
            .where(RunLogEntry.run_id == run_id)
            .order_by(RunLogEntry.id.asc())
            .limit(limit)
            .offset(offset)
        )
        count_stmt = (
            select(func.count())
            .select_from(RunLogEntry)
            .where(RunLogEntry.run_id == run_id)
        )
        items = list(self.db.execute(stmt).scalars().all())
        total = int(self.db.execute(count_stmt).scalar_one())
        return items, total

    def add_artifact(self, payload: dict[str, Any]) -> RunArtifact:
        artifact = RunArtifact(**payload)
        self.db.add(artifact)
        self.db.commit()
        self.db.refresh(artifact)
        return artifact

    def list_artifacts(self, run_id: uuid.UUID) -> list[RunArtifact]:
        stmt = (
            select(RunArtifact)
            .where(RunArtifact.run_id == run_id)
            .order_by(RunArtifact.created_at.asc())
        )
        return list(self.db.execute(stmt).scalars().all())
