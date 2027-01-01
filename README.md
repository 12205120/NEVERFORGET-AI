<p align="center">
  <img src="docs/assets/banner.svg" alt="NEVERFORGET AI — Continual Learning Research Platform" width="100%" />
</p>

<h1 align="center">NEVERFORGET AI</h1>

<p align="center">
  <strong>Learn continuously. Adapt efficiently. Never forget what matters.</strong>
</p>

<p align="center">
  A continual-learning research platform for investigating catastrophic forgetting, knowledge retention, replay-memory allocation, and adaptive learning strategies.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square" alt="Python 3.11+" />
  <img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=flat-square" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logoColor=090D18" alt="React 19" />
  <img src="https://img.shields.io/badge/PyTorch-2.9%2B%20(CPU)-EE4C2C?style=flat-square" alt="PyTorch CPU" />
  <img src="https://img.shields.io/badge/Tests-76%20backend%20%7C%2015%20frontend-38B98B?style=flat-square" alt="Tests: 76 backend, 15 frontend" />
  <img src="https://img.shields.io/badge/License-Apache--2.0-3B82F6?style=flat-square" alt="License: Apache-2.0" />
  <img src="https://img.shields.io/badge/Publication%20Status-Not%20Ready-E87585?style=flat-square" alt="Publication Status: Not Ready" />
</p>

---

> **Scientific Transparency Notice:** NEVERFORGET AI is an active research engineering platform, **not** a finished benchmark product or a claim of solving catastrophic forgetting. Its experimental method (**RAAMA**) is currently **inconclusive / under exploratory investigation** and **not ready for academic submission**. All UI sections displaying illustrative data are explicitly labeled `DEMO DATA`.

---

## Project Overview

When neural networks learn tasks sequentially, gradient updates for new tasks frequently overwrite representations needed for earlier tasks — a phenomenon known as **catastrophic forgetting**. Continual learning studies how models can acquire new knowledge while preserving past performance under realistic compute and memory constraints.

**Replay-based methods** mitigate forgetting by keeping a bounded buffer of past training examples and interleaving them with new task data. **How that fixed replay budget is allocated across tasks** matters: uniform or reservoir sampling ignores whether some tasks forget faster than others.

**NEVERFORGET AI** provides a unified local research environment to:

- Configure, persist, and execute reproducible sequential-learning experiments.
- Register versioned datasets with SHA-256 provenance and inspectable previews.
- Compare continual-learning baselines under identical seeds, model initialization, data splits, and evaluation protocols.
- Compute standardized continual-learning metrics ($A_i$, $\mathrm{BWT}_i$, $F_i$) and paired statistical comparisons (Holm–Bonferroni).
- Investigate **Risk-Aware Adaptive Memory Allocation (RAAMA)** — a working research hypothesis asking whether allocating fixed replay memory by estimated forgetting risk improves retention over uniform replay.
- Export vector figures and LaTeX tables with full provenance tracking.

This repository is structured for both **ML researchers** (who need strict protocols, audit trails, and honest baselines) and **engineering reviewers** (who want clean full-stack architecture across React, TypeScript, FastAPI, SQLAlchemy 2.0, and PyTorch).

---

## Key Capabilities

### Genuinely Implemented

