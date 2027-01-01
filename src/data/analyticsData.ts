import type {
  ExperimentAnalyticsDataset,
  ReportSectionItem,
  ResearchReportRecord,
} from '@/types';

/**
 * CENTRALIZED ILLUSTRATIVE ANALYTICS DATA — MODULE 8
 * ---------------------------------------------------------------------------
 * Matrices below are synthetic DEMO DATA used solely to demonstrate scientific
 * analytics layouts and verified metric-calculation utilities.
 * Incomplete / draft / failed experiments intentionally have NO entries so the
 * UI honestly reports "Metrics unavailable".
 */

export const ANALYTICS_DEMO_NOTICE =
  'DEMO DATA — All evaluation matrices, retention heatmaps, and forgetting curves below are illustrative examples only, NOT measurements from trained models.';

export const DEMO_ANALYTICS_BY_EXPERIMENT: Record<
  string,
  ExperimentAnalyticsDataset
> = {
  'EXP-101': {
    experimentId: 'EXP-101',
    provenance: 'demo',
    taskLabels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'],
    simulatedMemoryUsedMB: 1310,
    measuredMemoryUsedMB: null,
    evaluationNote: 'Illustrative demo matrix for Experience Replay (6 stages).',
    matrix: [
      [93.2, null, null, null, null, null],
      [90.1, 91.4, null, null, null, null],
      [87.8, 88.5, 90.6, null, null, null],
      [85.9, 86.2, 87.9, 89.8, null, null],
      [83.4, 84.1, 85.7, 87.2, 89.5, null],
      [81.8, 82.6, 83.9, 85.3, 86.9, 89.2],
    ],
  },
  'EXP-102': {
    experimentId: 'EXP-102',
    provenance: 'demo',
    taskLabels: ['T1', 'T2', 'T3', 'T4', 'T5'],
    simulatedMemoryUsedMB: 920,
    measuredMemoryUsedMB: null,
    evaluationNote: 'Illustrative partial matrix (3 of 5 stages) for EWC.',
    matrix: [
      [91.8, null, null, null, null],
      [86.4, 90.2, null, null, null],
      [81.2, 84.9, 89.7, null, null],
    ],
  },
  'EXP-103': {
    experimentId: 'EXP-103',
    provenance: 'demo',
    taskLabels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'],
    simulatedMemoryUsedMB: 512,
    measuredMemoryUsedMB: null,
    evaluationNote: 'Illustrative demo matrix for LwF distillation (6 stages).',
    matrix: [
      [92.0, null, null, null, null, null],
      [84.5, 89.6, null, null, null, null],
      [78.2, 82.4, 88.8, null, null, null],
      [72.6, 77.1, 81.9, 87.4, null, null],
      [68.4, 72.3, 76.8, 81.2, 86.9, null],
      [64.9, 68.7, 72.5, 76.6, 80.8, 86.3],
    ],
  },
  'EXP-104': {
    experimentId: 'EXP-104',
    provenance: 'demo',
    taskLabels: ['T1', 'T2', 'T3', 'T4'],
    simulatedMemoryUsedMB: 340,
    measuredMemoryUsedMB: null,
    evaluationNote: 'Illustrative baseline matrix for Naive Fine-tuning (4 stages).',
    matrix: [
      [94.0, null, null, null],
      [67.2, 93.1, null, null],
      [48.5, 64.0, 92.6, null],
      [35.8, 49.4, 62.7, 92.1],
    ],
  },
};

export interface MetricDefinitionMeta {
  id: string;
  name: string;
  symbol: string;
  formulaLatex: string;
  formulaPlain: string;
  summary: string;
  assumptions: string[];
  interpretation: string;
}

