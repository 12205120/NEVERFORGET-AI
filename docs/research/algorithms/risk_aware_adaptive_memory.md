# Risk-Aware Adaptive Memory Allocation (`risk_aware_adaptive_memory` / RAAMA v1.0.0)

> **Experimental Research Hypothesis — NOT a Novel or Validated Contribution.**
> See [adaptive_memory_allocation_review.md](../literature/adaptive_memory_allocation_review.md) for primary literature overlap with MIR, ASER, HAL, Toneva et al., and Rainbow Memory.

## 1. Research Hypothesis & Problem Formulation
**Hypothesis:** Under a strict fixed replay budget `B`, dynamically allocating integer per-task replay quotas according to estimated task-specific forgetting risk may improve retention compared with static allocation policies.

Given budget `B` and `T` observed tasks with allocations `b_t ∈ ℤ≥0`:

\[
\sum_{t=1}^{T} b_t \leq B, \qquad b_t^{\mathrm{min}} \leq b_t \leq b_t^{\mathrm{max}}
\]

Weights are computed from smoothed proxy risks `r_t ≥ 0`:

\[
w_t = (r_t + \epsilon)^{\gamma}, \qquad \tilde{b}_t = (B - \sum b_j^{\mathrm{min}}) \cdot \frac{w_t}{\sum_{j=1}^{T} w_j}
\]

Integer quotas use iterative cap-aware **largest-remainder rounding** with deterministic lexicographic tie-breaking ([adaptive_allocation.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/adaptive_allocation.py)). When `Σ b_min > B`, slots are distributed `1` per task ranked by `(-w_t, task_id)` so `Σ b_t ≤ B` always holds.

## 2. Retained-Probe Forgetting-Risk Estimator
Strictly **never** reads final test data or updates model weights:
- Measures retained-example probe accuracy (`p_before`, `p_after`) under `model.eval()` and `torch.inference_mode()`.
- Higher-is-better degradation: `d_t = max(0, p_before - p_after)` (reversed for `lower_is_better`).
- Exponential moving average smoothing: `r_t ← β · r_{t,prev} + (1 - β) · d_t` (first observation initializes directly).
- Optional task-age bonus: `r_eff = r_t + α_age · log1p(age)`.

> **Proxy Bias Disclaimer:** `r_eff` is an **uncalibrated relative priority score**, not a probability of forgetting. Because the model replays those exact retained examples, degradation on retained probes can underestimate true population-level forgetting.

## 3. Dynamic Buffer Extension & Candidate-Pool Limitation
Extends [replay_buffer.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/memory/replay_buffer.py) directly (zero duplicate buffer class) with `get_task_slice()`, `rebalance_to_quotas()`, and `insert_task_with_quota()`.
- **No hidden candidate pool:** Only currently retained samples and the incoming task's training split are eligible.
- **Eviction irreversibility:** Once a task's examples are evicted to satisfy `Σ b_t ≤ B`, a later quota increase **cannot recover** discarded examples. Consequently, total occupancy can remain `< B` if a task's quota grows beyond its surviving sample count.

## 4. Supported Policies & Ablation Controls
- `uniform` — equal integer quotas with deterministic remainder tie-breaking.
- `risk_aware` — proportional to `(r_t + ε)^γ`.
- `random` — seeded random control allocation.
- Independently toggleable `AblationConfig`: `enable_risk_estimation`, `risk_smoothing_beta`, `enable_task_age`, `task_age_weight`, `min_quota_per_task`, `max_quota_per_task`, `risk_sensitivity`, `epsilon`, `update_frequency`, `enable_dynamic_rebalancing`.

## 5. Checkpointing & Recovery
Task-boundary checkpoints (`task_{i}_boundary.pt`) persist pure-tensor model `state_dict`, `replay_buffer_state` (including `allocation_history`, `current_quotas`, `total_inserted`, `total_evicted`, `last_rebalance_temp_bytes`), and `raama_state` (ablation config, `risk_estimator` history/scores, probe/rebalance timings), reloadable safely with `torch.load(..., weights_only=True)`.
