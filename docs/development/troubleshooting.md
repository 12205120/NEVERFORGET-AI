# Troubleshooting

Common issues encountered when installing, running, or testing **NEVERFORGET AI** locally.

## 1. Frontend Cannot Reach Backend (Network / CORS Error)
- Confirm the FastAPI server is running on `http://127.0.0.1:8000`.
- Verify `.env.local` in the repo root contains:
  ```env
  VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
  ```
- Verify `CORS_ORIGINS` in `backend/.env` matches your exact browser origin (no trailing slash, no wildcards), e.g.:
  ```env
  CORS_ORIGINS=http://127.0.0.1:5173,http://localhost:5173
  ```
- Restart Vite after editing `.env.local`.

## 2. PostgreSQL Connection Refused or Skipped Test
- **Symptom:** `alembic upgrade head` fails to connect, or `test_postgres_integration_connectivity` shows as `skipped`.
- **Cause:** PostgreSQL is not installed, not running, or `DATABASE_URL` still contains the placeholder password.
- **Fix:** Start your local PostgreSQL service, update `backend/.env` with real local credentials, and test connectivity:
  ```bash
  python -c "from sqlalchemy import text; from app.db.session import get_engine; print(get_engine().connect().execute(text('SELECT 1')).scalar_one())"
  ```
- Note: unit/integration tests run on isolated temporary SQLite databases and pass even without PostgreSQL.

## 3. PyTorch Installation Fails or Downloads Huge CUDA Wheels
- Install the CPU-only wheel explicitly **before** `requirements-ml.txt`:
  ```bash
  pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
  pip install -r requirements-ml.txt
  ```
- Confirm installation:
  ```bash
  python -c "import torch; print(torch.__version__, torch.cuda.is_available())"
  ```

## 4. Parquet Inspection Unavailable on Python 3.14
- In `backend/requirements.txt`, `pyarrow` is conditionally restricted to `python_version < "3.14"`.
- Tabular sequential-task training currently supports **`CSV`, `JSON`, and `JSONL` only**.

## 5. `npm run lint` Scans Backend Files
- `eslint.config.js` ignores `backend` so Python virtual-environment assets (such as Matplotlib's bundled JS files) are never linted. Do not remove `'backend'` from `ignores`.

## 6. Windows `EPERM` on `npm` / `vite` Directory Creation
- Transient file-lock or sandbox `mkdir` errors on Windows usually resolve when rerunning the same command once.

## 7. Experiment Run Rejected Before Starting
- **LWF rejected:** `learning_without_forgetting` only supports shared-head classification; disjoint Class-IL and regression are rejected explicitly.
- **EWC rejected:** `ewc` currently supports classification only.
- **Model mismatch:** The backend executes `SimpleMLP`, `LogisticRegressionClassifier`, and `SmallCNN` only (no sequential image loader exists for `SmallCNN`). Frontend catalog entries like `ResNet-50` or `BERT-Base` are reference metadata, not executable backend models.

## 8. Mid-Run Resume Produces Different Results
- Open audit defect **`C3`**: `replay_buffer.py` and `raama.py` omit `_rng`, `_policy_rng`, and several RAAMA replay configuration fields on mid-run checkpoint resume. Run fresh seeded experiments end-to-end when reproducibility is required.
