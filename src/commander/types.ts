export type LandingPadSize = 'Small' | 'Medium' | 'Large' | 'Unknown';

export interface CargoItem {
  name: string;
  localisedName: string;
  count: number;
}

export interface MarketItem {
  name: string;
  localisedName: string;
  stationBuyPrice: number;
  stationSellPrice: number;
  meanPrice: number | null;
  demand: number | null;
}

export interface CargoMarketLine {
  cargo: CargoItem;
  marketItem: MarketItem | null;
  unitSellPrice: number;
  meanPrice: number | null;
  priceVsMeanPercent: number | null;
  demand: number | null;
  totalValue: number;
  sellable: boolean;
  miningPriority: 'High' | 'Medium' | 'Low' | 'Utility' | 'Unknown';
  localAdvice: string;
}

export interface MarketState {
  marketId: number | null;
  stationName: string | null;
  starSystem: string | null;
  timestamp: string | null;
  items: MarketItem[];
  cargoLocalValue: number | null;
  cargoLines: CargoMarketLine[];
}

export interface NearbySellCommodity {
  name: string;
  localisedName: string;
  stationSellPrice: number;
  demand: number | null;
}

export interface NearbySellCandidate {
  stationName: string;
  starSystem: string;
  distanceLy: number;
  distanceFromStarLs: number | null;
  landingPad: LandingPadSize;
  updatedAt: string | null;
  commodities: NearbySellCommodity[];
}

export interface NearbySellResult {
  candidate: NearbySellCandidate;
  totalValue: number;
  score: number;
  matchedTons: number;
  totalTons: number;
  matchedCommodityNames: string[];
  missingCommodityNames: string[];
  priceLines: NearbySellPriceLine[];
  dataAgeHours: number | null;
  dataFreshness: 'fresh' | 'stale' | 'old' | 'unknown';
  gainVsLocal: number | null;
}

export interface NearbySellPriceLine {
  commodityName: string;
  count: number;
  unitPrice: number;
  localUnitPrice: number | null;
  unitGain: number | null;
  unitGainPercent: number | null;
  totalValue: number;
  demand: number | null;
}

export interface NearbySellAdvisorState {
  maxDistanceLy: number;
  status: 'not-configured' | 'no-cargo' | 'no-candidates' | 'ready';
  best: NearbySellResult | null;
  results: NearbySellResult[];
  candidateCount: number;
}

export interface MiningRecommendationLine {
  commodityName: string;
  bestUnitPrice: number;
  demand: number | null;
  stationName: string;
  starSystem: string;
  distanceLy: number;
  dataAgeHours: number | null;
  dataFreshness: 'fresh' | 'stale' | 'old' | 'unknown';
  miningLocation: MiningHotspot | null;
}

export interface MiningHotspot {
  commodityName: string;
  bodyName: string;
  ringName: string | null;
  starSystem: string | null;
  timestamp: string | null;
}

export interface MiningRecommendationState {
  maxDistanceLy: number;
  status: 'not-configured' | 'no-market-data' | 'ready';
  shipReady: boolean;
  missingTools: string[];
  recommended: MiningRecommendationLine[];
}

export interface ProspectedAsteroidMaterial {
  name: string;
  localisedName: string;
  proportion: number;
}

export interface ProspectedAsteroidState {
  timestamp: string | null;
  content: string | null;
  motherlodeMaterial: string | null;
  remaining: number | null;
  materials: ProspectedAsteroidMaterial[];
}

export interface ProspectorAssessmentLine {
  commodityName: string;
  action: 'mine' | 'consider' | 'skip' | 'unknown';
  proportion: number;
  note: string | null;
  referenceUnitPrice: number | null;
  bestUnitPrice: number | null;
  valueIndex: number | null;
  stationName: string | null;
  starSystem: string | null;
  distanceLy: number | null;
}

export interface ProspectorAssessmentState {
  status: 'none' | 'no-market-data' | 'ready';
  action: 'mine' | 'consider' | 'skip' | 'unknown';
  score: number | null;
  reason: string | null;
  bestLines: ProspectorAssessmentLine[];
}

export interface SalesLedgerTransaction {
  id: string;
  timestamp: string | null;
  marketId: number | null;
  commodityName: string;
  localisedName: string;
  count: number;
  unitPrice: number;
  totalSale: number;
  referenceUnitPrice: number | null;
  extraVsReference: number | null;
}

export interface SalesLedgerState {
  totalRevenue: number;
  totalExtraVsReference: number;
  transactions: SalesLedgerTransaction[];
  seenTransactionIds: string[];
}

export interface MiningRunCommodity {
  commodityName: string;
  localisedName: string;
  count: number;
}

export interface MiningRun {
  id: string;
  status: 'open' | 'closed' | 'manual-closed';
  startReason: 'ring-scan' | 'prospector' | 'mining-refined' | 'cargo-detected' | 'manual';
  endReason: 'cargo-sold-empty' | 'manual' | null;
  startedAt: string | null;
  endedAt: string | null;
  startSystem: string | null;
  lastSystem: string | null;
  bodyName: string | null;
  ringName: string | null;
  prospectedAsteroids: number;
  coreFinds: string[];
  refined: MiningRunCommodity[];
  sold: MiningRunCommodity[];
  revenue: number;
  extraVsReference: number;
  sales: SalesLedgerTransaction[];
  activeMiningMs: number;
  firstMiningActivityAt: string | null;
  lastMiningActivityAt: string | null;
}

export interface MiningRunLedgerState {
  runs: MiningRun[];
}

export interface MiningTools {
  miningLaser: boolean;
  abrasionBlaster: boolean;
  subSurfaceDisplacementMissile: boolean;
  seismicChargeLauncher: boolean;
  prospectorLimpetController: boolean;
  collectorLimpetController: boolean;
  detailedSurfaceScanner: boolean;
  refinery: boolean;
}

export interface ShipState {
  shipType: string | null;
  shipLocalised: string | null;
  shipName: string | null;
  shipId: number | null;
  cargoCapacity: number | null;
  landingPadRequired: LandingPadSize;
  miningTools: MiningTools;
}

export interface CommanderState {
  commander: string | null;
  currentSystem: string | null;
  starPos: [number, number, number] | null;
  currentStation: string | null;
  lastDockedStation: string | null;
  lastDockedSystem: string | null;
  stationType: string | null;
  marketId: number | null;
  docked: boolean;
  ship: ShipState;
  cargo: CargoItem[];
  market: MarketState;
  nearbySellAdvisor: NearbySellAdvisorState;
  miningRecommendations: MiningRecommendationState;
  miningHotspots: MiningHotspot[];
  lastProspectedAsteroid: ProspectedAsteroidState | null;
  prospectorAssessment: ProspectorAssessmentState;
  salesLedger: SalesLedgerState;
  miningRunLedger: MiningRunLedgerState;
  lastEvent: string | null;
  lastTimestamp: string | null;
  journalFile: string | null;
}

export interface JournalEvent {
  timestamp?: string;
  event: string;
  [key: string]: unknown;
}
