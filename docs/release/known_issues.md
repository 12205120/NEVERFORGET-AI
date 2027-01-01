# Known Issues & Open Limitations (`0.1.0-rc`)

Honest inventory of unresolved engineering, research, security, and launch issues as of **2026-12-30**.

## Resolved in Phase 5.5
- **Fixed — `Live Benchmark Lab` `/benchmarks/jobs` route shadowing:** In `backend/app/api/routes/evaluation.py`, `@router.get("/benchmarks/jobs")`, `/jobs/{job_id}`, and `/jobs/{job_id}/export` were moved **above** `/benchmarks/{benchmark_id}` and verified live (`200 []`).
- **Fixed — Outdated UI copy:** Updated `ExperimentsPage.tsx` (removed `"planned for Phase 3.2+"`) and `OverviewPage.tsx` (changed `"FastAPI + PostgreSQL (/api/v1)"` to dialect-accurate `"FastAPI Backend (/api/v1)"`).

---

## High-Priority Audit Defects (`C1`–`C4` — Resolved in Phase 5.6)

| ID | Area | Description | Status |
| --- | --- | --- | --- |
| **`C1`** | `raama.py` | Task 0 filled 100% of budget $B$, starving Tasks 1+ under `no_rebalancing` / `update_freq_2`. | **Resolved in Phase 5.6** *(see [audit_defect_resolution.md](audit_defect_resolution.md))* |
| **`C2`** | `comparison_validator.py`, `sequential_runner.py` | Mislabeled RAAMA metadata & omitted `epsilon` in one serialization path. | **Resolved in Phase 5.6** |
| **`C3`** | `replay_buffer.py`, `raama.py` | Mid-run checkpoint resume omitted `_rng`, `_policy_rng`, and replay config fields. | **Resolved in Phase 5.6** |
| **`C4`** | `sequential_runner.py` | Regression runs serialized `None` values into `ResearchEvaluation.evaluation_matrix`. | **Resolved in Phase 5.6** |

## Scientific & Scope Limitations
- **Publication verdict:** **`Not ready`** (Phase 4.5). All recorded measurements use synthetic low-dimensional tabular tasks ($\mathbb{R}^4$, `torch 2.16.0+cpu`, `n = 8` exploratory).
- **RAAMA status:** **Inconclusive / experimental.** Did not outperform Uniform ER at `B=30` (`0.6833 ± 0.0882` vs. `0.7052 ± 0.0458`, `p_holm = 1.0000`, lost 5/8 seeds). Irreversible shrink eviction reduces effective buffer utilization by `4.4%–13.3%`.
- **No real-world benchmarks:** No Split CIFAR, Permuted MNIST, NLP, or longer-horizon ($T \ge 5$) real-world datasets have been run.
- **Model/loader parity:** Backend executes `SimpleMLP`, `LogisticRegressionClassifier`, and `SmallCNN` (no image sequential loader yet); sequential adapters load `CSV`, `JSON`, `JSONL` only (no Parquet/image/NLP sequential loaders).
- **Demo-only UI screens:** `Memory Lab`, `Knowledge Graph`, Dashboard retention charts, and Analytics demo comparison tabs display illustrative `DEMO DATA`.
- **Figure polish:** Generated `fig1_cl_evaluation_overview.png` top dashed arc grazes the caption slightly; `fig3` and `fig9` remain honestly pending.

## Engineering, Security & Infrastructure Limitations
- **No PostgreSQL installed locally:** `test_postgres_integration_connectivity` is skipped; live `alembic upgrade head` against PostgreSQL remains unverified.
- **Single-user local security model:** No authentication, RBAC, TLS, or multi-tenancy. Do not expose publicly.
- **Local paths in historical docs:** `23` Phase 3–4 docs contain Windows absolute path strings (`C:\Users\...` / `c:\Dell\...`) in historical notes.
- **Missing local Python linters:** `ruff` and `mypy` are configured in `backend/pyproject.toml` but not installed in `backend/.venv`.
- **Large frontend JS bundle:** `dist/assets/index-DrOnK1LS.js` is `1.72 MB` (`477 kB` gzip) — Vite warns on >500 kB chunks; dynamic code-splitting is future polish.
- **Minor deprecation warning:** `StarletteDeprecationWarning` on `TestClient` with `httpx` in `pytest`.
- **Dependency license review:** `psycopg` & `psycopg-binary` (`LGPL-3.0-only`) require manual review before static bundling/redistribution; transitive dependency licenses are not yet audited.
- **Missing root `LICENSE`:** Default copyright restrictions apply until the owner chooses and commits a license.
- **No private reporting emails:** `CODE_OF_CONDUCT.md` and `SECURITY.md` await owner contact channels / GitHub Private Vulnerability Reporting.
- **No Git repository / remote CI yet:** `.github/workflows/ci.yml` has not executed on GitHub-hosted runners.
- **Stray sibling folder outside workspace:** Earlier session created `<PARENT_DIR>/NeverForget%20Ai` outside this workspace; owner should inspect/remove manually if unused.
- **No recorded video demo:** Only a 2–4 minute recording shot list exists (`docs/demo/demo_walkthrough.md`).
