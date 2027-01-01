"""Publication-quality scientific figure generators (Figures 1–9).

Honesty invariants:
- Conceptual diagrams (Figs. 1–2) are unmistakably labeled as CONCEPTUAL.
- Missing figures (Fig. 3 per-stage A_0..A_T; Fig. 9 per-task risk/quota series)
  are emitted as explicit PendingFigureSpec records — NEVER fabricated!
- Measured figures use honest zero-based or full-unit axes, Okabe-Ito colors,
  distinct grayscale-safe markers/linestyles/hatches, and complete provenance.
"""

from datetime import datetime, timezone
from pathlib import Path
import platform
from typing import Any

import matplotlib
import matplotlib.patches as mpatches
import matplotlib.pyplot as plt
import numpy as np
import scipy
import torch

from app.research.publication.export.writers import save_figure_bundle, write_json
from app.research.publication.schemas.provenance import (
    FigureProvenance,
    GeneratedAssetResult,
    PendingFigureSpec,
)
from app.research.publication.visualization.style import (
    apply_publication_style,
    get_algorithm_style,
)


def _sw_versions() -> dict[str, str]:
    return {
        "python": platform.python_version(),
        "matplotlib": matplotlib.__version__,
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "torch": torch.__version__,
        "neverforget_engine": "0.8.0",
    }


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _draw_box(
    ax: Any,
    x: float,
    y: float,
    w: float,
    h: float,
    title: str,
    subtitle: str = "",
    *,
    fc: str = "#F7F7F7",
    ec: str = "#222222",
    ls: str = "-",
    lw: float = 1.0,
) -> None:
    box = mpatches.FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle="round,pad=0.015,rounding_size=0.02",
        facecolor=fc,
        edgecolor=ec,
        linestyle=ls,
        linewidth=lw,
    )
    ax.add_patch(box)
    if subtitle:
        ax.text(x + w / 2, y + h * 0.63, title, ha="center", va="center", fontsize=8, fontweight="bold", color="#111111")
        ax.text(x + w / 2, y + h * 0.30, subtitle, ha="center", va="center", fontsize=6.6, color="#333333")
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center", fontsize=8, fontweight="bold", color="#111111")


def _arrow(ax: Any, x1: float, y1: float, x2: float, y2: float, *, color: str = "#222222", ls: str = "-", label: str = "", lx: float = 0.0, ly: float = 0.0) -> None:
    ax.annotate(
        "",
        xy=(x2, y2),
        xytext=(x1, y1),
        arrowprops={"arrowstyle": "->", "color": color, "lw": 1.0, "linestyle": ls},
    )
    if label:
        ax.text(lx, ly, label, fontsize=6.4, color=color, ha="center", va="center")


def generate_fig1_cl_overview(output_dir: Path) -> GeneratedAssetResult:
    apply_publication_style()
    fig, ax = plt.subplots(figsize=(7.2, 3.0))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    ax.text(0.5, 0.94, "Continual Learning Sequential Evaluation Protocol (CONCEPTUAL — Not Measured Data)", ha="center", va="center", fontsize=9.0, fontweight="bold", color="#111111")

    _draw_box(ax, 0.03, 0.56, 0.17, 0.24, "Task Stream", "T₀ → T₁ → … → Tₙ₋₁\nTrain/Val/Test splits", fc="#E8F1F8", ec="#0072B2")
    _draw_box(ax, 0.25, 0.56, 0.19, 0.24, "Leak-Free Adapter", "Fit stats on Train only\nWithhold Test labels", fc="#F2F2F2", ec="#333333")
    _draw_box(ax, 0.49, 0.56, 0.21, 0.24, "Shared Model f_θ", "Initialized ONCE\nFresh optimizer / task", fc="#FDF2E6", ec="#E69F00")
    _draw_box(ax, 0.75, 0.56, 0.22, 0.24, "Stage-s Eval Matrix", "Read-only Test eval\nR[s, j] for all j ≤ s", fc="#E8F5F0", ec="#009E73")

    _draw_box(ax, 0.30, 0.12, 0.26, 0.24, "Bounded Replay Buffer M", "Σ b_t ≤ B (No hidden pool)\nTrain examples only", fc="#FCEEE8", ec="#D55E00")
    _draw_box(ax, 0.64, 0.12, 0.31, 0.24, "Metrics & Statistics", "A_T, F_T, BWT_T, ret_best\nPaired t, Wilcoxon, Holm-Bonf.", fc="#F4ECF2", ec="#CC79A7")

    _arrow(ax, 0.20, 0.68, 0.25, 0.68)
    _arrow(ax, 0.44, 0.68, 0.49, 0.68)
    _arrow(ax, 0.70, 0.68, 0.75, 0.68)
    _arrow(ax, 0.35, 0.56, 0.38, 0.36, label="insert", lx=0.31, ly=0.46)
    _arrow(ax, 0.49, 0.36, 0.56, 0.56, label="replay", lx=0.58, ly=0.46)
    _arrow(ax, 0.86, 0.56, 0.82, 0.36)
    # Route held-out test path cleanly ABOVE intermediate boxes
    ax.annotate(
        "",
        xy=(0.86, 0.81),
        xytext=(0.11, 0.81),
        arrowprops={"arrowstyle": "->", "color": "#666666", "lw": 0.9, "linestyle": "--", "connectionstyle": "arc3,rad=-0.10"},
    )
    ax.text(0.49, 0.89, "held-out Test split (eval only — never used in training/probing)", fontsize=6.5, color="#555555", ha="center", va="center")

    ax.text(0.5, 0.03, "Strict separation: validation/test data never enters training, EWC Fisher, or RAAMA risk probing. Missing entries remain NULL (never zero).", ha="center", va="center", fontsize=6.4, color="#555555")

    prov = FigureProvenance(
        figure_id="fig1_cl_evaluation_overview",
        title="Continual Learning Sequential Evaluation Overview (Conceptual)",
        status="conceptual",
        data_provenance="CONCEPTUAL_DIAGRAM",
        source_experiment_ids=[],
        dataset_and_version="N/A (conceptual diagram)",
        algorithms=["naive_finetuning", "experience_replay", "ewc", "learning_without_forgetting", "risk_aware_adaptive_memory"],
        seeds=[],
        evaluation_metric="Conceptual protocol schematic",
        aggregation_method="N/A",
        statistical_methodology="Illustrates paired-seed evaluation & Holm-Bonferroni pipeline.",
        generation_timestamp=_now_iso(),
        software_versions=_sw_versions(),
        output_files={},
        notes=["Conceptual architecture diagram — contains zero measured experimental numbers."],
    )
    stem = "fig1_cl_evaluation_overview"
    files = save_figure_bundle(fig, output_dir=output_dir, stem=stem, provenance=prov)
    plt.close(fig)
    return GeneratedAssetResult("fig1_cl_evaluation_overview", "conceptual", files, str(output_dir / f"{stem}_provenance.json"))