| Area | Implemented Capability | Primary Location |
| --- | --- | --- |
| **Research Workspace UI** | Midnight Research Lab interface (React 19 + TypeScript + Tailwind v4) covering Overview, Experiments, Task Sequences, Datasets, Models, Reports, Analytics (`Live Benchmark Lab`, `Validation & Robustness`, `Publication Audit`), and Settings | `src/` |
| **Backend REST API** | Modular FastAPI `/api/v1` service (12 route modules), Pydantic v2 schemas, repository layer, and explicit error handling | `backend/app/api/` |
| **Database Layer** | SQLAlchemy 2.0 typed models and Alembic migrations (`0001`–`0005_sequential_tasks`) targeting PostgreSQL (`psycopg` 3); SQLite used in automated tests | `backend/app/db/`, `backend/alembic/` |
| **Dataset Registry** | Local managed upload (`CSV`, `JSON`, `JSONL`, `TXT`, `Parquet`, 50 MiB cap), SHA-256 checksums, immutable versioning, validation metadata, bounded previews, and `409 Conflict` delete protection | `backend/app/api/routes/datasets.py` |
| **Experiment Orchestration** | Local thread-pool `ExperimentRun` lifecycle (submission, progress, cancellation, log tailing, artifacts, reproducibility snapshots) | `backend/app/api/routes/runs.py` |
| **PyTorch Execution** | Safe CPU-ready training runtime with `weights_only=True` checkpoints and allowlisted models (`SimpleMLP`, `LogisticRegressionClassifier`, `SmallCNN`) | `backend/app/ml/` |
| **Sequential Task Engine** | Ordered task sequences with leak-free train-only `FittedPreprocessor` (`CSV`, `JSON`, `JSONL` adapters), explicit splits, and deterministic seeds | `backend/app/research/tasks/` |
| **Continual Learning Algorithms** | 5 registered, executable PyTorch algorithms sharing `fresh_optimizer_per_task`: `naive_finetuning`, `experience_replay` (`random_per_task` & `reservoir_sampling`), `ewc` (`separate` & `online`), `learning_without_forgetting` (shared-head KL), and experimental `risk_aware_adaptive_memory` (`raama`) | `backend/app/research/algorithms/` |
| **Evaluation & Statistics** | Standardized $R_{i,j}$ matrix, $A_i$, $F_i$, $\mathrm{BWT}_i$, retention metrics, paired t-test, Wilcoxon signed-rank, Cohen's $d_z$, Shapiro–Wilk, and Holm–Bonferroni correction | `backend/app/research/evaluation/` |
| **Publication Pipeline** | Reproducible Matplotlib generator (`Okabe–Ito` colorblind-safe + grayscale-safe) outputting PDF/SVG/300-DPI PNG/CSV/`_provenance.json` and `.md`/`.tex`/`.csv` tables | `backend/app/research/publication/` |
| **Engineering Tooling** | GitHub Actions CI workflow definition (`.github/workflows/ci.yml`), `pyproject.toml` (pytest/ruff/mypy config), `.editorconfig`, `.gitattributes`, `.gitignore`, issue templates, and `CONTRIBUTING.md` | Root & `.github/` |

### Partial, Illustrative, or Demo-Only

- **UI Demo Modules:** Memory Lab (`/memory-lab`), Knowledge Graph (`/knowledge-graph`), Dashboard execution charts, and Analytics demo tabs render illustrative `DEMO DATA` — not live model measurements.
- **Model Catalog vs. Executable Registry:** The frontend catalog displays 9 reference architectures for planning; the backend PyTorch runtime executes **3 models** (`SimpleMLP`, `LogisticRegressionClassifier`, and `SmallCNN` — note `SmallCNN` has no image sequential loader yet).
- **Sequential Data Adapters:** Registry upload accepts `CSV`, `JSON`, `JSONL`, `TXT`, and `Parquet`, whereas the sequential-task runner currently loads **tabular `CSV`, `JSON`, and `JSONL` only** (no image, NLP, or Parquet sequential loaders).
- **Database Environment:** PostgreSQL migrations and models are implemented; local verification uses isolated SQLite because PostgreSQL is not installed in the current development environment (`test_postgres_integration_connectivity` is skipped).
- **Version Control & CI Status:** A CI workflow file exists at `.github/workflows/ci.yml`, but no Git repository or remote hosting is initialized yet.

---

## Product Showcase

All screenshots below are **real captures** (`1440×900`) from the live workspace connected to an isolated FastAPI backend seeded with deterministic `SYNTHETIC_DEMO` data. Full gallery and honest notes: **[docs/assets/screenshots/README.md](docs/assets/screenshots/README.md)**.

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/01_dashboard.png" alt="NEVERFORGET AI Overview Dashboard" /><br/><sub><b>Overview Dashboard</b> — Live <code>/api/v1</code> record counts paired with explicitly labeled <code>DEMO DATA</code> charts.</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/02_datasets.png" alt="NEVERFORGET AI Dataset Registry" /><br/><sub><b>Dataset Registry</b> — 3 uploaded deterministic demo CSV tasks with validation status and versioning.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/06_memory_lab.png" alt="NEVERFORGET AI Memory Lab Prototype" /><br/><sub><b>Memory Lab</b> — Illustrative <code>DEMO DATA</code> prototype (explicitly disclaimed in UI; not live telemetry).</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/07_analytics_publication_audit.png" alt="NEVERFORGET AI Publication Audit" /><br/><sub><b>Publication Audit</b> — Built-in read-only audit view disclosing <code>Major work needed</code> &amp; environment limits.</sub></td>
  </tr>
</table>

### End-to-End Research Workflow

