# DEVELOPMENT_LOG.md — NEVERFORGET AI

## Module 1 — Premium Research Platform Foundation

### Date
2026-12-27

### Decisions & Implementation Log

1. **Workspace Inspection**
   - Confirmed `<REPO_ROOT>` was empty.
   - Verified Node.js `v22.22.0` and npm `10.9.4` (no pnpm present; used npm).

2. **Project Scaffold & Tooling**
   - Configured Vite 6 + React 19 + TypeScript 5.8 (`strict: true`, `noUnusedLocals`, `noUnusedParameters`) + Tailwind CSS v4 (`@tailwindcss/vite`) + ESLint 9 flat config.
   - Installed `lucide-react`, `react-router-dom`, `clsx`, `tailwind-merge`, `@fontsource/inter`, and `@fontsource/jetbrains-mono` so fonts render deterministically offline without external CDN dependencies.

3. **Locked Design Token System**
   - Created `src/styles/tokens.css` with exact locked hex tokens (`#090D18`, `#101729`, `#151E31`, `#1B2740`, `#29334A`, `#9275FF`, `#45D5D0`, `#F4F5FC`, `#929DB3`, `#68748C`, `#38B98B`, `#E8B65A`, `#E87585`).
   - Bound CSS variables to Tailwind v4 via `@theme inline` in `src/styles/global.css`.
   - Added typed JS mirror in `src/design-system/tokens.ts` for future chart/canvas layers.

4. **Brand Identity**
   - Designed original geometric SVG logo mark (`BrandMark`) and `public/favicon.svg` representing persistent knowledge, continual intake, and neural bridge connections.

5. **Design System Component Library (20+ Components)**
   - Implemented Buttons, Icon Buttons, Cards/Panels, Metric Cards (tabular numerals, explicit `—` defaults), Status Badges, Navigation Items, Inputs/Textarea, Search Input, Tabs (underline & pill with arrow-key support), Dropdown Menus, Tooltips, Modal portal, Toast notifications (`ToastProvider` + `useToast`), Skeleton Loaders, Empty States, Page/Section Headers, Data Tables, Switches, `VisualizationContainer`, and `ChartContainer`.

6. **Application Shell & Pages**
   - Built collapsible persistent sidebar (`256px` / `68px`), collapsed hover tooltips, responsive mobile drawer, unified sticky topbar with breadcrumb/title, `⌘K`/`Ctrl+K` command search modal, notifications popover, and profile dropdown.
   - Created all 9 module route foundations plus an interactive Design System inspector under `/settings?tab=design-system`.
   - Verified zero fabricated experiment metrics or fake ML charts across all views.

7. **Quality & Visual Verification**
   - TypeScript (`npm run typecheck`), ESLint (`npm run lint`), and Vite production build (`npm run build`) all succeeded cleanly with 0 errors and 0 warnings.
   - Inspected live rendered interface in headless Chromium at `1440×900` (desktop expanded sidebar, collapsed sidebar, `/knowledge-graph`, `/analytics`, `/settings?tab=design-system`, modal/toast/search/profile overlays) and `390×844` (mobile stacked layout and slide-over navigation drawer).
   - Zero console errors or warnings; self-hosted `Inter` and `JetBrains Mono` `.woff2` fonts loaded with HTTP 200.
   - **Fixes applied after first visual inspection:**
     1. Converted `Tooltip` to a `createPortal` fixed-position implementation so collapsed sidebar tooltips never clip inside `overflow-y-auto` scroll containers.
     2. Moved `DataTable` empty state outside the horizontally scrolling `<table>` wrapper so it stays centered inside the `390px` mobile viewport without clipping.
     3. Widened the researcher profile dropdown menu (`w-[262px]`) and removed truncation on `"Local Workspace · Unauthenticated"`.
     4. Eliminated nested interactive HTML elements by exporting `buttonClasses` for `<Link>` CTAs and updating `DropdownMenu` to clone trigger attributes directly onto native buttons.

---

## Module 2 — Premium Continual Learning Research Dashboard

### Date
2026-12-27

### Scope Preserved
- Preserved Module 1 sidebar, logo, typography, locked color tokens, navigation structure, and all other 8 module routes without redesign.

### Components & Files Added
- `src/types/dashboard.ts` — Strict TypeScript interfaces ready for backend API replacement (`ReportingPeriod`, `DashboardMetricItem`, `RetentionSeriesPoint`, `ForgettingTrendPoint`, `StrategyComparisonItem`, `DemoExperimentRecord`, `MemoryIntelligenceSnapshot`, `DashboardDataset`).
- `src/data/demoDashboardData.ts` — Centralized illustrative demo data for four reporting windows (`7d`, `30d`, `90d`, `all`), explicitly tagged with `DEMO_DATA_META`.
- `src/components/charts/ScientificTooltip.tsx` — Token-aligned Recharts tooltip with tabular numerals and explicit `DEMO DATA` caption.
- `src/components/charts/RetentionLineChart.tsx` — *Knowledge Retention Across Learning Tasks* multi-strategy line chart (violet primary, cyan secondary, success/warning supporting series).
- `src/components/charts/ForgettingTrendChart.tsx` — *Catastrophic Forgetting Trend* chart with concise explanatory caption on representation overwriting.
- `src/components/charts/StrategyComparisonPanel.tsx` — Grouped bar chart + structured comparison list for Naive Fine-tuning, Experience Replay, Elastic Weight Consolidation, and Learning without Forgetting.
- `src/components/dashboard/MemoryIntelligencePanel.tsx` — Memory utilization, retention stability, forgetting-risk indicator, and dark-grid memory allocation visualization placeholder.
- `src/components/dashboard/RecentExperimentsTable.tsx` — Experiment activity table reusing Module 1 `DataTable` + `Badge` + `EmptyState`, with a live toggle to preview both demo records and the future real-data empty state.
- `src/pages/NewExperimentPlaceholderPage.tsx` — Explicit future-module placeholder route at `/experiments/new` (never pretends to launch training).

### Chart Configuration
- Library: `recharts` (`ResponsiveContainer`, `LineChart`, `BarChart`, `CartesianGrid`, `XAxis`, `YAxis`, `Tooltip`).
- Theme tokens: strictly imported from `COLORS` and `CHART_THEME` in `src/design-system/tokens.ts`.
- Reduced motion: all charts disable Recharts animation when `useReducedMotion()` is true.

### Routes
- `/` — `OverviewPage` (upgraded to Module 2 **Research Overview** dashboard)
- `/experiments/new` — `NewExperimentPlaceholderPage` (explicit future-module placeholder; sidebar unchanged)

### Remaining Future Integrations
- Replace `src/data/demoDashboardData.ts` with real backend query hooks.
- Implement dataset ingestion, experiment orchestration, continual-learning algorithms, adaptive memory allocation visualization, and live telemetry across subsequent modules.

### Module 2 Visual Inspection & Fixes
- Inspected rendered `/` dashboard (`1440×900` desktop & `390×844` mobile), Recharts tooltips, reporting period selector (`30D` → `90D`), **Recent Experiments** demo/empty-state toggle, and `/experiments/new` placeholder route with **0 console errors and 0 Recharts warnings**.
- **Polish fixes applied:**
  1. Added right-edge chart margins and `<XAxis padding>` on `RetentionLineChart` and `ForgettingTrendChart` so `"Task 6"` and `"After T6"` never clip at SVG boundaries.
  2. Tightened `MetricCard` descriptions and enabled graceful footer wrapping so zero `...` ellipsis truncation occurs beside `DEMO DATA` badges.
  3. Added compact X-axis `tickFormatter` (`T1`–`T6` below `640px`) on `ForgettingTrendChart` so mobile labels never collide while tooltips and desktop axes retain `"After T1"`–`"After T6"`.

---

## Module 3 — Experiments Workspace

### Date
2026-12-27

### Scope Preserved
- Preserved Module 1 shell, navigation, logo, typography, locked color tokens, and Module 2 Research Overview dashboard without redesign.
- Strictly frontend-only: zero backend APIs, zero database persistence, zero model training, zero dataset downloading, and zero memory allocation logic.

### Components & Files Added
- `src/types/experiment.ts` — Strict TypeScript interfaces for experiments, methods, task sequences, memory config, filters, and sorting.
- `src/data/experimentsData.ts` — Centralized illustrative catalog (4 learning methods, 6 model options, 5 dataset options) and 6 initial demo experiment records spanning `Draft`, `Completed`, `Running`, and `Failed`.
- `src/context/ExperimentsContext.tsx` — React Context managing experiments in frontend application state (`createExperiment`, `getExperimentById`).
- `src/components/ui/Select.tsx` — Reusable token-aligned accessible `<select>` control.
- `src/components/experiments/ExperimentStatusBadge.tsx`
- `src/components/experiments/ExperimentSummaryCard.tsx`
- `src/components/experiments/ExperimentFilters.tsx`
- `src/components/experiments/ExperimentTable.tsx`
- `src/components/experiments/MethodSelector.tsx`
- `src/components/experiments/TaskSequenceEditor.tsx`
- `src/components/experiments/MemoryConfiguration.tsx`
- `src/components/experiments/ExperimentConfigurationSummary.tsx`
- `src/components/experiments/ExperimentForm.tsx` (7-step validated wizard: A–G)
- `src/components/experiments/ExperimentDetailSection.tsx`
- `src/pages/ExperimentsPage.tsx` (upgraded from Module 1 shell)
- `src/pages/NewExperimentPage.tsx` (replaces Module 2 placeholder at `/experiments/new`)
- `src/pages/ExperimentDetailPage.tsx` (dedicated view at `/experiments/:experimentId`)

### Features Implemented
- Compact summary cards (`Total Experiments`, `Completed`, `Running`, `Drafts`) dynamically synced to frontend state.
- Search by name, status filter, learning method filter, reset control, sortable columns, and responsive empty state.
- Interactive 7-step experiment creation wizard with per-step and final validation, task add/remove/reorder, conditional replay buffer configuration for Experience Replay, review summary, and creation into React state.
- Dedicated experiment detail page with metadata strip, visual structural task sequence flow, full configuration summary, and 5 structured future-result empty states (*Knowledge Retention, Forgetting Analysis, Task Performance, Memory Utilization, Training History*).

### Known Limitations
- Experiments created in the wizard live in in-memory React state only and reset on full page reload (no database/API persistence).
- No edit/delete/duplicate actions yet; no actual dataset loading, training execution, or memory allocation.

### Recommended Next Module
- **Module 4 — Task Sequences & Model Registry Workspace**: upgrade `/task-sequences` and `/models` with interactive sequence/model catalogs linked cleanly to Experiment creation configs.

### Module 3 Verification & Polish
- `npm run typecheck`, `npm run lint`, and `npm run build` all succeeded with **0 errors and 0 warnings**.
- End-to-end live browser verification passed across `/experiments`, the 7-step `/experiments/new` wizard (including validation, add/remove/rename tasks, conditional replay buffer toggle on EWC vs. Experience Replay, review summary, creation), `/experiments/EXP-107` detail page, Module 2 `/` regression check, and `390×844` mobile layout — **0 console errors**.
- **Visual fix applied:** Added explicit `.nf-select` cross-browser `appearance: none` rule in `src/styles/global.css` and applied it in `Select.tsx` to eliminate the double caret observed on Windows Chromium `<select>` elements.

---

## Module 4 — Task Sequence Builder

### Date
2026-12-27

### Scope Preserved
- Preserved Modules 1, 2, and 3 design system, shell, navigation, dashboard, and experiments workspace without redesign.
- Strictly frontend-only: zero dataset downloads, preprocessing, GPU execution, model training, or backend APIs.

### Components & Files Added
- `src/types/taskSequence.ts` — Strict TypeScript interfaces for scenarios, datasets, tasks, metadata, validation issues, filters, and sorting.
- `src/data/taskSequencesData.ts` — Centralized catalog (4 scenarios, 5 illustrative datasets) and 4 `DEMO CONFIGURATION` examples (`Split MNIST — Class Incremental`, `CIFAR-100 — Incremental Classes`, `Domain Shift — Sequential Domains`, `Task Incremental — Multi-Task Progression`).
- `src/lib/sequenceValidation.ts` — Pure validation engine catching missing names, `< 2` tasks, empty task names, missing class/category assignments, duplicate task names, overlapping class assignments, and invalid sample counts.
- `src/context/TaskSequencesContext.tsx` — In-memory React Context (`createSequence`, `updateSequence`, `duplicateSequence`, guarded `deleteSequence`).
- `src/components/ui/ConfirmationDialog.tsx` — Reusable confirmation modal with warning/safe-block mode.
- `src/components/sequences/` — `TaskSequenceCard`, `TaskSequenceTable`, `SequenceSummaryCard`, `SequenceBuilder`, `TaskEditor` (DnD + move up/down), `TaskConfigurationPanel`, `TaskSequenceTimeline`, `ClassDistributionVisualization` (Recharts), `DatasetSelector`, `SequenceValidationPanel`, `SequenceDetailSection`.
- `src/pages/TaskSequencesPage.tsx`, `src/pages/TaskSequenceBuilderPage.tsx`, `src/pages/TaskSequenceDetailPage.tsx`.

### Routes
- `/task-sequences` — Library with summary cards, search/filters, sorting, table/card toggle, duplicate, and guarded delete.
- `/task-sequences/new` — Create Task Sequence Builder.
- `/task-sequences/:sequenceId` — Detail page with timeline, class distribution chart, task breakdown, validation status, edit/duplicate/delete.
- `/task-sequences/:sequenceId/edit` — Edit mode preloaded with existing sequence.

### Known Limitations
- State is in-memory only and resets on full browser reload.
- Experiment reference links are static demo references (`EXP-101`–`EXP-104`) and do not yet dynamically bind inside the Module 3 wizard.
- No real dataset downloads, preprocessing, or benchmark executions occur.

### Recommended Next Module
- **Module 5 — Models Registry & Checkpoint Lineage Workspace**: upgrade `/models` with architecture specs, checkpoint metadata, and linking to Experiments.

### Module 4 Verification & Polish
- `npm run typecheck`, `npm run lint`, and `npm run build` all succeeded with **0 errors and 0 warnings**.
- Live browser verification passed across `/task-sequences` (summary cards, table/card toggle, guarded deletion on referenced `SEQ-101`), `/task-sequences/new` (empty validation, add/reorder tasks, live class-overlap warning & timeline highlight), `/task-sequences/SEQ-105` (detail view, edit, duplicate to `SEQ-106`, delete confirmation), Module 1–3 regression checks (`/` and `/experiments`), and `390×844` mobile layout — **0 console errors**.
- **Visual fix applied:** Tightened `TaskSequenceTable` horizontal cell padding, concise header labels (`Scenario`, `Modified`), compact `DEMO CONFIG` table badge, and icon-only `Actions` cluster so all 8 columns and all 4 actions fit cleanly inside `1440×900` without horizontal table scrolling.