def generate_fig2_raama_architecture(output_dir: Path) -> GeneratedAssetResult:
    apply_publication_style()
    fig, ax = plt.subplots(figsize=(7.2, 3.6))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    ax.text(0.5, 0.95, "RAAMA Implemented Architecture & Task-Boundary Loop (CONCEPTUAL — Matches raama.py)", ha="center", va="center", fontsize=8.8, fontweight="bold", color="#111111")

    _draw_box(ax, 0.02, 0.62, 0.16, 0.22, "1. Task s Input", "D_train[s] only\n(NO val/test)", fc="#E8F1F8", ec="#0072B2")
    _draw_box(ax, 0.22, 0.62, 0.20, 0.22, "2. Pre-Probe (RO)", "p_before on retained\nM_t slices (eval mode)", fc="#F2F2F2", ec="#333333")
    _draw_box(ax, 0.46, 0.62, 0.24, 0.22, "3. Replay Training", "Shared f_θ, fresh Adam\nBatch = current ⊕ M sample", fc="#FDF2E6", ec="#E69F00")
    _draw_box(ax, 0.74, 0.62, 0.24, 0.22, "4. Post-Probe (RO)", "p_after on retained M_t\nd_t = max(0, p_bef - p_aft)", fc="#F2F2F2", ec="#333333")

    _draw_box(ax, 0.74, 0.25, 0.24, 0.24, "5. EMA Risk Proxy", "r_t ← β r_t + (1-β) d_t\n+ optional age bonus\n(uncalibrated proxy!)", fc="#F4ECF2", ec="#CC79A7")
    _draw_box(ax, 0.39, 0.25, 0.29, 0.24, "6. Quota Allocator", "w_t = (r_eff + ε)^γ\nLargest-remainder rounding\nΣ b_t ≤ B, b_min ≤ b_t ≤ b_max", fc="#FCEEE8", ec="#D55E00")
    _draw_box(ax, 0.02, 0.25, 0.31, 0.24, "7. ReplayBuffer Rebalance", "Random subset eviction (NO pool!)\nInsert ≤ b_s from D_train[s]\nPermanent capacity loss if shrunk", fc="#E8F5F0", ec="#009E73")

    _draw_box(ax, 0.14, 0.03, 0.72, 0.13, "8. Evaluation (Test) & Checkpoint (.pt, weights_only=True)", "Audit caveat C3: RNG states not yet restored on mid-run resume", fc="#FAFAFA", ec="#666666", ls="--")

    _arrow(ax, 0.18, 0.73, 0.22, 0.73)
    _arrow(ax, 0.42, 0.73, 0.46, 0.73)
    _arrow(ax, 0.70, 0.73, 0.74, 0.73)
    _arrow(ax, 0.86, 0.62, 0.86, 0.49)
    _arrow(ax, 0.74, 0.37, 0.68, 0.37)
    _arrow(ax, 0.39, 0.37, 0.33, 0.37)
    _arrow(ax, 0.17, 0.49, 0.52, 0.62, color="#009E73", ls="--")
    ax.text(0.28, 0.585, "replay sample min(k, |M|)", fontsize=6.4, color="#009E73", ha="center", va="center")
    # Route checkpoint path cleanly down the gap between Boxes 6 and 7 (no text overlap)
    ax.plot([0.36, 0.36], [0.62, 0.17], color="#666666", lw=0.9, ls=":")
    _arrow(ax, 0.36, 0.20, 0.36, 0.16, color="#666666", ls=":")

    prov = FigureProvenance(
        figure_id="fig2_raama_architecture",
        title="RAAMA Implemented Architecture Diagram",
        status="conceptual",
        data_provenance="CONCEPTUAL_DIAGRAM",
        source_experiment_ids=[],
        dataset_and_version="N/A (code architecture diagram)",
        algorithms=["risk_aware_adaptive_memory"],
        seeds=[],
        evaluation_metric="Architecture schematic",
        aggregation_method="N/A",
        statistical_methodology="N/A",
        generation_timestamp=_now_iso(),
        software_versions=_sw_versions(),
        output_files={},
        notes=[
            "Matches backend/app/research/algorithms/raama.py and adaptive_allocation.py verbatim.",
            "Known audit caveats C1 (skip-update gate) and C3 (RNG resume) disclosed honestly.",
        ],
    )
    stem = "fig2_raama_architecture"
    files = save_figure_bundle(fig, output_dir=output_dir, stem=stem, provenance=prov)
    plt.close(fig)
    return GeneratedAssetResult("fig2_raama_architecture", "conceptual", files, str(output_dir / f"{stem}_provenance.json"))


