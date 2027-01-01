# Fair Comparison Protocol (Phase 3.7)

Implemented in [comparison_validator.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/evaluation/comparison_validator.py) and enforced prior to statistical ranking.

## Blocking Invariants (`strictly_comparable = False` if violated)
1. **Task sequence & version:** Identical `sequence_id` and `sequence_version`.
2. **Dataset provenance:** Identical sorted dataset SHA-256 checksums / versions.
3. **Continual-learning scenario:** Identical `domain_incremental` / `class_incremental` / `task_incremental`.
4. **Task type & metric compatibility:** Identical `task_type`, `metric_name`, and `metric_direction` (never mixes classification accuracy with regression RMSE).
5. **Model architecture:** Identical `model_id` / capacity.

## Tracked Warnings (Non-Blocking, Must Be Disclosed)
- `model_init_policy` differences (default: `shared_initial_state_snapshot`).
- `optimizer_policy` differences (default: `fresh_optimizer_per_task`).
- Training budget differences (`epochs_per_task`, `batch_size`, `learning_rate`).
- Unshared or partially overlapping `random_seed` sets (restricts paired statistical comparisons strictly to shared seeds).

## Transparent Overhead Disclosure
Method-specific auxiliary costs are **never** hidden or forced to look equal:
- **`naive_finetuning`**: `0` raw examples, `0 B` auxiliary state.
- **`experience_replay`**: strictly bounded replay buffer (`samples_stored` + `replay_memory_bytes`).
- **`ewc`**: `0` raw examples, `ewc_state_bytes` (diagonal Fisher + anchor tensors; `O(T·|θ|)` separate vs `O(|θ|)` online).
- **`learning_without_forgetting`**: `0` raw examples, `teacher_state_bytes` (1× frozen teacher snapshot, `O(|θ|)`).
