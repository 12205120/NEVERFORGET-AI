import type { ReactNode } from 'react';
import { MetricCard } from '@/components/ui';
import type { BadgeVariant } from '@/types';

export interface MemorySummaryCardProps {
  label: string;
  value: string | number;
  unit?: string;
  description: string;
  accent?: 'violet' | 'cyan' | 'neutral';
  statusLabel?: string;
  statusVariant?: BadgeVariant;
  icon?: ReactNode;
}

export function MemorySummaryCard({
  label,
  value,
  unit,
  description,
  accent = 'neutral',
  statusLabel = 'DEMO DATA',
  statusVariant = 'neutral',
  icon,
}: MemorySummaryCardProps) {
  return (
    <MetricCard
      label={label}
      value={value}
      unit={unit}
      description={description}
      accent={accent}
      statusLabel={statusLabel}
      statusVariant={statusVariant}
      icon={icon}
    />
  );
}
