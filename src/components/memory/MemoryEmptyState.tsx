import { BrainCircuit } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';

export interface MemoryEmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function MemoryEmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: MemoryEmptyStateProps) {
  return (
    <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface">
      <EmptyState
        icon={<BrainCircuit className="h-5 w-5" strokeWidth={1.7} />}
        title={title}
        description={description}
        action={
          actionLabel && onAction ? (
            <Button variant="primary" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
