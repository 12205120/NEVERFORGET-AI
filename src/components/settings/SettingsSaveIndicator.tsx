import { CheckCircle2, Clock } from 'lucide-react';
import { Badge } from '@/components/ui';

export interface SettingsSaveIndicatorProps {
  lastSavedAt: string | null;
}

export function SettingsSaveIndicator({
  lastSavedAt,
}: SettingsSaveIndicatorProps) {
  if (!lastSavedAt) {
    return (
      <Badge variant="neutral" size="sm">
        <Clock className="mr-1 h-3 w-3" aria-hidden="true" />
        Preferences persisted locally
      </Badge>
    );
  }

  return (
    <Badge variant="success" size="sm">
      <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
      Saved locally · {lastSavedAt.slice(11, 19)} UTC
    </Badge>
  );
}
