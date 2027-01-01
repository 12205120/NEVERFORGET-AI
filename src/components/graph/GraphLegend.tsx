import {
  GRAPH_NODE_TYPE_META,
  GRAPH_RELATIONSHIP_META,
  GRAPH_RELATIONSHIP_TYPES,
} from '@/data/knowledgeGraphData';
import type { GraphNodeType } from '@/types';

const NODE_DOT_CLASS: Record<GraphNodeType, string> = {
  model: 'bg-text-primary',
  task: 'bg-accent-violet',
  concept: 'bg-accent-cyan',
  representation: 'bg-status-success',
  memory: 'bg-status-warning',
};

const EDGE_COLOR_VAR = {
  violet: 'var(--nf-accent-violet)',
  cyan: 'var(--nf-accent-cyan)',
  success: 'var(--nf-status-success)',
  warning: 'var(--nf-status-warning)',
  error: 'var(--nf-status-error)',
  muted: 'var(--nf-text-muted)',
} as const;

export function GraphLegend() {
  const nodeTypes: GraphNodeType[] = [
    'model',
    'task',
    'concept',
    'representation',
    'memory',
  ];

  return (
    <div className="flex flex-col gap-2.5 border-t border-border-muted bg-bg-sidebar/55 px-4 py-3 text-[11px]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-text-muted">
          Nodes:
        </span>
        {nodeTypes.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5 text-text-secondary">
            <span className={`h-2 w-2 rounded-full ${NODE_DOT_CLASS[type]}`} aria-hidden="true" />
            {GRAPH_NODE_TYPE_META[type].shortLabel}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-text-muted">
          Edges:
        </span>
        {GRAPH_RELATIONSHIP_TYPES.map((type) => {
          const meta = GRAPH_RELATIONSHIP_META[type];
          return (
            <span key={type} className="inline-flex items-center gap-1.5 text-text-secondary">
              <span
                aria-hidden="true"
                className="inline-block w-4 shrink-0"
                style={{
                  borderTop: `2px ${meta.dashed ? 'dashed' : 'solid'} ${EDGE_COLOR_VAR[meta.strokeToken]}`,
                }}
              />
              {meta.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
