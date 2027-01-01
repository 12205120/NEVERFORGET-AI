"""Sequential continual-learning ExecutionAdapter wired into Phase 2.5 orchestration."""

import threading
import time
from typing import Any
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.ml.checkpoint_manager import save_checkpoint
from app.ml.random_state import configure_random_seed
from app.models.research_evaluation import ResearchEvaluation
from app.models.sequential_task import SequentialTask, TaskSequenceMember
from app.models.task_sequence import TaskSequence
from app.repositories.experiment_run_repository import ExperimentRunRepository
from app.research.algorithms.ewc import EWCAlgorithm
from app.research.algorithms.experience_replay import ExperienceReplayAlgorithm
from app.research.algorithms.lwf import LearningWithoutForgettingAlgorithm
from app.research.algorithms.naive_finetuning import NaiveFineTuningAlgorithm
from app.research.algorithms.raama import RiskAwareAdaptiveMemoryAlgorithm
from app.research.core.abstractions import (
    ContinualScenario,
    ModelInitPolicy,
    ResearchRunConfig,
)
from app.research.evaluation.orchestrator import EvaluationMatrix
from app.research.metrics.definitions import (
    compute_learning_curve,
    compute_metric_bundle,
    summarize_stage,
)
from app.research.tasks.adapters import TaskSplitBundle, load_sequential_task_bundle
from app.research.tasks.execution_context import SequentialExecutionContext
from app.research.tasks.sequence_validator import validate_task_sequence_record
from app.research.tasks.task_definition import ResearchTask
from app.services.execution_adapter import (
    ExecutionAdapter,
    ExecutionCancelledError,
    ExecutionContext,
    ExecutionReporter,
)
from app.services.run_artifacts import ensure_run_directories, write_json_artifact


def _build_global_class_mapping(
    *,
    scenario: str,
    bundles: list[TaskSplitBundle],
) -> tuple[dict[str, int] | None, list[str] | None, int]:
    """
    Build a complete fixed output-head class space BEFORE training begins.
    Raises ValueError if task sequences lack a compatible fixed mapping.
    """
    task_types = {b.task_type for b in bundles}
    if len(task_types) != 1:
        raise ValueError(f"Mixed task types {sorted(task_types)} are unsupported in a single sequential model.")
    task_type = next(iter(task_types))
    if task_type == "regression":
        return None, None, 1

    all_label_sets: list[set[str]] = []
    for b in bundles:
        if not b.label_mapping:
            raise ValueError(f"Classification task '{b.task_key}' is missing a valid class mapping.")
        all_label_sets.append(set(b.label_mapping.keys()))

    if scenario == ContinualScenario.DOMAIN_INCREMENTAL.value:
        ref = all_label_sets[0]
        if any(s != ref for s in all_label_sets[1:]):
            raise ValueError("domain_incremental requires identical shared classes across all tasks.")
        labels = sorted(ref)
        return {lbl: i for i, lbl in enumerate(labels)}, labels, len(labels)

    if scenario == ContinualScenario.CLASS_INCREMENTAL.value:
        union: set[str] = set()
        for s in all_label_sets:
            if union.intersection(s):
                raise ValueError(
                    f"class_incremental requires disjoint classes; overlap detected on {sorted(union.intersection(s))}."
                )
            union.update(s)
        labels = sorted(union)
        return {lbl: i for i, lbl in enumerate(labels)}, labels, len(labels)

    # task_incremental with a single shared head only supports identical label space
    # unless multi-head routing is implemented in a future phase.
    ref = all_label_sets[0]
    if any(s != ref for s in all_label_sets[1:]):
        raise ValueError(
            "task_incremental with differing per-task class sets requires multi-head architecture "
            "(not implemented in Phase 3.3 Naive Fine-tuning baseline). Use class_incremental "
            "for disjoint classes or domain_incremental for shared classes."
        )
    labels = sorted(ref)
    return {lbl: i for i, lbl in enumerate(labels)}, labels, len(labels)


def _remap_targets(
    y_arr: Any,
    local_mapping: dict[str, int] | None,
    global_mapping: dict[str, int] | None,
) -> Any:
    if local_mapping is None or global_mapping is None:
        return y_arr
    inv = {idx: lbl for lbl, idx in local_mapping.items()}
    return [global_mapping[inv[int(v)]] for v in y_arr]


