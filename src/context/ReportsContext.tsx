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
  createResearchRecord as apiCreateResearchRecord,
  deleteResearchRecord as apiDeleteResearchRecord,
  listResearchRecords as apiListResearchRecords,
  reportDraftToApiCreate,
  researchRecordFromApiToReport,
  updateResearchRecord as apiUpdateResearchRecord,
  type ApiResearchRecord,
} from '@/api';
import type { ResearchReportDraft, ResearchReportRecord } from '@/types';

interface ReportsContextValue {
  reports: ResearchReportRecord[];
  apiRecords: ApiResearchRecord[];
  loading: boolean;
  error: string | null;
  isConnected: boolean;
  refreshReports: () => Promise<void>;
  getReportById: (id: string) => ResearchReportRecord | undefined;
  createReport: (draft: ResearchReportDraft) => Promise<ResearchReportRecord>;
  updateReport: (
    id: string,
    draft: ResearchReportDraft,
  ) => Promise<ResearchReportRecord>;
  duplicateReport: (id: string) => Promise<ResearchReportRecord | undefined>;
  deleteReport: (id: string) => Promise<void>;
  resetDemoData: () => void;
}

const ReportsContext = createContext<ReportsContextValue | null>(null);

/**
 * Backend-backed Research Reports / Records context (Phase 2.3).
 * Source of truth is FastAPI + PostgreSQL (/api/v1/research-records).
 */
export function ReportsProvider({ children }: { children: ReactNode }) {
  const [apiRecords, setApiRecords] = useState<ApiResearchRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const refreshReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiListResearchRecords({ limit: 100, offset: 0 });
      setApiRecords(response.items);
      setIsConnected(true);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.detail
          : 'Failed to load research records from the backend API.';
      setError(message);
      setIsConnected(false);
      setApiRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshReports();
  }, [refreshReports]);

  const reports = useMemo(
    () => apiRecords.map(researchRecordFromApiToReport),
    [apiRecords],
  );

  const getReportById = useCallback(
    (id: string) => reports.find((r) => r.id === id),
    [reports],
  );

  const createReport = useCallback(
    async (draft: ResearchReportDraft): Promise<ResearchReportRecord> => {
      const created = await apiCreateResearchRecord(
        reportDraftToApiCreate(draft),
      );
      setApiRecords((prev) => [created, ...prev]);
      setIsConnected(true);
      setError(null);
      return researchRecordFromApiToReport(created);
    },
    [],
  );

  const updateReport = useCallback(
    async (
      id: string,
      draft: ResearchReportDraft,
    ): Promise<ResearchReportRecord> => {
      const payload = reportDraftToApiCreate(draft);
      const updated = await apiUpdateResearchRecord(id, payload);
      setApiRecords((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
      return researchRecordFromApiToReport(updated);
    },
    [],
  );

  const duplicateReport = useCallback(
    async (id: string): Promise<ResearchReportRecord | undefined> => {
      const source = reports.find((r) => r.id === id);
      if (!source) return undefined;
      return createReport({
        title: `${source.title} (Copy)`,
        researchQuestion: source.researchQuestion,
        description: source.description,
        author: source.author,
        provenance: source.provenance,
        experimentIds: [...source.experimentIds],
        includeModels: source.includeModels,
        includeMethods: source.includeMethods,
        includeSequences: source.includeSequences,
        sections: source.sections.map((s) => ({ ...s })),
      });
    },
    [reports, createReport],
  );

  const deleteReport = useCallback(async (id: string): Promise<void> => {
    await apiDeleteResearchRecord(id);
    setApiRecords((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const resetDemoData = useCallback(() => {
    void refreshReports();
  }, [refreshReports]);

  const value = useMemo(
    () => ({
      reports,
      apiRecords,
      loading,
      error,
      isConnected,
      refreshReports,
      getReportById,
      createReport,
      updateReport,
      duplicateReport,
      deleteReport,
      resetDemoData,
    }),
    [
      reports,
      apiRecords,
      loading,
      error,
      isConnected,
      refreshReports,
      getReportById,
      createReport,
      updateReport,
      duplicateReport,
      deleteReport,
      resetDemoData,
    ],
  );

  return (
    <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReports(): ReportsContextValue {
  const ctx = useContext(ReportsContext);
  if (!ctx) {
    throw new Error('useReports must be used within a ReportsProvider');
  }
  return ctx;
}
