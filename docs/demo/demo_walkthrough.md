# End-to-End Demo Walkthrough

This walkthrough traces the **actual implemented NEVERFORGET AI workflow** from dataset upload through sequential evaluation, comparison, and report export. Every unavailable or demo-only step is labeled explicitly.

## Research Workflow Diagram (Adapted to Current Implementation)

```mermaid
flowchart TD
    A["Dataset Selection & Upload\n(/datasets — CSV/JSON/JSONL/TXT/Parquet)"] --> B["Sequential Task Construction\n(/task-sequences — CSV/JSON/JSONL only)"]
    B --> C["Model Configuration\n(/models — SimpleMLP / LogisticReg. / SmallCNN*)"]
    C --> D["Continual Learning Algorithm\n(Naive / ER / EWC / LwF / RAAMA*)"]
    D --> E["Sequential Training\n(CPU PyTorch, fresh_optimizer_per_task)"]
    E --> F["Task-wise Evaluation\n(R_{i,j} Matrix, Test Split Only)"]
    F --> G["Forgetting & Retention Analysis\n(A_i, F_i, BWT_i, Extra Bytes)"]
    G --> H["Experiment Comparison\n(/analytics Live Benchmark Lab & CLI)"]
    H --> I["Research Report Export\n(/reports Markdown & LaTeX Pipeline)"]
```

*\*`SmallCNN` has no sequential image loader yet. `risk_aware_adaptive_memory` (`RAAMA`) is experimental and not publication-ready.*

## Step-by-Step Walkthrough

### 1. Start the Application
- Follow [Demo Reproduction Guide](demo_reproduction.md) to launch FastAPI (`http://127.0.0.1:8000`) and Vite (`http://127.0.0.1:5173`).
- Open `/` (**Research Dashboard**): verify the top status banner reports connected sync with `/api/v1` and persisted counts display cleanly (`LIVE API`). Note that retention/forgetting charts on the Overview Dashboard itself remain `DEMO DATA`.

### 2. Register Supported Datasets (`/datasets`)
- Upload the three deterministic tabular files exported by `scripts/run_demo.py --export-csv`:
  - `examples/demo_run/datasets/demo_het_t0.csv`
  - `examples/demo_run/datasets/demo_het_t1.csv`
  - `examples/demo_run/datasets/demo_het_t2.csv`
- Inspect the generated **SHA-256 checksums**, validation metadata, and bounded 50-row preview.

### 3. Build a Sequential Task Sequence (`/task-sequences`)
- Create a sequence named `Heterogeneous 3-Task Domain-IL (Demo)` containing `het_t0 → het_t1 → het_t2` in explicit order.
- Save to persist via `/api/v1/task-sequences`.

### 4. Select a Supported Model (`/models`)
- Create or select `SimpleMLP [32, 16]` (`simple_mlp`, `input_dim=4`, `output_dim=2`, `cpu`).
- *Honest Scope Note:* Other catalog cards (`ResNet-50`, `ViT-Base`, `BERT-Base`, etc.) are reference planning metadata, **not** executable backend models.

### 5. Configure Baseline & Replay Experiments (`/experiments`)
- Create draft experiments under `/experiments/new`:
  - `Naive Fine-tuning Baseline (Demo)` (`naive_finetuning`)
  - `Experience Replay Uniform B=30 (Demo)` (`experience_replay`, `random_per_task`)
  - `RAAMA Experimental B=30 (Demo)` (`risk_aware_adaptive_memory`)

### 6. Execute Experiments & Monitor Progress
- **Via CLI (fastest, zero DB required):** run `backend/.venv/Scripts/python.exe scripts/run_demo.py --export-csv` (`~2.6 s` CPU total for all 6 configurations).
- **Via UI (`/experiments/:experimentId`):** launch safe `test_lifecycle` orchestration checks or live PyTorch training runs, monitor status transitions (`queued → running → completed`), tail logs, and review reproducibility snapshots.

### 7. Inspect Evaluation Results & Compare Algorithms (`/analytics`)
- **`Live Benchmark Lab`:** run/inspect real measurements from the backend continual-learning engine.
- **`Validation & Robustness`:** inspect Phase 3.9 controlled comparisons, memory-budget sweeps, order sensitivity, and ablations.
- **`Publication Audit`:** review open audit defects (`C1`–`C4`) and the `Not ready` verdict.
- *Unavailable / Demo-Only:* Dashboard retention charts and demo Analytics matrices remain labeled `DEMO DATA`.

### 8. Inspect Memory Allocations
- **Implemented:** exact replay sample counts (`stored_samples / B`), RAAMA final per-task quotas (e.g. `{"het_t0": 17, "het_t1": 9, "het_t2": 3}` = `29/30` on seed `42`), and extra buffer bytes are emitted by `scripts/run_demo.py` and the research engine API.
- **Demo-Only UI:** `/memory-lab` and `/knowledge-graph` are **frontend visualization prototypes** displaying illustrative `DEMO DATA`, not live runtime memory allocations.

### 9. Export a Research Report (`/reports`)
- Open `/reports`, inspect the persisted `Phase 5.3 Verified Synthetic CPU Demo Report (Seed 42)`, and export as **Markdown** (`.md`).
- For publication tables (`.tex`/`.csv`/`.md`) and vector figures (`.pdf`/`.svg`/300-DPI `.png`), run `python -m app.research.publication.pipeline` (see [Figure Generation Guide](../research/publication/figure_generation_guide.md)).

## Video Recording Script (2–4 Minutes)

Screen-recording tooling is **not** available in this headless environment, so no fabricated video file is included. Use this shot list for a crisp real-screen recording (`1440×900`, 30 fps):

| Timestamp | Screen / Route | Action & Talking Point |
| --- | --- | --- |
| `0:00–0:20` | `/` Overview | Introduce NEVERFORGET AI tagline, live `/api/v1` counts, and distinguish `DEMO DATA` charts transparently |
| `0:20–0:45` | `/datasets` | Show the 3 uploaded synthetic CSV tasks, SHA-256 checksums, and bounded preview |
| `0:45–1:05` | `/task-sequences` | Show ordered `het_t0 → het_t1 → het_t2` Domain-IL sequence |
| `1:05–1:30` | `/experiments` | Highlight Naive, Uniform ER (`B=30`), and experimental RAAMA (`B=30`) configurations |
| `1:30–2:00` | Terminal + `run_demo.py` | Execute `scripts/run_demo.py --export-csv` live (`~2.6 s` CPU) showing real metrics & `29/30` RAAMA fill |
| `2:00–2:30` | `/analytics` | Walk through `Live Benchmark Lab` and `Publication Audit` (`Not ready`, open `C1`–`C4`) |
| `2:30–2:50` | `/memory-lab` | Show conceptual Memory Lab UI — explicitly state it is a `DEMO DATA` prototype |
| `2:50–3:20` | `/reports` | Preview and export the persisted Markdown demo report; close with honest research takeaway |
