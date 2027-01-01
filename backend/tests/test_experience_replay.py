"""Comprehensive CPU tests for Phase 3.4 Experience Replay & ReplayBuffer."""

from collections.abc import Generator
from pathlib import Path
import threading
import time

from fastapi.testclient import TestClient
import numpy as np
import pytest
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker
import torch

from app.api.routes.runs import get_execution_manager
from app.core.config import Settings, get_settings
from app.db.session import get_db, get_session_factory
from app.main import app as fastapi_app
from app.ml.checkpoint_manager import load_checkpoint_safely
from app.research.algorithms.experience_replay import ExperienceReplayAlgorithm
from app.research.core.abstractions import ContinualScenario, ModelInitPolicy, ResearchRunConfig
from app.research.memory.replay_buffer import ReplayBuffer, ReplayBufferError
from app.research.tasks.task_definition import ResearchTask
from app.services.execution_adapter import ExecutionCancelledError
from app.services.execution_manager import LocalExecutionManager
from app.services.run_lifecycle import TERMINAL_RUN_STATUSES


@pytest.fixture()
def er_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[tuple[TestClient, Path], None, None]:
    exp_dir = tmp_path / "er_exps"
    ds_dir = tmp_path / "er_ds"
    exp_dir.mkdir(parents=True, exist_ok=True)
    ds_dir.mkdir(parents=True, exist_ok=True)
    test_settings = Settings(
        DATABASE_URL="sqlite:///:memory:",
        DATASET_STORAGE_DIR=str(ds_dir),
        EXPERIMENT_STORAGE_DIR=str(exp_dir),
        MAX_CONCURRENT_RUNS=2,
        ML_MAX_EPOCHS=50,
        ML_MAX_BATCH_SIZE=128,
        ML_MAX_DATASET_SAMPLES=1000,
    )
    testing_sf = sessionmaker(
        bind=sqlite_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        class_=Session,
    )
    manager = LocalExecutionManager(max_workers=2)

    def _override_db() -> Generator[Session, None, None]:
        db = testing_sf()
        try:
            yield db
        finally:
            db.close()

    fastapi_app.dependency_overrides[get_db] = _override_db
    fastapi_app.dependency_overrides[get_session_factory] = lambda: testing_sf
    fastapi_app.dependency_overrides[get_settings] = lambda: test_settings
    fastapi_app.dependency_overrides[get_execution_manager] = lambda: manager
    try:
        with TestClient(fastapi_app) as client:
            yield client, exp_dir
    finally:
        manager.shutdown()
        deadline = time.monotonic() + 3.0
        while manager.active_count() > 0 and time.monotonic() < deadline:
            time.sleep(0.02)
        fastapi_app.dependency_overrides.clear()


def _wait_terminal(client: TestClient, run_id: str, timeout: float = 25.0) -> dict:
    terminal = {s.value for s in TERMINAL_RUN_STATUSES}
    deadline = time.monotonic() + timeout
    last: dict = {}
    while time.monotonic() < deadline:
        r = client.get(f"/api/v1/runs/{run_id}")
        assert r.status_code == 200
        last = r.json()
        if last["status"] in terminal:
            return last
        time.sleep(0.05)
    raise AssertionError(f"Run {run_id} did not terminate within {timeout}s (last={last})")


def test_reservoir_sampling_strict_capacity_and_determinism() -> None:
    b1 = ReplayBuffer(max_capacity=20, selection_strategy="reservoir_sampling", input_dim=3, seed=42)
    b2 = ReplayBuffer(max_capacity=20, selection_strategy="reservoir_sampling", input_dim=3, seed=42)
    rng = np.random.default_rng(1)
    X0 = rng.normal(size=(50, 3)).astype(np.float32)
    y0 = np.zeros(50, dtype=np.int64)
    X1 = rng.normal(size=(60, 3)).astype(np.float32)
    y1 = np.ones(60, dtype=np.int64)

    for b in (b1, b2):
        b.update_after_task(0, (X0, y0), task_id="t0", dataset_id="d0", dataset_version_id="v0")
        assert len(b) == 20
        b.update_after_task(1, (X1, y1), task_id="t1", dataset_id="d1", dataset_version_id="v1")
        assert len(b) == 20

    assert b1.per_task_counts() == b2.per_task_counts()
    sx1, sy1 = b1.sample_batch(8)
    sx2, sy2 = b2.sample_batch(8)
    assert sx1 is not None and sx2 is not None
    assert np.array_equal(sx1, sx2) and np.array_equal(sy1, sy2)

    # Reject sampling > occupancy silently? No, caps cleanly at occupancy without oversampling!
    big_x, _ = b1.sample_batch(999)
    assert big_x is not None and big_x.shape[0] == 20

    # Reject incompatible feature dimension
    with pytest.raises(ReplayBufferError):
        b1.update_after_task(2, (np.zeros((5, 7), dtype=np.float32), np.zeros(5, dtype=np.int64)), task_id="bad")


