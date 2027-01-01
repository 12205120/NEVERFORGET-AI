# Experience Replay vs. Naive Fine-tuning Validation (Phase 3.4)

> **Provenance:** Measured directly on CPU (`torch 2.16.0+cpu`) across **3 deterministic seeds (`42`, `43`, `44`)** using **identical initial model state snapshots**, identical synthetic Class-IL datasets, identical `fresh_optimizer_per_task` policy (`Adam`, `lr=0.03`), and identical held-out evaluation splits. This is a controlled pipeline verification on linearly separable synthetic clusters — **not** a large-scale benchmark or claim that ER universally outperforms baselines.

## Shared Configuration
- **Scenario / Protocol:** `class_incremental` (`standard_class_il_v1`)
- **Tasks:** Task 0 (`c0, c1`: centers `(-2,-2)` / `(2,-2)`), Task 1 (`c2, c3`: centers `(-2,2)` / `(2,2)`), `std=0.45`, `40` train / `20` eval per class
- **Model:** `simple_mlp` (`input_dim=2`, `output_dim=4`, `hidden_dims=[64, 32]`, shared `state_dict` snapshot per seed)
- **Schedule:** `epochs_per_task=12`, `batch_size=16`, `replay_ratio=0.5`, `deterministic=True`, `device=cpu`
- **Memory Budgets:** `naive_finetuning` = `0` examples (`0 B`); `experience_replay` = `20` examples (`1,600 B` est.)

## Measured Results (3 Seeds)

| Seed | Method | $R_{0,0}$ | $R_{1,0}$ | $R_{1,1}$ | $A_1$ | $\mathrm{BWT}_1$ | $F_1$ | Stored | Est. Bytes | Time (s) |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | `naive_finetuning` | 1.0000 | 0.0000 | 1.0000 | 0.5000 | -1.0000 | 1.0000 | 0 | 0 | 0.1859 |
| 42 | `er_reservoir_20` | 1.0000 | 0.9750 | 1.0000 | 0.9875 | -0.0250 | 0.0250 | 20 | 1600 | 0.1102 |
| 42 | `er_per_task_20` | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 | 20 | 1600 | 0.1064 |
| 43 | `naive_finetuning` | 1.0000 | 0.0000 | 1.0000 | 0.5000 | -1.0000 | 1.0000 | 0 | 0 | 0.0995 |
| 43 | `er_reservoir_20` | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 | 20 | 1600 | 0.1080 |
| 43 | `er_per_task_20` | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 | 20 | 1600 | 0.1086 |
| 44 | `naive_finetuning` | 1.0000 | 0.0000 | 1.0000 | 0.5000 | -1.0000 | 1.0000 | 0 | 0 | 0.1042 |
| 44 | `er_reservoir_20` | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 | 20 | 1600 | 0.1108 |
| 44 | `er_per_task_20` | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 | 20 | 1600 | 0.1098 |

## Observations & Limitations
- Under this simple low-dimensional 2-task shift, storing 20 training examples (~12.5% of total 160 training examples) reduced average forgetting from `1.0000` (`naive_finetuning`) to `0.0083` (`er_reservoir_20` mean across 3 seeds; note seed `42` retained minor forgetting `F_1=0.0250`) and `0.0000` (`er_per_task_20`).
- **Caveat:** Real high-dimensional benchmarks (e.g., CIFAR-100, imbalanced streams, tight memory budgets) exhibit much stronger forgetting and trade-offs between stability, plasticity, and buffer selection bias. ER runtime adds replay batch concatenation/forward-pass overhead (small on this 2-layer CPU MLP; scales with replay ratio and model size).
