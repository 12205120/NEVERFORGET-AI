import { Download } from 'lucide-react';
import { Button } from '@/components/ui';

export interface ExportConfigurationButtonProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline';
  onClick: () => void;
}

export function ExportConfigurationButton({
  label,
  variant = 'secondary',
  onClick,
}: ExportConfigurationButtonProps) {
  return (
    <Button
      variant={variant}
      size="sm"
      leftIcon={<Download className="h-3.5 w-3.5" />}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}
