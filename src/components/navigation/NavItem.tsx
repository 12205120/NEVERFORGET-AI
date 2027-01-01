import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import type { NavItemConfig } from '@/types';

export interface NavItemProps {
  item: NavItemConfig;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function NavItem({ item, collapsed = false, onNavigate }: NavItemProps) {
  const Icon = item.icon;

  const link = (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex h-9 items-center rounded-[var(--nf-radius-sm)] text-[13px] font-medium',
          'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
          'focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-accent-violet',
          collapsed ? 'w-10 justify-center px-0' : 'w-full gap-2.5 px-2.5',
          isActive
            ? 'bg-accent-violet-soft text-text-primary'
            : 'text-text-secondary hover:bg-bg-elevated/65 hover:text-text-primary',
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Refined left indicator bar for active state */}
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full transition-opacity duration-[var(--nf-duration-fast)]',
              isActive ? 'bg-accent-violet opacity-100' : 'opacity-0',
            )}
          />
          <Icon
            className={cn(
              'h-[17px] w-[17px] shrink-0 transition-colors duration-[var(--nf-duration-fast)]',
              isActive
                ? 'text-accent-violet'
                : 'text-text-muted group-hover:text-text-secondary',
            )}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {!collapsed && (
            <>
              <span className="truncate">{item.label}</span>
              {item.badge && (
                <span className="ml-auto rounded-[4px] border border-border-subtle bg-bg-surface px-1.5 py-[1px] font-mono text-[10px] text-text-muted">
                  {item.badge}
                </span>
              )}
            </>
          )}
        </>
      )}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip content={item.label} side="right">
        {link}
      </Tooltip>
    );
  }

  return link;
}
