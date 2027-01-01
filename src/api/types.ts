/**
 * Exact TypeScript mirrors of Phase 2.2 FastAPI Pydantic schemas.
 * UUIDs are strings; nullable fields match Optional[...] on the backend.
 */

export type ApiExperimentStatus =
  | 'draft'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface ApiErrorResponse {
  status: string;
  detail: string;
  path: string;
}

export interface ApiPaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ApiHealthResponse {
  status: 'healthy';
  application: string;
  version: string;
  api: 'operational';
  timestamp: string;
}

export interface ApiCapabilityStatus {
  key: string;
  label: string;
  status: 'available' | 'configured' | 'not implemented';
}

export interface ApiSystemInfoResponse {
  application: string;
  version: string;
  environment: string;
  backend_framework: string;
  api_version: string;
  capabilities: ApiCapabilityStatus[];
}

export interface ApiGpuDeviceInfo {
  index: number;
  name: string;
  total_memory_bytes: number | null;
  allocated_memory_bytes: number | null;
  reserved_memory_bytes: number | null;
}

export interface ApiHardwareInfoResponse {
  pytorch_installed: boolean;
  pytorch_version: string | null;
  cpu_available: boolean;
  cuda_available: boolean;
  cuda_version: string | null;
  gpu_count: number;
  gpus: ApiGpuDeviceInfo[];
  default_device: string;
  device_note: string;
  probe_error: string | null;
}

export interface ApiRegisteredModelSpec {
  model_id: string;
  name: string;
  description: string;
  supported_tasks: string[];
  input_format: string;
  output_format: string;
  default_hyperparameters: Record<string, unknown>;
}

