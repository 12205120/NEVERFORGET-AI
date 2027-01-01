# GitHub Repository Configuration Guide

Recommended GitHub repository settings to apply **only after the repository owner explicitly authorizes initializing Git, creating a remote repository, and choosing a `LICENSE`**.

> **Status:** No Git repository, remote origin, or GitHub settings have been configured or modified by Phase 5.4. All items below require **manual owner approval and action**.

## 1. Branch Protection (`Settings → Branches → Branch protection rules`)
Target branch: `main`
- **Require a pull request before merging** (at least 1 approving review once collaborators join).
- **Dismiss stale pull request approvals** when new commits are pushed.
- **Require status checks to pass before merging:**
  - `Frontend Checks` (from `.github/workflows/ci.yml`)
  - `Backend Checks (CPU-only)` (from `.github/workflows/ci.yml`)
- **Require branches to be up to date before merging.**
- **Block force pushes** and **disallow deletions** on `main`.
- **Optional:** Require signed commits for release maintainers.

## 2. CI / Workflow Hardening
Existing workflow file: `.github/workflows/ci.yml` (`permissions: contents: read`, CPU-only, zero secrets).
- Before making CI checks strictly blocking, verify the first workflow run passes cleanly on GitHub-hosted Ubuntu runners.
- Consider adding a dedicated **PostgreSQL service container** job to execute `test_postgres_integration_connectivity` and `alembic upgrade head` end-to-end.
- Once baseline Python lint warnings are resolved, consider removing `continue-on-error: true` from `ruff check app tests`.

## 3. Issue Tracking & Discussions
- Confirm GitHub recognizes the 4 YAML Issue Forms in `.github/ISSUE_TEMPLATE/`:
  - `bug_report.yml`
  - `feature_request.yml`
  - `research_methodology.yml`
  - `documentation.yml`
- Optionally disable blank issues (via `.github/ISSUE_TEMPLATE/config.yml`) if you want structured reports only.
- Enable **GitHub Discussions** (categories: *Research Questions*, *Methodology*, *Show & Tell*, *General*) to separate open-ended science debates from actionable bug/PR issues.
- Confirm `.github/pull_request_template.md` populates automatically on new pull requests.

## 4. Security & Dependency Monitoring (`Settings → Code security`)
- Enable **Private vulnerability reporting** (closes the reporting-channel gap noted in [SECURITY.md](../../SECURITY.md)).
- Enable **Secret scanning** and **Push protection** to block accidental commits of `.env` files or API keys.
- Enable **Dependabot alerts** and **Dependabot security updates** for both `npm` (root) and `pip` (`backend/`).
- Optional: add `.github/dependabot.yml` with weekly grouped updates for `npm` and `github-actions` (review PyTorch updates manually to preserve CPU wheel compatibility).

## 5. Releases & Archiving
- Do **not** publish a `v1.0.0` release until a `LICENSE` is added and key audit defects (`C1`–`C4`, `Live Benchmark Lab` `/jobs` route ordering) are resolved.
- Tag pre-release milestones transparently (e.g., `v0.1.0-alpha`) with explicit release notes stating `SYNTHETIC_DEMO` / `Not ready` research status.
- Consider linking a **Zenodo** DOI archive **only** when a stable, reproducible artifact release with resolved provenance is ready.

## 6. Owner Pre-Publish Checklist
- [ ] Approve and add final root `LICENSE` file (see [Third-Party Licenses](third_party_licenses.md)).
- [ ] Add private contact channels to [CODE_OF_CONDUCT.md](../../CODE_OF_CONDUCT.md) and [SECURITY.md](../../SECURITY.md).
- [ ] Verify no `.env`, `storage/`, `*.db`, or `.pt` files are tracked before the initial commit.
- [ ] Decide whether to delete or exclude the historical stray sibling folder `NeverForget%20Ai` outside the workspace.
- [ ] Fix FastAPI route ordering bug in `backend/app/api/routes/evaluation.py` (`/jobs` vs. `/{benchmark_id}`).
