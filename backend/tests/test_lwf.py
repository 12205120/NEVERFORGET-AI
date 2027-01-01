"""Comprehensive deterministic CPU unit & API tests for Phase 3.6 Learning without Forgetting (LwF)."""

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
import torch.nn.functional as F

from app.api.routes.runs import get_execution_manager
from app.core.config import Settings, get_settings
from app.db.session import get_db, get_session_factory
from app.main import app as fastapi_app
from app.ml.checkpoint_manager import load_checkpoint_safely
from app.research.algorithms.lwf import (
    LearningWithoutForgettingAlgorithm,
    LwFError,
    compute_distillation_loss,
)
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
def lwf_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[tuple[TestClient, Path], None, None]:
    exp_dir = tmp_path / "lwf_exps"
    ds_dir = tmp_path / "lwf_ds"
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


def _make_lwf_config(
    *,
    scenario: ContinualScenario = ContinualScenario.DOMAIN_INCREMENTAL,
    task_type: str = "classification",
    output_dim: int = 3,
    class_labels: list[str] | None = None,
    temperature: float = 2.0,
    distill_weight: float = 1.5,
    seed: int = 42,
    epochs: int = 4,
    batch_size: int = 8,
    lr: float = 0.03,
) -> ResearchRunConfig:
    return ResearchRunConfig(
        experiment_name="LwF Unit Test",
        protocol_id=f"standard_{scenario.value.replace('_incremental', '_il')}_v1",
        algorithm_id="learning_without_forgetting",
        scenario=scenario,
        task_sequence_id=None,
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=seed,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SCRATCH_SEEDED,
        memory_strategy_id="lwf_teacher_snapshot",
        epochs_per_task=epochs,
        batch_size=batch_size,
        learning_rate=lr,
        algorithm_hyperparameters={
            "task_type": task_type,
            "input_dim": 2,
            "output_dim": output_dim,
            "device": "cpu",
            "class_labels": class_labels if class_labels is not None else ["c0", "c1", "c2"],
            "temperature": temperature,
            "distill_weight": distill_weight,
            "model_hyperparameters": {"hidden_dims": [16]},
        },
    )


def test_kl_distillation_math_temperature_scaling_and_detachment() -> None:
    s_logits = torch.tensor([[2.0, 0.5, -1.0], [-0.5, 1.5, 0.2]], requires_grad=True)
    t_logits = torch.tensor([[1.0, 1.0, -0.5], [0.2, 0.8, 0.4]], requires_grad=True)
    T = 3.0

    # Zero KL when logits are identical (within float32 rounding * T^2)
    kd_zero, kl_zero = compute_distillation_loss(t_logits.detach(), t_logits.detach(), temperature=T)
    assert float(kd_zero.item()) == pytest.approx(0.0, abs=1e-6)
    assert float(kl_zero.item()) == pytest.approx(0.0, abs=1e-6)

    # Exact manual KL(p_teacher^T || p_student^T) * T^2
    kd_loss, kl_raw = compute_distillation_loss(s_logits, t_logits, temperature=T, alpha=2.0)
    pt = F.softmax(t_logits.detach() / T, dim=-1)
    ps = F.softmax(s_logits.detach() / T, dim=-1)
    manual_kl = float((pt * (torch.log(pt) - torch.log(ps))).sum(dim=-1).mean().item())
    assert float(kl_raw.item()) == pytest.approx(manual_kl, rel=1e-5, abs=1e-6)
    assert float(kd_loss.item()) == pytest.approx((T * T) * manual_kl, rel=1e-5, abs=1e-6)

    # Gradients flow STRICTLY to student, NEVER to teacher logits
    kd_loss.backward()
    assert s_logits.grad is not None and torch.any(s_logits.grad != 0)
    assert t_logits.grad is None

    # Invalid temperature / alpha / shapes rejected cleanly
    with pytest.raises(LwFError):
        compute_distillation_loss(s_logits.detach(), t_logits.detach(), temperature=0.0)
    with pytest.raises(LwFError):
        compute_distillation_loss(s_logits.detach(), t_logits.detach(), temperature=2.0, alpha=-1.0)
    with pytest.raises(LwFError, match="Incompatible"):
        compute_distillation_loss(s_logits.detach()[:, :2], t_logits.detach(), temperature=2.0)
    with pytest.raises(LwFError, match="at least 2"):
        compute_distillation_loss(s_logits.detach()[:, :1], t_logits.detach()[:, :1], temperature=2.0)


