# NEVERFORGET AI — Backend API (Phase 2.5 Experiment Orchestration)

Modular FastAPI backend with SQLAlchemy 2.0, Alembic migrations, PostgreSQL (`psycopg` 3) support, managed local dataset storage, and bounded local experiment orchestration infrastructure.

> **Current Phase Scope:** Health/system endpoints, CRUD persistence, dataset registry/storage/validation/preview, and local experiment orchestration with a safe built-in **`test_lifecycle`** executor (`is_ml_training: false`). **Zero PyTorch/TensorFlow training, zero continual-learning algorithms, zero GPU execution, and zero fake ML metrics.**

## Project Structure

```text
backend/
├── app/
│   ├── main.py                      # FastAPI factory, CORS, logging, error handlers
│   ├── api/
│   │   ├── router.py                # Central /api/v1 router registration
│   │   └── routes/
│   │       ├── health.py            # GET /api/v1/health
│   │       ├── system.py            # GET /api/v1/system/info
│   │       ├── experiments.py       # /api/v1/experiments CRUD
│   │       ├── task_sequences.py    # /api/v1/task-sequences CRUD
│   │       ├── model_configurations.py  # /api/v1/model-configurations CRUD
│   │       └── research_records.py  # /api/v1/research-records CRUD
│   ├── core/
│   │   ├── config.py                # pydantic-settings (APP_*, CORS_ORIGINS, DATABASE_URL)
│   │   └── logging.py               # Standard-library logging configuration
│   ├── db/
│   │   ├── base.py                  # SQLAlchemy 2.0 DeclarativeBase, JsonType, UTC mixins
│   │   └── session.py               # Engine, SessionLocal factory, get_db dependency
│   ├── models/
│   │   ├── experiment.py            # Experiment + ExperimentStatus enum
│   │   ├── task_sequence.py         # TaskSequence
│   │   ├── model_configuration.py   # ModelConfiguration
│   │   └── research_record.py       # ResearchRecord (optional FK -> experiments.id)
│   ├── repositories/                # Data-access layer isolating SQLAlchemy queries
│   ├── schemas/                     # Strict Pydantic v2 request/response schemas
│   └── services/
│       └── system_service.py        # Health & centralized capability matrix
├── alembic/
│   ├── env.py                       # Wired to app.core.config + Base.metadata
│   ├── script.py.mako
│   └── versions/
│       └── 0001_initial_research_entities.py
├── tests/
│   ├── conftest.py                  # Isolated temporary SQLite fixtures (FKs enabled)
│   ├── test_health.py
│   ├── test_system.py
│   └── test_database_and_crud.py    # ORM, CRUD, pagination, FK SET NULL, Alembic & optional PG test
├── alembic.ini
├── pytest.ini
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Entity Relationships

- `experiments` (1) → `research_records` (*): nullable foreign key `research_records.experiment_id` referencing `experiments.id` with `ON DELETE SET NULL`. Deleting an experiment preserves linked research records safely instead of cascading deletion.
- `task_sequences` and `model_configurations` are independently reusable entities with no destructive cascades.
- PostgreSQL stores UUID primary keys as native `UUID` and structured configs as native `JSONB` (via SQLAlchemy `with_variant`).

## Local Setup

### 1. Create & activate virtual environment
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
*(macOS/Linux: `source .venv/bin/activate`)*

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Install & prepare local PostgreSQL
Install PostgreSQL 15+ (Windows installer, Homebrew `postgresql@16`, or distro package), then create a dedicated database and user:
```sql
CREATE USER neverforget_user WITH PASSWORD 'your_strong_local_password';
CREATE DATABASE neverforget_ai OWNER neverforget_user;
```

### 4. Configure `.env`
```powershell
Copy-Item .env.example .env
```
Update `DATABASE_URL` in `.env` with your local credentials:
```env
DATABASE_URL=postgresql+psycopg://neverforget_user:your_strong_local_password@127.0.0.1:5432/neverforget_ai
```

### 5. Run Alembic migrations
Apply schema migrations explicitly (the app never calls `create_all()` on startup):
```bash
alembic upgrade head
```
Generate future migrations after editing models:
```bash
alembic revision --autogenerate -m "describe_change"
```

### 6. Verify connection & start API
```bash
python -c "from sqlalchemy import text; from app.db.session import get_engine; print(get_engine().connect().execute(text('SELECT 1')).scalar_one())"
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

## API Endpoints (`/api/v1`)

