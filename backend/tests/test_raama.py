"""Comprehensive deterministic CPU unit & API tests for Phase 3.8 RAAMA."""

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
from app.research.algorithms.raama import RiskAwareAdaptiveMemoryAlgorithm
from app.research.core.abstractions import (
    ContinualScenario,
    ModelInitPolicy,
    ResearchRunConfig,
)
from app.research.memory.adaptive_allocation import (
    AblationConfig,
    AllocationError,
    ForgettingRiskEstimator,
    RandomAllocationPolicy,
    RiskAwareAllocationPolicy,
    UniformAllocationPolicy,
)
from app.research.memory.replay_buffer import ReplayBuffer
from app.research.tasks.task_definition import ResearchTask
from app.services.execution_manager import LocalExecutionManager
from app.services.run_lifecycle import TERMINAL_RUN_STATUSES


def test_risk_estimator_direction_smoothing_zero_risk_and_age() -> None:
    cfg = AblationConfig(risk_smoothing_beta=0.5, enable_task_age=True, task_age_weight=0.1)
    est = ForgettingRiskEstimator(cfg, metric_direction="higher_is_better")
    est.register_task("t0", 0)

    # First degradation: 0.90 -> 0.50 => d=0.40 (initializes EMA directly)
    r1 = est.update(task_id="t0", stage_index=1, p_before=0.90, p_after=0.50, probe_sample_count=10)
    assert r1["observed_degradation"] == pytest.approx(0.40)
    assert r1["smoothed_risk"] == pytest.approx(0.40)
    assert r1["task_age"] == 1
    assert r1["effective_risk_score"] == pytest.approx(0.40 + 0.1 * np.log1p(1), abs=1e-5)

    # Second degradation: 0.60 -> 0.80 => improvement clamps to 0.0; EMA = 0.5*0.4 + 0.5*0 = 0.2
    r2 = est.update(task_id="t0", stage_index=2, p_before=0.60, p_after=0.80, probe_sample_count=10)
    assert r2["observed_degradation"] == 0.0
    assert r2["smoothed_risk"] == pytest.approx(0.20)

    # Lower-is-better RMSE direction: 0.2 -> 0.7 => degradation 0.5
    est_lo = ForgettingRiskEstimator(AblationConfig(), metric_direction="lower_is_better")
    rl = est_lo.update(task_id="reg0", stage_index=1, p_before=0.2, p_after=0.7, probe_sample_count=8, metric_name="rmse")
    assert rl["observed_degradation"] == pytest.approx(0.5)

    # Invalid config rejected cleanly
    with pytest.raises(AllocationError):
        AblationConfig(risk_smoothing_beta=1.2).validate()
    with pytest.raises(AllocationError):
        AblationConfig(min_quota_per_task=5, max_quota_per_task=3).validate()


def test_hand_calculated_integer_allocations_bounds_and_tie_breaking() -> None:
    # Uniform B=10 across 3 tasks => [4, 3, 3] lexicographically
    u_q, _ = UniformAllocationPolicy().compute_quotas(
        task_ids=["t0", "t1", "t2"],
        total_budget=10,
        risk_scores={},
        config=AblationConfig(min_quota_per_task=1),
    )
    assert u_q == {"t0": 4, "t1": 3, "t2": 3}
    assert sum(u_q.values()) == 10

    # Hand-calculated risk-aware: B=20, min=2, epsilon=0.0, sensitivity=1.0, risks={t0: 3, t1: 1}
    # min allocates 4, remaining=16 => 3/4 * 16 = 12 for t0, 4 for t1 => {t0: 14, t1: 6}
    ra_q, _ = RiskAwareAllocationPolicy().compute_quotas(
        task_ids=["t0", "t1"],
        total_budget=20,
        risk_scores={"t0": 3.0, "t1": 1.0},
        config=AblationConfig(min_quota_per_task=2, epsilon=1e-9, risk_sensitivity=1.0),
    )
    assert ra_q == {"t0": 14, "t1": 6}
    assert sum(ra_q.values()) == 20

    # Max quota enforcement with slack redistribution: B=20, max=10 => {t0: 10, t1: 10}
    capped_q, _ = RiskAwareAllocationPolicy().compute_quotas(
        task_ids=["t0", "t1"],
        total_budget=20,
        risk_scores={"t0": 9.0, "t1": 0.1},
        config=AblationConfig(min_quota_per_task=1, max_quota_per_task=10),
    )
    assert capped_q == {"t0": 10, "t1": 10}

    # Budget smaller than n * min_quota never exceeds B
    tiny_q, _ = RiskAwareAllocationPolicy().compute_quotas(
        task_ids=["t0", "t1", "t2", "t3"],
        total_budget=2,
        risk_scores={"t0": 0.1, "t1": 0.9, "t2": 0.2, "t3": 0.8},
        config=AblationConfig(min_quota_per_task=2),
    )
    assert sum(tiny_q.values()) <= 2
    assert tiny_q["t1"] == 1 and tiny_q["t3"] == 1

    # Random policy determinism
    rq1, _ = RandomAllocationPolicy().compute_quotas(
        task_ids=["t0", "t1", "t2"], total_budget=15, risk_scores={}, config=AblationConfig(), rng=np.random.default_rng(7)
    )
    rq2, _ = RandomAllocationPolicy().compute_quotas(
        task_ids=["t0", "t1", "t2"], total_budget=15, risk_scores={}, config=AblationConfig(), rng=np.random.default_rng(7)
    )
    assert rq1 == rq2 and sum(rq1.values()) <= 15


