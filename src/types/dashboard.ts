import type { BadgeVariant } from './ui';

export type ReportingPeriod = '7d' | '30d' | '90d' | 'all';

export interface ReportingPeriodOption {
  id: ReportingPeriod;
  label: string;
  shortLabel: string;
  description: string;
}

export interface DashboardMetricItem {
  id: string;
  label: string;
  value: string;
  unit?: string;
  description: string;
  deltaLabel?: string;
  accent: 'violet' | 'cyan' | 'neutral';
  statusLabel?: string;
  statusVariant?: BadgeVariant;
}

export interface RetentionSeriesPoint {
  task: string;
  experienceReplay: number;
  ewc: number;
  lwf: number;
  naiveFineTuning: number;
}

export interface ForgettingTrendPoint {
  step: string;
  task1Accuracy: number;
  task2Accuracy: number | null;
  task3Accuracy: number | null;
  mitigatedReference: number;
}

export interface StrategyComparisonItem {
  id: string;
  name: string;
  shortName: string;
  retention: number;
  forgetting: number;
  transferScore: number;
  memoryOverhead: string;
  category: 'Replay' | 'Regularization' | 'Distillation' | 'Baseline';
}

export type ExperimentDemoStatus =
  | 'Completed'
  | 'In Progress'
  | 'Queued'
  | 'Paused';

export interface DemoExperimentRecord {
  id: string;
  name: string;
  model: string;
  strategy: string;
  tasks: number;
  retention: string;
  status: ExperimentDemoStatus;
  lastUpdated: string;
  periodBucket: ReportingPeriod[];
}

export interface MemoryIntelligenceSnapshot {
  utilizationPercent: number;
  allocatedLabel: string;
  budgetLabel: string;
  retentionStabilityPercent: number;
  stabilityState: string;
  forgettingRiskLabel: 'Low' | 'Moderate' | 'Elevated';
  forgettingRiskScore: number;
  forgettingRiskVariant: BadgeVariant;
  bufferSummary: string;
  consolidationNote: string;
}

export interface DashboardDataset {
  period: ReportingPeriod;
  metrics: DashboardMetricItem[];
  retentionSeries: RetentionSeriesPoint[];
  forgettingTrend: ForgettingTrendPoint[];
  strategyComparison: StrategyComparisonItem[];
  memoryIntelligence: MemoryIntelligenceSnapshot;
}
