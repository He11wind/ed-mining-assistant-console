import { normalizeCommodityName } from './marketAnalyzer.js';

const newPilotZoneSystems = new Set([
  'arapahoma',
  'azoth',
  'dromi',
  'hip97950',
  'liafail',
  'matet',
  'ngunabozho',
  'orna',
  'otegine',
  'sharur',
  'tarnkappe',
  'tyet',
  'wolfsegen'
]);

export function isNewPilotZoneSystem(starSystem: string | null | undefined): boolean {
  if (!starSystem) return false;
  return newPilotZoneSystems.has(normalizeCommodityName(starSystem));
}
