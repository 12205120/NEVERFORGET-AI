# Phase 4.4 — Figure & Table Data Provenance Registry

**Source Report:** `C:\Users\DELL\.gemini\antigravity\brain\8c6032ea-b81d-4d52-a3d3-c134248ad052\scratch\phase39_report.json`  
**Suite ID:** `phase39_validation_v1` · **Report Timestamp:** `2026-12-30T03:33:53.672554+00:00`  
**Environment:** CPU-only `torch 2.16.0+cpu` (`cuda_available: false`), `python 3.14.2`, `numpy 2.6.0`, `scipy 1.18.1`, `matplotlib 3.11.2`.  
**Data Provenance Class:** `MEASURED_VALIDATION_DATA` (synthetic benchmark `synthetic_domain_il_heterogeneous_3task` — **zero** frontend `DEMO DATA` used).

---

## Figure Provenance Matrix

| Figure ID | Status | Source | Dataset / Version | Seeds (`n`) | Aggregation / Uncertainty | Caveats |
|---|---|---|---|---|---|---|
| `fig1_cl_evaluation_overview` | `conceptual` | Protocol schematic | N/A | N/A | N/A | Conceptual only — no measured data. |
| `fig2_raama_architecture` | `conceptual` | `raama.py`, `adaptive_allocation.py` | N/A | N/A | N/A | Matches actual code; notes `C1`, `C3`. |
| `fig3_average_accuracy_across_tasks` | **`pending`** | Missing in JSON | — | — | — | Intermediate `A_0, A_1` not persisted. |
| `fig4_forgetting_retention_comparison` | `generated` | Report Sec. 7 | `het_3task` (v1) | `42–49` (`n=8`) | Mean + 95% Student-$t$ CI (`A_2`) | `F_2` & `ret_best` CIs absent in JSON; exploratory. |
| `fig5_memory_budget_sensitivity` | `generated` | Report Sec. 8 | `het_3task` (v1) | `42–46` (`n=5`) | Mean + 95% CI (`A_2`), Fill `/B` | Descriptive (`n=5`); discrete budgets `{12,24,48,72}`. |
| `fig6_task_order_sensitivity` | `generated` | Report Sec. 9 | `het_3task` (v1) | `42–46` (`n=5/order`) | Per-order mean (unpooled) | Correlated permutations never pooled for p-values. |
| `fig7_raama_ablation_analysis` | `generated` | Report Sec. 10 | `het_3task` (v1) | `42–46` (`n=5`) | Mean + 95% CI (`A_2`), Fill `/30` | `update_freq_2` & `no_rebalancing` flagged `[C1!]`. |
| `fig8_computational_overhead` | `generated` | Report Sec. 13 | `het_3task` (v1) | `42–49` (`n=8`; heap seed `42`) | Mean durations + max `tracemalloc` | CPU-only; evicted RAAMA seeds ran slightly smaller batches. |
| `fig9_risk_and_allocation_behavior` | **`pending`** | Missing in JSON | — | — | — | Raw per-task risk & quota series not persisted. |

Every generated figure also emits an adjacent `<stem>_provenance.json` and (for measured figures) `<stem>_data.csv` inside `docs/research/publication/figures/`.
