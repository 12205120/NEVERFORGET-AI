"""Stateful sequential task execution context with checkpointable recovery (Phase 3.2)."""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import StrEnum
from typing import Any

from app.research.tasks.adapters import TaskSplitBundle


class TaskStepStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class SequenceContextError(Exception):
    """Raised on illegal task transition or invalid recovery state."""


@dataclass
class TaskExecutionState:
    position: int
    task_id: str
    task_key: str
    status: TaskStepStatus = TaskStepStatus.PENDING
    started_at: str | None = None
    finished_at: str | None = None
    error_message: str | None = None
    preprocessing_metadata: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "position": self.position,
            "task_id": self.task_id,
            "task_key": self.task_key,
            "status": self.status.value,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
            "error_message": self.error_message,
            "preprocessing_metadata": dict(self.preprocessing_metadata),
        }


class SequentialExecutionContext:
    """
    Coordinates ordered progression across a validated TaskSequence while strictly
    preserving shared model/algorithm state across task transitions (NEVER
    auto-reinitializes the model between tasks).
    """

    def __init__(
        self,
        *,
        sequence_id: str,
        sequence_version: int,
        scenario: str,
        random_seed: int,
        task_bundles: list[TaskSplitBundle],
    ) -> None:
        if len(task_bundles) < 2:
            raise SequenceContextError(
                "SequentialExecutionContext requires at least 2 validated task bundles."
            )
        self.sequence_id = sequence_id
        self.sequence_version = sequence_version
        self.scenario = scenario
        self.random_seed = random_seed
        self._bundles = list(task_bundles)
        self.current_position = 0
        self.shared_model_state: dict[str, Any] = {}
        self.algorithm_state: dict[str, Any] = {}
        self.states: list[TaskExecutionState] = [
            TaskExecutionState(
                position=idx,
                task_id=bundle.task_id,
                task_key=bundle.task_key,
                preprocessing_metadata=bundle.preprocessor_metadata,
            )
            for idx, bundle in enumerate(self._bundles)
        ]

    @property
    def total_tasks(self) -> int:
        return len(self._bundles)

    @property
    def is_complete(self) -> bool:
        return all(s.status == TaskStepStatus.COMPLETED for s in self.states)

    def current_task_bundle(self) -> TaskSplitBundle:
        return self._bundles[self.current_position]

    def current_state(self) -> TaskExecutionState:
        return self.states[self.current_position]

    def get_bundle_by_position(self, position: int) -> TaskSplitBundle:
        if position < 0 or position >= len(self._bundles):
            raise SequenceContextError(f"Task position {position} out of range.")
        return self._bundles[position]

    def start_current_task(self) -> TaskSplitBundle:
        state = self.current_state()
        if state.status == TaskStepStatus.COMPLETED:
            raise SequenceContextError(
                f"Task '{state.task_key}' at position {state.position} is already completed."
            )
        state.status = TaskStepStatus.RUNNING
        state.started_at = datetime.now(timezone.utc).isoformat()
        state.error_message = None
        return self._bundles[self.current_position]

    def mark_current_completed(self) -> None:
        state = self.current_state()
        if state.status != TaskStepStatus.RUNNING:
            raise SequenceContextError(
                f"Cannot complete task '{state.task_key}' from status '{state.status.value}'."
            )
        state.status = TaskStepStatus.COMPLETED
        state.finished_at = datetime.now(timezone.utc).isoformat()

    def mark_current_failed(self, error_message: str) -> None:
        state = self.current_state()
        state.status = TaskStepStatus.FAILED
        state.finished_at = datetime.now(timezone.utc).isoformat()
        state.error_message = error_message[:2000]

    def advance(self) -> TaskSplitBundle:
        """
        Advance strictly after the current task finishes with status COMPLETED.
        Preserves `shared_model_state` and `algorithm_state` untouched.
        """
        state = self.current_state()
        if state.status != TaskStepStatus.COMPLETED:
            raise SequenceContextError(
                f"Cannot advance past task '{state.task_key}' while status is '{state.status.value}'."
            )
        if self.current_position >= len(self._bundles) - 1:
            raise SequenceContextError("Already at the final task in the sequence.")
        self.current_position += 1
        return self._bundles[self.current_position]

    def to_checkpoint_dict(self) -> dict[str, Any]:
        return {
            "sequence_id": self.sequence_id,
            "sequence_version": self.sequence_version,
            "scenario": self.scenario,
            "random_seed": self.random_seed,
            "current_position": self.current_position,
            "task_states": [s.to_dict() for s in self.states],
            "shared_model_state": dict(self.shared_model_state),
            "algorithm_state": dict(self.algorithm_state),
        }

    def restore_from_checkpoint_dict(self, payload: dict[str, Any]) -> None:
        if payload.get("sequence_id") != self.sequence_id:
            raise SequenceContextError("Checkpoint sequence_id does not match active sequence.")
        if payload.get("sequence_version") != self.sequence_version:
            raise SequenceContextError("Checkpoint sequence_version mismatch.")
        raw_states = payload.get("task_states", [])
        if len(raw_states) != len(self.states):
            raise SequenceContextError("Checkpoint task_states length mismatch.")

        for idx, raw in enumerate(raw_states):
            self.states[idx].status = TaskStepStatus(raw["status"])
            self.states[idx].started_at = raw.get("started_at")
            self.states[idx].finished_at = raw.get("finished_at")
            self.states[idx].error_message = raw.get("error_message")

        pos = int(payload.get("current_position", 0))
        if pos < 0 or pos >= len(self._bundles):
            raise SequenceContextError("Checkpoint current_position out of range.")
        self.current_position = pos
        self.shared_model_state = dict(payload.get("shared_model_state", {}))
        self.algorithm_state = dict(payload.get("algorithm_state", {}))
