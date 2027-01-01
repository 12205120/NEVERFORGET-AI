import { Check, Eye, GitCompare, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { Badge, Button, buttonClasses, Card, IconButton } from '@/components/ui';
import type { ModelRecord } from '@/types';
import { ModelFamilyBadge } from './ModelFamilyBadge';

export interface ModelCardProps {
  model: ModelRecord;
  isSelectedForCompare: boolean;
  onToggleCompare: (id: string) => void;
  onDeleteRequest?: (model: ModelRecord) => void;
}

export function ModelCard({
  model,
  isSelectedForCompare,
  onToggleCompare,
  onDeleteRequest,
}: ModelCardProps) {
  return (
    <Card
      variant="interactive"
      className={cn(
        'flex h-full flex-col justify-between p-4',
        isSelectedForCompare && 'border-accent-violet ring-1 ring-accent-violet/40',
      )}
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <ModelFamilyBadge family={model.family} compact />
            <Badge variant={model.isCustom ? 'cyan' : 'neutral'} size="sm">
              {model.isCustom ? 'Custom' : 'Catalog'}
            </Badge>
          </div>
          <span className="font-mono text-[10.5px] text-text-muted">
            {model.modality}
          </span>
        </div>

        <Link
          to={`/models/${model.id}`}
          className="mt-3 block text-[15px] font-semibold tracking-[-0.01em] text-text-primary transition-colors hover:text-accent-violet"
        >
          {model.name}
        </Link>
        <p className="mt-0.5 font-mono text-[11px] text-text-muted">
          {model.id} · {model.architectureType}
        </p>

        <p className="mt-2 line-clamp-2 text-[12.5px] leading-[1.5] text-text-secondary">
          {model.description}
        </p>

        <dl className="mt-3.5 grid grid-cols-2 gap-2 border-t border-border-muted pt-3 text-[11.5px]">
          <div>
            <dt className="text-text-muted">Est. Parameters</dt>
            <dd className="mt-0.5 font-mono font-medium tabular-nums text-text-primary">
              {model.parameterCountLabel}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">Category</dt>
            <dd className="mt-0.5 truncate text-text-secondary">
              {model.category}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-muted pt-3">
        <Button
          variant={isSelectedForCompare ? 'primary' : 'outline'}
          size="sm"
          leftIcon={
            isSelectedForCompare ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <GitCompare className="h-3.5 w-3.5" />
            )
          }
          onClick={() => onToggleCompare(model.id)}
        >
          {isSelectedForCompare ? 'Selected' : 'Compare'}
        </Button>

        <div className="flex items-center gap-1">
          <Link
            to={`/models/${model.id}`}
            aria-label={`View ${model.name}`}
            className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'h-7 px-2.5 text-[12px]' })}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Details
          </Link>
          {model.isCustom && (
            <>
              <Link
                to={`/models/${model.id}/edit`}
                aria-label={`Edit ${model.name}`}
                className={buttonClasses({ variant: 'ghost', size: 'sm', className: 'h-7 w-7 px-0' })}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              {onDeleteRequest && (
                <IconButton
                  label={`Delete ${model.name}`}
                  variant="danger"
                  size="sm"
                  onClick={() => onDeleteRequest(model)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
