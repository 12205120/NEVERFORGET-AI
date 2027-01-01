import type {
  ExperimentDraftInput,
  ExperimentRecord,
  ExperimentStatus,
  LearningMethodId,
  LearningScenarioType,
  ModelFamily,
  ModelModality,
  ModelRecord,
  CustomModelDraftInput,
  ReportSectionItem,
  ResearchReportDraft,
  ResearchReportRecord,
  SequenceDifficulty,
  TaskSequenceDraftInput,
  TaskSequenceRecord,
} from '../types/index.ts';
import { createDefaultReportSections } from '../data/analyticsData.ts';
import type {
  ApiExperiment,
  ApiExperimentCreate,
  ApiExperimentStatus,
  ApiModelConfiguration,
  ApiModelConfigurationCreate,
  ApiResearchRecord,
  ApiResearchRecordCreate,
  ApiTaskSequence,
  ApiTaskSequenceCreate,
} from './types.ts';

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 10);
}

function mapApiStatusToUi(status: ApiExperimentStatus): ExperimentStatus {
  switch (status) {
    case 'running':
      return 'Running';
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
    case 'queued':
    case 'cancelled':
    case 'draft':
    default:
      return 'Draft';
  }
}

export function experimentFromApi(api: ApiExperiment): ExperimentRecord {
  const cfg = api.configuration ?? {};
  const model = (cfg.model ?? {}) as Partial<ExperimentRecord['model']>;
  const dataset = (cfg.dataset ?? {}) as Partial<ExperimentRecord['dataset']>;
  const taskSequence = (cfg.taskSequence ?? {}) as Partial<
    ExperimentRecord['taskSequence']
  >;
  const memory = (cfg.memory ?? {}) as Partial<ExperimentRecord['memory']>;
  const method = (api.method ?? 'experience-replay') as LearningMethodId;

  return {
    id: api.id,
    name: api.name,
    description: api.description ?? '',
    objective: typeof cfg.objective === 'string' ? cfg.objective : '',
    status: mapApiStatusToUi(api.status),
    isDemo: false,
    model: {
      architecture: model.architecture ?? 'Unspecified',
      identifier: model.identifier ?? 'unspecified',
      checkpoint: model.checkpoint,
    },
    dataset: {
      id: dataset.id ?? 'custom',
      name: dataset.name ?? 'Unspecified',
      description: dataset.description ?? '',
      numClasses: typeof dataset.numClasses === 'number' ? dataset.numClasses : 0,
      split: dataset.split ?? 'custom',
    },
    taskSequence: {
      ordering: taskSequence.ordering ?? 'sequential',
      tasks: Array.isArray(taskSequence.tasks) ? taskSequence.tasks : [],
    },
    method:
      method === 'naive-fine-tuning' ||
      method === 'experience-replay' ||
      method === 'ewc' ||
      method === 'lwf'
        ? method
        : 'experience-replay',
    memory: {
      budget: typeof memory.budget === 'number' ? memory.budget : 1,
      unit: memory.unit === 'MB' ? 'MB' : 'GB',
      replayBufferCapacity: memory.replayBufferCapacity,
      memoryConfigId: memory.memoryConfigId,
      memoryStrategyName: memory.memoryStrategyName,
    },
    owner: 'Persisted Workspace',
    createdAt: api.created_at,
    updatedAt: api.updated_at,
    updatedLabel: `${formatRelativeDate(api.updated_at)} (${api.status})`,
  };
}

export function experimentDraftToApiCreate(
  input: ExperimentDraftInput,
): ApiExperimentCreate {
  return {
    name: input.name.trim(),
    description: input.description.trim() || null,
    status: 'draft',
    method: input.method,
    configuration: {
      objective: input.objective.trim(),
      model: input.model,
      dataset: input.dataset,
      taskSequence: input.taskSequence,
      memory: input.memory,
    },
    random_seed: null,
    notes: null,
  };
}

