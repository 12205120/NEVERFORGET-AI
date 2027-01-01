# Continual Learning Metric Definitions & Equations

## Evaluation Matrix Notation
Let $N \ge 2$ be the number of sequential tasks indexed $0, 1, \dots, N-1$.
Define the evaluation accuracy matrix $R \in (\mathbb{R} \cup \{\text{None}\})^{N \times N}$ where:

- $R_{i, j}$ is the evaluation accuracy (scalar in $[0, 1]$) on **task $j$**, measured immediately **after completing training on task $i$**.
- Diagonal entries $R_{i, i}$ record initial post-task performance on task $i$.
- Lower-triangular entries ($j \le i$) evaluate previously observed tasks.
- Upper-triangular entries ($j > i$) evaluate *future unobserved* tasks (used solely for Forward Transfer when supported by the protocol).

## Metric Equations

### 1. Average Accuracy ($A_T$)
$$A_T = \frac{1}{T + 1} \sum_{j=0}^{T} R_{T, j}$$
- Measures mean accuracy across all tasks observed through stage $T$.
- **Limitation:** Equal-weights every task regardless of sample count or class difficulty.

### 2. Backward Transfer ($\mathrm{BWT}_T$)
$$\mathrm{BWT}_T = \frac{1}{T} \sum_{j=0}^{T-1} (R_{T, j} - R_{j, j}), \qquad T \ge 1$$
- Negative values indicate catastrophic forgetting relative to initial post-task performance $R_{j,j}$; positive values indicate retroactive improvement.
- Undefined (`None`) at $T = 0$.
- **Limitation:** Compares against $R_{j,j}$ only, missing intermediate accuracy peaks.

### 3. Forgetting Measure ($F_T$)
$$f_j^{(T)} = \max_{k \in \{j, \dots, T-1\}} R_{k, j} - R_{T, j}, \qquad F_T = \frac{1}{T} \sum_{j=0}^{T-1} f_j^{(T)}, \qquad T \ge 1$$
- Captures the drop from each prior task's **peak previously observed accuracy** (Chaudhry et al., 2018).
- Positive values indicate forgetting; undefined (`None`) at $T = 0$.
- **Convention & ambiguity note:** Some publications clamp $f_j^{(T)} \ge 0$ (`max(0, drop)`). This engine defaults to **signed** values (`clamp_non_negative=False`) to avoid hiding positive transfer, while supporting an explicit `clamp_non_negative=True` flag for literature parity checks.

### 4. Forward Transfer ($\mathrm{FWT}$)
$$\mathrm{FWT} = \frac{1}{N - 1} \sum_{j=1}^{N-1} (R_{j-1, j} - \bar{b}_j)$$
- Measures zero-shot gain on unobserved task $j$ relative to an independent baseline reference vector $\bar{b}_j$ (Lopez-Paz & Ranzato, 2017).
- Returns `None` unless the protocol supports FWT, upper-triangular evaluations $R_{j-1,j}$ are recorded, and valid baseline scores $\bar{b}_j$ are supplied.

### 5. Per-Task Accuracy ($R_{T, j}$)
- Individual task score at stage $T$. Pair with macro-F1 when tasks exhibit class imbalance.

### 6. Learning Curves
- Ordered sequence $\{(t, A_t)\}_{t=0}^{T}$ tracking overall performance evolution across stages.

### 7. Model Parameter Count ($|\theta|$)
- $\sum_{p \in \theta} \mathrm{numel}(p)$ — reports model capacity for fair comparison (does not include activation/optimizer memory).

### 8. Memory Consumption ($M$)
- Tuple `(samples_stored, estimated_bytes, parameter_state_bytes)` tracking external replay buffers and parameter-importance snapshots.

## Integrity Rules
- Missing matrix entries propagate strictly as `None` (never replaced with `0` or fabricated estimates).
- Single-task Phase 2.6 metrics remain separate from continual-learning matrix metrics.
