# Experience Replay Baseline (`experience_replay` v1.0.0)

## Definition
Experience Replay (ER) is a bounded-memory continual-learning baseline that stores a strictly capped subset of historical **training** examples and interleaves sampled replay batches with incoming current-task mini-batches during gradient updates.

## Memory Buffer Architecture (`backend/app/research/memory/replay_buffer.py`)
- Implements `MemoryStrategyInterface` with strict `max_capacity` enforcement (in number of examples; never exceeded).
- Stores float32 feature arrays, int64/float32 targets, `task_id`, `dataset_id`, `dataset_version_id`, and `insertion_order`.
- Rejects incompatible feature shapes or mixed regression/classification task types.
- **Selection strategies:**
  - **`reservoir_sampling`** (Vitter's Algorithm R): deterministic stream sampling ensuring uniform inclusion probability across streams longer than `max_capacity`.
  - **`random_per_task`**: balanced quota across observed tasks (`max_capacity // num_tasks` plus deterministic remainder distribution).
- Neither policy is claimed universally optimal; selection bias depends on task length and class distribution.

## Replay Training & Fairness Policy
- Reuses the exact same `fresh_optimizer_per_task` policy, model registry, initialization snapshot, and evaluation protocol as `naive_finetuning`.
- On each current-task mini-batch, if the buffer is non-empty, samples `min(requested_replay, len(buffer))` examples **without replacement** (never silently oversamples beyond occupancy) and concatenates them with the current mini-batch.
- On Task 0 (empty buffer), training behaves identically to standard single-task training.
- Only **training** split examples enter the buffer during `after_task_complete()`; held-out validation and test splits never enter memory.
- Evaluation runs strictly under `model.eval()` and `torch.inference_mode()` and never mutates model weights or replay buffer contents.

## Checkpointing & Recovery
- At each task boundary (`task_{i}_boundary.pt`), saves model `state_dict` plus pure-tensor `replay_buffer_state` (features, targets, task IDs, dataset provenance, stream counters, RNG metadata) reloadable safely via `torch.load(..., weights_only=True)`.

## Scope & Limitations
- Does not implement EWC, LwF, gradient-based/herding selection, or adaptive memory allocation.
- Current buffer supports tabular float32 vector features (image buffers deferred until multi-file image loaders exist).
- Single-process CPU execution (`torch 2.16.0+cpu`).
