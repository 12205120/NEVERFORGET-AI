# Changelog

All notable milestones of **NEVERFORGET AI** are summarized here based directly on [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) and actual implemented repository artifacts. No Git tags or public releases have been published yet.

## [0.1.0-alpha] — Release Candidate (Unreleased, 2026-12-30)

### Implemented Functionality
- **Frontend Workspace (Modules 1–9):** React `19`, TypeScript `5.8`, Vite `6`, Tailwind CSS `v4` Midnight Research Lab UI covering Overview, Experiments, Task Sequences, Datasets, Models, Reports, Analytics (`Live Benchmark Lab`, `Validation & Robustness`, `Publication Audit`), and Settings.
- **FastAPI Backend & Persistence (Phases 2.1–2.6):** 12 REST API route modules under `/api/v1`, SQLAlchemy `2.0` typed models, Alembic migrations (`0001`–`0005_sequential_tasks`), managed local dataset registry (`CSV`, `JSON`, `JSONL`, `TXT`, `Parquet`, SHA-256 checksums, versioning, bounded previews, `409 Conflict` deletes), thread-pool `ExperimentRun` orchestration, and CPU-ready PyTorch runtime (`weights_only=True` checkpoints, `SimpleMLP`, `LogisticRegressionClassifier`, `SmallCNN`).
- **Continual-Learning Research Engine (Phases 3.1–3.9):** Train-only `FittedPreprocessor` (`CSV`/`JSON`/`JSONL` sequential adapters), 5 registered algorithms (`naive_finetuning`, `experience_replay` with `random_per_task` & `reservoir_sampling`, `ewc`, `learning_without_forgetting`, experimental `risk_aware_adaptive_memory`), unified evaluation matrix & SciPy Holm–Bonferroni statistics, and 4 deterministic synthetic benchmarks.
- **Publication & Engineering Suite (Phases 4.1–5.5):** Reproducible Matplotlib/LaTeX visualization pipeline (`7` generated figures, `2` pending, `6` tables), Phase 4.1–4.5 internal audits, open-source standards (`.gitignore`, `.gitattributes`, `.editorconfig`, `backend/pyproject.toml`, `.github/workflows/ci.yml`), full documentation suite (`93` Markdown docs, `0` broken links), repeatable CPU demo (`scripts/run_demo.py --export-csv`, `2.559 s`), 8 real `1440×900` screenshots, portfolio case study, community/governance files (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, 4 YAML Issue Forms, PR template), and licensing/security audits.

### Fixed in Phase 5.5 Release Candidate Audit
- Fixed FastAPI route-ordering bug in `backend/app/api/routes/evaluation.py` where `/benchmarks/{benchmark_id}` shadowed `/benchmarks/jobs`, `/jobs/{job_id}`, and `/jobs/{job_id}/export` (verified `200 []`).
- Updated outdated UI copy in `src/pages/ExperimentsPage.tsx` and `src/pages/OverviewPage.tsx`.

### Experimental Functionality
- **RAAMA (`risk_aware_adaptive_memory`):** working hypothesis under active investigation. In exploratory Phase 3.9 runs (`synthetic_domain_il_heterogeneous_3task`, `B=30`, `n=8` paired seeds, CPU-only), RAAMA scored `0.6833 ± 0.0882` vs. Uniform ER `0.7052 ± 0.0458` (`p_holm = 1.0000`, losing 5/8 seeds).

### Incomplete Functionality & Known Limitations
- **Academic publication status:** **`Not ready`**. Zero real-world benchmarks executed; CPU-only verification.
- **Open audit defects:** `C1` (Task 0 starvation in RAAMA), `C2` (metadata/config mismatch & omitted `epsilon`), `C3` (incomplete mid-run checkpoint resume RNG/config), `C4` (regression `None` matrix serialization).
- **Demo-only UI screens:** `Memory Lab`, `Knowledge Graph`, Dashboard retention charts, and Analytics demo tabs remain illustrative `DEMO DATA`.
- **Infrastructure & Launch Gaps:** No root `LICENSE` chosen yet (default copyright applies), no live PostgreSQL installed locally, no private security/CoC contact channels, no Git repository or remote CI run yet, `psycopg` (`LGPL-3.0-only`) & transitive dependency license review pending, and `SmallCNN` lacks an image sequential loader.

### Planned Future Work
- Resolve `C1`–`C4` and replace irreversible shrink eviction in RAAMA.
- Add real-world vision/NLP/Parquet sequential loaders and adequately powered multi-seed benchmarks.
- Wire live runtime telemetry into Memory Lab and Knowledge Graph.
- Finalize `LICENSE`, private reporting channels, live PostgreSQL CI checks, and GitHub launch.
