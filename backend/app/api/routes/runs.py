"""Experiment orchestration API endpoints (/api/v1/experiments/{id}/runs & /api/v1/runs/{id})."""

from datetime import datetime, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.db.session import get_db, get_session_factory
from app.models.experiment_run import RunStatus
from app.repositories.experiment_repository import ExperimentRepository
from app.repositories.experiment_run_repository import ExperimentRunRepository
from app.schemas.common import PaginatedResponse
from app.schemas.experiment_run import (
    ExperimentRunRead,
    RunArtifactRead,
    RunCreateRequest,
    RunLogEntryRead,
    RunProgressResponse,
    RunReproducibilityResponse,
)
from app.services.execution_manager import (
    ConcurrencyLimitError,
    DuplicateActiveRunError,
    LocalExecutionManager,
    execution_manager,
)
from app.services.run_lifecycle import (
    TERMINAL_RUN_STATUSES,
    ensure_valid_transition,
)
from app.services.run_validator import RunValidationError, validate_and_snapshot_run


router = APIRouter(tags=["Experiment Orchestration"])


def get_execution_manager() -> LocalExecutionManager:
    return execution_manager


@router.post(
    "/experiments/{experiment_id}/runs",
    response_model=ExperimentRunRead,
    status_code=status.HTTP_201_CREATED,
    summary="Submit Experiment Run (Test Lifecycle Executor)",
)
def submit_experiment_run(
    experiment_id: uuid.UUID,
    payload: RunCreateRequest,
    db: Session = Depends(get_db),
    session_factory: sessionmaker[Session] = Depends(get_session_factory),
    settings: Settings = Depends(get_settings),
    manager: LocalExecutionManager = Depends(get_execution_manager),
) -> ExperimentRunRead:
    exp_repo = ExperimentRepository(db)
    experiment = exp_repo.get_by_id(experiment_id)
    if experiment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experiment '{experiment_id}' not found.",
        )

    run_repo = ExperimentRunRepository(db)
    if run_repo.has_active_run_for_experiment(experiment_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Experiment '{experiment.name}' already has an active run in progress.",
        )

    if manager.active_count() >= settings.MAX_CONCURRENT_RUNS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Maximum concurrent local runs ({settings.MAX_CONCURRENT_RUNS}) reached.",
        )

    try:
        training_cfg_dict = (
            payload.training_config.model_dump(mode="json")
            if payload.training_config is not None
            else None
        )
        seq_cfg_dict = (
            payload.sequential_config.model_dump(mode="json")
            if payload.sequential_config is not None
            else None
        )
        bundle = validate_and_snapshot_run(
            db=db,
            experiment=experiment,
            execution_mode=payload.execution_mode,
            executor_type=payload.executor_type,
            random_seed_override=payload.random_seed,
            settings=settings,
            training_config=training_cfg_dict,
            sequential_config=seq_cfg_dict,
        )
    except RunValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    run_number = run_repo.next_run_number(experiment.id)
    run = run_repo.create(
        {
            "experiment_id": experiment.id,
            "run_number": run_number,
            "status": RunStatus.QUEUED.value,
            "execution_mode": payload.execution_mode,
            "executor_type": payload.executor_type,
            "progress": 0.0,
            "current_stage": "queued",
            "stage_description": "Queued for local orchestration execution",
            "progress_updated_at": datetime.now(timezone.utc),
            "configuration_snapshot": bundle.configuration_snapshot,
            "environment_snapshot": bundle.environment_snapshot,
            "reproducibility_snapshot": bundle.reproducibility_snapshot,
            "random_seed": bundle.random_seed,
            "result_summary": {},
        }
    )
    run_repo.add_log(
        run_id=run.id,
        level="INFO",
        source="system",
        message=(
            f"Run #{run_number} queued (execution_mode={payload.execution_mode}, "
            f"executor_type={payload.executor_type})."
        ),
    )

    try:
        manager.submit_run(
            run_id=run.id,
            experiment_id=experiment.id,
            run_number=run.run_number,
            executor_type=payload.executor_type,
            configuration_snapshot=bundle.configuration_snapshot,
            reproducibility_snapshot=bundle.reproducibility_snapshot,
            session_factory=session_factory,
            settings=settings,
            simulate_failure=payload.simulate_failure,
        )
    except ConcurrencyLimitError as exc:
        run_repo.update(
            run,
            {
                "status": RunStatus.FAILED.value,
                "finished_at": datetime.now(timezone.utc),
                "error_message": str(exc),
            },
        )
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except DuplicateActiveRunError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc

    return ExperimentRunRead.model_validate(run)


