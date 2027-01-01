# Security & Governance Finalization Guide

This document defines practical security reporting, triage, disclosure, escalation, and Code of Conduct enforcement workflows for **NEVERFORGET AI**.

> **Owner Action Required:** No email addresses, GitHub handles, or organizational contacts have been invented. Replace bracketed placeholders **only** after the owner chooses real channels.

## 1. Private Vulnerability Reporting Procedure
- **Preferred Channel:** Enable **GitHub Private Vulnerability Reporting** (`Settings → Code security → Private vulnerability reporting`) upon creating the remote repository.
- **Fallback Private Contact Placeholder:** `[OWNER_SECURITY_CONTACT — NOT YET CONFIGURED]`
- **Rule:** Reporters must **not** post exploitable bugs, traversal payloads, credentials, or private datasets in public issues, PRs, or discussions.

## 2. Security Issue Triage Workflow
| Step | Action | Target Response *(best-effort pre-release)* |
| --- | --- | --- |
| **1. Acknowledge** | Confirm receipt privately via GitHub Advisory | 3–7 days |
| **2. Reproduce & Classify** | Verify on isolated local SQLite/CPU env using synthetic data only | Within 7–14 days |
| **3. Severity Assessment** | Rate as `Critical` (RCE/data leak), `High` (path traversal/XSS), `Medium` (DoS/CORS), or `Low` (info/warning) | During triage |
| **4. Remediate** | Develop fix + regression test on private advisory fork; verify `weights_only=True` & path guards remain intact | Prior to public disclosure |
| **5. Disclose** | Publish advisory summary after fix is available on `main` / pre-release tag | Coordinated with reporter |

## 3. Responsible Disclosure & Maintainer Escalation
- Reporters give maintainers reasonable time to patch before public write-ups.
- Maintainers credit reporters optionally (only with reporter consent).
- **Escalation:** Because the project is currently a single-owner local research platform, `[SECONDARY_MAINTAINER_CONTACT — OPTIONAL / NOT CONFIGURED]` should be designated if collaborators join later.
- **Known Scope Warning:** NEVERFORGET AI has **no authentication, RBAC, TLS, or multi-tenancy** in `0.1.0-alpha`; issues arguing "no login screen" are out-of-scope until multi-user deployment is formally added.

## 4. Code of Conduct Enforcement Procedure
- **Standard:** Contributor Covenant v2.1 (`CODE_OF_CONDUCT.md`).
- **Private Reporting Contact Placeholder:** `[OWNER_COC_CONTACT — NOT YET CONFIGURED]`
- **Escalation ladder:**
  1. **Correction:** Private written note explaining why behavior violated standards (e.g., personal attack instead of evidence-based scientific critique).
  2. **Warning:** Formal warning with conditions for continued participation.
  3. **Temporary Ban:** Time-bounded removal from issues/PRs/discussions.
  4. **Permanent Ban:** For severe harassment, doxxing, or repeated bad-faith disruption/scientific sabotage.
- Review confidentiality carefully; never expose reporters' private identities publicly.
