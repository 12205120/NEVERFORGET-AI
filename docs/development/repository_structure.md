# Repository Structure

NEVERFORGET AI keeps its working root Vite frontend layout intact alongside a modular FastAPI backend and research documentation tree to avoid breaking existing imports or configurations.

```text
NeverForget Ai/
├── .github/
│   ├── ISSUE_TEMPLATE/         # Bug & research issue templates
│   └── workflows/ci.yml        # CPU-safe frontend + backend CI workflow
├── src/                        # React 19 + TypeScript + Vite frontend (Midnight Research Lab)
│   ├── api/                    # Centralized API client, typed contracts & integration tests
│   ├── components/             # Reusable UI, layout, analytics, experiments & viz components
│   ├── context/                # React context providers
│   ├── data/                   # Clearly labeled DEMO DATA fixtures for illustrative tabs
│   ├── design-system/          # Locked design tokens & constants
│   ├── lib/                    # Shared metrics, export & utility helpers
│   ├── pages/                  # Route pages (Overview, Experiments, Sequences, Models, etc.)
│   ├── styles/                 # CSS tokens & global styles
│   └── types/                  # Frontend TypeScript interfaces
├── backend/
│   ├── alembic/versions/       # Migrations 0001..0005 (head: 0005_sequential_tasks)
│   ├── app/
│   │   ├── api/routes/         # FastAPI v1 REST route handlers (12 modules)
│   │   ├── core/               # Settings & structured logging
│   │   ├── db/                 # SQLAlchemy 2.0 base & session factory
│   │   ├── ml/                 # Device detection, model registry (3 models), trainer, checkpoints
│   │   ├── models/             # ORM entity definitions
│   │   ├── repositories/       # Database query layer
│   │   ├── research/           # Continual-learning engine
│   │   │   ├── algorithms/     # naive_finetuning, experience_replay, ewc, lwf, raama
│   │   │   ├── core/           # Core abstractions & dataclasses
│   │   │   ├── evaluation/     # Sequential runner, benchmarks, SciPy stats, validation suite
│   │   │   ├── memory/         # ReplayBuffer & RAAMA adaptive allocation
│   │   │   ├── metrics/        # Formal CL metric definitions
│   │   │   ├── protocols/      # Benchmark protocol specs
│   │   │   ├── publication/    # Matplotlib figures/tables/provenance pipeline (Phase 4.4)
│   │   │   ├── registry/       # Engine & algorithm registry (v0.8.0)
│   │   │   ├── schemas/        # Research API Pydantic schemas
│   │   │   ├── tasks/          # Leak-free CSV/JSON/JSONL adapters & sequence validators
│   │   │   └── tests/          # Research-engine tests
│   │   ├── schemas/            # REST Pydantic schemas
│   │   └── services/           # Dataset storage, validation, execution manager, artifacts
│   ├── tests/                  # Backend unit, API, algorithm & integration tests
│   ├── pyproject.toml          # Ruff, Pytest & MyPy configuration
│   ├── requirements.txt        # Core FastAPI/DB dependencies
│   ├── requirements-ml.txt     # Optional ML/viz stack (torch, numpy, scipy, pandas, pillow, matplotlib)
│   └── .env.example            # Safe backend development environment template
├── docs/
│   ├── development/            # Engineering, config, testing & security guides (Phase 5.1)
│   └── research/               # Algorithm docs, validation reports & publication package (Phases 3–4)
├── .editorconfig
├── .env.example                # Safe frontend environment template
├── .gitattributes
├── .gitignore
├── CONTRIBUTING.md
└── package.json
```

*Note:* Root `LICENSE` is intentionally omitted until the project owner selects licensing terms.
