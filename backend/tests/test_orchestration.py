"""Isolated tests for Phase 2.5 experiment orchestration, lifecycle, and artifacts."""

from collections.abc import Generator
from pathlib import Path
import time
import uuid

from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.api.routes.runs import get_execution_manager
from app.core.config import Settings, get_settings
from app.db.base import Base
from app.db.session import get_db, get_session_factory
import app.models  # noqa: F401
from app.main import app as fastapi_app
from app.models.experiment_run import ExperimentRun, RunStatus
from app.services.execution_manager import LocalExecutionManager
from app.services.run_lifecycle import (
    InvalidRunTransitionError,
    TERMINAL_RUN_STATUSES,
    ensure_valid_transition,
)


def _make_orch_env(
    sqlite_engine: Engine,
    tmp_path: Path,
    *,
    max_concurrent_runs: int = 2,
    step_delay_ms: int = 25,
    max_log_lines: int = 50,
) -> Generator[
    tuple[TestClient, sessionmaker[Session], LocalExecutionManager, Path, Path],
    None,
    None,
]:
    exp_dir = tmp_path / "managed_experiments"
    ds_dir = tmp_path / "managed_datasets"
    exp_dir.mkdir(parents=True, exist_ok=True)
    ds_dir.mkdir(parents=True, exist_ok=True)

    test_settings = Settings(
        DATABASE_URL="sqlite:///:memory:",
        DATASET_STORAGE_DIR=str(ds_dir),
        EXPERIMENT_STORAGE_DIR=str(exp_dir),
        MAX_CONCURRENT_RUNS=max_concurrent_runs,
        MAX_LOG_LINES_PER_REQUEST=max_log_lines,
        ORCHESTRATION_TEST_STEP_DELAY_MS=step_delay_ms,
    )
    testing_session_local = sessionmaker(
        bind=sqlite_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        class_=Session,
    )
    manager = LocalExecutionManager(max_workers=max_concurrent_runs)

    def _override_get_db() -> Generator[Session, None, None]:
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    fastapi_app.dependency_overrides[get_db] = _override_get_db
    fastapi_app.dependency_overrides[get_session_factory] = lambda: testing_session_local
    fastapi_app.dependency_overrides[get_settings] = lambda: test_settings
    fastapi_app.dependency_overrides[get_execution_manager] = lambda: manager

    try:
        with TestClient(fastapi_app) as client:
            yield client, testing_session_local, manager, exp_dir, ds_dir
    finally:
        manager.shutdown()
        # Wait briefly so background worker threads finish closing SQLite sessions before drop_all.
        deadline = time.monotonic() + 3.0
        while manager.active_count() > 0 and time.monotonic() < deadline:
            time.sleep(0.02)
        fastapi_app.dependency_overrides.clear()


@pytest.fixture()
def orch_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[
    tuple[TestClient, sessionmaker[Session], LocalExecutionManager, Path, Path],
    None,
    None,
]:
    yield from _make_orch_env(sqlite_engine, tmp_path, max_concurrent_runs=2, step_delay_ms=25)


