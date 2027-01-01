# Contributing to NEVERFORGET AI

Thank you for contributing to **NEVERFORGET AI**, a continual-learning research platform investigating catastrophic forgetting, knowledge retention, replay-memory allocation, and Risk-Aware Adaptive Memory Allocation (**RAAMA**).

Before contributing, please also review:
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SECURITY.md](SECURITY.md)
- [Research Integrity Policy](docs/research/research_integrity_policy.md)
- [Research Contribution Guidelines](docs/development/research_contribution_guidelines.md) *(for algorithms, datasets, metrics, or benchmarks)*

---

## Development Prerequisites

Verified against repository configuration (`package.json`, `backend/pyproject.toml`, `backend/requirements.txt`, `backend/requirements-ml.txt`, `.github/workflows/ci.yml`):

| Component | Requirement | Verified Local Environment |
| --- | --- | --- |
| **Python** | `>=3.11` | `3.14.2` *(CI uses `3.12`)* |
| **Node.js** | `20+` *(CI uses `22`)* | `v22.22.0` (`npm 10.9.4`) |
| **PyTorch** | `>=2.9.0,<3.0.0` (CPU default) | `2.16.0+cpu` (`cuda_available: false`) |
| **PostgreSQL** | `15+` *(required for persistent backend server; SQLite used in tests & CLI demo)* | Optional / not installed locally |
| **Optional GPU** | CUDA wheels supported only if verified locally (`requirements-ml.txt` notes) | Untested in this repository |

---

## Local Setup

### Windows (PowerShell)

```powershell
# Backend setup
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements-ml.txt
Copy-Item .env.example .env
# Edit backend/.env with local PostgreSQL credentials, then:
alembic upgrade head

# Frontend setup (repo root, separate terminal)
Copy-Item .env.example .env.local
npm install
```

### Linux / macOS (Bash)

```bash
# Backend setup
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install "torch>=2.9.0,<3.0.0" --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements-ml.txt
cp .env.example .env
# Edit backend/.env with local PostgreSQL credentials, then:
alembic upgrade head

# Frontend setup (repo root, separate terminal)
cp .env.example .env.local
npm install
```

Never commit `.env`, `.env.local`, credentials, uploaded datasets, or `.pt` checkpoints. See [Environment Configuration](docs/development/environment_configuration.md).

---

## How to Contribute, Report Issues & Raise Concerns

Use the channel that matches your request (consistent with the repository's `.github/ISSUE_TEMPLATE/` forms and actual architecture):

| Request Type | Channel / Template | Important Notes |
| --- | --- | --- |
| **Bug reports** | [.github/ISSUE_TEMPLATE/bug_report.yml](.github/ISSUE_TEMPLATE/bug_report.yml) | Include OS, Python/Node/PyTorch versions, repro steps, and non-secret logs |
| **Feature proposals** | [.github/ISSUE_TEMPLATE/feature_request.yml](.github/ISSUE_TEMPLATE/feature_request.yml) | State the problem, proposed API/UI/engine change, and `DEMO DATA` vs. `LIVE API` scope |
| **Research methods & methodology** | [.github/ISSUE_TEMPLATE/research_methodology.yml](.github/ISSUE_TEMPLATE/research_methodology.yml) | Read [Research Contribution Guidelines](docs/development/research_contribution_guidelines.md) first (9 mandatory requirements for new algorithms) |
| **Reproducible experiment results** | Research PR or [research_methodology.yml](.github/ISSUE_TEMPLATE/research_methodology.yml) | Provide exact benchmark ID, dataset version/checksum, seeds, replay budget $B$, hardware (`cpu`/GPU), optimizer policy (`fresh_optimizer_per_task`), metrics, and full negative/null findings — never commit raw private datasets or `.pt` weights |
| **Documentation fixes** | [.github/ISSUE_TEMPLATE/documentation.yml](.github/ISSUE_TEMPLATE/documentation.yml) | Cite exact file path and misleading/outdated section |
| **Security vulnerabilities** | **Private only** — see [SECURITY.md](SECURITY.md) (`[OWNER_SECURITY_EMAIL]` *(placeholder — not yet active)*) | **Never** post exploitable vulnerabilities publicly |
| **Code of Conduct concerns** | **Private only** — see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) (`[OWNER_CONDUCT_EMAIL]` *(placeholder — not yet active)*) | **Never** post sensitive complaints in public issues |

