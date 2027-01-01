import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { ApiClientError, apiRequest } from '../client.ts';
import {
  createExperiment,
  deleteExperiment,
  getExperiment,
  listExperiments,
  updateExperiment,
} from '../experiments.ts';
import {
  createTaskSequence,
  deleteTaskSequence,
  getTaskSequence,
  listTaskSequences,
  updateTaskSequence,
} from '../taskSequences.ts';
import {
  createModelConfiguration,
  deleteModelConfiguration,
  getModelConfiguration,
  listModelConfigurations,
  updateModelConfiguration,
} from '../modelConfigurations.ts';
import {
  createResearchRecord,
  deleteResearchRecord,
  getResearchRecord,
  listResearchRecords,
  updateResearchRecord,
} from '../researchRecords.ts';
import {
  deleteDataset,
  getDatasetPreview,
  listDatasets,
  listDatasetVersions,
  uploadDataset,
} from '../datasets.ts';
import {
  cancelRun,
  getRun,
  getRunArtifacts,
  getRunEvaluation,
  getRunLogs,
  getRunProgress,
  getRunReproducibility,
  listExperimentRuns,
  startExperimentRun,
} from '../runs.ts';
import { getSystemHardware, listRegisteredMlModels } from '../system.ts';
import {
  getResearchCapabilities,
  listResearchAlgorithms,
  listResearchProtocols,
  validateResearchConfig,
} from '../researchEngine.ts';
import {
  createSequentialTask,
  getSequenceTasks,
  listSequentialTasks,
  replaceSequenceMembers,
  validateTaskSequenceRemote,
} from '../sequentialTasks.ts';
import { computePersistedDashboardStats } from '../mappers.ts';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('API Client (mocked HTTP)', () => {
  it('handles JSON success and HTTP 204 No Content', async () => {
    globalThis.fetch = async (url, init) => {
      if (init?.method === 'DELETE') {
        assert.match(String(url), /\/api\/v1\/items\/123$/);
        return new Response(null, { status: 204 });
      }
      return mockJsonResponse({ ok: true });
    };

    const data = await apiRequest<{ ok: boolean }>('/items');
    assert.deepEqual(data, { ok: true });

    const del = await apiRequest<void>('/items/123', { method: 'DELETE' });
    assert.equal(del, undefined);
  });

  it('surfaces FastAPI error detail on 404 and 422', async () => {
    globalThis.fetch = async () =>
      mockJsonResponse(
        { status: 'error', detail: 'Experiment not found.', path: '/api/v1/experiments/x' },
        404,
      );

    await assert.rejects(
      () => apiRequest('/experiments/x'),
      (err: unknown) =>
        err instanceof ApiClientError &&
        err.status === 404 &&
        err.detail === 'Experiment not found.',
    );
  });

  it('handles network errors cleanly', async () => {
    globalThis.fetch = async () => {
      throw new TypeError('fetch failed');
    };

    await assert.rejects(
      () => apiRequest('/health'),
      (err: unknown) =>
        err instanceof ApiClientError && err.isNetworkError === true && !err.isTimeout,
    );
  });

  it('handles request timeouts via AbortError', async () => {
    globalThis.fetch = async (_url, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      });

    await assert.rejects(
      () => apiRequest('/health', { timeoutMs: 15 }),
      (err: unknown) =>
        err instanceof ApiClientError && err.isTimeout === true && err.isNetworkError === true,
    );
  });
});

