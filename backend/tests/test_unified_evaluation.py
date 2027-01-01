"""Deterministic tests for Phase 3.7 Unified Evaluation, SciPy Statistics, Fair Comparison & Reports."""

import math
import time

from fastapi.testclient import TestClient
import numpy as np
import pytest
from scipy import stats

from app.ml.metrics import compute_regression_metrics
from app.research.evaluation.benchmarks import (
    generate_benchmark_data,
    get_benchmark,
    list_benchmarks,
)
from app.research.evaluation.comparison_validator import validate_fair_comparison
from app.research.evaluation.report_generator import build_research_report, report_to_csv
from app.research.evaluation.statistical_analysis import (
    aggregate_seed_values,
    apply_holm_bonferroni,
    paired_comparison,
)
from app.research.metrics.definitions import (
    compute_metric_bundle,
    compute_retention_measure,
    validate_evaluation_matrix,
)


def test_hand_calculated_metrics_missing_values_single_task_and_direction() -> None:
    # Hand-calculated 3-task matrix with intermediate peak on Task 0 (0.8 -> 0.9 -> 0.6)
    mat: list[list[float | None]] = [
        [0.80, 0.25, None],
        [0.90, 0.85, 0.30],
        [0.60, 0.70, 0.90],
    ]
    b = compute_metric_bundle(
        mat,
        task_ids=["t0", "t1", "t2"],
        baseline_scores=[0.20, 0.20, 0.20],
    )
    assert b["valid"] is True
    assert b["metrics"]["average_performance"]["value"] == pytest.approx((0.60 + 0.70 + 0.90) / 3, abs=1e-6)
    assert b["metrics"]["backward_transfer"]["value"] == pytest.approx(-0.175, abs=1e-6)
    assert b["metrics"]["forgetting_measure"]["value"] == pytest.approx(0.225, abs=1e-6)
    assert b["metrics"]["forward_transfer"]["value"] == pytest.approx(0.075, abs=1e-6)
    # Retention best: mean(0.60/0.90, 0.70/0.85)
    assert b["metrics"]["retention_best"]["value"] == pytest.approx(((0.60 / 0.90) + (0.70 / 0.85)) / 2, abs=1e-5)
    # Retention initial: mean(0.60/0.80, 0.70/0.85)
    assert b["metrics"]["retention_initial"]["value"] == pytest.approx(((0.60 / 0.80) + (0.70 / 0.85)) / 2, abs=1e-5)

    # Zero denominator returns explicit unavailable (NEVER 0.0)
    z_ret = compute_retention_measure([[0.0, None], [0.5, 0.8]], 1, mode="initial")
    assert z_ret["status"] == "unavailable"
    assert z_ret["value"] is None

    # Single-task matrix: BWT/F/FWT/Retention MUST be unavailable
    one = compute_metric_bundle([[0.75]], task_ids=["only"])
    assert one["valid"] is True
    assert one["metrics"]["average_performance"]["value"] == pytest.approx(0.75)
    for k in ("backward_transfer", "forgetting_measure", "forward_transfer", "retention_best"):
        assert one["metrics"][k]["status"] == "unavailable"
        assert one["metrics"][k]["value"] is None

    # Lower-is-better RMSE direction orientation: RMSE rises 0.2 -> 0.5 => forgetting > 0, BWT < 0
    reg_mat: list[list[float | None]] = [[0.2, None], [0.5, 0.3]]
    rb = compute_metric_bundle(reg_mat, metric_name="rmse", metric_direction="lower_is_better", task_type="regression")
    assert rb["metrics"]["backward_transfer"]["value"] == pytest.approx(-0.3, abs=1e-6)
    assert rb["metrics"]["forgetting_measure"]["value"] == pytest.approx(0.3, abs=1e-6)

    # Validation rejects non-finite, ragged, and invalid directions
    assert validate_evaluation_matrix([[float("nan")]])["valid"] is False
    assert validate_evaluation_matrix([[0.5], [0.5, 0.5]])["valid"] is False
    assert validate_evaluation_matrix([[0.5]], metric_direction="sideways")["valid"] is False
    assert validate_evaluation_matrix([[0.5, None], [0.5, 0.5]], task_ids=["only_one"])["valid"] is False


