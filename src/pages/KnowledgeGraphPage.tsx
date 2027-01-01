import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Info,
  Link2,
  Network,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  FUTURE_KNOWLEDGE_INTELLIGENCE,
  GRAPH_CLUSTERS,
  GRAPH_DEMO_NOTICE,
  GRAPH_RESEARCH_APPLICATIONS,
} from '@/data/knowledgeGraphData';
import { useKnowledgeGraph } from '@/context/KnowledgeGraphContext';
import { PageContainer, PageHeader, SectionHeader } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Tabs,
  useToast,
} from '@/components/ui';
import {
  AddNodeForm,
  AddRelationshipForm,
  GraphConfirmationDialog,
  GraphFilters,
  GraphSummaryCard,
  KnowledgeClusterPanel,
  KnowledgeGraphCanvas,
  NodeDetailsPanel,
  RelationshipInspector,
} from '@/components/graph';
import type {
  EdgeDraftInput,
  GraphClusterId,
  GraphFilterState,
  KnowledgeEdgeRecord,
  KnowledgeNodeRecord,
  NodeDraftInput,
} from '@/types';

const DEFAULT_FILTERS: GraphFilterState = {
  search: '',
  nodeType: 'all',
  relationshipType: 'all',
  sequenceId: 'all',
  cluster: 'all',
};

