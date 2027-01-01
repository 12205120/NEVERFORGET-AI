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
  createModelConfiguration as apiCreateModelConfig,
  customModelDraftToApiCreate,
  deleteModelConfiguration as apiDeleteModelConfig,
  listModelConfigurations as apiListModelConfigs,
  modelConfigFromApi,
  updateModelConfiguration as apiUpdateModelConfig,
  type ApiModelConfiguration,
} from '@/api';
import { BUILT_IN_MODELS } from '@/data/modelsData';
import type { CustomModelDraftInput, ModelRecord } from '@/types';

interface ModelsContextValue {
  models: ModelRecord[];
  persistedModels: ModelRecord[];
  loading: boolean;
  error: string | null;
  isConnected: boolean;
  compareIds: string[];
  refreshModels: () => Promise<void>;
  getModelById: (id: string) => ModelRecord | undefined;
  addCustomModel: (draft: CustomModelDraftInput) => Promise<{
    ok: boolean;
    model?: ModelRecord;
    error?: string;
  }>;
  updateCustomModel: (
    id: string,
    draft: Omit<CustomModelDraftInput, 'id'>,
  ) => Promise<{ ok: boolean; model?: ModelRecord; error?: string }>;
  deleteCustomModel: (id: string) => Promise<{ ok: boolean; reason?: string }>;
  toggleCompare: (id: string) => void;
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  resetDemoData: () => void;
}

const ModelsContext = createContext<ModelsContextValue | null>(null);

/**
 * Models context combining read-only reference catalog metadata (`BUILT_IN_MODELS`)
 * with backend-persisted custom model configurations (/api/v1/model-configurations).
 */
export function ModelsProvider({ children }: { children: ReactNode }) {
  const [apiConfigs, setApiConfigs] = useState<ApiModelConfiguration[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [compareIds, setCompareIds] = useState<string[]>([
    'resnet-18',
    'vit-base',
  ]);

  const refreshModels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiListModelConfigs({ limit: 100, offset: 0 });
      setApiConfigs(response.items);
      setIsConnected(true);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.detail
          : 'Failed to load model configurations from the backend API.';
      setError(message);
      setIsConnected(false);
      setApiConfigs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshModels();
  }, [refreshModels]);

  const persistedModels = useMemo(
    () => apiConfigs.map(modelConfigFromApi),
    [apiConfigs],
  );

  const models = useMemo(
    () => [...persistedModels, ...BUILT_IN_MODELS],
    [persistedModels],
  );

  const getModelById = useCallback(
    (id: string) =>
      models.find(
        (m) =>
          m.id.toLowerCase() === id.toLowerCase() ||
          m.name.toLowerCase() === id.toLowerCase(),
      ),
    [models],
  );

  const addCustomModel = useCallback(
    async (draft: CustomModelDraftInput) => {
      try {
        const created = await apiCreateModelConfig(
          customModelDraftToApiCreate(draft),
        );
        setApiConfigs((prev) => [created, ...prev]);
        setIsConnected(true);
        setError(null);
        return { ok: true, model: modelConfigFromApi(created) };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof ApiClientError
              ? err.detail
              : 'Unable to save model configuration to backend.',
        };
      }
    },
    [],
  );

  const updateCustomModel = useCallback(
    async (id: string, draft: Omit<CustomModelDraftInput, 'id'>) => {
      try {
        const updated = await apiUpdateModelConfig(id, {
          name: draft.name.trim(),
          architecture: draft.architectureType.trim() || null,
          model_metadata: {
            family: draft.family,
            modality: draft.modality,
            description: draft.description.trim(),
            parameterCountLabel: draft.parameterCountLabel.trim() || 'Unspecified',
            inputDimensions: draft.inputDimensions.trim() || 'Custom tensor / input',
            configurationNotes: draft.configurationNotes?.trim() || undefined,
          },
        });
        setApiConfigs((prev) =>
          prev.map((item) => (item.id === id ? updated : item)),
        );
        return { ok: true, model: modelConfigFromApi(updated) };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof ApiClientError
              ? err.detail
              : 'Unable to update model configuration.',
        };
      }
    },
    [],
  );

  const deleteCustomModel = useCallback(
    async (id: string) => {
      if (BUILT_IN_MODELS.some((m) => m.id === id)) {
        return {
          ok: false,
          reason: 'Built-in reference catalog entries cannot be deleted.',
        };
      }
      try {
        await apiDeleteModelConfig(id);
        setApiConfigs((prev) => prev.filter((item) => item.id !== id));
        setCompareIds((prev) => prev.filter((cid) => cid !== id));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          reason:
            err instanceof ApiClientError
              ? err.detail
              : 'Unable to delete model configuration.',
        };
      }
    },
    [],
  );

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 4
          ? [...prev.slice(1), id]
          : [...prev, id],
    );
  }, []);

  const removeFromCompare = useCallback((id: string) => {
    setCompareIds((prev) => prev.filter((item) => item !== id));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const resetDemoData = useCallback(() => {
    setCompareIds(['resnet-18', 'vit-base']);
    void refreshModels();
  }, [refreshModels]);

  const value = useMemo(
    () => ({
      models,
      persistedModels,
      loading,
      error,
      isConnected,
      compareIds,
      refreshModels,
      getModelById,
      addCustomModel,
      updateCustomModel,
      deleteCustomModel,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      resetDemoData,
    }),
    [
      models,
      persistedModels,
      loading,
      error,
      isConnected,
      compareIds,
      refreshModels,
      getModelById,
      addCustomModel,
      updateCustomModel,
      deleteCustomModel,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      resetDemoData,
    ],
  );

  return (
    <ModelsContext.Provider value={value}>{children}</ModelsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useModels(): ModelsContextValue {
  const ctx = useContext(ModelsContext);
  if (!ctx) {
    throw new Error('useModels must be used within a ModelsProvider');
  }
  return ctx;
}
