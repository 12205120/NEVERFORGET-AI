# Table 4: Single-Factor RAAMA Ablation Results (Study D, B=30, n=5)

*Rows update_freq_2 and no_rebalancing are flagged as confounded by Bug C1 (Task-0 monopolization in raama.py L401-L421).*

| Variant | n | A2 Mean | A2 SD | F2 Mean | Ret. Best | Avg Stored (/30) | Runtime (s) | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full_raama | 5 | 0.7267 | 0.0599 | 0.3050 | 0.6795 | 27.40 | 0.3013 | Valid |
| uniform_control | 5 | 0.7350 | 0.0149 | 0.3200 | 0.6687 | 30.00 | 0.2932 | Valid |
| no_risk_estimation | 5 | 0.7350 | 0.0149 | 0.3200 | 0.6687 | 30.00 | 0.3022 | Valid |
| beta_0.0_no_smooth | 5 | 0.7267 | 0.0599 | 0.3050 | 0.6795 | 28.40 | 0.3380 | Valid |
| beta_0.8_heavy_smooth | 5 | 0.7267 | 0.0599 | 0.3050 | 0.6795 | 26.60 | 0.2911 | Valid |
| task_age_enabled | 5 | 0.7250 | 0.0421 | 0.3025 | 0.6848 | 23.40 | 0.3239 | Valid |
| min_quota_0 | 5 | 0.7167 | 0.0377 | 0.3125 | 0.6744 | 24.00 | 0.2976 | Valid |
| min_quota_6 | 5 | 0.7117 | 0.0582 | 0.3250 | 0.6624 | 29.80 | 0.3023 | Valid |
| sensitivity_0.5 | 5 | 0.7217 | 0.0474 | 0.3250 | 0.6596 | 29.80 | 0.3222 | Valid |
| sensitivity_2.0 | 5 | 0.6983 | 0.0505 | 0.3400 | 0.6406 | 22.80 | 0.3577 | Valid |
| update_freq_2 | 5 | 0.6783 | 0.0488 | 0.3650 | 0.6119 | 24.20 | 0.2909 | CONFOUNDED (Bug C1) |
| no_rebalancing | 5 | 0.6783 | 0.0488 | 0.3650 | 0.6119 | 30.00 | 0.3123 | CONFOUNDED (Bug C1) |
