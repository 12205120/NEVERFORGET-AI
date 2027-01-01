"""Deterministic CPU-only tests for Phase 3.1 Continual Learning Research Engine."""

from pathlib import Path
from typing import Any
import uuid

from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
import pytest
from sqlalchemy.orm import Session

from app.db.base import Base
from app.models.experiment import Experiment
from app.models.experiment_run import ExperimentRun, RunStatus
from app.models.research_evaluation import ResearchEvaluation
from app.research.algorithms import ContinualLearningAlgorithm
from app.research.core import (
    AlgorithmStateSnapshot,
    ContinualScenario,
    ModelInitPolicy,
    ResearchRunConfig,
    TaskEvaluationReport,
    TaskTrainingReport,
)
from app.research.evaluation import run_protocol_contract
from app.research.memory import MemoryUsageReport
from app.research.metrics import (
    compute_average_accuracy,
    compute_backward_transfer,
    compute_forgetting_measure,
    compute_forward_transfer,
    summarize_stage,
)
from app.research.protocols import BENCHMARK_PROTOCOLS
from app.research.registry import (
    list_algorithms,
    list_protocols,
    validate_research_configuration,
)
from app.research.tasks import ResearchTask, TaskDefinitionError, TaskSequenceSpec


class _MockContinualAlgorithm(ContinualLearningAlgorithm):
    """Test-only mock verifying ContinualLearningAlgorithm interface compliance."""

    def __init__(self, script_scores: dict[tuple[int, int], float]) -> None:
        self._scores = script_scores
        self._last_task = -1
        self._state: dict[str, Any] = {}

    @property
    def algorithm_id(self) -> str:
        return "mock_test_only"

    def initialize(self, config: ResearchRunConfig, initial_model_state: dict[str, Any]) -> None:
        self._state = {"seed": config.random_seed, "init": dict(initial_model_state)}

    def train_on_task(
        self,
        task: ResearchTask,
        train_data: Any,
        context: dict[str, Any] | None = None,
    ) -> TaskTrainingReport:
        _ = (train_data, context)
        self._last_task = task.task_index
        return TaskTrainingReport(
            task_index=task.task_index,
            task_id=task.task_id,
            epochs_completed=1,
            train_loss=0.1,
            train_accuracy=0.9,
            duration_seconds=0.01,
            parameter_count=100,
        )

    def after_task_complete(self, task: ResearchTask, train_data: Any) -> None:
        _ = train_data
        self._state["last_completed"] = task.task_id

    def evaluate_on_task(
        self,
        task: ResearchTask,
        eval_data: Any,
        stage_index: int,
    ) -> TaskEvaluationReport:
        _ = eval_data
        score = self._scores.get((stage_index, task.task_index))
        return TaskEvaluationReport(
            stage_index=stage_index,
            task_index=task.task_index,
            task_id=task.task_id,
            accuracy=score,
            loss=None,
            sample_count=10,
        )

    def save_state(self) -> AlgorithmStateSnapshot:
        return AlgorithmStateSnapshot(
            algorithm_id=self.algorithm_id,
            last_completed_task_index=self._last_task,
            state_dict=dict(self._state),
        )

    def load_state(self, snapshot: AlgorithmStateSnapshot) -> None:
        self._last_task = snapshot.last_completed_task_index
        self._state = dict(snapshot.state_dict)

    def report_memory_usage(self) -> MemoryUsageReport:
        return MemoryUsageReport(samples_stored=0, estimated_bytes=0, parameter_state_bytes=400)


def test_task_sequence_validation_rules() -> None:
    # Fewer than 2 tasks rejected
    with pytest.raises(TaskDefinitionError):
        TaskSequenceSpec(
            sequence_id="s1",
            name="Too Short",
            scenario=ContinualScenario.CLASS_INCREMENTAL,
            tasks=(ResearchTask(task_index=0, task_id="t0", name="T0", classes=("a", "b")),),
        ).validate()

    # Overlapping classes rejected for class-incremental
    with pytest.raises(TaskDefinitionError):
        TaskSequenceSpec(
            sequence_id="s2",
            name="Overlap",
            scenario=ContinualScenario.CLASS_INCREMENTAL,
            tasks=(
                ResearchTask(task_index=0, task_id="t0", name="T0", classes=("a", "b")),
                ResearchTask(task_index=1, task_id="t1", name="T1", classes=("b", "c")),
            ),
        ).validate()

    # Identical train/eval split rejected
    with pytest.raises(TaskDefinitionError):
        ResearchTask(
            task_index=0,
            task_id="t0",
            name="Bad Split",
            train_split_name="train",
            eval_split_name="train",
        ).validate()


