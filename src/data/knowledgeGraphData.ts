import type {
  GraphClusterId,
  GraphClusterMeta,
  GraphNodeType,
  GraphRelationshipMeta,
  GraphRelationshipType,
  KnowledgeEdgeRecord,
  KnowledgeNodeRecord,
} from '@/types';

/**
 * CENTRALIZED ILLUSTRATIVE KNOWLEDGE GRAPH DATA — MODULE 7
 * ---------------------------------------------------------------------------
 * Manually defined demo topology illustrating conceptual relationships among
 * models, sequential tasks, concepts, representations, and memory pools.
 * Does NOT represent extracted embeddings, vector DB records, or real ML graphs.
 */

export const GRAPH_DEMO_NOTICE =
  'DEMO DATA — Manually curated illustrative relationships. No embeddings, vector databases, or automatic graph extraction are active in Module 7.';

export const GRAPH_NODE_TYPE_META: Record<
  GraphNodeType,
  { label: string; shortLabel: string; description: string }
> = {
  model: {
    label: 'Model',
    shortLabel: 'Model',
    description: 'Reference neural backbone architecture from Models Workspace.',
  },
  task: {
    label: 'Task',
    shortLabel: 'Task',
    description: 'Sequential continual-learning task stage.',
  },
  concept: {
    label: 'Concept',
    shortLabel: 'Concept',
    description: 'Illustrative semantic or visual concept label.',
  },
  representation: {
    label: 'Knowledge Representation',
    shortLabel: 'Representation',
    description: 'Conceptual representation layer (no real embeddings generated).',
  },
  memory: {
    label: 'Memory Item',
    shortLabel: 'Memory',
    description: 'Conceptual buffer or episodic pool entry.',
  },
};

export const GRAPH_RELATIONSHIP_META: Record<
  GraphRelationshipType,
  GraphRelationshipMeta
> = {
  'learned-from': {
    id: 'learned-from',
    label: 'Learned From',
    description: 'Concept or representation conceptually originates from a task stage.',
    strokeToken: 'violet',
  },
  'related-to': {
    id: 'related-to',
    label: 'Related To',
    description: 'Semantic conceptual proximity between two knowledge entities.',
    strokeToken: 'cyan',
    dashed: true,
  },
  'stored-in': {
    id: 'stored-in',
    label: 'Stored In',
    description: 'Concept or task reference conceptually retained inside a memory pool.',
    strokeToken: 'warning',
  },
  'shared-with': {
    id: 'shared-with',
    label: 'Shared With',
    description: 'Representation or primitive conceptually reused across tasks/models.',
    strokeToken: 'success',
  },
  'depends-on': {
    id: 'depends-on',
    label: 'Depends On',
    description: 'Sequential dependency or prerequisite conceptual ordering.',
    strokeToken: 'error',
    dashed: true,
  },
  'associated-with': {
    id: 'associated-with',
    label: 'Associated With',
    description: 'General organizational link between catalog entities.',
    strokeToken: 'muted',
  },
};

export const GRAPH_RELATIONSHIP_TYPES: GraphRelationshipType[] = [
  'learned-from',
  'related-to',
  'stored-in',
  'shared-with',
  'depends-on',
  'associated-with',
];

export const GRAPH_CLUSTERS: GraphClusterMeta[] = [
  {
    id: 'visual-recognition',
    name: 'Visual Recognition',
    description: 'Illustrative visual taxonomy concepts linked across sequential image tasks.',
  },
  {
    id: 'sequential-tasks',
    name: 'Sequential Task Knowledge',
    description: 'Ordered continual-learning tasks and their prerequisite progression links.',
  },
  {
    id: 'shared-representations',
    name: 'Shared Representations',
    description: 'Conceptual representation blocks reused across multiple tasks and concepts.',
  },
  {
    id: 'episodic-memory',
    name: 'Episodic Memory',
    description: 'Illustrative memory pools preserving high-value or early-task concepts.',
  },
  {
    id: 'model-architecture',
    name: 'Model Architecture',
    description: 'Reference backbones associated with tasks and conceptual representations.',
  },
];