export interface ApiExperiment {
  id: string;
  name: string;
  description: string | null;
  status: ApiExperimentStatus;
  method: string | null;
  configuration: Record<string, unknown>;
  random_seed: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiExperimentCreate {
  name: string;
  description?: string | null;
  status?: 'draft';
  method?: string | null;
  configuration?: Record<string, unknown>;
  random_seed?: number | null;
  notes?: string | null;
}

export interface ApiExperimentUpdate {
  name?: string;
  description?: string | null;
  status?: ApiExperimentStatus;
  method?: string | null;
  configuration?: Record<string, unknown>;
  random_seed?: number | null;
  notes?: string | null;
}

export interface ApiTaskDefinition {
  name: string;
  description?: string | null;
  classes?: string[];
  metadata?: Record<string, unknown>;
}

export interface ApiTaskSequence {
  id: string;
  name: string;
  description: string | null;
  tasks: ApiTaskDefinition[];
  configuration: Record<string, unknown>;
  sequence_version?: number;
  scenario?: string | null;
  random_seed?: number | null;
  validation_status?: 'unvalidated' | 'valid' | 'invalid' | string;
  validation_report?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ApiTaskSequenceCreate {
  name: string;
  description?: string | null;
  tasks: ApiTaskDefinition[];
  configuration?: Record<string, unknown>;
}

export interface ApiTaskSequenceUpdate {
  name?: string;
  description?: string | null;
  tasks?: ApiTaskDefinition[];
  configuration?: Record<string, unknown>;
}

export interface ApiModelConfiguration {
  id: string;
  name: string;
  architecture: string | null;
  framework: string | null;
  hyperparameters: Record<string, unknown>;
  model_metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ApiModelConfigurationCreate {
  name: string;
  architecture?: string | null;
  framework?: string | null;
  hyperparameters?: Record<string, unknown>;
  model_metadata?: Record<string, unknown>;
}

export interface ApiModelConfigurationUpdate {
  name?: string;
  architecture?: string | null;
  framework?: string | null;
  hyperparameters?: Record<string, unknown>;
  model_metadata?: Record<string, unknown>;
}

export interface ApiResearchRecord {
  id: string;
  title: string;
  content: string | null;
  record_type: string | null;
  tags: string[];
  metadata: Record<string, unknown>;
  experiment_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiResearchRecordCreate {
  title: string;
  content?: string | null;
  record_type?: string | null;
  tags?: string[];
  metadata?: Record<string, unknown>;
  experiment_id?: string | null;
}

export interface ApiResearchRecordUpdate {
  title?: string;
  content?: string | null;
  record_type?: string | null;
  tags?: string[];
  metadata?: Record<string, unknown>;
  experiment_id?: string | null;
}

export type ApiDatasetType =
  | 'classification'
  | 'regression'
  | 'text'
  | 'image'
  | 'other';

export type ApiDatasetFileFormat = 'csv' | 'json' | 'jsonl' | 'txt' | 'parquet';

export type ApiValidationStatus = 'pending' | 'valid' | 'invalid';

export interface ApiDatasetVersion {
  id: string;
  dataset_id: string;
  version_number: number;
  file_format: ApiDatasetFileFormat;
  original_filename: string;
  file_size_bytes: number;
  checksum_sha256: string;
  sample_count: number | null;
  feature_count: number | null;
  target_column: string | null;
  columns: { name: string; inferred_type?: string; missing_in_sample?: number }[];
  labels: string[];
  validation_status: ApiValidationStatus;
  validation_details: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ApiDataset {
  id: string;
  name: string;
  description: string | null;
  dataset_type: ApiDatasetType;
  current_version: number;
  target_column: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  file_format: ApiDatasetFileFormat | null;
  original_filename: string | null;
  file_size_bytes: number | null;
  checksum_sha256: string | null;
  sample_count: number | null;
  feature_count: number | null;
  columns: { name: string; inferred_type?: string; missing_in_sample?: number }[];
  labels: string[];
  validation_status: ApiValidationStatus | null;
  validation_details: Record<string, unknown>;
  current_version_id: string | null;
}

export interface ApiDatasetUpdate {
  name?: string;
  description?: string | null;
  dataset_type?: ApiDatasetType;
  target_column?: string | null;
  metadata?: Record<string, unknown>;
}

export interface ApiDatasetPreview {
  dataset_id: string;
  version_id: string;
  version_number: number;
  file_format: ApiDatasetFileFormat;
  limit: number;
  columns: string[];
  inferred_types: Record<string, string>;
  rows: unknown[];
  structure: string | null;
  truncated: boolean;
  warnings: string[];
}

export type ApiRunStatus =
  | 'queued'
  | 'validating'
  | 'preparing'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelling'
  | 'cancelled';

export type ApiExecutorType = 'test_lifecycle' | 'pytorch_trainer' | 'sequential_cl';

export interface ApiSequentialRunConfig {
  algorithm_id?:
    | 'naive_finetuning'
    | 'experience_replay'
    | 'ewc'
    | 'learning_without_forgetting'
    | 'risk_aware_adaptive_memory'
    | string;
  sequence_id: string;
  model_id: string;
  optimizer?: 'adam' | 'adamw' | 'sgd';
  learning_rate?: number;
  batch_size?: number;
  epochs_per_task?: number;
  weight_decay?: number;
  device?: 'auto' | 'cpu' | 'cuda';
  deterministic?: boolean;
  model_hyperparameters?: Record<string, unknown>;
  memory_capacity?: number | null;
  selection_strategy?: 'reservoir_sampling' | 'random_per_task' | string | null;
  replay_batch_size?: number | null;
  replay_ratio?: number | null;
  ewc_strategy?: 'separate' | 'online' | string | null;
  ewc_lambda?: number | null;
  fisher_samples?: number | null;
  online_decay?: number | null;
  temperature?: number | null;
  distill_weight?: number | null;
  policy_type?: 'risk_aware' | 'uniform' | 'random' | string | null;
  risk_smoothing_beta?: number | null;
  risk_sensitivity?: number | null;
  min_quota_per_task?: number | null;
  max_quota_per_task?: number | null;
  enable_risk_estimation?: boolean | null;
  enable_task_age?: boolean | null;
  task_age_weight?: number | null;
  update_frequency?: number | null;
  enable_dynamic_rebalancing?: boolean | null;
}

export interface ApiPyTorchTrainingConfig {
  model_id: string;
  task_type: 'classification' | 'binary_classification' | 'regression' | string;
  target_column: string;
  text_column?: string;
  dataset_id?: string | null;
  val_split?: number;
  missing_strategy?: 'drop' | 'mean' | 'error';
  optimizer?: 'adam' | 'adamw' | 'sgd';
  loss?: string | null;
  learning_rate?: number;
  batch_size?: number;
  epochs?: number;
  weight_decay?: number;
  device?: 'auto' | 'cpu' | 'cuda';
  deterministic?: boolean;
  model_hyperparameters?: Record<string, unknown>;
}

export interface ApiRunCreateRequest {
  execution_mode?: 'local';
  executor_type?: ApiExecutorType;
  random_seed?: number | null;
  simulate_failure?: boolean;
  training_config?: ApiPyTorchTrainingConfig | null;
  sequential_config?: ApiSequentialRunConfig | null;
}

export interface ApiRunEvaluationResponse {
  id: string;
  run_id: string;
  protocol_id: string;
  protocol_version: string;
  algorithm_id: string;
  scenario: string;
  memory_strategy_id: string | null;
  evaluation_matrix: (number | null)[][];
  stage_metrics: Record<string, unknown>[];
  learning_curve: { stage_index: number; average_accuracy: number | null }[];
  protocol_snapshot: Record<string, unknown>;
}

export interface ApiExperimentRun {
  id: string;
  experiment_id: string;
  run_number: number;
  status: ApiRunStatus;
  execution_mode: string;
  executor_type: string;
  started_at: string | null;
  finished_at: string | null;
  progress: number;
  current_stage: string | null;
  stage_description: string | null;
  progress_updated_at: string | null;
  error_message: string | null;
  configuration_snapshot: Record<string, unknown>;
  environment_snapshot: Record<string, unknown>;
  random_seed: number | null;
  result_summary: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ApiRunProgress {
  run_id: string;
  status: ApiRunStatus;
  progress: number;
  current_stage: string | null;
  stage_description: string | null;
  progress_updated_at: string | null;
  error_message: string | null;
}

export interface ApiRunLogEntry {
  id: number;
  run_id: string;
  timestamp: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | string;
  source: 'system' | 'executor' | string;
  message: string;
}

export interface ApiRunArtifact {
  id: string;
  run_id: string;
  name: string;
  artifact_type: string;
  size_bytes: number;
  checksum_sha256: string;
  created_at: string;
}

export interface ApiRunReproducibility {
  run_id: string;
  experiment_id: string;
  run_number: number;
  reproducibility_snapshot: Record<string, unknown>;
}

export interface ApiBenchmarkProtocol {
  protocol_id: string;
  name: string;
  version: string;
  scenario: string;
  description: string;
  task_ordering_policy: string;
  requires_disjoint_classes: boolean;
  requires_task_id_at_inference: boolean;
  train_eval_separation_rule: string;
  evaluate_after_each_task: boolean;
  evaluate_all_prior_tasks: boolean;
  supports_forward_transfer: boolean;
  model_init_policy: string;
  checkpoint_after_each_task: boolean;
  required_metrics: string[];
  reproducibility_fields: string[];
}

export interface ApiAlgorithmMetadata {
  algorithm_id: string;
  name: string;
  family: string;
  description: string;
  supported_scenarios: string[];
  supports_memory_strategy: boolean;
  default_hyperparameters: Record<string, unknown>;
  status: 'implemented' | 'contract_only' | 'planned' | 'unavailable' | string;
  implemented: boolean;
}

export interface ApiMetricDefinition {
  metric_id: string;
  name: string;
  symbol: string;
  formula: string;
  interpretation: string;
  unit: string;
  requires_prior_tasks: boolean;
  requires_baseline_vector: boolean;
  limitations: string;
}

export interface ApiResearchCapabilityItem {
  key: string;
  label: string;
  status: 'implemented' | 'contract_only' | 'planned' | 'unavailable' | string;
}

export interface ApiMemoryStrategySpec {
  strategy_id: string;
  name: string;
  description: string;
  requires_sample_storage: boolean;
  requires_parameter_snapshot: boolean;
  status: string;
}

export interface ApiResearchCapabilities {
  engine_version: string;
  phase: string;
  summary: string;
  components: ApiResearchCapabilityItem[];
  metrics: ApiMetricDefinition[];
  memory_strategies: ApiMemoryStrategySpec[];
}

export interface ApiResearchConfigValidationRequest {
  protocol_id: string;
  algorithm_id: string;
  model_id: string;
  memory_strategy_id?: string | null;
  memory_budget_samples?: number | null;
  random_seed: number;
  epochs_per_task: number;
  batch_size: number;
  learning_rate: number;
}

export interface ApiResearchConfigValidationResponse {
  valid: boolean;
  executable_now: boolean;
  errors: string[];
  warnings: string[];
  normalized_config: Record<string, unknown> | null;
}

export interface ApiSequentialTask {
  id: string;
  task_key: string;
  name: string;
  description: string | null;
  dataset_id: string;
  dataset_version_id: string;
  task_type: 'classification' | 'regression';
  feature_columns: string[];
  target_column: string;
  class_mapping: Record<string, number> | null;
  preprocessing_config: Record<string, unknown>;
  split_config: Record<string, unknown>;
  random_seed: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ApiSequentialTaskCreate {
  task_key: string;
  name: string;
  description?: string | null;
  dataset_id: string;
  dataset_version_id: string;
  task_type: 'classification' | 'regression';
  feature_columns?: string[];
  target_column: string;
  class_mapping?: Record<string, number> | null;
  preprocessing_config?: Record<string, unknown>;
  split_config?: Record<string, unknown>;
  random_seed?: number | null;
  metadata?: Record<string, unknown>;
}

export interface ApiSequenceMemberTask {
  position: number;
  task: ApiSequentialTask;
  dataset_name: string | null;
  dataset_version_number: number | null;
  dataset_file_format: string | null;
  dataset_checksum_sha256: string | null;
}

export interface ApiSequenceValidationReport {
  valid: boolean;
  validation_status: 'valid' | 'invalid' | 'unvalidated' | string;
  sequence_id: string;
  sequence_version: number;
  scenario: string | null;
  random_seed: number | null;
  task_count: number;
  errors: string[];
  warnings: string[];
  provenance: {
    position: number;
    task_id: string;
    task_key: string;
    task_name: string;
    dataset_id: string;
    dataset_name: string | null;
    dataset_version_id: string;
    version_number: number | null;
    file_format: string | null;
    checksum_sha256: string | null;
  }[];
  task_reports: Record<string, unknown>[];
  validated_at: string;
}
