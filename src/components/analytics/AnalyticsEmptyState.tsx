import { BarChart3 } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';

export interface AnalyticsEmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function AnalyticsEmptyState({
  title = 'Metrics unavailable',
  description = 'No measured or illustrative evaluation matrix exists for this selection yet. Select an experiment with available demo data.',
  actionLabel,
  onAction,
}: AnalyticsEmptyStateProps) {
  return (
    <EmptyState
      compact
      icon={<BarChart3 className="h-5 w-5" strokeWidth={1.7} />}
      title={title}
      description={description}
      action={
        actionLabel && onAction ? (
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : undefined
      }
    />
  );
}
