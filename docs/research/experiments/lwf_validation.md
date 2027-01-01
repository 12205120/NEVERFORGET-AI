# 4-Way Controlled CPU Validation (`naive_finetuning` vs `experience_replay` vs `ewc` vs `learning_without_forgetting`)

## Environment & Protocol
- **PyTorch:** `2.16.0+cpu` (`cuda_available: false`; CPU-safe wheel, GPU acceleration NOT executed)
- **Python:** `3.14.2` / **NumPy:** `2.6.0`
- **Benchmark Scenario:** Shared-output Binary **Domain-IL** (`R^4`, `SimpleMLP 4→32→16→2`, `2,888 B` parameter state) — chosen so **all four** algorithms operate under mathematically compatible shared class semantics (`["d0", "d1"]`).
  - Task 0: `mu0 = [-1.2, 0.0, -0.8, 0.0]`, `mu1 = [1.2, 0.0, 0.8, 0.0]`, `σ=1.0`, `n=200` (120/40/40 split).
  - Task 1: `mu0 = [1.2, -1.0, -0.8, 0.0]`, `mu1 = [-1.2, 1.0, 0.8, 0.0]`, `σ=1.0`, `n=200` (flips cues on dims 0–1 while dims 2–3 stay informative).
- **Fairness Controls:** Identical shared initial `state_dict` snapshot per seed, `seeds = [42, 43, 44]` (deterministic CPU), `fresh_optimizer_per_task` (`Adam lr=0.01`), `epochs_per_task=10`, `batch_size=16`, identical splits.
- **Method-specific settings:**
  - `er_reservoir_20`: `memory_capacity=20`, `reservoir_sampling`, `replay_ratio=0.5`.
  - `ewc_sep_lam100` / `ewc_online_lam100_d0.9`: diagonal empirical Fisher from train data only, `λ=100.0`, `online_decay=0.9`.
  - `lwf_*`: frozen teacher snapshot, current-task inputs only, zero stored examples, sweeping `T ∈ {2, 4}` and `α ∈ {0.5, 1.0, 2.0}`.

> All values below are **exact measured outputs** from controlled CPU runs.

## Measured Results (3-Seed Mean)

| Configuration | `A_1` (Mean ± SD) | `BWT_1` | `F_1` | `T0@T0` | `T0@T1` | `T1@T1` | Raw Samples | Extra State Bytes | Mean Time (s) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `naive_finetuning` | `0.6458 ± 0.0503` | `-0.6167` | `0.6167` | `0.9500` | `0.3333` | `0.9583` | `0` | `0 B` | `0.4076` |
| `er_reservoir_20` | `0.7833 ± 0.0503` | `-0.2667` | `0.2667` | `0.9500` | `0.6833` | `0.8833` | `20` | `1,760 B` | `0.4165` |
| `ewc_sep_lam100` | `0.6500 ± 0.0621` | `-0.6083` | `0.6083` | `0.9500` | `0.3417` | `0.9583` | `0` | `11,552 B` | `0.6554` |
| `ewc_online_lam100_d0.9` | `0.6500 ± 0.0621` | `-0.6083` | `0.6083` | `0.9500` | `0.3417` | `0.9583` | `0` | `5,776 B` | `0.6000` |
| `lwf_T2_a0.5` | `0.8458 ± 0.0412` | `-0.0917` | `0.0917` | `0.9500` | `0.8583` | `0.8333` | `0` | `2,888 B` | `0.4176` |
| `lwf_T2_a1.0` | `0.6958 ± 0.0482` | `-0.0250` | `0.0250` | `0.9500` | `0.9250` | `0.4667` | `0` | `2,888 B` | `0.4123` |
| `lwf_T2_a2.0` | `0.6667 ± 0.0598` | `0.0000` | `0.0000` | `0.9500` | `0.9500` | `0.3833` | `0` | `2,888 B` | `0.4200` |
| `lwf_T4_a1.0` | `0.6917 ± 0.0695` | `0.0000` | `0.0000` | `0.9500` | `0.9500` | `0.4333` | `0` | `2,888 B` | `0.4407` |

### LwF Final Task-1 Loss Decomposition (3-Seed Mean)

| Configuration | Supervised Loss (`L_current`) | Distillation Loss (`L_KD = T²·KL`) | Total Loss (`L_current + α·L_KD`) |
| :--- | :---: | :---: | :---: |
| `lwf_T2_a0.5` | `0.5073` | `1.3431` | `1.1788` |
| `lwf_T2_a1.0` | `0.8336` | `0.8615` | `1.6951` |
| `lwf_T2_a2.0` | `1.3595` | `0.4722` | `2.3038` |
| `lwf_T4_a1.0` | `1.3993` | `1.1360` | `2.5353` |

## Key Observations & Limitations
1. **Stability–Plasticity Trade-off in LwF:** Increasing `α` from `0.5 → 1.0 → 2.0` at `T=2` drives forgetting strictly down (`0.0917 → 0.0250 → 0.0000`), while Task 1 plasticity falls sharply (`0.8333 → 0.4667 → 0.3833`). Raising temperature `T=2 → 4` at `α=1.0` amplifies the `T²`-scaled distillation gradient (`L_KD: 0.8615 → 1.1360`), similarly over-constraining Task 1.
2. **Memory & Storage Footprint:** LwF retains **0 raw training examples** and stores one constant `O(|θ|)` frozen teacher snapshot (`2,888 B` — exact 1× model size, half of Online EWC's `5,776 B` and one-quarter of 2-task Separate EWC's `11,552 B`). In contrast, `er_reservoir_20` stores `1,760 B` of raw tabular vectors (`20` samples).
3. **Runtime:** LwF matches Naive FT (`0.412–0.441s` vs `0.408s`), substantially faster than EWC's per-example empirical Fisher pass (`0.600–0.655s`).
4. **No Universal Winner Claim:** While `lwf_T2_a0.5` achieved the highest `A_1` (`0.8458`) on this specific 2-task shared-head synthetic Domain-IL setup, poorly tuned `α ≥ 1.0` trailed `er_reservoir_20` (`0.7833`). Because distillation operates strictly on current-task inputs, results do **not** generalize to disjoint Class-IL (explicitly rejected in Phase 3.6) or tasks with non-overlapping feature support.
