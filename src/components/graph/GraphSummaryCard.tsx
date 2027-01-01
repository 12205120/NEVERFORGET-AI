import type { ReactNode } from 'react';
import { MetricCard } from '@/components/ui';
import type { BadgeVariant } from '@/types';

export interface GraphSummaryCardProps {
  label: string;
  value: number;
  description: string;
  accent?: 'violet' | 'cyan' | 'neutral';
  statusVariant?: BadgeVariant;
  icon?: ReactNode;
}

export function GraphSummaryCard({
  label,
  value,
  description,
  accent = 'neutral',
  statusVariant = 'neutral',
  icon,
}: GraphSummaryCardProps) {
  return (
    <MetricCard
      label={label}
      value={value}
      description={description}
      accent={accent}
      statusLabel="DEMO DATA"
      statusVariant={statusVariant}
      icon={icon}
    />
  );
}
