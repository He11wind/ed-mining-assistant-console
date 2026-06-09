import fs from 'node:fs';
import path from 'node:path';
import type { CommanderState, JournalEvent, MiningRun, MiningRunLedgerState, SalesLedgerTransaction } from '../commander/types.js';
import { emptyMiningRunLedgerState } from '../commander/defaultState.js';
import { readJsonFileSafe } from '../core/fileSafeRead.js';
import { normalizeCommodityName } from '../market/marketAnalyzer.js';

const runtimeDirectory = path.resolve('.runtime');
const miningRunsPath = path.join(runtimeDirectory, 'mining-runs.json');
const maxMiningActivityGapMs = 15 * 60_000;

export async function loadMiningRunLedger(): Promise<MiningRunLedgerState> {
  return normalizeLedger(await readJsonFileSafe<unknown>(miningRunsPath));
}

export function saveMiningRunLedger(ledger: MiningRunLedgerState): void {
  fs.mkdirSync(runtimeDirectory, { recursive: true });
  fs.writeFileSync(miningRunsPath, JSON.stringify(ledger, null, 2), 'utf8');
}

export function applyMiningRunEvent(
  ledger: MiningRunLedgerState,
  event: JournalEvent,
  state: CommanderState
): MiningRunLedgerState {
  const openReason = miningStartReason(event);
  const existingOpenRun = getOpenRun(ledger);
  if (!existingOpenRun && openReason !== null) {
    return ensureOpenRun(ledger, openReason, event, state);
  }

  const openRun = existingOpenRun;
  if (!openRun) return ledger;

  const updatedRun = updateRunFromEvent(openRun, event, state);
  if (updatedRun === openRun) return ledger;

  return replaceRun(ledger, updatedRun);
}

export function applyMiningRunSale(
  ledger: MiningRunLedgerState,
  transaction: SalesLedgerTransaction,
  state: CommanderState
): MiningRunLedgerState {
  const openRun = getOpenRun(ledger);
  if (!openRun) return ledger;
  if (isUtilityCommodity(transaction.commodityName, transaction.localisedName)) return ledger;

  return replaceRun(ledger, {
    ...openRun,
    lastSystem: state.currentSystem ?? openRun.lastSystem,
    sold: addCommodity(openRun.sold, transaction.commodityName, transaction.localisedName, transaction.count),
    revenue: openRun.revenue + transaction.totalSale,
    extraVsReference: openRun.extraVsReference + (transaction.extraVsReference ?? 0),
    sales: [...openRun.sales, transaction].slice(-100)
  });
}

export function ensureCargoDetectedMiningRun(
  ledger: MiningRunLedgerState,
  state: CommanderState
): MiningRunLedgerState {
  if (getOpenRun(ledger)) return ledger;
  if (!state.cargo.some(item => !isUtilityCommodity(item.name, item.localisedName))) return ledger;

  return ensureOpenRun(
    ledger,
    'cargo-detected',
    {
      event: 'CargoDetected',
      timestamp: state.lastTimestamp ?? new Date().toISOString()
    },
    state
  );
}

export function startManualMiningRun(
  ledger: MiningRunLedgerState,
  state: CommanderState,
  timestamp = new Date().toISOString()
): MiningRunLedgerState {
  return ensureOpenRun(
    ledger,
    'manual',
    {
      event: 'ManualMiningRun',
      timestamp
    },
    state
  );
}

export function closeOpenMiningRun(
  ledger: MiningRunLedgerState,
  endReason: MiningRun['endReason'],
  timestamp: string | null,
  state: CommanderState
): MiningRunLedgerState {
  const openRun = getOpenRun(ledger);
  if (!openRun) return ledger;

  return replaceRun(ledger, {
    ...openRun,
    status: endReason === 'manual' ? 'manual-closed' : 'closed',
    endReason,
    endedAt: timestamp,
    lastSystem: state.currentSystem ?? openRun.lastSystem
  });
}

export function getOpenMiningRun(ledger: MiningRunLedgerState): MiningRun | null {
  return getOpenRun(ledger);
}

function ensureOpenRun(
  ledger: MiningRunLedgerState,
  startReason: MiningRun['startReason'],
  event: JournalEvent,
  state: CommanderState
): MiningRunLedgerState {
  if (getOpenRun(ledger)) return ledger;

  const timestamp = readString(event.timestamp);
  const run: MiningRun = {
    id: [
      timestamp ?? new Date().toISOString(),
      startReason,
      state.currentSystem ?? 'unknown'
    ].join(':'),
    status: 'open',
    startReason,
    endReason: null,
    startedAt: timestamp,
    endedAt: null,
    startSystem: state.currentSystem,
    lastSystem: state.currentSystem,
    bodyName: readString(event.BodyName) ?? readString(event.Body),
    ringName: readString(event.RingName),
    prospectedAsteroids: 0,
    coreFinds: [],
    refined: [],
    sold: [],
    revenue: 0,
    extraVsReference: 0,
    sales: [],
    activeMiningMs: 0,
    firstMiningActivityAt: null,
    lastMiningActivityAt: null
  };

  return {
    runs: [...ledger.runs, updateRunFromEvent(run, event, state)].slice(-50)
  };
}

