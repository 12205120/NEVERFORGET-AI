import { ConfirmationDialog } from '@/components/ui';

export interface GraphConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  warningText?: string;
  confirmLabel?: string;
}

export function GraphConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  warningText,
  confirmLabel = 'Delete',
}: GraphConfirmationDialogProps) {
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
