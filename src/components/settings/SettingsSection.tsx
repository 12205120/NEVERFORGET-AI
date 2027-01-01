import type { ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button, Card, CardContent, CardHeader } from '@/components/ui';

export interface SettingsSectionProps {
  title: string;
  description: string;
  badge?: ReactNode;
  onResetDefaults?: () => void;
  resetLabel?: string;
  children: ReactNode;
}

export function SettingsSection({
  title,
  description,
  badge,
  onResetDefaults,
  resetLabel = 'Reset Defaults',
  children,
}: SettingsSectionProps) {
  return (
    <Card padded={false}>
      <CardHeader
        className="flex-col gap-3 sm:flex-row sm:items-start"
        title={title}
        description={description}
        action={
          (badge || onResetDefaults) && (
            <div className="flex flex-wrap items-center gap-2">
              {badge}
              {onResetDefaults && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={onResetDefaults}
                >
                  {resetLabel}
                </Button>
              )}
            </div>
          )
        }
      />
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}
