"""Comprehensive CPU unit & end-to-end tests for Phase 3.5 Elastic Weight Consolidation (EWC)."""

from collections.abc import Generator
from pathlib import Path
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
from app.research.algorithms.ewc import EWCAlgorithm, EWCError
from app.research.core.abstractions import (
    ContinualScenario,
    ModelInitPolicy,
    ResearchRunConfig,
)
from app.research.tasks.task_definition import ResearchTask
from app.services.execution_adapter import ExecutionCancelledError
from app.services.execution_manager import LocalExecutionManager
from app.services.run_lifecycle import TERMINAL_RUN_STATUSES


@pytest.fixture()
def ewc_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[tuple[TestClient, Path], None, None]:
    exp_dir = tmp_path / "ewc_exps"
    ds_dir = tmp_path / "ewc_ds"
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


def _make_ewc_config(
    *,
    strategy: str = "separate",
    ewc_lambda: float = 50.0,
    online_decay: float = 0.8,
    fisher_samples: int | None = None,
    task_type: str = "classification",
    model_id: str = "logistic_regression",
    input_dim: int = 2,
    output_dim: int = 2,
    seed: int = 42,
    epochs: int = 4,
    batch_size: int = 8,
    lr: float = 0.05,
) -> ResearchRunConfig:
    return ResearchRunConfig(
        experiment_name="EWC Unit Test",
        protocol_id="standard_class_il_v1",
        algorithm_id="ewc",
        scenario=ContinualScenario.CLASS_INCREMENTAL,
        task_sequence_id=None,
        dataset_id=None,
        model_id=model_id,
        random_seed=seed,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SCRATCH_SEEDED,
        memory_strategy_id=f"ewc_{strategy}",
        epochs_per_task=epochs,
        batch_size=batch_size,
        learning_rate=lr,
        algorithm_hyperparameters={
            "task_type": task_type,
            "input_dim": input_dim,
            "output_dim": output_dim,
            "device": "cpu",
            "ewc_strategy": strategy,
            "ewc_lambda": ewc_lambda,
            "online_decay": online_decay,
            "fisher_samples": fisher_samples,
        },
    )


def test_empirical_fisher_matches_manual_computation_and_preserves_state() -> None:
    alg = EWCAlgorithm()
    alg.initialize(_make_ewc_config(model_id="logistic_regression", input_dim=2, output_dim=2), {})
    alg.model.train()

    X = np.array([[1.0, -0.5], [-0.8, 1.2], [0.3, 0.7], [-1.1, -0.4]], dtype=np.float32)
    y = np.array([0, 1, 0, 1], dtype=np.int64)
    w_before = {k: v.clone() for k, v in alg.model.state_dict().items()}

    # Compute exact reference per-example squared NLL gradient mean
    ref_fisher = {n: torch.zeros_like(p) for n, p in alg.model.named_parameters() if p.requires_grad}
    crit = torch.nn.CrossEntropyLoss(reduction="sum")
    for i in range(len(X)):
        alg.model.zero_grad(set_to_none=True)
        out = alg.model(torch.from_numpy(X[i : i + 1]))
        loss = crit(out, torch.from_numpy(y[i : i + 1]))
        loss.backward()
        for n, p in alg.model.named_parameters():
            if p.requires_grad and p.grad is not None:
                ref_fisher[n] += p.grad.detach() ** 2
    for n in ref_fisher:
        ref_fisher[n] /= float(len(X))

    alg.model.train()
    fisher, meta = alg.estimate_empirical_fisher((X, y), seed=42)

    # Model training mode restored & weights untouched
    assert alg.model.training is True
    for k in w_before:
        assert torch.equal(w_before[k], alg.model.state_dict()[k])

    assert meta["num_samples_used"] == 4
    assert meta["estimation_seconds"] >= 0.0
    for n in ref_fisher:
        assert torch.allclose(fisher[n], ref_fisher[n], atol=1e-6, rtol=1e-5)
        assert torch.all(torch.isfinite(fisher[n]))
        assert torch.all(fisher[n] >= 0.0)


