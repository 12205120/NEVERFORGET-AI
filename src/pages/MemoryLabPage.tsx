import { useMemo, useState } from 'react';
import {
  Activity,
  BrainCircuit,
  Check,
  Copy,
  Eye,
  GitCompare,
  HardDrive,
  Info,
  Lightbulb,
  Pencil,
  ShieldAlert,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  ILLUSTRATIVE_RETENTION_OVERVIEW,
  ILLUSTRATIVE_VULNERABILITY_ITEMS,
  MEMORY_DEMO_NOTICE,
  MEMORY_MECHANISM_MAP,
  MEMORY_MECHANISMS,
} from '@/data/memoryLabData';
import { useMemoryLab } from '@/context/MemoryLabContext';
import { PageContainer, PageHeader, SectionHeader } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  ConfirmationDialog,
  IconButton,
  Modal,
  Select,
  Tabs,
  useToast,
} from '@/components/ui';
import {
  AdaptiveAllocationWorkflow,
  AllocationPreview,
  KnowledgeVulnerabilityTable,
  MemoryCapacityVisualization,
  MemoryCompositionChart,
  MemoryConfigurationComparison,
  MemoryConfigurationForm,
  MemoryConfigurationSummary,
  MemoryEmptyState,
  MemoryMechanismCard,
  MemorySummaryCard,
  RetentionOverviewChart,
  VulnerabilityDetailPanel,
} from '@/components/memory';
import type {
  MemoryConfigurationDraft,
  MemoryConfigurationRecord,
} from '@/types';

type MemoryLabTab =
  | 'overview'
  | 'mechanisms'
  | 'configuration'
  | 'vulnerability'
  | 'adaptive'
  | 'compare';

function createBlankDraft(): MemoryConfigurationDraft {
  return {
    name: '',
    description: '',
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
    storedSamples: 1500,
    retentionPreference: 75,
  };
}

