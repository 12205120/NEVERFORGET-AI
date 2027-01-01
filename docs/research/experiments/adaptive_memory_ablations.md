# RAAMA Controlled Ablation Study (`synthetic_domain_il_heterogeneous_3task`)

All ablations hold the architecture (`SimpleMLP 4→32→16→2`), optimizer (`Adam lr=0.015`, `epochs=10`, `batch=16`), splits, and seeds (`42, 43, 44, 45, 46`, `n=5`, exploratory) constant, varying one component at a time.

## Measured Ablation Table (5-Seed Mean)

| Variant | `A_2` (Mean ± SD) | `F_2` | `BWT_2` | Ret (Best) | Stored / `B` | Seed-42 Allocation | Seed-42 Risks (`t0/t1/t2`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `abl_uniform_30` (control) | **`0.7350 ± 0.0149`** | `0.3200` | `-0.3200` | `66.87%` | `30 / 30` | `{10, 10, 10}` | `0.250 / 0.067 / 0.0` |
| `raama_risk_30` (default) | `0.7267 ± 0.0599` | `0.3050` | `-0.3050` | `67.95%` | `30 / 30` | `{20, 5, 5}` | `0.232 / 0.000 / 0.0` |
| `abl_random_30` (control) | `0.6817 ± 0.0751` | `0.3675` | `-0.3675` | `61.48%` | `30 / 30` | `{7, 7, 16}` | `0.323 / 0.000 / 0.0` |
| `abl_budget_15` | `0.7050 ± 0.0398` | `0.3450` | `-0.3450` | `64.04%` | `15 / 15` | `{9, 3, 3}` | `0.124 / 0.000 / 0.0` |
| `abl_budget_60` | `0.7383 ± 0.0274` | `0.2700` | `-0.2700` | `71.94%` | **`54 / 60`** | `{31, 17, 6}` | `0.239 / 0.176 / 0.0` |
| `abl_sens_0.5` | `0.7217 ± 0.0474` | `0.3250` | `-0.3250` | `65.96%` | `30 / 30` | `{14, 10, 6}` | `0.261 / 0.091 / 0.0` |
| `abl_sens_2.0` | `0.6983 ± 0.0505` | `0.3400` | `-0.3400` | `64.06%` | `30 / 30` | `{26, 2, 2}` | `0.223 / 0.000 / 0.0` |
| `abl_beta_0.0` | `0.7267 ± 0.0599` | `0.3050` | `-0.3050` | `67.95%` | `30 / 30` | `{22, 4, 4}` | `0.364 / 0.000 / 0.0` |
| `abl_beta_0.8` | `0.7267 ± 0.0599` | `0.3050` | `-0.3050` | `67.95%` | `30 / 30` | `{20, 5, 5}` | `0.153 / 0.000 / 0.0` |
| `abl_task_age_on` | `0.7250 ± 0.0421` | `0.3025` | `-0.3025` | `68.48%` | **`25 / 30`** | `{16, 6, 3}` | `0.361 / 0.271 / 0.0` |
| `abl_min_quota_0` | `0.7167 ± 0.0377` | `0.3125` | `-0.3125` | `67.44%` | `30 / 30` | `{20, 5, 5}` | `0.137 / 0.000 / 0.0` |
| `abl_update_freq_2` | `0.6783 ± 0.0488` | `0.3650` | `-0.3650` | `61.19%` | **`25 / 30`** | `{het_t0: 20, het_t2: 5}` | `0.183 / 0.000 / 0.0` |

## Key Empirical Findings
1. **Eviction Irreversibility Demonstrated Directly (`54/60`, `25/30`):** In `abl_budget_60` and `abl_task_age_on`, once earlier rebalancing shrunk a task below its later expanded target quota, strict no-hidden-pool enforcement prevented recovering discarded examples — leaving `6` and `5` buffer slots unused, respectively!
2. **Over-Concentration Penalty (`abl_sens_2.0`):** Raising risk sensitivity `γ=1.0 → 2.0` pushed seed-42 quotas to `{26, 2, 2}`, starving Tasks 1–2 and dropping `A_2` from `0.7267` to `0.6983` (while increasing forgetting `0.3050 → 0.3400`).
3. **Update Frequency Bug/Trade-off (`abl_update_freq_2`):** Skipping the quota update on Task 1 left `0` slots allocated for `het_t1` (`{het_t0: 20, het_t2: 5}`), sharply degrading performance (`0.6783`, `F_2=0.3650`).
4. **Budget Scaling Works as Expected:** Increasing total budget `15 → 30 → 60` improved forgetting monotonically (`0.3450 → 0.3050 → 0.2700`) and retention (`64.04% → 67.95% → 71.94%`).
5. **Smoothing (`β=0.0` vs `0.5` vs `0.8`) Had Little Effect at `T=3`:** Only 2 transition updates occur per task in a 3-task run, so EMA smoothing requires longer sequences (`T ≥ 5`) to meaningfully differentiate short-term spikes from chronic forgetting.
