# User Guide

Welcome to the **NEVERFORGET AI** research workspace. Because some views are connected to the live FastAPI backend while others remain illustrative design prototypes, use this guide to know exactly what is live versus `DEMO DATA`.

## Workspace Pages: Live vs. Demo-Only

| Route | Page | Status |
| --- | --- | --- |
| `/` | Overview Dashboard | **Mixed** — persisted record counts & status breakdown are live; execution-dependent retention/forgetting charts carry `DEMO DATA` badges |
| `/datasets` | Datasets | **Live** — upload, SHA-256 checksums, validation, versions, bounded previews, `409`-guarded delete |
| `/task-sequences` | Task Sequences | **Live** — ordered task sequence CRUD & builder |
| `/experiments` | Experiments | **Live** — experiment CRUD, launch runs, monitor progress/logs/artifacts, cancel runs |
| `/models` | Models | **Mixed** — custom model configurations persist via API; 9-model catalog is reference metadata (backend executes 3 PyTorch models) |
| `/analytics` | Analytics | **Mixed** — `Live Benchmark Lab`, `Validation & Robustness`, and `Publication Audit` connect to backend; demo comparison matrices are clearly labeled `DEMO DATA` |
| `/reports` | Reports | **Live** — persisted research records with optional experiment links & Markdown export |
| `/settings` | Settings | **Local Storage** — workspace preferences saved in browser `localStorage` (`nf-platform-settings-v1`) |
| `/memory-lab` | Memory Lab | **Illustrative (`DEMO DATA`)** — frontend visualization prototype only |
| `/knowledge-graph` | Knowledge Graph | **Illustrative (`DEMO DATA`)** — frontend graph prototype only |

## Recommended Workflow
1. **[Manage Datasets](datasets.md)** — upload and verify your tabular `CSV`, `JSON`, or `JSONL` datasets.
2. **[Run Experiments](experiments.md)** — organize task sequences, create experiments, and launch runs.
3. **[Analyze Results & Reports](results.md)** — inspect metrics, compare baselines, check audit readiness, and export reports.
