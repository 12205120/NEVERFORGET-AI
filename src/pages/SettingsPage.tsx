import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Info, ShieldCheck } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  Input,
  Textarea,
  useToast,
} from '@/components/ui';
import {
  DataManagementPanel,
  IntegrationCard,
  PreferenceSelect,
  PreferenceToggle,
  ResetConfirmationDialog,
  SETTINGS_NAV_ITEMS,
  SettingsField,
  SettingsLayout,
  SettingsNavigation,
  SettingsSaveIndicator,
  SettingsSection,
  SystemInformationPanel,
} from '@/components/settings';
import { useExperiments } from '@/context/ExperimentsContext';
import { useKnowledgeGraph } from '@/context/KnowledgeGraphContext';
import { useMemoryLab } from '@/context/MemoryLabContext';
import { useModels } from '@/context/ModelsContext';
import { useReports } from '@/context/ReportsContext';
import { useSettings } from '@/context/SettingsContext';
import { useTaskSequences } from '@/context/TaskSequencesContext';
import { LEARNING_METHODS } from '@/data/experimentsData';
import { MEMORY_MECHANISMS } from '@/data/memoryLabData';
import {
  BENCHMARK_CATEGORY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  EVALUATION_METRIC_OPTIONS,
  LANDING_PAGE_OPTIONS,
  LANGUAGE_OPTIONS,
  PLATFORM_INTEGRATIONS,
  RESEARCH_DOMAIN_OPTIONS,
  THEME_OPTIONS,
  TIMEZONE_OPTIONS,
} from '@/data/settingsData';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/cn';
import {
  exportApplicationConfiguration,
  exportDemoDataSnapshot,
} from '@/lib/settingsExport';
import type {
  DensityMode,
  EvaluationMetricId,
  LandingRoute,
  LearningMethodId,
  MemoryBudgetUnit,
  MemoryStrategyId,
  ModelFamily,
  SettingsSectionId,
} from '@/types';
import { DesignSystemSection } from './DesignSystemSection';

