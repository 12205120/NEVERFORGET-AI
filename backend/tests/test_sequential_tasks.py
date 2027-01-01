"""Deterministic CPU-only tests for Phase 3.2 Sequential Task & Dataset Infrastructure."""

from collections.abc import Generator
from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
import numpy as np
import pandas as pd
import pytest
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app as fastapi_app
from app.research.tasks.adapters import (
    TaskAdapterError,
    build_task_split_bundle_from_dataframe,
    fit_preprocessor_on_train,
    load_sequential_task_bundle,
)
from app.research.tasks.execution_context import (
    SequenceContextError,
    SequentialExecutionContext,
    TaskStepStatus,
)


@pytest.fixture()
def seq_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Settings], None, None]:
    ds_dir = tmp_path / "seq_datasets"
    ds_dir.mkdir(parents=True, exist_ok=True)
    test_settings = Settings(
        DATABASE_URL="sqlite:///:memory:",
        DATASET_STORAGE_DIR=str(ds_dir),
        ML_MAX_DATASET_SAMPLES=1000,
    )
    testing_session_local = sessionmaker(
        bind=sqlite_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        class_=Session,
    )

    def _override_get_db() -> Generator[Session, None, None]:
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    fastapi_app.dependency_overrides[get_db] = _override_get_db
    fastapi_app.dependency_overrides[get_settings] = lambda: test_settings
    try:
        with TestClient(fastapi_app) as client:
            yield client, testing_session_local, test_settings
    finally:
        fastapi_app.dependency_overrides.clear()


