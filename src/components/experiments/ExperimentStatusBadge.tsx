import { Badge } from '@/components/ui';
import type { BadgeVariant, ExperimentStatus } from '@/types';

const STATUS_VARIANTS: Record<ExperimentStatus, BadgeVariant> = {
  Draft: 'neutral',
  Completed: 'success',
  Running: 'violet',
  Failed: 'error',
};

export interface ExperimentStatusBadgeProps {
  status: ExperimentStatus;
  size?: 'sm' | 'md';
}

export function ExperimentStatusBadge({
  status,
  size = 'sm',
}: ExperimentStatusBadgeProps) {
  return (
    <Badge variant={STATUS_VARIANTS[status]} size={size} dot>
      {status}
    </Badge>
  );
}