def _create_experiment(
    client: TestClient,
    *,
    name: str = "Lifecycle Test Experiment",
    configuration: dict | None = None,
    random_seed: int | None = 42,
) -> dict:
    resp = client.post(
        "/api/v1/experiments",
        json={
            "name": name,
            "description": "Experiment for orchestration verification",
            "method": "experience-replay",
            "random_seed": random_seed,
            "configuration": configuration or {"notes": "test"},
        },
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def _wait_for_terminal(client: TestClient, run_id: str, timeout: float = 5.0) -> dict:
    terminal = {s.value for s in TERMINAL_RUN_STATUSES}
    deadline = time.monotonic() + timeout
    last: dict = {}
    while time.monotonic() < deadline:
        resp = client.get(f"/api/v1/runs/{run_id}")
        assert resp.status_code == 200
        last = resp.json()
        if last["status"] in terminal:
            return last
        time.sleep(0.025)
    raise AssertionError(f"Run {run_id} did not reach terminal state within {timeout}s (last={last})")


def test_lifecycle_state_machine_enforces_valid_transitions() -> None:
    ensure_valid_transition(RunStatus.QUEUED, RunStatus.VALIDATING)
    ensure_valid_transition(RunStatus.VALIDATING, RunStatus.PREPARING)
    ensure_valid_transition(RunStatus.PREPARING, RunStatus.RUNNING)
    ensure_valid_transition(RunStatus.RUNNING, RunStatus.COMPLETED)
    ensure_valid_transition(RunStatus.RUNNING, RunStatus.CANCELLING)
    ensure_valid_transition(RunStatus.CANCELLING, RunStatus.CANCELLED)

    # Disallowed jumps
    with pytest.raises(InvalidRunTransitionError):
        ensure_valid_transition(RunStatus.QUEUED, RunStatus.COMPLETED)
    with pytest.raises(InvalidRunTransitionError):
        ensure_valid_transition(RunStatus.VALIDATING, RunStatus.RUNNING)

    # Terminal states cannot restart
    for term in TERMINAL_RUN_STATUSES:
        with pytest.raises(InvalidRunTransitionError):
            ensure_valid_transition(term, RunStatus.RUNNING)
        with pytest.raises(InvalidRunTransitionError):
            ensure_valid_transition(term, RunStatus.QUEUED)


def test_preflight_validation_rejects_invalid_inputs_and_dataset_integrity(
    orch_env: tuple[TestClient, sessionmaker[Session], LocalExecutionManager, Path, Path],
) -> None:
    client, _sf, _mgr, _exp_dir, ds_dir = orch_env

    # Missing experiment -> 404
    missing_id = str(uuid.uuid4())
    resp = client.post(f"/api/v1/experiments/{missing_id}/runs", json={})
    assert resp.status_code == 404

    exp = _create_experiment(client)

    # Unsupported execution_mode -> 400
    resp = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"execution_mode": "kubernetes", "executor_type": "test_lifecycle"},
    )
    assert resp.status_code == 400
    assert "execution_mode" in resp.json()["detail"]

    # Unsupported / arbitrary executor_type -> 400
    resp = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"execution_mode": "local", "executor_type": "python /tmp/evil.py"},
    )
    assert resp.status_code == 400
    assert "executor_type" in resp.json()["detail"]

    # Missing referenced dataset UUID -> 400
    exp_bad_ds = _create_experiment(
        client,
        name="Bad Dataset Ref",
        configuration={"dataset": {"id": str(uuid.uuid4())}},
    )
    resp = client.post(f"/api/v1/experiments/{exp_bad_ds['id']}/runs", json={})
    assert resp.status_code == 400
    assert "dataset" in resp.json()["detail"].lower()

    # Upload a valid CSV, then tamper with its stored file -> checksum mismatch -> 400
    upload = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Integrity Check CSV", "dataset_type": "classification"},
        files={"file": ("data.csv", b"a,b\n1,2\n", "text/csv")},
    )
    assert upload.status_code == 201
    ds_id = upload.json()["id"]
    stored_files = list(ds_dir.rglob("*.csv"))
    assert len(stored_files) == 1
    stored_files[0].write_bytes(b"a,b\n9,9\n")

    exp_tampered = _create_experiment(
        client,
        name="Tampered Dataset",
        configuration={"dataset": {"id": ds_id}},
    )
    resp = client.post(f"/api/v1/experiments/{exp_tampered['id']}/runs", json={})
    assert resp.status_code == 400
    assert "checksum" in resp.json()["detail"].lower()

    # Missing referenced task sequence / model config -> 400
    exp_bad_seq = _create_experiment(
        client,
        name="Bad Seq Ref",
        configuration={"taskSequenceId": str(uuid.uuid4())},
    )
    resp = client.post(f"/api/v1/experiments/{exp_bad_seq['id']}/runs", json={})
    assert resp.status_code == 400
    assert "task sequence" in resp.json()["detail"].lower()

    exp_bad_model = _create_experiment(
        client,
        name="Bad Model Ref",
        configuration={"modelConfigId": str(uuid.uuid4())},
    )
    resp = client.post(f"/api/v1/experiments/{exp_bad_model['id']}/runs", json={})
    assert resp.status_code == 400
    assert "model configuration" in resp.json()["detail"].lower()


