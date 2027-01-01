import { Network } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';

export interface GraphEmptyStateProps {
  title?: string;
  description?: string;
  onResetFilters?: () => void;
}

export function GraphEmptyState({
  title = 'No nodes match the current filters',
  description = 'Adjust your search query, node type, relationship type, sequence, or cluster filter to restore visible entities.',
  onResetFilters,
}: GraphEmptyStateProps) {
  return (
    <EmptyState
      compact
      icon={<Network className="h-5 w-5" strokeWidth={1.7} />}
      title={title}
      description={description}
      action={
        onResetFilters ? (
          <Button variant="secondary" size="sm" onClick={onResetFilters}>
            Clear All Filters
          </Button>
        ) : undefined
      }
    />
  );
}
