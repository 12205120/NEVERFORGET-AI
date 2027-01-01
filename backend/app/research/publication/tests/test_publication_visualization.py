"""Tests for Phase 4.4 publication visualization & table pipeline.

NOTE: All synthetic inputs inside these tests are strictly TEST FIXTURES
and are written exclusively to pytest `tmp_path` — NEVER into publication outputs.
"""

import csv
import json
from pathlib import Path
from typing import Any

import pytest

from app.research.publication.export.writers import (
    escape_latex,
    write_csv_rows,
    write_latex_table,
    write_markdown_table,
)
from app.research.publication.pipeline import run_publication_pipeline
from app.research.publication.statistics.aggregation import (
    aggregate_group_by_seed,
    validate_metric_finite,
)


def _minimal_fixture_report() -> dict[str, Any]:
    """TEST FIXTURE ONLY — not research data."""
    base_entry = {
        "n_valid": 3,
        "A_mean": 0.70,
        "A_std": 0.02,
        "A_median": 0.70,
        "A_ci_low": 0.65,
        "A_ci_high": 0.75,
        "F_mean": 0.30,
        "BWT_mean": -0.30,
        "ret_best_mean": 0.68,
        "runtime_mean": 0.40,
        "train_s_mean": 0.38,
        "eval_s_mean": 0.01,
        "probe_s_mean": 0.005,
        "rebalance_s_mean": 0.005,
        "extra_bytes": 1000,
        "samples_stored": 30,
        "samples_stored_mean": 28.5,
        "peak_py_bytes_max": 120000,
    }
    return {
        "schema_version": "1.0",
        "phase": "3.9",
        "suite_id": "TEST_FIXTURE_SUITE",
        "data_provenance": "TEST_FIXTURE",
        "sections": {
            "5_benchmarks_and_task_sequences": {
                "benchmark_id": "fixture_bench",
                "scenario": "domain_incremental",
                "task_type": "classification",
                "metric_name": "accuracy",
                "metric_direction": "higher_is_better",
                "input_dim": 4,
                "output_dim": 2,
                "task_names": ["t0", "t1", "t2"],
                "data_source": "TEST_FIXTURE",
                "default_model_id": "simple_mlp",
                "default_model_hyperparameters": {"hidden_dims": [16]},
                "default_epochs_per_task": 2,
                "default_batch_size": 8,
                "default_learning_rate": 0.01,
            },
            "7_algorithms_and_hyperparameters": {
                "er_uniform_30": {**base_entry, "samples_stored_mean": 30.0, "probe_s_mean": 0.0, "rebalance_s_mean": 0.0},
                "raama_risk_30": {**base_entry},
                "naive_finetuning": {**base_entry, "A_mean": 0.50, "A_ci_low": 0.45, "A_ci_high": 0.55, "F_mean": 0.55, "extra_bytes": 0, "samples_stored_mean": 0.0, "probe_s_mean": 0.0, "rebalance_s_mean": 0.0},
            },
            "8_memory_budget_configurations": [
                {**base_entry, "algorithm_id": "er_uniform", "budget": 12, "samples_stored_mean": 12.0},
                {**base_entry, "algorithm_id": "er_reservoir", "budget": 12, "samples_stored_mean": 12.0},
                {**base_entry, "algorithm_id": "raama_risk", "budget": 12, "samples_stored_mean": 10.0},
                {**base_entry, "algorithm_id": "er_uniform", "budget": 24, "samples_stored_mean": 24.0},
                {**base_entry, "algorithm_id": "er_reservoir", "budget": 24, "samples_stored_mean": 24.0},
                {**base_entry, "algorithm_id": "raama_risk", "budget": 24, "samples_stored_mean": 21.0},
            ],
            "9_task_order_configurations": {
                "original": {"order": ["t0", "t1", "t2"], "raama_A_mean": 0.70, "uniform_A_mean": 0.71, "raama_F_mean": 0.30, "uniform_F_mean": 0.29},
                "reversed": {"order": ["t2", "t1", "t0"], "raama_A_mean": 0.68, "uniform_A_mean": 0.69, "raama_F_mean": 0.33, "uniform_F_mean": 0.31},
            },
            "10_ablation_results": {
                "uniform_control": {**base_entry, "samples_stored_mean": 30.0},
                "no_risk_estimation": {**base_entry, "samples_stored_mean": 30.0},
                "full_raama": {**base_entry},
                "update_freq_2": {**base_entry, "A_mean": 0.62, "A_ci_low": 0.58, "A_ci_high": 0.66, "samples_stored_mean": 24.0},
                "no_rebalancing": {**base_entry, "A_mean": 0.62, "A_ci_low": 0.58, "A_ci_high": 0.66, "samples_stored_mean": 30.0},
            },
            "12_statistical_comparisons": [
                {
                    "label_a": "er_uniform_30",
                    "label_b": "raama_risk_30",
                    "n_paired": 3,
                    "mean_diff_a_minus_b": 0.01,
                    "ci_low": -0.05,
                    "ci_high": 0.07,
                    "paired_t_pvalue": 0.5,
                    "wilcoxon_pvalue": 0.5,
                    "cohens_dz": 0.2,
                    "assumption_checks": {"p_value": 0.8},
                    "adjusted_pvalue": 1.0,
                    "below_alpha_after_correction": False,
                }
            ],
            "13_computational_overhead": {
                "er_uniform_30": {**base_entry, "probe_s_mean": 0.0, "rebalance_s_mean": 0.0},
                "raama_risk_30": {**base_entry},
                "naive_finetuning": {**base_entry, "extra_bytes": 0, "probe_s_mean": 0.0, "rebalance_s_mean": 0.0},
            },
        },
    }