---

## Module 5 — Models Workspace

### Date
2026-12-27

### Scope Preserved
- Preserved Modules 1–4 shell, visual tokens, dashboard, experiments, and task sequences.
- Extended Module 3 `ExperimentForm` safely to consume `useModels()` directly while preserving existing `ExperimentRecord` shapes and behavior.
- Strictly frontend-only: zero model downloads, weight loading, inference, GPU execution, Hugging Face APIs, or backend persistence.

### Components & Files Added
- `src/types/model.ts` — Strict TypeScript types for model families, modalities, architecture specs, continual-learning suitability, comparison, and custom drafts.
- `src/data/modelsData.ts` — 9 built-in reference catalog entries:
  - Convolutional Networks: `ResNet-18`, `ResNet-50`, `VGG-16`
  - Vision Transformers: `ViT-Base`, `DeiT-Small`
  - Language Models: `BERT-Base`, `DistilBERT`
  - Lightweight Models: `MobileNetV3`, `EfficientNet-B0`
- `src/context/ModelsContext.tsx` — React Context managing built-in catalog + custom models, comparison selection (up to 4), CRUD for custom configurations, and protection against deleting built-in entries.
- `src/components/models/` — `ModelFamilyBadge`, `ModelSummaryCard`, `ModelEmptyState`, `ModelFilters`, `ModelCard`, `ModelTable`, `ModelDetailHeader`, `ArchitectureOverview`, `ModelConfigurationPanel`, `ContinualLearningSuitability`, `ModelComparisonTable`, `AddModelForm`.
- `src/pages/ModelsPage.tsx`, `src/pages/ModelDetailPage.tsx`, `src/pages/ModelComparisonPage.tsx`, `src/pages/AddModelPage.tsx`.

### Experiment Integration
- `ExperimentForm.tsx` Step B (`Model Architecture`) now reads dynamically from `ModelsContext` (`useModels()`), including any newly created custom models, and stores the selected model name/ID seamlessly in experiment configuration.
- `ModelDetailPage.tsx` dynamically derives linked experiments and task sequences from live `ExperimentsContext` and `TaskSequencesContext` (zero fabricated relationships).

### Known Limitations
- Custom models and comparison selections live strictly in in-memory React state and reset on full reload.
- All parameter counts and suitability assessments are approximate / reasoned metadata — not empirical benchmarks or inference-ready weights.

### Recommended Next Module
- **Module 6 — Memory Lab & Knowledge Graph Workspace**: upgrade `/memory-lab` and `/knowledge-graph` with interactive conceptual memory-budget views and task-relationship topology explorers.

### Module 5 Verification
- `npm run typecheck`, `npm run lint`, and `npm run build` all succeeded with **0 errors and 0 warnings**.
- Live browser verification passed across `/models` (all 9 built-in models, filters, search, numeric param sort, Grid/List toggle with `1110.4px === 1110.4px` table fit), `/models/resnet-18` (live cross-references to `EXP-101`, `EXP-104`, `SEQ-101`, `SEQ-102`), `/models/compare` (add/remove models with reasoned-estimates disclaimer), `/models/new` (empty validation, duplicate ID rejection, custom model creation), `/experiments/new` Step B (custom model appears dynamically in catalog select), edit/delete custom model with confirmation, Module 1–4 regressions (`/`, `/experiments`, `/task-sequences`), and `390×844` mobile layout — **0 console errors and 0 visual defects**.

---

## Module 6 — Memory Lab: Intelligent Memory Research Workspace

### Date
2026-12-27

### Scope Preserved
- Preserved Modules 1–5 shell, design tokens, dashboard, experiments, task sequences, and models workspace.
- Strictly frontend-only: zero replay/reservoir/episodic execution, zero importance estimation, zero forgetting-risk prediction, zero adaptive allocation algorithms, and zero backend persistence.

### Components & Files Added
- `src/types/memory.ts` — Strict TypeScript types for memory strategies, allocation preferences, budgets, proportions, retention overview, vulnerability entries, and future baselines.
- `src/data/memoryLabData.ts` — Centralized catalog for all 5 memory mechanisms, allocation presets, 3 demo saved configurations, illustrative retention overview curve, 6 hypothetical knowledge vulnerability entries, 6-step adaptive allocation workflow, and 5 planned evaluation baselines.
- `src/context/MemoryLabContext.tsx` — In-memory React Context (`createConfig`, `updateConfig`, `duplicateConfig`, `deleteConfig`, `toggleCompare`, `removeFromCompare`).
- `src/components/memory/` — `MemorySummaryCard`, `MemoryCapacityVisualization`, `MemoryCompositionChart`, `RetentionOverviewChart`, `MemoryMechanismCard`, `MemoryStrategySelector`, `MemoryConfigurationForm`, `AllocationPreview`, `KnowledgeVulnerabilityTable`, `VulnerabilityDetailPanel`, `AdaptiveAllocationWorkflow`, `MemoryConfigurationComparison`, `MemoryConfigurationSummary`, `MemoryEmptyState`.
- `src/pages/MemoryLabPage.tsx` — Full 6-tab workspace (`Overview`, `Mechanisms`, `Configuration`, `Vulnerability`, `Adaptive Allocation`, `Compare`).

### Memory Strategies Represented
1. Experience Replay
2. Reservoir Sampling
3. Episodic Memory
4. Importance-Based Memory
5. Parameter-Based Regularization

### Experiment Integration
- Added optional `memoryConfigId` and `memoryStrategyName` to `ExperimentMemoryConfig` (100% backward compatible).
- `MemoryConfiguration.tsx` (Step F of `/experiments/new`) lets researchers optionally associate a saved Memory Lab config; `ExperimentConfigurationSummary.tsx` displays the linked config ID and strategy name.

### Known Limitations
- Configurations and comparison selections are stored in in-memory React state only and reset on reload.
- All budgets, composition shares, retention overview points, and vulnerability scores are illustrative demo values.
- Adaptive Memory Allocation is presented strictly as an unverified research hypothesis.

### Recommended Next Module
- **Module 7 — Knowledge Graph Workspace**: upgrade `/knowledge-graph` with interactive task-to-task transfer topology inspection and relationship filtering.

### Module 6 Verification & Polish
- `npm run typecheck`, `npm run lint`, and `npm run build` all succeeded with **0 errors and 0 warnings**.
- End-to-end live browser verification passed across all 6 Memory Lab tabs (`Overview`, `Mechanisms`, `Configuration`, `Vulnerability`, `Adaptive Allocation`, `Compare`), live allocation preview updates, validation, config CRUD (create, inspect, edit, duplicate, delete), `/experiments/new` Step F optional association, Module 1–5 regression checks, and `390×844` mobile layout — **0 console errors**.
- **Visual fix applied:** Added `compact` 2×2 grid mode to `MemoryCapacityVisualization` (enabled inside `AllocationPreview`) so all four pool labels read in full inside the narrow right-hand preview card at `1440×900`.

---

## Module 7 — Knowledge Graph: Knowledge Relationship Intelligence

### Date
2026-12-27

### Scope Preserved
- Preserved Modules 1–6 design system, shell, navigation, dashboard, experiments, task sequences, models, and memory lab.
- Strictly frontend-only: zero embedding extraction, vector databases, automated graph generation, semantic similarity computation, clustering algorithms, or backend persistence.

### Visualization & Library
- Library: **`@xyflow/react` (React Flow v12)** — installed cleanly with `0 vulnerabilities`.
- Custom dark-mode nodes (`GraphNode`) with distinct icon/accent bars for all 5 node types (`model`, `task`, `concept`, `representation`, `memory`) and custom semantic edges (`GraphEdge`) for all 6 relationship types (`learned-from`, `related-to`, `stored-in`, `shared-with`, `depends-on`, `associated-with`).
- Clean 4-column layered demo topology (`16` coherent nodes, `21` semantic edges, `5` manually grouped clusters) with pan/zoom, drag repositioning, fit-to-view, reset layout, search highlighting, and neighbor dimming.

### Components & Files Added
- `src/types/knowledgeGraph.ts`
- `src/data/knowledgeGraphData.ts`
- `src/context/KnowledgeGraphContext.tsx`
- `src/components/graph/` — `KnowledgeGraphCanvas`, `GraphNode`, `GraphEdge`, `GraphToolbar`, `GraphLegend`, `GraphSearch`, `GraphFilters`, `NodeDetailsPanel`, `RelationshipInspector`, `KnowledgeClusterPanel`, `GraphSummaryCard`, `AddNodeForm`, `AddRelationshipForm`, `GraphEmptyState`, `GraphConfirmationDialog`.
- `src/pages/KnowledgeGraphPage.tsx` (upgraded from Module 1 blueprint).

### Editing & Integrity
- Full frontend CRUD for nodes and edges with validation (required labels, valid endpoints, no self-loops, no duplicate identical edges).
- Deleting a node warns with the count of incident relationships and cleanly removes dangling edges upon confirmation.
- Model nodes dynamically cross-reference live `ModelsContext` and `ExperimentsContext` without fabricating relationships.

### Known Limitations
- Graph edits reside strictly in in-memory React state and reset on reload.
- All nodes, edges, importance/vulnerability metadata, and cluster groupings are manually curated illustrative data.

### Recommended Next Module
- **Module 8 — Analytics & Research Reports Workspace**: upgrade `/analytics` and `/reports` with multi-view illustrative scientific reports and export-ready summaries.

### Module 7 Verification & Polish
- `npm run typecheck`, `npm run lint`, and `npm run build` all succeeded with **0 errors and 0 warnings**.
- Live browser verification passed across `/knowledge-graph` (16 nodes, 21 edges, default `CON-MARINE` neighbor highlighting, `MOD-RESNET18` live experiment links, `REP-CONV4` no-embeddings disclaimer, edge inspector `E-01`, Clusters filtering, search empty state, relationship filter `Stored In`, CRUD add node + self-loop validation + add edge + cascade-warning delete node, toolbar zoom/fit/reset, **Future Knowledge Intelligence** section), Modules 1–6 regression checks (`/` and `/memory-lab`), and `390×844` mobile layout — **0 console errors**.
- **Polish fix applied:** Increased React Flow `fitView` padding (`0.16` → `0.24`) and lowered `minZoom` (`0.35` → `0.28`) so outermost node columns have clean viewport breathing room on initial load.

---

## Module 8 — Analytics & Research Reports

### Date
2026-12-27

### Scope Preserved
- Preserved Modules 1–7 design system, shell, navigation, dashboard, experiments, task sequences, models, memory lab, and knowledge graph.
- Strictly frontend-only: zero model training, execution orchestration, fabricated scientific results, fake p-values/confidence intervals, backend APIs, database persistence, or publication claims.

### Analytics Sections Implemented (`/analytics`)
- **Overview & Provenance:** Unmistakable `DEMO DATA` provenance banner + badge and 5 overview KPI cards (`Experiments Analyzed`, `Avg Knowledge Retention`, `Average Forgetting`, `Tasks Evaluated`, `Memory Utilization` shown honestly as `Unavailable`).
- **Overview & Comparison:** Multi-select experiment selector with method/model/sequence/status filters, reset control, and 9-column comparison table honestly reporting `Unavailable` for `EXP-105` (Draft), `EXP-106` (Failed), and unmeasured local runs.
- **Retention:** Multi-series `A_T` stage progression chart (`AnalyticsRetentionLineChart`) and lower-triangular `Task × Stage` `RetentionHeatmap` with summary statistics (`Avg`, `Min`, `Max`, `SD`).
- **Forgetting:** Stage-by-stage `F_T` progression line chart, method comparison bar chart (`Exp. Replay`, `EWC`, `LwF`, `Naive FT`), and explicit methodology note.
- **Memory:** Reuses live `MemoryLabContext` configurations and strictly distinguishes `CONFIGURED`, `SIMULATED`, and `MEASURED` (`Unavailable`) metrics with category and task-footprint charts.
- **Task Performance:** Filterable grouped bar chart (initial `R_{i,i}` vs current `R_{T,i}`) and per-task breakdown table (`Forgetting Est.`, `Retention Ratio`, `Status`).
- **Metrics & Methodology:** Expandable definitions for **Average Accuracy** (`A_T`), **Average Forgetting** (`F_T`), **Backward Transfer** (`BWT`), and **Retention Ratio** (`RR_{T,i}`), plus **Statistical Analysis Readiness** planned-capabilities grid (zero fake p-values/CIs).

### Metric Utilities (`src/lib/continualMetrics.ts`)
- Pure functions using 0-indexed `R[stageIndex][taskIndex]` mapped cleanly to 1-indexed mathematical definitions:
  - `computeAverageAccuracy`
  - `computeAverageForgetting` (returns `null` when `stageIndex < 1`)
  - `computeBackwardTransfer` (returns `null` when `stageIndex < 1`)
  - `computeRetentionRatio` (guards against division by zero)
  - `computeRetentionSummary`, `computePerTaskBreakdown`, `computeStageProgression`

### Research Reports & Export (`/reports`)
- `ReportsContext` in-memory CRUD (`createReport`, `updateReport`, `duplicateReport`, `deleteReport`) seeded with `RPT-101` and `RPT-102`.
- `ResearchReportBuilder` with metadata inputs, experiment checkboxes, config column switches (models/methods/sequences), **11 standard report sections** (required vs toggleable optional), inline live preview, and validation.
- `ResearchReportPreview` modal with prominent `ILLUSTRATIVE PREVIEW — DEMO DATA` banner, configuration & metric tables, included sections, metric definitions summary, `Print` button (`window.print()`), and **Markdown Export** (`src/lib/reportExport.ts`, zero extra dependencies).

### Data Provenance Handling
- `DataProvenanceBadge` distinguishes `DEMO DATA` vs `REAL EXPERIMENT DATA` and `CONFIGURED` vs `SIMULATED` vs `MEASURED`.
- Draft/failed experiments (`EXP-105`, `EXP-106`) intentionally have no entries in `DEMO_ANALYTICS_BY_EXPERIMENT`, ensuring missing results never produce fabricated numbers.

