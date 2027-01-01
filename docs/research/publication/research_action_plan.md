# Phase 4.1 — Prioritized Research Action Plan (Pre-Publication)

**Goal:** Close every correctness, fairness, reproducibility, evidence, and literature gap identified in Phase 4.1 before beginning paper drafting.

---

## 1. Critical Priority (Correctness & Invalid Scientific Conclusions)

| ID | Problem | Why It Matters | Required Action | Expected Evidence of Completion | Dependencies |
|---|---|---|---|---|---|
| **C1** | `raama.py` L401–L421 forces Task 0 to take 100% of `B`, causing `no_rebalancing` and `update_freq_2` to starve Tasks 1–2 (`0` slots). | Invalidates 2 of 12 reported ablations in Phase 3.9. | Fix fallback/initial quota rule so skipping adaptive updates holds balanced/existing policy rather than monopolizing Task 0; re-run affected ablations. | Unit test verifying non-zero Task 1 quota under `no_rebalancing`/`update_freq=2` + updated ablation table. | None |
| **C2** | `comparison_validator.py` L96–L108 and `sequential_runner.py` L821–L833 mislabel RAAMA as `"Zero auxiliary memory"` / `"Naive Fine-tuning"`; `epsilon` omitted at L338–L353. | Corrupts exported fairness disclosures and API run summaries. | Add explicit `risk_aware_adaptive_memory` branches and forward `epsilon`. | Regression tests asserting accurate `overhead_note`, `note`, and forwarded `epsilon`. | None |
| **C3** | `ReplayBuffer` & `RAAMA` checkpoint load drops `_rng`, `_policy_rng`, `_replay_ratio`, `_replay_batch_size`, `_class_labels`. | Breaks deterministic mid-sequence checkpoint resumption. | Serialize/restore NumPy `bit_generator.state` and RAAMA config fields safely (JSON-safe primitives for `weights_only=True`). | Test proving resumed run produces bitwise-identical buffers/metrics vs uninterrupted run. | None |
| **C4** | `ResearchEvaluation.evaluation_matrix` stores `None`s for regression runs (`sequential_runner.py` L754). | DB query layer loses regression matrices. | Persist `norm_score_matrix.values` for regression (matching `evaluation_matrix.json`). | Unit test verifying non-null regression matrix in DB. | None |

---

## 2. High Priority (Essential Experiments, Baselines & Real Evidence)

| ID | Problem | Why It Matters | Required Action | Expected Evidence of Completion | Dependencies |
|---|---|---|---|---|---|
| **H1** | Zero real-world continual-learning benchmarks; only tiny synthetic `R^4` Gaussians (`T ≤ 3`). | Synthetic toy tasks cannot support publication claims in any peer-reviewed ML venue. | Add image/real-tabular dataset loaders (`adapters.py` + `model_registry.py`) and evaluate on **≥ 3 standard benchmarks** with **`T ≥ 5–10` tasks** (e.g., Split-MNIST, Permuted-MNIST, Split-CIFAR-10/100, and/or real multi-domain tabular benchmarks). | Validated dataset loaders + reproducible benchmark specs + raw run outputs on real datasets. | C1–C3, Git init (M1), GPU optional |
| **H2** | Missing modern adaptive replay / competitive baselines & untuned baseline hyperparameters. | Comparing only against untuned Naive/ER/EWC/LwF fails venue review standards. | Add validation-split hyperparameter tuning (strictly excluding test splits!) for all baselines, true/model-sampled Fisher option for EWC, multi-head Task-IL option for LwF, and compare against **at least 1–2 published adaptive replay baselines** (e.g., CBRS, DER++, MIR). | Tuning logs + fair-comparison report showing identical compute/tuning budgets. | H1 |
| **H3** | Low statistical power (`n=8` exploratory, `n=5` descriptive) and RAAMA trailing Uniform at `B ≤ 30`. | Cannot distinguish real effects from seed variance. | Run **power analysis** to select `n ≥ 15–30` seeds across ≥ 3 benchmarks; test both original RAAMA and an explicitly separated hypothesis revision (e.g., soft/non-destructive allocation or unbiased monitoring slice counted inside `B`). | Holm–Bonferroni corrected paired tables with power calculations and full failure disclosures. | H1, H2 |
| **H4** | No persistent artifact archive inside the repository. | Reported numbers cannot be audited from saved `.pt`/JSON/CSV files. | Commit/archive run manifests, JSON/CSV reports, `pip freeze`, and checksums (excluding huge raw datasets via `.gitignore`/LFS). | Self-contained `experiments/archive/<suite_id>/` verifiable against paper tables. | M1 (Git) |

