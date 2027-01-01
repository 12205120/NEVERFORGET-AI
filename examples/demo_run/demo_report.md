# NEVERFORGET AI — Verified Synthetic Demo Report

> **Data Provenance:** `SYNTHETIC_DEMO` — generated deterministically on CPU using built-in `synthetic_domain_il_heterogeneous_3task` (single seed `42`). This demonstrates platform execution only, **not** statistical proof or real-world benchmark performance.

- **Generated (UTC):** `2026-12-30T08:06:10.196871+00:00`
- **PyTorch Version:** `2.16.0+cpu` (`device: cpu`)
- **Model:** `SimpleMLP` (`hidden_dims=[32, 16]`, `fresh_optimizer_per_task`)
- **Replay Budget B:** `30` samples
- **Total Runtime:** `2.558 s`

## Results Summary (Single-Seed Demo)

| Method | Avg. Accuracy (A2) | Forgetting (F2) | BWT2 | Stored / Budget | Extra Bytes | Wall (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `naive_finetuning` | 0.5083 | 0.6625 | -0.6625 | 0 / 0 | 0 | 0.569 |
| `er_uniform` | 0.7417 | 0.3000 | -0.3000 | 30 / 30 | 2,640 | 0.308 |
| `er_reservoir` | 0.7417 | 0.3000 | -0.3000 | 30 / 30 | 2,640 | 0.363 |
| `ewc_separate` | 0.4917 | 0.6875 | -0.6875 | 0 / 0 | 17,328 | 0.614 |
| `lwf_shared` | 0.6333 | -0.0500 | +0.0500 | 0 / 0 | 2,888 | 0.376 |
| `raama_experimental` | 0.7500 | 0.3000 | -0.3000 | 29 / 30 | 2,552 | 0.327 |

## Important Interpretation Warning
Single-seed runs fluctuate substantially due to random initialization and batch ordering (for example, on seed `42` alone RAAMA can appear slightly ahead of or tied with Uniform ER). Across the 8-seed exploratory study (`seeds 42-49`), RAAMA scored `0.6833 +/- 0.0882` vs. Uniform ER `0.7052 +/- 0.0458` (`p_holm = 1.0000`, losing 5/8 seeds). See `docs/research/publication/tables/table1_algorithm_comparison.md` and `docs/research/publication/tables/table6_statistical_comparisons.md`.