### Known Limitations
- Analytics datasets and report drafts reside in frontend React state only and reset on reload.
- `Measured Usage` and `Statistical Analysis Readiness` items remain unavailable / planned until a real execution backend and multi-seed runner are connected.
- Exported Markdown drafts explicitly disclaim empirical validity until backed by verified measurements.

### Module 8 Verification & Polish
- Metric math check (`src/lib/continualMetrics.ts` via Node `--experimental-strip-types`): verified `A_T`, `F_T` (including intermediate peak-prior `max`), `BWT`, `Retention Ratio`, and `null` edge cases (`stageIndex = 0`, `initial = 0`, `null` entries).
- Live browser verification passed across `/analytics` (all 6 tabs, `DEMO DATA` provenance, `Unavailable` for `EXP-105`/`EXP-106`, heatmap empty state, `CONFIGURED`/`SIMULATED`/`MEASURED` memory separation, expandable metric definitions, Statistical Analysis Readiness), `/reports` (search, empty-title validation, create `RPT-103`, section toggle/edit, live preview banner, Markdown export `rpt-103-qa-protocol-draft.md`, duplicate `RPT-104`, delete confirmation), Modules 1–7 regression checks, and `390×844` mobile layouts — **0 console errors / 0 Recharts warnings**.
- **Polish fixes applied after visual QA:**
  1. Made `RetentionHeatmap` `CardHeader` stack cleanly on mobile (`flex-col sm:flex-row`) so the experiment `<select>` never overlaps the card title at `390×844`.
  2. Increased `MemoryAnalyticsPanel` line chart top margin and set explicit `YAxis width={64}` + `tickFormatter` so `"1800 MB"` renders on a single unclipped line.
  3. Added `whitespace-nowrap` to `ReportManagementTable` `ID` cells (`RPT-101` stays single-line) and `min-w-0` on `ReportsPage` list container.

### Recommended Next Module
- **Module 9 — Settings, Local Persistence & Backend API Readiness**: connect persistence layer, lab preferences, export/import workspace snapshots, and typed API client adapters.

---

## Module 9 — Settings & Platform Integration

### Date
2026-12-27

### Scope Preserved
- Preserved Modules 1–8 design system, navigation, logo, dashboard, experiments, task sequences, models, memory lab, knowledge graph, analytics, and research reports.
- Preserved the Module 1 interactive Design System reference under `/settings?tab=design-system`.
- Strictly frontend-only: zero fake auth, fake user accounts, fake cloud sync, fake GPU detection, fake API connection status, secret storage in frontend code, backend APIs, or database persistence.

### Settings Sections Implemented (`/settings`)
1. **General** — Workspace name (updates sidebar footer live), workspace description, preferred display name (updates topbar profile button/initials live), default landing page, language, timezone, date format, and validation.
2. **Appearance** — Theme switcher (`Midnight Research Lab` locked default + complete readable `Obsidian Slate` variant), Comfortable/Compact density toggle (`data-nf-density`), live sidebar collapse sync, chart animations toggle, reduced motion override (`data-nf-reduced-motion` + OS media detection readout), and collapsed tooltip preference.
3. **Research Preferences** — Default domain, preferred evaluation metric, default random seed (validated integer >= 0), experiment repetitions (1–50), benchmark category, decimal precision, and reproducibility metadata flag.
4. **Experiment Defaults** — Live selects from `ModelsContext`, `TaskSequencesContext`, `MemoryLabContext`, and `LEARNING_METHODS`, naming convention template, graceful missing-reference warnings/fallbacks, and safe initialization inside `ExperimentForm` (never overwrites existing experiments).
5. **Model Preferences** — Preferred family, default model configuration (with deleted-reference handling), parameter format, architecture summary toggle, and continual-learning suitability toggle.
6. **Memory Preferences** — Default strategy, preferred unit (`MB`/`GB`), default budget (validated > 0), visualization style, vulnerability hints toggle, and live allocation preview toggle.
7. **Data & Storage** — Hybrid local storage mode summary (`Preferences: localStorage` / `Records: In-Memory`), approximate preferences payload byte size, live record counts across all 6 stores, separate JSON exports (`Export Configuration JSON` and `Export Demo Data JSON`), confirmation-guarded `Reset Demo Data`, and confirmation-guarded `Clear Persisted Preferences`.
8. **Integrations** — 6 honest readiness cards (**PyTorch**, **TensorFlow**, **Hugging Face**, **Local GPU Environment**, **Research Dataset Sources**, **Experiment Execution Backend**) marked `planned`, `configuration-required`, or `not-connected`, with expandable requirements and explicit zero-frontend-secrets warnings.
9. **System Information** — Accurate stack metadata, 9-module status table linking to each workspace, and explicit known-limitations summary.

