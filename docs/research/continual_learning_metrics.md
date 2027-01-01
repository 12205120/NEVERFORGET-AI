# Continual Learning Metrics Specification (Phase 3.7)

All continual-learning metrics operate on the square `N × N` evaluation matrix `R`, where `R[i, j]` is the held-out test performance on task `j` after completing training on task `i` (0-indexed). Unevaluated future tasks remain `None` (JSON `null`) and are **never** replaced with `0.0`.

## 1. Metric Direction Orientation
- Supported directions: `higher_is_better` (e.g., classification `accuracy`, regression `1/(1+RMSE)`) and `lower_is_better` (e.g., raw `rmse`, `mse`, `loss`).
- For `lower_is_better`, internal orientation negates values (`-R[i, j]`) prior to BWT, Forgetting, and FWT so that **positive forgetting always indicates degradation** and **negative BWT always indicates degradation**.

## 2. Core Equations

### Average Performance (`A_i`)
\[
A_i = \frac{1}{i + 1} \sum_{j=0}^{i} R_{i,j}
\]
Returns `unavailable` if any entry `R[i, j]` for `j ≤ i` is missing.

### Backward Transfer (`BWT_i`)
\[
\mathrm{BWT}_i = \frac{1}{i} \sum_{j=0}^{i-1} (R_{i,j} - R_{j,j})
\]
- Undefined (`unavailable`) at stage `0` (single task / no prior tasks).
- Positive: retroactive improvement; Negative: forgetting; Near zero: stable.

### Forgetting Measure (`F_i`)
\[
f_j^{(i)} = \max_{k \in \{j,\ldots,i-1\}} R_{k,j} - R_{i,j}, \qquad F_i = \frac{1}{i} \sum_{j=0}^{i-1} f_j^{(i)}
\]
- Uses historical peak strictly prior to stage `i` (never future tasks `k > i`).
- Preserves **signed** values by default (`clamp_non_negative=False`); callers may optionally clamp to `>= 0`.

### Forward Transfer (`FWT`)
\[
\mathrm{FWT} = \frac{1}{N-1} \sum_{j=1}^{N-1} (R_{j-1,j} - b_j)
\]
- Computed **only** at the final stage when upper-triangular zero-shot evaluations `R[j-1, j]` and real baseline references `b_j` are supplied. Otherwise explicitly `unavailable`.

### Retention Ratio (`retention_best` / `retention_initial`)
- **`retention_initial`:** mean over `j < i` of `R_{i,j} / R_{j,j}`.
- **`retention_best`:** mean over `j < i` of `R_{i,j} / max_{k \in \{j..i-1\}} R_{k,j}`.
- Explicitly `unavailable` when denominator `<= 1e-12`, metric direction is `lower_is_better`, or `i < 1`.

## 3. Regression Handling
Raw regression metrics (`mse`, `rmse`, `mae`, `r2` with `None` when `SS_tot == 0`) are preserved per task. To compute bounded continual-learning transfer metrics without mixing incomparable scales, `normalized_score = 1 / (1 + RMSE) ∈ (0, 1]` (`higher_is_better`) is recorded separately — never disguised as classification accuracy.