def test_teacher_freeze_student_update_and_loss_combination() -> None:
    rng = np.random.default_rng(7)
    X0 = rng.normal(0.0, 1.0, (24, 2)).astype(np.float32)
    y0 = rng.integers(0, 3, 24, dtype=np.int64)
    X1 = rng.normal(1.2, 1.0, (24, 2)).astype(np.float32)
    y1 = rng.integers(0, 3, 24, dtype=np.int64)

    alg = LearningWithoutForgettingAlgorithm()
    alg.initialize(_make_lwf_config(temperature=2.5, distill_weight=2.0), {})
    assert alg.teacher is None

    # Task 0: normal supervised training, zero distillation
    tr0 = alg.train_on_task(ResearchTask(0, "t0", "Task 0"), (X0, y0))
    assert tr0.metadata["distillation_applied"] is False
    assert tr0.metadata["final_distill_loss"] == 0.0
    assert tr0.metadata["final_total_loss"] == tr0.metadata["final_supervised_loss"]

    alg.after_task_complete(ResearchTask(0, "t0", "Task 0"), (X0, y0))
    assert alg.teacher is not None
    assert alg.teacher.training is False
    teacher_before = {k: v.clone() for k, v in alg.teacher.state_dict().items()}
    student_before = {k: v.clone() for k, v in alg.model.state_dict().items()}
    for p in alg.teacher.parameters():
        assert p.requires_grad is False

    # Task 1: teacher stays IDENTICAL, student updates, distillation active
    tr1 = alg.train_on_task(
        ResearchTask(1, "t1", "Task 1"),
        (X1, y1),
        context={"output_dim": 3, "class_labels": ["c0", "c1", "c2"]},
    )
    assert tr1.metadata["distillation_applied"] is True
    assert tr1.metadata["final_distill_loss"] >= 0.0
    assert tr1.metadata["final_total_loss"] == pytest.approx(
        tr1.metadata["final_supervised_loss"] + 2.0 * tr1.metadata["final_distill_loss"],
        abs=1e-4,
    )
    for k, v in teacher_before.items():
        assert torch.equal(v, alg.teacher.state_dict()[k])
    for p in alg.teacher.parameters():
        assert p.grad is None
    assert any(not torch.equal(student_before[k], alg.model.state_dict()[k]) for k in student_before)

    # Incompatible class semantics on Task 2 MUST raise LwFError
    with pytest.raises(LwFError, match="class semantics"):
        alg.train_on_task(
            ResearchTask(2, "t2", "Task 2"),
            (X1, y1),
            context={"output_dim": 3, "class_labels": ["x", "y", "z"]},
        )

    # Evaluation isolation (weights & teacher untouched)
    s_snap = {k: v.clone() for k, v in alg.model.state_dict().items()}
    alg.evaluate_on_task(ResearchTask(0, "t0", "Task 0"), (X0, y0), stage_index=1)
    for k in s_snap:
        assert torch.equal(s_snap[k], alg.model.state_dict()[k])
    for k in teacher_before:
        assert torch.equal(teacher_before[k], alg.teacher.state_dict()[k])