export function KnowledgeGraphPage() {
  const {
    nodes,
    edges,
    selectedNodeId,
    selectedEdgeId,
    setSelectedNodeId,
    setSelectedEdgeId,
    addNode,
    updateNode,
    deleteNode,
    updateNodePosition,
    addEdge,
    updateEdge,
    deleteEdge,
    resetPositions,
  } = useKnowledgeGraph();
  const { toast } = useToast();

  const [filters, setFilters] = useState<GraphFilterState>(DEFAULT_FILTERS);
  const [inspectorTab, setInspectorTab] = useState<'details' | 'clusters'>(
    'details',
  );
  const [focusRequestIds, setFocusRequestIds] = useState<string[] | null>(null);

  // Modals
  const [nodeModalOpen, setNodeModalOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<KnowledgeNodeRecord | null>(
    null,
  );
  const [edgeModalOpen, setEdgeModalOpen] = useState(false);
  const [editingEdge, setEditingEdge] = useState<KnowledgeEdgeRecord | null>(
    null,
  );
  const [deleteNodeTarget, setDeleteNodeTarget] =
    useState<KnowledgeNodeRecord | null>(null);
  const [deleteEdgeTarget, setDeleteEdgeTarget] =
    useState<KnowledgeEdgeRecord | null>(null);

  const sequenceOptions = useMemo(() => {
    const map = new Map<string, string>();
    nodes.forEach((n) => {
      if (n.sequenceId && n.sequenceName) {
        map.set(n.sequenceId, `${n.sequenceId} · ${n.sequenceName}`);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [nodes]);

  const { visibleNodes, visibleEdges, matchedNodeIds } = useMemo(() => {
    const needle = filters.search.trim().toLowerCase();

    const searchMatches = new Set(
      nodes
        .filter(
          (n) =>
            needle &&
            (n.label.toLowerCase().includes(needle) ||
              n.id.toLowerCase().includes(needle) ||
              n.description.toLowerCase().includes(needle)),
        )
        .map((n) => n.id),
    );

    const nodePool = nodes.filter((n) => {
      if (filters.nodeType !== 'all' && n.type !== filters.nodeType) return false;
      if (filters.cluster !== 'all' && n.cluster !== filters.cluster) return false;
      if (
        filters.sequenceId !== 'all' &&
        n.type === 'task' &&
        n.sequenceId !== filters.sequenceId
      ) {
        return false;
      }
      return true;
    });

    const nodePoolIds = new Set(nodePool.map((n) => n.id));

    let edgePool = edges.filter(
      (e) => nodePoolIds.has(e.source) && nodePoolIds.has(e.target),
    );
    if (filters.relationshipType !== 'all') {
      edgePool = edgePool.filter((e) => e.type === filters.relationshipType);
    }

    let finalNodes = nodePool;
    if (filters.sequenceId !== 'all') {
      const seqTaskIds = new Set(
        nodePool
          .filter((n) => n.type === 'task' && n.sequenceId === filters.sequenceId)
          .map((n) => n.id),
      );
      const keepIds = new Set(seqTaskIds);
      edgePool.forEach((e) => {
        if (seqTaskIds.has(e.source)) keepIds.add(e.target);
        if (seqTaskIds.has(e.target)) keepIds.add(e.source);
      });
      finalNodes = nodePool.filter((n) => keepIds.has(n.id));
      edgePool = edgePool.filter(
        (e) => keepIds.has(e.source) && keepIds.has(e.target),
      );
    }

    if (filters.relationshipType !== 'all') {
      const participating = new Set<string>();
      edgePool.forEach((e) => {
        participating.add(e.source);
        participating.add(e.target);
      });
      finalNodes = finalNodes.filter((n) => participating.has(n.id));
    }

    if (needle) {
      const matched = finalNodes.filter((n) => searchMatches.has(n.id));
      if (matched.length === 0) {
        finalNodes = [];
        edgePool = [];
      }
    }

    return {
      visibleNodes: finalNodes,
      visibleEdges: edgePool,
      matchedNodeIds: searchMatches,
    };
  }, [nodes, edges, filters]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );
  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId],
  );

  const connectedConceptsCount = useMemo(() => {
    const connectedIds = new Set<string>();
    edges.forEach((e) => {
      connectedIds.add(e.source);
      connectedIds.add(e.target);
    });
    return nodes.filter((n) => n.type === 'concept' && connectedIds.has(n.id))
      .length;
  }, [nodes, edges]);

  const handleSelectCluster = (cluster: GraphClusterId | 'all') => {
    setFilters({ ...filters, cluster });
    if (cluster === 'all') {
      setFocusRequestIds(nodes.map((n) => n.id));
    } else {
      const ids = nodes.filter((n) => n.cluster === cluster).map((n) => n.id);
      if (ids.length > 0) setFocusRequestIds(ids);
    }
  };

  const handleNodeSubmit = (draft: NodeDraftInput) => {
    if (editingNode) {
      updateNode(editingNode.id, draft);
      toast({
        variant: 'success',
        title: 'Node updated',
        description: `Saved metadata changes for "${draft.label}".`,
      });
    } else {
      const created = addNode(draft);
      toast({
        variant: 'success',
        title: 'Node added',
        description: `Added ${created.id} (${created.label}) to the knowledge graph.`,
      });
      setInspectorTab('details');
    }
  };

  const handleEdgeSubmit = (draft: EdgeDraftInput) => {
    if (editingEdge) {
      const res = updateEdge(editingEdge.id, draft);
      if (res.ok) {
        toast({
          variant: 'success',
          title: 'Relationship updated',
          description: `Saved relationship ${editingEdge.id}.`,
        });
      }
      return res;
    }
    const res = addEdge(draft);
    if (res.ok && res.edge) {
      toast({
        variant: 'success',
        title: 'Relationship created',
        description: `Linked ${draft.source} → ${draft.target}.`,
      });
      setInspectorTab('details');
    }
    return res;
  };

  const confirmDeleteNode = () => {
    if (!deleteNodeTarget) return;
    const { removedEdges } = deleteNode(deleteNodeTarget.id);
    toast({
      variant: 'success',
      title: 'Node deleted',
      description: `Removed ${deleteNodeTarget.label}${removedEdges > 0 ? ` and ${removedEdges} connected relationships` : ''}.`,
    });
    setDeleteNodeTarget(null);
  };

  const confirmDeleteEdge = () => {
    if (!deleteEdgeTarget) return;
    deleteEdge(deleteEdgeTarget.id);
    toast({
      variant: 'success',
      title: 'Relationship deleted',
      description: `Removed ${deleteEdgeTarget.id}.`,
    });
    setDeleteEdgeTarget(null);
  };

  const deleteNodeIncidentCount = deleteNodeTarget
    ? edges.filter(
        (e) =>
          e.source === deleteNodeTarget.id || e.target === deleteNodeTarget.id,
      ).length
    : 0;

  return (
    <PageContainer maxWidth="wide">
      <PageHeader
        title="Knowledge Graph"
        breadcrumbs={[{ label: 'Intelligence', to: '/' }, { label: 'Knowledge Graph' }]}
        badge={
          <Badge variant="violet" dot>
            DEMO DATA
          </Badge>
        }
        description="Explore relationships between learned concepts, sequential tasks, and memory structures."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<Link2 className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditingEdge(null);
                setEdgeModalOpen(true);
              }}
            >
              Add Relationship
            </Button>
            <Button
              variant="primary"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditingNode(null);
                setNodeModalOpen(true);
              }}
            >
              Add Node
            </Button>
          </>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-accent-cyan-border/55 bg-accent-cyan-soft/45 px-4 py-2.5 text-[12px] text-text-secondary sm:items-center"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan sm:mt-0" aria-hidden="true" />
        <span>{GRAPH_DEMO_NOTICE}</span>
      </div>

      {/* Summary Cards */}
      <section aria-label="Knowledge graph summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <GraphSummaryCard
            label="Total Knowledge Nodes"
            value={nodes.length}
            description="Illustrative graph entities"
            accent="violet"
            statusVariant="violet"
            icon={<Network className="h-3.5 w-3.5" />}
          />
          <GraphSummaryCard
            label="Relationships"
            value={edges.length}
            description="Manual semantic links"
            accent="cyan"
            statusVariant="cyan"
            icon={<Link2 className="h-3.5 w-3.5" />}
          />
          <GraphSummaryCard
            label="Connected Concepts"
            value={connectedConceptsCount}
            description="Linked visual/semantic"
            accent="neutral"
            statusVariant="success"
            icon={<Sparkles className="h-3.5 w-3.5" />}
          />
          <GraphSummaryCard
            label="Knowledge Clusters"
            value={GRAPH_CLUSTERS.length}
            description="Manual demo groupings"
            accent="neutral"
            statusVariant="neutral"
            icon={<Compass className="h-3.5 w-3.5" />}
          />
        </div>
      </section>

      {/* Search & Filter Bar */}
      <GraphFilters
        filters={filters}
        sequenceOptions={sequenceOptions}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        visibleNodesCount={visibleNodes.length}
        totalNodesCount={nodes.length}
        visibleEdgesCount={visibleEdges.length}
      />

      {/* Centerpiece Graph Canvas + Contextual Inspector Panel */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <KnowledgeGraphCanvas
            nodes={visibleNodes}
            edges={visibleEdges}
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            matchedNodeIds={matchedNodeIds}
            hasSearch={filters.search.trim().length > 0}
            onSelectNode={(id) => {
              setSelectedNodeId(id);
              if (id) setInspectorTab('details');
            }}
            onSelectEdge={(id) => {
              setSelectedEdgeId(id);
              if (id) setInspectorTab('details');
            }}
            onMoveNode={updateNodePosition}
            onResetLayout={() => {
              resetPositions();
              toast({
                variant: 'info',
                title: 'Graph layout reset',
                description: 'Restored default layered node positions.',
              });
            }}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            onAddNode={() => {
              setEditingNode(null);
              setNodeModalOpen(true);
            }}
            onAddEdge={() => {
              setEditingEdge(null);
              setEdgeModalOpen(true);
            }}
            focusRequestIds={focusRequestIds}
            onFocusHandled={() => setFocusRequestIds(null)}
          />
        </div>

        <aside className="xl:col-span-4">
          <Card padded={false} className="flex h-full flex-col">
            <CardHeader
              title="Graph Inspector"
              description="Inspect selected entities, relationships, or manual clusters."
            />
            <div className="border-b border-border-muted px-4 py-2.5">
              <Tabs
                variant="pill"
                ariaLabel="Inspector panel mode"
                activeId={inspectorTab}
                onChange={(id) => setInspectorTab(id as 'details' | 'clusters')}
                items={[
                  { id: 'details', label: 'Details' },
                  { id: 'clusters', label: 'Clusters', badge: GRAPH_CLUSTERS.length },
                ]}
              />
            </div>

            <CardContent className="flex-1 overflow-y-auto xl:max-h-[540px]">
              {inspectorTab === 'clusters' ? (
                <KnowledgeClusterPanel
                  nodes={nodes}
                  activeCluster={filters.cluster}
                  onSelectCluster={handleSelectCluster}
                />
              ) : selectedEdge ? (
                <RelationshipInspector
                  edge={selectedEdge}
                  nodes={nodes}
                  onFocusEndpoints={(src, tgt) => setFocusRequestIds([src, tgt])}
                  onSelectNode={(id) => setSelectedNodeId(id)}
                  onEdit={() => {
                    setEditingEdge(selectedEdge);
                    setEdgeModalOpen(true);
                  }}
                  onDelete={() => setDeleteEdgeTarget(selectedEdge)}
                />
              ) : selectedNode ? (
                <NodeDetailsPanel
                  node={selectedNode}
                  allNodes={nodes}
                  allEdges={edges}
                  onSelectNode={(id) => {
                    setSelectedNodeId(id);
                    setFocusRequestIds([id]);
                  }}
                  onEdit={() => {
                    setEditingNode(selectedNode);
                    setNodeModalOpen(true);
                  }}
                  onDelete={() => setDeleteNodeTarget(selectedNode)}
                />
              ) : (
                <div className="py-10 text-center text-[12.5px] text-text-muted">
                  Select any node or relationship line on the canvas to inspect its details, metadata, and connected entities.
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </section>

      {/* Research Insights & Future Knowledge Intelligence */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="Research Context"
          title="Future Knowledge Intelligence"
          description="Conceptual applications and future integrations — none of these automated ML capabilities are implemented in Module 7."
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card padded={false}>
            <CardHeader
              title="Conceptual Continual-Learning Applications"
              description="How researchers can use relationship graphs during sequential studies."
            />
            <CardContent>
              <ul className="space-y-2.5 text-[12.5px] leading-[1.5] text-text-secondary">
                {GRAPH_RESEARCH_APPLICATIONS.map((app) => (
                  <li key={app} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-violet"
                      aria-hidden="true"
                    />
                    <span>{app}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card padded={false}>
            <CardHeader
              title="Planned Future Integrations"
              description="Capabilities reserved for upcoming backend and ML modules."
              action={
                <Badge variant="cyan" size="sm">
                  Not Yet Active
                </Badge>
              }
            />
            <CardContent>
              <ul className="space-y-2.5">
                {FUTURE_KNOWLEDGE_INTELLIGENCE.map((item) => (
                  <li
                    key={item.title}
                    className="rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas px-3 py-2 text-[12px]"
                  >
                    <p className="font-medium text-text-primary">{item.title}</p>
                    <p className="mt-0.5 text-text-muted">{item.description}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Add / Edit Node Modal */}
      {nodeModalOpen && (
        <AddNodeForm
          key={editingNode?.id ?? 'new-node'}
          open={nodeModalOpen}
          onClose={() => {
            setNodeModalOpen(false);
            setEditingNode(null);
          }}
          isEditing={Boolean(editingNode)}
          initialValue={
            editingNode
              ? {
                  label: editingNode.label,
                  type: editingNode.type,
                  cluster: editingNode.cluster,
                  description: editingNode.description,
                  sequenceName: editingNode.sequenceName,
                  memoryStrategy: editingNode.memoryStrategy,
                  modelId: editingNode.modelId,
                }
              : undefined
          }
          onSubmit={handleNodeSubmit}
        />
      )}

      {/* Add / Edit Relationship Modal */}
      {edgeModalOpen && (
        <AddRelationshipForm
          key={editingEdge?.id ?? 'new-edge'}
          open={edgeModalOpen}
          onClose={() => {
            setEdgeModalOpen(false);
            setEditingEdge(null);
          }}
          nodes={nodes}
          isEditing={Boolean(editingEdge)}
          initialValue={
            editingEdge
              ? {
                  source: editingEdge.source,
                  target: editingEdge.target,
                  type: editingEdge.type,
                  description: editingEdge.description,
                  taskId: editingEdge.taskId,
                  experimentId: editingEdge.experimentId,
                }
              : undefined
          }
          onSubmit={handleEdgeSubmit}
        />
      )}

      {/* Safe Node Delete Dialog */}
      <GraphConfirmationDialog
        open={Boolean(deleteNodeTarget)}
        onClose={() => setDeleteNodeTarget(null)}
        onConfirm={confirmDeleteNode}
        title="Delete Knowledge Node"
        description={
          deleteNodeTarget
            ? `Remove "${deleteNodeTarget.label}" (${deleteNodeTarget.id}) from the graph?`
            : ''
        }
        warningText={
          deleteNodeIncidentCount > 0
            ? `This node has ${deleteNodeIncidentCount} connected ${deleteNodeIncidentCount === 1 ? 'relationship' : 'relationships'}. Deleting it will also remove those edges to prevent dangling references.`
            : undefined
        }
        confirmLabel="Delete Node"
      />

      {/* Delete Edge Dialog */}
      <GraphConfirmationDialog
        open={Boolean(deleteEdgeTarget)}
        onClose={() => setDeleteEdgeTarget(null)}
        onConfirm={confirmDeleteEdge}
        title="Delete Relationship"
        description={
          deleteEdgeTarget
            ? `Remove relationship ${deleteEdgeTarget.id} (${deleteEdgeTarget.source} → ${deleteEdgeTarget.target})?`
            : ''
        }
        confirmLabel="Delete Relationship"
      />
    </PageContainer>
  );
}
