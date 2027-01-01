"""Evaluation matrix & protocol runner contract (Phase 3.1 architecture only)."""

from dataclasses import dataclass, field
from typing import Any

from app.research.algorithms.interface import ContinualLearningAlgorithm
from app.research.core.abstractions import (
    KnowledgeRetentionMeasurement,
    TaskEvaluationReport,
    TaskTrainingReport,
)
from app.research.metrics.definitions import compute_learning_curve, summarize_stage
from app.research.protocols.benchmark_protocol import BenchmarkProtocol
from app.research.tasks.task_definition import TaskSequenceSpec


@dataclass
class EvaluationMatrix:
    """R[stage_index][task_index] accuracy matrix (None = not evaluated)."""

    task_ids: list[str]
    values: list[list[float | None]] = field(default_factory=list)

    def __post_init__(self) -> None:
        n = len(self.task_ids)
        if not self.values:
            self.values = [[None for _ in range(n)] for _ in range(n)]

    def record(self, stage_index: int, task_index: int, accuracy: float | None) -> None:
        self.values[stage_index][task_index] = accuracy


@dataclass(frozen=True)
class SequentialEvaluationResult:
    protocol_id: str
    algorithm_id: str
    task_ids: list[str]
    matrix: list[list[float | None]]
    training_reports: list[TaskTrainingReport]
    evaluation_reports: list[TaskEvaluationReport]
    stage_summaries: list[KnowledgeRetentionMeasurement]
    learning_curve: list[dict[str, float | int | None]]
    metadata: dict[str, Any] = field(default_factory=dict)


def run_protocol_contract(
    *,
    protocol: BenchmarkProtocol,
    sequence: TaskSequenceSpec,
    algorithm: ContinualLearningAlgorithm,
    task_data_map: dict[str, tuple[Any, Any]],
    baseline_scores: list[float | None] | None = None,
) -> SequentialEvaluationResult:
    """
    Reference sequential evaluation loop strictly enforcing a BenchmarkProtocol.
    Works with any ContinualLearningAlgorithm implementation (used with test-only
    mocks in Phase 3.1; real algorithms arrive in Phase 3.2+).
    """
    sequence.validate()
    task_ids = [t.task_id for t in sequence.tasks]
    matrix = EvaluationMatrix(task_ids=task_ids)
    training_reports: list[TaskTrainingReport] = []
    evaluation_reports: list[TaskEvaluationReport] = []
    stage_summaries: list[KnowledgeRetentionMeasurement] = []

    for stage_idx, task in enumerate(sequence.tasks):
        if task.task_id not in task_data_map:
            raise KeyError(f"Missing train/eval payload for task '{task.task_id}'.")
        train_data, _eval_data = task_data_map[task.task_id]

        # Optional zero-shot evaluation for future tasks if FWT is supported & baseline exists
        if protocol.supports_forward_transfer and stage_idx > 0 and baseline_scores is not None:
            zero_shot = algorithm.evaluate_on_task(
                task,
                task_data_map[task.task_id][1],
                stage_index=stage_idx - 1,
            )
            matrix.record(stage_idx - 1, stage_idx, zero_shot.accuracy)
            evaluation_reports.append(zero_shot)

        tr = algorithm.train_on_task(task, train_data)
        training_reports.append(tr)
        algorithm.after_task_complete(task, train_data)

        if protocol.evaluate_after_each_task:
            eval_limit = stage_idx + 1 if protocol.evaluate_all_prior_tasks else stage_idx + 1
            for eval_idx in range(eval_limit):
                if not protocol.evaluate_all_prior_tasks and eval_idx != stage_idx:
                    continue
                target_task = sequence.tasks[eval_idx]
                ev = algorithm.evaluate_on_task(
                    target_task,
                    task_data_map[target_task.task_id][1],
                    stage_index=stage_idx,
                )
                matrix.record(stage_idx, eval_idx, ev.accuracy)
                evaluation_reports.append(ev)

        stage_summaries.append(
            summarize_stage(
                matrix.values,
                task_ids,
                stage_idx,
                baseline_scores=baseline_scores,
            )
        )

    return SequentialEvaluationResult(
        protocol_id=protocol.protocol_id,
        algorithm_id=algorithm.algorithm_id,
        task_ids=task_ids,
        matrix=matrix.values,
        training_reports=training_reports,
        evaluation_reports=evaluation_reports,
        stage_summaries=stage_summaries,
        learning_curve=compute_learning_curve(matrix.values),
    )
