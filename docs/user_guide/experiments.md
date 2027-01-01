# Experiments & Task Sequences Guide

This guide walks through designing a continual-learning task sequence, creating an experiment, launching a run, and monitoring execution inside **NEVERFORGET AI**.

## 1. Create a Task Sequence (`/task-sequences/new`)
1. Open **Task Sequences** in the sidebar and click **Create Task Sequence**.
2. Enter a name, description, learning scenario (`Domain-Incremental`, `Class-Incremental`, or `Task-Incremental`), and ordered tasks.
3. Reference registered tabular datasets (`CSV`, `JSON`, or `JSONL`) for executable sequential runs.
4. Save — task order is persisted explicitly via `/api/v1/task-sequences`.

## 2. Create an Experiment (`/experiments/new`)
1. Navigate to **Experiments** and select **New Experiment**.
2. Provide:
   - Experiment name and objective/description
   - Learning method (`naive_finetuning`, `experience_replay`, `ewc`, `learning_without_forgetting`, or experimental `risk_aware_adaptive_memory`)
   - Compatible model configuration (`SimpleMLP` or `LogisticRegressionClassifier` for tabular tasks)
   - Task sequence reference
3. Save to persist the draft experiment record via `/api/v1/experiments`.

> **Compatibility Check:**
> - `ewc`: classification only.
> - `learning_without_forgetting`: shared-head classification only (disjoint Class-IL and regression are rejected).
> - `SmallCNN` has no image sequential loader yet.

## 3. Launch & Monitor a Run (`/experiments/:experimentId`)
Open any saved experiment to access the **Execution & Training Runs** panel:
- **`test_lifecycle` (Orchestration Test):** safe dry-run confirming queue, progress, cancellation, log tailing, and artifact storage (`is_ml_training: false`).
- **PyTorch Run / Sequential Run:** executes actual CPU training, records train/validation/test metrics, and writes `weights_only=True` checkpoints.
- **Live Monitoring:** inspect status (`queued`, `running`, `completed`, `failed`, `cancelled`), tail up to 500 log lines per request, review the reproducibility snapshot, or cancel active runs.

## 4. Deleting Experiments Safely
Deleting an experiment with existing runs returns `409 Conflict` to protect provenance. Linked `ResearchRecord` entries are preserved safely (`ON DELETE SET NULL`).
