import { AlertTriangle, Download, Printer } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader } from '@/components/ui';
import { DataProvenanceBadge } from '@/components/analytics';
import { DEMO_ANALYTICS_BY_EXPERIMENT, METRIC_DEFINITIONS } from '@/data/analyticsData';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import {
  computeAverageAccuracy,
  computeAverageForgetting,
  computeBackwardTransfer,
} from '@/lib/continualMetrics';
import type { ExperimentRecord, ResearchReportRecord } from '@/types';

export interface ResearchReportPreviewProps {
  report: ResearchReportRecord;
  experiments: ExperimentRecord[];
  onExportMarkdown: (report: ResearchReportRecord) => void;
  onClose?: () => void;
}

export function ResearchReportPreview({
  report,
  experiments,
  onExportMarkdown,
  onClose,
}: ResearchReportPreviewProps) {
  const selectedExperiments = experiments.filter((e) =>
    report.experimentIds.includes(e.id),
  );
  const includedSections = report.sections.filter((s) => s.included);

  return (
    <div className="space-y-4">
      {report.provenance === 'demo' && (
        <div className="flex items-start gap-3 rounded-[var(--nf-radius-md)] border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-[12.5px] leading-relaxed text-text-primary">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-status-warning"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold tracking-wide text-status-warning">
              ILLUSTRATIVE PREVIEW — DEMO DATA
            </p>
            <p className="mt-0.5 text-text-secondary">
              This report draft uses illustrative configurations and synthetic demo matrices.
              Do not treat it as publication-ready or cite any values as empirical results.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <DataProvenanceBadge provenance={report.provenance} size="md" />
          <Badge variant="neutral" size="sm">
            {report.id}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Printer className="h-3.5 w-3.5" />}
            onClick={() => window.print()}
          >
            Print
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => onExportMarkdown(report)}
          >
            Export Markdown
          </Button>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      <Card className="space-y-6 bg-bg-canvas p-5 sm:p-6">
        <header className="space-y-3 border-b border-border-subtle pb-5">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-accent-violet">
            NEVERFORGET AI · Research Report Draft
          </p>
          <h2 className="text-[22px] font-semibold tracking-tight text-text-primary">
            {report.title}
          </h2>
          {report.researchQuestion && (
            <p className="text-[13.5px] leading-relaxed text-text-secondary">
              <strong className="font-medium text-text-primary">Research Question:</strong>{' '}
              {report.researchQuestion}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 pt-1 text-[12px] sm:grid-cols-4">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
                Author
              </span>
              <span className="text-text-primary">{report.author || 'Unspecified'}</span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
                Created
              </span>
              <span className="font-mono tabular-nums text-text-primary">
                {report.createdAt.slice(0, 10)}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
                Updated
              </span>
              <span className="font-mono tabular-nums text-text-primary">
                {report.updatedAt.slice(0, 10)}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
                Included Sections
              </span>
              <span className="font-mono tabular-nums text-text-primary">
                {includedSections.length} / {report.sections.length}
              </span>
            </div>
          </div>
        </header>

        <section className="space-y-3">
          <h3 className="text-[14px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
            Selected Experiment Configurations ({selectedExperiments.length})
          </h3>
          {selectedExperiments.length === 0 ? (
            <p className="text-[12.5px] text-text-muted">
              No experiments are attached to this draft.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-subtle">
              <table className="w-full min-w-[620px] border-collapse text-left text-[12.5px]">
                <thead className="border-b border-border-subtle bg-bg-surface">
                  <tr>
                    <th className="px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                      Experiment
                    </th>
                    {report.includeModels && (
                      <th className="px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                        Model
                      </th>
                    )}
                    {report.includeMethods && (
                      <th className="px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                        Method
                      </th>
                    )}
                    {report.includeSequences && (
                      <th className="px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                        Sequence
                      </th>
                    )}
                    <th className="px-3 py-2 text-right font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                      Avg Acc (A_T)
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                      Forgetting (F_T)
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                      BWT
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-muted/70">
                  {selectedExperiments.map((exp) => {
                    const ds = DEMO_ANALYTICS_BY_EXPERIMENT[exp.id];
                    const lastIdx = ds ? ds.matrix.length - 1 : -1;
                    const avgAcc = ds ? computeAverageAccuracy(ds.matrix, lastIdx) : null;
                    const avgForg = ds ? computeAverageForgetting(ds.matrix, lastIdx) : null;
                    const bwt = ds ? computeBackwardTransfer(ds.matrix, lastIdx) : null;

                    return (
                      <tr key={exp.id}>
                        <td className="px-3 py-2.5">
                          <span className="font-mono text-[11.5px] text-accent-violet">
                            {exp.id}
                          </span>{' '}
                          <span className="font-medium text-text-primary">{exp.name}</span>
                        </td>
                        {report.includeModels && (
                          <td className="px-3 py-2.5 text-text-secondary">
                            {exp.model.architecture}
                          </td>
                        )}
                        {report.includeMethods && (
                          <td className="px-3 py-2.5 text-text-secondary">
                            {LEARNING_METHOD_MAP[exp.method].name}
                          </td>
                        )}
                        {report.includeSequences && (
                          <td className="px-3 py-2.5 text-text-secondary">
                            {exp.dataset.name} ({exp.taskSequence.tasks.length} tasks)
                          </td>
                        )}
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-primary">
                          {avgAcc !== null ? `${avgAcc}%` : 'Unavailable'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-primary">
                          {avgForg !== null ? `${avgForg}%` : 'Unavailable'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-primary">
                          {bwt !== null ? `${bwt}%` : 'Unavailable'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="space-y-4">
          {includedSections.map((section, idx) => (
            <div
              key={section.key}
              className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface/65 p-4"
            >
              <h4 className="text-[14px] font-semibold text-text-primary">
                <span className="mr-2 font-mono text-[11.5px] text-text-muted">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {section.title}
              </h4>
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-text-secondary">
                {section.content.trim() || 'No content recorded yet.'}
              </p>
            </div>
          ))}
        </section>

        <Card padded={false} variant="elevated">
          <CardHeader
            title="Metric Definitions Summary"
            description="Standardized continual-learning conventions used in this report draft."
          />
          <CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
            {METRIC_DEFINITIONS.map((def) => (
              <div
                key={def.id}
                className="rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas p-3"
              >
                <p className="text-[12.5px] font-semibold text-text-primary">
                  {def.name} ({def.symbol})
                </p>
                <p className="mt-1 font-mono text-[11.5px] text-accent-cyan">
                  {def.formulaLatex}
                </p>
                <p className="mt-1 text-[11.5px] text-text-muted">{def.summary}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </Card>
    </div>
  );
}
