import type {
  CargoItem,
  LandingPadSize,
  NearbySellAdvisorState,
  NearbySellCandidate,
  NearbySellResult
} from '../commander/types.js';
import { normalizeCommodityName } from './marketAnalyzer.js';

export interface SellAdvisorOptions {
  maxDistanceLy?: number;
  requiredLandingPad: LandingPadSize;
  localCargoValue?: number | null;
  localUnitPrices?: Record<string, number>;
  now?: Date;
}

export function buildNearbySellAdvisor(
  cargo: CargoItem[],
  candidates: NearbySellCandidate[] | null,
  options: SellAdvisorOptions
): NearbySellAdvisorState {
  const maxDistanceLy = options.maxDistanceLy ?? 30;
  const sellableCargo = cargo.filter(item => !isUtilityCargo(item));

  if (candidates === null) {
    return { maxDistanceLy, status: 'not-configured', best: null, results: [], candidateCount: 0 };
  }

  if (sellableCargo.length === 0) {
    return { maxDistanceLy, status: 'no-cargo', best: null, results: [], candidateCount: candidates.length };
  }

  const compatibleCandidates = candidates
    .filter(candidate => candidate.distanceLy <= maxDistanceLy)
    .filter(candidate => isLandingPadCompatible(options.requiredLandingPad, candidate.landingPad));

  const results = compatibleCandidates
    .map(candidate => scoreCandidate(
      sellableCargo,
      candidate,
      options.now ?? new Date(),
      options.localCargoValue ?? null,
      options.localUnitPrices ?? {}
    ))
    .filter(result => result.matchedTons > 0)
    .filter(result => result.dataFreshness !== 'old')
    .sort((a, b) => b.score - a.score);

  if (results.length === 0) {
    return { maxDistanceLy, status: 'no-candidates', best: null, results: [], candidateCount: compatibleCandidates.length };
  }

  return {
    maxDistanceLy,
    status: 'ready',
    best: results[0],
    results,
    candidateCount: compatibleCandidates.length
  };
}

function scoreCandidate(
  cargo: CargoItem[],
  candidate: NearbySellCandidate,
  now: Date,
  localCargoValue: number | null,
  localUnitPrices: Record<string, number>
): NearbySellResult {
  const commodities = new Map(candidate.commodities.map(item => [normalizeCommodityName(item.name), item]));
  for (const item of candidate.commodities) {
    commodities.set(normalizeCommodityName(item.localisedName), item);
  }

  let totalValue = 0;
  let matchedTons = 0;
  const totalTons = cargo.reduce((sum, item) => sum + item.count, 0);
  const matchedCommodityNames: string[] = [];
  const missingCommodityNames: string[] = [];
  const priceLines: NearbySellResult['priceLines'] = [];

  for (const item of cargo) {
    const commodity = commodities.get(normalizeCommodityName(item.name))
      ?? commodities.get(normalizeCommodityName(item.localisedName));

    if (!commodity || commodity.stationSellPrice <= 0) {
      missingCommodityNames.push(item.localisedName);
      continue;
    }

    totalValue += item.count * commodity.stationSellPrice;
    matchedTons += item.count;
    matchedCommodityNames.push(item.localisedName);

    const localUnitPrice = localUnitPrices[normalizeCommodityName(item.name)]
      ?? localUnitPrices[normalizeCommodityName(item.localisedName)]
      ?? null;
    const unitGain = localUnitPrice === null ? null : commodity.stationSellPrice - localUnitPrice;

    priceLines.push({
      commodityName: item.localisedName,
      count: item.count,
      unitPrice: commodity.stationSellPrice,
      localUnitPrice,
      unitGain,
      unitGainPercent: localUnitPrice && localUnitPrice > 0 && unitGain !== null
        ? (unitGain / localUnitPrice) * 100
        : null,
      totalValue: item.count * commodity.stationSellPrice,
      demand: commodity.demand
    });
  }

  const dataAgeHours = getDataAgeHours(candidate.updatedAt, now);
  const dataFreshness = getDataFreshness(dataAgeHours);
  const lowDemandPenalty = priceLines
    .filter(line => line.demand !== null && line.demand < line.count)
    .reduce((sum, line) => sum + (line.count - (line.demand ?? 0)) * line.unitPrice * 0.1, 0);
  const missingCargoPenalty = missingCommodityNames.length === 0 ? 0 : totalValue * 0.03 + missingCommodityNames.length * 10_000;
  const score = totalValue
    - candidate.distanceLy * 1_500
    - (candidate.distanceFromStarLs ?? 0) * 0.05
    - dataAgePenalty(dataAgeHours)
    - lowDemandPenalty
    - missingCargoPenalty
    + matchedTons * 500;

  return {
    candidate,
    totalValue,
    score,
    matchedTons,
    totalTons,
    matchedCommodityNames,
    missingCommodityNames,
    priceLines,
    dataAgeHours,
    dataFreshness,
    gainVsLocal: localCargoValue === null ? null : totalValue - localCargoValue
  };
}

function isUtilityCargo(item: CargoItem): boolean {
  const normalized = normalizeCommodityName(item.name);
  return normalized === 'drones' || normalized === 'limpet' || normalized === 'limpets';
}

function isLandingPadCompatible(required: LandingPadSize, available: LandingPadSize): boolean {
  if (required === 'Unknown' || available === 'Unknown') return true;
  if (required === 'Small') return available === 'Small' || available === 'Medium' || available === 'Large';
  if (required === 'Medium') return available === 'Medium' || available === 'Large';
  return available === 'Large';
}

function dataAgePenalty(dataAgeHours: number | null): number {
  if (dataAgeHours === null) return 50_000;
  if (dataAgeHours <= 24) return dataAgeHours * 250;
  if (dataAgeHours <= 72) return 6_000 + (dataAgeHours - 24) * 2_000;
  return 1_000_000_000;
}

function getDataFreshness(dataAgeHours: number | null): NearbySellResult['dataFreshness'] {
  if (dataAgeHours === null) return 'unknown';
  if (dataAgeHours <= 24) return 'fresh';
  if (dataAgeHours <= 72) return 'stale';
  return 'old';
}

function getDataAgeHours(updatedAt: string | null, now: Date): number | null {
  if (updatedAt === null) return null;

  const updated = new Date(updatedAt);
  if (Number.isNaN(updated.getTime())) return null;

  return Math.max(0, now.getTime() - updated.getTime()) / 3_600_000;
}
