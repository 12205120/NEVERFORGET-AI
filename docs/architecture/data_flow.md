# Data Flow & Execution Lifecycle

This document traces how datasets, experiments, execution runs, artifacts, and evaluations move through NEVERFORGET AI.

## 1. Dataset Ingestion & Provenance Flow

```mermaid
flowchart LR
    U["User Uploads File\n(CSV / JSON / JSONL / TXT / Parquet)"] --> V["FastAPI Validation\n(Format, Size <= 50 MiB)"]
    V --> H["SHA-256 Checksum &\nSchema Inspection"]
    H --> FS["Managed Local Storage\n(DATASET_STORAGE_DIR)"]
    H --> DB["Database Record\n(Dataset & Immutable Version)"]
    DB --> P["Bounded Row Preview\n(<= 50 Rows)"]
```

- **Integrity:** Every uploaded file receives a SHA-256 digest and immutable version entry.
- **Delete Safety:** Datasets referenced by downstream records return `409 Conflict` instead of silently breaking provenance.
- **Sequential Runner Scope:** While the registry accepts `CSV`, `JSON`, `JSONL`, `TXT`, and `Parquet`, the continual-learning task adapter currently loads tabular **`CSV`, `JSON`, and `JSONL` only**.

## 2. Experiment Run Lifecycle

```mermaid
stateDiagram-v2
    [*] --> queued: POST /experiments/{id}/runs
    queued --> running: Thread-pool worker acquires slot
    running --> completed: All steps & artifacts persisted
    running --> failed: Validation or runtime error logged
    queued --> cancelled: POST /runs/{id}/cancel
    running --> cancelled: Cancel token observed
    completed --> [*]
    failed --> [*]
    cancelled --> [*]
```

Every run records:
1. **Configuration & reproducibility snapshot** (algorithm parameters, model config, dataset version IDs, random seed, PyTorch/Python environment info).
2. **Structured progress updates** exposed via `GET /api/v1/runs/{run_id}/progress`.
3. **Bounded log tailing** via `GET /api/v1/runs/{run_id}/logs` (`MAX_LOG_LINES_PER_REQUEST`, default `500`).
4. **Artifacts** under `EXPERIMENT_STORAGE_DIR` (JSON metrics, logs, and `weights_only=True` `.pt` checkpoints).

## 3. Sequential Training & Evaluation Data Flow

```mermaid
sequenceDiagram
    participant Runner as Sequential Runner
    participant Adapter as Task Adapter (FittedPreprocessor)
    participant Algo as CL Algorithm
    participant Eval as Evaluation Matrix
    participant Store as DB & Artifacts

    loop For task i in ordered sequence
        Runner->>Adapter: Load task i train/val/test splits
        Adapter->>Adapter: Fit preprocessor on TRAIN split only
        Runner->>Algo: Train on task i (fresh optimizer per task)
        opt Replay-based method
            Algo->>Algo: Update bounded buffer (train examples only)
        end
        loop For seen task j <= i
            Runner->>Eval: Evaluate model on task j test split
            Eval-->>Runner: Record R_{i,j}
        end
        Runner->>Store: Persist metrics & optional checkpoint
    end
    Runner->>Eval: Compute A_i, F_i, BWT_i, retention metrics
    Runner->>Store: Save ResearchEvaluation record
```

**Data-Leakage Guard:** Preprocessors (`FittedPreprocessor`) fit exclusively on training splits. Replay selection and RAAMA risk estimation do **not** read test-split evaluations.

## 4. Known Data-Flow Defects (Open from Audits)
- **`C3`:** Mid-run checkpoint resume drops `_rng`, `_policy_rng`, and some RAAMA replay config fields (`replay_buffer.py`, `raama.py`).
- **`C4`:** Regression runs currently serialize `None` entries into `ResearchEvaluation.evaluation_matrix` (`sequential_runner.py`).
- **Local Artifact Policy:** Local `storage/` outputs, SQLite files, and `.pt` checkpoints are excluded from Git via `.gitignore`.
