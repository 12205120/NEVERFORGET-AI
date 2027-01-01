import type {
  AllocationBaselineItem,
  AllocationPreferenceId,
  KnowledgeVulnerabilityItem,
  MemoryAllocationProportions,
  MemoryConfigurationRecord,
  MemoryMechanismMeta,
  MemoryStrategyId,
  RetentionOverviewPoint,
} from '@/types';

/**
 * CENTRALIZED ILLUSTRATIVE MEMORY LAB DATA — MODULE 6
 * ---------------------------------------------------------------------------
 * All budgets, utilization percentages, conceptual categories, retention
 * trajectories, and vulnerability scores below are ILLUSTRATIVE DEMO DATA.
 * No memory allocation, replay, reservoir sampling, importance estimation,
 * or forgetting-risk prediction algorithms are implemented in Module 6.
 */

export const MEMORY_DEMO_NOTICE =
  'ILLUSTRATIVE DEMO DATA — All memory budgets, compositions, retention curves, and vulnerability scores are conceptual placeholders, not measured experiment results or active allocation algorithms.';

export const MEMORY_MECHANISMS: MemoryMechanismMeta[] = [
  {
    id: 'experience-replay',
    name: 'Experience Replay',
    shortName: 'Experience Replay',
    category: 'Replay',
    description:
      'Store selected historical examples in a bounded buffer and revisit them during later learning updates.',
    representation: 'Raw or compressed historical input/label examples.',
    requirements: 'Fixed sample buffer scaling with input dimensionality and stored count.',
    benefits: [
      'Conceptually straightforward baseline for revisiting prior distributions.',
      'Flexible buffer sizing independent of parameter count.',
    ],
    limitations: [
      'Data storage may be restricted by privacy or memory limits.',
      'Poorly balanced buffers can under-represent older or rare tasks.',
    ],
    scenarios: ['Class-Incremental Learning', 'Domain-Incremental Learning'],
    fields: { replayBufferCapacity: true, storedSamples: true, retentionPreference: true },
  },
  {
    id: 'reservoir-sampling',
    name: 'Reservoir Sampling',
    shortName: 'Reservoir Sampling',
    category: 'Streaming',
    description:
      'Maintain a representative sample from an unbounded data stream using a fixed memory budget without knowing stream length ahead of time.',
    representation: 'Fixed-size randomly maintained subset of stream items.',
    requirements: 'Constant O(M) memory budget matching configured sample limit.',
    benefits: [
      'Requires no advance knowledge of total sequence length.',
      'Maintains uniform marginal representation across streaming inputs.',
    ],
    limitations: [
      'May drop rare or high-importance examples under high stream skew.',
      'Ignores task boundaries unless paired with explicit task awareness.',
    ],
    scenarios: ['Online Continual Learning', 'Streaming Domain Shifts'],
    fields: { storedSamples: true, replayBufferCapacity: true },
  },
  {
    id: 'episodic-memory',
    name: 'Episodic Memory',
    shortName: 'Episodic Memory',
    category: 'Episodic',
    description:
      'Store selected structured experiences or representative examples for targeted future retrieval during consolidation.',
    representation: 'Indexed episode records (features, examples, or task keys).',
    requirements: 'Memory budget for stored episodes plus lightweight indexing metadata.',
    benefits: [
      'Supports selective recall linked to specific task contexts.',
      'Clear conceptual mapping to task-level retention diagnostics.',
    ],
    limitations: [
      'Retrieval quality depends on how episodes are indexed and queried.',
      'Metadata and similarity lookups add conceptual overhead.',
    ],
    scenarios: ['Task-Incremental Learning', 'Long-Horizon Multi-Task'],
    fields: { storedSamples: true, importanceThreshold: true, retentionPreference: true },
  },
  {
    id: 'importance-based',
    name: 'Importance-Based Memory',
    shortName: 'Importance Memory',
    category: 'Importance',
    description:
      'Prioritize retained information according to an estimated importance measure rather than uniform or recency-only rules.',
    representation: 'Stored entries paired with conceptual scalar importance weights.',
    requirements: 'Capacity for retained items plus metadata holding importance estimates.',
    benefits: [
      'Concentrates scarce budget on high-value or fragile knowledge.',
      'Compatible with future forgetting-vulnerability research hypotheses.',
    ],
    limitations: [
      'Sensitive to noisy or miscalibrated importance estimates.',
      'Can starve lower-ranked tasks under severe budget pressure.',
    ],
    scenarios: ['Constrained-Budget Class-Incremental', 'Imbalanced Task Curricula'],
    fields: { storedSamples: true, importanceThreshold: true, retentionPreference: true },
  },
  {
    id: 'parameter-regularization',
    name: 'Parameter-Based Regularization',
    shortName: 'Param. Regularization',
    category: 'Regularization',
    description:
      'Preserve important model parameters to reduce destructive changes during sequential updates without retaining raw training samples.',
    representation: 'Reference parameter snapshots and per-weight importance estimates.',
    requirements: 'Scales with model parameter count rather than raw input size.',
    benefits: [
      'Avoids storing raw historical examples (useful under privacy constraints).',
      'Predictable overhead anchored to model architecture size.',
    ],
    limitations: [
      'Strong penalties can restrict plasticity on distant new tasks.',
      'Approximations may lose fidelity across many sequential shifts.',
    ],
    scenarios: ['Privacy-Constrained Learning', 'Domain-Incremental Learning'],
    fields: { importanceThreshold: true, retentionPreference: true },
  },
];

