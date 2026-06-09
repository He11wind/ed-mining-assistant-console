import fs from 'node:fs';
import path from 'node:path';
import { readJsonFileSafe } from '../core/fileSafeRead.js';
import type { SpanshMiningSearchResult } from './spanshMiningSearch.js';

const runtimeDirectory = path.resolve('.runtime');
const cachePath = path.join(runtimeDirectory, 'spansh-mining-zones.json');

export async function loadSpanshMiningCache(): Promise<SpanshMiningSearchResult | null> {
  const parsed = await readJsonFileSafe<SpanshMiningSearchResult>(cachePath);
  if (!parsed || !Array.isArray(parsed.zones) || !Array.isArray(parsed.originPosition)) return null;
  return {
    ...parsed,
    minRangeLy: typeof parsed.minRangeLy === 'number' ? parsed.minRangeLy : 0,
    zones: parsed.zones.filter(zone => Array.isArray(zone.systemPosition) && zone.systemPosition.length === 3)
  };
}

export function saveSpanshMiningCache(result: SpanshMiningSearchResult): void {
  fs.mkdirSync(runtimeDirectory, { recursive: true });
  fs.writeFileSync(cachePath, JSON.stringify(result, null, 2), 'utf8');
}
