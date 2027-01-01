import { useState } from 'react';
import {
  Bell,
  Copy,
  Download,
  Info,
  MoreHorizontal,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { TOKEN_SWATCHES, TYPOGRAPHY_SCALE } from '@/design-system';
import { SectionHeader } from '@/components/layout';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  DropdownMenu,
  EmptyState,
  IconButton,
  Input,
  MetricCard,
  Modal,
  SearchInput,
  Skeleton,
  SkeletonCard,
  Switch,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
  type DataTableColumn,
} from '@/components/ui';
import { VisualizationContainer } from '@/components/visualization';
import { ChartContainer } from '@/components/charts';

interface DemoRow {
  token: string;
  component: string;
  state: string;
}

const TOKEN_DEMO_ROWS: DemoRow[] = [
  { token: '--nf-bg-base', component: 'Viewport / Canvas', state: 'Locked' },
  { token: '--nf-bg-surface', component: 'Cards / Panels / Tables', state: 'Locked' },
  { token: '--nf-accent-violet', component: 'Primary Brand & Series', state: 'Locked' },
  { token: '--nf-accent-cyan', component: 'Secondary Accent & Series', state: 'Locked' },
];

const DEMO_COLUMNS: DataTableColumn<DemoRow>[] = [
  {
    key: 'token',
    header: 'CSS Token',
    render: (r) => <code className="font-mono text-[12px] text-accent-cyan">{r.token}</code>,
  },
  { key: 'component', header: 'Surface Role', render: (r) => r.component },
  {
    key: 'state',
    header: 'Status',
    align: 'right',
    render: (r) => (
      <Badge variant="success" size="sm" dot>
        {r.state}
      </Badge>
    ),
  },
];

