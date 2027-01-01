import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useKeyboardShortcut } from '@/hooks';
import { useSettings } from '@/context/SettingsContext';
import { Sidebar, Topbar, SearchModal } from '@/components/navigation';

export function AppShell() {
  const { pathname } = useLocation();
  const { settings, updateSection } = useSettings();
  const sidebarCollapsed = settings.appearance.sidebarCollapsed;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useKeyboardShortcut({ key: 'k', metaOrCtrl: true }, openSearch);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock body scroll while mobile drawer is visible
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen w-full bg-bg-base text-text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[var(--nf-z-tooltip)] focus:rounded-[var(--nf-radius-sm)] focus:bg-accent-violet focus:px-3 focus:py-2 focus:text-[12.5px] focus:font-semibold focus:text-text-inverse"
      >
        Skip to main content
      </a>

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() =>
          updateSection('appearance', { sidebarCollapsed: !sidebarCollapsed })
        }
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          pathname={pathname}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={openSearch}
        />

        <main id="main-content" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <SearchModal open={searchOpen} onClose={closeSearch} />
    </div>
  );
}
