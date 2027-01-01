# Owner Contact Configuration Record

> **No Real Email Addresses Stored:** Per Phase 5.7 instructions, this repository does **not** store personal email addresses during pre-launch preparation. Both placeholders below are **NOT operational** until replaced by the owner before public release.

## Contact Placeholders

| Purpose | Placeholder String | Current Status | Where Used |
| --- | --- | --- | --- |
| **Security vulnerabilities** | `[OWNER_SECURITY_EMAIL]` | **Placeholder — NOT active** | `SECURITY.md`, `CONTRIBUTING.md`, `docs/release/github_security_setup.md` |
| **Code of Conduct concerns** | `[OWNER_CONDUCT_EMAIL]` | **Placeholder — NOT active** | `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `docs/release/github_security_setup.md` |

## Monitoring Requirement
- Both designated email accounts **must be actively monitored** by the repository owner (check spam/junk filters regularly) once placed in public files.
- **Proposed security response targets** in `SECURITY.md` (3–7 business days acknowledgment; 7–14 business days triage) are **draft commitments only** and require explicit owner confirmation before launch.

## How to Replace Placeholders Before Public Launch
1. Search the repository for `[OWNER_SECURITY_EMAIL]` and `[OWNER_CONDUCT_EMAIL]` to locate every occurrence.
2. Replace each placeholder with the owner's chosen, monitored project email address (consider role-based or dedicated alias addresses to reduce personal exposure).
3. Remove the *"Placeholder — not yet active"* warning banners in `SECURITY.md` and `CODE_OF_CONDUCT.md` **only after** testing delivery to both inboxes and confirming GitHub Private Vulnerability Reporting status.
4. Keep `LICENSE` (`Apache-2.0`) untouched when updating contact details.

## Owner Sign-Off *(Complete Manually Only After Replacing)*
- [ ] Security contact configured, tested, and actively monitored
- [ ] Security response targets in `SECURITY.md` confirmed or adjusted
- [ ] Code of Conduct contact configured, tested, and actively monitored
- [ ] GitHub Private Vulnerability Reporting enabled (see [github_security_setup.md](github_security_setup.md))