const MODEL_FAMILY_OPTIONS: { value: ModelFamily | 'all'; label: string }[] = [
  { value: 'all', label: 'All Model Families' },
  { value: 'Convolutional Network', label: 'Convolutional Networks' },
  { value: 'Vision Transformer', label: 'Vision Transformers' },
  { value: 'Language Model', label: 'Language Models' },
  { value: 'Lightweight Model', label: 'Lightweight Models' },
];

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as SettingsSectionId | null;
  const activeTab: SettingsSectionId = SETTINGS_NAV_ITEMS.some((i) => i.id === rawTab)
    ? (rawTab as SettingsSectionId)
    : 'general';

  const { toast } = useToast();
  const osReducedMotion = useReducedMotion();
  const {
    settings,
    lastSavedAt,
    updateSection,
    resetSection,
    clearPersistedPreferences,
  } = useSettings();

  const { experiments, resetDemoData: resetExperiments } = useExperiments();
  const { sequences, resetDemoData: resetSequences } = useTaskSequences();
  const { models, resetDemoData: resetModels } = useModels();
  const { configs: memoryConfigs, resetDemoData: resetMemory } = useMemoryLab();
  const { nodes: graphNodes, edges: graphEdges, resetDemoData: resetGraph } =
    useKnowledgeGraph();
  const { reports, resetDemoData: resetReports } = useReports();

  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [confirmClearPrefs, setConfirmClearPrefs] = useState(false);

  const handleTabChange = (nextTab: SettingsSectionId) => {
    setSearchParams(nextTab === 'general' ? {} : { tab: nextTab });
  };

  // Validate live cross-module references safely for Experiment Defaults & Model Prefs
  const modelExists = models.some(
    (m) => m.id === settings.experimentDefaults.defaultModelId,
  );
  const sequenceExists = sequences.some(
    (s) => s.id === settings.experimentDefaults.defaultSequenceId,
  );
  const memoryExists =
    !settings.experimentDefaults.defaultMemoryConfigId ||
    memoryConfigs.some(
      (c) => c.id === settings.experimentDefaults.defaultMemoryConfigId,
    );
  const prefModelExists = models.some(
    (m) => m.id === settings.models.defaultModelId,
  );

  const modelOptions = useMemo(
    () => [
      ...(!modelExists
        ? [
            {
              value: settings.experimentDefaults.defaultModelId,
              label: `${settings.experimentDefaults.defaultModelId} (Missing reference)`,
            },
          ]
        : []),
      ...models.map((m) => ({
        value: m.id,
        label: `${m.name} (${m.isCustom ? 'Custom' : m.family})`,
      })),
    ],
    [models, modelExists, settings.experimentDefaults.defaultModelId],
  );

  const prefModelOptions = useMemo(
    () => [
      ...(!prefModelExists
        ? [
            {
              value: settings.models.defaultModelId,
              label: `${settings.models.defaultModelId} (Missing reference)`,
            },
          ]
        : []),
      ...models.map((m) => ({
        value: m.id,
        label: `${m.name} (${m.isCustom ? 'Custom' : m.family})`,
      })),
    ],
    [models, prefModelExists, settings.models.defaultModelId],
  );

  const sequenceOptions = useMemo(
    () => [
      ...(!sequenceExists
        ? [
            {
              value: settings.experimentDefaults.defaultSequenceId,
              label: `${settings.experimentDefaults.defaultSequenceId} (Missing reference)`,
            },
          ]
        : []),
      ...sequences.map((s) => ({
        value: s.id,
        label: `${s.id} · ${s.name}`,
      })),
    ],
    [sequences, sequenceExists, settings.experimentDefaults.defaultSequenceId],
  );

  const memoryOptions = useMemo(
    () => [
      { value: '', label: 'None (manual selection)' },
      ...(!memoryExists && settings.experimentDefaults.defaultMemoryConfigId
        ? [
            {
              value: settings.experimentDefaults.defaultMemoryConfigId,
              label: `${settings.experimentDefaults.defaultMemoryConfigId} (Missing reference)`,
            },
          ]
        : []),
      ...memoryConfigs.map((c) => ({
        value: c.id,
        label: `${c.id} · ${c.name}`,
      })),
    ],
    [memoryConfigs, memoryExists, settings.experimentDefaults.defaultMemoryConfigId],
  );

  const handleExportConfig = () => {
    exportApplicationConfiguration(settings);
    toast({
      variant: 'success',
      title: 'Configuration exported',
      description: 'Downloaded application preferences JSON (no secrets included).',
    });
  };

  const handleExportDemoData = () => {
    exportDemoDataSnapshot({
      experiments,
      taskSequences: sequences,
      models,
      memoryConfigs,
      knowledgeGraph: { nodes: graphNodes, edges: graphEdges },
      reports,
    });
    toast({
      variant: 'success',
      title: 'Demo data snapshot exported',
      description: 'Downloaded illustrative workspace data JSON tagged DEMO DATA.',
    });
  };

  const handleConfirmResetDemo = () => {
    resetExperiments();
    resetSequences();
    resetModels();
    resetMemory();
    resetGraph();
    resetReports();
    setConfirmResetDemo(false);
    toast({
      variant: 'warning',
      title: 'Demo workspaces reset',
      description:
        'In-memory Memory Lab and Knowledge Graph demos were reset. Persisted backend records and saved preferences were NOT deleted.',
    });
  };

  const handleConfirmClearPrefs = () => {
    clearPersistedPreferences();
    setConfirmClearPrefs(false);
    toast({
      variant: 'warning',
      title: 'Persisted preferences cleared',
      description:
        'Local storage preference keys removed and defaults restored. Research records were untouched.',
    });
  };

  const workspaceNameError =
    settings.general.workspaceName.trim().length < 2
      ? 'Workspace name must be at least 2 characters.'
      : undefined;
  const displayNameError =
    settings.general.displayName.trim().length < 1
      ? 'Display name cannot be empty.'
      : undefined;
  const seedError =
    !Number.isInteger(settings.research.defaultRandomSeed) ||
    settings.research.defaultRandomSeed < 0
      ? 'Enter a non-negative integer seed.'
      : undefined;
  const repError =
    !Number.isInteger(settings.research.experimentRepetitions) ||
    settings.research.experimentRepetitions < 1 ||
    settings.research.experimentRepetitions > 50
      ? 'Repetitions must be an integer between 1 and 50.'
      : undefined;
  const budgetError =
    !Number.isFinite(settings.memory.defaultBudget) ||
    settings.memory.defaultBudget <= 0
      ? 'Default memory budget must be greater than 0.'
      : undefined;

  const customModelsCount = models.filter((m) => m.isCustom).length;

  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        breadcrumbs={[{ label: 'System', to: '/' }, { label: 'Settings' }]}
        badge={<SettingsSaveIndicator lastSavedAt={lastSavedAt} />}
        description="Configure local workspace preferences, experiment defaults, storage actions, and future platform integration boundaries."
      />

      <SettingsLayout
        navigation={
          <SettingsNavigation activeId={activeTab} onSelect={handleTabChange} />
        }
      >
        {activeTab === 'general' && (
          <SettingsSection
            title="General Workspace Settings"
            description="Local workspace identity and formatting preferences. No account authentication or cloud sync is configured."
            onResetDefaults={() => {
              resetSection('general');
              toast({ variant: 'info', title: 'General settings reset' });
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SettingsField
                label="Workspace Name"
                description="Displayed in the sidebar status footer."
                error={workspaceNameError}
              >
                <Input
                  value={settings.general.workspaceName}
                  onChange={(e) =>
                    updateSection('general', { workspaceName: e.target.value })
                  }
                />
              </SettingsField>

              <SettingsField
                label="Preferred Display Name"
                description="Local label shown in the top bar profile menu (not an authenticated user)."
                error={displayNameError}
              >
                <Input
                  value={settings.general.displayName}
                  onChange={(e) =>
                    updateSection('general', { displayName: e.target.value })
                  }
                />
              </SettingsField>
            </div>

            <SettingsField
              label="Workspace Description"
              description="Short note summarizing this local research environment."
            >
              <Textarea
                rows={2}
                value={settings.general.workspaceDescription}
                onChange={(e) =>
                  updateSection('general', {
                    workspaceDescription: e.target.value,
                  })
                }
              />
            </SettingsField>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <PreferenceSelect
                label="Default Landing Page"
                description="Preferred entry workspace saved for navigation."
                value={settings.general.defaultLandingPage}
                options={LANDING_PAGE_OPTIONS}
                onChange={(value) =>
                  updateSection('general', {
                    defaultLandingPage: value as LandingRoute,
                  })
                }
              />
              <PreferenceSelect
                label="Language Preference"
                description="Interface locale preference."
                value={settings.general.language}
                options={LANGUAGE_OPTIONS}
                onChange={(value) =>
                  updateSection('general', { language: value })
                }
              />
              <PreferenceSelect
                label="Timezone Preference"
                description="Preferred timezone label for reports and timestamps."
                value={settings.general.timezone}
                options={TIMEZONE_OPTIONS}
                onChange={(value) =>
                  updateSection('general', { timezone: value })
                }
              />
              <PreferenceSelect
                label="Date Format"
                description="Display format preference across logs and report headers."
                value={settings.general.dateFormat}
                options={DATE_FORMAT_OPTIONS}
                onChange={(value) =>
                  updateSection('general', {
                    dateFormat: value as 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY',
                  })
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas px-3.5 py-2.5 text-[12px] text-text-secondary">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
                Local workspace only — no sign-in, user account, or cloud identity is active.
              </span>
              <Link
                to={settings.general.defaultLandingPage}
                className="inline-flex items-center gap-1 font-medium text-accent-violet hover:text-accent-violet-hover"
              >
                Open landing page
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </SettingsSection>
        )}

        {activeTab === 'appearance' && (
          <SettingsSection
            title="Appearance & Motion"
            description="Theme, interface density, sidebar layout, and motion controls applied immediately across the application."
            onResetDefaults={() => {
              resetSection('appearance');
              toast({ variant: 'info', title: 'Appearance reset to Midnight Research Lab' });
            }}
          >
            <div className="space-y-2">
              <span className="block text-[12.5px] font-medium text-text-primary">
                Theme
              </span>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {THEME_OPTIONS.map((theme) => {
                  const selected = settings.appearance.theme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        updateSection('appearance', { theme: theme.id })
                      }
                      className={cn(
                        'cursor-pointer rounded-[var(--nf-radius-md)] border p-3.5 text-left transition-colors',
                        selected
                          ? 'border-accent-violet bg-accent-violet-soft/35'
                          : 'border-border-subtle bg-bg-canvas hover:border-border-strong',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-text-primary">
                          {theme.name}
                        </span>
                        {theme.isDefault && (
                          <Badge variant="violet" size="sm">
                            Default
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-text-secondary">
                        {theme.description}
                      </p>
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {theme.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-4 w-7 rounded-[3px] border border-white/15"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <PreferenceSelect
              label="Interface Density"
              description="Adjusts vertical padding inside tables and workspace containers immediately."
              value={settings.appearance.density}
              options={[
                { value: 'comfortable', label: 'Comfortable (default research spacing)' },
                { value: 'compact', label: 'Compact (denser table rows)' },
              ]}
              onChange={(value) =>
                updateSection('appearance', { density: value as DensityMode })
              }
            />

            <div className="space-y-2.5">
              <PreferenceToggle
                label="Collapse sidebar navigation"
                description="Synchronizes live with the persistent sidebar collapse button."
                checked={settings.appearance.sidebarCollapsed}
                onChange={(checked) =>
                  updateSection('appearance', { sidebarCollapsed: checked })
                }
              />
              <PreferenceToggle
                label="Chart animations"
                description="Disable to render Recharts graphs instantaneously without tween motion."
                checked={settings.appearance.chartAnimations}
                onChange={(checked) =>
                  updateSection('appearance', { chartAnimations: checked })
                }
              />
              <PreferenceToggle
                label="Reduced motion mode"
                description={`Overrides transitions across the app. OS prefers-reduced-motion: ${osReducedMotion ? 'Enabled' : 'Disabled'}.`}
                checked={settings.appearance.reducedMotion}
                onChange={(checked) =>
                  updateSection('appearance', { reducedMotion: checked })
                }
              />
              <PreferenceToggle
                label="Collapsed sidebar tooltips"
                description="Show floating labels when hovering icons in collapsed sidebar mode."
                checked={settings.appearance.showCollapsedTooltips}
                onChange={(checked) =>
                  updateSection('appearance', { showCollapsedTooltips: checked })
                }
              />
            </div>
          </SettingsSection>
        )}

        {activeTab === 'research' && (
          <SettingsSection
            title="Research Preferences"
            description="Default protocol conventions for continual-learning studies. Preferences do not execute experiments or guarantee statistical validity."
            badge={<Badge variant="cyan" size="sm">Protocol Defaults</Badge>}
            onResetDefaults={() => {
              resetSection('research');
              toast({ variant: 'info', title: 'Research preferences reset' });
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <PreferenceSelect
                label="Default Research Domain"
                value={settings.research.defaultDomain}
                options={RESEARCH_DOMAIN_OPTIONS}
                onChange={(value) =>
                  updateSection('research', { defaultDomain: value })
                }
              />
              <PreferenceSelect
                label="Preferred Evaluation Metric"
                value={settings.research.preferredEvaluationMetric}
                options={EVALUATION_METRIC_OPTIONS}
                onChange={(value) =>
                  updateSection('research', {
                    preferredEvaluationMetric: value as EvaluationMetricId,
                  })
                }
              />
              <SettingsField
                label="Default Random Seed"
                description="Baseline seed placeholder for reproducibility templates."
                error={seedError}
              >
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={
                    Number.isFinite(settings.research.defaultRandomSeed)
                      ? settings.research.defaultRandomSeed
                      : ''
                  }
                  onChange={(e) =>
                    updateSection('research', {
                      defaultRandomSeed:
                        e.target.value === ''
                          ? Number.NaN
                          : Number.parseInt(e.target.value, 10),
                    })
                  }
                />
              </SettingsField>
              <SettingsField
                label="Experiment Repetitions"
                description="Planned number of repeated runs per configuration (1–50)."
                error={repError}
              >
                <Input
                  type="number"
                  min={1}
                  max={50}
                  step={1}
                  value={
                    Number.isFinite(settings.research.experimentRepetitions)
                      ? settings.research.experimentRepetitions
                      : ''
                  }
                  onChange={(e) =>
                    updateSection('research', {
                      experimentRepetitions:
                        e.target.value === ''
                          ? Number.NaN
                          : Number.parseInt(e.target.value, 10),
                    })
                  }
                />
              </SettingsField>
              <PreferenceSelect
                label="Preferred Benchmark Category"
                value={settings.research.preferredBenchmarkCategory}
                options={BENCHMARK_CATEGORY_OPTIONS}
                onChange={(value) =>
                  updateSection('research', { preferredBenchmarkCategory: value })
                }
              />
              <PreferenceSelect
                label="Result Decimal Precision"
                value={String(settings.research.resultPrecision)}
                options={[
                  { value: '1', label: '1 decimal place (e.g., 86.4%)' },
                  { value: '2', label: '2 decimal places (e.g., 86.42%)' },
                  { value: '3', label: '3 decimal places (e.g., 86.420%)' },
                ]}
                onChange={(value) =>
                  updateSection('research', {
                    resultPrecision: Number(value) as 1 | 2 | 3,
                  })
                }
              />
            </div>

            <PreferenceToggle
              label="Include reproducibility metadata in drafts"
              description="Flags future reports and experiment templates to reserve seed, commit, and protocol fields."
              checked={settings.research.includeReproducibilityMetadata}
              onChange={(checked) =>
                updateSection('research', {
                  includeReproducibilityMetadata: checked,
                })
              }
            />

            <p className="flex items-start gap-2 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas px-3.5 py-2.5 text-[12px] text-text-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" aria-hidden="true" />
              <span>
                These fields prepare consistent metadata only. Statistical significance,
                confidence intervals, and repeatability require actual multi-seed execution.
              </span>
            </p>
          </SettingsSection>
        )}

        {activeTab === 'experiment-defaults' && (
          <SettingsSection
            title="Experiment Defaults"
            description="Pre-populate future runs created in the /experiments/new wizard. Changing defaults never modifies existing experiments."
            onResetDefaults={() => {
              resetSection('experimentDefaults');
              toast({ variant: 'info', title: 'Experiment defaults reset' });
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <PreferenceSelect
                label="Default Model"
                description="Populated from the live Models catalog."
                value={settings.experimentDefaults.defaultModelId}
                options={modelOptions}
                warning={
                  !modelExists
                    ? 'Referenced model was deleted or is missing. Wizard safely falls back to the first available model.'
                    : undefined
                }
                onChange={(value) =>
                  updateSection('experimentDefaults', { defaultModelId: value })
                }
              />
              <PreferenceSelect
                label="Default Task Sequence"
                description="Populated from the live Task Sequences library."
                value={settings.experimentDefaults.defaultSequenceId}
                options={sequenceOptions}
                warning={
                  !sequenceExists
                    ? 'Referenced sequence no longer exists. Select an active sequence.'
                    : undefined
                }
                onChange={(value) =>
                  updateSection('experimentDefaults', { defaultSequenceId: value })
                }
              />
              <PreferenceSelect
                label="Default Continual-Learning Method"
                value={settings.experimentDefaults.defaultMethod}
                options={LEARNING_METHODS.map((m) => ({
                  value: m.id,
                  label: m.name,
                }))}
                onChange={(value) =>
                  updateSection('experimentDefaults', {
                    defaultMethod: value as LearningMethodId,
                  })
                }
              />
              <PreferenceSelect
                label="Default Evaluation Metric"
                value={settings.experimentDefaults.defaultEvaluationMetric}
                options={EVALUATION_METRIC_OPTIONS}
                onChange={(value) =>
                  updateSection('experimentDefaults', {
                    defaultEvaluationMetric: value as EvaluationMetricId,
                  })
                }
              />
              <PreferenceSelect
                label="Default Memory Strategy Config"
                description="Optional preset from Memory Lab."
                value={settings.experimentDefaults.defaultMemoryConfigId}
                options={memoryOptions}
                warning={
                  !memoryExists
                    ? 'Referenced Memory Lab config was deleted. Wizard safely omits it until updated.'
                    : undefined
                }
                onChange={(value) =>
                  updateSection('experimentDefaults', {
                    defaultMemoryConfigId: value,
                  })
                }
              />
              <SettingsField
                label="Experiment Naming Convention"
                description="Template hint using tokens like {method}, {model}, {dataset}, {date}."
              >
                <Input
                  className="font-mono text-[12.5px]"
                  value={settings.experimentDefaults.namingConvention}
                  onChange={(e) =>
                    updateSection('experimentDefaults', {
                      namingConvention: e.target.value,
                    })
                  }
                />
              </SettingsField>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas px-3.5 py-2.5 text-[12px] text-text-secondary">
              <span>
                Existing experiments ({experiments.length}) remain completely untouched by default changes.
              </span>
              <Link
                to="/experiments/new"
                className="inline-flex items-center gap-1 font-medium text-accent-violet hover:text-accent-violet-hover"
              >
                Test in New Experiment Wizard
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </SettingsSection>
        )}

        {activeTab === 'models' && (
          <SettingsSection
            title="Model Preferences"
            description="Display preferences and default reference selection for the Models Workspace catalog. No model weights are installed or executed."
            onResetDefaults={() => {
              resetSection('models');
              toast({ variant: 'info', title: 'Model preferences reset' });
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <PreferenceSelect
                label="Preferred Model Family"
                value={settings.models.preferredFamily}
                options={MODEL_FAMILY_OPTIONS}
                onChange={(value) =>
                  updateSection('models', {
                    preferredFamily: value as ModelFamily | 'all',
                  })
                }
              />
              <PreferenceSelect
                label="Default Model Configuration"
                value={settings.models.defaultModelId}
                options={prefModelOptions}
                warning={
                  !prefModelExists
                    ? 'Selected custom model is no longer in the catalog.'
                    : undefined
                }
                onChange={(value) =>
                  updateSection('models', { defaultModelId: value })
                }
              />
              <PreferenceSelect
                label="Parameter Count Format"
                value={settings.models.parameterFormat}
                options={[
                  { value: 'short', label: 'Compact (e.g., ~11.7M)' },
                  { value: 'exact', label: 'Expanded (e.g., 11,700,000 approx.)' },
                ]}
                onChange={(value) =>
                  updateSection('models', {
                    parameterFormat: value as 'short' | 'exact',
                  })
                }
              />
            </div>

            <div className="space-y-2.5">
              <PreferenceToggle
                label="Show architecture overview panels"
                description="Display component breakdown summaries on model detail pages."
                checked={settings.models.showArchitectureSummary}
                onChange={(checked) =>
                  updateSection('models', { showArchitectureSummary: checked })
                }
              />
              <PreferenceToggle
                label="Show continual-learning suitability notes"
                description="Display reasoned qualitative notes alongside model specifications."
                checked={settings.models.showContinualSuitability}
                onChange={(checked) =>
                  updateSection('models', { showContinualSuitability: checked })
                }
              />
            </div>
          </SettingsSection>
        )}

        {activeTab === 'memory' && (
          <SettingsSection
            title="Memory Preferences"
            description="Frontend defaults for Memory Lab budgets and visualization displays. Does not execute adaptive memory allocation algorithms."
            onResetDefaults={() => {
              resetSection('memory');
              toast({ variant: 'info', title: 'Memory preferences reset' });
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <PreferenceSelect
                label="Default Memory Strategy"
                value={settings.memory.defaultStrategy}
                options={MEMORY_MECHANISMS.map((m) => ({
                  value: m.id,
                  label: m.name,
                }))}
                onChange={(value) =>
                  updateSection('memory', {
                    defaultStrategy: value as MemoryStrategyId,
                  })
                }
              />
              <PreferenceSelect
                label="Preferred Memory Unit"
                value={settings.memory.preferredUnit}
                options={[
                  { value: 'MB', label: 'Megabytes (MB)' },
                  { value: 'GB', label: 'Gigabytes (GB)' },
                ]}
                onChange={(value) =>
                  updateSection('memory', {
                    preferredUnit: value as MemoryBudgetUnit,
                  })
                }
              />
              <SettingsField
                label={`Default Memory Budget (${settings.memory.preferredUnit})`}
                description="Initial budget value suggested for new configurations."
                error={budgetError}
              >
                <Input
                  type="number"
                  min={1}
                  step={settings.memory.preferredUnit === 'GB' ? 0.5 : 64}
                  value={
                    Number.isFinite(settings.memory.defaultBudget)
                      ? settings.memory.defaultBudget
                      : ''
                  }
                  onChange={(e) =>
                    updateSection('memory', {
                      defaultBudget:
                        e.target.value === ''
                          ? Number.NaN
                          : Number.parseFloat(e.target.value),
                    })
                  }
                />
              </SettingsField>
              <PreferenceSelect
                label="Memory Visualization Style"
                value={settings.memory.visualizationStyle}
                options={[
                  { value: 'segmented', label: 'Segmented Bar (compact)' },
                  { value: 'detailed', label: 'Detailed Pool Breakdown' },
                ]}
                onChange={(value) =>
                  updateSection('memory', {
                    visualizationStyle: value as 'segmented' | 'detailed',
                  })
                }
              />
            </div>

            <div className="space-y-2.5">
              <PreferenceToggle
                label="Show knowledge vulnerability indicators"
                description="Display illustrative forgetting-risk tiers inside Memory Lab views."
                checked={settings.memory.showVulnerabilityHints}
                onChange={(checked) =>
                  updateSection('memory', { showVulnerabilityHints: checked })
                }
              />
              <PreferenceToggle
                label="Live allocation preview"
                description="Update allocation diagrams immediately as sliders or budgets change."
                checked={settings.memory.liveAllocationPreview}
                onChange={(checked) =>
                  updateSection('memory', { liveAllocationPreview: checked })
                }
              />
            </div>
          </SettingsSection>
        )}

        {activeTab === 'data-storage' && (
          <SettingsSection
            title="Data & Storage"
            description="Inspect current hybrid local storage mode, live record counts, JSON exports, and safe confirmation-guarded reset actions."
          >
            <DataManagementPanel
              settings={settings}
              counts={{
                experiments: experiments.length,
                taskSequences: sequences.length,
                models: models.length,
                customModels: customModelsCount,
                memoryConfigs: memoryConfigs.length,
                knowledgeNodes: graphNodes.length,
                knowledgeEdges: graphEdges.length,
                reports: reports.length,
              }}
              onExportConfig={handleExportConfig}
              onExportDemoData={handleExportDemoData}
              onRequestResetDemo={() => setConfirmResetDemo(true)}
              onRequestClearPreferences={() => setConfirmClearPrefs(true)}
            />
          </SettingsSection>
        )}

        {activeTab === 'integrations' && (
          <div className="space-y-4">
            <Card className="flex flex-col gap-2 border-status-warning-border/50 bg-status-warning-soft/15 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Platform Integrations (Readiness Blueprint)
                </h2>
                <Badge variant="warning" size="sm">
                  0 Connected · Frontend Mode
                </Badge>
              </div>
              <p className="text-[12.5px] leading-relaxed text-text-secondary">
                No external runtimes, hubs, GPUs, or backend APIs are connected.
                API keys and secrets are intentionally excluded from browser state —
                credential management belongs strictly in a secure server backend.
              </p>
            </Card>

            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
              {PLATFORM_INTEGRATIONS.map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'system' && (
          <SettingsSection
            title="System Information"
            description="Accurate runtime metadata, implemented module inventory, and honest platform limitations."
          >
            <SystemInformationPanel />
          </SettingsSection>
        )}

        {activeTab === 'design-system' && <DesignSystemSection />}
      </SettingsLayout>

      <ResetConfirmationDialog
        open={confirmResetDemo}
        onClose={() => setConfirmResetDemo(false)}
        onConfirm={handleConfirmResetDemo}
        title="Reset all demo research data?"
        description="Restores experiments, task sequences, custom models, memory configs, knowledge graph edits, and report drafts back to baseline demo defaults."
        warningText="Your locally persisted application preferences will NOT be removed. Unexported session edits will be lost."
        confirmLabel="Reset Demo Data"
      />

      <ResetConfirmationDialog
        open={confirmClearPrefs}
        onClose={() => setConfirmClearPrefs(false)}
        onConfirm={handleConfirmClearPrefs}
        title="Clear locally persisted preferences?"
        description="Removes saved preference keys from browser localStorage and restores default General, Appearance, Research, Experiment, Model, and Memory settings."
        warningText="Session research records (experiments, sequences, models, memory configs, reports) will NOT be deleted."
        confirmLabel="Clear Preferences"
      />

      {/* Quick shortcut footer for mobile users */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 print:hidden">
        <Button variant="secondary" size="sm" onClick={handleExportConfig}>
          Quick Export Config JSON
        </Button>
      </div>
    </PageContainer>
  );
}
