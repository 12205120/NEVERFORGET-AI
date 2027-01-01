# NEVERFORGET AI — Demo & Showcase Hub

Welcome to the repeatable demonstration package for **NEVERFORGET AI**. Use these guides to run the CPU-only continual-learning demo, walk through the web workspace, inspect real screenshots, or reproduce the recorded numbers.

> **Transparency Notice:** Demo runs execute **real PyTorch CPU code** on **deterministic synthetic tabular data** (`SYNTHETIC_DEMO`, `synthetic_domain_il_heterogeneous_3task`). They demonstrate platform engineering and scientific workflow — **not** real-world benchmark dominance or publication readiness (Phase 4.5 verdict: **`Not ready`**).

## Demo Guides
- **[Demo Walkthrough](demo_walkthrough.md)** — complete workflow diagram, step-by-step UI & CLI tour, live vs. `DEMO DATA` status, and 2–4 minute video recording script.
- **[Demo Configuration](demo_configuration.md)** — exact benchmark, model (`SimpleMLP [32, 16]`), seed (`42`), budget (`B=30`), and algorithm parameters.
- **[Demo Reproduction](demo_reproduction.md)** — commands to re-run `scripts/run_demo.py --export-csv` and inspect expected artifacts.

## Generated Demo Artifacts (`examples/demo_run/`)
- [demo_config.json](../../examples/demo_run/demo_config.json)
- [demo_results.json](../../examples/demo_run/demo_results.json)
- [demo_report.md](../../examples/demo_run/demo_report.md)
- Uploadable synthetic CSVs: `examples/demo_run/datasets/demo_het_t{0,1,2}.csv`

## Visual Assets
- **[Real Application Screenshots](../assets/screenshots/README.md)** — captured directly from the live `1440×900` workspace connected to an isolated SQLite-backed FastAPI instance.
- **[Portfolio Case Study](../portfolio/project_overview.md)** — concise engineering & research overview for reviewers, recruiters, and admissions committees.
