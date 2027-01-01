# NEVERFORGET AI Documentation

Welcome to the documentation hub for **NEVERFORGET AI** — a continual-learning research platform for investigating catastrophic forgetting, sequential task evaluation, replay-memory management, and Risk-Aware Adaptive Memory Allocation (**RAAMA**).

> **Ground-Truth Policy:** All documentation in this repository reflects actual implemented code, verified test runs, and exploratory results. Planned features, `DEMO DATA` UI modules, and unresolved defects (`C1`–`C4`) are labeled explicitly.

## Quick Navigation

### Release Candidate (`0.1.0-alpha`)
- [Phase 6.6 GitHub Push & Security Report](release/phase_6_6_github_push_security_report.md) — `45bdec4` pushed, CI green, Dependabot enabled, still `PRIVATE`.
- [Phase 6.5 Owner Decisions Report](release/phase_6_5_owner_decisions_report.md) — final owner identity, source-only policy & public transition guide.
- [Phase 6.4 Public Readiness Report](release/phase_6_4_public_readiness_report.md) — CI green, privacy sanitized, exposure clean.
- [Phase 6.3 GitHub Repository Report](release/phase_6_3_github_repository_report.md) — private repo `12205120/NEVERFORGET-AI` created & pushed.
- [Phase 6.2 Git Initialization Report](release/phase_6_2_git_initialization_report.md) — `main` branch, commit `aad91b7` (`592` files, local only).
- [Phase 6.1 Git Preparation Report](release/phase_6_1_git_preparation_report.md) — Git check, ignore audit, secret scan & readiness.
- [Initial Commit File Inventory](release/initial_commit_file_inventory.md) — `589` trackable files grouped & excluded list.
- [Private GitHub Setup Guide](release/private_github_setup_guide.md) — owner manual guide (not executed).
- [Phase 5.9 Completion Report](release/phase_5_9_completion_report.md) — final release-readiness audit & 4-tier verdict.
- [Final Release Readiness](release/final_release_readiness.md) — scientific review, placeholder map & licensing guidance.
- [Owner Sign-Off Checklist](release/owner_signoff_checklist.md) — mandatory, recommended, optional & academic gates.
- [v0.1.0-alpha Release Notes](release/v0.1.0-alpha_release_notes.md) — draft pre-release notes (unreleased).
- [Known Limitations](release/known_limitations.md) — concise developer-facing limits & scope.
- [Phase 5.8 Completion Report](release/phase_5_8_completion_report.md) — live PostgreSQL 16 verification (`84 passed / 0 skipped`).
- [PostgreSQL 16 Live Verification](release/postgresql_live_verification.md) — migrations, schema parity, CRUD, API & bug fix.
- [Phase 5.6 Final Report](release/phase_5_6_final_report.md) — release finalization summary (`CONDITIONALLY READY`).
- [Owner Approval Checklist](release/owner_approval_checklist.md) — technical checks vs. owner-only decisions.
- [Audit Defect Resolution (`C1`–`C4`)](release/audit_defect_resolution.md) — fixes & passing regression test evidence.
- [License Decision Brief](release/license_decision.md) — MIT vs. Apache-2.0 evaluation (no `LICENSE` created yet).
- [Full Dependency License Inventory](release/final_dependency_license_inventory.md) — all `57` Python + `327` Frontend packages.
- [Security & Governance Finalization](release/security_governance_finalization.md) — triage, disclosure & CoC procedures.
- [PostgreSQL Verification Runbook](release/postgresql_verification.md) — unverified locally; manual/CI steps.
- [GitHub Launch Preparation](release/github_launch_preparation.md) — manual launch steps (not executed).
- [Phase 5.6 Revalidation](release/phase_5_6_revalidation.md) — revalidation of Phase 5.5 findings.
- [Release Candidate Report (5.5)](release/release_candidate_report.md) · [Verification Matrix](release/verification_matrix.md) · [Known Issues](release/known_issues.md) · [Release Checklist](release/release_checklist.md) · [Manual Launch Steps](release/manual_launch_steps.md)