@router.get(
    "/experiments/{experiment_id}/runs",
    response_model=PaginatedResponse[ExperimentRunRead],
    status_code=status.HTTP_200_OK,
    summary="List Historical Runs for Experiment",
)
def list_experiment_runs(
    experiment_id: uuid.UUID,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ExperimentRunRead]:
    exp_repo = ExperimentRepository(db)
    if exp_repo.get_by_id(experiment_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experiment '{experiment_id}' not found.",
        )
    run_repo = ExperimentRunRepository(db)
    items, total = run_repo.list_for_experiment(experiment_id, limit=limit, offset=offset)
    return PaginatedResponse(
        items=[ExperimentRunRead.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/runs/{run_id}",
    response_model=ExperimentRunRead,
    status_code=status.HTTP_200_OK,
    summary="Get Experiment Run Details",
)
def get_run(
    run_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> ExperimentRunRead:
    run_repo = ExperimentRunRepository(db)
    run = run_repo.get_by_id(run_id)
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Run '{run_id}' not found.",
        )
    return ExperimentRunRead.model_validate(run)


@router.post(
    "/runs/{run_id}/cancel",
    response_model=ExperimentRunRead,
    status_code=status.HTTP_200_OK,
    summary="Request Graceful Run Cancellation",
)
def cancel_run(
    run_id: uuid.UUID,
    db: Session = Depends(get_db),
    manager: LocalExecutionManager = Depends(get_execution_manager),
) -> ExperimentRunRead:
    run_repo = ExperimentRunRepository(db)
    run = run_repo.get_by_id(run_id)
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Run '{run_id}' not found.",
        )

    current = RunStatus(run.status)
    if current in TERMINAL_RUN_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Run is already in terminal state '{current.value}' and cannot be cancelled.",
        )

    signalled = manager.request_cancel(run_id)
    with manager._transition_lock:
        db.expire(run)
        run = run_repo.get_by_id(run_id)
        if run is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Run '{run_id}' not found.",
            )
        current = RunStatus(run.status)
        if current not in TERMINAL_RUN_STATUSES:
            if current != RunStatus.CANCELLING:
                ensure_valid_transition(current, RunStatus.CANCELLING)
                run = run_repo.update(
                    run,
                    {
                        "status": RunStatus.CANCELLING.value,
                        "current_stage": "cancelling",
                        "stage_description": "Cancellation requested",
                        "progress_updated_at": datetime.now(timezone.utc),
                    },
                )
                run_repo.add_log(
                    run_id=run.id,
                    level="WARNING",
                    source="system",
                    message="Cancellation requested via API.",
                )

            # If the worker is no longer tracked locally (e.g., lost handle), finalize honestly.
            if not signalled:
                now = datetime.now(timezone.utc)
                run = run_repo.update(
                    run,
                    {
                        "status": RunStatus.CANCELLED.value,
                        "finished_at": now,
                        "current_stage": "cancelled",
                        "stage_description": "Cancelled (no active local worker handle)",
                        "progress_updated_at": now,
                    },
                )

    return ExperimentRunRead.model_validate(run)


@router.get(
    "/runs/{run_id}/progress",
    response_model=RunProgressResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Run Progress",
)
def get_run_progress(
    run_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> RunProgressResponse:
    run_repo = ExperimentRunRepository(db)
    run = run_repo.get_by_id(run_id)
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Run '{run_id}' not found.",
        )
    return RunProgressResponse(
        run_id=run.id,
        status=RunStatus(run.status),
        progress=run.progress,
        current_stage=run.current_stage,
        stage_description=run.stage_description,
        progress_updated_at=run.progress_updated_at,
        error_message=run.error_message,
    )


@router.get(
    "/runs/{run_id}/logs",
    response_model=PaginatedResponse[RunLogEntryRead],
    status_code=status.HTTP_200_OK,
    summary="List Bounded Run Logs",
)
def get_run_logs(
    run_id: uuid.UUID,
    limit: int = Query(default=100, ge=1),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[RunLogEntryRead]:
    run_repo = ExperimentRunRepository(db)
    if run_repo.get_by_id(run_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Run '{run_id}' not found.",
        )
    bounded_limit = min(limit, settings.MAX_LOG_LINES_PER_REQUEST)
    items, total = run_repo.list_logs(run_id, limit=bounded_limit, offset=offset)
    return PaginatedResponse(
        items=[RunLogEntryRead.model_validate(item) for item in items],
        total=total,
        limit=bounded_limit,
        offset=offset,
    )


@router.get(
    "/runs/{run_id}/artifacts",
    response_model=list[RunArtifactRead],
    status_code=status.HTTP_200_OK,
    summary="List Registered Run Artifacts",
)
def get_run_artifacts(
    run_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> list[RunArtifactRead]:
    run_repo = ExperimentRunRepository(db)
    if run_repo.get_by_id(run_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Run '{run_id}' not found.",
        )
    artifacts = run_repo.list_artifacts(run_id)
    return [RunArtifactRead.model_validate(a) for a in artifacts]


@router.get(
    "/runs/{run_id}/reproducibility",
    response_model=RunReproducibilityResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Run Reproducibility Snapshot",
)
def get_run_reproducibility(
    run_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> RunReproducibilityResponse:
    run_repo = ExperimentRunRepository(db)
    run = run_repo.get_by_id(run_id)
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Run '{run_id}' not found.",
        )
    return RunReproducibilityResponse(
        run_id=run.id,
        experiment_id=run.experiment_id,
        run_number=run.run_number,
        reproducibility_snapshot=run.reproducibility_snapshot or {},
    )


@router.get(
    "/runs/{run_id}/evaluation",
    status_code=status.HTTP_200_OK,
    summary="Get Persisted Sequential Continual-Learning Evaluation Matrix",
)
def get_run_evaluation(
    run_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    from sqlalchemy import select  # noqa: PLC0415
    from app.models.research_evaluation import ResearchEvaluation  # noqa: PLC0415

    run = ExperimentRunRepository(db).get_by_id(run_id)
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Run '{run_id}' not found.",
        )
    ev = db.execute(
        select(ResearchEvaluation).where(ResearchEvaluation.run_id == run_id)
    ).scalar_one_or_none()
    if ev is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No sequential evaluation record exists for run '{run_id}'.",
        )
    return {
        "id": str(ev.id),
        "run_id": str(ev.run_id),
        "protocol_id": ev.protocol_id,
        "protocol_version": ev.protocol_version,
        "algorithm_id": ev.algorithm_id,
        "scenario": ev.scenario,
        "memory_strategy_id": ev.memory_strategy_id,
        "evaluation_matrix": ev.evaluation_matrix,
        "stage_metrics": ev.stage_metrics,
        "learning_curve": ev.learning_curve,
        "protocol_snapshot": ev.protocol_snapshot,
    }
