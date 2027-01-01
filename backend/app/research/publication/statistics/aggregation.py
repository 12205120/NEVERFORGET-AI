"""Missing-safe statistical aggregation strictly grouped by (algorithm, seed)."""

import math
from typing import Any

import numpy as np
from scipy import stats


def validate_metric_finite(value: Any) -> float | None:
    """Return float if finite, else None (never silently substitutes zero!)."""
    if value is None or isinstance(value, bool):
        return None
    try:
        fv = float(value)
    except (TypeError, ValueError):
        return None
    return fv if math.isfinite(fv) else None


def aggregate_group_by_seed(
    records: list[dict[str, Any]],
    *,
    metric_key: str,
    group_key: str = "algorithm_id",
    seed_key: str = "seed",
    confidence: float = 0.95,
) -> dict[str, dict[str, Any]]:
    """
    Aggregate metric values strictly at the INDEPENDENT SEED level per group.

    If multiple records share the same `(group_key, seed_key)`, they are flagged
    as duplicate/within-seed observations and averaged WITHIN that seed first —
    NEVER treated as separate independent seeds!
    Missing/non-finite entries are counted in `n_excluded` and never zero-filled.
    """
    nested: dict[str, dict[int, list[float]]] = {}
    excluded_counts: dict[str, int] = {}
    duplicate_warnings: dict[str, int] = {}

    for rec in records:
        grp = str(rec.get(group_key, "unknown"))
        seed_raw = rec.get(seed_key)
        val = validate_metric_finite(rec.get(metric_key))
        nested.setdefault(grp, {})
        excluded_counts.setdefault(grp, 0)
        duplicate_warnings.setdefault(grp, 0)
        if not isinstance(seed_raw, int) or val is None:
            excluded_counts[grp] += 1
            continue
        bucket = nested[grp].setdefault(seed_raw, [])
        if len(bucket) >= 1:
            duplicate_warnings[grp] += 1
        bucket.append(val)

    output: dict[str, dict[str, Any]] = {}
    for grp in sorted(nested.keys()):
        seed_map = nested[grp]
        # Collapse within-seed repeats before computing cross-seed stats
        seed_vals = [float(np.mean(vs)) for _, vs in sorted(seed_map.items())]
        n_valid = len(seed_vals)
        seeds_used = sorted(seed_map.keys())
        base: dict[str, Any] = {
            "group": grp,
            "n_valid": n_valid,
            "n_excluded": excluded_counts[grp],
            "within_seed_repeats_collapsed": duplicate_warnings[grp],
            "seeds": seeds_used,
            "mean": None,
            "std": None,
            "median": None,
            "ci_low": None,
            "ci_high": None,
            "ci_level": confidence,
        }
        if n_valid >= 1:
            arr = np.asarray(seed_vals, dtype=np.float64)
            mean_v = float(np.mean(arr))
            base["mean"] = round(mean_v, 6)
            base["median"] = round(float(np.median(arr)), 6)
            if n_valid >= 2:
                sd = float(np.std(arr, ddof=1))
                base["std"] = round(sd, 6)
                if sd > 0.0:
                    lo, hi = stats.t.interval(confidence, df=n_valid - 1, loc=mean_v, scale=sd / math.sqrt(n_valid))
                    base["ci_low"] = round(float(lo), 6)
                    base["ci_high"] = round(float(hi), 6)
                else:
                    base["ci_low"] = round(mean_v, 6)
                    base["ci_high"] = round(mean_v, 6)
        output[grp] = base
    return output
