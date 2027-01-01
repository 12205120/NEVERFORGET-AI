# Initial Commit File Inventory (`v0.1.0-alpha` Prep)

> **Preparation Only:** No files have been staged (`git add` has NOT been run). Counts reflect the exact workspace tree on **2027-01-01** (`589` trackable files before adding the 3 Phase 6.1 docs; `5.92 MiB` total; zero files `> 500 KB`).

## Summary by Category

| Group | Category | File Count | Track? |
| --- | --- | ---: | :---: |
| **A** | Core Application (Frontend, Backend, Migrations, Tests, Config Templates) | 334 | **Must track** |
| **B** | Research Engine, Algorithms, Scripts, Examples & Research Docs | 175 | **Must track** |
| **C** | Project, Architecture, Demo, Portfolio & Release Docs | 54 | **Must track** |
| **D** | Community, Governance, Licensing & GitHub Templates | 14 | **Must track** |
| **E** | Vector SVGs & Real `1440×900` Screenshots (`docs/assets/`) | 12 | **Must track** |
| **—** | Ignored Runtime/Build/Env Files (`backend/.env`, `node_modules/`, `backend/.venv/`, `dist/`, caches) | Excluded | **Must ignore** |

---

## Files Explicitly Excluded (Must NOT Be Committed)
- `backend/.env` — contains local PostgreSQL credentials (covered by `.gitignore` & `backend/.gitignore`).
- `backend/.venv/` — local Python virtual environment.
- `node_modules/` — npm dependencies.
- `dist/` — Vite production build output (`88` generated files incl. `1.72 MB` JS bundle).
- `__pycache__/`, `*.py[cod]`, `.pytest_cache/` — Python bytecode & test caches.
- `backend/storage/`, `storage/`, `*.db`, `*.sqlite*`, `*.pt`, `*.pth`, `*.ckpt`, `*.log`, `*.tmp` — local datasets, databases, model checkpoints, and logs.

## Owner Review Flag — Local Windows Paths (`30` Files)
The files below reference local Windows path strings (`C:\Users\...` or `c:\Dell\...`) inside documentation/audit/provenance records (zero credentials or tokens found). Safe for a **private** repo; optionally scrub before switching to **public**:

- `DEVELOPMENT_LOG.md`
- `docs/development/security_notes.md`
- `docs/release/known_issues.md`
- `docs/release/known_limitations.md`
- `docs/release/manual_launch_steps.md`
- `docs/release/owner_approval_checklist.md`
- `docs/release/owner_signoff_checklist.md`
- `docs/release/phase_5_8_completion_report.md`
- `docs/release/verification_matrix.md`
- `docs/research/algorithms/learning_without_forgetting.md`
- `docs/research/algorithms/risk_aware_adaptive_memory.md`
- `docs/research/evaluation_framework.md`
- `docs/research/fair_comparison_protocol.md`
- `docs/research/publication/algorithm_audit.md`
- `docs/research/publication/experimental_evidence_audit.md`
- `docs/research/publication/figure_data_provenance.md`
- `docs/research/publication/figure_generation_guide.md`
- `docs/research/publication/final_experiment_validation.md`
- `docs/research/publication/final_research_action_plan.md`
- `docs/research/publication/manuscript.md`
- `docs/research/publication/manuscript_review.md`
- `docs/research/publication/related_methods_comparison.md`
- `docs/research/publication/related_work_review.md`
- `docs/research/publication/repository_audit.md`
- `docs/research/publication/reproducibility_audit.md`
- `docs/research/publication/reproducibility_package_checklist.md`
- `docs/research/publication/research_action_plan.md`
- `docs/research/publication/research_positioning.md`
- `docs/research/validation/final_validation_report.md`
- `docs/research/validation/research_questions.md`

## Group D — Community, Governance & Licensing (14 files)

- `.editorconfig`
- `.gitattributes`
- `.github/ISSUE_TEMPLATE/bug_report.yml`
- `.github/ISSUE_TEMPLATE/documentation.yml`
- `.github/ISSUE_TEMPLATE/feature_request.yml`
- `.github/ISSUE_TEMPLATE/research_methodology.yml`
- `.github/pull_request_template.md`
- `.github/workflows/ci.yml`
- `.gitignore`
- `backend/.gitignore`
- `CODE_OF_CONDUCT.md`
- `CONTRIBUTING.md`
- `LICENSE`
- `SECURITY.md`

