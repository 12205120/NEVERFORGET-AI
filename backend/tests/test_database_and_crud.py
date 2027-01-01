"""Isolated unit & API CRUD tests for Phase 2.2 persistence architecture.

Uses a temporary SQLite database (with PRAGMA foreign_keys=ON) for fast,
deterministic unit testing without touching any real research database.
PostgreSQL-specific integration tests run only when TEST_DATABASE_URL is set.
"""

import os
from pathlib import Path
import uuid

from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.db.base import Base
from app.models.experiment import Experiment, ExperimentStatus
from app.models.research_record import ResearchRecord
from app.repositories.experiment_repository import ExperimentRepository


def test_orm_model_creation_and_relationship_set_null(db_session: Session) -> None:
    exp_repo = ExperimentRepository(db_session)
    exp = exp_repo.create(
        {
            "name": "ORM Smoke Experiment",
            "description": "Tests ORM mapping and UTC timestamps",
            "status": ExperimentStatus.DRAFT.value,
            "method": "ewc",
            "configuration": {"lambda": 0.4},
            "random_seed": 42,
        }
    )
    assert isinstance(exp.id, uuid.UUID)
    assert exp.created_at is not None
    assert exp.updated_at is not None

    rec = ResearchRecord(
        title="Linked Note",
        content="Observation linked to experiment",
        record_type="note",
        tags=["ewc", "baseline"],
        record_metadata={"source": "unit-test"},
        experiment_id=exp.id,
    )
    db_session.add(rec)
    db_session.commit()
    db_session.refresh(rec)
    assert rec.experiment_id == exp.id

    # Deleting the experiment must preserve the research record (SET NULL).
    db_session.delete(exp)
    db_session.commit()
    db_session.expire_all()

    preserved = db_session.get(ResearchRecord, rec.id)
    assert preserved is not None
    assert preserved.experiment_id is None


