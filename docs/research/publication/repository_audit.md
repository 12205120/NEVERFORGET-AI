# Phase 4.1 — Repository & Architecture Audit

**Audit Date:** 2026-12-30  
**Scope:** Full source-code, migration, test, artifact, and frontend provenance inspection of `<REPO_ROOT>`.  
**Method:** Direct inspection of actual source files and directory listings; prior roadmap completion claims were **not** trusted without verification.

---

## 1. High-Level Architecture Inventory

| Subsystem | Status | Primary Locations | Verified Reality |
|---|---|---|---|
| **Frontend Workspace (React + TS + Vite)** | Implemented | `src/pages/*`, `src/components/*`, `src/api/*` | Complete 9-module Midnight Research Lab UI. Mixes live backend views (`Live Benchmark Lab`, `Validation & Robustness`, `ReportsPage`, `Experiments`) with static `DEMO DATA` tabs (`AnalyticsPage.tsx` overview cards & Demo Comparison/Retention/Forgetting/Memory/Tasks tabs). |
| **Backend API (FastAPI)** | Implemented | `backend/app/main.py`, `backend/app/api/routes/*` (12 route files) | Clean layered separation (`api/routes`, `schemas`, `services`, `repositories`, `models`, `db`, `ml`, `research`). |
| **Persistence (SQLAlchemy 2.0 + Alembic)** | Partial (code ready, DB absent locally) | `backend/app/models/*`, `backend/alembic/versions/0001..0005` | Schema and 5 migrations exist up to `0005_sequential_tasks`. **PostgreSQL is NOT installed locally** (`test_postgres_integration_connectivity` skipped); tests execute against in-memory SQLite. |
| **Dataset Infrastructure** | Partial (tabular only) | `backend/app/services/dataset_*.py`, `backend/app/research/tasks/adapters.py` | Managed local storage, SHA-256 checksums, versioning, leak-free train-only `FittedPreprocessor` exist. **Sequential adapters support CSV/JSON/JSONL ONLY** — no Parquet, TXT, image, or tokenized NLP loaders. |
| **Experiment Orchestration** | Implemented | `backend/app/services/execution_manager.py`, `run_lifecycle.py`, `run_validator.py`, `run_artifacts.py` | Controlled local thread-pool orchestration, lifecycle state machine, cancellation events, SHA-256 artifacts. **No persisted runs exist inside the repository** (no `backend/storage/` directory). |
| **PyTorch Runtime & Models** | Partial (tiny models, CPU only) | `backend/app/ml/*` (`model_registry.py`, `device_manager.py`, `checkpoint_manager.py`, `random_state.py`) | Runtime runs CPU-only `torch 2.16.0+cpu` (`cuda_available: false`). **Only 3 executable models exist** (`SimpleMLP`, `LogisticRegressionClassifier`, `SmallCNN`), whereas the frontend catalog lists 9 vision/NLP backbones (`ResNet-18/50`, `VGG-16`, `ViT-Base`, `DeiT-Small`, `BERT-Base`, `DistilBERT`, `MobileNetV3`, `EfficientNet-B0`). `SmallCNN` has no matching image loader. |
| **Research Engine** | Implemented | `backend/app/research/*` | 5 executable algorithms (`naive_finetuning`, `experience_replay`, `ewc`, `learning_without_forgetting`, `risk_aware_adaptive_memory`), unified metrics, SciPy statistical suite, synthetic benchmark registry, causal risk validator, failure analyzer. |
| **Automated Tests** | Implemented (73 passed, 1 skipped) | `backend/tests/*`, `backend/app/research/tests/*`, `src/api/__tests__/*` | Genuine unit + API + mathematical equality tests. Postgres connectivity skipped locally. |
| **Saved Research Artifacts** | **Missing from repo** | No `backend/storage/` or `experiments/` dir | **Zero** `.db`, `.sqlite`, `.pt`, `.csv`, or JSON run artifacts exist inside `<REPO_ROOT>`. Validation outputs exist only in ephemeral agent `scratch/` directory (`phase39_report.json`). |

---

## 2. Verified Defects, Stale Metadata & Technical Debt

