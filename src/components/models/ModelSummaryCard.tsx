import type { ReactNode } from 'react';
import { MetricCard } from '@/components/ui';
import type { BadgeVariant } from '@/types';

export interface ModelSummaryCardProps {
  label: string;
  value: number;
  description: string;
  accent?: 'violet' | 'cyan' | 'neutral';
  statusLabel?: string;
  statusVariant?: BadgeVariant;
  icon?: ReactNode;
}

export function ModelSummaryCard({
  label,
  value,
  description,
  accent = 'neutral',
  statusLabel = 'DEMO DATA',
  statusVariant = 'neutral',
  icon,
}: ModelSummaryCardProps) {
  return (
    <MetricCard
      label={label}
      value={value}
      description={description}
      accent={accent}
      statusLabel={statusLabel}
      statusVariant={statusVariant}
      icon={icon}
    />
  );
}
