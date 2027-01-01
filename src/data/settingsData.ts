import type {
  EvaluationMetricId,
  IntegrationItem,
  LandingRoute,
  PlatformSettings,
  SystemModuleEntry,
  ThemeId,
} from '@/types';

export const SETTINGS_STORAGE_KEY = 'nf-platform-settings-v1';
export const SETTINGS_SCHEMA_VERSION = '1.0.0';
export const PLATFORM_VERSION = '0.9.0';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  general: {
    workspaceName: 'NEVERFORGET AI Lab',
    workspaceDescription:
      'Local continual-learning research workspace for sequential task design, memory exploration, and protocol drafting.',
    displayName: 'Researcher',
    defaultLandingPage: '/',
    language: 'en-US',
    timezone: 'UTC',
    dateFormat: 'YYYY-MM-DD',
  },
  appearance: {
    theme: 'midnight-lab',
    density: 'comfortable',
    sidebarCollapsed: false,
    chartAnimations: true,
    reducedMotion: false,
    showCollapsedTooltips: true,
  },
  research: {
    defaultDomain: 'Computer Vision — Continual Classification',
    preferredEvaluationMetric: 'average-accuracy',
    defaultRandomSeed: 42,
    experimentRepetitions: 3,
    preferredBenchmarkCategory: 'Class-Incremental Learning',
    resultPrecision: 2,
    includeReproducibilityMetadata: true,
  },
  experimentDefaults: {
    defaultModelId: 'resnet-18',
    defaultSequenceId: 'SEQ-101',
    defaultMethod: 'experience-replay',
    defaultEvaluationMetric: 'average-accuracy',
    defaultMemoryConfigId: 'MEM-101',
    namingConvention: '{method}-{model}-{dataset}-{date}',
  },
  models: {
    preferredFamily: 'all',
    defaultModelId: 'resnet-18',
    showArchitectureSummary: true,
    showContinualSuitability: true,
    parameterFormat: 'short',
  },
  memory: {
    defaultStrategy: 'experience-replay',
    preferredUnit: 'GB',
    defaultBudget: 2,
    visualizationStyle: 'segmented',
    showVulnerabilityHints: true,
    liveAllocationPreview: true,
  },
};

export const THEME_OPTIONS: {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string, string];
  isDefault?: boolean;
}[] = [
  {
    id: 'midnight-lab',
    name: 'Midnight Research Lab',
    description: 'Locked deep midnight navy surfaces with violet primary and cyan secondary accents.',
    swatches: ['#090D18', '#151E31', '#9275FF', '#45D5D0'],
    isDefault: true,
  },
  {
    id: 'obsidian-slate',
    name: 'Obsidian Slate',
    description: 'Neutral low-saturation graphite-navy variant tuned for long reading sessions and print prep.',
    swatches: ['#0C0F14', '#171C26', '#9D86FF', '#4CD6D0'],
  },
];

export const LANDING_PAGE_OPTIONS: { value: LandingRoute; label: string }[] = [
  { value: '/', label: 'Overview Dashboard' },
  { value: '/experiments', label: 'Experiments Workspace' },
  { value: '/task-sequences', label: 'Task Sequences' },
  { value: '/models', label: 'Models Workspace' },
  { value: '/memory-lab', label: 'Memory Lab' },
  { value: '/knowledge-graph', label: 'Knowledge Graph' },
  { value: '/analytics', label: 'Research Analytics' },
  { value: '/reports', label: 'Research Reports' },
];

export const LANGUAGE_OPTIONS = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
];

export const TIMEZONE_OPTIONS = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST)' },
];

export const DATE_FORMAT_OPTIONS = [
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO 8601)' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
];

export const RESEARCH_DOMAIN_OPTIONS = [
  { value: 'Computer Vision — Continual Classification', label: 'Computer Vision — Continual Classification' },
  { value: 'Natural Language — Sequential Adaptation', label: 'Natural Language — Sequential Adaptation' },
  { value: 'Multimodal — Representation Stability', label: 'Multimodal — Representation Stability' },
  { value: 'Reinforcement & Streaming Learning', label: 'Reinforcement & Streaming Learning' },
];

