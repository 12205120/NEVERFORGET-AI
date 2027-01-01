"""Versioned Phase 3.7 Unified Evaluation, Statistical Comparison & Benchmark APIs."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import itertools
import threading
import time
from typing import Any
import uuid

from fastapi import APIRouter, HTTPException, Query, Response, status
import numpy as np
from pydantic import BaseModel, Field

from app.ml.model_registry import build_model
from app.ml.random_state import configure_random_seed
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
from app.research.evaluation.benchmarks import (
    generate_benchmark_data,
    get_benchmark,
    list_benchmarks,
)
from app.research.evaluation.comparison_validator import validate_fair_comparison
from app.research.evaluation.orchestrator import EvaluationMatrix
from app.research.evaluation.report_generator import build_research_report, report_to_csv
from app.research.evaluation.statistical_analysis import (
    aggregate_seed_values,
    apply_holm_bonferroni,
    paired_comparison,
)
from app.research.metrics.definitions import compute_metric_bundle
from app.research.tasks.task_definition import ResearchTask


router = APIRouter(prefix="/evaluation", tags=["Unified Evaluation & Scientific Comparison"])

# Lightweight in-process executor for non-blocking repeated-seed benchmark jobs
_BENCHMARK_EXECUTOR = ThreadPoolExecutor(max_workers=1, thread_name_prefix="nf-eval")
_JOBS_LOCK = threading.Lock()
_JOBS: dict[str, dict[str, Any]] = {}


class MetricComputeRequest(BaseModel):
    matrix: list[list[float | None]]
    task_ids: list[str] | None = None
    stage_index: int | None = None
    metric_name: str = Field(default="accuracy", min_length=1, max_length=64)
    metric_direction: str = Field(default="higher_is_better", max_length=24)
    task_type: str = Field(default="classification", max_length=24)
    baseline_scores: list[float | None] | None = None
    clamp_forgetting: bool = False


class ComparisonValidateRequest(BaseModel):
    runs: list[dict[str, Any]]


class RepeatedSeedBenchmarkRequest(BaseModel):
    benchmark_id: str = Field(default="synthetic_domain_il_shifted_2task")
    algorithms: list[str] = Field(
        default_factory=lambda: [
            "naive_finetuning",
            "experience_replay",
            "ewc",
            "learning_without_forgetting",
        ]
    )
    seeds: list[int] = Field(default_factory=lambda: [42, 43, 44], min_length=1, max_length=20)
    epochs_per_task: int | None = Field(default=None, ge=1, le=100)
    batch_size: int | None = Field(default=None, ge=1, le=256)
    learning_rate: float | None = Field(default=None, gt=0.0, le=5.0)
    memory_capacity: int = Field(default=20, ge=1, le=1000)
    ewc_strategy: str = Field(default="separate", max_length=24)
    ewc_lambda: float = Field(default=100.0, ge=0.0, le=1_000_000.0)
    lwf_temperature: float = Field(default=2.0, gt=0.0, le=100.0)
    lwf_distill_weight: float = Field(default=0.5, ge=0.0, le=1000.0)
    raama_policy: str = Field(default="risk_aware", max_length=24)
    raama_sensitivity: float = Field(default=1.0, ge=0.0, le=10.0)
    raama_smoothing_beta: float = Field(default=0.5, ge=0.0, lt=1.0)
    research_question: str = Field(
        default="How do Naive FT, ER, EWC, and LwF compare on retention, forgetting, and resource cost under identical conditions?"
    )
    hypothesis: str | None = None


def _execute_benchmark_job(job_id: str, req: RepeatedSeedBenchmarkRequest) -> None:
    try:
        spec = get_benchmark(req.benchmark_id)
        epochs = req.epochs_per_task or spec.default_epochs_per_task
        batch_size = req.batch_size or spec.default_batch_size
        lr = req.learning_rate or spec.default_learning_rate

        unsupported = [a for a in req.algorithms if a not in spec.supported_algorithms]
        if unsupported:
            raise ValueError(
                f"Algorithm(s) {unsupported} are incompatible with benchmark '{spec.benchmark_id}'. "
                f"Supported: {list(spec.supported_algorithms)}."
            )

        all_runs: list[dict[str, Any]] = []
        failed_runs: list[dict[str, Any]] = []
        total_steps = len(req.seeds) * len(req.algorithms)
        done_steps = 0

        for seed in req.seeds:
            configure_random_seed(seed, deterministic=True)
            base = build_model(
                model_id=spec.default_model_id,
                task_type=spec.task_type,
                input_dim=spec.input_dim,
                output_dim=spec.output_dim,
                hyperparameters=dict(spec.default_model_hyperparameters),
            )
            init_state = {k: v.detach().cpu().clone() for k, v in base.state_dict().items()}
            splits = generate_benchmark_data(spec.benchmark_id, seed)
            task_ids = list(spec.task_names)

            for alg_id in req.algorithms:
                try:
                    extra_hp: dict[str, Any] = {}
                    mem_strategy = "none"
                    mem_budget: int | None = None
                    if alg_id == "experience_replay":
                        extra_hp = {
                            "memory_capacity": req.memory_capacity,
                            "selection_strategy": "reservoir_sampling",
                            "replay_ratio": 0.5,
                        }
                        mem_strategy = "reservoir_sampling"
                        mem_budget = req.memory_capacity
                    elif alg_id == "ewc":
                        extra_hp = {
                            "ewc_strategy": req.ewc_strategy,
                            "ewc_lambda": req.ewc_lambda,
                            "online_decay": 0.9,
                        }
                        mem_strategy = f"ewc_{req.ewc_strategy}"
                    elif alg_id == "learning_without_forgetting":
                        extra_hp = {
                            "temperature": req.lwf_temperature,
                            "distill_weight": req.lwf_distill_weight,
                        }
                        mem_strategy = "lwf_teacher_snapshot"
                    elif alg_id == "risk_aware_adaptive_memory":
                        extra_hp = {
                            "memory_capacity": req.memory_capacity,
                            "replay_ratio": 0.5,
                            "policy_type": req.raama_policy,
                            "risk_sensitivity": req.raama_sensitivity,
                            "risk_smoothing_beta": req.raama_smoothing_beta,
                        }
                        mem_strategy = f"raama_{req.raama_policy}"
                        mem_budget = req.memory_capacity

                    cfg = ResearchRunConfig(
                        experiment_name=f"{spec.benchmark_id}:{alg_id}:s{seed}",
                        protocol_id=f"standard_{spec.scenario.replace('_incremental', '_il')}_v1",
                        algorithm_id=alg_id,
                        scenario=ContinualScenario(spec.scenario),
                        task_sequence_id=spec.benchmark_id,
                        dataset_id=None,
                        model_id=spec.default_model_id,
                        random_seed=seed,
                        deterministic=True,
                        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
                        memory_strategy_id=mem_strategy,
                        memory_budget_samples=mem_budget,
                        epochs_per_task=epochs,
                        batch_size=batch_size,
                        learning_rate=lr,
                        algorithm_hyperparameters={
                            "task_type": spec.task_type,
                            "input_dim": spec.input_dim,
                            "output_dim": spec.output_dim,
                            "optimizer": "adam",
                            "device": "cpu",
                            "class_labels": list(spec.class_labels) if spec.class_labels else None,
                            "model_hyperparameters": dict(spec.default_model_hyperparameters),
                            **extra_hp,
                        },
                    )
                    alg: Any = (
                        NaiveFineTuningAlgorithm()
                        if alg_id == "naive_finetuning"
                        else (
                            ExperienceReplayAlgorithm()
                            if alg_id == "experience_replay"
                            else (
                                EWCAlgorithm()
                                if alg_id == "ewc"
                                else (
                                    LearningWithoutForgettingAlgorithm()
                                    if alg_id == "learning_without_forgetting"
                                    else RiskAwareAdaptiveMemoryAlgorithm()
                                )
                            )
                        )
                    )
                    t_train = 0.0
                    t_eval = 0.0
                    t0_wall = time.perf_counter()
                    alg.initialize(cfg, init_state)
                    mat = EvaluationMatrix(task_ids=task_ids)

                    for s_idx, (tr, va, _te) in enumerate(splits):
                        rt = ResearchTask(s_idx, task_ids[s_idx], task_ids[s_idx])
                        ts = time.perf_counter()
                        alg.train_on_task(
                            rt,
                            tr,
                            context={
                                "val_data": va,
                                "output_dim": spec.output_dim,
                                "class_labels": list(spec.class_labels) if spec.class_labels else None,
                            },
                        )
                        if alg_id in {"experience_replay", "risk_aware_adaptive_memory"}:
                            alg.after_task_complete(rt, tr, dataset_id=spec.benchmark_id, dataset_version_id="v1")
                        else:
                            alg.after_task_complete(rt, tr)
                        t_train += time.perf_counter() - ts

                        es = time.perf_counter()
                        for e_idx in range(s_idx + 1):
                            ert = ResearchTask(e_idx, task_ids[e_idx], task_ids[e_idx])
                            ev = alg.evaluate_on_task(ert, splits[e_idx][2], stage_index=s_idx)
                            score = (
                                ev.accuracy
                                if spec.task_type == "classification"
                                else ev.metadata.get("normalized_score")
                            )
                            mat.record(s_idx, e_idx, score)
                        t_eval += time.perf_counter() - es

                    total_sec = time.perf_counter() - t0_wall
                    bundle = compute_metric_bundle(
                        mat.values,
                        task_ids=task_ids,
                        metric_name=spec.metric_name,
                        metric_direction=spec.metric_direction,
                        task_type=spec.task_type,
                    )
                    mem = alg.report_memory_usage().to_dict()
                    m = bundle["metrics"]
                    all_runs.append(
                        {
                            "run_id": f"{job_id}:{alg_id}:s{seed}",
                            "algorithm_id": alg_id,
                            "sequence_id": spec.benchmark_id,
                            "sequence_version": 1,
                            "scenario": spec.scenario,
                            "task_type": spec.task_type,
                            "metric_name": spec.metric_name,
                            "metric_direction": spec.metric_direction,
                            "model_id": spec.default_model_id,
                            "model_init_policy": ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT.value,
                            "optimizer_policy": "fresh_optimizer_per_task",
                            "epochs_per_task": epochs,
                            "batch_size": batch_size,
                            "learning_rate": lr,
                            "random_seed": seed,
                            "dataset_checksums": [f"synthetic:{spec.benchmark_id}:v1"],
                            "matrix": mat.values,
                            "learning_curve": bundle["learning_curve"],
                            "metrics": {k: v["value"] for k, v in m.items()},
                            "memory_usage": mem,
                            "resources": {
                                "runtime_seconds": round(total_sec, 4),
                                "training_seconds": round(t_train, 4),
                                "evaluation_seconds": round(t_eval, 4),
                                "parameter_state_bytes": mem["parameter_state_bytes"],
                                "extra_state_bytes": mem["estimated_bytes"],
                                "samples_stored": mem["samples_stored"],
                            },
                            "status": "completed",
                        }
                    )
                except Exception as exc:
                    failed_runs.append(
                        {
                            "algorithm_id": alg_id,
                            "random_seed": seed,
                            "status": "failed",
                            "error": str(exc),
                        }
                    )

                done_steps += 1
                with _JOBS_LOCK:
                    if job_id in _JOBS:
                        _JOBS[job_id]["progress"] = round((done_steps / max(1, total_steps)) * 100.0, 1)

        # Fair comparison validation
        fair_check = validate_fair_comparison(all_runs)

        # Aggregate metrics & resources per algorithm
        agg_metrics: dict[str, dict[str, Any]] = {}
        resources_summary: dict[str, dict[str, Any]] = {}
        metric_keys = [
            "average_performance",
            "backward_transfer",
            "forgetting_measure",
            "retention_best",
            "retention_initial",
        ]
        for alg_id in req.algorithms:
            sub = [r for r in all_runs if r["algorithm_id"] == alg_id]
            agg_metrics[alg_id] = {
                mk: aggregate_seed_values(
                    [r["metrics"].get(mk) for r in sub],
                    total_attempted=len(req.seeds),
                )
                for mk in metric_keys
            }
            if sub:
                resources_summary[alg_id] = {
                    "mean_runtime_seconds": round(float(np.mean([r["resources"]["runtime_seconds"] for r in sub])), 4),
                    "mean_training_seconds": round(float(np.mean([r["resources"]["training_seconds"] for r in sub])), 4),
                    "mean_evaluation_seconds": round(float(np.mean([r["resources"]["evaluation_seconds"] for r in sub])), 4),
                    "parameter_state_bytes": sub[0]["resources"]["parameter_state_bytes"],
                    "extra_state_bytes": sub[0]["resources"]["extra_state_bytes"],
                    "samples_stored": sub[0]["resources"]["samples_stored"],
                }

        # Pairwise SciPy comparisons + Holm-Bonferroni correction on average_performance
        raw_pairs: list[dict[str, Any]] = []
        for alg_a, alg_b in itertools.combinations(req.algorithms, 2):
            map_a = {r["random_seed"]: r["metrics"].get("average_performance") for r in all_runs if r["algorithm_id"] == alg_a}
            map_b = {r["random_seed"]: r["metrics"].get("average_performance") for r in all_runs if r["algorithm_id"] == alg_b}
            raw_pairs.append(
                paired_comparison(
                    label_a=alg_a,
                    label_b=alg_b,
                    values_by_seed_a=map_a,
                    values_by_seed_b=map_b,
                    metric_name=spec.metric_name,
                    metric_direction=spec.metric_direction,
                )
            )
        corrected_pairs = apply_holm_bonferroni(raw_pairs)

        # Average matrices per algorithm (preserving None strictly!)
        mean_matrices: dict[str, list[list[float | None]]] = {}
        for alg_id in req.algorithms:
            sub = [r for r in all_runs if r["algorithm_id"] == alg_id]
            n_t = len(spec.task_names)
            m_out: list[list[float | None]] = []
            for i in range(n_t):
                row: list[float | None] = []
                for j in range(n_t):
                    vals = [r["matrix"][i][j] for r in sub if r["matrix"][i][j] is not None]
                    row.append(round(float(np.mean(vals)), 4) if vals else None)
                m_out.append(row)
            mean_matrices[alg_id] = m_out

        import torch  # noqa: PLC0415

        report = build_research_report(
            research_question=req.research_question,
            hypothesis=req.hypothesis,
            benchmark=spec.to_dict(),
            dataset_provenance=[
                {
                    "source": spec.data_source,
                    "benchmark_id": spec.benchmark_id,
                    "version": "1",
                }
            ],
            algorithms_compared=[
                {
                    "algorithm_id": a,
                    "hyperparameters": (
                        {"memory_capacity": req.memory_capacity, "selection_strategy": "reservoir_sampling", "replay_ratio": 0.5}
                        if a == "experience_replay"
                        else (
                            {"ewc_strategy": req.ewc_strategy, "ewc_lambda": req.ewc_lambda}
                            if a == "ewc"
                            else (
                                {"temperature": req.lwf_temperature, "distill_weight": req.lwf_distill_weight}
                                if a == "learning_without_forgetting"
                                else {}
                            )
                        )
                    ),
                }
                for a in req.algorithms
            ],
            reproducibility={
                "seeds": list(req.seeds),
                "deterministic": True,
                "epochs_per_task": epochs,
                "batch_size": batch_size,
                "learning_rate": lr,
                "optimizer_policy": "fresh_optimizer_per_task",
                "model_init_policy": ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT.value,
                "torch_version": torch.__version__,
                "cuda_available": bool(torch.cuda.is_available()),
            },
            fair_comparison=fair_check,
            aggregate_metrics=agg_metrics,
            statistical_comparisons=corrected_pairs,
            resource_measurements=resources_summary,
            failed_or_incomplete_runs=failed_runs,
        )

        with _JOBS_LOCK:
            _JOBS[job_id].update(
                {
                    "status": "completed",
                    "progress": 100.0,
                    "finished_at": datetime.now(timezone.utc).isoformat(),
                    "fair_comparison": fair_check,
                    "aggregate_metrics": agg_metrics,
                    "statistical_comparisons": corrected_pairs,
                    "resource_measurements": resources_summary,
                    "mean_matrices": mean_matrices,
                    "task_ids": list(spec.task_names),
                    "runs": all_runs,
                    "failed_runs": failed_runs,
                    "report": report,
                }
            )
    except Exception as exc:
        with _JOBS_LOCK:
            _JOBS[job_id].update(
                {
                    "status": "failed",
                    "error": str(exc),
                    "finished_at": datetime.now(timezone.utc).isoformat(),
                }
            )


@router.get("/benchmarks", status_code=status.HTTP_200_OK, summary="List Benchmark Definitions")
def get_benchmarks() -> list[dict[str, Any]]:
    return [b.to_dict() for b in list_benchmarks()]


@router.get("/benchmarks/jobs", status_code=status.HTTP_200_OK, summary="List Repeated-Seed Benchmark Jobs")
def list_benchmark_jobs() -> list[dict[str, Any]]:
    with _JOBS_LOCK:
        return [
            {
                "job_id": j["job_id"],
                "benchmark_id": j["benchmark_id"],
                "algorithms": j["algorithms"],
                "seeds": j["seeds"],
                "status": j["status"],
                "progress": j["progress"],
                "created_at": j["created_at"],
                "finished_at": j["finished_at"],
                "error": j.get("error"),
            }
            for j in sorted(_JOBS.values(), key=lambda x: x["created_at"], reverse=True)
        ]


@router.get("/benchmarks/jobs/{job_id}", status_code=status.HTTP_200_OK, summary="Get Benchmark Job Status & Results")
def get_benchmark_job(job_id: str) -> dict[str, Any]:
    with _JOBS_LOCK:
        job = _JOBS.get(job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Benchmark job '{job_id}' not found.")
    return job


@router.get("/benchmarks/jobs/{job_id}/export", summary="Export Research Report (JSON or CSV)")
def export_benchmark_report(
    job_id: str,
    fmt: str = Query(default="json", alias="format", pattern="^(json|csv)$"),
) -> Response:
    with _JOBS_LOCK:
        job = _JOBS.get(job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Benchmark job '{job_id}' not found.")
    if job.get("status") != "completed" or "report" not in job:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Report is only available after the benchmark job completes.",
        )
    if fmt == "csv":
        return Response(
            content=report_to_csv(job["report"]),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="neverforget-report-{job_id[:8]}.csv"'},
        )
    import json  # noqa: PLC0415

    return Response(
        content=json.dumps(job["report"], indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="neverforget-report-{job_id[:8]}.json"'},
    )


@router.get("/benchmarks/{benchmark_id}", status_code=status.HTTP_200_OK, summary="Get Benchmark Definition")
def get_benchmark_detail(benchmark_id: str) -> dict[str, Any]:
    try:
        return get_benchmark(benchmark_id).to_dict()
    except KeyError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("/metrics/compute", status_code=status.HTTP_200_OK, summary="Compute Validated Continual-Learning Metrics")
def compute_metrics_endpoint(payload: MetricComputeRequest) -> dict[str, Any]:
    result = compute_metric_bundle(
        payload.matrix,
        task_ids=payload.task_ids,
        stage_index=payload.stage_index,
        metric_name=payload.metric_name,
        metric_direction=payload.metric_direction,
        task_type=payload.task_type,
        baseline_scores=payload.baseline_scores,
        clamp_forgetting=payload.clamp_forgetting,
    )
    if not result["valid"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result["validation"])
    return result


@router.post("/comparisons/validate", status_code=status.HTTP_200_OK, summary="Validate Fair Comparison Protocol")
def validate_comparison_endpoint(payload: ComparisonValidateRequest) -> dict[str, Any]:
    return validate_fair_comparison(payload.runs)


@router.post("/benchmarks/run", status_code=status.HTTP_202_ACCEPTED, summary="Submit Background Repeated-Seed Benchmark")
def submit_benchmark_run(payload: RepeatedSeedBenchmarkRequest) -> dict[str, Any]:
    try:
        spec = get_benchmark(payload.benchmark_id)
    except KeyError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    unsupported = [a for a in payload.algorithms if a not in spec.supported_algorithms]
    if unsupported:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Algorithm(s) {unsupported} are incompatible with benchmark '{spec.benchmark_id}'. "
                f"Supported: {list(spec.supported_algorithms)}."
            ),
        )

    job_id = str(uuid.uuid4())
    with _JOBS_LOCK:
        _JOBS[job_id] = {
            "job_id": job_id,
            "benchmark_id": payload.benchmark_id,
            "algorithms": list(payload.algorithms),
            "seeds": list(payload.seeds),
            "status": "queued",
            "progress": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "finished_at": None,
            "error": None,
        }
    _BENCHMARK_EXECUTOR.submit(_execute_benchmark_job, job_id, payload)
    return {"job_id": job_id, "status": "queued", "benchmark_id": payload.benchmark_id}