### Architecture & Persistence Behavior
- `src/types/settings.ts` strictly separates `PlatformSettings` from research record types.
- `src/context/SettingsContext.tsx` persists **preferences only** under `nf-platform-settings-v1` (reusing the repository's existing `localStorage` pattern and syncing `nf-sidebar-collapsed`).
- All 6 domain contexts (`Experiments`, `TaskSequences`, `Models`, `MemoryLab`, `KnowledgeGraph`, `Reports`) expose `resetDemoData()` so resetting demo data never removes saved preferences, and clearing persisted preferences never deletes research records.
- `src/lib/settingsExport.ts` exports configuration and demo data snapshots cleanly without external dependencies.

### Known Limitations
- Research records remain in-memory only and reset on full browser reload.
- No backend API, database, authentication, cloud sync, GPU probe, dataset downloader, or training runtime is connected.
- Exported snapshots do not include server-side backups or credential storage.

### Module 9 Verification & Polish
- Live browser QA passed across all 9 Settings sections + preserved `Design System` tab (`1440×900` & `390×844` mobile with zero horizontal overflow: `382.4px <= 390px`), live workspace/display name updates, `Obsidian Slate` theme & `Compact` density toggles, live sidebar collapse sync, Experiment Defaults propagation into `/experiments/new` (without modifying existing runs), separate JSON exports (`neverforget-config-2026-12-27.json` & `neverforget-demo-data-2026-12-27.json`), confirmation-guarded resets (`Clear Persisted Preferences` preserved all 6 experiments), honest Integration statuses with Hugging Face zero-secrets warning, System Information 9-module table, and Modules 1–8 regression checks.
- **Fixes applied after QA:**
  1. Guarded controlled numeric inputs (`defaultRandomSeed`, `experimentRepetitions`, `defaultBudget`) in `SettingsPage.tsx` with `Number.isFinite(...) ? val : ''` so clearing/editing fields never triggers React `NaN` console warnings.
  2. Added `items-start` to the Integrations 2-column grid so expanding one `IntegrationCard` never stretches adjacent cards vertically.

### Recommended Next Development Phase
- **Backend & Research Engine Phase**: introduce a server API + database (PostgreSQL) replacing the 6 React Context adapters, secure backend secret/token management (e.g., Hugging Face), hardware probe agent, deterministic dataset pipeline, and PyTorch/TensorFlow continual-learning runner.

---

## Phase 2.1 — Backend Architecture & Foundation

### Date
2026-12-27

### Scope Preserved
- Preserved all completed frontend modules (Modules 1–9) untouched — zero frontend source files modified, zero frontend API integration yet (deferred to Phase 2.3).
- Strictly excluded PostgreSQL, SQLAlchemy, Alembic, Redis, Celery, Docker, Kubernetes, PyTorch, and GPU probing.

### Backend Architecture Added (`backend/`)
- `app/main.py` — FastAPI factory (`NEVERFORGET AI API` v`0.1.0`), lifespan startup/shutdown logs, configurable CORS (`http://127.0.0.1:5173`, `http://localhost:5173`, wildcards rejected), request diagnostics middleware, consistent `ErrorResponse` exception handlers, OpenAPI docs at `/docs` and `/redoc`.
- `app/core/config.py` — Centralized `pydantic-settings` configuration (`APP_NAME`, `APP_VERSION`, `APP_ENV`, `API_V1_PREFIX`, `HOST`, `PORT`, `CORS_ORIGINS`, `LOG_LEVEL`).
- `app/core/logging.py` — Python standard-library logging configuration (zero external platforms, zero sensitive payload logging).
- `app/schemas/{common.py, health.py, system.py}` — Strict Pydantic v2 response schemas.
- `app/services/system_service.py` — Dynamic UTC health builder and centralized honest Phase 2.1 capability matrix (`api_foundation: available`; `database_persistence`, `dataset_management`, `experiment_execution`, `pytorch_integration`, `gpu_execution`: `not implemented`).
- `app/api/router.py` & `app/api/routes/{health.py, system.py}` — Versioned `/api/v1` endpoints.
- `tests/{test_health.py, test_system.py}` & `pytest.ini` — Deterministic `pytest` + `TestClient` suite.
- `.env.example`, `.gitignore`, `requirements.txt`, `README.md`.

### Verification Summary
- Created local virtual environment `backend/.venv` (Python `3.14.2`, excluded via `backend/.gitignore`).
- Installed `fastapi`, `uvicorn[standard]`, `pydantic`, `pydantic-settings`, `python-dotenv`, `pytest`, and `httpx` with explicit constraints.
- Live probed `http://127.0.0.1:8000` (`GET /api/v1/health` 200, `GET /api/v1/system/info` 200, `GET /docs` 200, `GET /openapi.json` 200) and stopped cleanly.
- Verified `pytest -v` and frontend `typecheck`/`lint`/`build`.

### Known Limitations
- No database persistence, authentication, dataset management, PyTorch/TensorFlow training, or GPU execution exists yet.
- Frontend continues to use local/in-memory state until Phase 2.3 integration.
- Minor upstream notice from Starlette during pytest (`httpx` vs `httpx2` deprecation warning).

### Next Phase
- **Phase 2.2** (explicit approval required before starting).

---

## Phase 2.2 — Database Architecture & Persistent Research Records

### Date
2026-12-27

### Scope Preserved
- Preserved all completed frontend modules (Modules 1–9) untouched — zero frontend API integration yet (deferred to Phase 2.3).
- Preserved Phase 2.1 `/api/v1/health` and `/api/v1/system/info` (updating `database_persistence` honestly to `"configured"`).
- Excluded Redis, Celery, MongoDB, Docker, Kubernetes, PyTorch, and GPU execution.

### Database & API Architecture Added
- Dependencies installed: `SQLAlchemy==2.1.10`, `alembic==1.20.1`, `psycopg==3.3.11` (`psycopg-binary==3.3.11`).
- Config extended in `backend/app/core/config.py` and `.env.example` with `DATABASE_URL`, `DB_POOL_SIZE`, `DB_MAX_OVERFLOW`, `DB_POOL_TIMEOUT`, and `DB_ECHO`.
- Database layer: `app/db/base.py` (typed SQLAlchemy 2.0 `DeclarativeBase`, explicit Alembic naming convention, `JsonType` mapping to `JSONB` on PostgreSQL, UTC `TimestampMixin`) and `app/db/session.py` (sync pooled engine, session factory, `get_db()` dependency).
- ORM models (`app/models/`): `Experiment` (`draft`/`queued`/`running`/`completed`/`failed`/`cancelled`), `TaskSequence`, `ModelConfiguration`, and `ResearchRecord` (nullable FK `experiment_id -> experiments.id` with `ON DELETE SET NULL`).
- Repositories (`app/repositories/`): clean query isolation for all 4 entities.
- Schemas (`app/schemas/`): `PaginatedResponse`, strict create/update/read schemas, trimmed non-empty validation, task ordering validation, explicit `ALLOWED_STATUS_TRANSITIONS`, and `metadata` alias mapping for `ResearchRecord`.
- CRUD REST routes (`/api/v1`): `/experiments`, `/task-sequences`, `/model-configurations`, `/research-records` (`POST`, paginated `GET`, `GET /{id}`, `PATCH /{id}`, `DELETE /{id}`).
- Alembic initialized (`alembic.ini`, `alembic/env.py`, `alembic/script.py.mako`) with explicit initial migration `alembic/versions/0001_initial_research_entities.py` (no `create_all()` on startup).

### PostgreSQL Status & Known Limitations
- PostgreSQL is **not installed locally** in this environment (`psql`/`pg_isready` absent, `C:\Program Files\PostgreSQL` not present).
- Migrations were **not applied** against a live PostgreSQL server; `test_postgres_integration_connectivity` is cleanly skipped unless `TEST_DATABASE_URL` is configured.
- Isolated unit/API CRUD tests run against temporary SQLite databases with `PRAGMA foreign_keys=ON`.
- Frontend continues using local/in-memory state until Phase 2.3 integration.

### Next Phase
- **Phase 2.3** (frontend-backend integration — wait for explicit approval before starting).

---

## Phase 2.3 — Frontend–Backend Integration

### Date
2026-12-27

### Scope Preserved
- Preserved Midnight Research Lab visual identity, violet accents, locked tokens, sidebar, navigation, and page layouts.
- Zero database credentials or secrets placed in `VITE_*` variables.
- Zero execution-engine, dataset-downloader, or PyTorch training logic introduced.

### Integration Architecture Added
- `.env.example` (`VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`) and typed `src/vite-env.d.ts`.
- `src/api/client.ts` — Centralized timeout-aware `fetch` client with `ApiClientError` and structured HTTP/network error handling.
- `src/api/types.ts` — Exact mirrors of Phase 2.2 FastAPI Pydantic schemas.
- `src/api/{experiments,taskSequences,modelConfigurations,researchRecords,system}.ts` — Domain-specific CRUD services.
- `src/api/mappers.ts` — Pure bidirectional mappers packing rich UI metadata into backend JSONB fields + `computePersistedDashboardStats`.
- `src/components/ui/BackendSyncBanner.tsx` — Honest `loading` / `error` (with Retry) / `connected` status banner.
- Connected `ExperimentsContext`, `TaskSequencesContext`, `ModelsContext` (custom configs + read-only catalog), `ReportsContext`, `ExperimentDetailPage` (Edit Metadata modal + Delete confirmation), and `OverviewPage` (real persisted counts + status breakdown while keeping execution charts labeled `DEMO DATA`).
- Added root `README.md` with full-stack startup instructions and connected vs. demo-only module inventory.
- Added mocked frontend unit tests in `src/api/__tests__/apiIntegration.test.ts` (Node native `node:test`).

### Known Limitations
- PostgreSQL is not installed locally in this environment; live end-to-end persistence across backend restarts could **not** be executed against PostgreSQL here.
- Mocked unit tests verify all API services, error handling, timeouts, and dashboard counts; real PostgreSQL E2E verification requires installing/starting PostgreSQL and running `alembic upgrade head`.
- Memory Lab, Knowledge Graph, Analytics demo matrices, and Dashboard retention/forgetting charts remain clearly marked illustrative `DEMO DATA`.

### Next Phase
- **Phase 2.4** (wait for explicit approval before starting).

---

## Phase 2.4 — Dataset Infrastructure & Management

### Date
2026-12-27

### Scope Preserved
- Preserved Midnight Research Lab visual identity, sidebar/navigation conventions (added `Datasets` under `WORKSPACE`), and all Phases 2.1–2.3 functionality.
- Zero experiment execution, dataset downloading, task scheduling, PyTorch integration, or ML training introduced.

### Backend Architecture Added
- Added `python-multipart` (`0.0.37`) to `backend/requirements.txt` (plus optional `pyarrow` marker for Python `< 3.14`).
- Extended `backend/app/core/config.py` and `.env.example` with `DATASET_STORAGE_DIR`, `DATASET_MAX_UPLOAD_BYTES` (50 MiB default), and `DATASET_PREVIEW_MAX_ROWS` (50 default). Excluded `backend/storage/` in `.gitignore`.
- Added ORM models `Dataset` and `DatasetVersion` (`backend/app/models/dataset.py`), `DatasetRepository` (with reference check across `experiments` and `task_sequences`), `backend/app/schemas/dataset.py`, and explicit Alembic migration `0002_dataset_registry.py`.
- Added `dataset_storage.py` (64 KiB streaming chunks, SHA-256 on the fly, strict path-traversal guards, partial-upload cleanup), `dataset_validation.py` (CSV, JSON, JSONL, TXT, Parquet with graceful `pending` state when optional `pyarrow` is absent), and `dataset_preview.py` (strictly bounded streaming previews).
- Added `/api/v1/datasets` routes (`upload`, `/{id}/versions`, list, get, update metadata, `409`-guarded delete, bounded preview, version history) and updated `system_service.py` (`dataset_management: "configured"`).

### Frontend Architecture Added
- Extended `src/api/client.ts` to pass `FormData` without overriding `Content-Type` so browsers emit the multipart boundary automatically.
- Added `src/api/datasets.ts` and TypeScript contracts in `src/api/types.ts`.
- Added `/datasets` route (`src/pages/DatasetsPage.tsx`) featuring registry table, empty state, drag-and-drop import modal, detail modal (metadata editor, SHA-256 checksum, bounded preview viewer, immutable version history + new version upload), and safe `409`-aware delete confirmation.

### Known Limitations
- PostgreSQL is not installed locally in this environment; live PostgreSQL persistence across backend restarts could **not** be executed here (migration `0002_dataset_registry` verified via offline SQL DDL generation, and full upload/validation/versioning/preview/delete verified against isolated SQLite + temp managed filesystem).
- Optional `pyarrow` is not installed on Python `3.14.2`, so Parquet files store safely with checksums and report `validation_status: "pending"`.
- Trusted single-user local environment (authentication not yet implemented). Both PostgreSQL and `backend/storage/datasets/` must be backed up together.

### Next Phase
- **Phase 2.5** (wait for explicit approval before starting).

---

## Phase 2.5 — Experiment Orchestration & Execution Management

### Date
2026-12-29

### Scope Preserved
- Preserved Midnight Research Lab visual identity, sidebar/navigation, Modules 1–9, and Phases 2.1–2.4 behavior.
- Strictly excluded Redis, Celery, Kubernetes, distributed workers, arbitrary shell/Python execution, PyTorch training, continual-learning algorithms, GPU execution, and fabricated ML metrics.

### Backend Architecture Added
- Extended `backend/app/core/config.py` and `backend/.env.example` with `EXPERIMENT_STORAGE_DIR` (`./storage/experiments`), `MAX_CONCURRENT_RUNS` (`2`), `MAX_LOG_LINES_PER_REQUEST` (`500`), and `ORCHESTRATION_TEST_STEP_DELAY_MS` (`250`).
- Added ORM models `ExperimentRun` (`ON DELETE RESTRICT` FK to `experiments.id`, unique `(experiment_id, run_number)`), `RunStatus`, `RunLogEntry`, and `RunArtifact` (`backend/app/models/experiment_run.py`) plus explicit Alembic migration `0003_experiment_runs.py`.
- Added `ExperimentRunRepository` (`backend/app/repositories/experiment_run_repository.py`) and Pydantic schemas (`backend/app/schemas/experiment_run.py`, withholding raw server paths from `RunArtifactRead`).
- Added orchestration services:
  - `run_lifecycle.py` — explicit state machine (`queued → validating → preparing → running → completed | failed | cancelling → cancelled`) blocking invalid jumps and terminal restarts.
  - `run_artifacts.py` — path-traversal-guarded run directory layout (`storage/experiments/<exp_id>/runs/<run_id>/{logs/run.log.jsonl,artifacts/,checkpoints/}`) and SHA-256 artifact writer.
  - `run_validator.py` — pre-flight validation (experiment, JSON config, allowlisted `execution_mode="local"` & `executor_type="test_lifecycle"`, dataset existence + `valid` status + file existence + SHA-256 checksum verification, task sequence & model config references) + immutable config/environment/reproducibility snapshots (`bitwise_reproducibility_guaranteed: false`).
  - `execution_adapter.py` — abstract `ExecutionAdapter` / `ExecutionReporter` contract + safe built-in `TestLifecycleExecutor` (`is_ml_training: false`, 4 deterministic stages, optional `simulate_failure` test flag).
  - `execution_manager.py` — bounded `ThreadPoolExecutor(max_workers=MAX_CONCURRENT_RUNS)`, duplicate active run guard (`409`), concurrency limit (`429`), cooperative cancellation via `threading.Event`, and `recover_interrupted_runs()` invoked in FastAPI `lifespan`.
- Added all 8 `/api/v1` orchestration routes (`backend/app/api/routes/runs.py`), added `409 Conflict` delete protection to `DELETE /api/v1/experiments/{id}` when historical runs exist, and updated `system_service.py` (`experiment_execution: "configured"`).
- Added `backend/tests/test_orchestration.py` and updated `backend/tests/test_system.py`.

### Frontend Architecture Added
- Extended `src/api/types.ts` with Run API types; added `src/api/runs.ts` and exported from `src/api/index.ts`.
- Added `src/components/experiments/ExperimentRunsPanel.tsx` and embedded it in `src/pages/ExperimentDetailPage.tsx`:
  - Explicit `ORCHESTRATION TEST MODE — No ML Training` badge and notice.
  - `Start Test Run`, confirmation-guarded `Cancel Run`, and `Refresh` controls.
  - Active-run polling (`1500ms`) that stops strictly on terminal state or unmount.
  - Run History table and 4-tab Inspector (`Progress & Status`, `Logs`, `Artifacts`, `Reproducibility`) with zero fake ML metrics.
- Extended `src/api/__tests__/apiIntegration.test.ts` with mocked Runs API coverage.

### Known Limitations
- PostgreSQL is not installed locally in this environment; migration `0003_experiment_runs` was verified via offline SQL DDL generation (`alembic upgrade 0002_dataset_registry:0003_experiment_runs --sql`), and orchestration tests ran against isolated SQLite + temp managed storage.
- Restart recovery marks interrupted active runs as `failed` and never auto-relaunches them.
- `TestLifecycleExecutor` verifies orchestration mechanics only — real PyTorch training, continual-learning algorithms, and empirical metrics are deferred to Phase 2.6+.
- Single-user local execution manager (no distributed workers or authentication yet). Back up PostgreSQL together with `backend/storage/datasets/` and `backend/storage/experiments/`.

### Next Phase
- **Phase 2.6** (wait for explicit user approval before starting).

---

## Phase 2.6 — PyTorch Model Execution Infrastructure

### Date
2026-12-29

### Scope Preserved
- Preserved Midnight Research Lab design system, shell, navigation, Modules 1–9, and Phases 2.1–2.5.
- Integrated PyTorch strictly through Phase 2.5 `LocalExecutionManager` and `ExecutionAdapter` (no second execution engine, no arbitrary script/model imports, no TensorFlow, no fake metrics).
- **STOP after Phase 2.6:** Single-task PyTorch training/evaluation only; continual-learning retention/forgetting metrics and adaptive memory algorithms are deferred to Phase 3.

### Backend Architecture Added (`backend/app/ml/`)
- Created `backend/requirements-ml.txt` documenting CPU-safe baseline (default) and optional CUDA wheel installation.
- Added `ML_MAX_EPOCHS` (`200`), `ML_MAX_BATCH_SIZE` (`1024`), and `ML_MAX_DATASET_SAMPLES` (`50000`) to `config.py` and `.env.example`.
- `device_manager.py`: live PyTorch runtime probe (`auto`, `cpu`, `cuda`; fails fast if explicit `cuda` is unavailable; never infers CUDA from OS drivers alone).
- `random_state.py`: Python `random`, NumPy, PyTorch CPU, and CUDA RNG seeding + optional deterministic mode (`bitwise_reproducibility_guaranteed: false`).
- `base_model.py` & `model_registry.py`: explicit allowlist (`simple_mlp`, `logistic_regression`, `small_cnn`) with strict hyperparameter/task validation.
- `dataset_loader.py`: managed-storage loaders for CSV classification/regression and JSONL text classification (deterministic hashed BoW baseline), explicit `target_column` & missing-value strategy (`drop`/`mean`/`error`), SHA-256 check, row cap, deterministic seeded split, and extensible Pillow helper.
- `metrics.py`: real accuracy, macro/weighted precision/recall/F1, confusion matrix, MSE, RMSE, and MAE computed from actual model predictions.
- `checkpoint_manager.py`: pure `state_dict` `.pt` checkpoints (unique filenames, no overwrite, path-traversal guard, `weights_only=True` safe reload).
- `base_trainer.py` & `runtime.py`: reusable `PyTorchTrainer` (`CrossEntropyLoss`, `BCEWithLogitsLoss`, `MSELoss`; `SGD`, `Adam`, `AdamW`; `inference_mode` eval; per-batch cancellation) and `PyTorchExecutionAdapter`.
- Wired `executor_type="pytorch_trainer"` into `run_validator.py`, `execution_manager.py`, and `experiment_run.py` schema.
- Added `GET /api/v1/system/hardware` and `GET /api/v1/system/ml-models` (lazy-imported so `/health` and `/system/info` stay independent of `torch`); updated `system_service.py` (`pytorch_integration: "configured"`).
- Added `backend/tests/test_pytorch_runtime.py` and updated `backend/tests/test_system.py`.

### Frontend Architecture Added
- Extended `src/api/types.ts`, `src/api/system.ts` (`getSystemHardware`, `listRegisteredMlModels`), and `src/api/runs.ts` (`training_config`).
- Upgraded `src/components/experiments/ExperimentRunsPanel.tsx` with:
  - Live ML Runtime hardware strip (PyTorch version, CPU/CUDA availability, GPU name/memory if available, default device).
  - Executor switcher (`PyTorch Trainer` vs `Orchestration Test Only`) and validated training configuration form.
  - Honest `MEASURED PYTORCH RESULT` vs `TEST LIFECYCLE ONLY` badges, **Metrics & Charts** tab (Recharts Train vs Val Loss & Accuracy curves, macro/weighted metrics, RMSE/MAE, confusion matrix), and checkpoint artifact badges.
- Extended `src/api/__tests__/apiIntegration.test.ts`.

### Known Limitations
- CPU-safe PyTorch wheel installed by default; although `nvidia-smi` detects an NVIDIA GeForce RTX 3050 Laptop GPU (Driver 581.95 / CUDA 13.0 driver), `torch.cuda.is_available()` is truthfully `False` on the CPU build until a CUDA wheel is installed and verified.
- PostgreSQL is not installed locally in this environment (tests run on isolated SQLite + temp managed storage).
- JSONL text adapter uses a deterministic hashed bag-of-words baseline; multi-file image dataset ingestion is not wired yet (Pillow helper & `SmallCNN` forward pass only).
- Single-user local execution (no distributed workers or production sandboxing).

### Next Phase
- **Phase 3 — Continual Learning Research Engine** (wait for explicit user approval before starting).

---

## Phase 3.1 — Continual Learning Research Engine Architecture

### Date
2026-12-29

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–2.6, Midnight Research Lab tokens, sidebar, navigation, and Phase 2.6 PyTorch single-task execution untouched.
- Strictly architecture, interfaces, benchmark protocols, metric contracts, persistence extension, APIs, readiness UI, tests, and docs only — **zero continual-learning algorithms or adaptive memory allocation methods implemented yet.**

### Backend Added
- Modular package `backend/app/research/` (`core/`, `tasks/`, `protocols/`, `algorithms/`, `memory/`, `evaluation/`, `metrics/`, `registry/`, `schemas/`, `tests/`).
- Minimal relational extension: `ResearchEvaluation` (`backend/app/models/research_evaluation.py`) + explicit Alembic migration `0004_research_evaluations.py` linked strictly to `experiment_runs.id` (`ON DELETE CASCADE`), zero duplicated entities.
- Versioned REST routes (`backend/app/api/routes/research.py`):
  - `GET /api/v1/research/protocols`
  - `GET /api/v1/research/algorithms`
  - `GET /api/v1/research/capabilities`
  - `POST /api/v1/research/configs/validate`

### Frontend Added
- Added `src/api/researchEngine.ts` + TypeScript contracts in `src/api/types.ts`.
- Added `ResearchEnginePanel.tsx` embedded cleanly inside `ExperimentsPage.tsx` (Readiness, Protocols, Algorithms, Metric Equations, Config Validator tabs) with honest `implemented`/`contract_only`/`planned`/`unavailable` status badges and updated the outdated Phase 2.3 note.

### Documentation Added
- `docs/research/continual_learning_architecture.md`
- `docs/research/benchmark_protocol.md`
- `docs/research/metrics_definitions.md`

### Next Phase
- **Phase 3.2 — Baseline Continual Learning Algorithms** (wait for explicit user approval before starting).

---

## Phase 3.2 — Sequential Task & Dataset Infrastructure

### Date
2026-12-29

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.1, Midnight Research Lab tokens, and existing `TaskSequence`/`Dataset`/`ExperimentRun` entities without duplication.
- Strictly zero continual-learning algorithms (Naive FT, ER, EWC, LwF), replay memory, EWC/Fisher info, or adaptive memory allocation.

### Backend Added
- Extended `TaskSequence` (`sequence_version`, `scenario`, `random_seed`, `validation_status`, `validation_report`) and added `SequentialTask` (`sequential_tasks`) + `TaskSequenceMember` (`task_sequence_members`) with explicit Alembic migration `0005_sequential_tasks.py`.
- Added leak-free dataset adapters (`backend/app/research/tasks/adapters.py`): CSV/JSON/JSONL loading, split-before-fit `FittedPreprocessor` (train-only imputation/standardization/one-hot vocab), target-leakage rejection, and separated `TaskSplitBundle` (`get_test_features()` vs `get_test_split_for_evaluation()`).
- Added `sequence_validator.py` (Class-IL disjoint classes, Domain-IL shared label space, Task-IL task identity, feature-dim consistency, dataset checksum provenance) and `execution_context.py` (`SequentialExecutionContext` preserving shared state without auto-reinit + checkpoint/recovery serialization).
- Added `/api/v1/tasks` (`POST`, `GET`, `GET /{id}`, `PATCH /{id}`, `GET /{id}/preview`) and `/api/v1/task-sequences/{id}/{members,tasks,validate,validation-report}`.

### Frontend Added
- Added `src/api/sequentialTasks.ts` + TypeScript contracts.
- Added `SequentialTasksWorkbench.tsx` embedded cleanly in `TaskSequencesPage.tsx` (dataset-backed task creation, ordered sequence membership with move up/down, scenario/seed config, remote validation report with SHA-256 provenance).

### Documentation Added
- `docs/research/sequential_tasks.md`
- `docs/research/task_sequence_protocol.md`
- `docs/research/dataset_adapters.md`

### Next Phase
- **Phase 3.3** (wait for explicit user approval before starting).

---

## Phase 3.3 — Naive Fine-tuning Baseline

### Date
2026-12-29

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.2, Midnight Research Lab design tokens, and existing orchestration/dataset/sequence tables without duplication.
- Implemented **only** `naive_finetuning`. Experience Replay, EWC, LwF, and adaptive memory allocation remain planned (`implemented=False`).

### Backend Added
- `backend/app/research/algorithms/naive_finetuning.py`: `NaiveFineTuningAlgorithm` (`v1.0.0`) — single model init, preserved weights across tasks, `fresh_optimizer_per_task`, read-only `inference_mode` eval, zero stored samples, safe `state_dict` snapshots.
- Registered canonical ID `naive_finetuning` (`status="implemented"`, `implemented=True`) in `algorithms/interface.py` and updated `research_registry.py` (`phase="3.3"`, `executable_now=True` for `naive_finetuning`).
- `backend/app/research/evaluation/sequential_runner.py`: `SequentialBaselineExecutionAdapter` wired into Phase 2.5 `LocalExecutionManager` under `executor_type="sequential_cl"`; persists `ResearchEvaluation` rows, task-boundary `.pt` checkpoints, `evaluation_matrix.json`, `per_task_training_history.json`, and `sequence_execution_context.json`.
- Extended `experiment_run.py` schema (`SequentialRunConfigRequest`), `run_validator.py`, `execution_manager.py`, and `runs.py` (`GET /api/v1/runs/{run_id}/evaluation`).

### Frontend Added
- Extended `src/api/types.ts` and `src/api/runs.ts` (`getRunEvaluation`).
- Added `SequentialBaselinePanel.tsx` embedded in `ExperimentDetailPage.tsx` (validated sequence launcher, Evaluation Matrix table, Per-Task Train/Val Curves, `A_T`/`BWT_T`/`F_T` metrics tab, explicit `Measured Sequential Result` badge).

### Documentation Added
- `docs/research/algorithms/naive_finetuning.md`
- `docs/research/experiments/naive_finetuning_validation.md`

### Next Phase
- **Phase 3.4** (wait for explicit user approval before starting).

---

## Phase 3.4 — Experience Replay Baseline

### Date
2026-12-29

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.3, Midnight Research Lab tokens, and `fresh_optimizer_per_task` fairness parity with `naive_finetuning`.
- Implemented **only** `experience_replay`. EWC, LwF, and adaptive memory allocation remain planned (`implemented=False`).

### Backend Added
- `backend/app/research/memory/replay_buffer.py`: bounded `ReplayBuffer` implementing `MemoryStrategyInterface` with `reservoir_sampling` (Algorithm R) and `random_per_task` balanced quota, strict capacity/schema checks, no silent oversampling, byte accounting, and pure-tensor `weights_only=True` serialization.
- `backend/app/research/algorithms/experience_replay.py`: `ExperienceReplayAlgorithm` (`v1.0.0`) reusing Phase 2.6/3.3 helpers; empty-buffer parity on Task 0; eval strictly read-only.
- Registered `experience_replay` (`status="implemented"`, `implemented=True`) in `algorithms/interface.py` and updated `research_registry.py` (`phase="3.4"`).
- Extended `SequentialRunConfigRequest`, `run_validator.py`, and `sequential_runner.py` to execute ER, persist replay buffer state inside task-boundary checkpoints, and record full memory telemetry (`max_capacity`, `occupancy`, `per_task_counts`, `total_replayed_samples`, `estimated_bytes`).

### Frontend Added
- Extended `ApiSequentialRunConfig` and upgraded `SequentialBaselinePanel.tsx` with ER selector/config (`memory_capacity`, `selection_strategy`, `replay_ratio`, `replay_batch_size`) and **Memory Utilization** tab (configured capacity vs actual occupancy + Recharts stored-examples-by-task bar chart).

### Documentation Added
- `docs/research/algorithms/experience_replay.md`
- `docs/research/experiments/experience_replay_validation.md`

### Next Phase
- **Phase 3.5** (wait for explicit user approval before starting).

---

## Phase 3.5 — Elastic Weight Consolidation (EWC)

### Date
2026-12-29

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.4, Midnight Research Lab tokens, existing orchestration, and `fresh_optimizer_per_task` fairness parity with `naive_finetuning` and `experience_replay`.
- Implemented **only** `ewc` (`separate` and `online` variants). LwF and adaptive memory allocation remain planned (`implemented=False`).
- No new database migration required (`0005_sequential_tasks` remains Alembic head).

### Backend Added
- `backend/app/research/algorithms/ewc.py`: `EWCAlgorithm` (`v1.0.0`) with per-example diagonal empirical Fisher from **training data only**, mode preservation (`eval()` restored via `finally`), frozen/unused parameter handling, autograd-detached anchors, explicit classification-only enforcement (`EWCError` on regression), safe `weights_only=True` tensor state snapshots with shape/name validation, and honest byte accounting (`samples_stored=0`, `estimated_bytes=ewc_state_bytes()`).
- Registered `ewc` (`status="implemented"`, `implemented=True`) in `algorithms/interface.py` and updated `research_registry.py` (`engine_version="0.4.0"`, `phase="3.5"`).
- Wired `ewc` into `SequentialRunConfigRequest` (`ewc_strategy`, `ewc_lambda`, `fisher_samples`, `online_decay`), `run_validator.py` (including regression sequence rejection), and `sequential_runner.py` (persisting `ewc_state` into task-boundary checkpoints, `ResearchEvaluation.protocol_snapshot`, and `result_summary`).
- Added `backend/tests/test_ewc.py` covering manual Fisher equality, zero Task-0 penalty, detached anchor autograd gradients, `O(T)` separate vs `O(1)` online memory growth, frozen params, regression rejection (unit + HTTP 400), eval isolation, cancellation, checkpoint shape validation, and end-to-end API runs (`separate` & `online` with `fisher_samples=16`).
- Updated stale `ewc` planned assertions in `test_research_engine.py` and `test_naive_finetuning.py` (to `lwf`).

### Frontend Added
- Extended `ApiSequentialRunConfig` in `src/api/types.ts` with `'ewc'`, `ewc_strategy`, `ewc_lambda`, `fisher_samples`, and `online_decay`.
- Upgraded `src/components/experiments/SequentialBaselinePanel.tsx` with EWC selector, conditional config inputs (`online_decay` shown only for `online`), per-task `ewc_penalty` curve overlay, and measured Fisher telemetry table (`num_samples_used`, `fisher_mean`, `fisher_max`, `estimation_seconds`, stored snapshots, tracked params, last penalty).

### Documentation Added
- `docs/research/algorithms/ewc.md`
- `docs/research/experiments/ewc_validation.md` (honestly reporting empirical Fisher saturation on separable Class-IL plus non-saturated Class-IL and Domain-IL suites vs Naive FT and ER).

### Next Phase
- **Phase 3.6** (wait for explicit user approval before starting).

---

## Phase 3.6 — Learning without Forgetting (LwF)

### Date
2026-12-29

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.5, Midnight Research Lab tokens, existing orchestration, and `fresh_optimizer_per_task` fairness parity across all four algorithms.
- Implemented **only** `learning_without_forgetting` (with zero historical exemplars and zero adaptive memory allocation).
- No new database migration required (`0005_sequential_tasks` remains Alembic head).

### Backend Added
- `backend/app/research/algorithms/lwf.py`: `LearningWithoutForgettingAlgorithm` (`v1.0.0`) + `compute_distillation_loss` (`L_KD = T^2 * KL(p_teacher^T || p_student^T)`, `reduction="batchmean"`, detached teacher logits, frozen `eval()` teacher snapshot). Explicitly supports shared-output classification (`domain_incremental` and identical-label `task_incremental`), rejects disjoint `class_incremental`, `regression`, and mismatched class semantics (`LwFError` / HTTP `400`).
- Replaced `"lwf"` placeholder with canonical `"learning_without_forgetting"` (`status="implemented"`, `implemented=True`) in `algorithms/interface.py` and updated `research_registry.py` (`engine_version="0.5.0"`, `phase="3.6"`).
- Wired `temperature` and `distill_weight` into `SequentialRunConfigRequest`, `run_validator.py`, and `sequential_runner.py` (recording `student_checkpoint_name`, `teacher_checkpoint_name`, loss decomposition, and pure-tensor `lwf_state` inside `weights_only=True` checkpoints).
- Added `backend/tests/test_lwf.py` and updated stale assertions in `test_research_engine.py` and `test_naive_finetuning.py`.

### Frontend Added
- Extended `ApiSequentialRunConfig` in `src/api/types.ts` with `'learning_without_forgetting'`, `temperature`, and `distill_weight`.
- Upgraded `src/components/experiments/SequentialBaselinePanel.tsx` with LwF selector, config inputs, per-task `distill_loss`/`total_loss` chart overlays, teacher/student checkpoint labels, and measured `Teacher–Student & Memory` telemetry tab.

### Documentation Added
- `docs/research/algorithms/learning_without_forgetting.md`
- `docs/research/experiments/lwf_validation.md` (4-way controlled 3-seed Domain-IL validation across Naive FT, ER, EWC, and LwF `T/α` sweep).

### Next Phase
- **Phase 3.7** (wait for explicit user approval before starting).

---

## Phase 3.7 — Unified Evaluation & Scientific Comparison

### Date
2026-12-29

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.6, Midnight Research Lab tokens, all 4 implemented algorithms, and `0005_sequential_tasks` Alembic head.
- Adaptive memory allocation remains strictly `planned` and unimplemented.

### Backend Added
- Installed `scipy 1.18.1` (added to `requirements-ml.txt`).
- Fixed evaluation inconsistencies: added `r2` (zero-variance safe) and `normalized_score = 1/(1+RMSE)` in `app/ml/metrics.py`; recorded regression `normalized_score_matrix`/`r2_matrix`, separated `training_duration_seconds` vs `evaluation_duration_seconds`, and separated `replay_memory_bytes`/`ewc_state_bytes`/`teacher_state_bytes`/`checkpoint_bytes_total` in `sequential_runner.py`.
- Extended `app/research/metrics/definitions.py` with `validate_evaluation_matrix`, `compute_retention_per_task`/`compute_retention_measure`, metric-direction orientation, and `compute_metric_bundle` with explicit `status`/`reason` (never substitutes `None` with `0.0`).
- Added `statistical_analysis.py` (`scipy.stats` paired t-test, Wilcoxon signed-rank, Student's t CI, Cohen's `d_z`, Shapiro–Wilk, Holm–Bonferroni correction), `comparison_validator.py`, `benchmarks.py` (3 reproducible synthetic benchmarks, zero external downloads), and `report_generator.py` (13-section JSON + CSV export).
- Added `/api/v1/evaluation/*` routes (`benchmarks`, `metrics/compute`, `comparisons/validate`, background `benchmarks/run`, `benchmarks/jobs`, `export?format=json|csv`) and bumped `research_registry.py` (`engine_version="0.6.0"`, `phase="3.7"`).
- Added `backend/tests/test_unified_evaluation.py` and updated `test_research_engine.py`.

### Frontend Added
- Added `src/api/evaluation.ts` and `src/components/analytics/ScientificBenchmarkPanel.tsx` as the `Live Benchmark Lab` tab in `AnalyticsPage.tsx` (strictly separating measured repeated-seed benchmark results from existing `DEMO DATA` tabs, with heatmap matrices, comparison/resource Recharts bar charts, Holm–Bonferroni paired table, fair comparison badge, and JSON/CSV export links).

### Documentation Added
- `docs/research/evaluation_framework.md`
- `docs/research/continual_learning_metrics.md`
- `docs/research/statistical_analysis.md`
- `docs/research/fair_comparison_protocol.md`

### Next Phase
- **Phase 3.8** (wait for explicit user approval before starting).

---

## Phase 3.8 — Risk-Aware Adaptive Memory Allocation (RAAMA)

### Date
2026-12-30

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.7, Midnight Research Lab tokens, all 4 existing baselines, `fresh_optimizer_per_task` fairness parity, and `0005_sequential_tasks` Alembic head.
- Positioned strictly as an **experimental hypothesis** with zero novelty or superiority claims.

### Literature & Backend Added
- Literature review: `docs/research/literature/adaptive_memory_allocation_review.md` citing primary papers (Vitter 1985, Chaudhry et al. ER/A-GEM/HAL, GEM, MIR, GSS, ASER, DER/DER++, Toneva et al. 2019, Bang et al. Rainbow Memory 2021).
- `backend/app/research/memory/adaptive_allocation.py`: `AblationConfig`, `ForgettingRiskEstimator` (retained-probe degradation proxy, EMA smoothing, optional task age, higher/lower direction support), `UniformAllocationPolicy`, `RiskAwareAllocationPolicy`, and `RandomAllocationPolicy` with bounded largest-remainder integer allocation (`Σ b_t ≤ B`).
- Extended existing `ReplayBuffer` (`get_task_slice`, `rebalance_to_quotas`, `insert_task_with_quota`, eviction/insertion tracking, temp byte accounting, NO hidden candidate pool).
- Added `backend/app/research/algorithms/raama.py` (`risk_aware_adaptive_memory` v1.0.0) and registered across `interface.py`, `research_registry.py` (`engine_version="0.7.0"`, `phase="3.8"`), `experiment_run.py`, `run_validator.py`, `sequential_runner.py`, `benchmarks.py` (added `synthetic_domain_il_heterogeneous_3task`), and `evaluation.py`.
- Added `backend/tests/test_raama.py` and updated `test_research_engine.py` & `test_unified_evaluation.py`.

### Frontend Added
- Extended `src/api/types.ts`, `SequentialBaselinePanel.tsx` (`RAAMA` selector, ablation inputs, `Adaptive Risk & Allocation` telemetry tab with proxy disclaimer, inserted/evicted counts, probe/rebalance timings, and allocation-history explanations), and `ScientificBenchmarkPanel.tsx`.

### Documentation Added
- `docs/research/literature/adaptive_memory_allocation_review.md`
- `docs/research/algorithms/risk_aware_adaptive_memory.md`
- `docs/research/experiments/adaptive_memory_validation.md`
- `docs/research/experiments/adaptive_memory_ablations.md`

### Next Phase
- **Phase 3.9** (wait for explicit user approval before starting).

---

## Phase 3.9 — Ablation, Robustness & Research Validation

### Date
2026-12-30

### Scope Preserved
- Preserved Modules 1–9, Phases 2.1–3.8, Midnight Research Lab tokens, all 5 implemented algorithms (`naive_finetuning`, `experience_replay`, `ewc`, `learning_without_forgetting`, `risk_aware_adaptive_memory`), `fresh_optimizer_per_task` fairness parity, and `0005_sequential_tasks` Alembic head.
- Enforced strict scientific rigor: no novelty/superiority claims, no hidden replay pools, strictly causal risk validation (`stage 1 -> stage 2`), task-order permutations analyzed separately from random seeds, and full disclosure of negative/inconclusive results.

### Backend Added
- `backend/app/research/evaluation/validation_suite.py`: `RESEARCH_QUESTIONS` (`RQ1`–`RQ7`), `ExperimentMatrixSpec`, `generate_task_orderings()`, `preview_experiment_matrix()` (`max_auto_runs=200` guard), `validate_risk_estimator_causally()` (Spearman ρ, Pearson r, top-1 risk hit rate, uncalibrated-proxy disclaimer), `analyze_failures()` (6 structured failure modes), `build_validation_report()` (16-section JSON report), and `validation_report_to_csv()`.
- Updated `backend/app/research/evaluation/__init__.py` and `backend/app/research/registry/research_registry.py` (`engine_version="0.8.0"`, `phase="3.9"`).
- Added `backend/app/api/routes/validation.py` (registered in `router.py`): `GET /evaluation/validation/research-questions`, `GET /evaluation/validation/task-orders/{num_tasks}`, `POST /evaluation/validation/matrix/preview`, `POST /evaluation/validation/risk-estimator/validate-causal`, and `POST /evaluation/validation/failure-analysis`.
- Added `backend/tests/test_validation_suite.py` (5 deterministic unit & API tests) and updated `test_research_engine.py` (`phase == "3.9"`).

### Frontend Added
- Added `src/components/analytics/ValidationSuitePanel.tsx` (exported in `src/components/analytics/index.ts`), mounted as the `Validation & Robustness` tab in `src/pages/AnalyticsPage.tsx`.

### Empirical Validation Executed (`208` completed runs, `0` failed)
- Canonical report: `scratch/phase39_report.json` (`synthetic_domain_il_heterogeneous_3task`, CPU-only `torch 2.16.0+cpu`, `cuda_available: false`).
- **Study A (`B=30`, `n=8`):** `er_uniform_30` (`0.7052 ± 0.0458`) and `er_reservoir_30` (`0.7052 ± 0.0411`) outperformed `raama_risk_30` (`0.6833 ± 0.0882`, `p_holm=1.0`, Wilcoxon `p=0.4609`, `d_z=0.3734`), `lwf_T2_a0.5` (`0.6625 ± 0.0622`), `ewc_sep_100` (`0.5740 ± 0.0561`), and `naive_finetuning` (`0.5583 ± 0.0330`).
- **Study B (`B ∈ {12, 24, 48, 72}`, `n=5`):** RAAMA trailed static baselines at `B=12, 24` (`0.6883`, `0.7150`) and nudged ahead descriptively at `B=48, 72` (`0.7450`, `0.7433`) while losing `4.4–13.3%` capacity to irreversible eviction.
- **Study C (`4` orders, `n=5`, separate from seeds):** RAAMA range `0.0467` vs Uniform `0.0450`; rank order identical across both methods.
- **Study D (`12` ablations, `n=5`):** `uniform_control` and `no_risk_estimation` tied at `0.7350 ± 0.0149` (best); `full_raama` `0.7267 ± 0.0599`; `update_freq_2` and `no_rebalancing` dropped to `0.6783 ± 0.0488`.
- **Study E (causal `stage 1 -> 2`, `n=16`):** Spearman `ρ=0.4527` (`p=0.0783`), Pearson `r=0.4321` (`p=0.0946`), top-1 hit rate `0.875` (`7/8`).
- **Study F (failure detector):** `3` signals raised (`underperforms_uniform`, `eviction_irreversibility_under_utilization`, `high_seed_instability`).

### Documentation Added
- `docs/research/validation/research_questions.md`
- `docs/research/validation/experimental_design.md`
- `docs/research/validation/ablation_studies.md`
- `docs/research/validation/robustness_analysis.md`
- `docs/research/validation/failure_analysis.md`
- `docs/research/validation/final_validation_report.md`

### Verification
- Backend `pytest`: **73 passed, 1 skipped, 1 warning** (`test_postgres_integration_connectivity` skipped; PostgreSQL not installed locally).
- Frontend: `15/15` API tests passed, `typecheck` 0 errors, `lint` 0 errors/0 warnings, `build` succeeded.

### Next Phase
- **STOP after Phase 3.9** (await explicit user approval before starting Phase 3.10).

---

## Phase 4.1 — Research Audit & Publication Readiness

### Date
2026-12-30

### Scope Preserved
- Strict audit-and-documentation phase: **zero** algorithm changes, **zero** RAAMA methodology changes, **zero** new algorithms, **zero** fabricated results, and **zero** deleted artifacts.
- Audited actual source code across backend (`api/`, `ml/`, `research/`, `services/`), frontend (`src/pages/AnalyticsPage.tsx`, `src/components/analytics/*`), tests, migrations, literature review, and `scratch/phase39_report.json`.

### Key Verified Findings
- **Overall Publication Readiness:** **Major work needed.**
- **RAAMA Hypothesis Verdict:** **Inconclusive / unsupported at tight budgets (`B ≤ 30`)** — `0.6833 ± 0.0882` vs Uniform `0.7052 ± 0.0458` (`p_holm=1.0`, lost 5/8 seeds) with `4.4–13.3%` irreversible eviction loss.
- **Concrete Code Defects Found (unmodified during audit):**
  - `C1`: `raama.py` L401–L421 forces Task 0 to take 100% of `B`, confounding `no_rebalancing` and `update_freq_2` ablations (Tasks 1–2 receive 0 slots).
  - `C2`: `comparison_validator.py` L96–L108 and `sequential_runner.py` L821–L833 mislabel RAAMA metadata; `sequential_runner.py` L338–L353 omits `epsilon`.
  - `C3`: `replay_buffer.py` L398–L427 and `raama.py` L534–L549 omit `_rng` / `_policy_rng` (and RAAMA replay fields) during checkpoint deserialization.
  - `C4`: `sequential_runner.py` L754 writes `eval_matrix.values` (all `None` for regression) into `ResearchEvaluation.evaluation_matrix`.
- **Evidence & Reproducibility Gaps:** Zero persisted DB/checkpoint/CSV artifacts inside `<REPO_ROOT>`; no Git repository; PostgreSQL absent locally; CPU-only `torch 2.16.0+cpu`; synthetic-only `R^4` benchmarks (`T ≤ 3`); untuned baselines; missing modern replay baselines (MIR/DER++/CBRS); incomplete literature review (11 unverified entries, missing EWC/LwF/iCaRL/CBRS/CL surveys/empirical Fisher critique).

### Documentation Added
- `docs/research/publication/repository_audit.md`
- `docs/research/publication/algorithm_audit.md`
- `docs/research/publication/experimental_evidence_audit.md`
- `docs/research/publication/reproducibility_audit.md`
- `docs/research/publication/raama_contribution_assessment.md`
- `docs/research/publication/publication_readiness_report.md`
- `docs/research/publication/research_action_plan.md`

### Frontend Added (Read-only Audit View)
- `src/components/analytics/PublicationReadinessPanel.tsx` (exported in `src/components/analytics/index.ts`), mounted as the `Publication Audit` tab in `src/pages/AnalyticsPage.tsx` (zero fake readiness percentages).

### Next Phase
- **STOP after Phase 4.1** (await explicit user approval before fixing C1–C4 or starting paper drafting / next phase).

---

## Phase 4.2 — Research Gap, Literature Positioning & Contribution Refinement

### Date
2026-12-30

### Scope Preserved
- Pure research-analysis & documentation phase: **zero** algorithm modifications, **zero** fabricated citations, **zero** novelty/superiority claims, **zero** altered experiment records, and **no** paper drafting initiated.

### Literature Verified
- Externally verified **27 primary continual-learning, replay, adaptive-memory, and Fisher-critique references** via live web search (replacing the unverified 11-entry Phase 3.8 list).
- Key bibliographic corrections caught: **HAL** (`arXiv:2002.08165`) is **AAAI 2021** (not 2020); **De Lange et al.** TPAMI print is **2022** (Vol. 44, No. 7; Early Access 2021).
- Added critical positioning anchors including **AMR** (Smith et al., 2024 CVPRW — abundant-memory MAB Boltzmann sampling), **CBRS** (Chrysakis & Moens, 2020 ICML), **iCaRL** (Rebuffi et al., 2017 CVPR), **GDumb** (Prabhu et al., 2020 ECCV), **OCS** (Yoon et al., 2022 ICLR), **Riemannian Walk** (Chaudhry et al., 2018 ECCV), **Kunstner et al.** (2019 NeurIPS empirical Fisher critique), and **van de Ven et al.** (2022 *Nature Machine Intelligence*).

### Documentation Added
- `docs/research/publication/related_work_review.md`
- `docs/research/publication/related_methods_comparison.md`
- `docs/research/publication/research_gap_analysis.md`
- `docs/research/publication/refined_research_questions.md`
- `docs/research/publication/contribution_statement.md`
- `docs/research/publication/evidence_requirements.md`
- `docs/research/publication/research_positioning.md`

### Key Positioning Outcome
- Reframed RAAMA honestly from a "novel algorithm" into an **empirical / boundary-condition testbed** examining strict fixed-storage (`no-hidden-pool`), gradient-free task-level forgetting-risk quota reallocation vs static Uniform/Reservoir/CBRS and gradient-based MIR/DER++.
- Verdict: **NOT ready for paper outlining** until `C1`–`C4`, Git/artifact archiving (`M1`/`H4`), real multi-task benchmarks (`H1`, `T ≥ 5–10`), tuned baselines + CBRS/DER++/MIR (`H2`), and `n ≥ 15` powered suites (`H3`) are complete.

### Next Phase
- **STOP after Phase 4.2** (await explicit user approval before fixing `C1`–`C4`, adding real benchmarks, or outlining the paper).

---

## Phase 4.3 — Research Paper Structure & Technical Manuscript Drafting

### Date
2026-12-30

### Scope Preserved
- Strict academic writing & documentation phase: **zero** algorithm changes, **zero** frontend changes, **zero** fabricated numbers/citations, **zero** novelty/superiority claims, and **zero** hidden negative results.

### Deliverables Created
- `docs/research/publication/manuscript.md` — Complete 9-section provisional technical manuscript matching actual `raama.py` & `adaptive_allocation.py` equations, pseudocode, complexity analysis, exact `phase39_report.json` tables, `[EXPERIMENT REQUIRED]` placeholders, known `C1`–`C4` disclosures, and 27 verified references.
- `docs/research/publication/abstract.md` — Standalone provisional abstract.
- `docs/research/publication/figure_and_table_plan.md` — 7 figures & 8 tables plan with source traceability.
- `docs/research/publication/manuscript_review.md` — 10-dimension academic quality review & inconsistencies flagged.
- `docs/research/publication/remaining_manuscript_requirements.md` — Actionable checklist before submission.
- `docs/research/publication/latex/{main.tex,references.bib,README.md}` — Standard `article` class LaTeX draft & 27-entry BibTeX (explicitly not claiming venue template compliance; local LaTeX compilation not verified).

### Next Phase
- **STOP after Phase 4.3** (do **not** submit or claim publication readiness; await approval before fixing `C1`–`C4` or running real benchmarks).

---

## Phase 4.4 — Publication-Quality Research Figures & Results Visualization

### Date
2026-12-30

### Scope Preserved
- Zero algorithm changes, zero historical experiment mutations, zero fabricated data, zero frontend redesign.
- Installed `matplotlib 3.11.2` in `backend/.venv` (added to `backend/requirements-ml.txt`).

### Backend Added
- Modular package `backend/app/research/publication/`:
  - `schemas/provenance.py` (`FigureProvenance`, `PendingFigureSpec`, `GeneratedAssetResult`)
  - `statistics/aggregation.py` (within-seed repeat collapsing, missing-safe `None`/`NaN`/`Inf` exclusion)
  - `visualization/style.py` (Okabe–Ito colorblind-safe palette + grayscale-distinct markers/linestyles/hatches, `Agg` backend)
  - `export/writers.py` (PDF, SVG, 300-DPI PNG, CSV, JSON provenance, Markdown, LaTeX `booktabs`)
  - `figures/generators.py` (`fig1`, `fig2`, `fig4`–`fig8` + honest `PendingFigureSpec` for `fig3`, `fig9`)
  - `tables/generators.py` (all 6 tables in `.md`, `.tex`, `.csv`)
  - `pipeline.py` (CLI-invocable deterministic generator)
  - `tests/test_publication_visualization.py` (test fixtures strictly confined to `tmp_path`)

### Outputs Generated (`docs/research/publication/`)
- **7 figures** (`figures/`): `fig1`, `fig2` (`conceptual`), `fig4`, `fig5`, `fig6`, `fig7` (`[C1!]` hatched), `fig8` (PDF + SVG + 300-DPI PNG + CSV + `_provenance.json`).
- **2 figures withheld honestly** (`pending_figures_manifest.json`): `fig3` (no per-stage `A_0, A_1` in JSON) and `fig9` (no raw per-task risk/quota series in JSON).
- **6 tables** (`tables/`): `table1`–`table6` in `.md`, `.tex`, `.csv`.

### Documentation Added & Updated
- `docs/research/publication/visualization_standards.md`
- `docs/research/publication/figure_generation_guide.md`
- `docs/research/publication/figure_data_provenance.md`
- `docs/research/publication/visualization_validation_report.md`
- Updated `docs/research/publication/figure_and_table_plan.md`.

### Next Phase
- **STOP after Phase 4.4** (await explicit approval before proceeding to `C1`–`C4` fixes, real benchmarks, or submission preparation).

---

## Phase 4.5 — Final Scientific Validation & Submission Readiness

### Date
2026-12-30

### Scope Preserved
- Strict final audit-and-validation phase: **zero** algorithm modifications, **zero** fabricated evidence, **zero** historical data edits, **zero** hidden negative findings, and **zero** forced positivity.

### Verified Checks
- Cross-checked `scratch/phase39_report.json` against `table1`, `table3`, `table4` (`[C1!]` flags), `fig4` CSV, and recomputed all 15 Holm–Bonferroni step-down adjustments (**`0` mismatches**).
- Confirmed **prior defects `C1`–`C4` remain unresolved** (Phases 4.1–4.4 were non-editing phases).
- Newly verified exact **Smith et al. (2024, AMR)** identifiers: `arXiv:2404.12526`, CVPR 2024 Workshops (`CLCV`), pp. `3605–3615`.
- Noted newly surfaced reproducibility gap: `phase39_report.json` stores aggregates only (missing raw per-seed `A_2`/`F_2` vectors).

### Deliverables Created
- `docs/research/publication/final_algorithm_validation.md`
- `docs/research/publication/final_experiment_validation.md`
- `docs/research/publication/final_statistical_review.md`
- `docs/research/publication/final_citation_audit.md`
- `docs/research/publication/final_claim_audit.md`
- `docs/research/publication/reproducibility_package_checklist.md`
- `docs/research/publication/submission_readiness_report.md`
- `docs/research/publication/final_research_action_plan.md`

### Final Submission-Readiness Verdict
- **`Not ready`** — important scientific, experimental (`synthetic R^4`, `T <= 3`, CPU-only, missing CBRS/DER++/MIR), statistical (`n=8` underpowered), reproducibility (no Git/archive, missing per-seed vectors), and `C1`–`C4` technical gaps remain.

### Next Phase
- **STOP after Phase 4.5** (await explicit user approval before starting `P0` fixes or real-benchmark phases).

---

## Phase 5.1 — Repository Cleanup & Open-Source Engineering Standards

### Date
2026-12-30

### Scope Preserved
- Kept existing root Vite frontend layout intact (zero risky file moves or import breaks).
- Zero changes to algorithm math, DB schemas, historical research artifacts, or Midnight Research Lab UI design.
- `LICENSE` intentionally **not** created pending owner's explicit licensing choice.

### Added & Updated
- Root open-source standards: `.gitignore`, `.gitattributes`, `.editorconfig`, `CONTRIBUTING.md`.
- GitHub automation & templates: `.github/workflows/ci.yml` (CPU-safe frontend + backend checks, zero secrets, `permissions: contents: read`), `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/research_issue.md`.
- Python tooling config: `backend/pyproject.toml` (Ruff, Pytest, MyPy configuration).
- `package.json`: added `"test:api"` convenience script (zero dependency changes).
- Development documentation (`docs/development/`): `repository_structure.md`, `development_standards.md`, `environment_configuration.md`, `testing_guide.md`, `security_notes.md`.

### Security & Hygiene Audit
- Confirmed zero `pickle.`, Python `eval(`, `exec(`, `shell=True`, `weights_only=False`, `yaml.load(`, `dangerouslySetInnerHTML`, `console.log`, `TODO`/`FIXME`, or hardcoded secrets.
- Only one `print()` in backend (`app/research/publication/pipeline.py:49` CLI JSON output).
- Documented local single-user auth absence, unencrypted local dataset storage, local paths in historical provenance files, and unrun `npm audit`/`pip-audit` honestly in `docs/development/security_notes.md`.

### Next Phase
- **STOP after Phase 5.1** (do **not** publish repository or create a public release without explicit approval).

---

## Phase 5.2 — Professional README, Documentation & GitHub Presentation

### Date
2026-12-30

### Scope Preserved
- Zero source-code changes to frontend or backend logic, algorithms, DB schemas, or historical experiment/audit artifacts.
- No fake badges, GitHub stars, CI passing shields, fabricated screenshots, or invented `LICENSE` added.
- Did **not** initialize Git, publish the repository, or create a release.

### Added & Updated
- **Vector presentation assets (`docs/assets/`):** `banner.svg`, `system_architecture.svg`, `raama_workflow.svg` (Midnight Research Lab palette `#090D18`, `#101729`, `#151E31`, `#29334A`, `#9275FF`, `#45D5D0`, `#F4F5FC`; purely conceptual schematics, zero fake charts or metrics).
- **Root `README.md`:** refreshed from outdated Phase 2.5/2.6 copy to full GitHub-ready presentation covering identity, verified badges, overview, implemented vs. demo-only capabilities, RAAMA methodology & exploratory Phase 3.9 results (`Not ready` verdict + `C1`–`C4` defects), Mermaid architecture diagram, verified tech stack, Windows PowerShell & Linux/macOS setup, usage guide, roadmap, contributing, and pending license note.
- **Structured documentation suite (12 new files):**
  - `docs/README.md`
  - `docs/architecture/{system_overview,data_flow,research_engine}.md`
  - `docs/research/{README,raama_overview}.md`
  - `docs/development/{quick_start,troubleshooting}.md`
  - `docs/user_guide/{README,experiments,datasets,results}.md`

### Verification
- Automated Python integrity check verified **13 Markdown files** and **3 SVGs**: `0` broken relative links/image paths, `0` Mermaid fence/HTML issues, `0` local absolute paths/secrets, and valid SVG XML.
- Updated `docs/architecture/research_engine.md` relative link path to `../research/algorithms/naive_finetuning.md` cleanly.

### Next Phase
- **STOP after Phase 5.2** (await owner decisions on repository `LICENSE`, Git initialization/hosting, and resolving audit defects `C1`–`C4`).

---

## Phase 5.3 — Product Demo, Screenshots & Research Showcase

### Date
2026-12-30

### Scope Preserved
- Zero frontend/backend source-code changes, algorithm changes, DB schema edits, or fabricated metrics/screenshots/videos.
- Temporary Vite (`5173`) and scratch SQLite-backed FastAPI (`8000`) daemons stopped cleanly after screenshot capture.

### Added & Updated
- **Repeatable CPU demo (`scripts/run_demo.py`):** deterministic single-seed (`42`) 6-configuration execution on `synthetic_domain_il_heterogeneous_3task` (`SimpleMLP [32, 16]`, `B=30`, `torch 2.16.0+cpu`, **`2.559 s` total**). Fixed `mem["samples_stored"]` readout so exact fill counts (`er_uniform: 30/30`, `raama_experimental: 29/30` — `{"het_t0": 17, "het_t1": 9, "het_t2": 3}`) are reported. Generated `examples/demo_run/{demo_config.json,demo_results.json,demo_report.md,datasets/demo_het_t{0,1,2}.csv}`.
- **Real `1440×900` application screenshots (`docs/assets/screenshots/`):** captured 8 clean verified screens (`01_dashboard.png`–`08_reports.png`) + honest index `docs/assets/screenshots/README.md`.
- **Demo documentation & video script (`docs/demo/`):** `README.md`, `demo_walkthrough.md` (incl. adapted Mermaid workflow + 2–4 min recording shot list since headless environment lacks video recording), `demo_configuration.md`, `demo_reproduction.md`.
- **Portfolio case study:** `docs/portfolio/project_overview.md`.
- **Showcase integration:** updated root `README.md` (restrained 4-image showcase table, Mermaid workflow, demo/portfolio links) and `docs/README.md`.

### Real Defects / Findings Uncovered During Live Capture
- `Live Benchmark Lab` tab returned `"Unknown benchmark_id 'jobs'"` (FastAPI dynamic route ordering bug shadowing `/jobs`). Intentionally excluded from showcase gallery and documented transparently.
- Minor UI copy observations: Overview connected banner hardcodes `"FastAPI + PostgreSQL"` regardless of DB dialect; Experiments info banner still reads `"planned for Phase 3.2+"`; seed payload omitted optional `learning_scenario`/`model`/`dataset` metadata fields (disclosed in `docs/assets/screenshots/README.md`).

### Next Phase
- **STOP after Phase 5.3** (do **not** publish repository or create a public release).

---

## Phase 5.4 — Open-Source Licensing, Contribution Workflow & Community Readiness

### Date
2026-12-30

### Scope Preserved
- **No `LICENSE` created** (owner approval required).
- **No private emails invented** in `CODE_OF_CONDUCT.md` or `SECURITY.md` (flagged for owner setup + GitHub Private Vulnerability Reporting).
- **No Git initialization, commits, push, publishing, or remote setting changes.**
- Zero source-code changes to frontend/backend logic, algorithms, DB schemas, or historical experiment archives.

### Added & Updated
- Root community & security docs: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant v2.1), `SECURITY.md`.
- GitHub templates: `.github/ISSUE_TEMPLATE/{bug_report,feature_request,research_methodology,documentation}.yml` (replaced superseded `.md` templates to prevent duplicate chooser entries) and `.github/pull_request_template.md`.
- Development & research governance docs:
  - `docs/development/research_contribution_guidelines.md`
  - `docs/development/github_repository_setup.md`
  - `docs/development/third_party_licenses.md` (exact direct dependency audit from `node_modules/` and `importlib.metadata`, flagging `psycopg`/`psycopg-binary` `LGPL-3.0-only`, `OFL-1.1` fonts, and composite `torch` license expression; recommends **Apache-2.0** or **MIT** pending owner approval)
  - `docs/research/research_integrity_policy.md`
