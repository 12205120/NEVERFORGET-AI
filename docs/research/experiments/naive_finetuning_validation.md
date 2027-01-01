# Naive Fine-tuning Controlled Validation Experiment (Phase 3.3)

> **Provenance:** Measured directly on CPU (`torch 2.16.0+cpu`) using `NaiveFineTuningAlgorithm` (`v1.0.0`) on synthetic 2D Gaussian clusters. This experiment validates the continual-learning pipeline and demonstrates empirical forgetting behavior under a controlled Class-IL shift — it is **not** a large-scale benchmark or novel research claim.

## Configuration
- **Algorithm:** `naive_finetuning` (`v1.0.0`, `fresh_optimizer_per_task`, `samples_stored = 0`)
- **Scenario / Protocol:** `class_incremental` (`standard_class_il_v1`)
- **Model:** `simple_mlp` (`input_dim=2`, `output_dim=4`, `hidden_dims=[64, 32]`, `parameter_state_bytes=9,616`)
- **Optimizer / Loss:** `Adam`, `lr=0.03`, `CrossEntropyLoss`
- **Training schedule:** `epochs_per_task=15`, `batch_size=16`, `device=cpu`, `random_seed=42`, `deterministic=True`
- **Datasets (synthetic, zero leakage):**
  - **Task 0 (`c0`, `c1`):** seed `101`, `40` train / `20` eval per class, Gaussian centers `(-2, -2)` and `(2, -2)`, `std=0.45`
  - **Task 1 (`c2`, `c3`):** seed `202`, `40` train / `20` eval per class, Gaussian centers `(-2, 2)` and `(2, 2)`, `std=0.45`

## Measured Results (Actual CPU Execution)

### Accuracy Matrix ($R_{i,j}$)
| Stage | Eval Task 0 (`c0, c1`) | Eval Task 1 (`c2, c3`) |
| --- | ---: | ---: |
| After Task 0 | **100.00%** (`loss=0.000000`) | `—` *(not evaluated)* |
| After Task 1 | **0.00%** (`loss=33.111469`) | **100.00%** (`loss=0.000000`) |

### Summary Metrics (Phase 3.1 Definitions)
- **After Stage 0:** $A_0 = 1.0000$, $\mathrm{BWT}_0 = \text{None}$, $F_0 = \text{None}$
- **After Stage 1:** $A_1 = 0.5000$, $\mathrm{BWT}_1 = -1.0000$, $F_1 = 1.0000$
- **Final Training Losses:** Task 0 = `0.000000`, Task 1 = `0.000176`
- **Model Init Count:** `1` (verified single initialization)

## Interpretation
On this disjoint Class-IL 4-class fixture, unconstrained updates on Task 1 shifted the shared output logits entirely away from classes `c0` and `c1`, illustrating textbook catastrophic forgetting (`R[0,0]=1.00 → R[1,0]=0.00`, `BWT_1=-1.00`, `F_1=1.00`). Note that forgetting magnitude depends empirically on task similarity, architecture, and hyperparameters and is not guaranteed to drop to 0% on arbitrary datasets.
