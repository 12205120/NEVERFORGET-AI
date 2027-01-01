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
  createTaskSequence as apiCreateTaskSequence,
  deleteTaskSequence as apiDeleteTaskSequence,
  listTaskSequences as apiListTaskSequences,
  taskSequenceDraftToApiCreate,
  taskSequenceFromApi,
  updateTaskSequence as apiUpdateTaskSequence,
  type ApiTaskSequence,
} from '@/api';
import type { TaskSequenceDraftInput, TaskSequenceRecord } from '@/types';

interface DeleteResult {
  ok: boolean;
  reason?: string;
}

interface TaskSequencesContextValue {
  sequences: TaskSequenceRecord[];
  loading: boolean;
  error: string | null;
  isConnected: boolean;
  refreshSequences: () => Promise<void>;
  getSequenceById: (id: string) => TaskSequenceRecord | undefined;
  createSequence: (draft: TaskSequenceDraftInput) => Promise<TaskSequenceRecord>;
  updateSequence: (
    id: string,
    draft: TaskSequenceDraftInput,
  ) => Promise<TaskSequenceRecord>;
  duplicateSequence: (id: string) => Promise<TaskSequenceRecord | undefined>;
  deleteSequence: (id: string) => Promise<DeleteResult>;
  resetDemoData: () => void;
}

const TaskSequencesContext = createContext<TaskSequencesContextValue | null>(
  null,
);

/**
 * Backend-backed Task Sequences context (Phase 2.3).
 * Source of truth is FastAPI + PostgreSQL (/api/v1/task-sequences).
 */
export function TaskSequencesProvider({ children }: { children: ReactNode }) {
  const [apiSequences, setApiSequences] = useState<ApiTaskSequence[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const refreshSequences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiListTaskSequences({ limit: 100, offset: 0 });
      setApiSequences(response.items);
      setIsConnected(true);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.detail
          : 'Failed to load task sequences from the backend API.';
      setError(message);
      setIsConnected(false);
      setApiSequences([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSequences();
  }, [refreshSequences]);

  const sequences = useMemo(
    () => apiSequences.map(taskSequenceFromApi),
    [apiSequences],
  );

  const getSequenceById = useCallback(
    (id: string) => sequences.find((s) => s.id === id),
    [sequences],
  );

  const createSequence = useCallback(
    async (draft: TaskSequenceDraftInput): Promise<TaskSequenceRecord> => {
      const created = await apiCreateTaskSequence(
        taskSequenceDraftToApiCreate(draft),
      );
      setApiSequences((prev) => [created, ...prev]);
      setIsConnected(true);
      setError(null);
      return taskSequenceFromApi(created);
    },
    [],
  );

  const updateSequence = useCallback(
    async (
      id: string,
      draft: TaskSequenceDraftInput,
    ): Promise<TaskSequenceRecord> => {
      const updated = await apiUpdateTaskSequence(
        id,
        taskSequenceDraftToApiCreate(draft),
      );
      setApiSequences((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
      return taskSequenceFromApi(updated);
    },
    [],
  );

  const duplicateSequence = useCallback(
    async (id: string): Promise<TaskSequenceRecord | undefined> => {
      const source = sequences.find((s) => s.id === id);
      if (!source) return undefined;
      return createSequence({
        name: `${source.name} (Copy)`,
        description: source.description,
        objective: source.objective,
        scenario: source.scenario,
        difficulty: source.difficulty,
        dataset: source.dataset,
        tasks: source.tasks.map((t) => ({
          ...t,
          classes: [...t.classes],
          metadata: { ...t.metadata },
        })),
      });
    },
    [sequences, createSequence],
  );

  const deleteSequence = useCallback(
    async (id: string): Promise<DeleteResult> => {
      try {
        await apiDeleteTaskSequence(id);
        setApiSequences((prev) => prev.filter((item) => item.id !== id));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          reason:
            err instanceof ApiClientError
              ? err.detail
              : 'Unable to delete task sequence.',
        };
      }
    },
    [],
  );

  const resetDemoData = useCallback(() => {
    void refreshSequences();
  }, [refreshSequences]);

  const value = useMemo(
    () => ({
      sequences,
      loading,
      error,
      isConnected,
      refreshSequences,
      getSequenceById,
      createSequence,
      updateSequence,
      duplicateSequence,
      deleteSequence,
      resetDemoData,
    }),
    [
      sequences,
      loading,
      error,
      isConnected,
      refreshSequences,
      getSequenceById,
      createSequence,
      updateSequence,
      duplicateSequence,
      deleteSequence,
      resetDemoData,
    ],
  );

  return (
    <TaskSequencesContext.Provider value={value}>
      {children}
    </TaskSequencesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTaskSequences(): TaskSequencesContextValue {
  const ctx = useContext(TaskSequencesContext);
  if (!ctx) {
    throw new Error(
      'useTaskSequences must be used within a TaskSequencesProvider',
    );
  }
  return ctx;
}