---

## 3. Medium Priority (Robustness, Statistics & Literature)

| ID | Problem | Why It Matters | Required Action | Expected Evidence of Completion | Dependencies |
|---|---|---|---|---|---|
| **M1** | No Git repository initialized; PostgreSQL not verified locally. | Experiments cannot be pinned to commit SHAs; Postgres ORM path untested. | Initialize Git with `.gitignore` (excluding `.venv`, `node_modules`, `dist`, large binaries); run Postgres migration + CRUD integration test in CI or local Docker/Postgres. | Clean Git commit history + passing Postgres integration test (`0` skipped). | None |
| **M2** | Incomplete literature review (35 lines, 11 unverified refs, missing EWC/LwF/iCaRL/CBRS/surveys/empirical-Fisher critique). | Required for rigorous related-work positioning and novelty check. | Verify every arXiv ID, venue, year, and author list against primary PDFs/DOIs; expand review to ~25–35 verified citations including surveys and critiques. | Complete verified BibTeX + updated `adaptive_memory_allocation_review.md`. | None |
| **M3** | Effective replay batch shrinks under eviction (`replay_buffer.py` L205); probe uses replayed training samples. | Confounds gradient variance across budgets and biases risk estimates downward. | Add explicit option/ablation for fixed replay batch sampling (with replacement when `len < req`) and an unbiased held-out probe slice counted strictly inside `B`. | Controlled ablation comparing probe bias and fixed vs capped batching. | C1 |
| **M4** | Duplicated ~150-LOC train/eval loop across 5 algorithm files; `estimated_bytes()` hardcoded `64 B`. | Maintenance burden and slight divergence (e.g., missing `train_r2` in ER). | Extract shared sequential task training/eval helper mixin while preserving identical RNG/optimizer behavior. | All backend tests green with reduced duplication and exact byte measurement. | C1–C4 |

---

## 4. Low Priority (Presentation & Optional Improvements)

| ID | Problem | Why It Matters | Required Action | Expected Evidence of Completion | Dependencies |
|---|---|---|---|---|---|
| **L1** | `AnalyticsPage.tsx` top header shows `DEMO DATA` badge & demo KPIs even when `Live Benchmark Lab` tab is active. | Reduces clarity for users/reviewers reading screenshots. | Scope `DEMO DATA` badge and demo KPI cards strictly to demo tabs. | Clean UI check via frontend build/inspection. | None |
| **L2** | Stale text strings (`"Phase 3.8"` in `sequential_runner.py` L159; `"ALL FOUR"` in `benchmarks.py` L66; unused `_last_optimizer_state` in `naive_finetuning.py`). | Minor code hygiene. | Update strings and delete dead field. | Clean grep/diff. | None |
| **L3** | GPU/CUDA validation (`torch 2.16.0+cpu` only). | Needed for practical CIFAR-100 / ViT scale training. | Install matching CUDA PyTorch wheel when GPU benchmarking is ready and verify determinism notes. | `GET /api/v1/system/hardware` reports `cuda_available: true` with verified GPU benchmark run. | H1 |
| **L4** | Stray sibling folder `<PARENT_DIR>/NeverForget%20Ai`. | Workspace hygiene only. | Manually delete `<PARENT_DIR>/NeverForget%20Ai` outside sandbox. | Folder removed. | None |
