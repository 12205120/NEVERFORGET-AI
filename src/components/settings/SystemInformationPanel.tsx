import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, DataTable, type DataTableColumn } from '@/components/ui';
import {
  IMPLEMENTED_MODULES,
  SYSTEM_INFO_METADATA,
} from '@/data/settingsData';
import type { SystemModuleEntry } from '@/types';

export function SystemInformationPanel() {
  const specs = [
    { label: 'Product Name', value: SYSTEM_INFO_METADATA.productName },
    { label: 'Application Version', value: `v${SYSTEM_INFO_METADATA.applicationVersion}` },
    { label: 'Frontend Framework', value: SYSTEM_INFO_METADATA.frontendFramework },
    { label: 'TypeScript Status', value: SYSTEM_INFO_METADATA.languageRuntime },
    { label: 'Styling Architecture', value: SYSTEM_INFO_METADATA.stylingStack },
    { label: 'Visualization Stack', value: SYSTEM_INFO_METADATA.visualizationStack },
    { label: 'Application Mode', value: SYSTEM_INFO_METADATA.applicationMode },
  ];

  const columns: DataTableColumn<SystemModuleEntry>[] = [
    {
      key: 'module',
      header: 'Module',
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-[12px] font-medium text-accent-violet">
          {row.module}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Workspace',
      render: (row) => (
        <Link
          to={row.route}
          className="font-medium text-text-primary transition-colors hover:text-accent-violet"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: 'scope',
      header: 'Scope Summary',
      render: (row) => (
        <span className="text-[12px] text-text-secondary">{row.scope}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => (
        <Badge variant={row.status === 'Implemented' ? 'success' : 'neutral'} size="sm" dot>
          {row.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {specs.map((spec) => (
          <Card key={spec.label} className="p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.07em] text-text-muted">
              {spec.label}
            </p>
            <p className="mt-1 text-[13.5px] font-medium text-text-primary">
              {spec.value}
            </p>
          </Card>
        ))}
      </div>

      <Card className="space-y-2 p-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
          <h4 className="text-[13.5px] font-semibold text-text-primary">
            Implemented Platform Modules (9 / 9 Frontend Phases)
          </h4>
        </div>
        <p className="text-[12px] text-text-secondary">
          {SYSTEM_INFO_METADATA.storageSummary}
        </p>
      </Card>

      <DataTable
        columns={columns}
        data={IMPLEMENTED_MODULES}
        keyExtractor={(row) => row.module}
      />

      <Card className="space-y-2.5 border-status-warning-border/60 bg-status-warning-soft/15 p-4">
        <div className="flex items-center gap-2 text-status-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <h4 className="text-[13.5px] font-semibold">
            Known Limitations & Honest Runtime Scope
          </h4>
        </div>
        <ul className="space-y-1.5 text-[12px] leading-relaxed text-text-secondary">
          {SYSTEM_INFO_METADATA.knownLimitations.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span
                className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-status-warning"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