def test_dynamic_buffer_budget_eviction_and_irreversibility() -> None:
    buf = ReplayBuffer(max_capacity=12, selection_strategy="random_per_task", input_dim=2, seed=42)
    X0 = np.zeros((20, 2), dtype=np.float32)
    y0 = np.zeros(20, dtype=np.int64)
    buf.insert_task_with_quota(0, (X0, y0), task_id="t0", quota=12)
    assert len(buf) == 12

    ev = buf.rebalance_to_quotas({"t0": 5, "t1": 7}, stage_index=1, reason="risk_shift")
    assert ev["evicted_total"] == 7
    assert buf.per_task_counts() == {"t0": 5}
    assert len(buf) == 5

    # Expanding t0 quota later CANNOT magically recover evicted samples (no hidden pool!)
    buf.rebalance_to_quotas({"t0": 10, "t1": 2}, stage_index=2, reason="cannot_recover")
    assert buf.per_task_counts() == {"t0": 5}
    assert len(buf) <= 12


def test_raama_determinism_checkpoint_recovery_and_probe_isolation() -> None:
    def _build(seed: int, policy: str = "risk_aware") -> RiskAwareAdaptiveMemoryAlgorithm:
        alg = RiskAwareAdaptiveMemoryAlgorithm()
        cfg = ResearchRunConfig(
            experiment_name="RAAMA Unit",
            protocol_id="standard_domain_il_v1",
            algorithm_id="risk_aware_adaptive_memory",
            scenario=ContinualScenario.DOMAIN_INCREMENTAL,
            task_sequence_id=None,
            dataset_id=None,
            model_id="simple_mlp",
            random_seed=seed,
            deterministic=True,
            model_init_policy=ModelInitPolicy.SCRATCH_SEEDED,
            memory_strategy_id=f"raama_{policy}",
            memory_budget_samples=16,
            epochs_per_task=4,
            batch_size=8,
            learning_rate=0.02,
            algorithm_hyperparameters={
                "task_type": "classification",
                "input_dim": 2,
                "output_dim": 2,
                "device": "cpu",
                "memory_capacity": 16,
                "replay_ratio": 0.5,
                "ablation": {"policy_type": policy, "risk_sensitivity": 1.5, "min_quota_per_task": 2},
            },
        )
        alg.initialize(cfg, {})
        return alg

    rng = np.random.default_rng(1)
    t0 = (rng.normal([-1, 0], 0.5, (24, 2)).astype(np.float32), np.zeros(24, dtype=np.int64))
    t1 = (rng.normal([1, 0], 0.5, (24, 2)).astype(np.float32), np.ones(24, dtype=np.int64))

    a1, a2 = _build(42), _build(42)
    for a in (a1, a2):
        a.train_on_task(ResearchTask(0, "t0", "T0"), t0)
        a.after_task_complete(ResearchTask(0, "t0", "T0"), t0)
        a.train_on_task(ResearchTask(1, "t1", "T1"), t1)
        a.after_task_complete(ResearchTask(1, "t1", "T1"), t1)
        assert len(a.replay_buffer) <= 16

    assert a1.replay_buffer.per_task_counts() == a2.replay_buffer.per_task_counts()
    assert a1.risk_estimator.history == a2.risk_estimator.history

    # Probe measurement MUST NOT modify model parameters
    w_before = {k: v.clone() for k, v in a1.model.state_dict().items()}
    a1._measure_retained_probes(2)
    for k in w_before:
        assert torch.equal(w_before[k], a1.model.state_dict()[k])

    # Checkpoint recovery preserves quotas, risk history & buffer strictly
    snap = a1.save_state()
    restored = _build(99)
    restored.load_state(snap)
    assert restored.replay_buffer.per_task_counts() == a1.replay_buffer.per_task_counts()
    assert restored.risk_estimator.history == a1.risk_estimator.history
    assert restored.replay_buffer.allocation_history == a1.replay_buffer.allocation_history