### Demo, Showcase & Portfolio
- [Demo Hub](demo/README.md) — repeatable `2.6 s` CPU demo (`scripts/run_demo.py --export-csv`), walkthrough, and artifacts.
- [Application Screenshots](assets/screenshots/README.md) — real `1440×900` workspace captures with honest provenance notes.
- [Portfolio Case Study](portfolio/project_overview.md) — concise engineering and research overview.

### Architecture
- [System Overview](architecture/system_overview.md) — full-stack architecture, layers, API modules, and runtime boundaries.
- [Data Flow](architecture/data_flow.md) — dataset ingestion, experiment run lifecycle, storage, and persistence flow.
- [Research Engine](architecture/research_engine.md) — continual-learning abstractions, algorithms, evaluation matrix, and statistics.

### Research & Publication
- [Research Hub](research/README.md) — index of protocols, algorithm specs, literature review, audits, and manuscript assets.
- [RAAMA Overview](research/raama_overview.md) — research hypothesis, mechanism, empirical findings, causal risk check, and open defects (`C1`–`C4`).
- [Manuscript Draft](research/publication/manuscript.md) — working draft (verdict: **Not ready**).
- [Figure & Table Generation Guide](research/publication/figure_generation_guide.md) — reproducible Matplotlib/LaTeX pipeline.

### User Guides
- [User Guide Home](user_guide/README.md) — overview of live vs. `DEMO DATA` workspace pages.
- [Experiments Guide](user_guide/experiments.md) — creating task sequences, configuring experiments, launching & monitoring runs.
- [Datasets Guide](user_guide/datasets.md) — uploading, validating, versioning, and previewing datasets.
- [Results & Reports Guide](user_guide/results.md) — interpreting metrics, Live Benchmark Lab, Validation Suite, Publication Audit, and exports.

### Development & Engineering
- [Quick Start](development/quick_start.md) — Windows PowerShell & Linux/macOS setup from scratch.
- [Troubleshooting](development/troubleshooting.md) — common setup, PyTorch, Alembic, CORS, and lint issues.
- [Repository Structure](development/repository_structure.md) — directory layout and module responsibilities.
- [Environment Configuration](development/environment_configuration.md) — `.env` variables and safe defaults.
- [Testing Guide](development/testing_guide.md) — frontend and backend test commands and coverage scope.
- [Development Standards](development/development_standards.md) — code quality, conventions, and formatting config.
- [Research Contribution Guidelines](development/research_contribution_guidelines.md) — requirements for new algorithms, adapters, metrics, and benchmarks.
- [GitHub Repository Setup](development/github_repository_setup.md) — owner checklist for branch protection, CI, and security settings.
- [Third-Party Licenses](development/third_party_licenses.md) — licensing audit and candidate license comparison.
- [Security Notes](development/security_notes.md) — safe local execution, `weights_only=True`, and secret hygiene.

## Root-Level Project Documents
- [README.md](../README.md) — project overview, tech stack, verified results, and roadmap.
- [CONTRIBUTING.md](../CONTRIBUTING.md) — contribution workflow, setup, and standards.
- [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) — Contributor Covenant v2.1 community standards.
- [SECURITY.md](../SECURITY.md) — responsible disclosure guidance and current reporting limitations.
- [CHANGELOG.md](../CHANGELOG.md) — release-candidate summary for `0.1.0-alpha` (unreleased).
- [Research Integrity Policy](research/research_integrity_policy.md) — scientific honesty and provenance standards.
- [PROJECT_SPEC.md](../PROJECT_SPEC.md) — original product specification.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md) — Midnight Research Lab visual tokens and component guidelines.
- [ARCHITECTURE.md](../ARCHITECTURE.md) — cumulative architectural notes across modules and phases.
- [DEVELOPMENT_LOG.md](../DEVELOPMENT_LOG.md) — chronological phase-by-phase engineering log.
