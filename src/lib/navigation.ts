import {
  Activity,
  BarChart3,
  BrainCircuit,
  Database,
  FileText,
  FlaskConical,
  GitBranch,
  LayoutDashboard,
  Layers,
  Network,
  Settings,
} from 'lucide-react';
import type { NavItemConfig, NavSectionConfig } from '@/types';

export const NAV_SECTIONS: NavSectionConfig[] = [
  {
    id: 'workspace',
    label: 'WORKSPACE',
    items: [
      {
        id: 'overview',
        label: 'Overview',
        path: '/',
        icon: LayoutDashboard,
        section: 'WORKSPACE',
        description:
          'Research workspace foundation, architectural readiness, and navigation into continual-learning modules.',
        breadcrumb: ['Workspace', 'Overview'],
      },
      {
        id: 'experiments',
        label: 'Experiments',
        path: '/experiments',
        icon: FlaskConical,
        section: 'WORKSPACE',
        description:
          'Configure, track, and compare sequential learning experiment runs across controlled regimes.',
        breadcrumb: ['Workspace', 'Experiments'],
      },
      {
        id: 'task-sequences',
        label: 'Task Sequences',
        path: '/task-sequences',
        icon: GitBranch,
        section: 'WORKSPACE',
        description:
          'Structured task curricula, domain-shift schedules, and class-incremental sequence blueprints.',
        breadcrumb: ['Workspace', 'Task Sequences'],
      },
      {
        id: 'datasets',
        label: 'Datasets',
        path: '/datasets',
        icon: Database,
        section: 'WORKSPACE',
        description:
          'Managed local dataset registry, immutable versioning, validation inspection, and bounded previews.',
        breadcrumb: ['Workspace', 'Datasets'],
      },
    ],
  },
  {
    id: 'intelligence',
    label: 'INTELLIGENCE',
    items: [
      {
        id: 'models',
        label: 'Models',
        path: '/models',
        icon: Layers,
        section: 'INTELLIGENCE',
        description:
          'Model architectures, parameter snapshots, checkpoint lineage, and plasticity profiles.',
        breadcrumb: ['Intelligence', 'Models'],
      },
      {
        id: 'memory-lab',
        label: 'Memory Lab',
        path: '/memory-lab',
        icon: BrainCircuit,
        section: 'INTELLIGENCE',
        description:
          'Memory allocation canvases, rehearsal buffer budgets, and consolidation state inspection.',
        breadcrumb: ['Intelligence', 'Memory Lab'],
      },
      {
        id: 'knowledge-graph',
        label: 'Knowledge Graph',
        path: '/knowledge-graph',
        icon: Network,
        section: 'INTELLIGENCE',
        description:
          'Task-to-task knowledge transfer diagrams, neural connection topology, and interference mapping.',
        breadcrumb: ['Intelligence', 'Knowledge Graph'],
      },
    ],
  },
  {
    id: 'analysis',
    label: 'ANALYSIS',
    items: [
      {
        id: 'analytics',
        label: 'Analytics',
        path: '/analytics',
        icon: BarChart3,
        section: 'ANALYSIS',
        description:
          'Forgetting curves, retention trajectories, compute efficiency, and comparative evaluation plots.',
        breadcrumb: ['Analysis', 'Analytics'],
      },
      {
        id: 'research-reports',
        label: 'Research Reports',
        path: '/reports',
        icon: FileText,
        section: 'ANALYSIS',
        description:
          'Reproducible findings, ablation summaries, and publication-ready documentation templates.',
        breadcrumb: ['Analysis', 'Research Reports'],
      },
    ],
  },
  {
    id: 'system',
    label: 'SYSTEM',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        path: '/settings',
        icon: Settings,
        section: 'SYSTEM',
        description:
          'Workspace identity, interface preferences, motion accessibility, and design system reference.',
        breadcrumb: ['System', 'Settings'],
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItemConfig[] = NAV_SECTIONS.flatMap(
  (section) => section.items,
);

export const DEFAULT_PAGE_ICON = Activity;

export function getNavItemByPath(pathname: string): NavItemConfig {
  const exact = ALL_NAV_ITEMS.find((item) => item.path === pathname);
  if (exact) return exact;
  const prefixed = ALL_NAV_ITEMS.find(
    (item) => item.path !== '/' && pathname.startsWith(item.path),
  );
  return prefixed ?? ALL_NAV_ITEMS[0];
}