def test_ewc_penalty_zero_before_first_task_and_autograd_detached_anchors() -> None:
    alg = EWCAlgorithm()
    alg.initialize(_make_ewc_config(ewc_lambda=10.0), {})

    # Before any task completes, penalty MUST be zero
    assert float(alg.compute_penalty().item()) == 0.0

    X = np.array([[1.0, 0.0], [0.0, 1.0], [-1.0, 0.0], [0.0, -1.0]], dtype=np.float32)
    y = np.array([0, 0, 1, 1], dtype=np.int64)
    t0 = ResearchTask(0, "t0", "Task 0")
    alg.after_task_complete(t0, (X, y))

    # At anchor theta == theta^*, penalty is exactly 0
    assert float(alg.compute_penalty().item()) == pytest.approx(0.0, abs=1e-9)

    # Perturb weights by a known delta and verify exact quadratic penalty & gradients
    with torch.no_grad():
        for p in alg.model.parameters():
            p.add_(0.25)

    entry = alg._separate_entries[0]
    expected = 0.0
    for name, p in alg.model.named_parameters():
        diff = p.detach() - entry["anchor"][name]
        expected += float((entry["fisher"][name] * diff * diff).sum().item())
        assert entry["fisher"][name].requires_grad is False
        assert entry["anchor"][name].requires_grad is False
        assert entry["fisher"][name].grad is None
        assert entry["anchor"][name].grad is None
    expected *= 0.5 * 10.0

    alg.model.zero_grad(set_to_none=True)
    pen = alg.compute_penalty()
    assert float(pen.item()) == pytest.approx(expected, rel=1e-5, abs=1e-7)
    pen.backward()
    for name, p in alg.model.named_parameters():
        expected_grad = 10.0 * entry["fisher"][name] * (p.detach() - entry["anchor"][name])
        assert p.grad is not None
        assert torch.allclose(p.grad, expected_grad, atol=1e-5, rtol=1e-4)


def test_separate_vs_online_memory_growth_and_decay_formula() -> None:
    X0 = np.array([[1.0, 0.5], [-1.0, -0.5], [0.8, 0.2], [-0.9, -0.1]], dtype=np.float32)
    y0 = np.array([0, 1, 0, 1], dtype=np.int64)
    X1 = np.array([[0.2, 1.1], [-0.3, -1.2], [0.5, 0.9], [-0.6, -0.8]], dtype=np.float32)
    y1 = np.array([1, 0, 1, 0], dtype=np.int64)

    sep = EWCAlgorithm()
    sep.initialize(_make_ewc_config(strategy="separate"), {})
    sep.after_task_complete(ResearchTask(0, "t0", "T0"), (X0, y0))
    b0_sep = sep.ewc_state_bytes()
    sep.after_task_complete(ResearchTask(1, "t1", "T1"), (X1, y1))
    b1_sep = sep.ewc_state_bytes()
    assert b0_sep > 0
    assert b1_sep == 2 * b0_sep  # O(T) growth

    onl = EWCAlgorithm()
    onl.initialize(_make_ewc_config(strategy="online", online_decay=0.5), {})
    onl.after_task_complete(ResearchTask(0, "t0", "T0"), (X0, y0))
    b0_onl = onl.ewc_state_bytes()
    f0 = {k: v.clone() for k, v in onl._online_fisher.items()} if onl._online_fisher else {}
    f1_direct, _ = onl.estimate_empirical_fisher((X1, y1), seed=43)
    onl.after_task_complete(ResearchTask(1, "t1", "T1"), (X1, y1))
    b1_onl = onl.ewc_state_bytes()
    assert b1_onl == b0_onl  # O(1) constant state size!
    assert onl._online_fisher is not None
    for k in f0:
        assert torch.allclose(onl._online_fisher[k], 0.5 * f0[k] + f1_direct[k], atol=1e-6)


