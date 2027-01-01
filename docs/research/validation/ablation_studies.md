# Phase 3.9 — Single-Factor Ablation Studies

**Benchmark:** `synthetic_domain_il_heterogeneous_3task`  
**Budget:** `B = 30` examples (`2,640 B` maximum buffer)  
**Seeds:** `n = 5` (`[42, 43, 44, 45, 46]`, paired across all 12 configurations)  
**Data Provenance:** `MEASURED_VALIDATION_DATA` (`scratch/phase39_report.json`, Section 10)

> **Evidence Note:** Because `n = 5` is descriptive-only, differences below ~`0.02–0.03` should not be over-interpreted as statistically reliable.

---

## Complete Ablation Matrix

| Configuration | `A_2` Mean ± SD | `A_2` Median | 95% CI | `F_2` Mean | `BWT_2` Mean | `ret_best` | Avg Stored `/30` | Runtime (s) | Probe (s) | Rebalance (s) |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| **`uniform_control`** | **`0.7350 ± 0.0149`** | `0.7250` | `[0.7165, 0.7535]` | `0.3200` | `-0.3200` | `0.6687` | `30.0` | `0.2932` | `0.0023` | `0.0017` |
| **`no_risk_estimation`** | **`0.7350 ± 0.0149`** | `0.7250` | `[0.7165, 0.7535]` | `0.3200` | `-0.3200` | `0.6687` | `30.0` | `0.3022` | `0.0031` | `0.0024` |
| `full_raama` (reference) | `0.7267 ± 0.0599` | `0.7083` | `[0.6523, 0.8011]` | `0.3050` | `-0.3050` | `0.6795` | `27.4` | `0.3013` | `0.0025` | `0.0019` |
| `beta_0.0_no_smooth` | `0.7267 ± 0.0599` | `0.7083` | `[0.6523, 0.8011]` | `0.3050` | `-0.3050` | `0.6795` | `28.4` | `0.3380` | `0.0027` | `0.0019` |
| `beta_0.8_heavy_smooth` | `0.7267 ± 0.0599` | `0.7083` | `[0.6523, 0.8011]` | `0.3050` | `-0.3050` | `0.6795` | `26.6` | `0.2911` | `0.0025` | `0.0020` |
| `task_age_enabled` (`w=0.15`) | `0.7250 ± 0.0421` | `0.7417` | `[0.6727, 0.7773]` | **`0.3025`** | **`-0.3025`** | **`0.6848`** | `23.4` | `0.3239` | `0.0026` | `0.0018` |
| `sensitivity_0.5` | `0.7217 ± 0.0474` | `0.7083` | `[0.6629, 0.7805]` | `0.3250` | `-0.3250` | `0.6596` | `29.8` | `0.3222` | `0.0026` | `0.0020` |
| `min_quota_0` | `0.7167 ± 0.0377` | `0.7000` | `[0.6698, 0.7635]` | `0.3125` | `-0.3125` | `0.6744` | `24.0` | `0.2976` | `0.0024` | `0.0019` |
| `min_quota_6` | `0.7117 ± 0.0582` | `0.7083` | `[0.6394, 0.7839]` | `0.3250` | `-0.3250` | `0.6624` | `29.8` | `0.3023` | `0.0023` | `0.0018` |
| `sensitivity_2.0` | `0.6983 ± 0.0505` | `0.7000` | `[0.6357, 0.7610]` | `0.3400` | `-0.3400` | `0.6406` | `22.8` | `0.3577` | `0.0032` | `0.0022` |
| `update_freq_2` | `0.6783 ± 0.0488` | `0.6750` | `[0.6177, 0.7389]` | `0.3650` | `-0.3650` | `0.6119` | `24.2` | `0.2909` | `0.0017` | `0.0013` |
| `no_rebalancing` | `0.6783 ± 0.0488` | `0.6750` | `[0.6177, 0.7389]` | `0.3650` | `-0.3650` | `0.6119` | `30.0` | `0.3123` | `0.0018` | `0.0012` |

---

## Component-Level Findings

1. **Risk weighting vs uniform control (`uniform_control`, `no_risk_estimation`):**
   - Disabling risk estimation (`no_risk_estimation`) reproduced `uniform_control` identically (`0.7350 ± 0.0149`, `30.0/30` slots used), confirming the fallback path behaves cleanly.
   - Both outperformed `full_raama` (`0.7267 ± 0.0599`) in mean accuracy and had **4× lower seed SD** (`0.0149` vs `0.0599`). Risk-weighting slightly reduced forgetting (`0.3050` vs `0.3200`) at the cost of higher variance and incomplete buffer utilization (`27.4/30`).

2. **Dynamic rebalancing & update cadence (`no_rebalancing`, `update_freq_2`):**
   - Both dropped sharply to **`0.6783 ± 0.0488`** (`-0.0483` vs `full_raama`, `-0.0567` vs `uniform_control`), with higher forgetting (`0.3650`). When task 1 updates were skipped or dynamic rebalancing was turned off, the buffer remained misallocated or missed task coverage.

3. **Risk sensitivity (`sensitivity_0.5`, `1.0`, `2.0`):**
   - Aggressive sensitivity (`2.0`) caused sharper eviction of lower-risk tasks (`22.8/30` average retained due to irreversibility!) and dropped `A_2` to `0.6983 ± 0.0505` (`F_2 = 0.3400`). Mild sensitivity (`0.5`) preserved nearly full buffer utilization (`29.8/30`) and slightly lower variance (`0.0474`), but still trailed `uniform_control`.

4. **Minimum quota floor (`min_quota_0`, `2`, `6`):**
   - Setting `min_quota_0` allowed starvation and severe under-utilization (`24.0/30`, `A_2 = 0.7167`).
   - Raising the floor to `min_quota_6` preserved buffer capacity (`29.8/30`) but restricted adaptive headroom and scored `0.7117 ± 0.0582`.

5. **EMA risk smoothing (`beta ∈ {0.0, 0.5, 0.8}`):**
   - All three values yielded identical `A_2 = 0.7267 ± 0.0599`, `F_2 = 0.3050`, and `ret_best = 0.6795` on this 3-task horizon, yet changed final average buffer fill (`28.4`, `27.4`, `26.6`). Longer task sequences (`T ≥ 5–10`) are required to isolate EMA smoothing effects meaningfully.

6. **Task age bias (`task_age_enabled`, `weight=0.15`):**
   - Reduced average buffer utilization sharply (`23.4/30`, `seed 42` stored `25/30`) because boosting older tasks triggered extra eviction before later expansion, yet achieved the lowest `F_2` (`0.3025`) and highest `ret_best` (`0.6848`) among ablations with `A_2 = 0.7250 ± 0.0421`.

---

## Takeaway

No single-factor ablation elevated RAAMA above `uniform_control` (`0.7350 ± 0.0149`). The dominant structural weakness exposed by ablations is **irreversible eviction**: aggressive weighting (`sensitivity_2.0`), zero floors (`min_quota_0`), or age bonuses (`task_age_enabled`) all shrank the effective buffer below `B = 30` (`22.8–24.0/30`) under strict `no-hidden-pool` enforcement.
