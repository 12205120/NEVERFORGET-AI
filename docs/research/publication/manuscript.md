# Risk-Aware Adaptive Memory Allocation for Continual Learning Under Fixed Replay Budgets

**Status:** Phase 4.3 Technical Manuscript Draft (**PROVISIONAL — NOT SUBMISSION-READY**)  
**Platform / Codebase:** NEVERFORGET AI (Research Engine `0.8.0`, Phase 3.9 Validation Suite `phase39_validation_v1`)  
**Date:** 2026-12-30  

> **Title Accuracy Assessment:**  
> The working title *"Risk-Aware Adaptive Memory Allocation for Continual Learning Under Fixed Replay Budgets"* accurately describes the implemented problem and mechanism without claiming superiority or novelty. If real-world experiments confirm the negative/boundary-condition pattern observed on synthetic tasks, a more accurate alternative title would be:  
> - *"When Does Risk-Aware Fixed-Budget Replay Allocation Help? An Empirical Study of Eviction Irreversibility and Probe Bias"*  
> - *"Evaluating Gradient-Free Task-Level Memory Reallocation Under Strictly Bounded Replay Budgets"*

**Manuscript Identity:**
- **Research Area:** Continual Learning (CL)
- **Main Problem:** Replay-memory quota allocation under strictly fixed storage capacity $B$ (zero hidden candidate pool)
- **Proposed Method:** Risk-Aware Adaptive Memory Allocation (RAAMA)
- **Primary Comparison:** Static Uniform Per-Task Experience Replay (`random_per_task`)
- **Supporting Comparisons:** Reservoir Sampling (`reservoir_sampling`), Naive Fine-tuning, EWC (`separate` empirical Fisher), Learning without Forgetting (`learning_without_forgetting`, shared-head KL) *(pending: CBRS, DER++, MIR, true-Fisher EWC, multi-head LwF)*
- **Evaluation Focus:** Retention ($A_T$), forgetting ($F_T$, $\mathrm{BWT}_T$, peak retention), capacity utilization ($\text{occupancy}/B$), robustness (budget sweeps, task orders), causal risk validity, and computational overhead.

---

## Abstract *(Provisional)*

Continual learning models trained sequentially across non-stationary tasks suffer from catastrophic forgetting when previously acquired knowledge is overwritten by new updates. Experience replay mitigates forgetting by rehearsing a subset of past training examples within a fixed memory budget $B$, yet standard policies allocate buffer capacity uniformly or via stream-uniform reservoir sampling regardless of task-specific interference. While prior forgetting-aware methods adapt sample *retrieval* via virtual lookahead gradients (e.g., MIR) or adapt *sampling* over abundant storage (e.g., AMR), it remains unclear whether lightweight, gradient-free *task-level quota reallocation* improves retention under a strictly bounded storage budget with no hidden candidate pool. We formalize and evaluate **Risk-Aware Adaptive Memory Allocation (RAAMA)**, implemented inside the reproducible NEVERFORGET AI research platform. At each task boundary, RAAMA estimates task-specific forgetting risk via smoothed degradation measured strictly on retained buffer probes, converts uncalibrated risk scores into bounded integer quotas ($\sum_t b_t \le B$) via deterministic largest-remainder rounding, and permanently evicts excess samples without retaining a hidden pool. In exploratory, controlled CPU experiments on a synthetic three-task heterogeneous binary domain-incremental benchmark ($B=30$, $n=8$ paired seeds), replay baselines and Learning without Forgetting significantly outperformed Naive Fine-tuning after Holm–Bonferroni correction ($m=15$, $\alpha=0.05$), whereas RAAMA ($A_2 = 0.6833 \pm 0.0882$, $F_2 = 0.3609$) **did not outperform** static Uniform Replay ($0.7052 \pm 0.0458$, $F_2 = 0.3297$; $p_{\text{holm}} = 1.0$) or Reservoir Sampling ($0.7052 \pm 0.0411$). Strictly causal prospective evaluation (stage $1 \rightarrow 2$, $n=16$) yielded a $0.875$ ($7/8$) top-1 risk hit rate (Spearman $\rho = 0.4527$, $p = 0.0783$). Irreversible eviction under strict fixed-budget enforcement caused RAAMA to finish $4.4\text{--}13.3\%$ below configured capacity across sweeps and exhibit nearly twice the seed variance of Uniform Replay. `[EXPERIMENT REQUIRED: real-world multi-task benchmarks with T >= 5–10 tasks, validation-tuned baselines including CBRS/DER++/MIR, unconfounded ablations, unbiased probe-source comparisons, and power-analyzed n >= 15–30 seeds.]` Current evidence is restricted to low-dimensional synthetic tabular tasks on CPU and does **not** establish novelty or superiority.

---

## 1. Introduction

Neural networks trained sequentially on evolving task streams typically assume independent and identically distributed (i.i.d.) data; when this assumption is violated, gradient updates for new tasks overwrite parameters needed for earlier tasks, producing **catastrophic forgetting** (McCloskey & Cohen, 1989). Continual learning (CL) seeks to accumulate knowledge across sequential tasks categorized into Task-Incremental (Task-IL), Domain-Incremental (Domain-IL), and Class-Incremental (Class-IL) settings according to task-identity availability at test time (van de Ven et al., 2022).

Among the primary defenses against forgetting—regularization (Kirkpatrick et al., 2017), knowledge distillation (Li & Hoiem, 2018), and episodic replay (Chaudhry et al., 2019b)—simple Experience Replay (ER) with small episodic buffers remains a remarkably strong baseline. Under a fixed storage budget $B$, classic policies distribute capacity either uniformly per task or uniformly across the incoming stream via Reservoir Sampling (Vitter, 1985). However, real sequential tasks exhibit **asymmetric interference**: some tasks share supportive representations and remain stable, whereas others experience rapid decision-boundary reversal under subsequent updates.

