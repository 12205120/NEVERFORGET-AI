import { Info, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, IconButton } from '@/components/ui';
import type { ModelRecord } from '@/types';
import { ModelFamilyBadge } from './ModelFamilyBadge';

export interface ModelComparisonTableProps {
  models: ModelRecord[];
  onRemove: (id: string) => void;
}

export function ModelComparisonTable({
  models,
  onRemove,
}: ModelComparisonTableProps) {
  const rows: {
    label: string;
    render: (m: ModelRecord) => React.ReactNode;
  }[] = [
    {
      label: 'Architecture Family',
      render: (m) => <ModelFamilyBadge family={m.family} compact />,
    },
    {
      label: 'Architecture Type',
      render: (m) => <span className="text-text-secondary">{m.architectureType}</span>,
    },
    {
      label: 'Modality',
      render: (m) => <span className="text-text-primary">{m.modality}</span>,
    },
    {
      label: 'Approx. Parameters',
      render: (m) => (
        <span className="font-mono tabular-nums text-accent-violet">
          {m.parameterCountLabel}
        </span>
      ),
    },
    {
      label: 'Input Dimensions',
      render: (m) => (
        <span className="font-mono text-[12px] text-text-secondary">
          {m.configuration.inputDimensions}
        </span>
      ),
    },
    {
      label: 'Adaptation Flexibility',
      render: (m) => (
        <Badge
          variant={
            m.continualLearning.adaptationFlexibility === 'High'
              ? 'success'
              : m.continualLearning.adaptationFlexibility === 'Moderate'
                ? 'cyan'
                : 'warning'
          }
          size="sm"
          dot
        >
          {m.continualLearning.adaptationFlexibility}
        </Badge>
      ),
    },
    {
      label: 'Continual-Learning Suitability',
      render: (m) => (
        <p className="text-[12px] leading-[1.45] text-text-secondary">
          {m.continualLearning.suitabilitySummary}
        </p>
      ),
    },
    {
      label: 'Memory Considerations',
      render: (m) => (
        <p className="text-[12px] leading-[1.45] text-text-secondary">
          {m.continualLearning.memoryConsiderations}
        </p>
      ),
    },
    {
      label: 'Computational Considerations',
      render: (m) => (
        <p className="text-[12px] leading-[1.45] text-text-secondary">
          {m.continualLearning.computationalConsiderations}
        </p>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-accent-cyan-border/55 bg-accent-cyan-soft/45 px-4 py-2.5 text-[12px] text-text-secondary sm:items-center"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan sm:mt-0" aria-hidden="true" />
        <span>
          Qualitative suitability assessments, memory notes, and parameter counts are{' '}
          <strong className="font-medium text-text-primary">reasoned estimates</strong>{' '}
          — not empirical benchmark measurements.
        </span>
      </div>

      <div className="overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-sidebar/70">
                <th
                  scope="col"
                  className="min-w-[180px] whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted"
                >
                  Dimension
                </th>
                {models.map((m) => (
                  <th
                    key={m.id}
                    scope="col"
                    className="min-w-[220px] border-l border-border-muted px-4 py-3 align-top"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/models/${m.id}`}
                          className="text-[13.5px] font-semibold text-text-primary transition-colors hover:text-accent-violet"
                        >
                          {m.name}
                        </Link>
                        <p className="mt-0.5 font-mono text-[10.5px] font-normal text-text-muted">
                          {m.id}
                        </p>
                      </div>
                      <IconButton
                        label={`Remove ${m.name} from comparison`}
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemove(m.id)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-muted">
              {rows.map((row) => (
                <tr key={row.label} className="align-top">
                  <th
                    scope="row"
                    className="bg-bg-sidebar/30 px-4 py-3 text-[12px] font-medium text-text-secondary"
                  >
                    {row.label}
                  </th>
                  {models.map((m) => (
                    <td
                      key={`${row.label}-${m.id}`}
                      className="border-l border-border-muted px-4 py-3 text-[12.5px]"
                    >
                      {row.render(m)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
