import { Info, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  GRAPH_CLUSTER_MAP,
  GRAPH_NODE_TYPE_META,
  GRAPH_RELATIONSHIP_META,
} from '@/data/knowledgeGraphData';
import { useExperiments } from '@/context/ExperimentsContext';
import { useModels } from '@/context/ModelsContext';
import { Badge, Button } from '@/components/ui';
import type { KnowledgeEdgeRecord, KnowledgeNodeRecord } from '@/types';

export interface NodeDetailsPanelProps {
  node: KnowledgeNodeRecord;
  allNodes: KnowledgeNodeRecord[];
  allEdges: KnowledgeEdgeRecord[];
  onSelectNode: (id: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function NodeDetailsPanel({
  node,
  allNodes,
  allEdges,
  onSelectNode,
  onEdit,
  onDelete,
}: NodeDetailsPanelProps) {
  const { experiments } = useExperiments();
  const { models } = useModels();

  const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
  const incidentEdges = allEdges.filter(
    (e) => e.source === node.id || e.target === node.id,
  );

  const neighborNodes = Array.from(
    new Map(
      incidentEdges
        .map((e) => (e.source === node.id ? e.target : e.source))
        .map((nid) => nodeMap.get(nid))
        .filter((n): n is KnowledgeNodeRecord => Boolean(n))
        .map((n) => [n.id, n]),
    ).values(),
  );

  const linkedTasks = neighborNodes.filter((n) => n.type === 'task');
  const linkedConcepts = neighborNodes.filter((n) => n.type === 'concept');
  const linkedMemory = neighborNodes.filter((n) => n.type === 'memory');

  const modelRecord =
    node.type === 'model' && node.modelId
      ? models.find((m) => m.id === node.modelId)
      : undefined;

  const modelExperiments =
    node.type === 'model'
      ? experiments.filter(
          (exp) =>
            exp.model.architecture.toLowerCase() === node.label.toLowerCase() ||
            (node.modelId &&
              exp.model.identifier.toLowerCase() === node.modelId.toLowerCase()),
        )
      : [];

  return (
    <div className="space-y-4">
      <div className="space-y-2 border-b border-border-muted pb-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="violet" size="sm">
            {GRAPH_NODE_TYPE_META[node.type].label}
          </Badge>
          <Badge variant={node.isCustom ? 'cyan' : 'neutral'} size="sm">
            {node.isCustom ? 'Custom Node' : 'DEMO DATA'}
          </Badge>
        </div>
        <div>
          <p className="font-mono text-[10.5px] text-text-muted">{node.id}</p>
          <h4 className="mt-0.5 text-[15px] font-semibold text-text-primary">
            {node.label}
          </h4>
        </div>
        <p className="text-[12.5px] leading-[1.5] text-text-secondary">
          {node.description}
        </p>
        <p className="text-[11.5px] text-text-muted">
          Cluster:{' '}
          <span className="text-text-secondary">
            {GRAPH_CLUSTER_MAP[node.cluster].name}
          </span>
        </p>
      </div>

      {/* Type-Specific Metadata */}
      {node.type === 'task' && (
        <dl className="grid grid-cols-2 gap-3 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3 text-[12px]">
          <div>
            <dt className="text-[10.5px] uppercase text-text-muted">Sequence</dt>
            <dd className="mt-0.5 text-text-primary">
              {node.sequenceName ?? 'Custom sequence'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] uppercase text-text-muted">Position</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-violet">
              {node.sequencePosition ? `Stage ${node.sequencePosition}` : '—'}
            </dd>
          </div>
        </dl>
      )}

      {node.type === 'representation' && (
        <div className="space-y-2 rounded-[var(--nf-radius-sm)] border border-status-warning-border/60 bg-status-warning-soft/35 p-3 text-[12px] text-text-secondary">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning" aria-hidden="true" />
            <span>
              No actual model embeddings or latent representations are generated in Module 7.
            </span>
          </div>
          {node.representationMeta && (
            <p className="font-mono text-[11px] text-text-muted">
              {node.representationMeta}
            </p>
          )}
        </div>
      )}

      {node.type === 'memory' && (
        <dl className="grid grid-cols-2 gap-3 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3 text-[12px]">
          <div className="col-span-2">
            <dt className="text-[10.5px] uppercase text-text-muted">Strategy Association</dt>
            <dd className="mt-0.5 text-text-primary">
              {node.memoryStrategy ?? 'Not specified'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] uppercase text-text-muted">Importance (Demo)</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-cyan">
              {node.importance !== undefined ? node.importance.toFixed(2) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] uppercase text-text-muted">Vulnerability (Demo)</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-status-warning">
              {node.vulnerability !== undefined ? node.vulnerability.toFixed(2) : '—'}
            </dd>
          </div>
        </dl>
      )}

      {node.type === 'model' && (
        <div className="space-y-2 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3 text-[12px]">
          <div className="flex items-center justify-between">
            <span className="text-text-muted">Family</span>
            <span className="text-text-primary">
              {modelRecord?.family ?? 'Reference Model'}
            </span>
          </div>
          {modelRecord && (
            <Link
              to={`/models/${modelRecord.id}`}
              className="inline-block font-mono text-[11px] text-accent-violet hover:underline"
            >
              Open in Models Workspace →
            </Link>
          )}
          <div className="border-t border-border-muted pt-2">
            <p className="text-[10.5px] uppercase text-text-muted">
              Linked Experiments (live state)
            </p>
            {modelExperiments.length > 0 ? (
              <ul className="mt-1 space-y-1">
                {modelExperiments.map((exp) => (
                  <li key={exp.id}>
                    <Link
                      to={`/experiments/${exp.id}`}
                      className="font-mono text-[11.5px] text-accent-cyan hover:underline"
                    >
                      {exp.id} · {exp.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11.5px] text-text-muted">
                No experiments linked in current state.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Connected Entities Summary */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
          Connected Entities ({incidentEdges.length} relationships)
        </p>

        {linkedTasks.length > 0 && (
          <div>
            <p className="mb-1 text-[11px] text-text-muted">Tasks</p>
            <div className="flex flex-wrap gap-1.5">
              {linkedTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectNode(t.id)}
                  className="cursor-pointer rounded-full border border-accent-violet-border bg-accent-violet-soft px-2 py-[2px] text-[11px] text-accent-violet hover:opacity-85"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {linkedConcepts.length > 0 && (
          <div>
            <p className="mb-1 text-[11px] text-text-muted">Concepts</p>
            <div className="flex flex-wrap gap-1.5">
              {linkedConcepts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectNode(c.id)}
                  className="cursor-pointer rounded-full border border-accent-cyan-border bg-accent-cyan-soft px-2 py-[2px] text-[11px] text-accent-cyan hover:opacity-85"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {linkedMemory.length > 0 && (
          <div>
            <p className="mb-1 text-[11px] text-text-muted">Memory Pools</p>
            <div className="flex flex-wrap gap-1.5">
              {linkedMemory.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectNode(m.id)}
                  className="cursor-pointer rounded-full border border-status-warning-border bg-status-warning-soft px-2 py-[2px] text-[11px] text-status-warning hover:opacity-85"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {incidentEdges.length > 0 ? (
          <ul className="max-h-[140px] space-y-1 overflow-y-auto border-t border-border-muted pt-2 text-[11.5px]">
            {incidentEdges.map((edge) => {
              const otherId = edge.source === node.id ? edge.target : edge.source;
              const other = nodeMap.get(otherId);
              return (
                <li key={edge.id} className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="truncate">
                    <span className="font-mono text-[10.5px] text-text-muted">
                      {GRAPH_RELATIONSHIP_META[edge.type].label}
                    </span>{' '}
                    → {other?.label ?? otherId}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[12px] text-text-muted">No connected relationships yet.</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 border-t border-border-muted pt-3.5">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Pencil className="h-3.5 w-3.5" />}
          onClick={onEdit}
          className="flex-1"
        >
          Edit Node
        </Button>
        <Button
          variant="danger"
          size="sm"
          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          onClick={onDelete}
          className="flex-1"
        >
          Delete Node
        </Button>
      </div>
    </div>
  );
}
