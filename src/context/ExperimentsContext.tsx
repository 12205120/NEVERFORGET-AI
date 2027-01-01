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
  ApiClientError,
  createExperiment as apiCreateExperiment,
  deleteExperiment as apiDeleteExperiment,
  experimentDraftToApiCreate,
  experimentFromApi,
  listExperiments as apiListExperiments,
  updateExperiment as apiUpdateExperiment,
  type ApiExperiment,
  type ApiExperimentUpdate,
} from '@/api';
import type { ExperimentDraftInput, ExperimentRecord } from '@/types';

interface ExperimentsContextValue {
  experiments: ExperimentRecord[];
  apiExperiments: ApiExperiment[];
  loading: boolean;
  error: string | null;
  isConnected: boolean;
  refreshExperiments: () => Promise<void>;
  createExperiment: (input: ExperimentDraftInput) => Promise<ExperimentRecord>;
  updateExperiment: (
    id: string,
    payload: ApiExperimentUpdate,
  ) => Promise<ExperimentRecord>;
  deleteExperiment: (id: string) => Promise<void>;
  getExperimentById: (id: string) => ExperimentRecord | undefined;
  resetDemoData: () => void;
}

const ExperimentsContext = createContext<ExperimentsContextValue | null>(null);

/**
 * Backend-backed Experiments context (Phase 2.3).
 * Source of truth is FastAPI + PostgreSQL (/api/v1/experiments).
 * Never silently falls back to fake demo records on API failure.
 */
export function ExperimentsProvider({ children }: { children: ReactNode }) {
  const [apiExperiments, setApiExperiments] = useState<ApiExperiment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const refreshExperiments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiListExperiments({ limit: 100, offset: 0 });
      setApiExperiments(response.items);
      setIsConnected(true);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.detail
          : 'Failed to load experiments from the backend API.';
      setError(message);
      setIsConnected(false);
      setApiExperiments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshExperiments();
  }, [refreshExperiments]);

  const experiments = useMemo(
    () => apiExperiments.map(experimentFromApi),
    [apiExperiments],
  );

  const createExperiment = useCallback(
    async (input: ExperimentDraftInput): Promise<ExperimentRecord> => {
      const created = await apiCreateExperiment(experimentDraftToApiCreate(input));
      setApiExperiments((prev) => [created, ...prev]);
      setIsConnected(true);
      setError(null);
      return experimentFromApi(created);
    },
    [],
  );

  const updateExperiment = useCallback(
    async (
      id: string,
      payload: ApiExperimentUpdate,
    ): Promise<ExperimentRecord> => {
      const updated = await apiUpdateExperiment(id, payload);
      setApiExperiments((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
      return experimentFromApi(updated);
    },
    [],
  );

  const deleteExperiment = useCallback(async (id: string): Promise<void> => {
    await apiDeleteExperiment(id);
    setApiExperiments((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const getExperimentById = useCallback(
    (id: string) => experiments.find((exp) => exp.id === id),
    [experiments],
  );

  // Persisted DB records are never wiped by "Reset Demo Data".
  const resetDemoData = useCallback(() => {
    void refreshExperiments();
  }, [refreshExperiments]);

  const value = useMemo(
    () => ({
      experiments,
      apiExperiments,
      loading,
      error,
      isConnected,
      refreshExperiments,
      createExperiment,
      updateExperiment,
      deleteExperiment,
      getExperimentById,
      resetDemoData,
    }),
    [
      experiments,
      apiExperiments,
      loading,
      error,
      isConnected,
      refreshExperiments,
      createExperiment,
      updateExperiment,
      deleteExperiment,
      getExperimentById,
      resetDemoData,
    ],
  );

  return (
    <ExperimentsContext.Provider value={value}>
      {children}
    </ExperimentsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useExperiments(): ExperimentsContextValue {
  const ctx = useContext(ExperimentsContext);
  if (!ctx) {
    throw new Error('useExperiments must be used within an ExperimentsProvider');
  }
  return ctx;
}