| Resource | Endpoints |
| --- | --- |
| Health | `GET /api/v1/health` |
| System | `GET /api/v1/system/info` |
| Experiments | `POST`, `GET`, `GET /{experiment_id}`, `PATCH /{experiment_id}`, `DELETE /{experiment_id}` |
| Task Sequences | `POST`, `GET`, `GET /{sequence_id}`, `PATCH /{sequence_id}`, `DELETE /{sequence_id}` |
| Model Configurations | `POST`, `GET`, `GET /{configuration_id}`, `PATCH /{configuration_id}`, `DELETE /{configuration_id}` |
| Research Records | `POST`, `GET`, `GET /{record_id}`, `PATCH /{record_id}`, `DELETE /{record_id}` |
| Datasets | `POST /upload`, `POST /{dataset_id}/versions`, `GET`, `GET /{dataset_id}`, `PATCH /{dataset_id}`, `DELETE /{dataset_id}`, `GET /{dataset_id}/preview`, `GET /{dataset_id}/versions`, `GET /{dataset_id}/versions/{version_id}` |
| Experiment Orchestration | `POST /experiments/{experiment_id}/runs`, `GET /experiments/{experiment_id}/runs`, `GET /runs/{run_id}`, `POST /runs/{run_id}/cancel`, `GET /runs/{run_id}/progress`, `GET /runs/{run_id}/logs`, `GET /runs/{run_id}/artifacts`, `GET /runs/{run_id}/reproducibility` |
| ML Runtime & Hardware | `GET /api/v1/system/hardware`, `GET /api/v1/system/ml-models` |

Collection endpoints accept bounded pagination (`limit=1..100`, `offset>=0`). Docs: `/docs` and `/redoc`.

## Managed Local Dataset Storage (Phase 2.4)

- Configured via `DATASET_STORAGE_DIR` (default `./storage/datasets`, excluded via `.gitignore`), `DATASET_MAX_UPLOAD_BYTES` (default `52428800` / 50 MiB), and `DATASET_PREVIEW_MAX_ROWS` (default `50`).
- Layout: `storage/datasets/<dataset_uuid>/v<version>/<generated_uuid>.<ext>`.
- Supported formats: `.csv`, `.json`, `.jsonl`, `.txt`, `.parquet` (note: optional `pyarrow` is required for Parquet schema/preview inspection; on Python 3.14 where `pyarrow` is optional, uploaded Parquet files are stored with checksum verification and marked `pending`).
- **Important Backup Notice:** Backing up PostgreSQL **alone** is insufficient. Always back up both the PostgreSQL database (`pg_dump`) **and** the managed `backend/storage/datasets/` directory together to preserve dataset provenance and checksums.
- **Security Note:** Single-user trusted local development environment (authentication is not yet implemented). Raw server paths are never exposed in API responses, uploads stream in 64 KiB chunks with SHA-256 verification and path-traversal guards, and deleting a dataset referenced by an experiment or task sequence returns `409 Conflict`.

## Local Experiment Orchestration (Phase 2.5)

- **Configuration env vars:** `EXPERIMENT_STORAGE_DIR` (default `./storage/experiments`, gitignored), `MAX_CONCURRENT_RUNS` (default `2`), `MAX_LOG_LINES_PER_REQUEST` (default `500`), `ORCHESTRATION_TEST_STEP_DELAY_MS` (default `250`).
- **State machine (`app/services/run_lifecycle.py`):** `queued → validating → preparing → running → completed | failed | cancelling → cancelled`. Terminal states cannot restart; API clients cannot set arbitrary statuses.
- **Executor adapter (`app/services/execution_adapter.py`):** Abstract `ExecutionAdapter` / `ExecutionReporter` contract with allowlisted `EXECUTOR_REGISTRY` containing only `test_lifecycle` (`TestLifecycleExecutor`, `is_ml_training: false`, no shell/command execution, zero fake ML metrics).
- **Pre-flight validation (`app/services/run_validator.py`):** Verifies experiment existence, JSON config object, allowlisted `execution_mode="local"` & `executor_type="test_lifecycle"`, dataset existence + `validation_status=="valid"` + file existence + SHA-256 match, linked task sequence & model config references. Captures immutable `configuration_snapshot`, `environment_snapshot`, and `reproducibility_snapshot` (`bitwise_reproducibility_guaranteed: false`).
- **Execution manager (`app/services/execution_manager.py`):** Bounded `ThreadPoolExecutor(max_workers=MAX_CONCURRENT_RUNS)`, duplicate active run guard (`409`), concurrency limit (`429`), cooperative cancellation via `threading.Event`, and startup restart recovery (`recover_interrupted_runs()`) marking interrupted active runs `failed` without auto-relaunch.
- **Storage layout:** `storage/experiments/<experiment_uuid>/runs/<run_uuid>/{logs/run.log.jsonl,artifacts/,checkpoints/}`. API artifact responses exclude internal relative/absolute server paths.
- **Deletion protection:** `experiment_runs.experiment_id` uses `ON DELETE RESTRICT`; `DELETE /api/v1/experiments/{id}` returns `409 Conflict` when historical runs exist.
- **Backup notice:** Back up PostgreSQL together with both `backend/storage/datasets/` and `backend/storage/experiments/`.