def test_random_per_task_balanced_allocation_and_roundtrip_serialization() -> None:
    buf = ReplayBuffer(max_capacity=15, selection_strategy="random_per_task", input_dim=2, seed=7)
    for t in range(3):
        X = np.full((20, 2), float(t), dtype=np.float32)
        y = np.full(20, t, dtype=np.int64)
        buf.update_after_task(t, (X, y), task_id=f"t{t}", dataset_id=f"d{t}", dataset_version_id=f"v{t}")

    assert len(buf) == 15
    assert buf.per_task_counts() == {"t0": 5, "t1": 5, "t2": 5}

    raw = buf.to_serializable_dict()
    restored = ReplayBuffer(max_capacity=15, selection_strategy="random_per_task", input_dim=2, seed=7)
    restored.load_serializable_dict(raw)
    assert len(restored) == 15
    assert restored.per_task_counts() == {"t0": 5, "t1": 5, "t2": 5}

    # Reject corrupted payload exceeding capacity
    bad = dict(raw)
    bad["max_capacity"] = 5
    with pytest.raises(ReplayBufferError):
        restored.load_serializable_dict(bad)


def test_er_empty_buffer_eval_isolation_regression_and_cancel() -> None:
    cfg = ResearchRunConfig(
        experiment_name="ER Unit",
        protocol_id="standard_domain_il_v1",
        algorithm_id="experience_replay",
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        task_sequence_id=None,
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=11,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SCRATCH_SEEDED,
        memory_strategy_id="reservoir_sampling",
        memory_budget_samples=16,
        epochs_per_task=3,
        batch_size=8,
        learning_rate=0.02,
        algorithm_hyperparameters={
            "task_type": "regression",
            "input_dim": 2,
            "output_dim": 1,
            "device": "cpu",
            "memory_capacity": 16,
            "selection_strategy": "reservoir_sampling",
            "replay_batch_size": 4,
        },
    )
    alg = ExperienceReplayAlgorithm()
    alg.initialize(cfg, {})
    assert len(alg.replay_buffer) == 0

    rng = np.random.default_rng(5)
    X0 = rng.uniform(-1, 1, (20, 2)).astype(np.float32)
    y0 = (X0[:, 0] + 2 * X0[:, 1]).astype(np.float32)
    t0 = ResearchTask(0, "r0", "R0")
    tr0 = alg.train_on_task(t0, (X0, y0))
    assert tr0.metadata["replayed_samples_during_task"] == 0  # empty buffer on task 0!

    alg.after_task_complete(t0, (X0, y0), dataset_id="ds0", dataset_version_id="v1")
    assert len(alg.replay_buffer) == 16

    # Eval MUST NOT mutate weights or replay buffer
    w_before = {k: v.clone() for k, v in alg.model.state_dict().items()}
    buf_before = alg.replay_buffer.detailed_stats()
    ev = alg.evaluate_on_task(t0, (X0, y0), stage_index=0)
    assert ev.metadata["rmse"] >= 0.0
    assert alg.replay_buffer.detailed_stats() == buf_before
    for k in w_before:
        assert torch.equal(w_before[k], alg.model.state_dict()[k])

    # Task 1 MUST replay samples from buffer
    t1 = ResearchTask(1, "r1", "R1")
    tr1 = alg.train_on_task(t1, (X0 + 1.0, y0))
    assert tr1.metadata["replayed_samples_during_task"] > 0

    # Cancellation
    cancel = threading.Event()
    cancel.set()
    with pytest.raises(ExecutionCancelledError):
        alg.train_on_task(t1, (X0, y0), context={"cancel_event": cancel})