---

## Development Workflow

1. **Fork the repository** (once hosted on GitHub).
2. **Create a feature branch** from `main` using a clear prefix (e.g., `feat/...`, `fix/...`, `docs/...`, `research/...`).
3. **Install dependencies** using the verified commands above.
4. **Make focused, minimal changes** matching existing architecture and Midnight Research Lab design tokens.
5. **Run all tests:**
   - Frontend (repo root): `npm run test:api`
   - Backend (from `backend/`): `pytest -v tests app/research/tests app/research/publication/tests`
6. **Run linting, formatting, and type checks:**
   - Frontend: `npm run typecheck && npm run lint && npm run build`
   - Backend (optional local tools configured in `backend/pyproject.toml`): `ruff check app tests` and `mypy app`
   - Migrations (when touching ORM models): verify `alembic` upgrade path cleanly
7. **Submit a pull request** using `.github/pull_request_template.md`, disclosing any impact on algorithms, metrics, schemas, or reproducibility.

---

## Code & Engineering Standards

- **Python (`backend/`):** Follow `backend/pyproject.toml` (`line-length = 110`, double quotes, Python `>=3.11` typing, Ruff rules `E, F, I, UP, B`). Keep route handlers thin; isolate DB queries in repositories and ML logic in `app/ml/` or `app/research/`. Always load checkpoints with `weights_only=True`.
- **TypeScript (`src/`):** Strict typing with zero `tsc --noEmit` errors. Keep ESLint passing with zero warnings (`eslint.config.js` ignores `backend/`). Route all HTTP requests through `src/api/client.ts`.
- **React Components:** Preserve the locked Midnight Research Lab design system (`#090D18`, `#101729`, `#151E31`, `#29334A`, `#9275FF`, `#45D5D0`, `#F4F5FC`). Clearly badge `DEMO DATA` vs. `LIVE API` everywhere.
- **API Design:** Version routes under `/api/v1`, validate strictly with Pydantic v2, return explicit HTTP codes (`409 Conflict` for protected deletes), and register static routes **before** dynamic path-parameter routes (e.g., `/benchmarks/jobs` before `/benchmarks/{benchmark_id}` in `backend/app/api/routes/evaluation.py`).
- **Database Migrations:** Use SQLAlchemy 2.0 typed declarative models and explicit Alembic migrations (never `Base.metadata.create_all()` in app startup). Keep PostgreSQL `JSONB` / SQLite `JSON` compatibility via `JsonType`.
- **Testing:** Add isolated unit/integration tests using temporary SQLite fixtures and `tmp_path` — never write test artifacts into `docs/` or user storage.
- **Documentation:** Update relevant guides, API references, and `DEVELOPMENT_LOG.md` when behavior changes. Never describe planned or demo-only features as live.

---

## Scientific Integrity Rules

- Never fabricate metrics, screenshots, benchmark results, or literature citations.
- Preserve negative, null, and inconclusive findings transparently.
- Do not modify historical experiment outputs or alter algorithm math silently.
- Disclose data provenance (`DEMO DATA`, `SYNTHETIC_DEMO`, or real measured data) and known limitations explicitly.
- Read the full [Research Integrity Policy](docs/research/research_integrity_policy.md).

---

## Licensing

Project-owned code and original materials in this repository are licensed under **Apache License 2.0 (`Apache-2.0`)** — see [LICENSE](LICENSE). Third-party dependencies, fonts, datasets, and external materials retain their own licenses; see [Final Dependency & Third-Party License Inventory](docs/release/final_dependency_license_inventory.md) and [Third-Party Licenses](docs/development/third_party_licenses.md).