def test_full_run_completion_logs_artifacts_reproducibility_and_history(
    orch_env: tuple[TestClient, sessionmaker[Session], LocalExecutionManager, Path, Path],
) -> None:
    client, _sf, _mgr, exp_dir, _ds_dir = orch_env

    # Create a real dataset, sequence, and model config to snapshot
    ds = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Valid DS", "dataset_type": "classification"},
        files={"file": ("ok.csv", b"x,label\n1,a\n2,b\n", "text/csv")},
    ).json()
    seq = client.post(
        "/api/v1/task-sequences",
        json={"name": "Two Tasks", "tasks": [{"name": "Task A"}, {"name": "Task B"}]},
    ).json()
    model = client.post(
        "/api/v1/model-configurations",
        json={"name": "TinyMLP", "architecture": "MLP", "framework": "pytorch"},
    ).json()

    exp = _create_experiment(
        client,
        name="Complete Lifecycle Exp",
        configuration={
            "dataset": {"id": ds["id"]},
            "taskSequenceId": seq["id"],
            "modelConfigId": model["id"],
        },
        random_seed=77,
    )

    submit = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"execution_mode": "local", "executor_type": "test_lifecycle"},
    )
    assert submit.status_code == 201, submit.text
    run1_id = submit.json()["id"]
    assert submit.json()["run_number"] == 1

    final1 = _wait_for_terminal(client, run1_id)
    assert final1["status"] == "completed"
    assert final1["progress"] == 100.0
    assert final1["started_at"] is not None
    assert final1["finished_at"] is not None
    assert final1["result_summary"]["is_ml_training"] is False
    assert final1["result_summary"]["orchestration_test_only"] is True
    assert final1["configuration_snapshot"]["linked_dataset"]["id"] == ds["id"]
    assert final1["configuration_snapshot"]["linked_task_sequence"]["id"] == seq["id"]
    assert final1["configuration_snapshot"]["linked_model_configuration"]["id"] == model["id"]

    # Progress endpoint
    prog = client.get(f"/api/v1/runs/{run1_id}/progress")
    assert prog.status_code == 200
    assert prog.json()["progress"] == 100.0
    assert prog.json()["status"] == "completed"

    # Logs endpoint (bounded retrieval)
    logs_all = client.get(f"/api/v1/runs/{run1_id}/logs")
    assert logs_all.status_code == 200
    assert logs_all.json()["total"] >= 4
    logs_bounded = client.get(f"/api/v1/runs/{run1_id}/logs?limit=2")
    assert logs_bounded.status_code == 200
    assert len(logs_bounded.json()["items"]) == 2
    assert logs_bounded.json()["limit"] == 2

    # Structured JSONL file exists on disk
    jsonl_path = exp_dir / exp["id"] / "runs" / run1_id / "logs" / "run.log.jsonl"
    assert jsonl_path.exists()
    assert jsonl_path.read_text(encoding="utf-8").strip()

    # Artifacts endpoint exposes metadata ONLY (no relative_path / raw server paths)
    arts_resp = client.get(f"/api/v1/runs/{run1_id}/artifacts")
    assert arts_resp.status_code == 200
    arts = arts_resp.json()
    names = {a["name"] for a in arts}
    assert {"reproducibility_manifest.json", "orchestration_test_summary.json"} <= names
    for art in arts:
        assert "relative_path" not in art
        assert len(art["checksum_sha256"]) == 64
        assert art["size_bytes"] > 0

    # Reproducibility endpoint
    repro = client.get(f"/api/v1/runs/{run1_id}/reproducibility")
    assert repro.status_code == 200
    snap = repro.json()["reproducibility_snapshot"]
    assert snap["is_ml_training"] is False
    assert snap["bitwise_reproducibility_guaranteed"] is False
    assert snap["random_seed"] == 77

    # Second run preserves history and increments run_number
    submit2 = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"random_seed": 99},
    )
    assert submit2.status_code == 201
    run2_id = submit2.json()["id"]
    assert submit2.json()["run_number"] == 2
    final2 = _wait_for_terminal(client, run2_id)
    assert final2["status"] == "completed"

    history = client.get(f"/api/v1/experiments/{exp['id']}/runs")
    assert history.status_code == 200
    assert history.json()["total"] == 2

    # Terminal run cannot be cancelled
    cancel_term = client.post(f"/api/v1/runs/{run1_id}/cancel")
    assert cancel_term.status_code == 409

    # Experiment with historical runs cannot be deleted (409 Conflict)
    delete_exp = client.delete(f"/api/v1/experiments/{exp['id']}")
    assert delete_exp.status_code == 409


