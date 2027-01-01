import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { NAV_SECTIONS } from '@/lib/navigation';
import { BRAND_INFO } from '@/design-system';
import { useSettings } from '@/context/SettingsContext';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { NavItem } from './NavItem';

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarContent({
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  isMobile = false,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}) {
  const { settings } = useSettings();
  const workspaceLabel = settings.general.workspaceName.trim() || 'Research Shell';

  return (
    <div className="flex h-full flex-col bg-bg-sidebar">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-[var(--nf-topbar-height)] shrink-0 items-center border-b border-border-subtle',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        <Link
          to="/"
          onClick={onCloseMobile}
          className="rounded-[var(--nf-radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet"
          aria-label="NEVERFORGET AI Home"
        >
          <BrandLogo collapsed={collapsed && !isMobile} />
        </Link>

        {isMobile && onCloseMobile && (
          <IconButton
            label="Close navigation menu"
            variant="ghost"
            size="sm"
            onClick={onCloseMobile}
          >
            <X className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      {/* Navigation sections */}
      <nav
        aria-label="Primary navigation"
        className={cn(
          'flex-1 overflow-y-auto py-4',
          collapsed && !isMobile ? 'space-y-4 px-2.5' : 'space-y-5 px-3',
        )}
      >
        {NAV_SECTIONS.map((section, idx) => (
          <div key={section.id}>
            {collapsed && !isMobile ? (
              idx > 0 && (
                <div
                  className="mx-auto mb-3 h-px w-6 bg-border-subtle"
                  aria-hidden="true"
                />
              )
            ) : (
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                {section.label}
              </p>
            )}
            <ul
              className={cn(
                'space-y-0.5',
                collapsed && !isMobile && 'flex flex-col items-center',
              )}
            >
              {section.items.map((item) => (
                <li
                  key={item.id}
                  className={cn(collapsed && !isMobile ? 'w-auto' : 'w-full')}
                >
                  <NavItem
                    item={item}
                    collapsed={collapsed && !isMobile}
                    onNavigate={isMobile ? onCloseMobile : undefined}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer: workspace status + collapse toggle */}
      <div
        className={cn(
          'shrink-0 border-t border-border-subtle',
          collapsed && !isMobile ? 'p-2.5' : 'p-3',
        )}
      >
        {!collapsed || isMobile ? (
          <div className="mb-2.5 flex items-center justify-between rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas/70 px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="nf-animate-beacon h-2 w-2 shrink-0 rounded-full bg-accent-cyan"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-text-primary">
                  {workspaceLabel}
                </p>
                <p className="truncate font-mono text-[10px] text-text-muted">
                  {BRAND_INFO.moduleVersion}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {!isMobile && (
          <div
            className={cn(
              'flex',
              collapsed ? 'justify-center' : 'justify-between',
            )}
          >
            {collapsed ? (
              <Tooltip content="Expand sidebar" side="right">
                <IconButton
                  label="Expand sidebar"
                  variant="ghost"
                  size="md"
                  onClick={onToggleCollapse}
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </IconButton>
              </Tooltip>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="flex h-8 w-full cursor-pointer items-center justify-between rounded-[var(--nf-radius-sm)] px-2.5 text-[12px] font-medium text-text-muted transition-colors hover:bg-bg-elevated/70 hover:text-text-primary"
              >
                <span>Collapse sidebar</span>
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      <aside
        style={{
          width: collapsed
            ? 'var(--nf-sidebar-collapsed-width)'
            : 'var(--nf-sidebar-width)',
        }}
        className="sticky top-0 z-[var(--nf-z-sidebar)] hidden h-screen shrink-0 border-r border-border-subtle transition-[width] duration-[var(--nf-duration-base)] ease-[var(--nf-ease-out)] lg:block"
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
        />
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[var(--nf-z-modal)] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="nf-animate-fade-in fixed inset-0 bg-bg-base/75 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[268px] border-r border-border-strong shadow-lg">
            <SidebarContent
              collapsed={false}
              onToggleCollapse={onToggleCollapse}
              onCloseMobile={onCloseMobile}
              isMobile
            />
          </aside>
        </div>
      )}
    </>
  );
}