## Group E — Visual Assets & Screenshots (12 files)

- `docs/assets/banner.svg`
- `docs/assets/raama_workflow.svg`
- `docs/assets/screenshots/01_dashboard.png`
- `docs/assets/screenshots/02_datasets.png`
- `docs/assets/screenshots/03_task_sequences.png`
- `docs/assets/screenshots/04_experiments.png`
- `docs/assets/screenshots/05_models.png`
- `docs/assets/screenshots/06_memory_lab.png`
- `docs/assets/screenshots/07_analytics_publication_audit.png`
- `docs/assets/screenshots/08_reports.png`
- `docs/assets/screenshots/README.md`
- `docs/assets/system_architecture.svg`

## Group C — Project, Architecture, Demo & Release Docs (54 files)

- `ARCHITECTURE.md`
- `backend/README.md`
- `CHANGELOG.md`
- `DESIGN_SYSTEM.md`
- `DEVELOPMENT_LOG.md`
- `docs/architecture/data_flow.md`
- `docs/architecture/research_engine.md`
- `docs/architecture/system_overview.md`
- `docs/demo/demo_configuration.md`
- `docs/demo/demo_reproduction.md`
- `docs/demo/demo_walkthrough.md`
- `docs/demo/README.md`
- `docs/development/development_standards.md`
- `docs/development/environment_configuration.md`
- `docs/development/github_repository_setup.md`
- `docs/development/quick_start.md`
- `docs/development/repository_structure.md`
- `docs/development/research_contribution_guidelines.md`
- `docs/development/security_notes.md`
- `docs/development/testing_guide.md`
- `docs/development/third_party_licenses.md`
- `docs/development/troubleshooting.md`
- `docs/portfolio/project_overview.md`
- `docs/README.md`
- `docs/release/audit_defect_resolution.md`
- `docs/release/final_dependency_license_inventory.md`
- `docs/release/final_release_readiness.md`
- `docs/release/github_launch_preparation.md`
- `docs/release/github_security_setup.md`
- `docs/release/known_issues.md`
- `docs/release/known_limitations.md`
- `docs/release/license_application_record.md`
- `docs/release/license_decision.md`
- `docs/release/manual_launch_steps.md`
- `docs/release/owner_approval_checklist.md`
- `docs/release/owner_contact_configuration.md`
- `docs/release/owner_signoff_checklist.md`
- `docs/release/phase_5_6_final_report.md`
- `docs/release/phase_5_6_revalidation.md`
- `docs/release/phase_5_8_completion_report.md`
- `docs/release/phase_5_9_completion_report.md`
- `docs/release/postgresql_live_verification.md`
- `docs/release/postgresql_verification.md`
- `docs/release/release_candidate_report.md`
- `docs/release/release_checklist.md`
- `docs/release/security_governance_finalization.md`
- `docs/release/v0.1.0-alpha_release_notes.md`
- `docs/release/verification_matrix.md`
- `docs/user_guide/datasets.md`
- `docs/user_guide/experiments.md`
- `docs/user_guide/README.md`
- `docs/user_guide/results.md`
- `PROJECT_SPEC.md`
- `README.md`

## Group A — Core Application (334 files)