export const BENCHMARK_CATEGORY_OPTIONS = [
  { value: 'Class-Incremental Learning', label: 'Class-Incremental Learning' },
  { value: 'Domain-Incremental Learning', label: 'Domain-Incremental Learning' },
  { value: 'Task-Incremental Learning', label: 'Task-Incremental Learning' },
  { value: 'Online Streaming Adaptation', label: 'Online Streaming Adaptation' },
];

export const EVALUATION_METRIC_OPTIONS: { value: EvaluationMetricId; label: string }[] = [
  { value: 'average-accuracy', label: 'Average Accuracy (A_T)' },
  { value: 'average-forgetting', label: 'Average Forgetting (F_T)' },
  { value: 'backward-transfer', label: 'Backward Transfer (BWT)' },
  { value: 'retention-ratio', label: 'Retention Ratio (RR_{T,i})' },
];

export const PLATFORM_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'pytorch',
    name: 'PyTorch',
    category: 'Training Framework',
    purpose:
      'Execute continual-learning training loops, EWC Fisher approximations, replay samplers, and checkpoint serialization.',
    status: 'planned',
    availability: 'Future research engine integration',
    requiredConfig: [
      'Python runtime (>= 3.10) with PyTorch installed on an execution host',
      'Local or remote job runner adapter translating ExperimentDraftInput payloads',
      'Checkpoint artifact directory path configured server-side',
    ],
    credentialNotice: 'No credentials required for local open-source PyTorch execution.',
    documentationHint: 'Will bind through a typed TrainingRunnerAdapter when the backend phase begins.',
  },
  {
    id: 'tensorflow',
    name: 'TensorFlow',
    category: 'Training Framework',
    purpose:
      'Optional alternative execution backend for Keras/TensorFlow continual-learning benchmarks and SavedModel exports.',
    status: 'planned',
    availability: 'Future research engine integration',
    requiredConfig: [
      'Python environment with TensorFlow runtime installed on the worker host',
      'Dataset loader adapters matching TaskSequenceRecord partitions',
    ],
    credentialNotice: 'No credentials required for local runtime integration.',
    documentationHint: 'Optional peer adapter to PyTorch; not active in the frontend-only workspace.',
  },
  {
    id: 'huggingface',
    name: 'Hugging Face',
    category: 'Model & Dataset Hub',
    purpose:
      'Discover pretrained backbones, model cards, and standardized benchmark datasets via server-proxied metadata lookups.',
    status: 'configuration-required',
    availability: 'Requires backend proxy & secure token vault',
    requiredConfig: [
      'Server-side HTTPS proxy endpoint (never call authenticated APIs directly from browser state)',
      'Scoped read-only access token stored exclusively in backend environment secrets',
      'Local cache directory and license acceptance controls',
    ],
    credentialNotice:
      'Access tokens MUST be stored on a secure backend. This frontend never accepts or stores API secrets.',
    documentationHint: 'Model catalog entries in Module 5 are static metadata only — no hub sync is active.',
  },
  {
    id: 'local-gpu',
    name: 'Local GPU Environment',
    category: 'Compute Infrastructure',
    purpose:
      'Report CUDA/MPS/ROCm device availability, VRAM telemetry, and real runtime memory usage into Memory Lab and Analytics.',
    status: 'not-connected',
    availability: 'No hardware probe or daemon running',
    requiredConfig: [
      'Local companion agent or Python backend able to query nvidia-smi / torch.cuda',
      'Authenticated localhost bridge with explicit CORS policy',
    ],
    credentialNotice: 'No cloud keys required; requires local bridge authorization.',
    documentationHint:
      'Browser sandboxes cannot inspect GPU hardware directly. No fake GPU detection is performed.',
  },
  {
    id: 'dataset-sources',
    name: 'Research Dataset Sources',
    category: 'Data Pipelines',
    purpose:
      'Download, checksum-verify, split, and stream canonical continual-learning benchmarks (e.g., Split MNIST, CIFAR-100).',
    status: 'not-connected',
    availability: 'Illustrative dataset definitions only',
    requiredConfig: [
      'Managed dataset root directory on backend storage',
      'Deterministic seed & split manifest verifier',
      'Dataset licensing / checksum validation pipeline',
    ],
    credentialNotice: 'Private datasets require backend-managed credentials; do not place secrets in the browser.',
    documentationHint: 'Task Sequence Builder stores declarative metadata only — no files are downloaded.',
  },
  {
    id: 'execution-backend',
    name: 'Experiment Execution Backend',
    category: 'Platform API & Storage',
    purpose:
      'Persist experiments, task sequences, memory configs, knowledge graphs, and multi-seed evaluation matrices in a database.',
    status: 'configuration-required',
    availability: 'Frontend-only mode (no server connected)',
    requiredConfig: [
      'REST/GraphQL API base URL configured via deployment environment variables',
      'Database persistence (e.g., PostgreSQL) with migrations and backups',
      'Authentication & role-based access control prior to multi-user use',
    ],
    credentialNotice: 'API tokens and database URLs belong exclusively in server environment configuration.',
    documentationHint:
      'Current architecture isolates domain records in React Context providers for clean API adapter substitution.',
  },
];

