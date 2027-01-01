"""Publication-quality Markdown, LaTeX (booktabs) & CSV table generators."""

from pathlib import Path
from typing import Any

from app.research.publication.export.writers import (
    write_csv_rows,
    write_latex_table,
    write_markdown_table,
)


def _export_table(
    output_dir: Path,
    *,
    stem: str,
    title: str,
    caption: str,
    label: str,
    headers: list[str],
    rows: list[list[Any]],
) -> dict[str, str]:
    md = write_markdown_table(output_dir / f"{stem}.md", title=title, caption=caption, headers=headers, rows=rows)
    tex = write_latex_table(output_dir / f"{stem}.tex", caption=caption, label=label, headers=headers, rows=rows)
    csv_p = write_csv_rows(output_dir / f"{stem}.csv", headers, rows)
    return {"md": Path(md).name, "tex": Path(tex).name, "csv": Path(csv_p).name}


def generate_all_tables(report: dict[str, Any], output_dir: Path) -> dict[str, dict[str, str]]:
    """Generate all 6 required publication tables in Markdown, LaTeX, and CSV."""
    output_dir.mkdir(parents=True, exist_ok=True)
    sec = report["sections"]
    out: dict[str, dict[str, str]] = {}

    # 1. Algorithm comparison (Study A, n=8)
    bl = sec["7_algorithms_and_hyperparameters"]
    t1_headers = ["Method", "n", "A2 Mean", "A2 SD", "A2 Median", "95% CI", "F2 Mean", "BWT2 Mean", "Ret. Best", "Avg Fill", "Extra B", "Wall (s)"]
    t1_rows = [
        [
            k,
            v["n_valid"],
            f"{v['A_mean']:.4f}",
            f"{v['A_std']:.4f}",
            f"{v['A_median']:.4f}",
            f"[{v['A_ci_low']:.4f}, {v['A_ci_high']:.4f}]",
            f"{v['F_mean']:.4f}",
            f"{v['BWT_mean']:.4f}",
            f"{v['ret_best_mean']:.4f}",
            f"{v['samples_stored_mean']:.2f}",
            v["extra_bytes"],
            f"{v['runtime_mean']:.4f}",
        ]
        for k, v in bl.items()
    ]
    out["table1_algorithm_comparison"] = _export_table(
        output_dir,
        stem="table1_algorithm_comparison",
        title="Table 1: Algorithm Comparison (Study A, B=30, n=8 Exploratory)",
        caption="Controlled 6-way comparison on synthetic_domain_il_heterogeneous_3task (CPU-only torch 2.16.0+cpu, n=8 paired seeds). Higher A2/Ret. Best is better; lower F2/Extra B/Wall (s) is better.",
        label="tab:algorithm_comparison",
        headers=t1_headers,
        rows=t1_rows,
    )

    # 2. Dataset & task-sequence characteristics
    b = sec["5_benchmarks_and_task_sequences"]
    t2_headers = ["Property", "Value"]
    t2_rows = [
        ["Benchmark ID", b.get("benchmark_id")],
        ["Scenario", b.get("scenario")],
        ["Task Type", b.get("task_type")],
        ["Primary Metric (Direction)", f"{b.get('metric_name')} ({b.get('metric_direction')})"],
        ["Input Dim / Output Dim", f"{b.get('input_dim')} / {b.get('output_dim')}"],
        ["Task Names", ", ".join(b.get("task_names") or [])],
        ["Data Source", b.get("data_source")],
        ["External Downloads", "false"],
        ["Default Model", f"{b.get('default_model_id')} {b.get('default_model_hyperparameters')}"],
        ["Default Schedule", f"epochs={b.get('default_epochs_per_task')}, batch={b.get('default_batch_size')}, lr={b.get('default_learning_rate')}"],
    ]
    out["table2_dataset_characteristics"] = _export_table(
        output_dir,
        stem="table2_dataset_characteristics",
        title="Table 2: Dataset and Task-Sequence Characteristics",
        caption="Verified configuration of the synthetic benchmark executed in phase39_validation_v1. Real-world benchmarks are pending.",
        label="tab:dataset_characteristics",
        headers=t2_headers,
        rows=t2_rows,
    )

    # 3. Memory-budget sensitivity (Study B, n=5)
    sw = sec["8_memory_budget_configurations"]
    t3_headers = ["Algorithm", "Budget B", "n", "A2 Mean", "A2 SD", "F2 Mean", "BWT2 Mean", "Ret. Best", "Avg Stored", "Fill Ratio", "Extra B"]
    t3_rows = [
        [
            r["algorithm_id"],
            r["budget"],
            r["n_valid"],
            f"{r['A_mean']:.4f}",
            f"{r['A_std']:.4f}",
            f"{r['F_mean']:.4f}",
            f"{r['BWT_mean']:.4f}",
            f"{r['ret_best_mean']:.4f}",
            f"{r['samples_stored_mean']:.2f}",
            f"{r['samples_stored_mean'] / r['budget']:.3f}",
            r["extra_bytes"],
        ]
        for r in sw
    ]
    out["table3_memory_budget_sensitivity"] = _export_table(
        output_dir,
        stem="table3_memory_budget_sensitivity",
        title="Table 3: Memory-Budget Sensitivity Sweep (Study B, n=5 Descriptive)",
        caption="No interpolation between measured budgets B in {12, 24, 48, 72}. Fill Ratio = mean stored samples / B.",
        label="tab:memory_budget_sensitivity",
        headers=t3_headers,
        rows=t3_rows,
    )

    # 4. Ablation results (Study D, n=5)
    abls = sec["10_ablation_results"]
    confounded = {"update_freq_2", "no_rebalancing"}
    t4_headers = ["Variant", "n", "A2 Mean", "A2 SD", "F2 Mean", "Ret. Best", "Avg Stored (/30)", "Runtime (s)", "Status"]
    t4_rows = [
        [
            k,
            v["n_valid"],
            f"{v['A_mean']:.4f}",
            f"{v['A_std']:.4f}",
            f"{v['F_mean']:.4f}",
            f"{v['ret_best_mean']:.4f}",
            f"{v['samples_stored_mean']:.2f}",
            f"{v['runtime_mean']:.4f}",
            "CONFOUNDED (Bug C1)" if k in confounded else "Valid",
        ]
        for k, v in abls.items()
    ]
    out["table4_ablation_results"] = _export_table(
        output_dir,
        stem="table4_ablation_results",
        title="Table 4: Single-Factor RAAMA Ablation Results (Study D, B=30, n=5)",
        caption="Rows update_freq_2 and no_rebalancing are flagged as confounded by Bug C1 (Task-0 monopolization in raama.py L401-L421).",
        label="tab:ablation_results",
        headers=t4_headers,
        rows=t4_rows,
    )

    # 5. Computational overhead (Study F)
    oh = sec["13_computational_overhead"]
    t5_headers = ["Method", "Wall (s)", "Train (s)", "Eval (s)", "Probe (s)", "Rebal (s)", "Extra Bytes", "Peak Heap (B)"]
    t5_rows = [
        [
            k,
            f"{v['runtime_mean']:.4f}",
            f"{v['train_s_mean']:.4f}",
            f"{v['eval_s_mean']:.4f}",
            f"{v['probe_s_mean']:.4f}",
            f"{v['rebalance_s_mean']:.4f}",
            v["extra_bytes"],
            v["peak_py_bytes_max"],
        ]
        for k, v in oh.items()
    ]
    out["table5_computational_overhead"] = _export_table(
        output_dir,
        stem="table5_computational_overhead",
        title="Table 5: Computational and Memory Overhead (Study F, CPU Only)",
        caption="Mean component durations across n=8 seeds; Peak Heap measured via tracemalloc on seed 42 (torch 2.16.0+cpu, cuda_available=false).",
        label="tab:computational_overhead",
        headers=t5_headers,
        rows=t5_rows,
    )

    # 6. Statistical comparisons (Holm-Bonferroni, m=15)
    stats_rows = sec["12_statistical_comparisons"]
    t6_headers = ["Pair (A - B)", "n", "Mean Diff", "95% CI", "p (t-test)", "p (Wilcoxon)", "Cohen dz", "Shapiro p", "p (Holm)", "<0.05?"]
    t6_rows = [
        [
            f"{s['label_a']} - {s['label_b']}",
            s["n_paired"],
            f"{s['mean_diff_a_minus_b']:+.4f}",
            f"[{s['ci_low']:+.4f}, {s['ci_high']:+.4f}]",
            f"{s['paired_t_pvalue']:.6f}",
            f"{s['wilcoxon_pvalue']:.6f}" if s.get("wilcoxon_pvalue") is not None else None,
            f"{s['cohens_dz']:+.4f}" if s.get("cohens_dz") is not None else None,
            f"{s['assumption_checks']['p_value']:.4f}" if s.get("assumption_checks", {}).get("p_value") is not None else None,
            f"{s['adjusted_pvalue']:.6f}" if s.get("adjusted_pvalue") is not None else None,
            "Yes" if s.get("below_alpha_after_correction") else "No",
        ]
        for s in stats_rows
    ]
    out["table6_statistical_comparisons"] = _export_table(
        output_dir,
        stem="table6_statistical_comparisons",
        title="Table 6: Pairwise Statistical Comparisons (Holm-Bonferroni, m=15, alpha=0.05)",
        caption="Exploratory paired comparisons on A2 across n=8 shared seeds (42-49). p-values are descriptive indicators only; significance symbols never derived from error-bar overlap.",
        label="tab:statistical_comparisons",
        headers=t6_headers,
        rows=t6_rows,
    )

    return out
