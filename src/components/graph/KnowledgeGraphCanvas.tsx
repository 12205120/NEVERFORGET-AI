import { useEffect, useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { COLORS } from '@/design-system';
import type { KnowledgeEdgeRecord, KnowledgeNodeRecord } from '@/types';
import { GraphEdge, type KnowledgeFlowEdge } from './GraphEdge';
import { GraphEmptyState } from './GraphEmptyState';
import { GraphLegend } from './GraphLegend';
import { GraphNode, type KnowledgeFlowNode } from './GraphNode';
import { GraphToolbar } from './GraphToolbar';

const NODE_TYPES = { knowledgeNode: GraphNode };
const EDGE_TYPES = { knowledgeEdge: GraphEdge };

export interface KnowledgeGraphCanvasProps {
  nodes: KnowledgeNodeRecord[];
  edges: KnowledgeEdgeRecord[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  matchedNodeIds: Set<string>;
  hasSearch: boolean;
  onSelectNode: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onMoveNode: (id: string, pos: { x: number; y: number }) => void;
  onResetLayout: () => void;
  onResetFilters: () => void;
  onAddNode: () => void;
  onAddEdge: () => void;
  focusRequestIds?: string[] | null;
  onFocusHandled?: () => void;
}

function InnerCanvas({
  nodes,
  edges,
  selectedNodeId,
  selectedEdgeId,
  matchedNodeIds,
  hasSearch,
  onSelectNode,
  onSelectEdge,
  onMoveNode,
  onResetLayout,
  onResetFilters,
  onAddNode,
  onAddEdge,
  focusRequestIds,
  onFocusHandled,
}: KnowledgeGraphCanvasProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  // Compute connected node/edge highlighting for active selection
  const { connectedNodeIds, connectedEdgeIds } = useMemo(() => {
    const nodeSet = new Set<string>();
    const edgeSet = new Set<string>();

    if (selectedNodeId) {
      nodeSet.add(selectedNodeId);
      edges.forEach((e) => {
        if (e.source === selectedNodeId || e.target === selectedNodeId) {
          edgeSet.add(e.id);
          nodeSet.add(e.source);
          nodeSet.add(e.target);
        }
      });
    } else if (selectedEdgeId) {
      const targetEdge = edges.find((e) => e.id === selectedEdgeId);
      if (targetEdge) {
        edgeSet.add(targetEdge.id);
        nodeSet.add(targetEdge.source);
        nodeSet.add(targetEdge.target);
      }
    }

    return { connectedNodeIds: nodeSet, connectedEdgeIds: edgeSet };
  }, [edges, selectedNodeId, selectedEdgeId]);

  const flowNodes: KnowledgeFlowNode[] = useMemo(() => {
    const hasFocusSelection = Boolean(selectedNodeId || selectedEdgeId);
    return nodes.map((record) => {
      const isMatch = hasSearch && matchedNodeIds.has(record.id);
      const isConnected = connectedNodeIds.has(record.id);
      const dimmed = hasFocusSelection && !isConnected && !isMatch;
      return {
        id: record.id,
        type: 'knowledgeNode',
        position: record.position,
        selected: record.id === selectedNodeId,
        data: { record, dimmed, isMatch, isConnected },
      };
    });
  }, [nodes, selectedNodeId, selectedEdgeId, hasSearch, matchedNodeIds, connectedNodeIds]);

  const flowEdges: KnowledgeFlowEdge[] = useMemo(() => {
    const hasFocusSelection = Boolean(selectedNodeId || selectedEdgeId);
    return edges.map((record) => {
      const highlighted = connectedEdgeIds.has(record.id);
      const dimmed = hasFocusSelection && !highlighted;
      return {
        id: record.id,
        source: record.source,
        target: record.target,
        type: 'knowledgeEdge',
        selected: record.id === selectedEdgeId,
        data: { record, highlighted, dimmed },
      };
    });
  }, [edges, selectedNodeId, selectedEdgeId, connectedEdgeIds]);

  // Honor external focus requests (e.g. "Focus Connected Nodes" or cluster switch)
  useEffect(() => {
    if (!focusRequestIds || focusRequestIds.length === 0) return;
    const timer = window.setTimeout(() => {
      fitView({
        nodes: focusRequestIds.map((id) => ({ id })),
        padding: 0.35,
        duration: 320,
      });
      onFocusHandled?.();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [focusRequestIds, fitView, onFocusHandled]);

  const handleResetView = () => {
    onResetLayout();
    window.setTimeout(() => {
      fitView({ padding: 0.24, duration: 280 });
    }, 60);
  };

  return (
    <section className="flex flex-col overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <GraphToolbar
        onZoomIn={() => zoomIn({ duration: 180 })}
        onZoomOut={() => zoomOut({ duration: 180 })}
        onFitView={() => fitView({ padding: 0.24, duration: 260 })}
        onResetView={handleResetView}
        onAddNode={onAddNode}
        onAddEdge={onAddEdge}
      />

      <div className="relative h-[480px] w-full bg-bg-canvas sm:h-[560px]">
        {nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6">
            <GraphEmptyState onResetFilters={onResetFilters} />
          </div>
        ) : (
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.24 }}
            minZoom={0.28}
            maxZoom={1.75}
            onNodeClick={(_, node) => onSelectNode(node.id)}
            onEdgeClick={(_, edge) => onSelectEdge(edge.id)}
            onPaneClick={() => {
              onSelectNode(null);
              onSelectEdge(null);
            }}
            onNodeDragStop={(_, node) => onMoveNode(node.id, node.position)}
            proOptions={{ hideAttribution: true }}
            nodesConnectable={false}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1.15}
              color={COLORS.border.subtle}
            />
          </ReactFlow>
        )}
      </div>

      <GraphLegend />
    </section>
  );
}

export function KnowledgeGraphCanvas(props: KnowledgeGraphCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerCanvas {...props} />
    </ReactFlowProvider>
  );
}
