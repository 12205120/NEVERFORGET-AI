# Phase 4.2 — Verified Related Work Review

**Date:** 2026-12-30  
**Verified References:** **22 primary papers** (bibliographic metadata verified via web search against arXiv, ACM, IEEE, PNAS, PMLR, AAAI, CVF, and *Nature Machine Intelligence* records; replaces the unverified 11-entry draft from Phase 3.8).  
**Integrity Note:** Method summaries below reflect published abstracts and verified primary metadata. Full-text mathematical proofs and exact hyperparameter tables of external papers should still be cross-checked directly from PDFs before citing fine-grained numerical claims in a final manuscript.

> **Correction Caught During Verification:** In the earlier Phase 3.8 draft ([adaptive_memory_allocation_review.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/literature/adaptive_memory_allocation_review.md)), **HAL** (`arXiv:2002.08165`) was listed as `AAAI 2020`; verified venue is **AAAI 2021**. **De Lange et al.** was early-access 2021, print **IEEE TPAMI Vol. 44, No. 7, July 2022**.

---

## 1. Continual Learning Foundations, Scenarios & Metrics

| # | Reference (Verified Bibliographic Entry) | Identifier | Summary & Relevance to RAAMA |
|---:|---|---|---|
| **1** | McCloskey, M., & Cohen, N. J. (1989). *Catastrophic interference in connectionist networks: The sequential learning problem.* Psychology of Learning and Motivation, 24, 109–165. | DOI: [10.1016/S0079-7421(08)60536-8](https://doi.org/10.1016/S0079-7421(08)60536-8) | Foundational demonstration of catastrophic forgetting under sequential training. Motivates the entire problem domain. |
| **2** | van de Ven, G. M., Tuytelaars, T., & Tolias, A. S. (2022). *Three types of incremental learning.* Nature Machine Intelligence, 4(12). | DOI: [10.1038/s42256-022-00568-3](https://doi.org/10.1038/s42256-022-00568-3) | Formalizes Task-IL, Domain-IL, and Class-IL scenarios based on task-ID availability at test time. Directly governs NEVERFORGET AI's scenario taxonomy and compatibility guards. |
| **3** | Chaudhry, A., Dokania, P. K., Ajanthan, T., & Torr, P. H. S. (2018). *Riemannian Walk for Incremental Learning: Understanding Forgetting and Intransigence.* ECCV 2018. | [arXiv:1801.10112](https://arxiv.org/abs/1801.10112) | Formalizes Average Accuracy, Forgetting Measure, and Intransigence (plasticity) used in continual-learning evaluation. |
| **4** | De Lange, M., Aljundi, R., Masana, M., Parisot, S., Jia, X., Leonardis, A., Slabaugh, G., & Tuytelaars, T. (2022). *A Continual Learning Survey: Defying Forgetting in Classification Tasks.* IEEE TPAMI, 44(7), 3366–3385. *(Early Access 2021)* | DOI: [10.1109/TPAMI.2021.3057446](https://doi.org/10.1109/TPAMI.2021.3057446) · [arXiv:1909.08383](https://arxiv.org/abs/1909.08383) | Comprehensive taxonomy and benchmark of 11 CL methods under unified task-IL protocols (capacity, weight decay, task order). |
| **5** | Mai, Z., Li, R., Jeong, J., Quispe, D., Kim, H., & Sanner, S. (2022). *Online Continual Learning in Image Classification: An Empirical Survey.* Neurocomputing, 469, 28–51. | DOI: [10.1016/j.neucom.2021.10.021](https://doi.org/10.1016/j.neucom.2021.10.021) · [arXiv:2101.10423](https://arxiv.org/abs/2101.10423) | Empirical survey highlighting MIR and practical replay tricks in single-pass online CL. Establishes baseline expectations we have not yet benchmarked against. |

---

## 2. Regularization, Distillation & Fisher Baselines (Implemented in Repo)

| # | Reference (Verified Bibliographic Entry) | Identifier | Summary & Relevance to RAAMA |
|---:|---|---|---|
| **6** | Kirkpatrick, J., Pascanu, R., Rabinowitz, N., Veness, J., Desjardins, G., Rusu, A. A., Milan, K., Quan, J., Ramalho, T., Grabska-Barwinska, A., Hassabis, D., Clopath, C., Kumaran, D., & Hadsell, R. (2017). *Overcoming catastrophic forgetting in neural networks.* PNAS. | DOI: [10.1073/pnas.1611835114](https://doi.org/10.1073/pnas.1611835114) | Introduces EWC quadratic penalty weighted by diagonal Fisher information. Basis of repo's `ewc` (`separate`) baseline. |
| **7** | Schwarz, J., Luketina, J., Czarnecki, W. M., Grabska-Barwińska, A., Teh, Y. W., Pascanu, R., & Hadsell, R. (2018). *Progress & Compress: A scalable framework for continual learning.* ICML 2018. | [arXiv:1805.06370](https://arxiv.org/abs/1805.06370) | Introduces Online EWC consolidation (`O(|θ|)` memory). Basis of repo's `ewc` (`online`) variant. |
| **8** | Kunstner, F., Balles, L., & Hennig, P. (2019). *Limitations of the empirical Fisher approximation for natural gradient descent.* NeurIPS 2019. | [arXiv:1905.12558](https://arxiv.org/abs/1905.12558) | Explains why empirical Fisher (true labels `y_n`) diverges from true Fisher and degrades near zero-gradient optima — directly relevant to the saturated Fisher collapse observed in Phase 3.5! |
| **9** | Hinton, G., Vinyals, O., & Dean, J. (2015). *Distilling the Knowledge in a Neural Network.* arXiv preprint. | [arXiv:1503.02531](https://arxiv.org/abs/1503.02531) | Introduces temperature-scaled soft targets and knowledge distillation loss used inside repo's `learning_without_forgetting`. |
| **10** | Li, Z., & Hoiem, D. (2018). *Learning without Forgetting.* IEEE TPAMI, 40(12), 2935–2947. *(ECCV 2016: [DOI](https://doi.org/10.1007/978-3-319-46493-0_37))* | DOI: [10.1109/TPAMI.2017.2773081](https://doi.org/10.1109/TPAMI.2017.2773081) · [arXiv:1606.09282](https://arxiv.org/abs/1606.09282) | Canonical LwF (multi-head Task-IL via distillation on new-task inputs). Repo implements a restricted shared-head Domain-IL variant. |

---

## 3. Core Replay-Based Continual Learning Methods

| # | Reference (Verified Bibliographic Entry) | Identifier | Summary & Relevance to RAAMA |
|---:|---|---|---|
| **11** | Vitter, J. S. (1985). *Random Sampling with a Reservoir.* ACM Transactions on Mathematical Software, 11(1), 37–57. | DOI: [10.1145/3147.3165](https://doi.org/10.1145/3147.3165) | Classic Algorithm R for uniform single-pass sampling into fixed buffer `B`. Implemented baseline (`reservoir_sampling`). |
| **12** | Rebuffi, S.-A., Kolesnikov, A., Sperl, G., & Lampert, C. H. (2017). *iCaRL: Incremental Classifier and Representation Learning.* CVPR 2017. | [arXiv:1611.07725](https://arxiv.org/abs/1611.07725) | Exemplar herding with fixed memory budget balanced per class + distillation + nearest-mean-of-exemplars classifier. |
| **13** | Lopez-Paz, D., & Ranzato, M. (2017). *Gradient Episodic Memory for Continual Learning.* NeurIPS 2017. | [arXiv:1706.08840](https://arxiv.org/abs/1706.08840) | Defines BWT/FWT metrics and prevents past-task loss increase via per-task episodic memory QP gradient projection. Uses memory for **gradient constraints**, not slot reallocation. |
| **14** | Chaudhry, A., Ranzato, M., Rohrbach, M., & Elhoseiny, M. (2019). *Efficient Lifelong Learning with A-GEM.* ICLR 2019. | [arXiv:1812.00420](https://arxiv.org/abs/1812.00420) | Replaces GEM's per-task QP with one averaged episodic gradient constraint for efficiency; loses task-specific risk granularity. |
| **15** | Chaudhry, A., Rohrbach, M., Elhoseiny, M., Ajanthan, T., Dokania, P. K., Torr, P. H. S., & Ranzato, M. (2019). *On Tiny Episodic Memories in Continual Learning.* arXiv preprint (ICML MTLRL Workshop). | [arXiv:1902.10486](https://arxiv.org/abs/1902.10486) | Demonstrates simple ER with tiny buffers often rivals or beats more complex methods. Core training loop reused by RAAMA. |
| **16** | Rolnick, D., Ahuja, A., Schwarz, J., Lillicrap, T. P., & Wayne, G. (2019). *Experience Replay for Continual Learning.* NeurIPS 2019. | [arXiv:1811.11682](https://arxiv.org/abs/1811.11682) | CLEAR framework combining reservoir replay + behavioral cloning/distillation in continual RL. |
| **17** | Prabhu, A., Torr, P. H. S., & Dokania, P. K. (2020). *GDumb: A Simple Approach that Questions Our Progress in Continual Learning.* ECCV 2020. | DOI: [10.1007/978-3-030-58536-5_31](https://doi.org/10.1007/978-3-030-58536-5_31) | Greedily stores class-balanced buffer and trains from scratch at test time, exposing weaknesses in complex CL claims. Strong sanity baseline missing from repo. |

---

## 4. Adaptive Memory Selection, Forgetting Signals & Dynamic Allocation

| # | Reference (Verified Bibliographic Entry) | Identifier | Summary & Relevance to RAAMA |
|---:|---|---|---|
| **18** | Toneva, M., Sordoni, A., Tachet des Combes, R., Trischler, A., Bengio, Y., & Gordon, G. J. (2019). *An Empirical Study of Example Forgetting during Deep Neural Network Learning.* ICLR 2019. | [arXiv:1812.05159](https://arxiv.org/abs/1812.05159) | Tracks per-example correct→incorrect transitions ("forgetting events") in single-task training. Motivates empirical forgetting signals, though not multi-task buffer reallocation. |
| **19** | Aljundi, R., Lin, M., Goujaud, B., & Bengio, Y. (2019). *Gradient based sample selection for online continual learning.* NeurIPS 2019. | [arXiv:1903.08671](https://arxiv.org/abs/1903.08671) | Selects diverse samples maximizing gradient-space coverage under fixed budget (sample-level diversity, not task-level forgetting quotas). |
| **20** | Aljundi, R., Caccia, L., Belilovsky, E., Caccia, M., Lin, M., Charlin, L., & Tuytelaars, T. (2019). *Online Continual Learning with Maximally Interfered Retrieval.* NeurIPS 2019. | [arXiv:1908.04742](https://arxiv.org/abs/1908.04742) | Uses virtual lookahead gradient step to retrieve buffered samples with highest predicted interference/forgetting. Closely related in motivation; adapts **retrieval** rather than **storage quotas**, and incurs extra lookahead passes. |
| **21** | Chrysakis, A., & Moens, M.-F. (2020). *Online Continual Learning from Imbalanced Data.* ICML 2020, PMLR 119, 1952–1961. | [PMLR v119](https://proceedings.mlr.press/v119/chrysakis20a.html) | Proposes **Class-Balancing Reservoir Sampling (CBRS)** to prevent minority-class eviction under imbalanced streams. Direct balanced-allocation baseline not yet in repo. |
| **22** | Buzzega, P., Boschini, M., Porrello, A., Abati, D., & Calderara, S. (2020). *Dark Experience for General Continual Learning: a Strong, Simple Baseline.* NeurIPS 2020. | [arXiv:2004.07211](https://arxiv.org/abs/2004.07211) | **DER/DER++** stores historical logits alongside samples (and labels in DER++) to blend replay with functional distillation. Complementary axis (what to store per slot). |
| **23** | Shim, D., Mai, Z., Jeong, J., Sanner, S., Kim, H., & Jang, J. (2021). *Online Class-Incremental Continual Learning with Adversarial Shapley Value.* AAAI 2021. | [arXiv:2009.00093](https://arxiv.org/abs/2009.00093) | **ASER** scores individual samples via Shapley values measuring boundary preservation vs interference for both storage and retrieval. High compute cost; stronger theoretical footing than RAAMA's heuristic probe. |
| **24** | Chaudhry, A., Gordo, A., Dokania, P. K., Torr, P. H. S., & Lopez-Paz, D. (2021). *Using Hindsight to Anchor Past Knowledge in Continual Learning.* AAAI 2021. | [arXiv:2002.08165](https://arxiv.org/abs/2002.08165) | **HAL** optimizes synthetic anchor points targeting maximally forgotten regions via hindsight meta-learning. Unlike RAAMA, learns pseudo-points rather than allocating real example quotas. |
| **25** | Bang, J., Kim, H., Yoo, Y. J., Ha, J.-W., & Choi, J. (2021). *Rainbow Memory: Continual Learning with a Memory of Diverse Samples.* CVPR 2021. | [arXiv:2103.17230](https://arxiv.org/abs/2103.17230) | **RM** uses classification uncertainty (under augmentation) to retain diverse samples across blurry task boundaries. Vision-augmentation dependent; uncertainty-based rather than task-degradation-based. |
| **26** | Yoon, J., Madaan, D., Yang, E., & Hwang, S. J. (2022). *Online Coreset Selection for Rehearsal-based Continual Learning.* ICLR 2022. | [arXiv:2106.01085](https://arxiv.org/abs/2106.01085) | **OCS** builds representative coresets online per minibatch using gradient/affinity criteria for rehearsal. |
| **27** | Smith, J. S., Valkov, L., Halbe, S., Gutta, V., Feris, R., Kira, Z., & Karlinsky, L. (2024). *Adaptive Memory Replay for Continual Learning.* CVPR 2024 Workshops. | [CVF Open Access](https://openaccess.thecvf.com/) *(also arXiv)* | **AMR** frames dynamic replay selection over **abundant memory** (compute-limited, *not* storage-limited!) as a non-stationary multi-armed bandit using Boltzmann sampling driven by forgetting propensity. **Critical positioning contrast with RAAMA** (strict storage budget `B` vs abundant memory). |

*(Count check: **27 verified primary references** — 5 foundations/surveys, 5 regularization/distillation/Fisher, 7 core replay, 10 adaptive memory/forgetting/selection.)*

---

## 2. Unverified / Further-Reading Leads (NOT Cited as Established Evidence)
- Additional drift-aware quota-resizing papers (e.g., *DM-DAR*) surfaced only in secondary aggregator snippets (ResearchGate) during web search; **intentionally excluded** from verified references until primary PDF/DOI/venue confirmation is performed.