function updateRunFromEvent(run: MiningRun, event: JournalEvent, state: CommanderState): MiningRun {
  if (event.event === 'ProspectedAsteroid') {
    const motherlode = readString(event.MotherlodeMaterial)
      ?? readString(event.MotherlodeMaterial_Localised);

    return recordMiningActivity({
      ...run,
      lastSystem: state.currentSystem ?? run.lastSystem,
      prospectedAsteroids: run.prospectedAsteroids + 1,
      coreFinds: motherlode && !run.coreFinds.includes(motherlode)
        ? [...run.coreFinds, motherlode].slice(-20)
        : run.coreFinds
    }, event.timestamp);
  }

  if (event.event === 'MiningRefined') {
    const commodityName = readString(event.Type);
    if (!commodityName || isUtilityCommodity(commodityName, readString(event.Type_Localised))) return run;

    return recordMiningActivity({
      ...run,
      lastSystem: state.currentSystem ?? run.lastSystem,
      refined: addCommodity(run.refined, commodityName, readString(event.Type_Localised) ?? commodityName, 1)
    }, event.timestamp);
  }

  if (event.event === 'CollectCargo') {
    const commodityName = readString(event.Type);
    if (!commodityName || Boolean(event.Stolen) || isUtilityCommodity(commodityName, readString(event.Type_Localised))) return run;

    return recordMiningActivity({
      ...run,
      lastSystem: state.currentSystem ?? run.lastSystem,
      refined: addCommodity(run.refined, commodityName, readString(event.Type_Localised) ?? commodityName, 1)
    }, event.timestamp);
  }

  if (event.event === 'SAASignalsFound') {
    return {
      ...run,
      lastSystem: state.currentSystem ?? run.lastSystem,
      bodyName: run.bodyName ?? readString(event.BodyName) ?? readString(event.Body),
      ringName: run.ringName ?? readString(event.RingName)
    };
  }

  return run;
}

function miningStartReason(event: JournalEvent): MiningRun['startReason'] | null {
  if (event.event === 'SAASignalsFound' && hasMiningSignal(event)) return 'ring-scan';
  if (event.event === 'ProspectedAsteroid') return 'prospector';
  if (event.event === 'MiningRefined') return 'mining-refined';
  if (event.event === 'CollectCargo' && !Boolean(event.Stolen)) {
    const commodityName = readString(event.Type);
    if (commodityName && !isUtilityCommodity(commodityName, readString(event.Type_Localised))) return 'cargo-detected';
  }

  return null;
}

function hasMiningSignal(event: JournalEvent): boolean {
  const signals = Array.isArray(event.Signals) ? event.Signals : [];
  return signals.some(signal => {
    if (!signal || typeof signal !== 'object') return false;
    const record = signal as Record<string, unknown>;
    const raw = readString(record.Type) ?? readString(record.Type_Localised) ?? '';
    return miningSignalFromText(raw) !== null;
  });
}

const miningSignalNames = [
  'platinum',
  'painite',
  'monazite',
  'osmium',
  'lowtemperaturediamond',
  'lowtemperaturediamonds',
  'alexandrite',
  'musgravite',
  'serendibite',
  'rhodplumsite',
  'grandidierite',
  'voidopal',
  'voidopals',
  'bromellite',
  'tritium',
  'gold',
  'silver'
];

function miningSignalFromText(value: string): string | null {
  const normalized = normalizeCommodityName(value);
  return miningSignalNames.find(name => normalized.includes(name)) ?? null;
}

function addCommodity(
  commodities: MiningRun['refined'],
  commodityName: string,
  localisedName: string,
  count: number
): MiningRun['refined'] {
  const key = normalizeCommodityName(commodityName);
  const existing = commodities.find(item => normalizeCommodityName(item.commodityName) === key
    || normalizeCommodityName(item.localisedName) === key);

  if (!existing) {
    return [...commodities, { commodityName, localisedName, count }].slice(-50);
  }

  return commodities.map(item => item === existing
    ? { ...item, count: item.count + count }
    : item);
}

function getOpenRun(ledger: MiningRunLedgerState): MiningRun | null {
  for (let index = ledger.runs.length - 1; index >= 0; index -= 1) {
    const run = ledger.runs[index];
    if (run.status === 'open') return run;
  }

  return null;
}