def _upload_csv(client: TestClient, name: str, content: str, ds_type: str = "classification", target: str = "label") -> dict:
    resp = client.post(
        "/api/v1/datasets/upload",
        data={"name": name, "dataset_type": ds_type, "target_column": target},
        files={"file": (f"{name}.csv", content.encode("utf-8"), "text/csv")},
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_preprocessing_leakage_prevention_fits_train_only() -> None:
    # Extreme outlier placed strictly in validation/test must NOT affect fitted train mean/std!
    train_df = pd.DataFrame({"x": [1.0, 2.0, 3.0, 4.0], "cat": ["a", "a", "b", "b"]})
    test_df = pd.DataFrame({"x": [1000.0, np.nan], "cat": ["a", "unseen_z"]})

    pp = fit_preprocessor_on_train(
        x_train_df=train_df,
        feature_columns=["x", "cat"],
        categorical_columns=["cat"],
        missing_strategy="mean",
        standardize=True,
        unknown_category_policy="ignore",
    )
    assert pp.numeric_means["x"] == pytest.approx(2.5)
    assert pp.numeric_stds["x"] == pytest.approx(float(np.std([1.0, 2.0, 3.0, 4.0], ddof=0)))
    assert pp.category_vocab["cat"] == {"a": 0, "b": 1}

    transformed = pp.transform(test_df)
    # Row 1 NaN imputed with TRAIN mean (2.5) -> standardized to 0.0; unseen category -> all zeros
    assert transformed[1, 0] == pytest.approx(0.0, abs=1e-5)
    assert transformed[1, 1] == 0.0 and transformed[1, 2] == 0.0


def test_split_separation_withholds_test_labels_and_rejects_target_leakage() -> None:
    df = pd.DataFrame(
        {
            "f1": np.linspace(0, 10, 24),
            "f2": np.linspace(10, 0, 24),
            "label": ["c0", "c1"] * 12,
        }
    )
    bundle = build_task_split_bundle_from_dataframe(
        df=df,
        task_id="t1",
        task_key="k1",
        dataset_id="d1",
        dataset_version_id="v1",
        checksum_sha256="abc",
        task_type="classification",
        feature_columns=["f1", "f2"],
        target_column="label",
        train_ratio=0.6,
        val_ratio=0.2,
        test_ratio=0.2,
        seed=42,
    )
    x_tr, y_tr = bundle.get_train_split()
    x_va, y_va = bundle.get_val_split()
    x_te_only = bundle.get_test_features()
    x_te_eval, y_te_eval = bundle.get_test_split_for_evaluation()

    assert x_tr.shape[0] + x_va.shape[0] + x_te_only.shape[0] == 24
    assert np.array_equal(x_te_only, x_te_eval)
    assert y_tr.ndim == 1 and y_va.ndim == 1 and y_te_eval.ndim == 1

    # Target inside feature_columns rejected immediately
    with pytest.raises(TaskAdapterError):
        build_task_split_bundle_from_dataframe(
            df=df,
            task_id="t1",
            task_key="k1",
            dataset_id="d1",
            dataset_version_id="v1",
            checksum_sha256="abc",
            task_type="classification",
            feature_columns=["f1", "label"],
            target_column="label",
        )


def test_validated_two_task_class_incremental_sequence_and_execution_context(
    seq_env: tuple[TestClient, sessionmaker[Session], Settings],
) -> None:
    client, sf, settings = seq_env

    # Two small local CSV datasets representing disjoint Class-IL tasks (c0,c1) then (c2,c3)
    csv_t0 = "f1,f2,label\n" + "\n".join(
        f"{i * 0.1:.2f},{1.0 if i % 2 == 0 else -1.0:.2f},{'c0' if i % 2 == 0 else 'c1'}"
        for i in range(20)
    ) + "\n"
    csv_t1 = "f1,f2,label\n" + "\n".join(
        f"{i * 0.1 + 3.0:.2f},{2.0 if i % 2 == 0 else -2.0:.2f},{'c2' if i % 2 == 0 else 'c3'}"
        for i in range(20)
    ) + "\n"

    ds0 = _upload_csv(client, "task0_classes_0_1", csv_t0)
    ds1 = _upload_csv(client, "task1_classes_2_3", csv_t1)

    t0 = client.post(
        "/api/v1/tasks",
        json={
            "task_key": "seq_demo_t0",
            "name": "Demo Task 0 (Classes c0, c1)",
            "dataset_id": ds0["id"],
            "dataset_version_id": ds0["current_version_id"],
            "task_type": "classification",
            "feature_columns": ["f1", "f2"],
            "target_column": "label",
            "preprocessing_config": {"missing_strategy": "drop", "standardize": True},
            "split_config": {"train_ratio": 0.7, "val_ratio": 0.15, "test_ratio": 0.15},
            "random_seed": 42,
        },
    )
    assert t0.status_code == 201, t0.text
    t1 = client.post(
        "/api/v1/tasks",
        json={
            "task_key": "seq_demo_t1",
            "name": "Demo Task 1 (Classes c2, c3)",
            "dataset_id": ds1["id"],
            "dataset_version_id": ds1["current_version_id"],
            "task_type": "classification",
            "feature_columns": ["f1", "f2"],
            "target_column": "label",
            "preprocessing_config": {"missing_strategy": "drop", "standardize": True},
            "split_config": {"train_ratio": 0.7, "val_ratio": 0.15, "test_ratio": 0.15},
            "random_seed": 42,
        },
    )
    assert t1.status_code == 201, t1.text

    # Task preview must NOT expose test labels
    preview = client.get(f"/api/v1/tasks/{t0.json()['id']}/preview")
    assert preview.status_code == 200
    assert preview.json()["test_labels_exposed"] is False
    assert preview.json()["input_dim"] == 2

    # Create sequence, attach ordered tasks, validate
    seq = client.post(
        "/api/v1/task-sequences",
        json={
            "name": "Demo 2-Task Class-IL Sequence",
            "scenario": "class_incremental",
            "random_seed": 42,
            "tasks": [],
        },
    ).json()

    attached = client.post(
        f"/api/v1/task-sequences/{seq['id']}/members",
        json={
            "task_ids": [t0.json()["id"], t1.json()["id"]],
            "scenario": "class_incremental",
            "random_seed": 42,
            "bump_version": True,
        },
    )
    assert attached.status_code == 200
    assert [m["position"] for m in attached.json()] == [0, 1]

    val_resp = client.post(f"/api/v1/task-sequences/{seq['id']}/validate")
    assert val_resp.status_code == 200
    report = val_resp.json()
    assert report["valid"] is True, report
    assert report["validation_status"] == "valid"
    assert report["task_count"] == 2
    assert len(report["provenance"]) == 2
    assert all(p["checksum_sha256"] for p in report["provenance"])

    # Stored validation report retrievable via GET
    stored_rep = client.get(f"/api/v1/task-sequences/{seq['id']}/validation-report")
    assert stored_rep.status_code == 200
    assert stored_rep.json()["validation_status"] == "valid"

    # Negative check: overlapping classes under class_incremental MUST fail validation
    seq_bad = client.post(
        "/api/v1/task-sequences",
        json={"name": "Bad Overlap", "scenario": "class_incremental", "tasks": []},
    ).json()
    t0_dup = client.post(
        "/api/v1/tasks",
        json={
            "task_key": "seq_demo_t0_overlap",
            "name": "Overlap Task",
            "dataset_id": ds0["id"],
            "dataset_version_id": ds0["current_version_id"],
            "task_type": "classification",
            "feature_columns": ["f1", "f2"],
            "target_column": "label",
        },
    ).json()
    client.post(
        f"/api/v1/task-sequences/{seq_bad['id']}/members",
        json={"task_ids": [t0.json()["id"], t0_dup["id"]], "scenario": "class_incremental"},
    )
    bad_val = client.post(f"/api/v1/task-sequences/{seq_bad['id']}/validate").json()
    assert bad_val["valid"] is False
    assert any("overlap" in e.lower() for e in bad_val["errors"])

    # Execution context lifecycle, state preservation, and checkpoint recovery
    from app.models.sequential_task import SequentialTask as ORMTask
    import uuid

    with sf() as db:
        b0 = load_sequential_task_bundle(db=db, settings=settings, task=db.get(ORMTask, uuid.UUID(t0.json()["id"])))
        b1 = load_sequential_task_bundle(db=db, settings=settings, task=db.get(ORMTask, uuid.UUID(t1.json()["id"])))

    ctx = SequentialExecutionContext(
        sequence_id=seq["id"],
        sequence_version=2,
        scenario="class_incremental",
        random_seed=42,
        task_bundles=[b0, b1],
    )
    ctx.shared_model_state = {"weights_version": 1}

    # Cannot advance before completing task 0
    with pytest.raises(SequenceContextError):
        ctx.advance()

    ctx.start_current_task()
    ctx.shared_model_state["weights_version"] = 2
    ctx.mark_current_completed()
    saved_ckpt = ctx.to_checkpoint_dict()

    # Advance preserves shared_model_state without resetting!
    next_bundle = ctx.advance()
    assert next_bundle.task_key == "seq_demo_t1"
    assert ctx.shared_model_state["weights_version"] == 2

    # Interrupted sequence recovery restores exact position & state
    recovered = SequentialExecutionContext(
        sequence_id=seq["id"],
        sequence_version=2,
        scenario="class_incremental",
        random_seed=42,
        task_bundles=[b0, b1],
    )
    recovered.restore_from_checkpoint_dict(saved_ckpt)
    assert recovered.current_state().status == TaskStepStatus.COMPLETED
    assert recovered.shared_model_state["weights_version"] == 2


def test_alembic_0005_sequential_tasks_migration_discovered() -> None:
    for tbl in ("sequential_tasks", "task_sequence_members"):
        assert tbl in Base.metadata.tables
    backend_dir = Path(__file__).resolve().parent.parent
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    script = ScriptDirectory.from_config(alembic_cfg)
    revs = [rev.revision for rev in script.walk_revisions()]
    assert "0005_sequential_tasks" in revs
    assert script.get_current_head() == "0005_sequential_tasks"
