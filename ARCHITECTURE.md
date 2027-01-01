# ARCHITECTURE.md — NEVERFORGET AI

## Stack

- **Runtime & Build:** React 19, TypeScript 5.8 (`strict: true`), Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) bound to CSS custom properties
- **Icons:** Lucide React
- **Routing:** React Router v7 (`BrowserRouter`)
- **Charts:** Recharts (using centralized tokens from `src/design-system/tokens.ts`)
- **Fonts:** `@fontsource/inter` and `@fontsource/jetbrains-mono` (self-hosted for deterministic offline rendering)

## Directory Structure

```text
src/
  app/
    App.tsx               # Router + global providers (ToastProvider)
    AppShell.tsx          # Persistent sidebar + topbar + command search + Outlet
  components/
    layout/               # PageContainer, PageHeader, SectionHeader
    navigation/           # Sidebar, Topbar, NavItem, SearchModal
    ui/                   # Core design system primitives (Button, Card, Modal, DataTable, etc.)
    visualization/        # VisualizationContainer (scientific dot/grid canvas)
    charts/               # ChartContainer, ScientificTooltip, RetentionLineChart,
                          # ForgettingTrendChart, StrategyComparisonPanel
    dashboard/            # MemoryIntelligencePanel, RecentExperimentsTable
    experiments/          # ExperimentTable, ExperimentFilters, ExperimentSummaryCard,
                          # ExperimentStatusBadge, ExperimentForm, TaskSequenceEditor,
                          # MethodSelector, MemoryConfiguration,
                          # ExperimentConfigurationSummary, ExperimentDetailSection
    sequences/            # TaskSequenceCard, TaskSequenceTable, SequenceSummaryCard,
                          # SequenceBuilder, TaskEditor, TaskSequenceTimeline,
                          # TaskConfigurationPanel, DatasetSelector,
                          # SequenceValidationPanel, ClassDistributionVisualization,
                          # SequenceDetailSection
    models/               # ModelCard, ModelTable, ModelFilters, ModelFamilyBadge,
                          # ModelSummaryCard, ModelDetailHeader, ArchitectureOverview,
                          # ModelConfigurationPanel, ContinualLearningSuitability,
                          # ModelComparisonTable, AddModelForm, ModelEmptyState
    memory/               # MemorySummaryCard, MemoryCapacityVisualization,
                          # MemoryCompositionChart, RetentionOverviewChart,
                          # MemoryMechanismCard, MemoryStrategySelector,
                          # MemoryConfigurationForm, AllocationPreview,
                          # KnowledgeVulnerabilityTable, VulnerabilityDetailPanel,
                          # AdaptiveAllocationWorkflow, MemoryConfigurationComparison,
                          # MemoryConfigurationSummary, MemoryEmptyState
    graph/                # KnowledgeGraphCanvas, GraphNode, GraphEdge, GraphToolbar,
                          # GraphLegend, GraphSearch, GraphFilters, NodeDetailsPanel,
                          # RelationshipInspector, KnowledgeClusterPanel,
                          # GraphSummaryCard, AddNodeForm, AddRelationshipForm,
                          # GraphEmptyState, GraphConfirmationDialog
    analytics/            # DataProvenanceBadge, AnalyticsMetricCard, AnalyticsEmptyState,
                          # ExperimentComparisonSelector, ExperimentComparisonTable,
                          # AnalyticsRetentionLineChart, RetentionHeatmap,
                          # ForgettingProgressionChart, TaskPerformanceChart,
                          # MemoryAnalyticsPanel, MetricDefinitionCard
    reports/              # ReportManagementTable, ReportSectionEditor,
                          # ResearchReportPreview, ResearchReportBuilder
    settings/             # SettingsLayout, SettingsNavigation, SettingsSection,
                          # SettingsField, PreferenceSelect, PreferenceToggle,
                          # SettingsSaveIndicator, DataManagementPanel,
                          # ExportConfigurationButton, ResetConfirmationDialog,
                          # IntegrationCard, IntegrationStatusBadge,
                          # SystemInformationPanel
  context/
    SettingsContext.tsx   # localStorage-persisted app preferences (Module 9)
    ExperimentsContext.tsx # In-memory frontend state for Module 3 experiments
    TaskSequencesContext.tsx # In-memory frontend state for Module 4 sequences
    ModelsContext.tsx     # In-memory catalog + custom models & comparison state
    MemoryLabContext.tsx  # In-memory Memory Lab configs & comparison state
    KnowledgeGraphContext.tsx # In-memory nodes, edges, selection & CRUD
    ReportsContext.tsx    # In-memory Research Reports drafts & CRUD (Module 8)
  data/
    demoDashboardData.ts  # Centralized, typed illustrative demo dataset (Module 2)
    experimentsData.ts    # Illustrative methods, models, datasets & demo experiments
    taskSequencesData.ts  # Illustrative scenarios, datasets & demo task sequences
    modelsData.ts         # Reference metadata catalog across 4 model families
    memoryLabData.ts      # Illustrative mechanisms, budgets, vulnerability & baselines
    knowledgeGraphData.ts # Manually curated demo topology & 5 knowledge clusters
    analyticsData.ts      # Illustrative matrices, metric definitions, readiness & demo reports
    settingsData.ts       # Preference defaults, themes, integrations & system metadata
  design-system/
    tokens.ts             # Typed JS mirror of CSS tokens for future Canvas/D3/Recharts use
    index.ts
  hooks/
    useLocalStorage.ts
    useMediaQuery.ts
    useKeyboardShortcut.ts
    useReducedMotion.ts
  lib/
    cn.ts                 # clsx + tailwind-merge helper
    navigation.ts         # Single source of truth for nav sections, routes & metadata
    sequenceValidation.ts # Pure validation rules for Task Sequence Builder (Module 4)
    continualMetrics.ts   # Pure A_T, F_T, BWT & Retention Ratio calculators (Module 8)
    reportExport.ts       # Provenance-tagged Markdown report generator & download
    settingsExport.ts     # Configuration & demo-data JSON export helpers (Module 9)
  pages/
    OverviewPage.tsx      # Research Overview dashboard (Module 2)
    ExperimentsPage.tsx   # Experiments Workspace list, filters & sorting (Module 3)
    NewExperimentPage.tsx # 7-step experiment configuration wizard (/experiments/new)
    ExperimentDetailPage.tsx # Dedicated experiment detail & placeholder results (/experiments/:id)
    TaskSequencesPage.tsx # Task Sequences library, filters & view modes (Module 4)
    TaskSequenceBuilderPage.tsx # Create/Edit builder (/task-sequences/new, /:id/edit)
    TaskSequenceDetailPage.tsx # Sequence detail, timeline & safe delete (/:id)
    ModelsPage.tsx        # Models catalog, filters, grid/list & compare bar (Module 5)
    ModelDetailPage.tsx   # Architecture, specs, CL suitability & live usage links
    ModelComparisonPage.tsx # Side-by-side reasoned comparison matrix (/models/compare)
    AddModelPage.tsx      # Custom model metadata create/edit (/models/new, /:id/edit)
    MemoryLabPage.tsx     # Memory Lab overview, mechanisms, builder, vulnerability,
                          # adaptive allocation hypothesis & comparison (Module 6)
    KnowledgeGraphPage.tsx # Interactive React Flow graph, inspectors, clusters & CRUD (Module 7)
    AnalyticsPage.tsx     # Research Analytics tabs, heatmap, forgetting, memory & metrics (Module 8)
    ReportsPage.tsx       # Research Reports CRUD, 11-section builder, preview & export (Module 8)
    SettingsPage.tsx      # 9-section Settings, defaults, storage, integrations & system info (Module 9)
    DesignSystemSection.tsx
  styles/
    tokens.css            # Locked CSS variables
    global.css            # Tailwind @theme inline + base rules + animations
  types/
    navigation.ts
    ui.ts
  main.tsx                # Font imports, global styles, React root mount
  vite-env.d.ts
```

