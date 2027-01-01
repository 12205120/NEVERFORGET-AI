# Demo Reproduction Guide

Follow these steps to reproduce the exact **Phase 5.3** CPU demo outputs and optionally exercise the full-stack UI.

## 1. Prerequisites
- **Python `3.11+`** with `backend/.venv` installed (`requirements.txt`, CPU `torch`, `requirements-ml.txt`).
- **Node.js `20+`** and `npm` *(required only for the web UI)*.
- **PostgreSQL `15+`** *(required for persistent backend server storage; **not** required for `scripts/run_demo.py`)*.

See [Quick Start](../development/quick_start.md) if you have not installed dependencies yet.

## 2. Run the Standalone CPU Demo (No Database Required)

### Windows (PowerShell)
```powershell
backend\.venv\Scripts\python.exe scripts/run_demo.py --export-csv
```

### Linux / macOS (Bash)
```bash
backend/.venv/bin/python scripts/run_demo.py --export-csv
```

Expected wall time: **~2–5 seconds** on modern CPUs (measured `2.559 s` on `torch 2.16.0+cpu`).

### Optional Flags
```bash
python scripts/run_demo.py --seed 43 --budget 24 --epochs 10 --output-dir examples/custom_demo
```

## 3. Expected Artifacts (`examples/demo_run/`)
- `demo_config.json` — exact benchmark, seed, model, and algorithm hyperparameters.
- `demo_results.json` — full `R_{i,j}` evaluation matrices, `A2`, `F2`, `BWT2`, stored sample counts, byte overhead, and RAAMA final per-task allocation (`{"het_t0": 17, "het_t1": 9, "het_t2": 3}` on seed `42`).
- `demo_report.md` — Markdown summary with explicit `SYNTHETIC_DEMO` provenance and single-seed warning.
- `datasets/demo_het_t{0,1,2}.csv` — tabular CSV files ready for manual upload in `/datasets`.

## 4. Reference Measured Output (`seed=42`, `B=30`)

| Method | $A_2$ | $F_2$ | $\mathrm{BWT}_2$ | Stored / Budget | Extra Bytes | Wall (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `naive_finetuning` | 0.5083 | 0.6625 | −0.6625 | 0 / 0 | 0 | 0.569 |
| `er_uniform` | 0.7417 | 0.3000 | −0.3000 | 30 / 30 | 2,640 | 0.308 |
| `er_reservoir` | 0.7417 | 0.3000 | −0.3000 | 30 / 30 | 2,640 | 0.363 |
| `ewc_separate` | 0.4917 | 0.6875 | −0.6875 | 0 / 0 | 17,328 | 0.614 |
| `lwf_shared` | 0.6333 | −0.0500 | +0.0500 | 0 / 0 | 2,888 | 0.376 |
| `raama_experimental` | 0.7500 | 0.3000 | −0.3000 | 29 / 30 | 2,552 | 0.327 |

*(Minor floating-point differences may appear across hardware/OS BLAS builds. **Do not** interpret single seed `42` as superiority — across 8 paired seeds `42–49`, RAAMA scored `0.6833 ± 0.0882` vs. Uniform ER `0.7052 ± 0.0458`, `p_holm = 1.0000`.)*

## 5. Reproducing the Full-Stack UI Workflow
1. Configure `backend/.env` (`DATABASE_URL`) and run `alembic upgrade head`.
2. Start backend: `uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload`.
3. Configure `.env.local` (`VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`) and start frontend: `npm run dev`.
4. Open `http://127.0.0.1:5173/datasets` and upload the 3 exported CSVs from `examples/demo_run/datasets/`.
5. Follow [Demo Walkthrough](demo_walkthrough.md) step by step.

## 6. Known Limitations
- **Synthetic tabular scope:** CSV demo data is $\mathbb{R}^4$ synthetic Gaussians, not real-world benchmarks.
- **No mid-run resume reproducibility:** defect `C3` affects checkpoint resume RNG/config state; run fresh end-to-end seeds.
- **No GPU validation:** tested on CPU-only `torch 2.16.0+cpu`.
- **PostgreSQL optional for tests/CLI demo:** automated tests use SQLite; live API persistence requires PostgreSQL (or overriding `DATABASE_URL` to a local SQLite file for evaluation only).
