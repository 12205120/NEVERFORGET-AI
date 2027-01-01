# Phase 4.2 — Related Methods Comparison Matrix

**Date:** 2026-12-30  
**Epistemic Legend:**
- **[P]** Verified published method design (see [related_work_review.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/related_work_review.md)).
- **[I]** Interpretation / comparison judgment for positioning purposes.
- **[R]** Actual verified implementation in NEVERFORGET AI repository.
- **[U]** Unverified assumption requiring full-text or experimental confirmation.

---

## 1. Structural Comparison Matrix

| Method | Memory Strategy | Memory Budget | Allocation Unit | Forgetting Awareness | Adaptivity | Extra Compute Overhead | Rebalancing / Redistribution | Main Limitation |
|---|---|---|---|---|---|---|---|---|
| **Reservoir Sampling** (Vitter 1985) `[P][R]` | Uniform single-pass replacement (Algorithm R) | Fixed `B` | Stream example | None | None (probability `B/n`) | Negligible `O(1)` | Implicit uniform slot overwrite | Crowds out minority classes/rare tasks under imbalance `[P]`. |
| **Uniform Per-Task ER** (Chaudhry et al. 2019; repo `random_per_task`) `[P][R]` | Equal random quota per seen task | Fixed `B` | Task | None | Shrinks equally as `T` grows | Low `O(B)` | Equal shrinking per new task | Ignores task heterogeneity & interference differences `[I]`. |
| **iCaRL** (Rebuffi et al. 2017) `[P]` | Herding toward class feature means + distillation | Fixed `B` | Class | Indirect (distillation) | Equal per-class shrinking | Feature extraction per class | Recomputes exemplar subsets | Relies on representation quality & task boundaries `[P]`. |
| **CBRS** (Chrysakis & Moens 2020) `[P]` | Class-balancing reservoir sampling | Fixed `B` | Class | None | Balances largest class down | Low `O(C)` | Replaces from largest class | Targets **class imbalance**, not differential forgetting risk `[P][I]`. |
| **GEM** (Lopez-Paz & Ranzato 2017) `[P]` | Episodic memory + QP gradient projection | Fixed per-task / total | Task | Gradient conflict (inner prod.) | Per-step constraint active set | **High** (QP + per-task grads) | Static storage quotas | High compute cost; static storage allocation `[P]`. |
| **A-GEM** (Chaudhry et al. 2019) `[P]` | Single averaged episodic gradient constraint | Fixed | Pooled past tasks | Averaged gradient conflict | Per-step projection check | Medium (1 extra grad) | Static storage quotas | Loses per-task vulnerability resolution `[I]`. |
| **MIR** (Aljundi et al. 2019) `[P]` | Virtual lookahead interference-based **retrieval** | Fixed `B` | Buffered example | **Yes** (lookahead loss delta) | **Per-step retrieval** | **High** (virtual update + scoring) | Reservoir storage; adaptive **retrieval** only | Extra backward/forward lookahead cost; does not resize storage quotas `[P][I]`. |
| **GSS** (Aljundi et al. 2019) `[P]` | Gradient-diversity maximization for **storage** | Fixed `B` | Example | Indirect (diversity proxy) | Sample-wise replacement | High (per-sample grads) | Replaces least-diverse sample | Sensitive to noisy gradients; no explicit forgetting tracker `[P][I]`. |
| **ASER** (Shim et al. 2021) `[P]` | Adversarial Shapley value scoring | Fixed `B` | Example | **Yes** (interference vs support) | Storage **and** retrieval | **High** (Shapley approx) | Replaces low-Shapley examples | Higher compute/implementation complexity than task-level quotas `[P][I]`. |
| **HAL** (Chaudhry et al. 2021) `[P]` | Synthetic hindsight anchor meta-learning | Fixed `B` + anchors | Anchor / class | **Yes** (max-forgotten target) | Meta-optimized anchors | High (bilevel/meta-opt) | Updates synthetic anchors | Optimizes pseudo-points rather than real stored examples `[P]`. |
| **DER / DER++** (Buzzega et al. 2020) `[P]` | Reservoir buffer storing `(x, z)` / `(x, y, z)` logits | Fixed `B` (+ logit vector) | Stream example | Indirect (functional KD) | None on quotas | Low (+logit storage) | Implicit reservoir overwrite | Complementary axis (**what** to store per slot, not **how many**) `[P][I]`. |
| **Rainbow Memory** (Bang et al. 2021) `[P]` | Classification uncertainty + augmentation diversity | Fixed `B` | Example / class | Indirect (uncertainty) | Per-stage selection | Medium–High (aug passes) | Re-ranks stored & new pool | Assumes vision data augmentations `[P]`. |
| **OCS** (Yoon et al. 2022) `[P]` | Online coreset gradient/affinity selection | Fixed `B` | Minibatch / task | Indirect (coreset fidelity) | Per-batch / task | Medium–High (grad norms) | Coreset update | Depends on gradient alignment approximations `[P]`. |
| **AMR** (Smith et al. 2024) `[P]` | Multi-armed bandit + Boltzmann **replay sampling** | **Abundant / Full** (compute-limited) | Cluster / past task | **Yes** (forgetting propensity) | **Online sampling probs** | Low (offsets new-task steps) | **Sampling only** (no eviction!) | Assumes **abundant storage**; does not solve fixed-buffer eviction `[P]`. |
| **RAAMA** (*This Repo*, experimental) `[R]` | Retained-probe degradation → bounded integer task quotas | **Strict fixed `B`** (no hidden pool) | **Task** | **Yes** (uncalibrated probe delta proxy) | Task-boundary quota rebalance | **Very low** (~`0.0064s` probe+rebalance on synthetic `R⁴`) | **Irreversible** random subset eviction | **Eviction irreversibility**, **replay-overfitting probe bias**, confounded `no_rebalancing`/`update_freq_2` bug, failed to beat Uniform at `B≤30` (`n=8`) `[R]`. |

---

## 2. Positioning Synthesis `[I]`

No competing method should be caricatured to make RAAMA appear original:
- **Forgetting-driven prioritization** is **already thoroughly established** (MIR, ASER, HAL, Toneva et al., AMR).
- **Dynamic sampling / retrieval** without eviction is strongly addressed by **MIR** (storage-limited, lookahead grads) and **AMR** (abundant storage, MAB Boltzmann sampling).
- **Imbalance-aware storage** is strongly addressed by **CBRS** (class-level balancing).
- **RAAMA's actual narrow design point** is: *strict fixed-storage `B` (zero hidden pool), gradient-free task-boundary integer quota reallocation driven by retained-probe degradation.* Our Phase 3.9 empirical evidence shows this specific design point **suffers severe irreversible capacity loss (`4.4–13.3%`)** and has **not** yet beaten Uniform Replay at `B = 30`.
