import { useMemo, useState } from 'react';
import { Eye, FileText, Save, X } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, Input, Switch, Textarea } from '@/components/ui';
import { createDefaultReportSections } from '@/data/analyticsData';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import type {
  ExperimentRecord,
  ReportSectionItem,
  ResearchReportDraft,
  ResearchReportRecord,
} from '@/types';
import { ReportSectionEditor } from './ReportSectionEditor';
import { ResearchReportPreview } from './ResearchReportPreview';

export interface ResearchReportBuilderProps {
  initialReport?: ResearchReportRecord | null;
  experiments: ExperimentRecord[];
  onSave: (draft: ResearchReportDraft, existingId?: string) => void;
  onCancel: () => void;
  onExportPreview: (report: ResearchReportRecord) => void;
}

export function ResearchReportBuilder({
  initialReport,
  experiments,
  onSave,
  onCancel,
  onExportPreview,
}: ResearchReportBuilderProps) {
  const [title, setTitle] = useState(initialReport?.title ?? '');
  const [researchQuestion, setResearchQuestion] = useState(
    initialReport?.researchQuestion ?? '',
  );
  const [description, setDescription] = useState(initialReport?.description ?? '');
  const [author, setAuthor] = useState(initialReport?.author ?? 'Research Workspace');
  const [experimentIds, setExperimentIds] = useState<string[]>(
    initialReport?.experimentIds ?? ['EXP-101', 'EXP-103'],
  );
  const [includeModels, setIncludeModels] = useState(
    initialReport?.includeModels ?? true,
  );
  const [includeMethods, setIncludeMethods] = useState(
    initialReport?.includeMethods ?? true,
  );
  const [includeSequences, setIncludeSequences] = useState(
    initialReport?.includeSequences ?? true,
  );
  const [sections, setSections] = useState<ReportSectionItem[]>(
    initialReport
      ? initialReport.sections.map((s) => ({ ...s }))
      : createDefaultReportSections(),
  );
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);

  const toggleExperiment = (id: string) => {
    setExperimentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const updateSection = (idx: number, updated: ReportSectionItem) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? updated : s)));
  };

  const previewRecord = useMemo<ResearchReportRecord>(
    () => ({
      id: initialReport?.id ?? 'DRAFT',
      title: title.trim() || 'Untitled Research Report Draft',
      researchQuestion,
      description,
      author,
      createdAt: initialReport?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      provenance: initialReport?.provenance ?? 'demo',
      experimentIds,
      includeModels,
      includeMethods,
      includeSequences,
      sections,
      isDemo: initialReport?.isDemo ?? false,
    }),
    [
      author,
      description,
      experimentIds,
      includeMethods,
      includeModels,
      includeSequences,
      initialReport,
      researchQuestion,
      sections,
      title,
    ],
  );

  const handleSave = () => {
    if (!title.trim()) {
      setTitleError('Report title is required.');
      return;
    }
    setTitleError(null);
    onSave(
      {
        title: title.trim(),
        researchQuestion: researchQuestion.trim(),
        description: description.trim(),
        author: author.trim(),
        provenance: initialReport?.provenance ?? 'demo',
        experimentIds,
        includeModels,
        includeMethods,
        includeSequences,
        sections,
      },
      initialReport?.id,
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface px-4 py-3">
        <div className="flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-accent-violet" aria-hidden="true" />
          <div>
            <h2 className="text-[15px] font-semibold text-text-primary">
              {initialReport ? `Edit Report · ${initialReport.id}` : 'Create Research Report Draft'}
            </h2>
            <p className="text-[12px] text-text-muted">
              Assemble configurations, editable sections, and metric definitions. Stored in frontend state.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => setShowLivePreview((prev) => !prev)}
          >
            {showLivePreview ? 'Back to Editor' : 'Live Preview'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<X className="h-3.5 w-3.5" />}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Save className="h-3.5 w-3.5" />}
            onClick={handleSave}
          >
            {initialReport ? 'Save Changes' : 'Save Draft'}
          </Button>
        </div>
      </div>

      {showLivePreview ? (
        <ResearchReportPreview
          report={previewRecord}
          experiments={experiments}
          onExportMarkdown={onExportPreview}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-5">
            <Card padded={false}>
              <CardHeader
                title="Report Metadata"
                description="Define title, authorship, and guiding research question."
              />
              <CardContent className="space-y-3.5 p-4">
                <Input
                  label="Report Title *"
                  value={title}
                  error={titleError ?? undefined}
                  placeholder="e.g., CIFAR-100 Continual Retention Protocol"
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (titleError) setTitleError(null);
                  }}
                />
                <Input
                  label="Author"
                  value={author}
                  placeholder="Researcher or lab name"
                  onChange={(e) => setAuthor(e.target.value)}
                />
                <Textarea
                  label="Research Question"
                  rows={2}
                  value={researchQuestion}
                  placeholder="What question is this report structured to evaluate?"
                  onChange={(e) => setResearchQuestion(e.target.value)}
                />
                <Textarea
                  label="Description"
                  rows={2}
                  value={description}
                  placeholder="Brief scope summary for this draft."
                  onChange={(e) => setDescription(e.target.value)}
                />
              </CardContent>
            </Card>

            <Card padded={false}>
              <CardHeader
                title="Experiment Selection"
                description="Attach experiment configurations to include in tables and Markdown export."
                action={
                  <Badge variant="violet" size="sm">
                    {experimentIds.length} selected
                  </Badge>
                }
              />
              <CardContent className="space-y-3 p-4">
                <div className="space-y-2">
                  {experiments.map((exp) => {
                    const checked = experimentIds.includes(exp.id);
                    return (
                      <label
                        key={exp.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-[var(--nf-radius-md)] border px-3 py-2.5 transition-colors ${
                          checked
                            ? 'border-accent-violet/55 bg-accent-violet/10'
                            : 'border-border-subtle bg-bg-canvas/55 hover:border-border-strong'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleExperiment(exp.id)}
                          className="mt-1 h-3.5 w-3.5 rounded border-border-strong accent-[#9275FF]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-medium text-accent-violet">
                              {exp.id}
                            </span>
                            <span className="text-[12.5px] font-medium text-text-primary">
                              {exp.name}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-text-muted">
                            {exp.model.architecture} · {LEARNING_METHOD_MAP[exp.method].name} ·{' '}
                            {exp.status}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>

                <div className="space-y-2.5 border-t border-border-muted/80 pt-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.07em] text-text-muted">
                    Include Configuration Columns
                  </p>
                  <Switch
                    checked={includeModels}
                    label="Model configurations"
                    onChange={setIncludeModels}
                  />
                  <Switch
                    checked={includeMethods}
                    label="Learning methods"
                    onChange={setIncludeMethods}
                  />
                  <Switch
                    checked={includeSequences}
                    label="Task sequences"
                    onChange={setIncludeSequences}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-3 xl:col-span-7">
            <Card padded={false}>
              <CardHeader
                title="Report Sections (11 Standard Sections)"
                description="Required sections remain included; toggle optional sections and edit prose directly."
                action={
                  <Badge variant="cyan" size="sm">
                    {sections.filter((s) => s.included).length}/{sections.length} active
                  </Badge>
                }
              />
              <CardContent className="space-y-3 p-4">
                {sections.map((section, idx) => (
                  <ReportSectionEditor
                    key={section.key}
                    section={section}
                    index={idx}
                    onChange={(updated) => updateSection(idx, updated)}
                  />
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