```mermaid
flowchart TD
    A["Dataset Selection & Upload (/datasets)"] --> B["Sequential Task Construction (/task-sequences)"]
    B --> C["Model Configuration (/models)"]
    C --> D["Continual Learning Algorithm (Naive / ER / EWC / LwF / RAAMA*)"]
    D --> E["Sequential Training (CPU PyTorch)"]
    E --> F["Task-wise Evaluation (R_i,j Test Split Only)"]
    F --> G["Forgetting & Retention Analysis (A_i, F_i, BWT_i)"]
    G --> H["Experiment Comparison (CLI & Analytics)"]
    H --> I["Research Report Export (Markdown & LaTeX)"]
```

<sub><i>*RAAMA is experimental and inconclusive. Start the repeatable ~2.6 s CPU demo via <code>python scripts/run_demo.py --export-csv</code> — see <a href="docs/demo/README.md">docs/demo/README.md</a>.</i></sub>

---

## Research Methodology

### Registered Algorithms

| Algorithm ID | Method Family | Notes & Verified Scope |
| --- | --- | --- |
| `naive_finetuning` | Sequential Baseline | Fresh optimizer per task; no replay or regularization |
| `experience_replay` | Replay Baseline | Supports `random_per_task` (uniform) and `reservoir_sampling` |
| `ewc` | Regularization | Empirical diagonal Fisher (`separate` and `online`); classification only |
| `learning_without_forgetting` | Distillation | Shared-head KL distillation; rejects disjoint Class-IL and regression |
| `risk_aware_adaptive_memory` | Adaptive Replay (Experimental) | Working hypothesis (**RAAMA**); estimates task forgetting risk causally without test-set access |

<p align="center">
  <img src="docs/assets/raama_workflow.svg" alt="RAAMA Conceptual Adaptive Memory Allocation Loop" width="100%" />
</p>

### RAAMA Research Hypothesis

> *Under a fixed replay-memory budget $B$, allocating replay capacity according to estimated task-specific forgetting risk may improve knowledge retention compared with uniform replay-memory allocation.*

This is treated strictly as a **falsifiable hypothesis**, not an established contribution. The codebase documents both positive signals and failure modes transparently. See [docs/research/raama_overview.md](docs/research/raama_overview.md) and the full audit documents in [docs/research/publication/](docs/research/publication/).

---

## Architecture Overview

<p align="center">
  <img src="docs/assets/system_architecture.svg" alt="NEVERFORGET AI High-Level System Architecture" width="100%" />
</p>

```mermaid
flowchart LR
    UI["React 19 + TypeScript UI\n(Midnight Research Lab)"] -->|"HTTP /api/v1"| API["FastAPI Backend\n(12 Route Modules)"]
    API --> SVC["Services & Orchestration\n(Thread-Pool Runner)"]
    SVC --> ENG["Continual Learning Engine\n(PyTorch CPU · 5 Algorithms)"]
    ENG --> EVAL["Evaluation & Statistics\n(R_i,j, A_i, F_i, BWT_i, Holm)"]
    API --> DB["SQLAlchemy 2.0 + Alembic\n(PostgreSQL Target / SQLite Tests)"]
    SVC --> STORE["Local Managed Storage\n(Datasets · Logs · Checkpoints)"]
    EVAL --> PUB["Publication Pipeline\n(PDF / SVG / PNG / LaTeX)"]
```

Detailed architectural references:
- [docs/architecture/system_overview.md](docs/architecture/system_overview.md)
- [docs/architecture/data_flow.md](docs/architecture/data_flow.md)
- [docs/architecture/research_engine.md](docs/architecture/research_engine.md)

---

## Tech Stack

| Layer | Technologies (Verified in Repository) |
| --- | --- |
| **Frontend** | React `19.1`, TypeScript `~5.8`, Vite `^6.3.5` (built `v6.4.6`), Tailwind CSS `^4.1`, React Router `^7.6`, Recharts `^3.11`, React Flow (`@xyflow/react ^13.1`), Lucide icons, Inter & JetBrains Mono (`@fontsource`) |
| **Backend** | Python `>=3.11` (locally verified on `3.14.2`), FastAPI `>=0.115`, Uvicorn, Pydantic v2, `pydantic-settings`, `python-multipart` |
| **Persistence** | SQLAlchemy `>=2.0.36`, Alembic `>=1.14`, `psycopg[binary] >=3.2` (PostgreSQL target; SQLite in test suite) |
| **ML & Scientific** | PyTorch `>=2.9,<3.0` (verified `2.16.0+cpu`), NumPy `>=2.0`, SciPy `>=1.14`, Pandas `>=2.2`, Pillow, Matplotlib `>=3.9` |
| **Testing & Quality** | `pytest`, `httpx`, Node built-in test runner (`npm run test:api`), ESLint `9`, TypeScript `tsc --noEmit`, `pyproject.toml` config for Ruff & Mypy |

