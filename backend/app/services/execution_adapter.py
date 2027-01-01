"""Execution adapter interface & built-in safe TestLifecycleExecutor (Phase 2.5)."""

from abc import ABC, abstractmethod
from collections.abc import Callable
from dataclasses import dataclass
import threading
from typing import Any
import uuid


@dataclass(frozen=True)
class ExecutionContext:
    run_id: uuid.UUID
    experiment_id: uuid.UUID
    run_number: int
    executor_type: str
    configuration_snapshot: dict[str, Any]
    step_delay_seconds: float
    simulate_failure: bool = False


class ExecutionReporter(ABC):
    """Callback interface allowing executors to report lifecycle events safely."""

    @abstractmethod
    def report_progress(
        self,
        *,
        progress: float,
        stage: str,
        description: str,
    ) -> None: ...

    @abstractmethod
    def log(self, level: str, message: str, source: str = "executor") -> None: ...


class ExecutionCancelledError(Exception):
    """Raised internally when a running executor observes cooperative cancellation."""


class ExecutionAdapter(ABC):
    """Adapter contract so Phase 2.6 can plug in a real PyTorch runner cleanly."""

    @abstractmethod
    def execute(
        self,
        context: ExecutionContext,
        reporter: ExecutionReporter,
        cancel_event: threading.Event,
    ) -> dict[str, Any]: ...


class TestLifecycleExecutor(ExecutionAdapter):
    """
    Built-in SAFE orchestration test executor.
    Exercises lifecycle stages, progress reporting, logging, and cancellation.
    Performs NO PyTorch execution, NO model training, and returns NO fake ML metrics.
    """

    STAGES: tuple[tuple[str, str, float], ...] = (
        ("test_stage_1_init", "Orchestration test: initializing run context", 25.0),
        ("test_stage_2_verify", "Orchestration test: verifying configuration snapshot", 50.0),
        ("test_stage_3_lifecycle", "Orchestration test: stepping lifecycle heartbeat", 75.0),
        ("test_stage_4_finalize", "Orchestration test: finalizing metadata summary", 100.0),
    )

    def execute(
        self,
        context: ExecutionContext,
        reporter: ExecutionReporter,
        cancel_event: threading.Event,
    ) -> dict[str, Any]:
        reporter.log(
            "INFO",
            "Starting built-in test_lifecycle executor (NO ML training is performed).",
        )

        completed_stages = 0
        for idx, (stage_code, stage_desc, pct) in enumerate(self.STAGES, start=1):
            if cancel_event.is_set():
                raise ExecutionCancelledError("Cancellation requested before stage start.")

            reporter.report_progress(
                progress=pct - 12.5,
                stage=stage_code,
                description=stage_desc,
            )
            reporter.log("INFO", f"[{idx}/{len(self.STAGES)}] {stage_desc}")

            if context.step_delay_seconds > 0:
                if cancel_event.wait(timeout=context.step_delay_seconds):
                    raise ExecutionCancelledError(
                        f"Cancellation observed during {stage_code}."
                    )

            if context.simulate_failure and idx == 2:
                raise RuntimeError(
                    "Simulated orchestration test failure requested for lifecycle testing."
                )

            completed_stages += 1
            reporter.report_progress(
                progress=pct,
                stage=stage_code,
                description=f"{stage_desc} (complete)",
            )

        reporter.log(
            "INFO",
            "Built-in test_lifecycle executor completed cleanly (no scientific metrics generated).",
        )

        return {
            "executor_type": "test_lifecycle",
            "is_ml_training": False,
            "orchestration_test_only": True,
            "stages_completed": completed_stages,
            "total_stages": len(self.STAGES),
            "note": "Lifecycle verification only — zero model accuracy, retention, or forgetting metrics produced.",
        }


EXECUTOR_REGISTRY: dict[str, Callable[[], ExecutionAdapter]] = {
    "test_lifecycle": TestLifecycleExecutor,
}
