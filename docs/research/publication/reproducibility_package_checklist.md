# Phase 4.5 — Reproducibility Package Checklist

**Overall Status:** **Partial** (code is cleanly modular and deterministic per single run, **but** no Git archive or persisted run bundle exists inside the workspace yet).

| # | Reproducibility Component | Status | Notes / Gap |
|---:|---|---|---|
| 1 | Source code available locally | **Yes** | `backend/app/research/*`, `backend/app/ml/*` |
| 2 | Git commit pinning / tag | **NO** | **No Git repository initialized** in `c:\Dell\NeverForget Ai`. |
| 3 | Dependency versions documented | **Partial** | `requirements.txt` & `requirements-ml.txt` (incl. `matplotlib>=3.9,<4.0`, `scipy>=1.14,<2.0`); **missing exact `pip freeze` lockfile**. |
| 4 | Environment config template | **Yes** | `backend/.env.example`, `.env.example` (zero real credentials/secrets exposed). |
| 5 | Dataset instructions & SHA-256 checksums | **Partial** | Synthetic benchmarks deterministic (`benchmarks.py`); real dataset download/checksum manifests **missing**. |
| 6 | Experiment configs & random seeds | **Partial** | Recorded in `run_phase39_validation.py` (`scratch/` outside repo!). |
| 7 | Per-seed raw result arrays | **NO** | `phase39_report.json` stores aggregates only — **missing raw per-seed vectors**. |
| 8 | Saved `.pt` model checkpoints in repo | **NO** | Zero `.pt` files in workspace (pytest uses `tmp_path`). |
| 9 | Evaluation & figure-generation scripts | **Yes** | `backend/app/research/publication/pipeline.py` (CLI-invocable). |
| 10 | Hardware requirements documented | **Yes** | CPU-only `torch 2.16.0+cpu` (`cuda_available: false`); GPU not yet validated. |
| 11 | PostgreSQL integration verified | **NO** | PostgreSQL absent locally (`1` test skipped). |
| 12 | Licensing / privacy / secret hygiene | **Yes (clean)** | Synthetic NumPy data only; no private datasets, credentials, or PII included. *(Note: replace absolute local Windows user path `C:\Users\DELL\...` before external distribution!)* |
