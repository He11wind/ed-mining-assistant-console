import type { LandingPadSize } from './types.js';

const smallShips = new Set([
  'sidewinder',
  'eagle',
  'hauler',
  'adder',
  'viper',
  'cobramkiii',
  'cobramkiv',
  'diamondback',
  'diamondbackxl',
  'empirecourier',
  'dolphin',
  'vulture',
  'type6',
  'keelback',
  'aspscout',
  'federationdropship',
  'federationdropshipmkii'
]);

const mediumShips = new Set([
  'python',
  'pythonnx',
  'kraitmkii',
  'kraitlight',
  'ferdelance',
  'mamba',
  'type7',
  'empiretrader',
  'federationgunship',
  'federationassaultship',
  'alliancechieftain',
  'alliancecrusader',
  'alliancechallenger',
  'lynxhighliner',
  'lynxpassengerliner',
  'lynx',
  'mediumtransport01',
  'mandalay',
  'asp'
]);

const largeShips = new Set([
  'anaconda',
  'type9',
  'type9military',
  'type10',
  'federationcorvette',
  'cutter',
  'belugaliner',
  'orca'
]);

function normalizeShipType(shipType: string): string {
  return shipType
    .toLowerCase()
    .replace(/^\$|;$/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function getLandingPadRequired(shipType: string | null): LandingPadSize {
  if (!shipType) return 'Unknown';

  const normalized = normalizeShipType(shipType);

  if (
    normalized.includes('lynx') ||
    normalized.includes('highliner') ||
    normalized.includes('liner')
  ) {
    return 'Medium';
  }

  if (smallShips.has(normalized)) return 'Small';
  if (mediumShips.has(normalized)) return 'Medium';
  if (largeShips.has(normalized)) return 'Large';

  return 'Unknown';
}

const shipDisplayNames = new Map<string, string>([
  ['asp', 'Asp Explorer'],
  ['aspscout', 'Asp Scout'],
  ['mediumtransport01', 'Lynx Highliner'],
  ['lynxhighliner', 'Lynx Highliner'],
  ['lynxpassengerliner', 'Lynx Passenger Liner']
]);

export function getShipDisplayName(shipType: string | null): string | null {
  if (!shipType) return null;
  return shipDisplayNames.get(normalizeShipType(shipType)) ?? shipType;
}