export const MEMORY_MECHANISM_MAP: Record<MemoryStrategyId, MemoryMechanismMeta> = {
  'experience-replay': MEMORY_MECHANISMS[0],
  'reservoir-sampling': MEMORY_MECHANISMS[1],
  'episodic-memory': MEMORY_MECHANISMS[2],
  'importance-based': MEMORY_MECHANISMS[3],
  'parameter-regularization': MEMORY_MECHANISMS[4],
};

export const ALLOCATION_PREFERENCE_PRESETS: Record<
  AllocationPreferenceId,
  { label: string; description: string; proportions: MemoryAllocationProportions }
> = {
  balanced: {
    label: 'Balanced Allocation',
    description: 'Evenly distributes conceptual capacity across recent, important, long-term, and reserved pools.',
    proportions: {
      recentExperiences: 25,
      importantExperiences: 30,
      longTermKnowledge: 25,
      reservedCapacity: 20,
    },
  },
  'recent-priority': {
    label: 'Recent Task Priority',
    description: 'Allocates extra headroom to incoming task data while maintaining smaller historical pools.',
    proportions: {
      recentExperiences: 45,
      importantExperiences: 20,
      longTermKnowledge: 15,
      reservedCapacity: 20,
    },
  },
  'historical-priority': {
    label: 'Historical Knowledge Priority',
    description: 'Protects long-term and previously consolidated categories ahead of incoming buffer share.',
    proportions: {
      recentExperiences: 15,
      importantExperiences: 25,
      longTermKnowledge: 45,
      reservedCapacity: 15,
    },
  },
  'importance-priority': {
    label: 'Importance-Based Priority',
    description: 'Concentrates budget on conceptually high-importance entries with moderate reserve buffer.',
    proportions: {
      recentExperiences: 15,
      importantExperiences: 50,
      longTermKnowledge: 20,
      reservedCapacity: 15,
    },
  },
};

export const ILLUSTRATIVE_RETENTION_OVERVIEW: RetentionOverviewPoint[] = [
  { stage: 'T1', conceptualRetained: 94, unmitigatedReference: 94 },
  { stage: 'T2', conceptualRetained: 90, unmitigatedReference: 76 },
  { stage: 'T3', conceptualRetained: 86, unmitigatedReference: 61 },
  { stage: 'T4', conceptualRetained: 83, unmitigatedReference: 49 },
  { stage: 'T5', conceptualRetained: 80, unmitigatedReference: 40 },
  { stage: 'T6', conceptualRetained: 78, unmitigatedReference: 33 },
];