@pytest.fixture()
def raama_env(sqlite_engine: Engine, tmp_path: Path) -> Generator[tuple[TestClient, Path], None, None]:
    exp_dir = tmp_path / "raama_exps"
    ds_dir = tmp_path / "raama_ds"
    exp_dir.mkdir(parents=True, exist_ok=True)
    ds_dir.mkdir(parents=True, exist_ok=True)
    settings = Settings(
        DATABASE_URL="sqlite:///:memory:",
        DATASET_STORAGE_DIR=str(ds_dir),
        EXPERIMENT_STORAGE_DIR=str(exp_dir),
        MAX_CONCURRENT_RUNS=2,
        ML_MAX_EPOCHS=50,
        ML_MAX_BATCH_SIZE=128,
        ML_MAX_DATASET_SAMPLES=1000,
    )
    sf = sessionmaker(bind=sqlite_engine, autoflush=False, autocommit=False, expire_on_commit=False, class_=Session)
    manager = LocalExecutionManager(max_workers=2)

    def _db():
        db = sf()
        try:
            yield db
        finally:
            db.close()

    fastapi_app.dependency_overrides[get_db] = _db
    fastapi_app.dependency_overrides[get_session_factory] = lambda: sf
    fastapi_app.dependency_overrides[get_settings] = lambda: settings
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


def test_end_to_end_raama_api_run_and_checkpoint(raama_env: tuple[TestClient, Path]) -> None:
    client, exp_dir = raama_env

    def make_csv(mu0: tuple[float, float], mu1: tuple[float, float], seed: int) -> bytes:
        rng = np.random.default_rng(seed)
        rows = ["f1,f2,label"]
        for i in range(36):
            c = i % 2
            x1, x2 = rng.normal(mu0 if c == 0 else mu1, 0.7)
            rows.append(f"{x1:.4f},{x2:.4f},{'a' if c == 0 else 'b'}")
        return ("\n".join(rows) + "\n").encode("utf-8")

    d0 = client.post("/api/v1/datasets/upload", data={"name": "R0", "dataset_type": "classification", "target_column": "label"}, files={"file": ("r0.csv", make_csv((-1.5, 0), (1.5, 0), 1), "text/csv")}).json()
    d1 = client.post("/api/v1/datasets/upload", data={"name": "R1", "dataset_type": "classification", "target_column": "label"}, files={"file": ("r1.csv", make_csv((1.5, -1), (-1.5, 1), 2), "text/csv")}).json()
    t0 = client.post("/api/v1/tasks", json={"task_key": "ra_t0", "name": "RA T0", "dataset_id": d0["id"], "dataset_version_id": d0["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    t1 = client.post("/api/v1/tasks", json={"task_key": "ra_t1", "name": "RA T1", "dataset_id": d1["id"], "dataset_version_id": d1["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    seq = client.post("/api/v1/task-sequences", json={"name": "RAAMA Domain-IL", "scenario": "domain_incremental", "random_seed": 42, "tasks": []}).json()
    client.post(f"/api/v1/task-sequences/{seq['id']}/members", json={"task_ids": [t0["id"], t1["id"]], "scenario": "domain_incremental", "random_seed": 42})
    assert client.post(f"/api/v1/task-sequences/{seq['id']}/validate").json()["valid"] is True

    exp = client.post("/api/v1/experiments", json={"name": "RAAMA Exp", "configuration": {}}).json()
    sub = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={
            "executor_type": "sequential_cl",
            "random_seed": 42,
            "sequential_config": {
                "algorithm_id": "risk_aware_adaptive_memory",
                "sequence_id": seq["id"],
                "model_id": "simple_mlp",
                "epochs_per_task": 5,
                "batch_size": 10,
                "learning_rate": 0.02,
                "device": "cpu",
                "memory_capacity": 16,
                "replay_ratio": 0.5,
                "policy_type": "risk_aware",
                "risk_sensitivity": 1.0,
                "risk_smoothing_beta": 0.5,
                "min_quota_per_task": 2,
            },
        },
    )
    assert sub.status_code == 201, sub.text
    run_id = sub.json()["id"]
    term = {s.value for s in TERMINAL_RUN_STATUSES}
    deadline = time.monotonic() + 25.0
    done = {}
    while time.monotonic() < deadline:
        done = client.get(f"/api/v1/runs/{run_id}").json()
        if done["status"] in term:
            break
        time.sleep(0.05)
    assert done["status"] == "completed", done
    rs = done["result_summary"]["raama_state"]
    assert rs["buffer_stats"]["occupancy"] <= 16
    assert len(rs["allocation_history"]) == 2
    assert len(rs["risk_history"]) >= 1

    ckpts_dir = exp_dir / exp["id"] / "runs" / run_id / "checkpoints"
    ckpt = load_checkpoint_safely(checkpoint_path=ckpts_dir / "task_1_boundary.pt", allowed_root=ckpts_dir)
    assert ckpt["hyperparameters"]["algorithm_id"] == "risk_aware_adaptive_memory"
    assert "raama_state" in ckpt["hyperparameters"]
