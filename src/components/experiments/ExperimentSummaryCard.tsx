import type { ReactNode } from 'react';
import { MetricCard } from '@/components/ui';
import type { BadgeVariant } from '@/types';

export interface ExperimentSummaryCardProps {
  label: string;
  value: number | string;
  description: string;
  accent?: 'violet' | 'cyan' | 'neutral';
  statusLabel?: string;
  statusVariant?: BadgeVariant;
  icon?: ReactNode;
}

export function ExperimentSummaryCard({
  label,
  value,
  description,
  accent = 'neutral',
  statusLabel = 'DEMO DATA',
  statusVariant = 'neutral',
  icon,
}: ExperimentSummaryCardProps) {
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
