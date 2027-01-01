"""Comprehensive CPU tests for Phase 3.3 Naive Fine-tuning baseline."""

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
from app.research.algorithms.naive_finetuning import NaiveFineTuningAlgorithm
from app.research.core.abstractions import ContinualScenario, ModelInitPolicy, ResearchRunConfig
from app.research.tasks.task_definition import ResearchTask
from app.services.execution_adapter import ExecutionCancelledError
from app.services.execution_manager import LocalExecutionManager
from app.services.run_lifecycle import TERMINAL_RUN_STATUSES


@pytest.fixture()
def nft_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[tuple[TestClient, Path, Path], None, None]:
    exp_dir = tmp_path / "nft_exps"
    ds_dir = tmp_path / "nft_ds"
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
            yield client, exp_dir, ds_dir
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
        resp = client.get(f"/api/v1/runs/{run_id}")
        assert resp.status_code == 200
        last = resp.json()
        if last["status"] in terminal:
            return last
        time.sleep(0.05)
    raise AssertionError(f"Run {run_id} did not terminate within {timeout}s (last={last})")


def _make_domain_csv(shift_x: float, n: int, seed: int) -> bytes:
    rng = np.random.default_rng(seed)
    lines = ["f1,f2,label"]
    for i in range(n):
        lbl = "pos" if i % 2 == 0 else "neg"
        mu = (shift_x + 1.5, 1.5) if lbl == "pos" else (shift_x - 1.5, -1.5)
        x1, x2 = rng.normal(mu, 0.45)
        lines.append(f"{x1:.4f},{x2:.4f},{lbl}")
    return ("\n".join(lines) + "\n").encode("utf-8")


def _make_class_il_csv(labels: tuple[str, str], centers: tuple[tuple[float, float], tuple[float, float]], n: int, seed: int) -> bytes:
    rng = np.random.default_rng(seed)
    lines = ["f1,f2,label"]
    for i in range(n):
        cls_i = i % 2
        x1, x2 = rng.normal(centers[cls_i], 0.35)
        lines.append(f"{x1:.4f},{x2:.4f},{labels[cls_i]}")
    return ("\n".join(lines) + "\n").encode("utf-8")


def test_naive_finetuning_init_once_eval_readonly_and_determinism() -> None:
    cfg = ResearchRunConfig(
        experiment_name="Unit NFT",
        protocol_id="standard_domain_il_v1",
        algorithm_id="naive_finetuning",
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        task_sequence_id=None,
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=42,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SCRATCH_SEEDED,
        epochs_per_task=4,
        batch_size=8,
        learning_rate=0.02,
        algorithm_hyperparameters={"task_type": "classification", "input_dim": 2, "output_dim": 2, "device": "cpu"},
    )
    alg = NaiveFineTuningAlgorithm()
    alg.initialize(cfg, {})
    assert alg.init_count == 1
    assert alg.report_memory_usage().samples_stored == 0

    # Double initialize MUST fail
    with pytest.raises(RuntimeError):
        alg.initialize(cfg, {})

    rng = np.random.default_rng(9)
    X0 = rng.normal(0.0, 1.0, (20, 2)).astype(np.float32)
    y0 = (X0[:, 0] > 0).astype(np.int64)
    t0 = ResearchTask(task_index=0, task_id="t0", name="T0")
    tr_rep = alg.train_on_task(t0, (X0, y0))
    assert tr_rep.metadata["optimizer_policy"] == "fresh_optimizer_per_task"
    alg.after_task_complete(t0, (X0, y0))

    # Weights preserved during eval (strictly read-only!)
    before_eval = {k: v.clone() for k, v in alg.model.state_dict().items()}
    ev_rep = alg.evaluate_on_task(t0, (X0, y0), stage_index=0)
    assert ev_rep.accuracy is not None
    after_eval = alg.model.state_dict()
    for k in before_eval:
        assert torch.equal(before_eval[k], after_eval[k])

    # Training Task 1 mutates weights starting from Task 0 weights
    X1 = rng.normal(2.0, 1.0, (20, 2)).astype(np.float32)
    y1 = (X1[:, 1] > 2.0).astype(np.int64)
    t1 = ResearchTask(task_index=1, task_id="t1", name="T1")
    alg.train_on_task(t1, (X1, y1))
    assert any(not torch.equal(before_eval[k], alg.model.state_dict()[k]) for k in before_eval)

    # Determinism check with fresh instance + identical seed
    alg2 = NaiveFineTuningAlgorithm()
    alg2.initialize(cfg, {})
    tr2 = alg2.train_on_task(t0, (X0, y0))
    assert tr2.train_loss == pytest.approx(tr_rep.train_loss, abs=1e-6)

    # Cancellation check
    cancel = threading.Event()
    cancel.set()
    with pytest.raises(ExecutionCancelledError):
        alg.train_on_task(t1, (X1, y1), context={"cancel_event": cancel})


