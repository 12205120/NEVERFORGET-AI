# Research Engine Architecture

The continual-learning research engine lives in `backend/app/research/` and provides a unified protocol for running, comparing, and exporting scientific evaluations.

## Continual Learning Workflow

```mermaid
flowchart TD
    SEQ["Ordered Task Sequence\n(Domain-IL / Class-IL / Task-IL)"] --> VAL["Compatibility & Sequence Validation"]
    VAL --> ADP["Task Adapters & FittedPreprocessor\n(Train-only fit, deterministic splits)"]
    ADP --> ALG["Algorithm Interface\n(fresh_optimizer_per_task)"]

    subgraph ALGS["Registered PyTorch Algorithms"]
        NF["naive_finetuning"]
        ER["experience_replay\n(random_per_task / reservoir_sampling)"]
        EWC["ewc\n(separate / online Fisher)"]
        LWF["learning_without_forgetting\n(shared-head KL)"]
        RAAMA["risk_aware_adaptive_memory\n(experimental RAAMA)"]
    end

    ALG --> ALGS
    ALGS --> MAT["Evaluation Matrix R_{i,j}"]
    MAT --> MET["Metrics: A_i, BWT_i, F_i, Ret. Best"]
    MET --> STAT["Statistical Analysis\n(t-test, Wilcoxon, Cohen dz, Holm-Bonferroni)"]
    STAT --> PUB["Publication Pipeline\n(PDF / SVG / 300-DPI PNG / CSV / LaTeX)"]
```

## Package Layout (`backend/app/research/`)

| Subpackage / Module | Purpose |
| --- | --- |
| `core/` | Shared research abstractions and interfaces |
| `protocols/` | Benchmark protocol definitions (`benchmark_protocol.py`, `benchmarks.py`) |
| `tasks/` | Sequential task definitions, CSV/JSON/JSONL adapters, and `FittedPreprocessor` |
| `algorithms/` | Common `ContinualLearningAlgorithm` interface plus the 5 executable algorithms |
| `memory/` | Bounded replay buffer implementation and allocation helpers |
| `evaluation/` | Evaluation matrix computation, continual-learning metrics, and paired statistical tests |
| `validation/` / `validation_suite.py` | Controlled multi-seed comparison, budget sweep, order sensitivity, and ablations |
| `publication/` | Matplotlib scientific figure generators (Okabe–Ito palette), LaTeX/CSV/Markdown tables, and provenance manifests |
| `tests/` | Automated unit & integration tests verifying algorithms, adapters, metrics, and leak prevention |

## Shared Fairness Protocol
To ensure apples-to-apples comparisons within each study:
- Identical model class and deterministic initialization per seed.
- Identical optimizer reset rule (`fresh_optimizer_per_task`).
- Identical dataset splits, train-only preprocessing, and task ordering.
- Explicit replay-buffer budget ($B$) and algorithm-specific extra byte overhead reported side by side (for example, EWC Fisher snapshots and LwF teacher state are reported separately from replay buffer slots).

## Metrics Definitions

Let $R_{i,j}$ denote performance on task $j$ after training through task $i$ ($j \le i$):

- **Average Accuracy ($A_i$):**
  $$A_i = \frac{1}{i + 1} \sum_{j=0}^{i} R_{i,j}$$
  *(indexed $0 \ldots i$ for 0-based task numbering, or $1 \ldots i$ in 1-based notation)*
- **Backward Transfer ($\mathrm{BWT}_i$):** mean difference $R_{i,j} - R_{j,j}$ across previously learned tasks $j < i$ (negative values indicate forgetting).
- **Forgetting Measure ($F_i$):** mean drop $\max_{k \in [j, i-1]} R_{k,j} - R_{i,j}$ across previously learned tasks $j < i$.
- **Statistical Testing:** paired Student's $t$-test, Wilcoxon signed-rank test, Shapiro–Wilk normality diagnostic, Cohen's $d_z$ effect size, 95% confidence intervals, and Holm–Bonferroni multiple-comparison correction.

## Algorithm Compatibility Constraints

| Algorithm | Classification (Domain-IL) | Disjoint Class-IL | Regression |
| --- | :---: | :---: | :---: |
| `naive_finetuning` | Supported | Fixed global head only | Supported *(see `C4`)* |
| `experience_replay` | Supported | Fixed global head only | Supported *(see `C4`)* |
| `ewc` | Supported | Supported (classification) | Rejected |
| `learning_without_forgetting` | Supported (shared head) | Rejected | Rejected |
| `risk_aware_adaptive_memory` | Supported (experimental) | Fixed global head only | Limited *(see audits)* |

## Further Reading
- [Algorithm Documentation](../research/algorithms/naive_finetuning.md) *(see full index in [Research Hub](../research/README.md))*
- [RAAMA Overview](../research/raama_overview.md)
- [Publication Audit & Final Validation](../research/publication/final_algorithm_validation.md)
