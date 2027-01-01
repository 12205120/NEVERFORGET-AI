import { Badge } from '@/components/ui';
import type { DataProvenance, MeasurementSource } from '@/types';

export interface DataProvenanceBadgeProps {
  provenance?: DataProvenance;
  source?: MeasurementSource;
  size?: 'sm' | 'md';
}

export function DataProvenanceBadge({
  provenance,
  source,
  size = 'sm',
}: DataProvenanceBadgeProps) {
  if (source === 'configured') {
    return (
      <Badge variant="violet" size={size}>
        CONFIGURED
      </Badge>
    );
  }
  if (source === 'simulated') {
    return (
      <Badge variant="cyan" size={size}>
        SIMULATED
      </Badge>
    );
  }
  if (source === 'measured') {
    return (
      <Badge variant="success" size={size} dot>
        MEASURED
      </Badge>
    );
  }

  if (provenance === 'real') {
    return (
      <Badge variant="success" size={size} dot>
        REAL EXPERIMENT DATA
      </Badge>
    );
  }

  return (
    <Badge variant="violet" size={size} dot>
      DEMO DATA
    </Badge>
  );
}
