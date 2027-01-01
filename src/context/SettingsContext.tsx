import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_PLATFORM_SETTINGS,
  SETTINGS_STORAGE_KEY,
} from '@/data/settingsData';
import type { PlatformSettings } from '@/types';

type SettingsSectionKey = keyof PlatformSettings;

interface SettingsContextValue {
  settings: PlatformSettings;
  lastSavedAt: string | null;
  updateSection: <K extends SettingsSectionKey>(
    section: K,
    patch: Partial<PlatformSettings[K]>,
  ) => void;
  resetSection: <K extends SettingsSectionKey>(section: K) => void;
  clearPersistedPreferences: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const LEGACY_KEYS = ['nf-pref-compact-density', 'nf-pref-tooltips'];

function mergeWithDefaults(raw: unknown): PlatformSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_PLATFORM_SETTINGS;
  const obj = raw as Partial<Record<SettingsSectionKey, Record<string, unknown>>>;
  return {
    general: { ...DEFAULT_PLATFORM_SETTINGS.general, ...(obj.general ?? {}) },
    appearance: {
      ...DEFAULT_PLATFORM_SETTINGS.appearance,
      ...(obj.appearance ?? {}),
    },
    research: { ...DEFAULT_PLATFORM_SETTINGS.research, ...(obj.research ?? {}) },
    experimentDefaults: {
      ...DEFAULT_PLATFORM_SETTINGS.experimentDefaults,
      ...(obj.experimentDefaults ?? {}),
    },
    models: { ...DEFAULT_PLATFORM_SETTINGS.models, ...(obj.models ?? {}) },
    memory: { ...DEFAULT_PLATFORM_SETTINGS.memory, ...(obj.memory ?? {}) },
  };
}

function loadInitialSettings(): PlatformSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      // Seed sidebar collapsed state from existing shell key if present
      const legacyCollapsed = window.localStorage.getItem('nf-sidebar-collapsed');
      const base = mergeWithDefaults(null);
      if (legacyCollapsed) {
        base.appearance.sidebarCollapsed = JSON.parse(legacyCollapsed) === true;
      }
      return base;
    }
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PlatformSettings>(loadInitialSettings);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Persist application preferences only (never research records)
  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      window.localStorage.setItem(
        'nf-sidebar-collapsed',
        JSON.stringify(settings.appearance.sidebarCollapsed),
      );
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }, [settings]);

  // Apply live visual appearance attributes cleanly to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.nfTheme = settings.appearance.theme;
    root.dataset.nfDensity = settings.appearance.density;
    root.dataset.nfReducedMotion = String(
      settings.appearance.reducedMotion || !settings.appearance.chartAnimations,
    );
  }, [
    settings.appearance.theme,
    settings.appearance.density,
    settings.appearance.reducedMotion,
    settings.appearance.chartAnimations,
  ]);

  const updateSection = useCallback(
    <K extends SettingsSectionKey>(section: K, patch: Partial<PlatformSettings[K]>) => {
      setSettings((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          ...patch,
        },
      }));
      setLastSavedAt(new Date().toISOString());
    },
    [],
  );

  const resetSection = useCallback(<K extends SettingsSectionKey>(section: K) => {
    setSettings((prev) => ({
      ...prev,
      [section]: { ...DEFAULT_PLATFORM_SETTINGS[section] },
    }));
    setLastSavedAt(new Date().toISOString());
  }, []);

  const clearPersistedPreferences = useCallback(() => {
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
      window.localStorage.removeItem('nf-sidebar-collapsed');
      LEGACY_KEYS.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Ignore storage restrictions
    }
    setSettings(DEFAULT_PLATFORM_SETTINGS);
    setLastSavedAt(null);
  }, []);

  const value = useMemo(
    () => ({
      settings,
      lastSavedAt,
      updateSection,
      resetSection,
      clearPersistedPreferences,
    }),
    [settings, lastSavedAt, updateSection, resetSection, clearPersistedPreferences],
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
}
