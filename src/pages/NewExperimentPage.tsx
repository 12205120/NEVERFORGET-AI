import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError } from '@/api';
import { useExperiments } from '@/context/ExperimentsContext';
import { PageContainer, PageHeader } from '@/components/layout';
import { Badge, buttonClasses, useToast } from '@/components/ui';
import { ExperimentForm } from '@/components/experiments';
import type { ExperimentDraftInput } from '@/types';

export function NewExperimentPage() {
  const { createExperiment } = useExperiments();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (draft: ExperimentDraftInput) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await createExperiment(draft);
      toast({
        variant: 'success',
        title: 'Experiment created',
        description: `${created.name} persisted to the backend API as draft.`,
      });
      navigate(`/experiments/${created.id}`);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not create experiment',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Unexpected error communicating with the backend API.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="New Experiment"
        breadcrumbs={[
          { label: 'Workspace', to: '/' },
          { label: 'Experiments', to: '/experiments' },
          { label: 'New Experiment' },
        ]}
        badge={
          <Badge variant="violet" dot>
            {submitting ? 'Saving…' : 'Backend Persisted Draft'}
          </Badge>
        }
        description="Configure a continual-learning experiment blueprint across model, dataset, task sequence, method, and memory settings."
        actions={
          <Link
            to="/experiments"
            className={buttonClasses({ variant: 'secondary' })}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Back to Experiments
          </Link>
        }
      />

      <ExperimentForm
        onSubmit={(draft) => void handleSubmit(draft)}
        onCancel={() => navigate('/experiments')}
      />
    </PageContainer>
  );
}
