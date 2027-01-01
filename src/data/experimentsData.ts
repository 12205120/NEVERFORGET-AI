import type {
  ExperimentRecord,
  IllustrativeDatasetOption,
  IllustrativeModelOption,
  LearningMethodId,
  LearningMethodMeta,
} from '@/types';

/**
 * CENTRALIZED ILLUSTRATIVE EXPERIMENTS DATA — MODULE 3
 * ---------------------------------------------------------------------------
 * All experiment records, model options, and dataset definitions below are
 * frontend-only DEMO DATA for interface design and workflow demonstration.
 * No models are trained, no datasets are downloaded, and no GPU runs execute.
 */

export const EXPERIMENTS_DEMO_NOTICE =
  'Illustrative DEMO DATA — no experiment below has executed actual model training, dataset loading, or memory allocation.';

export const LEARNING_METHODS: LearningMethodMeta[] = [
  {
    id: 'naive-fine-tuning',
    name: 'Naive Fine-tuning',
    shortName: 'Naive FT',
    category: 'Baseline',
    description:
      'Sequentially optimizes all parameters on each new task without retention constraints. Commonly used as a lower-bound reference for catastrophic forgetting.',
    overheadLabel: 'Minimal',
    supportsReplayBuffer: false,
  },
  {
    id: 'experience-replay',
    name: 'Experience Replay',
    shortName: 'Exp. Replay',
    category: 'Replay',
    description:
      'Interleaves a bounded buffer of past task samples alongside incoming task updates to preserve earlier decision boundaries.',
    overheadLabel: 'Moderate (buffer)',
    supportsReplayBuffer: true,
  },
  {
    id: 'ewc',
    name: 'Elastic Weight Consolidation (EWC)',
    shortName: 'EWC',
    category: 'Regularization',
    description:
      'Penalizes drift on parameters estimated as important for previously learned tasks using a quadratic regularization term.',
    overheadLabel: 'Low (Fisher diag.)',
    supportsReplayBuffer: false,
  },
  {
    id: 'lwf',
    name: 'Learning without Forgetting (LwF)',
    shortName: 'LwF',
    category: 'Distillation',
    description:
      'Applies knowledge distillation from the previous task model outputs so new-task training preserves prior representation behavior without storing raw samples.',
    overheadLabel: 'Low (soft targets)',
    supportsReplayBuffer: false,
  },
];

export const LEARNING_METHOD_MAP: Record<LearningMethodId, LearningMethodMeta> = {
  'naive-fine-tuning': LEARNING_METHODS[0],
  'experience-replay': LEARNING_METHODS[1],
  ewc: LEARNING_METHODS[2],
  lwf: LEARNING_METHODS[3],
};

export const ILLUSTRATIVE_MODELS: IllustrativeModelOption[] = [
  {
    architecture: 'ResNet-18',
    family: 'CNN',
    defaultIdentifier: 'resnet18-cl-base',
    summary: 'Compact residual network commonly used in continual-learning benchmarks.',
  },
  {
    architecture: 'ResNet-50',
    family: 'CNN',
    defaultIdentifier: 'resnet50-cl-v1',
    summary: 'Deeper residual backbone for higher-resolution visual sequences.',
  },
  {
    architecture: 'ViT-Small/16',
    family: 'Transformer',
    defaultIdentifier: 'vit-small-p16',
    summary: 'Patch-based vision transformer configuration for representation stability tests.',
  },
  {
    architecture: 'DeiT-Tiny',
    family: 'Transformer',
    defaultIdentifier: 'deit-tiny-distilled',
    summary: 'Lightweight transformer suitable for distillation experiments.',
  },
  {
    architecture: 'ConvNeXt-Nano',
    family: 'Modern CNN',
    defaultIdentifier: 'convnext-nano-seq',
    summary: 'Depthwise-separable architecture placeholder for domain-shift studies.',
  },
  {
    architecture: 'MLP-Mixer-S',
    family: 'MLP',
    defaultIdentifier: 'mlp-mixer-s16',
    summary: 'Token- and channel-mixing baseline architecture identifier.',
  },
];

export const ILLUSTRATIVE_DATASETS: IllustrativeDatasetOption[] = [
  {
    id: 'split-cifar-100',
    name: 'Split-CIFAR-100',
    description: 'Class-incremental image benchmark partitioned into sequential disjoint task groups (placeholder only — not loaded).',
    defaultClasses: 100,
    defaultSplit: '80% train / 10% val / 10% test',
  },
  {
    id: 'split-imagenet-r',
    name: 'Split-ImageNet-R',
    description: 'Rendition-shift classification suite designed for robustness under sequential distribution shifts (placeholder only).',
    defaultClasses: 200,
    defaultSplit: '75% train / 10% val / 15% test',
  },
  {
    id: 'rotated-mnist',
    name: 'Rotated-MNIST',
    description: 'Domain-incremental digit sequence applying progressive rotation angles per task (placeholder only).',
    defaultClasses: 10,
    defaultSplit: '85% train / 5% val / 10% test',
  },
  {
    id: 'permuted-mnist',
    name: 'Permuted-MNIST',
    description: 'Task-incremental pixel-permutation curriculum for synthetic stability stress-testing (placeholder only).',
    defaultClasses: 10,
    defaultSplit: '80% train / 10% val / 10% test',
  },
  {
    id: 'domainnet-lite',
    name: 'DomainNet-Lite',
    description: 'Multi-domain visual sequence covering clipart, sketch, painting, and photo shifts (placeholder only).',
    defaultClasses: 120,
    defaultSplit: '70% train / 15% val / 15% test',
  },
];

