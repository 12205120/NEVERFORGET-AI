export type ExperimentStatus = 'Draft' | 'Completed' | 'Running' | 'Failed';

export type LearningMethodId =
  | 'naive-fine-tuning'
  | 'experience-replay'
  | 'ewc'
  | 'lwf';

export type MemoryUnit = 'MB' | 'GB';

export type TaskOrdering = 'sequential' | 'curriculum' | 'shuffled';

export interface ExperimentTaskItem {
  id: string;
  name: string;
  notes?: string;
}

export interface ExperimentModelConfig {
  architecture: string;
  identifier: string;
  checkpoint?: string;
}

export interface ExperimentDatasetConfig {
  id: string;
  name: string;
  description: string;
  numClasses: number;
  split: string;
}

export interface ExperimentTaskSequenceConfig {
  ordering: TaskOrdering;
  tasks: ExperimentTaskItem[];
}

export interface ExperimentMemoryConfig {
  budget: number;
  unit: MemoryUnit;
  replayBufferCapacity?: number;
  memoryConfigId?: string;
  memoryStrategyName?: string;
}

export interface ExperimentRecord {
  id: string;
  name: string;
  description: string;
  objective: string;
  status: ExperimentStatus;
  isDemo: boolean;
  model: ExperimentModelConfig;
  dataset: ExperimentDatasetConfig;
  taskSequence: ExperimentTaskSequenceConfig;
  method: LearningMethodId;
  memory: ExperimentMemoryConfig;
  owner: string;
  createdAt: string;
  updatedAt: string;
  updatedLabel: string;
}

export interface ExperimentDraftInput {
  name: string;
  description: string;
  objective: string;
  model: ExperimentModelConfig;
  dataset: ExperimentDatasetConfig;
  taskSequence: ExperimentTaskSequenceConfig;
  method: LearningMethodId;
  memory: ExperimentMemoryConfig;
}

export interface LearningMethodMeta {
  id: LearningMethodId;
  name: string;
  shortName: string;
  category: 'Baseline' | 'Replay' | 'Regularization' | 'Distillation';
  description: string;
  overheadLabel: string;
  supportsReplayBuffer: boolean;
}

export interface IllustrativeModelOption {
  architecture: string;
  family: string;
  defaultIdentifier: string;
  summary: string;
}

export interface IllustrativeDatasetOption {
  id: string;
  name: string;
  description: string;
  defaultClasses: number;
  defaultSplit: string;
}

export type ExperimentSortKey =
  | 'name'
  | 'method'
  | 'model'
  | 'tasks'
  | 'status'
  | 'updatedAt';

export type SortDirection = 'asc' | 'desc';

export interface ExperimentFilterState {
  search: string;
  status: ExperimentStatus | 'all';
  method: LearningMethodId | 'all';
}
