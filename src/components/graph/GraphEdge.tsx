import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { GRAPH_RELATIONSHIP_META } from '@/data/knowledgeGraphData';
import type { KnowledgeEdgeRecord } from '@/types';

export interface KnowledgeFlowEdgeData extends Record<string, unknown> {
  record: KnowledgeEdgeRecord;
  highlighted?: boolean;
  dimmed?: boolean;
}

export type KnowledgeFlowEdge = Edge<KnowledgeFlowEdgeData, 'knowledgeEdge'>;

const STROKE_COLORS = {
  violet: 'var(--nf-accent-violet)',
  cyan: 'var(--nf-accent-cyan)',
  success: 'var(--nf-status-success)',
  warning: 'var(--nf-status-warning)',
  error: 'var(--nf-status-error)',
  muted: 'var(--nf-text-muted)',
} as const;

export const GraphEdge = memo(function GraphEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<KnowledgeFlowEdge>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  if (!data?.record) {
    return <BaseEdge id={id} path={edgePath} />;
  }

  const meta = GRAPH_RELATIONSHIP_META[data.record.type];
  const color = STROKE_COLORS[meta.strokeToken];
  const isActive = Boolean(selected || data.highlighted);
  const opacity = data.dimmed ? 0.14 : isActive ? 1 : 0.62;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: color,
          strokeWidth: isActive ? 2.4 : 1.5,
          strokeDasharray: meta.dashed ? '5 4' : undefined,
          opacity,
          transition: 'opacity 140ms ease, stroke-width 140ms ease',
        }}
      />
      {isActive && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              borderColor: color,
            }}
            className="pointer-events-none nodrag nopan absolute rounded-full border bg-bg-elevated px-2 py-[2px] font-mono text-[9.5px] font-medium whitespace-nowrap text-text-primary shadow-md"
          >
            {meta.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
});