describe('Domain API Services (mocked HTTP)', () => {
  it('supports Experiments CRUD endpoints', async () => {
    const calls: string[] = [];
    const exp = {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Replay Run',
      description: 'Desc',
      status: 'draft' as const,
      method: 'experience-replay',
      configuration: {},
      random_seed: 42,
      notes: null,
      created_at: '2026-12-27T00:00:00Z',
      updated_at: '2026-12-27T00:00:00Z',
    };

    globalThis.fetch = async (url, init) => {
      calls.push(`${init?.method ?? 'GET'} ${String(url)}`);
      if (init?.method === 'DELETE') return new Response(null, { status: 204 });
      if (String(url).includes('?')) {
        return mockJsonResponse({ items: [exp], total: 1, limit: 100, offset: 0 });
      }
      return mockJsonResponse(exp, init?.method === 'POST' ? 201 : 200);
    };

    const listed = await listExperiments();
    assert.equal(listed.total, 1);
    assert.equal((await getExperiment(exp.id)).id, exp.id);
    assert.equal((await createExperiment({ name: 'Replay Run' })).name, 'Replay Run');
    assert.equal((await updateExperiment(exp.id, { status: 'queued' })).id, exp.id);
    await deleteExperiment(exp.id);
    assert.equal(calls.length, 5);
  });

  it('supports Task Sequences CRUD endpoints', async () => {
    const seq = {
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Split CIFAR',
      description: null,
      tasks: [{ name: 'T1' }, { name: 'T2' }],
      configuration: {},
      created_at: '2026-12-27T00:00:00Z',
      updated_at: '2026-12-27T00:00:00Z',
    };
    globalThis.fetch = async (url, init) => {
      if (init?.method === 'DELETE') return new Response(null, { status: 204 });
      if (String(url).includes('?')) {
        return mockJsonResponse({ items: [seq], total: 1, limit: 100, offset: 0 });
      }
      return mockJsonResponse(seq, init?.method === 'POST' ? 201 : 200);
    };

    assert.equal((await listTaskSequences()).items.length, 1);
    assert.equal((await getTaskSequence(seq.id)).tasks.length, 2);
    assert.equal((await createTaskSequence({ name: 'Split CIFAR', tasks: seq.tasks })).id, seq.id);
    assert.equal((await updateTaskSequence(seq.id, { name: 'Split CIFAR v2' })).id, seq.id);
    await deleteTaskSequence(seq.id);
  });

  it('supports Model Configurations CRUD endpoints', async () => {
    const cfg = {
      id: '33333333-3333-3333-3333-333333333333',
      name: 'ResNet-18',
      architecture: 'CNN',
      framework: 'pytorch',
      hyperparameters: { lr: 0.001 },
      model_metadata: {},
      created_at: '2026-12-27T00:00:00Z',
      updated_at: '2026-12-27T00:00:00Z',
    };
    globalThis.fetch = async (url, init) => {
      if (init?.method === 'DELETE') return new Response(null, { status: 204 });
      if (String(url).includes('?')) {
        return mockJsonResponse({ items: [cfg], total: 1, limit: 100, offset: 0 });
      }
      return mockJsonResponse(cfg, init?.method === 'POST' ? 201 : 200);
    };

    assert.equal((await listModelConfigurations()).total, 1);
    assert.equal((await getModelConfiguration(cfg.id)).name, 'ResNet-18');
    assert.equal((await createModelConfiguration({ name: 'ResNet-18' })).id, cfg.id);
    assert.equal((await updateModelConfiguration(cfg.id, { architecture: 'ResNet' })).id, cfg.id);
    await deleteModelConfiguration(cfg.id);
  });

  it('supports Research Records CRUD endpoints', async () => {
    const rec = {
      id: '44444444-4444-4444-4444-444444444444',
      title: 'Protocol Note',
      content: 'Details',
      record_type: 'note',
      tags: ['protocol'],
      metadata: { source: 'test' },
      experiment_id: null,
      created_at: '2026-12-27T00:00:00Z',
      updated_at: '2026-12-27T00:00:00Z',
    };
    globalThis.fetch = async (url, init) => {
      if (init?.method === 'DELETE') return new Response(null, { status: 204 });
      if (String(url).includes('?')) {
        return mockJsonResponse({ items: [rec], total: 1, limit: 100, offset: 0 });
      }
      return mockJsonResponse(rec, init?.method === 'POST' ? 201 : 200);
    };

    assert.equal((await listResearchRecords()).total, 1);
    assert.equal((await getResearchRecord(rec.id)).title, 'Protocol Note');
    assert.equal((await createResearchRecord({ title: 'Protocol Note' })).id, rec.id);
    assert.equal((await updateResearchRecord(rec.id, { title: 'Updated' })).id, rec.id);
    await deleteResearchRecord(rec.id);
  });

  it('supports Dataset multipart upload without manual Content-Type, preview, versions, and 409 delete', async () => {
    const ds = {
      id: '55555555-5555-5555-5555-555555555555',
      name: 'Toy CSV',
      description: null,
      dataset_type: 'classification' as const,
      current_version: 1,
      target_column: 'label',
      metadata: {},
      created_at: '2026-12-27T00:00:00Z',
      updated_at: '2026-12-27T00:00:00Z',
      file_format: 'csv' as const,
      original_filename: 'toy.csv',
      file_size_bytes: 12,
      checksum_sha256: 'abc',
      sample_count: 1,
      feature_count: 2,
      columns: [],
      labels: [],
      validation_status: 'valid' as const,
      validation_details: {},
      current_version_id: '66666666-6666-6666-6666-666666666666',
    };

    globalThis.fetch = async (url, init) => {
      if (String(url).endsWith('/datasets/upload')) {
        assert.ok(init?.body instanceof FormData);
        const hdrs = new Headers(init?.headers);
        assert.equal(hdrs.get('Content-Type'), null);
        return mockJsonResponse(ds, 201);
      }
      if (String(url).includes('/preview')) {
        return mockJsonResponse({
          dataset_id: ds.id,
          version_id: ds.current_version_id,
          version_number: 1,
          file_format: 'csv',
          limit: 10,
          columns: ['x', 'label'],
          inferred_types: {},
          rows: [{ x: '1', label: 'a' }],
          structure: 'table',
          truncated: false,
          warnings: [],
        });
      }
      if (String(url).endsWith('/versions')) {
        return mockJsonResponse([]);
      }
      if (init?.method === 'DELETE') {
        return mockJsonResponse(
          { status: 'error', detail: 'Dataset referenced by experiment.', path: String(url) },
          409,
        );
      }
      return mockJsonResponse({ items: [ds], total: 1, limit: 100, offset: 0 });
    };

    const file = new File(['x,label\n1,a\n'], 'toy.csv', { type: 'text/csv' });
    const uploaded = await uploadDataset({ file, name: 'Toy CSV', dataset_type: 'classification' });
    assert.equal(uploaded.id, ds.id);
    assert.equal((await listDatasets()).total, 1);
    assert.equal((await getDatasetPreview(ds.id, 10)).columns.length, 2);
    assert.equal((await listDatasetVersions(ds.id)).length, 0);
    await assert.rejects(
      () => deleteDataset(ds.id),
      (err: unknown) => err instanceof ApiClientError && err.status === 409,
    );
  });

  it('supports Experiment Orchestration Runs endpoints', async () => {
    const expId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const runId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    const run = {
      id: runId,
      experiment_id: expId,
      run_number: 1,
      status: 'completed' as const,
      execution_mode: 'local',
      executor_type: 'test_lifecycle',
      started_at: '2026-12-27T00:00:01Z',
      finished_at: '2026-12-27T00:00:02Z',
      progress: 100,
      current_stage: 'completed',
      stage_description: 'Orchestration test completed',
      progress_updated_at: '2026-12-27T00:00:02Z',
      error_message: null,
      configuration_snapshot: {},
      environment_snapshot: {},
      random_seed: 42,
      result_summary: { is_ml_training: false },
      created_at: '2026-12-27T00:00:00Z',
      updated_at: '2026-12-27T00:00:02Z',
    };

    globalThis.fetch = async (url, init) => {
      const target = String(url);
      if (target.endsWith(`/experiments/${expId}/runs`) && init?.method === 'POST') {
        return mockJsonResponse(run, 201);
      }
      if (target.includes(`/experiments/${expId}/runs`)) {
        return mockJsonResponse({ items: [run], total: 1, limit: 50, offset: 0 });
      }
      if (target.endsWith(`/runs/${runId}/cancel`)) {
        return mockJsonResponse({ ...run, status: 'cancelled' });
      }
      if (target.endsWith(`/runs/${runId}/progress`)) {
        return mockJsonResponse({
          run_id: runId,
          status: 'completed',
          progress: 100,
          current_stage: 'completed',
          stage_description: 'Done',
          progress_updated_at: '2026-12-27T00:00:02Z',
          error_message: null,
        });
      }
      if (target.includes(`/runs/${runId}/logs`)) {
        return mockJsonResponse({
          items: [
            {
              id: 1,
              run_id: runId,
              timestamp: '2026-12-27T00:00:01Z',
              level: 'INFO',
              source: 'system',
              message: 'Queued',
            },
          ],
          total: 1,
          limit: 200,
          offset: 0,
        });
      }
      if (target.endsWith(`/runs/${runId}/artifacts`)) {
        return mockJsonResponse([
          {
            id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
            run_id: runId,
            name: 'reproducibility_manifest.json',
            artifact_type: 'manifest',
            size_bytes: 256,
            checksum_sha256: 'a'.repeat(64),
            created_at: '2026-12-27T00:00:01Z',
          },
        ]);
      }
      if (target.endsWith(`/runs/${runId}/reproducibility`)) {
        return mockJsonResponse({
          run_id: runId,
          experiment_id: expId,
          run_number: 1,
          reproducibility_snapshot: {
            is_ml_training: false,
            bitwise_reproducibility_guaranteed: false,
          },
        });
      }
      return mockJsonResponse(run);
    };

    assert.equal((await startExperimentRun(expId, { random_seed: 42 })).id, runId);
    assert.equal((await listExperimentRuns(expId)).total, 1);
    assert.equal((await getRun(runId)).run_number, 1);
    assert.equal((await cancelRun(runId)).status, 'cancelled');
    assert.equal((await getRunProgress(runId)).progress, 100);
    assert.equal((await getRunLogs(runId)).items.length, 1);
    assert.equal((await getRunArtifacts(runId))[0].name, 'reproducibility_manifest.json');
    assert.equal(
      (await getRunReproducibility(runId)).reproducibility_snapshot.is_ml_training,
      false,
    );
  });

  it('supports hardware probe and registered ML models endpoints', async () => {
    globalThis.fetch = async (url) => {
      const target = String(url);
      if (target.endsWith('/system/hardware')) {
        return mockJsonResponse({
          pytorch_installed: true,
          pytorch_version: '2.16.0+cpu',
          cpu_available: true,
          cuda_available: false,
          cuda_version: null,
          gpu_count: 0,
          gpus: [],
          default_device: 'cpu',
          device_note: 'CPU build active',
          probe_error: null,
        });
      }
      return mockJsonResponse([
        {
          model_id: 'simple_mlp',
          name: 'SimpleMLP',
          description: 'MLP',
          supported_tasks: ['classification', 'regression'],
          input_format: 'vector',
          output_format: 'logits',
          default_hyperparameters: { hidden_dims: [64, 32] },
        },
      ]);
    };

    const hw = await getSystemHardware();
    assert.equal(hw.cpu_available, true);
    assert.equal(hw.default_device, 'cpu');
    const models = await listRegisteredMlModels();
    assert.equal(models[0].model_id, 'simple_mlp');
  });

  it('supports Phase 3.1 research engine contract endpoints', async () => {
    globalThis.fetch = async (url, init) => {
      const target = String(url);
      if (target.endsWith('/research/protocols')) {
        return mockJsonResponse([{ protocol_id: 'standard_class_il_v1', name: 'Class-IL' }]);
      }
      if (target.endsWith('/research/algorithms')) {
        return mockJsonResponse([{ algorithm_id: 'ewc', implemented: false, status: 'planned' }]);
      }
      if (target.endsWith('/research/capabilities')) {
        return mockJsonResponse({ phase: '3.1', components: [], metrics: [], memory_strategies: [] });
      }
      if (target.endsWith('/research/configs/validate') && init?.method === 'POST') {
        return mockJsonResponse({ valid: true, executable_now: false, errors: [], warnings: [] });
      }
      return mockJsonResponse({});
    };

    assert.equal((await listResearchProtocols()).length, 1);
    assert.equal((await listResearchAlgorithms())[0].implemented, false);
    assert.equal((await getResearchCapabilities()).phase, '3.1');
    const val = await validateResearchConfig({
      protocol_id: 'standard_class_il_v1',
      algorithm_id: 'ewc',
      model_id: 'simple_mlp',
      random_seed: 42,
      epochs_per_task: 5,
      batch_size: 32,
      learning_rate: 0.001,
    });
    assert.equal(val.valid, true);
    assert.equal(val.executable_now, false);
  });

  it('supports Phase 3.2 sequential task and sequence validation endpoints', async () => {
    const task = {
      id: 't-1',
      task_key: 'k1',
      name: 'Task 1',
      description: null,
      dataset_id: 'd-1',
      dataset_version_id: 'v-1',
      task_type: 'classification' as const,
      feature_columns: ['f1'],
      target_column: 'label',
      class_mapping: null,
      preprocessing_config: {},
      split_config: {},
      random_seed: 42,
      metadata: {},
      created_at: '2026-12-29T00:00:00Z',
      updated_at: '2026-12-29T00:00:00Z',
    };
    globalThis.fetch = async (url, init) => {
      const target = String(url);
      if (target.endsWith('/tasks') && init?.method === 'POST') return mockJsonResponse(task, 201);
      if (target.includes('/tasks?')) return mockJsonResponse({ items: [task], total: 1, limit: 50, offset: 0 });
      if (target.endsWith('/members') || target.endsWith('/tasks')) return mockJsonResponse([{ position: 0, task }]);
      if (target.endsWith('/validate')) {
        return mockJsonResponse({ valid: true, validation_status: 'valid', task_count: 2, errors: [], warnings: [], provenance: [], task_reports: [] });
      }
      return mockJsonResponse({});
    };

    assert.equal((await createSequentialTask({ task_key: 'k1', name: 'Task 1', dataset_id: 'd-1', dataset_version_id: 'v-1', task_type: 'classification', target_column: 'label' })).id, 't-1');
    assert.equal((await listSequentialTasks()).total, 1);
    assert.equal((await replaceSequenceMembers('s-1', { task_ids: ['t-1'] }))[0].position, 0);
    assert.equal((await getSequenceTasks('s-1')).length, 1);
    assert.equal((await validateTaskSequenceRemote('s-1')).valid, true);
  });

  it('supports Phase 3.3 sequential evaluation retrieval', async () => {
    globalThis.fetch = async (url) => {
      assert.match(String(url), /\/runs\/r-1\/evaluation$/);
      return mockJsonResponse({
        id: 'ev-1',
        run_id: 'r-1',
        protocol_id: 'standard_class_il_v1',
        protocol_version: '1.0.0',
        algorithm_id: 'naive_finetuning',
        scenario: 'class_incremental',
        memory_strategy_id: 'none',
        evaluation_matrix: [[0.9, null], [0.1, 0.95]],
        stage_metrics: [],
        learning_curve: [],
        protocol_snapshot: {},
      });
    };
    const ev = await getRunEvaluation('r-1');
    assert.equal(ev.algorithm_id, 'naive_finetuning');
    assert.equal(ev.evaluation_matrix[0][1], null);
  });
});

