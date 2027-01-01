# Research Integrity Policy

**NEVERFORGET AI** exists to investigate continual learning, catastrophic forgetting, and adaptive replay memory with scientific honesty. Every contributor, maintainer, and downstream researcher using this repository is expected to uphold these principles.

## Core Principles

1. **No Fabricated Results:** Never invent, round favorably, synthesize, or manually alter metrics, figures, tables, logs, or screenshots to make an algorithm or UI appear stronger than it is.
2. **No Misleading Benchmarks:** Always report the exact benchmark, dataset version, task count, feature dimensionality, hardware (`cpu`/GPU), model architecture, replay budget $B$, and sample size $n$. Never present synthetic low-dimensional toy results as real-world evidence.
3. **No Hidden Data Leakage:** Preprocessors, normalization statistics, replay selection, risk estimators, and hyperparameter tuning must **never** read test splits or future task information.
4. **No Unsupported Novelty Claims:** Distinguish working hypotheses (such as **RAAMA**) from established contributions. Cite primary literature accurately using verified venues, years, and identifiers (DOI/arXiv).
5. **No Selective Reporting:** Do not cherry-pick winning seeds (e.g., presenting single-seed `42` without disclosing the 8-seed `42–49` distribution) or omit failed runs without explicit, pre-defined exclusion criteria.
6. **Preserve Negative, Null, and Inconclusive Findings:** Record outcomes where a proposed method ties, trails, or exhibits higher variance than simpler baselines. For example, this repository retains the Phase 3.9 finding that RAAMA scored `0.6833 ± 0.0882` vs. Uniform ER `0.7052 ± 0.0458` (`p_holm = 1.0000`, losing 5/8 seeds) at `B=30`.
7. **Reproducible Experiment Configurations:** Provide deterministic seeds, exact command lines, software versions, optimizer policies (`fresh_optimizer_per_task`), and raw summary outputs alongside derived claims.
8. **Disclose Dataset, Model & Code Limitations:** Openly document known engineering defects (such as `C1`–`C4` and the `Live Benchmark Lab` `/jobs` route-ordering bug), unsupported task modalities, and compute constraints.

## Provenance Labeling Standard

All UI views, reports, and documentation must apply the correct provenance label:

| Label | Meaning |
| --- | --- |
| `LIVE API` | Live record fetched from or saved to the backend REST API |
| `DEMO DATA` / `ILLUSTRATIVE` | Static placeholder data for UI preview only — never scientific evidence |
| `SYNTHETIC_DEMO` | Real PyTorch execution on deterministic synthetic fixtures (e.g., `scripts/run_demo.py`) |
| `REAL EXPERIMENT DATA` | Verified measurements from real, documented benchmark datasets under the full fairness protocol |

## Reporting Integrity Concerns

If you discover data leakage, a metric bug, an erroneous citation, or a misleading claim anywhere in the repository, please open a **[Research Methodology Issue](../../.github/ISSUE_TEMPLATE/research_methodology.yml)** with reproducible evidence. Do not modify historical experiment archives silently — document corrections transparently in `DEVELOPMENT_LOG.md` and affected audit files.
