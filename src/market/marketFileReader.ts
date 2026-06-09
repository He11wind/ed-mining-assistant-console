import path from 'node:path';
import type { MarketItem, MarketState } from '../commander/types.js';
import { emptyMarketState } from '../commander/defaultState.js';
import { readJsonFileSafe } from '../core/fileSafeRead.js';

type MarketJsonItem = {
  Name?: string;
  Name_Localised?: string;
  BuyPrice?: number;
  SellPrice?: number;
  MeanPrice?: number;
  Demand?: number;
};

type MarketJson = {
  timestamp?: string;
  event?: string;
  MarketID?: number;
  StationName?: string;
  StarSystem?: string;
  Items?: MarketJsonItem[];
};

export async function readMarketJson(journalDir: string): Promise<MarketState | null> {
  const marketPath = path.join(journalDir, 'Market.json');
  const parsed = await readJsonFileSafe<MarketJson>(marketPath);

  if (parsed === null) return null;

  return {
    ...emptyMarketState(),
    marketId: typeof parsed.MarketID === 'number' ? parsed.MarketID : null,
    stationName: typeof parsed.StationName === 'string' ? parsed.StationName : null,
    starSystem: typeof parsed.StarSystem === 'string' ? parsed.StarSystem : null,
    timestamp: typeof parsed.timestamp === 'string' ? parsed.timestamp : null,
    items: Array.isArray(parsed.Items) ? parsed.Items.map(readMarketItem).filter(isMarketItem) : []
  };
}

function readMarketItem(item: MarketJsonItem): MarketItem | null {
  if (typeof item.Name !== 'string') return null;

  return {
    name: item.Name,
    localisedName: item.Name_Localised || formatCommodityName(item.Name),
    stationBuyPrice: typeof item.BuyPrice === 'number' ? item.BuyPrice : 0,
    stationSellPrice: typeof item.SellPrice === 'number' ? item.SellPrice : 0,
    meanPrice: typeof item.MeanPrice === 'number' ? item.MeanPrice : null,
    demand: typeof item.Demand === 'number' ? item.Demand : null
  };
}

function isMarketItem(item: MarketItem | null): item is MarketItem {
  return item !== null;
}

function formatCommodityName(name: string): string {
  return name
    .split('_')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
