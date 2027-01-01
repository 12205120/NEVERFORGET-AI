# Manual GitHub Launch Steps (Owner Action Only)

> **Important:** Nothing in this guide has been executed automatically. Follow these steps **only** after reviewing the release candidate report and explicitly deciding to publish **NEVERFORGET AI**.

## Step 1 — Pre-Git Decisions
1. **Choose a license** (Apache-2.0 recommended, or MIT) and add the exact official text to root `LICENSE`.
2. **Add private contact channels** in `CODE_OF_CONDUCT.md` and `SECURITY.md`.
3. *(Optional)* Scrub local Windows path strings (`C:\Users\...`, `c:\Dell\...`) from older Phase 3–4 research docs if you prefer public docs free of local usernames/paths.
4. *(Optional)* Fix `C1`–`C4` if you want defect-free continual-learning benchmarks before launch, or clearly keep them documented in release notes as `v0.1.0-alpha`.

## Step 2 — Initialize Local Git & Audit Staged Files
```bash
git init -b main
git status
# Double-check NO .env, .env.local, *.db, *.pt, storage/, node_modules/, dist/, or backend/.venv/ appear!
git add .
git diff --cached --stat
git commit -m "chore: initial NEVERFORGET AI v0.1.0-alpha release candidate"
```

## Step 3 — Create Empty Remote Repository & Push
1. Create a new empty repository on GitHub (**private first** recommended while reviewing CI and settings).
2. Add remote and push manually:
```bash
git remote add origin https://github.com/<OWNER>/<REPO>.git
git push -u origin main
```

## Step 4 — Verify CI & Configure Repository Settings
1. Open the **Actions** tab and confirm both `Frontend Checks` and `Backend Checks (CPU-only)` pass.
2. Enable in **Settings → Code security**:
   - Private vulnerability reporting
   - Secret scanning + Push protection
   - Dependabot alerts & security updates
3. Configure **Branch protection** on `main` requiring PRs and both CI checks.
4. Enable **Discussions** and verify the 4 Issue Forms + PR template render correctly.

## Step 5 — Publish Pre-Release (Only When Ready)
1. Optionally create a pre-release tag (`v0.1.0-alpha`, **mark as Pre-release** on GitHub):
   - Copy honest release summary from `CHANGELOG.md` and `docs/release/release_candidate_report.md`.
   - Clearly label research status as **Experimental / Not publication-ready** and highlight `SYNTHETIC_DEMO` data provenance.
2. Change visibility from **private → public** only after completing Steps 1–5 and reviewing the rendered GitHub homepage.
