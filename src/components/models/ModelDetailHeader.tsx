import { ArrowLeft, Check, GitCompare, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout';
import { Badge, Button, buttonClasses } from '@/components/ui';
import type { ModelRecord } from '@/types';
import { ModelFamilyBadge } from './ModelFamilyBadge';

export interface ModelDetailHeaderProps {
  model: ModelRecord;
  isSelectedForCompare: boolean;
  onToggleCompare: () => void;
  onDeleteRequest?: () => void;
}

export function ModelDetailHeader({
  model,
  isSelectedForCompare,
  onToggleCompare,
  onDeleteRequest,
}: ModelDetailHeaderProps) {
  return (
    <PageHeader
      title={model.name}
      breadcrumbs={[
        { label: 'Intelligence', to: '/' },
        { label: 'Models', to: '/models' },
        { label: model.id },
      ]}
      badge={
        <div className="flex flex-wrap items-center gap-2">
          <ModelFamilyBadge family={model.family} size="md" />
          <Badge variant={model.isCustom ? 'cyan' : 'neutral'}>
            {model.isCustom ? 'Custom Configuration' : 'Catalog Metadata'}
          </Badge>
        </div>
      }
      description={model.description}
      actions={
        <>
          <Button
            variant={isSelectedForCompare ? 'primary' : 'outline'}
            leftIcon={
              isSelectedForCompare ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <GitCompare className="h-3.5 w-3.5" />
              )
            }
            onClick={onToggleCompare}
          >
            {isSelectedForCompare ? 'In Compare' : 'Add to Compare'}
          </Button>
          {model.isCustom && (
            <>
              <Link
                to={`/models/${model.id}/edit`}
                className={buttonClasses({ variant: 'secondary' })}
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Edit
              </Link>
              {onDeleteRequest && (
                <Button
                  variant="danger"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={onDeleteRequest}
                >
                  Delete
                </Button>
              )}
            </>
          )}
          <Link to="/models" className={buttonClasses({ variant: 'ghost' })}>
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Models
          </Link>
        </>
      }
    />
  );
}
