"""Isolated tests for Phase 2.4 dataset storage, validation, versioning, and API."""

from collections.abc import Generator
import hashlib
from pathlib import Path
import uuid

from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app as fastapi_app
from app.services.dataset_storage import (
    PathTraversalError,
    resolve_managed_path,
    sanitize_original_filename,
)


@pytest.fixture()
def dataset_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[tuple[TestClient, Path, Settings], None, None]:
    storage_dir = tmp_path / "managed_datasets"
    storage_dir.mkdir(parents=True, exist_ok=True)
    test_settings = Settings(
        DATABASE_URL="sqlite:///:memory:",
        DATASET_STORAGE_DIR=str(storage_dir),
        DATASET_MAX_UPLOAD_BYTES=4096,
        DATASET_PREVIEW_MAX_ROWS=5,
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

    def _override_get_settings() -> Settings:
        return test_settings

    fastapi_app.dependency_overrides[get_db] = _override_get_db
    fastapi_app.dependency_overrides[get_settings] = _override_get_settings
    try:
        with TestClient(fastapi_app) as client:
            yield client, storage_dir, test_settings
    finally:
        fastapi_app.dependency_overrides.clear()


def test_path_traversal_and_filename_sanitization(tmp_path: Path) -> None:
    cfg = Settings(DATASET_STORAGE_DIR=str(tmp_path / "root"))
    assert sanitize_original_filename("../../evil/secret.csv") == "secret.csv"
    assert sanitize_original_filename("C:\\Users\\foo\\data.csv") == "data.csv"

    with pytest.raises(PathTraversalError):
        resolve_managed_path(cfg, "../../etc/passwd")
    with pytest.raises(PathTraversalError):
        resolve_managed_path(cfg, "/abs/path.csv")


def test_csv_upload_checksum_preview_versioning_and_delete(
    dataset_env: tuple[TestClient, Path, Settings],
) -> None:
    client, storage_dir, _ = dataset_env
    csv_bytes = (
        b"id,feature,label\n"
        b"1,0.5,cat\n"
        b"2,1.2,dog\n"
        b"3,,cat\n"
        b"4,2.8,bird\n"
        b"5,3.1,dog\n"
        b"6,4.0,bird\n"
    )
    expected_sha = hashlib.sha256(csv_bytes).hexdigest()

    resp = client.post(
        "/api/v1/datasets/upload",
        data={
            "name": "Toy Vision Metadata",
            "description": "Initial CSV upload",
            "dataset_type": "classification",
            "target_column": "label",
        },
        files={"file": ("../dir/toy.csv", csv_bytes, "text/csv")},
    )
    assert resp.status_code == 201
    ds = resp.json()
    ds_id = ds["id"]
    assert ds["checksum_sha256"] == expected_sha
    assert ds["file_size_bytes"] == len(csv_bytes)
    assert ds["sample_count"] == 6
    assert ds["feature_count"] == 3
    assert ds["validation_status"] == "valid"
    assert ds["original_filename"] == "toy.csv"
    assert "storage_path" not in ds

    # Missing value detected in feature column.
    feature_col = next(c for c in ds["columns"] if c["name"] == "feature")
    assert feature_col["missing_in_sample"] == 1

    # Bounded preview obeys DATASET_PREVIEW_MAX_ROWS=5.
    prev = client.get(f"/api/v1/datasets/{ds_id}/preview?limit=25")
    assert prev.status_code == 200
    prev_body = prev.json()
    assert len(prev_body["rows"]) == 5
    assert prev_body["truncated"] is True
    assert prev_body["columns"] == ["id", "feature", "label"]

    # Upload immutable version v2.
    csv_v2 = b"id,feature,label\n1,0.6,cat\n2,1.3,dog\n"
    v2_resp = client.post(
        f"/api/v1/datasets/{ds_id}/versions",
        files={"file": ("toy_v2.csv", csv_v2, "text/csv")},
    )
    assert v2_resp.status_code == 201
    v2 = v2_resp.json()
    assert v2["version_number"] == 2
    assert v2["checksum_sha256"] == hashlib.sha256(csv_v2).hexdigest()

    versions = client.get(f"/api/v1/datasets/{ds_id}/versions").json()
    assert [v["version_number"] for v in versions] == [2, 1]

    # Single version lookup works.
    v1_id = versions[1]["id"]
    assert client.get(f"/api/v1/datasets/{ds_id}/versions/{v1_id}").status_code == 200

    # Metadata update preserves version files.
    patched = client.patch(
        f"/api/v1/datasets/{ds_id}",
        json={"name": "Toy Vision v2", "description": "Updated"},
    )
    assert patched.status_code == 200
    assert patched.json()["name"] == "Toy Vision v2"
    assert patched.json()["current_version"] == 2

    # Unreferenced delete removes DB record & managed files.
    stored_files_before = list(storage_dir.rglob("*.csv"))
    assert len(stored_files_before) == 2
    assert client.delete(f"/api/v1/datasets/{ds_id}").status_code == 204
    assert client.get(f"/api/v1/datasets/{ds_id}").status_code == 404
    assert list(storage_dir.rglob("*.csv")) == []


def test_upload_rejections_unsupported_empty_oversized(
    dataset_env: tuple[TestClient, Path, Settings],
) -> None:
    client, storage_dir, _ = dataset_env

    bad_ext = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Bad Script"},
        files={"file": ("malware.exe", b"mz", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    empty = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Empty File"},
        files={"file": ("empty.csv", b"", "text/csv")},
    )
    assert empty.status_code == 400

    oversized = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Huge File"},
        files={"file": ("big.txt", b"a" * 5000, "text/plain")},
    )
    assert oversized.status_code == 413

    # Ensure zero orphaned partial files remain on disk.
    assert list(storage_dir.rglob("*")) == []


def test_json_jsonl_txt_and_parquet_validation(
    dataset_env: tuple[TestClient, Path, Settings],
) -> None:
    client, _, _ = dataset_env

    # Valid JSON array
    j_ok = client.post(
        "/api/v1/datasets/upload",
        data={"name": "JSON List"},
        files={"file": ("data.json", b'[{"a":1},{"a":2}]', "application/json")},
    )
    assert j_ok.status_code == 201
    assert j_ok.json()["validation_status"] == "valid"
    assert j_ok.json()["sample_count"] == 2

    # Invalid JSON syntax
    j_bad = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Bad JSON"},
        files={"file": ("bad.json", b"{not valid json", "application/json")},
    )
    assert j_bad.status_code == 201
    assert j_bad.json()["validation_status"] == "invalid"

    # Malformed JSONL reports line number without leaking content
    jsonl_payload = b'{"x":1}\n{SECRET_BROKEN_CONTENT\n{"x":3}\n'
    jl_bad = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Mixed JSONL"},
        files={"file": ("mixed.jsonl", jsonl_payload, "application/jsonl")},
    )
    assert jl_bad.status_code == 201
    jl_body = jl_bad.json()
    assert jl_body["validation_status"] == "invalid"
    assert jl_body["sample_count"] == 2
    assert jl_body["validation_details"]["invalid_line_numbers"] == [2]
    assert "SECRET_BROKEN_CONTENT" not in str(jl_body)

    # Valid TXT
    txt_ok = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Corpus TXT", "dataset_type": "text"},
        files={"file": ("notes.txt", b"Line one\n\nLine two\n", "text/plain")},
    )
    assert txt_ok.status_code == 201
    assert txt_ok.json()["validation_status"] == "valid"
    assert txt_ok.json()["sample_count"] == 2

    # Invalid UTF-8 TXT
    txt_bad = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Binary TXT", "dataset_type": "text"},
        files={"file": ("bad.txt", b"\xff\xfe\x00\x01", "text/plain")},
    )
    assert txt_bad.status_code == 201
    assert txt_bad.json()["validation_status"] == "invalid"

    # Parquet handled gracefully when optional pyarrow is unavailable on Python 3.14
    pq_resp = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Parquet File"},
        files={"file": ("sample.parquet", b"PAR1dummy", "application/octet-stream")},
    )
    assert pq_resp.status_code == 201
    assert pq_resp.json()["validation_status"] in ("pending", "invalid")


