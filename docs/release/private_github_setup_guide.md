# Private GitHub Repository Setup Guide (Owner Action Only)

> **Status:** **NOT EXECUTED.** Follow these steps manually **only** when you explicitly choose to initialize Git and push **NEVERFORGET AI** to a **private** GitHub repository.

## 1. GitHub Account Readiness
- Confirm 2FA is enabled on your GitHub account.
- Verify which email you want associated with commits (if you prefer privacy, enable GitHub's `noreply` commit email in **GitHub Settings → Emails** before committing).

## 2. Create the Private Repository
1. On GitHub, click **New repository**.
2. Configure:
   - **Repository name:** `neverforget-ai`
   - **Description:** `Local-first continual-learning research platform for catastrophic forgetting, replay-memory baselines, and experimental RAAMA evaluation.`
   - **Visibility:** **`Private`** *(strongly recommended until CI, branch protection, and public contact placeholders are finalized)*
   - **Initialize repository:** Leave **unchecked** (do NOT auto-add README, `.gitignore`, or LICENSE — they already exist locally).
3. Click **Create repository**.

## 3. Initialize Local Git & Make the First Commit (Manually)
Run in PowerShell from the repository root (`c:\Dell\NeverForget Ai`):

```powershell
# 1. Initialize with default branch 'main'
git init -b main

# 2. Check ignore protection BEFORE staging!
git check-ignore -v backend/.env node_modules dist backend/.venv

# 3. Preview untracked files and double-check ZERO .env, *.db, *.pt, or storage/ files appear
git status

# 4. Stage & inspect summary
git add .
git diff --cached --stat

# 5. Commit locally
git commit -m "chore: initial NEVERFORGET AI v0.1.0-alpha private snapshot"
```

## 4. Connect Remote & Push to Private Repo
```powershell
git remote add origin https://github.com/<YOUR_USERNAME>/neverforget-ai.git
git push -u origin main
```

## 5. Recommended Private Repository Settings
- **Default branch:** `main`.
- **GitHub Actions permissions (`Settings → Actions → General`):**
  - Keep **Workflow permissions** at **`Read repository contents and packages permissions`** (matches `permissions: contents: read` in `.github/workflows/ci.yml`).
  - Open **Actions** tab and confirm **`Frontend Checks`** and **`Backend Checks (CPU-only)`** pass on Ubuntu runners.
- **Security (`Settings → Code security`):**
  - Enable **Dependabot alerts** and **Dependabot security updates** (available on private repos).
  - Enable **Secret scanning** & **Push protection** if available on your GitHub plan.
  - Enable **Private vulnerability reporting** if available (free on public repos; plan-dependent on private repos).
- **Collaborator access principles:**
  - Start single-owner only.
  - Grant least-privilege roles (`Read` for reviewers, `Write` via PRs for contributors — never share `Admin` unnecessarily).
  - Add branch protection on `main` requiring PR reviews and passing CI checks once collaborators join.

## 6. Before Ever Switching from Private → Public
Complete every mandatory item in [owner_signoff_checklist.md](owner_signoff_checklist.md):
1. Replace `[OWNER_SECURITY_EMAIL]` and `[OWNER_CONDUCT_EMAIL]` with real monitored emails.
2. Decide legal copyright-holder attribution notice.
3. Confirm distribution model for `psycopg`/`psycopg-binary` (`LGPL-3.0-only`).
4. Optionally scrub local Windows path strings from the `30` older docs/audit files flagged in [initial_commit_file_inventory.md](initial_commit_file_inventory.md).