export const METRIC_DEFINITIONS: MetricDefinitionMeta[] = [
  {
    id: 'average-accuracy',
    name: 'Average Accuracy',
    symbol: 'A_T',
    formulaLatex: 'A_T = (1 / T) Σᵢ₌₁ᵀ R_{T, i}',
    formulaPlain: 'A_T = (1/T) * sum_{i=1..T} R_{T,i}',
    summary:
      'Mean evaluation accuracy across all T tasks observed up to learning stage T.',
    assumptions: [
      'R_{T,i} denotes evaluation performance on task i after training through task T.',
      'All tasks are weighted equally unless explicitly re-weighted.',
    ],
    interpretation:
      'Higher values indicate stronger combined retention and plasticity across the full task sequence seen so far.',
  },
  {
    id: 'average-forgetting',
    name: 'Average Forgetting',
    symbol: 'F_T',
    formulaLatex: 'F_T = (1 / (T−1)) Σᵢ₌₁ᵀ⁻¹ (max_{t ∈ {i..T−1}} R_{t, i} − R_{T, i})',
    formulaPlain: 'F_T = (1/(T-1)) * sum_{i=1..T-1} (max_{t=i..T-1} R_{t,i} - R_{T,i})',
    summary:
      'Average peak-to-final performance drop experienced by previously learned tasks.',
    assumptions: [
      'Defined only for T ≥ 2 (requires at least one previously seen task).',
      'Uses peak prior performance up to stage T−1 rather than strictly initial accuracy R_{i,i}.',
    ],
    interpretation:
      'Values near 0% indicate minimal degradation; larger positive values indicate more severe forgetting.',
  },
  {
    id: 'backward-transfer',
    name: 'Backward Transfer',
    symbol: 'BWT',
    formulaLatex: 'BWT = (1 / (T−1)) Σᵢ₌₁ᵀ⁻¹ (R_{T, i} − R_{i, i})',
    formulaPlain: 'BWT = (1/(T-1)) * sum_{i=1..T-1} (R_{T,i} - R_{i,i})',
    summary:
      'Signed difference comparing final performance on each prior task against its score immediately after it was first learned.',
    assumptions: [
      'Defined for T ≥ 2; anchors strictly to initial post-task score R_{i,i}.',
      'Distinct from Average Forgetting when a task improves temporarily at an intermediate stage.',
    ],
    interpretation:
      'Positive BWT indicates subsequent learning improved earlier tasks; negative BWT reflects forgetting / interference.',
  },
  {
    id: 'retention-ratio',
    name: 'Retention Ratio',
    symbol: 'RR_{T,i}',
    formulaLatex: 'RR_{T, i} = (R_{T, i} / R_{i, i}) × 100%',
    formulaPlain: 'RR_{T,i} = (R_{T,i} / R_{i,i}) * 100%',
    summary:
      'Fraction of a task’s initial performance still retained after learning through stage T.',
    assumptions: [
      'Undefined when initial accuracy R_{i,i} = 0.',
      'Not interchangeable with Average Accuracy or raw forgetting differences (scale-relative).',
    ],
    interpretation:
      '100% denotes full preservation of initial score; values below 100% indicate relative loss.',
  },
];

export const STATISTICAL_READINESS_ITEMS = [
  {
    title: 'Mean & Standard Deviation',
    description: 'Aggregate repeated-seed outcomes across identical experiment configurations.',
  },
  {
    title: 'Confidence Intervals',
    description: 'Quantify uncertainty bands (e.g. 95% CI) around retention and forgetting estimates.',
  },
  {
    title: 'Multiple Random Seeds',
    description: 'Track seed registries and task-ordering permutations for reproducibility.',
  },
  {
    title: 'Statistical Significance Testing',
    description: 'Run paired non-parametric or parametric tests before claiming method differences.',
  },
  {
    title: 'Ablation Studies',
    description: 'Isolate replay budget, regularization strength, and architecture contributions.',
  },
  {
    title: 'Baseline Comparisons',
    description: 'Standardize joint-training upper bounds and naive fine-tuning lower bounds.',
  },
  {
    title: 'Reproducibility Metadata',
    description: 'Capture code commit, library versions, hardware specs, and evaluation protocols.',
  },
];

