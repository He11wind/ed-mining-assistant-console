import type { CargoItem, JournalEvent } from './types.js';

interface JournalCargoItem {
  Name?: string;
  Name_Localised?: string;
  Count?: number;
}

export function cargoFromCargoEvent(event: JournalEvent): CargoItem[] {
  const inventory = event.Inventory;
  if (!Array.isArray(inventory)) return [];

  return inventory
    .map((item: JournalCargoItem) => ({
      name: String(item.Name ?? ''),
      localisedName: String(item.Name_Localised ?? item.Name ?? ''),
      count: Number(item.Count ?? 0)
    }))
    .filter(item => item.name && item.count > 0)
    .sort((a, b) => a.localisedName.localeCompare(b.localisedName));
}

export function addCargo(cargo: CargoItem[], name: string, localisedName: string, amount: number): CargoItem[] {
  if (!name || amount <= 0) return cargo;
  const normalized = name.toLowerCase();
  const next = [...cargo];
  const existing = next.find(item => item.name.toLowerCase() === normalized);

  if (existing) {
    existing.count += amount;
    if (localisedName) existing.localisedName = localisedName;
  } else {
    next.push({ name, localisedName: localisedName || name, count: amount });
  }

  return next.filter(item => item.count > 0).sort((a, b) => a.localisedName.localeCompare(b.localisedName));
}

export function removeCargo(cargo: CargoItem[], name: string, amount: number): CargoItem[] {
  if (!name || amount <= 0) return cargo;
  const normalized = name.toLowerCase();
  return cargo
    .map(item => item.name.toLowerCase() === normalized ? { ...item, count: Math.max(0, item.count - amount) } : item)
    .filter(item => item.count > 0)
    .sort((a, b) => a.localisedName.localeCompare(b.localisedName));
}
