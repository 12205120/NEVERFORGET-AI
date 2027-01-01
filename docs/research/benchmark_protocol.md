# Continual Learning Benchmark Protocol Specification (v1.0.0)

## Goal
Ensure that future continual-learning algorithms are compared under **identical, reproducible, auditable conditions** without silent leakage, inconsistent initialization, or ambiguous metric aggregation.

## Defined Protocols

| Protocol ID | Scenario | Task ID at Inference | Disjoint Classes Required | FWT Supported |
| --- | --- | --- | --- | --- |
| `standard_class_il_v1` | Class-Incremental | No (hidden) | Yes | No |
| `standard_task_il_v1` | Task-Incremental | Yes (supplied) | No | Yes (when $b_j$ given) |
| `standard_domain_il_v1` | Domain-Incremental | No (hidden) | No | Yes (when $b_j$ given) |

## Invariant Rules
1. **Task ordering:** Fixed explicit order (Task-IL, Domain-IL) or fixed seeded order (Class-IL). Exact ordered `task_id` list is saved in the reproducibility snapshot.
2. **Train/eval separation:** Every `ResearchTask` enforces `train_split_name != eval_split_name`. Validation/eval data is strictly excluded from training and replay buffers.
3. **Evaluation schedule:** Immediately after completing training on task $i$ (and running `after_task_complete`), the algorithm is evaluated in inference mode on all previously observed tasks $j \in \{0, \dots, i\}$, recording $R_{i, j}$.
4. **Model initialization policy:** `shared_initial_state_snapshot` — algorithms compared within a study start from the identical seeded initial state snapshot.
5. **Random seed & determinism:** Seeds Python `random`, NumPy, PyTorch CPU, and CUDA RNGs (when available). Deterministic flags are recorded alongside explicit disclaimers that cross-hardware bitwise reproducibility is not guaranteed.
6. **Checkpointing:** Each completed task checkpoint is written to the run-specific managed directory (`state_dict`, `weights_only=True` safe reload).
7. **Dataset provenance:** Managed dataset UUIDs and SHA-256 checksums are captured in the run snapshot.
8. **Required reproducibility metadata:** `protocol_id`, `protocol_version`, `random_seed`, `deterministic_mode`, `task_sequence_id`, `task_order`, `dataset_checksum_sha256`, `model_id`, `model_init_policy`, `algorithm_id`, `algorithm_hyperparameters`, `memory_strategy_id`, `memory_budget`, `pytorch_version`, `device_used`.

## Known Limitations
- Protocols define evaluation rules only; no benchmark datasets (e.g., Split MNIST / Split CIFAR-100) are automatically downloaded or claimed executed.
- Multi-seed statistical aggregation (mean/SD/confidence intervals across seeds) is deferred until algorithms execute in Phase 3.2+.
