import { Check, Eye, GitCompare, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, buttonClasses, IconButton } from '@/components/ui';
import type { ModelRecord } from '@/types';
import { ModelFamilyBadge } from './ModelFamilyBadge';

export interface ModelTableProps {
  models: ModelRecord[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onDeleteRequest?: (model: ModelRecord) => void;
}

export function ModelTable({
  models,
  compareIds,
  onToggleCompare,
  onDeleteRequest,
}: ModelTableProps) {
  return (
    <div className="overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-sidebar/70">
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Model
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Family
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Architecture
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Est. Params
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Modality
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Source
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border-muted">
            {models.map((model) => {
              const selected = compareIds.includes(model.id);
              return (
                <tr
                  key={model.id}
                  className="transition-colors duration-[var(--nf-duration-fast)] hover:bg-bg-elevated/45"
                >
                  <td className="px-3 py-3">
                    <div className="min-w-[165px]">
                      <Link
                        to={`/models/${model.id}`}
                        className="font-medium text-text-primary transition-colors hover:text-accent-violet"
                      >
                        {model.name}
                      </Link>
                      <p className="font-mono text-[10.5px] text-text-muted">
                        {model.id}
                      </p>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <ModelFamilyBadge family={model.family} compact />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[12px] text-text-secondary">
                    {model.architectureType}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[12px] tabular-nums text-text-primary">
                    {model.parameterCountLabel}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[12px] text-text-secondary">
                    {model.modality}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <Badge variant={model.isCustom ? 'cyan' : 'neutral'} size="sm">
                      {model.isCustom ? 'Custom' : 'Catalog'}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant={selected ? 'primary' : 'outline'}
                        size="sm"
                        className="h-7 px-2 text-[11.5px]"
                        onClick={() => onToggleCompare(model.id)}
                        aria-label={selected ? `Remove ${model.name} from compare` : `Add ${model.name} to compare`}
                      >
                        {selected ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <GitCompare className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Link
                        to={`/models/${model.id}`}
                        aria-label={`View ${model.name}`}
                        className={buttonClasses({ variant: 'ghost', size: 'sm', className: 'h-7 w-7 px-0' })}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted bg-bg-sidebar/40 px-4 py-2.5 text-[11.5px] text-text-muted">
        <span className="tabular-nums">{models.length} models</span>
        <span className="font-mono">
          Approximate reference metadata · Not loaded for inference
        </span>
      </div>
    </div>
  );
}
