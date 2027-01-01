# Demo Configuration Reference

Exact parameters used by the repeatable **Phase 5.3 CPU Demo** (`scripts/run_demo.py`).

> **Data Provenance:** `SYNTHETIC_DEMO` — deterministic synthetic tabular data generated via NumPy inside `backend/app/research/evaluation/benchmarks.py`. Zero external downloads, zero user data touched.

## Benchmark Specification
- **Benchmark ID:** `synthetic_domain_il_heterogeneous_3task`
- **Scenario:** Domain-Incremental Learning (`domain_incremental`), binary classification (`d0`, `d1`)
- **Feature Space:** $\mathbb{R}^4$ Gaussian clusters with asymmetric task interference across 3 tasks (`het_t0`, `het_t1`, `het_t2`)
- **Samples per Task:** 200 total (120 train / 40 validation / 40 test, deterministic `60/20/20` split)
- **Exported CSVs (`--export-csv`):**
  - `examples/demo_run/datasets/demo_het_t0.csv`
  - `examples/demo_run/datasets/demo_het_t1.csv`
  - `examples/demo_run/datasets/demo_het_t2.csv`

## Model & Optimization Configuration
- **Model ID:** `simple_mlp` (`SimpleMLP`, `hidden_dims=[32, 16]`, `dropout=0.1`)
- **Input / Output:** `input_dim=4`, `output_dim=2` (shared binary head)
- **Optimizer Policy:** `fresh_optimizer_per_task` (`Adam`, `lr=0.015`)
- **Epochs per Task:** `10`
- **Batch Size:** `16`
- **Random Seed:** `42` (`deterministic=True`)
- **Device:** `cpu` (GPU optional if installed, not required)

## Algorithms Executed (6 Configurations)

| Label | Algorithm ID | Key Hyperparameters | Replay Budget $B$ |
| --- | --- | --- | ---: |
| `naive_finetuning` | `naive_finetuning` | None (baseline) | 0 |
| `er_uniform` | `experience_replay` | `selection_strategy="random_per_task"` | 30 |
| `er_reservoir` | `experience_replay` | `selection_strategy="reservoir_sampling"` | 30 |
| `ewc_separate` | `ewc` | `ewc_lambda=100.0`, `ewc_strategy="separate"` | 0 *(Fisher snapshot)* |
| `lwf_shared` | `learning_without_forgetting` | `temperature=2.0`, `alpha=0.5` | 0 *(teacher snapshot)* |
| `raama_experimental` | `risk_aware_adaptive_memory` | Default causal risk policy | 30 |

## Expected Resource Requirements
- **Measured Runtime (CPU):** `2.56 seconds` total for all 6 methods (Python `3.14.2`, PyTorch `2.16.0+cpu`).
- **Disk Output:** `< 100 KB` in `examples/demo_run/` (JSON config, JSON results, Markdown report, 3 small CSVs).
- **RAM:** Minimal (< 300 MB process RSS including PyTorch import).
- **Safety:** Does **not** overwrite existing datasets, PostgreSQL tables, or historical research artifacts.

Machine-readable source: [examples/demo_run/demo_config.json](../../examples/demo_run/demo_config.json)