def test_simulated_failure_records_failed_status_and_error(
    orch_env: tuple[TestClient, sessionmaker[Session], LocalExecutionManager, Path, Path],
) -> None:
    client, _sf, _mgr, _exp_dir, _ds_dir = orch_env
    exp = _create_experiment(client, name="Failure Test Exp")
    submit = client.post(
        f"/api/v1/experiments/{exp['id']}/runs",
        json={"simulate_failure": True},
    )
    assert submit.status_code == 201
    run_id = submit.json()["id"]

    final = _wait_for_terminal(client, run_id)
    assert final["status"] == "failed"
    assert final["error_message"] is not None
    assert "Simulated orchestration test failure" in final["error_message"]


def test_graceful_cancellation_duplicate_guard_and_concurrency_limit(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> None:
    gen = _make_orch_env(sqlite_engine, tmp_path, max_concurrent_runs=1, step_delay_ms=250)
    client, _sf, _mgr, _exp_dir, _ds_dir = next(gen)
    try:
        exp1 = _create_experiment(client, name="Cancelable Exp 1")
        exp2 = _create_experiment(client, name="Queued Exp 2")

        sub1 = client.post(f"/api/v1/experiments/{exp1['id']}/runs", json={})
        assert sub1.status_code == 201
        run1_id = sub1.json()["id"]

        # Duplicate active run for same experiment -> 409
        dup = client.post(f"/api/v1/experiments/{exp1['id']}/runs", json={})
        assert dup.status_code == 409

        # Concurrency limit (MAX_CONCURRENT_RUNS=1) reached -> 429
        over = client.post(f"/api/v1/experiments/{exp2['id']}/runs", json={})
        assert over.status_code == 429

        # Graceful cancel transitions run to cancelling/cancelled
        cancel = client.post(f"/api/v1/runs/{run1_id}/cancel")
        assert cancel.status_code == 200
        assert cancel.json()["status"] in {"cancelling", "cancelled"}

        final = _wait_for_terminal(client, run1_id)
        assert final["status"] == "cancelled"
    finally:
        gen.close()


def test_restart_recovery_marks_active_runs_failed(
    orch_env: tuple[TestClient, sessionmaker[Session], LocalExecutionManager, Path, Path],
) -> None:
    client, session_factory, manager, _exp_dir, _ds_dir = orch_env
    exp = _create_experiment(client, name="Interrupted Exp")

    # Simulate an orphan active run left behind after a crash/restart
    orphan_id = uuid.uuid4()
    with session_factory() as db:
        db.add(
            ExperimentRun(
                id=orphan_id,
                experiment_id=uuid.UUID(exp["id"]),
                run_number=1,
                status=RunStatus.RUNNING.value,
                execution_mode="local",
                executor_type="test_lifecycle",
                progress=40.0,
                current_stage="test_stage_2_verify",
                configuration_snapshot={},
                environment_snapshot={},
                reproducibility_snapshot={},
                result_summary={},
            )
        )
        db.commit()

    recovered = manager.recover_interrupted_runs(session_factory)
    assert recovered == 1

    resp = client.get(f"/api/v1/runs/{orphan_id}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "failed"
    assert "server restart" in data["error_message"].lower()


def test_alembic_0003_and_metadata_tables_exist() -> None:
    for table in ("experiment_runs", "run_logs", "run_artifacts"):
        assert table in Base.metadata.tables

    backend_dir = Path(__file__).resolve().parent.parent
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    script = ScriptDirectory.from_config(alembic_cfg)
    revs = [rev.revision for rev in script.walk_revisions()]
    assert "0003_experiment_runs" in revs
    assert script.get_current_head() is not None
