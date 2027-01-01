# Phase 4.4 — Figure & Table Generation Guide

## 1. Prerequisites
Python environment `backend/.venv` with `matplotlib>=3.9,<4.0`, `numpy>=2.0`, `scipy>=1.14`, `torch>=2.9`.

```powershell
cd "c:\Dell\NeverForget Ai\backend"
.\.venv\Scripts\pip.exe install -r requirements-ml.txt
```

## 2. Regenerate All Publication Figures & Tables
Run the deterministic CLI pipeline against any Phase 3.9–format JSON report:

```powershell
cd "c:\Dell\NeverForget Ai\backend"
.\.venv\Scripts\python.exe -m app.research.publication.pipeline `
  --report "C:\Users\DELL\.gemini\antigravity\brain\8c6032ea-b81d-4d52-a3d3-c134248ad052\scratch\phase39_report.json" `
  --figures-dir "c:\Dell\NeverForget Ai\docs\research\publication\figures" `
  --tables-dir "c:\Dell\NeverForget Ai\docs\research\publication\tables"
```

## 3. Outputs Produced
- **`docs/research/publication/figures/`**
  - For each generated figure (`fig1`, `fig2`, `fig4`, `fig5`, `fig6`, `fig7`, `fig8`):
    - `<stem>.pdf` (vector PDF, embedded fonts)
    - `<stem>.svg` (vector SVG)
    - `<stem>.png` (300 DPI raster PNG)
    - `<stem>_data.csv` (exact plotted numeric data; measured figures only)
    - `<stem>_provenance.json` (full provenance & software-version audit trail)
  - `pending_figures_manifest.json` (documents withheld `fig3` and `fig9`)
  - `pipeline_manifest.json` (complete run index)
- **`docs/research/publication/tables/`**
  - 6 tables × 3 formats (`.md`, `.tex` `booktabs`, `.csv`):
    1. `table1_algorithm_comparison`
    2. `table2_dataset_characteristics`
    3. `table3_memory_budget_sensitivity`
    4. `table4_ablation_results`
    5. `table5_computational_overhead`
    6. `table6_statistical_comparisons`

## 4. Running Visualization Unit Tests
```powershell
cd "c:\Dell\NeverForget Ai\backend"
.\.venv\Scripts\pytest.exe -v app/research/publication/tests
```
Tests run exclusively on isolated `tmp_path` fixtures marked `TEST_FIXTURE` and never touch `docs/research/publication/`.
