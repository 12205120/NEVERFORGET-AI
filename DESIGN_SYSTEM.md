# DESIGN_SYSTEM.md — NEVERFORGET AI

> All downstream modules **must** consume the centralized tokens defined here. Never scatter arbitrary hex colors across components.

## Source of Truth

- CSS Custom Properties: `src/styles/tokens.css`
- Tailwind v4 `@theme inline` binding & base layer: `src/styles/global.css`
- TypeScript mirror (for charting/canvas layers): `src/design-system/tokens.ts`

## Four Pillars of the Single Visual Language

1. **Research Workspace** — Deep midnight navy surfaces, disciplined layering, subtle hairlines, restrained shadows, zero dashboard clutter.
2. **Knowledge Visualization** — Dark coordinate canvases (`nf-canvas-dots` / `nf-canvas-grid`), architectural corner marks, restrained violet/cyan accents, clean legend bar.
3. **Experiment Analytics** — Scientific axis frames, tabular numerals, consistent legends, violet primary series, cyan secondary series, dark plot surfaces.
4. **Application Shell** — Collapsible sidebar (`256px` / `68px`), responsive mobile drawer, unified `60px` top bar, breadcrumbs, `⌘K` search modal, notifications, profile menu.

## Locked Color Palette

| Role | CSS Variable | Hex | Usage |
| --- | --- | --- | --- |
| Main Background | `--nf-bg-base` | `#090D18` | Viewport background |
| Sidebar | `--nf-bg-sidebar` | `#101729` | Persistent sidebar & footer bands |
| Primary Surface | `--nf-bg-surface` | `#151E31` | Cards, panels, tables |
| Elevated Surface | `--nf-bg-elevated` | `#1B2740` | Modals, dropdowns, tooltips |
| Subtle Border | `--nf-border-subtle` | `#29334A` | Structural dividers & card hairlines |
| Primary Violet | `--nf-accent-violet` | `#9275FF` | Primary CTA, active nav bar, primary chart series |
| Secondary Cyan | `--nf-accent-cyan` | `#45D5D0` | Secondary contrast accent & secondary chart series |
| Primary Text | `--nf-text-primary` | `#F4F5FC` | Headings, active labels, key readouts |
| Secondary Text | `--nf-text-secondary` | `#929DB3` | Body copy, descriptions |
| Muted Text | `--nf-text-muted` | `#68748C` | Metadata, axis ticks, placeholders |
| Success | `--nf-status-success` | `#38B98B` | Verified / retained states |
| Warning | `--nf-status-warning` | `#E8B65A` | Drift / caution alerts |
| Error | `--nf-status-error` | `#E87585` | Failure / forgetting alerts |

## Typography

- **Primary Sans:** `Inter` (loaded locally via `@fontsource/inter`, weights 400–700).
- **Monospace:** `JetBrains Mono` (loaded locally via `@fontsource/jetbrains-mono`, weights 400–600).
- **Numerals:** Always apply `.tabular-nums` (`font-variant-numeric: tabular-nums lining-nums`) to metric values, numeric table columns, badges with counts, and axis ticks.

| Role | Spec |
| --- | --- |
| Wordmark | `13.5px / 600 / +0.07em` |
| Page Title | `22–24px / 600 / -0.02em` |
| Section Heading | `15px / 600 / -0.01em` |
| Card Title | `13.5px / 600 / -0.01em` |
| Metric Value | `26px / 600 / tabular-nums` |
| Body Text | `13–13.5px / 400 / 1.55` |
| Metadata | `11.5–12px / 400 / 1.4` |
| Small Label / Section Eyebrow | `10–10.5px / 600 / +0.08–0.09em uppercase` |

## Spacing, Radii & Elevation

- **Layout:** `max-w-[1360px]` default container, `px-4 sm:px-6 lg:px-8`, `py-6 lg:py-7`, `space-y-6`.
- **Radii:** Restrained architectural radii (`4px` xs, `6px` sm, `8px` md, `10px` lg, `12px` xl).
- **Shadows:** Restrained dark elevation (`--nf-shadow-sm`, `--nf-shadow-md`, `--nf-shadow-lg`). No neon glows or heavy glassmorphism.

## Motion & Accessibility

- Fast micro-interactions: `140ms` (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Shell collapse & modal entrance: `200ms`.
- Panel entrance: `280ms`.
- Focus-visible rings: `2px solid var(--nf-accent-violet)` with `2px` offset.
- Full `@media (prefers-reduced-motion: reduce)` override collapsing all animations and transitions.

## Component Conventions

All 20 core components live under `src/components/`:

- `ui/`: `BrandLogo`, `BrandMark`, `Button`, `IconButton`, `Card`/`Panel`, `MetricCard`, `Badge`, `Input`, `Textarea`, `SearchInput`, `Tabs`, `DropdownMenu`, `Tooltip`, `Modal`, `ToastProvider`/`useToast`, `Skeleton`/`SkeletonCard`, `EmptyState`, `DataTable`, `Switch`.
- `navigation/`: `NavItem`, `Sidebar`, `Topbar`, `SearchModal`.
- `layout/`: `PageContainer`, `PageHeader`, `SectionHeader`.
- `visualization/`: `VisualizationContainer`.
- `charts/`: `ChartContainer`.

Interactive live preview: navigate to **Settings → Design System** (`/settings?tab=design-system`).
