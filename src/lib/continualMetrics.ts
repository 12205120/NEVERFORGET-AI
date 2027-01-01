import type {
  EvaluationMatrix,
  PerTaskMetricBreakdown,
  StageMetricPoint,
} from '@/types';

/**
 * Pure continual-learning metric calculation utilities (Module 8).
 *
 * Matrix convention (0-indexed in code, 1-indexed in mathematical formulas):
 *   R[t][i] = performance on task i (0..T-1) after training through task t (0..T-1).
 *
 * All functions return `null` safely whenever inputs are insufficient or missing.
 */

function isNum(val: number | null | undefined): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

/**
 * Average Accuracy: A_T = (1 / T) * sum_{i=1..T} R_{T, i}
 */
export function computeAverageAccuracy(
  matrix: EvaluationMatrix,
  stageIndex: number,
): number | null {
  const row = matrix[stageIndex];
  if (!row || row.length === 0) return null;

  let sum = 0;
  let count = 0;
  for (let i = 0; i <= stageIndex; i++) {
    const val = row[i];
    if (!isNum(val)) return null;
    sum += val;
    count += 1;
  }
  return count > 0 ? Number((sum / count).toFixed(2)) : null;
}

/**
 * Average Forgetting:
 * F_T = (1 / (T - 1)) * sum_{i=1..T-1} ( max_{t in {i..T-1}} R_{t, i} - R_{T, i} )
 * Returns null when T <= 1 (no prior tasks exist).
 */
export function computeAverageForgetting(
  matrix: EvaluationMatrix,
  stageIndex: number,
): number | null {
  if (stageIndex < 1) return null;
  const currentRow = matrix[stageIndex];
  if (!currentRow) return null;

  let totalForgetting = 0;
  let count = 0;

  for (let i = 0; i < stageIndex; i++) {
    const current = currentRow[i];
    if (!isNum(current)) return null;

    let maxPrior = -Infinity;
    for (let t = i; t < stageIndex; t++) {
      const prior = matrix[t]?.[i];
      if (isNum(prior) && prior > maxPrior) {
        maxPrior = prior;
      }
    }
    if (maxPrior === -Infinity) return null;

    totalForgetting += maxPrior - current;
    count += 1;
  }

  return count > 0 ? Number((totalForgetting / count).toFixed(2)) : null;
}

/**
 * Backward Transfer:
 * BWT = (1 / (T - 1)) * sum_{i=1..T-1} ( R_{T, i} - R_{i, i} )
 * Positive BWT indicates improvement on earlier tasks; negative indicates degradation.
 */
export function computeBackwardTransfer(
  matrix: EvaluationMatrix,
  stageIndex: number,
): number | null {
  if (stageIndex < 1) return null;
  const currentRow = matrix[stageIndex];
  if (!currentRow) return null;

  let totalBwt = 0;
  let count = 0;

  for (let i = 0; i < stageIndex; i++) {
    const current = currentRow[i];
    const initial = matrix[i]?.[i];
    if (!isNum(current) || !isNum(initial)) return null;

    totalBwt += current - initial;
    count += 1;
  }

  return count > 0 ? Number((totalBwt / count).toFixed(2)) : null;
}

/**
 * Retention Ratio (convention: R_{T,i} / R_{i,i} expressed as percentage).
 * Guarded against division by zero.
 */
export function computeRetentionRatio(
  current: number | null | undefined,
  initial: number | null | undefined,
): number | null {
  if (!isNum(current) || !isNum(initial) || initial === 0) return null;
  return Number(((current / initial) * 100).toFixed(1));
}

export function computeRetentionSummary(matrix: EvaluationMatrix): {
  average: number | null;
  min: number | null;
  max: number | null;
  stdDev: number | null;
} {
  const lastStage = matrix.length - 1;
  if (lastStage < 0) return { average: null, min: null, max: null, stdDev: null };

  const values: number[] = [];
  for (let i = 0; i <= lastStage; i++) {
    const v = matrix[lastStage]?.[i];
    if (isNum(v)) values.push(v);
  }
  if (values.length === 0) {
    return { average: null, min: null, max: null, stdDev: null };
  }

  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - avg) ** 2, 0) / values.length;

  return {
    average: Number(avg.toFixed(1)),
    min: Number(Math.min(...values).toFixed(1)),
    max: Number(Math.max(...values).toFixed(1)),
    stdDev: Number(Math.sqrt(variance).toFixed(1)),
  };
}

export function computePerTaskBreakdown(
  matrix: EvaluationMatrix,
  taskLabels: string[],
): PerTaskMetricBreakdown[] {
  const lastStage = matrix.length - 1;
  if (lastStage < 0) return [];

  return taskLabels.map((label, i) => {
    const initial = matrix[i]?.[i] ?? null;
    const current = matrix[lastStage]?.[i] ?? null;

    let peakPrior: number | null = null;
    if (i < lastStage) {
      let maxVal = -Infinity;
      for (let t = i; t < lastStage; t++) {
        const v = matrix[t]?.[i];
        if (isNum(v) && v > maxVal) maxVal = v;
      }
      peakPrior = maxVal === -Infinity ? null : maxVal;
    }

    const forgetting =
      isNum(peakPrior) && isNum(current)
        ? Number((peakPrior - current).toFixed(1))
        : null;
    const backwardTransfer =
      i < lastStage && isNum(current) && isNum(initial)
        ? Number((current - initial).toFixed(1))
        : null;

    return {
      taskIndex: i,
      taskLabel: label,
      initialPerformance: initial,
      currentPerformance: current,
      peakPriorPerformance: peakPrior,
      forgetting,
      retentionRatio: computeRetentionRatio(current, initial),
      backwardTransfer,
    };
  });
}

export function computeStageProgression(
  matrix: EvaluationMatrix,
): StageMetricPoint[] {
  return matrix.map((_, stageIdx) => ({
    stage: `Stage ${stageIdx + 1}`,
    stageNumber: stageIdx + 1,
    averageAccuracy: computeAverageAccuracy(matrix, stageIdx),
    averageForgetting: computeAverageForgetting(matrix, stageIdx),
    backwardTransfer: computeBackwardTransfer(matrix, stageIdx),
  }));
}
