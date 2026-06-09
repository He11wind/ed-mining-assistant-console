export interface SpanshRingSignal {
  name: string;
  count: number;
}

export interface SpanshMiningRing {
  name: string;
  type: string;
  signalCount: number;
  signals: SpanshRingSignal[];
  signalsUpdatedAt: string | null;
}

export interface SpanshMiningZone {
  systemName: string;
  systemPosition: [number, number, number];
  bodyName: string;
  distanceLy: number;
  distanceToArrivalLs: number | null;
  reserveLevel: string;
  rings: SpanshMiningRing[];
  bodyUpdatedAt: string | null;
}

export interface SpanshMiningSearchResult {
  originSystem: string;
  originPosition: [number, number, number];
  minRangeLy: number;
  rangeLy: number;
  fetchedAt: string;
  zones: SpanshMiningZone[];
}

interface SpanshBodySearchResponse {
  results?: unknown[];
}

const spanshSearchUrl = 'https://spansh.co.uk/api/bodies/search';
const miningRingTypes = ['Metallic', 'Metal Rich', 'Icy', 'Rocky'];

export async function searchSpanshMiningZones(
  originSystem: string,
  originPosition: [number, number, number],
  rangeLy: number
): Promise<SpanshMiningSearchResult> {
  const minRangeLy = minimumRangeFor(rangeLy);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(spanshSearchUrl, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'user-agent': 'ED-Mining-Assistant'
      },
      body: JSON.stringify(buildSearchPayload(originPosition, minRangeLy, rangeLy)),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`Spansh HTTP ${response.status}`);
    }

    const body = await response.json() as SpanshBodySearchResponse;
    const zones = Array.isArray(body.results)
      ? body.results.map(parseZone).filter((zone): zone is SpanshMiningZone => zone !== null)
      : [];

    return {
      originSystem,
      originPosition,
      minRangeLy,
      rangeLy,
      fetchedAt: new Date().toISOString(),
      zones: rankZones(zones).slice(0, 12)
    };
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      throw new Error('Spansh request timed out');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function buildSearchPayload(
  originPosition: [number, number, number],
  minRangeLy: number,
  rangeLy: number
): object {
  return {
    filters: {
      reserve_level: { value: ['Pristine'] },
      rings: [{ type: miningRingTypes }],
      distance: { min: minRangeLy, max: rangeLy }
    },
    sort: [{ distance: { direction: 'asc' } }],
    size: 50,
    page: 0,
    reference_coords: {
      x: originPosition[0],
      y: originPosition[1],
      z: originPosition[2]
    }
  };
}

function minimumRangeFor(rangeLy: number): number {
  if (rangeLy <= 30) return 0;
  if (rangeLy <= 50) return 30;
  if (rangeLy <= 100) return 50;
  return 100;
}

function parseZone(value: unknown): SpanshMiningZone | null {
  if (!isRecord(value)) return null;

  const systemName = stringValue(value.system_name);
  const bodyName = stringValue(value.name);
  const distanceLy = numberValue(value.distance);
  const reserveLevel = stringValue(value.reserve_level);
  const systemX = numberValue(value.system_x);
  const systemY = numberValue(value.system_y);
  const systemZ = numberValue(value.system_z);
  if (!systemName || !bodyName || distanceLy === null || !reserveLevel
    || systemX === null || systemY === null || systemZ === null) return null;

  const rings = Array.isArray(value.rings)
    ? value.rings.map(parseRing).filter((ring): ring is SpanshMiningRing => ring !== null)
    : [];
  const miningRings = rings.filter(ring => miningRingTypes.includes(ring.type));
  if (miningRings.length === 0) return null;

  return {
    systemName,
    systemPosition: [systemX, systemY, systemZ],
    bodyName,
    distanceLy,
    distanceToArrivalLs: numberValue(value.distance_to_arrival),
    reserveLevel,
    rings: miningRings,
    bodyUpdatedAt: stringValue(value.updated_at)
  };
}

function parseRing(value: unknown): SpanshMiningRing | null {
  if (!isRecord(value)) return null;

  const name = stringValue(value.name);
  const type = stringValue(value.type);
  if (!name || !type) return null;

  const signals = Array.isArray(value.signals)
    ? value.signals.map(parseSignal).filter((signal): signal is SpanshRingSignal => signal !== null)
    : [];

  return {
    name,
    type,
    signalCount: numberValue(value.signal_count) ?? signals.reduce((sum, signal) => sum + signal.count, 0),
    signals,
    signalsUpdatedAt: stringValue(value.signals_updated_at)
  };
}

function parseSignal(value: unknown): SpanshRingSignal | null {
  if (!isRecord(value)) return null;

  const name = stringValue(value.name);
  const count = numberValue(value.count);
  return name && count !== null ? { name, count } : null;
}

function rankZones(zones: SpanshMiningZone[]): SpanshMiningZone[] {
  return zones.slice().sort((a, b) => {
    const signalDifference = totalSignals(b) - totalSignals(a);
    if (signalDifference !== 0) return signalDifference;
    return a.distanceLy - b.distanceLy;
  });
}

function totalSignals(zone: SpanshMiningZone): number {
  return zone.rings.reduce((sum, ring) => sum + ring.signalCount, 0);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
