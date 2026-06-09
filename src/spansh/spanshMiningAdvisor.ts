import type { LandingPadSize, NearbySellCandidate } from '../commander/types.js';
import { normalizeCommodityName } from '../market/marketAnalyzer.js';
import type { SpanshMiningRing, SpanshMiningZone } from './spanshMiningSearch.js';

export interface SpanshEconomicTarget {
  commodityName: string;
  hotspotCount: number;
  unitPrice: number;
  demand: number | null;
  stationName: string;
  marketSystem: string;
  marketDistanceLy: number;
  updatedAt: string | null;
  freshness: 'fresh' | 'stale' | 'old' | 'unknown';
}

export interface SpanshMiningZoneAdvice {
  zone: SpanshMiningZone;
  ring: SpanshMiningRing;
  targets: SpanshEconomicTarget[];
  score: number;
  rating: 'excellent' | 'good' | 'moderate' | 'weak' | 'no-market';
}

export function buildSpanshMiningZoneAdvice(
  zones: SpanshMiningZone[],
  candidatesForZone: (zone: SpanshMiningZone) => NearbySellCandidate[],
  requiredLandingPad: LandingPadSize
): SpanshMiningZoneAdvice[] {
  return zones
    .flatMap(zone => zone.rings.map(ring => buildRingAdvice(
      zone,
      ring,
      candidatesForZone(zone),
      requiredLandingPad
    )))
    .sort((a, b) => b.score - a.score);
}

function buildRingAdvice(
  zone: SpanshMiningZone,
  ring: SpanshMiningRing,
  candidates: NearbySellCandidate[],
  requiredLandingPad: LandingPadSize
): SpanshMiningZoneAdvice {
  const usableCandidates = candidates.filter(candidate => landingPadFits(candidate.landingPad, requiredLandingPad));
  const targets = ring.signals
    .map(signal => findBestTarget(signal.name, signal.count, usableCandidates))
    .filter((target): target is SpanshEconomicTarget => target !== null)
    .sort((a, b) => targetScore(b) - targetScore(a));
  const score = calculateZoneScore(zone, ring, targets);

  return {
    zone,
    ring,
    targets,
    score,
    rating: classifyRating(targets, score)
  };
}

function findBestTarget(
  commodityName: string,
  hotspotCount: number,
  candidates: NearbySellCandidate[]
): SpanshEconomicTarget | null {
  const commodityKey = normalizeCommodityName(commodityName);
  let best: SpanshEconomicTarget | null = null;

  for (const candidate of candidates) {
    for (const commodity of candidate.commodities) {
      if (normalizeCommodityName(commodity.name) !== commodityKey
        && normalizeCommodityName(commodity.localisedName) !== commodityKey) continue;
      if (commodity.stationSellPrice <= 0) continue;

      const target: SpanshEconomicTarget = {
        commodityName,
        hotspotCount,
        unitPrice: commodity.stationSellPrice,
        demand: commodity.demand,
        stationName: candidate.stationName,
        marketSystem: candidate.starSystem,
        marketDistanceLy: candidate.distanceLy,
        updatedAt: candidate.updatedAt,
        freshness: freshness(candidate.updatedAt)
      };

      if (!best || targetScore(target) > targetScore(best)) best = target;
    }
  }

  return best;
}

function calculateZoneScore(
  zone: SpanshMiningZone,
  ring: SpanshMiningRing,
  targets: SpanshEconomicTarget[]
): number {
  if (targets.length === 0) return ring.signalCount * 100 - zone.distanceLy;

  const economicValue = targets
    .slice(0, 3)
    .reduce((sum, target, index) => sum + targetScore(target) / (index + 1), 0);
  const arrivalPenalty = Math.min(0.35, (zone.distanceToArrivalLs ?? 0) / 100_000);
  const travelPenalty = Math.min(0.35, zone.distanceLy / 600);
  return economicValue * (1 - arrivalPenalty - travelPenalty);
}

function targetScore(target: SpanshEconomicTarget): number {
  const freshnessFactor = target.freshness === 'fresh'
    ? 1
    : target.freshness === 'stale'
      ? 0.82
      : target.freshness === 'old'
        ? 0.45
        : 0.65;
  const demandFactor = target.demand === null
    ? 0.85
    : target.demand >= 1_000
      ? 1
      : target.demand >= 100
        ? 0.9
        : 0.7;
  const hotspotFactor = 1 + Math.min(10, target.hotspotCount) * 0.06;
  const marketTravelFactor = Math.max(0.65, 1 - target.marketDistanceLy / 300);
  return target.unitPrice * freshnessFactor * demandFactor * hotspotFactor * marketTravelFactor;
}

function classifyRating(
  targets: SpanshEconomicTarget[],
  score: number
): SpanshMiningZoneAdvice['rating'] {
  if (targets.length === 0) return 'no-market';
  if (score >= 550_000) return 'excellent';
  if (score >= 280_000) return 'good';
  if (score >= 120_000) return 'moderate';
  return 'weak';
}

function freshness(updatedAt: string | null): SpanshEconomicTarget['freshness'] {
  if (!updatedAt) return 'unknown';
  const timestamp = Date.parse(updatedAt);
  if (!Number.isFinite(timestamp)) return 'unknown';
  const ageHours = (Date.now() - timestamp) / 3_600_000;
  if (ageHours <= 24) return 'fresh';
  if (ageHours <= 72) return 'stale';
  return 'old';
}

function landingPadFits(available: LandingPadSize, required: LandingPadSize): boolean {
  if (required === 'Unknown' || available === 'Unknown') return true;
  const rank: Record<LandingPadSize, number> = {
    Unknown: 0,
    Small: 1,
    Medium: 2,
    Large: 3
  };
  return rank[available] >= rank[required];
}