- **`(root)`** (9 files): `.env.example`, `eslint.config.js`, `index.html`, `package-lock.json`, `package.json`, `tsconfig.app.json`, *(+3 more)*
- **`backend/.env.example`** (1 files): `backend/.env.example`
- **`backend/alembic.ini`** (1 files): `backend/alembic.ini`
- **`backend/alembic/env.py`** (1 files): `backend/alembic/env.py`
- **`backend/alembic/script.py.mako`** (1 files): `backend/alembic/script.py.mako`
- **`backend/alembic/versions`** (5 files): `backend/alembic/versions/0001_initial_research_entities.py`, `backend/alembic/versions/0002_dataset_registry.py`, `backend/alembic/versions/0003_experiment_runs.py`, `backend/alembic/versions/0004_research_evaluations.py`, `backend/alembic/versions/0005_sequential_tasks.py`
- **`backend/app/__init__.py`** (1 files): `backend/app/__init__.py`
- **`backend/app/api`** (15 files): `backend/app/api/__init__.py`, `backend/app/api/router.py`, `backend/app/api/routes/__init__.py`, `backend/app/api/routes/datasets.py`, `backend/app/api/routes/evaluation.py`, `backend/app/api/routes/experiments.py`, *(+9 more)*
- **`backend/app/core`** (3 files): `backend/app/core/__init__.py`, `backend/app/core/config.py`, `backend/app/core/logging.py`
- **`backend/app/db`** (3 files): `backend/app/db/__init__.py`, `backend/app/db/base.py`, `backend/app/db/session.py`
- **`backend/app/main.py`** (1 files): `backend/app/main.py`
- **`backend/app/ml`** (10 files): `backend/app/ml/__init__.py`, `backend/app/ml/base_model.py`, `backend/app/ml/base_trainer.py`, `backend/app/ml/checkpoint_manager.py`, `backend/app/ml/dataset_loader.py`, `backend/app/ml/device_manager.py`, *(+4 more)*
- **`backend/app/models`** (9 files): `backend/app/models/__init__.py`, `backend/app/models/dataset.py`, `backend/app/models/experiment.py`, `backend/app/models/experiment_run.py`, `backend/app/models/model_configuration.py`, `backend/app/models/research_evaluation.py`, *(+3 more)*
- **`backend/app/repositories`** (7 files): `backend/app/repositories/__init__.py`, `backend/app/repositories/dataset_repository.py`, `backend/app/repositories/experiment_repository.py`, `backend/app/repositories/experiment_run_repository.py`, `backend/app/repositories/model_configuration_repository.py`, `backend/app/repositories/research_record_repository.py`, *(+1 more)*
- **`backend/app/schemas`** (11 files): `backend/app/schemas/__init__.py`, `backend/app/schemas/common.py`, `backend/app/schemas/dataset.py`, `backend/app/schemas/experiment.py`, `backend/app/schemas/experiment_run.py`, `backend/app/schemas/health.py`, *(+5 more)*
- **`backend/app/services`** (10 files): `backend/app/services/__init__.py`, `backend/app/services/dataset_preview.py`, `backend/app/services/dataset_storage.py`, `backend/app/services/dataset_validation.py`, `backend/app/services/execution_adapter.py`, `backend/app/services/execution_manager.py`, *(+4 more)*
- **`backend/pyproject.toml`** (1 files): `backend/pyproject.toml`
- **`backend/pytest.ini`** (1 files): `backend/pytest.ini`
- **`backend/requirements-ml.txt`** (1 files): `backend/requirements-ml.txt`
- **`backend/requirements.txt`** (1 files): `backend/requirements.txt`
- **`backend/tests/conftest.py`** (1 files): `backend/tests/conftest.py`
- **`backend/tests/test_database_and_crud.py`** (1 files): `backend/tests/test_database_and_crud.py`
- **`backend/tests/test_datasets.py`** (1 files): `backend/tests/test_datasets.py`
- **`backend/tests/test_ewc.py`** (1 files): `backend/tests/test_ewc.py`
- **`backend/tests/test_experience_replay.py`** (1 files): `backend/tests/test_experience_replay.py`
- **`backend/tests/test_health.py`** (1 files): `backend/tests/test_health.py`
- **`backend/tests/test_lwf.py`** (1 files): `backend/tests/test_lwf.py`
- **`backend/tests/test_naive_finetuning.py`** (1 files): `backend/tests/test_naive_finetuning.py`
- **`backend/tests/test_orchestration.py`** (1 files): `backend/tests/test_orchestration.py`
- **`backend/tests/test_phase56_audit_fixes.py`** (1 files): `backend/tests/test_phase56_audit_fixes.py`
- **`backend/tests/test_pytorch_runtime.py`** (1 files): `backend/tests/test_pytorch_runtime.py`
- **`backend/tests/test_raama.py`** (1 files): `backend/tests/test_raama.py`
- **`backend/tests/test_sequential_tasks.py`** (1 files): `backend/tests/test_sequential_tasks.py`
- **`backend/tests/test_system.py`** (1 files): `backend/tests/test_system.py`
- **`backend/tests/test_unified_evaluation.py`** (1 files): `backend/tests/test_unified_evaluation.py`
- **`backend/tests/test_validation_suite.py`** (1 files): `backend/tests/test_validation_suite.py`
- **`public/favicon.svg`** (1 files): `public/favicon.svg`
- **`src/api/__tests__`** (1 files): `src/api/__tests__/apiIntegration.test.ts`
- **`src/api/client.ts`** (1 files): `src/api/client.ts`
- **`src/api/datasets.ts`** (1 files): `src/api/datasets.ts`
- **`src/api/evaluation.ts`** (1 files): `src/api/evaluation.ts`
- **`src/api/experiments.ts`** (1 files): `src/api/experiments.ts`
- **`src/api/index.ts`** (1 files): `src/api/index.ts`
- **`src/api/mappers.ts`** (1 files): `src/api/mappers.ts`
- **`src/api/modelConfigurations.ts`** (1 files): `src/api/modelConfigurations.ts`
- **`src/api/researchEngine.ts`** (1 files): `src/api/researchEngine.ts`
- **`src/api/researchRecords.ts`** (1 files): `src/api/researchRecords.ts`
- **`src/api/runs.ts`** (1 files): `src/api/runs.ts`
- **`src/api/sequentialTasks.ts`** (1 files): `src/api/sequentialTasks.ts`
- **`src/api/system.ts`** (1 files): `src/api/system.ts`
- **`src/api/taskSequences.ts`** (1 files): `src/api/taskSequences.ts`
- **`src/api/types.ts`** (1 files): `src/api/types.ts`
- **`src/app/App.tsx`** (1 files): `src/app/App.tsx`
- **`src/app/AppShell.tsx`** (1 files): `src/app/AppShell.tsx`
- **`src/components/analytics`** (15 files): `src/components/analytics/AnalyticsEmptyState.tsx`, `src/components/analytics/AnalyticsMetricCard.tsx`, `src/components/analytics/DataProvenanceBadge.tsx`, `src/components/analytics/ExperimentComparisonSelector.tsx`, `src/components/analytics/ExperimentComparisonTable.tsx`, `src/components/analytics/ForgettingProgressionChart.tsx`, *(+9 more)*
- **`src/components/charts`** (6 files): `src/components/charts/ChartContainer.tsx`, `src/components/charts/ForgettingTrendChart.tsx`, `src/components/charts/index.ts`, `src/components/charts/RetentionLineChart.tsx`, `src/components/charts/ScientificTooltip.tsx`, `src/components/charts/StrategyComparisonPanel.tsx`
- **`src/components/dashboard`** (3 files): `src/components/dashboard/index.ts`, `src/components/dashboard/MemoryIntelligencePanel.tsx`, `src/components/dashboard/RecentExperimentsTable.tsx`
- **`src/components/experiments`** (14 files): `src/components/experiments/ExperimentConfigurationSummary.tsx`, `src/components/experiments/ExperimentDetailSection.tsx`, `src/components/experiments/ExperimentFilters.tsx`, `src/components/experiments/ExperimentForm.tsx`, `src/components/experiments/ExperimentRunsPanel.tsx`, `src/components/experiments/ExperimentStatusBadge.tsx`, *(+8 more)*
- **`src/components/graph`** (16 files): `src/components/graph/AddNodeForm.tsx`, `src/components/graph/AddRelationshipForm.tsx`, `src/components/graph/GraphConfirmationDialog.tsx`, `src/components/graph/GraphEdge.tsx`, `src/components/graph/GraphEmptyState.tsx`, `src/components/graph/GraphFilters.tsx`, *(+10 more)*
- **`src/components/layout`** (4 files): `src/components/layout/index.ts`, `src/components/layout/PageContainer.tsx`, `src/components/layout/PageHeader.tsx`, `src/components/layout/SectionHeader.tsx`
- **`src/components/memory`** (15 files): `src/components/memory/AdaptiveAllocationWorkflow.tsx`, `src/components/memory/AllocationPreview.tsx`, `src/components/memory/index.ts`, `src/components/memory/KnowledgeVulnerabilityTable.tsx`, `src/components/memory/MemoryCapacityVisualization.tsx`, `src/components/memory/MemoryCompositionChart.tsx`, *(+9 more)*
- **`src/components/models`** (13 files): `src/components/models/AddModelForm.tsx`, `src/components/models/ArchitectureOverview.tsx`, `src/components/models/ContinualLearningSuitability.tsx`, `src/components/models/index.ts`, `src/components/models/ModelCard.tsx`, `src/components/models/ModelComparisonTable.tsx`, *(+7 more)*
- **`src/components/navigation`** (5 files): `src/components/navigation/index.ts`, `src/components/navigation/NavItem.tsx`, `src/components/navigation/SearchModal.tsx`, `src/components/navigation/Sidebar.tsx`, `src/components/navigation/Topbar.tsx`
- **`src/components/reports`** (5 files): `src/components/reports/index.ts`, `src/components/reports/ReportManagementTable.tsx`, `src/components/reports/ReportSectionEditor.tsx`, `src/components/reports/ResearchReportBuilder.tsx`, `src/components/reports/ResearchReportPreview.tsx`
- **`src/components/sequences`** (13 files): `src/components/sequences/ClassDistributionVisualization.tsx`, `src/components/sequences/DatasetSelector.tsx`, `src/components/sequences/index.ts`, `src/components/sequences/SequenceBuilder.tsx`, `src/components/sequences/SequenceDetailSection.tsx`, `src/components/sequences/SequenceSummaryCard.tsx`, *(+7 more)*
- **`src/components/settings`** (14 files): `src/components/settings/DataManagementPanel.tsx`, `src/components/settings/ExportConfigurationButton.tsx`, `src/components/settings/index.ts`, `src/components/settings/IntegrationCard.tsx`, `src/components/settings/IntegrationStatusBadge.tsx`, `src/components/settings/PreferenceSelect.tsx`, *(+8 more)*
- **`src/components/ui`** (21 files): `src/components/ui/BackendSyncBanner.tsx`, `src/components/ui/Badge.tsx`, `src/components/ui/BrandLogo.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Card.tsx`, `src/components/ui/ConfirmationDialog.tsx`, *(+15 more)*
- **`src/components/visualization`** (2 files): `src/components/visualization/index.ts`, `src/components/visualization/VisualizationContainer.tsx`
- **`src/context/ExperimentsContext.tsx`** (1 files): `src/context/ExperimentsContext.tsx`
- **`src/context/KnowledgeGraphContext.tsx`** (1 files): `src/context/KnowledgeGraphContext.tsx`
- **`src/context/MemoryLabContext.tsx`** (1 files): `src/context/MemoryLabContext.tsx`
- **`src/context/ModelsContext.tsx`** (1 files): `src/context/ModelsContext.tsx`
- **`src/context/ReportsContext.tsx`** (1 files): `src/context/ReportsContext.tsx`
- **`src/context/SettingsContext.tsx`** (1 files): `src/context/SettingsContext.tsx`
- **`src/context/TaskSequencesContext.tsx`** (1 files): `src/context/TaskSequencesContext.tsx`
- **`src/data/analyticsData.ts`** (1 files): `src/data/analyticsData.ts`
- **`src/data/demoDashboardData.ts`** (1 files): `src/data/demoDashboardData.ts`
- **`src/data/experimentsData.ts`** (1 files): `src/data/experimentsData.ts`
- **`src/data/knowledgeGraphData.ts`** (1 files): `src/data/knowledgeGraphData.ts`
- **`src/data/memoryLabData.ts`** (1 files): `src/data/memoryLabData.ts`
- **`src/data/modelsData.ts`** (1 files): `src/data/modelsData.ts`
- **`src/data/settingsData.ts`** (1 files): `src/data/settingsData.ts`
- **`src/data/taskSequencesData.ts`** (1 files): `src/data/taskSequencesData.ts`
- **`src/design-system/index.ts`** (1 files): `src/design-system/index.ts`
- **`src/design-system/tokens.ts`** (1 files): `src/design-system/tokens.ts`
- **`src/hooks/index.ts`** (1 files): `src/hooks/index.ts`
- **`src/hooks/useKeyboardShortcut.ts`** (1 files): `src/hooks/useKeyboardShortcut.ts`
- **`src/hooks/useLocalStorage.ts`** (1 files): `src/hooks/useLocalStorage.ts`
- **`src/hooks/useMediaQuery.ts`** (1 files): `src/hooks/useMediaQuery.ts`
- **`src/hooks/useReducedMotion.ts`** (1 files): `src/hooks/useReducedMotion.ts`
- **`src/lib/cn.ts`** (1 files): `src/lib/cn.ts`
- **`src/lib/continualMetrics.ts`** (1 files): `src/lib/continualMetrics.ts`
- **`src/lib/index.ts`** (1 files): `src/lib/index.ts`
- **`src/lib/navigation.ts`** (1 files): `src/lib/navigation.ts`
- **`src/lib/reportExport.ts`** (1 files): `src/lib/reportExport.ts`
- **`src/lib/sequenceValidation.ts`** (1 files): `src/lib/sequenceValidation.ts`
- **`src/lib/settingsExport.ts`** (1 files): `src/lib/settingsExport.ts`
- **`src/main.tsx`** (1 files): `src/main.tsx`
- **`src/pages/AddModelPage.tsx`** (1 files): `src/pages/AddModelPage.tsx`
- **`src/pages/AnalyticsPage.tsx`** (1 files): `src/pages/AnalyticsPage.tsx`
- **`src/pages/DatasetsPage.tsx`** (1 files): `src/pages/DatasetsPage.tsx`
- **`src/pages/DesignSystemSection.tsx`** (1 files): `src/pages/DesignSystemSection.tsx`
- **`src/pages/ExperimentDetailPage.tsx`** (1 files): `src/pages/ExperimentDetailPage.tsx`
- **`src/pages/ExperimentsPage.tsx`** (1 files): `src/pages/ExperimentsPage.tsx`
- **`src/pages/KnowledgeGraphPage.tsx`** (1 files): `src/pages/KnowledgeGraphPage.tsx`
- **`src/pages/MemoryLabPage.tsx`** (1 files): `src/pages/MemoryLabPage.tsx`
- **`src/pages/ModelComparisonPage.tsx`** (1 files): `src/pages/ModelComparisonPage.tsx`
- **`src/pages/ModelDetailPage.tsx`** (1 files): `src/pages/ModelDetailPage.tsx`
- **`src/pages/ModelsPage.tsx`** (1 files): `src/pages/ModelsPage.tsx`
- **`src/pages/NewExperimentPage.tsx`** (1 files): `src/pages/NewExperimentPage.tsx`
- **`src/pages/OverviewPage.tsx`** (1 files): `src/pages/OverviewPage.tsx`
- **`src/pages/ReportsPage.tsx`** (1 files): `src/pages/ReportsPage.tsx`
- **`src/pages/SettingsPage.tsx`** (1 files): `src/pages/SettingsPage.tsx`
- **`src/pages/TaskSequenceBuilderPage.tsx`** (1 files): `src/pages/TaskSequenceBuilderPage.tsx`
- **`src/pages/TaskSequenceDetailPage.tsx`** (1 files): `src/pages/TaskSequenceDetailPage.tsx`
- **`src/pages/TaskSequencesPage.tsx`** (1 files): `src/pages/TaskSequencesPage.tsx`
- **`src/styles/global.css`** (1 files): `src/styles/global.css`
- **`src/styles/tokens.css`** (1 files): `src/styles/tokens.css`
- **`src/types/analytics.ts`** (1 files): `src/types/analytics.ts`
- **`src/types/dashboard.ts`** (1 files): `src/types/dashboard.ts`
- **`src/types/experiment.ts`** (1 files): `src/types/experiment.ts`
- **`src/types/index.ts`** (1 files): `src/types/index.ts`
- **`src/types/knowledgeGraph.ts`** (1 files): `src/types/knowledgeGraph.ts`
- **`src/types/memory.ts`** (1 files): `src/types/memory.ts`
- **`src/types/model.ts`** (1 files): `src/types/model.ts`
- **`src/types/navigation.ts`** (1 files): `src/types/navigation.ts`
- **`src/types/settings.ts`** (1 files): `src/types/settings.ts`
- **`src/types/taskSequence.ts`** (1 files): `src/types/taskSequence.ts`
- **`src/types/ui.ts`** (1 files): `src/types/ui.ts`
- **`src/vite-env.d.ts`** (1 files): `src/vite-env.d.ts`

