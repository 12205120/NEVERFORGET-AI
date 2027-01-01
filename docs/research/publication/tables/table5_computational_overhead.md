# Table 5: Computational and Memory Overhead (Study F, CPU Only)

*Mean component durations across n=8 seeds; Peak Heap measured via tracemalloc on seed 42 (torch 2.16.0+cpu, cuda_available=false).*

| Method | Wall (s) | Train (s) | Eval (s) | Probe (s) | Rebal (s) | Extra Bytes | Peak Heap (B) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| naive_finetuning | 0.4512 | 0.4336 | 0.0042 | 0.0000 | 0.0000 | 0 | 179099 |
| er_uniform_30 | 0.4043 | 0.3928 | 0.0035 | 0.0000 | 0.0000 | 2640 | 190248 |
| er_reservoir_30 | 0.4818 | 0.4731 | 0.0044 | 0.0000 | 0.0000 | 2640 | 70492 |
| ewc_sep_100 | 0.6081 | 0.5982 | 0.0035 | 0.0000 | 0.0000 | 17328 | 202424 |
| lwf_T2_a0.5 | 0.4760 | 0.4648 | 0.0037 | 0.0000 | 0.0000 | 2888 | 203778 |
| raama_risk_30 | 0.3851 | 0.3743 | 0.0033 | 0.0036 | 0.0028 | 2640 | 207950 |
