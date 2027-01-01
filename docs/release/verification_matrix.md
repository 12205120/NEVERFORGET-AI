# Verification Matrix — Release Candidate `0.1.0`

All checks below were **executed live** on **2026-12-30** (`Windows`, Node `v22.22.0`, Python `3.14.2`, PyTorch `2.16.0+cpu`, `cuda_available: false`). No unrun check is marked as passing.

## Frontend Verification

| Check | Exact Command Executed | Result | Evidence / Notes | Remaining Issue |
| --- | --- | --- | --- | --- |
| TypeScript type check | `npm run typecheck` | **PASS** | `tsc --noEmit` exited `0`, zero errors | None |
| ESLint | `npm run lint` | **PASS** | `eslint .` exited `0`, zero errors / zero warnings (`backend/` ignored) | None |
| API client tests | `npm run test:api` | **PASS** | `15/15` passed across 3 suites (`518.98 ms`, mocked HTTP) | None |
| Production build | `npm run build` | **PASS** | `tsc -b && vite build` succeeded in `24.57s` (`dist/assets/index-DrOnK1LS.js` `1,717.69 kB` / `477.37 kB` gzip) | Vite >500 kB chunk-size warning (code-splitting future polish) |

## Backend & Database Verification

| Check | Exact Command Executed | Result | Evidence / Notes | Remaining Issue |
| --- | --- | --- | --- | --- |
| Python compilation | `backend\.venv\Scripts\python.exe -m compileall -q backend/app scripts/run_demo.py` | **PASS** | Exit `0`, zero syntax/bytecode errors | None |
| API health & `/jobs` route fix | `backend\.venv\Scripts\python.exe -c "... TestClient(app) ..."` | **PASS** | `GET /api/v1/health -> 200`, `GET /api/v1/evaluation/benchmarks/jobs -> 200 []`, `GET /api/v1/evaluation/benchmarks/synthetic_domain_il_heterogeneous_3task -> 200` | Fixed route-shadowing bug in `evaluation.py` |
| Backend unit/integration suite | `pytest.exe -v tests app/research/tests app/research/publication/tests` | **PASS** | `76 passed, 1 skipped, 1 warning` in `94.37s` | 1 `StarletteDeprecationWarning` (`httpx` / `TestClient`) |
| PostgreSQL live connectivity | `tests/test_database_and_crud.py::test_postgres_integration_connectivity` | **BLOCKED (Infra)** | `SKIPPED` — PostgreSQL server is not installed/running locally | Must verify against live PostgreSQL before claiming PG production readiness |
| Alembic migration graph | `python -c "... ScriptDirectory ... get_heads()"` | **PASS** | `ALEMBIC HEADS: ['0005_sequential_tasks']` | Online `alembic upgrade head` against PostgreSQL not executed |
| Ruff linter | *(checked availability)* | **NOT INSTALLED** | `ruff: False` in local `backend/.venv` | Configured in `backend/pyproject.toml` and CI (`continue-on-error: true`) |
| MyPy type checker | *(checked availability)* | **NOT INSTALLED** | `mypy: False` in local `backend/.venv` | Configured in `backend/pyproject.toml` |

## Research Engine & Publication Verification (Subset of `pytest` Suite)

| Test Area | File(s) | Result | Key Coverage |
| --- | --- | --- | --- |
| Naive Fine-tuning | `tests/test_naive_finetuning.py` | **PASS (3/3)** | Init-once, eval read-only, determinism, sequential Class-IL & regression |
| Experience Replay & Buffer | `tests/test_experience_replay.py` | **PASS (4/4)** | Reservoir capacity/determinism, `random_per_task`, roundtrip, API run |
| EWC | `tests/test_ewc.py` | **PASS (5/5)** | Manual empirical Fisher match, detached anchors, separate vs. online, regression reject |
| LwF | `tests/test_lwf.py` | **PASS (4/4)** | KL distillation math, frozen teacher, incompatibility rejections, API run |
| RAAMA | `tests/test_raama.py` | **PASS (5/5)** | Risk direction/smoothing, integer quotas, eviction irreversibility, probe isolation |
| Sequential Tasks & Leakage | `tests/test_sequential_tasks.py` | **PASS (4/4)** | Train-only `FittedPreprocessor`, withheld test labels, Alembic `0005` |
| Evaluation Metrics & Stats | `tests/test_unified_evaluation.py` | **PASS (5/5)** | Hand-calculated metrics, regression $R^2$, SciPy paired tests, Holm–Bonferroni, `/jobs` API |
| Validation Suite | `tests/test_validation_suite.py` | **PASS (5/5)** | Ordering determinism, matrix safety guard, causal risk validator, failure analyzer |
| Research Engine Core | `app/research/tests/test_research_engine.py` | **PASS (6/6)** | Protocol contract, metric equations, registry honesty, Alembic `0004` |
| Publication Visualization | `app/research/publication/tests/test_publication_visualization.py` | **PASS (3/3)** | Missing-metric handling, LaTeX/MD/CSV exporters, provenance & pending manifests |
| Standalone CPU Demo | `scripts/run_demo.py --export-csv` *(Phase 5.3)* | **PASS** | `2.559 s` total CPU runtime, outputs verified in `examples/demo_run/` |

*Note: Although RAAMA unit tests pass for current code invariants, scientific/audit defects `C1`–`C4` remain open (see [known_issues.md](known_issues.md)).*

## Security, Documentation & Hygiene Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Internal Markdown links | **PASS** | `93` docs scanned, **`0` broken links** |
| GitHub YAML Issue Forms | **PASS** *(Phase 5.4)* | `4/4` parsed cleanly via PyYAML (`bug_report`, `feature_request`, `research_methodology`, `documentation`) |
| Secrets / unsafe patterns | **PASS** | `496` files scanned — `0` keys/tokens/pickle/wildcard CORS; `0` code hits for `weights_only=False`, `shell=True`, `eval`/`exec`, `yaml.load`, `dangerouslySetInnerHTML` |
| Local path references | **INFO** | `23` docs reference local paths (`C:\Users\...` / `c:\Dell\...`) in older research/audit logs |
| Runtime artifacts in repo | **PASS** | `0` `.env`, `.env.local`, `.pt`, `.db`, `.sqlite`, `.pem`, `.key` files present |
| Large files (> 1 MB) | **PASS** | Only `dist/assets/index-*.js` (`1.72 MB`, excluded by `.gitignore`) |
| Root `LICENSE` file | **INTENTIONALLY ABSENT** | Awaiting explicit owner approval (default copyright restrictions apply) |
