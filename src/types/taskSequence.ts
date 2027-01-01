export type LearningScenarioType =
  | 'class-incremental'
  | 'domain-incremental'
  | 'task-incremental'
  | 'vision-benchmark';

export type SequenceDifficulty = 'Introductory' | 'Standard' | 'Advanced';

export interface LearningScenarioMeta {
  id: LearningScenarioType;
  label: string;
  shortLabel: string;
  description: string;
}

export interface SequenceDatasetOption {
  id: string;
  name: string;
  category: string;
  description: string;
  totalClasses: number;
  availability: 'Placeholder Only' | 'Catalog Reference';
  suggestedClasses: string[];
}

export interface SequenceTaskMetadata {
  domainTag?: string;
  evaluationWeight?: string;
  notes?: string;
}

export interface SequenceTaskItem {
  id: string;
  order: number;
  name: string;
  description: string;
  classes: string[];
  sampleCount: number;
  metadata: SequenceTaskMetadata;
}

export interface TaskSequenceRecord {
  id: string;
  name: string;
  description: string;
  objective: string;
  scenario: LearningScenarioType;
  difficulty: SequenceDifficulty;
  dataset: SequenceDatasetOption;
  tasks: SequenceTaskItem[];
  isDemo: boolean;
  referencedExperimentIds: string[];
  createdAt: string;
  lastModified: string;
  lastModifiedLabel: string;
}

export interface TaskSequenceDraftInput {
  name: string;
  description: string;
  objective: string;
  scenario: LearningScenarioType;
  difficulty: SequenceDifficulty;
  dataset: SequenceDatasetOption;
  tasks: SequenceTaskItem[];
}

export interface SequenceValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  field: 'name' | 'tasks' | 'task' | 'classes' | 'samples' | 'order';
  taskId?: string;
  message: string;
}

export interface SequenceValidationResult {
  isValid: boolean;
  errors: SequenceValidationIssue[];
  warnings: SequenceValidationIssue[];
  totalSamples: number;
  uniqueClasses: string[];
  duplicateClasses: string[];
}

export type SequenceSortKey =
  | 'name'
  | 'tasks'
  | 'dataset'
  | 'scenario'
  | 'difficulty'
  | 'lastModified';

export interface SequenceFilterState {
  search: string;
  scenario: LearningScenarioType | 'all';
  difficulty: SequenceDifficulty | 'all';
  datasetId: string | 'all';
}