def test_referenced_dataset_delete_blocked_with_409(
    dataset_env: tuple[TestClient, Path, Settings],
) -> None:
    client, _, _ = dataset_env
    ds = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Referenced Dataset"},
        files={"file": ("ref.csv", b"a,b\n1,2\n", "text/csv")},
    ).json()
    ds_id = ds["id"]

    exp = client.post(
        "/api/v1/experiments",
        json={
            "name": "Linked Experiment",
            "configuration": {"dataset": {"id": ds_id, "name": "Referenced Dataset"}},
        },
    )
    assert exp.status_code == 201

    del_resp = client.delete(f"/api/v1/datasets/{ds_id}")
    assert del_resp.status_code == 409
    assert "Linked Experiment" in del_resp.json()["detail"]

    # Missing dataset -> 404
    assert client.get(f"/api/v1/datasets/{uuid.uuid4()}").status_code == 404


def test_alembic_0002_dataset_migration_discovered() -> None:
    backend_root = Path(__file__).resolve().parent.parent
    alembic_cfg = Config(str(backend_root / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_root / "alembic"))

    script = ScriptDirectory.from_config(alembic_cfg)
    revisions = [rev.revision for rev in script.walk_revisions()]
    assert "0002_dataset_registry" in revisions
    assert {"datasets", "dataset_versions"}.issubset(set(Base.metadata.tables.keys()))
