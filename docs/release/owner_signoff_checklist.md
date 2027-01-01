# Owner Sign-Off Checklist (`v0.1.0-alpha`)

Separated strictly into mandatory public-release gates, recommended polish, optional future improvements, and separate academic publication requirements.

## 1. Mandatory Before Public Open-Source Release
- [x] Official unmodified **Apache-2.0** `LICENSE` applied (`sha256: cfc7749b...`).
- [x] Live **PostgreSQL 16** verification passed (`0005_sequential_tasks (head)`, `0` drift, `dataset_delete_guard_409` fixed).
- [x] Core audit defects `C1`–`C4` fixed in code (`7/7` regression tests passing).
- [x] Security code scan clean (`0` secrets / unsafe patterns across `394` code/config files).
- [ ] Replace **`[OWNER_SECURITY_EMAIL]`** with a real, actively monitored security email (`SECURITY.md`, `CONTRIBUTING.md`, `docs/release/*`) and confirm proposed response targets.
- [ ] Replace **`[OWNER_CONDUCT_EMAIL]`** with a real, actively monitored Code of Conduct email (`CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `docs/release/*`).
- [ ] Decide legal copyright-holder attribution name/year (see [license_application_record.md](license_application_record.md)).
- [ ] Confirm source-only distribution model (vs. binary/container redistribution) regarding `psycopg`/`psycopg-binary` (`LGPL-3.0-only`).
- [ ] Initialize Git in a **private** repository first, review staged files (verify `backend/.env` excluded!), confirm `.github/workflows/ci.yml` passes on Ubuntu runners, and enable GitHub Private Vulnerability Reporting, Secret Scanning, Push Protection, and Dependabot.
- [ ] Explicitly authorize creating annotated pre-release tag **`v0.1.0-alpha`** and switching visibility to **public**.

## 2. Recommended Before Public Release
- [ ] Review and optionally scrub Windows local path strings (`C:\Users\...` / `c:\Dell\...`) from the `23` older Phase 3–4 research docs.
- [ ] Add a `postgres:16` service container job to `.github/workflows/ci.yml` so live PostgreSQL checks run automatically on PRs.
- [ ] Inspect/remove the stray sibling directory `<PARENT_DIR>/NeverForget%20Ai` outside this workspace if unused.
- [ ] Add `"license": "Apache-2.0"` to `package.json` and `license = "Apache-2.0"` to `backend/pyproject.toml` if preparing package releases.
- [ ] Review `fig1_cl_evaluation_overview.png` minor arc-to-caption proximity if featuring publication figures on the homepage.

## 3. Optional Future Engineering Improvements
- [ ] Implement `DELETE /api/v1/tasks/{id}` (currently returns `405 Method Not Allowed`).
- [ ] Code-split the Vite production bundle (`dist/assets/index-*.js`, currently `1.72 MB` / `477 kB` gzip).
- [ ] Replace deprecated Starlette `TestClient` / `httpx` usage to eliminate the `StarletteDeprecationWarning`.
- [ ] Install and enforce `ruff` and `mypy` locally and remove `continue-on-error: true` in CI.
- [ ] Wire live backend runtime metrics into **Memory Lab** and **Knowledge Graph**.
- [ ] Record an actual 2–4 minute product demo video (shot list ready in `docs/demo/demo_walkthrough.md`).

## 4. Academic Publication Requirements *(Separate from Alpha Software Release)*
- [ ] Re-run Phase 3.9 ablations & budget sweeps after the Phase 5.6 `C1`–`C4` fixes (do **not** silently overwrite archived JSON reports).
- [ ] Redesign RAAMA eviction policy to avoid `4.4%–13.3%` capacity loss from irreversible shrink eviction.
- [ ] Add real-world continual-learning benchmark loaders (vision/NLP/Parquet, longer horizons $T \ge 5$) and strong replay baselines (DER++, MIR, CBRS).
- [ ] Run adequately powered multi-seed confirmatory experiments (with optional GPU support) and complete pending figures `fig3` and `fig9`.
- [ ] Perform final external citation/novelty review before submitting any manuscript.
