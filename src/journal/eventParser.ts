import type { CommanderState, JournalEvent } from '../commander/types.js';
import { cargoFromCargoEvent, addCargo, removeCargo } from '../commander/cargoTracker.js';
import { detectMiningTools, estimateCargoCapacityFromModules } from '../commander/miningToolDetector.js';
import { getLandingPadRequired, getShipDisplayName } from '../commander/shipMapper.js';

export function parseJournalLine(line: string): JournalEvent | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed) as JournalEvent;
    return typeof parsed.event === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function applyJournalEvent(state: CommanderState, event: JournalEvent): CommanderState {
  const next: CommanderState = {
    ...state,
    ship: { ...state.ship, miningTools: { ...state.ship.miningTools } },
    cargo: [...state.cargo],
    lastEvent: event.event,
    lastTimestamp: typeof event.timestamp === 'string' ? event.timestamp : state.lastTimestamp
  };

  switch (event.event) {
    case 'LoadGame': {
      if (typeof event.Commander === 'string') next.commander = event.Commander;
      if (typeof event.Ship === 'string') {
        next.ship.shipType = event.Ship;
        next.ship.shipLocalised = readString(event.Ship_Localised) ?? getShipDisplayName(event.Ship);
        next.ship.landingPadRequired = getLandingPadRequired(event.Ship);
      }
      if (typeof event.ShipName === 'string') next.ship.shipName = event.ShipName;
      if (typeof event.ShipID === 'number') next.ship.shipId = event.ShipID;
      break;
    }

    case 'Location': {
      if (typeof event.StarSystem === 'string') next.currentSystem = event.StarSystem;
      if (Array.isArray(event.StarPos) && event.StarPos.length === 3) {
        next.starPos = [Number(event.StarPos[0]), Number(event.StarPos[1]), Number(event.StarPos[2])];
      }
      next.docked = Boolean(event.Docked);
      next.currentStation = typeof event.StationName === 'string' ? event.StationName : null;
      next.stationType = typeof event.StationType === 'string' ? event.StationType : null;
      next.marketId = typeof event.MarketID === 'number' ? event.MarketID : null;
      if (next.docked && next.currentStation) {
        next.lastDockedStation = next.currentStation;
        next.lastDockedSystem = next.currentSystem;
      }
      break;
    }

    case 'FSDJump': {
      if (typeof event.StarSystem === 'string') next.currentSystem = event.StarSystem;
      if (Array.isArray(event.StarPos) && event.StarPos.length === 3) {
        next.starPos = [Number(event.StarPos[0]), Number(event.StarPos[1]), Number(event.StarPos[2])];
      }
      next.docked = false;
      next.currentStation = null;
      next.stationType = null;
      next.marketId = null;
      break;
    }

    case 'Docked': {
      next.docked = true;
      if (typeof event.StationName === 'string') next.currentStation = event.StationName;
      if (typeof event.StationType === 'string') next.stationType = event.StationType;
      if (typeof event.StarSystem === 'string') next.currentSystem = event.StarSystem;
      if (typeof event.MarketID === 'number') next.marketId = event.MarketID;
      if (next.currentStation) {
        next.lastDockedStation = next.currentStation;
        next.lastDockedSystem = next.currentSystem;
      }
      break;
    }

    case 'Undocked': {
      next.docked = false;
      next.currentStation = null;
      next.stationType = null;
      next.marketId = null;
      break;
    }

    case 'Loadout': {
  if (typeof event.Ship === 'string') {
    next.ship.shipType = event.Ship;
    next.ship.shipLocalised = readString(event.Ship_Localised) ?? getShipDisplayName(event.Ship);
    next.ship.landingPadRequired = getLandingPadRequired(event.Ship);
  }

  if (typeof event.Ship_Localised === 'string') {
    next.ship.shipLocalised = event.Ship_Localised;
  }

  if (typeof event.ShipName === 'string') next.ship.shipName = event.ShipName;
  if (typeof event.ShipID === 'number') next.ship.shipId = event.ShipID;
  next.ship.miningTools = detectMiningTools(event.Modules);
  const capacity = estimateCargoCapacityFromModules(event.Modules);
  if (capacity !== null) next.ship.cargoCapacity = capacity;
  break;

    }

    case 'Cargo': {
      next.cargo = cargoFromCargoEvent(event);
      break;
    }

    case 'MiningRefined': {
      const commodity = String(event.Type ?? '');
      const localised = String(event.Type_Localised ?? event.Type ?? '');
      next.cargo = addCargo(next.cargo, commodity, localised, 1);
      break;
    }

    case 'CollectCargo': {
      const commodity = String(event.Type ?? '');
      const localised = String(event.Type_Localised ?? event.Type ?? '');
      const stolen = Boolean(event.Stolen);
      if (!stolen) next.cargo = addCargo(next.cargo, commodity, localised, 1);
      break;
    }

    case 'MarketSell': {
      const commodity = String(event.Type ?? '');
      const count = Number(event.Count ?? 0);
      next.cargo = removeCargo(next.cargo, commodity, count);
      break;
    }

    case 'EjectCargo': {
      const commodity = String(event.Type ?? '');
      const count = Number(event.Count ?? 0);
      next.cargo = removeCargo(next.cargo, commodity, count);
      break;
    }

    case 'SAASignalsFound': {
      next.miningHotspots = addMiningHotspots(next, event);
      break;
    }

    case 'ProspectedAsteroid': {
      next.lastProspectedAsteroid = readProspectedAsteroid(event);
      break;
    }
  }

  return next;
}

