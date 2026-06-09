import path from 'node:path';
import type { CargoItem } from '../commander/types.js';
import { readJsonFileSafe } from '../core/fileSafeRead.js';

type CargoJsonItem = {
  Name?: string;
  Name_Localised?: string;
  Count?: number;
  Stolen?: number;
};

type CargoJson = {
  timestamp?: string;
  event?: string;
  Vessel?: string;
  Count?: number;
  Inventory?: CargoJsonItem[];
};

export async function readCargoJson(journalDir: string): Promise<CargoItem[] | null> {
  const cargoPath = path.join(journalDir, 'Cargo.json');
  const parsed = await readJsonFileSafe<CargoJson>(cargoPath);

  if (parsed === null) return null;
  if (!Array.isArray(parsed.Inventory)) return [];

  return parsed.Inventory
    .filter(item => typeof item.Name === 'string' && typeof item.Count === 'number' && item.Count > 0)
    .map(item => ({
      name: item.Name as string,
      localisedName: item.Name_Localised || formatCommodityName(item.Name as string),
      count: item.Count as number
    }))
    .sort((a, b) => a.localisedName.localeCompare(b.localisedName));
}

function formatCommodityName(name: string): string {
  if (name.toLowerCase() === 'drones') return 'Limpet';

  return name
    .split('_')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
