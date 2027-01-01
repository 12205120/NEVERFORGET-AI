import { Database, HardDrive, RotateCcw, Trash2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { formatApproximateByteSize } from '@/lib/settingsExport';
import type { PlatformSettings } from '@/types';
import { ExportConfigurationButton } from './ExportConfigurationButton';

export interface DataManagementPanelProps {
  settings: PlatformSettings;
  counts: {
    experiments: number;
    taskSequences: number;
    models: number;
    customModels: number;
    memoryConfigs: number;
    knowledgeNodes: number;
    knowledgeEdges: number;
    reports: number;
  };
  onExportConfig: () => void;
  onExportDemoData: () => void;
  onRequestResetDemo: () => void;
  onRequestClearPreferences: () => void;
}

export function DataManagementPanel({
  settings,
  counts,
  onExportConfig,
  onExportDemoData,
  onRequestResetDemo,
  onRequestClearPreferences,
}: DataManagementPanelProps) {
  const prefSize = formatApproximateByteSize(settings);

  const statItems = [
    { label: 'Experiments', value: counts.experiments, note: 'Session memory' },
    { label: 'Task Sequences', value: counts.taskSequences, note: 'Session memory' },
    {
      label: 'Model Configs',
      value: counts.models,
      note: `${counts.customModels} custom`,
    },
    { label: 'Memory Configs', value: counts.memoryConfigs, note: 'Session memory' },
    { label: 'Knowledge Graph', value: counts.knowledgeNodes, note: `${counts.knowledgeEdges} edges` },
    { label: 'Research Reports', value: counts.reports, note: 'Session memory' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="space-y-1.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              <Database className="h-3.5 w-3.5 text-accent-violet" aria-hidden="true" />
              Storage Mode
            </span>
            <Badge variant="violet" size="sm">
              Hybrid Local
            </Badge>
          </div>
          <p className="text-[13.5px] font-semibold text-text-primary">
            Preferences: localStorage · Records: In-Memory
          </p>
          <p className="text-[12px] text-text-secondary">
            Only application preferences persist across reloads. Research records are not backed up and reset on refresh.
          </p>
        </Card>

        <Card className="space-y-1.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              <HardDrive className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
              Preferences Payload Size
            </span>
            <Badge variant="cyan" size="sm">
              Approximate
            </Badge>
          </div>
          <p className="font-mono text-[20px] font-semibold tabular-nums text-text-primary">
            {prefSize}
          </p>
          <p className="text-[12px] text-text-secondary">
            Serialized JSON size of <code className="font-mono">nf-platform-settings-v1</code> (excludes research records).
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {statItems.map((item) => (
          <div
            key={item.label}
            className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas px-3.5 py-3"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
              {item.label}
            </p>
            <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-text-primary">
              {item.value}
            </p>
            <p className="text-[11px] text-text-muted">{item.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4 space-y-3">
          <div>
            <h4 className="text-[13.5px] font-semibold text-text-primary">
              Export Snapshots
            </h4>
            <p className="mt-0.5 text-[12px] text-text-secondary">
              Export application preferences and illustrative demo records separately for inspection.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ExportConfigurationButton
              label="Export Configuration JSON"
              variant="primary"
              onClick={onExportConfig}
            />
            <ExportConfigurationButton
              label="Export Demo Data JSON"
              variant="secondary"
              onClick={onExportDemoData}
            />
          </div>
        </div>

        <div className="rounded-[var(--nf-radius-md)] border border-status-warning-border/60 bg-bg-canvas p-4 space-y-3">
          <div>
            <h4 className="text-[13.5px] font-semibold text-text-primary">
              Reset & Cleanup Actions
            </h4>
            <p className="mt-0.5 text-[12px] text-text-secondary">
              All destructive actions require explicit confirmation and stay scoped to their selected store.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={onRequestResetDemo}
            >
              Reset Demo Data
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={onRequestClearPreferences}
            >
              Clear Persisted Preferences
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
