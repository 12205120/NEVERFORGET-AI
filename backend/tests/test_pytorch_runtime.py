"""Automated CPU-baseline tests for Phase 2.6 PyTorch execution infrastructure."""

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
from app.ml.base_trainer import PyTorchTrainer, TrainingConfig
from app.ml.checkpoint_manager import (
    CheckpointError,
    load_checkpoint_safely,
    save_checkpoint,
)
from app.ml.dataset_loader import DatasetLoadError, load_dataset_for_training
from app.ml.device_manager import DeviceSelectionError, probe_hardware, select_device
from app.ml.metrics import compute_classification_metrics, compute_regression_metrics
from app.ml.model_registry import ModelRegistryError, build_model, list_registered_models
from app.ml.random_state import configure_random_seed
from app.services.execution_adapter import ExecutionCancelledError
from app.services.execution_manager import LocalExecutionManager
from app.services.run_artifacts import ensure_run_directories
from app.services.run_lifecycle import TERMINAL_RUN_STATUSES
import uuid


@pytest.fixture()
def ml_env(
    sqlite_engine: Engine,
    tmp_path: Path,
) -> Generator[tuple[TestClient, sessionmaker[Session], Path, Path], None, None]:
    exp_dir = tmp_path / "ml_experiments"
    ds_dir = tmp_path / "ml_datasets"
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
    testing_session_local = sessionmaker(
        bind=sqlite_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        class_=Session,
    )
    manager = LocalExecutionManager(max_workers=2)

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
            yield client, testing_session_local, exp_dir, ds_dir
    finally:
        manager.shutdown()
        deadline = time.monotonic() + 3.0
        while manager.active_count() > 0 and time.monotonic() < deadline:
            time.sleep(0.02)
        fastapi_app.dependency_overrides.clear()


def _make_csv_classification_bytes(n_per_class: int = 20, seed: int = 7) -> bytes:
    rng = np.random.default_rng(seed)
    lines = ["f1,f2,f3,label"]
    centers = [(-2.0, -2.0, 0.0), (2.0, 2.0, 0.0), (0.0, 2.5, 2.5)]
    labels = ["alpha", "beta", "gamma"]
    for lbl, (c1, c2, c3) in zip(labels, centers, strict=True):
        pts = rng.normal(loc=(c1, c2, c3), scale=0.45, size=(n_per_class, 3))
        for row in pts:
            lines.append(f"{row[0]:.4f},{row[1]:.4f},{row[2]:.4f},{lbl}")
    return ("\n".join(lines) + "\n").encode("utf-8")


def _make_csv_regression_bytes(n: int = 50, seed: int = 11) -> bytes:
    rng = np.random.default_rng(seed)
    lines = ["x1,x2,y"]
    xs = rng.uniform(-2.0, 2.0, size=(n, 2))
    ys = 3.0 * xs[:, 0] - 2.0 * xs[:, 1] + 0.5 + rng.normal(0.0, 0.1, size=n)
    for (x1, x2), y in zip(xs, ys, strict=True):
        lines.append(f"{x1:.4f},{x2:.4f},{y:.4f}")
    return ("\n".join(lines) + "\n").encode("utf-8")


def _wait_terminal(client: TestClient, run_id: str, timeout: float = 20.0) -> dict:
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


def test_hardware_detection_and_device_selection() -> None:
    info = probe_hardware()
    assert info.pytorch_installed is True
    assert isinstance(info.pytorch_version, str) and info.pytorch_version
    assert info.cpu_available is True
    assert info.default_device in {"cpu", "cuda"}

    cpu_dev = select_device("cpu")
    assert cpu_dev.type == "cpu"

    auto_dev = select_device("auto")
    assert auto_dev.type in {"cpu", "cuda"}

    if not info.cuda_available:
        with pytest.raises(DeviceSelectionError):
            select_device("cuda")

    with pytest.raises(DeviceSelectionError):
        select_device("tpu")


def test_hardware_and_ml_models_endpoints(
    ml_env: tuple[TestClient, sessionmaker[Session], Path, Path],
) -> None:
    client, _sf, _exp_dir, _ds_dir = ml_env
    hw = client.get("/api/v1/system/hardware")
    assert hw.status_code == 200
    body = hw.json()
    assert body["pytorch_installed"] is True
    assert body["cpu_available"] is True
    assert isinstance(body["gpus"], list)

    models_resp = client.get("/api/v1/system/ml-models")
    assert models_resp.status_code == 200
    ids = {m["model_id"] for m in models_resp.json()}
    assert {"simple_mlp", "logistic_regression", "small_cnn"} <= ids