class SequentialBaselineExecutionAdapter(ExecutionAdapter):
    """
    Runs the genuine Phase 3.3 Naive Fine-tuning baseline across a validated
    TaskSequence inside the existing Phase 2.5 ExperimentRun lifecycle.
    """

    def __init__(
        self,
        *,
        session_factory: sessionmaker[Session],
        settings: Settings,
    ) -> None:
        self._session_factory = session_factory
        self._settings = settings

    def _register_artifact(self, *, run_id: uuid.UUID, artifact: Any) -> None:
        with self._session_factory() as db:
            repo = ExperimentRunRepository(db)
            repo.add_artifact(
                {
                    "run_id": run_id,
                    "name": artifact.name,
                    "artifact_type": artifact.artifact_type,
                    "relative_path": artifact.relative_path,
                    "size_bytes": artifact.size_bytes,
                    "checksum_sha256": artifact.checksum_sha256,
                }
            )

    def execute(
        self,
        context: ExecutionContext,
        reporter: ExecutionReporter,
        cancel_event: threading.Event,
    ) -> dict[str, Any]:
        sc = context.configuration_snapshot.get("sequential_config")
        if not isinstance(sc, dict):
            raise ValueError("Missing 'sequential_config' in run configuration snapshot.")

        algorithm_id = str(sc.get("algorithm_id", "naive_finetuning")).strip()
        if algorithm_id not in {
            "naive_finetuning",
            "experience_replay",
            "ewc",
            "learning_without_forgetting",
            "risk_aware_adaptive_memory",
        }:
            raise ValueError(
                f"Algorithm '{algorithm_id}' is not executable in Phase 3.8. "
                "Implemented algorithms: naive_finetuning, experience_replay, ewc, "
                "learning_without_forgetting, risk_aware_adaptive_memory."
            )
        is_er = algorithm_id == "experience_replay"
        is_ewc = algorithm_id == "ewc"
        is_lwf = algorithm_id == "learning_without_forgetting"
        is_raama = algorithm_id == "risk_aware_adaptive_memory"
        memory_capacity = (
            int(sc["memory_capacity"])
            if (is_er or is_raama) and sc.get("memory_capacity")
            else None
        )
        selection_strategy = str(sc.get("selection_strategy") or "reservoir_sampling").strip() if is_er else "none"
        replay_batch_size = int(sc["replay_batch_size"]) if is_er and sc.get("replay_batch_size") is not None else None
        replay_ratio = float(sc.get("replay_ratio") or 1.0) if is_er else 0.0
        ewc_strategy = str(sc.get("ewc_strategy") or "separate").strip().lower() if is_ewc else None
        ewc_lambda = (
            float(sc["ewc_lambda"]) if is_ewc and sc.get("ewc_lambda") is not None else 100.0
        ) if is_ewc else None
        fisher_samples = (
            int(sc["fisher_samples"]) if is_ewc and sc.get("fisher_samples") is not None else None
        ) if is_ewc else None
        online_decay = (
            float(sc["online_decay"]) if is_ewc and sc.get("online_decay") is not None else 0.9
        ) if is_ewc else None
        lwf_temperature = (
            float(sc["temperature"]) if is_lwf and sc.get("temperature") is not None else 2.0
        ) if is_lwf else None
        lwf_distill_weight = (
            float(sc["distill_weight"]) if is_lwf and sc.get("distill_weight") is not None else 1.0
        ) if is_lwf else None

        sequence_id = uuid.UUID(str(sc["sequence_id"]))
        model_id = str(sc.get("model_id", "simple_mlp")).strip()
        optimizer_name = str(sc.get("optimizer", "adam")).strip().lower()
        learning_rate = float(sc.get("learning_rate", 0.01))
        batch_size = int(sc.get("batch_size", 16))
        epochs_per_task = int(sc.get("epochs_per_task", 5))
        weight_decay = float(sc.get("weight_decay", 0.0))
        device_pref = str(sc.get("device", "auto")).strip().lower()
        deterministic = bool(sc.get("deterministic", True))
        model_hyperparams = dict(sc.get("model_hyperparameters") or {})
        seed_raw = context.configuration_snapshot.get("random_seed")
        random_seed = int(seed_raw) if seed_raw is not None else 42

        dirs = ensure_run_directories(
            settings=self._settings,
            experiment_id=context.experiment_id,
            run_id=context.run_id,
        )

        # 1. Re-validate sequence & load ordered task bundles with strict split isolation
        with self._session_factory() as db:
            seq = db.get(TaskSequence, sequence_id)
            if seq is None:
                raise ValueError(f"Task sequence '{sequence_id}' not found.")
            validation = validate_task_sequence_record(
                db=db,
                settings=self._settings,
                sequence=seq,
                load_data_checks=True,
            )
            if not validation["valid"]:
                raise ValueError(
                    f"Sequence '{seq.name}' failed validation: {'; '.join(validation['errors'])}"
                )
            members = list(
                db.execute(
                    select(TaskSequenceMember)
                    .where(TaskSequenceMember.sequence_id == seq.id)
                    .order_by(TaskSequenceMember.position.asc())
                )
                .scalars()
                .all()
            )
            bundles: list[TaskSplitBundle] = []
            for m in members:
                orm_task = db.get(SequentialTask, m.task_id)
                if orm_task is None:
                    raise ValueError(f"Missing SequentialTask '{m.task_id}'.")
                bundles.append(
                    load_sequential_task_bundle(
                        db=db,
                        settings=self._settings,
                        task=orm_task,
                        sequence_seed=random_seed,
                    )
                )
            scenario = str(seq.scenario)
            sequence_version = int(seq.sequence_version)
            sequence_name = seq.name

        input_dims = {b.input_dim for b in bundles}
        if len(input_dims) != 1:
            raise ValueError(f"Inconsistent feature dimensions across tasks: {sorted(input_dims)}.")
        input_dim = next(iter(input_dims))
        task_type = bundles[0].task_type
        if is_ewc and task_type != "classification":
            raise ValueError(
                f"EWC diagonal empirical Fisher currently supports 'classification' only "
                f"(received task_type='{task_type}')."
            )
        if is_lwf and task_type != "classification":
            raise ValueError(
                f"LwF KL-divergence distillation supports 'classification' only "
                f"(received task_type='{task_type}')."
            )
        global_mapping, class_labels, output_dim = _build_global_class_mapping(
            scenario=scenario,
            bundles=bundles,
        )

        # 2. Initialize sequential context & single shared NaiveFineTuningAlgorithm ONCE
        exec_ctx = SequentialExecutionContext(
            sequence_id=str(sequence_id),
            sequence_version=sequence_version,
            scenario=scenario,
            random_seed=random_seed,
            task_bundles=bundles,
        )
        seed_state = configure_random_seed(random_seed, deterministic=deterministic)

        run_cfg = ResearchRunConfig(
            experiment_name=str(context.configuration_snapshot.get("experiment_name", sequence_name)),
            protocol_id=f"standard_{scenario.replace('_incremental', '_il')}_v1",
            algorithm_id=algorithm_id,
            scenario=ContinualScenario(scenario),
            task_sequence_id=str(sequence_id),
            dataset_id=None,
            model_id=model_id,
            random_seed=random_seed,
            deterministic=deterministic,
            model_init_policy=ModelInitPolicy.SCRATCH_SEEDED,
            memory_strategy_id=(
                f"raama_{sc.get('policy_type') or 'risk_aware'}"
                if is_raama
                else (
                    "lwf_teacher_snapshot"
                    if is_lwf
                    else (
                        f"ewc_{ewc_strategy}"
                        if is_ewc
                        else (selection_strategy if is_er else "none")
                    )
                )
            ),
            memory_budget_samples=memory_capacity,
            epochs_per_task=epochs_per_task,
            batch_size=batch_size,
            learning_rate=learning_rate,
            algorithm_hyperparameters={
                "task_type": task_type,
                "input_dim": input_dim,
                "output_dim": output_dim,
                "optimizer": optimizer_name,
                "weight_decay": weight_decay,
                "device": device_pref,
                "class_labels": class_labels,
                "model_hyperparameters": model_hyperparams,
                **(
                    {
                        "memory_capacity": memory_capacity,
                        "selection_strategy": selection_strategy,
                        "replay_batch_size": replay_batch_size,
                        "replay_ratio": replay_ratio,
                    }
                    if is_er
                    else {}
                ),
                **(
                    {
                        "memory_capacity": memory_capacity,
                        "replay_ratio": float(sc.get("replay_ratio") or 1.0),
                        "replay_batch_size": (
                            int(sc["replay_batch_size"])
                            if sc.get("replay_batch_size") is not None
                            else None
                        ),
                        "ablation": {
                            k: sc[k]
                            for k in (
                                "policy_type",
                                "enable_risk_estimation",
                                "risk_smoothing_beta",
                                "enable_task_age",
                                "task_age_weight",
                                "min_quota_per_task",
                                "max_quota_per_task",
                                "risk_sensitivity",
                                "epsilon",
                                "update_frequency",
                                "enable_dynamic_rebalancing",
                            )
                            if k in sc and sc[k] is not None
                        },
                    }
                    if is_raama
                    else {}
                ),
                **(
                    {
                        "ewc_strategy": ewc_strategy,
                        "ewc_lambda": ewc_lambda,
                        "fisher_samples": fisher_samples,
                        "online_decay": online_decay,
                    }
                    if is_ewc
                    else {}
                ),
                **(
                    {
                        "temperature": lwf_temperature,
                        "distill_weight": lwf_distill_weight,
                    }
                    if is_lwf
                    else {}
                ),
            },
        )
        algorithm: (
            NaiveFineTuningAlgorithm
            | ExperienceReplayAlgorithm
            | EWCAlgorithm
            | LearningWithoutForgettingAlgorithm
            | RiskAwareAdaptiveMemoryAlgorithm
        ) = (
            RiskAwareAdaptiveMemoryAlgorithm()
            if is_raama
            else (
                LearningWithoutForgettingAlgorithm()
                if is_lwf
                else (
                    EWCAlgorithm()
                    if is_ewc
                    else (ExperienceReplayAlgorithm() if is_er else NaiveFineTuningAlgorithm())
                )
            )
        )
        algorithm.initialize(run_cfg, {})
        if is_raama:
            alg_detail = f", memory_capacity={memory_capacity}, policy={sc.get('policy_type') or 'risk_aware'})."
        elif is_er:
            alg_detail = f", memory_capacity={memory_capacity}, strategy={selection_strategy})."
        elif is_ewc:
            alg_detail = (
                f", ewc_strategy={ewc_strategy}, ewc_lambda={ewc_lambda}, "
                f"fisher_samples={fisher_samples}, online_decay={online_decay})."
            )
        elif is_lwf:
            alg_detail = f", temperature={lwf_temperature}, distill_weight={lwf_distill_weight})."
        else:
            alg_detail = ")."
        reporter.log(
            "INFO",
            f"Initialized {algorithm_id} ONCE (model={model_id}, input_dim={input_dim}, "
            f"output_dim={output_dim}, scenario={scenario}, seed={random_seed}{alg_detail}",
        )

        task_ids = [b.task_key for b in bundles]
        eval_matrix = EvaluationMatrix(task_ids=task_ids)
        loss_matrix = EvaluationMatrix(task_ids=task_ids)
        norm_score_matrix = EvaluationMatrix(task_ids=task_ids)
        r2_matrix = EvaluationMatrix(task_ids=task_ids)
        per_task_training: list[dict[str, Any]] = []
        per_task_evals: list[dict[str, Any]] = []
        stage_summaries: list[dict[str, Any]] = []
        total_eval_seconds = 0.0
        total_checkpoint_bytes = 0

        # 3. Sequential training & historical evaluation loop
        total_tasks = len(bundles)
        for stage_idx, bundle in enumerate(bundles):
            if cancel_event.is_set():
                raise ExecutionCancelledError(f"Cancelled prior to task {stage_idx} ('{bundle.task_key}').")

            exec_ctx.start_current_task()
            research_task = ResearchTask(
                task_index=stage_idx,
                task_id=bundle.task_key,
                name=bundle.task_key,
                dataset_id=bundle.dataset_id,
            )

            x_tr, y_tr_raw = bundle.get_train_split()
            x_va, y_va_raw = bundle.get_val_split()
            y_tr = _remap_targets(y_tr_raw, bundle.label_mapping, global_mapping)
            y_va = _remap_targets(y_va_raw, bundle.label_mapping, global_mapping)

            def _on_epoch(ep: int, total_ep: int, row: dict[str, Any], _s: int = stage_idx, _k: str = bundle.task_key) -> None:
                pct = round(((_s + ep / total_ep) / total_tasks) * 90.0 + 5.0, 2)
                reporter.report_progress(
                    progress=pct,
                    stage=f"task_{_s}_epoch_{ep}",
                    description=f"Task {_s + 1}/{total_tasks} ({_k}) epoch {ep}/{total_ep}",
                )
                reporter.log(
                    "INFO",
                    f"[T{_s}:{_k}] Epoch {ep}/{total_ep} train_loss={row.get('train_loss')} "
                    f"val_loss={row.get('val_loss')}",
                )

            try:
                tr_report = algorithm.train_on_task(
                    research_task,
                    (x_tr, y_tr),
                    context={
                        "val_data": (x_va, y_va),
                        "cancel_event": cancel_event,
                        "epoch_callback": _on_epoch,
                        "output_dim": output_dim,
                        "class_labels": class_labels,
                    },
                )
                if isinstance(algorithm, (ExperienceReplayAlgorithm, RiskAwareAdaptiveMemoryAlgorithm)):
                    algorithm.after_task_complete(
                        research_task,
                        (x_tr, y_tr),
                        dataset_id=bundle.dataset_id,
                        dataset_version_id=bundle.dataset_version_id,
                    )
                else:
                    algorithm.after_task_complete(research_task, (x_tr, y_tr))
                exec_ctx.mark_current_completed()
            except Exception as exc:
                exec_ctx.mark_current_failed(str(exc))
                raise

            # Save task-boundary checkpoint (safe state_dict, weights_only=True reloadable)
            snapshot = algorithm.save_state()
            exec_ctx.shared_model_state = {"last_checkpoint": f"task_{stage_idx}_boundary.pt"}
            ckpt = save_checkpoint(
                dirs=dirs,
                settings=self._settings,
                filename=f"task_{stage_idx}_boundary.pt",
                kind=f"task_{stage_idx}",
                model_state_dict=snapshot.state_dict,
                optimizer_state_dict=None,
                epoch=epochs_per_task,
                random_seed=random_seed,
                experiment_id=context.experiment_id,
                run_id=context.run_id,
                model_id=model_id,
                task_type=task_type,
                input_dim=input_dim,
                output_dim=output_dim,
                hyperparameters={
                    "algorithm_id": algorithm_id,
                    "algorithm_version": algorithm.VERSION,
                    "completed_task_ids": snapshot.extra_metadata.get("completed_task_ids", []),
                    "current_task_position": stage_idx,
                    "memory_metadata": snapshot.memory_metadata,
                    **(
                        {"replay_buffer_state": snapshot.extra_metadata["replay_buffer_state"]}
                        if "replay_buffer_state" in snapshot.extra_metadata
                        else {}
                    ),
                    **(
                        {"ewc_state": snapshot.extra_metadata["ewc_state"]}
                        if "ewc_state" in snapshot.extra_metadata
                        else {}
                    ),
                    **(
                        {"lwf_state": snapshot.extra_metadata["lwf_state"]}
                        if "lwf_state" in snapshot.extra_metadata
                        else {}
                    ),
                    **(
                        {"raama_state": snapshot.extra_metadata["raama_state"]}
                        if "raama_state" in snapshot.extra_metadata
                        else {}
                    ),
                    "dataset_provenance": [
                        {
                            "task_key": b.task_key,
                            "dataset_id": b.dataset_id,
                            "dataset_version_id": b.dataset_version_id,
                            "checksum_sha256": b.dataset_checksum_sha256,
                        }
                        for b in bundles[: stage_idx + 1]
                    ],
                    "preprocessing": bundle.preprocessor_metadata,
                },
                label_mapping=global_mapping,
                metrics_snapshot={"stage_index": stage_idx, "train_loss": tr_report.train_loss},
            )
            self._register_artifact(run_id=context.run_id, artifact=ckpt.artifact)
            total_checkpoint_bytes += int(ckpt.artifact.size_bytes)

            per_task_training.append(
                {
                    "position": stage_idx,
                    "task_id": bundle.task_id,
                    "task_key": bundle.task_key,
                    "epochs_completed": tr_report.epochs_completed,
                    "train_loss": tr_report.train_loss,
                    "train_accuracy": tr_report.train_accuracy,
                    "duration_seconds": tr_report.duration_seconds,
                    "checkpoint_name": ckpt.artifact.name,
                    "student_checkpoint_name": ckpt.artifact.name,
                    "teacher_checkpoint_name": (
                        f"task_{stage_idx - 1}_boundary.pt" if is_lwf and stage_idx > 0 else None
                    ),
                    "distillation_applied": tr_report.metadata.get("distillation_applied", False),
                    "final_supervised_loss": tr_report.metadata.get("final_supervised_loss"),
                    "final_distill_loss": tr_report.metadata.get("final_distill_loss", 0.0),
                    "final_total_loss": tr_report.metadata.get("final_total_loss"),
                    "optimizer_policy": "fresh_optimizer_per_task",
                    "replayed_samples_during_task": tr_report.metadata.get("replayed_samples_during_task", 0),
                    "ewc_penalty_applied": tr_report.metadata.get("ewc_penalty_applied", False),
                    "final_ewc_penalty": tr_report.metadata.get("final_ewc_penalty", 0.0),
                    "fisher_estimation": (
                        algorithm._fisher_history[-1]
                        if isinstance(algorithm, EWCAlgorithm) and algorithm._fisher_history
                        else None
                    ),
                    "memory_after_task": (
                        algorithm.replay_buffer.detailed_stats(parameter_state_bytes=algorithm._parameter_bytes)
                        if isinstance(algorithm, (ExperienceReplayAlgorithm, RiskAwareAdaptiveMemoryAlgorithm))
                        else algorithm.report_memory_usage().to_dict()
                    ),
                    "epoch_history": tr_report.metadata.get("epoch_history", []),
                }
            )

            # Evaluate strictly on ALL previously learned tasks 0..stage_idx (NO future tasks!)
            eval_started = time.perf_counter()
            stage_eval_rows: list[dict[str, Any]] = []
            for eval_idx in range(stage_idx + 1):
                eb = bundles[eval_idx]
                x_ev, y_ev_raw = eb.get_test_split_for_evaluation()
                y_ev = _remap_targets(y_ev_raw, eb.label_mapping, global_mapping)
                ev_task = ResearchTask(task_index=eval_idx, task_id=eb.task_key, name=eb.task_key)
                ev_rep = algorithm.evaluate_on_task(ev_task, (x_ev, y_ev), stage_index=stage_idx)
                score = ev_rep.accuracy if task_type == "classification" else ev_rep.metadata.get("rmse")
                eval_matrix.record(stage_idx, eval_idx, ev_rep.accuracy)
                loss_matrix.record(stage_idx, eval_idx, ev_rep.loss)
                if task_type == "regression":
                    norm_score_matrix.record(stage_idx, eval_idx, ev_rep.metadata.get("normalized_score"))
                    r2_matrix.record(stage_idx, eval_idx, ev_rep.metadata.get("r2"))
                stage_eval_rows.append(
                    {
                        "stage_index": stage_idx,
                        "task_index": eval_idx,
                        "task_key": eb.task_key,
                        "accuracy": ev_rep.accuracy,
                        "loss": ev_rep.loss,
                        "sample_count": ev_rep.sample_count,
                        "score_summary": score,
                        "metrics": {k: v for k, v in ev_rep.metadata.items() if k != "confusion_matrix"},
                        "confusion_matrix": ev_rep.metadata.get("confusion_matrix"),
                    }
                )
            total_eval_seconds += time.perf_counter() - eval_started
            per_task_evals.append({"stage_index": stage_idx, "evaluations": stage_eval_rows})

            if task_type == "classification":
                sm = summarize_stage(eval_matrix.values, task_ids, stage_idx)
                mb = compute_metric_bundle(
                    eval_matrix.values,
                    task_ids=task_ids,
                    stage_index=stage_idx,
                    metric_name="accuracy",
                    metric_direction="higher_is_better",
                    task_type="classification",
                )
                stage_summaries.append(
                    {
                        "stage_index": sm.stage_index,
                        "metric_name": "accuracy",
                        "metric_direction": "higher_is_better",
                        "average_accuracy": sm.average_accuracy,
                        "backward_transfer": sm.backward_transfer,
                        "forward_transfer": sm.forward_transfer,
                        "forgetting_measure": sm.forgetting_measure,
                        "retention_best": mb["metrics"]["retention_best"]["value"] if mb["valid"] else None,
                        "retention_initial": mb["metrics"]["retention_initial"]["value"] if mb["valid"] else None,
                        "per_task_accuracy": sm.per_task_accuracy,
                        "per_task_forgetting": sm.per_task_forgetting,
                        "notes": list(sm.notes),
                    }
                )
            else:
                mb_reg = compute_metric_bundle(
                    norm_score_matrix.values,
                    task_ids=task_ids,
                    stage_index=stage_idx,
                    metric_name="normalized_rmse_score",
                    metric_direction="higher_is_better",
                    task_type="regression",
                )
                m_reg = mb_reg["metrics"] if mb_reg["valid"] else {}
                stage_summaries.append(
                    {
                        "stage_index": stage_idx,
                        "metric_name": "normalized_rmse_score",
                        "metric_direction": "higher_is_better",
                        "average_accuracy": None,
                        "average_normalized_score": m_reg.get("average_performance", {}).get("value"),
                        "backward_transfer": m_reg.get("backward_transfer", {}).get("value"),
                        "forward_transfer": m_reg.get("forward_transfer", {}).get("value"),
                        "forgetting_measure": m_reg.get("forgetting_measure", {}).get("value"),
                        "retention_best": m_reg.get("retention_best", {}).get("value"),
                        "retention_initial": m_reg.get("retention_initial", {}).get("value"),
                        "notes": [
                            "Regression uses bounded normalized score 1/(1+RMSE) (higher is better) for transfer/forgetting; raw MSE/RMSE/MAE/R^2 are preserved separately."
                        ],
                    }
                )

            if stage_idx < total_tasks - 1:
                exec_ctx.advance()

        learning_curve = (
            compute_learning_curve(eval_matrix.values)
            if task_type == "classification"
            else compute_learning_curve(norm_score_matrix.values)
        )

        # 4. Write structured artifacts & persist ResearchEvaluation row
        eval_matrix_payload = {
            "task_ids": task_ids,
            "task_type": task_type,
            "metric_name": "accuracy" if task_type == "classification" else "normalized_rmse_score",
            "metric_direction": "higher_is_better",
            "accuracy_matrix": eval_matrix.values,
            "loss_matrix": loss_matrix.values,
            "normalized_score_matrix": norm_score_matrix.values if task_type == "regression" else None,
            "r2_matrix": r2_matrix.values if task_type == "regression" else None,
            "stage_metrics": stage_summaries,
            "learning_curve": learning_curve,
        }
        mat_art = write_json_artifact(
            dirs=dirs,
            settings=self._settings,
            filename="evaluation_matrix.json",
            artifact_type="evaluation_matrix",
            payload=eval_matrix_payload,
        )
        self._register_artifact(run_id=context.run_id, artifact=mat_art)

        hist_art = write_json_artifact(
            dirs=dirs,
            settings=self._settings,
            filename="per_task_training_history.json",
            artifact_type="training_history",
            payload={"tasks": per_task_training},
        )
        self._register_artifact(run_id=context.run_id, artifact=hist_art)

        ctx_art = write_json_artifact(
            dirs=dirs,
            settings=self._settings,
            filename="sequence_execution_context.json",
            artifact_type="metadata",
            payload=exec_ctx.to_checkpoint_dict(),
        )
        self._register_artifact(run_id=context.run_id, artifact=ctx_art)

        mem_details = (
            algorithm.replay_buffer.detailed_stats(parameter_state_bytes=algorithm._parameter_bytes)
            if isinstance(algorithm, (ExperienceReplayAlgorithm, RiskAwareAdaptiveMemoryAlgorithm))
            else algorithm.report_memory_usage().to_dict()
        )
        ewc_summary = algorithm.ewc_state_summary() if isinstance(algorithm, EWCAlgorithm) else None
        lwf_summary = (
            algorithm.lwf_state_summary()
            if isinstance(algorithm, LearningWithoutForgettingAlgorithm)
            else None
        )
        raama_summary = (
            algorithm.raama_state_summary()
            if isinstance(algorithm, RiskAwareAdaptiveMemoryAlgorithm)
            else None
        )
        with self._session_factory() as db:
            db.add(
                ResearchEvaluation(
                    run_id=context.run_id,
                    protocol_id=run_cfg.protocol_id,
                    protocol_version="1.0.0",
                    algorithm_id=algorithm_id,
                    scenario=scenario,
                    memory_strategy_id=(
                        f"raama_{sc.get('policy_type') or 'risk_aware'}"
                        if is_raama
                        else (
                            "lwf_teacher_snapshot"
                            if is_lwf
                            else (
                                f"ewc_{ewc_strategy}"
                                if is_ewc
                                else (selection_strategy if is_er else "none")
                            )
                        )
                    ),
                    evaluation_matrix=(
                        norm_score_matrix.values
                        if task_type == "regression"
                        else eval_matrix.values
                    ),
                    stage_metrics=stage_summaries,
                    learning_curve=learning_curve,
                    protocol_snapshot={
                        "sequence_id": str(sequence_id),
                        "sequence_version": sequence_version,
                        "task_order": task_ids,
                        "optimizer_policy": "fresh_optimizer_per_task",
                        "model_init_count": algorithm.init_count,
                        "seed_state": seed_state.to_dict(),
                        "memory_usage": mem_details,
                        **({"ewc_state": ewc_summary} if ewc_summary is not None else {}),
                        **({"lwf_state": lwf_summary} if lwf_summary is not None else {}),
                        **({"raama_state": raama_summary} if raama_summary is not None else {}),
                    },
                )
            )
            db.commit()

        reporter.log(
            "INFO",
            f"{algorithm_id} completed across {total_tasks} tasks (model initialized {algorithm.init_count} time).",
        )

        return {
            "executor_type": "sequential_cl",
            "algorithm_id": algorithm_id,
            "algorithm_version": algorithm.VERSION,
            "is_ml_training": True,
            "is_sequential_cl": True,
            "orchestration_test_only": False,
            "metrics_source": "measured_sequential_pytorch",
            "scenario": scenario,
            "sequence_id": str(sequence_id),
            "sequence_version": sequence_version,
            "model_id": model_id,
            "model_init_count": algorithm.init_count,
            "optimizer_policy": "fresh_optimizer_per_task",
            "task_ids": task_ids,
            "task_type": task_type,
            "class_labels": class_labels,
            "device_used": str(algorithm._device),
            "memory_usage": mem_details,
            "resources": {
                "training_duration_seconds": round(
                    sum(float(p.get("duration_seconds") or 0.0) for p in per_task_training), 4
                ),
                "evaluation_duration_seconds": round(total_eval_seconds, 4),
                "checkpoint_bytes_total": total_checkpoint_bytes,
                "parameter_count": algorithm._parameter_count,
                "parameter_state_bytes": algorithm._parameter_bytes,
                "replay_memory_bytes": int(mem_details.get("estimated_bytes", 0)) if (is_er or is_raama) else 0,
                "ewc_state_bytes": int(ewc_summary.get("ewc_state_bytes", 0)) if ewc_summary else 0,
                "teacher_state_bytes": int(lwf_summary.get("teacher_state_bytes", 0)) if lwf_summary else 0,
                "samples_stored": int(mem_details.get("samples_stored", 0)),
            },
            **({"ewc_state": ewc_summary} if ewc_summary is not None else {}),
            **({"lwf_state": lwf_summary} if lwf_summary is not None else {}),
            **({"raama_state": raama_summary} if raama_summary is not None else {}),
            "per_task_training": per_task_training,
            "per_task_evaluations": per_task_evals,
            "accuracy_matrix": eval_matrix.values,
            "loss_matrix": loss_matrix.values,
            "normalized_score_matrix": norm_score_matrix.values if task_type == "regression" else None,
            "r2_matrix": r2_matrix.values if task_type == "regression" else None,
            "stage_metrics": stage_summaries,
            "learning_curve": learning_curve,
            "note": (
                f"Measured Learning without Forgetting (T={lwf_temperature}, alpha={lwf_distill_weight}) using frozen teacher snapshot and current-task inputs only."
                if is_lwf
                else (
                    f"Measured Elastic Weight Consolidation ({ewc_strategy}, lambda={ewc_lambda}) run using diagonal empirical Fisher from training data only and fresh optimizer per task."
                    if is_ewc
                    else (
                        f"Measured Risk-Aware Adaptive Memory Allocation (RAAMA, policy={sc.get('policy_type') or 'risk_aware'}, B={memory_capacity}) with bounded adaptive replay buffer and fresh optimizer per task."
                        if is_raama
                        else (
                            "Measured Experience Replay run with bounded replay buffer and fresh optimizer per task."
                            if is_er
                            else "Measured Naive Fine-tuning sequential baseline with fresh optimizer per task and zero anti-forgetting mitigation."
                        )
                    )
                )
            ),
        }
