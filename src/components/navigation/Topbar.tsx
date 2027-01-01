import {
  Bell,
  ChevronDown,
  ChevronRight,
  Compass,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { getNavItemByPath } from '@/lib/navigation';
import { Badge } from '@/components/ui/Badge';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/components/ui/Toast';

export interface TopbarProps {
  pathname: string;
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
}

export function Topbar({
  pathname,
  onOpenMobileMenu,
  onOpenSearch,
}: TopbarProps) {
  const current = getNavItemByPath(pathname);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { settings } = useSettings();
  const displayName = settings.general.displayName.trim() || 'Researcher';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'NR';

  return (
    <header
      className="sticky top-0 z-[var(--nf-z-sticky)] flex h-[var(--nf-topbar-height)] shrink-0 items-center justify-between gap-4 border-b border-border-subtle px-4 backdrop-blur-md sm:px-6 lg:px-8"
      style={{ backgroundColor: 'var(--nf-bg-topbar)' }}
    >
      {/* Left: Mobile trigger + contextual breadcrumb/title */}
      <div className="flex min-w-0 items-center gap-3">
        <IconButton
          label="Open navigation menu"
          variant="ghost"
          size="md"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
        >
          <Menu className="h-4.5 w-4.5" />
        </IconButton>

        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <span className="hidden items-center gap-1.5 text-text-muted sm:inline-flex">
            <span>{current.breadcrumb[0]}</span>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
          </span>
          <span className="truncate font-semibold tracking-[-0.01em] text-text-primary">
            {current.label}
          </span>
        </div>
      </div>

      {/* Right: Search trigger, notifications, profile */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className={cn(
            'flex h-8.5 cursor-pointer items-center gap-2.5 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas px-2.5 text-[12.5px] text-text-muted',
            'transition-colors duration-[var(--nf-duration-fast)] hover:border-border-strong hover:text-text-secondary',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
            'sm:w-[210px] md:w-[250px]',
          )}
          aria-label="Open workspace search"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden flex-1 truncate text-left sm:inline">
            Search workspace…
          </span>
          <kbd className="hidden rounded-[4px] border border-border-subtle bg-bg-elevated/80 px-1.5 py-[1px] font-mono text-[10px] text-text-muted sm:inline">
            ⌘K
          </kbd>
        </button>

        {/* Notifications control */}
        <DropdownMenu
          align="right"
          menuClassName="w-[300px]"
          header={
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-text-primary">
                Notifications
              </span>
              <Badge variant="violet" size="sm">
                Foundation
              </Badge>
            </div>
          }
          trigger={
            <button
              type="button"
              aria-label="Notifications"
              className="relative inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-[var(--nf-radius-sm)] border border-transparent text-text-secondary transition-colors hover:bg-bg-elevated/80 hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet"
            >
              <Bell className="h-[17px] w-[17px]" strokeWidth={1.75} />
              <span
                className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent-cyan"
                aria-hidden="true"
              />
            </button>
          }
          items={[
            {
              id: 'sys-foundation',
              label: 'Module 1 shell ready',
              description: 'Design tokens and reusable containers initialized.',
              icon: <ShieldCheck className="h-4 w-4 text-status-success" />,
              onSelect: () => navigate('/settings?tab=design-system'),
            },
            {
              id: 'sys-telemetry',
              label: 'No active experiment alerts',
              description: 'Monitoring activates in a future execution module.',
              icon: <Compass className="h-4 w-4 text-accent-cyan" />,
              onSelect: () =>
                toast({
                  variant: 'info',
                  title: 'Monitoring in standby',
                  description:
                    'Experiment telemetry and live alerts are intentionally deferred beyond Module 1.',
                }),
            },
          ]}
        />

        <span
          className="mx-0.5 hidden h-5 w-px bg-border-subtle sm:inline-block"
          aria-hidden="true"
        />

        {/* Researcher profile control */}
        <DropdownMenu
          align="right"
          menuClassName="w-[262px]"
          header={
            <div>
              <p className="text-[12.5px] font-semibold text-text-primary">
                {displayName}
              </p>
              <p className="font-mono text-[11px] text-text-muted">
                Local Workspace · Unauthenticated
              </p>
            </div>
          }
          trigger={
            <button
              type="button"
              aria-label="Researcher profile menu"
              className="inline-flex h-8.5 cursor-pointer items-center gap-2 rounded-[var(--nf-radius-sm)] border border-transparent px-1.5 text-left transition-colors hover:border-border-subtle hover:bg-bg-elevated/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet"
            >
              <span className="flex h-6.5 w-6.5 items-center justify-center rounded-full border border-accent-violet-border bg-accent-violet-soft font-mono text-[11px] font-semibold text-accent-violet">
                {initials}
              </span>
              <span className="hidden max-w-[120px] truncate text-[12.5px] font-medium text-text-primary md:inline">
                {displayName}
              </span>
              <ChevronDown
                className="hidden h-3.5 w-3.5 text-text-muted md:inline"
                aria-hidden="true"
              />
            </button>
          }
          items={[
            {
              id: 'profile-settings',
              label: 'Workspace Settings',
              icon: <Settings className="h-4 w-4" />,
              onSelect: () => navigate('/settings'),
            },
            {
              id: 'design-system',
              label: 'Design System Inspector',
              icon: <Compass className="h-4 w-4" />,
              onSelect: () => navigate('/settings?tab=design-system'),
            },
            {
              id: 'account-info',
              label: 'Identity & Access',
              description: 'Backend auth deferred',
              icon: <User className="h-4 w-4" />,
              onSelect: () =>
                toast({
                  variant: 'info',
                  title: 'Local research foundation',
                  description:
                    'Authentication and lab team roles will connect when backend services are introduced.',
                }),
            },
          ]}
        />
      </div>

      {/* Subtle accessible link for keyboard users skipping directly to overview */}
      <Link to="/" className="sr-only">
        NEVERFORGET AI Home
      </Link>
    </header>
  );
}
