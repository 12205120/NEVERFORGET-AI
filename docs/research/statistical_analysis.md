# Statistical Analysis Methodology & Phase 3.7 4-Way Results

## Methods (`scipy 1.18.1` + `numpy 2.6.0`)
1. **Repeated-Seed Aggregation:** Computes `n_attempted`, `n_valid`, `n_failed_or_missing` (disclosed explicitly, never hidden), `mean`, sample `std` (`ddof=1`), `median`, `min`, `max`, and Student's `t` confidence interval (`scipy.stats.t.interval`).
2. **Paired Shared-Seed Comparisons:** Aligns runs strictly by shared `random_seed` (`d = a - b`):
   - Paired Student's `t`-test (`scipy.stats.ttest_rel`)
   - Wilcoxon signed-rank test (`scipy.stats.wilcoxon`, handling zero-difference edges)
   - Paired effect size Cohen's `d_z = mean(d) / std(d)`
   - Shapiro–Wilk normality diagnostic (`scipy.stats.shapiro`, with explicit low-power warning)
3. **Multiple-Comparison Correction:** Step-down **Holm–Bonferroni** FWER control across the entire family of pairwise comparisons (`m = C(K, 2)`).
4. **Evidence Tiers:**
   - `n < 3`: `insufficient_n` (anecdotal / smoke test only)
   - `3 ≤ n < 10`: `exploratory` (p-values are descriptive indicators, **NOT** proof of significance)
   - `n ≥ 10`: `pilot_powered`

> **Caveat:** p-values do **not** prove scientific significance, especially for small synthetic seed counts (`n = 5`). Always inspect confidence intervals, effect sizes, assumptions, and resource costs together.

## Reference 5-Seed 4-Algorithm Run (`synthetic_domain_il_shifted_2task`)
Executed via `backend/app/api/routes/evaluation.py` (`torch 2.16.0+cpu`, `cuda_available: false`, `seeds=[42,43,44,45,46]`, `fair_comparison.strictly_comparable = true`, `0` failed runs, `ER cap=20`, `EWC separate λ=100`, `LwF T=2 α=0.5`):

| Algorithm | `n` | Mean `A_1` [95% CI] | `F_1` Mean | `BWT_1` Mean | Retention (Best) | Runtime (s) | Extra Bytes | Raw Samples |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `naive_finetuning` | `5/5` | `0.6375` `[0.5511, 0.7239]` | `0.6000` | `-0.6000` | `35.12%` | `0.160` | `0 B` | `0` |
| `experience_replay` | `5/5` | `0.7900` `[0.7305, 0.8495]` | `0.2450` | `-0.2450` | `73.65%` | `0.184` | `1,760 B` | `20` |
| `ewc` (`separate`) | `5/5` | `0.6650` `[0.5935, 0.7365]` | `0.5400` | `-0.5400` | `41.62%` | `0.289` | `11,552 B` | `0` |
| `learning_without_forgetting` | `5/5` | `0.8375` `[0.7805, 0.8945]` | `0.1050` | `-0.1050` | `88.75%` | `0.174` | `2,888 B` | `0` |

### Paired Comparisons (`A − B`, `n=5`, Exploratory, Holm–Bonferroni `m=6`)

| Pair (`A − B`) | Mean Diff | 95% CI | Cohen's `d_z` | `p` (t-test) | `p` (Wilcoxon) | `p` (Holm) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `naive_finetuning − experience_replay` | `-0.1525` | `[-0.2044, -0.1006]` | `-3.645` | `0.0012` | `0.0625` | `0.0062` |
| `naive_finetuning − ewc` | `-0.0275` | `[-0.1062, 0.0512]` | `-0.434` | `0.3868` | `0.6250` | `0.4507` |
| `naive_finetuning − lwf` | `-0.2000` | `[-0.2892, -0.1108]` | `-2.785` | `0.0034` | `0.0625` | `0.0135` |
| `experience_replay − ewc` | `+0.1250` | `[0.0960, 0.1540]` | `+5.345` | `0.0003` | `0.0625` | `0.0017` |
| `experience_replay − lwf` | `-0.0475` | `[-0.1396, 0.0446]` | `-0.640` | `0.2254` | `0.1875` | `0.4507` |
| `ewc − lwf` | `-0.1725` | `[-0.2841, -0.0609]` | `-1.919` | `0.0127` | `0.0625` | `0.0382` |

Note that at `n=5`, the minimum possible two-sided exact Wilcoxon signed-rank `p`-value is `2 / 2^5 = 0.0625`, clearly illustrating why small-sample non-parametric tests remain **exploratory**.