def test_model_registry_forward_passes_and_validation() -> None:
    assert len(list_registered_models()) >= 3

    mlp = build_model(model_id="simple_mlp", task_type="classification", input_dim=4, output_dim=3)
    out = mlp(torch.randn(5, 4))
    assert out.shape == (5, 3)

    logreg = build_model(
        model_id="logistic_regression",
        task_type="binary_classification",
        input_dim=6,
        output_dim=1,
    )
    assert logreg(torch.randn(4, 6)).shape == (4, 1)

    cnn = build_model(
        model_id="small_cnn",
        task_type="image_classification",
        input_dim=3,
        output_dim=5,
        hyperparameters={"in_channels": 3, "base_channels": 8},
    )
    assert cnn(torch.randn(2, 3, 16, 16)).shape == (2, 5)

    with pytest.raises(ModelRegistryError):
        build_model(model_id="arbitrary_evil_module", task_type="classification", input_dim=4, output_dim=2)

    with pytest.raises(ModelRegistryError):
        build_model(model_id="logistic_regression", task_type="regression", input_dim=4, output_dim=1)


def test_metrics_computation_accuracy_imbalance_and_regression() -> None:
    cm = compute_classification_metrics(
        y_true=np.array([0, 0, 1, 1, 2]),
        y_pred=np.array([0, 1, 1, 1, 2]),
        num_classes=3,
        class_labels=["a", "b", "c"],
        loss=0.42,
    )
    assert cm["accuracy"] == pytest.approx(0.8, abs=1e-6)
    assert cm["confusion_matrix"] == [[1, 1, 0], [0, 2, 0], [0, 0, 1]]

    reg = compute_regression_metrics(
        y_true=np.array([1.0, 2.0, 3.0]),
        y_pred=np.array([1.0, 2.5, 2.5]),
        loss=0.166667,
    )
    assert reg["mse"] == pytest.approx((0.0 + 0.25 + 0.25) / 3.0, abs=1e-6)
    assert reg["rmse"] == pytest.approx(np.sqrt(reg["mse"]), abs=1e-6)
    assert reg["mae"] == pytest.approx(1.0 / 3.0, abs=1e-6)


def test_dataset_loader_deterministic_split_and_errors(
    ml_env: tuple[TestClient, sessionmaker[Session], Path, Path],
) -> None:
    client, sf, _exp_dir, ds_dir = ml_env
    settings = Settings(DATASET_STORAGE_DIR=str(ds_dir), ML_MAX_DATASET_SAMPLES=1000)

    up = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Synth Clf", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("clf.csv", _make_csv_classification_bytes(12), "text/csv")},
    )
    assert up.status_code == 201
    ds_id = uuid.UUID(up.json()["id"])

    with sf() as db:
        loaded1 = load_dataset_for_training(
            db=db,
            settings=settings,
            dataset_id=ds_id,
            task_type="classification",
            target_column="label",
            val_split=0.25,
            seed=42,
        )
        loaded2 = load_dataset_for_training(
            db=db,
            settings=settings,
            dataset_id=ds_id,
            task_type="classification",
            target_column="label",
            val_split=0.25,
            seed=42,
        )
        assert torch.equal(loaded1.x_train, loaded2.x_train)
        assert torch.equal(loaded1.y_val, loaded2.y_val)
        assert loaded1.output_dim == 3

        with pytest.raises(DatasetLoadError):
            load_dataset_for_training(
                db=db,
                settings=settings,
                dataset_id=ds_id,
                task_type="classification",
                target_column="missing_col",
            )


def test_checkpoint_save_reload_overwrite_and_traversal_guards(tmp_path: Path) -> None:
    cfg = Settings(EXPERIMENT_STORAGE_DIR=str(tmp_path / "exps"))
    exp_id, run_id = uuid.uuid4(), uuid.uuid4()
    dirs = ensure_run_directories(settings=cfg, experiment_id=exp_id, run_id=run_id)
    model = build_model(model_id="simple_mlp", task_type="classification", input_dim=3, output_dim=2)

    meta = save_checkpoint(
        dirs=dirs,
        settings=cfg,
        filename="best_epoch_1.pt",
        kind="best",
        model_state_dict=model.state_dict(),
        optimizer_state_dict=None,
        epoch=1,
        random_seed=42,
        experiment_id=exp_id,
        run_id=run_id,
        model_id="simple_mlp",
        task_type="classification",
        input_dim=3,
        output_dim=2,
        hyperparameters={"hidden_dims": [64, 32], "dropout": 0.1},
        label_mapping={"a": 0, "b": 1},
        metrics_snapshot={"accuracy": 0.9},
    )
    assert meta.artifact.size_bytes > 0

    # Refuse overwrite
    with pytest.raises(CheckpointError):
        save_checkpoint(
            dirs=dirs,
            settings=cfg,
            filename="best_epoch_1.pt",
            kind="best",
            model_state_dict=model.state_dict(),
            optimizer_state_dict=None,
            epoch=1,
            random_seed=42,
            experiment_id=exp_id,
            run_id=run_id,
            model_id="simple_mlp",
            task_type="classification",
            input_dim=3,
            output_dim=2,
            hyperparameters={},
            label_mapping=None,
            metrics_snapshot={},
        )

    # Safe reload with weights_only=True
    reloaded = load_checkpoint_safely(
        checkpoint_path=dirs.checkpoints_dir / "best_epoch_1.pt",
        allowed_root=dirs.checkpoints_dir,
    )
    assert reloaded["epoch"] == 1
    assert reloaded["model_id"] == "simple_mlp"
    fresh = build_model(model_id="simple_mlp", task_type="classification", input_dim=3, output_dim=2)
    fresh.load_state_dict(reloaded["model_state_dict"])

    # Path traversal rejected
    with pytest.raises(CheckpointError):
        load_checkpoint_safely(
            checkpoint_path=dirs.checkpoints_dir / "../../escape.pt",
            allowed_root=dirs.checkpoints_dir,
        )


