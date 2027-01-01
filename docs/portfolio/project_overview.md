# NEVERFORGET AI — Engineering & Research Case Study

> **Note:** Written strictly from verified repository code, automated checks, and exploratory experimental logs. No awards, publications, external users, or unverified performance claims are stated.

## 1. Project Motivation
Modern neural networks excel when trained once on a static dataset, yet degrade sharply when asked to learn sequentially — **catastrophic forgetting**. Building trustworthy continual-learning systems requires both **rigorous scientific evaluation** (fair baselines, leak-free splits, exact metric definitions, statistical corrections) and **usable research tooling** (persistent experiment tracking, versioned datasets, safe checkpointing, reproducible figures).

**NEVERFORGET AI** was built to bring those two worlds together in one local-first full-stack research platform.

## 2. Technical & Research Problem
Two intertwined challenges drive the project:
1. **Systems / Engineering Problem:** Researchers frequently scatter experiments across ad-hoc scripts where datasets lack checksums, preprocessing leaks test statistics, model baselines use inconsistent optimizer policies, and reporting relies on manual screenshots.
2. **Continual-Learning Research Problem:** Under a **fixed replay-memory budget $B$**, does allocating replay slots across tasks according to **estimated forgetting risk** (**RAAMA**) improve retention compared with uniform or reservoir replay?

## 3. Architecture
NEVERFORGET AI uses a modular, local-first architecture:

- **Frontend Workspace (`src/`):** React `19.1`, TypeScript `5.8`, Vite `6`, Tailwind CSS `v4`, Recharts, and React Flow using a custom **Midnight Research Lab** visual language (`#090D18` midnight base, `#9275FF` violet, `#45D5D0` cyan).
- **Backend API (`backend/app/api/`):** FastAPI `/api/v1` service (12 route modules) with Pydantic v2 validation, repository abstraction, and local thread-pool `ExperimentRun` orchestration (`MAX_CONCURRENT_RUNS=2`).
- **Persistence (`backend/app/db/`, `backend/alembic/`):** SQLAlchemy `2.0` typed models and Alembic migrations (`0001`–`0005_sequential_tasks`) targeting PostgreSQL (`psycopg` 3); isolated SQLite used in tests and the Phase 5.3 showcase capture.
- **ML & Research Engine (`backend/app/ml/`, `backend/app/research/`):** Allowlisted CPU-ready PyTorch runtime (`weights_only=True` checkpoints, `SimpleMLP`, `LogisticRegressionClassifier`, `SmallCNN`), train-only `FittedPreprocessor`, 5 executable continual-learning algorithms, SciPy statistical comparisons, and a Matplotlib/LaTeX publication pipeline.

See [System Overview](../architecture/system_overview.md) and [Research Engine](../architecture/research_engine.md).

## 4. Core Engineering Contributions
- **Dataset Registry with Provenance:** Local upload (`CSV`, `JSON`, `JSONL`, `TXT`, `Parquet`, 50 MiB cap), SHA-256 digests, immutable versions, bounded 50-row previews, and `409 Conflict` delete protection.
- **Fair Execution Protocol:** All 5 algorithms share `fresh_optimizer_per_task`, deterministic seeding, train-only preprocessing, and explicit byte-overhead reporting (separating replay buffers from EWC Fisher snapshots and LwF teacher weights).
- **Reproducible Publication Pipeline:** Generates Okabe–Ito colorblind-safe vector PDF/SVG/300-DPI PNG figures, CSV data exports, `_provenance.json` audit trails, and `.md`/`.tex`/`.csv` tables directly from experiment JSON reports.
- **Transparent Frontend Provenance:** Live API pages display `LIVE API` sync states, while illustrative prototypes (`Memory Lab`, `Knowledge Graph`, demo Analytics tabs) remain unmistakably labeled `DEMO DATA`.
- **Engineering Hygiene:** Centralized `.gitignore`/`.editorconfig`/`.gitattributes`, `CONTRIBUTING.md`, `backend/pyproject.toml` (Ruff/Pytest/MyPy config), GitHub Actions CI workflow definition (`.github/workflows/ci.yml`), and verified test suites.

## 5. Proposed Method: RAAMA (Experimental)
**Risk-Aware Adaptive Memory Allocation (`risk_aware_adaptive_memory`)** estimates task-level forgetting risk causally (using only information available before observing the next task; never accessing test splits), converts risks into deterministic integer quotas satisfying $\sum_k n_k \le B$, and rebalances the bounded replay buffer.

See [RAAMA Overview](../research/raama_overview.md).

