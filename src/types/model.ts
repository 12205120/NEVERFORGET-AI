export type ModelFamily =
  | 'Convolutional Network'
  | 'Vision Transformer'
  | 'Language Model'
  | 'Lightweight Model';

export type ModelModality = 'Vision' | 'Language' | 'Multimodal';

export type ModelAvailability = 'Catalog Metadata' | 'Custom Configuration';

export type AdaptationFlexibility = 'Low' | 'Moderate' | 'High';

export interface ModelArchitectureInfo {
  components: string[];
  featureExtraction: string;
  representationType: string;
  predictionHead: string;
  keyProperties: string[];
}

export interface ModelConfigurationSpecs {
  inputDimensions: string;
  hiddenDimension?: string;
  layers?: string;
  attentionHeads?: string;
  parameters: string;
  settingsNote?: string;
}

export interface ModelContinualLearningInfo {
  benefits: string[];
  adaptationStrategies: string[];
  memoryConsiderations: string;
  computationalConsiderations: string;
  limitations: string[];
  adaptationFlexibility: AdaptationFlexibility;
  suitabilitySummary: string;
}

export interface ModelRecord {
  id: string;
  name: string;
  family: ModelFamily;
  architectureType: string;
  modality: ModelModality;
  category: string;
  availability: ModelAvailability;
  isCustom: boolean;
  parameterCountLabel: string;
  parameterCountNumeric: number;
  inputFormat: string;
  description: string;
  useCases: string[];
  architecture: ModelArchitectureInfo;
  configuration: ModelConfigurationSpecs;
  continualLearning: ModelContinualLearningInfo;
  createdAt: string;
  updatedAt: string;
}

export interface CustomModelDraftInput {
  id: string;
  name: string;
  family: ModelFamily;
  architectureType: string;
  modality: ModelModality;
  description: string;
  parameterCountLabel: string;
  inputDimensions: string;
  configurationNotes?: string;
}

export type ModelSortKey =
  | 'name'
  | 'family'
  | 'parameters'
  | 'modality'
  | 'availability';

export interface ModelFilterState {
  search: string;
  family: ModelFamily | 'all';
  architectureType: string | 'all';
  modality: ModelModality | 'all';
  availability: ModelAvailability | 'all';
}
