# Phase 4.2 — Academic Research Positioning (Executive Summary)

**Platform:** NEVERFORGET AI  
**Subject:** Risk-Aware Adaptive Memory Allocation (RAAMA)  
**Date:** 2026-12-30 · **Status:** Pre-experimental repositioning complete (**NOT ready for paper outlining/drafting**).

---

## 1. Position at a Glance

| Dimension | Position |
|---|---|
| **Research Domain** | Continual Learning — Fixed-Budget Episodic Replay Allocation |
| **Verified Literature Anchors** | **27 primary references** verified via web search ([related_work_review.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/related_work_review.md)), spanning McCloskey & Cohen (1989) through Smith et al. (2024, AMR). |
| **Closest Prior Work** | **MIR** (Aljundi et al. 2019 — lookahead-gradient *retrieval*), **AMR** (Smith et al. 2024 — abundant-memory MAB *sampling*), **ASER** (Shim et al. 2021 — Shapley *sample* value), **CBRS** (Chrysakis & Moens 2020 — *class-balanced* storage). |
| **Primary Refined RQ** | *Under a strictly fixed replay budget `B` (no hidden pool), when does gradient-free task-level forgetting-risk quota reallocation improve retention over uniform/stream-balanced replay, and when do eviction irreversibility or probe bias prevent any benefit?* |
| **Most Viable Paper Framing** | **Empirical / boundary-condition study** (investigating **G2 + G4 + G5**: probe validity, budget-threshold crossover & eviction irreversibility, compute-efficiency Pareto) — **not** a "novel SOTA algorithm" claim. |
| **Current Evidence Status** | Synthetic CPU-only `R⁴` (`T ≤ 3`, `n = 8` exploratory). RAAMA **trailed Uniform** at `B = 30` (`0.6833 ± 0.0882` vs `0.7052 ± 0.0458`, `p_holm = 1.0`). |
| **Ready for Paper Outlining?** | **No.** Complete `C1`–`C4`, Git + archive (`M1`/`H4`), real benchmarks (`H1`), tuned baselines + CBRS/DER++/MIR (`H2`), and `n ≥ 15` powered suites (`H3`) first. |

---

## 2. Strategic Decision Gate (After Real Benchmarks Run)

Once real benchmarks (`E1`–`E11`) complete cleanly, **choose the honest paper path strictly based on measured data**:
1. **Path A — Methodological + Empirical Paper:** Only if an unconfounded RAAMA (or explicitly pre-registered soft/non-destructive successor) beats Uniform, Reservoir, **and** CBRS across ≥ 3 real benchmarks under equal bytes and tuned baselines with statistical power.
2. **Path B — Empirical / Negative-Result Analysis Paper:** If strict `no-hidden-pool` risk-aware task quotas consistently fail to beat static baselines due to eviction irreversibility and probe memorization bias — **publishable as a principled analysis/negative-result contribution** comparing gradient-free task quotas vs CBRS, MIR, and DER++ (very well suited to continual-learning workshops and reproducibility tracks).

---

## 3. Complete Phase 4.2 Document Suite

1. [related_work_review.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/related_work_review.md) — 27 verified primary references (plus correction of HAL 2020 → 2021 and De Lange early-access vs print year).
2. [related_methods_comparison.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/related_methods_comparison.md) — 15-method matrix tagged `[P]`/`[I]`/`[R]`/`[U]`.
3. [research_gap_analysis.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/research_gap_analysis.md) — 6 candidate gaps honestly evaluated.
4. [refined_research_questions.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/refined_research_questions.md) — Refined primary RQ + `RQ1`–`RQ7` + `RQ5b` measurability audit.
5. [contribution_statement.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/contribution_statement.md) — Confirmed, proposed, and empirically supported tiers + prohibited claims.
6. [evidence_requirements.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/evidence_requirements.md) — 11-row (`E1`–`E11`) pre-paper experiment checklist.
7. [research_positioning.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/research_positioning.md) — This executive summary.
