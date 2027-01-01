"""Regression tests for Phase 5.6 audit-defect fixes (C1, C2, C3, C4)."""

from dataclasses import replace

import numpy as np

from app.research.algorithms.raama import RiskAwareAdaptiveMemoryAlgorithm
from app.research.core.abstractions import (
    ContinualScenario,
    ModelInitPolicy,
    ResearchRunConfig,
)
from app.research.evaluation.comparison_validator import validate_fair_comparison
from app.research.memory.replay_buffer import ReplayBuffer
from app.research.tasks.task_definition import ResearchTask


def _make_task_data(seed: int, n: int = 30) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    X = rng.normal(0.0, 1.0, size=(n, 4)).astype(np.float32)
    y = rng.integers(0, 2, size=(n,), dtype=np.int64)
    return X, y


def test_c1_raama_no_rebalancing_prevents_task1_starvation() -> None:
    """Task 1+ must receive reserved min_quota slots even when enable_dynamic_rebalancing=False."""
    cfg = ResearchRunConfig(
        experiment_name="c1_no_reb",
        protocol_id="standard_domain_il_v1",
        algorithm_id="risk_aware_adaptive_memory",
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        task_sequence_id="seq_c1",
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=42,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
        memory_strategy_id="configured",
        memory_budget_samples=12,
        epochs_per_task=1,
        batch_size=8,
        learning_rate=0.01,
        algorithm_hyperparameters={
            "task_type": "classification",
            "input_dim": 4,
            "output_dim": 2,
            "optimizer": "adam",
            "device": "cpu",
            "memory_capacity": 12,
            "ablation": {
                "enable_dynamic_rebalancing": False,
                "min_quota_per_task": 2,
            },
        },
    )
    alg = RiskAwareAdaptiveMemoryAlgorithm()
    alg.initialize(cfg, None)

    for idx in range(3):
        rt = ResearchTask(idx, f"t{idx}", f"t{idx}")
        data = _make_task_data(100 + idx)
        alg.train_on_task(rt, data)
        alg.after_task_complete(rt, data)

    counts = alg.replay_buffer.per_task_counts()
    assert len(alg.replay_buffer) <= 12
    assert counts.get("t0", 0) >= 2
    assert counts.get("t1", 0) >= 2
    assert counts.get("t2", 0) >= 2


def test_c1_raama_update_freq_2_prevents_odd_task_starvation() -> None:
    """Skipped odd task index under update_frequency=2 must not get 0 slots."""
    cfg = ResearchRunConfig(
        experiment_name="c1_freq2",
        protocol_id="standard_domain_il_v1",
        algorithm_id="risk_aware_adaptive_memory",
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        task_sequence_id="seq_c1_f2",
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=7,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
        memory_strategy_id="configured",
        memory_budget_samples=10,
        epochs_per_task=1,
        batch_size=8,
        learning_rate=0.01,
        algorithm_hyperparameters={
            "task_type": "classification",
            "input_dim": 4,
            "output_dim": 2,
            "optimizer": "adam",
            "device": "cpu",
            "memory_capacity": 10,
            "ablation": {
                "enable_dynamic_rebalancing": True,
                "update_frequency": 2,
                "min_quota_per_task": 2,
            },
        },
    )
    alg = RiskAwareAdaptiveMemoryAlgorithm()
    alg.initialize(cfg, None)

    for idx in range(2):
        rt = ResearchTask(idx, f"t{idx}", f"t{idx}")
        data = _make_task_data(200 + idx)
        alg.train_on_task(rt, data)
        alg.after_task_complete(rt, data)

    counts = alg.replay_buffer.per_task_counts()
    assert len(alg.replay_buffer) == 10
    assert counts.get("t1", 0) == 2


def test_c2_comparison_validator_labels_raama_overhead_accurately() -> None:
    """RAAMA must not fall through to the 'Zero auxiliary memory' overhead note."""
    base = {
        "sequence_id": "seq",
        "sequence_version": "1",
        "scenario": "domain_incremental",
        "task_type": "classification",
        "metric_name": "accuracy",
        "metric_direction": "higher_is_better",
        "model_id": "simple_mlp",
        "dataset_checksums": ["abc"],
        "model_init_policy": "shared_initial_state_snapshot",
        "optimizer_policy": "fresh_optimizer_per_task",
        "epochs_per_task": 1,
        "batch_size": 8,
        "learning_rate": 0.01,
        "random_seed": 42,
    }
    res = validate_fair_comparison(
        [
            {
                **base,
                "run_id": "r1",
                "algorithm_id": "naive_finetuning",
                "memory_usage": {"samples_stored": 0, "estimated_bytes": 0, "parameter_state_bytes": 2952},
            },
            {
                **base,
                "run_id": "r2",
                "algorithm_id": "risk_aware_adaptive_memory",
                "memory_usage": {"samples_stored": 20, "estimated_bytes": 1760, "parameter_state_bytes": 2952},
            },
        ]
    )
    raama_notes = [n for n in res["overhead_disclosure"] if n["algorithm_id"] == "risk_aware_adaptive_memory"]
    assert len(raama_notes) == 1
    assert "RAAMA" in raama_notes[0]["overhead_note"]
    assert "Zero auxiliary" not in raama_notes[0]["overhead_note"]


