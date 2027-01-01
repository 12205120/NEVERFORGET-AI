"""Repeatable CPU-only continual-learning demo for NEVERFORGET AI (Phase 5.3).

Runs all 5 implemented continual-learning algorithms (6 configurations) on the
built-in deterministic synthetic benchmark `synthetic_domain_il_heterogeneous_3task`
using a single fixed seed (default: 42), CPU-only PyTorch, and budget B=30.

Safety guarantees:
- Never modifies user datasets, databases, or historical research archives.
- Writes outputs strictly inside `examples/demo_run/` (or a custom --output-dir).
- Clearly marks all outputs as SYNTHETIC_DEMO (never real-world benchmark claims).

Usage (from repository root):
    backend/.venv/Scripts/python.exe scripts/run_demo.py --export-csv
"""

from __future__ import annotations

import argparse
import csv
from datetime import UTC, datetime
import json
from pathlib import Path
import sys
import time
from typing import Any

import numpy as np
import torch


REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.ml.model_registry import build_model  # noqa: E402
from app.ml.random_state import configure_random_seed  # noqa: E402
from app.research.algorithms.ewc import EWCAlgorithm  # noqa: E402
from app.research.algorithms.experience_replay import ExperienceReplayAlgorithm  # noqa: E402
from app.research.algorithms.lwf import LearningWithoutForgettingAlgorithm  # noqa: E402
from app.research.algorithms.naive_finetuning import NaiveFineTuningAlgorithm  # noqa: E402
from app.research.algorithms.raama import RiskAwareAdaptiveMemoryAlgorithm  # noqa: E402
from app.research.core.abstractions import (  # noqa: E402
    ContinualScenario,
    ModelInitPolicy,
    ResearchRunConfig,
)
from app.research.evaluation.benchmarks import generate_benchmark_data, get_benchmark  # noqa: E402
from app.research.evaluation.orchestrator import EvaluationMatrix  # noqa: E402
from app.research.metrics.definitions import compute_metric_bundle  # noqa: E402
from app.research.tasks.task_definition import ResearchTask  # noqa: E402


DEFAULT_BENCHMARK_ID = "synthetic_domain_il_heterogeneous_3task"
DEFAULT_SEED = 42
DEFAULT_BUDGET = 30
DEFAULT_EPOCHS = 10
DEFAULT_BATCH_SIZE = 16
DEFAULT_LR = 0.015


def _build_algorithm(alg_id: str) -> Any:
    if alg_id == "naive_finetuning":
        return NaiveFineTuningAlgorithm()
    if alg_id == "experience_replay":
        return ExperienceReplayAlgorithm()
    if alg_id == "ewc":
        return EWCAlgorithm()
    if alg_id == "learning_without_forgetting":
        return LearningWithoutForgettingAlgorithm()
    if alg_id == "risk_aware_adaptive_memory":
        return RiskAwareAdaptiveMemoryAlgorithm()
    raise ValueError(f"Unsupported algorithm id: {alg_id}")


def _export_task_csvs(
    splits: list[Any],
    task_ids: list[str],
    out_dir: Path,
) -> list[str]:
    """Export deterministic synthetic tasks as CSVs safe for UI upload in /datasets."""
    csv_dir = out_dir / "datasets"
    csv_dir.mkdir(parents=True, exist_ok=True)
    written: list[str] = []
    for task_id, (tr, va, te) in zip(task_ids, splits, strict=True):
        X = np.vstack([tr[0], va[0], te[0]])
        y = np.concatenate([tr[1], va[1], te[1]])
        split_tags = ["train"] * len(tr[1]) + ["val"] * len(va[1]) + ["test"] * len(te[1])
        path = csv_dir / f"demo_{task_id}.csv"
        with path.open("w", newline="", encoding="utf-8") as fh:
            writer = csv.writer(fh)
            writer.writerow(["f0", "f1", "f2", "f3", "label", "split"])
            for row, lbl, tag in zip(X, y, split_tags, strict=True):
                writer.writerow([f"{float(v):.6f}" for v in row] + [int(lbl), tag])
        written.append(str(path.relative_to(REPO_ROOT)).replace("\\", "/"))
    return written


