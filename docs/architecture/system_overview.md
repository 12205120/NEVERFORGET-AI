# System Overview

This document describes the **actual implemented architecture** of NEVERFORGET AI across the frontend workspace, FastAPI backend, persistence layer, local orchestration runner, and continual-learning research engine.

![NEVERFORGET AI System Architecture](../assets/system_architecture.svg)

## High-Level Component Diagram

```mermaid
flowchart TB
    subgraph FE["Frontend Workspace (React 19 + TypeScript + Vite)"]
        Pages["Pages & Context Providers (src/pages/, src/context/)"]
        APIClient["Typed API Client (src/api/)"]
        Pages --> APIClient
    end

    subgraph BE["Backend API (FastAPI /api/v1)"]
        Router["Central Router (backend/app/api/router.py)"]
        Routes["12 Route Modules"]
        Services["Services & Orchestration"]
        Repos["Repositories (SQLAlchemy 2.0)"]
        Router --> Routes --> Services --> Repos
    end

    subgraph ML["Execution & Research Engine (PyTorch CPU)"]
        MLRT["ML Runtime & Model Registry (backend/app/ml/)"]
        CL["Continual Learning Engine (backend/app/research/)"]
        PUB["Publication Pipeline (backend/app/research/publication/)"]
        CL --> MLRT
        PUB --> CL
    end

    subgraph ST["Local Storage & Database"]
        DB["PostgreSQL Target / SQLite Tests (Alembic 0001..0005)"]
        FS["Managed Storage: Datasets, Run Logs, .pt Checkpoints"]
    end

    APIClient -->|"HTTP JSON / Multipart"| Router
    Services --> ML
    Repos --> DB
    Services --> FS
```

## Layer Responsibilities

### 1. Frontend (`src/`)
- Built with **React 19.1**, **TypeScript 5.8**, **Vite 6**, **Tailwind CSS v4**, **React Router v7**, **Recharts**, and **React Flow**.
- Implements the locked **Midnight Research Lab** design system (`#090D18` background, `#101729` sidebar, `#151E31` surface, `#29334A` border, `#9275FF` violet, `#45D5D0` cyan).
- Communicates with the backend strictly through a centralized typed client (`src/api/client.ts`) configured via `VITE_API_BASE_URL` (default `http://127.0.0.1:8000/api/v1`).
- **Live vs. Illustrative UI:** Experiments, Task Sequences, Datasets, Model Configurations, Reports, Overview counts, and Analytics live tabs (`Live Benchmark Lab`, `Validation & Robustness`, `Publication Audit`) read/write backend APIs. Memory Lab, Knowledge Graph, and Analytics demo matrices remain clearly labeled `DEMO DATA`.

### 2. FastAPI Backend (`backend/app/api/`)
- Registers 12 route modules under `/api/v1` in `backend/app/api/router.py`:
  - `health.py`, `system.py` — liveness, capabilities, hardware probe, allowlisted ML models
  - `experiments.py`, `runs.py` — experiment CRUD and local `ExperimentRun` orchestration
  - `task_sequences.py`, `sequential_tasks.py` — sequence CRUD and sequential task definitions
  - `model_configurations.py`, `research_records.py` — persisted model configs and research reports
  - `datasets.py` — multipart uploads, SHA-256 checksums, immutable versions, previews
  - `research.py`, `evaluation.py`, `validation.py` — continual-learning engine execution, evaluations, and Phase 3.9 validation suite
- Uses **Pydantic v2** schemas for strict input/output validation and `pydantic-settings` for environment configuration (`backend/app/core/config.py`).

### 3. Persistence (`backend/app/db/`, `backend/app/models/`, `backend/alembic/`)
- Uses synchronous **SQLAlchemy 2.0** typed declarative mappings with `UUID` primary keys and `JSONB` (PostgreSQL) / `JSON` (SQLite) variant types.
- Schema evolution is managed explicitly via **Alembic** migrations `0001_initial_research_entities` through `0005_sequential_tasks`. The app never calls `create_all()` on startup.
- Automated tests run against isolated temporary SQLite databases with foreign-key enforcement enabled. Real PostgreSQL is targeted for persistent server usage (`test_postgres_integration_connectivity` is currently skipped when Postgres is absent locally).

### 4. Local Execution & ML Runtime (`backend/app/ml/`)
- Bounded local thread-pool orchestration controlled by `MAX_CONCURRENT_RUNS` (default `2`). No Redis, Celery, Docker, or Kubernetes workers are used.
- Safe allowlisted PyTorch model registry (`backend/app/ml/model_registry.py`) supporting:
  - `SimpleMLP`
  - `LogisticRegressionClassifier`
  - `SmallCNN` *(no sequential image loader implemented yet)*
- Checkpoints are saved and loaded safely using `weights_only=True`.

### 5. Continual Learning Engine (`backend/app/research/`)
- Decoupled Python research package covering benchmark protocols, sequential task adapters, 5 continual-learning algorithms, evaluation matrix & SciPy statistical testing, validation suite orchestration, and publication figure/table export.
- See [Research Engine](research_engine.md) for details.

## Explicit Non-Goals in Current Phase
- No user authentication, RBAC, or multi-tenancy.
- No cloud deployment, object storage, or distributed job queue.
- No GPU/CUDA benchmark validation (current verification is CPU-only `torch 2.16.0+cpu`).
