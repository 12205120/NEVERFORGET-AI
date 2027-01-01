import type {
  LearningMethodId,
  MemoryBudgetUnit,
  MemoryStrategyId,
  ModelFamily,
} from '@/types';

export type SettingsSectionId =
  | 'general'
  | 'appearance'
  | 'research'
  | 'experiment-defaults'
  | 'models'
  | 'memory'
  | 'data-storage'
  | 'integrations'
  | 'system'
  | 'design-system';

export type ThemeId = 'midnight-lab' | 'obsidian-slate';
export type DensityMode = 'comfortable' | 'compact';
export type LandingRoute =
  | '/'
  | '/experiments'
  | '/task-sequences'
  | '/models'
  | '/memory-lab'
  | '/knowledge-graph'
  | '/analytics'
  | '/reports';

export type EvaluationMetricId =
  | 'average-accuracy'
  | 'average-forgetting'
  | 'backward-transfer'
  | 'retention-ratio';

export interface GeneralSettings {
  workspaceName: string;
  workspaceDescription: string;
  displayName: string;
  defaultLandingPage: LandingRoute;
  language: string;
  timezone: string;
  dateFormat: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
}

export interface AppearanceSettings {
  theme: ThemeId;
  density: DensityMode;
  sidebarCollapsed: boolean;
  chartAnimations: boolean;
  reducedMotion: boolean;
  showCollapsedTooltips: boolean;
}

export interface ResearchPreferences {
  defaultDomain: string;
  preferredEvaluationMetric: EvaluationMetricId;
  defaultRandomSeed: number;
  experimentRepetitions: number;
  preferredBenchmarkCategory: string;
  resultPrecision: 1 | 2 | 3;
  includeReproducibilityMetadata: boolean;
}

export interface ExperimentDefaults {
  defaultModelId: string;
  defaultSequenceId: string;
  defaultMethod: LearningMethodId;
  defaultEvaluationMetric: EvaluationMetricId;
  defaultMemoryConfigId: string;
  namingConvention: string;
}

export interface ModelPreferences {
  preferredFamily: ModelFamily | 'all';
  defaultModelId: string;
  showArchitectureSummary: boolean;
  showContinualSuitability: boolean;
  parameterFormat: 'short' | 'exact';
}

export interface MemoryPreferences {
  defaultStrategy: MemoryStrategyId;
  preferredUnit: MemoryBudgetUnit;
  defaultBudget: number;
  visualizationStyle: 'segmented' | 'detailed';
  showVulnerabilityHints: boolean;
  liveAllocationPreview: boolean;
}

/**
 * Strongly typed application preferences — strictly separated from research
 * experiment records, model catalogs, and demo evaluation datasets.
 */
export interface PlatformSettings {
  general: GeneralSettings;
  appearance: AppearanceSettings;
  research: ResearchPreferences;
  experimentDefaults: ExperimentDefaults;
  models: ModelPreferences;
  memory: MemoryPreferences;
}

export type IntegrationStatus =
  | 'not-connected'
  | 'planned'
  | 'configuration-required'
  | 'available';

export interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  purpose: string;
  status: IntegrationStatus;
  availability: string;
  requiredConfig: string[];
  credentialNotice: string;
  documentationHint: string;
}

export interface SystemModuleEntry {
  module: string;
  name: string;
  route: string;
  status: 'Implemented' | 'Planned';
  scope: string;
}

export interface PlatformExportPayload {
  schemaVersion: string;
  exportedAt: string;
  type: 'application-configuration';
  note: string;
  settings: PlatformSettings;
}

export interface DemoDataExportPayload {
  schemaVersion: string;
  exportedAt: string;
  type: 'demo-data-snapshot';
  provenance: 'DEMO DATA';
  note: string;
  counts: {
    experiments: number;
    taskSequences: number;
    models: number;
    memoryConfigs: number;
    knowledgeNodes: number;
    knowledgeEdges: number;
    reports: number;
  };
  data: {
    experiments: unknown[];
    taskSequences: unknown[];
    models: unknown[];
    memoryConfigs: unknown[];
    knowledgeGraph: { nodes: unknown[]; edges: unknown[] };
    reports: unknown[];
  };
}