- Updated `README.md` and `docs/README.md` with governance and licensing links.

### Next Phase
- **STOP after Phase 5.4** (await explicit owner approval on `LICENSE`, private reporting contacts, Git hosting/branch protection, and bug fixes).

---

## Phase 5.5 — Final Repository Audit, Release Candidate & GitHub Launch Preparation

### Date
2026-12-30

### Overall Readiness Verdict
- **Open-Source Release Candidate (`0.1.0-alpha`):** **`CONDITIONALLY READY`**
- **Academic Publication Readiness (separate):** **`Not ready`** (Phase 4.5 verdict unchanged)

### Safe Fixes Applied
1. `backend/app/api/routes/evaluation.py`: moved `/benchmarks/jobs`, `/benchmarks/jobs/{job_id}`, and `/benchmarks/jobs/{job_id}/export` **above** `/benchmarks/{benchmark_id}` to fix route shadowing (verified live: `GET /api/v1/evaluation/benchmarks/jobs -> 200 []`).
2. `src/pages/ExperimentsPage.tsx`: updated outdated `"planned for Phase 3.2+"` banner copy to accurately reflect the 5 implemented continual-learning algorithms and open `C1`–`C4` defects.
3. `src/pages/OverviewPage.tsx`: updated hardcoded `"FastAPI + PostgreSQL (/api/v1)"` label to dialect-accurate `"FastAPI Backend (/api/v1)"`.

