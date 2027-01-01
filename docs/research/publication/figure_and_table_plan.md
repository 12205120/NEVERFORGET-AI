# Phase 4.4 — Updated Figure & Table Plan

**Status:** **7 figures generated** (PDF, SVG, 300-DPI PNG, CSV, JSON provenance), **2 figures honestly withheld (`pending`)**, **6 publication tables generated** (Markdown, LaTeX `booktabs`, CSV).  
**Source Data:** `phase39_validation_v1` (`scratch/phase39_report.json`, CPU-only `torch 2.16.0+cpu`). Zero frontend `DEMO DATA` used.

---

## 1. Figures Status (`docs/research/publication/figures/`)

| Figure ID | Title | Status | Caption / Interpretation | Missing Evidence |
|---|---|---|---|---|
| `fig1_cl_evaluation_overview` | Continual Learning Sequential Evaluation Overview | **Generated (`conceptual`)** | Illustrates leak-free train-only preprocessing, shared model, bounded buffer, and read-only Test matrix. Contains zero measured data. | None |
| `fig2_raama_architecture` | RAAMA Implemented Architecture & Task-Boundary Loop | **Generated (`conceptual`)** | Exact diagram of `raama.py` + `adaptive_allocation.py`; flags audit caveats `C1` and `C3`. | None |
| `fig3_average_accuracy_across_tasks` | Average Accuracy Across Sequential Tasks ($A_0 \dots A_T$) | **PENDING** | Withheld — intermediate $A_0, A_1$ were not persisted in `phase39_report.json`. | Export stage-wise $R_{i,j}$ matrices per seed on synthetic & real $T \ge 5$ runs. |
| `fig4_forgetting_retention_comparison` | Forgetting and Retention Comparison (Study A) | **Generated** | $B=30$, $n=8$ paired seeds (`42–49`). 95% CI on $A_2$. Shows Uniform/Reservoir ahead of RAAMA ($p_{\text{holm}}=1.0$). | Seed-level $F_2$/$\mathrm{ret}_{\text{best}}$ CIs; real benchmarks (`E1`). |
| `fig5_memory_budget_sensitivity` | Memory-Budget Sensitivity & Fill Ratio (Study B) | **Generated** | Discrete measured budgets $B \in \{12,24,48,72\}$, $n=5$ descriptive. Fill Ratio exposes irreversible eviction loss (`4.4–13.3%`). | Real benchmarks + `n >= 15` (`E5`). |
| `fig6_task_order_sensitivity` | Task-Order Robustness Across 4 Permutations (Study C) | **Generated** | Correlated orders shown separately from seeds (`n=5/order`); identical rank order across both methods. | More tasks ($T \ge 5$) & $\ge 6$ orders (`E4`). |
| `fig7_raama_ablation_analysis` | Single-Factor RAAMA Ablations (Study D) | **Generated** | 12 variants at $B=30$, $n=5$. `update_freq_2` & `no_rebalancing` hatched gray and tagged **`[C1!]`**. | Fix `C1` & re-run; unbiased probe (`E6`, `RQ5b`). |
| `fig8_computational_overhead` | CPU-Only Computational & Memory Overhead (Study F) | **Generated** | Stacked Train/Eval/Probe+Rebal time, auxiliary state KiB, and seed-42 `tracemalloc` peak heap. | Real-backbone GPU/FLOPs Pareto (`E8`). |
| `fig9_risk_and_allocation_behavior` | Forgetting-Risk Proxy & Allocation Trajectory | **PENDING** | Withheld — raw per-task risk & quota series were not stored in `phase39_report.json`. | Persist per-seed `(stage_s, task_id, risk, forgetting, quota, occupancy)`. |

---

## 2. Tables Status (`docs/research/publication/tables/`)

All 6 tables generated in `.md`, `.tex` (`booktabs`), and `.csv`:
1. `table1_algorithm_comparison` (Study A, $n=8$)
2. `table2_dataset_characteristics` (Synthetic `het_3task` verified spec)
3. `table3_memory_budget_sensitivity` (Study B, $n=5$)
4. `table4_ablation_results` (Study D, $n=5$, `[C1!]` flagged)
5. `table5_computational_overhead` (Study F, CPU-only)
6. `table6_statistical_comparisons` (Holm–Bonferroni, $m=15$, $\alpha=0.05$)
