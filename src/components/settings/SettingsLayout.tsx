import type { ReactNode } from 'react';

export interface SettingsLayoutProps {
  navigation: ReactNode;
  children: ReactNode;
}

export function SettingsLayout({ navigation, children }: SettingsLayoutProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[248px_minmax(0,1fr)] lg:items-start">
      <aside aria-label="Settings sections" className="min-w-0 lg:sticky lg:top-[calc(var(--nf-topbar-height)+1.25rem)]">
        {navigation}
      </aside>
      <div className="min-w-0 space-y-5">{children}</div>
    </div>
  );
}