---

## Installation & Quick Start

Full step-by-step instructions and troubleshooting live in [docs/development/quick_start.md](docs/development/quick_start.md) and [docs/development/troubleshooting.md](docs/development/troubleshooting.md).

### Prerequisites

- **Node.js** `20+` (verified with `v22.22.0`) and **npm**
- **Python** `3.11+` (verified with `3.14.2`)
- **PostgreSQL 15+** for persistent server usage *(optional if only running tests or frontend checks)*

### Windows (PowerShell)

```powershell
# 1. Backend virtual environment & dependencies
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements-ml.txt

# 2. Environment files (never commit .env files)
Copy-Item .env.example .env
# Edit backend/.env to set DATABASE_URL for your local PostgreSQL instance
alembic upgrade head

# 3. Start FastAPI backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# 4. In a second terminal (repo root): frontend setup
Copy-Item .env.example .env.local
npm install
npm run dev
```

### Linux / macOS (Bash)

```bash
# 1. Backend virtual environment & dependencies
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements-ml.txt

# 2. Environment files & migrations
cp .env.example .env
# Edit backend/.env with your local DATABASE_URL
alembic upgrade head

# 3. Start FastAPI backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# 4. In a second terminal (repo root): frontend setup
cp .env.example .env.local
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser. Interactive API docs are served by FastAPI at `http://127.0.0.1:8000/docs` while running.

> **PyTorch Note:** CPU wheels are installed by default so setup works without CUDA toolkits. GPU execution is untested in this repository. Check `pyarrow` note in `backend/requirements.txt` if uploading Parquet on Python `3.14`.

---

## Usage Guide

1. **Register or inspect datasets** (`/datasets`) — upload `CSV`, `JSON`, `JSONL`, `TXT`, or `Parquet`, inspect SHA-256 checksums, validation status, and bounded row previews. See [docs/user_guide/datasets.md](docs/user_guide/datasets.md).
2. **Create a task sequence** (`/task-sequences/new`) — arrange ordered sequential tasks backed by registered `CSV`, `JSON`, or `JSONL` datasets.
3. **Create an experiment** (`/experiments/new`) — configure metadata, learning method, model configuration, and task sequence. See [docs/user_guide/experiments.md](docs/user_guide/experiments.md).
4. **Launch a run** (`/experiments/:experimentId`) — start a safe `test_lifecycle` orchestration check, a single PyTorch run, or a sequential continual-learning run.
5. **Inspect progress, logs & artifacts** — monitor run lifecycle state, tail logs, review reproducibility snapshots, or cancel active runs.
6. **Review evaluation & statistics** (`/analytics`) — open `Live Benchmark Lab` or `Validation & Robustness` for real executed metrics, or `Publication Audit` for readiness status. See [docs/user_guide/results.md](docs/user_guide/results.md).
7. **Regenerate publication figures & tables** — run `python -m app.research.publication.pipeline` against a Phase 3.9–format JSON report (see [docs/research/publication/figure_generation_guide.md](docs/research/publication/figure_generation_guide.md)).
8. **Run automated checks**:

```bash
# Frontend (repo root)
npm run typecheck
npm run lint
npm run test:api
npm run build

# Backend (from backend/)
pytest -v tests app/research/tests app/research/publication/tests
```

Verified baseline check status (Phase 5.1):
- Frontend: `typecheck` (0 errors), `lint` (0 errors, 0 warnings), `test:api` (15/15 passing), `build` (success).
- Backend: `pytest` (76 passed, 1 skipped — optional PostgreSQL connectivity test, 1 warning).
- Alembic head: `0005_sequential_tasks`.

---

## Research Results & Current Status

> **Publication Readiness Verdict (Phase 4.5): `Not ready`** — All results below are **exploratory synthetic results** generated on CPU-only `torch 2.16.0+cpu` using `synthetic_domain_il_heterogeneous_3task` ($n = 8$ paired seeds, budget $B = 30$). **No real-world benchmarks have been executed.**

### Exploratory 6-Way Comparison (Study A, $B = 30$, $n = 8$)

