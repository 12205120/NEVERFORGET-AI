# Research Contribution Guidelines

This guide explains how researchers and ML engineers can responsibly contribute new algorithms, memory strategies, dataset adapters, metrics, benchmarks, statistical tests, and research documentation to **NEVERFORGET AI**.

All research contributions must also comply with the [Research Integrity Policy](../research/research_integrity_policy.md).

## Contribution Types

| Area | Primary Location | Key Contract |
| --- | --- | --- |
| Continual-learning algorithms | `backend/app/research/algorithms/` | Implement `ContinualLearningAlgorithm` and register in `interface.py` |
| Replay-memory strategies | `backend/app/research/memory/` | Enforce hard capacity bound $\sum_k n_k \le B$ & deterministic selection |
| Sequential dataset adapters | `backend/app/research/tasks/` | Fit preprocessing strictly on **train splits only** (`FittedPreprocessor`) |
| Evaluation metrics | `backend/app/research/metrics/` | Define direction, bounds, and `None`/edge-case handling |
| Benchmark configurations | `backend/app/research/evaluation/benchmarks.py` | Deterministic seeds, explicit scenario & supported-algorithm list |
| Statistical methods | `backend/app/research/evaluation/statistical_analysis.py` | Paired checks, effect sizes, multiple-comparison adjustment |
| Research documentation | `docs/research/` | Verified primary citations, honest scope & limitations |

## Mandatory Requirements for Every New Algorithm Contribution

Every pull request introducing or modifying a continual-learning algorithm **must** include:

1. **Mathematical formulation:** Complete objective function, update equations, risk/importance estimators, and explicit assumptions or unsupported scenarios (e.g., classification-only, shared-head vs. disjoint Class-IL).
2. **Implementation description:** Clear mapping from equations to code paths (`initialize`, `train_on_task`, `after_task_complete`, `evaluate_on_task`, checkpoint save/load, `report_memory_usage`).
3. **Configuration schema:** Validated hyperparameters with safe defaults, allowed values, and clear error messages for invalid combinations.
4. **Unit tests:** Isolated tests covering mathematical invariants, edge cases (frozen params, empty buffers, single-task runs), memory-budget enforcement, and determinism under fixed seeds.
5. **Integration tests:** Execution through the shared sequential runner proving compatibility with `EvaluationMatrix`, metric computation, and `weights_only=True` checkpointing.
6. **Reproducibility information:** Exact seeds, library versions (`python`, `torch`, `numpy`, `scipy`), optimizer policy (`fresh_optimizer_per_task`), hardware (`cpu`/GPU), and CLI command to regenerate reported numbers.
7. **Fair baseline comparison:** Compare against at least `naive_finetuning` and `experience_replay` (`random_per_task` / `reservoir_sampling`) using identical model initialization, dataset splits, task order, and optimizer reset policy.
8. **Memory & computational complexity:** Report both replay-buffer slots/bytes **and** algorithm-specific extra state bytes (e.g., Fisher matrices, teacher models), plus wall-clock time overhead.
9. **Known limitations:** Document failure modes, negative/null results, scaling limits, and conditions where the method provides no benefit.

## Claim Discipline

- **Never** claim a new method is superior, novel, or state-of-the-art without statistically adequate experimental evidence and verified primary literature comparison.
- Clearly distinguish **exploratory synthetic benchmarks** from **confirmatory real-world evaluations**.
- Preserve prior historical reports and JSON archives rather than overwriting them silently.

## Updating the Research Engine Safely

- Do **not** inspect test splits during training, replay selection, risk estimation, or hyperparameter tuning.
- Keep `report_memory_usage()` keys consistent (`samples_stored`, `estimated_bytes`, `parameter_state_bytes`).
- Verify mid-run checkpoint save/load preserves RNG state and policy configuration (see open defect `C3`).
- Register documentation in `docs/research/README.md` and note behavioral changes in the PR template's **Research Methodology & Scientific Impact** section.
