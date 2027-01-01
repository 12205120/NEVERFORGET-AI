# Continual Learning Research Engine Architecture (Phase 3.1)

## Purpose
Phase 3.1 establishes the modular, reproducible foundation connecting existing NEVERFORGET AI infrastructure (Experiments, Task Sequences, Model Configurations, Managed Datasets, `ExperimentRun` orchestration, and Phase 2.6 PyTorch runtime) to future sequential continual-learning experiments.

**Scope boundary:** This phase defines architecture, interfaces, protocols, metric equations, persistence extension, and readiness APIs only. **No continual-learning algorithms (Naive FT, ER, EWC, LwF) or adaptive memory allocation methods are implemented yet.**

## Package Layout (`backend/app/research/`)
| Subpackage | Responsibility |
| --- | --- |
| `core/` | Domain enums (`ContinualScenario`, `ModelInitPolicy`, `ImplementationStatus`), reports (`TaskTrainingReport`, `TaskEvaluationReport`, `KnowledgeRetentionMeasurement`), `AlgorithmStateSnapshot`, and `ResearchRunConfig`. |
| `tasks/` | `ResearchTask` and `TaskSequenceSpec` with strict sequential indexing, split separation, and disjoint-class validation for Class-IL. |
| `protocols/` | Standardized `BenchmarkProtocol` definitions (`standard_class_il_v1`, `standard_task_il_v1`, `standard_domain_il_v1`). |
| `algorithms/` | Abstract `ContinualLearningAlgorithm` ABC + metadata-only `REGISTERED_ALGORITHMS` (all marked `planned` / `implemented=False`). |
| `memory/` | Abstract `MemoryStrategyInterface`, `MemoryUsageReport`, and planned memory-policy metadata. |
| `evaluation/` | `EvaluationMatrix` ($R_{i,j}$) and `run_protocol_contract()` reference sequential evaluation loop. |
| `metrics/` | Mathematical definitions and pure matrix evaluators ($A_T$, $\mathrm{BWT}_T$, $F_T$, $\mathrm{FWT}$, learning curves). |
| `registry/` | Unified `research_registry.py` exposing metadata, honest capability readiness, and `validate_research_configuration()`. |
| `schemas/` | Pydantic v2 API schemas. |
| `tests/` | Deterministic CPU-only unit, mock-algorithm compliance, API, and persistence tests. |

## Reuse of Existing Platform Components
- `experiments`, `task_sequences`, `model_configurations`, `datasets`, and `research_records` tables are reused unchanged.
- `experiment_runs`, `run_logs`, and `run_artifacts` handle job lifecycle, cancellation, progress, logs, and checkpoints.
- `research_evaluations` (Alembic revision `0004_research_evaluations`) attaches sequential evaluation matrices (`evaluation_matrix`, `stage_metrics`, `learning_curve`, `protocol_snapshot`) strictly via `run_id -> experiment_runs.id` (`ON DELETE CASCADE`) without duplicating entity tables.
- Model ID validation references the approved Phase 2.6 PyTorch model registry (`simple_mlp`, `logistic_regression`, `small_cnn`); arbitrary Python imports are prohibited.

## Honest Status Model
Every component reports one of: `implemented`, `contract_only`, `planned`, or `unavailable`.
- **Implemented:** Core abstractions, benchmark protocols, metric evaluators, `research_evaluations` schema/migration, API validation.
- **Contract Only:** `ContinualLearningAlgorithm`, `MemoryStrategyInterface`.
- **Planned (Phase 3.2+):** Naive Fine-tuning, Experience Replay, EWC, LwF, adaptive memory allocation.
- **Unavailable (current local env):** CUDA GPU acceleration (CPU-only `torch 2.16.0+cpu` installed).