Exact values reproduced from [table1_algorithm_comparison.md](docs/research/publication/tables/table1_algorithm_comparison.md) and [table6_statistical_comparisons.md](docs/research/publication/tables/table6_statistical_comparisons.md):

| Method | $A_2$ Mean ± SD | 95% CI | $F_2$ Mean | $\mathrm{BWT}_2$ Mean | Avg Fill | Extra Buffer (B) |
| --- | ---: | :---: | ---: | ---: | ---: | ---: |
| `er_uniform_30` | 0.7052 ± 0.0458 | [0.6669, 0.7435] | 0.3297 | −0.3297 | 30.00 / 30 | 2,640 |
| `er_reservoir_30` | 0.7052 ± 0.0411 | [0.6709, 0.7395] | 0.3297 | −0.3297 | 30.00 / 30 | 2,640 |
| `raama_risk_30` *(experimental)* | 0.6833 ± 0.0882 | [0.6096, 0.7571] | 0.3609 | −0.3609 | 27.88 / 30 | 2,640 |
| `lwf_T2_a0.5` | 0.6625 ± 0.0622 | [0.6105, 0.7145] | 0.3375 | −0.3375 | 0.00 | 2,888 |
| `ewc_sep_100` | 0.5740 ± 0.0561 | [0.5271, 0.6208] | 0.5703 | −0.5703 | 0.00 | 17,328 |
| `naive_finetuning` | 0.5583 ± 0.0330 | [0.5307, 0.5860] | 0.6031 | −0.6031 | 0.00 | 0 |

**Key takeaway:** Under the exploratory $B = 30$ comparison, RAAMA did **not** outperform Uniform Experience Replay (`er_uniform_30 - raama_risk_30 = +0.0219`, 95% CI `[-0.0271, +0.0708]`, Holm–Bonferroni `p = 1.0000`, RAAMA lost 5 of 8 seeds). In the separate descriptive budget sweep ($B \in \{12, 24, 48, 72\}$, $n = 5$), RAAMA trailed at $B = 12, 24$ and nudged ahead descriptively at $B = 48, 72$ while losing `4.4%–13.3%` of buffer capacity to irreversible eviction (see [table3_memory_budget_sensitivity.md](docs/research/publication/tables/table3_memory_budget_sensitivity.md)).

**Publication artifacts in repository:**
- **7 generated figures** (`fig1`, `fig2`, `fig4`–`fig8` × PDF, SVG, 300-DPI PNG, CSV, `_provenance.json`) in [docs/research/publication/figures/](docs/research/publication/figures/).
- **2 figures honestly withheld as pending** (`fig3`, `fig9`) documented in `pending_figures_manifest.json`.
- **6 tables** (`table1`–`table6` × `.md`, `.tex`, `.csv`) in [docs/research/publication/tables/](docs/research/publication/tables/).
- **Draft manuscript & LaTeX package** in [docs/research/publication/manuscript.md](docs/research/publication/manuscript.md) and [docs/research/publication/latex/](docs/research/publication/latex/).

---

## Limitations & Known Issues

The Phase 4.1 & Phase 4.5 scientific audits identified four concrete engineering/methodological defects that remain **open** and are disclosed openly:

- **`C1` — First-task starvation risk in RAAMA (`raama.py`):** Task 0 initially receives 100% of budget $B$, which starves Tasks 1+ under `no_rebalancing` / `update_freq_2` settings.
- **`C2` — Metadata / config mismatch:** `comparison_validator.py` and `sequential_runner.py` mislabel some RAAMA metadata fields; `sequential_runner.py` omits `epsilon` in one serialization path.
- **`C3` — Incomplete mid-run resume state:** `replay_buffer.py` and `raama.py` omit `_rng`, `_policy_rng`, and several RAAMA replay configuration fields during mid-run checkpoint resume.
- **`C4` — Regression matrix serialization:** `sequential_runner.py` writes `None` values into `ResearchEvaluation.evaluation_matrix` for regression runs.

Additional scope limitations:
- **Synthetic data only:** All recorded results come from synthetic tabular tasks ($\mathbb{R}^4$), not real-world benchmarks (e.g. Split CIFAR, Permuted MNIST, NLP streams).
- **CPU-only verification:** Tested on CPU PyTorch `2.16.0+cpu`; no GPU benchmarks performed.
- **No committed DB/checkpoint archives:** Experiment artifacts and databases are excluded from version control; reproduction requires re-running locally.
- **Single-user local design:** No authentication, multi-tenancy, distributed job queue, or cloud deployment is implemented.
- **Incomplete UI/backend parity:** Memory Lab and Knowledge Graph remain illustrative; `SmallCNN` lacks an image sequential loader.
- **Minor visual polish item:** Generated `fig1_cl_evaluation_overview.png` top dashed arc grazes the caption slightly.

