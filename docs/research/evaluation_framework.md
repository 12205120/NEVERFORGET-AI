# Unified Scientific Evaluation Framework (Phase 3.7)

## Architecture
The unified evaluation framework sits in `backend/app/research/` and integrates cleanly with the existing Phase 2.5 orchestration, Phase 3.1–3.6 algorithms, and React Analytics UI without duplicating training loops:

- **Metrics & Matrix Validation** — [definitions.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/metrics/definitions.py): rectangular `R[stage, task]` validation, explicit `status`/`reason` unavailable handling (never substituting `None` with `0.0`), orientation support (`higher_is_better` / `lower_is_better`), and regression normalized score `1/(1+RMSE)` + `R²` in [metrics.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/ml/metrics.py).
- **Statistical Comparison** — [statistical_analysis.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/statistical_analysis.py): powered by **`scipy 1.18.1`** and **`numpy 2.6.0`** (descriptive stats, Student's `t` CI, paired `t`-test, Wilcoxon signed-rank, Cohen's `d_z`, Shapiro–Wilk normality indicator, Holm–Bonferroni FWER correction).
- **Fair Comparison Validator** — [comparison_validator.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/comparison_validator.py): verifies invariant sequence, dataset checksums, scenario, task type, metric direction, model architecture, and training budget before reporting controlled rankings.
- **Benchmark Registry** — [benchmarks.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/benchmarks.py): deterministic local synthetic benchmarks (no external downloads, no cached/fabricated results).
- **Report Builder & Exporters** — [report_generator.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/report_generator.py) (13-section JSON and RFC 4180 CSV export).
- **Versioned REST API** — [evaluation.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/api/routes/evaluation.py) under `/api/v1/evaluation/*` with non-blocking background repeated-seed job execution (`202 Accepted`).
- **Frontend UI** — [ScientificBenchmarkPanel.tsx](file:///<PARENT_DIR>/NeverForget%20Ai/src/components/analytics/ScientificBenchmarkPanel.tsx) mounted in `AnalyticsPage.tsx` (`Live Benchmark Lab` tab), strictly separated from `DEMO DATA` tabs.

## Inconsistencies Audited & Fixed Before Comparison
1. **Regression metrics gap:** Added `r2` (zero-variance safe, returns `None` when `SS_tot == 0`) and bounded `normalized_score = 1/(1+RMSE)` to `compute_regression_metrics`.
2. **Runner regression matrix & timing separation:** `sequential_runner.py` now records `normalized_score_matrix` & `r2_matrix` (leaving `accuracy_matrix` strictly `None` for regression), separates `evaluation_duration_seconds` from `training_duration_seconds`, and separates `parameter_state_bytes`, `replay_memory_bytes`, `ewc_state_bytes`, `teacher_state_bytes`, and `checkpoint_bytes_total`.
3. **Explicit retention ratios & unavailable semantics:** Added `retention_best` and `retention_initial` with zero-denominator protection.

## Scope & Limitations
- Does not implement adaptive memory allocation (deferred beyond Phase 3.7).
- Background benchmark jobs currently live in in-process memory (restart resets transient job list; persistent individual runs live in `ExperimentRun` / `ResearchEvaluation`).
- CPU-only `torch 2.16.0+cpu` wheel (`cuda_available: false`); PostgreSQL is not installed locally.