export function DesignSystemSection() {
  const [searchVal, setSearchVal] = useState('');
  const [demoTab, setDemoTab] = useState('controls');
  const [modalOpen, setModalOpen] = useState(false);
  const [switchEnabled, setSwitchEnabled] = useState(true);
  const { toast } = useToast();

  const copyToken = (token: string) => {
    navigator.clipboard?.writeText(`var(${token})`).catch(() => {});
    toast({
      variant: 'success',
      title: 'Token copied',
      description: `Copied var(${token}) to clipboard.`,
    });
  };

  return (
    <div className="space-y-8">
      {/* Identity & Palette */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="01 · Brand & Color Tokens"
          title="Locked Visual Palette"
          description="Centralized CSS custom properties powering every surface, border, text tier, and scientific accent."
        />
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <p className="text-[12.5px] text-text-secondary">
            Original geometric symbol: persistent orbital ring + neural bridge conduit.
          </p>
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {TOKEN_SWATCHES.map((swatch) => (
            <button
              key={swatch.token}
              type="button"
              onClick={() => copyToken(swatch.token)}
              className="group flex cursor-pointer items-center gap-3 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface p-3 text-left transition-colors hover:border-border-strong hover:bg-bg-elevated/60"
            >
              <span
                className="h-10 w-10 shrink-0 rounded-[var(--nf-radius-sm)] border border-border-strong/60"
                style={{ backgroundColor: swatch.hex }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12.5px] font-medium text-text-primary">
                    {swatch.name}
                  </span>
                  <Copy className="h-3 w-3 shrink-0 text-text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p className="font-mono text-[11px] text-text-muted">{swatch.hex}</p>
                <p className="truncate text-[10.5px] text-text-muted">{swatch.role}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Typography Scale */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="02 · Typography"
          title="Hierarchy & Tabular Numerals"
          description="Inter sans-serif paired with JetBrains Mono for identifiers, tokens, and axis ticks."
        />
        <Card padded={false} className="divide-y divide-border-muted overflow-hidden">
          {TYPOGRAPHY_SCALE.map((item) => (
            <div
              key={item.role}
              className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
              <div className="w-[180px] shrink-0">
                <p className="text-[12px] font-medium text-text-secondary">{item.role}</p>
                <p className="font-mono text-[10.5px] text-text-muted">{item.spec}</p>
              </div>
              <p
                className={
                  item.role === 'Wordmark'
                    ? 'flex-1 text-[15px] font-semibold tracking-[0.08em] text-text-primary'
                    : item.role === 'Page Title'
                      ? 'flex-1 text-[24px] font-semibold tracking-[-0.02em] text-text-primary'
                      : item.role === 'Section Heading'
                        ? 'flex-1 text-[15px] font-semibold tracking-[-0.01em] text-text-primary'
                        : item.role === 'Card Title'
                          ? 'flex-1 text-[13.5px] font-semibold text-text-primary'
                          : item.role === 'Metric Value'
                            ? 'tabular-nums flex-1 text-[26px] font-semibold text-text-primary'
                            : item.role === 'Metadata'
                              ? 'flex-1 text-[12px] text-text-muted'
                              : item.role === 'Small Label'
                                ? 'flex-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent-violet'
                                : 'flex-1 text-[13.5px] leading-[1.55] text-text-secondary'
                }
              >
                {item.sample}
              </p>
            </div>
          ))}
        </Card>
      </section>

      {/* Interactive Component Gallery */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="03 · Component Library"
          title="Reusable Foundation Components"
          description="Interactive showcase covering buttons, badges, inputs, overlays, feedback states, tables, and containers."
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Buttons & Icon Buttons */}
          <Card padded={false}>
            <CardHeader title="Buttons & Icon Buttons" description="Five variants, three sizes, loading and tooltip support." />
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Primary
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger" leftIcon={<Trash2 className="h-3.5 w-3.5" />}>
                  Danger
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border-muted pt-3.5">
                <Button variant="primary" size="sm">Small</Button>
                <Button variant="secondary" size="md">Medium</Button>
                <Button variant="outline" size="lg">Large</Button>
                <Button variant="secondary" isLoading>Loading</Button>
              </div>
              <div className="flex items-center gap-2 border-t border-border-muted pt-3.5">
                <Tooltip content="Primary action">
                  <IconButton label="Add item" variant="primary"><Plus className="h-4 w-4" /></IconButton>
                </Tooltip>
                <Tooltip content="Notifications">
                  <IconButton label="Notifications" variant="secondary"><Bell className="h-4 w-4" /></IconButton>
                </Tooltip>
                <Tooltip content="Download">
                  <IconButton label="Download" variant="outline"><Download className="h-4 w-4" /></IconButton>
                </Tooltip>
                <Tooltip content="Info">
                  <IconButton label="Info" variant="ghost"><Info className="h-4 w-4" /></IconButton>
                </Tooltip>
                <Tooltip content="Delete">
                  <IconButton label="Delete" variant="danger"><Trash2 className="h-4 w-4" /></IconButton>
                </Tooltip>
              </div>
            </CardContent>
          </Card>

          {/* Badges & Metric Card */}
          <Card padded={false}>
            <CardHeader title="Status Badges & Metric Card" description="Semantic indicators and tabular scientific readouts." />
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral" dot>Neutral</Badge>
                <Badge variant="violet" dot>Violet</Badge>
                <Badge variant="cyan" dot>Cyan</Badge>
                <Badge variant="success" dot>Success</Badge>
                <Badge variant="warning" dot>Warning</Badge>
                <Badge variant="error" dot>Error</Badge>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MetricCard
                  label="Retention Metric"
                  value="—"
                  unit="ACC"
                  accent="violet"
                  statusLabel="Standby"
                  statusVariant="violet"
                />
                <MetricCard
                  label="Registered Items"
                  value={0}
                  unit="count"
                  accent="cyan"
                  statusLabel="Ready"
                  statusVariant="cyan"
                />
              </div>
            </CardContent>
          </Card>

          {/* Inputs & Search */}
          <Card padded={false}>
            <CardHeader title="Inputs, Search & Switch" description="Crisp focus rings tuned to the locked violet accent." />
            <CardContent className="space-y-4">
              <SearchInput
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                onClear={() => setSearchVal('')}
                shortcut="⌘K"
                placeholder="Search foundation components…"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Experiment Label" placeholder="e.g. seq-baseline" helperText="Optional identifier" />
                <Input label="Validation State" defaultValue="invalid-token" error="Must match locked token prefix." />
              </div>
              <Textarea label="Research Notes" placeholder="Record protocol notes or hypotheses…" />
              <div className="border-t border-border-muted pt-3">
                <Switch
                  checked={switchEnabled}
                  onChange={setSwitchEnabled}
                  label="Reduced decorative chrome"
                  description="Prioritize scientific clarity over ornamental effects."
                />
              </div>
            </CardContent>
          </Card>

          {/* Tabs, Dropdown, Modal, Toasts */}
          <Card padded={false}>
            <CardHeader title="Tabs, Menus, Modal & Toasts" description="Accessible keyboard-friendly overlays and feedback." />
            <CardContent className="space-y-4">
              <Tabs
                activeId={demoTab}
                onChange={setDemoTab}
                items={[
                  { id: 'controls', label: 'Controls' },
                  { id: 'states', label: 'States', badge: 4 },
                  { id: 'tokens', label: 'Tokens' },
                ]}
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  variant="primary"
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  onClick={() => setModalOpen(true)}
                >
                  Open Modal
                </Button>
                <DropdownMenu
                  align="left"
                  trigger={
                    <Button variant="secondary" rightIcon={<MoreHorizontal className="h-3.5 w-3.5" />}>
                      Dropdown Menu
                    </Button>
                  }
                  items={[
                    { id: 'inspect', label: 'Inspect token spec', icon: <Info className="h-3.5 w-3.5" /> },
                    { id: 'copy', label: 'Copy CSS variable', shortcut: '⌘C', icon: <Copy className="h-3.5 w-3.5" /> },
                    { id: 'clear', label: 'Reset preview', danger: true, icon: <Trash2 className="h-3.5 w-3.5" /> },
                  ]}
                />
              </div>
              <div className="space-y-2 border-t border-border-muted pt-3.5">
                <p className="text-[11.5px] font-medium text-text-muted">Trigger Toast Notifications</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toast({
                        variant: 'info',
                        title: 'System notice',
                        description: 'Foundation tokens are loaded.',
                      })
                    }
                  >
                    Info
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toast({
                        variant: 'success',
                        title: 'State verified',
                        description: 'Accessibility contrast checks passed.',
                      })
                    }
                  >
                    Success
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toast({
                        variant: 'warning',
                        title: 'Module boundary',
                        description: 'Execution features await Module 2.',
                      })
                    }
                  >
                    Warning
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toast({
                        variant: 'error',
                        title: 'Example error',
                        description: 'Surface contrast remains clear on dark UI.',
                      })
                    }
                  >
                    Error
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skeletons & Empty States */}
          <Card padded={false}>
            <CardHeader title="Skeleton Loaders" description="Subtle dark-surface shimmer states." />
            <CardContent className="space-y-3">
              <SkeletonCard />
              <div className="space-y-2 pt-1">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </CardContent>
          </Card>

          <Card padded={false}>
            <CardHeader title="Data Table Foundation" description="Tabular schema with sticky header rhythm and hover rows." />
            <CardContent className="p-0">
              <DataTable<DemoRow>
                columns={DEMO_COLUMNS}
                data={TOKEN_DEMO_ROWS}
                keyExtractor={(r) => r.token}
                className="rounded-none border-0 shadow-none"
              />
            </CardContent>
          </Card>
        </div>

        {/* Visualization & Chart Containers */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <VisualizationContainer
            title="Visualization Container Sample"
            subtitle="Reusable canvas with dot grid and viewport control frame."
            heightClass="min-h-[200px]"
            legend={[
              { label: 'Violet Highlight', colorToken: 'violet' },
              { label: 'Cyan Highlight', colorToken: 'cyan' },
            ]}
          >
            <EmptyState
              compact
              title="Ready for graph or topology layers"
              description="No mock neural structures are displayed in Module 1."
            />
          </VisualizationContainer>

          <ChartContainer
            title="Chart Container Sample"
            subtitle="Reusable scientific plot shell with locked series colors."
            heightClass="h-[180px]"
            series={[
              { name: 'Primary Series', role: 'primary' },
              { name: 'Secondary Series', role: 'secondary' },
            ]}
          />
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Modal Foundation"
        description="Accessible portal dialog with Escape-key dismissal, backdrop click, and disciplined surface contrast."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                toast({
                  variant: 'success',
                  title: 'Confirmed',
                  description: 'Modal dialog action executed cleanly.',
                });
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-[1.55] text-text-secondary">
          Dialogs sit on <code className="font-mono text-accent-cyan">--nf-bg-surface</code> with a{' '}
          <code className="font-mono text-accent-cyan">--nf-border-strong</code> hairline and restrained elevation shadow.
        </p>
      </Modal>
    </div>
  );
}
