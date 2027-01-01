# Phase 4.5 — Final Prioritized Research Action Plan

**Outcome Gate:** Complete **P0** and **P1** items before attempting a paper submission.

---

## P0 — Critical Correctness & Integrity Fixes (Immediate)
1. **Fix `C1` (`raama.py` L401–L421):** Prevent Task 0 from monopolizing `B` when `enable_dynamic_rebalancing=False` or `update_frequency > 1`; add unit tests and re-run Study D ablations.
2. **Fix `C2` (`comparison_validator.py` L96–L108, `sequential_runner.py` L338–L353 & L821–L833):** Correct RAAMA `overhead_note` & `result_summary["note"]` and forward `epsilon`.
3. **Fix `C3` (`replay_buffer.py` L398–L427, `raama.py` L534–L549):** Serialize/restore NumPy `_rng` / `_policy_rng` states and RAAMA replay fields for bitwise-consistent mid-sequence checkpoint resume.
4. **Fix `C4` (`sequential_runner.py` L754):** Persist `norm_score_matrix.values` into `ResearchEvaluation.evaluation_matrix` for regression runs.
5. **Pin Smith et al. (2024) deep link:** Update `references.bib` & `manuscript.md` Ref #23 with `arXiv:2404.12526`, pp. `3605–3615`, and CVF Open Access URL.

## P1 — Essential Scientific & Reproducibility Milestones
6. **Initialize Git + archive bundle (`M1`, `H4`):** Commit repo (clean `.gitignore`), generate `pip freeze` lockfile, remove absolute local paths (`C:\Users\DELL\...`) from exported manifests, and verify PostgreSQL tests (`0` skipped).
7. **Persist per-seed raw arrays & stage-wise matrices:** Extend runner JSON output to unlock **`fig3`** ($A_0 \dots A_T$), **`fig9`** (per-task risk/quota series), $F_2$/$\mathrm{ret}_{\text{best}}$ CIs, and independent raw-array recomputation.
8. **Real-world multi-task benchmarks (`H1`, `E3`):** Add image & real tabular loaders (`adapters.py`, `model_registry.py`) and evaluate **≥ 3 standard benchmarks with `T ≥ 5–10` tasks** (e.g., Split-MNIST, Permuted-MNIST, Split-CIFAR-10/100, real domain-shift tabular).
9. **Fair baseline tuning & modern replay baselines (`H2`, `E1`–`E2`):** Validation-split hyperparameter tuning (zero test access!), true-Fisher EWC option, multi-head LwF option, Joint-training upper bound, and **CBRS + DER++ + MIR**.
10. **Power-analyzed suites (`H3`, `E5`, `E9`):** Formal power calculation (`n ≥ 15–30` seeds, `≥ 6` task orders separately from seeds, `B/T ∈ {2, 5, 10, 20, 50}`) and cluster-aware causal risk analysis (`E7`).

## P2 — Methodological Follow-Up & Submission Polish
11. **Probe-bias & soft-quota variant (`RQ5b`, `M3`):** Compare retained-buffer probes vs unbiased held-out micro-probes counted inside `B`, fixed vs capped replay batches, and soft/non-destructive reallocation.
12. **Hardware Pareto (`E8`, `L3`):** Run GPU/CPU wall-time, FLOPs, peak RAM/VRAM benchmarks on real backbones.
13. **Manuscript finalization:** Decide **Path A** vs **Path B** strictly from measured real-benchmark results; regenerate all 9 figures + 6 tables; replace `[EXPERIMENT REQUIRED]` placeholders; migrate `main.tex` to target venue's verified official template; polish `fig1` top arc spacing.