export function MemoryLabPage() {
  const {
    configs,
    compareIds,
    createConfig,
    updateConfig,
    duplicateConfig,
    deleteConfig,
    toggleCompare,
    removeFromCompare,
  } = useMemoryLab();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<MemoryLabTab>('overview');
  const [draft, setDraft] = useState<MemoryConfigurationDraft>(createBlankDraft);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [inspectTarget, setInspectTarget] =
    useState<MemoryConfigurationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<MemoryConfigurationRecord | null>(null);
  const [selectedVuln, setSelectedVuln] = useState(
    ILLUSTRATIVE_VULNERABILITY_ITEMS[0],
  );

  const primaryConfig = configs[0];

  const atRiskCount = useMemo(
    () =>
      ILLUSTRATIVE_VULNERABILITY_ITEMS.filter((v) => v.tier === 'High-Risk')
        .length,
    [],
  );

  const compareConfigs = useMemo(
    () => configs.filter((c) => compareIds.includes(c.id)),
    [configs, compareIds],
  );

  const unselectedConfigs = useMemo(
    () => configs.filter((c) => !compareIds.includes(c.id)),
    [configs, compareIds],
  );

  const handleSaveDraft = () => {
    if (editingId) {
      const updated = updateConfig(editingId, draft);
      if (updated) {
        toast({
          variant: 'success',
          title: 'Configuration updated',
          description: `Saved changes to ${updated.id} (${updated.name}).`,
        });
      }
      setEditingId(undefined);
      setDraft(createBlankDraft());
      return;
    }

    const created = createConfig(draft);
    toast({
      variant: 'success',
      title: 'Memory configuration saved',
      description: `${created.id} (${created.name}) saved in frontend state.`,
    });
    setDraft(createBlankDraft());
  };

  const handleEditConfig = (cfg: MemoryConfigurationRecord) => {
    setEditingId(cfg.id);
    setDraft({
      name: cfg.name,
      description: cfg.description,
      strategy: cfg.strategy,
      totalBudget: cfg.totalBudget,
      maxCapacity: cfg.maxCapacity,
      unit: cfg.unit,
      allocationPreference: cfg.allocationPreference,
      proportions: { ...cfg.proportions },
      replayBufferCapacity: cfg.replayBufferCapacity,
      storedSamples: cfg.storedSamples,
      importanceThreshold: cfg.importanceThreshold,
      retentionPreference: cfg.retentionPreference,
    });
    setActiveTab('configuration');
  };

  const handleDuplicate = (id: string) => {
    const copy = duplicateConfig(id);
    if (copy) {
      toast({
        variant: 'success',
        title: 'Configuration duplicated',
        description: `Created ${copy.id}: ${copy.name}.`,
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const res = deleteConfig(deleteTarget.id);
    if (res.ok) {
      toast({
        variant: 'success',
        title: 'Configuration deleted',
        description: `Removed ${deleteTarget.id} from frontend state.`,
      });
      if (editingId === deleteTarget.id) {
        setEditingId(undefined);
        setDraft(createBlankDraft());
      }
    }
    setDeleteTarget(null);
  };

  const overviewMax = primaryConfig?.maxCapacity ?? 4;
  const overviewBudget = primaryConfig?.totalBudget ?? 2;
  const overviewUnit = primaryConfig?.unit ?? 'GB';
  const overviewUtilPct = Math.round(
    (overviewBudget / Math.max(overviewMax, 1)) * 100,
  );

  return (
    <PageContainer>
      <PageHeader
        title="Memory Lab"
        breadcrumbs={[{ label: 'Intelligence', to: '/' }, { label: 'Memory Lab' }]}
        badge={
          <Badge variant="violet" dot>
            ILLUSTRATIVE
          </Badge>
        }
        description="Explore memory mechanisms, knowledge retention, and adaptive memory allocation strategies."
        actions={
          <Button
            variant="primary"
            leftIcon={<Sliders className="h-3.5 w-3.5" />}
            onClick={() => setActiveTab('configuration')}
          >
            Configure Memory
          </Button>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-accent-violet-border/60 bg-accent-violet-soft/55 px-4 py-2.5 text-[12px] text-text-secondary sm:items-center"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet sm:mt-0" aria-hidden="true" />
        <span>{MEMORY_DEMO_NOTICE}</span>
      </div>

      {/* Summary Cards */}
      <section aria-label="Memory Lab summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MemorySummaryCard
            label="Total Memory Capacity"
            value={`${overviewMax}`}
            unit={overviewUnit}
            description="Configured ceiling (demo)"
            accent="violet"
            statusLabel="ILLUSTRATIVE"
            statusVariant="violet"
            icon={<HardDrive className="h-3.5 w-3.5" />}
          />
          <MemorySummaryCard
            label="Memory Utilization"
            value={`${overviewUtilPct}`}
            unit="%"
            description={`${overviewBudget} ${overviewUnit} allocated`}
            accent="cyan"
            statusLabel="DEMO DATA"
            statusVariant="cyan"
            icon={<BrainCircuit className="h-3.5 w-3.5" />}
          />
          <MemorySummaryCard
            label="Retention Stability"
            value="78"
            unit="%"
            description="Illustrative stability index"
            accent="neutral"
            statusLabel="ILLUSTRATIVE"
            statusVariant="success"
            icon={<Activity className="h-3.5 w-3.5" />}
          />
          <MemorySummaryCard
            label="At-Risk Knowledge"
            value={atRiskCount}
            unit="groups"
            description="Hypothetical high-risk"
            accent="neutral"
            statusLabel="DEMO DATA"
            statusVariant="warning"
            icon={<ShieldAlert className="h-3.5 w-3.5" />}
          />
        </div>
      </section>

      {/* Workspace Tabs */}
      <Tabs
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as MemoryLabTab)}
        ariaLabel="Memory Lab workspace sections"
        items={[
          { id: 'overview', label: 'Overview', icon: <BrainCircuit className="h-3.5 w-3.5" /> },
          { id: 'mechanisms', label: 'Mechanisms', badge: MEMORY_MECHANISMS.length },
          { id: 'configuration', label: 'Configuration', badge: configs.length },
          { id: 'vulnerability', label: 'Vulnerability', badge: atRiskCount },
          { id: 'adaptive', label: 'Adaptive Allocation', icon: <Lightbulb className="h-3.5 w-3.5" /> },
          { id: 'compare', label: 'Compare', badge: compareConfigs.length },
        ]}
      />

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <MemoryCapacityVisualization
            totalBudget={overviewBudget}
            maxCapacity={overviewMax}
            unit={overviewUnit}
            proportions={
              primaryConfig?.proportions ?? createBlankDraft().proportions
            }
            strategyLabel={
              primaryConfig
                ? MEMORY_MECHANISM_MAP[primaryConfig.strategy].shortName
                : undefined
            }
          />

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-6">
              <MemoryCompositionChart
                proportions={
                  primaryConfig?.proportions ?? createBlankDraft().proportions
                }
              />
            </div>
            <div className="xl:col-span-6">
              <RetentionOverviewChart data={ILLUSTRATIVE_RETENTION_OVERVIEW} />
            </div>
          </div>

          <Card className="flex flex-col items-start justify-between gap-4 border-accent-violet-border/60 bg-accent-violet-soft/35 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-accent-violet" aria-hidden="true" />
                <h3 className="text-[14px] font-semibold text-text-primary">
                  Adaptive Memory Allocation Research Panel
                </h3>
                <Badge variant="violet" size="sm">
                  Hypothesis
                </Badge>
              </div>
              <p className="max-w-[68ch] text-[12.5px] text-text-secondary">
                Explore the conceptual 6-step allocation workflow and planned evaluation baselines without claiming verified improvements.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => setActiveTab('adaptive')}
            >
              Open Research Panel
            </Button>
          </Card>
        </div>
      )}

      {/* Tab 2: Memory Mechanisms */}
      {activeTab === 'mechanisms' && (
        <div className="space-y-4">
          <SectionHeader
            eyebrow="Conceptual Catalog"
            title="Continual-Learning Memory Mechanisms"
            description="Reference descriptions comparing representations, memory overhead, benefits, and trade-offs. None of these algorithms are executed in Module 6."
          />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {MEMORY_MECHANISMS.map((mech) => (
              <MemoryMechanismCard
                key={mech.id}
                mechanism={mech}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingId(undefined);
                      setDraft({
                        ...createBlankDraft(),
                        strategy: mech.id,
                        name: `${mech.shortName} Config`,
                      });
                      setActiveTab('configuration');
                    }}
                  >
                    Configure
                  </Button>
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Configuration & Saved Library */}
      {activeTab === 'configuration' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <MemoryConfigurationForm
                draft={draft}
                editingId={editingId}
                onChange={setDraft}
                onSave={handleSaveDraft}
                onReset={() => {
                  setEditingId(undefined);
                  setDraft(createBlankDraft());
                }}
              />
            </div>
            <div className="xl:col-span-5">
              <AllocationPreview draft={draft} />
            </div>
          </div>

          <section className="space-y-3.5">
            <SectionHeader
              eyebrow="Saved Configurations"
              title="Memory Configuration Library"
              description="Inspect, edit, duplicate, compare, or delete saved frontend configurations."
            />
            {configs.length === 0 ? (
              <MemoryEmptyState
                title="No memory configurations saved"
                description="Use the form above to define and save a continual-learning memory budget configuration."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {configs.map((cfg) => {
                  const mech = MEMORY_MECHANISM_MAP[cfg.strategy];
                  const isCompared = compareIds.includes(cfg.id);
                  return (
                    <Card
                      key={cfg.id}
                      variant="interactive"
                      className="flex h-full flex-col justify-between p-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10.5px] text-text-muted">
                            {cfg.id}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="violet" size="sm">
                              {mech.shortName}
                            </Badge>
                            <Badge
                              variant={cfg.isDemo ? 'neutral' : 'cyan'}
                              size="sm"
                            >
                              {cfg.isDemo ? 'DEMO' : 'Saved'}
                            </Badge>
                          </div>
                        </div>

                        <h4 className="mt-2.5 text-[14px] font-semibold text-text-primary">
                          {cfg.name}
                        </h4>
                        <p className="mt-1 line-clamp-2 text-[12px] leading-[1.45] text-text-secondary">
                          {cfg.description || 'No description recorded.'}
                        </p>

                        <p className="mt-3 border-t border-border-muted pt-2.5 font-mono text-[12px] tabular-nums text-text-primary">
                          {cfg.totalBudget} / {cfg.maxCapacity} {cfg.unit}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border-muted pt-3">
                        <Button
                          variant={isCompared ? 'primary' : 'outline'}
                          size="sm"
                          className="h-7 px-2 text-[11.5px]"
                          leftIcon={
                            isCompared ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <GitCompare className="h-3 w-3" />
                            )
                          }
                          onClick={() => toggleCompare(cfg.id)}
                        >
                          {isCompared ? 'Added' : 'Compare'}
                        </Button>

                        <div className="flex items-center gap-0.5">
                          <IconButton
                            label={`Inspect ${cfg.name}`}
                            variant="ghost"
                            size="sm"
                            onClick={() => setInspectTarget(cfg)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </IconButton>
                          <IconButton
                            label={`Edit ${cfg.name}`}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditConfig(cfg)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </IconButton>
                          <IconButton
                            label={`Duplicate ${cfg.name}`}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDuplicate(cfg.id)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </IconButton>
                          <IconButton
                            label={`Delete ${cfg.name}`}
                            variant="danger"
                            size="sm"
                            onClick={() => setDeleteTarget(cfg)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </IconButton>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 4: Knowledge Vulnerability */}
      {activeTab === 'vulnerability' && (
        <div className="space-y-4">
          <SectionHeader
            eyebrow="Hypothetical Diagnostics"
            title="Knowledge Vulnerability & Forgetting Risk"
            description="Vulnerability scores are hypothetical demo values until real experiment measurements are integrated."
          />
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <KnowledgeVulnerabilityTable
                items={ILLUSTRATIVE_VULNERABILITY_ITEMS}
                selectedId={selectedVuln.id}
                onSelect={setSelectedVuln}
              />
            </div>
            <div className="xl:col-span-5">
              <VulnerabilityDetailPanel item={selectedVuln} />
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Adaptive Memory Allocation */}
      {activeTab === 'adaptive' && <AdaptiveAllocationWorkflow />}

      {/* Tab 6: Compare Configurations */}
      {activeTab === 'compare' && (
        <div className="space-y-4">
          <SectionHeader
            eyebrow="Qualitative Comparison"
            title="Compare Memory Configurations"
            description="Compare strategy, total budget, allocation preferences, capacity limits, and strategy-specific settings side by side."
          />

          {unselectedConfigs.length > 0 && compareConfigs.length < 4 && (
            <div className="flex flex-wrap items-end gap-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-4">
              <div className="w-full max-w-[320px]">
                <Select
                  label="Add Saved Configuration (max 4)"
                  defaultValue=""
                  options={[
                    { value: '', label: 'Select configuration…', disabled: true },
                    ...unselectedConfigs.map((c) => ({
                      value: c.id,
                      label: `${c.name} (${c.totalBudget} ${c.unit})`,
                    })),
                  ]}
                  onChange={(e) => {
                    if (e.target.value) {
                      toggleCompare(e.target.value);
                      e.target.value = '';
                    }
                  }}
                />
              </div>
              <span className="pb-2 text-[12px] text-text-muted">
                {4 - compareConfigs.length} comparison slots remaining
              </span>
            </div>
          )}

          {compareConfigs.length >= 2 ? (
            <MemoryConfigurationComparison
              configs={compareConfigs}
              onRemove={removeFromCompare}
            />
          ) : (
            <MemoryEmptyState
              title="Select at least two configurations to compare"
              description="Choose configurations from the selector above or from the Configuration tab."
              actionLabel="Go to Configurations"
              onAction={() => setActiveTab('configuration')}
            />
          )}
        </div>
      )}

      {/* Inspect Configuration Modal */}
      <Modal
        open={Boolean(inspectTarget)}
        onClose={() => setInspectTarget(null)}
        title={inspectTarget ? `${inspectTarget.id} · ${inspectTarget.name}` : undefined}
        size="md"
        footer={
          inspectTarget && (
            <>
              <Button variant="ghost" onClick={() => setInspectTarget(null)}>
                Close
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  handleEditConfig(inspectTarget);
                  setInspectTarget(null);
                }}
              >
                Edit Configuration
              </Button>
            </>
          )
        }
      >
        {inspectTarget && (
          <MemoryConfigurationSummary config={inspectTarget} />
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Memory Configuration"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" (${deleteTarget.id}) from frontend state? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Configuration"
        danger
      />
    </PageContainer>
  );
}