def test_metric_equations_and_edge_cases() -> None:
    # Task 0 achieves 0.80 -> 0.90 (positive intermediate transfer!) -> 0.60
    # So peak-prior forgetting at stage 2 is 0.90 - 0.60 = 0.30, while BWT delta is 0.60 - 0.80 = -0.20!
    matrix: list[list[float | None]] = [
        [0.80, 0.25, None],
        [0.90, 0.85, 0.30],
        [0.60, 0.70, 0.90],
    ]
    baselines: list[float | None] = [0.20, 0.20, 0.20]

    assert compute_average_accuracy(matrix, 0) == pytest.approx(0.80)
    assert compute_average_accuracy(matrix, 2) == pytest.approx((0.60 + 0.70 + 0.90) / 3.0)

    # Undefined at stage 0
    assert compute_backward_transfer(matrix, 0) is None
    assert compute_forgetting_measure(matrix, 0) is None

    # BWT at stage 2: ((0.60 - 0.80) + (0.70 - 0.85)) / 2 = -0.175
    assert compute_backward_transfer(matrix, 2) == pytest.approx(-0.175)

    # Forgetting (peak prior) at stage 2: ((0.90 - 0.60) + (0.85 - 0.70)) / 2 = 0.225
    assert compute_forgetting_measure(matrix, 2) == pytest.approx(0.225)

    # FWT: ((0.25 - 0.20) + (0.30 - 0.20)) / 2 = 0.075
    assert compute_forward_transfer(matrix, baselines) == pytest.approx(0.075)
    assert compute_forward_transfer(matrix, None) is None

    summary = summarize_stage(matrix, ["t0", "t1", "t2"], 2, baseline_scores=baselines)
    assert summary.forward_transfer == pytest.approx(0.075)
    assert summary.per_task_forgetting["t0"] == pytest.approx(0.30)


def test_mock_algorithm_protocol_contract_execution_and_state_roundtrip() -> None:
    seq = TaskSequenceSpec(
        sequence_id="seq_mock",
        name="Mock 2-Task",
        scenario=ContinualScenario.TASK_INCREMENTAL,
        tasks=(
            ResearchTask(task_index=0, task_id="t0", name="Task 0"),
            ResearchTask(task_index=1, task_id="t1", name="Task 1"),
        ),
    )
    scores = {
        (0, 0): 0.90,
        (0, 1): 0.35,  # zero-shot eval before learning task 1
        (1, 0): 0.75,
        (1, 1): 0.88,
    }
    alg = _MockContinualAlgorithm(scores)
    cfg = ResearchRunConfig(
        experiment_name="Contract Test",
        protocol_id="standard_task_il_v1",
        algorithm_id="mock_test_only",
        scenario=ContinualScenario.TASK_INCREMENTAL,
        task_sequence_id="seq_mock",
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=42,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
    )
    alg.initialize(cfg, {"w": 1})

    result = run_protocol_contract(
        protocol=BENCHMARK_PROTOCOLS["standard_task_il_v1"],
        sequence=seq,
        algorithm=alg,
        task_data_map={"t0": ("tr0", "ev0"), "t1": ("tr1", "ev1")},
        baseline_scores=[0.20, 0.25],
    )
    assert result.matrix[1][0] == pytest.approx(0.75)
    assert result.matrix[0][1] == pytest.approx(0.35)
    assert result.stage_summaries[1].forward_transfer == pytest.approx(0.10)
    assert result.stage_summaries[1].backward_transfer == pytest.approx(-0.15)
    assert len(result.learning_curve) == 2

    snap = alg.save_state()
    restored = _MockContinualAlgorithm(scores)
    restored.load_state(snap)
    assert restored.save_state().last_completed_task_index == 1
    assert restored.report_memory_usage().samples_stored == 0


