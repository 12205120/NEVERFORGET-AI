import { apiRequest, getApiBaseUrl } from './client.ts';

export interface ApiBenchmarkDefinition {
  benchmark_id: string;
  name: string;
  description: string;
  scenario: string;
  task_type: string;
  metric_name: string;
  metric_direction: string;
  input_dim: number;
  output_dim: number;
  class_labels: string[] | null;
  task_names: string[];
  supported_algorithms: string[];
  default_model_id: string;
  default_epochs_per_task: number;
  default_batch_size: number;
  default_learning_rate: number;
  default_seeds: number[];
  data_source: string;
  notes: string;
}

export interface ApiSeedAggregate {
  n_attempted: number;
  n_valid: number;
  n_failed_or_missing: number;
  mean: number | null;
  std: number | null;
  median: number | null;
  min: number | null;
  max: number | null;
  ci_level: number;
  ci_low: number | null;
  ci_high: number | null;
  evidence_tier: string;
  notes: string[];
}

export interface ApiPairedComparison {
  label_a: string;
  label_b: string;
  metric_name: string;
  metric_direction: string;
  status: string;
  n_paired: number;
  seeds_used: number[];
  seeds_excluded: number[];
  mean_diff_a_minus_b?: number | null;
  std_diff?: number | null;
  median_diff?: number | null;
  ci_low?: number | null;
  ci_high?: number | null;
  paired_t_stat?: number | null;
  paired_t_pvalue?: number | null;
  wilcoxon_stat?: number | null;
  wilcoxon_pvalue?: number | null;
  cohens_dz?: number | null;
  adjusted_pvalue?: number | null;
  correction_method?: string;
  num_tests_in_family?: number;
  below_alpha_after_correction?: boolean | null;
  evidence_tier: string;
  notes: string[];
}

export interface ApiFairComparisonCheck {
  strictly_comparable: boolean;
  blocking_issues: string[];
  warnings: string[];
  overhead_disclosure: {
    algorithm_id: string;
    samples_stored: number;
    extra_state_bytes: number;
    parameter_state_bytes: number;
    overhead_note: string;
  }[];
  checked_fields: string[];
}

export interface ApiBenchmarkJobSummary {
  job_id: string;
  benchmark_id: string;
  algorithms: string[];
  seeds: number[];
  status: 'queued' | 'completed' | 'failed' | string;
  progress: number;
  created_at: string;
  finished_at: string | null;
  error: string | null;
}

export interface ApiBenchmarkJobDetail extends ApiBenchmarkJobSummary {
  fair_comparison?: ApiFairComparisonCheck;
  aggregate_metrics?: Record<string, Record<string, ApiSeedAggregate>>;
  statistical_comparisons?: ApiPairedComparison[];
  resource_measurements?: Record<
    string,
    {
      mean_runtime_seconds: number;
      mean_training_seconds: number;
      mean_evaluation_seconds: number;
      parameter_state_bytes: number;
      extra_state_bytes: number;
      samples_stored: number;
    }
  >;
  mean_matrices?: Record<string, (number | null)[][]>;
  task_ids?: string[];
  failed_runs?: { algorithm_id: string; random_seed: number; status: string; error: string }[];
  report?: Record<string, unknown>;
}

export function listEvaluationBenchmarks(): Promise<ApiBenchmarkDefinition[]> {
  return apiRequest<ApiBenchmarkDefinition[]>('/evaluation/benchmarks');
}

export function submitRepeatedSeedBenchmark(payload: {
  benchmark_id: string;
  algorithms: string[];
  seeds: number[];
  memory_capacity?: number;
  ewc_strategy?: string;
  ewc_lambda?: number;
  lwf_temperature?: number;
  lwf_distill_weight?: number;
  research_question?: string;
}): Promise<{ job_id: string; status: string; benchmark_id: string }> {
  return apiRequest('/evaluation/benchmarks/run', { method: 'POST', body: payload });
}

export function listBenchmarkJobs(): Promise<ApiBenchmarkJobSummary[]> {
  return apiRequest<ApiBenchmarkJobSummary[]>('/evaluation/benchmarks/jobs');
}

export function getBenchmarkJob(jobId: string): Promise<ApiBenchmarkJobDetail> {
  return apiRequest<ApiBenchmarkJobDetail>(`/evaluation/benchmarks/jobs/${jobId}`);
}

export function getBenchmarkExportUrl(jobId: string, format: 'json' | 'csv'): string {
  return `${getApiBaseUrl()}/evaluation/benchmarks/jobs/${jobId}/export?format=${format}`;
}