def _run_method(
    *,
    label: str,
    alg_id: str,
    seed: int,
    init_state: dict[str, Any],
    splits: list[Any],
    task_ids: list[str],
    epochs: int,
    batch_size: int,
    lr: float,
    hp: dict[str, Any],
) -> dict[str, Any]:
    cfg = ResearchRunConfig(
        experiment_name=f"demo_{label}_s{seed}",
        protocol_id="standard_domain_il_v1",
        algorithm_id=alg_id,
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        task_sequence_id=DEFAULT_BENCHMARK_ID,
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=seed,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
        memory_strategy_id="configured",
        memory_budget_samples=hp.get("memory_capacity"),
        epochs_per_task=epochs,
        batch_size=batch_size,
        learning_rate=lr,
        algorithm_hyperparameters={
            "task_type": "classification",
            "input_dim": 4,
            "output_dim": 2,
            "optimizer": "adam",
            "device": "cpu",
            "class_labels": ["d0", "d1"],
            "model_hyperparameters": {"hidden_dims": [32, 16]},
            **hp,
        },
    )

    alg = _build_algorithm(alg_id)
    t0 = time.perf_counter()
    alg.initialize(cfg, init_state)
    matrix = EvaluationMatrix(task_ids=task_ids)

    for stage_idx, (tr, va, _te) in enumerate(splits):
        task = ResearchTask(stage_idx, task_ids[stage_idx], task_ids[stage_idx])
        alg.train_on_task(
            task,
            tr,
            context={"val_data": va, "output_dim": 2, "class_labels": ["d0", "d1"]},
        )
        if alg_id in {"experience_replay", "risk_aware_adaptive_memory"}:
            alg.after_task_complete(task, tr, dataset_id=DEFAULT_BENCHMARK_ID, dataset_version_id="demo_v1")
        else:
            alg.after_task_complete(task, tr)

        for eval_idx in range(stage_idx + 1):
            eval_task = ResearchTask(eval_idx, task_ids[eval_idx], task_ids[eval_idx])
            ev = alg.evaluate_on_task(eval_task, splits[eval_idx][2], stage_index=stage_idx)
            matrix.record(stage_idx, eval_idx, ev.accuracy)

    wall_s = time.perf_counter() - t0
    bundle = compute_metric_bundle(matrix.values, task_ids=task_ids)
    mem = alg.report_memory_usage().to_dict()

    avg_acc = bundle["metrics"]["average_performance"]["value"]
    forgetting = bundle["metrics"]["forgetting_measure"]["value"]
    bwt = bundle["metrics"]["backward_transfer"]["value"]

    return {
        "label": label,
        "algorithm_id": alg_id,
        "seed": seed,
        "average_accuracy": round(float(avg_acc), 4) if avg_acc is not None else None,
        "forgetting": round(float(forgetting), 4) if forgetting is not None else None,
        "backward_transfer": round(float(bwt), 4) if bwt is not None else None,
        "stored_samples": int(mem.get("samples_stored", 0) or 0),
        "memory_capacity": hp.get("memory_capacity"),
        "extra_state_bytes": int(mem.get("estimated_bytes", 0) or 0),
        "per_task_counts": (
            alg.raama_state_summary()["buffer_stats"]["per_task_counts"]
            if alg_id == "risk_aware_adaptive_memory"
            else None
        ),
        "wall_time_s": round(wall_s, 4),
        "evaluation_matrix": [
            [round(float(v), 4) if v is not None else None for v in row]
            for row in matrix.values
        ],
    }


