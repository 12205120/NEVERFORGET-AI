# Elastic Weight Consolidation (`ewc` v1.0.0)

## Definition
Elastic Weight Consolidation (EWC) is a regularization-based continual-learning algorithm that estimates parameter importance after each completed task and adds a quadratic penalty discouraging changes to important parameters during subsequent tasks.

## Mathematical Formulation

### Diagonal Empirical Fisher Information
Using **training data only** (validation and test splits are strictly excluded):

\[
F_i = \frac{1}{N} \sum_{n=1}^{N}
\left(
\frac{\partial \log p(y_n \mid x_n, \theta)}{\partial \theta_i}
\right)^2
\]

Implementation details (`backend/app/research/algorithms/ewc.py`):
- Computed per example via `CrossEntropyLoss(reduction="sum")` (the squared gradient magnitude of negative log-likelihood equals that of log-likelihood).
- Normalizes strictly by `N` (number of estimation examples, optionally capped via deterministic `fisher_samples` without replacement).
- Switches model to `eval()` during estimation and restores the previous `model.training` flag in a `finally` block.
- Never steps the optimizer or mutates parameter values.
- Tracks only trainable parameters (`requires_grad=True`), safely skipping frozen or unused parameters.

> **Important Approximation Disclaimer:** Diagonal empirical Fisher uses observed ground-truth labels `y_n` and ignores off-diagonal parameter correlations. It is **not** exact Bayesian posterior inference. When a model is overconfident (`p(y_n | x_n, θ) ≈ 1.0`), empirical Fisher gradients vanish toward zero (see [ewc_validation.md](../experiments/ewc_validation.md)).

### Quadratic Regularization Penalty

\[
L_{\mathrm{total}} = L_{\mathrm{current}} + \frac{\lambda}{2} \sum_i F_i (\theta_i - \theta_i^*)^2
\]

- Stored Fisher tensors `F_i` and anchor parameter snapshots `θ_i^*` remain strictly detached from autograd (`requires_grad=False`, `.grad is None`).
- Gradients flow cleanly through live trainable parameters `θ_i`.
- Before Task 0 completes (no stored importance state) or when `ewc_lambda == 0.0`, the penalty is strictly `0.0`.
- Reuses `fresh_optimizer_per_task` parity with `naive_finetuning` and `experience_replay`.

## Supported Variants
1. **Separate-task EWC (`ewc_strategy="separate"`)** — Kirkpatrick et al. (2017):
   - Stores a separate `(fisher, anchor)` tensor dict for each completed task.
   - Penalty sums across all stored task snapshots.
   - Memory complexity: `O(T · |θ|)` where `T` is completed tasks and `|θ|` is trainable parameter count.
2. **Online EWC (`ewc_strategy="online"`)** — Schwarz et al. (2018):
   - Maintains a single consolidated Fisher estimate updated at task boundaries: `F_consolidated ← γ · F_consolidated + F_new` (`online_decay = γ ∈ (0, 1]`), anchored to the most recent completed task parameters.
   - Memory complexity: `O(|θ|)` constant regardless of task count.

Both variants are explicitly separated via `ewc_strategy` and never silently mixed.

## Task Compatibility & Validation
- Supports **classification only** (`CrossEntropyLoss`).
- **Regression is explicitly rejected** (`EWCError` and HTTP `400`) because Gaussian likelihood Fisher requires explicit variance assumptions not implemented here.
- Zero raw training examples are stored (`samples_stored = 0`); `estimated_bytes` honestly reports the byte footprint of stored Fisher + anchor float32 tensors.

## Checkpointing & Safe Reload
- Task-boundary checkpoints (`task_{i}_boundary.pt`) store model `state_dict` plus pure-tensor `ewc_state` (CPU float32 dicts + primitive metadata), reloadable safely with `torch.load(..., weights_only=True)`.
- `load_state()` validates strategy name, parameter names, and exact tensor shapes before restoring state.

## Scope & Limitations
- Does not implement true/sampled Fisher, Kronecker-factored (K-FAC) curvature, Learning without Forgetting (LwF), or adaptive memory allocation.
- Single-process CPU execution (`torch 2.16.0+cpu`).
