"""Deterministic unit & API tests for Phase 3.9 Validation, Causal Risk & Failure Analysis."""

from fastapi.testclient import TestClient
import pytest

from app.research.evaluation.validation_suite import (
    RESEARCH_QUESTIONS,
    ExperimentMatrixSpec,
    analyze_failures,
    build_validation_report,
    generate_task_orderings,
    preview_experiment_matrix,
    validate_risk_estimator_causally,
    validation_report_to_csv,
)


def test_task_ordering_generation_determinism_and_uniqueness() -> None:
    o1 = generate_task_orderings(3, seed=42, max_permutations=4)
    o2 = generate_task_orderings(3, seed=42, max_permutations=4)
    assert o1 == o2
    assert o1[0] == {"order_id": "original", "indices": [0, 1, 2]}
    assert o1[1] == {"order_id": "reversed", "indices": [2, 1, 0]}
    tuples = [tuple(x["indices"]) for x in o1]
    assert len(tuples) == len(set(tuples))


def test_experiment_matrix_preview_and_safety_guard() -> None:
    spec = ExperimentMatrixSpec(
        benchmark_id="synthetic_domain_il_heterogeneous_3task",
        algorithms=("naive_finetuning", "experience_replay", "risk_aware_adaptive_memory"),
        memory_budgets=(12, 24),
        seeds=(42, 43),
        ablations=("default", "uniform"),
        max_auto_runs=20,
    )
    pv = preview_experiment_matrix(spec, num_tasks=3)
    # 4 orders * 2 seeds * (1 nft + 2 er budgets + 2*2 raama) = 8 * 7 = 56
    assert pv["total_runs"] == 56
    assert pv["exceeds_safety_limit"] is True
    assert pv["warning"] is not None
    assert len(pv["research_questions"]) == 7


def test_causal_risk_validator_spearman_pearson_and_hit_rate() -> None:
    obs = [
        {"seed": 1, "stage_s": 1, "task_id": "t0", "estimated_risk_at_stage_s": 0.4, "subsequent_forgetting_at_s_plus_1": 0.5},
        {"seed": 1, "stage_s": 1, "task_id": "t1", "estimated_risk_at_stage_s": 0.1, "subsequent_forgetting_at_s_plus_1": 0.1},
        {"seed": 2, "stage_s": 1, "task_id": "t0", "estimated_risk_at_stage_s": 0.35, "subsequent_forgetting_at_s_plus_1": 0.42},
        {"seed": 2, "stage_s": 1, "task_id": "t1", "estimated_risk_at_stage_s": 0.05, "subsequent_forgetting_at_s_plus_1": 0.08},
    ]
    res = validate_risk_estimator_causally(obs)
    assert res["status"] == "available"
    assert res["is_strictly_causal"] is True
    assert res["spearman_rho"] == pytest.approx(1.0)
    assert res["top_risk_hit_rate"] == pytest.approx(1.0)

    # Insufficient data returns explicit unavailable (never fake 0.0)
    tiny = validate_risk_estimator_causally(obs[:2])
    assert tiny["status"] == "unavailable"
    assert tiny["spearman_rho"] is None


def test_failure_analyzer_flags_all_modes_and_report_16_sections() -> None:
    raama_runs = [
        {"seed": 1, "A_final": 0.65, "samples_stored": 25, "budget": 30, "runtime": 1.5, "final_counts": {"t0": 20, "t1": 3, "t2": 2}},
        {"seed": 2, "A_final": 0.78, "samples_stored": 30, "budget": 30, "runtime": 1.6, "final_counts": {"t0": 15, "t1": 10, "t2": 5}},
    ]
    unif_runs = [
        {"seed": 1, "A_final": 0.73, "samples_stored": 30, "budget": 30, "runtime": 1.0},
        {"seed": 2, "A_final": 0.74, "samples_stored": 30, "budget": 30, "runtime": 1.0},
    ]
    fa = analyze_failures(
        raama_runs=raama_runs,
        uniform_runs=unif_runs,
        order_summary={"orig": {"A_final_mean": 0.75}, "rev": {"A_final_mean": 0.65}},
    )
    modes = {f["mode"] for f in fa["findings"]}
    assert "underperforms_uniform" in modes
    assert "over_concentration" in modes
    assert "eviction_irreversibility_under_utilization" in modes
    assert "high_seed_instability" in modes
    assert "overhead_exceeds_benefit" in modes
    assert "task_order_sensitivity" in modes

    report = build_validation_report(
        suite_id="test_s1",
        benchmark={"benchmark_id": "syn"},
        matrix_preview={"total_runs": 4},
        baseline_comparison={"naive_finetuning": {"A_mean": 0.55, "n_valid": 2}},
        memory_budget_sweep=[{"algorithm_id": "raama", "budget": 30, "A_mean": 0.72, "n_valid": 2}],
        task_order_analysis={},
        ablation_results={"uniform": {"A_mean": 0.73, "n_valid": 2}},
        risk_estimator_validation={"status": "unavailable"},
        statistical_comparisons=[],
        computational_overhead={},
        failure_analysis=fa,
        failed_runs=[],
        environment={"torch": "2.16.0+cpu"},
    )
    assert len(report["sections"]) == 16
    csv_out = validation_report_to_csv(report)
    assert "budget_sweep,raama_B30" in csv_out


def test_validation_api_endpoints(api_client: TestClient) -> None:
    rqs = api_client.get("/api/v1/evaluation/validation/research-questions")
    assert rqs.status_code == 200
    assert len(rqs.json()) == len(RESEARCH_QUESTIONS) == 7

    ords = api_client.get("/api/v1/evaluation/validation/task-orders/3?max_permutations=4")
    assert ords.status_code == 200
    assert len(ords.json()) == 4

    pv = api_client.post(
        "/api/v1/evaluation/validation/matrix/preview",
        json={"benchmark_id": "synthetic_domain_il_heterogeneous_3task", "seeds": [42, 43]},
    )
    assert pv.status_code == 200
    assert pv.json()["total_runs"] > 0

    bad = api_client.post("/api/v1/evaluation/validation/matrix/preview", json={"benchmark_id": "missing"})
    assert bad.status_code == 404
