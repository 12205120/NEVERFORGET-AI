"""Phase 3.9 Ablation, Robustness, Causal Risk Validation & Failure Analysis engine.

Prioritizes scientific rigor, reproducibility, causal integrity (NO future outcomes
used in past risk estimates), and transparent reporting of negative/inconclusive findings.
"""

import csv
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
import io
import itertools
import math
from typing import Any

import numpy as np
from scipy import stats


RESEARCH_QUESTIONS: list[dict[str, str]] = [
    {
        "id": "RQ1",
        "question": "Does RAAMA improve average performance compared with uniform Experience Replay under the same memory budget?",
        "metric_focus": "average_performance (paired vs uniform)",
    },
    {
        "id": "RQ2",
        "question": "Does RAAMA reduce catastrophic forgetting across sequential tasks?",
        "metric_focus": "forgetting_measure, backward_transfer, retention_best",
    },
    {
        "id": "RQ3",
        "question": "How sensitive is RAAMA to memory capacity?",
        "metric_focus": "A_T and F_T across constrained/small/medium/larger budgets B",
    },
    {
        "id": "RQ4",
        "question": "How sensitive is RAAMA to task ordering?",
        "metric_focus": "A_T and F_T variance across deterministic task permutations",
    },
    {
        "id": "RQ5",
        "question": "Which components of the risk-aware allocation policy contribute to observed performance?",
        "metric_focus": "Single-factor ablations vs full RAAMA",
    },
    {
        "id": "RQ6",
        "question": "What computational and memory overhead does RAAMA introduce?",
        "metric_focus": "Training/eval/probe/rebalance time, buffer/state bytes, tracemalloc peak",
    },
    {
        "id": "RQ7",
        "question": "Under what conditions does adaptive allocation fail or provide no benefit?",
        "metric_focus": "Structured failure modes, negative diffs, eviction irreversibility",
    },
]


@dataclass(frozen=True)
class ExperimentMatrixSpec:
    benchmark_id: str = "synthetic_domain_il_heterogeneous_3task"
    algorithms: tuple[str, ...] = (
        "naive_finetuning",
        "experience_replay",
        "ewc",
        "learning_without_forgetting",
        "risk_aware_adaptive_memory",
    )
    memory_budgets: tuple[int, ...] = (15, 30, 60)
    seeds: tuple[int, ...] = (42, 43, 44, 45, 46, 47, 48, 49)
    task_orders: tuple[tuple[int, ...], ...] = ()
    ablations: tuple[str, ...] = ("default",)
    model_id: str = "simple_mlp"
    max_auto_runs: int = 200

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def generate_task_orderings(
    num_tasks: int,
    *,
    seed: int = 42,
    max_permutations: int = 4,
) -> list[dict[str, Any]]:
    """
    Generate deterministic unique task orderings: `original`, `reversed`, and
    seeded random permutations (never duplicating an existing ordering).
    """
    if num_tasks < 2:
        return [{"order_id": "original", "indices": list(range(num_tasks))}]

    orig = tuple(range(num_tasks))
    rev = tuple(reversed(range(num_tasks)))
    orders: list[dict[str, Any]] = [{"order_id": "original", "indices": list(orig)}]
    seen: set[tuple[int, ...]] = {orig}

    if rev not in seen and len(orders) < max_permutations:
        orders.append({"order_id": "reversed", "indices": list(rev)})
        seen.add(rev)

    rng = np.random.default_rng(seed)
    if num_tasks <= 5:
        candidates = [p for p in itertools.permutations(range(num_tasks)) if p not in seen]
        rng.shuffle(candidates)
        for p in candidates:
            if len(orders) >= max_permutations:
                break
            orders.append({"order_id": f"perm_{len(orders)}", "indices": list(p)})
            seen.add(p)
    else:
        attempts = 0
        while len(orders) < max_permutations and attempts < 50:
            attempts += 1
            cand = tuple(int(i) for i in rng.permutation(num_tasks))
            if cand not in seen:
                orders.append({"order_id": f"perm_{len(orders)}", "indices": list(cand)})
                seen.add(cand)

    return orders


