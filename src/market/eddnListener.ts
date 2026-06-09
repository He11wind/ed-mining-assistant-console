import zlib from 'node:zlib';
import { Subscriber } from 'zeromq';
import type { NearbySellCommodity } from '../commander/types.js';
import { EddnMarketCache } from './eddnMarketCache.js';

const defaultEddnEndpoint = 'tcp://eddn.edcd.io:9500';

interface EddnEnvelope {
  $schemaRef?: string;
  message?: Record<string, unknown>;
}

interface EddnListenerOptions {
  endpoint?: string;
  cache: EddnMarketCache;
  onUpdate: () => void;
  onError: (error: Error) => void;
}

export async function listenToEddn(options: EddnListenerOptions): Promise<void> {
  const socket = new Subscriber();
  socket.connect(options.endpoint ?? defaultEddnEndpoint);
  socket.subscribe();

  for await (const [message] of socket) {
    try {
      const envelope = decodeEddnMessage(message);
      if (!envelope) continue;

      const updated = applyEddnMessage(envelope, options.cache);
      if (updated) options.onUpdate();
    } catch (error) {
      options.onError(error as Error);
    }
  }
}

function decodeEddnMessage(message: Buffer): EddnEnvelope | null {
  const raw = tryInflate(message) ?? message.toString('utf8');

  try {
    const parsed = JSON.parse(raw) as EddnEnvelope;
    return typeof parsed.$schemaRef === 'string' && parsed.message ? parsed : null;
  } catch {
    return null;
  }
}

function tryInflate(message: Buffer): string | null {
  try {
    return zlib.inflateSync(message).toString('utf8');
  } catch {
    return null;
  }
}

function applyEddnMessage(envelope: EddnEnvelope, cache: EddnMarketCache): boolean {
  const schema = envelope.$schemaRef ?? '';

  if (schema.includes('/commodity/')) {
    return applyCommodityMessage(envelope.message ?? {}, cache);
  }

  if (schema.includes('/journal/')) {
    return applyJournalMessage(envelope.message ?? {}, cache);
  }

  return false;
}

function applyCommodityMessage(message: Record<string, unknown>, cache: EddnMarketCache): boolean {
  const stationName = readString(message.stationName);
  const starSystem = readString(message.systemName);
  const commodities = message.commodities;

  if (!stationName || !starSystem || !Array.isArray(commodities)) return false;

  cache.updateStationMarket({
    stationName,
    starSystem,
    landingPad: 'Unknown',
    updatedAt: readString(message.timestamp),
    commodities: commodities.map(readCommodity).filter(isNearbySellCommodity)
  });

  return true;
}

function applyJournalMessage(message: Record<string, unknown>, cache: EddnMarketCache): boolean {
  const starSystem = readString(message.StarSystem) ?? readString(message.StarSystem_Localised);
  const starPos = message.StarPos;

  if (!starSystem || !Array.isArray(starPos) || starPos.length !== 3) return false;

  const coordinates: [number, number, number] = [
    Number(starPos[0]),
    Number(starPos[1]),
    Number(starPos[2])
  ];

  if (coordinates.some(value => !Number.isFinite(value))) return false;

  cache.updateSystemCoordinates(starSystem, coordinates);
  return true;
}

function readCommodity(value: unknown): NearbySellCommodity | null {
  if (!isRecord(value)) return null;

  const name = readString(value.name);
  if (!name) return null;

  return {
    name,
    localisedName: readString(value.nameLocalised) ?? readString(value.name_Localised) ?? name,
    stationSellPrice: readNumber(value.sellPrice) ?? 0,
    demand: readNumber(value.demand)
  };
}

function isNearbySellCommodity(value: NearbySellCommodity | null): value is NearbySellCommodity {
  return value !== null;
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
