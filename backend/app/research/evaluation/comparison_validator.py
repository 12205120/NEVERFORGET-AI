"""Fair comparison protocol validator for continual-learning runs (Phase 3.7)."""

from typing import Any


def validate_fair_comparison(runs: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Verify whether a collection of experiment runs satisfies strict fair-comparison
    invariants before reporting rankings or statistical differences.

    Each entry in `runs` should provide:
      - run_id, algorithm_id, sequence_id, sequence_version, scenario, task_type,
        metric_name, metric_direction, model_id, model_init_policy, optimizer_policy,
        epochs_per_task, batch_size, learning_rate, random_seed,
        dataset_checksums (list/tuple), memory_usage (dict)
    """
    blocking_issues: list[str] = []
    warnings: list[str] = []
    overhead_disclosure: list[dict[str, Any]] = []

    if len(runs) < 2:
        return {
            "strictly_comparable": False,
            "blocking_issues": ["At least 2 runs are required to perform a comparison."],
            "warnings": [],
            "overhead_disclosure": [],
            "checked_fields": [],
        }

    def _check_invariant(field: str, *, blocking: bool, label: str) -> None:
        values = {str(r.get(field)) for r in runs}
        if len(values) > 1:
            msg = f"Mismatch in {label}: {sorted(values)}."
            if blocking:
                blocking_issues.append(msg)
            else:
                warnings.append(msg)

    _check_invariant("sequence_id", blocking=True, label="task sequence")
    _check_invariant("sequence_version", blocking=True, label="task sequence version")
    _check_invariant("scenario", blocking=True, label="continual-learning scenario")
    _check_invariant("task_type", blocking=True, label="task type")
    _check_invariant("metric_name", blocking=True, label="primary evaluation metric")
    _check_invariant("metric_direction", blocking=True, label="metric direction")
    _check_invariant("model_id", blocking=True, label="model architecture")

    _check_invariant("model_init_policy", blocking=False, label="model initialization policy")
    _check_invariant("optimizer_policy", blocking=False, label="optimizer transition policy")
    _check_invariant("epochs_per_task", blocking=False, label="epochs per task")
    _check_invariant("batch_size", blocking=False, label="batch size")
    _check_invariant("learning_rate", blocking=False, label="learning rate")

    # Dataset checksum provenance equality
    checksum_sets = {
        tuple(sorted(str(c) for c in (r.get("dataset_checksums") or [])))
        for r in runs
    }
    if len(checksum_sets) > 1:
        blocking_issues.append(
            "Dataset provenance checksums differ across compared runs (unequal data versions or splits)."
        )

    # Check shared seeds across distinct algorithms
    by_alg: dict[str, set[int]] = {}
    for r in runs:
        alg = str(r.get("algorithm_id", "unknown"))
        seed = r.get("random_seed")
        if isinstance(seed, int):
            by_alg.setdefault(alg, set()).add(seed)
    if len(by_alg) >= 2:
        seed_sets = list(by_alg.values())
        common = set.intersection(*seed_sets)
        if not common:
            warnings.append(
                "Algorithms do not share common random seeds; paired statistical tests are unavailable."
            )
        elif any(s != common for s in seed_sets):
            warnings.append(
                f"Only a subset of seeds ({sorted(common)}) is shared across all compared algorithms."
            )

    # Transparent method-specific memory/compute overhead disclosure
    seen_algs: set[str] = set()
    for r in runs:
        alg = str(r.get("algorithm_id", "unknown"))
        if alg in seen_algs:
            continue
        seen_algs.add(alg)
        mem = r.get("memory_usage") or {}
        overhead_disclosure.append(
            {
                "algorithm_id": alg,
                "samples_stored": mem.get("samples_stored", 0),
                "extra_state_bytes": mem.get("estimated_bytes", 0),
                "parameter_state_bytes": mem.get("parameter_state_bytes", 0),
                "overhead_note": (
                    "Replay buffer stores historical training exemplars."
                    if alg == "experience_replay"
                    else (
                        "RAAMA stores bounded historical training exemplars plus causal forgetting-risk metadata and allocation history."
                        if alg == "risk_aware_adaptive_memory"
                        else (
                            "EWC stores diagonal Fisher importance and anchor parameter snapshots."
                            if alg == "ewc"
                            else (
                                "LwF stores one frozen previous-task teacher model snapshot."
                                if alg == "learning_without_forgetting"
                                else "Zero auxiliary memory or regularization state."
                            )
                        )
                    )
                ),
            }
        )

    return {
        "strictly_comparable": len(blocking_issues) == 0,
        "blocking_issues": blocking_issues,
        "warnings": warnings,
        "overhead_disclosure": overhead_disclosure,
        "checked_fields": [
            "sequence_id",
            "sequence_version",
            "scenario",
            "task_type",
            "metric_name",
            "metric_direction",
            "model_id",
            "dataset_checksums",
            "model_init_policy",
            "optimizer_policy",
            "epochs_per_task",
            "batch_size",
            "learning_rate",
            "random_seed",
        ],
    }