### Live Verification Summary
- Frontend: `npm run typecheck` (0 errors), `npm run lint` (0 errors/warnings), `npm run test:api` (`15/15` passed), `npm run build` (`24.57s`, `dist/assets/index-DrOnK1LS.js` `1.72 MB`, Vite chunk warning).
- Backend: `compileall` (exit 0), `TestClient` route checks (`health: 200`, `jobs: 200 []`, `bench_detail: 200`), `pytest` (`76 passed, 1 skipped` — PostgreSQL infra unavailable locally, `1 StarletteDeprecationWarning`, `94.37s`), Alembic heads (`['0005_sequential_tasks']`). `ruff`/`mypy` not installed in local `.venv`.
- Security & Links: `496` files scanned (`0` secrets/keys/tokens/`pickle`/wildcard CORS; `0` unsafe code hits; `23` docs reference local paths), `93` Markdown docs (`0` broken links), `.git` absent, `0` `.env`/`.pt`/`.db`/`.key`/`.pem` files, no `LICENSE` created.

### Deliverables Added
- `CHANGELOG.md`
- `docs/release/{release_candidate_report,verification_matrix,known_issues,release_checklist,manual_launch_steps}.md`

### Restrictions Honored
- No `git init`/`push`/tags/GitHub release, no remote edits, no license auto-selected, no user data deleted.

