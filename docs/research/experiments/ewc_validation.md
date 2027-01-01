# EWC Controlled CPU Validation (`ewc` vs `experience_replay` vs `naive_finetuning`)

## Environment
- **PyTorch:** `2.16.0+cpu` (`cuda_available: false`, CPU-safe wheel; GPU acceleration was NOT executed)
- **Python:** `3.14.2` / **NumPy:** `2.6.0`
- **Seeds:** `42, 43, 44` (3 seeds per configuration, deterministic mode enabled)
- **Fairness Controls:** Identical synthetic datasets, identical shared initial `state_dict` snapshot per seed, identical `fresh_optimizer_per_task` (`Adam`), identical train/val/test splits, Fisher estimated strictly on **training splits only**.

> All numbers below are **exact measured outputs** from controlled CPU scripts. No results were tuned, filtered, or fabricated to favor EWC.

---

## Suite 1 — Separable 2-Task Class-IL (Phase 3.4 Parity)
- **Setup:** `SimpleMLP (2→64→32→4)`, 4 disjoint Gaussian clusters (`σ=0.45`), `Adam lr=0.03`, `epochs=12`, `batch_size=16`, `replay_ratio=0.5`.

| Configuration | `A_1` (Mean ± SD) | `BWT_1` | `F_1` | `T0@T1` | `T1@T1` | Raw Samples | Extra State Bytes | Mean Time (s) | Fisher Time (s) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `naive_finetuning` | `0.5000 ± 0.0000` | `-1.0000` | `1.0000` | `0.0000` | `1.0000` | `0` | `0 B` | `0.4581` | `0.0000` |
| `er_reservoir_20` | `1.0000 ± 0.0000` | `0.0000` | `0.0000` | `1.0000` | `1.0000` | `20` | `1,600 B` | `0.4311` | `0.0000` |
| `ewc_sep_lam10` | `0.5000 ± 0.0000` | `-1.0000` | `1.0000` | `0.0000` | `1.0000` | `0` | `38,464 B` | `0.7202` | `0.1817` |
| `ewc_sep_lam100` | `0.5000 ± 0.0000` | `-1.0000` | `1.0000` | `0.0000` | `1.0000` | `0` | `38,464 B` | `0.6934` | `0.1788` |
| `ewc_sep_lam1000` | `0.5000 ± 0.0000` | `-1.0000` | `1.0000` | `0.0000` | `1.0000` | `0` | `38,464 B` | `0.6955` | `0.1784` |
| `ewc_online_lam100_d0.9` | `0.5000 ± 0.0000` | `-1.0000` | `1.0000` | `0.0000` | `1.0000` | `0` | `19,232 B` | `0.6974` | `0.1774` |
| `ewc_online_lam1000_d0.9` | `0.5000 ± 0.0000` | `-1.0000` | `1.0000` | `0.0000` | `1.0000` | `0` | `19,232 B` | `0.6901` | `0.1764` |

**Key Observation (Negative Result — Empirical Fisher Saturation):**
On well-separated data trained with `Adam lr=0.03`, Task 0 saturates to `p(y_n | x_n, θ) ≈ 1.0`. The empirical Fisher gradient `∇ log p(y_n | x_n, θ)` vanishes (`fisher_mean_t0 ≈ 0.0`, `final_ewc_penalty = 0.0`), causing EWC to reduce identically to Naive Fine-tuning regardless of `λ ∈ {10, 100, 1000}`. This is a well-documented limitation of **empirical** Fisher (using ground-truth labels) combined with disjoint Class-IL heads and saturated classifiers.

---

## Suite 2 — Non-Saturated Overlapping Class-IL (`R^4`)
- **Setup:** `SimpleMLP (4→32→16→4)`, noisy clusters (`σ=1.0`), `Adam lr=0.01`, `epochs=10`, `batch_size=16`, `replay_ratio=0.5`.
- **Empirical Fisher (Task 0):** `mean = 0.007621`, `max = 0.3482` (genuinely non-zero).