def test_experiments_crud_pagination_and_status_rules(api_client: TestClient) -> None:
    # Creating straight into 'completed' must be rejected.
    bad_status = api_client.post(
        "/api/v1/experiments",
        json={"name": "Invalid Initial Status", "status": "completed"},
    )
    assert bad_status.status_code == 422

    # Empty name rejected.
    empty_name = api_client.post("/api/v1/experiments", json={"name": "   "})
    assert empty_name.status_code == 422

    # Valid draft creation.
    created_resp = api_client.post(
        "/api/v1/experiments",
        json={
            "name": "CIFAR-100 Replay Study",
            "description": "Baseline replay config",
            "method": "experience-replay",
            "configuration": {"buffer_size": 2000},
            "random_seed": 7,
        },
    )
    assert created_resp.status_code == 201
    exp = created_resp.json()
    exp_id = exp["id"]
    assert exp["status"] == "draft"
    assert exp["configuration"] == {"buffer_size": 2000}

    # Invalid direct jump draft -> completed blocked with 400.
    bad_transition = api_client.patch(
        f"/api/v1/experiments/{exp_id}",
        json={"status": "completed"},
    )
    assert bad_transition.status_code == 400

    # Valid transition draft -> queued.
    patch_resp = api_client.patch(
        f"/api/v1/experiments/{exp_id}",
        json={"status": "queued", "notes": "Ready for future runner"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "queued"

    # Pagination & filtering.
    api_client.post(
        "/api/v1/experiments",
        json={"name": "Second Draft Experiment", "method": "ewc"},
    )
    list_resp = api_client.get("/api/v1/experiments?limit=1&offset=0")
    assert list_resp.status_code == 200
    list_body = list_resp.json()
    assert list_body["total"] == 2
    assert len(list_body["items"]) == 1
    assert list_body["limit"] == 1

    # Bounded pagination limit > 100 rejected.
    assert api_client.get("/api/v1/experiments?limit=101").status_code == 422

    # Missing record -> 404; invalid UUID -> 422.
    assert api_client.get(f"/api/v1/experiments/{uuid.uuid4()}").status_code == 404
    assert api_client.get("/api/v1/experiments/not-a-uuid").status_code == 422

    # Delete succeeds.
    assert api_client.delete(f"/api/v1/experiments/{exp_id}").status_code == 204
    assert api_client.get(f"/api/v1/experiments/{exp_id}").status_code == 404


def test_task_sequences_preserve_order(api_client: TestClient) -> None:
    tasks = [
        {"name": "Task Alpha", "classes": ["0", "1"]},
        {"name": "Task Beta", "classes": ["2", "3"]},
        {"name": "Task Gamma", "classes": ["4", "5"]},
    ]
    create_resp = api_client.post(
        "/api/v1/task-sequences",
        json={
            "name": "Ordered Split Demo",
            "description": "Checks ordering preservation",
            "tasks": tasks,
            "configuration": {"scenario": "class-incremental"},
        },
    )
    assert create_resp.status_code == 201
    seq = create_resp.json()
    assert [t["name"] for t in seq["tasks"]] == ["Task Alpha", "Task Beta", "Task Gamma"]

    seq_id = seq["id"]
    fetched = api_client.get(f"/api/v1/task-sequences/{seq_id}")
    assert fetched.status_code == 200
    assert [t["name"] for t in fetched.json()["tasks"]] == [
        "Task Alpha",
        "Task Beta",
        "Task Gamma",
    ]

    updated = api_client.patch(
        f"/api/v1/task-sequences/{seq_id}",
        json={"tasks": list(reversed(tasks))},
    )
    assert updated.status_code == 200
    assert [t["name"] for t in updated.json()["tasks"]] == [
        "Task Gamma",
        "Task Beta",
        "Task Alpha",
    ]

    assert api_client.delete(f"/api/v1/task-sequences/{seq_id}").status_code == 204


def test_model_configurations_crud(api_client: TestClient) -> None:
    resp = api_client.post(
        "/api/v1/model-configurations",
        json={
            "name": "ResNet-18 Baseline",
            "architecture": "ResNet-18",
            "framework": "pytorch",
            "hyperparameters": {"lr": 0.001, "batch_size": 64},
            "model_metadata": {"approx_params": "11.7M"},
        },
    )
    assert resp.status_code == 201
    cfg = resp.json()
    cfg_id = cfg["id"]

    filtered = api_client.get("/api/v1/model-configurations?framework=pytorch")
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1

    patched = api_client.patch(
        f"/api/v1/model-configurations/{cfg_id}",
        json={"hyperparameters": {"lr": 0.0005, "batch_size": 128}},
    )
    assert patched.status_code == 200
    assert patched.json()["hyperparameters"]["batch_size"] == 128

    assert api_client.delete(f"/api/v1/model-configurations/{cfg_id}").status_code == 204
    assert api_client.get(f"/api/v1/model-configurations/{cfg_id}").status_code == 404


def test_research_records_standalone_linked_and_preserve_on_exp_delete(
    api_client: TestClient,
) -> None:
    # Standalone record without experiment.
    standalone = api_client.post(
        "/api/v1/research-records",
        json={
            "title": "Standalone Literature Note",
            "content": "Review of rehearsal strategies.",
            "record_type": "note",
            "tags": ["replay"],
            "metadata": {"author": "local"},
        },
    )
    assert standalone.status_code == 201
    assert standalone.json()["experiment_id"] is None
    assert standalone.json()["metadata"] == {"author": "local"}

    # Missing FK experiment returns 404 cleanly.
    missing_fk = api_client.post(
        "/api/v1/research-records",
        json={
            "title": "Bad FK",
            "experiment_id": str(uuid.uuid4()),
        },
    )
    assert missing_fk.status_code == 404

    # Linked record survives experiment deletion with experiment_id set to None.
    exp = api_client.post(
        "/api/v1/experiments",
        json={"name": "Disposable Experiment"},
    ).json()
    linked = api_client.post(
        "/api/v1/research-records",
        json={
            "title": "Linked Observation",
            "experiment_id": exp["id"],
            "metadata": {"phase": "2.2"},
        },
    )
    assert linked.status_code == 201
    linked_id = linked.json()["id"]

    assert api_client.delete(f"/api/v1/experiments/{exp['id']}").status_code == 204

    after = api_client.get(f"/api/v1/research-records/{linked_id}")
    assert after.status_code == 200
    assert after.json()["experiment_id"] is None


def test_alembic_configuration_and_models_discovered() -> None:
    backend_root = Path(__file__).resolve().parent.parent
    alembic_cfg = Config(str(backend_root / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_root / "alembic"))

    script = ScriptDirectory.from_config(alembic_cfg)
    revisions = list(script.walk_revisions())
    assert any(rev.revision == "0001_initial_research_entities" for rev in revisions)

    expected_tables = {
        "experiments",
        "task_sequences",
        "model_configurations",
        "research_records",
    }
    assert expected_tables.issubset(set(Base.metadata.tables.keys()))


@pytest.mark.skipif(
    not os.getenv("TEST_DATABASE_URL"),
    reason="PostgreSQL integration test requires TEST_DATABASE_URL pointing to a dedicated test PostgreSQL database.",
)
def test_postgres_integration_connectivity() -> None:
    pg_url = os.environ["TEST_DATABASE_URL"]
    engine = create_engine(pg_url, pool_pre_ping=True, future=True)
    try:
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1")).scalar_one()
            assert result == 1
    finally:
        engine.dispose()
