# Phase 3.9 — Research Questions & Measured Outcomes

**Suite ID:** `phase39_validation_v1`  
**Benchmark:** `synthetic_domain_il_heterogeneous_3task` (3-task $\mathbb{R}^4$ binary Domain-IL, asymmetric interference)  
**Data Provenance:** `MEASURED_VALIDATION_DATA` (CPU-only `torch 2.16.0+cpu`, `cuda_available: false`)  
**Generated:** `2026-12-30T03:33:53.672554+00:00`  
**Canonical Report:** `scratch/phase39_report.json`

> **Scientific Positioning:** All findings below are **exploratory** results on a single synthetic 3-task tabular benchmark. They do **not** establish algorithmic novelty, superiority, or publication readiness. No favorable framing is applied to negative or inconclusive outcomes.

---

## Summary Table

| ID | Research Question | Metric Focus | Empirical Answer | Verdict |
|---|---|---|---|---|
| **RQ1** | Does RAAMA improve average performance compared with uniform Experience Replay under the same memory budget? | Paired `A_2` at `B=30` (`n=8` seeds) | `er_uniform_30`: `0.7052 ± 0.0458` vs `raama_risk_30`: `0.6833 ± 0.0882` (mean diff `Uniform - RAAMA = +0.0219`, 95% CI `[-0.0271, +0.0708]`, `p_t = 0.3259`, `p_holm = 1.0`, Wilcoxon `p = 0.4609`, `d_z = 0.3734`). RAAMA trailed on 5/8 seeds (`43, 45, 46, 47, 48`). | **No** (not supported; inconclusive / slightly worse) |
| **RQ2** | Does RAAMA reduce catastrophic forgetting across sequential tasks? | `F_2`, `BWT_2`, `ret_best` at `B=30` (`n=8`) | `raama_risk_30`: `F_2 = 0.3609`, `BWT_2 = -0.3609`, `ret_best = 0.6161` vs `er_uniform_30` & `er_reservoir_30`: `F_2 = 0.3297`, `BWT_2 = -0.3297`, `ret_best = 0.6518 / 0.6515`. RAAMA did beat `naive_finetuning` (`F_2 = 0.6031`) and `ewc_sep_100` (`F_2 = 0.5703`). | **No vs replay baselines**; yes vs Naive/EWC |
| **RQ3** | How sensitive is RAAMA to memory capacity? | `A_2` and `F_2` across `B ∈ {12, 24, 48, 72}` (`n=5`) | Constrained/small (`B=12, 24, 30`): RAAMA trailed the best static replay baseline (`0.6883` vs `0.7033` at `B=12`; `0.7150` vs `0.7283` at `B=24`; `0.6833` vs `0.7052` at `B=30` on `n=8`). Larger (`B=48, 72`): RAAMA edged ahead in point estimate (`0.7450` vs `0.7300` at `B=48`; `0.7433` vs `0.7317` at `B=72`). | **Sensitive** (eviction irreversibility hurts tight budgets) |
| **RQ4** | How sensitive is RAAMA to task ordering? | 4 deterministic permutations at `B=30` (`n=5`, analyzed separately from seeds) | RAAMA spanned `0.6800` (`perm_3`) to `0.7267` (`original`), range **`0.0467`**. Uniform spanned `0.6833` to `0.7283`, range **`0.0450`**. Pairwise Δ stayed within `[-0.0067, +0.0017]` on every order. | **Moderate shared sensitivity** (order affects both methods similarly) |
| **RQ5** | Which components of the risk-aware allocation policy contribute to observed performance? | 12 single-factor ablations at `B=30` (`n=5`) | Disabling risk estimation (`no_risk_estimation`, `0.7350 ± 0.0149`) matched `uniform_control` (`0.7350 ± 0.0149`) and outperformed `full_raama` (`0.7267 ± 0.0599`). Dynamic rebalancing mattered vs skipping (`no_rebalancing` & `update_freq_2`: `0.6783`). Over-concentration (`sensitivity_2.0`: `0.6983`) and tight/zero floor bounds (`min_quota_0`: `0.7167`, `min_quota_6`: `0.7117`) degraded performance. EMA smoothing (`beta ∈ {0.0, 0.5, 0.8}`) gave identical `A_2 = 0.7267` despite shifting buffer utilization (`28.4`, `27.4`, `26.6`). | **Rebalancing prevents severe lag; risk weighting itself gave no gain over uniform** |
| **RQ6** | What computational and memory overhead does RAAMA introduce? | Wall/train/eval/probe/rebalance time, state bytes, `tracemalloc` peak (`n=8`, peak on seed 42) | `probe_s_mean = 0.0036s`, `rebalance_s_mean = 0.0028s` (`0.0064s` total, ~1.7% of wall time). Buffer state `2,640 B` (exact same cap as Uniform/Reservoir). Peak traced Python heap `207,950 B` vs Uniform `190,248 B` (`+9.3%`) and Reservoir `70,492 B`. Mean wall time `0.3851s` vs Uniform `0.4043s` (within CPU scheduling noise; note smaller stored buffer on 3 seeds slightly shortened replay batches). | **Low algorithmic overhead** (sub-10 ms probe+rebalance on synthetic task) |
| **RQ7** | Under what conditions does adaptive allocation fail or provide no benefit? | Structured failure detector + negative diffs | Three modes triggered: (1) `underperforms_uniform` (high; 5/8 seeds), (2) `eviction_irreversibility_under_utilization` (medium; 3/8 seeds: `21/30`, `26/30`, `26/30`), (3) `high_seed_instability` (medium; `SD=0.0882 > 0.05`). Also degraded sharply when `update_freq=2` or `no_rebalancing` (`0.6783`) and `sensitivity=2.0` (`0.6983`). | **3 active failure modes documented** |

---

## Causal Risk-Estimator Check (Cross-Cutting)

Across 16 strictly causal prospective observations (`stage 1 -> stage 2`, `8 seeds × 2 prior tasks`):
- **Spearman $\rho$:** `0.452651` (`p = 0.078313`, not significant at $\alpha = 0.05$)
- **Pearson $r$:** `0.432113` (`p = 0.094624`, not significant at $\alpha = 0.05$)
- **Top-1 risk hit rate:** `0.875` (`7 / 8` non-tied ranking trials)

The estimator correctly flagged the higher-forgetting task in 7 of 8 seeds, yet monotonic/linear correlation did not reach $\alpha = 0.05$ on `n = 16`, and risk scores remain **uncalibrated relative priority proxies** (not probabilities). Even with 87.5% top-1 ranking accuracy on this synthetic benchmark, **turning that rank signal into dynamic slot eviction under strict `no-hidden-pool` rules still failed to beat static Uniform Replay at `B = 30`.**

---

## Related Documentation

- Experimental protocol: [experimental_design.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/validation/experimental_design.md)
- Ablation results: [ablation_studies.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/validation/ablation_studies.md)
- Robustness & causal analysis: [robustness_analysis.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/validation/robustness_analysis.md)
- Failure analysis: [failure_analysis.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/validation/failure_analysis.md)
- Full 16-section validation report: [final_validation_report.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/validation/final_validation_report.md)
