# Sequential Tasks (Phase 3.2)

## Overview
Phase 3.2 adds formal, reusable, dataset-backed sequential task definitions (`sequential_tasks`) and ordered membership links (`task_sequence_members`) referencing existing Phase 2.4 `Dataset` and `DatasetVersion` records — avoiding entity or file duplication.

## Task Schema
Each `SequentialTask` defines:
- `task_key` (unique identifier), `name`, `description`
- `dataset_id` & `dataset_version_id` (`ON DELETE RESTRICT` provenance binding)
- `task_type`: `classification` or `regression`
- `feature_columns`, `target_column` (explicit — target inside features is rejected)
- `class_mapping` (optional explicit label-to-index map for shared/global output spaces)
- `preprocessing_config`: `missing_strategy` (`drop` | `mean` | `error`), `standardize` (`bool`), `categorical_columns`, `unknown_category_policy` (`ignore` | `error`)
- `split_config`: `train_ratio`, `val_ratio`, `test_ratio` (must sum to `1.0`, each `> 0`)
- `random_seed` & `metadata`

## API Endpoints (`/api/v1/tasks`)
- `POST /api/v1/tasks` — create formal task
- `GET /api/v1/tasks` — paginated listing
- `GET /api/v1/tasks/{task_id}` — retrieve task
- `PATCH /api/v1/tasks/{task_id}` — update task
- `GET /api/v1/tasks/{task_id}/preview` — validated split counts & preprocessor metadata (`test_labels_exposed: false`)

## Scope Boundary
No continual-learning algorithms (Naive FT, ER, EWC, LwF) or adaptive memory allocation methods are implemented in Phase 3.2.