## Group B — Research Engine, Scripts, Examples & Research Docs (175 files)

- **`backend/app/research`** (54 files): `backend/app/research/__init__.py`, `backend/app/research/algorithms/__init__.py`, `backend/app/research/algorithms/ewc.py`, `backend/app/research/algorithms/experience_replay.py`, `backend/app/research/algorithms/interface.py`, `backend/app/research/algorithms/lwf.py`, *(+48 more)*
- **`docs/research/README.md`** (1 files): `docs/research/README.md`
- **`docs/research/algorithms`** (5 files): `docs/research/algorithms/ewc.md`, `docs/research/algorithms/experience_replay.md`, `docs/research/algorithms/learning_without_forgetting.md`, `docs/research/algorithms/naive_finetuning.md`, `docs/research/algorithms/risk_aware_adaptive_memory.md`
- **`docs/research/benchmark_protocol.md`** (1 files): `docs/research/benchmark_protocol.md`
- **`docs/research/continual_learning_architecture.md`** (1 files): `docs/research/continual_learning_architecture.md`
- **`docs/research/continual_learning_metrics.md`** (1 files): `docs/research/continual_learning_metrics.md`
- **`docs/research/dataset_adapters.md`** (1 files): `docs/research/dataset_adapters.md`
- **`docs/research/evaluation_framework.md`** (1 files): `docs/research/evaluation_framework.md`
- **`docs/research/experiments`** (6 files): `docs/research/experiments/adaptive_memory_ablations.md`, `docs/research/experiments/adaptive_memory_validation.md`, `docs/research/experiments/ewc_validation.md`, `docs/research/experiments/experience_replay_validation.md`, `docs/research/experiments/lwf_validation.md`, `docs/research/experiments/naive_finetuning_validation.md`
- **`docs/research/fair_comparison_protocol.md`** (1 files): `docs/research/fair_comparison_protocol.md`
- **`docs/research/literature`** (1 files): `docs/research/literature/adaptive_memory_allocation_review.md`
- **`docs/research/metrics_definitions.md`** (1 files): `docs/research/metrics_definitions.md`
- **`docs/research/publication`** (83 files): `docs/research/publication/abstract.md`, `docs/research/publication/algorithm_audit.md`, `docs/research/publication/contribution_statement.md`, `docs/research/publication/evidence_requirements.md`, `docs/research/publication/experimental_evidence_audit.md`, `docs/research/publication/figure_and_table_plan.md`, *(+77 more)*
- **`docs/research/raama_overview.md`** (1 files): `docs/research/raama_overview.md`
- **`docs/research/research_integrity_policy.md`** (1 files): `docs/research/research_integrity_policy.md`
- **`docs/research/sequential_tasks.md`** (1 files): `docs/research/sequential_tasks.md`
- **`docs/research/statistical_analysis.md`** (1 files): `docs/research/statistical_analysis.md`
- **`docs/research/task_sequence_protocol.md`** (1 files): `docs/research/task_sequence_protocol.md`
- **`docs/research/validation`** (6 files): `docs/research/validation/ablation_studies.md`, `docs/research/validation/experimental_design.md`, `docs/research/validation/failure_analysis.md`, `docs/research/validation/final_validation_report.md`, `docs/research/validation/research_questions.md`, `docs/research/validation/robustness_analysis.md`
- **`examples/demo_run/datasets`** (3 files): `examples/demo_run/datasets/demo_het_t0.csv`, `examples/demo_run/datasets/demo_het_t1.csv`, `examples/demo_run/datasets/demo_het_t2.csv`
- **`examples/demo_run/demo_config.json`** (1 files): `examples/demo_run/demo_config.json`
- **`examples/demo_run/demo_report.md`** (1 files): `examples/demo_run/demo_report.md`
- **`examples/demo_run/demo_results.json`** (1 files): `examples/demo_run/demo_results.json`
- **`scripts/run_demo.py`** (1 files): `scripts/run_demo.py`
