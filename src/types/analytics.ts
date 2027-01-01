export type DataProvenance = 'demo' | 'real';

export type MeasurementSource = 'configured' | 'simulated' | 'measured';

/** Planned multi-seed statistical summary (no fake values generated in Module 8). */
export interface RepeatedRunStats {
  seedCount: number;
  mean: number | null;
  stdDev: number | null;
  confidenceInterval95: [number, number] | null;
}

/**
 * Lower-triangular continual-learning evaluation matrix R.
 * R[stageIndex][taskIndex] = performance (%) on task (taskIndex + 1)
 * after completing learning through task (stageIndex + 1).
 * null denotes an unmeasured / not-yet-seen entry.
 */
export type EvaluationMatrix = (number | null)[][];

export interface ExperimentAnalyticsDataset {
  experimentId: string;
  provenance: DataProvenance;
  taskLabels: string[];
  matrix: EvaluationMatrix;
  simulatedMemoryUsedMB?: number;
  measuredMemoryUsedMB?: number | null;
  evaluationNote: string;
}

export interface PerTaskMetricBreakdown {
  taskIndex: number;
  taskLabel: string;
  initialPerformance: number | null;
  currentPerformance: number | null;
  peakPriorPerformance: number | null;
  forgetting: number | null;
  retentionRatio: number | null;
  backwardTransfer: number | null;
}

export interface StageMetricPoint {
  stage: string;
  stageNumber: number;
  averageAccuracy: number | null;
  averageForgetting: number | null;
  backwardTransfer: number | null;
}

export type ReportSectionKey =
  | 'research-overview'
  | 'experimental-setup'
  | 'model-configurations'
  | 'task-sequence'
  | 'learning-methods'
  | 'knowledge-retention'
  | 'catastrophic-forgetting'
  | 'memory-analysis'
  | 'results-discussion'
  | 'limitations'
  | 'conclusion';

export interface ReportSectionItem {
  key: ReportSectionKey;
  title: string;
  included: boolean;
  optional: boolean;
  content: string;
}

export interface ResearchReportRecord {
  id: string;
  title: string;
  researchQuestion: string;
  description: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  provenance: DataProvenance;
  experimentIds: string[];
  includeModels: boolean;
  includeMethods: boolean;
  includeSequences: boolean;
  sections: ReportSectionItem[];
  isDemo: boolean;
}

export type ResearchReportDraft = Omit<
  ResearchReportRecord,
  'id' | 'createdAt' | 'updatedAt' | 'isDemo'
>;
