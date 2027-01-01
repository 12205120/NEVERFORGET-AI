# Phase 4.2 — Refined Research Questions & Measurability Audit

**Date:** 2026-12-30  
**Alignment:** Maps every research question directly to concrete repo capabilities and explicitly flags any missing capability.

---

## 1. Refined Primary Research Question

> **Primary RQ (Refined):**  
> *Under a strictly fixed replay-memory budget `B` (with no hidden candidate pool), under what conditions—across memory capacities, task horizons, and task orderings—does gradient-free task-level quota reallocation driven by causal forgetting-risk proxies improve knowledge retention over static uniform and stream-balanced replay baselines, and when do eviction irreversibility or probe-memorization bias prevent any benefit?*

**Why this phrasing is scientifically stronger than the original:**
- Removes implied superiority ("improve" framed symmetrically with "when do ... prevent any benefit").
- Explicitly specifies the exact constraints differentiating RAAMA from **AMR** (strict fixed storage `B`, not abundant memory), **MIR** (gradient-free task-boundary probes, not lookahead gradient retrieval), and **CBRS** (forgetting-risk quotas, not class balancing).
- Allows an **honest empirical answer** whether positive, null, or negative.

---

## 2. Supporting Research Questions (`RQ1`–`RQ7`)

| ID | Supporting Research Question | Measurable Metrics | Current Repo Evaluability | Missing Capability (Before Paper) |
|---|---|---|---|---|
| **RQ1** | **Average Performance:** Under equal fixed replay budgets `B` (and disclosed bytes/FLOPs), does RAAMA improve final average performance `A_T` over Uniform Replay, Reservoir Sampling, and competitive baselines? | `A_T` (paired mean diff, 95% CI, Holm–Bonferroni `p`, Wilcoxon `p`, Cohen's `d_z`) | **Yes** (`metrics/definitions.py`, `statistical_analysis.py`) | Real benchmarks (`T ≥ 5–10`), `n ≥ 15–30` power-analyzed seeds, validation-split tuned baselines, **CBRS/DER++/MIR** comparisons. |
| **RQ2** | **Catastrophic Forgetting & Transfer:** Does RAAMA reduce forgetting `F_T` and improve backward transfer `BWT_T` / best-peak retention without sacrificing current-task plasticity? | `F_T`, `BWT_T`, `ret_best`, `ret_initial`, **diagonal plasticity `R_{j,j}`** | **Yes** (metrics computed per stage) | Dedicated plasticity-vs-stability summary check (Chaudhry et al. 2018 *intransigence*) and longer task horizons (`T ≥ 5`). |
| **RQ3** | **Memory-Budget Sensitivity:** How does the gap `Δ(RAAMA - Uniform)` evolve across tight, moderate, and generous per-task memory budgets `B/T` (including eviction under-utilization)? | `A_T`, `F_T`, **`occupancy / B` utilization ratio**, `total_evicted` across `B` sweep | **Yes** (`replay_buffer.py` tracks occupancy & evictions) | Broader `B/T` grid on real datasets where task streams exceed `B` by 10×–100× (plus fixed-batch sampling control `M3`). |
| **RQ4** | **Task-Order Robustness:** How sensitive are RAAMA and static baselines to deterministic task permutations, analyzed separately from random-seed variability? | Per-order `A_T`, `F_T`, min–max range across orders (descriptive, non-pooled) | **Yes** (`generate_task_orderings` in `validation_suite.py`) | More tasks (`T ≥ 5`) with `≥ 6` diverse permutations; currently only 3-task permutations exist. |
| **RQ5** | **Component & Signal Ablations:** Which components (risk proxy vs task age vs uniform fallback, sensitivity `γ`, floor `min_quota`, smoothing `β`, probe source, rebalancing cadence) actually drive behavior? | Single-factor paired diffs vs clean `uniform_control` and `full_raama` | **Partial (`C1` bug!)** | **Fix `C1` (`raama.py` L401–L421)** so `no_rebalancing` & `update_freq_2` stop monopolizing Task 0; add **unbiased probe slice** ablation (`M3`); longer `T ≥ 5` so EMA `β` acts meaningfully. |
| **RQ6** | **Computational & Memory Overhead:** What probe, rebalance, peak heap, and byte-level overhead does RAAMA introduce compared to static replay and gradient-based methods? | `probe_s`, `rebalance_s`, wall time, `replay_memory_bytes`, `tracemalloc` peak | **Partial** (works on CPU synthetic MLP; `estimated_bytes` uses fixed `64 B` meta) | Exact heap byte measurement (`M4`), GPU timing/VRAM & FLOPs on real vision/NLP backbones (`L3`, `H1`). |
| **RQ7** | **Failure Conditions & Causal Validity:** Under what exact conditions does RAAMA underperform, destabilize, starve tasks, or lose capacity, and how well does causal stage-`s` risk predict stage-`(s+1)` forgetting? | 6 structured failure modes (`analyze_failures`), causal Spearman `ρ`, Pearson `r`, top-1 hit rate | **Yes** (`validation_suite.py`) | Larger causal sample (`T ≥ 5–10` × `n ≥ 15` seeds) + direct comparison of **retained-probe bias** vs true held-out forgetting. |

---

## 3. Additional Sub-Question Recommended by Phase 4.2 Audit
- **RQ5b (Probe Validity):** *How closely does retained-buffer probe degradation track true held-out validation forgetting on `T ≥ 5`, and does replacing retained probes with a tiny unbiased validation slice (counted inside `B`) improve allocation quality?*  
  *(Cannot be executed yet — requires adding the optional unbiased micro-probe split mode inside `raama.py` after Phase 4.2 approval.)*