function replaceRun(ledger: MiningRunLedgerState, run: MiningRun): MiningRunLedgerState {
  return {
    runs: ledger.runs.map(existing => existing.id === run.id ? run : existing)
  };
}

function normalizeLedger(value: unknown): MiningRunLedgerState {
  if (!isRecord(value) || !Array.isArray(value.runs)) return emptyMiningRunLedgerState();
  return {
    runs: value.runs.map(normalizeRun).filter((run): run is MiningRun => run !== null).slice(-50)
  };
}

function normalizeRun(value: unknown): MiningRun | null {
  if (!isRecord(value)) return null;
  const id = readString(value.id);
  const status = readString(value.status);
  const startReason = readString(value.startReason);
  if (!id || !isRunStatus(status) || !isStartReason(startReason)) return null;

  const endReason = readString(value.endReason);

  return {
    id,
    status,
    startReason,
    endReason: isEndReason(endReason) ? endReason : null,
    startedAt: readString(value.startedAt),
    endedAt: readString(value.endedAt),
    startSystem: readString(value.startSystem),
    lastSystem: readString(value.lastSystem),
    bodyName: readString(value.bodyName),
    ringName: readString(value.ringName),
    prospectedAsteroids: readNumber(value.prospectedAsteroids) ?? 0,
    coreFinds: Array.isArray(value.coreFinds) ? value.coreFinds.filter((item): item is string => typeof item === 'string') : [],
    refined: normalizeCommodities(value.refined),
    sold: normalizeCommodities(value.sold),
    revenue: readNumber(value.revenue) ?? 0,
    extraVsReference: readNumber(value.extraVsReference) ?? 0,
    sales: Array.isArray(value.sales) ? value.sales.map(normalizeSale).filter((sale): sale is SalesLedgerTransaction => sale !== null) : [],
    activeMiningMs: readNumber(value.activeMiningMs) ?? 0,
    firstMiningActivityAt: readString(value.firstMiningActivityAt),
    lastMiningActivityAt: readString(value.lastMiningActivityAt)
  };
}

function recordMiningActivity(run: MiningRun, timestampValue: unknown): MiningRun {
  const timestamp = readString(timestampValue);
  if (!timestamp) return run;

  const currentMs = Date.parse(timestamp);
  const previousMs = run.lastMiningActivityAt ? Date.parse(run.lastMiningActivityAt) : Number.NaN;
  const gapMs = Number.isFinite(previousMs) ? currentMs - previousMs : 0;
  const activeMiningMs = gapMs > 0 && gapMs <= maxMiningActivityGapMs
    ? run.activeMiningMs + gapMs
    : run.activeMiningMs;

  return {
    ...run,
    activeMiningMs,
    firstMiningActivityAt: run.firstMiningActivityAt ?? timestamp,
    lastMiningActivityAt: timestamp
  };
}

function normalizeSale(value: unknown): SalesLedgerTransaction | null {
  if (!isRecord(value)) return null;
  const id = readString(value.id);
  const commodityName = readString(value.commodityName);
  const localisedName = readString(value.localisedName);
  const count = readNumber(value.count);
  const unitPrice = readNumber(value.unitPrice);
  const totalSale = readNumber(value.totalSale);
  if (!id || !commodityName || !localisedName || count === null || unitPrice === null || totalSale === null) return null;

  return {
    id,
    timestamp: readString(value.timestamp),
    marketId: readNumber(value.marketId),
    commodityName,
    localisedName,
    count,
    unitPrice,
    totalSale,
    referenceUnitPrice: readNumber(value.referenceUnitPrice),
    extraVsReference: readNumber(value.extraVsReference)
  };
}

function normalizeCommodities(value: unknown): MiningRun['refined'] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map(item => ({
      commodityName: readString(item.commodityName) ?? '',
      localisedName: readString(item.localisedName) ?? readString(item.commodityName) ?? '',
      count: readNumber(item.count) ?? 0
    }))
    .filter(item => item.commodityName.length > 0 && item.count > 0);
}

function isRunStatus(value: string | null): value is MiningRun['status'] {
  return value === 'open' || value === 'closed' || value === 'manual-closed';
}

function isStartReason(value: string | null): value is MiningRun['startReason'] {
  return value === 'ring-scan'
    || value === 'prospector'
    || value === 'mining-refined'
    || value === 'cargo-detected'
    || value === 'manual';
}

function isEndReason(value: string | null): value is NonNullable<MiningRun['endReason']> {
  return value === 'cargo-sold-empty' || value === 'manual';
}

function isUtilityCommodity(commodityName: string, localisedName: string | null): boolean {
  const names = [commodityName, localisedName ?? ''].map(normalizeCommodityName);
  return names.some(name => name === 'drones' || name === 'limpet' || name === 'limpets');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}
