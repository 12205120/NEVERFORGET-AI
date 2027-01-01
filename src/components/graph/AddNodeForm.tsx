import { useState } from 'react';
import { GRAPH_CLUSTERS } from '@/data/knowledgeGraphData';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import type {
  GraphClusterId,
  GraphNodeType,
  NodeDraftInput,
} from '@/types';

export interface AddNodeFormProps {
  open: boolean;
  onClose: () => void;
  initialValue?: NodeDraftInput;
  isEditing?: boolean;
  onSubmit: (draft: NodeDraftInput) => void;
}

export function AddNodeForm({
  open,
  onClose,
  initialValue,
  isEditing = false,
  onSubmit,
}: AddNodeFormProps) {
  const [draft, setDraft] = useState<NodeDraftInput>(
    initialValue ?? {
      label: '',
      type: 'concept',
      cluster: 'visual-recognition',
      description: '',
    },
  );
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    if (draft.label.trim().length < 2) {
      setError('Node label is required (at least 2 characters).');
      return;
    }
    if (draft.description.trim().length < 5) {
      setError('Provide a short description for this node.');
      return;
    }
    setError(null);
    onSubmit(draft);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Knowledge Node' : 'Add Custom Knowledge Node'}
      description="Manually configured node metadata stored in frontend state only."
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave}>
            {isEditing ? 'Save Changes' : 'Add Node'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Node Label *"
          placeholder="e.g. Fine-Grained Texture Cue"
          value={draft.label}
          onChange={(e) => {
            setDraft({ ...draft, label: e.target.value });
            if (error) setError(null);
          }}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Node Type"
            value={draft.type}
            options={[
              { value: 'concept', label: 'Concept' },
              { value: 'task', label: 'Task' },
              { value: 'representation', label: 'Knowledge Representation' },
              { value: 'memory', label: 'Memory Item' },
              { value: 'model', label: 'Model' },
            ]}
            onChange={(e) =>
              setDraft({ ...draft, type: e.target.value as GraphNodeType })
            }
          />
          <Select
            label="Knowledge Cluster"
            value={draft.cluster}
            options={GRAPH_CLUSTERS.map((c) => ({ value: c.id, label: c.name }))}
            onChange={(e) =>
              setDraft({ ...draft, cluster: e.target.value as GraphClusterId })
            }
          />
        </div>

        <Textarea
          label="Description *"
          placeholder="Describe this illustrative knowledge entity…"
          value={draft.description}
          onChange={(e) => {
            setDraft({ ...draft, description: e.target.value });
            if (error) setError(null);
          }}
        />

        {draft.type === 'memory' && (
          <Input
            label="Memory Strategy Association (optional)"
            placeholder="e.g. Experience Replay"
            value={draft.memoryStrategy ?? ''}
            onChange={(e) =>
              setDraft({ ...draft, memoryStrategy: e.target.value })
            }
          />
        )}

        {error && <p className="text-[12px] text-status-error">{error}</p>}
      </div>
    </Modal>
  );
}
