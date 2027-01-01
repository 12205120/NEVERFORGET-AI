"""Phase 3.9 REST routes for experiment matrix preview, RQs, and resumable validation reports."""

from typing import Any

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.research.evaluation.benchmarks import get_benchmark
from app.research.evaluation.validation_suite import (
    RESEARCH_QUESTIONS,
    ExperimentMatrixSpec,
    analyze_failures,
    generate_task_orderings,
    preview_experiment_matrix,
    validate_risk_estimator_causally,
)


router = APIRouter(
    prefix="/evaluation/validation",
    tags=["Phase 3.9 Validation, Robustness & Failure Analysis"],
)


class MatrixPreviewRequest(BaseModel):
    benchmark_id: str = Field(default="synthetic_domain_il_heterogeneous_3task")
    algorithms: list[str] = Field(
        default_factory=lambda: [
            "naive_finetuning",
            "experience_replay",
            "ewc",
            "learning_without_forgetting",
            "risk_aware_adaptive_memory",
        ]
    )
    memory_budgets: list[int] = Field(default_factory=lambda: [15, 30, 60])
    seeds: list[int] = Field(default_factory=lambda: [42, 43, 44, 45, 46, 47, 48, 49])
    ablations: list[str] = Field(default_factory=lambda: ["default"])
    model_id: str = Field(default="simple_mlp")
    max_auto_runs: int = Field(default=200, ge=1, le=2000)


class RiskCausalCheckRequest(BaseModel):
    observations: list[dict[str, Any]]


class FailureAnalysisRequest(BaseModel):
    raama_runs: list[dict[str, Any]]
    uniform_runs: list[dict[str, Any]] = Field(default_factory=list)
    order_summary: dict[str, dict[str, Any]] | None = None


@router.get("/research-questions", status_code=status.HTTP_200_OK)
def get_research_questions() -> list[dict[str, str]]:
    return RESEARCH_QUESTIONS


@router.get("/task-orders/{num_tasks}", status_code=status.HTTP_200_OK)
def get_task_orders(num_tasks: int, seed: int = 42, max_permutations: int = 4) -> list[dict[str, Any]]:
    if num_tasks < 2 or num_tasks > 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="num_tasks must be between 2 and 10.",
        )
    return generate_task_orderings(num_tasks, seed=seed, max_permutations=min(12, max(1, max_permutations)))


@router.post("/matrix/preview", status_code=status.HTTP_200_OK)
def preview_matrix(payload: MatrixPreviewRequest) -> dict[str, Any]:
    try:
        bench = get_benchmark(payload.benchmark_id)
        num_tasks = len(bench.task_names)
    except KeyError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    spec = ExperimentMatrixSpec(
        benchmark_id=payload.benchmark_id,
        algorithms=tuple(payload.algorithms),
        memory_budgets=tuple(payload.memory_budgets),
        seeds=tuple(payload.seeds),
        ablations=tuple(payload.ablations),
        model_id=payload.model_id,
        max_auto_runs=payload.max_auto_runs,
    )
    return preview_experiment_matrix(spec, num_tasks=num_tasks)


@router.post("/risk-estimator/validate-causal", status_code=status.HTTP_200_OK)
def validate_risk_endpoint(payload: RiskCausalCheckRequest) -> dict[str, Any]:
    return validate_risk_estimator_causally(payload.observations)


@router.post("/failure-analysis", status_code=status.HTTP_200_OK)
def failure_analysis_endpoint(payload: FailureAnalysisRequest) -> dict[str, Any]:
    return analyze_failures(
        raama_runs=payload.raama_runs,
        uniform_runs=payload.uniform_runs,
        order_summary=payload.order_summary,
    )
