import { Select, type SelectOption } from '@/components/ui';
import { SettingsField } from './SettingsField';

export interface PreferenceSelectProps {
  label: string;
  description?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  warning?: string;
  error?: string;
  disabled?: boolean;
}

export function PreferenceSelect({
  label,
  description,
  value,
  options,
  onChange,
  warning,
  error,
  disabled,
}: PreferenceSelectProps) {
  return (
    <SettingsField
      label={label}
      description={description}
      warning={warning}
      error={error}
    >
      <Select
        aria-label={label}
        value={value}
        options={options}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </SettingsField>
  );
}