## Architectural Principles

1. **Single Source of Truth:** Navigation metadata lives in `src/lib/navigation.ts`; color/typography tokens live in `src/styles/tokens.css` and are mirrored in `src/design-system/tokens.ts`.
2. **Strict Separation of Shell vs. Domain:** Module 1 contains zero domain state, zero fake ML data, and zero backend clients. Future modules should add domain folders (e.g. `src/features/experiments/`) while composing the existing layout, table, chart, and visualization containers.
3. **Accessibility First:** Semantic landmarks (`<aside>`, `<header>`, `<nav>`, `<main>`), skip-to-content link, `role="dialog"` modals with Escape dismissal, `role="tablist"` keyboard navigation, `aria-live="polite"` toast region, and reduced-motion compliance.
4. **Honest Empty States:** Metric cards default to `—` or true counts (`0`); chart containers show scientific axes with explicit standby notices rather than synthetic curves.
5. **Local State Persistence:** Sidebar collapse state and user ergonomic preferences persist via `useLocalStorage`.

## Scripts

- `npm run dev` — Start local Vite development server
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint across all `.ts` / `.tsx` files
- `npm run build` — TypeScript project build + Vite production bundle
- `npm run preview` — Preview production build locally

## Phase 2.3 Frontend–Backend Integration (`src/api/`)

