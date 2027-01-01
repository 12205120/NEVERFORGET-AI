import { useState } from 'react';
import {
  GRAPH_RELATIONSHIP_META,
  GRAPH_RELATIONSHIP_TYPES,
} from '@/data/knowledgeGraphData';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import type {
  EdgeDraftInput,
  GraphRelationshipType,
  KnowledgeNodeRecord,
} from '@/types';

export interface AddRelationshipFormProps {
  open: boolean;
  onClose: () => void;
  nodes: KnowledgeNodeRecord[];
  initialValue?: EdgeDraftInput;
  isEditing?: boolean;
  onSubmit: (draft: EdgeDraftInput) => { ok: boolean; error?: string };
}

export function AddRelationshipForm({
  open,
  onClose,
  nodes,
  initialValue,
  isEditing = false,
  onSubmit,
}: AddRelationshipFormProps) {
  const [draft, setDraft] = useState<EdgeDraftInput>(
    initialValue ?? {
      source: nodes[0]?.id ?? '',
      target: nodes[1]?.id ?? '',
      type: 'related-to',
      description: '',
    },
  );
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    const res = onSubmit(draft);
    if (!res.ok) {
      setError(res.error ?? 'Invalid relationship configuration.');
      return;
    }
    setError(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Relationship' : 'Add Relationship'}
      description="Manually link two valid graph nodes with a semantic relationship type."
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave}>
            {isEditing ? 'Save Changes' : 'Add Relationship'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Source Node *"
            value={draft.source}
            options={nodes.map((n) => ({
              value: n.id,
              label: `${n.label} (${n.id})`,
            }))}
            onChange={(e) => {
              setDraft({ ...draft, source: e.target.value });
              if (error) setError(null);
            }}
          />
          <Select
            label="Target Node *"
            value={draft.target}
            options={nodes.map((n) => ({
              value: n.id,
              label: `${n.label} (${n.id})`,
            }))}
            onChange={(e) => {
              setDraft({ ...draft, target: e.target.value });
              if (error) setError(null);
            }}
          />
        </div>

        <Select
          label="Relationship Type"
          value={draft.type}
          options={GRAPH_RELATIONSHIP_TYPES.map((rt) => ({
            value: rt,
            label: GRAPH_RELATIONSHIP_META[rt].label,
          }))}
          helperText={GRAPH_RELATIONSHIP_META[draft.type].description}
          onChange={(e) =>
            setDraft({
              ...draft,
              type: e.target.value as GraphRelationshipType,
            })
          }
        />

        <Textarea
          label="Relationship Description"
          placeholder="Explain the conceptual meaning of this link…"
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          className="min-h-[72px]"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Associated Task ID (optional)"
            placeholder="e.g. TSK-1"
            value={draft.taskId ?? ''}
            onChange={(e) => setDraft({ ...draft, taskId: e.target.value })}
          />
          <Input
            label="Associated Experiment ID (optional)"
            placeholder="e.g. EXP-101"
            value={draft.experimentId ?? ''}
            onChange={(e) =>
              setDraft({ ...draft, experimentId: e.target.value })
            }
          />
        </div>

        {error && <p className="text-[12px] text-status-error">{error}</p>}
      </div>
    </Modal>
  );
}