export const GRAPH_CLUSTER_MAP: Record<GraphClusterId, GraphClusterMeta> = {
  'visual-recognition': GRAPH_CLUSTERS[0],
  'sequential-tasks': GRAPH_CLUSTERS[1],
  'shared-representations': GRAPH_CLUSTERS[2],
  'episodic-memory': GRAPH_CLUSTERS[3],
  'model-architecture': GRAPH_CLUSTERS[4],
};

/** Cleanly layered 4-column scientific layout (Models -> Tasks -> Concepts -> Representations & Memory) */
export const INITIAL_GRAPH_NODES: KnowledgeNodeRecord[] = [
  // Column 1: Models
  {
    id: 'MOD-RESNET18',
    label: 'ResNet-18',
    type: 'model',
    cluster: 'model-architecture',
    modelId: 'resnet-18',
    description: 'Compact residual CNN backbone referenced in sequential vision baselines.',
    position: { x: 40, y: 120 },
    isCustom: false,
  },
  {
    id: 'MOD-VITBASE',
    label: 'ViT-Base',
    type: 'model',
    cluster: 'model-architecture',
    modelId: 'vit-base',
    description: 'Patch-based Vision Transformer backbone illustrating global attention representations.',
    position: { x: 40, y: 380 },
    isCustom: false,
  },

  // Column 2: Tasks
  {
    id: 'TSK-1',
    label: 'Task 1 · Natural Scenes',
    type: 'task',
    cluster: 'sequential-tasks',
    sequenceId: 'SEQ-102',
    sequenceName: 'CIFAR-100 — Incremental Classes',
    sequencePosition: 1,
    description: 'Early-stage task establishing foundational natural texture and scene categories.',
    position: { x: 310, y: 20 },
    isCustom: false,
  },
  {
    id: 'TSK-2',
    label: 'Task 2 · Vehicles & Transit',
    type: 'task',
    cluster: 'sequential-tasks',
    sequenceId: 'SEQ-102',
    sequenceName: 'CIFAR-100 — Incremental Classes',
    sequencePosition: 2,
    description: 'Rigid man-made object categories introduced after natural scenes.',
    position: { x: 310, y: 165 },
    isCustom: false,
  },
  {
    id: 'TSK-3',
    label: 'Task 3 · Aquatic Fauna',
    type: 'task',
    cluster: 'sequential-tasks',
    sequenceId: 'SEQ-102',
    sequenceName: 'CIFAR-100 — Incremental Classes',
    sequencePosition: 3,
    description: 'Fine-grained aquatic categories sharing visual primitives with Task 1.',
    position: { x: 310, y: 310 },
    isCustom: false,
  },
  {
    id: 'TSK-4',
    label: 'Task 4 · Photo Domain Shift',
    type: 'task',
    cluster: 'sequential-tasks',
    sequenceId: 'SEQ-103',
    sequenceName: 'Domain Shift — Sequential Domains',
    sequencePosition: 1,
    description: 'Baseline photographic domain stage prior to painting and sketch transitions.',
    position: { x: 310, y: 455 },
    isCustom: false,
  },

  // Column 3: Concepts
  {
    id: 'CON-EDGES',
    label: 'Edge & Shape Primitives',
    type: 'concept',
    cluster: 'visual-recognition',
    description: 'Low-level contour and edge descriptors conceptually shared across tasks.',
    position: { x: 610, y: 20 },
    isCustom: false,
  },
  {
    id: 'CON-FLORA',
    label: 'Botanical Textures',
    type: 'concept',
    cluster: 'visual-recognition',
    description: 'Organic texture patterns linked to natural outdoor scenes.',
    position: { x: 610, y: 135 },
    isCustom: false,
  },
  {
    id: 'CON-RIGID',
    label: 'Rigid Vehicle Geometry',
    type: 'concept',
    cluster: 'visual-recognition',
    description: 'Angular structural contours distinguishing transport categories.',
    position: { x: 610, y: 250 },
    isCustom: false,
  },
  {
    id: 'CON-MARINE',
    label: 'Aquatic Taxonomy',
    type: 'concept',
    cluster: 'visual-recognition',
    description: 'High-risk early/fine-grained aquatic concept group (illustrative only).',
    position: { x: 610, y: 365 },
    isCustom: false,
  },
  {
    id: 'CON-STYLE',
    label: 'Photographic Contrast',
    type: 'concept',
    cluster: 'visual-recognition',
    description: 'Domain-specific illumination and contrast cue across visual styles.',
    position: { x: 610, y: 480 },
    isCustom: false,
  },

  // Column 4: Representations & Memory
  {
    id: 'REP-CONV1',
    label: 'Stage-1 Spatial Features',
    type: 'representation',
    cluster: 'shared-representations',
    modelId: 'resnet-18',
    representationMeta: 'Conceptual early conv block (no real embeddings computed)',
    description: 'Illustrative low-level spatial feature block shared across early visual concepts.',
    position: { x: 920, y: 45 },
    isCustom: false,
  },
  {
    id: 'REP-CONV4',
    label: 'Stage-4 Semantic Map',
    type: 'representation',
    cluster: 'shared-representations',
    modelId: 'resnet-18',
    representationMeta: 'Conceptual pooled semantic layer (no real embeddings computed)',
    description: 'Illustrative high-level semantic abstraction tied to object taxonomy.',
    position: { x: 920, y: 175 },
    isCustom: false,
  },
  {
    id: 'REP-PATCH',
    label: 'Global Patch Attention',
    type: 'representation',
    cluster: 'shared-representations',
    modelId: 'vit-base',
    representationMeta: 'Conceptual self-attention token map (no real embeddings computed)',
    description: 'Illustrative global context representation aligned with domain shifts.',
    position: { x: 920, y: 305 },
    isCustom: false,
  },
  {
    id: 'MEM-BUF1',
    label: 'Balanced Replay Buffer',
    type: 'memory',
    cluster: 'episodic-memory',
    memoryStrategy: 'Experience Replay (MEM-101)',
    importance: 0.72,
    vulnerability: 0.44,
    description: 'Illustrative replay pool preserving selected representative task concepts.',
    position: { x: 920, y: 430 },
    isCustom: false,
  },
  {
    id: 'MEM-EPI1',
    label: 'Importance Episodic Pool',
    type: 'memory',
    cluster: 'episodic-memory',
    memoryStrategy: 'Importance-Based Memory (MEM-102)',
    importance: 0.88,
    vulnerability: 0.76,
    description: 'Illustrative episodic memory pool prioritizing high-risk aquatic and flora concepts.',
    position: { x: 920, y: 545 },
    isCustom: false,
  },
];