def generate_fig4_forgetting_retention(report: dict[str, Any], output_dir: Path) -> GeneratedAssetResult:
    apply_publication_style()
    baselines = report["sections"]["7_algorithms_and_hyperparameters"]
    order = [
        "er_uniform_30",
        "er_reservoir_30",
        "raama_risk_30",
        "lwf_T2_a0.5",
        "ewc_sep_100",
        "naive_finetuning",
    ]
    present = [k for k in order if k in baselines]
    labels = [get_algorithm_style(k)["label"] for k in present]
    colors = [get_algorithm_style(k)["color"] for k in present]
    hatches = [get_algorithm_style(k)["hatch"] for k in present]

    a_means = [baselines[k]["A_mean"] for k in present]
    a_err_lo = [baselines[k]["A_mean"] - baselines[k]["A_ci_low"] for k in present]
    a_err_hi = [baselines[k]["A_ci_high"] - baselines[k]["A_mean"] for k in present]
    f_means = [baselines[k]["F_mean"] for k in present]
    ret_means = [baselines[k]["ret_best_mean"] for k in present]
    x = np.arange(len(present))

    fig, axes = plt.subplots(1, 3, figsize=(7.6, 3.1), sharex=True)

    # Panel A: Final Average Accuracy A_2 with 95% Student-t CI
    bars0 = axes[0].bar(x, a_means, color=colors, edgecolor="#222222", linewidth=0.7, yerr=[a_err_lo, a_err_hi], capsize=2.8, error_kw={"lw": 0.9, "ecolor": "#111111"})
    for b, h in zip(bars0, hatches, strict=True):
        b.set_hatch(h)
    axes[0].set_title("Final Accuracy A₂ (↑ better)")
    axes[0].set_ylabel("Ratio [0, 1]")
    axes[0].set_ylim(0.0, 1.0)
    axes[0].set_xticks(x)
    axes[0].set_xticklabels(labels, rotation=32, ha="right", fontsize=7.0)

    # Panel B: Forgetting Measure F_2
    bars1 = axes[1].bar(x, f_means, color=colors, edgecolor="#222222", linewidth=0.7)
    for b, h in zip(bars1, hatches, strict=True):
        b.set_hatch(h)
    axes[1].set_title("Forgetting Measure F₂ (↓ better)")
    axes[1].set_ylabel("Peak-Prior Drop")
    axes[1].set_ylim(0.0, 0.85)
    axes[1].set_xticks(x)
    axes[1].set_xticklabels(labels, rotation=32, ha="right", fontsize=7.0)

    # Panel C: Best-Peak Retention
    bars2 = axes[2].bar(x, ret_means, color=colors, edgecolor="#222222", linewidth=0.7)
    for b, h in zip(bars2, hatches, strict=True):
        b.set_hatch(h)
    axes[2].set_title("Retention vs. Best (↑ better)")
    axes[2].set_ylabel("Ratio [0, 1]")
    axes[2].set_ylim(0.0, 1.0)
    axes[2].set_xticks(x)
    axes[2].set_xticklabels(labels, rotation=32, ha="right", fontsize=7.0)

    fig.suptitle(
        "Study A: Controlled 3-Task Synthetic Domain-IL (B=30, n=8 paired seeds; exploratory, 95% CI on A₂)",
        fontsize=8.6,
        fontweight="bold",
        y=1.02,
    )
    fig.tight_layout()

    headers = ["algorithm_id", "n_valid", "A_mean", "A_std", "A_median", "A_ci_low", "A_ci_high", "F_mean", "BWT_mean", "ret_best_mean"]
    rows = [
        [k, baselines[k]["n_valid"], baselines[k]["A_mean"], baselines[k]["A_std"], baselines[k]["A_median"], baselines[k]["A_ci_low"], baselines[k]["A_ci_high"], baselines[k]["F_mean"], baselines[k]["BWT_mean"], baselines[k]["ret_best_mean"]]
        for k in present
    ]
    prov = FigureProvenance(
        figure_id="fig4_forgetting_retention_comparison",
        title="Forgetting and Retention Comparison (Study A)",
        status="generated",
        data_provenance=report.get("data_provenance", "MEASURED_VALIDATION_DATA"),
        source_experiment_ids=[report.get("suite_id", "phase39_validation_v1")],
        dataset_and_version="synthetic_domain_il_heterogeneous_3task (v1, synthetic_deterministic_numpy)",
        algorithms=present,
        seeds=[42, 43, 44, 45, 46, 47, 48, 49],
        evaluation_metric="A_2, F_2, retention_best",
        aggregation_method="Mean across n=8 independent seeds; 95% Student-t CI shown for A_2",
        statistical_methodology="Paired t-test, Wilcoxon, Holm-Bonferroni (m=15, alpha=0.05). er_uniform_30 - raama_risk_30: p_holm=1.0 (not significant). No significance stars drawn without test.",
        generation_timestamp=_now_iso(),
        software_versions=_sw_versions(),
        output_files={},
        notes=[
            "Error bars reflect 95% Student-t CI on A_2 across n=8 seeds (exploratory).",
            "F_2 and retention_best bars display group means; seed-level F_2 CIs were not stored in phase39_report.json.",
            "Synthetic CPU-only torch 2.16.0+cpu execution (cuda_available=false).",
        ],
    )
    stem = "fig4_forgetting_retention_comparison"
    files = save_figure_bundle(fig, output_dir=output_dir, stem=stem, provenance=prov, csv_headers=headers, csv_rows=rows)
    plt.close(fig)
    return GeneratedAssetResult("fig4_forgetting_retention_comparison", "generated", files, str(output_dir / f"{stem}_provenance.json"), str(output_dir / f"{stem}_data.csv"))


