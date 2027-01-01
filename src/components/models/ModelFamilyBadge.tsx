import { Badge } from '@/components/ui';
import type { BadgeVariant, ModelFamily } from '@/types';

const FAMILY_VARIANT: Record<ModelFamily, BadgeVariant> = {
  'Convolutional Network': 'violet',
  'Vision Transformer': 'cyan',
  'Language Model': 'success',
  'Lightweight Model': 'warning',
};

const FAMILY_SHORT: Record<ModelFamily, string> = {
  'Convolutional Network': 'CNN',
  'Vision Transformer': 'ViT',
  'Language Model': 'Language',
  'Lightweight Model': 'Lightweight',
};

export interface ModelFamilyBadgeProps {
  family: ModelFamily;
  compact?: boolean;
  size?: 'sm' | 'md';
}

export function ModelFamilyBadge({
  family,
  compact = false,
  size = 'sm',
}: ModelFamilyBadgeProps) {
  return (
    <Badge variant={FAMILY_VARIANT[family]} size={size}>
      {compact ? FAMILY_SHORT[family] : family}
    </Badge>
  );
}
