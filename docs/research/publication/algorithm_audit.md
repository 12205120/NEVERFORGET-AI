# Phase 4.1 — Continual Learning Algorithm Audit

**Audit Date:** 2026-12-30  
**Scope:** Line-by-line code, math, fairness, checkpoint, and test verification of all 5 registered backend algorithms (6 compared strategies counting both ER buffer modes).

---

## 1. Summary Verification Matrix

| Algorithm | Registry ID | Real Implementation? | Math Verified? | Eval Isolation? | Checkpoint Complete? | Test Quality | Verdict |
|---|---|---|---|---|---|---|---|
| **Naive Fine-tuning** | `naive_finetuning` | Yes ([naive_finetuning.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/naive_finetuning.py)) | Yes | Yes (`eval()` + `inference_mode()`) | Yes (`state_dict`, no optimizer per policy) | Unit + E2E API | **Verified** |
| **Experience Replay (Balanced Per-Task)** | `experience_replay` (`random_per_task`) | Yes ([experience_replay.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/experience_replay.py), [replay_buffer.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/replay_buffer.py)) | Yes | Yes | **Partial** (`_rng` not restored) | Unit + E2E API | **Verified (resume caveat)** |
| **Reservoir Sampling** | `experience_replay` (`reservoir_sampling`) | Yes (`replay_buffer.py` Algorithm R) | Yes | Yes | **Partial** (`_rng` not restored) | Unit (strict cap + determinism) + E2E API | **Verified (resume caveat)** |
| **Elastic Weight Consolidation** | `ewc` (`separate` & `online`) | Yes ([ewc.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/ewc.py)) | **Partial** (empirical Fisher only, classification only) | Yes (`eval()` restored in `finally`) | Yes (name + shape validated) | Strong (manual Fisher equality, autograd detach, `O(T)` vs `O(1)`, E2E API) | **Verified (empirical Fisher caveat)** |
| **Learning without Forgetting** | `learning_without_forgetting` | Yes ([lwf.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/lwf.py)) | **Partial** (shared-head KL only; rejects Class-IL/multi-head) | Yes | Yes (teacher & student validated) | Strong (KL math, teacher freeze, rejection guards, E2E API) | **Verified (shared-head scope only)** |
| **RAAMA (Experimental)** | `risk_aware_adaptive_memory` | Yes ([raama.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/raama.py), [adaptive_allocation.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/adaptive_allocation.py)) | **Partial** (risk proxy & bounds correct; ablation gate bug; irreversible eviction) | Yes (read-only probes, never uses test split) | **Partial** (`_policy_rng`, `_rng`, `_replay_ratio`, `_replay_batch_size`, `_class_labels` not restored) | Unit (hand-calc quotas, eviction irreversibility, probe invariance) + E2E API | **Partial (bugs + empirical limits)** |

---

## 2. Algorithm-by-Algorithm Deep Audit

### A. Naive Fine-tuning (`naive_finetuning`, `v1.0.0`)
- **Real vs placeholder:** Genuine PyTorch sequential training loop; initializes model once (`init_count == 1`), preserves weights across tasks, builds fresh optimizer per task (`fresh_optimizer_per_task`).
- **Memory & constraints:** Zero historical examples, `estimated_bytes = 0`.
- **Edge cases / minor debt:** Supports both classification and regression cleanly. Line 246 stores unused `self._last_optimizer_state`.
- **Tests:** `test_naive_finetuning.py` verifies single initialization, read-only evaluation, determinism, Class-IL forgetting, and regression execution.