export function taskSequenceFromApi(api: ApiTaskSequence): TaskSequenceRecord {
  const cfg = api.configuration ?? {};
  const dataset = (cfg.dataset ?? {}) as Partial<TaskSequenceRecord['dataset']>;
  const scenario = (cfg.scenario ?? 'class-incremental') as LearningScenarioType;
  const difficulty = (cfg.difficulty ?? 'Standard') as SequenceDifficulty;

  return {
    id: api.id,
    name: api.name,
    description: api.description ?? '',
    objective: typeof cfg.objective === 'string' ? cfg.objective : '',
    scenario,
    difficulty,
    dataset: {
      id: dataset.id ?? 'custom',
      name: dataset.name ?? 'Unspecified',
      description: dataset.description ?? '',
      category: dataset.category ?? 'Custom',
      totalClasses:
        typeof dataset.totalClasses === 'number' ? dataset.totalClasses : 0,
      availability:
        dataset.availability === 'Catalog Reference'
          ? 'Catalog Reference'
          : 'Placeholder Only',
      suggestedClasses: Array.isArray(dataset.suggestedClasses)
        ? dataset.suggestedClasses
        : [],
    },
    tasks: (api.tasks ?? []).map((task, idx) => ({
      id:
        typeof task.metadata?.id === 'string'
          ? task.metadata.id
          : `${api.id}-t${idx + 1}`,
      order: idx,
      name: task.name,
      description: task.description ?? '',
      classes: Array.isArray(task.classes) ? task.classes : [],
      sampleCount:
        typeof task.metadata?.sampleCount === 'number'
          ? task.metadata.sampleCount
          : 0,
      metadata: {
        domainTag:
          typeof task.metadata?.domainTag === 'string'
            ? task.metadata.domainTag
            : undefined,
        evaluationWeight:
          typeof task.metadata?.evaluationWeight === 'string'
            ? task.metadata.evaluationWeight
            : undefined,
        notes:
          typeof task.metadata?.notes === 'string'
            ? task.metadata.notes
            : undefined,
      },
    })),
    isDemo: false,
    referencedExperimentIds: [],
    createdAt: api.created_at,
    lastModified: api.updated_at,
    lastModifiedLabel: formatRelativeDate(api.updated_at),
  };
}

export function taskSequenceDraftToApiCreate(
  draft: TaskSequenceDraftInput,
): ApiTaskSequenceCreate {
  return {
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    tasks: draft.tasks.map((t) => ({
      name: t.name.trim(),
      description: t.description.trim() || null,
      classes: t.classes.map((c) => c.trim()).filter(Boolean),
      metadata: {
        id: t.id,
        sampleCount: t.sampleCount,
        domainTag: t.metadata.domainTag,
        evaluationWeight: t.metadata.evaluationWeight,
        notes: t.metadata.notes,
      },
    })),
    configuration: {
      objective: draft.objective.trim(),
      scenario: draft.scenario,
      difficulty: draft.difficulty,
      dataset: draft.dataset,
    },
  };
}

function parseApproxParams(label: string): number {
  const match = label.match(/([\d.]+)\s*([bmBMkK]?)/);
  if (!match) return 0;
  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num)) return 0;
  const suffix = match[2].toLowerCase();
  if (suffix === 'b') return num * 1000;
  if (suffix === 'k') return num / 1000;
  return num;
}

export function modelConfigFromApi(api: ApiModelConfiguration): ModelRecord {
  const meta = api.model_metadata ?? {};
  const family = (meta.family ?? 'Convolutional Network') as ModelFamily;
  const modality = (meta.modality ?? 'Vision') as ModelModality;
  const paramLabel =
    typeof meta.parameterCountLabel === 'string'
      ? meta.parameterCountLabel
      : 'Unspecified';
  const inputDims =
    typeof meta.inputDimensions === 'string'
      ? meta.inputDimensions
      : 'Custom tensor / input';

  return {
    id: api.id,
    name: api.name,
    family,
    architectureType: api.architecture ?? 'Custom Architecture',
    modality,
    category: 'Persisted Model Config',
    availability: 'Custom Configuration',
    isCustom: true,
    parameterCountLabel: paramLabel,
    parameterCountNumeric: parseApproxParams(paramLabel),
    inputFormat: inputDims,
    description:
      typeof meta.description === 'string'
        ? meta.description
        : 'Saved backend model configuration (metadata only — not instantiated or trained).',
    useCases: ['Persisted continual-learning configuration'],
    architecture: {
      components: ['Saved model configuration metadata (no weights loaded)'],
      featureExtraction: 'Configured externally — not executed.',
      representationType: 'Declarative configuration.',
      predictionHead: 'Configurable task head placeholder.',
      keyProperties: [
        api.architecture ?? 'Custom',
        api.framework ?? 'framework unspecified',
      ],
    },
    configuration: {
      inputDimensions: inputDims,
      parameters: paramLabel,
      settingsNote:
        typeof meta.configurationNotes === 'string'
          ? meta.configurationNotes
          : undefined,
    },
    continualLearning: {
      benefits: ['Persisted configuration reusable across backend experiments.'],
      adaptationStrategies: ['Defined when training engine is integrated.'],
      memoryConsiderations: 'Configuration metadata only (no runtime allocation).',
      computationalConsiderations: 'Not benchmarked.',
      limitations: ['Not instantiated, trained, or evaluated.'],
      adaptationFlexibility: 'Moderate',
      suitabilitySummary:
        'Persisted configuration record — empirical suitability requires future execution.',
    },
    createdAt: api.created_at,
    updatedAt: api.updated_at,
  };
}

