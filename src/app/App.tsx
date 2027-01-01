import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { ExperimentsProvider } from '@/context/ExperimentsContext';
import { TaskSequencesProvider } from '@/context/TaskSequencesContext';
import { ModelsProvider } from '@/context/ModelsContext';
import { MemoryLabProvider } from '@/context/MemoryLabContext';
import { KnowledgeGraphProvider } from '@/context/KnowledgeGraphContext';
import { ReportsProvider } from '@/context/ReportsContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { AppShell } from './AppShell';
import { OverviewPage } from '@/pages/OverviewPage';
import { ExperimentsPage } from '@/pages/ExperimentsPage';
import { NewExperimentPage } from '@/pages/NewExperimentPage';
import { ExperimentDetailPage } from '@/pages/ExperimentDetailPage';
import { TaskSequencesPage } from '@/pages/TaskSequencesPage';
import { TaskSequenceBuilderPage } from '@/pages/TaskSequenceBuilderPage';
import { TaskSequenceDetailPage } from '@/pages/TaskSequenceDetailPage';
import { DatasetsPage } from '@/pages/DatasetsPage';
import { ModelsPage } from '@/pages/ModelsPage';
import { ModelDetailPage } from '@/pages/ModelDetailPage';
import { ModelComparisonPage } from '@/pages/ModelComparisonPage';
import { AddModelPage } from '@/pages/AddModelPage';
import { MemoryLabPage } from '@/pages/MemoryLabPage';
import { KnowledgeGraphPage } from '@/pages/KnowledgeGraphPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';

export function App() {
  return (
    <ToastProvider>
      <SettingsProvider>
        <ModelsProvider>
          <MemoryLabProvider>
            <KnowledgeGraphProvider>
              <ReportsProvider>
                <ExperimentsProvider>
                  <TaskSequencesProvider>
                    <BrowserRouter>
                      <Routes>
                        <Route element={<AppShell />}>
                          <Route index element={<OverviewPage />} />
                          <Route path="/experiments" element={<ExperimentsPage />} />
                          <Route path="/experiments/new" element={<NewExperimentPage />} />
                          <Route
                            path="/experiments/:experimentId"
                            element={<ExperimentDetailPage />}
                          />
                          <Route path="/task-sequences" element={<TaskSequencesPage />} />
                          <Route
                            path="/task-sequences/new"
                            element={<TaskSequenceBuilderPage />}
                          />
                          <Route
                            path="/task-sequences/:sequenceId"
                            element={<TaskSequenceDetailPage />}
                          />
                          <Route
                            path="/task-sequences/:sequenceId/edit"
                            element={<TaskSequenceBuilderPage />}
                          />
                          <Route path="/datasets" element={<DatasetsPage />} />
                          <Route path="/models" element={<ModelsPage />} />
                          <Route path="/models/new" element={<AddModelPage />} />
                          <Route path="/models/compare" element={<ModelComparisonPage />} />
                          <Route path="/models/:modelId" element={<ModelDetailPage />} />
                          <Route path="/models/:modelId/edit" element={<AddModelPage />} />
                          <Route path="/memory-lab" element={<MemoryLabPage />} />
                          <Route path="/knowledge-graph" element={<KnowledgeGraphPage />} />
                          <Route path="/analytics" element={<AnalyticsPage />} />
                          <Route path="/reports" element={<ReportsPage />} />
                          <Route path="/settings" element={<SettingsPage />} />
                          <Route path="*" element={<Navigate to="/" replace />} />
                        </Route>
                      </Routes>
                    </BrowserRouter>
                  </TaskSequencesProvider>
                </ExperimentsProvider>
              </ReportsProvider>
            </KnowledgeGraphProvider>
          </MemoryLabProvider>
        </ModelsProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
