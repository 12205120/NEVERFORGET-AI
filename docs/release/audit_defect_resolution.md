# Audit Defect Resolution Report (`C1`–`C4`)

**Phase:** 5.6 (2026-12-30)  
**Test Evidence:** `backend/tests/test_phase56_audit_fixes.py` (`7/7` passed in `2.19s`) + full backend/research suite (`76/76` existing tests passed; `1` PostgreSQL test skipped due to absent local PG).

---

## `C1` — Task 0 Consumes 100% of Budget $B$, Starving Tasks 1+ on Skipped Updates
- **Severity:** High (scientific/ablation validity)
- **Affected component:** `backend/app/research/algorithms/raama.py` (`after_task_complete`)
- **Root cause:** On Task 0 (`len(completed_task_ids) == 1`), `compute_quotas` legitimately assigns all $B$ slots to Task 0. On subsequent tasks when `should_update` is `False` (under `enable_dynamic_rebalancing=False` or odd indices of `update_frequency=2`), `new_quota = max(0, B - len(buffer))` evaluated to `0`, starving Tasks 1+ completely.
- **Fix applied:** Added an explicit deterministic **starvation guard**: when `not should_update`, `free_slots == 0`, and `min_quota_per_task > 0`, reserve `min(min_quota_per_task, B // len(completed_task_ids))` slots for the incoming task by deterministically shrinking the currently largest-quota task(s) via `rebalance_to_quotas(..., reason="starvation_guard_reserved_min_quota")`.
- **Regression tests:** `test_c1_raama_no_rebalancing_prevents_task1_starvation`, `test_c1_raama_update_freq_2_prevents_odd_task_starvation` — **PASS**.
- **Status:** **Resolved in code** *(note: historical Phase 3.9 JSON reports remain untouched; re-run validation ablations if publishing updated empirical tables).*

---

## `C2` — Misleading RAAMA Metadata & Omitted `epsilon` Hyperparameter
- **Severity:** Medium (reporting & provenance accuracy)
- **Affected components:** `backend/app/research/evaluation/comparison_validator.py`, `backend/app/research/evaluation/sequential_runner.py`
- **Root cause:**
  1. `comparison_validator.py` fell through to `"Zero auxiliary memory or regularization state."` for `risk_aware_adaptive_memory`.
  2. `sequential_runner.py` omitted `"epsilon"` when forwarding RAAMA ablation config.
  3. `sequential_runner.py` result `"note"` fell through to Naive Fine-tuning wording for RAAMA runs.
- **Fix applied:** Added explicit RAAMA overhead disclosure in `comparison_validator.py`, added `"epsilon"` to the forwarded tuple in `sequential_runner.py`, and added an explicit RAAMA result summary `"note"` (`policy`, `B`, `fresh_optimizer_per_task`).
- **Regression tests:** `test_c2_comparison_validator_labels_raama_overhead_accurately`, `test_c2_sequential_runner_forwards_epsilon_and_raama_note` — **PASS**.
- **Status:** **Resolved in code.**

---

## `C3` — Incomplete Mid-Run Checkpoint Resume (`_rng`, `_policy_rng`, Replay Config)
- **Severity:** High (reproducibility)
- **Affected components:** `backend/app/research/memory/replay_buffer.py`, `backend/app/research/algorithms/raama.py`
- **Root cause:** `ReplayBuffer.to_serializable_dict()` omitted `self._rng` state, and `RiskAwareAdaptiveMemoryAlgorithm.save_state()` omitted `self._policy_rng`, `self._replay_ratio`, and `self._replay_batch_size`, causing mid-run resume to diverge from uninterrupted seeded execution.
- **Fix applied:**
  1. Persisted and restored `self._rng.bit_generator.state` (`rng_state`) in `ReplayBuffer` (backward-compatible if absent in older checkpoints).
  2. Persisted and restored `policy_rng_state`, `replay_ratio`, and `replay_batch_size` inside `raama_state` (backward-compatible via `.get()` / key checks).
  3. Confirmed `weights_only=True` checkpoint compatibility passes in existing `test_raama.py`.
- **Regression tests:** `test_c3_replay_buffer_rng_roundtrip_is_deterministic`, `test_c3_raama_checkpoint_restores_policy_rng_and_replay_config` — **PASS**.
- **Status:** **Resolved in code** *(note: end-to-end multi-task mid-run PyTorch optimizer state is intentionally fresh per task by protocol).*

---

## `C4` — Regression Runs Serialize `None` Values into `ResearchEvaluation.evaluation_matrix`
- **Severity:** Medium (data completeness)
- **Affected component:** `backend/app/research/evaluation/sequential_runner.py`
- **Root cause:** Line 754 always stored `eval_matrix.values` (accuracy matrix), which holds `None` entries for regression runs instead of `norm_score_matrix.values`.
- **Fix applied:** Persist `norm_score_matrix.values` when `task_type == "regression"`, preserving `eval_matrix.values` for classification.
- **Regression test:** `test_c4_sequential_runner_persists_regression_norm_score_matrix` — **PASS**.
- **Status:** **Resolved in code** *(note: live PostgreSQL verification of `JSONB` persistence remains pending local PG installation).*
