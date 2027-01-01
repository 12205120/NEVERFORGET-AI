import type { ReactNode } from 'react';

export interface SettingsFieldProps {
  label: string;
  description?: string;
  error?: string;
  warning?: string;
  children: ReactNode;
}

export function SettingsField({
  label,
  description,
  error,
  warning,
  children,
}: SettingsFieldProps) {
  return (
    <div className="space-y-1.5">
      <div>
        <span className="block text-[12.5px] font-medium text-text-primary">
          {label}
        </span>
        {description && (
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-text-muted">
            {description}
          </p>
        )}
      </div>
      {children}
      {error && <p className="text-[11.5px] text-status-error">{error}</p>}
      {warning && !error && (
        <p className="text-[11.5px] text-status-warning">{warning}</p>
      )}
    </div>
  );
}