def test_frozen_params_regression_rejection_eval_isolation_and_cancel() -> None:
    # Regression must be rejected explicitly
    reg = EWCAlgorithm()
    with pytest.raises(EWCError, match="classification"):
        reg.initialize(_make_ewc_config(task_type="regression", output_dim=1), {})

    # Frozen parameter handling
    alg = EWCAlgorithm()
    alg.initialize(_make_ewc_config(model_id="simple_mlp", input_dim=2, output_dim=2), {})
    for name, p in alg.model.named_parameters():
        if name.startswith("net.0"):
            p.requires_grad = False
    X = np.array([[1.0, 0.2], [-0.5, 0.9], [0.4, -0.7], [-1.0, -0.3]], dtype=np.float32)
    y = np.array([0, 1, 0, 1], dtype=np.int64)
    t0 = ResearchTask(0, "t0", "T0")
    tr0 = alg.train_on_task(t0, (X, y))
    assert tr0.metadata["ewc_penalty_applied"] is False
    alg.after_task_complete(t0, (X, y))
    assert not any(k.startswith("net.0") for k in alg._separate_entries[0]["fisher"])

    # Evaluation isolation
    w_before = {k: v.clone() for k, v in alg.model.state_dict().items()}
    s_before = alg.ewc_state_summary()
    alg.evaluate_on_task(t0, (X, y), stage_index=0)
    for k in w_before:
        assert torch.equal(w_before[k], alg.model.state_dict()[k])
    assert alg.ewc_state_summary() == s_before

    # Cancellation
    cancel = __import__("threading").Event()
    cancel.set()
    with pytest.raises(ExecutionCancelledError):
        alg.train_on_task(ResearchTask(1, "t1", "T1"), (X, y), context={"cancel_event": cancel})

    # Checkpoint load validation rejects shape mismatch
    snap = alg.save_state()
    bad_snap = type(snap)(
        algorithm_id=snap.algorithm_id,
        last_completed_task_index=snap.last_completed_task_index,
        state_dict=snap.state_dict,
        memory_metadata=snap.memory_metadata,
        extra_metadata={
            **snap.extra_metadata,
            "ewc_state": {
                **snap.extra_metadata["ewc_state"],
                "separate_entries": [
                    {
                        "task_id": "t0",
                        "fisher": {
                            k: torch.zeros(1) if i == 0 else v
                            for i, (k, v) in enumerate(snap.extra_metadata["ewc_state"]["separate_entries"][0]["fisher"].items())
                        },
                        "anchor": snap.extra_metadata["ewc_state"]["separate_entries"][0]["anchor"],
                        "num_samples": 4,
                    }
                ],
            },
        },
    )
    with pytest.raises(EWCError, match="shape mismatch"):
        alg.load_state(bad_snap)