## PyTorch Model Execution Infrastructure (Phase 2.6)

- **Install CPU-safe baseline (default):**
  ```bash
  pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
  pip install -r requirements-ml.txt
  ```
- **Install CUDA-enabled PyTorch (only when supported by your GPU driver & Python version):**
  ```bash
  pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cu128
  python -c "import torch; print(torch.__version__, torch.cuda.is_available())"
  ```
  *(Note: On this dev machine, `nvidia-smi` reports **NVIDIA GeForce RTX 3050 Laptop GPU** / Driver 581.95 / CUDA 13.0 driver support, while the installed venv uses the CPU-safe `torch` build so CPU tests run cleanly without bundling CUDA toolkits.)*
- **Runtime modules (`backend/app/ml/`):**
  - `device_manager.py`: live PyTorch runtime probe (`auto`, `cpu`, `cuda`; fails fast if explicit `cuda` is unavailable).
  - `random_state.py`: seeds Python `random`, NumPy, PyTorch CPU, and CUDA RNGs (when available) with optional deterministic mode (`bitwise_reproducibility_guaranteed: false`).
  - `model_registry.py`: explicit allowlist (`simple_mlp`, `logistic_regression`, `small_cnn` — zero arbitrary imports).
  - `dataset_loader.py`: managed-storage loaders for **CSV classification/regression** and **JSONL text classification** (hashed BoW baseline vectorizer), deterministic seeded split, explicit missing-value policy (`drop`/`mean`/`error`), SHA-256 check, row cap (`ML_MAX_DATASET_SAMPLES=50000`). Extensible Pillow helper included for future multi-file image ingestion.
  - `base_trainer.py` & `metrics.py`: real mini-batch training loop, `inference_mode` eval, `CrossEntropyLoss` / `BCEWithLogitsLoss` / `MSELoss`, `SGD` / `Adam` / `AdamW`, cancellation checks, and real accuracy/precision/recall/F1/confusion matrix/MSE/RMSE/MAE metrics.
  - `checkpoint_manager.py`: pure `state_dict` `.pt` checkpoints (unique filenames, no silent overwrite, `weights_only=True` safe reload).
  - `runtime.py`: `PyTorchExecutionAdapter` integrated directly into Phase 2.5 `LocalExecutionManager` (`executor_type="pytorch_trainer"`).
- **Resource limits:** `ML_MAX_EPOCHS=200`, `ML_MAX_BATCH_SIZE=1024`, `ML_MAX_DATASET_SAMPLES=50000`, `MAX_CONCURRENT_RUNS=2`. Local single-process execution only (not production-grade sandboxing).
- **Phase 2.6 scope note:** Single-task PyTorch training/evaluation only. Continual-learning retention/forgetting metrics and adaptive memory algorithms are deferred to Phase 3.

## Testing

Fast isolated unit & API CRUD tests (temporary SQLite with `PRAGMA foreign_keys=ON`):
```bash
pytest -v
```
Optional PostgreSQL integration test (use a **dedicated test database**, never your real research DB):
```powershell
$env:TEST_DATABASE_URL="postgresql+psycopg://neverforget_user:password@127.0.0.1:5432/neverforget_ai_test"
pytest -v
```

## Backup & Restore (PostgreSQL)

**Backup (custom compressed archive):**
```bash
pg_dump -U neverforget_user -h 127.0.0.1 -Fc -f neverforget_ai_backup.dump neverforget_ai
```

**Restore into an empty target database:**
```bash
createdb -U neverforget_user -h 127.0.0.1 neverforget_ai_restore
pg_restore -U neverforget_user -h 127.0.0.1 -d neverforget_ai_restore --no-owner neverforget_ai_backup.dump
```
Never restore over an active database without taking a fresh backup first.