def test_c2_sequential_runner_forwards_epsilon_and_raama_note() -> None:
    """Source-level guard verifying C2 sequential_runner epsilon & note fields remain wired."""
    from pathlib import Path

    src = Path(__file__).resolve().parent.parent / "app" / "research" / "evaluation" / "sequential_runner.py"
    text = src.read_text(encoding="utf-8")
    assert '"epsilon",' in text
    assert "Measured Risk-Aware Adaptive Memory Allocation (RAAMA," in text


def test_c3_replay_buffer_rng_roundtrip_is_deterministic() -> None:
    """Deserializing ReplayBuffer restores exact _rng state so subsequent samples match."""
    buf1 = ReplayBuffer(max_capacity=20, selection_strategy="reservoir_sampling", input_dim=4, seed=123)
    buf1.update_after_task(0, _make_task_data(1, n=40), task_id="t0")
    snap = buf1.to_serializable_dict()
    assert "rng_state" in snap

    buf2 = ReplayBuffer(max_capacity=20, selection_strategy="reservoir_sampling", input_dim=4, seed=999)
    buf2.load_serializable_dict(snap)

    s1_x, s1_y = buf1.sample_batch(8)
    s2_x, s2_y = buf2.sample_batch(8)
    assert s1_x is not None and s2_x is not None
    assert s1_y is not None and s2_y is not None
    assert np.array_equal(s1_x, s2_x)
    assert np.array_equal(s1_y, s2_y)


def test_c3_raama_checkpoint_restores_policy_rng_and_replay_config() -> None:
    """RAAMA save_state/load_state preserves policy_rng_state, replay_ratio, and replay_batch_size."""
    cfg = ResearchRunConfig(
        experiment_name="c3_raama",
        protocol_id="standard_domain_il_v1",
        algorithm_id="risk_aware_adaptive_memory",
        scenario=ContinualScenario.DOMAIN_INCREMENTAL,
        task_sequence_id="seq_c3",
        dataset_id=None,
        model_id="simple_mlp",
        random_seed=42,
        deterministic=True,
        model_init_policy=ModelInitPolicy.SHARED_INITIAL_STATE_SNAPSHOT,
        memory_strategy_id="configured",
        memory_budget_samples=12,
        epochs_per_task=1,
        batch_size=8,
        learning_rate=0.01,
        algorithm_hyperparameters={
            "task_type": "classification",
            "input_dim": 4,
            "output_dim": 2,
            "optimizer": "adam",
            "device": "cpu",
            "memory_capacity": 12,
            "replay_ratio": 0.75,
            "replay_batch_size": 5,
        },
    )
    a1 = RiskAwareAdaptiveMemoryAlgorithm()
    a1.initialize(cfg, None)
    rt = ResearchTask(0, "t0", "t0")
    data = _make_task_data(10)
    a1.train_on_task(rt, data)
    a1.after_task_complete(rt, data)

    snap = a1.save_state()
    rs = snap.extra_metadata["raama_state"]
    assert "policy_rng_state" in rs
    assert rs["replay_ratio"] == 0.75
    assert rs["replay_batch_size"] == 5

    # Initialize a second instance with different config & confirm restoration
    cfg2 = replace(
        cfg,
        random_seed=999,
        algorithm_hyperparameters={
            **cfg.algorithm_hyperparameters,
            "replay_ratio": 0.1,
            "replay_batch_size": 1,
        },
    )
    a2 = RiskAwareAdaptiveMemoryAlgorithm()
    a2.initialize(cfg2, None)
    a2.load_state(snap)

    assert a2._replay_ratio == 0.75
    assert a2._replay_batch_size == 5
    assert float(a1._policy_rng.random()) == float(a2._policy_rng.random())


def test_c4_sequential_runner_persists_regression_norm_score_matrix() -> None:
    """Source-level guard verifying C4 persists norm_score_matrix for regression evaluations."""
    from pathlib import Path

    src = Path(__file__).resolve().parent.parent / "app" / "research" / "evaluation" / "sequential_runner.py"
    text = src.read_text(encoding="utf-8")
    assert "evaluation_matrix=(" in text
    assert 'if task_type == "regression"' in text
    assert "norm_score_matrix.values" in text