def test_regression_r2_and_zero_variance_edge_case() -> None:
    perfect = compute_regression_metrics(
        y_true=np.array([1.0, 2.0, 3.0]),
        y_pred=np.array([1.0, 2.0, 3.0]),
        loss=0.0,
    )
    assert perfect["r2"] == pytest.approx(1.0)
    assert perfect["normalized_score"] == pytest.approx(1.0)

    const = compute_regression_metrics(
        y_true=np.array([5.0, 5.0, 5.0]),
        y_pred=np.array([4.0, 5.0, 6.0]),
        loss=0.6667,
    )
    assert const["r2"] is None
    assert const["normalized_score"] is not None and 0.0 < const["normalized_score"] < 1.0


def test_scipy_aggregation_paired_tests_effect_size_and_holm_bonferroni() -> None:
    vals = [0.80, 0.82, 0.85, 0.83, None]
    agg = aggregate_seed_values(vals, total_attempted=5)
    assert agg["n_valid"] == 4
    assert agg["n_failed_or_missing"] == 1
    assert agg["mean"] == pytest.approx(np.mean([0.80, 0.82, 0.85, 0.83]), abs=1e-6)
    assert agg["evidence_tier"] == "exploratory"

    a = {1: 0.85, 2: 0.88, 3: 0.84, 4: 0.90, 5: 0.86, 6: 0.87}
    b = {1: 0.72, 2: 0.74, 3: 0.70, 4: 0.75, 5: 0.71, 6: 0.73}
    pc = paired_comparison(
        label_a="er",
        label_b="nft",
        values_by_seed_a=a,
        values_by_seed_b=b,
        metric_name="accuracy",
    )
    expected_t = stats.ttest_rel(list(a.values()), list(b.values()))
    assert pc["n_paired"] == 6
    assert pc["paired_t_stat"] == pytest.approx(float(expected_t.statistic), rel=1e-5)
    assert pc["paired_t_pvalue"] == pytest.approx(float(expected_t.pvalue), rel=1e-5, abs=1e-6)
    diffs = np.asarray(list(a.values())) - np.asarray(list(b.values()))
    assert pc["cohens_dz"] == pytest.approx(float(np.mean(diffs) / np.std(diffs, ddof=1)), rel=1e-5)

    # Exact step-down Holm-Bonferroni check
    raw = [
        {"id": "c1", "paired_t_pvalue": 0.01},
        {"id": "c2", "paired_t_pvalue": 0.04},
        {"id": "c3", "paired_t_pvalue": 0.03},
    ]
    adj = apply_holm_bonferroni(raw, alpha=0.05)
    # Ranks: 0.01*3=0.03, 0.03*2=0.06, 0.04*1=0.04 -> monotone max => 0.06
    assert adj[0]["adjusted_pvalue"] == pytest.approx(0.03)
    assert adj[2]["adjusted_pvalue"] == pytest.approx(0.06)
    assert adj[1]["adjusted_pvalue"] == pytest.approx(0.06)
    assert adj[0]["below_alpha_after_correction"] is True
    assert adj[2]["below_alpha_after_correction"] is False


