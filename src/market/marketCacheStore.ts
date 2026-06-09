import fs from 'node:fs';
import path from 'node:path';
import type { MarketState, NearbySellCommodity } from '../commander/types.js';
import { readJsonFileSafe } from '../core/fileSafeRead.js';
import type { CachedStationMarket, EddnMarketCacheSnapshot } from './eddnMarketCache.js';

const cacheDirectory = path.resolve('.runtime');
const cachePath = path.join(cacheDirectory, 'market-cache.json');

export async function loadMarketCacheSnapshot(): Promise<EddnMarketCacheSnapshot | null> {
  return readJsonFileSafe<EddnMarketCacheSnapshot>(cachePath);
}

export function saveMarketCacheSnapshot(snapshot: EddnMarketCacheSnapshot): void {
  fs.mkdirSync(cacheDirectory, { recursive: true });
  fs.writeFileSync(cachePath, JSON.stringify(snapshot, null, 2), 'utf8');
}

export function marketStateToCachedStationMarket(market: MarketState, landingPad: CachedStationMarket['landingPad']): CachedStationMarket | null {
  if (!market.stationName || !market.starSystem || market.items.length === 0) return null;

  return {
    stationName: market.stationName,
    starSystem: market.starSystem,
    landingPad,
    updatedAt: market.timestamp,
    commodities: market.items.map(item => ({
      name: item.name,
      localisedName: item.localisedName,
      stationSellPrice: item.stationSellPrice,
      demand: item.demand
    })).filter(hasUsefulPrice)
  };
}

function hasUsefulPrice(commodity: NearbySellCommodity): boolean {
  return commodity.stationSellPrice > 0;
}