def test_missing_metric_and_within_seed_repeat_handling() -> None:
    assert validate_metric_finite(None) is None
    assert validate_metric_finite(float("nan")) is None
    assert validate_metric_finite(float("inf")) is None
    assert validate_metric_finite(True) is None
    assert validate_metric_finite(0.75) == pytest.approx(0.75)

    records = [
        {"algorithm_id": "a", "seed": 42, "acc": 0.60},
        {"algorithm_id": "a", "seed": 42, "acc": 0.80},  # duplicate within same seed -> collapsed to 0.70!
        {"algorithm_id": "a", "seed": 43, "acc": 0.90},
        {"algorithm_id": "a", "seed": 44, "acc": None},  # missing -> excluded, NOT 0.0!
        {"algorithm_id": "a", "seed": "bad", "acc": 0.5},
    ]
    agg = aggregate_group_by_seed(records, metric_key="acc")
    assert agg["a"]["n_valid"] == 2
    assert agg["a"]["n_excluded"] == 2
    assert agg["a"]["within_seed_repeats_collapsed"] == 1
    assert agg["a"]["mean"] == pytest.approx(0.80)  # mean(0.70, 0.90)
    assert agg["a"]["median"] == pytest.approx(0.80)


def test_latex_markdown_and_csv_exporters(tmp_path: Path) -> None:
    assert r"\_" in escape_latex("er_uniform_30")
    assert r"\%" in escape_latex("95% CI")
    md = write_markdown_table(tmp_path / "t.md", title="T", caption="C", headers=["A", "B"], rows=[["x", None]])
    tex = write_latex_table(tmp_path / "t.tex", caption="C_1", label="tab:test", headers=["A_1", "B"], rows=[["x_1", None]])
    csv_p = write_csv_rows(tmp_path / "t.csv", ["A", "B"], [["x", None]])
    assert "—" in Path(md).read_text(encoding="utf-8")
    tex_txt = Path(tex).read_text(encoding="utf-8")
    assert r"\toprule" in tex_txt and r"\bottomrule" in tex_txt and r"x\_1" in tex_txt
    with Path(csv_p).open(encoding="utf-8") as fh:
        rows = list(csv.reader(fh))
    assert rows == [["A", "B"], ["x", ""]]


def test_pipeline_outputs_provenance_pending_and_reproducibility(tmp_path: Path) -> None:
    report_path = tmp_path / "fixture_report.json"
    report_path.write_text(json.dumps(_minimal_fixture_report()), encoding="utf-8")

    fig_dir1 = tmp_path / "run1" / "figures"
    tab_dir1 = tmp_path / "run1" / "tables"
    m1 = run_publication_pipeline(report_path=report_path, figures_dir=fig_dir1, tables_dir=tab_dir1)

    fig_dir2 = tmp_path / "run2" / "figures"
    tab_dir2 = tmp_path / "run2" / "tables"
    m2 = run_publication_pipeline(report_path=report_path, figures_dir=fig_dir2, tables_dir=tab_dir2)

    assert len(m1["generated_figures"]) == 7
    assert len(m1["pending_figures"]) == 2
    assert {p["figure_id"] for p in m1["pending_figures"]} == {
        "fig3_average_accuracy_across_tasks",
        "fig9_risk_and_allocation_behavior",
    }
    assert len(m1["generated_tables"]) == 6

    # Check every generated figure produced PDF, SVG, PNG, and provenance JSON
    for g in m1["generated_figures"]:
        files = g["files"]
        assert "pdf" in files and "svg" in files and "png" in files and "provenance" in files
        for fname in files.values():
            p = fig_dir1 / fname
            assert p.exists() and p.stat().st_size > 0
        prov = json.loads((fig_dir1 / files["provenance"]).read_text(encoding="utf-8"))
        assert prov["figure_id"] == g["figure_id"]
        assert "matplotlib" in prov["software_versions"]
        assert prov["data_provenance"] in {"CONCEPTUAL_DIAGRAM", "TEST_FIXTURE"}

    # Reproducibility: underlying CSV data must match byte-for-byte across repeated runs
    for csv_file in sorted(fig_dir1.glob("*_data.csv")):
        assert csv_file.read_bytes() == (fig_dir2 / csv_file.name).read_bytes()
    for csv_file in sorted(tab_dir1.glob("*.csv")):
        assert csv_file.read_bytes() == (tab_dir2 / csv_file.name).read_bytes()

    # C1 flag must be preserved honestly in Table 4
    t4 = (tab_dir1 / "table4_ablation_results.md").read_text(encoding="utf-8")
    assert "CONFOUNDED (Bug C1)" in t4
