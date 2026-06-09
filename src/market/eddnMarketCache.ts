import type { LandingPadSize, NearbySellCandidate, NearbySellCommodity } from '../commander/types.js';
import { calculateDistanceLy } from './distanceCalculator.js';

export interface CachedStationMarket {
  stationName: string;
  starSystem: string;
  landingPad: LandingPadSize;
  updatedAt: string | null;
  commodities: NearbySellCommodity[];
}

export interface EddnMarketCacheStats {
  stationMarkets: number;
  systemCoordinates: number;
}

export interface EddnMarketCachePruneResult {
  removedStationMarkets: number;
  keptStationMarkets: number;
}

export interface EddnMarketCacheSnapshot {
  stationMarkets: CachedStationMarket[];
  systemCoordinates: Array<{ systemName: string; starPos: [number, number, number] }>;
}

export class EddnMarketCache {
  private readonly stationMarkets = new Map<string, CachedStationMarket>();
  private readonly systemCoordinates = new Map<string, [number, number, number]>();

  updateSystemCoordinates(systemName: string, starPos: [number, number, number]): void {
    this.systemCoordinates.set(normalizeKey(systemName), starPos);
  }

  updateStationMarket(market: CachedStationMarket): void {
    const commodities = market.commodities.filter(commodity => isMiningCommodity(
      commodity.name,
      commodity.localisedName
    ));
    if (commodities.length === 0) return;
    this.stationMarkets.set(stationKey(market.starSystem, market.stationName), {
      ...market,
      commodities
    });
  }

  getSystemCoordinates(systemName: string | null | undefined): [number, number, number] | null {
    if (!systemName) return null;
    return this.systemCoordinates.get(normalizeKey(systemName)) ?? null;
  }

  loadSnapshot(snapshot: EddnMarketCacheSnapshot): void {
    for (const market of snapshot.stationMarkets) {
      this.updateStationMarket(market);
    }

    for (const coordinates of snapshot.systemCoordinates) {
      this.updateSystemCoordinates(coordinates.systemName, coordinates.starPos);
    }
  }

  snapshot(): EddnMarketCacheSnapshot {
    return {
      stationMarkets: [...this.stationMarkets.values()],
      systemCoordinates: [...this.systemCoordinates.entries()].map(([systemName, starPos]) => ({ systemName, starPos }))
    };
  }

  buildCandidates(currentStarPos: [number, number, number] | null, maxDistanceLy: number): NearbySellCandidate[] | null {
    if (this.stationMarkets.size === 0) return null;
    if (currentStarPos === null) return [];

    const candidates: NearbySellCandidate[] = [];

    for (const market of this.stationMarkets.values()) {
      const coordinates = this.systemCoordinates.get(normalizeKey(market.starSystem));
      if (!coordinates) continue;

      const distanceLy = calculateDistanceLy(currentStarPos, coordinates);
      if (distanceLy > maxDistanceLy) continue;

      candidates.push({
        stationName: market.stationName,
        starSystem: market.starSystem,
        distanceLy,
        distanceFromStarLs: null,
        landingPad: market.landingPad,
        updatedAt: market.updatedAt,
        commodities: market.commodities
      });
    }

    return candidates;
  }

  stats(): EddnMarketCacheStats {
    return {
      stationMarkets: this.stationMarkets.size,
      systemCoordinates: this.systemCoordinates.size
    };
  }

  pruneStationMarketsOlderThan(maxAgeHours: number, now = new Date()): EddnMarketCachePruneResult {
    let removedStationMarkets = 0;
    const maxAgeMs = maxAgeHours * 3_600_000;

    for (const [key, market] of this.stationMarkets.entries()) {
      if (market.updatedAt === null) {
        this.stationMarkets.delete(key);
        removedStationMarkets += 1;
        continue;
      }

      const updatedAt = new Date(market.updatedAt);
      if (Number.isNaN(updatedAt.getTime()) || now.getTime() - updatedAt.getTime() > maxAgeMs) {
        this.stationMarkets.delete(key);
        removedStationMarkets += 1;
      }
    }

    return {
      removedStationMarkets,
      keptStationMarkets: this.stationMarkets.size
    };
  }
}

const miningCommodityNames = new Set([
  'alexandrite',
  'benitoite',
  'bertrandite',
  'bromellite',
  'cobalt',
  'coltan',
  'gallite',
  'gold',
  'grandidierite',
  'hydrogenperoxide',
  'indite',
  'lepidolite',
  'liquidoxygen',
  'lithiumhydroxide',
  'lowtemperaturediamond',
  'lowtemperaturediamonds',
  'methaneclathrate',
  'methanolmonohydratecrystals',
  'monazite',
  'musgravite',
  'osmium',
  'painite',
  'palladium',
  'platinum',
  'praseodymium',
  'rhodplumsite',
  'rutile',
  'samarium',
  'serendibite',
  'silver',
  'tritium',
  'uraninite',
  'voidopal',
  'voidopals',
  'water'
]);

function isMiningCommodity(name: string, localisedName: string): boolean {
  return miningCommodityNames.has(normalizeKey(name))
    || miningCommodityNames.has(normalizeKey(localisedName));
}

function stationKey(systemName: string, stationName: string): string {
  return `${normalizeKey(systemName)}:${normalizeKey(stationName)}`;
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}