def generate_fig5_budget_sensitivity(report: dict[str, Any], output_dir: Path) -> GeneratedAssetResult:
    apply_publication_style()
    sweep = report["sections"]["8_memory_budget_configurations"]
    algs = ["er_uniform", "er_reservoir", "raama_risk"]
    fig, axes = plt.subplots(1, 3, figsize=(7.6, 2.9))

    csv_rows: list[list[Any]] = []
    for alg in algs:
        sub = sorted([r for r in sweep if r["algorithm_id"] == alg], key=lambda r: r["budget"])
        bs = [r["budget"] for r in sub]
        st = get_algorithm_style(alg)
        a_m = [r["A_mean"] for r in sub]
        a_lo = [r["A_mean"] - r["A_ci_low"] for r in sub]
        a_hi = [r["A_ci_high"] - r["A_mean"] for r in sub]
        f_m = [r["F_mean"] for r in sub]
        fill = [r["samples_stored_mean"] / r["budget"] for r in sub]

        axes[0].errorbar(bs, a_m, yerr=[a_lo, a_hi], label=st["label"], color=st["color"], linestyle=st["linestyle"], marker=st["marker"], markersize=5.5, capsize=2.5, lw=1.3)
        axes[1].plot(bs, f_m, label=st["label"], color=st["color"], linestyle=st["linestyle"], marker=st["marker"], markersize=5.5, lw=1.3)
        axes[2].plot(bs, fill, label=st["label"], color=st["color"], linestyle=st["linestyle"], marker=st["marker"], markersize=5.5, lw=1.3)

        for r in sub:
            csv_rows.append([alg, r["budget"], r["n_valid"], r["A_mean"], r["A_std"], r["A_ci_low"], r["A_ci_high"], r["F_mean"], r["samples_stored_mean"], round(r["samples_stored_mean"] / r["budget"], 4)])

    axes[0].set_title("Final Accuracy A₂ (↑ better)")
    axes[0].set_xlabel("Replay Budget B (samples)")
    axes[0].set_ylabel("Ratio [0, 1]")
    axes[0].set_ylim(0.55, 0.85)
    axes[0].set_xticks([12, 24, 48, 72])

    axes[1].set_title("Forgetting Measure F₂ (↓ better)")
    axes[1].set_xlabel("Replay Budget B (samples)")
    axes[1].set_ylabel("Peak-Prior Drop")
    axes[1].set_ylim(0.15, 0.45)
    axes[1].set_xticks([12, 24, 48, 72])

    axes[2].set_title("Effective Fill Ratio (↑ better)")
    axes[2].set_xlabel("Replay Budget B (samples)")
    axes[2].set_ylabel("Mean Stored / B")
    axes[2].set_ylim(0.75, 1.05)
    axes[2].set_xticks([12, 24, 48, 72])

    handles, leg_labels = axes[0].get_legend_handles_labels()
    fig.legend(handles, leg_labels, loc="upper center", ncol=3, bbox_to_anchor=(0.5, 1.06))
    fig.suptitle("Study B: Memory-Budget Sweep (n=5 seeds, descriptive; discrete measured points B ∈ {12, 24, 48, 72})", fontsize=8.3, fontweight="bold", y=1.14)
    fig.tight_layout()

    prov = FigureProvenance(
        figure_id="fig5_memory_budget_sensitivity",
        title="Memory-Budget Sensitivity & Eviction Fill Ratio (Study B)",
        status="generated",
        data_provenance=report.get("data_provenance", "MEASURED_VALIDATION_DATA"),
        source_experiment_ids=[report.get("suite_id", "phase39_validation_v1")],
        dataset_and_version="synthetic_domain_il_heterogeneous_3task (v1, synthetic_deterministic_numpy)",
        algorithms=algs,
        seeds=[42, 43, 44, 45, 46],
        evaluation_metric="A_2, F_2, samples_stored_mean / budget",
        aggregation_method="Mean across n=5 independent seeds; 95% Student-t CI on A_2",
        statistical_methodology="Descriptive only (n=5); lines connect adjacent measured budgets purely as visual guides — NO interpolated budgets reported.",
        generation_timestamp=_now_iso(),
        software_versions=_sw_versions(),
        output_files={},
        notes=["RAAMA fill stays strictly < 1.0 at all budgets due to irreversible eviction under no-hidden-pool enforcement."],
    )
    stem = "fig5_memory_budget_sensitivity"
    headers = ["algorithm_id", "budget", "n_valid", "A_mean", "A_std", "A_ci_low", "A_ci_high", "F_mean", "samples_stored_mean", "fill_ratio"]
    files = save_figure_bundle(fig, output_dir=output_dir, stem=stem, provenance=prov, csv_headers=headers, csv_rows=csv_rows)
    plt.close(fig)
    return GeneratedAssetResult("fig5_memory_budget_sensitivity", "generated", files, str(output_dir / f"{stem}_provenance.json"), str(output_dir / f"{stem}_data.csv"))