def test_registry_honesty_and_config_validation() -> None:
    assert len(list_protocols()) == 3
    algos = list_algorithms()
    assert len(algos) == 5
    by_id = {a.algorithm_id: a for a in algos}
    # Phase 3.8: all 4 baselines + experimental RAAMA implemented!
    assert by_id["naive_finetuning"].implemented is True
    assert by_id["experience_replay"].implemented is True
    assert by_id["experience_replay"].status.value == "implemented"
    assert by_id["ewc"].implemented is True
    assert by_id["ewc"].status.value == "implemented"
    assert by_id["learning_without_forgetting"].implemented is True
    assert by_id["learning_without_forgetting"].status.value == "implemented"
    assert by_id["risk_aware_adaptive_memory"].implemented is True
    assert by_id["risk_aware_adaptive_memory"].status.value == "implemented"

    ok = validate_research_configuration(
        {
            "protocol_id": "standard_class_il_v1",
            "algorithm_id": "experience_replay",
            "model_id": "simple_mlp",
            "memory_strategy_id": "uniform_replay_buffer",
            "memory_budget_samples": 200,
            "random_seed": 42,
            "epochs_per_task": 5,
            "batch_size": 32,
            "learning_rate": 0.001,
        }
    )
    assert ok["valid"] is True
    assert ok["executable_now"] is True
    assert len(ok["warnings"]) >= 1

    bad = validate_research_configuration(
        {
            "protocol_id": "unknown_proto",
            "algorithm_id": "learning_without_forgetting",
            "model_id": "arbitrary_evil_model",
            "memory_strategy_id": "uniform_replay_buffer",  # LwF disallows external memory
            "memory_budget_samples": 0,
            "random_seed": -1,
            "epochs_per_task": 500,
            "batch_size": 32,
            "learning_rate": 0.001,
        }
    )
    assert bad["valid"] is False
    assert len(bad["errors"]) >= 4


def test_research_api_endpoints(api_client: TestClient) -> None:
    prots = api_client.get("/api/v1/research/protocols")
    assert prots.status_code == 200
    assert len(prots.json()) == 3

    algos = api_client.get("/api/v1/research/algorithms")
    assert algos.status_code == 200
    alg_map = {a["algorithm_id"]: a["implemented"] for a in algos.json()}
    assert alg_map["naive_finetuning"] is True
    assert alg_map["experience_replay"] is True
    assert alg_map["ewc"] is True
    assert alg_map["learning_without_forgetting"] is True

    caps = api_client.get("/api/v1/research/capabilities")
    assert caps.status_code == 200
    assert caps.json()["phase"] == "3.9"
    assert len(caps.json()["metrics"]) == 8

    val = api_client.post(
        "/api/v1/research/configs/validate",
        json={
            "protocol_id": "standard_task_il_v1",
            "algorithm_id": "naive_finetuning",
            "model_id": "simple_mlp",
            "memory_strategy_id": "none",
            "random_seed": 7,
            "epochs_per_task": 3,
            "batch_size": 16,
            "learning_rate": 0.01,
        },
    )
    assert val.status_code == 200
    assert val.json()["valid"] is True
    assert val.json()["executable_now"] is True


def test_research_evaluation_persistence_and_alembic_0004(db_session: Session) -> None:
    assert "research_evaluations" in Base.metadata.tables

    exp = Experiment(name="CL Persisted Test", configuration={})
    db_session.add(exp)
    db_session.flush()

    run = ExperimentRun(
        experiment_id=exp.id,
        run_number=1,
        status=RunStatus.COMPLETED.value,
        execution_mode="local",
        executor_type="test_lifecycle",
        progress=100.0,
        configuration_snapshot={},
        environment_snapshot={},
        reproducibility_snapshot={},
        result_summary={},
    )
    db_session.add(run)
    db_session.flush()

    ev = ResearchEvaluation(
        id=uuid.uuid4(),
        run_id=run.id,
        protocol_id="standard_class_il_v1",
        protocol_version="1.0.0",
        algorithm_id="naive_fine_tuning",
        scenario="class_incremental",
        memory_strategy_id="none",
        evaluation_matrix=[[0.8]],
        stage_metrics=[{"stage_index": 0, "average_accuracy": 0.8}],
        learning_curve=[{"stage_index": 0, "average_accuracy": 0.8}],
        protocol_snapshot={"version": "1.0.0"},
    )
    db_session.add(ev)
    db_session.commit()

    fetched = db_session.get(ResearchEvaluation, ev.id)
    assert fetched is not None
    assert fetched.run_id == run.id

    backend_dir = Path(__file__).resolve().parents[3]
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    script = ScriptDirectory.from_config(alembic_cfg)
    revs = [rev.revision for rev in script.walk_revisions()]
    assert "0004_research_evaluations" in revs
    assert script.get_current_head() is not None
