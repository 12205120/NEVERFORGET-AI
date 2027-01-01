# Phase 4.1 — Fairness, Data Leakage & Reproducibility Audit

**Audit Date:** 2026-12-30

---

## 1. Fairness Checklist Across Compared Algorithms

| Control Dimension | Status | Evidence & Caveats |
|---|---|---|
| **Identical datasets & splits** | **Verified (within scripts)** | `run_phase39_validation.py` precomputes `splits_by_seed[s]` and passes identical `(train, val, test)` tuples to all 6 strategies. Dataset SHA-256 checksums checked by `comparison_validator.py`. |
| **Identical task sequences & ordering** | **Verified** | Study A/B/D use fixed `["het_t0", "het_t1", "het_t2"]`; Study C evaluates 4 deterministic permutations separately from random seeds. |
| **Identical model architecture & init** | **Verified (with minor mismatch)** | Validation scripts share exact cloned `state_dict` (`SHARED_INITIAL_STATE_SNAPSHOT`) per seed. Note: `sequential_runner.py` L292 uses `SCRATCH_SEEDED` with empty `{}` (same seed → same init, though different policy label). |
| **Identical optimizer & training budget** | **Verified** | All 5 algorithms share `fresh_optimizer_per_task` (`Adam`, same `lr`, `epochs_per_task`, `batch_size`, `replay_ratio`). |
| **Effective replay batch parity** | **Caveat** | `ReplayBuffer.sample_batch()` draws `min(req_replay, len(buffer))` without replacement (`replay_buffer.py` L205). When RAAMA loses `4–13%` capacity to irreversible eviction, its replay batches shrink slightly relative to Uniform/Reservoir on small budgets (`B=12, 24, 30`). |
| **Memory-budget accounting** | **Partial (minor bug)** | Replay buffer bytes (`2,640 B` at `B=30`) are separated honestly from EWC Fisher/anchor bytes (`17,328 B`) and LwF teacher bytes (`2,888 B`). **Bug:** `comparison_validator.py` L96–L108 falsely prints `"Zero auxiliary memory or regularization state."` for RAAMA. |
| **Hyperparameter selection fairness** | **Incomplete (Major gap)** | **No validation-set hyperparameter tuning** was performed per baseline in Phase 3.9 (`ewc_lambda=100`, `T=2.0`, `alpha=0.5`, `risk_sensitivity=1.0`, `beta=0.5`, `lr=0.015` were fixed hand-picked values). A paper cannot claim baseline dominance or equivalence without tuned baseline budgets selected strictly on validation splits. |
| **Ablation fairness (`no_rebalancing`, `update_freq_2`)** | **Invalidated (Bug)** | Due to `raama.py` L401–L421, Task 0 took all `B=30` slots; skipping Task 1 gave Tasks 1–2 `0` slots. Those two ablations are **confounded** and must be re-run after fixing quota initialization. |

---

## 2. Data Leakage Audit

| Potential Leakage Vector | Status | Inspection Result |
|---|---|---|
| **Preprocessing fit on val/test** | **Clean** | `FittedPreprocessor` in `adapters.py` (L24–L105) fits means, stds, and category vocabs strictly on training rows and calls `transform()` unchanged on val/test. |
| **Test labels exposed during training** | **Clean** | `TaskSplitBundle.get_test_features()` withholds test labels; `get_test_split_for_evaluation()` is called only inside the read-only evaluation loop (`sequential_runner.py` L588). |
| **EWC Fisher on val/test** | **Clean** | `estimate_empirical_fisher()` receives `train_data` only (`ewc.py` L469). |
| **RAAMA risk probing on test** | **Clean** | `_measure_retained_probes()` reads `replay_buffer.get_task_slice(tid)` only (`raama.py` L199), never val or test splits. |
| **RAAMA probe-to-replay coupling** | **Bias (not test leakage)** | Retained probes are the exact same examples replayed during `train_on_task()`, biasing degradation proxies downward due to training-sample memorization. |
| **Causal risk validation leakage** | **Clean** | `run_phase39_validation.py` L142–L169 records `risk_at_stage1` strictly at the end of stage 1 (before Task 2) and pairs it against `max(0, R[1, j] - R[2, j])` observed at stage 2. |
| **Task-order correlation** | **Clean** | Study C permutations are reported descriptively and never pooled with independent seeds in paired hypothesis tests. |

---

## 3. Reproducibility Audit

| Capability | Status | Finding |
|---|---|---|
| **Deterministic RNG seeding** | **Verified (single run)** | `random_state.py` seeds Python, NumPy, PyTorch CPU, and CUDA (when available), enables `use_deterministic_algorithms(True, warn_only=True)`, and honestly sets `bitwise_reproducibility_guaranteed=False`. |
| **Mid-run checkpoint resume** | **Partial (broken RNG resume)** | `ReplayBuffer.load_serializable_dict()` and `RAAMA.load_state()` fail to restore `_rng` / `_policy_rng` states (plus `_replay_ratio`, `_replay_batch_size`, `_class_labels` in RAAMA). |
| **Exact reproduction from stored artifacts** | **Partial / Blocked** | `run_phase39_validation.py` did not persist `.pt` checkpoints, exact package freeze (`pip freeze`), or `phase39_report.json` inside the repository. The script itself is deterministic on the same CPU Python/PyTorch stack, so Phase 3.9 **can** be re-executed, **but** no archived bundle (code commit hash + env lockfile + raw run outputs) exists inside the repo. |
| **Version control** | **Missing** | **No Git repository** is initialized in `c:\Dell\NeverForget Ai` (no commit SHAs to pin experiments to exact source revisions). |
| **Statistical reproducibility** | **Adequate mechanics, low `n`** | `scipy.stats` paired `t`, Wilcoxon, Cohen's `d_z`, Shapiro–Wilk, and Holm–Bonferroni (`m=15`) are mathematically sound. However, Study A (`n=8`) is `exploratory` and Studies B/C/D (`n=5`) are descriptive-only; no formal power calculation exists. |
