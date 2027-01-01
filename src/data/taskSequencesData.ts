import type {
  LearningScenarioMeta,
  LearningScenarioType,
  SequenceDatasetOption,
  TaskSequenceRecord,
} from '@/types';

/**
 * CENTRALIZED ILLUSTRATIVE TASK SEQUENCE DATA — MODULE 4
 * ---------------------------------------------------------------------------
 * All sequences, datasets, and sample counts below are DEMO CONFIGURATIONS
 * created for frontend design and authoring workflows only. No datasets are
 * downloaded, no benchmarks are executed, and no scientific claims are made.
 */

export const SEQUENCE_DEMO_NOTICE =
  'DEMO CONFIGURATION — Illustrative task sequences and dataset specs only. No dataset downloads, preprocessing, or benchmark executions occur.';

export const LEARNING_SCENARIOS: LearningScenarioMeta[] = [
  {
    id: 'class-incremental',
    label: 'Incremental Class Learning',
    shortLabel: 'Class-Incremental',
    description:
      'Introduces new mutually exclusive classes in each sequential task while evaluating across all seen classes without task IDs.',
  },
  {
    id: 'domain-incremental',
    label: 'Domain Incremental Learning',
    shortLabel: 'Domain-Incremental',
    description:
      'Keeps the label space fixed while shifting input distributions or visual domains between sequential tasks.',
  },
  {
    id: 'task-incremental',
    label: 'Task Incremental Learning',
    shortLabel: 'Task-Incremental',
    description:
      'Presents distinct sub-tasks with explicit task identifiers available during evaluation.',
  },
  {
    id: 'vision-benchmark',
    label: 'Class-Incremental Vision Benchmark',
    shortLabel: 'Vision Benchmark',
    description:
      'Structured multi-stage visual sequence designed to mirror common continual-learning benchmark setups (configuration only).',
  },
];

export const LEARNING_SCENARIO_MAP: Record<
  LearningScenarioType,
  LearningScenarioMeta
> = {
  'class-incremental': LEARNING_SCENARIOS[0],
  'domain-incremental': LEARNING_SCENARIOS[1],
  'task-incremental': LEARNING_SCENARIOS[2],
  'vision-benchmark': LEARNING_SCENARIOS[3],
};

export const SEQUENCE_DATASETS: SequenceDatasetOption[] = [
  {
    id: 'split-mnist',
    name: 'Split-MNIST',
    category: 'Digit Recognition',
    description:
      'Ten handwritten digit classes partitioned into sequential disjoint pairs (placeholder spec — not downloaded).',
    totalClasses: 10,
    availability: 'Placeholder Only',
    suggestedClasses: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
  },
  {
    id: 'cifar-100',
    name: 'CIFAR-100',
    category: 'Natural Image Classification',
    description:
      'One hundred fine-grained object categories grouped into sequential incremental tasks (placeholder spec — not downloaded).',
    totalClasses: 100,
    availability: 'Placeholder Only',
    suggestedClasses: [
      'Aquatic Mammals',
      'Fish',
      'Flowers',
      'Trees',
      'Vehicles 1',
      'Vehicles 2',
      'Household Furniture',
      'Insects',
      'Large Carnivores',
      'Outdoor Scenes',
    ],
  },
  {
    id: 'domainnet-lite',
    name: 'DomainNet-Lite',
    category: 'Multi-Domain Vision',
    description:
      'Subset of visual categories repeated across distinct stylistic domains such as photo, painting, clipart, and sketch (placeholder spec).',
    totalClasses: 120,
    availability: 'Placeholder Only',
    suggestedClasses: ['Photo', 'Painting', 'Clipart', 'Sketch', 'Infograph'],
  },
  {
    id: 'permuted-mnist',
    name: 'Permuted-MNIST',
    category: 'Synthetic Benchmark',
    description:
      'Sequential pixel-permuted digit tasks commonly configured for task-incremental stability checks (placeholder spec).',
    totalClasses: 10,
    availability: 'Placeholder Only',
    suggestedClasses: [
      'Digits (Seed A)',
      'Digits (Seed B)',
      'Digits (Seed C)',
      'Digits (Seed D)',
    ],
  },
  {
    id: 'tiny-imagenet-cl',
    name: 'Tiny-ImageNet-CL',
    category: 'High-Diversity Vision',
    description:
      'Two hundred visual categories partitioned into long-horizon sequential splits (catalog reference only).',
    totalClasses: 200,
    availability: 'Catalog Reference',
    suggestedClasses: [
      'Wildlife',
      'Birds',
      'Marine Life',
      'Transit',
      'Architecture',
      'Tools',
      'Produce',
      'Apparel',
    ],
  },
];

