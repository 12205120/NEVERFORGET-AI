import { RotateCcw } from 'lucide-react';
import {
  GRAPH_CLUSTERS,
  GRAPH_NODE_TYPE_META,
  GRAPH_RELATIONSHIP_META,
  GRAPH_RELATIONSHIP_TYPES,
} from '@/data/knowledgeGraphData';
import { Badge, Button, Select } from '@/components/ui';
import type {
  GraphClusterId,
  GraphFilterState,
  GraphNodeType,
  GraphRelationshipType,
} from '@/types';
import { GraphSearch } from './GraphSearch';

export interface GraphFiltersProps {
  filters: GraphFilterState;
  sequenceOptions: { value: string; label: string }[];
  onChange: (next: GraphFilterState) => void;
  onReset: () => void;
  visibleNodesCount: number;
  totalNodesCount: number;
  visibleEdgesCount: number;
}

export function GraphFilters({
  filters,
  sequenceOptions,
  onChange,
  onReset,
  visibleNodesCount,
  totalNodesCount,
  visibleEdgesCount,
}: GraphFiltersProps) {
  const activeLabels: string[] = [];
  if (filters.search.trim()) activeLabels.push(`Search: "${filters.search.trim()}"`);
  if (filters.nodeType !== 'all')
    activeLabels.push(`Node: ${GRAPH_NODE_TYPE_META[filters.nodeType].shortLabel}`);
  if (filters.relationshipType !== 'all')
    activeLabels.push(
      `Edge: ${GRAPH_RELATIONSHIP_META[filters.relationshipType].label}`,
    );
  if (filters.sequenceId !== 'all') {
    const seq = sequenceOptions.find((s) => s.value === filters.sequenceId);
    activeLabels.push(`Seq: ${seq?.label ?? filters.sequenceId}`);
  }
  if (filters.cluster !== 'all') {
    const c = GRAPH_CLUSTERS.find((item) => item.id === filters.cluster);
    activeLabels.push(`Cluster: ${c?.name ?? filters.cluster}`);
  }

  return (
    <div className="space-y-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-3.5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
        <div className="sm:col-span-2 xl:col-span-1">
          <GraphSearch
            value={filters.search}
            onChange={(search) => onChange({ ...filters, search })}
          />
        </div>

        <Select
          aria-label="Filter by node type"
          value={filters.nodeType}
          options={[
            { value: 'all', label: 'All node types' },
            { value: 'model', label: 'Models' },
            { value: 'task', label: 'Tasks' },
            { value: 'concept', label: 'Concepts' },
            { value: 'representation', label: 'Representations' },
            { value: 'memory', label: 'Memory Items' },
          ]}
          onChange={(e) =>
            onChange({
              ...filters,
              nodeType: e.target.value as GraphNodeType | 'all',
            })
          }
        />

        <Select
          aria-label="Filter by relationship type"
          value={filters.relationshipType}
          options={[
            { value: 'all', label: 'All relationships' },
            ...GRAPH_RELATIONSHIP_TYPES.map((rt) => ({
              value: rt,
              label: GRAPH_RELATIONSHIP_META[rt].label,
            })),
          ]}
          onChange={(e) =>
            onChange({
              ...filters,
              relationshipType: e.target.value as GraphRelationshipType | 'all',
            })
          }
        />

        <Select
          aria-label="Filter by task sequence"
          value={filters.sequenceId}
          options={[
            { value: 'all', label: 'All sequences' },
            ...sequenceOptions,
          ]}
          onChange={(e) =>
            onChange({ ...filters, sequenceId: e.target.value })
          }
        />

        <Select
          aria-label="Filter by knowledge cluster"
          value={filters.cluster}
          options={[
            { value: 'all', label: 'All clusters' },
            ...GRAPH_CLUSTERS.map((c) => ({ value: c.id, label: c.name })),
          ]}
          onChange={(e) =>
            onChange({
              ...filters,
              cluster: e.target.value as GraphClusterId | 'all',
            })
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted pt-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11.5px] tabular-nums text-text-muted">
            {visibleNodesCount}/{totalNodesCount} nodes · {visibleEdgesCount} edges
          </span>
          {activeLabels.map((lbl) => (
            <Badge key={lbl} variant="violet" size="sm">
              {lbl}
            </Badge>
          ))}
        </div>

        {activeLabels.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={onReset}
          >
            Clear All Filters
          </Button>
        )}
      </div>
    </div>
  );
}