This asymmetry motivates a natural hypothesis: *under a fixed replay-memory budget $B$, allocating more slots to tasks exhibiting higher estimated forgetting risk may improve knowledge retention relative to uniform allocation.* While prior work already leverages interference or forgetting signals for adaptive *retrieval* (Aljundi et al., 2019b), sample-level *Shapley scoring* (Shim et al., 2021), hindsight *anchors* (Chaudhry et al., 2021), or abundant-memory *sampling* (Smith et al., 2024), the narrower regime of **strictly bounded (`no-hidden-pool`), gradient-free task-level quota reallocation** presents a distinct structural trade-off: evicting samples from currently low-risk tasks frees slots for high-risk tasks, but **permanently destroys** those samples if forgetting dynamics later reverse.

### Research Questions
We investigate the following primary question:

> *Under a strictly fixed replay-memory budget $B$ (with no hidden candidate pool), under what conditions—across memory capacities, task horizons, and task orderings—does gradient-free task-level quota reallocation driven by causal forgetting-risk proxies improve knowledge retention over static uniform and stream-balanced replay baselines, and when do eviction irreversibility or probe-memorization bias prevent any benefit?*

This decomposes into seven measurable sub-questions (`RQ1`–`RQ7`) plus probe-validity extension `RQ5b`:
- **RQ1 (Performance):** Does RAAMA improve final average performance $A_T$ over equal-budget static replay and competitive baselines?
- **RQ2 (Forgetting & Transfer):** Does it reduce forgetting $F_T$ and improve backward transfer $\mathrm{BWT}_T$ without hurting plasticity $R_{j,j}$?
- **RQ3 (Memory Sensitivity):** How does performance and utilization ($\text{occupancy}/B$) vary across constrained and generous budgets $B/T$?
- **RQ4 (Task-Order Robustness):** How sensitive are RAAMA and static baselines to deterministic task permutations (analyzed separately from random seeds)?
- **RQ5 (Ablations) & RQ5b (Probe Validity):** Which components of the risk estimator and quota policy drive behavior, and how biased are retained-buffer probes relative to unbiased held-out micro-probes?
- **RQ6 (Overhead):** What probe, rebalancing, memory, and heap overhead does RAAMA introduce?
- **RQ7 (Failure Conditions):** Under what conditions does adaptive allocation fail, destabilize, or provide no benefit?

### Summary of Defensible Contributions
We make **no novelty or superiority claims** for RAAMA. Our contributions in the current draft are strictly separated:
1. **Confirmed engineering:** A modular, reproducible CL platform (NEVERFORGET AI) implementing five real PyTorch algorithms under shared `fresh_optimizer_per_task` fairness controls, leak-free train-only preprocessing, strictly causal risk validation, and automated failure-mode detection.
2. **Proposed methodology:** A formal specification of strictly bounded, gradient-free task-quota reallocation (RAAMA) with explicit eviction-irreversibility and uncalibrated-proxy accounting.
3. **Exploratory empirical findings (synthetic CPU only):** Paired 8-seed evidence demonstrating (a) replay and LwF surpass Naive Fine-tuning after Holm–Bonferroni correction, (b) RAAMA **fails to outperform** Uniform or Reservoir Replay at $B=30$ due to irreversible eviction and higher seed variance, and (c) retained-probe risk scores achieve promising top-1 causal ranking ($7/8$) without guaranteeing accuracy gains.

---

## 2. Related Work

### 2.1 Continual Learning Foundations and Regularization Baselines
McCloskey & Cohen (1989) established catastrophic interference in connectionist networks. Modern evaluation distinguishes Task-IL, Domain-IL, and Class-IL scenarios (van de Ven et al., 2022) and standardizes Average Accuracy, Forgetting Measure, Backward/Forward Transfer, and Intransigence (Lopez-Paz & Ranzato, 2017; Chaudhry et al., 2018). Comprehensive benchmarks highlight the influence of capacity, regularization, and task ordering (De Lange et al., 2022) and practical rehearsal strategies in online settings (Mai et al., 2022).

Non-replay baselines include **Elastic Weight Consolidation (EWC)** (Kirkpatrick et al., 2017), which penalizes parameter drift weighted by diagonal Fisher information, and **Online EWC** (Schwarz et al., 2018), which consolidates importance in $O(|\theta|)$ state. Importantly, Kunstner et al. (2019) demonstrate that the *empirical* Fisher approximation (using ground-truth labels rather than model-sampled labels) diverges from the true Fisher near zero-gradient optima—directly explaining Fisher collapse on saturated classifiers. **Learning without Forgetting (LwF)** (Li & Hoiem, 2018) preserves prior outputs using temperature-scaled knowledge distillation (Hinton et al., 2015) on new-task inputs only; whereas canonical LwF employs task-specific output heads, this study evaluates a restricted shared-head Domain-IL variant.

### 2.2 Fixed-Budget Replay Methods
Rehearsal stores subsets of historical training data. **Reservoir Sampling** (Vitter, 1985) maintains uniform stream inclusion probability in $O(1)$ per sample, while balanced **Experience Replay (ER)** (Chaudhry et al., 2019b) distributes tiny episodic budgets evenly across tasks. **iCaRL** (Rebuffi et al., 2017) pairs class-balanced exemplar herding with distillation, and **CLEAR** (Rolnick et al., 2019) combines reservoir replay with behavioral cloning in continual RL. **GDumb** (Prabhu et al., 2020) showed that greedy class-balanced storage trained from scratch rivals many complex methods, underscoring the necessity of strong simple baselines. **CBRS** (Chrysakis & Moens, 2020) modifies reservoir sampling to preserve minority classes under imbalanced streams, though without estimating forgetting risk.