def test_end_to_end_ewc_separate_and_online_api_runs_and_regression_reject(
    ewc_env: tuple[TestClient, Path],
) -> None:
    client, exp_dir = ewc_env

    def make_cls_csv(labels: tuple[str, str], centers: tuple[tuple[float, float], tuple[float, float]], seed: int) -> bytes:
        rng = np.random.default_rng(seed)
        rows = ["f1,f2,label"]
        for i in range(40):
            c = i % 2
            x1, x2 = rng.normal(centers[c], 0.35)
            rows.append(f"{x1:.4f},{x2:.4f},{labels[c]}")
        return ("\n".join(rows) + "\n").encode("utf-8")

    def make_reg_csv(seed: int) -> bytes:
        rng = np.random.default_rng(seed)
        rows = ["f1,f2,target"]
        for _ in range(30):
            x1, x2 = rng.uniform(-1, 1, 2)
            rows.append(f"{x1:.4f},{x2:.4f},{x1 + 2 * x2:.4f}")
        return ("\n".join(rows) + "\n").encode("utf-8")

    ds0 = client.post(
        "/api/v1/datasets/upload",
        data={"name": "EWC_T0", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("ewc0.csv", make_cls_csv(("c0", "c1"), ((-2, -2), (2, -2)), 10), "text/csv")},
    ).json()
    ds1 = client.post(
        "/api/v1/datasets/upload",
        data={"name": "EWC_T1", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("ewc1.csv", make_cls_csv(("c2", "c3"), ((-2, 2), (2, 2)), 20), "text/csv")},
    ).json()
    t0 = client.post("/api/v1/tasks", json={"task_key": "ewc_t0", "name": "EWC T0", "dataset_id": ds0["id"], "dataset_version_id": ds0["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    t1 = client.post("/api/v1/tasks", json={"task_key": "ewc_t1", "name": "EWC T1", "dataset_id": ds1["id"], "dataset_version_id": ds1["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    seq = client.post("/api/v1/task-sequences", json={"name": "EWC Class-IL", "scenario": "class_incremental", "random_seed": 42, "tasks": []}).json()
    client.post(f"/api/v1/task-sequences/{seq['id']}/members", json={"task_ids": [t0["id"], t1["id"]], "scenario": "class_incremental", "random_seed": 42})
    assert client.post(f"/api/v1/task-sequences/{seq['id']}/validate").json()["valid"] is True

    # Regression sequence rejected cleanly with 400
    rds0 = client.post("/api/v1/datasets/upload", data={"name": "REG0", "dataset_type": "regression", "target_column": "target"}, files={"file": ("r0.csv", make_reg_csv(1), "text/csv")}).json()
    rds1 = client.post("/api/v1/datasets/upload", data={"name": "REG1", "dataset_type": "regression", "target_column": "target"}, files={"file": ("r1.csv", make_reg_csv(2), "text/csv")}).json()
    rt0 = client.post("/api/v1/tasks", json={"task_key": "rt0", "name": "RT0", "dataset_id": rds0["id"], "dataset_version_id": rds0["current_version_id"], "task_type": "regression", "feature_columns": ["f1", "f2"], "target_column": "target"}).json()
    rt1 = client.post("/api/v1/tasks", json={"task_key": "rt1", "name": "RT1", "dataset_id": rds1["id"], "dataset_version_id": rds1["current_version_id"], "task_type": "regression", "feature_columns": ["f1", "f2"], "target_column": "target"}).json()
    rseq = client.post("/api/v1/task-sequences", json={"name": "REG Seq", "scenario": "domain_incremental", "random_seed": 42, "tasks": []}).json()
    client.post(f"/api/v1/task-sequences/{rseq['id']}/members", json={"task_ids": [rt0["id"], rt1["id"]], "scenario": "domain_incremental", "random_seed": 42})
    assert client.post(f"/api/v1/task-sequences/{rseq['id']}/validate").json()["valid"] is True

    exp = client.post("/api/v1/experiments", json={"name": "EWC Exp", "configuration": {}}).json()

    # Invalid strategy -> 400
    bad_strat = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"executor_type": "sequential_cl", "sequential_config": {"algorithm_id": "ewc", "sequence_id": seq["id"], "ewc_strategy": "magic"}},
    )
    assert bad_strat.status_code == 400

    # Regression rejected -> 400
    bad_reg = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"executor_type": "sequential_cl", "sequential_config": {"algorithm_id": "ewc", "sequence_id": rseq["id"], "ewc_strategy": "separate"}},
    )
    assert bad_reg.status_code == 400

    # Separate EWC end-to-end
    sub_sep = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={
            "executor_type": "sequential_cl",
            "random_seed": 42,
            "sequential_config": {
                "algorithm_id": "ewc",
                "sequence_id": seq["id"],
                "model_id": "simple_mlp",
                "optimizer": "adam",
                "learning_rate": 0.03,
                "batch_size": 10,
                "epochs_per_task": 8,
                "device": "cpu",
                "deterministic": True,
                "ewc_strategy": "separate",
                "ewc_lambda": 100.0,
            },
        },
    )
    assert sub_sep.status_code == 201, sub_sep.text
    done_sep = _wait_terminal(client, sub_sep.json()["id"])
    assert done_sep["status"] == "completed", done_sep
    assert done_sep["result_summary"]["algorithm_id"] == "ewc"
    assert done_sep["result_summary"]["memory_usage"]["samples_stored"] == 0
    assert done_sep["result_summary"]["ewc_state"]["stored_task_estimates"] == 2
    assert done_sep["result_summary"]["ewc_state"]["ewc_state_bytes"] > 0

    ev_sep = client.get(f"/api/v1/runs/{done_sep['id']}/evaluation")
    assert ev_sep.status_code == 200
    assert ev_sep.json()["memory_strategy_id"] == "ewc_separate"
    assert "ewc_state" in ev_sep.json()["protocol_snapshot"]

    # Reload task-boundary checkpoint with weights_only=True
    ckpts_dir = exp_dir / exp["id"] / "runs" / done_sep["id"] / "checkpoints"
    ckpt = load_checkpoint_safely(checkpoint_path=ckpts_dir / "task_1_boundary.pt", allowed_root=ckpts_dir)
    assert ckpt["hyperparameters"]["algorithm_id"] == "ewc"
    assert len(ckpt["hyperparameters"]["ewc_state"]["separate_entries"]) == 2

    # Online EWC end-to-end
    sub_onl = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={
            "executor_type": "sequential_cl",
            "random_seed": 42,
            "sequential_config": {
                "algorithm_id": "ewc",
                "sequence_id": seq["id"],
                "model_id": "simple_mlp",
                "optimizer": "adam",
                "learning_rate": 0.03,
                "batch_size": 10,
                "epochs_per_task": 8,
                "device": "cpu",
                "deterministic": True,
                "ewc_strategy": "online",
                "ewc_lambda": 100.0,
                "online_decay": 0.9,
                "fisher_samples": 16,
            },
        },
    )
    assert sub_onl.status_code == 201, sub_onl.text
    done_onl = _wait_terminal(client, sub_onl.json()["id"])
    assert done_onl["status"] == "completed", done_onl
    assert done_onl["result_summary"]["ewc_state"]["stored_task_estimates"] == 1
    assert done_onl["result_summary"]["ewc_state"]["ewc_state_bytes"] * 2 == done_sep["result_summary"]["ewc_state"]["ewc_state_bytes"]
    assert done_onl["result_summary"]["ewc_state"]["fisher_history"][0]["num_samples_used"] == 16
