import { DEMO_ANALYTICS_BY_EXPERIMENT, METRIC_DEFINITIONS } from '@/data/analyticsData';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import {
  computeAverageAccuracy,
  computeAverageForgetting,
  computeBackwardTransfer,
} from '@/lib/continualMetrics';
import type { ExperimentRecord, ResearchReportRecord } from '@/types';

/**
 * Generates an honest, provenance-tagged Markdown research report.
 * Zero extra dependencies.
 */
export function buildReportMarkdown(
  report: ResearchReportRecord,
  experiments: ExperimentRecord[],
): string {
  const selectedExperiments = experiments.filter((e) =>
    report.experimentIds.includes(e.id),
  );

  const lines: string[] = [
    `# ${report.title}`,
    '',
    `> **DATA PROVENANCE:** ${report.provenance === 'demo' ? 'DEMO DATA — Illustrative preview only. Do NOT cite as empirical or publication-ready results.' : 'REAL EXPERIMENT DATA'}`,
    '',
    '## Report Metadata',
    `- **Report ID:** \`${report.id}\``,
    `- **Author:** ${report.author || 'Unspecified'}`,
    `- **Created:** ${report.createdAt.slice(0, 10)}`,
    `- **Last Updated:** ${report.updatedAt.slice(0, 10)}`,
    `- **Research Question:** ${report.researchQuestion || 'Not specified'}`,
    `- **Description:** ${report.description || 'Not specified'}`,
    '',
  ];

  if (selectedExperiments.length > 0) {
    lines.push('## Selected Experiment Configurations', '');
    selectedExperiments.forEach((exp) => {
      const ds = DEMO_ANALYTICS_BY_EXPERIMENT[exp.id];
      const lastIdx = ds ? ds.matrix.length - 1 : -1;
      const avgAcc = ds ? computeAverageAccuracy(ds.matrix, lastIdx) : null;
      const avgForg = ds ? computeAverageForgetting(ds.matrix, lastIdx) : null;
      const bwt = ds ? computeBackwardTransfer(ds.matrix, lastIdx) : null;

      lines.push(`### ${exp.id} · ${exp.name}`);
      lines.push(`- **Status:** ${exp.status} (${exp.isDemo ? 'DEMO DATA' : 'Local Draft'})`);
      if (report.includeModels) {
        lines.push(`- **Model:** ${exp.model.architecture} (\`${exp.model.identifier}\`)`);
      }
      if (report.includeMethods) {
        lines.push(`- **Method:** ${LEARNING_METHOD_MAP[exp.method].name}`);
      }
      if (report.includeSequences) {
        lines.push(
          `- **Task Sequence:** ${exp.dataset.name} (${exp.taskSequence.tasks.length} tasks, ${exp.taskSequence.ordering})`,
        );
      }
      lines.push(
        `- **Memory Budget (Configured):** ${exp.memory.budget} ${exp.memory.unit}`,
      );
      lines.push(
        `- **Illustrative Summary Metrics:** Avg Acc: ${avgAcc !== null ? `${avgAcc}%` : 'Unavailable'} | Avg Forgetting: ${avgForg !== null ? `${avgForg}%` : 'Unavailable'} | BWT: ${bwt !== null ? `${bwt}%` : 'Unavailable'}`,
      );
      lines.push('');
    });
  }

  lines.push('## Report Sections', '');
  report.sections
    .filter((s) => s.included)
    .forEach((section) => {
      lines.push(`### ${section.title}`);
      lines.push(section.content.trim() || '_No content recorded yet._');
      lines.push('');
    });

  lines.push('## Metric Definitions Reference', '');
  METRIC_DEFINITIONS.forEach((def) => {
    lines.push(`- **${def.name}** (\`${def.formulaPlain}\`): ${def.summary}`);
  });
  lines.push('');
  lines.push('---');
  lines.push(
    '_Exported from NEVERFORGET AI (Module 8). Illustrative drafts are NOT publication-ready without verified repeated-seed experiment results._',
  );

  return lines.join('\n');
}

export function downloadMarkdownReport(
  report: ResearchReportRecord,
  experiments: ExperimentRecord[],
): void {
  const md = buildReportMarkdown(report, experiments);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = report.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  link.href = url;
  link.download = `${report.id.toLowerCase()}-${slug || 'report'}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