export const INITIAL_DEMO_EXPERIMENTS: ExperimentRecord[] = [
  {
    id: 'EXP-101',
    name: 'Sequential Vision Split — Run A',
    description:
      'Reference configuration evaluating bounded episodic replay across six disjoint visual task groups.',
    objective:
      'Examine configuration trade-offs between replay buffer budget and long-horizon task retention.',
    status: 'Completed',
    isDemo: true,
    model: {
      architecture: 'ResNet-18',
      identifier: 'resnet18-cl-replay-a',
      checkpoint: 'ckpt://demo/resnet18-init-v1',
    },
    dataset: {
      id: 'split-cifar-100',
      name: 'Split-CIFAR-100',
      description: 'Class-incremental image benchmark partitioned into sequential disjoint task groups (placeholder only).',
      numClasses: 100,
      split: '80% train / 10% val / 10% test',
    },
    taskSequence: {
      ordering: 'sequential',
      tasks: [
        { id: 't-1', name: 'Task 1 · Natural Scenes' },
        { id: 't-2', name: 'Task 2 · Vehicles & Transit' },
        { id: 't-3', name: 'Task 3 · Aquatic Fauna' },
        { id: 't-4', name: 'Task 4 · Indoor Objects' },
        { id: 't-5', name: 'Task 5 · Flora & Trees' },
        { id: 't-6', name: 'Task 6 · Tools & Structures' },
      ],
    },
    method: 'experience-replay',
    memory: {
      budget: 2,
      unit: 'GB',
      replayBufferCapacity: 2000,
    },
    owner: 'Demo Workspace',
    createdAt: '2026-12-20T09:15:00Z',
    updatedAt: '2026-12-27T02:10:00Z',
    updatedLabel: '2h ago',
  },
  {
    id: 'EXP-102',
    name: 'Domain Shift Adaptation Sweep',
    description:
      'Regularization configuration testing EWC weight constraints across progressive visual domain shifts.',
    objective:
      'Document how parameter importance penalties scale across multi-domain shifts.',
    status: 'Running',
    isDemo: true,
    model: {
      architecture: 'ViT-Small/16',
      identifier: 'vit-small-ewc-domain',
      checkpoint: 'ckpt://demo/vit-s16-pretrained',
    },
    dataset: {
      id: 'domainnet-lite',
      name: 'DomainNet-Lite',
      description: 'Multi-domain visual sequence covering clipart, sketch, painting, and photo shifts (placeholder only).',
      numClasses: 120,
      split: '70% train / 15% val / 15% test',
    },
    taskSequence: {
      ordering: 'curriculum',
      tasks: [
        { id: 't-1', name: 'Task 1 · Photo Domain' },
        { id: 't-2', name: 'Task 2 · Painting Domain' },
        { id: 't-3', name: 'Task 3 · Clipart Domain' },
        { id: 't-4', name: 'Task 4 · Sketch Domain' },
        { id: 't-5', name: 'Task 5 · Infograph Domain' },
      ],
    },
    method: 'ewc',
    memory: {
      budget: 1.5,
      unit: 'GB',
    },
    owner: 'Demo Workspace',
    createdAt: '2026-12-24T11:30:00Z',
    updatedAt: '2026-12-27T03:00:00Z',
    updatedLabel: '1h ago',
  },
  {
    id: 'EXP-103',
    name: 'Knowledge Distillation Reference',
    description:
      'Replay-free distillation experiment definition comparing soft-target preservation across six sequential splits.',
    objective:
      'Evaluate retention stability when raw historical samples are unavailable.',
    status: 'Completed',
    isDemo: true,
    model: {
      architecture: 'DeiT-Tiny',
      identifier: 'deit-tiny-lwf-ref',
    },
    dataset: {
      id: 'split-cifar-100',
      name: 'Split-CIFAR-100',
      description: 'Class-incremental image benchmark partitioned into sequential disjoint task groups (placeholder only).',
      numClasses: 100,
      split: '80% train / 10% val / 10% test',
    },
    taskSequence: {
      ordering: 'sequential',
      tasks: [
        { id: 't-1', name: 'Split 1 (Classes 0–16)' },
        { id: 't-2', name: 'Split 2 (Classes 17–33)' },
        { id: 't-3', name: 'Split 3 (Classes 34–50)' },
        { id: 't-4', name: 'Split 4 (Classes 51–67)' },
        { id: 't-5', name: 'Split 5 (Classes 68–83)' },
        { id: 't-6', name: 'Split 6 (Classes 84–99)' },
      ],
    },
    method: 'lwf',
    memory: {
      budget: 768,
      unit: 'MB',
    },
    owner: 'Demo Workspace',
    createdAt: '2026-12-18T14:20:00Z',
    updatedAt: '2026-12-26T04:00:00Z',
    updatedLabel: '1d ago',
  },
  {
    id: 'EXP-104',
    name: 'Unregularized Sequential Baseline',
    description:
      'Lower-bound baseline blueprint with no forgetting mitigation enabled across task transitions.',
    objective:
      'Establish catastrophic forgetting reference structure for future comparisons.',
    status: 'Completed',
    isDemo: true,
    model: {
      architecture: 'ResNet-18',
      identifier: 'resnet18-naive-base',
    },
    dataset: {
      id: 'rotated-mnist',
      name: 'Rotated-MNIST',
      description: 'Domain-incremental digit sequence applying progressive rotation angles per task (placeholder only).',
      numClasses: 10,
      split: '85% train / 5% val / 10% test',
    },
    taskSequence: {
      ordering: 'sequential',
      tasks: [
        { id: 't-1', name: '0° Baseline' },
        { id: 't-2', name: '30° Rotation' },
        { id: 't-3', name: '60° Rotation' },
        { id: 't-4', name: '90° Rotation' },
      ],
    },
    method: 'naive-fine-tuning',
    memory: {
      budget: 512,
      unit: 'MB',
    },
    owner: 'Demo Workspace',
    createdAt: '2026-12-14T08:00:00Z',
    updatedAt: '2026-12-24T12:00:00Z',
    updatedLabel: '3d ago',
  },
  {
    id: 'EXP-105',
    name: 'Long-Horizon Replay Draft',
    description:
      'Draft configuration staging an eight-task curriculum to explore buffer scaling limits.',
    objective:
      'Prepare a structured long-horizon blueprint for upcoming execution modules.',
    status: 'Draft',
    isDemo: true,
    model: {
      architecture: 'ConvNeXt-Nano',
      identifier: 'convnext-nano-horizon',
    },
    dataset: {
      id: 'split-imagenet-r',
      name: 'Split-ImageNet-R',
      description: 'Rendition-shift classification suite designed for robustness under sequential distribution shifts (placeholder only).',
      numClasses: 200,
      split: '75% train / 10% val / 15% test',
    },
    taskSequence: {
      ordering: 'shuffled',
      tasks: [
        { id: 't-1', name: 'Stage 1 · Core Classes' },
        { id: 't-2', name: 'Stage 2 · Stylized Objects' },
        { id: 't-3', name: 'Stage 3 · Sketches' },
        { id: 't-4', name: 'Stage 4 · Origami' },
        { id: 't-5', name: 'Stage 5 · Sculptures' },
        { id: 't-6', name: 'Stage 6 · Graphics' },
        { id: 't-7', name: 'Stage 7 · Paintings' },
        { id: 't-8', name: 'Stage 8 · Mixed Renditions' },
      ],
    },
    method: 'experience-replay',
    memory: {
      budget: 4,
      unit: 'GB',
      replayBufferCapacity: 5000,
    },
    owner: 'Demo Workspace',
    createdAt: '2026-12-22T17:45:00Z',
    updatedAt: '2026-12-25T17:45:00Z',
    updatedLabel: '2d ago',
  },
  {
    id: 'EXP-106',
    name: 'EWC Fisher Stability Probe',
    description:
      'Illustrative failed configuration demonstrating error-state presentation and retry affordances.',
    objective:
      'Verify failure status visibility and metadata inspection without real compute jobs.',
    status: 'Failed',
    isDemo: true,
    model: {
      architecture: 'MLP-Mixer-S',
      identifier: 'mlp-mixer-fisher-probe',
      checkpoint: 'ckpt://demo/mixer-s-unverified',
    },
    dataset: {
      id: 'permuted-mnist',
      name: 'Permuted-MNIST',
      description: 'Task-incremental pixel-permutation curriculum for synthetic stability stress-testing (placeholder only).',
      numClasses: 10,
      split: '80% train / 10% val / 10% test',
    },
    taskSequence: {
      ordering: 'sequential',
      tasks: [
        { id: 't-1', name: 'Permutation Seed A' },
        { id: 't-2', name: 'Permutation Seed B' },
        { id: 't-3', name: 'Permutation Seed C' },
      ],
    },
    method: 'ewc',
    memory: {
      budget: 1,
      unit: 'GB',
    },
    owner: 'Demo Workspace',
    createdAt: '2026-12-10T10:10:00Z',
    updatedAt: '2026-12-20T09:00:00Z',
    updatedLabel: '7d ago',
  },
];