- **API Client (`src/api/client.ts`):** Centralized `fetch` wrapper reading `VITE_API_BASE_URL` (default `http://127.0.0.1:8000/api/v1`), 10s `AbortController` timeout, HTTP 204 handling, structured `ApiClientError` parsing, and zero secret exposure.
- **Type Contracts (`src/api/types.ts`):** Exact TypeScript mirrors of Phase 2.2 FastAPI Pydantic schemas (`ApiExperiment`, `ApiTaskSequence`, `ApiModelConfiguration`, `ApiResearchRecord`, `ApiPaginatedResponse`, `ApiErrorResponse`).
- **Domain Services (`src/api/`):** `experiments.ts`, `taskSequences.ts`, `modelConfigurations.ts`, `researchRecords.ts`, `system.ts`, and bidirectional `mappers.ts` + `computePersistedDashboardStats`.
- **Context Sources of Truth:** `ExperimentsContext`, `TaskSequencesContext`, `ModelsContext` (persisted custom configs + read-only reference catalog), and `ReportsContext` load directly from FastAPI `/api/v1` with honest `loading`, `error`, and `Retry` UX (`BackendSyncBanner`) and **zero silent fallback to fake data**.
- **Preferences:** `SettingsContext` remains in `localStorage` (`nf-platform-settings-v1`), completely separated from persisted research records.

## Backend Architecture (`backend/` — Phase 2.2 Persistence Architecture)

The frontend (`src/`) and backend (`backend/`) remain strictly decoupled through Phase 2.2 — zero frontend API calls are wired yet (planned for Phase 2.3).

- **Stack:** Python 3.14 (3.11+ compatible), FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, `python-dotenv`, SQLAlchemy 2.0 (sync), Alembic, `psycopg` 3 (`[binary]`), `pytest` + `httpx`.
- **Entrypoint:** `backend/app/main.py` (`create_app()` factory, lifespan logs, configurable CORS without wildcards, request diagnostics middleware, consistent `ErrorResponse` handlers, Swagger at `/docs`, ReDoc at `/redoc`).
- **Configuration:** `backend/app/core/config.py` (`Settings` via `pydantic-settings`: `APP_*`, `CORS_ORIGINS`, `DATABASE_URL`, `DB_POOL_SIZE`, `DB_MAX_OVERFLOW`, `DB_POOL_TIMEOUT`, `DB_ECHO`).
- **Database Layer (`backend/app/db/`):**
  - `base.py`: SQLAlchemy 2.0 `DeclarativeBase` with explicit Alembic naming conventions, `JsonType` (`JSONB` on PostgreSQL / `JSON` on SQLite unit tests), and UTC `TimestampMixin`.
  - `session.py`: synchronous pooled `Engine`, `sessionmaker` factory, and FastAPI `get_db()` dependency with rollback on error and guaranteed close.
- **ORM Entities (`backend/app/models/`):**
  - `Experiment` (`experiments`) — UUID PK, controlled `status` check constraint (`draft` default, `queued`, `running`, `completed`, `failed`, `cancelled`), `configuration` JSONB, `random_seed`, UTC timestamps.
  - `TaskSequence` (`task_sequences`) — independently reusable ordered `tasks` JSONB + `configuration` JSONB.
  - `ModelConfiguration` (`model_configurations`) — independently reusable architecture/framework/`hyperparameters`/`model_metadata` JSONB.
  - `ResearchRecord` (`research_records`) — standalone or linked via nullable FK `experiment_id -> experiments.id` (`ON DELETE SET NULL`, preserving records when an experiment is deleted). Python attribute `record_metadata` maps to SQL column `metadata` (serialized as `"metadata"` in API JSON).
