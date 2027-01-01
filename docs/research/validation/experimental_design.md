# Phase 3.9 — Experimental Design & Fairness Protocol

**Suite ID:** `phase39_validation_v1`  
**Script:** `scratch/run_phase39_validation.py`  
**Engine:** `backend/app/research/evaluation/validation_suite.py` (`phase = "3.9"`, `engine_version = "0.8.0"`)

---

## 1. Hypotheses

- **H1 (Directional Research Hypothesis):** Risk-aware dynamic replay quota allocation improves final average performance and reduces forgetting compared with static Uniform Replay at fixed replay budget `B`.
- **H0 (Null Hypothesis):** No reproducible advantage over Uniform Replay.

*Status:* **H0 is not rejected.** No claim of superiority or novelty is made.

---

## 2. Benchmark & Dataset Provenance

| Property | Value |
|---|---|
| `benchmark_id` | `synthetic_domain_il_heterogeneous_3task` |
| `scenario` | `domain_incremental` |
| `task_type` | `classification` (binary shared head: `["d0", "d1"]`) |
| `input_dim` / `output_dim` | `4` / `2` |
| `task_names` | `["het_t0", "het_t1", "het_t2"]` |
| `data_source` | `synthetic_deterministic_numpy` |
| `external_downloads` | `false` |
| Interference design | Task 0 experiences strong reversal under Task 2 while Task 1 stays moderately aligned |

---

## 3. Fairness & Reproducibility Controls

All compared algorithms shared identical:
- **Model architecture:** `simple_mlp` (`hidden_dims=[32, 16]`)
- **Initialization policy:** `shared_initial_state_snapshot` (exact cloned `state_dict` per seed)
- **Optimizer transition policy:** `fresh_optimizer_per_task` (`adam`, `lr=0.015`)
- **Training budget:** `epochs_per_task=10`, `batch_size=16`
- **Splits:** Precomputed per-seed deterministic train/val/test splits; evaluation strictly read-only on held-out test split
- **Replay ratio (replay methods):** `replay_ratio=0.5`
- **Determinism:** `configure_random_seed(seed, deterministic=True)`
- **Hardware & Runtime:** CPU-only `torch 2.16.0+cpu`, `cuda_available: false` (NVIDIA GPU driver presence is **not** counted as CUDA execution)
- **Hidden-pool prohibition:** Strict `no-hidden-pool` memory budget enforcement; evicted examples cannot be recovered
- **Causal integrity:** Risk estimates at stage `s=1` use only information available `≤ stage 1`; compared strictly prospectively against forgetting observed at `s+1=2`

---

## 4. Full Matrix Safety Guard

Previewing the full Cartesian matrix (`5 algorithms × 3 replay budgets × 4 task orders × 8 seeds = 288 runs`) via `preview_experiment_matrix(ExperimentMatrixSpec(...))` triggered the automated safety guard:
- `total_runs`: `288`
- `max_auto_runs`: `200`
- `exceeds_safety_limit`: `true`

Accordingly, Phase 3.9 executed a decomposed, focused validation suite (`0` failed/incomplete runs):

| Study | Purpose | Configs | Seeds | Total Runs |
|---|---|---:|---:|---:|
| **Study A** | 6-way controlled baselines (`B=30`) | 6 | 8 (`42–49`) | 48 |
| **Study B** | Memory budget sweep (`B ∈ {12, 24, 48, 72}`) | 3 × 4 = 12 | 5 (`42–46`) | 60 |
| **Study C** | Task-order robustness (4 unique permutations, `B=30`) | 2 × 4 = 8 | 5 (`42–46`) | 40 |
| **Study D** | Single-factor RAAMA ablations (`B=30`) | 12 | 5 (`42–46`) | 60 |
| **Study E** | Strictly causal prospective risk validation (`stage 1 -> 2`) | Extracted from Study A RAAMA runs | 8 (`42–49`) | 16 obs |
| **Study F** | `tracemalloc` peak heap (seed 42) + failure analysis | Extracted from Study A | 8 (`42–49`) | — |
| **Total executed** | | | | **208 runs** |

---

## 5. Compared Algorithms & Hyperparameters

| Label | `algorithm_id` | Memory Type | Key Hyperparameters |
|---|---|---|---|
| `naive_finetuning` | `naive_finetuning` | None (`0 B`) | Shared weights, fresh Adam per task |
| `er_uniform_30` | `experience_replay` | Replay buffer (`B=30`, `2,640 B`) | `selection_strategy="random_per_task"`, `replay_ratio=0.5` |
| `er_reservoir_30` | `experience_replay` | Replay buffer (`B=30`, `2,640 B`) | `selection_strategy="reservoir_sampling"`, `replay_ratio=0.5` |
| `ewc_sep_100` | `ewc` | Fisher + anchor snapshots (`17,328 B`) | `ewc_strategy="separate"`, `ewc_lambda=100.0` |
| `lwf_T2_a0.5` | `learning_without_forgetting` | Frozen teacher snapshot (`2,888 B`) | `temperature=2.0`, `distill_weight=0.5` |
| `raama_risk_30` | `risk_aware_adaptive_memory` | Adaptive replay buffer (`B=30`, cap `2,640 B`) | `policy_type="risk_aware"`, `risk_sensitivity=1.0`, `risk_smoothing_beta=0.5`, `min_quota_per_task=2`, `replay_ratio=0.5` |

*Note:* Non-replay parameter/teacher state bytes (`ewc`: `17,328 B`; `lwf`: `2,888 B`) are reported separately from replay buffer bytes (`2,640 B`) rather than conflating distinct memory mechanisms.

---

## 6. Statistical Analysis Rules

- **Evidence tier:** Study A (`n=8`) is classified as **`exploratory`** (`6 ≤ n < 10`); p-values are descriptive indicators only.
- **Paired comparisons:** Exact seed pairing (`42–49`) across all `C(6, 2) = 15` baseline pairs using paired `t`-test, Wilcoxon signed-rank test, 95% `t`-interval, Cohen's `d_z`, Shapiro–Wilk normality check, and **Holm–Bonferroni** family-wise error correction (`m=15`, `α=0.05`).
- **Order separation:** Deterministic task-order permutations (`original`, `reversed`, `perm_2`, `perm_3`) are correlated configurations and are **never** pooled with random seeds for hypothesis tests.