def test_end_to_end_experience_replay_run_and_checkpoint_recovery(
    er_env: tuple[TestClient, Path],
) -> None:
    client, exp_dir = er_env

    def make_csv(labels: tuple[str, str], centers: tuple[tuple[float, float], tuple[float, float]], seed: int) -> bytes:
        rng = np.random.default_rng(seed)
        rows = ["f1,f2,label"]
        for i in range(40):
            c = i % 2
            x1, x2 = rng.normal(centers[c], 0.35)
            rows.append(f"{x1:.4f},{x2:.4f},{labels[c]}")
        return ("\n".join(rows) + "\n").encode("utf-8")

    ds0 = client.post(
        "/api/v1/datasets/upload",
        data={"name": "ER_T0", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("er0.csv", make_csv(("c0", "c1"), ((-2, -2), (2, -2)), 10), "text/csv")},
    ).json()
    ds1 = client.post(
        "/api/v1/datasets/upload",
        data={"name": "ER_T1", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("er1.csv", make_csv(("c2", "c3"), ((-2, 2), (2, 2)), 20), "text/csv")},
    ).json()

    t0 = client.post("/api/v1/tasks", json={"task_key": "er_t0", "name": "ER T0", "dataset_id": ds0["id"], "dataset_version_id": ds0["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    t1 = client.post("/api/v1/tasks", json={"task_key": "er_t1", "name": "ER T1", "dataset_id": ds1["id"], "dataset_version_id": ds1["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()

    seq = client.post("/api/v1/task-sequences", json={"name": "ER Class-IL", "scenario": "class_incremental", "random_seed": 42, "tasks": []}).json()
    client.post(f"/api/v1/task-sequences/{seq['id']}/members", json={"task_ids": [t0["id"], t1["id"]], "scenario": "class_incremental", "random_seed": 42})
    assert client.post(f"/api/v1/task-sequences/{seq['id']}/validate").json()["valid"] is True

    exp = client.post("/api/v1/experiments", json={"name": "ER Experiment", "configuration": {}}).json()

    # Invalid ER config (missing capacity) rejected cleanly -> 400
    bad = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"executor_type": "sequential_cl", "sequential_config": {"algorithm_id": "experience_replay", "sequence_id": seq["id"], "model_id": "simple_mlp"}},
    )
    assert bad.status_code == 400

    submit = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={
            "executor_type": "sequential_cl",
            "random_seed": 42,
            "sequential_config": {
                "algorithm_id": "experience_replay",
                "sequence_id": seq["id"],
                "model_id": "simple_mlp",
                "optimizer": "adam",
                "learning_rate": 0.03,
                "batch_size": 10,
                "epochs_per_task": 8,
                "device": "cpu",
                "deterministic": True,
                "memory_capacity": 20,
                "selection_strategy": "random_per_task",
                "replay_ratio": 1.0,
            },
        },
    )
    assert submit.status_code == 201, submit.text
    done = _wait_terminal(client, submit.json()["id"])
    assert done["status"] == "completed", done

    mem = done["result_summary"]["memory_usage"]
    assert mem["max_capacity"] == 20
    assert mem["occupancy"] == 20
    assert mem["per_task_counts"] == {"er_t0": 10, "er_t1": 10}
    assert mem["total_replayed_samples"] > 0

    # Reload task-boundary checkpoint with weights_only=True and confirm replay buffer preserved!
    ckpts_dir = exp_dir / exp["id"] / "runs" / done["id"] / "checkpoints"
    ckpt = load_checkpoint_safely(checkpoint_path=ckpts_dir / "task_1_boundary.pt", allowed_root=ckpts_dir)
    assert ckpt["hyperparameters"]["algorithm_id"] == "experience_replay"
    assert int(ckpt["hyperparameters"]["replay_buffer_state"]["features"].shape[0]) == 20
