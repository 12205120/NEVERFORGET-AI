import type {
  SequenceValidationIssue,
  SequenceValidationResult,
  TaskSequenceDraftInput,
} from '@/types';

/**
 * Pure validation engine for Task Sequence Builder (Module 4).
 * Produces actionable errors (blocking save) and warnings (non-blocking).
 */
export function validateTaskSequence(
  draft: TaskSequenceDraftInput,
): SequenceValidationResult {
  const errors: SequenceValidationIssue[] = [];
  const warnings: SequenceValidationIssue[] = [];

  if (!draft.name.trim()) {
    errors.push({
      id: 'err-name-required',
      severity: 'error',
      field: 'name',
      message: 'Sequence name is required.',
    });
  } else if (draft.name.trim().length < 3) {
    errors.push({
      id: 'err-name-short',
      severity: 'error',
      field: 'name',
      message: 'Sequence name should be at least 3 characters.',
    });
  }

  if (draft.tasks.length < 2) {
    errors.push({
      id: 'err-min-tasks',
      severity: 'error',
      field: 'tasks',
      message: 'At least two sequential tasks are required.',
    });
  }

  const seenNames = new Map<string, string>();
  const classOccurrences = new Map<string, number>();
  let totalSamples = 0;

  draft.tasks.forEach((task, idx) => {
    const trimmedName = task.name.trim();
    if (!trimmedName) {
      errors.push({
        id: `err-task-name-${task.id}`,
        severity: 'error',
        field: 'task',
        taskId: task.id,
        message: `Task T${idx + 1} must have a name.`,
      });
    } else {
      const normalized = trimmedName.toLowerCase();
      if (seenNames.has(normalized)) {
        warnings.push({
          id: `warn-dup-name-${task.id}`,
          severity: 'warning',
          field: 'task',
          taskId: task.id,
          message: `Task T${idx + 1} duplicates the name "${trimmedName}".`,
        });
      } else {
        seenNames.set(normalized, task.id);
      }
    }

    const requiresClasses =
      draft.scenario === 'class-incremental' ||
      draft.scenario === 'vision-benchmark';

    const cleanedClasses = task.classes
      .map((c) => c.trim())
      .filter(Boolean);

    if (cleanedClasses.length === 0) {
      const issue: SequenceValidationIssue = {
        id: `${requiresClasses ? 'err' : 'warn'}-classes-${task.id}`,
        severity: requiresClasses ? 'error' : 'warning',
        field: 'classes',
        taskId: task.id,
        message: requiresClasses
          ? `Task T${idx + 1} requires at least one assigned class or category.`
          : `Task T${idx + 1} has no category or domain label assigned yet.`,
      };
      if (requiresClasses) errors.push(issue);
      else warnings.push(issue);
    } else {
      cleanedClasses.forEach((cls) => {
        const key = cls.toLowerCase();
        classOccurrences.set(key, (classOccurrences.get(key) ?? 0) + 1);
      });
    }

    if (!Number.isFinite(task.sampleCount) || task.sampleCount <= 0) {
      warnings.push({
        id: `warn-samples-${task.id}`,
        severity: 'warning',
        field: 'samples',
        taskId: task.id,
        message: `Task T${idx + 1} has an invalid illustrative sample count.`,
      });
    } else {
      totalSamples += task.sampleCount;
    }

    if (task.order !== idx) {
      warnings.push({
        id: `warn-order-${task.id}`,
        severity: 'warning',
        field: 'order',
        taskId: task.id,
        message: `Task T${idx + 1} order index is normalized on save.`,
      });
    }
  });

  const duplicateClasses: string[] = [];
  const uniqueClasses: string[] = [];
  const seenOriginal = new Map<string, string>();

  draft.tasks.forEach((t) => {
    t.classes.forEach((raw) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      const lower = trimmed.toLowerCase();
      if (!seenOriginal.has(lower)) {
        seenOriginal.set(lower, trimmed);
        uniqueClasses.push(trimmed);
      }
    });
  });

  classOccurrences.forEach((count, lower) => {
    if (count > 1) {
      const label = seenOriginal.get(lower) ?? lower;
      duplicateClasses.push(label);
    }
  });

  if (duplicateClasses.length > 0) {
    warnings.push({
      id: 'warn-dup-classes',
      severity: 'warning',
      field: 'classes',
      message: `Overlapping class/category assignments detected across tasks: ${duplicateClasses.join(', ')}. Verify intentional overlap for ${draft.scenario.replace('-', ' ')}.`,
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    totalSamples,
    uniqueClasses,
    duplicateClasses,
  };
}
