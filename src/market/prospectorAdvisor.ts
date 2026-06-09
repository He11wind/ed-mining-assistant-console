import type {
  NearbySellCandidate,
  ProspectedAsteroidState,
  ProspectorAssessmentLine,
  ProspectorAssessmentState
} from '../commander/types.js';
import { normalizeCommodityName } from './marketAnalyzer.js';

export function buildProspectorAssessment(
  prospect: ProspectedAsteroidState | null,
  candidates: NearbySellCandidate[] | null,
  maxDistanceLy = 30,
  referenceUnitPrices: Record<string, number> = {}
): ProspectorAssessmentState {
  if (prospect === null) {
    return { status: 'none', action: 'unknown', score: null, reason: null, bestLines: [] };
  }

  const lines = prospect.materials
    .map(material => assessMaterial(material, candidates, maxDistanceLy, referenceUnitPrices))
    .sort((a, b) => (b.valueIndex ?? 0) - (a.valueIndex ?? 0));

  const motherlodeReferencePrice = prospect.motherlodeMaterial
    ? findReferencePriceByNames([prospect.motherlodeMaterial], referenceUnitPrices)
    : null;
  const hasHighValueMotherlode = motherlodeReferencePrice !== null && motherlodeReferencePrice >= 90_000;

  if (hasHighValueMotherlode) {
    return {
      status: 'ready',
      action: 'mine',
      score: motherlodeReferencePrice,
      reason: `valuable motherlode: ${prospect.motherlodeMaterial}`,
      bestLines: lines.slice(0, 4)
    };
  }

  if (lines.length === 0) {
    return {
      status: candidates === null ? 'no-market-data' : 'ready',
      action: 'skip',
      score: 0,
      reason: 'no valuable material detected',
      bestLines: []
    };
  }

  const score = Math.round(lines.reduce((sum, line) => sum + (line.valueIndex ?? 0), 0));
  const hasMineMaterial = lines.some(line => line.action === 'mine');
  const hasConsiderMaterial = lines.some(line => line.action === 'consider');
  const content = (prospect.content ?? '').toLowerCase();

  if (score >= 60_000 || hasMineMaterial || (content === 'high' && score >= 35_000)) {
    return {
      status: 'ready',
      action: 'mine',
      score,
      reason: 'good asteroid value',
      bestLines: lines.slice(0, 4)
    };
  }

  if (score >= 25_000 || hasConsiderMaterial) {
    return {
      status: 'ready',
      action: 'consider',
      score,
      reason: 'acceptable if you are filling space',
      bestLines: lines.slice(0, 4)
    };
  }

  return {
    status: 'ready',
    action: 'skip',
    score,
    reason: 'low expected value',
    bestLines: lines.slice(0, 4)
  };
}

const fallbackReferencePrices = new Map<string, number>([
  ['monazite', 195_000],
  ['musgravite', 180_000],
  ['lowtemperaturediamond', 120_000],
  ['lowtemperaturediamonds', 120_000],
  ['lowtempdiamonds', 120_000],
  ['rhodplumsite', 120_000],
  ['grandidierite', 110_000],
  ['alexandrite', 100_000],
  ['serendibite', 95_000],
  ['voidopals', 90_000],
  ['painite', 48_000],
  ['platinum', 57_000],
  ['tritium', 51_000],
  ['osmium', 44_000],
  ['bromellite', 36_000],
  ['silver', 36_000],
  ['gold', 50_000]
]);

const topTierMaterials = new Set([
  'monazite',
  'musgravite',
  'lowtemperaturediamond',
  'lowtemperaturediamonds',
  'lowtempdiamonds',
  'rhodplumsite',
  'grandidierite',
  'alexandrite',
  'serendibite',
  'voidopals'
]);