def _render_markdown(payload: dict[str, Any]) -> str:
    lines = [
        "# NEVERFORGET AI — Verified Synthetic Demo Report",
        "",
        "> **Data Provenance:** `SYNTHETIC_DEMO` — generated deterministically on CPU using built-in "
        f"`{payload['config']['benchmark_id']}` (single seed `{payload['config']['seed']}`). "
        "This demonstrates platform execution only, **not** statistical proof or real-world benchmark performance.",
        "",
        f"- **Generated (UTC):** `{payload['generated_at_utc']}`",
        f"- **PyTorch Version:** `{payload['environment']['torch_version']}` (`device: cpu`)",
        f"- **Model:** `SimpleMLP` (`hidden_dims=[32, 16]`, `fresh_optimizer_per_task`)",
        f"- **Replay Budget B:** `{payload['config']['replay_budget']}` samples",
        f"- **Total Runtime:** `{payload['total_wall_time_s']:.3f} s`",
        "",
        "## Results Summary (Single-Seed Demo)",
        "",
        "| Method | Avg. Accuracy (A2) | Forgetting (F2) | BWT2 | Stored / Budget | Extra Bytes | Wall (s) |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for row in payload["results"]:
        budget = f"{row['stored_samples']} / {row['memory_capacity']}" if row["memory_capacity"] else "0 / 0"
        lines.append(
            f"| `{row['label']}` | {row['average_accuracy']:.4f} | {row['forgetting']:.4f} | "
            f"{row['backward_transfer']:+.4f} | {budget} | {row['extra_state_bytes']:,} | {row['wall_time_s']:.3f} |"
        )
    lines.extend(
        [
            "",
            "## Important Interpretation Warning",
            "Single-seed runs fluctuate substantially due to random initialization and batch ordering "
            "(for example, on seed `42` alone RAAMA can appear slightly ahead of or tied with Uniform ER). "
            "Across the 8-seed exploratory study (`seeds 42-49`), RAAMA scored `0.6833 +/- 0.0882` vs. "
            "Uniform ER `0.7052 +/- 0.0458` (`p_holm = 1.0000`, losing 5/8 seeds). See "
            "`docs/research/publication/tables/table1_algorithm_comparison.md` and "
            "`docs/research/publication/tables/table6_statistical_comparisons.md`.",
            "",
        ]
    )
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run repeatable CPU-only NEVERFORGET AI demo.")
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED)
    parser.add_argument("--budget", type=int, default=DEFAULT_BUDGET)
    parser.add_argument("--epochs", type=int, default=DEFAULT_EPOCHS)
    parser.add_argument("--output-dir", type=Path, default=REPO_ROOT / "examples" / "demo_run")
    parser.add_argument("--export-csv", action="store_true", help="Export task CSVs for UI upload in /datasets.")
    args = parser.parse_args()

    out_dir: Path = args.output_dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    bench = get_benchmark(DEFAULT_BENCHMARK_ID)
    task_ids = list(bench.task_names)
    splits = generate_benchmark_data(DEFAULT_BENCHMARK_ID, args.seed)

    exported_csvs: list[str] = []
    if args.export_csv:
        exported_csvs = _export_task_csvs(splits, task_ids, out_dir)

    configure_random_seed(args.seed, deterministic=True)
    base_model = build_model(
        model_id="simple_mlp",
        task_type="classification",
        input_dim=bench.input_dim,
        output_dim=bench.output_dim,
        hyperparameters={"hidden_dims": [32, 16]},
    )
    init_state = {k: v.detach().clone() for k, v in base_model.state_dict().items()}

    methods: list[tuple[str, str, dict[str, Any]]] = [
        ("naive_finetuning", "naive_finetuning", {}),
        ("er_uniform", "experience_replay", {"memory_capacity": args.budget, "selection_strategy": "random_per_task"}),
        ("er_reservoir", "experience_replay", {"memory_capacity": args.budget, "selection_strategy": "reservoir_sampling"}),
        ("ewc_separate", "ewc", {"ewc_lambda": 100.0, "ewc_strategy": "separate"}),
        ("lwf_shared", "learning_without_forgetting", {"temperature": 2.0, "alpha": 0.5}),
        ("raama_experimental", "risk_aware_adaptive_memory", {"memory_capacity": args.budget}),
    ]

    t_all0 = time.perf_counter()
    results = [
        _run_method(
            label=label,
            alg_id=alg_id,
            seed=args.seed,
            init_state=init_state,
            splits=splits,
            task_ids=task_ids,
            epochs=args.epochs,
            batch_size=DEFAULT_BATCH_SIZE,
            lr=DEFAULT_LR,
            hp=hp,
        )
        for label, alg_id, hp in methods
    ]
    total_wall = time.perf_counter() - t_all0

    config_payload = {
        "data_provenance": "SYNTHETIC_DEMO",
        "benchmark_id": DEFAULT_BENCHMARK_ID,
        "task_ids": task_ids,
        "seed": args.seed,
        "deterministic": True,
        "model_id": "simple_mlp",
        "model_hyperparameters": {"hidden_dims": [32, 16]},
        "optimizer_policy": "fresh_optimizer_per_task",
        "optimizer": "adam",
        "learning_rate": DEFAULT_LR,
        "batch_size": DEFAULT_BATCH_SIZE,
        "epochs_per_task": args.epochs,
        "replay_budget": args.budget,
        "device": "cpu",
        "exported_csvs": exported_csvs,
    }
    results_payload = {
        "data_provenance": "SYNTHETIC_DEMO",
        "generated_at_utc": datetime.now(UTC).isoformat(),
        "environment": {
            "python_version": sys.version.split()[0],
            "torch_version": torch.__version__,
            "cuda_available": bool(torch.cuda.is_available()),
        },
        "config": config_payload,
        "total_wall_time_s": round(total_wall, 4),
        "results": results,
    }

    (out_dir / "demo_config.json").write_text(json.dumps(config_payload, indent=2), encoding="utf-8")
    (out_dir / "demo_results.json").write_text(json.dumps(results_payload, indent=2), encoding="utf-8")
    (out_dir / "demo_report.md").write_text(_render_markdown(results_payload), encoding="utf-8")

    print(f"Demo complete in {total_wall:.3f}s -> {out_dir}")
    for row in results:
        print(
            f"  {row['label']:<20} A2={row['average_accuracy']:.4f}  "
            f"F2={row['forgetting']:.4f}  BWT2={row['backward_transfer']:+.4f}  "
            f"stored={row['stored_samples']:>2}  t={row['wall_time_s']:.3f}s"
        )


if __name__ == "__main__":
    main()
