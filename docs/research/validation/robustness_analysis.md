# Phase 3.9 — Robustness Analysis (Budget Sweep, Task Ordering & Causal Risk Validation)

**Benchmark:** `synthetic_domain_il_heterogeneous_3task`  
**Data Provenance:** `MEASURED_VALIDATION_DATA` (`scratch/phase39_report.json`, Sections 8, 9, 11)

---

## 1. Memory Budget Sensitivity (`B ∈ {12, 24, 48, 72}`, `n = 5` seeds)

All replay methods shared identical `replay_ratio = 0.5` and seeds `[42, 43, 44, 45, 46]`. (`RAAMA` used `min_quota_per_task = 1` across the sweep so all 4 budgets remained feasible.)

| Budget `B` | Algorithm | `A_2` Mean ± SD | `A_2` Median | `F_2` Mean | `ret_best` | Avg Stored `/B` | `extra_bytes` (seed 42) | Runtime (s) |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| **12** | `er_uniform` | **`0.7033 ± 0.0502`** | `0.7167` | `0.3700` | `0.6166` | `12.0` | `1,056` | `0.3314` |
| **12** | `er_reservoir` | `0.6850 ± 0.0379` | `0.7000` | `0.3700` | `0.6214` | `12.0` | `1,056` | `0.4676` |
| **12** | `raama_risk` | `0.6883 ± 0.0366` | `0.6833` | `0.3850` | `0.5998` | **`10.4`** | `704` | `0.4366` |
| **24** | `er_uniform` | `0.6817 ± 0.0149` | `0.6833` | `0.3925` | `0.5957` | `24.0` | `2,112` | `0.3166` |
| **24** | `er_reservoir` | **`0.7283 ± 0.0361`** | `0.7250` | `0.3100` | `0.6804` | `24.0` | `2,112` | `0.3849` |
| **24** | `raama_risk` | `0.7150 ± 0.0246` | `0.7167` | `0.3425` | `0.6453` | **`21.8`** | `1,936` | `0.3776` |
| **48** | `er_uniform` | `0.7300 ± 0.0173` | `0.7250` | `0.3125` | `0.6742` | `48.0` | `4,224` | `0.5086` |
| **48** | `er_reservoir` | `0.7100 ± 0.0181` | `0.7167` | `0.3350` | `0.6530` | `48.0` | `4,224` | `0.4639` |
| **48** | `raama_risk` | **`0.7450 ± 0.0126`** | `0.7500` | **`0.2750`** | **`0.7113`** | **`43.2`** | `3,960` | `0.4703` |
| **72** | `er_uniform` | `0.7317 ± 0.0491` | `0.7333` | `0.2900` | `0.7045` | `72.0` | `6,336` | `0.3368` |
| **72** | `er_reservoir` | `0.7267 ± 0.0109` | `0.7250` | `0.3025` | `0.6902` | `72.0` | `6,336` | `0.4192` |
| **72** | `raama_risk` | **`0.7433 ± 0.0365`** | `0.7250` | **`0.2600`** | **`0.7333`** | **`68.8`** | `5,720` | `0.3828` |

### Interpretation

- **Constrained budgets (`B = 12, 24`):** Static replay baselines (`er_uniform` at `B=12`, `er_reservoir` at `B=24`) achieved higher mean accuracy and lower forgetting. RAAMA systematically under-filled the buffer (`10.4/12 = 86.7%`, `21.8/24 = 90.8%`), losing scarce samples irreversibly.
- **Larger budgets (`B = 48, 72`):** RAAMA achieved the highest point estimate and lowest forgetting (`0.7450` / `F=0.2750` at `B=48`; `0.7433` / `F=0.2600` at `B=72`) despite storing ~5–10% fewer samples (`43.2/48`, `68.8/72`).
- **Caution:** These `n = 5` sweep slices are **descriptive and unadjusted**; they generate a concrete follow-up hypothesis (adaptive allocation may only pay off above a minimum absolute sample threshold per task), **not** a validated claim.

---

## 2. Task-Order Robustness (`B = 30`, `n = 5` seeds, 4 Deterministic Permutations)

> **Methodological Rule:** Task-order permutations are **not** independent dataset samples and are analyzed strictly **separately** from random-seed variability. No p-values are computed across permutations.

| Order ID | Task Sequence | RAAMA `A_2` Mean | RAAMA `F_2` Mean | Uniform `A_2` Mean | Uniform `F_2` Mean | Δ (`RAAMA - Uniform`) |
|---|---|---:|---:|---:|---:|---:|
| `original` | `[het_t0, het_t1, het_t2]` | `0.7267` | `0.3050` | `0.7283` | `0.3025` | `-0.0017` |
| `reversed` | `[het_t2, het_t1, het_t0]` | `0.7067` | `0.3250` | `0.7050` | `0.3400` | `+0.0017` |
| `perm_2` | `[het_t2, het_t0, het_t1]` | `0.7017` | `0.3150` | `0.7083` | `0.3125` | `-0.0067` |
| `perm_3` | `[het_t1, het_t2, het_t0]` | `0.6800` | `0.4050` | `0.6833` | `0.3775` | `-0.0033` |

### Summary Across Orders

- **RAAMA range:** `0.7267 - 0.6800 = 0.0467` (just under the `0.05` `task_order_sensitivity` failure threshold)
- **Uniform range:** `0.7283 - 0.6833 = 0.0450`
- **Rank consistency:** Both methods ordered permutations identically (`original > reversed / perm_2 > perm_3`). Task-order variance was driven by the benchmark's asymmetric interference structure rather than RAAMA-specific instability.

---

## 3. Strictly Causal Prospective Risk-Estimator Validation

To prevent retrospective leakage, risk estimates `r_t` were recorded **strictly at the end of stage `s = 1`** (before Task 2 existed) and compared against **subsequently observed forgetting** `max(0, R[1, j] - R[2, j])` measured after training on Task 2 (`j ∈ {0, 1}` across `8` seeds → `n = 16` causal pairs).

| Metric | Value | Notes |
|---|---:|---|
| `analysis_type` | `prospective_causal_prediction` | `is_strictly_causal = true` |
| `n_observations` | `16` | 8 seeds × 2 prior tasks |
| **Spearman $\rho$** | `0.452651` | `p = 0.078313` (not significant at `α = 0.05`) |
| **Pearson $r$** | `0.432113` | `p = 0.094624` (not significant at `α = 0.05`) |
| **Top-1 risk hit rate** | **`0.875`** | `7 / 8` non-tied ranking trials |
| Probability calibration (ECE/Brier) | *Intentionally omitted* | Risk scores are uncalibrated relative priority proxies, NOT probabilities |

### Interpretation

The retained-probe risk proxy exhibits promising directional ranking (`7/8` correct top-1 predictions of which task would suffer more forgetting under Task 2), **but** global monotonic and linear correlations failed to clear `p < 0.05` on `n = 16`, and risk scores remain uncalibrated proxies biased by replay overfitting.
