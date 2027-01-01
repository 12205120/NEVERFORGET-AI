import { CheckCircle2 } from 'lucide-react';
import { MEMORY_MECHANISMS } from '@/data/memoryLabData';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui';
import type { MemoryStrategyId } from '@/types';

export interface MemoryStrategySelectorProps {
  value: MemoryStrategyId;
  onChange: (strategy: MemoryStrategyId) => void;
}

export function MemoryStrategySelector({
  value,
  onChange,
}: MemoryStrategySelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Memory strategy"
      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {MEMORY_MECHANISMS.map((mech) => {
        const selected = mech.id === value;
        return (
          <button
            key={mech.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(mech.id)}
            className={cn(
              'flex h-full cursor-pointer flex-col justify-between rounded-[var(--nf-radius-md)] border p-3 text-left transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
              selected
                ? 'border-accent-violet bg-accent-violet-soft/55'
                : 'border-border-subtle bg-bg-canvas hover:border-border-strong',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="text-[12.5px] font-semibold text-text-primary">
                  {mech.shortName}
                </p>
                <Badge variant={selected ? 'violet' : 'neutral'} size="sm">
                  {mech.category}
                </Badge>
              </div>
              <CheckCircle2
                className={cn(
                  'h-4 w-4 shrink-0',
                  selected ? 'text-accent-violet' : 'text-text-muted/35',
                )}
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 line-clamp-2 text-[11.5px] leading-[1.4] text-text-secondary">
              {mech.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
