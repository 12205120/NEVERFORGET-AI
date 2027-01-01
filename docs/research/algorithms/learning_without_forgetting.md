# Learning without Forgetting (`learning_without_forgetting` v1.0.0)

## Definition
Learning without Forgetting (LwF) is a knowledge-distillation continual-learning method that preserves the previous model's output behavior on incoming task inputs using a frozen previous-task **teacher** while training the **student** on the new task — without storing or replaying historical training examples.

## Mathematical Formulation & Loss Convention

Implemented in [lwf.py](file:///<PARENT_DIR>/NeverForget%20Ai/backend/app/research/algorithms/lwf.py) (`compute_distillation_loss`):

\[
L_{\mathrm{KD}} = T^2 \cdot D_{\mathrm{KL}}\!\left(p_{\mathrm{teacher}}^T \;\middle\|\; p_{\mathrm{student}}^T\right)
\]

\[
L_{\mathrm{total}} = L_{\mathrm{current}} + \alpha \, L_{\mathrm{KD}}
\]

Exact PyTorch implementation convention:
- Teacher probabilities: `p_teacher^T = F.softmax(teacher_logits.detach() / T, dim=-1)`
- Student log-probabilities: `log p_student^T = F.log_softmax(student_logits / T, dim=-1)`
- KL divergence: `F.kl_div(log_p_student, p_teacher, reduction="batchmean")` (mean per-example KL across batch, guaranteed `>= 0` and numerically stable via `log_softmax`).
- Gradient scaling: multiplied by `T^2` to preserve gradient magnitude across temperatures (Hinton et al., 2015).
- Teacher outputs are always computed inside `torch.no_grad()` **and** defensively `.detach()`ed so gradients flow strictly through student parameters.

## Teacher–Student Lifecycle
1. **Task 0:** No previous teacher exists. Student trains normally (`L_total = L_current`, `distillation_applied = False`, `teacher_checkpoint_name = None`).
2. **Task Boundary (`after_task_complete`):** A fresh copy of the student model is instantiated from cloned CPU `state_dict` tensors, set to `eval()`, and strictly frozen (`requires_grad_(False)` on every parameter). It is never added to any optimizer.
3. **Task `t >= 1`:**
   - Output compatibility (architecture, `output_dim`, exact `class_labels` semantics) and teacher freeze invariants are verified before training begins.
   - Student starts from the previous task's learned weights using the shared `fresh_optimizer_per_task` fairness policy.
   - Each mini-batch computes supervised current-task loss + temperature-scaled KL distillation against frozen teacher logits on **current-task inputs only**.
   - At task completion, the updated student snapshot replaces the teacher for the next task.

## Supported Task Settings & Output Compatibility
- **Supported:** Classification (`task_type == "classification"`, `output_dim >= 2`) with **compatible shared output spaces**:
  - `domain_incremental` (identical label space across tasks).
  - `task_incremental` only when tasks share identical class mappings and semantics.
- **Explicitly Rejected:**
  - Disjoint `class_incremental` sequences (refuses to compare mismatched or untrained class logits without dedicated old/new class head handling).
  - `regression` (KL divergence applies only to categorical distributions; regression requires a separate justified distillation objective).
  - Any mismatch in model architecture, output dimensionality, or class label ordering.

## Checkpointing & Recovery
- At each task boundary `i`, `task_{i}_boundary.pt` stores pure-tensor student `state_dict`, frozen `teacher_state_dict`, `temperature`, `distill_weight`, `model_id`, `input_dim`, `output_dim`, `class_labels`, `teacher_history`, and `completed_task_ids` — reloadable safely via `torch.load(..., weights_only=True)`.
- Per-task metadata records both `student_checkpoint_name` (`task_{i}_boundary.pt`) and `teacher_checkpoint_name` (`None` on Task 0, `task_{i-1}_boundary.pt` on Task `i >= 1`).
- `load_state()` strictly validates model ID, dimensions, class semantics, parameter names, and exact tensor shapes for both student and teacher, rebuilding the teacher strictly frozen (`eval()`, `requires_grad_(False)`).

## Limitations
- **Current-task-input distillation only:** Because historical training examples are never stored, distillation cannot directly constrain model behavior in regions of input space absent from the new task.
- **Hyperparameter sensitivity:** Excessive `α` or `T` over-stabilizes the teacher and sharply degrades new-task plasticity (measured directly in [lwf_validation.md](../experiments/lwf_validation.md)).
- Does not implement adaptive memory allocation or exemplar-augmented LwF variants.
- Single-process CPU execution (`torch 2.16.0+cpu`).
