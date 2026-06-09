import type {
  MiningRecommendationLine,
  MiningRecommendationState,
  MiningHotspot,
  MiningTools,
  NearbySellCandidate
} from '../commander/types.js';
import { normalizeCommodityName } from './marketAnalyzer.js';

const profitableMiningCommodities = new Map<string, string>([
  ['platinum', 'Platinum'],
  ['painite', 'Painite'],
  ['monazite', 'Monazite'],
  ['osmium', 'Osmium'],
  ['lowtemperaturediamond', 'Low Temperature Diamonds'],
  ['alexandrite', 'Alexandrite'],
  ['musgravite', 'Musgravite'],
  ['serendibite', 'Serendibite'],
  ['rhodplumsite', 'Rhodplumsite'],
  ['grandidierite', 'Grandidierite'],
  ['voidopals', 'Void Opals'],
  ['bromellite', 'Bromellite'],
  ['tritium', 'Tritium'],
  ['gold', 'Gold'],
  ['silver', 'Silver']
]);

export interface MiningAdvisorOptions {
  maxDistanceLy?: number;
  currentSystem?: string | null;
  knownHotspots?: MiningHotspot[];
  now?: Date;
}

export function buildMiningRecommendations(
  tools: MiningTools,
  candidates: NearbySellCandidate[] | null,
  options: MiningAdvisorOptions = {}
): MiningRecommendationState {
  const maxDistanceLy = options.maxDistanceLy ?? 30;
  const missingTools = getMissingMiningTools(tools);
  const shipReady = missingTools.length === 0;

  if (candidates === null) {
    return { maxDistanceLy, status: 'not-configured', shipReady, missingTools, recommended: [] };
  }

  const recommendations = rankMiningCommodities(candidates, maxDistanceLy, options.now ?? new Date())
    .map(line => ({
      ...line,
      miningLocation: findMiningLocation(line.commodityName, options.knownHotspots ?? [], options.currentSystem ?? null)
    }));
  if (recommendations.length === 0) {
    return { maxDistanceLy, status: 'no-market-data', shipReady, missingTools, recommended: [] };
  }

  return {
    maxDistanceLy,
    status: 'ready',
    shipReady,
    missingTools,
    recommended: recommendations.slice(0, 5)
  };
}

function rankMiningCommodities(
  candidates: NearbySellCandidate[],
  maxDistanceLy: number,
  now: Date
): MiningRecommendationLine[] {
  const bestByCommodity = new Map<string, MiningRecommendationLine & { score: number }>();

  for (const candidate of candidates) {
    if (candidate.distanceLy > maxDistanceLy) continue;

    for (const commodity of candidate.commodities) {
      const commodityKey = normalizeCommodityName(commodity.name);
      const localisedKey = normalizeCommodityName(commodity.localisedName);
      const displayName = profitableMiningCommodities.get(commodityKey)
        ?? profitableMiningCommodities.get(localisedKey);

      if (!displayName || commodity.stationSellPrice <= 0) continue;

      const dataAgeHours = getDataAgeHours(candidate.updatedAt, now);
      const dataFreshness = getDataFreshness(dataAgeHours);
      if (dataFreshness === 'old') continue;

      const score = commodity.stationSellPrice
        - candidate.distanceLy * 500
        - dataAgePenalty(dataAgeHours)
        + Math.min(commodity.demand ?? 0, 500) * 10;

      const previous = bestByCommodity.get(displayName);
      if (!previous || score > previous.score) {
        bestByCommodity.set(displayName, {
          commodityName: displayName,
          bestUnitPrice: commodity.stationSellPrice,
          demand: commodity.demand,
          stationName: candidate.stationName,
          starSystem: candidate.starSystem,
          distanceLy: candidate.distanceLy,
          dataAgeHours,
          dataFreshness,
          miningLocation: null,
          score
        });
      }
    }
  }

  return [...bestByCommodity.values()]
    .sort((a, b) => b.score - a.score)
    .map(({ score: _score, ...line }) => line);
}

function findMiningLocation(
  commodityName: string,
  hotspots: MiningHotspot[],
  currentSystem: string | null
): MiningHotspot | null {
  const matching = hotspots.filter(hotspot => normalizeCommodityName(hotspot.commodityName) === normalizeCommodityName(commodityName));
  if (matching.length === 0) return null;

  return matching.find(hotspot => currentSystem !== null && hotspot.starSystem === currentSystem)
    ?? matching[matching.length - 1]
    ?? null;
}

function getMissingMiningTools(tools: MiningTools): string[] {
  const missing: string[] = [];
  const hasExtractor = tools.miningLaser
    || tools.abrasionBlaster
    || tools.subSurfaceDisplacementMissile
    || tools.seismicChargeLauncher;

  if (!hasExtractor) missing.push('Mining weapon');
  if (!tools.refinery) missing.push('Refinery');
  if (!tools.prospectorLimpetController) missing.push('Prospector Controller');
  if (!tools.collectorLimpetController) missing.push('Collector Controller');
  if (!tools.detailedSurfaceScanner) missing.push('Detailed Surface Scanner');

  return missing;
}

function dataAgePenalty(dataAgeHours: number | null): number {
  if (dataAgeHours === null) return 25_000;
  if (dataAgeHours <= 24) return dataAgeHours * 100;
  if (dataAgeHours <= 72) return 2_400 + (dataAgeHours - 24) * 1_000;
  return 1_000_000_000;
}

function getDataAgeHours(updatedAt: string | null, now: Date): number | null {
  if (updatedAt === null) return null;
  const updated = new Date(updatedAt);
  if (Number.isNaN(updated.getTime())) return null;
  return Math.max(0, now.getTime() - updated.getTime()) / 3_600_000;
}

function getDataFreshness(dataAgeHours: number | null): MiningRecommendationLine['dataFreshness'] {
  if (dataAgeHours === null) return 'unknown';
  if (dataAgeHours <= 24) return 'fresh';
  if (dataAgeHours <= 72) return 'stale';
  return 'old';
}
