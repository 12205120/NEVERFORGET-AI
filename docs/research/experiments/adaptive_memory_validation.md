# RAAMA 6-Way Baseline Comparison (`synthetic_domain_il_heterogeneous_3task`)

## Setup & Fairness Controls
- **Environment:** `torch 2.16.0+cpu` (`cuda_available: false`; CPU-only wheel).
- **Benchmark:** 3-task heterogeneous binary Domain-IL (`R^4`, `SimpleMLP 4→32→16→2`, `Adam lr=0.015`, `epochs=10`, `batch=16`, `replay_ratio=0.5`, `fresh_optimizer_per_task`, identical shared initial `state_dict` snapshot).
- **Fixed Memory Budget:** `B = 30` examples across all replay-based algorithms (`er_uniform_30`, `er_reservoir_30`, `raama_risk_30`).
- **Seeds:** `42, 43, 44, 45, 46` (`n = 5`, **exploratory**).

> **Honest Verdict:** On this benchmark, **RAAMA did NOT outperform static Uniform allocation.** All results (including null/negative paired differences) are reported as measured.

## 6-Way Measured Results (5-Seed Mean)

| Algorithm | `A_2` (Mean ± SD) | `F_2` Mean | `BWT_2` Mean | Retention (Best) | Mean Runtime (s) | Extra Bytes | Samples Stored |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `naive_finetuning` | `0.5567 ± 0.0365` | `0.6125` | `-0.6125` | `36.50%` | `0.3885` | `0 B` | `0` |
| `ewc_sep_100` | `0.5833 ± 0.0556` | `0.5625` | `-0.5625` | `41.88%` | `0.8075` | `17,328 B` | `0` |
| `lwf_T2_a0.5` | `0.6800 ± 0.0636` | `0.3325` | `-0.3325` | `66.54%` | `0.5812` | `2,888 B` | `0` |
| `er_reservoir_30` | `0.7150 ± 0.0414` | `0.3300` | `-0.3300` | `65.70%` | `0.4042` | `2,640 B` | `30` |
| `raama_risk_30` | `0.7267 ± 0.0599` | `0.3050` | `-0.3050` | `67.95%` | `0.5521` | `2,640 B` | `30` |
| `er_uniform_30` | `0.7283 ± 0.0352` | `0.3025` | `-0.3025` | `68.64%` | `0.4194` | `2,640 B` | `30` |

### RAAMA Seed-42 Allocation & Overhead
- **Measured risk proxies:** `{het_t0: 0.2318, het_t1: 0.0000, het_t2: 0.0000}`
- **Final quotas allocated:** `{het_t0: 20, het_t1: 5, het_t2: 5}` (vs Uniform `{10, 10, 10}`)
- **Mean probe / rebalance overhead:** `0.0038s` / `0.0031s` per run (negligible compared with training).

## Statistical Comparisons (`scipy.stats`, `n=5`, Exploratory)
- **`raama_risk_30 − abl_uniform_30` (same loop, uniform policy):** `mean_diff = -0.0083`, 95% CI `[-0.0854, +0.0688]`, `t = -0.300`, `p_t = 0.779`, `p_wilcoxon = 0.5625`, `d_z = -0.134` (**inconclusive / no gain**).
- **`raama_risk_30 − er_reservoir_30`:** `mean_diff = +0.0117`, 95% CI `[-0.0877, +0.1111]`, `t = 0.326`, `p_t = 0.761`, `p_wilcoxon = 1.000`, `d_z = +0.146` (**inconclusive / no gain**).

## Interpretation & Unresolved Questions
1. The mechanism **works as designed** (successfully detects asymmetric forgetting on `het_t0` and shifts budget `20/5/5` while strictly respecting `Σ b_t ≤ 30`).
2. However, aggressive reallocation **did not** beat equal quotas (`0.7267` vs `0.7283–0.7350`) and increased seed-to-seed variance (`SD 0.0599` vs `0.0149–0.0352`) because giving only 5 samples to `het_t1` & `het_t2` degraded newer-task retention.
3. Future experiments need larger `n` (`n ≥ 10`), more tasks (`T ≥ 5`), and genuinely distinct non-tabular datasets (e.g., Split-CIFAR / text classification) before drawing any conclusions about task-level risk-aware allocation.
