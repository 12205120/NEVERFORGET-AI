"""Sequential task and task-sequence abstractions aligned with Phase 2.2 TaskSequence."""

from dataclasses import dataclass, field
from typing import Any

from app.research.core.abstractions import ContinualScenario


class TaskDefinitionError(Exception):
    """Raised when a task or sequential task curriculum violates protocol rules."""


@dataclass(frozen=True)
class ResearchTask:
    """Single immutable sequential learning task descriptor."""

    task_index: int
    task_id: str
    name: str
    dataset_id: str | None = None
    classes: tuple[str, ...] = ()
    domain_tag: str | None = None
    train_split_name: str = "train"
    eval_split_name: str = "eval"
    metadata: dict[str, Any] = field(default_factory=dict)

    def validate(self) -> None:
        if self.task_index < 0:
            raise TaskDefinitionError("task_index must be >= 0.")
        if not self.task_id.strip() or not self.name.strip():
            raise TaskDefinitionError("task_id and name must be non-empty.")
        if self.train_split_name == self.eval_split_name:
            raise TaskDefinitionError(
                f"Task '{self.task_id}' must strictly separate train and eval splits."
            )


@dataclass(frozen=True)
class TaskSequenceSpec:
    """Ordered continual-learning task sequence specification."""

    sequence_id: str
    name: str
    scenario: ContinualScenario
    tasks: tuple[ResearchTask, ...]
    ordering_policy: str = "explicit_sequential"
    notes: str | None = None

    def validate(self) -> None:
        if len(self.tasks) < 2:
            raise TaskDefinitionError(
                "A continual-learning task sequence requires at least 2 sequential tasks."
            )
        seen_ids: set[str] = set()
        seen_classes: set[str] = set()
        for expected_idx, task in enumerate(self.tasks):
            task.validate()
            if task.task_index != expected_idx:
                raise TaskDefinitionError(
                    f"Task '{task.task_id}' has task_index={task.task_index}; expected {expected_idx}."
                )
            if task.task_id in seen_ids:
                raise TaskDefinitionError(f"Duplicate task_id '{task.task_id}' in sequence.")
            seen_ids.add(task.task_id)

            if self.scenario == ContinualScenario.CLASS_INCREMENTAL and task.classes:
                overlap = seen_classes.intersection(task.classes)
                if overlap:
                    raise TaskDefinitionError(
                        f"Class-incremental sequence has overlapping classes across tasks: {sorted(overlap)}."
                    )
                seen_classes.update(task.classes)
