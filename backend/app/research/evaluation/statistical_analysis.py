"""Statistical aggregation & paired comparison powered by SciPy + NumPy (Phase 3.7).

Scientific caveats enforced directly in returned payloads:
- Never presents p-values as proof of scientific significance.
- Distinguishes insufficient (n < 3), exploratory (3 <= n < 10), and pilot (n >= 10) counts.
- Reports failed/missing repetitions explicitly instead of dropping them silently.
- Applies Holm-Bonferroni step-down FWER correction for multiple pairwise tests.
"""

import math
from typing import Any

import numpy as np
from scipy import stats


def _evidence_tier(n: int) -> str:
    if n < 3:
        return "insufficient_n"
    if n < 10:
        return "exploratory"
    return "pilot_powered"


def aggregate_seed_values(
    values: list[float | None],
    *,
    confidence: float = 0.95,
    total_attempted: int | None = None,
) -> dict[str, Any]:
    """Compute descriptive statistics and Student's t CI across repeated seeds."""
    valid = [float(v) for v in values if v is not None and math.isfinite(float(v))]
    attempted = total_attempted if total_attempted is not None else len(values)
    n_valid = len(valid)
    n_missing = max(0, attempted - n_valid)

    if n_valid == 0:
        return {
            "n_attempted": attempted,
            "n_valid": 0,
            "n_failed_or_missing": n_missing,
            "mean": None,
            "std": None,
            "median": None,
            "min": None,
            "max": None,
            "ci_level": confidence,
            "ci_low": None,
            "ci_high": None,
            "evidence_tier": "insufficient_n",
            "notes": ["No valid finite measurements available."],
        }

    arr = np.asarray(valid, dtype=np.float64)
    mean_v = float(np.mean(arr))
    med_v = float(np.median(arr))
    min_v = float(np.min(arr))
    max_v = float(np.max(arr))

    notes: list[str] = []
    if n_missing > 0:
        notes.append(f"{n_missing} repetition(s) failed or produced missing metrics.")

    std_v: float | None = None
    ci_low: float | None = None
    ci_high: float | None = None
    if n_valid >= 2:
        std_v = float(np.std(arr, ddof=1))
        if std_v > 0.0:
            se = std_v / math.sqrt(n_valid)
            lo, hi = stats.t.interval(confidence, df=n_valid - 1, loc=mean_v, scale=se)
            ci_low = float(lo)
            ci_high = float(hi)
        else:
            ci_low = mean_v
            ci_high = mean_v
            notes.append("Zero sample variance across valid repetitions.")
    else:
        notes.append("Standard deviation and CI require at least 2 valid repetitions.")

    if n_valid < 3:
        notes.append("Very small sample size (n < 3): treat as anecdotal/smoke test only.")
    elif n_valid < 10:
        notes.append(
            "Exploratory sample size (3 <= n < 10): parametric assumptions cannot be verified reliably."
        )

    return {
        "n_attempted": attempted,
        "n_valid": n_valid,
        "n_failed_or_missing": n_missing,
        "mean": round(mean_v, 6),
        "std": round(std_v, 6) if std_v is not None else None,
        "median": round(med_v, 6),
        "min": round(min_v, 6),
        "max": round(max_v, 6),
        "ci_level": confidence,
        "ci_low": round(ci_low, 6) if ci_low is not None else None,
        "ci_high": round(ci_high, 6) if ci_high is not None else None,
        "evidence_tier": _evidence_tier(n_valid),
        "notes": notes,
    }


