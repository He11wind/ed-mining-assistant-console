import type { CargoItem, CargoMarketLine, MarketState } from '../commander/types.js';

const highPriorityMining = new Set(['platinum', 'painite', 'monazite', 'osmium']);
const mediumPriorityMining = new Set(['gold']);
const lowPriorityMining = new Set(['silver', 'bertrandite', 'gallite', 'lepidolite', 'indite', 'samarium', 'uraninite']);
const utilityCargo = new Set(['drones', 'limpet', 'limpets']);

export function analyzeLocalCargoMarket(cargo: CargoItem[], market: MarketState): MarketState {
  const itemsByName = new Map<string, MarketState['items'][number]>();
  for (const item of market.items) {
    itemsByName.set(normalizeCommodityName(item.name), item);
    itemsByName.set(normalizeCommodityName(item.localisedName), item);
  }

  const cargoLines: CargoMarketLine[] = cargo.map(item => {
    const marketItem = findMarketItem(item, itemsByName);
    const unitSellPrice = marketItem?.stationSellPrice ?? 0;
    const sellable = marketItem !== null && unitSellPrice > 0;
    const miningPriority = getMiningPriority(item);
    const meanPrice = marketItem?.meanPrice && marketItem.meanPrice > 0 ? marketItem.meanPrice : null;

    return {
      cargo: item,
      marketItem,
      unitSellPrice,
      meanPrice,
      priceVsMeanPercent: meanPrice ? ((unitSellPrice - meanPrice) / meanPrice) * 100 : null,
      demand: marketItem?.demand ?? null,
      totalValue: sellable ? item.count * unitSellPrice : 0,
      sellable,
      miningPriority,
      localAdvice: getLocalAdvice(sellable, miningPriority, unitSellPrice, meanPrice)
    };
  });

  return {
    ...market,
    cargoLines,
    cargoLocalValue: cargoLines.reduce((sum, line) => sum + line.totalValue, 0)
  };
}

export function normalizeCommodityName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findMarketItem(item: CargoItem, itemsByName: Map<string, MarketState['items'][number]>): MarketState['items'][number] | null {
  return itemsByName.get(normalizeCommodityName(item.name))
    ?? itemsByName.get(normalizeCommodityName(item.localisedName))
    ?? null;
}

function getMiningPriority(item: CargoItem): CargoMarketLine['miningPriority'] {
  const names = [normalizeCommodityName(item.name), normalizeCommodityName(item.localisedName)];

  if (names.some(name => utilityCargo.has(name))) return 'Utility';
  if (names.some(name => highPriorityMining.has(name))) return 'High';
  if (names.some(name => mediumPriorityMining.has(name))) return 'Medium';
  if (names.some(name => lowPriorityMining.has(name))) return 'Low';
  return 'Unknown';
}

function getLocalAdvice(sellable: boolean, priority: CargoMarketLine['miningPriority'], unitSellPrice: number, meanPrice: number | null): string {
  if (sellable && meanPrice !== null && unitSellPrice >= meanPrice * 1.1) return 'prezzo locale buono: vendere qui ha senso';
  if (sellable && meanPrice !== null && unitSellPrice < meanPrice * 0.85) return 'prezzo locale sotto media: meglio cercare entro 30 LY quando disponibile';
  if (sellable) return 'vendibile qui';
  if (priority === 'High') return 'minerale alto valore: tienilo per una vendita migliore';
  if (priority === 'Medium') return 'minerale medio valore: tienilo se hai spazio';
  if (priority === 'Low') return 'minerale basso valore: sacrificabile se serve spazio';
  if (priority === 'Utility') return 'utility cargo: valuta se vendere/scaricare solo se hai troppi limpet';
  return 'non prezzato qui: tieni finche serve analisi mercato';
}