## 6. Experimental Evaluation Approach
Evaluated on deterministic synthetic tabular tasks (`synthetic_domain_il_heterogeneous_3task`, $\mathbb{R}^4$, `torch 2.16.0+cpu`) with:
- Controlled 6-way comparison (`B=30`, `n=8` paired seeds `42–49`).
- Memory-budget sweep (`B ∈ {12, 24, 48, 72}`, `n=5` descriptive).
- Task-order sensitivity, single-factor ablations, causal risk-ranking check (`stage 1 -> 2`), and Holm–Bonferroni multiple-comparison correction.
- Phase 4.1 & 4.5 independent internal code/statistics/citation audits cross-checking JSON ↔ CSV ↔ LaTeX tables (`0` numeric mismatches).

## 7. Technical Challenges Encountered
1. **Preventing silent leakage:** Enforced train-only `FittedPreprocessor` and strict causal snapshots for RAAMA risk estimates.
2. **Irreversible shrink eviction:** Observed that reducing a task's replay quota permanently discards examples, causing later under-fill (`27.88/30` average at `B=30`; `4.4%–13.3%` lost capacity across budget sweep).
3. **Checkpoint determinism & serialization:** Audits surfaced missing RNG/config state on mid-run resume (`C3`) and regression `None` serialization (`C4`).
4. **Honest scope control:** Kept illustrative UI prototypes clearly labeled instead of faking live runtime wiring or claiming GPU/real-world benchmark support.

## 8. Verified Outcomes
- **Automated Engineering Checks (Phase 5.1):** Frontend `typecheck` (0 errors), `lint` (0 errors, 0 warnings), `test:api` (`15/15`), `build` (success); Backend `pytest` (`76 passed, 1 skipped — optional Postgres, 1 warning`); Alembic head `0005_sequential_tasks`.
- **Exploratory Scientific Findings (Phase 3.9, `n=8`, `B=30`):**
  - `er_uniform_30`: $A_2 = 0.7052 \pm 0.0458$, $F_2 = 0.3297$
  - `er_reservoir_30`: $A_2 = 0.7052 \pm 0.0411$, $F_2 = 0.3297$
  - `raama_risk_30` *(experimental)*: $A_2 = 0.6833 \pm 0.0882$, $F_2 = 0.3609$ (`p_holm = 1.0000` vs. Uniform ER, lost 5/8 seeds)
  - `lwf_T2_a0.5`: $A_2 = 0.6625 \pm 0.0622$, $F_2 = 0.3375$
  - `ewc_sep_100`: $A_2 = 0.5740 \pm 0.0561$, $F_2 = 0.5703$
  - `naive_finetuning`: $A_2 = 0.5583 \pm 0.0330$, $F_2 = 0.6031$
- **Publication Assets:** 7 vector/raster figures (`fig1`, `fig2`, `fig4`–`fig8`) and 6 tables generated reproducibly (`fig3`, `fig9` withheld honestly as pending).
- **Repeatable Demo:** `scripts/run_demo.py --export-csv` runs all 6 configurations in **`2.559 s` on CPU** and exports 3 uploadable CSVs.

## 9. Current Limitations
- **Publication Verdict:** **`Not ready`** — synthetic $\mathbb{R}^4$ data only, $n=8$ exploratory sample size, CPU-only PyTorch, zero real-world benchmarks executed.
- **Open Audit Defects (`C1`–`C4`):** Task 0 initial 100% quota allocation (`C1`), RAAMA metadata / omitted `epsilon` (`C2`), incomplete mid-run checkpoint resume RNG/config (`C3`), and regression `None` matrix entries (`C4`).
- **Model & Loader Gaps:** 3 executable backend models (`SmallCNN` lacks image sequential loader); sequential adapters support `CSV`/`JSON`/`JSONL` only.
- **Environment:** Local PostgreSQL not installed (SQLite used in tests/showcase); Git repository, remote CI run, and `LICENSE` not yet finalized.

## 10. Future Work
1. Resolve defects `C1`–`C4` and replace irreversible shrink eviction with soft/tiered retention or dynamic refill policies.
2. Add real-world continual-learning dataset loaders (vision benchmarks, Parquet, longer task horizons $T \ge 5$).
3. Execute adequately powered multi-seed confirmatory experiments with additional strong replay baselines (e.g., DER++, MIR, CBRS).
4. Wire live backend runtime snapshots into **Memory Lab** and **Knowledge Graph**.
5. Initialize Git, choose a `LICENSE`, and enable PostgreSQL end-to-end checks in CI.
