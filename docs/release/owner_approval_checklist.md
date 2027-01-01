# Owner Approval Checklist (`0.1.0-alpha`)

This checklist separates **technical verification completed by engineering** from **decisions only the repository owner can authorize**. No public action has been executed.

## A. Technical Verification Completed Locally
- [x] `C1`–`C4` audit defects fixed in code with `7/7` new regression tests passing (`backend/tests/test_phase56_audit_fixes.py`).
- [x] Existing backend/research test suites passing (`76` passed, `1` skipped for absent local PostgreSQL).
- [x] Full direct + transitive dependency license inventory completed (`57` Python + `327` Frontend packages; `0` GPL-only / AGPL / unknown).
- [x] Security code scan clean (`0` secrets, tokens, `pickle`, `weights_only=False`, `shell=True`, wildcard CORS).
- [x] `Live Benchmark Lab` `/benchmarks/jobs` route-ordering bug fixed (`200 []`, Phase 5.5).
- [x] Frontend `typecheck`, `lint`, `test:api` (`15/15`), and `build` passed (Phase 5.5; zero frontend edits in Phase 5.6).
- [x] `93` internal Markdown links verified (`0` broken, Phase 5.5).

## B. Decisions & Actions Requiring Explicit Owner Approval

### Licensing & Ownership
- [x] **License selection:** **Apache License 2.0** approved and applied locally (`LICENSE`, canonical SHA-256 verified; see [license_application_record.md](license_application_record.md)).
- [x] **Copyright holder & year:** Applied locally as `Copyright 2026-2027 Rameez Shaik` in `LICENSE` Appendix (official Apache-2.0 terms intact).
- [x] **Dependency compliance sign-off (`v0.1.0-alpha`):** Owner confirmed **`SOURCE-ONLY`** distribution (no bundled `psycopg`/`psycopg-binary`, installers, or containers; users install via `pip`/`npm`; separate review required before any future binary redistribution).

### Security & Community Contacts
- [x] **Security reporting channel (email):** Applied locally as `shaikrameezshaik02@gmail.com` in `SECURITY.md` / `CONTRIBUTING.md` (response targets & GitHub PVR still pending; [owner_contact_configuration.md](owner_contact_configuration.md), [github_security_setup.md](github_security_setup.md)).
- [x] **Code of Conduct contact (email):** Applied locally as `shaikrameezshaik02@gmail.com` in `CODE_OF_CONDUCT.md` / `CONTRIBUTING.md`.
- [ ] **Local path review:** Decide whether to scrub local Windows paths (`C:\Users\...` / `c:\Dell\...`) from the `23` historical Phase 3–4 docs before making the repo public.

### Infrastructure & Quality Sign-Off
- [x] **PostgreSQL 16 live verification:** Completed on `neverforget_ai_release_test` (`0005_sequential_tasks (head)`, `0` metadata drift, `84 passed / 0 skipped`, `dataset_delete_guard_409` fixed; see [postgresql_live_verification.md](postgresql_live_verification.md)).
- [ ] **Stray sibling directory:** Inspect/remove `<PARENT_DIR>/NeverForget%20Ai` outside the workspace if unused.

### GitHub Publication Authorization
- [ ] **Repository visibility:** Confirm **private first** (recommended) vs. **public**.
- [ ] **Release version & tag:** Approve **`v0.1.0-alpha`** *(pre-release)* wording accurately stating experimental / `Not ready` academic status.
- [ ] **Publication authorization:** Explicitly authorize `git init`, commit, remote push, and release creation (follow [github_launch_preparation.md](github_launch_preparation.md)).