const miningSignalNames = new Map<string, string>([
  ['platinum', 'Platinum'],
  ['painite', 'Painite'],
  ['monazite', 'Monazite'],
  ['osmium', 'Osmium'],
  ['lowtemperaturediamond', 'Low Temperature Diamonds'],
  ['lowtemperaturediamonds', 'Low Temperature Diamonds'],
  ['alexandrite', 'Alexandrite'],
  ['musgravite', 'Musgravite'],
  ['serendibite', 'Serendibite'],
  ['rhodplumsite', 'Rhodplumsite'],
  ['grandidierite', 'Grandidierite'],
  ['voidopal', 'Void Opals'],
  ['voidopals', 'Void Opals'],
  ['bromellite', 'Bromellite'],
  ['tritium', 'Tritium'],
  ['gold', 'Gold'],
  ['silver', 'Silver']
]);

function addMiningHotspots(state: CommanderState, event: JournalEvent): CommanderState['miningHotspots'] {
  const signals = Array.isArray(event.Signals) ? event.Signals : [];
  const bodyName = readString(event.BodyName) ?? readString(event.Body) ?? 'unknown body';
  const ringName = readString(event.RingName);
  const timestamp = readString(event.timestamp);
  const nextHotspots = [...state.miningHotspots];

  for (const signal of signals) {
    if (!signal || typeof signal !== 'object') continue;
    const rawType = readString((signal as Record<string, unknown>).Type)
      ?? readString((signal as Record<string, unknown>).Type_Localised)
      ?? '';
    const commodityName = miningSignalFromText(rawType);
    if (!commodityName) continue;

    const id = [
      normalizeText(state.currentSystem ?? ''),
      normalizeText(bodyName),
      normalizeText(ringName ?? ''),
      normalizeText(commodityName)
    ].join(':');
    const exists = nextHotspots.some(hotspot => [
      normalizeText(hotspot.starSystem ?? ''),
      normalizeText(hotspot.bodyName),
      normalizeText(hotspot.ringName ?? ''),
      normalizeText(hotspot.commodityName)
    ].join(':') === id);

    if (!exists) {
      nextHotspots.push({
        commodityName,
        bodyName,
        ringName,
        starSystem: state.currentSystem,
        timestamp
      });
    }
  }

  return nextHotspots.slice(-100);
}

function miningSignalFromText(value: string): string | null {
  const normalized = normalizeText(value);
  for (const [key, label] of miningSignalNames) {
    if (normalized.includes(key)) return label;
  }

  return null;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function readProspectedAsteroid(event: JournalEvent): CommanderState['lastProspectedAsteroid'] {
  const materials = Array.isArray(event.Materials) ? event.Materials : [];

  return {
    timestamp: readString(event.timestamp),
    content: normalizeAsteroidContent(
      readString(event.Content_Localised) ?? readString(event.Content)
    ),
    motherlodeMaterial: readString(event.MotherlodeMaterial_Localised)
      ?? cleanJournalToken(readString(event.MotherlodeMaterial)),
    remaining: readNumber(event.Remaining),
    materials: materials
      .filter(material => material && typeof material === 'object')
      .map(material => material as Record<string, unknown>)
      .map(material => ({
        name: readString(material.Name) ?? '',
        localisedName: readString(material.Name_Localised) ?? readString(material.Name) ?? '',
        proportion: readNumber(material.Proportion) ?? 0
      }))
      .filter(material => material.name.length > 0 && material.proportion > 0)
  };
}

function normalizeAsteroidContent(value: string | null): string | null {
  if (!value) return null;

  const normalized = cleanJournalToken(value)
    ?.replace(/^AsteroidMaterialContent_?/i, '')
    .replace(/^Material Content\s*:\s*/i, '')
    .toLowerCase();

  if (normalized === 'high') return 'High';
  if (normalized === 'medium') return 'Medium';
  if (normalized === 'low') return 'Low';
  return normalized || null;
}

function cleanJournalToken(value: string | null): string | null {
  if (!value) return null;
  return value.replace(/^\$/, '').replace(/;$/, '') || null;
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}
