import type { ReactNode } from 'react';
import { MetricCard } from '@/components/ui';
import type { BadgeVariant } from '@/types';

export interface SequenceSummaryCardProps {
  label: string;
  value: string | number;
  description: string;
  accent?: 'violet' | 'cyan' | 'neutral';
  statusLabel?: string;
  statusVariant?: BadgeVariant;
  icon?: ReactNode;
}

export function SequenceSummaryCard({
  label,
  value,
  description,
  accent = 'neutral',
  statusLabel = 'DEMO DATA',
  statusVariant = 'neutral',
  icon,
}: SequenceSummaryCardProps) {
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
