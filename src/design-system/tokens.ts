/**
 * NEVERFORGET AI — Centralized Design Tokens (TypeScript mirror)
 * Keeps future charting (SVG/Canvas/D3/Recharts) and visualization layers
 * strictly aligned with CSS custom properties defined in `src/styles/tokens.css`.
 */

export const COLORS = {
  background: {
    base: '#090D18',
    canvas: '#0B101E',
    sidebar: '#101729',
    surface: '#151E31',
    elevated: '#1B2740',
    hover: '#1F2D49',
    active: '#23304F',
  },
  border: {
    subtle: '#29334A',
    strong: '#374563',
  },
  accent: {
    violet: '#9275FF',
    violetHover: '#A58DFF',
    cyan: '#45D5D0',
    cyanHover: '#62E0DC',
  },
  text: {
    primary: '#F4F5FC',
    secondary: '#929DB3',
    muted: '#68748C',
    inverse: '#090D18',
  },
  status: {
    success: '#38B98B',
    warning: '#E8B65A',
    error: '#E87585',
  },
} as const;

export const CHART_SERIES_COLORS = [
  COLORS.accent.violet,
  COLORS.accent.cyan,
  COLORS.status.success,
  COLORS.status.warning,
  COLORS.status.error,
] as const;

export const CHART_THEME = {
  surface: COLORS.background.canvas,
  gridLine: 'rgba(41, 51, 74, 0.55)',
  axisLine: COLORS.border.subtle,
  tickLabel: COLORS.text.muted,
  legendText: COLORS.text.secondary,
  tooltipBg: COLORS.background.elevated,
  tooltipBorder: COLORS.border.strong,
  fontFamily:
    "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  monoFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
} as const;

export const TOKEN_SWATCHES = [
  { name: 'Main Background', token: '--nf-bg-base', hex: '#090D18', role: 'App viewport & deep canvases' },
  { name: 'Sidebar', token: '--nf-bg-sidebar', hex: '#101729', role: 'Navigation shell & top bar' },
  { name: 'Primary Surface', token: '--nf-bg-surface', hex: '#151E31', role: 'Panels, cards & table frames' },
  { name: 'Elevated Surface', token: '--nf-bg-elevated', hex: '#1B2740', role: 'Modals, menus & tooltips' },
  { name: 'Subtle Border', token: '--nf-border-subtle', hex: '#29334A', role: 'Hairlines & structural dividers' },
  { name: 'Primary Violet', token: '--nf-accent-violet', hex: '#9275FF', role: 'Primary brand & chart series' },
  { name: 'Secondary Cyan', token: '--nf-accent-cyan', hex: '#45D5D0', role: 'Contrast & secondary series' },
  { name: 'Primary Text', token: '--nf-text-primary', hex: '#F4F5FC', role: 'Headings & key values' },
  { name: 'Secondary Text', token: '--nf-text-secondary', hex: '#929DB3', role: 'Body copy & descriptions' },
  { name: 'Muted Text', token: '--nf-text-muted', hex: '#68748C', role: 'Metadata, labels & axis ticks' },
  { name: 'Success', token: '--nf-status-success', hex: '#38B98B', role: 'Verified & retained states' },
  { name: 'Warning', token: '--nf-status-warning', hex: '#E8B65A', role: 'Drift & caution indicators' },
  { name: 'Error', token: '--nf-status-error', hex: '#E87585', role: 'Failure & forgetting alerts' },
] as const;

export const TYPOGRAPHY_SCALE = [
  { role: 'Wordmark', spec: '15px / 600 / +0.08em', sample: 'NEVERFORGET AI' },
  { role: 'Page Title', spec: '24px / 600 / -0.02em', sample: 'Research Workspace' },
  { role: 'Section Heading', spec: '15px / 600 / -0.01em', sample: 'Knowledge Retention Architecture' },
  { role: 'Card Title', spec: '13.5px / 600 / 0', sample: 'Task-to-Task Transfer Map' },
  { role: 'Metric Value', spec: '26px / 600 / tabular-nums', sample: '—' },
  { role: 'Body Text', spec: '13.5px / 400 / 1.55', sample: 'Continual learning pipelines preserve prior task representations across sequential shifts.' },
  { role: 'Metadata', spec: '12px / 400 / 1.4', sample: 'Module 1 Foundation · Standby' },
  { role: 'Small Label', spec: '10.5px / 600 / +0.08em', sample: 'WORKSPACE · INTELLIGENCE' },
] as const;

export const BRAND_INFO = {
  name: 'NEVERFORGET AI',
  shortDescriptor: 'Continual Learning Lab',
  tagline: 'Learn continuously. Adapt efficiently. Never forget what matters.',
  category: 'Continual Learning Research Platform',
  moduleVersion: 'Module 1 · Foundation v0.1.0',
} as const;
