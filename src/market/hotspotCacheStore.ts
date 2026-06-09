import fs from 'node:fs';
import path from 'node:path';
import type { MiningHotspot } from '../commander/types.js';
import { readJsonFileSafe } from '../core/fileSafeRead.js';
import { normalizeCommodityName } from './marketAnalyzer.js';

const runtimeDirectory = path.resolve('.runtime');
const hotspotCachePath = path.join(runtimeDirectory, 'hotspot-cache.json');

export async function loadHotspotCache(): Promise<MiningHotspot[]> {
  const hotspots = await readJsonFileSafe<MiningHotspot[]>(hotspotCachePath);
  return Array.isArray(hotspots) ? mergeHotspots([], hotspots) : [];
}

export function saveHotspotCache(hotspots: MiningHotspot[]): void {
  fs.mkdirSync(runtimeDirectory, { recursive: true });
  fs.writeFileSync(hotspotCachePath, JSON.stringify(hotspots, null, 2), 'utf8');
}

export function mergeHotspots(existing: MiningHotspot[], incoming: MiningHotspot[]): MiningHotspot[] {
  const byId = new Map<string, MiningHotspot>();

  for (const hotspot of [...existing, ...incoming]) {
    if (!hotspot.commodityName || !hotspot.bodyName) continue;
    byId.set(hotspotId(hotspot), hotspot);
  }

  return [...byId.values()]
    .sort((a, b) => String(a.timestamp ?? '').localeCompare(String(b.timestamp ?? '')))
    .slice(-500);
}

function hotspotId(hotspot: MiningHotspot): string {
  return [
    normalizeCommodityName(hotspot.starSystem ?? ''),
    normalizeCommodityName(hotspot.bodyName),
    normalizeCommodityName(hotspot.ringName ?? ''),
    normalizeCommodityName(hotspot.commodityName)
  ].join(':');
}
