import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_GRAPH_EDGES,
  INITIAL_GRAPH_NODES,
} from '@/data/knowledgeGraphData';
import type {
  EdgeDraftInput,
  KnowledgeEdgeRecord,
  KnowledgeNodeRecord,
  NodeDraftInput,
} from '@/types';

interface KnowledgeGraphContextValue {
  nodes: KnowledgeNodeRecord[];
  edges: KnowledgeEdgeRecord[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  setSelectedNodeId: (id: string | null) => void;
  setSelectedEdgeId: (id: string | null) => void;
  addNode: (draft: NodeDraftInput) => KnowledgeNodeRecord;
  updateNode: (id: string, draft: NodeDraftInput) => KnowledgeNodeRecord | undefined;
  deleteNode: (id: string) => { removedEdges: number };
  updateNodePosition: (id: string, position: { x: number; y: number }) => void;
  addEdge: (draft: EdgeDraftInput) => {
    ok: boolean;
    edge?: KnowledgeEdgeRecord;
    error?: string;
  };
  updateEdge: (
    id: string,
    draft: EdgeDraftInput,
  ) => { ok: boolean; edge?: KnowledgeEdgeRecord; error?: string };
  deleteEdge: (id: string) => void;
  resetPositions: () => void;
  resetDemoData: () => void;
}

const KnowledgeGraphContext = createContext<KnowledgeGraphContextValue | null>(
  null,
);

export function KnowledgeGraphProvider({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<KnowledgeNodeRecord[]>(INITIAL_GRAPH_NODES);
  const [edges, setEdges] = useState<KnowledgeEdgeRecord[]>(INITIAL_GRAPH_EDGES);
  const [selectedNodeId, setSelectedNodeIdState] = useState<string | null>(
    'CON-MARINE',
  );
  const [selectedEdgeId, setSelectedEdgeIdState] = useState<string | null>(null);

  const setSelectedNodeId = useCallback((id: string | null) => {
    setSelectedNodeIdState(id);
    if (id !== null) setSelectedEdgeIdState(null);
  }, []);

  const setSelectedEdgeId = useCallback((id: string | null) => {
    setSelectedEdgeIdState(id);
    if (id !== null) setSelectedNodeIdState(null);
  }, []);

  const addNode = useCallback(
    (draft: NodeDraftInput): KnowledgeNodeRecord => {
      const prefix =
        draft.type === 'task'
          ? 'TSK'
          : draft.type === 'concept'
            ? 'CON'
            : draft.type === 'representation'
              ? 'REP'
              : draft.type === 'memory'
                ? 'MEM'
                : 'MOD';
      const id = `${prefix}-${Date.now().toString().slice(-4)}`;
      const columnX =
        draft.type === 'model'
          ? 40
          : draft.type === 'task'
            ? 310
            : draft.type === 'concept'
              ? 610
              : 920;
      const sameTypeCount = nodes.filter((n) => n.type === draft.type).length;

      const created: KnowledgeNodeRecord = {
        id,
        label: draft.label.trim(),
        type: draft.type,
        cluster: draft.cluster,
        description: draft.description.trim(),
        position: { x: columnX, y: 60 + sameTypeCount * 120 },
        isCustom: true,
        sequenceName: draft.sequenceName?.trim() || undefined,
        memoryStrategy: draft.memoryStrategy?.trim() || undefined,
        modelId: draft.modelId?.trim() || undefined,
      };
      setNodes((prev) => [...prev, created]);
      setSelectedNodeId(created.id);
      return created;
    },
    [nodes, setSelectedNodeId],
  );

  const updateNode = useCallback(
    (id: string, draft: NodeDraftInput) => {
      const existing = nodes.find((n) => n.id === id);
      if (!existing) return undefined;
      const updated: KnowledgeNodeRecord = {
        ...existing,
        label: draft.label.trim(),
        type: draft.type,
        cluster: draft.cluster,
        description: draft.description.trim(),
        sequenceName: draft.sequenceName?.trim() || existing.sequenceName,
        memoryStrategy: draft.memoryStrategy?.trim() || existing.memoryStrategy,
        modelId: draft.modelId?.trim() || existing.modelId,
      };
      setNodes((prev) => prev.map((n) => (n.id === id ? updated : n)));
      return updated;
    },
    [nodes],
  );

  const deleteNode = useCallback(
    (id: string) => {
      const incidentCount = edges.filter(
        (e) => e.source === id || e.target === id,
      ).length;
      setNodes((prev) => prev.filter((n) => n.id !== id));
      setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
      if (selectedNodeId === id) setSelectedNodeIdState(null);
      setSelectedEdgeIdState((prev) => {
        const currentEdge = edges.find((e) => e.id === prev);
        if (currentEdge && (currentEdge.source === id || currentEdge.target === id)) {
          return null;
        }
        return prev;
      });
      return { removedEdges: incidentCount };
    },
    [edges, selectedNodeId],
  );

  const updateNodePosition = useCallback(
    (id: string, position: { x: number; y: number }) => {
      setNodes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, position } : n)),
      );
    },
    [],
  );

  const validateEdge = useCallback(
    (draft: EdgeDraftInput, excludeId?: string): string | null => {
      if (!draft.source || !draft.target) {
        return 'Both source and target nodes are required.';
      }
      if (draft.source === draft.target) {
        return 'A relationship cannot connect a node to itself.';
      }
      const sourceExists = nodes.some((n) => n.id === draft.source);
      const targetExists = nodes.some((n) => n.id === draft.target);
      if (!sourceExists || !targetExists) {
        return 'Selected source or target node does not exist.';
      }
      const dup = edges.some(
        (e) =>
          e.id !== excludeId &&
          e.source === draft.source &&
          e.target === draft.target &&
          e.type === draft.type,
      );
      if (dup) {
        return 'An identical relationship already exists between these nodes.';
      }
      return null;
    },
    [nodes, edges],
  );

  const addEdge = useCallback(
    (draft: EdgeDraftInput) => {
      const err = validateEdge(draft);
      if (err) return { ok: false, error: err };
      const created: KnowledgeEdgeRecord = {
        id: `E-${Date.now().toString().slice(-4)}`,
        source: draft.source,
        target: draft.target,
        type: draft.type,
        description: draft.description.trim() || 'Manually configured relationship.',
        taskId: draft.taskId?.trim() || undefined,
        experimentId: draft.experimentId?.trim() || undefined,
        isCustom: true,
      };
      setEdges((prev) => [...prev, created]);
      setSelectedEdgeId(created.id);
      return { ok: true, edge: created };
    },
    [validateEdge, setSelectedEdgeId],
  );

  const updateEdge = useCallback(
    (id: string, draft: EdgeDraftInput) => {
      const err = validateEdge(draft, id);
      if (err) return { ok: false, error: err };
      const existing = edges.find((e) => e.id === id);
      if (!existing) return { ok: false, error: 'Relationship not found.' };
      const updated: KnowledgeEdgeRecord = {
        ...existing,
        source: draft.source,
        target: draft.target,
        type: draft.type,
        description: draft.description.trim(),
        taskId: draft.taskId?.trim() || undefined,
        experimentId: draft.experimentId?.trim() || undefined,
      };
      setEdges((prev) => prev.map((e) => (e.id === id ? updated : e)));
      return { ok: true, edge: updated };
    },
    [validateEdge, edges],
  );

  const deleteEdge = useCallback(
    (id: string) => {
      setEdges((prev) => prev.filter((e) => e.id !== id));
      if (selectedEdgeId === id) setSelectedEdgeIdState(null);
    },
    [selectedEdgeId],
  );

  const resetPositions = useCallback(() => {
    const initialMap = new Map(INITIAL_GRAPH_NODES.map((n) => [n.id, n.position]));
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        position: initialMap.get(n.id) ?? n.position,
      })),
    );
  }, []);

  const resetDemoData = useCallback(() => {
    setNodes(INITIAL_GRAPH_NODES);
    setEdges(INITIAL_GRAPH_EDGES);
    setSelectedNodeIdState('CON-MARINE');
    setSelectedEdgeIdState(null);
  }, []);

  const value = useMemo(
    () => ({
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
      resetDemoData,
    }),
    [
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
      resetDemoData,
    ],
  );

  return (
    <KnowledgeGraphContext.Provider value={value}>
      {children}
    </KnowledgeGraphContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useKnowledgeGraph(): KnowledgeGraphContextValue {
  const ctx = useContext(KnowledgeGraphContext);
  if (!ctx) {
    throw new Error(
      'useKnowledgeGraph must be used within a KnowledgeGraphProvider',
    );
  }
  return ctx;
}
