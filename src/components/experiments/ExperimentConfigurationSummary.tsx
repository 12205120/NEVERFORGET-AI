import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import { Badge } from '@/components/ui';
import type { ExperimentDraftInput } from '@/types';

export interface ExperimentConfigurationSummaryProps {
  config: ExperimentDraftInput;
  compact?: boolean;
}

function SummaryField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-0.5">
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
        {label}
      </dt>
      <dd
        className={
          mono
            ? 'break-words font-mono text-[12.5px] text-text-primary'
            : 'break-words text-[13px] text-text-primary'
        }
      >
        {value || '—'}
      </dd>
    </div>
  );
}

export function ExperimentConfigurationSummary({
  config,
  compact = false,
}: ExperimentConfigurationSummaryProps) {
  const method = LEARNING_METHOD_MAP[config.method];

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Basic Information */}
      <section className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="text-[12.5px] font-semibold text-text-primary">
            Basic Information
          </h4>
          <Badge variant="violet" size="sm">
            Draft Spec
          </Badge>
        </div>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SummaryField label="Experiment Name" value={config.name} />
          <SummaryField label="Research Objective" value={config.objective} />
          <div className="sm:col-span-2">
            <SummaryField label="Description" value={config.description} />
          </div>
        </dl>
      </section>

      {/* Model & Dataset */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 p-4">
          <h4 className="mb-3 text-[12.5px] font-semibold text-text-primary">
            Model Configuration
          </h4>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SummaryField
              label="Architecture"
              value={config.model.architecture}
              mono
            />
            <SummaryField
              label="Identifier"
              value={config.model.identifier}
              mono
            />
            <div className="sm:col-span-2">
              <SummaryField
                label="Initial Checkpoint"
                value={config.model.checkpoint?.trim() || 'None specified (from scratch)'}
                mono
              />
            </div>
          </dl>
        </section>

        <section className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 p-4">
          <h4 className="mb-3 text-[12.5px] font-semibold text-text-primary">
            Dataset Configuration
          </h4>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SummaryField label="Dataset" value={config.dataset.name} />
            <SummaryField
              label="Classes"
              value={`${config.dataset.numClasses} classes`}
              mono
            />
            <div className="sm:col-span-2">
              <SummaryField label="Split" value={config.dataset.split} mono />
            </div>
          </dl>
        </section>
      </div>

      {/* Method & Memory */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-[12.5px] font-semibold text-text-primary">
              Continual Learning Method
            </h4>
            <Badge variant="cyan" size="sm">
              {method.category}
            </Badge>
          </div>
          <p className="text-[13px] font-medium text-text-primary">
            {method.name}
          </p>
          <p className="mt-1 text-[12px] leading-[1.5] text-text-secondary">
            {method.description}
          </p>
        </section>

        <section className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 p-4">
          <h4 className="mb-3 text-[12.5px] font-semibold text-text-primary">
            Memory Configuration
          </h4>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SummaryField
              label="Memory Budget"
              value={`${config.memory.budget} ${config.memory.unit}`}
              mono
            />
            <SummaryField
              label="Replay Buffer"
              value={
                method.supportsReplayBuffer
                  ? `${config.memory.replayBufferCapacity ?? 0} samples`
                  : 'Not applicable'
              }
              mono
            />
            {config.memory.memoryConfigId && (
              <div className="sm:col-span-2">
                <SummaryField
                  label="Linked Memory Lab Config"
                  value={`${config.memory.memoryConfigId} · ${config.memory.memoryStrategyName ?? 'Configured'}`}
                  mono
                />
              </div>
            )}
          </dl>
          <p className="mt-2.5 text-[11px] text-text-muted">
            Configuration only — actual memory allocation is not performed in Module 3.
          </p>
        </section>
      </div>

      {/* Task Sequence */}
      <section className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-[12.5px] font-semibold text-text-primary">
            Task Sequence ({config.taskSequence.tasks.length} tasks)
          </h4>
          <Badge variant="neutral" size="sm">
            Ordering: {config.taskSequence.ordering}
          </Badge>
        </div>
        <ol className="flex flex-wrap gap-2">
          {config.taskSequence.tasks.map((task, idx) => (
            <li
              key={task.id}
              className="inline-flex items-center gap-2 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-surface px-2.5 py-1.5 text-[12px]"
            >
              <span className="font-mono text-[10.5px] font-semibold text-accent-violet">
                T{idx + 1}
              </span>
              <span className="text-text-primary">{task.name}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