def test_fair_comparison_validator_and_benchmark_registry_and_report_csv() -> None:
    base_run = {
        "run_id": "r1",
        "algorithm_id": "naive_finetuning",
        "sequence_id": "seq1",
        "sequence_version": 1,
        "scenario": "domain_incremental",
        "task_type": "classification",
        "metric_name": "accuracy",
        "metric_direction": "higher_is_better",
        "model_id": "simple_mlp",
        "model_init_policy": "shared",
        "optimizer_policy": "fresh",
        "epochs_per_task": 10,
        "batch_size": 16,
        "learning_rate": 0.01,
        "random_seed": 42,
        "dataset_checksums": ["abc"],
        "memory_usage": {"samples_stored": 0, "estimated_bytes": 0, "parameter_state_bytes": 1000},
    }
    ok = validate_fair_comparison([base_run, {**base_run, "run_id": "r2", "algorithm_id": "ewc"}])
    assert ok["strictly_comparable"] is True

    bad = validate_fair_comparison([base_run, {**base_run, "run_id": "r2", "task_type": "regression", "dataset_checksums": ["xyz"]}])
    assert bad["strictly_comparable"] is False
    assert len(bad["blocking_issues"]) >= 2

    # Benchmark registry & determinism
    assert len(list_benchmarks()) == 4
    spec = get_benchmark("synthetic_domain_il_shifted_2task")
    assert len(spec.supported_algorithms) == 5
    d1 = generate_benchmark_data("synthetic_domain_il_shifted_2task", 42)
    d2 = generate_benchmark_data("synthetic_domain_il_shifted_2task", 42)
    assert np.array_equal(d1[0][0][0], d2[0][0][0])

    # Report builder & CSV export
    report = build_research_report(
        research_question="Q?",
        hypothesis="H1",
        benchmark=spec.to_dict(),
        dataset_provenance=[{"source": "synthetic"}],
        algorithms_compared=[{"algorithm_id": "naive_finetuning"}],
        reproducibility={"seeds": [42]},
        fair_comparison=ok,
        aggregate_metrics={"naive_finetuning": {"average_performance": aggregate_seed_values([0.65])}},
        statistical_comparisons=[],
        resource_measurements={"naive_finetuning": {"extra_state_bytes": 0, "samples_stored": 0, "mean_runtime_seconds": 0.4}},
        failed_or_incomplete_runs=[{"algorithm_id": "ewc", "seed": 43, "error": "simulated"}],
    )
    assert len(report["sections"]) == 13
    assert len(report["sections"]["11_results"]["failed_or_incomplete_runs"]) == 1
    csv_text = report_to_csv(report)
    assert "naive_finetuning,average_performance" in csv_text
    assert math.isfinite(0.65)


def test_evaluation_api_endpoints_and_background_benchmark_job(api_client: TestClient) -> None:
    assert api_client.get("/api/v1/evaluation/benchmarks").status_code == 200
    assert api_client.get("/api/v1/evaluation/benchmarks/nonexistent").status_code == 404

    mc = api_client.post(
        "/api/v1/evaluation/metrics/compute",
        json={"matrix": [[0.8, None], [0.6, 0.9]], "task_ids": ["t0", "t1"]},
    )
    assert mc.status_code == 200
    assert mc.json()["metrics"]["forgetting_measure"]["value"] == pytest.approx(0.2)

    bad_mc = api_client.post(
        "/api/v1/evaluation/metrics/compute",
        json={"matrix": [[0.8], [0.6, 0.9]]},
    )
    assert bad_mc.status_code == 400

    # Reject LwF on disjoint Class-IL benchmark cleanly -> 400
    rej = api_client.post(
        "/api/v1/evaluation/benchmarks/run",
        json={
            "benchmark_id": "synthetic_class_il_disjoint_2task",
            "algorithms": ["learning_without_forgetting"],
            "seeds": [42],
        },
    )
    assert rej.status_code == 400

    # Submit tiny 4-algorithm 2-seed background job
    sub = api_client.post(
        "/api/v1/evaluation/benchmarks/run",
        json={
            "benchmark_id": "synthetic_domain_il_shifted_2task",
            "algorithms": ["naive_finetuning", "experience_replay", "ewc", "learning_without_forgetting"],
            "seeds": [42, 43],
            "epochs_per_task": 3,
        },
    )
    assert sub.status_code == 202
    job_id = sub.json()["job_id"]

    deadline = time.monotonic() + 45.0
    detail = {}
    while time.monotonic() < deadline:
        r = api_client.get(f"/api/v1/evaluation/benchmarks/jobs/{job_id}")
        assert r.status_code == 200
        detail = r.json()
        if detail["status"] in {"completed", "failed"}:
            break
        time.sleep(0.1)

    assert detail["status"] == "completed", detail
    assert detail["fair_comparison"]["strictly_comparable"] is True
    assert len(detail["statistical_comparisons"]) == 6  # C(4, 2) = 6 pairs
    assert api_client.get(f"/api/v1/evaluation/benchmarks/jobs/{job_id}/export?format=json").status_code == 200
    csv_resp = api_client.get(f"/api/v1/evaluation/benchmarks/jobs/{job_id}/export?format=csv")
    assert csv_resp.status_code == 200
    assert "learning_without_forgetting" in csv_resp.text