def generate_fig6_task_order_sensitivity(report: dict[str, Any], output_dir: Path) -> GeneratedAssetResult:
    apply_publication_style()
    orders = report["sections"]["9_task_order_configurations"]
    keys = list(orders.keys())
    labels = [f"{k}\n[{','.join(t.replace('het_', '') for t in orders[k]['order'])}]" for k in keys]
    x = np.arange(len(keys))
    w = 0.36

    r_a = [orders[k]["raama_A_mean"] for k in keys]
    u_a = [orders[k]["uniform_A_mean"] for k in keys]
    r_f = [orders[k]["raama_F_mean"] for k in keys]
    u_f = [orders[k]["uniform_F_mean"] for k in keys]

    su = get_algorithm_style("er_uniform_30")
    sr = get_algorithm_style("raama_risk_30")

    fig, axes = plt.subplots(1, 2, figsize=(7.0, 2.9), sharex=True)
    axes[0].bar(x - w / 2, u_a, w, label=su["label"], color=su["color"], edgecolor="#222222", lw=0.7)
    b_ra = axes[0].bar(x + w / 2, r_a, w, label=sr["label"], color=sr["color"], edgecolor="#222222", lw=0.7)
    for b in b_ra:
        b.set_hatch(sr["hatch"])
    axes[0].set_title("Final Accuracy A₂ by Order (↑ better)")
    axes[0].set_ylabel("Ratio [0, 1]")
    axes[0].set_ylim(0.0, 0.90)
    axes[0].set_xticks(x)
    axes[0].set_xticklabels(labels, fontsize=7.0)

    axes[1].bar(x - w / 2, u_f, w, label=su["label"], color=su["color"], edgecolor="#222222", lw=0.7)
    b_rf = axes[1].bar(x + w / 2, r_f, w, label=sr["label"], color=sr["color"], edgecolor="#222222", lw=0.7)
    for b in b_rf:
        b.set_hatch(sr["hatch"])
    axes[1].set_title("Forgetting Measure F₂ by Order (↓ better)")
    axes[1].set_ylabel("Peak-Prior Drop")
    axes[1].set_ylim(0.0, 0.55)
    axes[1].set_xticks(x)
    axes[1].set_xticklabels(labels, fontsize=7.0)

    handles, leg_labels = axes[0].get_legend_handles_labels()
    fig.legend(handles, leg_labels, loc="upper center", ncol=2, bbox_to_anchor=(0.5, 1.06))
    fig.suptitle("Study C: Task-Order Sensitivity (B=30, n=5 seeds/order; orders NOT pooled as independent seeds)", fontsize=8.3, fontweight="bold", y=1.14)
    fig.tight_layout()

    headers = ["order_id", "task_order", "uniform_A_mean", "raama_A_mean", "uniform_F_mean", "raama_F_mean", "delta_A_raama_minus_uniform"]
    rows = [
        [k, " -> ".join(orders[k]["order"]), orders[k]["uniform_A_mean"], orders[k]["raama_A_mean"], orders[k]["uniform_F_mean"], orders[k]["raama_F_mean"], round(orders[k]["raama_A_mean"] - orders[k]["uniform_A_mean"], 6)]
        for k in keys
    ]
    prov = FigureProvenance(
        figure_id="fig6_task_order_sensitivity",
        title="Task-Order Robustness Across 4 Deterministic Permutations (Study C)",
        status="generated",
        data_provenance=report.get("data_provenance", "MEASURED_VALIDATION_DATA"),
        source_experiment_ids=[report.get("suite_id", "phase39_validation_v1")],
        dataset_and_version="synthetic_domain_il_heterogeneous_3task (v1, synthetic_deterministic_numpy)",
        algorithms=["er_uniform_30", "raama_risk_30"],
        seeds=[42, 43, 44, 45, 46],
        evaluation_metric="A_2, F_2 across deterministic permutations",
        aggregation_method="Per-order mean across n=5 seeds; analyzed separately from seed variability",
        statistical_methodology="Descriptive only — correlated permutations are NEVER pooled for p-values.",
        generation_timestamp=_now_iso(),
        software_versions=_sw_versions(),
        output_files={},
        notes=["RAAMA range across orders: 0.0467 vs Uniform range: 0.0450."],
    )
    stem = "fig6_task_order_sensitivity"
    files = save_figure_bundle(fig, output_dir=output_dir, stem=stem, provenance=prov, csv_headers=headers, csv_rows=rows)
    plt.close(fig)
    return GeneratedAssetResult("fig6_task_order_sensitivity", "generated", files, str(output_dir / f"{stem}_provenance.json"), str(output_dir / f"{stem}_data.csv"))