export function customModelDraftToApiCreate(
  draft: CustomModelDraftInput,
): ApiModelConfigurationCreate {
  return {
    name: draft.name.trim(),
    architecture: draft.architectureType.trim() || null,
    framework: 'unspecified',
    hyperparameters: {},
    model_metadata: {
      slug: draft.id.trim().toLowerCase(),
      family: draft.family,
      modality: draft.modality,
      description: draft.description.trim(),
      parameterCountLabel: draft.parameterCountLabel.trim() || 'Unspecified',
      inputDimensions: draft.inputDimensions.trim() || 'Custom tensor / input',
      configurationNotes: draft.configurationNotes?.trim() || undefined,
    },
  };
}

export function researchRecordFromApiToReport(
  api: ApiResearchRecord,
): ResearchReportRecord {
  const meta = api.metadata ?? {};
  const rawSections = meta.sections;
  const sections: ReportSectionItem[] = Array.isArray(rawSections)
    ? (rawSections as ReportSectionItem[])
    : createDefaultReportSections().map((s) =>
        s.key === 'research-overview' && api.content
          ? { ...s, content: api.content }
          : s,
      );

  return {
    id: api.id,
    title: api.title,
    researchQuestion:
      typeof meta.researchQuestion === 'string' ? meta.researchQuestion : '',
    description: api.content ?? '',
    author: typeof meta.author === 'string' ? meta.author : 'Local Workspace',
    createdAt: api.created_at,
    updatedAt: api.updated_at,
    provenance: meta.provenance === 'real' ? 'real' : 'demo',
    experimentIds: Array.isArray(meta.experimentIds)
      ? (meta.experimentIds as string[])
      : api.experiment_id
        ? [api.experiment_id]
        : [],
    includeModels:
      typeof meta.includeModels === 'boolean' ? meta.includeModels : true,
    includeMethods:
      typeof meta.includeMethods === 'boolean' ? meta.includeMethods : true,
    includeSequences:
      typeof meta.includeSequences === 'boolean' ? meta.includeSequences : true,
    sections,
    isDemo: false,
  };
}

export function reportDraftToApiCreate(
  draft: ResearchReportDraft,
): ApiResearchRecordCreate {
  const firstExpId = draft.experimentIds[0];
  const isUuid =
    typeof firstExpId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      firstExpId,
    );

  return {
    title: draft.title.trim(),
    content: draft.description.trim() || null,
    record_type: 'report',
    tags: [draft.provenance === 'real' ? 'real-data' : 'draft-template'],
    metadata: {
      researchQuestion: draft.researchQuestion,
      author: draft.author,
      provenance: draft.provenance,
      experimentIds: draft.experimentIds,
      includeModels: draft.includeModels,
      includeMethods: draft.includeMethods,
      includeSequences: draft.includeSequences,
      sections: draft.sections,
    },
    experiment_id: isUuid ? firstExpId : null,
  };
}

export interface PersistedDashboardCounts {
  totalExperiments: number;
  totalTaskSequences: number;
  totalModelConfigurations: number;
  totalResearchRecords: number;
  statusBreakdown: Record<ApiExperimentStatus, number>;
}

/** Pure helper deriving dashboard KPIs strictly from persisted API records. */
export function computePersistedDashboardStats(input: {
  experiments: ApiExperiment[];
  taskSequencesCount: number;
  modelConfigurationsCount: number;
  researchRecordsCount: number;
}): PersistedDashboardCounts {
  const statusBreakdown: Record<ApiExperimentStatus, number> = {
    draft: 0,
    queued: 0,
    running: 0,
    completed: 0,
    failed: 0,
    cancelled: 0,
  };

  for (const exp of input.experiments) {
    if (exp.status in statusBreakdown) {
      statusBreakdown[exp.status] += 1;
    }
  }

  return {
    totalExperiments: input.experiments.length,
    totalTaskSequences: input.taskSequencesCount,
    totalModelConfigurations: input.modelConfigurationsCount,
    totalResearchRecords: input.researchRecordsCount,
    statusBreakdown,
  };
}
