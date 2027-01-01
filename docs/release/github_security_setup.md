# GitHub Security Setup Guide (Manual Owner Actions)

> **Status:** **NOT EXECUTED.** No GitHub repository exists yet, and Private Vulnerability Reporting, advisories, and contact channels are **not** enabled or operational. Complete these steps manually only when ready to create the remote repository.

## 1. Create the GitHub Repository (Private First Recommended)
1. Sign in to your GitHub account and create an empty repository (e.g., `neverforget-ai`, **Private** visibility recommended until setup and CI checks pass).
2. Complete local `git init -b main`, review `git status` (confirm zero `.env`, `*.db`, `*.pt`, `storage/`, `node_modules/`, `dist/`, or `backend/.venv/` files), commit, and push only when ready.

## 2. Replace Email Placeholders Before Public Visibility
Before changing visibility to public:
- Replace `[OWNER_SECURITY_EMAIL]` in [SECURITY.md](../../SECURITY.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md) with your real monitored security email.
- Replace `[OWNER_CONDUCT_EMAIL]` in [CODE_OF_CONDUCT.md](../../CODE_OF_CONDUCT.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md) with your real monitored Code of Conduct email.
- See [owner_contact_configuration.md](owner_contact_configuration.md).

## 3. Enable Private Vulnerability Reporting *(If Available on Repository Plan)*
1. Go to **Repository → Settings → Code security** (or **Security & analysis**).
2. Under **Private vulnerability reporting**, click **Enable**.
3. Verify the **Security → Advisories → Report a vulnerability** button appears for visitors.
4. *(Note: On GitHub, Private Vulnerability Reporting is free for public repositories; availability on private repositories depends on account/plan settings.)*

## 4. Configure Security Advisories & Security Policy Links
1. Open the **Security** tab → **Overview**.
2. Confirm GitHub detects root **`SECURITY.md`** automatically under **Security policy**.
3. Verify that **Security advisories** is enabled so fixes can be drafted, credited (with consent), and published privately prior to public release.
4. Enable **Dependabot alerts** and **Dependabot security updates** for both `npm` and `pip` (`backend/`).
5. Enable **Secret scanning** and **Push protection** (blocks accidental `.env` / token pushes).

## 5. Configure Issue Reporting Safely
1. Open **Issues → New issue** and verify GitHub displays the 4 YAML Issue Forms:
   - `bug_report.yml`
   - `feature_request.yml`
   - `research_methodology.yml`
   - `documentation.yml`
2. Optionally add `.github/ISSUE_TEMPLATE/config.yml` with:
   - `blank_issues_enabled: false` (encourages structured reports)
   - A `contact_links` entry pointing directly to `SECURITY.md` warning reporters **not** to open public security issues.

## 6. Protecting Sensitive Vulnerability Information
- **Never** copy raw exploit payloads, private datasets, `.env` values, or personal emails into public issues, PR comments, or commit messages.
- Draft security patches on GitHub's **temporary private fork** inside a Security Advisory rather than on a public branch.
- Coordinate disclosure timing privately before merging public fixes or publishing advisories.
- Confirm both `[OWNER_SECURITY_EMAIL]` and `[OWNER_CONDUCT_EMAIL]` inbox filters do not discard reports to spam.