export const IMPLEMENTED_MODULES: SystemModuleEntry[] = [
  { module: 'Module 1', name: 'Platform Foundation & Design System', route: '/settings?tab=design-system', status: 'Implemented', scope: 'Tokens, shell, navigation, 20+ UI primitives' },
  { module: 'Module 2', name: 'Research Overview Dashboard', route: '/', status: 'Implemented', scope: 'KPIs, retention/forgetting charts, strategy panel' },
  { module: 'Module 3', name: 'Experiments Workspace', route: '/experiments', status: 'Implemented', scope: 'List, filters, 7-step wizard, detail views' },
  { module: 'Module 4', name: 'Task Sequence Builder', route: '/task-sequences', status: 'Implemented', scope: 'Sequential builder, timeline, validation engine' },
  { module: 'Module 5', name: 'Models Workspace', route: '/models', status: 'Implemented', scope: '9-model catalog, custom metadata, comparison' },
  { module: 'Module 6', name: 'Memory Lab', route: '/memory-lab', status: 'Implemented', scope: '5 mechanisms, budgets, vulnerability, adaptive hypothesis' },
  { module: 'Module 7', name: 'Knowledge Graph', route: '/knowledge-graph', status: 'Implemented', scope: 'React Flow graph, inspectors, clusters, CRUD' },
  { module: 'Module 8', name: 'Analytics & Research Reports', route: '/analytics', status: 'Implemented', scope: 'Provenance-tagged metrics, heatmap, 11-section reports' },
  { module: 'Module 9', name: 'Settings & Platform Integration', route: '/settings', status: 'Implemented', scope: 'Preferences, defaults, exports, integration readiness' },
];

export const SYSTEM_INFO_METADATA = {
  productName: 'NEVERFORGET AI',
  applicationVersion: PLATFORM_VERSION,
  frontendFramework: 'React 19.1 + Vite 6.3',
  languageRuntime: 'TypeScript 5.8 (strict mode)',
  stylingStack: 'Tailwind CSS v4 + CSS Custom Properties',
  visualizationStack: 'Recharts 3.11 + React Flow (@xyflow/react) 13.1',
  applicationMode: 'Frontend-only Research Prototype (No Backend)',
  storageSummary:
    'Application preferences persist in browser localStorage; research records live in in-memory React state only.',
  knownLimitations: [
    'No backend API, database persistence, authentication, or cloud synchronization.',
    'Research records (experiments, sequences, custom models, memory configs, graph edits, report drafts) reset on full browser reload.',
    'No real PyTorch/TensorFlow training, GPU hardware detection, dataset downloads, or model inference.',
    'Evaluation matrices and analytics figures are illustrative DEMO DATA, not empirical benchmark results.',
    'API secrets and external tokens cannot be securely stored in frontend state and are intentionally excluded.',
  ],
};
