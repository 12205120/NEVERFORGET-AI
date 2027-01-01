# Application Screenshot Index

All screenshots in this directory were captured directly from the live **NEVERFORGET AI** application running at `1440×900` viewport (`http://127.0.0.1:5173`) connected to an isolated, scratch **SQLite-backed FastAPI** instance (`http://127.0.0.1:8000`) seeded exclusively through real `POST /api/v1/*` requests using the deterministic synthetic demo artifacts from `scripts/run_demo.py --export-csv`.

**Zero** mockups, **zero** fabricated screenshots, and **zero** private data or credentials appear in any image.

| File | Route / View | What It Demonstrates | Data Provenance & Honest Notes |
| --- | --- | --- | --- |
| [01_dashboard.png](01_dashboard.png) | `/` — Overview Dashboard | Live persisted counts (`3` experiments, `1` task sequence, `1` model config, `1` research record), status breakdown, and illustrative retention/forgetting charts | Counts are `LIVE API` (scratch SQLite); charts below explicitly show `DEMO DATA`. Note: the UI status banner prints a hardcoded `"FastAPI + PostgreSQL"` string even when running SQLite. |
| [02_datasets.png](02_datasets.png) | `/datasets` — Datasets | Managed dataset registry showing 3 uploaded `demo_het_t{0,1,2}.csv` files (`200` rows, `9.1 KB`, `Valid`, `v1`) with format/validation badges | `LIVE API` uploads generated deterministically (`SYNTHETIC_DEMO`, seed `42`). |
| [03_task_sequences.png](03_task_sequences.png) | `/task-sequences` — Task Sequences | Persisted `Heterogeneous 3-Task Domain-IL (Demo)` sequence (`3` tasks) and live summary metrics | `LIVE API` record. Note: the seed payload omitted the optional `learning_scenario` field, so the UI defaulted the table badge to `Class-Incremental`. |
| [04_experiments.png](04_experiments.png) | `/experiments` — Experiments | 3 persisted draft configurations (`RAAMA`, `Experience Replay Uniform`, `Naive Fine-tuning`) with search/filter controls | `LIVE API` records. Note: the info banner displays older `"planned for Phase 3.2+"` copy, and the demo seed payload left `model`/`dataset` fields unset (shown as `Unspecified`). |
| [05_models.png](05_models.png) | `/models` — Models | Persisted `SimpleMLP [32, 16] — Demo` config alongside 9 read-only catalog reference entries | `1 Saved + Catalog`. Only `SimpleMLP`, `LogisticRegressionClassifier`, and `SmallCNN` execute in the backend (`SmallCNN` lacks an image loader). |
| [06_memory_lab.png](06_memory_lab.png) | `/memory-lab` — Memory Lab | Midnight Research Lab conceptual memory capacity, composition, and retention UI | **`ILLUSTRATIVE DEMO DATA`** only — prominently disclaimed at the top of the page; not connected to live replay buffer telemetry. |
| [07_analytics_publication_audit.png](07_analytics_publication_audit.png) | `/analytics` (`Publication Audit`) | Read-only Phase 4.1–4.5 audit snapshot (`Major work needed`) and environment disclosure inside the Analytics workspace | Top Analytics summary cards show `DEMO DATA`; Audit panel is a static read-only snapshot matching the repository audits. |
| [08_reports.png](08_reports.png) | `/reports` — Research Reports | Persisted `Phase 5.3 Verified Synthetic CPU Demo Report (Seed 42)` draft ready for preview and Markdown export | `LIVE API` `ResearchRecord` seeded from `examples/demo_run/demo_report.md` (`SYNTHETIC_DEMO`). |

## Screens Intentionally Omitted / Not Yet Available
- **Live Benchmark Lab (`/analytics` tab):** During Phase 5.3 capture, the `Live Benchmark Lab` tab displayed an inline route-matching error (`"Unknown benchmark_id 'jobs'"` — FastAPI dynamic route ordering shadows `/jobs`). Rather than presenting a misleading or fabricated screen, it was intentionally excluded from the showcase gallery and documented as a real bug to fix.
- **Knowledge Graph (`/knowledge-graph`):** Excluded from README showcase to keep the gallery restrained (remains an illustrative `DEMO DATA` prototype).
- **Live Experiment Execution Monitor (`/experiments/:id` active run):** CLI demo execution is verified in `examples/demo_run/`; no active mid-training screenshot was staged during this capture.
- **Demo Video (`docs/assets/demo/`):** Screen-recording tooling is unavailable in this headless environment; see the detailed 2–4 minute shot list in [docs/demo/demo_walkthrough.md](../../demo/demo_walkthrough.md).