| Configuration | `A_1` (Mean ± SD) | `BWT_1` | `F_1` | `T0@T0` | `T0@T1` | `T1@T1` | Extra State Bytes | Final T1 Penalty | Mean Time (s) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `naive_finetuning` | `0.4167 ± 0.0680` | `-0.8917` | `0.8917` | `0.8917` | `0.0000` | `0.8333` | `0 B` | `—` | `0.2899` |
| `er_reservoir_20` | `0.7167 ± 0.0562` | `-0.2667` | `0.2667` | `0.8917` | `0.6250` | `0.8083` | `1,760 B` | `—` | `0.3730` |
| `ewc_sep_lam10` | `0.4125 ± 0.0468` | `-0.8917` | `0.8917` | `0.8917` | `0.0000` | `0.8250` | `12,096 B` | `0.1567` | `0.5775` |
| `ewc_sep_lam100` | `0.4125 ± 0.0408` | `-0.8917` | `0.8917` | `0.8917` | `0.0000` | `0.8250` | `12,096 B` | `0.2336` | `0.5900` |
| `ewc_sep_lam1000` | `0.4125 ± 0.0540` | `-0.8583` | `0.8583` | `0.8917` | `0.0333` | `0.7917` | `12,096 B` | `0.3270` | `0.6288` |
| `ewc_online_lam100_d0.9` | `0.4125 ± 0.0408` | `-0.8917` | `0.8917` | `0.8917` | `0.0000` | `0.8250` | `6,048 B` | `0.2336` | `0.6853` |

---

## Suite 3 — Shifted Binary Domain-IL (`R^4`)
- **Setup:** `SimpleMLP (4→32→16→2)`, shared binary labels with flipped dims 0–1 cue across tasks, `Adam lr=0.01`, `epochs=10`, `batch_size=16`, `replay_ratio=0.5`.
- **Empirical Fisher (Task 0):** `mean = 0.002545`, `max = 0.0533`.

| Configuration | `A_1` (Mean ± SD) | `BWT_1` | `F_1` | `T0@T0` | `T0@T1` | `T1@T1` | Extra State Bytes | Final T1 Penalty | Mean Time (s) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `naive_finetuning` | `0.6458 ± 0.0503` | `-0.6167` | `0.6167` | `0.9500` | `0.3333` | `0.9583` | `0 B` | `—` | `0.3325` |
| `er_reservoir_20` | `0.7833 ± 0.0503` | `-0.2667` | `0.2667` | `0.9500` | `0.6833` | `0.8833` | `1,760 B` | `—` | `0.3453` |
| `ewc_sep_lam10` | `0.6500 ± 0.0445` | `-0.6083` | `0.6083` | `0.9500` | `0.3417` | `0.9583` | `11,552 B` | `0.0694` | `0.5905` |
| `ewc_sep_lam100` | `0.6500 ± 0.0621` | `-0.6083` | `0.6083` | `0.9500` | `0.3417` | `0.9583` | `11,552 B` | `0.1353` | `0.6153` |
| `ewc_sep_lam1000` | `0.6333 ± 0.0624` | `-0.6333` | `0.6333` | `0.9500` | `0.3167` | `0.9500` | `11,552 B` | `0.2504` | `0.6196` |
| `ewc_online_lam100_d0.9` | `0.6500 ± 0.0621` | `-0.6083` | `0.6083` | `0.9500` | `0.3417` | `0.9583` | `5,776 B` | `0.1353` | `0.6295` |

## Honest Interpretation
1. **Implementation correctness is verified independently** via exact manual Fisher gradient equality, exact quadratic penalty + autograd gradient checks, detached anchor verification, and `O(T)` vs `O(1)` byte-accounting tests (`backend/tests/test_ewc.py`).
2. **Memory trade-off:** Online EWC uses exactly `50%` of Separate-task EWC's state bytes after 2 tasks (`19,232 B` vs `38,464 B` in Suite 1). However, for small tabular MLPs with low-dimensional vectors, storing parameter-sized Fisher + anchor tensors exceeds the byte footprint of storing 20 raw tabular examples (`1,600–1,760 B`).
3. **Performance trade-off:** Across all three tested synthetic suites, Experience Replay (`cap=20`) substantially outperformed EWC. In noisy Class-IL (`λ=1000`), EWC marginally reduced forgetting (`0.8917 → 0.8583`) at the expense of Task 1 plasticity (`0.8333 → 0.7917`); in shifted Domain-IL (`λ=10, 100`), EWC marginally improved `A_1` (`0.6458 → 0.6500`), while excessive regularization (`λ=1000`) degraded both tasks.
4. **Compute overhead:** Per-example Fisher estimation added `~0.16–0.24s` per run on CPU (`~2×` wall time vs Naive FT on these tiny datasets).
5. **Reproducibility note:** Suites were executed strictly on synthetic tabular datasets on CPU; these measurements do **not** generalize to high-dimensional vision/NLP benchmarks, Task-IL multi-head models, or true (model-sampled) Fisher variants.
