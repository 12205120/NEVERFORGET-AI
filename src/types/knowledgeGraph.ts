export type GraphNodeType =
  | 'task'
  | 'concept'
  | 'representation'
  | 'memory'
  | 'model';

export type GraphRelationshipType =
  | 'learned-from'
  | 'related-to'
  | 'stored-in'
  | 'shared-with'
  | 'depends-on'
  | 'associated-with';

export type GraphClusterId =
  | 'visual-recognition'
  | 'sequential-tasks'
  | 'shared-representations'
  | 'episodic-memory'
  | 'model-architecture';

export interface KnowledgeNodeRecord {
  id: string;
  label: string;
  type: GraphNodeType;
  cluster: GraphClusterId;
  description: string;
  position: { x: number; y: number };
  isCustom: boolean;
  sequenceId?: string;
  sequenceName?: string;
  sequencePosition?: number;
  modelId?: string;
  memoryStrategy?: string;
  importance?: number;
  vulnerability?: number;
  representationMeta?: string;
}

export interface KnowledgeEdgeRecord {
  id: string;
  source: string;
  target: string;
  type: GraphRelationshipType;
  description: string;
  taskId?: string;
  experimentId?: string;
  isCustom: boolean;
}

export interface GraphClusterMeta {
  id: GraphClusterId;
  name: string;
  description: string;
}

export interface GraphRelationshipMeta {
  id: GraphRelationshipType;
  label: string;
  description: string;
  dashed?: boolean;
  strokeToken: 'violet' | 'cyan' | 'success' | 'warning' | 'muted' | 'error';
}

export interface GraphFilterState {
  search: string;
  nodeType: GraphNodeType | 'all';
  relationshipType: GraphRelationshipType | 'all';
  sequenceId: string | 'all';
  cluster: GraphClusterId | 'all';
}

export interface NodeDraftInput {
  label: string;
  type: GraphNodeType;
  cluster: GraphClusterId;
  description: string;
  sequenceName?: string;
  memoryStrategy?: string;
  modelId?: string;
}

export interface EdgeDraftInput {
  source: string;
  target: string;
  type: GraphRelationshipType;
  description: string;
  taskId?: string;
  experimentId?: string;
}
