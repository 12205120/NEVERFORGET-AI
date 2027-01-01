import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { INITIAL_MEMORY_CONFIGS } from '@/data/memoryLabData';
import type {
  MemoryConfigurationDraft,
  MemoryConfigurationRecord,
} from '@/types';

interface MemoryLabContextValue {
  configs: MemoryConfigurationRecord[];
  compareIds: string[];
  getConfigById: (id: string) => MemoryConfigurationRecord | undefined;
  createConfig: (draft: MemoryConfigurationDraft) => MemoryConfigurationRecord;
  updateConfig: (
    id: string,
    draft: MemoryConfigurationDraft,
  ) => MemoryConfigurationRecord | undefined;
  duplicateConfig: (id: string) => MemoryConfigurationRecord | undefined;
  deleteConfig: (id: string) => { ok: boolean; reason?: string };
  toggleCompare: (id: string) => void;
  removeFromCompare: (id: string) => void;
  resetDemoData: () => void;
}

const MemoryLabContext = createContext<MemoryLabContextValue | null>(null);

export function MemoryLabProvider({ children }: { children: ReactNode }) {
  const [configs, setConfigs] = useState<MemoryConfigurationRecord[]>(
    INITIAL_MEMORY_CONFIGS,
  );
  const [compareIds, setCompareIds] = useState<string[]>([
    'MEM-101',
    'MEM-102',
  ]);

  const getConfigById = useCallback(
    (id: string) => configs.find((c) => c.id === id),
    [configs],
  );

  const createConfig = useCallback(
    (draft: MemoryConfigurationDraft): MemoryConfigurationRecord => {
      const nowIso = new Date().toISOString();
      const nextNum =
        configs.reduce((max, c) => {
          const parsed = Number.parseInt(c.id.replace(/\D/g, ''), 10);
          return Number.isFinite(parsed) && parsed > max ? parsed : max;
        }, 103) + 1;

      const created: MemoryConfigurationRecord = {
        ...draft,
        id: `MEM-${nextNum}`,
        name: draft.name.trim(),
        description: draft.description.trim(),
        proportions: { ...draft.proportions },
        isDemo: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setConfigs((prev) => [created, ...prev]);
      return created;
    },
    [configs],
  );

  const updateConfig = useCallback(
    (
      id: string,
      draft: MemoryConfigurationDraft,
    ): MemoryConfigurationRecord | undefined => {
      const existing = configs.find((c) => c.id === id);
      if (!existing) return undefined;
      const updated: MemoryConfigurationRecord = {
        ...existing,
        ...draft,
        name: draft.name.trim(),
        description: draft.description.trim(),
        proportions: { ...draft.proportions },
        updatedAt: new Date().toISOString(),
      };
      setConfigs((prev) => prev.map((c) => (c.id === id ? updated : c)));
      return updated;
    },
    [configs],
  );

  const duplicateConfig = useCallback(
    (id: string): MemoryConfigurationRecord | undefined => {
      const source = configs.find((c) => c.id === id);
      if (!source) return undefined;
      const nowIso = new Date().toISOString();
      const nextNum =
        configs.reduce((max, c) => {
          const parsed = Number.parseInt(c.id.replace(/\D/g, ''), 10);
          return Number.isFinite(parsed) && parsed > max ? parsed : max;
        }, 103) + 1;

      const copy: MemoryConfigurationRecord = {
        ...source,
        id: `MEM-${nextNum}`,
        name: `${source.name} (Copy)`,
        proportions: { ...source.proportions },
        isDemo: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setConfigs((prev) => [copy, ...prev]);
      return copy;
    },
    [configs],
  );

  const deleteConfig = useCallback(
    (id: string) => {
      const exists = configs.some((c) => c.id === id);
      if (!exists) return { ok: false, reason: 'Configuration not found.' };
      setConfigs((prev) => prev.filter((c) => c.id !== id));
      setCompareIds((prev) => prev.filter((cid) => cid !== id));
      return { ok: true };
    },
    [configs],
  );

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((cid) => cid !== id)
        : prev.length >= 4
          ? [...prev.slice(1), id]
          : [...prev, id],
    );
  }, []);

  const removeFromCompare = useCallback((id: string) => {
    setCompareIds((prev) => prev.filter((cid) => cid !== id));
  }, []);

  const resetDemoData = useCallback(() => {
    setConfigs(INITIAL_MEMORY_CONFIGS);
    setCompareIds(['MEM-101', 'MEM-102']);
  }, []);

  const value = useMemo(
    () => ({
      configs,
      compareIds,
      getConfigById,
      createConfig,
      updateConfig,
      duplicateConfig,
      deleteConfig,
      toggleCompare,
      removeFromCompare,
      resetDemoData,
    }),
    [
      configs,
      compareIds,
      getConfigById,
      createConfig,
      updateConfig,
      duplicateConfig,
      deleteConfig,
      toggleCompare,
      removeFromCompare,
      resetDemoData,
    ],
  );

  return (
    <MemoryLabContext.Provider value={value}>
      {children}
    </MemoryLabContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMemoryLab(): MemoryLabContextValue {
  const ctx = useContext(MemoryLabContext);
  if (!ctx) {
    throw new Error('useMemoryLab must be used within a MemoryLabProvider');
  }
  return ctx;
}
