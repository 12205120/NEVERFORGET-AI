# Phase 4.3 — Technical & Academic Quality Review

**Reviewed Artifact:** [manuscript.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/manuscript.md)  
**Reviewer Verdict:** **Draft is scientifically honest and structurally complete, NOT submission-ready.**

---

## 1. Ten-Dimension Academic Quality Check

| Dimension | Rating | Notes & Specific Action Needed |
|---|---|---|
| **Scientific clarity** | Strong | Clear progression from continual learning $\rightarrow$ fixed-budget asymmetry $\rightarrow$ narrow hypothesis $\rightarrow$ honest negative findings. |
| **Technical correctness** | Partial | Equations & pseudocode match `raama.py` & `adaptive_allocation.py` verbatim; **C1 bug** explicitly disclosed rather than hidden. Fix `C1`–`C4` before next revision. |
| **Logical consistency** | Strong | Title, provisional abstract, RQs, results, discussion, and conclusions all align on **no superiority / no novelty**. |
| **Terminology precision** | Strong | Properly distinguishes empirical vs true Fisher, shared-head vs multi-head LwF, uncalibrated risk proxy vs probability, Domain-IL vs Class-IL, exploratory vs powered. |
| **Contribution precision** | Strong | Three-tier separation prevents conflating engineering features with scientific breakthroughs. |
| **Literature coverage** | Adequate (needs PDF check) | **27 verified references** via web search (including AMR 2024, CBRS 2020, Kunstner 2019, van de Ven 2022). Full-text checks still recommended before camera-ready citation of fine-grained numbers. |
| **Experimental transparency** | Strong | Exact measured outputs reported verbatim; 3 failure modes and 0.0219 deficit vs Uniform openly disclosed; confounded ablations flagged. |
| **Reproducibility** | **Weak** | No Git repository, no committed raw artifact archive inside workspace, PostgreSQL absent locally, RNG resume gap (`C3`). |
| **Unsupported claims check** | **Pass** | Zero novelty claims, zero superiority claims, zero fabricated metrics, zero demo data leakage. |
| **Citation correctness** | Verified metadata | HAL venue corrected (`AAAI 2020` → `2021`); De Lange print year corrected (`2022`). Note: **Ref #23 (Smith et al., 2024)** should have its exact CVF Open Access deep link / arXiv ID pinned before submission. |

---

## 2. Specific Technical Inconsistencies Discovered & Flagged in Draft
1. **`raama.py` L401–L421 (`C1`):** Confounds `no_rebalancing` and `update_freq_2` (Task-0 monopolization). Flagged in Alg. 1, Sec. 4.4, Table in Sec. 6.4, and Sec. 8.
2. **`comparison_validator.py` L96–L108 & `sequential_runner.py` L821–L833 (`C2`):** Mislabel RAAMA metadata; `epsilon` missing at L338–L353.
3. **`replay_buffer.py` L398–L427 & `raama.py` L534–L549 (`C3`):** Mid-sequence checkpoint resume drops RNG states and RAAMA replay fields.
4. **`sequential_runner.py` L754 (`C4`):** Writes `None`s into DB column for regression runs.
5. **Effective replay batch shrink (`replay_buffer.py` L205):** `sample_batch` draws without replacement $\min(k, |M|)$, confounding gradient variance when eviction shrinks $|M| < B$.

---

## 3. Statements Requiring Additional Evidence Before Submission
- Any claim about **real-world** continual-learning behavior (currently synthetic `R⁴` only).
- Any claim regarding the **`B = 48, 72` crossover** (`n = 5` descriptive only — requires `n >= 15–30`).
- Any claim that **EMA smoothing $\beta$** helps or hurts (`T = 3` is too short).
- Any claim that **retained-probe risk** tracks **population forgetting** reliably (`p = 0.0783` on `n = 16`).
- Any claim comparing RAAMA's **runtime/memory efficiency** against modern baselines (requires GPU/CPU Pareto benchmarks on ResNet/ViT/real tabular models).