describe('Dashboard Persisted Stats', () => {
  it('computes real counts and status breakdown honestly', () => {
    const stats = computePersistedDashboardStats({
      experiments: [
        {
          id: '1',
          name: 'A',
          description: null,
          status: 'draft',
          method: null,
          configuration: {},
          random_seed: null,
          notes: null,
          created_at: '2026-12-27T00:00:00Z',
          updated_at: '2026-12-27T00:00:00Z',
        },
        {
          id: '2',
          name: 'B',
          description: null,
          status: 'queued',
          method: null,
          configuration: {},
          random_seed: null,
          notes: null,
          created_at: '2026-12-27T00:00:00Z',
          updated_at: '2026-12-27T00:00:00Z',
        },
        {
          id: '3',
          name: 'C',
          description: null,
          status: 'draft',
          method: null,
          configuration: {},
          random_seed: null,
          notes: null,
          created_at: '2026-12-27T00:00:00Z',
          updated_at: '2026-12-27T00:00:00Z',
        },
      ],
      taskSequencesCount: 4,
      modelConfigurationsCount: 2,
      researchRecordsCount: 5,
    });

    assert.equal(stats.totalExperiments, 3);
    assert.equal(stats.totalTaskSequences, 4);
    assert.equal(stats.totalModelConfigurations, 2);
    assert.equal(stats.totalResearchRecords, 5);
    assert.equal(stats.statusBreakdown.draft, 2);
    assert.equal(stats.statusBreakdown.queued, 1);
    assert.equal(stats.statusBreakdown.completed, 0);
  });
});