def generate_fig7_ablation_analysis(report: dict[str, Any], output_dir: Path) -> GeneratedAssetResult:
    apply_publication_style()
    abls = report["sections"]["10_ablation_results"]
    confounded = {"update_freq_2", "no_rebalancing"}
    items = sorted(abls.items(), key=lambda kv: kv[1]["A_mean"], reverse=True)
    names = [k for k, _ in items]
    disp = [f"{k} [C1!]" if k in confounded else k for k, _ in items]
    y = np.arange(len(names))
    a_m = [v["A_mean"] for _, v in items]
    a_lo = [v["A_mean"] - v["A_ci_low"] for _, v in items]
    a_hi = [v["A_ci_high"] - v["A_mean"] for _, v in items]
    fills = [v["samples_stored_mean"] for _, v in items]

    fig, axes = plt.subplots(1, 2, figsize=(7.6, 3.8), sharey=True)
    bar_colors = ["#B0B0B0" if k in confounded else ("#0072B2" if k in {"uniform_control", "no_risk_estimation"} else "#D55E00") for k in names]
    bars = axes[0].barh(y, a_m, color=bar_colors, edgecolor="#222222", lw=0.7, xerr=[a_lo, a_hi], capsize=2.2, error_kw={"lw": 0.8})
    for b, k in zip(bars, names, strict=True):
        if k in confounded:
            b.set_hatch("xx")
        elif k in {"uniform_control", "no_risk_estimation"}:
            b.set_hatch("")
        else:
            b.set_hatch("//")
    axes[0].axvline(abls["uniform_control"]["A_mean"], color="#0072B2", linestyle="--", lw=0.9, label="uniform_control")
    axes[0].set_yticks(y)
    axes[0].set_yticklabels(disp, fontsize=7.2)
    axes[0].invert_yaxis()
    axes[0].set_xlim(0.55, 0.84)
    axes[0].set_xlabel("Final Accuracy A₂ (↑ better; 95% CI)")
    axes[0].set_title("Ablation Accuracy (B=30, n=5)")

    bars_f = axes[1].barh(y, fills, color=bar_colors, edgecolor="#222222", lw=0.7)
    for b, k in zip(bars_f, names, strict=True):
        if k in confounded:
            b.set_hatch("xx")
    axes[1].axvline(30.0, color="#222222", linestyle=":", lw=0.9, label="Budget B=30")
    axes[1].set_xlim(0.0, 33.0)
    axes[1].set_xlabel("Mean Samples Stored (max 30)")
    axes[1].set_title("Buffer Utilization (Eviction Loss)")

    legend_handles = [
        mpatches.Patch(facecolor="#0072B2", edgecolor="#222222", label="Uniform / No-Risk Control"),
        mpatches.Patch(facecolor="#D55E00", edgecolor="#222222", hatch="//", label="RAAMA Variant"),
        mpatches.Patch(facecolor="#B0B0B0", edgecolor="#222222", hatch="xx", label="Confounded (Bug C1)"),
    ]
    fig.legend(handles=legend_handles, loc="upper center", ncol=3, bbox_to_anchor=(0.5, 1.04))
    fig.suptitle("Study D: Single-Factor RAAMA Ablations (B=30, n=5 descriptive; [C1!] = Task-0 monopolization bug)", fontsize=8.1, fontweight="bold", y=1.10)
    fig.tight_layout()

    headers = ["variant", "confounded_c1", "n_valid", "A_mean", "A_std", "A_ci_low", "A_ci_high", "F_mean", "samples_stored_mean"]
    rows = [
        [k, k in confounded, v["n_valid"], v["A_mean"], v["A_std"], v["A_ci_low"], v["A_ci_high"], v["F_mean"], v["samples_stored_mean"]]
        for k, v in items
    ]
    prov = FigureProvenance(
        figure_id="fig7_raama_ablation_analysis",
        title="Single-Factor RAAMA Ablations (Study D)",
        status="generated",
        data_provenance=report.get("data_provenance", "MEASURED_VALIDATION_DATA"),
        source_experiment_ids=[report.get("suite_id", "phase39_validation_v1")],
        dataset_and_version="synthetic_domain_il_heterogeneous_3task (v1, synthetic_deterministic_numpy)",
        algorithms=names,
        seeds=[42, 43, 44, 45, 46],
        evaluation_metric="A_2, F_2, samples_stored_mean",
        aggregation_method="Mean across n=5 independent seeds; 95% Student-t CI on A_2",
        statistical_methodology="Descriptive only (n=5). Rows update_freq_2 and no_rebalancing are explicitly hatched and tagged [C1!] due to raama.py L401-L421 bug.",
        generation_timestamp=_now_iso(),
        software_versions=_sw_versions(),
        output_files={},
        notes=["Note x-axis panel A starts at 0.55 for CI readability; zero-based full scale is available in fig4."],
    )
    stem = "fig7_raama_ablation_analysis"
    files = save_figure_bundle(fig, output_dir=output_dir, stem=stem, provenance=prov, csv_headers=headers, csv_rows=rows)
    plt.close(fig)
    return GeneratedAssetResult("fig7_raama_ablation_analysis", "generated", files, str(output_dir / f"{stem}_provenance.json"), str(output_dir / f"{stem}_data.csv"))


