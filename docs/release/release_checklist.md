# Release Candidate Checklist (`0.1.0-rc`)

Use this checklist before approving a public open-source GitHub launch. **No item below authorizes automated publishing.**

## Completed Locally (Verified)
- [x] Frontend `typecheck` (`0` errors), `lint` (`0` errors / `0` warnings), `test:api` (`15/15`), and `build` succeeded.
- [x] Backend `compileall`, `pytest` (`76 passed, 1 skipped — PG infra`), and Alembic head (`0005_sequential_tasks`) verified.
- [x] `Live Benchmark Lab` `/benchmarks/jobs` FastAPI route-shadowing bug fixed and verified (`200 []`).
- [x] Outdated copy in `ExperimentsPage.tsx` and `OverviewPage.tsx` updated.
- [x] Internal links validated across `93` Markdown docs (`0` broken links).
- [x] Security scan (`496` files): zero leaked secrets, API keys, private keys, `pickle`, wildcard CORS, or unsafe code patterns.
- [x] Runtime artifact hygiene: zero `.env`, `.pt`, `.db`, `.sqlite`, `.pem`, or `.key` files in repository.
- [x] Repeatable CPU demo (`scripts/run_demo.py --export-csv`) and 8 real `1440×900` screenshots verified.
- [x] Community governance ready: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, 4 YAML Issue Forms, PR template, `CHANGELOG.md`.
- [x] Direct dependency licenses audited (`docs/development/third_party_licenses.md`).
- [x] Scientific integrity preserved: `DEMO DATA`, `SYNTHETIC_DEMO`, RAAMA inconclusive results, and `Not ready` verdict disclosed transparently.

## Required Owner Actions Before Public Launch
- [ ] **Select & commit root `LICENSE`** (recommended: Apache-2.0 or MIT; see [third_party_licenses.md](../development/third_party_licenses.md)).
- [ ] **Review `LGPL-3.0-only` (`psycopg`) & transitive dependency licenses** before commercial or binary redistribution.
- [ ] **Add private contact channels** to `CODE_OF_CONDUCT.md` and `SECURITY.md` (and enable GitHub Private Vulnerability Reporting).
- [ ] **Review/sanitize `23` historical docs** referencing local Windows paths if publishing publicly.
- [ ] **Verify live PostgreSQL** (`alembic upgrade head` + `test_postgres_integration_connectivity`).
- [ ] **Initialize Git & review initial file list** (ensure `.gitignore` excludes `node_modules/`, `backend/.venv/`, `dist/`, `.env*`, `storage/`, `*.db`, `*.pt`).
- [ ] **Verify first GitHub Actions CI run** (`.github/workflows/ci.yml`) on Ubuntu runners.
- [ ] **Configure branch protection, Secret Scanning, Push Protection, and Dependabot** (see [github_repository_setup.md](../development/github_repository_setup.md)).
- [ ] **Decide scope of `0.1.0` tag:** recommend resolving `C1`–`C4` before presenting as stable research engine, OR tag explicitly as `v0.1.0-alpha` with documented known issues.
- [ ] **Inspect/clean stray sibling folder** `NeverForget%20Ai` outside the project root if unused.