def paired_comparison(
    *,
    label_a: str,
    label_b: str,
    values_by_seed_a: dict[int, float | None],
    values_by_seed_b: dict[int, float | None],
    metric_name: str,
    metric_direction: str = "higher_is_better",
    confidence: float = 0.95,
) -> dict[str, Any]:
    """
    Perform paired statistical comparison strictly on shared seeds with finite values.
    Reports differences `d = a - b`, paired Student's t-test, Wilcoxon signed-rank test,
    Cohen's d_z paired effect size, CI, and explicit assumption/evidence warnings.
    """
    shared_seeds = sorted(set(values_by_seed_a.keys()).intersection(values_by_seed_b.keys()))
    paired_a: list[float] = []
    paired_b: list[float] = []
    used_seeds: list[int] = []
    dropped_seeds: list[int] = []

    for s in shared_seeds:
        va = values_by_seed_a.get(s)
        vb = values_by_seed_b.get(s)
        if va is None or vb is None or not math.isfinite(float(va)) or not math.isfinite(float(vb)):
            dropped_seeds.append(s)
            continue
        paired_a.append(float(va))
        paired_b.append(float(vb))
        used_seeds.append(s)

    n = len(used_seeds)
    notes: list[str] = []
    if dropped_seeds:
        notes.append(f"Excluded shared seed(s) with missing/non-finite metrics: {dropped_seeds}.")

    if n == 0:
        return {
            "label_a": label_a,
            "label_b": label_b,
            "metric_name": metric_name,
            "metric_direction": metric_direction,
            "n_paired": 0,
            "seeds_used": [],
            "seeds_excluded": dropped_seeds,
            "status": "unavailable",
            "reason": "No shared valid seeds between algorithms.",
            "evidence_tier": "insufficient_n",
            "notes": notes,
        }

    diffs = np.asarray(paired_a, dtype=np.float64) - np.asarray(paired_b, dtype=np.float64)
    mean_d = float(np.mean(diffs))
    med_d = float(np.median(diffs))
    std_d = float(np.std(diffs, ddof=1)) if n >= 2 else None

    ci_low: float | None = None
    ci_high: float | None = None
    t_stat: float | None = None
    t_pval: float | None = None
    wilcoxon_stat: float | None = None
    wilcoxon_pval: float | None = None
    cohens_dz: float | None = None

    if n < 2:
        notes.append("Paired tests, SD, CI, and effect size require n >= 2 shared seeds.")
    elif std_d is not None and std_d <= 1e-12:
        ci_low = mean_d
        ci_high = mean_d
        cohens_dz = None
        if abs(mean_d) <= 1e-12:
            t_stat = 0.0
            t_pval = 1.0
            wilcoxon_stat = 0.0
            wilcoxon_pval = 1.0
            notes.append("All paired differences are identically zero.")
        else:
            notes.append(
                "Zero variance across non-zero paired differences; parametric t-statistic is undefined."
            )
    else:
        assert std_d is not None
        se = std_d / math.sqrt(n)
        lo, hi = stats.t.interval(confidence, df=n - 1, loc=mean_d, scale=se)
        ci_low = float(lo)
        ci_high = float(hi)
        t_res = stats.ttest_rel(paired_a, paired_b)
        t_stat = float(t_res.statistic)
        t_pval = float(t_res.pvalue)
        cohens_dz = mean_d / std_d

        nonzero_diffs = diffs[np.abs(diffs) > 1e-12]
        if len(nonzero_diffs) >= 1:
            try:
                w_res = stats.wilcoxon(paired_a, paired_b, zero_method="wilcox")
                wilcoxon_stat = float(w_res.statistic)
                wilcoxon_pval = float(w_res.pvalue)
            except ValueError as exc:
                notes.append(f"Wilcoxon signed-rank test unavailable: {exc}")
        else:
            wilcoxon_stat = 0.0
            wilcoxon_pval = 1.0

    if n < 6:
        notes.append(
            "Small sample size (n < 6): Wilcoxon exact p-value resolution is coarse and normality "
            "for paired t-test cannot be assumed. Do NOT claim statistical proof."
        )
    elif n < 10:
        notes.append("Exploratory comparison (6 <= n < 10): p-values are descriptive indicators only.")

    # Shapiro-Wilk normality check when n >= 3 and non-degenerate
    normality_check: dict[str, Any]
    if n >= 3 and std_d is not None and std_d > 1e-12:
        sh_stat, sh_p = stats.shapiro(diffs)
        normality_check = {
            "test": "shapiro_wilk",
            "statistic": round(float(sh_stat), 6),
            "p_value": round(float(sh_p), 6),
            "note": (
                "Low power for small n; failure to reject normality does not prove normality."
            ),
        }
    else:
        normality_check = {
            "test": "shapiro_wilk",
            "statistic": None,
            "p_value": None,
            "note": "Requires n >= 3 and non-zero difference variance.",
        }

    return {
        "label_a": label_a,
        "label_b": label_b,
        "metric_name": metric_name,
        "metric_direction": metric_direction,
        "status": "available",
        "n_paired": n,
        "seeds_used": used_seeds,
        "seeds_excluded": dropped_seeds,
        "mean_diff_a_minus_b": round(mean_d, 6),
        "std_diff": round(std_d, 6) if std_d is not None else None,
        "median_diff": round(med_d, 6),
        "ci_level": confidence,
        "ci_low": round(ci_low, 6) if ci_low is not None else None,
        "ci_high": round(ci_high, 6) if ci_high is not None else None,
        "paired_t_stat": round(t_stat, 6) if t_stat is not None and math.isfinite(t_stat) else None,
        "paired_t_pvalue": round(t_pval, 6) if t_pval is not None and math.isfinite(t_pval) else None,
        "wilcoxon_stat": round(wilcoxon_stat, 6) if wilcoxon_stat is not None else None,
        "wilcoxon_pvalue": round(wilcoxon_pval, 6) if wilcoxon_pval is not None else None,
        "cohens_dz": round(cohens_dz, 6) if cohens_dz is not None and math.isfinite(cohens_dz) else None,
        "assumption_checks": normality_check,
        "evidence_tier": _evidence_tier(n),
        "notes": notes,
    }


def apply_holm_bonferroni(
    comparisons: list[dict[str, Any]],
    *,
    p_value_key: str = "paired_t_pvalue",
    alpha: float = 0.05,
) -> list[dict[str, Any]]:
    """
    Apply step-down Holm-Bonferroni family-wise error rate correction across
    a family of pairwise comparisons. Preserves original list ordering.
    """
    indexed_p: list[tuple[int, float]] = []
    for idx, comp in enumerate(comparisons):
        raw_p = comp.get(p_value_key)
        if isinstance(raw_p, (int, float)) and math.isfinite(float(raw_p)):
            indexed_p.append((idx, float(raw_p)))

    m = len(indexed_p)
    adjusted_map: dict[int, float] = {}
    if m > 0:
        indexed_p.sort(key=lambda pair: pair[1])
        running_max = 0.0
        for rank, (orig_idx, p_val) in enumerate(indexed_p):
            adj = min(1.0, (m - rank) * p_val)
            running_max = max(running_max, adj)
            adjusted_map[orig_idx] = round(running_max, 6)

    out: list[dict[str, Any]] = []
    for idx, comp in enumerate(comparisons):
        p_adj = adjusted_map.get(idx)
        out.append(
            {
                **comp,
                "correction_method": "holm_bonferroni",
                "num_tests_in_family": m,
                "adjusted_pvalue": p_adj,
                "below_alpha_after_correction": (p_adj < alpha) if p_adj is not None else None,
                "alpha": alpha,
            }
        )
    return out
