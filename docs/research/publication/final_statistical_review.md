# Phase 4.5 — Final Statistical & Robustness Review

**Audit Date:** 2026-12-30

---

## 1. Sample Size, Power & Uncertainty Assessment

| Study | Seeds (`n`) | Evidence Tier | Assessment |
|---|---:|---|---|
| **Study A (6-way baselines, `B=30`)** | `8` (`42–49`) | `exploratory` | Better than `n=5` (widened RAAMA deficit from `-0.0017` to `-0.0219`!), **still underpowered** for moderate effects (`d_z ≈ 0.37` needs `n ≈ 60` at 80% power, two-sided `α=0.05`!). |
| **Study B (budget sweep)** | `5` (`42–46`) | Descriptive only | Cannot confirm crossover at `B=48, 72` (`+0.0150` / `+0.0117`). |
| **Study C (4 task orders)** | `5/order` | Descriptive only | Correctly **NOT pooled** with independent seeds. |
| **Study D (12 ablations)** | `5` (`42–46`) | Descriptive only | 2 rows (`update_freq_2`, `no_rebalancing`) confounded by **Bug `C1`**. |
| **Study E (causal risk)** | `16` obs (`8×2`) | Exploratory | Top-1 hit rate `7/8` (`0.875`); **correlations not significant** (`ρ=0.4527`, `p=0.0783`; `r=0.4321`, `p=0.0946`). Note: 2 tasks per seed are **within-seed correlated** (`16` pairs come from only `8` independent seeds!). |

---

## 2. Test Appropriateness & Multiple-Comparison Review
- **Holm–Bonferroni (`m=15`, `α=0.05`):** Properly implemented and verified independently (`0` mismatches).
- **Normality & non-parametric check:** Shapiro–Wilk + Wilcoxon signed-rank both reported alongside paired `t`-tests. Note low Shapiro–Wilk power at `n=8` (e.g., `ewc_sep_100 - raama_risk_30`: Shapiro `p = 0.0575`, borderline!).
- **Within-seed correlation caveat (Study E):** Future causal validation should compute rank correlation **per seed/stage** or use cluster-aware bootstrap CIs rather than treating `n_seeds × (T-1)` task pairs as strictly i.i.d.
- **No significance inflation:** All inconclusive findings (`er_uniform_30 - raama_risk_30`, `p_holm = 1.0`) remain honestly classified as **inconclusive / not significant**.

---

## 3. Robustness Verdict
- **Budget sensitivity:** **Observed** (`B=12, 24, 30` trailed static baselines; `B=48, 72` nudged ahead descriptively; `4.4–13.3%` eviction loss throughout).
- **Task-order sensitivity:** **Shared across methods** (RAAMA range `0.0467` vs Uniform `0.0450`; identical rank order).
- **Dataset sensitivity:** **UNASSESSED** (only 1 synthetic benchmark in Phase 3.9).
- **Failure modes:** All 3 triggered modes honestly reported (`underperforms_uniform` 5/8 seeds, `eviction_irreversibility_under_utilization` 3/8 seeds, `high_seed_instability` `SD=0.0882`).
