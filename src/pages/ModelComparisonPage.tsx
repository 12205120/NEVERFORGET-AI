import { ArrowLeft, GitCompare, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useModels } from '@/context/ModelsContext';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  Badge,
  Button,
  buttonClasses,
  Card,
  EmptyState,
  Select,
} from '@/components/ui';
import { ModelComparisonTable } from '@/components/models';

export function ModelComparisonPage() {
  const { models, compareIds, toggleCompare, removeFromCompare, clearCompare } =
    useModels();

  const selectedModels = models.filter((m) => compareIds.includes(m.id));
  const unselectedModels = models.filter((m) => !compareIds.includes(m.id));

  return (
    <PageContainer>
      <PageHeader
        title="Model Comparison"
        breadcrumbs={[
          { label: 'Intelligence', to: '/' },
          { label: 'Models', to: '/models' },
          { label: 'Compare' },
        ]}
        badge={
          <Badge variant="cyan" dot>
            Reasoned Estimates
          </Badge>
        }
        description="Side-by-side comparison of architecture families, parameter footprints, memory notes, and continual-learning trade-offs."
        actions={
          <>
            {selectedModels.length > 0 && (
              <Button variant="ghost" onClick={clearCompare}>
                Clear All
              </Button>
            )}
            <Link
              to="/models"
              className={buttonClasses({ variant: 'secondary' })}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Back to Models
            </Link>
          </>
        }
      />

      {/* Add model selector */}
      {unselectedModels.length > 0 && selectedModels.length < 4 && (
        <div className="flex flex-wrap items-end gap-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-4">
          <div className="w-full max-w-[320px]">
            <Select
              label="Add Model to Comparison (max 4)"
              defaultValue=""
              options={[
                { value: '', label: 'Select a model to add…', disabled: true },
                ...unselectedModels.map((m) => ({
                  value: m.id,
                  label: `${m.name} (${m.parameterCountLabel})`,
                })),
              ]}
              onChange={(e) => {
                if (e.target.value) {
                  toggleCompare(e.target.value);
                  e.target.value = '';
                }
              }}
            />
          </div>
          <span className="pb-2 text-[12px] text-text-muted">
            {4 - selectedModels.length} comparison {4 - selectedModels.length === 1 ? 'slot' : 'slots'} remaining
          </span>
        </div>
      )}

      {selectedModels.length >= 2 ? (
        <ModelComparisonTable
          models={selectedModels}
          onRemove={removeFromCompare}
        />
      ) : (
        <Card>
          <EmptyState
            icon={<GitCompare className="h-5 w-5" />}
            title={
              selectedModels.length === 1
                ? `Select at least one more model to compare with ${selectedModels[0].name}`
                : 'Select two or more models to compare'
            }
            description="Choose up to four architectures using the selector above or from the Models catalog."
            action={
              <Link
                to="/models"
                className={buttonClasses({ variant: 'primary' })}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Browse Models
              </Link>
            }
          />
        </Card>
      )}
    </PageContainer>
  );
}
