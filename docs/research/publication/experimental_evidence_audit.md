# Phase 4.1 — Experimental Evidence Audit

**Audit Date:** 2026-12-30  
**Scope:** Complete inventory of all experiments, datasets, checkpoints, logs, and reported metrics across the repository and agent scratch directory.

---

## 1. Critical Finding: Evidence Storage & Provenance Gap

> **NO persisted experiment databases, model checkpoints, datasets, or JSON/CSV run outputs exist inside `c:\Dell\NeverForget Ai`.**

A full recursive listing of `c:\Dell\NeverForget Ai\backend\` confirmed zero `storage/`, `.db`, `.sqlite`, `.pt`, `.pth`, `.csv`, or `.json` run artifacts. All reported results come from **ephemeral validation scripts** executed in the agent's scratch directory (`C:\Users\DELL\.gemini\antigravity\brain\8c6032ea-b81d-4d52-a3d3-c134248ad052\scratch\`) and transcribed into markdown docs. Pytest runs create real runs & `.pt` checkpoints inside `tmp_path` fixtures that are deleted immediately after each test.

---

## 2. Complete Inventory of Documented Experiments

| Experiment Doc | Script / Artifact | Dataset & Version | Scenario & Tasks | Model | Seeds (`n`) | Budgets | Real vs Demo/Synthetic | Status |
|---|---|---|---|---|---:|---|---|---|
| [naive_finetuning_validation.md](file:///c:/Dell/NeverForget%20Ai/docs/research/experiments/naive_finetuning_validation.md) | Ephemeral script (not in repo) | Synthetic 2D Gaussian clusters (`σ=0.45`, no version) | Disjoint Class-IL, 2 tasks (4 classes) | `SimpleMLP [64, 32]` | `42` (`n=1`) | `0` | **Synthetic** (measured CPU) | Verified code path, anecdotal `n=1` |
| [experience_replay_validation.md](file:///c:/Dell/NeverForget%20Ai/docs/research/experiments/experience_replay_validation.md) | Ephemeral script (not in repo) | Synthetic 2D Gaussian clusters (`σ=0.45`) | Disjoint Class-IL, 2 tasks | `SimpleMLP [64, 32]` | `42–44` (`n=3`) | `0, 20` | **Synthetic** (measured CPU) | Pipeline check, ceiling effect (`1.0000`) |
| [ewc_validation.md](file:///c:/Dell/NeverForget%20Ai/docs/research/experiments/ewc_validation.md) | `scratch/validate_ewc.py`, `validate_ewc_nonsat.py` | 3 synthetic suites (2D Class-IL, noisy `R^4` Class-IL, `R^4` Domain-IL) | Class-IL & Domain-IL, 2 tasks | `SimpleMLP [64,32]` / `[32,16]` | `42–44` (`n=3`) | `0, 20` (`ewc` `10..1000`) | **Synthetic** (measured CPU) | Exploratory; exposes Fisher saturation |
| [lwf_validation.md](file:///c:/Dell/NeverForget%20Ai/docs/research/experiments/lwf_validation.md) | `scratch/validate_lwf_4way.py` | `synthetic_domain_il_shifted_2task` (`R^4`) | Shared-head Domain-IL, 2 tasks | `SimpleMLP [32, 16]` | `42–44` (`n=3`) | `0, 20` (`lwf` `T∈{2,4}`, `α∈{0.5,1,2}`) | **Synthetic** (measured CPU) | Exploratory; `n=3` |
| [adaptive_memory_validation.md](file:///c:/Dell/NeverForget%20Ai/docs/research/experiments/adaptive_memory_validation.md) | `scratch/validate_raama_ablations.py` | `synthetic_domain_il_heterogeneous_3task` (`R^4`) | Shared-head Domain-IL, 3 tasks | `SimpleMLP [32, 16]` | `42–46` (`n=5`) | `B=30` | **Synthetic** (measured CPU) | Exploratory; RAAMA did not beat Uniform |
| [adaptive_memory_ablations.md](file:///c:/Dell/NeverForget%20Ai/docs/research/experiments/adaptive_memory_ablations.md) | `scratch/validate_raama_ablations.py` | `synthetic_domain_il_heterogeneous_3task` (`R^4`) | Shared-head Domain-IL, 3 tasks | `SimpleMLP [32, 16]` | `42–46` (`n=5`) | `B∈{15,30,60}` | **Synthetic** (measured CPU) | Exploratory; exposes irreversibility |
| [final_validation_report.md](file:///c:/Dell/NeverForget%20Ai/docs/research/validation/final_validation_report.md) | `scratch/run_phase39_validation.py` → `scratch/phase39_report.json` (`55,552 B`) | `synthetic_domain_il_heterogeneous_3task` (`R^4`) | Shared-head Domain-IL, 3 tasks (4 orders) | `SimpleMLP [32, 16]` | `42–49` (`n=8` Study A); `42–46` (`n=5` B/C/D) | `B∈{12,24,30,48,72}` | **Synthetic** (measured CPU, `208` runs, `0` failed) | Exploratory; **raw JSON exists in scratch only** |
| Frontend Analytics/Overview tabs | `src/data/analyticsData.ts` etc. | Hardcoded illustrative matrices | N/A | N/A | N/A | N/A | **DEMO DATA** (clearly labeled) | UI prototype only — **not** evidence |

---

## 3. Traceability & Missing Evidence Check

- **Traceability of Phase 3.9 metrics:** Verified directly against `scratch/phase39_report.json` (`generated_at: 2026-12-30T03:33:53.672554+00:00`). All Study A–F figures match the JSON output verbatim. However, **per-run `.pt` checkpoints, per-epoch curves, and PostgreSQL `ResearchEvaluation` rows were not saved** by `run_phase39_validation.py` (it executed algorithm objects directly in memory without going through `SequentialBaselineExecutionAdapter`).
- **Missing real-world evidence:**
  - **Zero** real-world vision benchmarks (e.g., Split-MNIST, Permuted-MNIST, Split-CIFAR-10/100, Core50, Tiny-ImageNet).
  - **Zero** real-world NLP/text or multi-task tabular benchmarks (e.g., UCI, OpenML, real domain-shift streams).
  - **Zero** long-horizon sequences (`T ≥ 5–20` tasks — critical for EMA smoothing and task-age effects).
  - **Zero** `pilot_powered` or publication-powered runs (`n ≥ 10–30` independent seeds across multiple benchmarks).
  - **Zero** GPU/CUDA measurements (`torch 2.16.0+cpu` only).
- **Missing-value integrity:** Checked `metrics/definitions.py`, `statistical_analysis.py`, and `validation_suite.py`: missing values (`None`) are **never** silently converted to `0.0`.