def test_end_to_end_sequential_class_il_naive_finetuning_run(
    nft_env: tuple[TestClient, Path, Path],
) -> None:
    client, exp_dir, _ds_dir = nft_env

    # Two disjoint Class-IL tasks: T0=(c0,c1), T1=(c2,c3)
    ds0 = client.post(
        "/api/v1/datasets/upload",
        data={"name": "CL_T0", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("t0.csv", _make_class_il_csv(("c0", "c1"), ((-2.0, -2.0), (2.0, -2.0)), 40, 1), "text/csv")},
    ).json()
    ds1 = client.post(
        "/api/v1/datasets/upload",
        data={"name": "CL_T1", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("t1.csv", _make_class_il_csv(("c2", "c3"), ((-2.0, 2.0), (2.0, 2.0)), 40, 2), "text/csv")},
    ).json()

    t0 = client.post(
        "/api/v1/tasks",
        json={
            "task_key": "nft_t0",
            "name": "Task 0 (c0, c1)",
            "dataset_id": ds0["id"],
            "dataset_version_id": ds0["current_version_id"],
            "task_type": "classification",
            "feature_columns": ["f1", "f2"],
            "target_column": "label",
        },
    ).json()
    t1 = client.post(
        "/api/v1/tasks",
        json={
            "task_key": "nft_t1",
            "name": "Task 1 (c2, c3)",
            "dataset_id": ds1["id"],
            "dataset_version_id": ds1["current_version_id"],
            "task_type": "classification",
            "feature_columns": ["f1", "f2"],
            "target_column": "label",
        },
    ).json()

    seq = client.post(
        "/api/v1/task-sequences",
        json={"name": "NFT Class-IL 2-Task", "scenario": "class_incremental", "random_seed": 42, "tasks": []},
    ).json()
    client.post(
        f"/api/v1/task-sequences/{seq['id']}/members",
        json={"task_ids": [t0["id"], t1["id"]], "scenario": "class_incremental", "random_seed": 42},
    )
    assert client.post(f"/api/v1/task-sequences/{seq['id']}/validate").json()["valid"] is True

    exp = client.post("/api/v1/experiments", json={"name": "Naive FT Baseline", "configuration": {}}).json()
    submit = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={
            "execution_mode": "local",
            "executor_type": "sequential_cl",
            "random_seed": 42,
            "sequential_config": {
                "algorithm_id": "naive_finetuning",
                "sequence_id": seq["id"],
                "model_id": "simple_mlp",
                "optimizer": "adam",
                "learning_rate": 0.03,
                "batch_size": 10,
                "epochs_per_task": 8,
                "device": "cpu",
                "deterministic": True,
            },
        },
    )
    assert submit.status_code == 201, submit.text
    done = _wait_terminal(client, submit.json()["id"])
    assert done["status"] == "completed", done

    summary = done["result_summary"]
    assert summary["algorithm_id"] == "naive_finetuning"
    assert summary["model_init_count"] == 1
    assert summary["memory_usage"]["samples_stored"] == 0
    assert summary["accuracy_matrix"][0][1] is None  # future task NOT evaluated early
    assert summary["accuracy_matrix"][1][0] is not None
    assert summary["accuracy_matrix"][1][1] is not None

    # Persisted ResearchEvaluation endpoint
    ev_resp = client.get(f"/api/v1/runs/{done['id']}/evaluation")
    assert ev_resp.status_code == 200
    ev = ev_resp.json()
    assert ev["algorithm_id"] == "naive_finetuning"
    assert len(ev["evaluation_matrix"]) == 2
    assert len(ev["stage_metrics"]) == 2
    assert ev["stage_metrics"][0]["backward_transfer"] is None
    assert ev["stage_metrics"][1]["backward_transfer"] is not None

    # Verify task-boundary checkpoints reload cleanly with weights_only=True
    ckpts_dir = exp_dir / exp["id"] / "runs" / done["id"] / "checkpoints"
    assert (ckpts_dir / "task_0_boundary.pt").exists()
    assert (ckpts_dir / "task_1_boundary.pt").exists()
    loaded_ckpt = load_checkpoint_safely(
        checkpoint_path=ckpts_dir / "task_1_boundary.pt",
        allowed_root=ckpts_dir,
    )
    assert loaded_ckpt["hyperparameters"]["algorithm_id"] == "naive_finetuning"
    assert loaded_ckpt["hyperparameters"]["completed_task_ids"] == ["nft_t0", "nft_t1"]

    # Reject non-implemented algorithms honestly
    bad_alg = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={
            "executor_type": "sequential_cl",
            "sequential_config": {
                "algorithm_id": "adaptive_memory_v99",
                "sequence_id": seq["id"],
                "model_id": "simple_mlp",
            },
        },
    )
    assert bad_alg.status_code == 400
    assert "not implemented" in bad_alg.json()["detail"].lower()


def test_sequential_regression_naive_finetuning_runs_cleanly() -> None:
    cfg = ResearchRunConfig(
        experiment_name="Reg NFT",
        protocol_id="standard_domain_il_v1",
        algorithm_id="naive_finetuning",
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        task_sequence_id=None,
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=7,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SCRATCH_SEEDED,
        epochs_per_task=5,
        batch_size=8,
        learning_rate=0.02,
        algorithm_hyperparameters={"task_type": "regression", "input_dim": 2, "output_dim": 1, "device": "cpu"},
    )
    alg = NaiveFineTuningAlgorithm()
    alg.initialize(cfg, {})
    rng = np.random.default_rng(1)
    X = rng.uniform(-1, 1, (20, 2)).astype(np.float32)
    y = (2 * X[:, 0] - X[:, 1]).astype(np.float32)
    t0 = ResearchTask(task_index=0, task_id="r0", name="R0")
    tr = alg.train_on_task(t0, (X, y))
    assert tr.train_loss is not None
    ev = alg.evaluate_on_task(t0, (X, y), stage_index=0)
    assert ev.metadata["rmse"] >= 0.0
    assert ev.accuracy is None