export const INITIAL_GRAPH_EDGES: KnowledgeEdgeRecord[] = [
  // Model -> Task associations
  { id: 'E-01', source: 'MOD-RESNET18', target: 'TSK-1', type: 'associated-with', description: 'ResNet-18 reference baseline configured for Task 1.', taskId: 'TSK-1', experimentId: 'EXP-101', isCustom: false },
  { id: 'E-02', source: 'MOD-RESNET18', target: 'TSK-2', type: 'associated-with', description: 'ResNet-18 reference baseline evaluated on Task 2.', taskId: 'TSK-2', experimentId: 'EXP-101', isCustom: false },
  { id: 'E-03', source: 'MOD-RESNET18', target: 'TSK-3', type: 'associated-with', description: 'ResNet-18 reference baseline linked to Task 3.', taskId: 'TSK-3', experimentId: 'EXP-101', isCustom: false },
  { id: 'E-04', source: 'MOD-VITBASE', target: 'TSK-4', type: 'associated-with', description: 'ViT-Base conceptual backbone linked to domain-shift Task 4.', taskId: 'TSK-4', isCustom: false },

  // Task sequential dependencies
  { id: 'E-05', source: 'TSK-2', target: 'TSK-1', type: 'depends-on', description: 'Task 2 follows Task 1 in sequential CIFAR-100 curriculum.', taskId: 'TSK-2', isCustom: false },
  { id: 'E-06', source: 'TSK-3', target: 'TSK-2', type: 'depends-on', description: 'Task 3 follows Task 2 in sequential CIFAR-100 curriculum.', taskId: 'TSK-3', isCustom: false },

  // Concept learned-from Task
  { id: 'E-07', source: 'CON-EDGES', target: 'TSK-1', type: 'learned-from', description: 'Edge and shape cues conceptually emerge in Task 1.', taskId: 'TSK-1', isCustom: false },
  { id: 'E-08', source: 'CON-FLORA', target: 'TSK-1', type: 'learned-from', description: 'Botanical texture patterns conceptually originate in Task 1.', taskId: 'TSK-1', isCustom: false },
  { id: 'E-09', source: 'CON-RIGID', target: 'TSK-2', type: 'learned-from', description: 'Rigid geometry cues conceptually originate in Task 2.', taskId: 'TSK-2', isCustom: false },
  { id: 'E-10', source: 'CON-MARINE', target: 'TSK-3', type: 'learned-from', description: 'Aquatic taxonomy concepts originate in Task 3.', taskId: 'TSK-3', isCustom: false },
  { id: 'E-11', source: 'CON-STYLE', target: 'TSK-4', type: 'learned-from', description: 'Photographic contrast cues originate in Task 4.', taskId: 'TSK-4', isCustom: false },

  // Concept <-> Concept relationships
  { id: 'E-12', source: 'CON-FLORA', target: 'CON-MARINE', type: 'related-to', description: 'Shared organic natural texture cues across outdoor & aquatic domains.', isCustom: false },
  { id: 'E-13', source: 'CON-EDGES', target: 'CON-RIGID', type: 'related-to', description: 'Geometric edge contours reinforce rigid vehicle silhouettes.', isCustom: false },

  // Concepts -> Representations (Shared With)
  { id: 'E-14', source: 'CON-EDGES', target: 'REP-CONV1', type: 'shared-with', description: 'Low-level contour features conceptually shared with early spatial conv layers.', isCustom: false },
  { id: 'E-15', source: 'CON-FLORA', target: 'REP-CONV4', type: 'shared-with', description: 'Texture abstractions linked with deep semantic feature maps.', isCustom: false },
  { id: 'E-16', source: 'CON-RIGID', target: 'REP-CONV4', type: 'shared-with', description: 'Object geometry linked with pooled semantic feature representations.', isCustom: false },
  { id: 'E-17', source: 'CON-STYLE', target: 'REP-PATCH', type: 'shared-with', description: 'Global style cues conceptually captured by patch self-attention.', isCustom: false },

  // Concepts -> Memory pools (Stored In)
  { id: 'E-18', source: 'CON-RIGID', target: 'MEM-BUF1', type: 'stored-in', description: 'Representative vehicle concepts conceptually buffered in MEM-101.', isCustom: false },
  { id: 'E-19', source: 'CON-EDGES', target: 'MEM-BUF1', type: 'stored-in', description: 'Shared primitive examples conceptually retained in replay buffer.', isCustom: false },
  { id: 'E-20', source: 'CON-MARINE', target: 'MEM-EPI1', type: 'stored-in', description: 'High-vulnerability aquatic concepts conceptually protected in MEM-102.', isCustom: false },
  { id: 'E-21', source: 'CON-FLORA', target: 'MEM-EPI1', type: 'stored-in', description: 'Botanical texture entries prioritized inside episodic memory pool.', isCustom: false },
];

export const GRAPH_RESEARCH_APPLICATIONS = [
  'Tracking shared concepts across sequential continual-learning tasks.',
  'Inspecting conceptual relationships between learned representations.',
  'Exploring memory-to-concept protection associations.',
  'Identifying potential knowledge overlap between task stages.',
  'Understanding possible transfer pathways across domains.',
  'Investigating knowledge fragmentation across long task horizons.',
];

export const FUTURE_KNOWLEDGE_INTELLIGENCE = [
  {
    title: 'Model Embeddings',
    description: 'Attach extracted layer activations and latent feature vectors from real training checkpoints.',
  },
  {
    title: 'Task Metadata',
    description: 'Sync live class taxonomies and domain shifts automatically from registered Task Sequences.',
  },
  {
    title: 'Memory Records',
    description: 'Link individual stored replay examples or consolidated parameter blocks directly to nodes.',
  },
  {
    title: 'Representation Similarity',
    description: 'Compute verified CKA or cosine similarity metrics to draw data-backed transfer edges.',
  },
  {
    title: 'Observed Retention Measurements',
    description: 'Overlay empirical forgetting deltas and backward-transfer measurements onto graph paths.',
  },
];