---

## Roadmap

| Status | Milestone |
| --- | --- |
| **Implemented** | Midnight Research Lab UI (Modules 1–9), FastAPI v1 REST API, SQLAlchemy 2.0 + Alembic (`0001`–`0005`), managed local dataset registry, thread-pool orchestration, PyTorch CPU runtime, 5 continual-learning algorithms, evaluation/stats suite, publication figure/table pipeline, Phase 4.1–4.5 audit documentation, Phase 5.1 engineering standards |
| **In Progress** | Phase 5.2 documentation & GitHub presentation; resolving open audit defects `C1`–`C4`; deciding repository `LICENSE` |
| **Planned** | Fixing RAAMA eviction/under-fill and starvation defects; adding real-world benchmark loaders (vision/Parquet/longer task horizons); confirmatory multi-seed experiments; live backend wiring for Memory Lab & Knowledge Graph; PostgreSQL end-to-end verification in CI; Git initialization & release tagging |

---

## Documentation Index

Start at the central documentation hub: **[docs/README.md](docs/README.md)**

- **Demo & Showcase:** [Demo Hub](docs/demo/README.md) · [Walkthrough & Video Script](docs/demo/demo_walkthrough.md) · [Configuration](docs/demo/demo_configuration.md) · [Reproduction](docs/demo/demo_reproduction.md) · [Screenshots](docs/assets/screenshots/README.md) · [Portfolio Case Study](docs/portfolio/project_overview.md)
- **Architecture:** [System Overview](docs/architecture/system_overview.md) · [Data Flow](docs/architecture/data_flow.md) · [Research Engine](docs/architecture/research_engine.md)
- **Research & RAAMA:** [Research Index](docs/research/README.md) · [RAAMA Overview](docs/research/raama_overview.md) · [Manuscript Draft](docs/research/publication/manuscript.md) · [Publication Figures & Tables](docs/research/publication/figure_generation_guide.md)
- **User Guides:** [User Guide Home](docs/user_guide/README.md) · [Experiments](docs/user_guide/experiments.md) · [Datasets](docs/user_guide/datasets.md) · [Results & Reports](docs/user_guide/results.md)
- **Development:** [Quick Start](docs/development/quick_start.md) · [Troubleshooting](docs/development/troubleshooting.md) · [Repository Structure](docs/development/repository_structure.md) · [Environment Configuration](docs/development/environment_configuration.md) · [Testing Guide](docs/development/testing_guide.md) · [Development Standards](docs/development/development_standards.md) · [Security Notes](docs/development/security_notes.md)

---

## Contributing & Scientific Integrity

Contributions are welcome once the repository is hosted. Please read **[CONTRIBUTING.md](CONTRIBUTING.md)**, **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)**, **[SECURITY.md](SECURITY.md)**, and the **[Research Integrity Policy](docs/research/research_integrity_policy.md)** before opening an issue or pull request.

- Never commit `.env` files, credentials, raw datasets, or `.pt` checkpoints.
- Never fabricate metrics, screenshots, citations, or benchmark results.
- Preserve negative, null, and inconclusive results transparently.
- Run both frontend and backend check suites before submitting changes.

---

## License

Project-owned code and original materials in **NEVERFORGET AI** are licensed under the **Apache License, Version 2.0** (`Apache-2.0`). The full, unmodified official license text is available in the root **[LICENSE](LICENSE)** file.

Third-party dependencies, fonts, icons, datasets, models, and external research materials retain their own separate licenses and are **not** relicensed under Apache-2.0. Before redistributing binaries, containers, or third-party assets, review **[Final Dependency & Third-Party License Inventory](docs/release/final_dependency_license_inventory.md)** and **[Third-Party Licenses](docs/development/third_party_licenses.md)** (including flagged `LGPL-3.0-only` `psycopg`/`psycopg-binary`, `MPL-2.0` `certifi`/`lightningcss`, `OFL-1.1` `@fontsource/*`, and multi-license `torch` obligations).

*Attribution status: The standard Apache-2.0 Appendix placeholder remains unmodified pending the project owner's legal copyright-holder notice.*