### B. Experience Replay & Reservoir Sampling (`experience_replay`, `v1.0.0`)
- **Real vs placeholder:** Genuine bounded `ReplayBuffer` implementing both Vitter's Algorithm R (`reservoir_sampling`) and balanced per-task quota (`random_per_task`).
- **Training parity:** Uses identical `fresh_optimizer_per_task` policy and PyTorch losses/models as Naive Fine-tuning.
- **Batching subtlety ([replay_buffer.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/replay_buffer.py#L205)):** `sample_batch` draws `min(batch_size, len(buffer))` **without replacement**. When buffer occupancy is below `req_replay` (tiny budgets or RAAMA eviction under-fill), the effective replay batch shrinks silently, altering gradient variance and compute slightly across conditions.
- **Checkpoint gap ([replay_buffer.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/replay_buffer.py#L398-L427)):** `to_serializable_dict()` saves `seed` and tensor contents but **not** NumPy's `self._rng.bit_generator.state`, and `load_serializable_dict()` does not re-seed `_rng`.
- **Regression logging gap:** Lines 255–260 omit `train_r2` (unlike `raama.py` line 330).

### C. Elastic Weight Consolidation (`ewc`, `v1.0.0`)
- **Math checked:** Per-example diagonal **empirical** Fisher `F_i = (1/N) * sum (d log p(y_n | x_n, theta) / d theta_i)^2` using `CrossEntropyLoss(reduction="sum")`, `zero_grad(set_to_none=True)`, and `model.eval()` restored inside `finally`. Quadratic penalty `0.5 * lambda * sum F_i * (theta_i - theta_i^*)^2` with detached anchors verified in `test_ewc.py`.
- **Critical scientific distinction:** Empirical Fisher uses **true training labels** `y_n`, NOT model-sampled labels `y_hat ~ p_theta` (true Fisher). As shown in Phase 3.5 Suite 1 and noted by Kunstner et al. (2019), empirical Fisher collapses to near-zero on saturated classifiers (`fisher_mean_t0 ≈ 0.0`), reducing EWC to Naive Fine-tuning.
- **Variants:**
  - `separate`: `O(T · |θ|)` memory — stores separate `(fisher, anchor)` snapshots per task.
  - `online`: `O(|θ|)` memory — `F_online = decay * F_old + F_new`, overwrites `anchor` with latest task parameters (Schwarz et al., 2018 convention; note `F_online` magnitude is unnormalized across tasks).
- **Scope restrictions:** Classification only (explicitly rejects regression with `EWCError` / HTTP 400). No multi-head Task-IL routing.

### D. Learning without Forgetting (`learning_without_forgetting`, `v1.0.0`)
- **Math checked:** `L_KD = T^2 * F.kl_div(log_softmax(z_s / T), softmax(z_t.detach() / T), reduction="batchmean")`, `L_total = L_current + alpha * L_KD`. Verified numerically in `test_lwf.py` (`abs=1e-6`).
- **Teacher isolation:** `_build_frozen_teacher()` clones weights to CPU, moves to device, sets `eval()`, disables `requires_grad_(False)`. `_validate_teacher_compatibility()` checks `output_dim`, `class_labels`, and frozen invariant before every task.
- **Critical scientific distinction:** Unlike canonical **LwF (Li & Hoiem, 2017)** (multi-head Task-IL with warm-up step on new task head), this is a **shared-head KL distillation** baseline strictly for `domain_incremental` (and identical-label `task_incremental`). Disjoint `class_incremental` and `regression` are explicitly rejected.
- **Multi-task drift:** For `T ≥ 3`, retains only the **immediately previous** task's teacher (recursive distillation chaining).

### E. Risk-Aware Adaptive Memory Allocation (`risk_aware_adaptive_memory`, `v1.0.0`, Experimental)

Audited item-by-item per Phase 4.1 checklist:
1. **Forgetting-risk estimator ([adaptive_allocation.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/adaptive_allocation.py#L100-L214)):** Computes `d_t = max(0, p_before - p_after)` (higher-is-better) on retained buffer slice `replay_buffer.get_task_slice(tid)` before/after each task, EMA-smoothed (`r_t <- beta * r_prev + (1 - beta) * d_t`; first observation unattenuated), optional age bonus `task_age_weight * log1p(age)`. **Weakness:** Probe samples are literally **replayed training examples**, causing replay-overfitting bias and probe-set drift when evicted across stages.
2. **Risk update schedule ([raama.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/raama.py#L401-L421)):** **CONFIRMED BUG.** Task 0 allocates 100% of `B` (`len(_completed_task_ids) == 1`). When `enable_dynamic_rebalancing=False` or `update_frequency=2` skips Task 1, `new_quota = max(0, B - len(buffer)) = 0`, starving Tasks 1–2 entirely instead of holding equal/static quotas.
3. **Allocation policy & constraints ([adaptive_allocation.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/adaptive_allocation.py#L216-L380)):** `w_t = (r_t + epsilon)^risk_sensitivity`. Deterministic bounded integer largest-remainder rounding with lexicographic tie-breaking. Guarantees `sum(b_t) <= B`, `min_quota <= b_t <= max_quota` (with deterministic fallback when `n * min_quota > B`). Verified by hand-calculated tests in `test_raama.py`.
4. **Rebalancing & eviction irreversibility ([replay_buffer.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/replay_buffer.py#L227-L288)):** Enforces strict `no-hidden-pool` cap `len(buffer) <= B` via random subset eviction. **Structural consequence:** Evicted samples cannot be recovered if risk reverses later, causing `4.4–13.3%` average capacity loss across Phase 3.9 sweeps (worst seed `21/30`).
5. **Buffer provenance:** Stores `task_ids`, `dataset_ids`, `dataset_version_ids`, `insertion_order`, `total_inserted`, `total_evicted`, `last_rebalance_temp_bytes`, `allocation_history`.
6. **Future-information leakage prevention:** **Clean.** Probes run strictly before and after training on current task `t` using only retained historical buffer examples; final test splits are never passed to RAAMA during training/probing/rebalancing.
7. **Deterministic behavior:** Verified for single-process runs without checkpoint resume (`test_raama.py`), **broken on checkpoint resume** for `policy_type="random"` or stochastic buffer ops due to unserialized `_policy_rng` / `_rng`.
8. **Risk & allocation history:** Recorded in `risk_history` and `allocation_history`, persisted to `ResearchEvaluation.protocol_snapshot` and checkpoints (note `sequential_runner.py` L821–L833 erroneously labels `result_summary["note"]` as Naive Fine-tuning, and L338–L353 drops `epsilon`).
9. **Failure cases:** Triggered 3 automated failure modes in Phase 3.9 (`underperforms_uniform` 5/8 seeds, `eviction_irreversibility_under_utilization` 3/8 seeds, `high_seed_instability` `SD=0.0882`).