function assessMaterial(
  material: ProspectedAsteroidState['materials'][number],
  candidates: NearbySellCandidate[] | null,
  maxDistanceLy: number,
  referenceUnitPrices: Record<string, number>
): ProspectorAssessmentLine {
  const bestMarket = findBestMarket(material, candidates, maxDistanceLy);
  const bestUnitPrice = bestMarket?.unitPrice ?? null;
  const referenceUnitPrice = findReferencePrice(material, referenceUnitPrices);
  const valueIndex = referenceUnitPrice === null ? null : Math.round(referenceUnitPrice * material.proportion / 100);

  return {
    commodityName: material.localisedName || material.name,
    action: materialAction(material, referenceUnitPrice, valueIndex),
    proportion: material.proportion,
    note: materialNote(material, referenceUnitPrice),
    referenceUnitPrice,
    bestUnitPrice,
    valueIndex,
    stationName: bestMarket?.stationName ?? null,
    starSystem: bestMarket?.starSystem ?? null,
    distanceLy: bestMarket?.distanceLy ?? null
  };
}

function materialNote(
  material: ProspectedAsteroidState['materials'][number],
  referenceUnitPrice: number | null
): string | null {
  if (isTopTierMaterial(material) && material.proportion > 0 && material.proportion < 8) {
    return 'trace amount, likely laser only';
  }

  if (referenceUnitPrice !== null && referenceUnitPrice >= 50_000 && material.proportion >= 5 && material.proportion < 10) {
    return 'low concentration, can still pay in bulk';
  }

  if (material.proportion >= 20) return 'strong concentration';
  return null;
}

function materialAction(
  material: ProspectedAsteroidState['materials'][number],
  referenceUnitPrice: number | null,
  valueIndex: number | null
): ProspectorAssessmentLine['action'] {
  if (referenceUnitPrice === null || valueIndex === null) return 'unknown';
  const proportion = material.proportion;
  const topTier = isTopTierMaterial(material);

  if (topTier && proportion >= 8) return 'mine';
  if (topTier && proportion >= 2) return 'consider';
  if (referenceUnitPrice >= 50_000 && proportion >= 15) return 'mine';
  if (referenceUnitPrice >= 50_000 && proportion >= 5) return 'consider';
  if (valueIndex >= 20_000 || (referenceUnitPrice >= 90_000 && proportion >= 8)) return 'mine';
  if (valueIndex >= 6_000 || (referenceUnitPrice >= 40_000 && proportion >= 8)) return 'consider';
  return 'skip';
}

function isTopTierMaterial(material: ProspectedAsteroidState['materials'][number]): boolean {
  return topTierMaterials.has(normalizeCommodityName(material.name))
    || topTierMaterials.has(normalizeCommodityName(material.localisedName));
}

function findReferencePrice(
  material: ProspectedAsteroidState['materials'][number],
  referenceUnitPrices: Record<string, number>
): number | null {
  return findReferencePriceByNames([material.name, material.localisedName], referenceUnitPrices);
}

function findReferencePriceByNames(
  names: string[],
  referenceUnitPrices: Record<string, number>
): number | null {
  const keys = names.map(normalizeCommodityName);

  for (const key of keys) {
    const price = referenceUnitPrices[key] ?? fallbackReferencePrices.get(key);
    if (typeof price === 'number' && price > 0) return price;
  }

  return null;
}

function findBestMarket(
  material: ProspectedAsteroidState['materials'][number],
  candidates: NearbySellCandidate[] | null,
  maxDistanceLy: number
): { unitPrice: number; stationName: string; starSystem: string; distanceLy: number } | null {
  if (candidates === null) return null;

  const names = new Set([
    normalizeCommodityName(material.name),
    normalizeCommodityName(material.localisedName)
  ]);

  let best: { unitPrice: number; stationName: string; starSystem: string; distanceLy: number } | null = null;

  for (const candidate of candidates) {
    if (candidate.distanceLy > maxDistanceLy) continue;

    for (const commodity of candidate.commodities) {
      if (!names.has(normalizeCommodityName(commodity.name)) && !names.has(normalizeCommodityName(commodity.localisedName))) continue;
      if (commodity.stationSellPrice <= 0) continue;

      if (!best || commodity.stationSellPrice > best.unitPrice) {
        best = {
          unitPrice: commodity.stationSellPrice,
          stationName: candidate.stationName,
          starSystem: candidate.starSystem,
          distanceLy: candidate.distanceLy
        };
      }
    }
  }

  return best;
}