### 2.3 Forgetting-Aware, Interference-Driven, and Adaptive Replay
Prior work extensively explores prioritizing replay by interference, forgetting, diversity, or uncertainty:
- **Gradient-constraint methods:** **GEM** (Lopez-Paz & Ranzato, 2017) projects conflicting gradients using per-task episodic memory quadratic programs; **A-GEM** (Chaudhry et al., 2019a) reduces this to one averaged episodic constraint, losing per-task resolution.
- **Interference-aware retrieval & scoring:** **MIR** (Aljundi et al., 2019b) performs a virtual lookahead update to retrieve buffered samples with the largest predicted loss increase. **GSS** (Aljundi et al., 2019a) maximizes gradient diversity during buffer insertion. **ASER** (Shim et al., 2021) scores candidate examples via adversarial Shapley values for both storage and retrieval. **HAL** (Chaudhry et al., 2021) meta-learns synthetic anchor points targeting maximally forgotten regions. **DER/DER++** (Buzzega et al., 2020) augments buffered samples with historical logits—a complementary axis defining *what* is stored per slot.
- **Forgetting dynamics & uncertainty:** Toneva et al. (2019) track per-example correct→incorrect transitions ("forgetting events") during single-task training. **Rainbow Memory (RM)** (Bang et al., 2021) preserves diverse samples via augmentation-based uncertainty under blurry boundaries, and **OCS** (Yoon et al., 2022) performs online gradient-based coreset selection.
- **Abundant-memory adaptive replay:** **AMR** (Smith et al., 2024) formulates replay selection over *abundant/full memory* (compute-limited rather than storage-limited) as a non-stationary multi-armed bandit with Boltzmann sampling driven by forgetting propensity, offsetting new-task steps for zero extra compute.