export const INITIAL_DEMO_SEQUENCES: TaskSequenceRecord[] = [
  {
    id: 'SEQ-101',
    name: 'Split MNIST — Class Incremental',
    description:
      'Five sequential binary digit pairs arranged to demonstrate disjoint class-incremental task boundaries.',
    objective:
      'Provide a concise introductory curriculum configuration for continual-learning workflow verification.',
    scenario: 'class-incremental',
    difficulty: 'Introductory',
    dataset: SEQUENCE_DATASETS[0],
    isDemo: true,
    referencedExperimentIds: ['EXP-104'],
    createdAt: '2026-12-12T08:00:00Z',
    lastModified: '2026-12-26T10:20:00Z',
    lastModifiedLabel: '1d ago',
    tasks: [
      {
        id: 'seq101-t1',
        order: 0,
        name: 'Task 1 · Digits 0 & 1',
        description: 'Initial baseline binary pair.',
        classes: ['0', '1'],
        sampleCount: 12665,
        metadata: { domainTag: 'handwritten', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq101-t2',
        order: 1,
        name: 'Task 2 · Digits 2 & 3',
        description: 'Second disjoint digit pair introducing curved strokes.',
        classes: ['2', '3'],
        sampleCount: 12089,
        metadata: { domainTag: 'handwritten', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq101-t3',
        order: 2,
        name: 'Task 3 · Digits 4 & 5',
        description: 'Mid-sequence pair with angular and open shapes.',
        classes: ['4', '5'],
        sampleCount: 11263,
        metadata: { domainTag: 'handwritten', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq101-t4',
        order: 3,
        name: 'Task 4 · Digits 6 & 7',
        description: 'Late-stage disjoint digit pair.',
        classes: ['6', '7'],
        sampleCount: 12183,
        metadata: { domainTag: 'handwritten', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq101-t5',
        order: 4,
        name: 'Task 5 · Digits 8 & 9',
        description: 'Final sequential digit pair completing all 10 classes.',
        classes: ['8', '9'],
        sampleCount: 11800,
        metadata: { domainTag: 'handwritten', evaluationWeight: '1.0x' },
      },
    ],
  },
  {
    id: 'SEQ-102',
    name: 'CIFAR-100 — Incremental Classes',
    description:
      'Grouped semantic super-classes organized into a five-stage class-incremental visual curriculum.',
    objective:
      'Structure fine-grained visual category progression for future retention and forgetting comparisons.',
    scenario: 'vision-benchmark',
    difficulty: 'Advanced',
    dataset: SEQUENCE_DATASETS[1],
    isDemo: true,
    referencedExperimentIds: ['EXP-101', 'EXP-103'],
    createdAt: '2026-12-14T11:30:00Z',
    lastModified: '2026-12-27T01:15:00Z',
    lastModifiedLabel: '3h ago',
    tasks: [
      {
        id: 'seq102-t1',
        order: 0,
        name: 'Stage 1 · Aquatic & Marine',
        description: 'Initial aquatic mammal and fish super-classes.',
        classes: ['Aquatic Mammals', 'Fish'],
        sampleCount: 5000,
        metadata: { domainTag: 'nature', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq102-t2',
        order: 1,
        name: 'Stage 2 · Flora & Trees',
        description: 'Botanical category expansion.',
        classes: ['Flowers', 'Trees'],
        sampleCount: 5000,
        metadata: { domainTag: 'botanical', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq102-t3',
        order: 2,
        name: 'Stage 3 · Vehicles & Transit',
        description: 'Rigid man-made transport objects.',
        classes: ['Vehicles 1', 'Vehicles 2'],
        sampleCount: 5000,
        metadata: { domainTag: 'urban', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq102-t4',
        order: 3,
        name: 'Stage 4 · Indoor & Insects',
        description: 'Mixed fine-grained indoor and micro-fauna classes.',
        classes: ['Household Furniture', 'Insects'],
        sampleCount: 5000,
        metadata: { domainTag: 'mixed', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq102-t5',
        order: 4,
        name: 'Stage 5 · Carnivores & Scenes',
        description: 'Final high-variance natural object and scene stage.',
        classes: ['Large Carnivores', 'Outdoor Scenes'],
        sampleCount: 5000,
        metadata: { domainTag: 'wildlife', evaluationWeight: '1.0x' },
      },
    ],
  },
  {
    id: 'SEQ-103',
    name: 'Domain Shift — Sequential Domains',
    description:
      'Fixed category taxonomy transitioning across photo, painting, clipart, and sketch visual styles.',
    objective:
      'Model progressive covariate shift while keeping target label definitions consistent across stages.',
    scenario: 'domain-incremental',
    difficulty: 'Standard',
    dataset: SEQUENCE_DATASETS[2],
    isDemo: true,
    referencedExperimentIds: ['EXP-102'],
    createdAt: '2026-12-19T14:40:00Z',
    lastModified: '2026-12-26T22:00:00Z',
    lastModifiedLabel: '6h ago',
    tasks: [
      {
        id: 'seq103-t1',
        order: 0,
        name: 'Domain 1 · Photographic',
        description: 'Natural photographic baseline distribution.',
        classes: ['Photo'],
        sampleCount: 8400,
        metadata: { domainTag: 'real-world', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq103-t2',
        order: 1,
        name: 'Domain 2 · Painting',
        description: 'Textured artistic brushstroke shift.',
        classes: ['Painting'],
        sampleCount: 6200,
        metadata: { domainTag: 'artistic', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq103-t3',
        order: 2,
        name: 'Domain 3 · Clipart',
        description: 'Flat vector graphic illustration shift.',
        classes: ['Clipart'],
        sampleCount: 4900,
        metadata: { domainTag: 'vector', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq103-t4',
        order: 3,
        name: 'Domain 4 · Sketch',
        description: 'Monochrome contour-only visual shift.',
        classes: ['Sketch'],
        sampleCount: 5800,
        metadata: { domainTag: 'contour', evaluationWeight: '1.2x' },
      },
    ],
  },
  {
    id: 'SEQ-104',
    name: 'Task Incremental — Multi-Task Progression',
    description:
      'Four synthetic permutation tasks with explicit task identifiers configured for stability inspection.',
    objective:
      'Reserve an unreferenced demo configuration that researchers can freely edit, duplicate, or delete.',
    scenario: 'task-incremental',
    difficulty: 'Introductory',
    dataset: SEQUENCE_DATASETS[3],
    isDemo: true,
    referencedExperimentIds: [],
    createdAt: '2026-12-21T09:05:00Z',
    lastModified: '2026-12-25T16:30:00Z',
    lastModifiedLabel: '2d ago',
    tasks: [
      {
        id: 'seq104-t1',
        order: 0,
        name: 'Task A · Permutation Seed 01',
        description: 'Baseline spatial permutation mapping.',
        classes: ['Digits (Seed A)'],
        sampleCount: 6000,
        metadata: { domainTag: 'synthetic', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq104-t2',
        order: 1,
        name: 'Task B · Permutation Seed 02',
        description: 'Secondary orthogonal permutation.',
        classes: ['Digits (Seed B)'],
        sampleCount: 6000,
        metadata: { domainTag: 'synthetic', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq104-t3',
        order: 2,
        name: 'Task C · Permutation Seed 03',
        description: 'Intermediate permutation seed.',
        classes: ['Digits (Seed C)'],
        sampleCount: 6000,
        metadata: { domainTag: 'synthetic', evaluationWeight: '1.0x' },
      },
      {
        id: 'seq104-t4',
        order: 3,
        name: 'Task D · Permutation Seed 04',
        description: 'Final sequential permutation stage.',
        classes: ['Digits (Seed D)'],
        sampleCount: 6000,
        metadata: { domainTag: 'synthetic', evaluationWeight: '1.0x' },
      },
    ],
  },
];
