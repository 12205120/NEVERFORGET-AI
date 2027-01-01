# Phase 4.2 — Contribution Statement & Prohibited Claims

**Date:** 2026-12-30  
**Strict Rule:** Separate demonstrably implemented engineering, proposed methodology, and empirically backed findings. Never blur these three tiers.

---

## 1. One-Paragraph Research Positioning Statement

NEVERFORGET AI is an open, reproducible continual-learning research platform designed to evaluate sequential learning baselines and memory-allocation policies under strict resource accounting, leak-free split isolation, and causal validation rules. Within this platform, we investigate **Risk-Aware Adaptive Memory Allocation (RAAMA)** — a lightweight, gradient-free prototype policy that reallocates a strictly bounded replay buffer (`Σ b_t ≤ B`, with no hidden candidate pool) across observed tasks using smoothed degradation measured on retained task-specific probes. Rather than proposing RAAMA as a novel or superior replacement for established adaptive replay methods (such as MIR, ASER, DER++, or AMR), we frame it as a controlled empirical testbed examining the trade-off between forgetting-signal responsiveness, replay-memorization probe bias, and irreversible buffer eviction under fixed storage constraints.

---

## 2. Concise Problem Statement

When a continual-learning model must operate within a strictly fixed episodic buffer capacity `B` without retaining evicted samples in a hidden pool, allocating slots uniformly across tasks ignores heterogeneous inter-task interference. Conversely, existing forgetting-aware methods either assume abundant storage and adapt sampling only (e.g., AMR), adapt retrieval per step via costly virtual lookahead gradients (e.g., MIR), or score individual examples with high compute cost (e.g., ASER). It remains empirically unclear whether **lightweight, task-level quota reallocation driven by retained-probe degradation** provides net retention gains once **irreversible eviction**, **probe overfitting bias**, and **task-order variance** are strictly enforced and fairly benchmarked.

---

## 3. Proposed Method Summary (Actual Current Implementation)

1. Before and after training on incoming task `t`, measure read-only performance on each prior task's retained buffer slice (`d_j = max(0, p_before - p_after)` for higher-is-better metrics).
2. Update an EMA-smoothed risk proxy `r_j <- β r_j + (1 - β) d_j` (optionally adding `w_age · log(1 + age)`).
3. Compute unnormalized weights `w_j = (r_j + ε)^γ` and deterministically map them to bounded integer quotas `b_j ∈ [b_min, b_max]` satisfying `Σ b_j ≤ B` via largest-remainder rounding with lexicographic tie-breaking.
4. Permanently evict excess examples via random subset downsampling (`no hidden pool`) and insert up to `b_t` examples from incoming task `t`.

*(No algorithmic changes made during Phase 4.2.)*

---

## 4. Three-Tier Contribution Breakdown

### A. Confirmed Engineering Contributions *(Demonstrably Implemented in Repository)*
1. **End-to-end continual-learning research platform** with FastAPI orchestration, SQLAlchemy/Alembic schema (`0001..0005`), SHA-256 dataset versioning, `weights_only=True` safe checkpoints, and React/TypeScript Midnight Research Lab UI.
2. **Five genuine, modular PyTorch continual-learning implementations** (`naive_finetuning`, `experience_replay` with `random_per_task` & `reservoir_sampling`, `ewc` separate & online, `learning_without_forgetting` shared-head KL, and experimental `risk_aware_adaptive_memory`) sharing a controlled `fresh_optimizer_per_task` policy.
3. **Leak-free evaluation & statistical verification suite:** train-only `FittedPreprocessor`, withheld test labels, missing-value-safe matrices (`None ≠ 0`), SciPy paired tests + Holm–Bonferroni correction, strictly causal prospective risk validator, and automated 6-mode failure analyzer.
4. **Honest audit & failure transparency:** Read-only `Publication Audit` UI tab and 16-section validation reporting explicitly surfacing negative and inconclusive results without hiding failures.

*(Caveats documented in Phase 4.1: `C1`–`C4` bugs remain unfixed pending approval, PostgreSQL is absent locally, and no Git repo/archive exists inside the workspace.)*

### B. Proposed Methodological Contributions *(Design Only — Effectiveness NOT Established)*
1. Formalizing **strictly bounded (`no-hidden-pool`), gradient-free task-quota reallocation** via deterministic bounded integer rounding (`AblationConfig`, `ForgettingRiskEstimator`, `RiskAwareAllocationPolicy`).
2. A **causal prospective validation protocol** isolating stage-`s` risk estimates from stage-`(s+1)` forgetting drops, paired with explicit eviction-irreversibility accounting (`occupancy / B` loss tracking).
3. Potential empirical characterization (once executed on real benchmarks) of **when** task-level risk-aware eviction helps vs fails relative to static replay and modern baselines.

### C. Empirically Supported Contributions *(Strictly Evidence-Backed Only)*
- **Pipeline verification findings (synthetic CPU only, exploratory `n = 8`):**
  - On `synthetic_domain_il_heterogeneous_3task` (`B = 30`, `n = 8`), all replay methods (`er_uniform_30`, `er_reservoir_30`, `raama_risk_30`) and `lwf_T2_a0.5` significantly outperformed `naive_finetuning` after Holm–Bonferroni correction (`m = 15`, `α = 0.05`), while empirical-Fisher `ewc_sep_100` did not (`p_holm = 1.0`).
  - **Empirical negative finding documented reproducibly:** At `B = 30` (`n = 8`), strict `no-hidden-pool` eviction irreversibility caused RAAMA to lose `4.4–13.3%` capacity across sweeps and fail to beat Uniform Replay (`0.6833 ± 0.0882` vs `0.7052 ± 0.0458`, `p_holm = 1.0`).
- **Real-world scientific contributions:** **None yet (explicitly incomplete).** Zero real-world benchmarks or power-analyzed suites have been executed.

---

## 5. Claims That MUST NOT Yet Be Made
- Do **not** claim RAAMA is **novel** or the first forgetting-aware replay allocation method.
- Do **not** claim RAAMA **outperforms** Uniform Replay, Reservoir Sampling, CBRS, MIR, DER++, EWC, or LwF in general.
- Do **not** claim retained-probe risk scores are **calibrated forgetting probabilities**.
- Do **not** cite `no_rebalancing` or `update_freq_2` Phase 3.9 ablations as evidence of rebalancing value until bug **`C1`** is fixed and re-run.
- Do **not** generalize findings from synthetic `R⁴` 3-task tabular experiments to vision, NLP, or real-world continual learning.
- Do **not** claim the repository is currently **ready for academic paper submission**.