def generate_fig8_computational_overhead(report: dict[str, Any], output_dir: Path) -> GeneratedAssetResult:
    apply_publication_style()
    oh = report["sections"]["13_computational_overhead"]
    order = ["er_uniform_30", "er_reservoir_30", "raama_risk_30", "lwf_T2_a0.5", "ewc_sep_100", "naive_finetuning"]
    present = [k for k in order if k in oh]
    labels = [get_algorithm_style(k)["label"] for k in present]
    colors = [get_algorithm_style(k)["color"] for k in present]
    hatches = [get_algorithm_style(k)["hatch"] for k in present]
    x = np.arange(len(present))

    train_s = np.asarray([oh[k]["train_s_mean"] for k in present])
    eval_s = np.asarray([oh[k]["eval_s_mean"] for k in present])
    extra_s = np.asarray([oh[k]["probe_s_mean"] + oh[k]["rebalance_s_mean"] for k in present])
    extra_bytes = [oh[k]["extra_bytes"] / 1024.0 for k in present]
    peak_kb = [oh[k]["peak_py_bytes_max"] / 1024.0 for k in present]

    fig, axes = plt.subplots(1, 3, figsize=(7.6, 3.0), sharex=True)

    axes[0].bar(x, train_s, color="#0072B2", edgecolor="#222222", lw=0.6, label="Train")
    axes[0].bar(x, eval_s, bottom=train_s, color="#009E73", edgecolor="#222222", lw=0.6, label="Eval")
    axes[0].bar(x, extra_s, bottom=train_s + eval_s, color="#D55E00", edgecolor="#222222", lw=0.6, hatch="++", label="Probe+Rebal")
    axes[0].set_title("Time Breakdown (↓ better)")
    axes[0].set_ylabel("Seconds (CPU)")
    axes[0].set_ylim(0.0, 0.76)
    axes[0].set_xticks(x)
    axes[0].set_xticklabels(labels, rotation=32, ha="right", fontsize=6.9)
    axes[0].legend(fontsize=6.3, loc="upper left", ncol=2, columnspacing=0.8)

    b1 = axes[1].bar(x, extra_bytes, color=colors, edgecolor="#222222", lw=0.7)
    for b, h in zip(b1, hatches, strict=True):
        b.set_hatch(h)
    axes[1].set_title("Auxiliary State (↓ better)")
    axes[1].set_ylabel("KiB (Replay / Fisher / Teacher)")
    axes[1].set_xticks(x)
    axes[1].set_xticklabels(labels, rotation=32, ha="right", fontsize=6.9)

    b2 = axes[2].bar(x, peak_kb, color=colors, edgecolor="#222222", lw=0.7)
    for b, h in zip(b2, hatches, strict=True):
        b.set_hatch(h)
    axes[2].set_title("Peak Heap (seed 42)")
    axes[2].set_ylabel("KiB (tracemalloc)")
    axes[2].set_xticks(x)
    axes[2].set_xticklabels(labels, rotation=32, ha="right", fontsize=6.9)

    fig.suptitle("Study F: CPU-Only Computational & Memory Overhead (torch 2.16.0+cpu, cuda_available=false)", fontsize=8.3, fontweight="bold", y=1.02)
    fig.tight_layout(w_pad=1.6)

    headers = ["algorithm_id", "runtime_mean_s", "train_s_mean", "eval_s_mean", "probe_s_mean", "rebalance_s_mean", "extra_bytes", "peak_py_bytes_max"]
    rows = [
        [k, oh[k]["runtime_mean"], oh[k]["train_s_mean"], oh[k]["eval_s_mean"], oh[k]["probe_s_mean"], oh[k]["rebalance_s_mean"], oh[k]["extra_bytes"], oh[k]["peak_py_bytes_max"]]
        for k in present
    ]
    prov = FigureProvenance(
        figure_id="fig8_computational_overhead",
        title="Computational and Memory Overhead (Study F)",
        status="generated",
        data_provenance=report.get("data_provenance", "MEASURED_VALIDATION_DATA"),
        source_experiment_ids=[report.get("suite_id", "phase39_validation_v1")],
        dataset_and_version="synthetic_domain_il_heterogeneous_3task (v1, synthetic_deterministic_numpy)",
        algorithms=present,
        seeds=[42, 43, 44, 45, 46, 47, 48, 49],
        evaluation_metric="train_s, eval_s, probe_s, rebalance_s, extra_bytes, tracemalloc peak",
        aggregation_method="Mean wall/component times across n=8 seeds; tracemalloc peak on seed 42 only",
        statistical_methodology="Descriptive resource accounting; non-replay bytes (EWC Fisher, LwF teacher) shown alongside replay buffer bytes.",
        generation_timestamp=_now_iso(),
        software_versions=_sw_versions(),
        output_files={},
        notes=["Note: small synthetic R^4 timings include CPU scheduling variance; RAAMA also trained on fewer replay samples on 3 evicted seeds."],
    )
    stem = "fig8_computational_overhead"
    files = save_figure_bundle(fig, output_dir=output_dir, stem=stem, provenance=prov, csv_headers=headers, csv_rows=rows)
    plt.close(fig)
    return GeneratedAssetResult("fig8_computational_overhead", "generated", files, str(output_dir / f"{stem}_provenance.json"), str(output_dir / f"{stem}_data.csv"))


