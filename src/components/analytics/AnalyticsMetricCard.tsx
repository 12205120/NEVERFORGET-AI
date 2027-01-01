import type { ReactNode } from 'react';
import { MetricCard } from '@/components/ui';
import type { DataProvenance } from '@/types';

export interface AnalyticsMetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  description: string;
  provenance?: DataProvenance;
  accent?: 'violet' | 'cyan' | 'neutral';
  icon?: ReactNode;
}

export function AnalyticsMetricCard({
  label,
  value,
  unit,
  description,
  provenance = 'demo',
  accent = 'neutral',
  icon,
}: AnalyticsMetricCardProps) {
  return (
    <MetricCard
      label={label}
      value={value}
      unit={unit}
      description={description}
      accent={accent}
      statusLabel={provenance === 'real' ? 'REAL DATA' : 'DEMO DATA'}
      statusVariant={provenance === 'real' ? 'success' : 'violet'}
      icon={icon}
    />
  );
}
