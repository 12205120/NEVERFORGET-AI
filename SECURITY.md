# Security Policy

> **Channel Status Notice:** The private security email below (`shaikrameezshaik02@gmail.com`) has been designated by the project owner (**Rameez Shaik**). **GitHub Private Vulnerability Reporting is NOT enabled yet** (the repository is currently private). Proposed response targets below remain draft commitments pending final owner confirmation.

## Supported Versions

**NEVERFORGET AI** is currently in pre-release local research development (`0.1.0-alpha`, no public releases or tags yet). Security fixes target the latest state on the default branch (`main` once initialized).

| Version | Supported |
| --- | --- |
| `0.1.x` (pre-release development) | Best-effort |
| Older snapshots | No |

## Important Deployment Scope

NEVERFORGET AI is designed for **trusted single-user local research environments**. It currently does **not** include user authentication, role-based access control, TLS termination, or multi-tenant isolation. Do **not** expose the backend directly to the public internet without adding appropriate authentication, reverse-proxy hardening, and network isolation.

## Types of Vulnerabilities to Report

- Arbitrary code execution (e.g., unsafe deserialization bypassing `weights_only=True`)
- Path traversal or unauthorized filesystem access in dataset uploads, previews, or artifact downloads
- Command injection or uncontrolled subprocess/execution escalation
- CORS misconfigurations, XSS, or secret/credential leakage
- Dependency vulnerabilities affecting FastAPI, SQLAlchemy, PyTorch, React, or Vite

## Private Vulnerability Reporting Process

**Do NOT disclose exploitable security vulnerabilities in public GitHub issues, pull requests, discussions, or social media before coordinating with the maintainer.**

1. **Private Email Contact:**  
   Send encrypted or concise plain-text reports to **`shaikrameezshaik02@gmail.com`** with subject prefix `[NEVERFORGET SECURITY]`.
2. **GitHub Private Vulnerability Reporting *(Not yet enabled)*:**  
   Once the repository is created on GitHub and the owner enables **Private Vulnerability Reporting** (`Settings → Code security → Private vulnerability reporting`), reporters should use the repository's **Security → Advisories → Report a vulnerability** form. See [docs/release/github_security_setup.md](docs/release/github_security_setup.md).

### What to Include in a Report
1. Affected component, file path, or API endpoint
2. Minimal reproduction steps or proof-of-concept (**synthetic data only** — never real secrets, credentials, or private datasets)
3. Expected vs. actual security impact (and severity estimate if known)
4. Environment details (OS, Python, Node.js, PyTorch versions)
5. Optional suggested remediation

## Proposed Response Targets *(Requires Owner Confirmation)*

The targets below are **proposed maintainer commitments only** and are **not active** until confirmed by the project owner:

| Stage | Proposed Target *(Best-Effort Pre-Release)* |
| --- | --- |
| Initial acknowledgment | Within **3–7 business days** *(pending owner confirmation)* |
| Triage & reproduction check | Within **7–14 business days** *(pending owner confirmation)* |
| Status update / fix timeline | Agreed privately per severity (`Critical`, `High`, `Medium`, `Low`) |

## Responsible Disclosure Guidelines
- Allow maintainers reasonable time to investigate, fix, and verify a remediation before public disclosure.
- Do not access, modify, or exfiltrate data that does not belong to you during testing.
- Reporters will be credited in advisory notes only with their explicit permission.
- See [Security Notes](docs/development/security_notes.md) for current engineering safeguards and [Security & Governance Finalization](docs/release/security_governance_finalization.md) for triage/escalation workflows.
