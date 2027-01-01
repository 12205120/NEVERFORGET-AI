# PostgreSQL Live Verification Status & Local Runbook

**Status:** **NOT EXECUTED — Infrastructure Unavailable** (`2026-12-30`)

## Environment Inspection Evidence
Direct read-only checks confirmed PostgreSQL is **not** installed locally:
- `shutil.which("psql")` → `None`
- `shutil.which("postgres")` → `None`
- `shutil.which("pg_isready")` → `None`
- `C:\Program Files\PostgreSQL` → does not exist
- `C:\Program Files (x86)\PostgreSQL` → does not exist

Accordingly, `tests/test_database_and_crud.py::test_postgres_integration_connectivity` remains **`SKIPPED`** (infrastructure-blocked, **not** failed and **not** counted as passed). All other ORM/CRUD/Alembic checks ran against isolated temporary SQLite databases.

## What Must Be Verified on a Real PostgreSQL 15+ Instance

Execute these steps on a clean disposable database (**never** against an existing user database):

```bash
# 1. Create clean database & local user (run in psql superuser shell)
CREATE USER neverforget_test WITH PASSWORD 'SET_LOCAL_STRONG_PASSWORD';
CREATE DATABASE neverforget_test_db OWNER neverforget_test;

# 2. Configure backend/.env (or shell env) — never commit credentials
export DATABASE_URL="postgresql+psycopg://neverforget_test:SET_LOCAL_STRONG_PASSWORD@127.0.0.1:5432/neverforget_test_db"

# 3. Verify clean Alembic upgrade to head (0005_sequential_tasks)
cd backend
alembic upgrade head
alembic current
# Expected: 0005_sequential_tasks (head)

# 4. Run live PostgreSQL integration test & full suite
pytest -v tests/test_database_and_crud.py -k postgres
pytest -v tests app/research/tests app/research/publication/tests

# 5. Manual restart persistence smoke check
# Start uvicorn, POST 1 dataset + 1 experiment + 1 task sequence, stop uvicorn,
# restart PostgreSQL service, restart uvicorn, GET records back to verify persistence.
```

## Verification Checklist (Leave Unchecked Until Actually Run)
- [ ] Connectivity (`SELECT 1`)
- [ ] Clean `alembic upgrade head` (`0001` → `0005_sequential_tasks`)
- [ ] Current migration revision confirmed (`alembic current`)
- [ ] ORM relationships & `ON DELETE SET NULL` foreign keys on native PostgreSQL `UUID`/`JSONB`
- [ ] CRUD operations (experiments, sequences, model configs, research records)
- [ ] Dataset metadata & version persistence
- [ ] Sequential task & `ResearchEvaluation` persistence (including regression `norm_score_matrix` fix `C4`)
- [ ] Transaction rollback behavior on error
- [ ] Persistence across API + PostgreSQL service restart

*Do **not** claim PostgreSQL production verification complete until all items above pass on a live PostgreSQL instance (locally or via a GitHub Actions `postgres:16` service container).*