def preview_experiment_matrix(spec: ExperimentMatrixSpec, *, num_tasks: int = 3) -> dict[str, Any]:
    """Explicitly preview matrix size and hardware guard warnings before execution."""
    orders = (
        [{"order_id": f"order_{i}", "indices": list(o)} for i, o in enumerate(spec.task_orders)]
        if spec.task_orders
        else generate_task_orderings(num_tasks, seed=42, max_permutations=4)
    )
    entries: list[dict[str, Any]] = []
    replay_algs = {"experience_replay", "risk_aware_adaptive_memory"}
    for alg in spec.algorithms:
        budgets = spec.memory_budgets if alg in replay_algs else (0,)
        abls = spec.ablations if alg == "risk_aware_adaptive_memory" else ("none",)
        for b in budgets:
            for abl in abls:
                for ord_obj in orders:
                    for seed in spec.seeds:
                        entries.append(
                            {
                                "algorithm_id": alg,
                                "benchmark_id": spec.benchmark_id,
                                "memory_budget": int(b),
                                "ablation": abl,
                                "order_id": ord_obj["order_id"],
                                "task_order": ord_obj["indices"],
                                "seed": int(seed),
                                "model_id": spec.model_id,
                            }
                        )

    exceeds_limit = len(entries) > spec.max_auto_runs
    return {
        "total_runs": len(entries),
        "max_auto_runs": spec.max_auto_runs,
        "exceeds_safety_limit": exceeds_limit,
        "warning": (
            f"Matrix contains {len(entries)} runs (exceeds safety limit {spec.max_auto_runs}). "
            "Reduce seeds, budgets, or orders before launching."
            if exceeds_limit
            else None
        ),
        "orders": orders,
        "research_questions": RESEARCH_QUESTIONS,
        "sample_entries": entries[:12],
        "truncated": len(entries) > 12,
    }


