import { Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, buttonClasses, EmptyState } from '@/components/ui';

export interface ModelEmptyStateProps {
  hasFilters?: boolean;
  onResetFilters?: () => void;
}

export function ModelEmptyState({
  hasFilters = false,
  onResetFilters,
}: ModelEmptyStateProps) {
  return (
    <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface">
      <EmptyState
        icon={<Layers className="h-5 w-5" strokeWidth={1.7} />}
        title={
          hasFilters
            ? 'No models match your filters'
            : 'No model configurations available'
        }
        description={
          hasFilters
            ? 'Adjust your search query, family, architecture type, modality, or availability filters.'
            : 'Add a custom model configuration to begin organizing architectures for continual-learning research.'
        }
        action={
          hasFilters && onResetFilters ? (
            <Button variant="secondary" size="sm" onClick={onResetFilters}>
              Reset Filters
            </Button>
          ) : (
            <Link
              to="/models/new"
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Add Model
            </Link>
          )
        }
      />
    </div>
  );
}
