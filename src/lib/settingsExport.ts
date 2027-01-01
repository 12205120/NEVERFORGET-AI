import { SETTINGS_SCHEMA_VERSION } from '@/data/settingsData';
import type {
  DemoDataExportPayload,
  PlatformExportPayload,
  PlatformSettings,
} from '@/types';

function triggerJsonDownload(payload: unknown, filename: string): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportApplicationConfiguration(settings: PlatformSettings): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const payload: PlatformExportPayload = {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    type: 'application-configuration',
    note: 'Contains frontend application preferences only. Zero credentials, API keys, or secrets are included.',
    settings,
  };
  triggerJsonDownload(payload, `neverforget-config-${dateStamp}.json`);
}

export function exportDemoDataSnapshot(
  data: DemoDataExportPayload['data'],
): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const payload: DemoDataExportPayload = {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    type: 'demo-data-snapshot',
    provenance: 'DEMO DATA',
    note: 'Illustrative frontend workspace snapshot exported for inspection. Contains demo configurations and synthetic records — NOT verified scientific results.',
    counts: {
      experiments: data.experiments.length,
      taskSequences: data.taskSequences.length,
      models: data.models.length,
      memoryConfigs: data.memoryConfigs.length,
      knowledgeNodes: data.knowledgeGraph.nodes.length,
      knowledgeEdges: data.knowledgeGraph.edges.length,
      reports: data.reports.length,
    },
    data,
  };
  triggerJsonDownload(payload, `neverforget-demo-data-${dateStamp}.json`);
}

export function formatApproximateByteSize(value: unknown): string {
  try {
    const bytes = new Blob([JSON.stringify(value)]).size;
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  } catch {
    return 'Unavailable';
  }
}
