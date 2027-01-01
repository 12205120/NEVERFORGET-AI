# Table 1: Algorithm Comparison (Study A, B=30, n=8 Exploratory)

*Controlled 6-way comparison on synthetic_domain_il_heterogeneous_3task (CPU-only torch 2.16.0+cpu, n=8 paired seeds). Higher A2/Ret. Best is better; lower F2/Extra B/Wall (s) is better.*

| Method | n | A2 Mean | A2 SD | A2 Median | 95% CI | F2 Mean | BWT2 Mean | Ret. Best | Avg Fill | Extra B | Wall (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| naive_finetuning | 8 | 0.5583 | 0.0330 | 0.5625 | [0.5307, 0.5860] | 0.6031 | -0.6031 | 0.3674 | 0.00 | 0 | 0.4512 |
| er_uniform_30 | 8 | 0.7052 | 0.0458 | 0.7000 | [0.6669, 0.7435] | 0.3297 | -0.3297 | 0.6518 | 30.00 | 2640 | 0.4043 |
| er_reservoir_30 | 8 | 0.7052 | 0.0411 | 0.7125 | [0.6709, 0.7395] | 0.3297 | -0.3297 | 0.6515 | 30.00 | 2640 | 0.4818 |
| ewc_sep_100 | 8 | 0.5740 | 0.0561 | 0.5917 | [0.5271, 0.6208] | 0.5703 | -0.5703 | 0.4026 | 0.00 | 17328 | 0.6081 |
| lwf_T2_a0.5 | 8 | 0.6625 | 0.0622 | 0.6708 | [0.6105, 0.7145] | 0.3375 | -0.3375 | 0.6485 | 0.00 | 2888 | 0.4760 |
| raama_risk_30 | 8 | 0.6833 | 0.0882 | 0.7042 | [0.6096, 0.7571] | 0.3609 | -0.3609 | 0.6161 | 27.88 | 2640 | 0.3851 |
