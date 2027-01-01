import { Badge } from '@/components/ui';
import type { IntegrationStatus } from '@/types';

export interface IntegrationStatusBadgeProps {
  status: IntegrationStatus;
}

export function IntegrationStatusBadge({
  status,
}: IntegrationStatusBadgeProps) {
  switch (status) {
    case 'available':
      return (
        <Badge variant="success" size="sm" dot>
          Available
        </Badge>
      );
    case 'configuration-required':
      return (
        <Badge variant="warning" size="sm" dot>
          Configuration required
        </Badge>
      );
    case 'planned':
      return (
        <Badge variant="cyan" size="sm">
          Planned
        </Badge>
      );
    case 'not-connected':
    default:
      return (
        <Badge variant="neutral" size="sm">
          Not connected
        </Badge>
      );
  }
}
