# PROJECT_SPEC.md — NEVERFORGET AI

## Product Overview

- **Product Name:** NEVERFORGET AI
- **Tagline:** *Learn continuously. Adapt efficiently. Never forget what matters.*
- **Category:** Continual Learning Research Platform
- **Current Stage:** Module 9 — Settings & Platform Integration (`v0.9.0`)

## Mission

Provide a focused, commercial-grade scientific software environment for researching continual learning, catastrophic forgetting, knowledge retention, and adaptive memory.

## Target Users

- AI researchers
- Machine learning engineers
- Deep learning practitioners
- Research students
- Academic laboratories

## Brand Identity Decisions

- **Tone:** Sophisticated, scientific, intelligent, precise, minimal, technologically advanced, premium.
- **Original Logo Mark (`BrandMark`):** Minimal geometric SVG combining:
  - A subtly open orbital ring (violet `#9275FF` + cyan `#45D5D0`) symbolizing continual intake around persistent knowledge.
  - A geometric **N** neural bridge conduit (`#F4F5FC`).
  - Anchored synaptic nodes in cyan (`#45D5D0`) and violet (`#9275FF`).
  - Designed to stay crisp at favicon (`32×32`) and sidebar (`30×30`) sizes.

## Module 1 Scope Boundaries

### Included in Module 1
1. Locked design token system (CSS variables + TypeScript mirror).
2. Typography hierarchy (`Inter` + `JetBrains Mono`) with tabular numerals.
3. Original geometric logo mark and wordmark.
4. Collapsible sidebar application shell, top bar, breadcrumbs, command search (`⌘K` / `Ctrl+K`), notifications popover, and profile dropdown.
5. 20+ reusable, accessible UI components and visualization/chart containers.
6. Route shells for all 9 navigation views (`Overview`, `Experiments`, `Task Sequences`, `Models`, `Memory Lab`, `Knowledge Graph`, `Analytics`, `Research Reports`, `Settings` including interactive Design System inspector).
7. Architectural and design documentation.

### Explicitly Excluded from Module 1
- Continual-learning algorithms and training loops.
- Neural network execution or dataset uploads.
- Memory allocation algorithms or retention calculations.
- AI research assistant features.
- Backend APIs, databases, or authentication flows.
- Fabricated experiment metrics or fake ML charts.

## Future Module Boundaries

Future modules should plug into existing foundations without altering locked visual tokens or shell anatomy:

| Module Area | Target Route | Existing Foundation Slot |
| --- | --- | --- |
| Experiment orchestration | `/experiments` | `MetricCard`, `Tabs`, `SearchInput`, `DataTable` |
| Task curricula & shifts | `/task-sequences` | `Tabs`, `VisualizationContainer`, `DataTable` |
| Model registry & checkpoints | `/models` | `MetricCard`, `SearchInput`, `DataTable` |
| Memory buffer & consolidation | `/memory-lab` | `MetricCard`, `VisualizationContainer`, `ChartContainer` |
| Transfer graph topology | `/knowledge-graph` | `VisualizationContainer` + Node Inspector panel |
| Retention & forgetting analytics | `/analytics` | `Tabs`, `ChartContainer` grid |
| Report archiving | `/reports` | `SearchInput`, `DataTable` |
| Lab config & auth | `/settings` | `Tabs`, `Card`, `Switch`, `Input` |
