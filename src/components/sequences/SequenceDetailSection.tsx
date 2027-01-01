import type { ReactNode } from 'react';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';

export interface SequenceDetailSectionProps {
  title: string;
  description?: string;
  badgeLabel?: string;
  badgeVariant?: 'neutral' | 'violet' | 'cyan' | 'success' | 'warning' | 'error';
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function SequenceDetailSection({
  title,
  description,
  badgeLabel,
  badgeVariant = 'neutral',
  icon,
  children,
  className,
}: SequenceDetailSectionProps) {
  return (
    <Card padded={false} className={className}>
      <CardHeader
        title={title}
        description={description}
        action={
          <div className="flex items-center gap-2">
            {badgeLabel && (
              <Badge variant={badgeVariant} size="sm">
                {badgeLabel}
              </Badge>
            )}
            {icon && (
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--nf-radius-xs)] border border-border-muted bg-bg-canvas text-text-muted">
                {icon}
              </span>
            )}
          </div>
        }
      />
      <CardContent>{children}</CardContent>
    </Card>
  );
}