def test_trainer_cancellation_and_seed_config() -> None:
    seed_state = configure_random_seed(123, deterministic=True)
    assert seed_state.python_seeded is True
    assert seed_state.numpy_seeded is True
    assert seed_state.torch_cpu_seeded is True
    assert seed_state.bitwise_reproducibility_guaranteed is False

    model = build_model(model_id="simple_mlp", task_type="classification", input_dim=4, output_dim=2)
    trainer = PyTorchTrainer(
        model=model,
        device=torch.device("cpu"),
        config=TrainingConfig(task_type="classification", epochs=5, batch_size=4, learning_rate=0.01),
        num_classes=2,
        seed=123,
    )
    cancel = threading.Event()
    cancel.set()
    with pytest.raises(ExecutionCancelledError):
        trainer.fit(
            x_train=torch.randn(12, 4),
            y_train=torch.randint(0, 2, (12,)),
            x_val=torch.randn(4, 4),
            y_val=torch.randint(0, 2, (4,)),
            cancel_event=cancel,
        )


def test_end_to_end_pytorch_classification_and_regression_runs(
    ml_env: tuple[TestClient, sessionmaker[Session], Path, Path],
) -> None:
    client, _sf, _exp_dir, _ds_dir = ml_env

    # 1. Classification run (CSV)
    ds_clf = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Clf Synth", "dataset_type": "classification", "target_column": "label"},
        files={"file": ("clf.csv", _make_csv_classification_bytes(25), "text/csv")},
    ).json()
    exp_clf = client.post(
        "/api/v1/experiments",
        json={"name": "Real PyTorch Clf", "configuration": {"dataset": {"id": ds_clf["id"]}}},
    ).json()

    sub_clf = client.post(
        f"/api/v1/experiments/{exp_clf['id']}/runs",
        json={
            "execution_mode": "local",
            "executor_type": "pytorch_trainer",
            "random_seed": 42,
            "training_config": {
                "model_id": "simple_mlp",
                "task_type": "classification",
                "target_column": "label",
                "val_split": 0.2,
                "optimizer": "adam",
                "learning_rate": 0.02,
                "batch_size": 12,
                "epochs": 8,
                "device": "cpu",
                "deterministic": True,
            },
        },
    )
    assert sub_clf.status_code == 201, sub_clf.text
    done_clf = _wait_terminal(client, sub_clf.json()["id"])
    assert done_clf["status"] == "completed", done_clf
    summary = done_clf["result_summary"]
    assert summary["is_ml_training"] is True
    assert summary["metrics_source"] == "measured_pytorch_execution"
    assert summary["device_used"] == "cpu"
    assert len(summary["training_history"]) == 8
    assert len(summary["validation_history"]) == 8
    assert summary["best_val_metrics"]["accuracy"] >= 0.85
    assert summary["confusion_matrix"] is not None

    arts = client.get(f"/api/v1/runs/{done_clf['id']}/artifacts").json()
    art_types = {a["artifact_type"] for a in arts}
    assert {"checkpoint_best", "checkpoint_latest", "training_history", "validation_history", "metric_summary", "confusion_matrix"} <= art_types
    for a in arts:
        assert "relative_path" not in a

    # 2. Regression run (CSV)
    ds_reg = client.post(
        "/api/v1/datasets/upload",
        data={"name": "Reg Synth", "dataset_type": "regression", "target_column": "y"},
        files={"file": ("reg.csv", _make_csv_regression_bytes(60), "text/csv")},
    ).json()
    exp_reg = client.post(
        "/api/v1/experiments",
        json={"name": "Real PyTorch Reg", "configuration": {"dataset": {"id": ds_reg["id"]}}},
    ).json()

    sub_reg = client.post(
        f"/api/v1/experiments/{exp_reg['id']}/runs",
        json={
            "executor_type": "pytorch_trainer",
            "random_seed": 7,
            "training_config": {
                "model_id": "simple_mlp",
                "task_type": "regression",
                "target_column": "y",
                "optimizer": "adamw",
                "learning_rate": 0.03,
                "batch_size": 16,
                "epochs": 10,
                "device": "cpu",
            },
        },
    )
    assert sub_reg.status_code == 201, sub_reg.text
    done_reg = _wait_terminal(client, sub_reg.json()["id"])
    assert done_reg["status"] == "completed", done_reg
    rs = done_reg["result_summary"]
    assert rs["final_val_metrics"]["rmse"] >= 0.0
    assert rs["final_val_metrics"]["mae"] >= 0.0
    # Loss should drop substantially from epoch 1 to final epoch
    assert rs["training_history"][-1]["loss"] < rs["training_history"][0]["loss"]
