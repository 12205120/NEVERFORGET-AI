# Results, Analytics & Reports Guide

How to read real executed results versus `DEMO DATA`, interpret continual-learning metrics, and export research reports.

## 1. Analytics Tabs (`/analytics`)
Always check the **data provenance badge** shown inside each view:
- **`Live Benchmark Lab`:** executes and displays real measurements from registered benchmarks/runs via `/api/v1/research` and `/api/v1/evaluation`.
- **`Validation & Robustness`:** displays Phase 3.9 controlled comparisons, memory-budget sweeps, order sensitivity, and ablations.
- **`Publication Audit`:** read-only summary of Phases 4.1–4.5 audit verdicts (`Not ready`), open defects (`C1`–`C4`), and checklist items.
- **Illustrative Overview / Matrices:** clearly labeled `DEMO DATA` — never cite these as experimental findings.

## 2. Interpreting Core Metrics
- **Average Accuracy ($A_i$):** mean test accuracy across tasks `0..i` after training task `i`. Higher is better.
- **Forgetting Measure ($F_i$):** mean drop from each earlier task's best past accuracy to its current accuracy. Lower is better (`0` = no forgetting).
- **Backward Transfer ($\mathrm{BWT}_i$):** mean change $R_{i,j} - R_{j,j}$ on earlier tasks. Negative values indicate forgetting; positive values indicate retroactive improvement.
- **Avg Fill / Fill Ratio:** mean stored replay examples divided by budget $B$. Under RAAMA, irreversible shrink eviction can reduce fill ratio below `1.0`.
- **Extra Buffer (Bytes):** algorithm-specific retained state (replay samples, EWC Fisher snapshots, or LwF teacher weights) reported explicitly alongside accuracy.
- **Holm–Bonferroni $p$-value:** adjusted paired significance value across all pairwise tests; treat small-$n$ synthetic runs (`n = 8`) as **exploratory**, not confirmatory.

## 3. Research Reports (`/reports`)
- Create persisted research notes linked optionally to an experiment (`POST /api/v1/research-records`).
- Export structured reports to **Markdown** for lab notebooks or manuscripts.

## 4. Regenerating Publication Figures & Tables
To regenerate vector PDF/SVG/PNG figures and `.md`/`.tex`/`.csv` tables from any Phase 3.9–format JSON report:

```bash
cd backend
python -m app.research.publication.pipeline \
  --report path/to/phase39_report.json \
  --figures-dir ../docs/research/publication/figures \
  --tables-dir ../docs/research/publication/tables
```

See [Figure Generation Guide](../research/publication/figure_generation_guide.md) for output manifests and unit test commands.
