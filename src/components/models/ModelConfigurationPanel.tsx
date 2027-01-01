import { Sliders } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import type { ModelRecord } from '@/types';

export interface ModelConfigurationPanelProps {
  model: ModelRecord;
}

export function ModelConfigurationPanel({
  model,
}: ModelConfigurationPanelProps) {
  const { configuration } = model;

  const rows = [
    { label: 'Model Identifier', value: model.id, mono: true },
    { label: 'Input Dimensions', value: configuration.inputDimensions, mono: true },
    { label: 'Parameters (Approx.)', value: configuration.parameters, mono: true },
    ...(configuration.hiddenDimension
      ? [{ label: 'Hidden Dimension', value: configuration.hiddenDimension, mono: true }]
      : []),
    ...(configuration.layers
      ? [{ label: 'Depth / Layers', value: configuration.layers, mono: false }]
      : []),
    ...(configuration.attentionHeads
      ? [{ label: 'Attention Heads', value: configuration.attentionHeads, mono: true }]
      : []),
    { label: 'Expected Input Format', value: model.inputFormat, mono: false },
  ];

  return (
    <Card padded={false} className="h-full">
      <CardHeader
        title="Configuration Specifications"
        description="Approximate reference values — not verified runtime weights."
        action={
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--nf-radius-xs)] border border-border-muted bg-bg-canvas text-accent-cyan">
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        }
      />
      <CardContent className="space-y-4">
        <dl className="divide-y divide-border-muted">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex flex-col gap-0.5 py-2.5 first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <dt className="text-[12px] text-text-muted">{row.label}</dt>
              <dd
                className={
                  row.mono
                    ? 'font-mono text-[12.5px] text-text-primary sm:text-right'
                    : 'text-[12.5px] text-text-primary sm:text-right'
                }
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        {configuration.settingsNote && (
          <div className="rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3 text-[12px] leading-[1.45] text-text-secondary">
            <span className="font-medium text-text-primary">Configuration note: </span>
            {configuration.settingsNote}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 border-t border-border-muted pt-3">
          {model.useCases.map((useCase) => (
            <Badge key={useCase} variant="violet" size="sm">
              {useCase}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
