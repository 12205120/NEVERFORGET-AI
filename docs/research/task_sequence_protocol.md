# Task Sequence Protocol (Phase 3.2)

## Sequence Extensions
Reuses the existing `task_sequences` table extended with backward-compatible columns (`sequence_version`, `scenario`, `random_seed`, `validation_status`, `validation_report`) and ordered `task_sequence_members` rows (`position = 0..N-1`).

## Supported Continual-Learning Settings
| Setting | Label Mapping Policy | Task ID at Inference | Constraints |
| --- | --- | --- | --- |
| `domain_incremental` | Identical shared label set across all tasks | Hidden | Tasks must share identical label sets and feature dim |
| `class_incremental` | Disjoint class sets across tasks | Hidden | Classification only; overlapping classes fail validation |
| `task_incremental` | Per-task mappings allowed | Required at eval | Compatible task types & feature dim |

## Validation Rules (`POST /api/v1/task-sequences/{id}/validate`)
- Requires at least 2 ordered tasks with contiguous positions `0..N-1`.
- Verifies dataset/version existence, `validation_status == "valid"`, managed file existence, and SHA-256 checksum match.
- Rejects mixed task types, inconsistent transformed input dimensions, `class_incremental` + `regression`, overlapping classes in `class_incremental`, and mismatched label sets in `domain_incremental`.
- Any edit to sequence membership resets `validation_status` to `unvalidated` and bumps `sequence_version` when requested.

## Sequential Execution Context & Recovery
`SequentialExecutionContext` coordinates ordered progression (`pending → running → completed | failed`):
- Strictly refuses `.advance()` until the current task finishes cleanly.
- **Never** auto-reinitializes `shared_model_state` or `algorithm_state` across tasks.
- Supports `to_checkpoint_dict()` / `restore_from_checkpoint_dict()` for interruption and recovery aligned with `ExperimentRun`.
