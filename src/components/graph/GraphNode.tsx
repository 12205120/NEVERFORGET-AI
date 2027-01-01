import { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import {
  BrainCircuit,
  Cpu,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { GraphNodeType, KnowledgeNodeRecord } from '@/types';

export interface KnowledgeFlowNodeData extends Record<string, unknown> {
  record: KnowledgeNodeRecord;
  dimmed?: boolean;
  isMatch?: boolean;
  isConnected?: boolean;
}

export type KnowledgeFlowNode = Node<KnowledgeFlowNodeData, 'knowledgeNode'>;

const TYPE_STYLE: Record<
  GraphNodeType,
  { border: string; iconBg: string; iconColor: string; label: string; Icon: typeof Cpu }
> = {
  model: {
    border: 'border-l-text-primary',
    iconBg: 'bg-bg-elevated text-text-primary',
    iconColor: 'text-text-primary',
    label: 'MODEL',
    Icon: Layers,
  },
  task: {
    border: 'border-l-accent-violet',
    iconBg: 'bg-accent-violet-soft text-accent-violet',
    iconColor: 'text-accent-violet',
    label: 'TASK',
    Icon: GitBranch,
  },
  concept: {
    border: 'border-l-accent-cyan',
    iconBg: 'bg-accent-cyan-soft text-accent-cyan',
    iconColor: 'text-accent-cyan',
    label: 'CONCEPT',
    Icon: Sparkles,
  },
  representation: {
    border: 'border-l-status-success',
    iconBg: 'bg-status-success-soft text-status-success',
    iconColor: 'text-status-success',
    label: 'REPR.',
    Icon: Cpu,
  },
  memory: {
    border: 'border-l-status-warning',
    iconBg: 'bg-status-warning-soft text-status-warning',
    iconColor: 'text-status-warning',
    label: 'MEMORY',
    Icon: BrainCircuit,
  },
};

export const GraphNode = memo(function GraphNode({
  data,
  selected,
}: NodeProps<KnowledgeFlowNode>) {
  const { record, dimmed, isMatch, isConnected } = data;
  const style = TYPE_STYLE[record.type];
  const Icon = style.Icon;

  return (
    <div
      title={`${record.label} (${record.id}) — ${record.description}`}
      className={cn(
        'w-[208px] rounded-[var(--nf-radius-md)] border border-l-[3px] bg-bg-surface px-3 py-2.5 text-left shadow-md transition-all duration-[var(--nf-duration-fast)]',
        style.border,
        selected
          ? 'border-accent-violet ring-2 ring-accent-violet/45 bg-bg-elevated'
          : isMatch
            ? 'border-accent-cyan ring-2 ring-accent-cyan/40'
            : isConnected
              ? 'border-border-strong bg-bg-elevated/85'
              : 'border-border-subtle hover:border-border-strong',
        dimmed && 'opacity-28',
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-bg-canvas !bg-border-strong"
      />
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            'mt-0.5 flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-[var(--nf-radius-xs)]',
            style.iconBg,
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-text-muted">
              {style.label}
            </span>
            <span className="font-mono text-[9px] text-text-muted">
              {record.id}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[12.5px] font-semibold leading-tight text-text-primary">
            {record.label}
          </p>
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-bg-canvas !bg-border-strong"
      />
    </div>
  );
});
