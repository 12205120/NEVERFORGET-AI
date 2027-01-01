import { ArrowRight, Focus, Info, Pencil, Trash2 } from 'lucide-react';
import { GRAPH_RELATIONSHIP_META } from '@/data/knowledgeGraphData';
import { Badge, Button } from '@/components/ui';
import type { KnowledgeEdgeRecord, KnowledgeNodeRecord } from '@/types';

export interface RelationshipInspectorProps {
  edge: KnowledgeEdgeRecord;
  nodes: KnowledgeNodeRecord[];
  onFocusEndpoints: (sourceId: string, targetId: string) => void;
  onSelectNode: (id: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function RelationshipInspector({
  edge,
  nodes,
  onFocusEndpoints,
  onSelectNode,
  onEdit,
  onDelete,
}: RelationshipInspectorProps) {
  const meta = GRAPH_RELATIONSHIP_META[edge.type];
  const sourceNode = nodes.find((n) => n.id === edge.source);
  const targetNode = nodes.find((n) => n.id === edge.target);

  return (
    <div className="space-y-4">
      <div className="space-y-2 border-b border-border-muted pb-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="violet" size="sm">
            {meta.label}
          </Badge>
          <Badge variant={edge.isCustom ? 'cyan' : 'neutral'} size="sm">
            {edge.isCustom ? 'Custom Edge' : 'DEMO DATA'}
          </Badge>
        </div>
        <p className="font-mono text-[10.5px] text-text-muted">{edge.id}</p>
        <p className="text-[12.5px] leading-[1.5] text-text-secondary">
          {edge.description}
        </p>
      </div>

      {/* Connected Endpoints */}
      <div className="space-y-2 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-3">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
          Relationship Endpoints
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onSelectNode(edge.source)}
            className="cursor-pointer rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-surface px-2.5 py-2 text-left transition-colors hover:border-accent-violet"
          >
            <p className="font-mono text-[9.5px] uppercase text-text-muted">Source</p>
            <p className="text-[12.5px] font-medium text-text-primary">
              {sourceNode?.label ?? edge.source}
            </p>
          </button>

          <div className="flex items-center justify-center gap-1.5 font-mono text-[10.5px] text-accent-cyan">
            <ArrowRight className="h-3.5 w-3.5 rotate-90" aria-hidden="true" />
            <span>{meta.label}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectNode(edge.target)}
            className="cursor-pointer rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-surface px-2.5 py-2 text-left transition-colors hover:border-accent-violet"
          >
            <p className="font-mono text-[9.5px] uppercase text-text-muted">Target</p>
            <p className="text-[12.5px] font-medium text-text-primary">
              {targetNode?.label ?? edge.target}
            </p>
          </button>
        </div>
      </div>

      {(edge.taskId || edge.experimentId) && (
        <dl className="grid grid-cols-2 gap-3 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3 text-[12px]">
          {edge.taskId && (
            <div>
              <dt className="text-[10.5px] uppercase text-text-muted">Task ID</dt>
              <dd className="mt-0.5 font-mono text-text-primary">{edge.taskId}</dd>
            </div>
          )}
          {edge.experimentId && (
            <div>
              <dt className="text-[10.5px] uppercase text-text-muted">Experiment</dt>
              <dd className="mt-0.5 font-mono text-accent-cyan">{edge.experimentId}</dd>
            </div>
          )}
        </dl>
      )}

      <div className="flex items-start gap-2 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas/70 px-3 py-2 text-[11.5px] text-text-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-cyan" aria-hidden="true" />
        <span>Relationships are illustrative and manually defined for this prototype.</span>
      </div>

      <Button
        variant="outline"
        size="sm"
        leftIcon={<Focus className="h-3.5 w-3.5" />}
        onClick={() => onFocusEndpoints(edge.source, edge.target)}
        className="w-full"
      >
        Focus Connected Nodes
      </Button>

      <div className="flex items-center gap-2 border-t border-border-muted pt-3">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Pencil className="h-3.5 w-3.5" />}
          onClick={onEdit}
          className="flex-1"
        >
          Edit
        </Button>
        <Button
          variant="danger"
          size="sm"
          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          onClick={onDelete}
          className="flex-1"
        >
          Delete
        </Button>
      </div>
    </div>
  );
}
