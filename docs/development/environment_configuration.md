# Environment Configuration

## Frontend (`.env.example` → `.env.local`)
| Variable | Default | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | Public browser-bundled URL. **NEVER** store API keys or secrets in `VITE_*` variables. |

## Backend (`backend/.env.example` → `backend/.env`)
| Variable | Default | Notes |
|---|---|---|
| `APP_ENV` | `development` | Distinguish `development` vs production deployments. |
| `HOST` / `PORT` | `127.0.0.1` / `8000` | Binds loopback by default for local single-user research use. |
| `CORS_ORIGINS` | `http://127.0.0.1:5173,http://localhost:5173` | Explicit origin list; wildcard `*` is rejected by `Settings.cors_origins_list`. |
| `DATABASE_URL` | `postgresql+psycopg://...REPLACE_WITH_LOCAL_PASSWORD...` | Placeholder only — override in `backend/.env`. Pytest uses in-memory SQLite. |
| `DATASET_STORAGE_DIR` | `./storage/datasets` | Managed local folder outside `public/`; excluded by `.gitignore`. |
| `EXPERIMENT_STORAGE_DIR` | `./storage/experiments` | Managed run logs/checkpoints/artifacts; excluded by `.gitignore`. |
| `DATASET_MAX_UPLOAD_BYTES` | `52428800` (50 MiB) | Upload size cap. |
| `MAX_CONCURRENT_RUNS` | `2` | Local thread-pool concurrency safeguard. |
| `ML_MAX_EPOCHS` / `ML_MAX_BATCH_SIZE` / `ML_MAX_DATASET_SAMPLES` | `200` / `1024` / `50000` | CPU/RAM execution safeguards. |

## Development vs Production Separation
- Never commit `.env`, `.env.local`, or `backend/.env`.
- Local runs use **CPU-only** `torch` unless a verified CUDA wheel is installed manually.
- PostgreSQL is **not** assumed pre-installed; tests automatically skip `test_postgres_integration_connectivity` when unreachable.
