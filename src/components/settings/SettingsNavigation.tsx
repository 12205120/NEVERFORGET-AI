import type { ComponentType } from 'react';
import {
  BrainCircuit,
  Database,
  FlaskConical,
  Info,
  Layers,
  Palette,
  Plug,
  Settings,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { SettingsSectionId } from '@/types';

export interface SettingsNavItem {
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  group: 'WORKSPACE' | 'RESEARCH DEFAULTS' | 'PLATFORM';
}

// eslint-disable-next-line react-refresh/only-export-components
export const SETTINGS_NAV_ITEMS: SettingsNavItem[] = [
  { id: 'general', label: 'General', description: 'Workspace identity & locale', icon: Settings, group: 'WORKSPACE' },
  { id: 'appearance', label: 'Appearance', description: 'Theme, density & motion', icon: Palette, group: 'WORKSPACE' },
  { id: 'research', label: 'Research Preferences', description: 'Metrics, seeds & precision', icon: SlidersHorizontal, group: 'RESEARCH DEFAULTS' },
  { id: 'experiment-defaults', label: 'Experiment Defaults', description: 'New run wizard presets', icon: FlaskConical, group: 'RESEARCH DEFAULTS' },
  { id: 'models', label: 'Model Preferences', description: 'Catalog display & defaults', icon: Layers, group: 'RESEARCH DEFAULTS' },
  { id: 'memory', label: 'Memory Preferences', description: 'Budget defaults & previews', icon: BrainCircuit, group: 'RESEARCH DEFAULTS' },
  { id: 'data-storage', label: 'Data & Storage', description: 'Exports & safe resets', icon: Database, group: 'PLATFORM' },
  { id: 'integrations', label: 'Integrations', description: 'Future backend & runtimes', icon: Plug, group: 'PLATFORM' },
  { id: 'system', label: 'System Information', description: 'Stack, modules & limits', icon: Info, group: 'PLATFORM' },
  { id: 'design-system', label: 'Design System', description: 'Locked Module 1 tokens', icon: Sparkles, group: 'PLATFORM' },
];

const GROUPS: SettingsNavItem['group'][] = [
  'WORKSPACE',
  'RESEARCH DEFAULTS',
  'PLATFORM',
];

export interface SettingsNavigationProps {
  activeId: SettingsSectionId;
  onSelect: (id: SettingsSectionId) => void;
}

export function SettingsNavigation({
  activeId,
  onSelect,
}: SettingsNavigationProps) {
  return (
    <nav
      aria-label="Settings navigation"
      className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-sidebar/85 p-2.5"
    >
      {/* Mobile horizontal scrollable strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {SETTINGS_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--nf-radius-sm)] border px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors',
                isActive
                  ? 'border-accent-violet-border bg-accent-violet-soft text-text-primary'
                  : 'border-transparent text-text-secondary hover:bg-bg-surface hover:text-text-primary',
              )}
            >
              <Icon className={cn('h-3.5 w-3.5 shrink-0', isActive ? 'text-accent-violet' : 'text-text-muted')} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Desktop vertical grouped navigation */}
      <div className="hidden space-y-4 lg:block">
        {GROUPS.map((group) => {
          const items = SETTINGS_NAV_ITEMS.filter((i) => i.group === group);
          return (
            <div key={group} className="space-y-1">
              <p className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                {group}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--nf-radius-sm)] border px-2.5 py-2 text-left transition-colors',
                          'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-violet',
                          isActive
                            ? 'border-accent-violet-border bg-accent-violet-soft text-text-primary'
                            : 'border-transparent text-text-secondary hover:bg-bg-surface/85 hover:text-text-primary',
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            isActive ? 'text-accent-violet' : 'text-text-muted',
                          )}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px] font-medium">
                            {item.label}
                          </span>
                          <span className="block truncate text-[10.5px] text-text-muted">
                            {item.description}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
