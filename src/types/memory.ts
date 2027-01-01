export type MemoryStrategyId =
  | 'experience-replay'
  | 'reservoir-sampling'
  | 'episodic-memory'
  | 'importance-based'
  | 'parameter-regularization';

export type AllocationPreferenceId =
  | 'balanced'
  | 'recent-priority'
  | 'historical-priority'
  | 'importance-priority';

export type MemoryBudgetUnit = 'MB' | 'GB';

export type VulnerabilityTier =
  | 'Stable'
  | 'Moderately Vulnerable'
  | 'High-Risk';

export interface MemoryAllocationProportions {
  recentExperiences: number;
  importantExperiences: number;
  longTermKnowledge: number;
  reservedCapacity: number;
}

export interface MemoryMechanismMeta {
  id: MemoryStrategyId;
  name: string;
  shortName: string;
  category: 'Replay' | 'Streaming' | 'Episodic' | 'Importance' | 'Regularization';
  description: string;
  representation: string;
  requirements: string;
  benefits: string[];
  limitations: string[];
  scenarios: string[];
  fields: {
    replayBufferCapacity?: boolean;
    storedSamples?: boolean;
    importanceThreshold?: boolean;
    retentionPreference?: boolean;
  };
}

export interface MemoryConfigurationRecord {
  id: string;
  name: string;
  description: string;
  strategy: MemoryStrategyId;
  totalBudget: number;
  maxCapacity: number;
  unit: MemoryBudgetUnit;
  allocationPreference: AllocationPreferenceId;
  proportions: MemoryAllocationProportions;
  replayBufferCapacity?: number;
  storedSamples?: number;
  importanceThreshold?: number;
  retentionPreference?: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MemoryConfigurationDraft = Omit<
  MemoryConfigurationRecord,
  'id' | 'isDemo' | 'createdAt' | 'updatedAt'
>;

export interface RetentionOverviewPoint {
  stage: string;
  conceptualRetained: number;
  unmitigatedReference: number;
}

export interface KnowledgeVulnerabilityItem {
  id: string;
  label: string;
  category: string;
  tier: VulnerabilityTier;
  vulnerabilityScore: number;
  importanceEstimate: number;
  lastAssociatedTask: string;
  retentionPriority: 'Low' | 'Medium' | 'High';
  rationale: string;
}

export interface AllocationBaselineItem {
  id: string;
  name: string;
  principle: string;
  capacityUsage: string;
  evaluationStatus: string;
}
