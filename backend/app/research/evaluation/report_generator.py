"""Structured 13-section scientific research report builder & CSV exporter (Phase 3.7)."""

import csv
from datetime import datetime, timezone
import io
from typing import Any


def build_research_report(
    *,
    research_question: str,
    hypothesis: str | None,
    benchmark: dict[str, Any],
    dataset_provenance: list[dict[str, Any]],
    algorithms_compared: list[dict[str, Any]],
    reproducibility: dict[str, Any],
    fair_comparison: dict[str, Any],
    aggregate_metrics: dict[str, dict[str, Any]],
    statistical_comparisons: list[dict[str, Any]],
    resource_measurements: dict[str, dict[str, Any]],
    failed_or_incomplete_runs: list[dict[str, Any]],
    data_provenance: str = "MEASURED_EXPERIMENT_DATA",
) -> dict[str, Any]:
    """
    Assemble a complete 13-section machine-readable research report strictly from
    actual measured data, preserving missing/failed run transparency.
    """
    limitations: list[str] = [
        "Results apply strictly to the tested benchmark, model architecture, and seed set.",
        "Single-process CPU execution unless CUDA availability is explicitly recorded.",
    ]
    if not fair_comparison.get("strictly_comparable", False):
        limitations.append(
            "Fair comparison invariants reported blocking issues; rankings should NOT be interpreted as controlled."
        )
    if failed_or_incomplete_runs:
        limitations.append(
            f"{len(failed_or_incomplete_runs)} run(s) failed or were incomplete and are disclosed explicitly."
        )

    # Derive cautious, evidence-bound conclusions without overclaiming significance
    conclusions: list[str] = []
    ranked: list[tuple[str, float]] = []
    for alg_id, m_map in aggregate_metrics.items():
        avg_obj = m_map.get("average_performance") or {}
        if isinstance(avg_obj.get("mean"), (int, float)):
            ranked.append((alg_id, float(avg_obj["mean"])))
    if ranked:
        ranked.sort(key=lambda x: x[1], reverse=True)
        top_alg, top_val = ranked[0]
        conclusions.append(
            f"Highest observed mean final-stage performance across valid repetitions: "
            f"{top_alg} ({top_val:.4f})."
        )
        n_valid = aggregate_metrics.get(top_alg, {}).get("average_performance", {}).get("n_valid", 0)
        if n_valid < 10:
            conclusions.append(
                f"Sample size (n={n_valid}) is exploratory; conclusions are NOT statistically conclusive."
            )
    else:
        conclusions.append("Insufficient valid completed measurements to rank algorithms.")

    return {
        "schema_version": "1.0",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "data_provenance": data_provenance,
        "sections": {
            "1_research_question": research_question,
            "2_experimental_hypothesis": hypothesis or "Not specified (exploratory comparison).",
            "3_benchmark_and_task_sequence": benchmark,
            "4_dataset_provenance": dataset_provenance,
            "5_algorithms_and_configurations": algorithms_compared,
            "6_reproducibility_details": reproducibility,
            "7_evaluation_methodology": {
                "fair_comparison_validation": fair_comparison,
                "missing_value_policy": "Explicit unavailable/null; never substituted with zero.",
                "forgetting_convention": "Signed peak-prior difference (positive = forgetting).",
                "multiple_comparison_correction": "Holm-Bonferroni step-down FWER.",
            },
            "8_continual_learning_metrics": aggregate_metrics,
            "9_statistical_analysis": statistical_comparisons,
            "10_resource_measurements": resource_measurements,
            "11_results": {
                "failed_or_incomplete_runs": failed_or_incomplete_runs,
                "ranking_by_mean_final_performance": [
                    {"algorithm_id": a, "mean_final_performance": round(v, 6)} for a, v in ranked
                ],
            },
            "12_limitations": limitations,
            "13_conclusions": conclusions,
        },
    }


def report_to_csv(report: dict[str, Any]) -> str:
    """Flatten aggregate metrics and resource measurements into RFC 4180 CSV."""
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "algorithm_id",
            "metric",
            "n_attempted",
            "n_valid",
            "n_failed_or_missing",
            "mean",
            "std",
            "median",
            "ci_low",
            "ci_high",
            "evidence_tier",
            "extra_state_bytes",
            "samples_stored",
            "mean_runtime_seconds",
        ]
    )
    sections = report.get("sections", {})
    agg = sections.get("8_continual_learning_metrics", {})
    res = sections.get("10_resource_measurements", {})
    for alg_id, m_map in agg.items():
        r = res.get(alg_id, {})
        for metric_key, stats_obj in m_map.items():
            writer.writerow(
                [
                    alg_id,
                    metric_key,
                    stats_obj.get("n_attempted", ""),
                    stats_obj.get("n_valid", ""),
                    stats_obj.get("n_failed_or_missing", ""),
                    stats_obj.get("mean", ""),
                    stats_obj.get("std", ""),
                    stats_obj.get("median", ""),
                    stats_obj.get("ci_low", ""),
                    stats_obj.get("ci_high", ""),
                    stats_obj.get("evidence_tier", ""),
                    r.get("extra_state_bytes", ""),
                    r.get("samples_stored", ""),
                    r.get("mean_runtime_seconds", ""),
                ]
            )
    return buf.getvalue()
