import { Switch } from '@/components/ui';

export interface PreferenceToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function PreferenceToggle({
  label,
  description,
  checked,
  onChange,
  disabled,
}: PreferenceToggleProps) {
  return (
    <div className="rounded-[var(--nf-radius-md)] border border-border-muted/80 bg-bg-canvas/55 px-3.5 py-3">
      <Switch
        label={label}
        description={description}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
    </div>
  );
}
