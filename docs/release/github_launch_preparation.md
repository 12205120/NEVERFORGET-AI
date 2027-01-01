# GitHub Launch Preparation Guide (`0.1.0-alpha`)

Manual step-by-step instructions reflecting the **actual repository state** (`.git` absent, no root `LICENSE` yet, private reporting channels absent, PostgreSQL unverified). **Nothing in this guide has been executed automatically.**

## 1. Pre-Initialization Owner Steps
1. Approve and write root `LICENSE` ([license_decision.md](license_decision.md)).
2. Replace placeholders in `CODE_OF_CONDUCT.md` and `SECURITY.md` with real private contact channels (or note GitHub Private Vulnerability Reporting once enabled).
3. Update `README.md` license badge from `Pending Selection` to the approved license (do not label the project open-source before `LICENSE` is added).
4. Optional: scrub local Windows paths from the `23` historical Phase 3–4 docs if publishing publicly.

## 2. Initialize Local Git Repository
```bash
git init -b main
git status
# Confirm ZERO .env, .env.local, *.db, *.sqlite, *.pt, storage/, node_modules/, dist/, or backend/.venv/ files appear!
git add .
git diff --cached --stat
git commit -m "chore: initial NEVERFORGET AI v0.1.0-alpha release candidate"
```

## 3. Create GitHub Repository & Push (Private First Recommended)
- Name: `neverforget-ai`
- Description: `Local-first continual-learning research platform for catastrophic forgetting, replay-memory baselines, and experimental RAAMA evaluation.`
- Topics: `continual-learning`, `catastrophic-forgetting`, `pytorch`, `fastapi`, `react`, `research-platform`, `experience-replay`, `machine-learning`
- Visibility: **Private first** until CI, branch protection, and docs render cleanly.
```bash
git remote add origin https://github.com/<OWNER>/neverforget-ai.git
git push -u origin main
```

## 4. Configure Repository Settings
1. **Default branch:** `main`.
2. **Actions / CI:** confirm `Frontend Checks` and `Backend Checks (CPU-only)` pass on Ubuntu.
3. **Branch protection (`Settings → Branches`):** require PR before merge, require both CI checks, block force pushes and branch deletions.
4. **Security (`Settings → Code security`):** enable Private Vulnerability Reporting, Secret Scanning, Push Protection, and Dependabot alerts/security updates.
5. **Community:** verify the 4 YAML Issue Forms (`bug_report`, `feature_request`, `research_methodology`, `documentation`), PR template, and optionally enable **Discussions**.
6. **Optional PostgreSQL CI job:** add a `postgres:16` service container job in `.github/workflows/ci.yml` to run `alembic upgrade head` and `test_postgres_integration_connectivity`.

## 5. Create Initial Pre-Release (`v0.1.0-alpha`)
Once Steps 1–4 pass:
1. Create annotated tag `v0.1.0-alpha` (marked **Pre-release** on GitHub).
2. Summarize implemented vs. experimental features from `CHANGELOG.md` and `docs/release/phase_5_6_final_report.md`.
3. Explicitly include:
   - `SYNTHETIC_DEMO` / CPU-only scope note
   - RAAMA **experimental / inconclusive** status (`Not ready` for academic submission)
   - PostgreSQL verification status (`Verified on PG` only if executed)
4. Switch visibility from **private → public** only with explicit owner approval.
