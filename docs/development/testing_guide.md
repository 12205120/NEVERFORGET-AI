# Testing Guide

## Mandatory Checks (CPU-Safe, Run in CI)

### Frontend
```powershell
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run test:api    # node --experimental-strip-types --test src/api/__tests__/apiIntegration.test.ts
npm run build       # tsc -b && vite build
```

### Backend
```powershell
cd "backend"
.\.venv\Scripts\pytest.exe -q tests app/research/tests app/research/publication/tests
```
Covers: health/system APIs, CRUD & Alembic discovery, dataset upload/traversal/versioning, orchestration lifecycle/cancel/recovery, PyTorch runtime/checkpoints, Naive FT, Experience Replay, EWC, LwF, RAAMA, unified metrics/SciPy statistics, Phase 3.9 validation suite, and Phase 4.4 publication figure/table pipeline.

### Alembic Migration Graph Check
```powershell
cd "backend"
.\.venv\Scripts\python.exe -c "from alembic.config import Config; from alembic.script import ScriptDirectory; print(ScriptDirectory.from_config(Config('alembic.ini')).get_heads())"
```
Expected head: `['0005_sequential_tasks']`.

## Optional / Environment-Dependent Checks
- **PostgreSQL connectivity (`test_postgres_integration_connectivity`):** Automatically skipped when no local PostgreSQL server is configured/running.
- **GPU / CUDA execution:** Not run in CI; verify manually with `GET /api/v1/system/hardware` when a CUDA PyTorch wheel is installed.
- **Ruff linting (`ruff check app tests`):** Configured in `backend/pyproject.toml`; not pre-installed in the local venv (`pip install ruff` to run locally).