export const INITIAL_MEMORY_CONFIGS: MemoryConfigurationRecord[] = [
  {
    id: 'MEM-101',
    name: 'Balanced Replay Baseline',
    description:
      'Illustrative 2 GB replay configuration balancing recent incoming batches and protected historical categories.',
    strategy: 'experience-replay',
    totalBudget: 2,
    maxCapacity: 4,
    unit: 'GB',
    allocationPreference: 'balanced',
    proportions: {
      recentExperiences: 25,
      importantExperiences: 30,
      longTermKnowledge: 25,
      reservedCapacity: 20,
    },
    replayBufferCapacity: 2000,
    storedSamples: 1600,
    retentionPreference: 70,
    isDemo: true,
    createdAt: '2026-12-18T10:00:00Z',
    updatedAt: '2026-12-26T15:00:00Z',
  },
  {
    id: 'MEM-102',
    name: 'Importance-Focused Episodic Pool',
    description:
      'Conceptual episodic configuration reserving half of its budget for high-importance category entries.',
    strategy: 'importance-based',
    totalBudget: 1536,
    maxCapacity: 2048,
    unit: 'MB',
    allocationPreference: 'importance-priority',
    proportions: {
      recentExperiences: 15,
      importantExperiences: 50,
      longTermKnowledge: 20,
      reservedCapacity: 15,
    },
    storedSamples: 1200,
    importanceThreshold: 0.65,
    retentionPreference: 82,
    isDemo: true,
    createdAt: '2026-12-20T08:30:00Z',
    updatedAt: '2026-12-26T19:00:00Z',
  },
  {
    id: 'MEM-103',
    name: 'Parameter Snapshot Budget',
    description:
      'Sample-free regularization metadata profile sized for storing reference parameter importance snapshots.',
    strategy: 'parameter-regularization',
    totalBudget: 768,
    maxCapacity: 1024,
    unit: 'MB',
    allocationPreference: 'historical-priority',
    proportions: {
      recentExperiences: 15,
      importantExperiences: 25,
      longTermKnowledge: 45,
      reservedCapacity: 15,
    },
    importanceThreshold: 0.55,
    retentionPreference: 78,
    isDemo: true,
    createdAt: '2026-12-22T12:15:00Z',
    updatedAt: '2026-12-27T01:00:00Z',
  },
];

export const ILLUSTRATIVE_VULNERABILITY_ITEMS: KnowledgeVulnerabilityItem[] = [
  {
    id: 'KNW-01',
    label: 'Aquatic & Marine Super-Class',
    category: 'Visual Taxonomy (Demo)',
    tier: 'High-Risk',
    vulnerabilityScore: 0.76,
    importanceEstimate: 0.88,
    lastAssociatedTask: 'Task 1',
    retentionPriority: 'High',
    rationale: 'Hypothetical long gap since last observation combined with high visual overlap against incoming natural classes.',
  },
  {
    id: 'KNW-02',
    label: 'Flora & Botanical Features',
    category: 'Visual Taxonomy (Demo)',
    tier: 'Moderately Vulnerable',
    vulnerabilityScore: 0.52,
    importanceEstimate: 0.71,
    lastAssociatedTask: 'Task 2',
    retentionPriority: 'Medium',
    rationale: 'Illustrative intermediate exposure to texture shifts across sequential outdoor tasks.',
  },
  {
    id: 'KNW-03',
    label: 'Rigid Vehicles & Transit',
    category: 'Object Geometry (Demo)',
    tier: 'Stable',
    vulnerabilityScore: 0.24,
    importanceEstimate: 0.80,
    lastAssociatedTask: 'Task 3',
    retentionPriority: 'Low',
    rationale: 'Conceptually distinct geometric signatures reduce hypothetical cross-task interference.',
  },
  {
    id: 'KNW-04',
    label: 'Low-Frequency Rare Classes',
    category: 'Long-Tail Split (Demo)',
    tier: 'High-Risk',
    vulnerabilityScore: 0.81,
    importanceEstimate: 0.79,
    lastAssociatedTask: 'Task 1',
    retentionPriority: 'High',
    rationale: 'Under-represented groups are hypothetically more exposed to displacement inside fixed-size buffers.',
  },
  {
    id: 'KNW-05',
    label: 'Core Edge & Shape Primitives',
    category: 'Shared Low-Level (Demo)',
    tier: 'Stable',
    vulnerabilityScore: 0.19,
    importanceEstimate: 0.92,
    lastAssociatedTask: 'Task 5',
    retentionPriority: 'Low',
    rationale: 'Shared across most sequential tasks in this illustrative scenario, limiting drift risk.',
  },
  {
    id: 'KNW-06',
    label: 'Indoor Household Objects',
    category: 'Contextual Scene (Demo)',
    tier: 'Moderately Vulnerable',
    vulnerabilityScore: 0.47,
    importanceEstimate: 0.64,
    lastAssociatedTask: 'Task 4',
    retentionPriority: 'Medium',
    rationale: 'Illustrative moderate background overlap with subsequent multi-object scenes.',
  },
];

