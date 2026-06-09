import type { MiningRun, MiningRunLedgerState } from '../commander/types.js';

export interface MiningRunProfitability {
  run: MiningRun;
  durationMs: number | null;
  durationEstimated: boolean;
  soldTons: number;
  revenuePerTon: number | null;
  revenuePerHour: number | null;
  tonsPerHour: number | null;
  tonsPerProspector: number | null;
}

export interface MiningProfitabilityHistory {
  completedRuns: number;
  totalDurationMs: number;
  estimatedDurationRuns: number;
  totalSoldTons: number;
  totalRevenue: number;
  totalExtraVsReference: number;
  revenuePerHour: number | null;
  revenuePerTon: number | null;
  tonsPerHour: number | null;
  bestRevenuePerHour: number | null;
  worstRevenuePerHour: number | null;
  latestVsAveragePercent: number | null;
}

export function latestCompletedRunProfitability(
  ledger: MiningRunLedgerState
): MiningRunProfitability | null {
  const run = completedRuns(ledger).at(-1);
  return run ? calculateRunProfitability(run) : null;
}

export function calculateProfitabilityHistory(
  ledger: MiningRunLedgerState
): MiningProfitabilityHistory | null {
  const metrics = completedRuns(ledger).map(calculateRunProfitability);
  if (metrics.length === 0) return null;

  const timed = metrics.filter(metric => metric.durationMs !== null && metric.durationMs > 0);
  const totalDurationMs = timed.reduce((sum, metric) => sum + (metric.durationMs ?? 0), 0);
  const totalSoldTons = metrics.reduce((sum, metric) => sum + metric.soldTons, 0);
  const totalRevenue = metrics.reduce((sum, metric) => sum + metric.run.revenue, 0);
  const totalExtraVsReference = metrics.reduce((sum, metric) => sum + metric.run.extraVsReference, 0);
  const hourlyRates = timed
    .map(metric => metric.revenuePerHour)
    .filter((value): value is number => value !== null);
  const latest = metrics.at(-1);
  const historicalRate = totalDurationMs > 0 ? totalRevenue / (totalDurationMs / 3_600_000) : null;

  return {
    completedRuns: metrics.length,
    totalDurationMs,
    estimatedDurationRuns: metrics.filter(metric => metric.durationEstimated).length,
    totalSoldTons,
    totalRevenue,
    totalExtraVsReference,
    revenuePerHour: historicalRate,
    revenuePerTon: totalSoldTons > 0 ? totalRevenue / totalSoldTons : null,
    tonsPerHour: totalDurationMs > 0 ? totalSoldTons / (totalDurationMs / 3_600_000) : null,
    bestRevenuePerHour: hourlyRates.length > 0 ? Math.max(...hourlyRates) : null,
    worstRevenuePerHour: hourlyRates.length > 0 ? Math.min(...hourlyRates) : null,
    latestVsAveragePercent: latest?.revenuePerHour && historicalRate
      ? ((latest.revenuePerHour - historicalRate) / historicalRate) * 100
      : null
  };
}

export function calculateRunProfitability(run: MiningRun): MiningRunProfitability {
  const activeDuration = run.activeMiningMs > 0 ? run.activeMiningMs : null;
  const elapsedDuration = durationBetween(run.startedAt, run.endedAt);
  const durationMs = activeDuration ?? elapsedDuration;
  const soldTons = run.sold.reduce((sum, item) => sum + item.count, 0);
  const hours = durationMs && durationMs > 0 ? durationMs / 3_600_000 : null;

  return {
    run,
    durationMs,
    durationEstimated: activeDuration === null && elapsedDuration !== null,
    soldTons,
    revenuePerTon: soldTons > 0 ? run.revenue / soldTons : null,
    revenuePerHour: hours ? run.revenue / hours : null,
    tonsPerHour: hours ? soldTons / hours : null,
    tonsPerProspector: run.prospectedAsteroids > 0 ? soldTons / run.prospectedAsteroids : null
  };
}

function completedRuns(ledger: MiningRunLedgerState): MiningRun[] {
  return ledger.runs.filter(run => run.status === 'closed'
    && run.endReason === 'cargo-sold-empty'
    && run.revenue > 0
    && run.sold.some(item => item.count > 0));
}

function durationBetween(start: string | null, end: string | null): number | null {
  if (!start || !end) return null;
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return null;
  return endMs - startMs;
}
