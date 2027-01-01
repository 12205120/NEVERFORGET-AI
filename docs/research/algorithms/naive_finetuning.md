# Naive Fine-tuning Baseline (`naive_finetuning` v1.0.0)

## Definition
Naive Fine-tuning is the lower-bound sequential learning baseline. It trains **one shared PyTorch model** sequentially across ordered tasks without retaining past training examples, applying regularization penalties, performing knowledge distillation, or allocating adaptive memory.

## Model & Optimizer Transition Policy
- **Initialization:** The model is constructed and seeded **exactly once** before Task 0 (`model_init_count = 1`). Calling `initialize()` a second time raises `RuntimeError`.
- **Weight preservation:** Trained model weights persist unmodified across task transitions.
- **Optimizer policy (`fresh_optimizer_per_task`):** A fresh optimizer instance (`Adam`, `AdamW`, or `SGD` with `momentum=0.9`) is constructed for each task to ensure controlled, reproducible task transitions without carrying stale moment buffers across distribution shifts.
- **Consolidation hook:** `after_task_complete()` records task completion metadata only (`samples_stored = 0`, `estimated_bytes = 0`).

## Supported Learning Settings & Compatibility
- **`domain_incremental`:** Supported with a shared identical class set across tasks.
- **`class_incremental`:** Supported with a complete, disjoint global class mapping built before Task 0.
- **`task_incremental`:** Single shared-head baseline supports identical label spaces only; differing per-task class sets requiring multi-head routing are rejected honestly before execution.
- **Regression:** Supported with compatible input/output (`output_dim=1`) dimensions and `MSELoss`, reporting MSE, RMSE, MAE, and loss matrices (not accuracy).
- **Models:** Approved Phase 2.6 registry (`simple_mlp`, `logistic_regression`, `small_cnn`). Incompatible dimensions fail pre-flight validation.

## Evaluation Protocol & Checkpointing
- Immediately after finishing task $i$, the model is switched to `eval()` under `torch.inference_mode()` and evaluated on all observed tasks $j \in \{0, \dots, i\}$ using held-out `get_test_split_for_evaluation()` splits. Future tasks ($j > i$) remain `None`.
- At every task boundary, a safe `state_dict` checkpoint (`task_{i}_boundary.pt`) is saved with `model_id`, `algorithm_id`, `algorithm_version`, `completed_task_ids`, `current_task_position`, `random_seed`, dataset provenance (IDs, version IDs, SHA-256), and preprocessing metadata (`weights_only=True` reloadable).

## Limitations
- Single-head architecture only (no multi-head task routing in Phase 3.3).
- No replay, EWC/Fisher regularization, LwF distillation, or adaptive memory allocation.
- CPU-only local runtime in the current environment (`torch 2.16.0+cpu`).