def test_lwf_compatibility_rejections_determinism_cancel_and_checkpoint() -> None:
    # Disjoint Class-IL rejected
    with pytest.raises(LwFError, match="shared-output"):
        LearningWithoutForgettingAlgorithm().initialize(
            _make_lwf_config(scenario=ContinualScenario.CLASS_INCREMENTAL), {}
        )
    # Regression rejected
    with pytest.raises(LwFError, match="classification"):
        LearningWithoutForgettingAlgorithm().initialize(
            _make_lwf_config(task_type="regression", output_dim=1), {}
        )

    rng = np.random.default_rng(13)
    X0 = rng.normal(0, 1, (20, 2)).astype(np.float32)
    y0 = rng.integers(0, 3, 20, dtype=np.int64)
    X1 = rng.normal(1, 1, (20, 2)).astype(np.float32)
    y1 = rng.integers(0, 3, 20, dtype=np.int64)

    def _run_once() -> tuple[LearningWithoutForgettingAlgorithm, dict]:
        a = LearningWithoutForgettingAlgorithm()
        a.initialize(_make_lwf_config(seed=99), {})
        a.train_on_task(ResearchTask(0, "t0", "T0"), (X0, y0))
        a.after_task_complete(ResearchTask(0, "t0", "T0"), (X0, y0))
        r1 = a.train_on_task(ResearchTask(1, "t1", "T1"), (X1, y1))
        return a, r1.metadata

    a1, m1 = _run_once()
    a2, m2 = _run_once()
    assert m1["final_supervised_loss"] == m2["final_supervised_loss"]
    assert m1["final_distill_loss"] == m2["final_distill_loss"]
    for k in a1.model.state_dict():
        assert torch.equal(a1.model.state_dict()[k], a2.model.state_dict()[k])

    # Checkpoint recovery preserves frozen teacher and validates shapes
    snap = a1.save_state()
    restored = LearningWithoutForgettingAlgorithm()
    restored.initialize(_make_lwf_config(seed=1), {})
    restored.load_state(snap)
    assert restored.teacher is not None
    assert restored.teacher.training is False
    for p in restored.teacher.parameters():
        assert p.requires_grad is False
    for k in a1.teacher.state_dict():
        assert torch.equal(a1.teacher.state_dict()[k], restored.teacher.state_dict()[k])

    bad_snap = type(snap)(
        algorithm_id=snap.algorithm_id,
        last_completed_task_index=snap.last_completed_task_index,
        state_dict=snap.state_dict,
        memory_metadata=snap.memory_metadata,
        extra_metadata={
            **snap.extra_metadata,
            "lwf_state": {
                **snap.extra_metadata["lwf_state"],
                "output_dim": 99,
            },
        },
    )
    with pytest.raises(LwFError, match="Dimension mismatch"):
        restored.load_state(bad_snap)

    # Cancellation
    cancel = threading.Event()
    cancel.set()
    with pytest.raises(ExecutionCancelledError):
        restored.train_on_task(ResearchTask(2, "t2", "T2"), (X1, y1), context={"cancel_event": cancel})