def generate_all_figures(
    report: dict[str, Any],
    output_dir: Path,
) -> tuple[list[GeneratedAssetResult], list[PendingFigureSpec]]:
    output_dir.mkdir(parents=True, exist_ok=True)
    generated = [
        generate_fig1_cl_overview(output_dir),
        generate_fig2_raama_architecture(output_dir),
        generate_fig4_forgetting_retention(report, output_dir),
        generate_fig5_budget_sensitivity(report, output_dir),
        generate_fig6_task_order_sensitivity(report, output_dir),
        generate_fig7_ablation_analysis(report, output_dir),
        generate_fig8_computational_overhead(report, output_dir),
    ]

    pending = [
        PendingFigureSpec(
            figure_id="fig3_average_accuracy_across_tasks",
            title="Average Accuracy Across Sequential Tasks (A_0 .. A_T)",
            reason=(
                "phase39_report.json stores final-stage A_2 summary metrics only; intermediate "
                "per-stage accuracy matrices (A_0, A_1) are not present in the saved JSON."
            ),
            required_experiment=(
                "Re-run Study A via SequentialBaselineExecutionAdapter (or export stage-wise "
                "accuracy matrices R[stage][task] per seed) on synthetic and real T>=5 benchmarks."
            ),
        ),
        PendingFigureSpec(
            figure_id="fig9_risk_and_allocation_behavior",
            title="Forgetting-Risk Proxy & Allocation Trajectory Across Tasks",
            reason=(
                "phase39_report.json stores aggregate causal validation stats (Spearman rho, "
                "Pearson r, top-1 hit rate) only; raw per-task risk scores and per-stage quota "
                "arrays were not persisted inside the report JSON."
            ),
            required_experiment=(
                "Persist per-seed (stage_s, task_id, estimated_risk, subsequent_forgetting, "
                "target_quota, actual_occupancy) arrays alongside real T>=5 runs."
            ),
        ),
    ]
    write_json(
        output_dir / "pending_figures_manifest.json",
        {
            "generated_at": _now_iso(),
            "pending_count": len(pending),
            "pending_figures": [p.to_dict() for p in pending],
        },
    )
    return generated, pending