| Severity | File & Lines | Issue | Impact |
|---|---|---|---|
| **High (Scientific / Ablation)** | [raama.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/raama.py#L401-L421) | On `Task 0`, `should_update` is forced `True`, allocating 100% of `B` to Task 0. When `enable_dynamic_rebalancing=False` (`no_rebalancing`) or `update_frequency=2` (`update_freq_2`), Task 1 sets `new_quota = max(0, B - B) = 0`. | Those ablations test **Task-0 monopolization (`{30, 0, 0}` / `{20, 0, 5}`)** instead of static uniform allocation vs adaptive rebalancing. |
| **Medium (Correctness / Resume)** | [replay_buffer.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/replay_buffer.py#L398-L427), [raama.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/raama.py#L534-L549) | `ReplayBuffer.to_serializable_dict()` / `load_serializable_dict()` omits `_rng` state; `RAAMA.save_state()` / `load_state()` omits `_policy_rng`, `_replay_batch_size`, `_replay_ratio`, and `_class_labels`. | Mid-sequence checkpoint resume breaks deterministic sampling trajectories for stochastic replay and `random` policy runs. |
| **Medium (Reporting Bug)** | [comparison_validator.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/comparison_validator.py#L96-L108) | `overhead_note` omits `risk_aware_adaptive_memory` and falls through to `"Zero auxiliary memory or regularization state."` | Misstates RAAMA's memory mechanism in fair-comparison disclosure payloads. |
| **Medium (Reporting Bug)** | [sequential_runner.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/sequential_runner.py#L821-L833) | `result_summary["note"]` omits `is_raama` and labels RAAMA runs as `"Measured Naive Fine-tuning sequential baseline with fresh optimizer per task and zero anti-forgetting mitigation."` | Misleading metadata persisted in DB/API run summaries. |
| **Medium (Config Gap)** | [sequential_runner.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/sequential_runner.py#L338-L353) | `"epsilon"` is missing from the allowlist of RAAMA ablation hyperparameters forwarded from `sequential_config`. | API-submitted RAAMA runs silently ignore custom `epsilon` values. |
| **Medium (DB Consistency)** | [sequential_runner.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/sequential_runner.py#L754) | `ResearchEvaluation.evaluation_matrix` stores `eval_matrix.values` (all `None` for regression) instead of `norm_score_matrix.values`. | Regression matrices are missing from the DB column (preserved only in JSON artifact & `result_summary`). |
| **Low (UX Provenance)** | [AnalyticsPage.tsx](file:///<PARENT_DIR>/NeverForget%20Ai/src/pages/AnalyticsPage.tsx#L238-L293) | Page header displays `DEMO DATA` badge and demo KPI cards even when default active tab is `Live Benchmark Lab`. | Can confuse readers distinguishing illustrative UI metrics from live SciPy evaluations. |
| **Low (Stale Text)** | [sequential_runner.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/sequential_runner.py#L159), [benchmarks.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/benchmarks.py#L66) | Stale `"Phase 3.8"` error text and `"Compatible with ALL FOUR algorithms."` (lists 5). | Minor documentation drift. |
| **Low (Tech Debt)** | `backend/app/research/algorithms/*.py` | ~150 LOC of training/eval DataLoader loop boilerplate duplicated across all 5 algorithms; `naive_finetuning.py` line 246 stores unused `_last_optimizer_state`; `experience_replay.py` line 255–260 omits `train_r2`. | Increases maintenance risk when modifying training parity (e.g., LR schedules, optimizer persistence, multi-head support). |
| **Low (Approximation)** | [replay_buffer.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/replay_buffer.py#L328-L332) | `estimated_bytes()` assumes a fixed `64 B` metadata overhead per sample instead of measuring actual string/object allocations. | Byte counts are estimates, not exact heap footprints. |
| **Low (External Folder)** | `<PARENT_DIR>/NeverForget%20Ai` | Stray sibling folder created by URL-encoded `%20` in an earlier Phase 3.7 tool call. | Harmless outside repo; user may delete manually. |

---

## 3. Summary
The **software engineering foundation is genuine, modular, and well-tested** (zero fake ML stubs inside the backend research engine). However, **six concrete bugs/reporting omissions**, the **absence of persisted repository artifacts**, **lack of real datasets/backbones**, and **CPU-only execution** prevent treating the platform as publication-ready today.