**Positioning Relative to RAAMA:** Forgetting-aware prioritization is already well established. RAAMA differs from MIR (per-step lookahead gradient *retrieval*), AMR (abundant-memory *sampling* with no eviction), and CBRS (class-balanced storage *without* forgetting signals) by examining **strictly fixed-storage (`no-hidden-pool`), gradient-free task-level integer quota reallocation** driven by retained-probe degradation—exposing eviction irreversibility and probe-overfitting bias directly. *(See Table 1 in [related_methods_comparison.md](file:///<PARENT_DIR>/NeverForget%20Ai/docs/research/publication/related_methods_comparison.md) for the 15-method matrix.)*

---

## 3. Problem Formulation

Consider a sequence of $N$ supervised tasks $\mathcal{T}_0, \mathcal{T}_1, \dots, \mathcal{T}_{N-1}$ arriving sequentially. Each task $t$ provides disjoint training, validation, and held-out test splits $(\mathcal{D}^{\text{train}}_t, \mathcal{D}^{\text{val}}_t, \mathcal{D}^{\text{test}}_t)$. A single shared parametric model $f_{\theta}$ is initialized once before task $0$ and updated sequentially without reinitialization.

We constrain episodic replay memory to a strictly fixed total sample capacity:

$$B \in \mathbb{Z}_{>0} = \text{total replay-memory budget}$$

At the end of stage $s \in \{0, \dots, N-1\}$, let $\mathcal{O}_s = \{0, \dots, s\}$ denote the set of observed tasks, let $M_s = \bigcup_{t \in \mathcal{O}_s} M_{s,t}$ denote the replay buffer containing stored training examples exclusively from $\mathcal{D}^{\text{train}}_t$, and let $b_t = |M_{s,t}| \in \mathbb{Z}_{\ge 0}$ be the memory quota assigned to task $t$. Every allocation must satisfy:

$$\sum_{t \in \mathcal{O}_s} b_t \le B, \qquad 0 \le b_t \le b_{\max}$$

where $b_{\max} \in \mathbb{Z}_{>0}$ is an optional upper cap (default $B$). When feasible ($|\mathcal{O}_s| \cdot b_{\min} \le B$), a lower floor $b_t \ge b_{\min}$ prevents complete task starvation. Crucially, the **strict no-hidden-pool constraint** prohibits retaining evicted samples anywhere outside $M_s$: once $|M_{s,t}|$ is shrunk to $b_t$, discarded examples cannot be recovered even if task $t$'s target quota expands at a later stage $s' > s$. Consequently, the effective occupancy $|M_s| = \sum_{t} |M_{s,t}|$ may be strictly smaller than $B$.

---

## 4. Proposed Method: RAAMA

This section describes the **actual implemented** algorithm in `backend/app/research/algorithms/raama.py` and `backend/app/research/memory/adaptive_allocation.py`.

### 4.1 Retained-Probe Forgetting-Risk Proxy
For each previously completed task $t \in \mathcal{O}_{s-1}$ with non-empty buffer slice $M_{s-1,t} = (X_t, y_t)$, RAAMA runs strictly read-only evaluation (`model.eval()`, `torch.inference_mode()`) immediately **before** ($p^{\text{before}}_{s,t}$) and immediately **after** ($p^{\text{after}}_{s,t}$) training on task $s$, without ever accessing $\mathcal{D}^{\text{val}}_t$ or $\mathcal{D}^{\text{test}}_t$. For a higher-is-better metric (classification accuracy, or bounded regression score $(1+\mathrm{RMSE})^{-1}$), the observed degradation is:

$$d_{s,t} = \max\left(0,\, p^{\text{before}}_{s,t} - p^{\text{after}}_{s,t}\right)$$

(For lower-is-better metrics, the subtraction order reverses: $\max(0, p^{\text{after}}_{s,t} - p^{\text{before}}_{s,t})$.) The estimator maintains an exponential moving average (EMA) risk score with smoothing factor $\beta \in [0, 1)$:

$$r_{s,t} = \begin{cases} d_{s,t}, & \text{if } t \text{ has no prior degradation observation}, \\ \beta \, r_{s-1,t} + (1 - \beta) \, d_{s,t}, & \text{otherwise}. \end{cases}$$

An optional task-age bonus produces the effective priority score:

$$r^{\text{eff}}_{s,t} = r_{s,t} + \mathbb{I}_{\text{age}} \cdot w_{\text{age}} \cdot \ln\!\bigl(1 + (s - s_0(t))\bigr)$$

where $s_0(t)$ is the stage at which task $t$ was first registered and $w_{\text{age}} \ge 0$. **Important:** $r^{\text{eff}}_{s,t}$ is an **uncalibrated relative priority proxy**, *not* a population forgetting probability; because $M_{s-1,t}$ consists of replayed training examples, $d_{s,t}$ is downward-biased by memorization and shifts whenever eviction alters $M_{s-1,t}$.

### 4.2 Bounded Integer Quota Allocation
Given observed tasks $\mathcal{O}_s$, sensitivity exponent $\gamma \in [0, 10]$, and stability floor $\varepsilon > 0$, the `risk_aware` policy computes non-negative task weights:

$$w_t = \left(\max\!\bigl(0, r^{\text{eff}}_{s,t}\bigr) + \varepsilon\right)^{\gamma}$$

When all tasks have zero risk ($r^{\text{eff}}_{s,t} \le 10^{-12}$), weights reduce smoothly to uniform $\varepsilon^{\gamma}$. Integer quotas $\{b_t\}$ are computed deterministically (`_allocate_integers_with_bounds`):
1. Set $e_{\min} = \min(b_{\min}, b_{\max})$. If $e_{\min} \cdot |\mathcal{O}_s| > B$, assign $1$ slot to the top-$B$ tasks sorted by $(-w_t, \text{task\_id})$ and $0$ to the rest.
2. Otherwise initialize $b_t \leftarrow e_{\min}$ and remaining slack $R = B - e_{\min} |\mathcal{O}_s|$.
3. Iteratively distribute $R$ proportionally to $w_t$ across uncapped tasks ($b_t < b_{\max}$), flooring increments and redistributing capped slack. When a pass adds zero floored units, assign leftover single slots by largest fractional remainder, breaking ties by $(-w_t, \text{task\_id})$.

Two control policies share the identical rounding procedure: `uniform` ($w_t = 1$) and `random` ($w_t \sim \mathrm{Uniform}(0.1, 1.0)$).

### 4.3 Algorithm Pseudocode

```text
Algorithm 1: RAAMA (Implemented Sequential Loop — raama.py)
Input: Task sequence T_0..T_{N-1}, budget B, model f_theta,
       config (beta, gamma, eps, b_min, b_max, w_age, replay_ratio, update_freq)
Initialize theta once; buffer M <- empty (cap B); risk map r <- {}; seen <- []

for s = 0 to N - 1 do
    // 1. Pre-training read-only retained probes (NO val/test data)
    for each t in seen with |M_t| > 0 do
        p_before[t] <- EvaluateReadOnly(f_theta, M_t)
    end for

    // 2. Train f_theta with fresh optimizer per task + replay batches
    optimizer <- FreshOptimizer(f_theta, lr)
    for epoch = 1 to E do
        for each mini-batch (x, y) in D_train[s] do
            if |M| > 0 then
                k <- min(|M|, round(|x| * replay_ratio) or replay_batch_size)
                (x_r, y_r) <- SampleWithoutReplacement(M, k)
                (x, y) <- Concat((x, y), (x_r, y_r))
            end if
            Update theta using loss(f_theta(x), y) and optimizer
        end for
    end for

    // 3. Post-training probes & causal EMA risk update
    for each t in seen with |M_t| > 0 do
        p_after[t] <- EvaluateReadOnly(f_theta, M_t)
        d <- max(0, p_before[t] - p_after[t])          // reversed if lower-is-better
        r[t] <- d if first observation else beta * r[t] + (1 - beta) * d
    end for
    Register task s with r[s] <- 0; append s to seen

    // 4. Quota recomputation & irreversible rebalancing (see bug note C1 below)
    if |seen| == 1 or (enable_dynamic_rebalancing and s mod update_freq == 0) then
        Compute effective scores r_eff[t] for t in seen
        quotas <- AllocateIntegersWithBounds(seen, w_t = (r_eff[t] + eps)^gamma, B, b_min, b_max)
        Evict excess samples randomly from M to satisfy |M_t| <= quotas[t]   // irreversible
        new_quota <- quotas[s]
    else
        new_quota <- max(0, B - |M|)                   // KNOWN BUG C1: yields 0 after task 0!
    end if
    Insert random subset of up to min(new_quota, B - |M|) samples from D_train[s] into M
end for
```

### 4.4 Training Integration, Checkpointing, and Complexity
- **Fairness & Optimizer Policy:** Identical `fresh_optimizer_per_task` (`Adam`) across all five implemented algorithms.
- **Checkpointing:** Pure-tensor `weights_only=True` `.pt` snapshots persist `model_state_dict`, `replay_buffer_state`, `ablation`, `risk_estimator`, and timings. *Known defect `C3`:* NumPy `_rng` / `_policy_rng` states (and RAAMA's `_replay_ratio`, `_replay_batch_size`, `_class_labels`) are not restored on `load_state()`, breaking deterministic mid-sequence resume.
- **Known Implementation Flaw (`C1`):** Because task $s=0$ always satisfies `|seen| == 1` and claims all $B$ slots, disabling rebalancing or skipping task $1$ (`update_freq = 2`) produces `new_quota = max(0, B - B) = 0`, starving Tasks $1\text{--}2$ instead of maintaining static balanced quotas.
- **Known Metadata Defects (`C2`, `C4`):** `comparison_validator.py` omits RAAMA from `overhead_note`; `sequential_runner.py` omits `is_raama` in `result_summary["note"]`, omits `epsilon` from its ablation allowlist, and writes `None`s into `ResearchEvaluation.evaluation_matrix` for regression.
- **Computational & Memory Complexity:** Probe passes require $2|M| \le 2B$ forward-only evaluations per task transition (zero backward passes). Quota rounding runs in $O(|\mathcal{O}_s|^2 + |\mathcal{O}_s| \log |\mathcal{O}_s|)$ worst case. `rebalance_to_quotas` runs in $O(B)$ time with $O(B)$ temporary snapshot footprint (`_last_rebalance_temp_bytes`).

---

## 5. Experimental Setup

All quantitative results reported in Section 6 come verbatim from **Phase 3.9 Validation Suite `phase39_validation_v1`** (`scratch/phase39_report.json`, generated `2026-12-30T03:33:53.672554+00:00`, `208` completed runs, `0` failed).

| Setting | Value (Verified from `run_phase39_validation.py`) |
|---|---|
| **Benchmark** | `synthetic_domain_il_heterogeneous_3task` (`synthetic_deterministic_numpy`, `external_downloads: false`) |
| **Scenario / Task Type** | Shared-head binary Domain-IL (`["d0", "d1"]`), `input_dim = 4`, `output_dim = 2`, 3 tasks (`het_t0`, `het_t1`, `het_t2`, asymmetric reversal on `het_t0` under `het_t2`) |
| **Data Size per Task** | $N = 200$ samples (100/class, $\sigma = 0.9$), deterministic `60 / 20 / 20` train/val/test split (`120 / 40 / 40`) |
| **Model & Init** | `SimpleMLP` (`hidden_dims = [32, 16]`, dropout `0.1`, `2,888 B` parameters), `SHARED_INITIAL_STATE_SNAPSHOT` cloned per seed |
| **Training Schedule** | `Adam`, `lr = 0.015`, `epochs_per_task = 10`, `batch_size = 16`, `fresh_optimizer_per_task`, `replay_ratio = 0.5` |
| **Study A (Baselines)** | 6 methods, $B = 30$ (replay methods), $n = 8$ seeds (`42–49`), `measure_mem` (`tracemalloc`) on seed `42` |
| **Study B (Budget Sweep)** | `er_uniform`, `er_reservoir`, `raama_risk` (`min_quota = 1`), $B \in \{12, 24, 48, 72\}$, $n = 5$ seeds (`42–46`) |
| **Study C (Task Order)** | `original`, `reversed`, `perm_2`, `perm_3`, $B = 30$, $n = 5$ seeds (`42–46`), **analyzed separately from seeds** |
| **Study D (Ablations)** | 12 single-factor RAAMA variants, $B = 30$, $n = 5$ seeds (`42–46`) |
| **Study E (Causal Risk)** | Strictly prospective stage $1 \rightarrow 2$ pairs extracted from Study A RAAMA runs (`8 seeds × 2 tasks = 16 obs`) |
| **Method Hyperparameters** | `ewc_sep_100`: `separate`, $\lambda = 100.0$; `lwf_T2_a0.5`: $T = 2.0$, $\alpha = 0.5$; `raama_risk_30`: $\gamma = 1.0$, $\beta = 0.5$, $b_{\min} = 2$, $\varepsilon = 0.05$ *(fixed defaults — **not** validation-tuned!)* |
| **Metrics** | $A_T = \frac{1}{T+1}\sum_{j=0}^{T} R_{T,j}$; $\mathrm{BWT}_T = \frac{1}{T}\sum_{j=0}^{T-1}(R_{T,j}-R_{j,j})$; $F_T = \frac{1}{T}\sum_{j=0}^{T-1}(\max_{k\in\{j..T-1\}} R_{k,j} - R_{T,j})$; $\mathrm{ret}_{\text{best}}$; Spearman $\rho$, Pearson $r$, top-1 hit rate |
| **Statistics** | SciPy paired $t$-test, Wilcoxon signed-rank, 95% Student-$t$ CI, Cohen's $d_z$, Shapiro–Wilk, Holm–Bonferroni (`m = 15`, $\alpha = 0.05$). Study A ($n=8$) is **`exploratory`**; Studies B–D ($n=5$) are descriptive only. |
| **Hardware & Runtime** | CPU-only `torch 2.16.0+cpu` (`cuda_available: false`); PostgreSQL absent locally |

**Real-World Benchmarks:** `[EXPERIMENT REQUIRED: Split-MNIST, Permuted-MNIST, Split-CIFAR-10/100, and/or real multi-domain tabular benchmarks with T >= 5–10 tasks, validation-tuned hyperparameters, and modern replay baselines CBRS/DER++/MIR.]`

---

## 6. Results

> **Provenance Notice:** All values below are **measured CPU outputs** from `scratch/phase39_report.json` (`data_provenance: MEASURED_VALIDATION_DATA`). **Zero** frontend `DEMO DATA` is used.

### 6.1 Overall Baseline Comparison — Study A ($B = 30$, $n = 8$ seeds `[42–49]`, Exploratory)

| Method | $A_2$ Mean ± SD | $A_2$ Median | 95% CI | $F_2$ Mean | $\mathrm{BWT}_2$ Mean | $\mathrm{ret}_{\text{best}}$ | Avg Stored `/30` | Extra Bytes | Wall (s) |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| `er_uniform_30` | **`0.7052 ± 0.0458`** | `0.7000` | `[0.6669, 0.7435]` | **`0.3297`** | **`-0.3297`** | **`0.6518`** | `30.00` | `2,640` | `0.4043` |
| `er_reservoir_30` | **`0.7052 ± 0.0411`** | **`0.7125`** | `[0.6709, 0.7395]` | **`0.3297`** | **`-0.3297`** | `0.6515` | `30.00` | `2,640` | `0.4818` |
| `raama_risk_30` | `0.6833 ± 0.0882` | `0.7042` | `[0.6096, 0.7571]` | `0.3609` | `-0.3609` | `0.6161` | `27.88` | `2,640` | `0.3851` |
| `lwf_T2_a0.5` | `0.6625 ± 0.0622` | `0.6708` | `[0.6105, 0.7145]` | `0.3375` | `-0.3375` | `0.6485` | `0.00` | `2,888` | `0.4760` |
| `ewc_sep_100` | `0.5740 ± 0.0561` | `0.5917` | `[0.5271, 0.6208]` | `0.5703` | `-0.5703` | `0.4026` | `0.00` | `17,328` | `0.6081` |
| `naive_finetuning` | `0.5583 ± 0.0330` | `0.5625` | `[0.5307, 0.5860]` | `0.6031` | `-0.6031` | `0.3674` | `0.00` | `0` | `0.4512` |

*Key Paired Statistics (Holm–Bonferroni, $m=15$, $\alpha=0.05$):*
- `er_uniform_30 − raama_risk_30`: `+0.0219 ± 0.0586`, 95% CI `[-0.0271, +0.0708]`, $t = 1.0563$, $p_{\text{raw}} = 0.3259$, $p_{\text{holm}} = 1.0000$, Wilcoxon $p = 0.4609$, $d_z = 0.3734$, Shapiro–Wilk $p = 0.2383$ *(not significant)*.
- `er_reservoir_30 − raama_risk_30`: `+0.0219 ± 0.0814`, $p_{\text{holm}} = 1.0000$, $d_z = 0.2687$.
- `naive_finetuning` was significantly outperformed by `er_uniform_30` ($p_{\text{holm}} = 0.0006$), `er_reservoir_30` ($0.0019$), `lwf_T2_a0.5` ($0.0054$), and `raama_risk_30` ($0.0302$), **but not** by `ewc_sep_100` ($p_{\text{holm}} = 1.0000$).
- `[EXPERIMENT REQUIRED: real-benchmark multi-seed comparison including CBRS, DER++, MIR, true-Fisher EWC, and multi-head LwF]`

### 6.2 Memory-Budget Sensitivity — Study B ($n = 5$ seeds `[42–46]`, Descriptive)

| Budget $B$ | `er_uniform` $A_2$ (Fill) | `er_reservoir` $A_2$ (Fill) | `raama_risk` $A_2$ (Fill) | `raama_risk` $F_2$ vs Best Static $F_2$ |
|---:|---:|---:|---:|---:|
| **12** | **`0.7033`** (`12.0/12`) | `0.6850` (`12.0/12`) | `0.6883` (`10.4/12`) | `0.3850` vs `0.3700` |
| **24** | `0.6817` (`24.0/24`) | **`0.7283`** (`24.0/24`) | `0.7150` (`21.8/24`) | `0.3425` vs `0.3100` |
| **48** | `0.7300` (`48.0/48`) | `0.7100` (`48.0/48`) | **`0.7450`** (`43.2/48`) | **`0.2750`** vs `0.3125` |
| **72** | `0.7317` (`72.0/72`) | `0.7267` (`72.0/72`) | **`0.7433`** (`68.8/72`) | **`0.2600`** vs `0.2900` |

### 6.3 Task-Order Sensitivity — Study C ($B = 30$, $n = 5$, Separate from Seeds)

| Order ID | Task Sequence | RAAMA $A_2$ ($F_2$) | Uniform $A_2$ ($F_2$) | $\Delta(A_2)$ |
|---|---|---:|---:|---:|
| `original` | `[het_t0, het_t1, het_t2]` | `0.7267` (`0.3050`) | `0.7283` (`0.3025`) | `-0.0017` |
| `reversed` | `[het_t2, het_t1, het_t0]` | `0.7067` (`0.3250`) | `0.7050` (`0.3400`) | `+0.0017` |
| `perm_2` | `[het_t2, het_t0, het_t1]` | `0.7017` (`0.3150`) | `0.7083` (`0.3125`) | `-0.0067` |
| `perm_3` | `[het_t1, het_t2, het_t0]` | `0.6800` (`0.4050`) | `0.6833` (`0.3775`) | `-0.0033` |

Range across orders: RAAMA `0.0467` vs Uniform `0.0450` (identical rank order).

### 6.4 Single-Factor Ablations — Study D ($B = 30$, $n = 5$)

| Variant | $A_2$ Mean ± SD | $F_2$ Mean | Avg Stored `/30` | Status |
|---|---:|---:|---:|---|
| `uniform_control` | **`0.7350 ± 0.0149`** | `0.3200` | `30.0` | Valid control |
| `no_risk_estimation` | **`0.7350 ± 0.0149`** | `0.3200` | `30.0` | Valid control |
| `full_raama` (ref) | `0.7267 ± 0.0599` | `0.3050` | `27.4` | Valid |
| `beta_0.0_no_smooth` | `0.7267 ± 0.0599` | `0.3050` | `28.4` | Valid ($T=3$ insensitive) |
| `beta_0.8_heavy_smooth` | `0.7267 ± 0.0599` | `0.3050` | `26.6` | Valid ($T=3$ insensitive) |
| `task_age_enabled` | `0.7250 ± 0.0421` | `0.3025` | `23.4` | Valid |
| `sensitivity_0.5` | `0.7217 ± 0.0474` | `0.3250` | `29.8` | Valid |
| `min_quota_0` | `0.7167 ± 0.0377` | `0.3125` | `24.0` | Valid |
| `min_quota_6` | `0.7117 ± 0.0582` | `0.3250` | `29.8` | Valid |
| `sensitivity_2.0` | `0.6983 ± 0.0505` | `0.3400` | `22.8` | Valid |
| `update_freq_2` | `0.6783 ± 0.0488` | `0.3650` | `24.2` | **CONFOUNDED (Bug `C1`)** |
| `no_rebalancing` | `0.6783 ± 0.0488` | `0.3650` | `30.0` | **CONFOUNDED (Bug `C1`)** |

*`[EXPERIMENT REQUIRED: re-run no_rebalancing and update_freq_2 after fixing C1; add unbiased held-out micro-probe ablation RQ5b]`*

### 6.5 Causal Risk-Estimator Validation — Study E (Stage $1 \rightarrow 2$, $n = 16$ obs)
- **Strictly causal:** `true` (estimates captured before Task 2 training)
- **Spearman $\rho$:** `0.452651` ($p = 0.078313$, not significant at $\alpha = 0.05$)
- **Pearson $r$:** `0.432113` ($p = 0.094624$, not significant at $\alpha = 0.05$)
- **Top-1 risk hit rate:** **`0.875`** (`7 / 8` non-tied ranking trials)

### 6.6 Computational Overhead & Automated Failure Signals — Study F ($n = 8$, Peak Heap Seed 42)
- RAAMA algorithmic overhead: `probe_s_mean = 0.0036s`, `rebalance_s_mean = 0.0028s` (`~1.7%` of `0.3851s` wall time).
- Peak traced Python heap (`tracemalloc`): RAAMA `207,950 B` vs Uniform `190,248 B` (`+9.3%`), Reservoir `70,492 B`, LwF `203,778 B`, EWC `202,424 B`, Naive `179,099 B`.
- **Three automated failure signals raised (`0` failed runs):**
  1. `underperforms_uniform` (*high*): lower $A_2$ than Uniform on **5/8 seeds** (`43, 45, 46, 47, 48`).
  2. `eviction_irreversibility_under_utilization` (*medium*): seeds `45` (`21/30`), `46` (`26/30`), `48` (`26/30`).
  3. `high_seed_instability` (*medium*): `SD(A_2) = 0.0882 > 0.05`.

---

## 7. Discussion

**What measured evidence establishes:** On this controlled 3-task synthetic benchmark, replay methods and shared-head LwF mitigate catastrophic forgetting significantly better than Naive Fine-tuning, while empirical-Fisher EWC (`λ=100`) suffers saturation consistent with Kunstner et al. (2019). Furthermore, **RAAMA's risk estimator correctly ranked the higher-forgetting task in 7/8 seeds**, yet converting that signal into irreversible quota eviction at $B=30$ **failed to beat static Uniform Replay** and doubled seed variance. Extending seeds from $n=5$ (Phase 3.8: `0.7267` vs `0.7283`) to $n=8$ (Phase 3.9: `0.6833` vs `0.7052`) widened the negative gap—a stark warning against small-$n$ stopping.

**Interpretation vs evidence:** Two mechanisms plausibly explain the failure at $B \le 30$: (1) **irreversible eviction** systematically discards $4.4\text{--}13.3\%$ of effective storage capacity without recovery, and (2) **probe-memorization bias** on already-replayed samples underestimates true forgetting, yielding noisy risk ratios that over-concentrate slots on Task 0. The slight descriptive uptick at $B=48$ (`+0.0150`) and $B=72$ (`+0.0117`) on $n=5$ is hypothesis-generating only—suggesting adaptive allocation might require a minimum absolute sample floor per task to offset variance—and **must not** be interpreted as confirmed superiority.

**Comparison with prior paradigms:** Unlike **AMR** (Smith et al., 2024), which reweights sampling over abundant non-evicted memory, and **MIR** (Aljundi et al., 2019b), which alters retrieval without changing storage quotas, RAAMA's eviction-based design pays a permanent information penalty for any misestimation. This highlights why soft/sampling-level adaptivity or hybrid micro-probe schemes may be fundamentally safer under tiny storage budgets.

---

## 8. Limitations

1. **Synthetic low-dimensional benchmark only:** $N=200$, $D=4$, $T=3$ Gaussian shifts do not generalize to high-dimensional vision/NLP or realistic imbalanced streams.
2. **Model & loader gap:** Executable PyTorch backend currently covers `SimpleMLP`, `LogisticRegressionClassifier`, and `SmallCNN` (no image loader in `adapters.py`).
3. **Baseline fairness gaps:** Fixed, untuned hyperparameters were used (`ewc_lambda=100`, `T=2`, `alpha=0.5`); no comparison exists against CBRS, DER++, or MIR.
4. **Implementation bugs disclosed:** Bug `C1` invalidated `no_rebalancing` / `update_freq_2`; `C2`–`C4` affect metadata, `epsilon` forwarding, regression DB matrix storage, and mid-sequence RNG resume.
5. **Probe bias & irreversible eviction:** Retained probes overlap with replay training data and cannot recover evicted samples.
6. **Hardware & archiving:** CPU-only `torch 2.16.0+cpu` (`cuda_available: false`); PostgreSQL absent locally; no Git commit history or archived artifact bundle inside the repository (`phase39_report.json` resides in scratch storage only).
7. **Statistical power:** Study A ($n=8$) is exploratory; Studies B–D ($n=5$) are descriptive-only.

---

## 9. Conclusion and Future Work

This draft formalizes **Risk-Aware Adaptive Memory Allocation (RAAMA)** within the reproducible NEVERFORGET AI platform and presents an honest exploratory evaluation on a synthetic 3-task heterogeneous Domain-IL benchmark. Current evidence **does not support** claiming that RAAMA outperforms static Uniform or Reservoir Replay under tight fixed memory budgets ($B \le 30$); instead, it exposes concrete trade-offs around irreversible eviction, replay-memorization probe bias, and seed variance.

**Planned Future Work *(not yet implemented)*:**
1. Repair defects `C1`–`C4`, initialize Git, and archive self-contained experiment bundles.
2. Add image and real tabular dataset loaders (`T \ge 5\text{--}10`), validation-split hyperparameter tuning, true-Fisher EWC, multi-head LwF, and modern baselines (CBRS, DER++, MIR).
3. Run power-analyzed evaluations ($n \ge 15\text{--}30$ seeds) comparing retained-buffer probes against unbiased held-out micro-probes counted inside $B$ and soft/non-destructive quota reallocation policies.

---

## References *(27 Verified Primary Entries)*

1. Aljundi, R., Caccia, L., Belilovsky, E., Caccia, M., Lin, M., Charlin, L., & Tuytelaars, T. (2019b). Online Continual Learning with Maximally Interfered Retrieval. *NeurIPS 2019*. [arXiv:1908.04742](https://arxiv.org/abs/1908.04742).
2. Aljundi, R., Lin, M., Goujaud, B., & Bengio, Y. (2019a). Gradient based sample selection for online continual learning. *NeurIPS 2019*. [arXiv:1903.08671](https://arxiv.org/abs/1903.08671).
3. Bang, J., Kim, H., Yoo, Y. J., Ha, J.-W., & Choi, J. (2021). Rainbow Memory: Continual Learning with a Memory of Diverse Samples. *CVPR 2021*. [arXiv:2103.17230](https://arxiv.org/abs/2103.17230).
4. Buzzega, P., Boschini, M., Porrello, A., Abati, D., & Calderara, S. (2020). Dark Experience for General Continual Learning: a Strong, Simple Baseline. *NeurIPS 2020*. [arXiv:2004.07211](https://arxiv.org/abs/2004.07211).
5. Chaudhry, A., Dokania, P. K., Ajanthan, T., & Torr, P. H. S. (2018). Riemannian Walk for Incremental Learning: Understanding Forgetting and Intransigence. *ECCV 2018*. [arXiv:1801.10112](https://arxiv.org/abs/1801.10112).
6. Chaudhry, A., Gordo, A., Dokania, P. K., Torr, P. H. S., & Lopez-Paz, D. (2021). Using Hindsight to Anchor Past Knowledge in Continual Learning. *AAAI 2021*. [arXiv:2002.08165](https://arxiv.org/abs/2002.08165).
7. Chaudhry, A., Ranzato, M., Rohrbach, M., & Elhoseiny, M. (2019a). Efficient Lifelong Learning with A-GEM. *ICLR 2019*. [arXiv:1812.00420](https://arxiv.org/abs/1812.00420).
8. Chaudhry, A., Rohrbach, M., Elhoseiny, M., Ajanthan, T., Dokania, P. K., Torr, P. H. S., & Ranzato, M. (2019b). On Tiny Episodic Memories in Continual Learning. *arXiv preprint (ICML MTLRL Workshop)*. [arXiv:1902.10486](https://arxiv.org/abs/1902.10486).
9. Chrysakis, A., & Moens, M.-F. (2020). Online Continual Learning from Imbalanced Data. *ICML 2020, PMLR 119, 1952–1961*. [PMLR](https://proceedings.mlr.press/v119/chrysakis20a.html).
10. De Lange, M., Aljundi, R., Masana, M., Parisot, S., Jia, X., Leonardis, A., Slabaugh, G., & Tuytelaars, T. (2022). A Continual Learning Survey: Defying Forgetting in Classification Tasks. *IEEE TPAMI*, 44(7), 3366–3385. [DOI](https://doi.org/10.1109/TPAMI.2021.3057446).
11. Hinton, G., Vinyals, O., & Dean, J. (2015). Distilling the Knowledge in a Neural Network. *arXiv preprint*. [arXiv:1503.02531](https://arxiv.org/abs/1503.02531).
12. Kirkpatrick, J., et al. (2017). Overcoming catastrophic forgetting in neural networks. *PNAS*. [DOI](https://doi.org/10.1073/pnas.1611835114).
13. Kunstner, F., Balles, L., & Hennig, P. (2019). Limitations of the empirical Fisher approximation for natural gradient descent. *NeurIPS 2019*. [arXiv:1905.12558](https://arxiv.org/abs/1905.12558).
14. Li, Z., & Hoiem, D. (2018). Learning without Forgetting. *IEEE TPAMI*, 40(12), 2935–2947. [DOI](https://doi.org/10.1109/TPAMI.2017.2773081).
15. Lopez-Paz, D., & Ranzato, M. (2017). Gradient Episodic Memory for Continual Learning. *NeurIPS 2017*. [arXiv:1706.08840](https://arxiv.org/abs/1706.08840).
16. Mai, Z., Li, R., Jeong, J., Quispe, D., Kim, H., & Sanner, S. (2022). Online Continual Learning in Image Classification: An Empirical Survey. *Neurocomputing*, 469, 28–51. [DOI](https://doi.org/10.1016/j.neucom.2021.10.021).
17. McCloskey, M., & Cohen, N. J. (1989). Catastrophic interference in connectionist networks: The sequential learning problem. *Psychology of Learning and Motivation*, 24, 109–165. [DOI](https://doi.org/10.1016/S0079-7421(08)60536-8).
18. Prabhu, A., Torr, P. H. S., & Dokania, P. K. (2020). GDumb: A Simple Approach that Questions Our Progress in Continual Learning. *ECCV 2020*. [DOI](https://doi.org/10.1007/978-3-030-58536-5_31).
19. Rebuffi, S.-A., Kolesnikov, A., Sperl, G., & Lampert, C. H. (2017). iCaRL: Incremental Classifier and Representation Learning. *CVPR 2017*. [arXiv:1611.07725](https://arxiv.org/abs/1611.07725).
20. Rolnick, D., Ahuja, A., Schwarz, J., Lillicrap, T. P., & Wayne, G. (2019). Experience Replay for Continual Learning. *NeurIPS 2019*. [arXiv:1811.11682](https://arxiv.org/abs/1811.11682).
21. Schwarz, J., Luketina, J., Czarnecki, W. M., Grabska-Barwińska, A., Teh, Y. W., Pascanu, R., & Hadsell, R. (2018). Progress & Compress: A scalable framework for continual learning. *ICML 2018*. [arXiv:1805.06370](https://arxiv.org/abs/1805.06370).
22. Shim, D., Mai, Z., Jeong, J., Sanner, S., Kim, H., & Jang, J. (2021). Online Class-Incremental Continual Learning with Adversarial Shapley Value. *AAAI 2021*. [arXiv:2009.00093](https://arxiv.org/abs/2009.00093).
23. Smith, J. S., Valkov, L., Halbe, S., Gutta, V., Feris, R., Kira, Z., & Karlinsky, L. (2024). Adaptive Memory Replay for Continual Learning. *CVPR 2024 Workshops*. [CVF Open Access](https://openaccess.thecvf.com/).
24. Toneva, M., Sordoni, A., Tachet des Combes, R., Trischler, A., Bengio, Y., & Gordon, G. J. (2019). An Empirical Study of Example Forgetting during Deep Neural Network Learning. *ICLR 2019*. [arXiv:1812.05159](https://arxiv.org/abs/1812.05159).
25. van de Ven, G. M., Tuytelaars, T., & Tolias, A. S. (2022). Three types of incremental learning. *Nature Machine Intelligence*, 4(12). [DOI](https://doi.org/10.1038/s42256-022-00568-3).
26. Vitter, J. S. (1985). Random Sampling with a Reservoir. *ACM TOMS*, 11(1), 37–57. [DOI](https://doi.org/10.1145/3147.3165).
27. Yoon, J., Madaan, D., Yang, E., & Hwang, S. J. (2022). Online Coreset Selection for Rehearsal-based Continual Learning. *ICLR 2022*. [arXiv:2106.01085](https://arxiv.org/abs/2106.01085).