def test_end_to_end_lwf_api_run_rejections_and_checkpoint_recovery(
    lwf_env: tuple[TestClient, Path],
) -> None:
    client, exp_dir = lwf_env

    def make_domain_csv(mu0: tuple[float, float], mu1: tuple[float, float], labels: tuple[str, str], seed: int) -> bytes:
        rng = np.random.default_rng(seed)
        rows = ["f1,f2,label"]
        for i in range(40):
            c = i % 2
            x1, x2 = rng.normal(mu0 if c == 0 else mu1, 0.7)
            rows.append(f"{x1:.4f},{x2:.4f},{labels[c]}")
        return ("\n".join(rows) + "\n").encode("utf-8")

    # Shared-label Domain-IL sequence (valid for LwF)
    d0 = client.post("/api/v1/datasets/upload", data={"name": "LWF_D0", "dataset_type": "classification", "target_column": "label"}, files={"file": ("d0.csv", make_domain_csv((-1.5, 0), (1.5, 0), ("neg", "pos"), 10), "text/csv")}).json()
    d1 = client.post("/api/v1/datasets/upload", data={"name": "LWF_D1", "dataset_type": "classification", "target_column": "label"}, files={"file": ("d1.csv", make_domain_csv((0, -1.5), (0, 1.5), ("neg", "pos"), 20), "text/csv")}).json()
    t0 = client.post("/api/v1/tasks", json={"task_key": "lwf_t0", "name": "LwF T0", "dataset_id": d0["id"], "dataset_version_id": d0["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    t1 = client.post("/api/v1/tasks", json={"task_key": "lwf_t1", "name": "LwF T1", "dataset_id": d1["id"], "dataset_version_id": d1["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    dseq = client.post("/api/v1/task-sequences", json={"name": "LwF Domain-IL", "scenario": "domain_incremental", "random_seed": 42, "tasks": []}).json()
    client.post(f"/api/v1/task-sequences/{dseq['id']}/members", json={"task_ids": [t0["id"], t1["id"]], "scenario": "domain_incremental", "random_seed": 42})
    assert client.post(f"/api/v1/task-sequences/{dseq['id']}/validate").json()["valid"] is True

    # Disjoint Class-IL sequence (MUST be rejected cleanly for LwF)
    c0 = client.post("/api/v1/datasets/upload", data={"name": "LWF_C0", "dataset_type": "classification", "target_column": "label"}, files={"file": ("c0.csv", make_domain_csv((-2, -2), (2, -2), ("a", "b"), 30), "text/csv")}).json()
    c1 = client.post("/api/v1/datasets/upload", data={"name": "LWF_C1", "dataset_type": "classification", "target_column": "label"}, files={"file": ("c1.csv", make_domain_csv((-2, 2), (2, 2), ("c", "d"), 40), "text/csv")}).json()
    ct0 = client.post("/api/v1/tasks", json={"task_key": "lwf_c0", "name": "C0", "dataset_id": c0["id"], "dataset_version_id": c0["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    ct1 = client.post("/api/v1/tasks", json={"task_key": "lwf_c1", "name": "C1", "dataset_id": c1["id"], "dataset_version_id": c1["current_version_id"], "task_type": "classification", "feature_columns": ["f1", "f2"], "target_column": "label"}).json()
    cseq = client.post("/api/v1/task-sequences", json={"name": "LwF Class-IL", "scenario": "class_incremental", "random_seed": 42, "tasks": []}).json()
    client.post(f"/api/v1/task-sequences/{cseq['id']}/members", json={"task_ids": [ct0["id"], ct1["id"]], "scenario": "class_incremental", "random_seed": 42})
    assert client.post(f"/api/v1/task-sequences/{cseq['id']}/validate").json()["valid"] is True

    exp = client.post("/api/v1/experiments", json={"name": "LwF Exp", "configuration": {}}).json()

    # Reject disjoint Class-IL -> 400
    bad_scen = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"executor_type": "sequential_cl", "sequential_config": {"algorithm_id": "learning_without_forgetting", "sequence_id": cseq["id"]}},
    )
    assert bad_scen.status_code == 400

    # Reject invalid temperature -> 400/422
    bad_temp = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"executor_type": "sequential_cl", "sequential_config": {"algorithm_id": "learning_without_forgetting", "sequence_id": dseq["id"], "temperature": -1.0}},
    )
    assert bad_temp.status_code in {400, 422}

    # Valid Domain-IL LwF run
    sub = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={
            "executor_type": "sequential_cl",
            "random_seed": 42,
            "sequential_config": {
                "algorithm_id": "learning_without_forgetting",
                "sequence_id": dseq["id"],
                "model_id": "simple_mlp",
                "optimizer": "adam",
                "learning_rate": 0.02,
                "batch_size": 10,
                "epochs_per_task": 8,
                "device": "cpu",
                "deterministic": True,
                "temperature": 2.0,
                "distill_weight": 1.0,
            },
        },
    )
    assert sub.status_code == 201, sub.text
    done = _wait_terminal(client, sub.json()["id"])
    assert done["status"] == "completed", done

    summary = done["result_summary"]
    assert summary["algorithm_id"] == "learning_without_forgetting"
    assert summary["memory_usage"]["samples_stored"] == 0
    assert summary["lwf_state"]["has_frozen_teacher"] is True
    assert summary["lwf_state"]["teacher_state_bytes"] > 0
    assert summary["per_task_training"][0]["distillation_applied"] is False
    assert summary["per_task_training"][0]["teacher_checkpoint_name"] is None
    assert summary["per_task_training"][1]["distillation_applied"] is True
    assert summary["per_task_training"][1]["teacher_checkpoint_name"] == "task_0_boundary.pt"
    assert summary["per_task_training"][1]["student_checkpoint_name"] == "task_1_boundary.pt"

    ev = client.get(f"/api/v1/runs/{done['id']}/evaluation")
    assert ev.status_code == 200
    assert ev.json()["memory_strategy_id"] == "lwf_teacher_snapshot"
    assert "lwf_state" in ev.json()["protocol_snapshot"]

    # Reload task-boundary checkpoint with weights_only=True
    ckpts_dir = exp_dir / exp["id"] / "runs" / done["id"] / "checkpoints"
    ckpt = load_checkpoint_safely(checkpoint_path=ckpts_dir / "task_1_boundary.pt", allowed_root=ckpts_dir)
    assert ckpt["hyperparameters"]["algorithm_id"] == "learning_without_forgetting"
    assert ckpt["hyperparameters"]["lwf_state"]["teacher_state_dict"] is not None
