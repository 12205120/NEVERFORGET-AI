# Phase 4.3 — Remaining Requirements Before Paper Submission

**Purpose:** Concrete checklist separating what exists in Phase 4.3 from what is strictly required before submitting to any peer-reviewed ML conference or workshop.

---

## 1. Code & Correctness Prerequisites
- [ ] **Fix `C1`** (`raama.py` L401–L421): ensure `no_rebalancing` and `update_freq > 1` do not starve Tasks 1+ via Task-0 monopolization.
- [ ] **Fix `C2`** (`comparison_validator.py` L96–L108, `sequential_runner.py` L338–L353 & L821–L833): fix RAAMA metadata labels and forward `epsilon`.
- [ ] **Fix `C3`** (`replay_buffer.py` L398–L427, `raama.py` L534–L549): persist/restore NumPy `_rng` / `_policy_rng` and RAAMA config fields for deterministic resume.
- [ ] **Fix `C4`** (`sequential_runner.py` L754): persist `norm_score_matrix` for regression runs in PostgreSQL/SQLite.
- [ ] **Optional `M3`:** Add fixed-batch sampling control and unbiased held-out micro-probe slice (counted inside $B$).

## 2. Reproducibility & Archiving
- [ ] Initialize **Git** repository (`M1`) so every experiment manifest pins a commit SHA.
- [ ] Archive raw JSON/CSV reports, `pip freeze`, `.pt` checkpoints (or LFS), and SHA-256 checksums under `experiments/archive/<suite_id>/` (`H4`).
- [ ] Verify **PostgreSQL** integration tests (`0` skipped).
- [ ] Pin exact arXiv/DOI deep link for **Smith et al. (2024, CVPRW AMR)** and verify full-text PDFs of key compared papers (MIR, CBRS, DER++, ASER, AMR) before finalizing citations.

## 3. Missing Experimental Evidence (`E1`–`E9`)
- [ ] **Real benchmarks (`E1`, `E3`):** Add image/real-tabular loaders & execute **≥ 3 standard benchmarks** with **`T ≥ 5–10`** tasks (e.g., Split-MNIST, Permuted-MNIST, Split-CIFAR-10/100, real domain-shift tabular).
- [ ] **Competitive, tuned baselines (`E1`, `E2`):** Validation-split hyperparameter tuning (no test access!) across Naive, Uniform ER, Reservoir, **CBRS**, **DER++**, **MIR**, true-Fisher EWC, multi-head LwF, and Joint-training upper bound.
- [ ] **Power-analyzed repetitions (`E9`):** Formal power calculation yielding $n \ge 15\text{--}30$ paired seeds per benchmark.
- [ ] **Budget sweep (`E5`):** $B/T \in \{2, 5, 10, 20, 50\}$ with occupancy loss curves.
- [ ] **Task-order robustness (`E4`):** $\ge 6$ deterministic permutations on $T \ge 5$ (analyzed separately from seeds).
- [ ] **Unconfounded ablations (`E6`):** Re-run `no_rebalancing`, `update_freq_2`, plus `risk_only` vs `age_only` vs `loss_only` vs `unbiased_probe` vs `soft_quota`.
- [ ] **Causal probe validation (`E7`):** $\ge 60$ prospective $(r_{s,t}, F_{s+1,t})$ pairs comparing retained-buffer probes vs held-out probes vs MIR lookahead deltas.
- [ ] **Hardware Pareto (`E8`):** Wall time, FLOPs, peak RAM/VRAM on real backbones (report CPU and GPU honestly).

## 4. Manuscript & Formatting Revisions
- [ ] Replace `[EXPERIMENT REQUIRED: ...]` placeholders with real measured tables & generated vector figures (Figs. 1–7).
- [ ] Finalize **Path A** (methodological + empirical) *or* **Path B** (principled empirical / negative-result analysis) strictly from measured real-benchmark results.
- [ ] Convert draft `latex/main.tex` into the **target venue's official verified LaTeX template** only once a target venue is selected.
- [ ] Rewrite the Abstract (remove `PROVISIONAL` tag) only after all core quantitative tables are complete.
