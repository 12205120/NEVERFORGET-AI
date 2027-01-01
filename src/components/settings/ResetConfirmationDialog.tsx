import { ConfirmationDialog } from '@/components/ui';

export interface ResetConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  warningText: string;
  confirmLabel: string;
}

export function ResetConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  warningText,
  confirmLabel,
}: ResetConfirmationDialogProps) {
  return (
    <ConfirmationDialog
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      description={description}
      warningText={warningText}
      confirmLabel={confirmLabel}
      danger
    />
  );
}
