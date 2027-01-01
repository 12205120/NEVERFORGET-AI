"""Controlled state machine for ExperimentRun lifecycle transitions (Phase 2.5)."""

from app.models.experiment_run import RunStatus


TERMINAL_RUN_STATUSES: frozenset[RunStatus] = frozenset(
    {
        RunStatus.COMPLETED,
        RunStatus.FAILED,
        RunStatus.CANCELLED,
    }
)

ACTIVE_RUN_STATUSES: frozenset[RunStatus] = frozenset(
    {
        RunStatus.QUEUED,
        RunStatus.VALIDATING,
        RunStatus.PREPARING,
        RunStatus.RUNNING,
        RunStatus.CANCELLING,
    }
)

ALLOWED_RUN_TRANSITIONS: dict[RunStatus, frozenset[RunStatus]] = {
    RunStatus.QUEUED: frozenset(
        {RunStatus.VALIDATING, RunStatus.FAILED, RunStatus.CANCELLING, RunStatus.CANCELLED}
    ),
    RunStatus.VALIDATING: frozenset(
        {RunStatus.PREPARING, RunStatus.FAILED, RunStatus.CANCELLING, RunStatus.CANCELLED}
    ),
    RunStatus.PREPARING: frozenset(
        {RunStatus.RUNNING, RunStatus.FAILED, RunStatus.CANCELLING, RunStatus.CANCELLED}
    ),
    RunStatus.RUNNING: frozenset(
        {RunStatus.COMPLETED, RunStatus.FAILED, RunStatus.CANCELLING}
    ),
    RunStatus.CANCELLING: frozenset(
        {RunStatus.CANCELLED, RunStatus.FAILED}
    ),
    # Terminal states cannot transition back to active states.
    RunStatus.COMPLETED: frozenset(),
    RunStatus.FAILED: frozenset(),
    RunStatus.CANCELLED: frozenset(),
}


class InvalidRunTransitionError(Exception):
    """Raised when attempting an illegal ExperimentRun lifecycle transition."""


def ensure_valid_transition(current: RunStatus, target: RunStatus) -> None:
    """Validate that transitioning `current -> target` obeys the state machine."""
    allowed = ALLOWED_RUN_TRANSITIONS.get(current, frozenset())
    if target not in allowed:
        raise InvalidRunTransitionError(
            f"Invalid run lifecycle transition from '{current.value}' to '{target.value}'."
        )
