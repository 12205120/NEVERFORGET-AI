# Risk-Aware Adaptive Memory Allocation (RAAMA)

**Status:** Experimental hypothesis — **inconclusive / not publication-ready.**  
**Algorithm ID:** `risk_aware_adaptive_memory` (`backend/app/research/algorithms/raama.py`)

![RAAMA Conceptual Adaptive Memory Allocation Loop](../assets/raama_workflow.svg)

## 1. Research Hypothesis

> *Under a fixed replay-memory budget $B$, dynamically allocating replay capacity across previously learned tasks according to estimated forgetting risk may improve knowledge retention compared with uniform replay-memory allocation.*

This hypothesis is actively investigated and is **not** presented as a validated improvement or novel state-of-the-art contribution.

## 2. Conceptual Mechanism

```mermaid
flowchart LR
    T["Task t Data\n(Train Split Only)"] --> TR["Train Shared Model\n(Current + Replay Batches)"]
    TR --> RE["Estimate Task Forgetting Risk\n(Causal Signals, No Test Access)"]
    RE --> AL["Compute Integer Quotas\n(sum <= B, Deterministic)"]
    AL --> RB["Rebalance Replay Buffer\n(Irreversible Shrink Eviction)"]
    RB -->|"Replay into t+1"| TR
```

Key design principles:
- **Causal estimation:** risk scores use only information available at allocation time; test splits are never inspected.
- **Hard memory budget:** total stored examples satisfy $\sum_k n_k \le B$ at all times.
- **Deterministic tie-breaking:** quotas are integer allocations produced deterministically under fixed seeds.
- **Fair baseline comparison:** evaluated under the same `fresh_optimizer_per_task` rule, model initialization, and data splits as `experience_replay`, `ewc`, `learning_without_forgetting`, and `naive_finetuning`.

## 3. Verified Exploratory Findings (Phase 3.9, CPU-Only Synthetic)

All figures below come directly from [Table 1](publication/tables/table1_algorithm_comparison.md), [Table 3](publication/tables/table3_memory_budget_sensitivity.md), and [Table 6](publication/tables/table6_statistical_comparisons.md) on `synthetic_domain_il_heterogeneous_3task` ($\mathbb{R}^4$, `torch 2.16.0+cpu`).

### Study A — Controlled Comparison ($B = 30$, $n = 8$ paired seeds)

| Method | $A_2$ Mean ± SD | $F_2$ Mean | Avg Fill | Extra Buffer (B) |
| --- | ---: | ---: | ---: | ---: |
| `er_uniform_30` | 0.7052 ± 0.0458 | 0.3297 | 30.00 / 30 | 2,640 |
| `er_reservoir_30` | 0.7052 ± 0.0411 | 0.3297 | 30.00 / 30 | 2,640 |
| `raama_risk_30` | 0.6833 ± 0.0882 | 0.3609 | 27.88 / 30 | 2,640 |
| `lwf_T2_a0.5` | 0.6625 ± 0.0622 | 0.3375 | 0.00 | 2,888 |
| `ewc_sep_100` | 0.5740 ± 0.0561 | 0.5703 | 0.00 | 17,328 |
| `naive_finetuning` | 0.5583 ± 0.0330 | 0.6031 | 0.00 | 0 |

- **RAAMA vs. Uniform ER:** mean diff `er_uniform_30 - raama_risk_30 = +0.0219`, 95% CI `[-0.0271, +0.0708]`, paired $t$-test $p = 0.3259$, Holm–Bonferroni $p = 1.0000$. RAAMA **lost 5 of 8 seeds** and exhibited nearly double the standard deviation (`0.0882` vs. `0.0458`).
- **Causal risk check (stage `1 -> 2`, $n = 16$ obs):** top-1 risk hit rate `0.875` (`7/8`), Spearman $\rho = 0.4527$ ($p = 0.0783$), Pearson $r = 0.4321$ ($p = 0.0946$). Suggestive, not statistically conclusive.

### Study B — Memory-Budget Sweep ($n = 5$ descriptive)

| Budget $B$ | Uniform ER $A_2$ | Reservoir ER $A_2$ | RAAMA $A_2$ | RAAMA Fill Ratio |
| ---: | ---: | ---: | ---: | ---: |
| 12 | 0.7033 | 0.6850 | 0.6883 | 0.867 (10.40 / 12) |
| 24 | 0.6817 | 0.7283 | 0.7150 | 0.908 (21.80 / 24) |
| 48 | 0.7300 | 0.7100 | 0.7450 | 0.900 (43.20 / 48) |
| 72 | 0.7317 | 0.7267 | 0.7433 | 0.956 (68.80 / 72) |

**Observed failure mechanism — irreversible shrink eviction:** When a task's quota decreases during rebalancing, evicted examples cannot be recovered if risk shifts back later, leaving **4.4%–13.3%** of buffer capacity unused during later stages.

## 4. Open Engineering & Audit Defects

These defects were confirmed during Phases 4.1 and 4.5 and **must be resolved before confirmatory experiments**:

| ID | File(s) | Defect |
| --- | --- | --- |
| **`C1`** | `backend/app/research/algorithms/raama.py` | Task 0 is assigned 100% of $B$, starving Tasks 1+ under `no_rebalancing` / `update_freq_2`. |
| **`C2`** | `comparison_validator.py`, `sequential_runner.py` | Some RAAMA metadata fields are mislabeled; `epsilon` is omitted in one serialization path. |
| **`C3`** | `replay_buffer.py`, `raama.py` | Mid-run checkpoint resume drops `_rng`, `_policy_rng`, and several RAAMA replay configuration fields. |
| **`C4`** | `sequential_runner.py` | Regression runs serialize `None` values into `ResearchEvaluation.evaluation_matrix`. |

## 5. Deep-Dive References
- [Detailed RAAMA Specification](algorithms/risk_aware_adaptive_memory.md)
- [Literature Review](literature/adaptive_memory_allocation_review.md)
- [Final Algorithm Validation](publication/final_algorithm_validation.md)
- [Final Research Action Plan](publication/final_research_action_plan.md)