def validate_risk_estimator_causally(
    observations: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Strictly CAUSAL evaluation of forgetting-risk predictions vs subsequent forgetting.

    Each observation dict MUST represent a causal pair constructed strictly forward in time:
      - `estimated_risk_at_stage_s`: risk score computed using ONLY info available <= stage s
      - `subsequent_forgetting_at_s_plus_1`: max(0, R[s, t] - R[s+1, t]) observed AFTER stage s+1
      - `task_id`, `stage_s`, `seed`

    Distinguishes prospective causal prediction from retrospective correlation explicitly.
    """
    valid_pairs = [
        o
        for o in observations
        if o.get("estimated_risk_at_stage_s") is not None
        and o.get("subsequent_forgetting_at_s_plus_1") is not None
        and math.isfinite(float(o["estimated_risk_at_stage_s"]))
        and math.isfinite(float(o["subsequent_forgetting_at_s_plus_1"]))
    ]
    n = len(valid_pairs)
    if n < 3:
        return {
            "status": "unavailable",
            "analysis_type": "prospective_causal_prediction",
            "n_observations": n,
            "reason": "Requires at least 3 valid causal (estimate_s, forgetting_{s+1}) observations.",
            "spearman_rho": None,
            "spearman_pvalue": None,
            "pearson_r": None,
            "pearson_pvalue": None,
            "top_risk_hit_rate": None,
            "calibration_note": (
                "Risk scores are uncalibrated relative priority proxies, NOT probabilities; "
                "probability calibration metrics (ECE/Brier) are intentionally omitted."
            ),
        }

    x = np.asarray([float(o["estimated_risk_at_stage_s"]) for o in valid_pairs], dtype=np.float64)
    y = np.asarray([float(o["subsequent_forgetting_at_s_plus_1"]) for o in valid_pairs], dtype=np.float64)

    sp_rho: float | None = None
    sp_p: float | None = None
    pe_r: float | None = None
    pe_p: float | None = None
    notes: list[str] = []

    if np.std(x) <= 1e-12 or np.std(y) <= 1e-12:
        notes.append("Constant risk estimates or constant observed forgetting; correlation undefined.")
    else:
        sp = stats.spearmanr(x, y)
        pe = stats.pearsonr(x, y)
        sp_rho = round(float(sp.statistic), 6) if math.isfinite(float(sp.statistic)) else None
        sp_p = round(float(sp.pvalue), 6) if math.isfinite(float(sp.pvalue)) else None
        pe_r = round(float(pe.statistic), 6) if math.isfinite(float(pe.statistic)) else None
        pe_p = round(float(pe.pvalue), 6) if math.isfinite(float(pe.pvalue)) else None

    # Ranking check grouped by (seed, stage_s) where >= 2 prior tasks were scored
    groups: dict[tuple[Any, Any], list[dict[str, Any]]] = {}
    for o in valid_pairs:
        groups.setdefault((o.get("seed"), o.get("stage_s")), []).append(o)
    ranking_trials = 0
    ranking_hits = 0
    for grp in groups.values():
        if len(grp) < 2:
            continue
        preds = [float(g["estimated_risk_at_stage_s"]) for g in grp]
        trues = [float(g["subsequent_forgetting_at_s_plus_1"]) for g in grp]
        if max(preds) - min(preds) <= 1e-12 or max(trues) - min(trues) <= 1e-12:
            continue
        ranking_trials += 1
        top_pred_idx = int(np.argmax(preds))
        if trues[top_pred_idx] >= max(trues) - 1e-12:
            ranking_hits += 1

    hit_rate = round(ranking_hits / ranking_trials, 4) if ranking_trials > 0 else None
    if ranking_trials == 0:
        notes.append("No non-tied multi-task ranking groups available for top-1 hit rate.")

    return {
        "status": "available",
        "analysis_type": "prospective_causal_prediction",
        "is_strictly_causal": True,
        "n_observations": n,
        "spearman_rho": sp_rho,
        "spearman_pvalue": sp_p,
        "pearson_r": pe_r,
        "pearson_pvalue": pe_p,
        "top_risk_hit_rate": hit_rate,
        "ranking_trials": ranking_trials,
        "ranking_hits": ranking_hits,
        "notes": notes,
        "calibration_note": (
            "Risk scores are uncalibrated relative priority proxies, NOT probabilities; "
            "probability calibration metrics (ECE/Brier) are intentionally omitted."
        ),
    }


def analyze_failures(
    *,
    raama_runs: list[dict[str, Any]],
    uniform_runs: list[dict[str, Any]],
    order_summary: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    Structured, honest failure-analysis detector surfacing every negative,
    unstable, over-concentrated, or under-utilized RAAMA outcome.
    """
    findings: list[dict[str, Any]] = []
    if not raama_runs:
        return {"total_findings": 0, "findings": [], "summary": "No RAAMA runs supplied."}

    # 1. Underperforms uniform replay on paired seeds
    unif_by_seed = {r["seed"]: r for r in uniform_runs if r.get("A_final") is not None}
    worse_seeds: list[int] = []
    for r in raama_runs:
        u = unif_by_seed.get(r["seed"])
        if u and r.get("A_final") is not None and float(r["A_final"]) < float(u["A_final"]) - 1e-6:
            worse_seeds.append(int(r["seed"]))
    if worse_seeds:
        findings.append(
            {
                "mode": "underperforms_uniform",
                "severity": "high" if len(worse_seeds) >= max(1, len(raama_runs) // 2) else "medium",
                "affected_seeds": sorted(worse_seeds),
                "description": (
                    f"RAAMA achieved lower final average accuracy than Uniform Replay on "
                    f"{len(worse_seeds)}/{len(raama_runs)} seed(s)."
                ),
            }
        )

    # 2. Over-concentration (>70% slots on one task)
    conc_cases: list[dict[str, Any]] = []
    for r in raama_runs:
        counts = r.get("final_counts") or {}
        tot = sum(counts.values())
        if tot > 0 and counts:
            top_t, top_c = max(counts.items(), key=lambda kv: kv[1])
            if top_c / tot > 0.70:
                conc_cases.append({"seed": r["seed"], "task": top_t, "share": round(top_c / tot, 3)})
    if conc_cases:
        findings.append(
            {
                "mode": "over_concentration",
                "severity": "medium",
                "cases": conc_cases,
                "description": "Allocation concentrated >70% of budget on a single task, risking starvation of newer tasks.",
            }
        )

    # 3. Eviction irreversibility / under-utilization
    under_used = [
        {"seed": r["seed"], "stored": r["samples_stored"], "budget": r["budget"]}
        for r in raama_runs
        if r.get("budget", 0) > 0 and r.get("samples_stored", 0) < r.get("budget", 0)
    ]
    if under_used:
        findings.append(
            {
                "mode": "eviction_irreversibility_under_utilization",
                "severity": "medium",
                "cases": under_used,
                "description": (
                    "Buffer finished strictly below configured budget B because previously evicted "
                    "examples could not be recovered when a task's target quota expanded."
                ),
            }
        )

    # 4. Seed instability (SD > 0.05)
    vals = [float(r["A_final"]) for r in raama_runs if r.get("A_final") is not None]
    if len(vals) >= 2:
        sd = float(np.std(vals, ddof=1))
        if sd > 0.05:
            findings.append(
                {
                    "mode": "high_seed_instability",
                    "severity": "medium",
                    "std_A_final": round(sd, 4),
                    "description": f"High variability across seeds (SD={sd:.4f} > 0.05).",
                }
            )

    # 5. Compute overhead exceeds benefit
    if uniform_runs:
        rt_r = float(np.mean([r.get("runtime", 0.0) for r in raama_runs]))
        rt_u = float(np.mean([r.get("runtime", 0.0) for r in uniform_runs]))
        mean_r = float(np.mean(vals)) if vals else 0.0
        mean_u = float(np.mean([float(u["A_final"]) for u in uniform_runs if u.get("A_final") is not None]))
        if rt_u > 0 and rt_r > 1.2 * rt_u and mean_r <= mean_u:
            findings.append(
                {
                    "mode": "overhead_exceeds_benefit",
                    "severity": "high",
                    "raama_runtime_s": round(rt_r, 4),
                    "uniform_runtime_s": round(rt_u, 4),
                    "runtime_ratio": round(rt_r / rt_u, 3),
                    "accuracy_delta": round(mean_r - mean_u, 4),
                    "description": "RAAMA consumed >20% more wall time than Uniform Replay without improving mean accuracy.",
                }
            )

    # 6. Task-order sensitivity
    if order_summary and len(order_summary) >= 2:
        means = [
            float(v["A_final_mean"])
            for v in order_summary.values()
            if v.get("A_final_mean") is not None
        ]
        if len(means) >= 2 and (max(means) - min(means)) > 0.05:
            findings.append(
                {
                    "mode": "task_order_sensitivity",
                    "severity": "medium",
                    "accuracy_range_across_orders": round(max(means) - min(means), 4),
                    "description": "Performance varied by >5 percentage points across deterministic task permutations.",
                }
            )

    return {
        "total_findings": len(findings),
        "findings": findings,
        "summary": (
            f"Detected {len(findings)} structured failure/limitation signal(s)."
            if findings
            else "No configured failure thresholds triggered."
        ),
    }


def build_validation_report(
    *,
    suite_id: str,
    benchmark: dict[str, Any],
    matrix_preview: dict[str, Any],
    baseline_comparison: dict[str, Any],
    memory_budget_sweep: list[dict[str, Any]],
    task_order_analysis: dict[str, Any],
    ablation_results: dict[str, Any],
    risk_estimator_validation: dict[str, Any],
    statistical_comparisons: list[dict[str, Any]],
    computational_overhead: dict[str, Any],
    failure_analysis: dict[str, Any],
    failed_runs: list[dict[str, Any]],
    environment: dict[str, Any],
) -> dict[str, Any]:
    """Generate complete 16-section Phase 3.9 machine-readable validation report."""
    return {
        "schema_version": "1.0",
        "phase": "3.9",
        "suite_id": suite_id,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "data_provenance": "MEASURED_VALIDATION_DATA",
        "sections": {
            "1_research_questions": RESEARCH_QUESTIONS,
            "2_hypotheses": (
                "H1: Risk-aware dynamic replay quota allocation improves final average performance "
                "and reduces forgetting compared with static Uniform Replay at fixed budget B. "
                "H0: No reproducible advantage over Uniform Replay."
            ),
            "3_literature_positioning": (
                "See docs/research/literature/adaptive_memory_allocation_review.md. "
                "Substantial conceptual overlap with MIR, ASER, HAL, Toneva et al., and Rainbow Memory; "
                "no novelty claim is made."
            ),
            "4_experimental_design": matrix_preview,
            "5_benchmarks_and_task_sequences": benchmark,
            "6_dataset_provenance": {
                "source": benchmark.get("data_source", "synthetic_deterministic_numpy"),
                "benchmark_id": benchmark.get("benchmark_id"),
                "external_downloads": False,
            },
            "7_algorithms_and_hyperparameters": baseline_comparison,
            "8_memory_budget_configurations": memory_budget_sweep,
            "9_task_order_configurations": task_order_analysis,
            "10_ablation_results": ablation_results,
            "11_risk_estimator_analysis": risk_estimator_validation,
            "12_statistical_comparisons": statistical_comparisons,
            "13_computational_overhead": computational_overhead,
            "14_failure_analysis": failure_analysis,
            "15_limitations": [
                "Synthetic low-dimensional tabular benchmarks do not generalize directly to high-dimensional vision/NLP tasks.",
                "Retained-probe risk estimates are biased proxies due to replay overfitting and are NOT calibrated probabilities.",
                "Strict no-hidden-pool enforcement makes buffer eviction irreversible.",
                "Task-order permutations are correlated and analyzed separately from random-seed variability.",
                "CPU-only PyTorch runtime unless CUDA is explicitly reported as True.",
            ],
            "16_conclusions": [
                "Do NOT claim RAAMA superiority or novelty without statistically powered evidence across diverse real datasets.",
                f"Failed/incomplete runs disclosed: {len(failed_runs)}.",
                f"Failure-analysis signals raised: {failure_analysis.get('total_findings', 0)}.",
            ],
        },
        "environment": environment,
        "failed_runs": failed_runs,
    }


def validation_report_to_csv(report: dict[str, Any]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["section", "name", "A_mean", "A_std", "F_mean", "BWT_mean", "ret_best_mean", "runtime_s", "extra_bytes", "samples_stored", "n_valid"])
    sec = report.get("sections", {})
    for name, obj in (sec.get("7_algorithms_and_hyperparameters") or {}).items():
        writer.writerow(["baseline", name, obj.get("A_mean"), obj.get("A_std"), obj.get("F_mean"), obj.get("BWT_mean"), obj.get("ret_best_mean"), obj.get("runtime_mean"), obj.get("extra_bytes"), obj.get("samples_stored"), obj.get("n_valid")])
    for row in sec.get("8_memory_budget_configurations") or []:
        writer.writerow(["budget_sweep", f"{row.get('algorithm_id')}_B{row.get('budget')}", row.get("A_mean"), row.get("A_std"), row.get("F_mean"), row.get("BWT_mean"), row.get("ret_best_mean"), row.get("runtime_mean"), row.get("extra_bytes"), row.get("samples_stored"), row.get("n_valid")])
    for name, obj in (sec.get("10_ablation_results") or {}).items():
        writer.writerow(["ablation", name, obj.get("A_mean"), obj.get("A_std"), obj.get("F_mean"), obj.get("BWT_mean"), obj.get("ret_best_mean"), obj.get("runtime_mean"), obj.get("extra_bytes"), obj.get("samples_stored"), obj.get("n_valid")])
    return buf.getvalue()
