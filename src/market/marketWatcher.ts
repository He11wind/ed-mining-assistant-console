import path from 'node:path';
import chokidar from 'chokidar';
import type { MarketState } from '../commander/types.js';
import { readMarketJson } from './marketFileReader.js';

export interface MarketWatchOptions {
  journalDirectory: string;
  pollIntervalMs?: number;
  onMarket: (market: MarketState) => void;
  onError: (error: Error) => void;
}

export async function watchMarket(options: MarketWatchOptions): Promise<void> {
  const marketPath = path.join(options.journalDirectory, 'Market.json');

  await emitMarketIfAvailable(options);

  const watcher = chokidar.watch(marketPath, {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 }
  });

  watcher.on('add', () => void emitMarketIfAvailable(options));
  watcher.on('change', () => void emitMarketIfAvailable(options));
  watcher.on('error', error => options.onError(error as Error));

  if (options.pollIntervalMs && options.pollIntervalMs > 0) {
    setInterval(() => void emitMarketIfAvailable(options), options.pollIntervalMs);
  }
}

async function emitMarketIfAvailable(options: MarketWatchOptions): Promise<void> {
  try {
    const market = await readMarketJson(options.journalDirectory);
    if (market !== null) options.onMarket(market);
  } catch (error) {
    options.onError(error as Error);
  }
}
