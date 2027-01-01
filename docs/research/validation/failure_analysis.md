# Phase 3.9 — Failure Analysis & Negative Findings

**Suite ID:** `phase39_validation_v1`  
**Detector:** `analyze_failures()` in `backend/app/research/evaluation/validation_suite.py`  
**Failed / Incomplete Runs:** `0`  
**Triggered Failure Signals:** **`3`**

> **Transparency Commitment:** All unfavorable, null, high-variance, and under-utilized outcomes are reported verbatim below. None are suppressed or reframed as successes.

---

## 1. Automated Failure-Detector Summary

| # | Mode | Severity | Measured Trigger | Affected Cases |
|---:|---|---|---|---|
| **1** | `underperforms_uniform` | **High** | Lower `A_2` than Uniform Replay on `5 / 8` paired seeds | Seeds `[43, 45, 46, 47, 48]` |
| **2** | `eviction_irreversibility_under_utilization` | **Medium** | Buffer finished strictly below configured budget `B = 30` | Seed `45`: `21/30`; Seed `46`: `26/30`; Seed `48`: `26/30` |
| **3** | `high_seed_instability` | **Medium** | Cross-seed `SD(A_2) = 0.0882 > 0.05` | All 8 seeds (`0.6833 ± 0.0882` vs Uniform `± 0.0458`, Reservoir `± 0.0411`) |

### Thresholds Checked & Not Triggered
- `over_concentration` (`>70%` of budget on one task): Not triggered at default `sensitivity = 1.0` (triggered previously in Phase 3.8 under `sensitivity = 2.0`).
- `overhead_exceeds_benefit` (`runtime > 1.2 × uniform` with `A_mean <= uniform`): Not triggered numerically because RAAMA mean wall time (`0.3851s`) was slightly below Uniform (`0.4043s`) due to CPU scheduling jitter and fewer stored replay samples on 3 seeds (`probe_s = 0.0036s`, `rebalance_s = 0.0028s`).
- `task_order_sensitivity` (range `> 0.05` across orders): Not triggered (`0.0467 ≤ 0.05`, close to threshold; shared with Uniform `0.0450`).

---

## 2. Root-Cause Diagnosis

### A. Why Increasing Seeds From `n = 5` to `n = 8` Worsened RAAMA's Apparent Standing
In Phase 3.8 (`n = 5`, seeds `42–46`), RAAMA nearly tied Uniform Replay (`0.7267` vs `0.7283`, `Δ = -0.0017`). Extending to `n = 8` (`42–49`) revealed substantially lower mean accuracy (`0.6833` vs `0.7052`, `Δ = -0.0219`) and **nearly double the variance** (`SD = 0.0882` vs `0.0458`). This is a direct empirical lesson against small-`n` stopping.

### B. Eviction Irreversibility Under Strict No-Hidden-Pool Enforcement
Every single RAAMA configuration across Study A, Study B, and Study D that allowed risk-driven eviction finished **below its configured memory budget** on average:
- `B = 12`: `10.4 / 12` (`13.3%` lost)
- `B = 24`: `21.8 / 24` (`9.2%` lost)
- `B = 30` (Study A, `n = 8`): `27.88 / 30` (`7.1%` lost; worst seed `21/30` = `30%` lost!)
- `B = 48`: `43.2 / 48` (`10.0%` lost)
- `B = 72`: `68.8 / 72` (`4.4%` lost)
- Ablations: `sensitivity_2.0` (`22.8 / 30`), `task_age_enabled` (`23.4 / 30`), `min_quota_0` (`24.0 / 30`).

**Mechanism:** When Task 1 appears low-risk at stage 1, `rebalance_to_quotas` permanently evicts samples from Task 1 (or shrinks Task 0) to stay within `B`. Because no hidden pool is retained, those evicted samples cannot be resurrected if risk flips later or if a future task expands quotas unevenly.

### C. Why Accurate Top-1 Risk Ranking Did Not Guarantee Higher Accuracy
Even though the stage-1 risk estimator predicted the higher-forgetting task on **`7 / 8` seeds (`87.5%`)**, aggressive quota reallocation hurt 5/8 seeds at `B = 30`. Over-allocating to the high-risk task starved newer or moderately aligned tasks, increasing variance when the synthetic boundary shift was noisy across seeds.

### D. Baseline Failure Note: EWC Empirical Fisher
Consistent with Phase 3.5, `ewc_sep_100` (`0.5740 ± 0.0561`, `F_2 = 0.5703`, `17,328 B`) barely beat `naive_finetuning` (`0.5583 ± 0.0330`, `Δ = +0.0156`, `p_holm = 1.0`). Diagonal empirical Fisher under-protects saturated classification predictions on small synthetic tasks.

---

## 3. Conditions Where Adaptive Allocation Failed or Provided No Benefit

1. **Tight budgets (`B ≤ 30` on 3 tasks):** Static Uniform Replay or Reservoir Sampling dominated.
2. **High risk sensitivity (`sensitivity = 2.0`):** Triggered severe irreversible shrinking (`22.8/30`) and dropped `A_2` to `0.6983`.
3. **Unbounded minimum quota (`min_quota = 0`):** Allowed task starvation (`24.0/30`, `A_2 = 0.7167`).
4. **Skipped / disabled rebalancing (`update_freq = 2` or `no_rebalancing`):** Collapsed `A_2` to `0.6783` (`F_2 = 0.3650`).
5. **Small seed counts (`n = 5`):** Masked instability that emerged clearly at `n = 8`.
6. **Non-trivial hypothesis testing:** Neither `er_uniform_30 - raama_risk_30` (`p_holm = 1.0`) nor causal Spearman correlation (`p = 0.0783`) cleared `α = 0.05`.
