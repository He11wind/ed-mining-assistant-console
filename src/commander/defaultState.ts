import type { CommanderState, MarketState, MiningRecommendationState, MiningRunLedgerState, MiningTools, NearbySellAdvisorState, ProspectorAssessmentState, SalesLedgerState, ShipState } from './types.js';

export const emptyMiningTools = (): MiningTools => ({
  miningLaser: false,
  abrasionBlaster: false,
  subSurfaceDisplacementMissile: false,
  seismicChargeLauncher: false,
  prospectorLimpetController: false,
  collectorLimpetController: false,
  detailedSurfaceScanner: false,
  refinery: false
});

export const emptyShipState = (): ShipState => ({
  shipType: null,
  shipLocalised: null,
  shipName: null,
  shipId: null,
  cargoCapacity: null,
  landingPadRequired: 'Unknown',
  miningTools: emptyMiningTools()
});

export const emptyMarketState = (): MarketState => ({
  marketId: null,
  stationName: null,
  starSystem: null,
  timestamp: null,
  items: [],
  cargoLocalValue: null,
  cargoLines: []
});

export const emptyNearbySellAdvisorState = (): NearbySellAdvisorState => ({
  maxDistanceLy: 30,
  status: 'not-configured',
  best: null,
  results: [],
  candidateCount: 0
});

export const emptyMiningRecommendationState = (): MiningRecommendationState => ({
  maxDistanceLy: 30,
  status: 'not-configured',
  shipReady: false,
  missingTools: [],
  recommended: []
});

export const emptySalesLedgerState = (): SalesLedgerState => ({
  totalRevenue: 0,
  totalExtraVsReference: 0,
  transactions: [],
  seenTransactionIds: []
});

export const emptyProspectorAssessmentState = (): ProspectorAssessmentState => ({
  status: 'none',
  action: 'unknown',
  score: null,
  reason: null,
  bestLines: []
});

export const emptyMiningRunLedgerState = (): MiningRunLedgerState => ({
  runs: []
});

export const createEmptyCommanderState = (): CommanderState => ({
  commander: null,
  currentSystem: null,
  starPos: null,
  currentStation: null,
  lastDockedStation: null,
  lastDockedSystem: null,
  stationType: null,
  marketId: null,
  docked: false,
  ship: emptyShipState(),
  cargo: [],
  market: emptyMarketState(),
  nearbySellAdvisor: emptyNearbySellAdvisorState(),
  miningRecommendations: emptyMiningRecommendationState(),
  miningHotspots: [],
  lastProspectedAsteroid: null,
  prospectorAssessment: emptyProspectorAssessmentState(),
  salesLedger: emptySalesLedgerState(),
  miningRunLedger: emptyMiningRunLedgerState(),
  lastEvent: null,
  lastTimestamp: null,
  journalFile: null
});