export const ADAPTIVE_ALLOCATION_STEPS = [
  {
    step: '01',
    title: 'Observe Incoming Learning Task',
    description: 'Inspect incoming task identity, class scope, and expected distribution properties.',
  },
  {
    step: '02',
    title: 'Estimate Knowledge Importance',
    description: 'Conceptually rank retained categories or parameters by estimated task value.',
  },
  {
    step: '03',
    title: 'Estimate Forgetting Vulnerability',
    description: 'Flag knowledge potentially exposed to interference or long observation gaps.',
  },
  {
    step: '04',
    title: 'Evaluate Available Memory Capacity',
    description: 'Compare configured memory limits against active and reserved storage budgets.',
  },
  {
    step: '05',
    title: 'Allocate According to Strategy',
    description: 'Distribute budget using the selected configurable allocation policy (future module).',
  },
  {
    step: '06',
    title: 'Monitor Subsequent Retention',
    description: 'Track post-update performance deltas to evaluate future allocation hypotheses.',
  },
];

export const FUTURE_EVALUATION_BASELINES: AllocationBaselineItem[] = [
  {
    id: 'uniform',
    name: 'Uniform Allocation',
    principle: 'Equal capacity slice assigned per observed task regardless of importance.',
    capacityUsage: 'Fixed per task',
    evaluationStatus: 'Planned Baseline',
  },
  {
    id: 'random',
    name: 'Random Allocation',
    principle: 'Unweighted random retention across stream samples inside the budget.',
    capacityUsage: 'Fixed budget',
    evaluationStatus: 'Planned Baseline',
  },
  {
    id: 'recency',
    name: 'Recency-Based Allocation',
    principle: 'Favors recently encountered tasks over older historical representations.',
    capacityUsage: 'Sliding window',
    evaluationStatus: 'Planned Baseline',
  },
  {
    id: 'importance',
    name: 'Importance-Based Allocation',
    principle: 'Prioritizes items with higher estimated importance scores only.',
    capacityUsage: 'Score-weighted',
    evaluationStatus: 'Planned Baseline',
  },
  {
    id: 'adaptive',
    name: 'Adaptive Allocation (Hypothesis)',
    principle: 'Combines importance and forgetting vulnerability estimates under tight budgets.',
    capacityUsage: 'Dynamic policy (future)',
    evaluationStatus: 'Research Hypothesis',
  },
];

export const FORGETTING_RISK_SIGNALS = [
  {
    title: 'Performance Changes Across Tasks',
    description: 'Observed validation drops on earlier tasks immediately after sequential updates.',
  },
  {
    title: 'Historical Task Importance',
    description: 'Relative priority assigned to preserving a task or category inside the research objective.',
  },
  {
    title: 'Memory Availability',
    description: 'Remaining budget headroom relative to growing task count and buffer constraints.',
  },
  {
    title: 'Task Similarity',
    description: 'Degree of feature or label overlap between incoming updates and retained representations.',
  },
  {
    title: 'Observed Parameter Interference',
    description: 'Conflicting gradient directions or drift across shared parameters (future diagnostic).',
  },
];
