# Known Limitations (`v0.1.0-alpha`)

Concise external-developer reference of real technical, security, licensing, and scientific limitations as of **2027-01-01**.

## Security & Deployment Scope
- **No auth / multi-tenancy / TLS:** Designed strictly for trusted single-user local research environments. Do not expose FastAPI directly to the public internet without adding authentication, reverse-proxy TLS, and network isolation.
- **Pre-launch governance placeholders:** `[OWNER_SECURITY_EMAIL]` and `[OWNER_CONDUCT_EMAIL]` are placeholders (not yet active); GitHub Private Vulnerability Reporting is not yet enabled.

## Data, Model & UI Scope
- **Sequential training adapters:** Support tabular **`CSV`, `JSON`, and `JSONL` only** (no image, NLP, or Parquet sequential loaders yet). Registry upload accepts `CSV`, `JSON`, `JSONL`, `TXT`, and `Parquet` (`pyarrow` skipped on Python `3.14+`).
- **Executable models:** Backend runs `SimpleMLP`, `LogisticRegressionClassifier`, and `SmallCNN` (no image loader yet for `SmallCNN`). The 9-model frontend catalog includes reference planning entries only.
- **Algorithm compatibility:** `ewc` is classification-only; `learning_without_forgetting` supports shared-head classification only (rejects disjoint Class-IL and regression).
- **Demo-only UI pages:** `Memory Lab`, `Knowledge Graph`, Dashboard retention/forgetting charts, and Analytics demo comparison tabs display illustrative **`DEMO DATA`**, not live telemetry.
- **Missing endpoint:** `DELETE /api/v1/tasks/{id}` returns `405 Method Not Allowed`.
- **Frontend bundle size:** Vite warns on `dist/assets/index-*.js` (`1.72 MB` / `477 kB` gzip); code-splitting is deferred.

## Tooling & Infrastructure Notes
- **CPU-only verification:** Tested on CPU `torch 2.16.0+cpu` (`cuda_available: false`); GPU execution is untested.
- **Local Python linters:** `ruff` and `mypy` are configured in `backend/pyproject.toml` but not installed in local `backend/.venv`.
- **Test warning:** One `StarletteDeprecationWarning` on `TestClient` / `httpx` in `pytest`.
- **Historical docs:** `23` older Phase 3–4 docs contain Windows local path strings (`C:\Users\...` / `c:\Dell\...`).
- **Database verification caveat:** PostgreSQL 16 live tests verified schema, drift, CRUD, API, and reconnect persistence (`engine.dispose()` + reconnect); a physical OS service restart was not executed automatically.

## Scientific & Research Limitations
- **Academic verdict: `Not ready`.** All measured benchmarks are synthetic low-dimensional tabular tasks ($\mathbb{R}^4$, `n=8` exploratory). Zero real-world benchmarks executed.
- **RAAMA is inconclusive:** Under $B=30$ (`n=8`), RAAMA did not outperform Uniform ER (`p_holm = 1.0000`, losing 5/8 seeds) and suffers irreversible shrink eviction (`4.4%–13.3%` lost capacity).
- **Post-fix re-run needed:** `C1`–`C4` fixes (Phase 5.6) are verified by unit/regression tests; archived Phase 3.9 reports have not been overwritten or re-run yet.
- **Publication figures:** `fig3` and `fig9` remain pending; `fig1` top dashed arc grazes caption slightly.

## Licensing Scope
- Root `LICENSE` (**Apache-2.0**) applies strictly to **project-owned** code and original materials — **not** third-party dependencies (`psycopg`/`psycopg-binary` `LGPL-3.0-only`, `certifi`/`lightningcss` `MPL-2.0`, `@fontsource/*` `OFL-1.1`, multi-license `torch`), user-uploaded datasets, or future third-party model weights.
