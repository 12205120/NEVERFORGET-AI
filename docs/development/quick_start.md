# Quick Start Guide

Get **NEVERFORGET AI** running locally in a few minutes.

## Prerequisites
- **Node.js `20+`** (verified on `v22.22.0`) and **npm**
- **Python `3.11+`** (verified on `3.14.2`)
- **PostgreSQL `15+`** *(required for persistent backend server storage; automated tests run on isolated SQLite without PostgreSQL)*

## Step 1 — Backend Environment

### Windows (PowerShell)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements-ml.txt
Copy-Item .env.example .env
```

### Linux / macOS (Bash)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements-ml.txt
cp .env.example .env
```

## Step 2 — Database Setup & Migrations
Create a local PostgreSQL database and user:
```sql
CREATE USER neverforget_user WITH PASSWORD 'your_local_password';
CREATE DATABASE neverforget_ai OWNER neverforget_user;
```
Update `DATABASE_URL` in `backend/.env` with your local credentials (never commit `backend/.env`), then run:
```bash
alembic upgrade head
```

## Step 3 — Start the FastAPI Server
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Verify health: open `http://127.0.0.1:8000/api/v1/health` or interactive docs at `http://127.0.0.1:8000/docs`.

## Step 4 — Frontend Environment & Dev Server
Open a second terminal at the repository root:

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
npm install
npm run dev
```

```bash
# Linux / macOS
cp .env.example .env.local
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Step 5 — Verify Checks (No PostgreSQL Required)
```bash
# Frontend (repo root)
npm run typecheck && npm run lint && npm run test:api && npm run build

# Backend (from backend/)
pytest -v tests app/research/tests app/research/publication/tests
```

## Next Steps
- Read the [User Guide](../user_guide/README.md) to upload datasets and launch experiments.
- See [Environment Configuration](environment_configuration.md) for all config flags.
- Hit an error? Check [Troubleshooting](troubleshooting.md).