- **Migrations (`backend/alembic/`):** Explicit revisions `0001_initial_research_entities`, `0002_dataset_registry`, and `0003_experiment_runs` wired to `Settings.DATABASE_URL` and `Base.metadata`. No `create_all()` on app startup.
- **Experiment Orchestration Infrastructure (Phase 2.5):**
  - ORM models (`backend/app/models/experiment_run.py`): `ExperimentRun` (`ON DELETE RESTRICT` FK to `experiments.id`, unique `(experiment_id, run_number)`), `RunLogEntry` (`run_logs`), and `RunArtifact` (`run_artifacts`).
  - Controlled state machine (`run_lifecycle.py`), pre-flight validation & snapshot builder (`run_validator.py`), abstract `ExecutionAdapter` + safe built-in `TestLifecycleExecutor` (`execution_adapter.py`), path-guarded artifact/JSONL log helpers (`run_artifacts.py`), and bounded `LocalExecutionManager` (`execution_manager.py`) with cooperative cancellation and startup restart recovery.
  - Endpoints under `/api/v1`: `POST/GET /experiments/{id}/runs`, `GET /runs/{id}`, `POST /runs/{id}/cancel`, `GET /runs/{id}/{progress,logs,artifacts,reproducibility}`.
  - Frontend monitoring panel: `src/components/experiments/ExperimentRunsPanel.tsx` embedded in `ExperimentDetailPage.tsx`, strictly labeled `ORCHESTRATION TEST MODE — No ML Training` with zero fake ML metrics.
- **Dataset Infrastructure (Phase 2.4):**
  - `Dataset` + immutable `DatasetVersion` ORM models (`backend/app/models/dataset.py`) storing metadata/checksums in PostgreSQL and raw files outside public web directories under `DATASET_STORAGE_DIR`.
  - Streaming storage service (`dataset_storage.py`), non-destructive format validator (`dataset_validation.py`), and strictly bounded preview service (`dataset_preview.py`).
  - REST endpoints under `/api/v1/datasets` (`upload`, version upload, list, get, update metadata, delete with `409` reference guard, bounded preview, version history).
- **Repositories (`backend/app/repositories/`):** Isolates all SQLAlchemy queries cleanly from thin route handlers.
- **Routes (`/api/v1`):**
  - `GET /api/v1/health`
  - `GET /api/v1/system/info` (`api_foundation: available`; `database_persistence`, `dataset_management`, `experiment_execution`, `pytorch_integration`: `configured`; `gpu_execution`: `not implemented` on CPU wheel)
  - `GET /api/v1/system/hardware` & `GET /api/v1/system/ml-models` (live PyTorch CPU/CUDA probe & approved executable model registry)
- **PyTorch Execution Infrastructure (Phase 2.6 — `backend/app/ml/`):**
  - `device_manager.py`, `random_state.py`, `base_model.py`, `model_registry.py` (`simple_mlp`, `logistic_regression`, `small_cnn`), `dataset_loader.py` (CSV clf/reg, JSONL text clf, Pillow helper), `metrics.py`, `checkpoint_manager.py` (`state_dict` + `weights_only=True`), `base_trainer.py`, and `runtime.py` (`PyTorchExecutionAdapter`).
  - Integrated directly into Phase 2.5 `LocalExecutionManager` via `executor_type="pytorch_trainer"`. Single-task execution only; continual-learning retention/forgetting metrics arrive in Phase 3.
  - CRUD + pagination (`limit=1..100`, `offset>=0`) for `/experiments`, `/task-sequences`, `/model-configurations`, and `/research-records`.
- **Tests (`backend/tests/`):** Isolated temporary SQLite fixtures with `PRAGMA foreign_keys=ON` plus optional skipped PostgreSQL integration test gated by `TEST_DATABASE_URL`.