### Final State
- **STOP after Phase 5.5.** Awaiting explicit owner approval and manual launch actions.

---

## Phase 5.6 — Open-Source Release Finalization & Owner Approval Preparation

### Date
2026-12-30

### Key Changes
- **Resolved `C1`–`C4` audit defects in code** with `7/7` passing regression tests (`backend/tests/test_phase56_audit_fixes.py`):
  - `C1`: added deterministic `min_quota` starvation guard on skipped RAAMA update steps (`raama.py`).
  - `C2`: fixed RAAMA overhead note (`comparison_validator.py`), forwarded `"epsilon"`, and added RAAMA result note (`sequential_runner.py`).
  - `C3`: serialized/restored `ReplayBuffer._rng.bit_generator.state`, RAAMA `_policy_rng.bit_generator.state`, `replay_ratio`, and `replay_batch_size` (backward-compatible).
  - `C4`: persisted `norm_score_matrix.values` for regression evaluations (`sequential_runner.py`).
- **Full direct + transitive license inventory:** audited `57` Python + `327` Frontend packages (`0` GPL-only/AGPL/UNLICENSED/UNKNOWN; flagged `psycopg`/`psycopg-binary` `LGPL-3.0-only`, `certifi`/`lightningcss` `MPL-2.0`, `@fontsource/*` `OFL-1.1`, multi-license `torch`).
- **Confirmed PostgreSQL absent locally** (`psql`, `postgres`, `pg_isready`, `Program Files\PostgreSQL` absent) — `test_postgres_integration_connectivity` remains `SKIPPED`.
- **Added 9 Phase 5.6 docs under `docs/release/`:** `phase_5_6_revalidation.md`, `license_decision.md`, `final_dependency_license_inventory.md`, `security_governance_finalization.md`, `postgresql_verification.md`, `audit_defect_resolution.md`, `github_launch_preparation.md`, `owner_approval_checklist.md`, `phase_5_6_final_report.md`.
- Updated `docs/release/known_issues.md` and `docs/README.md`.