export function createDefaultReportSections(): ReportSectionItem[] {
  return [
    {
      key: 'research-overview',
      title: 'Research Overview',
      included: true,
      optional: false,
      content:
        'Outline the research context and motivation for this continual-learning evaluation draft.',
    },
    {
      key: 'experimental-setup',
      title: 'Experimental Setup',
      included: true,
      optional: false,
      content:
        'Record fixed evaluation protocols, preprocessing assumptions, and random-seed plan.',
    },
    {
      key: 'model-configurations',
      title: 'Model Configurations',
      included: true,
      optional: true,
      content: 'Summarize selected reference model backbones and checkpoint metadata.',
    },
    {
      key: 'task-sequence',
      title: 'Task Sequence',
      included: true,
      optional: true,
      content: 'Document sequential task boundaries, ordering, and class/domain partitions.',
    },
    {
      key: 'learning-methods',
      title: 'Learning Methods',
      included: true,
      optional: true,
      content: 'Compare the continual-learning strategies included in this report draft.',
    },
    {
      key: 'knowledge-retention',
      title: 'Knowledge Retention Analysis',
      included: true,
      optional: true,
      content:
        'Placeholder for verified retention observations once real measurements are collected.',
    },
    {
      key: 'catastrophic-forgetting',
      title: 'Catastrophic Forgetting Analysis',
      included: true,
      optional: true,
      content:
        'Placeholder for verified forgetting deltas and backward-transfer analysis.',
    },
    {
      key: 'memory-analysis',
      title: 'Memory Analysis',
      included: true,
      optional: true,
      content:
        'Distinguish configured memory budgets from measured runtime memory footprints.',
    },
    {
      key: 'results-discussion',
      title: 'Results and Discussion',
      included: false,
      optional: true,
      content:
        'Draft discussion section — do not record empirical claims until backed by repeated-seed runs.',
    },
    {
      key: 'limitations',
      title: 'Limitations',
      included: true,
      optional: false,
      content:
        'This draft currently uses illustrative DEMO DATA only. No model training, statistical significance testing, or benchmark verification has been performed.',
    },
    {
      key: 'conclusion',
      title: 'Conclusion',
      included: false,
      optional: true,
      content: 'Deferred until verified experiment outcomes are recorded.',
    },
  ];
}

export const INITIAL_DEMO_REPORTS: ResearchReportRecord[] = [
  {
    id: 'RPT-101',
    title: 'Sequential Vision Retention — Illustrative Preview',
    researchQuestion:
      'How should retention, forgetting, and memory trade-offs be structured for future CIFAR-100 sequential evaluations?',
    description:
      'Illustrative template linking demo configurations EXP-101, EXP-103, and EXP-104 with standardized metric definitions.',
    author: 'Demo Workspace',
    createdAt: '2026-12-25T10:00:00Z',
    updatedAt: '2026-12-27T02:00:00Z',
    provenance: 'demo',
    experimentIds: ['EXP-101', 'EXP-103', 'EXP-104'],
    includeModels: true,
    includeMethods: true,
    includeSequences: true,
    sections: createDefaultReportSections(),
    isDemo: true,
  },
  {
    id: 'RPT-102',
    title: 'Domain Shift Protocol Blueprint',
    researchQuestion:
      'What reproducibility metadata is required prior to running EWC domain-incremental experiments?',
    description:
      'Draft protocol template prepared around EXP-102 without empirical findings.',
    author: 'Demo Workspace',
    createdAt: '2026-12-26T14:30:00Z',
    updatedAt: '2026-12-26T18:00:00Z',
    provenance: 'demo',
    experimentIds: ['EXP-102'],
    includeModels: true,
    includeMethods: true,
    includeSequences: true,
    sections: createDefaultReportSections(),
    isDemo: true,
  },
];
