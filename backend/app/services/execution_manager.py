"""Bounded local execution manager with cooperative cancellation and restart recovery."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import threading
import uuid

from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.core.logging import get_logger
from app.models.experiment_run import RunStatus
from app.repositories.experiment_run_repository import ExperimentRunRepository
from app.services.execution_adapter import (
    EXECUTOR_REGISTRY,
    ExecutionCancelledError,
    ExecutionContext,
    ExecutionReporter,
)
from app.services.run_artifacts import (
    RunDirectories,
    append_run_log_line,
    ensure_run_directories,
    write_json_artifact,
)
from app.services.run_lifecycle import (
    TERMINAL_RUN_STATUSES,
    ensure_valid_transition,
)


logger = get_logger("neverforget.orchestrator")


class ConcurrencyLimitError(Exception):
    """Raised when MAX_CONCURRENT_RUNS would be exceeded."""


class DuplicateActiveRunError(Exception):
    """Raised when an experiment already has an active run in flight."""


class _DatabaseReporter(ExecutionReporter):
    def __init__(
        self,
        *,
        session_factory: sessionmaker[Session],
        run_id: uuid.UUID,
        dirs: RunDirectories,
    ) -> None:
        self._session_factory = session_factory
        self._run_id = run_id
        self._dirs = dirs
        self._lock = threading.Lock()

    def report_progress(
        self,
        *,
        progress: float,
        stage: str,
        description: str,
    ) -> None:
        bounded = max(0.0, min(100.0, float(progress)))
        now = datetime.now(timezone.utc)
        with self._lock:
            with self._session_factory() as db:
                repo = ExperimentRunRepository(db)
                run = repo.get_by_id(self._run_id)
                if run is None:
                    return
                repo.update(
                    run,
                    {
                        "progress": bounded,
                        "current_stage": stage,
                        "stage_description": description,
                        "progress_updated_at": now,
                    },
                )

    def log(self, level: str, message: str, source: str = "executor") -> None:
        safe_level = level if level in ("INFO", "WARNING", "ERROR") else "INFO"
        safe_source = source if source in ("system", "executor") else "executor"
        with self._lock:
            append_run_log_line(
                logs_dir=self._dirs.logs_dir,
                level=safe_level,
                source=safe_source,
                message=message,
            )
            with self._session_factory() as db:
                repo = ExperimentRunRepository(db)
                repo.add_log(
                    run_id=self._run_id,
                    level=safe_level,
                    source=safe_source,
                    message=message,
                )


class LocalExecutionManager:
    """Thread-bounded single-process local experiment execution manager."""

    def __init__(self, max_workers: int = 2) -> None:
        self._max_workers = max(1, max_workers)
        self._pool: ThreadPoolExecutor | None = None
        self._lock = threading.Lock()
        self._transition_lock = threading.Lock()
        self._active_cancels: dict[uuid.UUID, threading.Event] = {}

    def _get_pool(self) -> ThreadPoolExecutor:
        if self._pool is None:
            self._pool = ThreadPoolExecutor(
                max_workers=self._max_workers,
                thread_name_prefix="nf-run-worker",
            )
        return self._pool

    def active_count(self) -> int:
        with self._lock:
            return len(self._active_cancels)

    def is_run_active(self, run_id: uuid.UUID) -> bool:
        with self._lock:
            return run_id in self._active_cancels

    def submit_run(
        self,
        *,
        run_id: uuid.UUID,
        experiment_id: uuid.UUID,
        run_number: int,
        executor_type: str,
        configuration_snapshot: dict[str, object],
        reproducibility_snapshot: dict[str, object],
        session_factory: sessionmaker[Session],
        settings: Settings,
        simulate_failure: bool = False,
    ) -> None:
        with self._lock:
            if run_id in self._active_cancels:
                raise DuplicateActiveRunError(f"Run '{run_id}' is already active.")
            if len(self._active_cancels) >= settings.MAX_CONCURRENT_RUNS:
                raise ConcurrencyLimitError(
                    f"Maximum concurrent local runs ({settings.MAX_CONCURRENT_RUNS}) reached."
                )
            cancel_event = threading.Event()
            self._active_cancels[run_id] = cancel_event

        context = ExecutionContext(
            run_id=run_id,
            experiment_id=experiment_id,
            run_number=run_number,
            executor_type=executor_type,
            configuration_snapshot=configuration_snapshot,
            step_delay_seconds=max(0.0, settings.ORCHESTRATION_TEST_STEP_DELAY_MS / 1000.0),
            simulate_failure=simulate_failure,
        )

        pool = self._get_pool()
        pool.submit(
            self._worker_entry,
            context,
            reproducibility_snapshot,
            session_factory,
            settings,
            cancel_event,
        )

    def request_cancel(self, run_id: uuid.UUID) -> bool:
        """Signal cooperative cancellation to an active worker if tracked in memory."""
        with self._lock:
            event = self._active_cancels.get(run_id)
            if event is None:
                return False
            event.set()
            return True

    def _transition(
        self,
        repo: ExperimentRunRepository,
        run_id: uuid.UUID,
        target: RunStatus,
        extra: dict[str, object] | None = None,
    ) -> None:
        run = repo.get_by_id(run_id)
        if run is None:
            return
        current = RunStatus(run.status)
        if current in TERMINAL_RUN_STATUSES:
            return
        ensure_valid_transition(current, target)
        updates: dict[str, object] = {"status": target.value}
        if extra:
            updates.update(extra)
        repo.update(run, updates)

    def _worker_entry(
        self,
        context: ExecutionContext,
        reproducibility_snapshot: dict[str, object],
        session_factory: sessionmaker[Session],
        settings: Settings,
        cancel_event: threading.Event,
    ) -> None:
        try:
            dirs = ensure_run_directories(
                settings=settings,
                experiment_id=context.experiment_id,
                run_id=context.run_id,
            )
            reporter = _DatabaseReporter(
                session_factory=session_factory,
                run_id=context.run_id,
                dirs=dirs,
            )

            with session_factory() as db:
                repo = ExperimentRunRepository(db)
                self._transition(
                    repo,
                    context.run_id,
                    RunStatus.VALIDATING,
                    {
                        "current_stage": "validating",
                        "stage_description": "Verifying configuration and integrity snapshot",
                        "progress_updated_at": datetime.now(timezone.utc),
                    },
                )
            reporter.log("INFO", "Transitioned to validating.", source="system")

            if cancel_event.is_set():
                raise ExecutionCancelledError("Cancelled during validation.")

            with session_factory() as db:
                repo = ExperimentRunRepository(db)
                self._transition(
                    repo,
                    context.run_id,
                    RunStatus.PREPARING,
                    {
                        "current_stage": "preparing",
                        "stage_description": "Preparing run directories and manifest artifact",
                        "progress_updated_at": datetime.now(timezone.utc),
                    },
                )
                manifest = write_json_artifact(
                    dirs=dirs,
                    settings=settings,
                    filename="reproducibility_manifest.json",
                    artifact_type="manifest",
                    payload=reproducibility_snapshot,
                )
                repo.add_artifact(
                    {
                        "run_id": context.run_id,
                        "name": manifest.name,
                        "artifact_type": manifest.artifact_type,
                        "relative_path": manifest.relative_path,
                        "size_bytes": manifest.size_bytes,
                        "checksum_sha256": manifest.checksum_sha256,
                    }
                )
            reporter.log("INFO", "Registered reproducibility_manifest.json artifact.", source="system")

            if cancel_event.is_set():
                raise ExecutionCancelledError("Cancelled during preparation.")

            now_started = datetime.now(timezone.utc)
            with session_factory() as db:
                repo = ExperimentRunRepository(db)
                self._transition(
                    repo,
                    context.run_id,
                    RunStatus.RUNNING,
                    {
                        "started_at": now_started,
                        "current_stage": "running",
                        "stage_description": "Executor started",
                        "progress_updated_at": now_started,
                    },
                )

            if context.executor_type == "pytorch_trainer":
                from app.ml.runtime import PyTorchExecutionAdapter  # noqa: PLC0415

                adapter = PyTorchExecutionAdapter(
                    session_factory=session_factory,
                    settings=settings,
                )
                result_summary = adapter.execute(context, reporter, cancel_event)
            elif context.executor_type == "sequential_cl":
                from app.research.evaluation.sequential_runner import (  # noqa: PLC0415
                    SequentialBaselineExecutionAdapter,
                )

                adapter = SequentialBaselineExecutionAdapter(
                    session_factory=session_factory,
                    settings=settings,
                )
                result_summary = adapter.execute(context, reporter, cancel_event)
            else:
                factory = EXECUTOR_REGISTRY.get(context.executor_type)
                if factory is None:
                    raise RuntimeError(f"Unknown executor type '{context.executor_type}'.")
                result_summary = factory().execute(context, reporter, cancel_event)

            # Write summary artifact (non-ML summary for test executor; PyTorch already writes metric_summary.json)
            summary_filename = (
                "execution_summary.json"
                if context.executor_type in {"pytorch_trainer", "sequential_cl"}
                else "orchestration_test_summary.json"
            )
            summary_artifact = write_json_artifact(
                dirs=dirs,
                settings=settings,
                filename=summary_filename,
                artifact_type="metadata",
                payload=result_summary,
            )
            now_done = datetime.now(timezone.utc)
            stage_desc = (
                "Sequential continual-learning baseline completed"
                if context.executor_type == "sequential_cl"
                else (
                    "PyTorch training completed"
                    if context.executor_type == "pytorch_trainer"
                    else "Orchestration test completed"
                )
            )
            with session_factory() as db:
                repo = ExperimentRunRepository(db)
                repo.add_artifact(
                    {
                        "run_id": context.run_id,
                        "name": summary_artifact.name,
                        "artifact_type": summary_artifact.artifact_type,
                        "relative_path": summary_artifact.relative_path,
                        "size_bytes": summary_artifact.size_bytes,
                        "checksum_sha256": summary_artifact.checksum_sha256,
                    }
                )
                self._transition(
                    repo,
                    context.run_id,
                    RunStatus.COMPLETED,
                    {
                        "finished_at": now_done,
                        "progress": 100.0,
                        "current_stage": "completed",
                        "stage_description": stage_desc,
                        "progress_updated_at": now_done,
                        "result_summary": result_summary,
                    },
                )
            reporter.log("INFO", "Run finished with status 'completed'.", source="system")
        except ExecutionCancelledError as exc:
            now_done = datetime.now(timezone.utc)
            logger.info("Run %s cancelled: %s", context.run_id, exc)
            with self._transition_lock:
                with session_factory() as db:
                    repo = ExperimentRunRepository(db)
                    run = repo.get_by_id(context.run_id)
                    if run and RunStatus(run.status) not in TERMINAL_RUN_STATUSES:
                        if RunStatus(run.status) != RunStatus.CANCELLING:
                            ensure_valid_transition(RunStatus(run.status), RunStatus.CANCELLING)
                            repo.update(run, {"status": RunStatus.CANCELLING.value})
                        ensure_valid_transition(RunStatus.CANCELLING, RunStatus.CANCELLED)
                        repo.update(
                            run,
                            {
                                "status": RunStatus.CANCELLED.value,
                                "finished_at": now_done,
                                "current_stage": "cancelled",
                                "stage_description": "Cancelled by request",
                                "progress_updated_at": now_done,
                                "error_message": str(exc),
                            },
                        )
                        repo.add_log(
                            run_id=context.run_id,
                            level="WARNING",
                            source="system",
                            message=f"Run cancelled: {exc}",
                        )
        except Exception as exc:
            now_done = datetime.now(timezone.utc)
            logger.exception("Run %s failed: %s", context.run_id, type(exc).__name__)
            with session_factory() as db:
                repo = ExperimentRunRepository(db)
                run = repo.get_by_id(context.run_id)
                if run and RunStatus(run.status) not in TERMINAL_RUN_STATUSES:
                    repo.update(
                        run,
                        {
                            "status": RunStatus.FAILED.value,
                            "finished_at": now_done,
                            "current_stage": "failed",
                            "stage_description": "Execution failed",
                            "progress_updated_at": now_done,
                            "error_message": str(exc)[:2000],
                        },
                    )
                    repo.add_log(
                        run_id=context.run_id,
                        level="ERROR",
                        source="system",
                        message=f"Run failed: {exc}",
                    )
        finally:
            with self._lock:
                self._active_cancels.pop(context.run_id, None)

    def recover_interrupted_runs(self, session_factory: sessionmaker[Session]) -> int:
        """
        Mark any runs left in an active state after an unexpected server restart
        as 'failed'. Never pretends they succeeded and never auto-relaunches them.
        """
        recovered = 0
        try:
            with session_factory() as db:
                repo = ExperimentRunRepository(db)
                active_runs = repo.list_active_runs()
                now = datetime.now(timezone.utc)
                for run in active_runs:
                    if run.id in self._active_cancels:
                        continue
                    msg = (
                        "Run was interrupted by a backend server restart before completion. "
                        "Automatic relaunch is disabled."
                    )
                    repo.update(
                        run,
                        {
                            "status": RunStatus.FAILED.value,
                            "finished_at": now,
                            "current_stage": "interrupted",
                            "stage_description": "Interrupted by server restart",
                            "progress_updated_at": now,
                            "error_message": msg,
                        },
                    )
                    repo.add_log(
                        run_id=run.id,
                        level="ERROR",
                        source="system",
                        message=msg,
                    )
                    recovered += 1
        except Exception as exc:
            logger.warning(
                "Restart recovery check skipped (database may not be reachable yet): %s",
                type(exc).__name__,
            )
        return recovered

    def shutdown(self) -> None:
        with self._lock:
            for event in self._active_cancels.values():
                event.set()
        if self._pool is not None:
            self._pool.shutdown(wait=False, cancel_futures=True)
            self._pool = None


execution_manager = LocalExecutionManager()
