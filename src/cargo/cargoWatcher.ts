import path from 'node:path';
import chokidar from 'chokidar';
import type { CargoItem } from '../commander/types.js';
import { readCargoJson } from './cargoFileReader.js';

export interface CargoWatchOptions {
  journalDirectory: string;
  pollIntervalMs?: number;
  onCargo: (cargo: CargoItem[]) => void;
  onError: (error: Error) => void;
}

export async function watchCargo(options: CargoWatchOptions): Promise<void> {
  const cargoPath = path.join(options.journalDirectory, 'Cargo.json');

  await emitCargoIfAvailable(options);

  const watcher = chokidar.watch(cargoPath, {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 }
  });

  watcher.on('add', () => void emitCargoIfAvailable(options));
  watcher.on('change', () => void emitCargoIfAvailable(options));
  watcher.on('error', error => options.onError(error as Error));

  if (options.pollIntervalMs && options.pollIntervalMs > 0) {
    setInterval(() => void emitCargoIfAvailable(options), options.pollIntervalMs);
  }
}

async function emitCargoIfAvailable(options: CargoWatchOptions): Promise<void> {
  try {
    const cargo = await readCargoJson(options.journalDirectory);
    if (cargo !== null) options.onCargo(cargo);
  } catch (error) {
    options.onError(error as Error);
  }
}