### Restrictions Honored
- No `LICENSE` created, no contacts invented, no Git init/push/tag/release, no visibility changes, no user data deleted.

### Overall Status
- **Open-Source Release Readiness:** **`CONDITIONALLY READY`** (awaiting owner license, contacts, `LGPL-3.0` distribution confirmation, live PostgreSQL check, and Git/GitHub approval).
- **Academic Publication Readiness:** **`Not ready`** (Phase 4.5 verdict unchanged).

---

## Apache-2.0 License Applied Locally (Owner-Approved)

### Date
2026-12-30

### Changes
- Added unmodified official root `LICENSE` from `https://www.apache.org/licenses/LICENSE-2.0.txt` (`11,358` bytes, `202` lines, canonical SHA-256 `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`; Appendix placeholder untouched).
- Updated `README.md` license badge & section and `CONTRIBUTING.md` licensing paragraph (clarifying Apache-2.0 covers project-owned materials only, not third-party dependencies/datasets/models).
- Created `docs/release/license_application_record.md`.
- Did **not** create `NOTICE`, invent copyright attribution, modify `package.json`/`backend/pyproject.toml` (no pre-existing `license` field), modify `psycopg`, initialize Git, commit, push, or publish.

---

## Phase 5.7 — Security & Community Governance Finalization

### Date
2026-12-30

### Changes
- Updated `SECURITY.md`: added `[OWNER_SECURITY_EMAIL]` placeholder (clearly marked NOT active), clear private vulnerability reporting steps, proposed response targets marked as requiring owner confirmation, and GitHub Private Vulnerability Reporting setup note (NOT enabled yet).
- Updated `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1): added `[OWNER_CONDUCT_EMAIL]` placeholder (clearly marked NOT active), private reporting instructions, graduated enforcement actions, and explicit note that no external committee/personnel are designated.
- Updated `CONTRIBUTING.md`: added channel table mapping bugs, features, research methods, reproducible experiment results, docs, private security reports, and CoC reports; fixed stale `/jobs` note to reflect the Phase 5.5 fix.
- Created `docs/release/github_security_setup.md` and `docs/release/owner_contact_configuration.md`.
- Updated `docs/release/owner_approval_checklist.md` (marked Apache-2.0 approved/applied locally; linked Phase 5.7 docs).

### Restrictions Honored
- Preserved root `LICENSE` (Apache-2.0) and all license docs verbatim; zero real/invented email addresses stored; zero Git init/commit/push/publish/GitHub changes performed.

---

## Phase 5.8 — Live PostgreSQL 16 Verification

### Date
2027-01-01

### Verified Against
- **PostgreSQL 16.16** (`127.0.0.1:5432`), dedicated database **`neverforget_ai_release_test`**, role **`neverforget_user`** (credentials loaded from gitignored `backend/.env`, never printed).
- Applied all 5 Alembic migrations (`0001` → `0005_sequential_tasks (head)`): `13` tables, `21` `UUID`, `25` `JSONB`, `23` `TIMESTAMPTZ`, `10` FKs, `6` unique constraints, `38` indexes, **`0` metadata drift diffs**.

### Real Bug Found & Fixed
- `backend/app/repositories/dataset_repository.py`: `find_references()` omitted `SequentialTask` foreign keys, causing `DELETE /api/v1/datasets/{id}` on referenced datasets to throw `500 ForeignKeyViolation` under PostgreSQL 16 instead of `409 Conflict`. Fixed and verified live (`409 Conflict`).

### Results
- Live PostgreSQL CRUD/constraints/reconnect persistence: **PASS** (`0` leftover test rows).
- Live FastAPI REST API integration (incl. `ExperimentRun` `test_lifecycle` + `logs` + `/benchmarks/jobs`): **PASS**.
- Full backend/research `pytest` (with `TEST_DATABASE_URL` pointing to `neverforget_ai_release_test`): **`84 passed, 0 skipped, 1 StarletteDeprecationWarning` (`31.41s`)** — `test_postgres_integration_connectivity` passed live; remaining 83 tests use isolated SQLite fixtures.
- Frontend checks: `typecheck` (`0` errors), `lint` (`0` errors/warnings), `test:api` (`15/15` mocked HTTP).

### Reports Added
- `docs/release/postgresql_live_verification.md`
- `docs/release/phase_5_8_completion_report.md`

### Restrictions Honored
- Default `postgres` DB untouched; `neverforget_ai_release_test` never dropped; no `.git`, commits, tags, pushes, or releases; root Apache-2.0 `LICENSE` untouched.

### Next Step
- **STOP after Phase 5.8.** Awaiting explicit owner approval before Phase 5.9 or any GitHub release activity.

---

## Phase 5.9 — Final Release Readiness & Owner Approval Preparation

### Date
2027-01-01

### Summary
- Completed repository-wide non-destructive audit: `LICENSE` canonical SHA-256 matched (`cfc7749b...`), `.git` absent, `NOTICE*` absent, `394` code/config files scanned (`0` secrets/unsafe hits), `113` Markdown docs (`0` broken links), only `backend/.env` local file present (gitignored, contents never read).
- Mapped every exact placeholder location: `[OWNER_SECURITY_EMAIL]` (`10` hits), `[OWNER_CONDUCT_EMAIL]` (`10` hits), `[yyyy]` / `[name of copyright owner]` (`2` hits: `LICENSE:190` untouched + citation).
- Non-destructive validation passed: frontend `typecheck` (`0`), `lint` (`0`), `test:api` (`15/15` in `248.21 ms`), `build` (`15.30s`); backend `alembic current` (`0005_sequential_tasks (head)`) + `pytest` with live `TEST_DATABASE_URL` (`84 passed, 0 skipped, 1 warning` in `24.85s`).
- Created 5 release docs under `docs/release/`: `final_release_readiness.md`, `owner_signoff_checklist.md`, `v0.1.0-alpha_release_notes.md`, `known_limitations.md`, `phase_5_9_completion_report.md`.

### Final Four-Tier Verdict
- Internal dev: **`READY`** | Private repo: **`READY`** | Public open-source alpha: **`CONDITIONALLY READY`** | Academic publication: **`NOT READY`**.

### Stop Condition
- **STOP after Phase 5.9.** Zero Git init/commit/tag/push/release/settings changes performed. Awaiting explicit owner approval.

---

## Phase 6.1 — GitHub Initialization Preparation

### Date
2027-01-01

### Audit Results
- Git `2.51.2.windows.1` installed; global `user.name` & `user.email` configured (values omitted); `init.defaultBranch` unset (recommend `main`); `.git` absent.
- Ignore audit passed (`.gitignore` + `backend/.gitignore` protect `backend/.env`, `backend/.venv/`, `node_modules/`, `dist/`, caches, DBs, checkpoints, storage, logs).
- Trackable inventory: **`589` files (`5.92 MiB`, `0` files `> 500 KB`, Git LFS not needed)**.
- Safe secret scan over trackable files: **`0` secret hits**. `30` documentation/audit/provenance files contain local Windows paths (flagged for optional cleanup before public launch).
- Official Apache-2.0 `LICENSE` verified untouched (`sha256: cfc7749b...`).

### Created Docs
- `docs/release/phase_6_1_git_preparation_report.md`
- `docs/release/initial_commit_file_inventory.md`
- `docs/release/private_github_setup_guide.md`

### Execution Boundary Honored
- **Preparation only.** Zero `git init`, `git add`, `git commit`, `git tag`, `git push`, `git remote add`, or GitHub operations performed.

### Stop Condition
- **STOP after Phase 6.1.** Safe to authorize owner-led `git init` and private GitHub setup (Phase 6.2).

---

## Phase 6.2 — Local Git Initialization & Initial Commit

### Date
2027-01-01

### Summary
- Initialized local Git repository on branch `main` (`git init -b main`).
- Verified ignore rules excluded `backend/.env`, `backend/.venv/`, `node_modules/`, and `dist/`.
- Audited all `592` staged files (`0` forbidden files, `0` secret hits, `0` untracked leftovers, Apache-2.0 `LICENSE` SHA-256 unchanged).
- Created initial commit: **`aad91b71dc05a582c95be575701289da02d22955`** — `chore: initialize NEVERFORGET AI alpha repository` (`592` files, `86,869` insertions).
- Added `docs/release/phase_6_2_git_initialization_report.md` and updated `docs/README.md` + `DEVELOPMENT_LOG.md` in a separate documentation commit (did **not** amend `aad91b7`).
- No remote configured, no push, no tag, no GitHub operations performed.

### Stop Condition
- **STOP after Phase 6.2.** Awaiting owner approval before GitHub setup.

---

## Phase 6.3 — GitHub Repository Creation & Connection

### Date
2027-01-01

### Summary
- Created private repository **`https://github.com/12205120/NEVERFORGET-AI`** under account **`12205120`** (empty, no auto-README/LICENSE/.gitignore).
- Connected `origin` (`https://github.com/12205120/NEVERFORGET-AI.git`) and pushed `main` cleanly (no force-push, no tags, no releases).
- Verified directly via GitHub API: `visibility: private`, `default_branch: main`, both commits present (`2c0442d`, `aad91b7`), **`593` blobs** (exact 1:1 match), `0` forbidden files uploaded, CI workflow run `53093984074` triggered.
- Inspected security settings read-only (Dependabot disabled, PVR/secret scanning unavailable or disabled on private repo plan — no silent edits made).
- Created `docs/release/phase_6_3_github_repository_report.md` and updated `docs/README.md` + `DEVELOPMENT_LOG.md` locally (left uncommitted pending owner approval).

### Stop Condition
- **STOP after Phase 6.3.** Repository remains **PRIVATE** awaiting explicit owner approval for public transition.

---

## Phase 6.4 — Public Release Readiness Remediation

### Date
2027-01-01

### Summary
- **CI verified GREEN:** GitHub Actions run `53093984074` (`Frontend Checks` and `Backend Checks (CPU-only)`) both `completed / success`.
- **Privacy sanitization:** replaced `Users\DELL` and local `<REPO_ROOT>` Windows paths across `29` tracked docs/manifest files (`0` remaining `Users\DELL` hits, valid JSON, `0` broken links, scientific results untouched).
- **Public exposure audit (`593` tracked files):** `0` forbidden files, `0` secret hits, `0` real personal emails, official Apache-2.0 `LICENSE` SHA-256 matched.
- **Security & license review:** confirmed GitHub security features available upon public transition; documented owner-only decisions (emails, copyright attribution, `LGPL-3.0-only` `psycopg` distribution model).
- **Added `docs/release/phase_6_4_public_readiness_report.md`** and committed Phase 6.3–6.4 docs in a separate commit (did **not** amend, force-push, or change visibility).

### Verdict
- **`CONDITIONALLY READY`** — repository remains **`PRIVATE`** awaiting explicit owner approval for public transition.

---

## Owner Identity & Contact Details Applied Locally

### Date
2027-01-01

### Changes (Local Only — NOT Pushed)
- Updated `LICENSE` Appendix line 190 ONLY: `Copyright 2026-2027 Rameez Shaik` (official Apache-2.0 terms byte-for-byte intact).
- Updated `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `README.md`, `docs/release/owner_contact_configuration.md`, `docs/release/github_security_setup.md`, `docs/release/owner_signoff_checklist.md`, `docs/release/owner_approval_checklist.md`, and `docs/release/license_application_record.md` with owner-supplied personal contact `shaikrameezshaik02@gmail.com`.
- Repository remains **`PRIVATE`**; no commit, push, tag, release, or visibility change performed.

---

## Phase 6.5 — Final Owner Decisions & Release Preparation

### Date
2027-01-01

### Summary
- Owner confirmed: copyright holder `Rameez Shaik`, personal email `shaikrameezshaik02@gmail.com` for both security & conduct, `Apache-2.0`, and **`SOURCE-ONLY`** distribution for `v0.1.0-alpha` (no bundled `psycopg`/`psycopg-binary`, installers, or containers).
- Updated `docs/release/final_dependency_license_inventory.md`, `docs/development/third_party_licenses.md`, `docs/release/owner_approval_checklist.md`, `docs/release/owner_signoff_checklist.md`, `docs/README.md`, and created `docs/release/phase_6_5_owner_decisions_report.md`.
- Verified live: frontend `typecheck` (`0`), `lint` (`0`), `test:api` (`15/15`), `build` (`16.58s`); backend `pytest` with live PostgreSQL 16 (`84 passed, 0 skipped, 1 warning` in `31.13s`); GitHub Actions CI `53093984074` (`completed / success`).
- Committed locally (NOT pushed): `docs: finalize owner attribution and source-only release policy` (preserving `d5a6601`, `2c0442d`, `aad91b7`).

### Stop Condition
- **STOP after Phase 6.5.** Repository remains **`PRIVATE`** awaiting explicit approval for final push and public transition.

---

## Phase 6.6 — Push Commits & Configure GitHub Security

### Date
2027-01-01

### Summary
- Pushed `main` cleanly (`2c0442d..45bdec4  main -> main`; no force-push, no tags/releases).
- Verified directly on GitHub: `visibility: private`, `4` commits intact (`45bdec4`, `d5a6601`, `2c0442d`, `aad91b7`), `596` blobs, `0` forbidden files, remote `LICENSE`/`SECURITY.md`/`CODE_OF_CONDUCT.md`/`SOURCE-ONLY` policy verified.
- CI run `53095709904` on `45bdec4` finished **`completed / success`** (`Frontend Checks` & `Backend Checks (CPU-only)`).
- Enabled **Dependabot alerts** & **Dependabot security updates** via GitHub API; **Private vulnerability reporting** (`HTTP 404`) and **Secret scanning / push protection** (`HTTP 422`) are unavailable on this private repo plan.
- Added `docs/release/phase_6_6_github_push_security_report.md` and updated `docs/README.md` + `DEVELOPMENT_LOG.md` in a separate **local-only** commit (NOT pushed).

### Stop Condition
- **STOP after Phase 6.6.** Repository remains **`PRIVATE`** awaiting explicit owner approval before the public visibility transition.
