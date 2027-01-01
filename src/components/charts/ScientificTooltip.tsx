import { CHART_THEME } from '@/design-system';

export interface ScientificTooltipPayloadItem {
  name?: string;
  value?: number | string | null;
  color?: string;
  dataKey?: string;
}

export interface ScientificTooltipProps {
  active?: boolean;
  payload?: ScientificTooltipPayloadItem[];
  label?: string;
  unit?: string;
  caption?: string;
}

/**
 * Shared scientific tooltip matching Module 1 elevated surface and typography tokens.
 */
export function ScientificTooltip({
  active,
  payload,
  label,
  unit = '%',
  caption = 'DEMO DATA · Illustrative',
}: ScientificTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const validItems = payload.filter(
    (item) => item.value !== null && item.value !== undefined,
  );
  if (validItems.length === 0) return null;

  return (
    <div
      className="min-w-[205px] rounded-[var(--nf-radius-md)] border p-3 shadow-lg"
      style={{
        backgroundColor: CHART_THEME.tooltipBg,
        borderColor: CHART_THEME.tooltipBorder,
      }}
    >
      {label && (
        <p className="mb-2 border-b border-border-subtle pb-1.5 font-mono text-[11px] font-medium text-text-primary">
          {label}
        </p>
      )}
      <ul className="space-y-1.5">
        {validItems.map((entry, idx) => (
          <li
            key={`${entry.dataKey ?? entry.name}-${idx}`}
            className="flex items-center justify-between gap-4 text-[12px]"
          >
            <span className="inline-flex min-w-0 items-center gap-2 text-text-secondary">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              <span className="truncate">{entry.name}</span>
            </span>
            <span className="font-mono tabular-nums font-medium text-text-primary">
              {entry.value}
              {unit}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-border-muted pt-1.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-text-muted">
        {caption}
      </p>
    </div>
  );
}
