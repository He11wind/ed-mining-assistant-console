import type { MiningTools } from './types.js';
import { emptyMiningTools } from './defaultState.js';

interface LoadoutModule {
  Slot?: string;
  Item?: string;
  On?: boolean;
  Priority?: number;
}

export function detectMiningTools(modules: unknown): MiningTools {
  const tools = emptyMiningTools();
  if (!Array.isArray(modules)) return tools;

  for (const module of modules as LoadoutModule[]) {
    const item = String(module.Item ?? '').toLowerCase();
    const isMiningMultiLimpet = item.includes('multidronecontrol_mining');

    if (item.includes('mininglaser')) tools.miningLaser = true;
    if (item.includes('mining_abrblstr') || item.includes('abrasion')) tools.abrasionBlaster = true;
    if (item.includes('mining_subsurfdispmisle') || item.includes('subsurface')) tools.subSurfaceDisplacementMissile = true;
    if (item.includes('mining_seismchrgwarhd') || item.includes('seismic')) tools.seismicChargeLauncher = true;
    if (isMiningMultiLimpet || item.includes('prospector')) tools.prospectorLimpetController = true;
    if (isMiningMultiLimpet || item.includes('collection')) tools.collectorLimpetController = true;
    if (item.includes('detailedsurfacescanner')) tools.detailedSurfaceScanner = true;
    if (item.includes('int_refinery')) tools.refinery = true;
  }

  return tools;
}

export function estimateCargoCapacityFromModules(modules: unknown): number | null {
  if (!Array.isArray(modules)) return null;

  let capacity = 0;
  for (const module of modules as LoadoutModule[]) {
    const item = String(module.Item ?? '').toLowerCase();
    const match = item.match(/cargorack_size(\d+)_class(\d+)/);
    if (!match) continue;

    const size = Number(match[1]);
    const rackCapacity = cargoRackCapacityBySize(size);
    capacity += rackCapacity;
  }

  return capacity > 0 ? capacity : null;
}

function cargoRackCapacityBySize(size: number): number {
  switch (size) {
    case 1: return 2;
    case 2: return 4;
    case 3: return 8;
    case 4: return 16;
    case 5: return 32;
    case 6: return 64;
    case 7: return 128;
    case 8: return 256;
    default: return 0;
  }
}
