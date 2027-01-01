import { Badge, Input, Switch, Textarea } from '@/components/ui';
import type { ReportSectionItem } from '@/types';

export interface ReportSectionEditorProps {
  section: ReportSectionItem;
  index: number;
  onChange: (updated: ReportSectionItem) => void;
}

export function ReportSectionEditor({
  section,
  index,
  onChange,
}: ReportSectionEditorProps) {
  return (
    <div
      className={`rounded-[var(--nf-radius-md)] border p-3.5 transition-colors ${
        section.included
          ? 'border-border-subtle bg-bg-surface'
          : 'border-border-muted/70 bg-bg-canvas/55 opacity-80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-mono text-[11px] font-semibold tabular-nums text-text-muted">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="truncate text-[13.5px] font-semibold text-text-primary">
            {section.title}
          </span>
          {section.optional ? (
            <Badge variant="neutral" size="sm">
              Optional
            </Badge>
          ) : (
            <Badge variant="violet" size="sm">
              Required
            </Badge>
          )}
        </div>

        <Switch
          checked={section.included}
          disabled={!section.optional}
          label={section.included ? 'Included' : 'Excluded'}
          onChange={(checked) =>
            onChange({
              ...section,
              included: section.optional ? checked : true,
            })
          }
        />
      </div>

      {section.included && (
        <div className="mt-3 space-y-2.5 border-t border-border-muted/70 pt-3">
          <Input
            label="Section Title"
            value={section.title}
            onChange={(e) => onChange({ ...section, title: e.target.value })}
          />
          <Textarea
            label="Section Content"
            rows={3}
            value={section.content}
            placeholder="Record factual methodology notes or placeholders — avoid unsupported empirical claims."
            onChange={(e) => onChange({ ...section, content: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}
