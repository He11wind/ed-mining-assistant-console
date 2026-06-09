import { resolveJournalDirectory } from './journal/journalLocator.js';
import { watchJournal } from './journal/journalWatcher.js';
import { readJournalFile } from './journal/journalReader.js';
import { renderCommanderState } from './cli/renderState.js';
import { readCargoJson } from './cargo/cargoFileReader.js';
import { watchCargo } from './cargo/cargoWatcher.js';
import { readMarketJson } from './market/marketFileReader.js';
import { analyzeLocalCargoMarket, normalizeCommodityName } from './market/marketAnalyzer.js';
import { watchMarket } from './market/marketWatcher.js';
import { findLatestJournalFile } from './journal/journalLocator.js';
import { readSaleEventsFromJournal } from './journal/journalSalesReader.js';
import { buildNearbySellAdvisor } from './market/sellAdvisor.js';
import { buildMiningRecommendations } from './market/miningAdvisor.js';
import { buildProspectorAssessment } from './market/prospectorAdvisor.js';
import { EddnMarketCache } from './market/eddnMarketCache.js';
import { listenToEddn } from './market/eddnListener.js';
import { loadMarketCacheSnapshot, marketStateToCachedStationMarket, saveMarketCacheSnapshot } from './market/marketCacheStore.js';
import { loadHotspotCache, mergeHotspots, saveHotspotCache } from './market/hotspotCacheStore.js';
import { applySaleEventToLedger, exportSalesLedger, loadSalesLedger, repriceSalesLedger, saveSalesLedger } from './market/salesLedgerStore.js';
import { applyMiningRunEvent, applyMiningRunSale, closeOpenMiningRun, ensureCargoDetectedMiningRun, getOpenMiningRun, loadMiningRunLedger, saveMiningRunLedger } from './mining/miningRunStore.js';
import { loadAppConfig, normalizeSellRange, saveAppConfig, type AppConfig } from './config/appConfigStore.js';
import { createEmptyCommanderState, emptyProspectorAssessmentState } from './commander/defaultState.js';
import type { CargoItem, CommanderState, JournalEvent, MarketState, MiningHotspot, NearbySellCandidate } from './commander/types.js';
import { parseLanguage, t, type Language } from './cli/i18n.js';
import { calculateDistanceLy } from './market/distanceCalculator.js';
import { isNewPilotZoneSystem } from './market/restrictedSystems.js';
import { loadSpanshMiningCache, saveSpanshMiningCache } from './spansh/spanshMiningCacheStore.js';
import { searchSpanshMiningZones, type SpanshMiningSearchResult } from './spansh/spanshMiningSearch.js';
import { buildSpanshMiningZoneAdvice, type SpanshEconomicTarget, type SpanshMiningZoneAdvice } from './spansh/spanshMiningAdvisor.js';
import { isMarketAtCurrentDock } from './market/currentMarket.js';

const journalArg = process.argv.find(arg => arg.startsWith('--journal-dir='));
const cargoRefreshArg = process.argv.find(arg => arg.startsWith('--cargo-refresh-minutes='));
const languageArg = process.argv.find(arg => arg.startsWith('--lang='));
const sellRangeArg = process.argv.find(arg => arg.startsWith('--sell-range='));
const eddnEnabled = process.argv.includes('--eddn');
const journalDirectory = resolveJournalDirectory(journalArg?.split('=')[1]);
const cargoRefreshMs = parseCargoRefreshInterval(cargoRefreshArg?.split('=')[1]);
let appConfig: AppConfig = await loadAppConfig();
let sellRangeLy = sellRangeArg ? parseSellRange(sellRangeArg.split('=')[1]) : appConfig.sellRangeLy;
let spanshRangeLy = appConfig.spanshRangeLy;
let language = languageArg ? parseLanguage(languageArg.split('=')[1]) ?? appConfig.language : appConfig.language;
const consoleWidth = 116;

handleClosedOutputPipe();

console.log(`Cartella Journal: ${journalDirectory}`);
console.log(t(language, 'startup'));
console.log(t(language, 'refreshCargo', { minutes: cargoRefreshMs / 60_000 }));
console.log(t(language, 'refreshMarket', { minutes: cargoRefreshMs / 60_000 }));

let currentState: CommanderState = createEmptyCommanderState();
let cargoFileLoaded = false;
let languageMenuOpen = false;
let eddnRefreshQueued = false;
let showSalesHistory = false;
let showRunProfitability = true;
let showProfitabilityHistory = false;
let runtimeMessage: string | null = null;
let hotspotCache: MiningHotspot[] = [];
let hotspotView: 'off' | 'current' | 'nearby' | 'all' = 'off';
let hideNewbieSystems = appConfig.hideNewbieSystems;
let pendingMiningSaleClose = false;
let lastMiningSaleTimestamp: string | null = null;
let spanshMiningResult: SpanshMiningSearchResult | null = null;
let spanshSearchStatus: 'idle' | 'loading' | 'error' = 'idle';
let spanshSearchError: string | null = null;
let showSpanshMiningZones = false;
const eddnMarketCache = new EddnMarketCache();
persistResolvedStartupConfig();

function updateState(nextState: CommanderState): void {
  const hadMiningCargo = hasMiningCargo(currentState.cargo);
  const nextCargo = cargoFileLoaded ? currentState.cargo : nextState.cargo;
  const hasNextMiningCargo = hasMiningCargo(nextCargo);

  if (nextState.currentSystem && nextState.starPos) {
    eddnMarketCache.updateSystemCoordinates(nextState.currentSystem, nextState.starPos);
    persistMarketCache();
  }

  if (nextState.miningHotspots.length > 0) {
    mergeAndPersistHotspots(nextState.miningHotspots);
  }

  currentState = {
    ...nextState,
    cargo: nextCargo,
    market: currentState.market,
    nearbySellAdvisor: currentState.nearbySellAdvisor,
    miningRecommendations: currentState.miningRecommendations,
    miningHotspots: hotspotCache,
    prospectorAssessment: currentState.prospectorAssessment,
    salesLedger: currentState.salesLedger,
    miningRunLedger: currentState.miningRunLedger
  };
  closeCargoSessionIfNeeded(hadMiningCargo, hasNextMiningCargo);
  clearDockedProspectorWithoutMiningCargo();
  recomputeAdvisors();
  render();
}

function updateCargo(cargo: CargoItem[]): void {
  const hadMiningCargo = hasMiningCargo(currentState.cargo);
  const hasNextMiningCargo = hasMiningCargo(cargo);

  cargoFileLoaded = true;
  currentState = { ...currentState, cargo };
  openMiningRunFromCargoIfNeeded();
  closeCargoSessionIfNeeded(hadMiningCargo, hasNextMiningCargo);
  clearDockedProspectorWithoutMiningCargo();
  recomputeAdvisors();
  render();
}

function updateMarket(market: MarketState): void {
  const cachedMarket = marketStateToCachedStationMarket(market, inferStationLandingPad(currentState.stationType));
  if (cachedMarket) {
    eddnMarketCache.updateStationMarket(cachedMarket);
    persistMarketCache();
  }

  currentState = { ...currentState, market };
  recomputeAdvisors();
  render();
}

function render(): void {
  const spanshAdvice = buildCurrentSpanshAdvice();
  const lines = [renderCommanderState(currentState, language, {
    showSalesHistory,
    showRunProfitability,
    showProfitabilityHistory,
    spanshMiningAdvice: spanshAdvice
  }),
  t(language, 'clock', { time: formatClock(), timeZone: appConfig.timeZone }),
  t(language, 'refreshCargo', { minutes: cargoRefreshMs / 60_000 }),
  t(language, 'refreshMarket', { minutes: cargoRefreshMs / 60_000 }),
  t(language, 'languageControl', { language: language.toUpperCase() }),
  t(language, 'salesHistoryControl'),
  t(language, 'profitRunControl'),
  t(language, 'profitHistoryControl'),
  'Hotspots: press h to cycle hidden/current/nearby/all.',
  `Newbie systems: ${hideNewbieSystems ? 'hidden' : 'shown'}. Press n to toggle.`,
  `Sell range: ${renderSellRangeLabel()}. Press d to change range.`,
  t(language, 'spanshControl'),
  t(language, 'spanshRangeControl', { range: renderSpanshRangeLabel() }),
  'Commands: b refresh sale references | e export sales | c clean old market cache | x close mining run.'
  ];
  if (hotspotView !== 'off') lines.push(renderHotspotNotebook());
  if (showSpanshMiningZones) lines.push(renderSpanshMiningZones());
  if (runtimeMessage) lines.push(runtimeMessage);
  lines.push(renderEddnStatus(), titleLine('Copyright 2026 Fudus OÜ'));
  if (languageMenuOpen) {
    lines.push('', t(language, 'languageMenuTitle'), t(language, 'languageMenuCancel'));
  }

  writeTerminalFrame(lines.join('\n'));
}

function buildCurrentSpanshAdvice(): SpanshMiningZoneAdvice[] {
  if (!spanshMiningResult) return [];

  const zones = hideNewbieSystems
    ? spanshMiningResult.zones.filter(zone => !isNewPilotZoneSystem(zone.systemName))
    : spanshMiningResult.zones;

  return buildSpanshMiningZoneAdvice(
    zones,
    zone => filterNewbieCandidates(eddnMarketCache.buildCandidates(zone.systemPosition, sellRangeLy)) ?? [],
    currentState.ship.landingPadRequired
  );
}

function writeTerminalFrame(frame: string): void {
  if (!process.stdout.isTTY) {
    console.log(frame);
    return;
  }

  process.stdout.write(`\u001b[2J\u001b[3J\u001b[H${frame}`);
}

setInterval(() => {
  render();
}, 60_000);

function titleLine(text: string): string {
  const label = ` ${text} `;
  const padding = Math.max(0, consoleWidth - label.length);
  const left = Math.floor(padding / 2);
  const right = padding - left;
  return `${'='.repeat(left)}${label}${'='.repeat(right)}`;
}

async function refreshCargoManually(): Promise<void> {
  const cargo = await readCargoJson(journalDirectory);
  if (cargo !== null) {
    updateCargo(cargo);
  }
}

async function refreshMarketManually(): Promise<void> {
  const market = await readMarketJson(journalDirectory);
  if (market !== null) {
    updateMarket(market);
  }
}

async function refreshAllManually(): Promise<void> {
  try {
    const latestJournal = findLatestJournalFile(journalDirectory);
    const journalState = await readJournalFile(latestJournal);
    const cargo = await readCargoJson(journalDirectory);
    const market = await readMarketJson(journalDirectory);
    const cacheSnapshot = await loadMarketCacheSnapshot();

    if (cacheSnapshot) eddnMarketCache.loadSnapshot(cacheSnapshot);
    hotspotCache = await loadHotspotCache();
    if (journalState.currentSystem && journalState.starPos) {
      eddnMarketCache.updateSystemCoordinates(journalState.currentSystem, journalState.starPos);
      persistMarketCache();
    }
    if (journalState.miningHotspots.length > 0) {
      mergeAndPersistHotspots(journalState.miningHotspots);
    }
    currentState = {
      ...journalState,
      cargo: cargo ?? journalState.cargo,
      market: currentState.market,
      miningHotspots: hotspotCache,
      nearbySellAdvisor: currentState.nearbySellAdvisor,
      miningRecommendations: currentState.miningRecommendations,
      prospectorAssessment: currentState.prospectorAssessment,
      salesLedger: await loadSalesLedger(),
      miningRunLedger: await loadMiningRunLedger()
    };

    if (market !== null) {
      const cachedMarket = marketStateToCachedStationMarket(market, inferStationLandingPad(currentState.stationType));
      if (cachedMarket) {
        eddnMarketCache.updateStationMarket(cachedMarket);
        persistMarketCache();
      }
      currentState = { ...currentState, market };
    }

    cargoFileLoaded = cargo !== null;
    openMiningRunFromCargoIfNeeded();
    clearDockedProspectorWithoutMiningCargo();
    recomputeAdvisors();
    await backfillSalesFromLatestJournal();
    runtimeMessage = 'Full refresh complete: Journal, Cargo, Market, cache and sales history reloaded.';
    render();
  } catch (error) {
    runtimeMessage = `Full refresh failed: ${(error as Error).message}`;
    render();
  }
}

function openMiningRunFromCargoIfNeeded(): void {
  const miningRunLedger = ensureCargoDetectedMiningRun(currentState.miningRunLedger, currentState);
  if (miningRunLedger === currentState.miningRunLedger) return;

  currentState = { ...currentState, miningRunLedger };
  saveMiningRunLedger(miningRunLedger);
}

function recomputeAdvisors(): void {
  const market = analyzeLocalCargoMarket(currentState.cargo, currentState.market);
  const candidates = filterNewbieCandidates(eddnMarketCache.buildCandidates(currentState.starPos, sellRangeLy));
  const referenceUnitPrices = buildReferenceUnitPriceMap(market);
  const hasCurrentLocalMarket = isMarketAtCurrentDock(currentState, market);

  currentState = {
    ...currentState,
    market,
    nearbySellAdvisor: buildNearbySellAdvisor(currentState.cargo, candidates, {
      maxDistanceLy: sellRangeLy,
      requiredLandingPad: currentState.ship.landingPadRequired,
      localCargoValue: hasCurrentLocalMarket ? market.cargoLocalValue : null,
      localUnitPrices: hasCurrentLocalMarket ? buildLocalUnitPriceMap(market) : {}
    }),
    miningRecommendations: buildMiningRecommendations(currentState.ship.miningTools, candidates, {
      maxDistanceLy: sellRangeLy,
      currentSystem: currentState.currentSystem,
      knownHotspots: filterNewbieHotspots(currentState.miningHotspots)
    }),
    prospectorAssessment: buildProspectorAssessment(currentState.lastProspectedAsteroid, candidates, sellRangeLy, referenceUnitPrices)
  };
}

setupManualCargoRefresh();
const cacheSnapshot = await loadMarketCacheSnapshot();
if (cacheSnapshot) eddnMarketCache.loadSnapshot(cacheSnapshot);
hotspotCache = await loadHotspotCache();
spanshMiningResult = await loadSpanshMiningCache();
currentState = { ...currentState, salesLedger: await loadSalesLedger() };
currentState = { ...currentState, miningRunLedger: await loadMiningRunLedger() };
currentState = { ...currentState, miningHotspots: hotspotCache };
await refreshCargoManually();
await refreshMarketManually();
await backfillSalesFromLatestJournal();

await Promise.all([
watchJournal({
  journalDirectory,
  onState: state => {
    updateState(state);
  },
  onEvent: handleJournalEvent,
  onError: error => {
    console.error(`Errore: ${error.message}`);
  }
}),
watchCargo({
  journalDirectory,
  pollIntervalMs: cargoRefreshMs,
  onCargo: updateCargo,
  onError: error => {
    console.error(`Errore Cargo: ${error.message}`);
  }
}),
watchMarket({
  journalDirectory,
  pollIntervalMs: cargoRefreshMs,
  onMarket: updateMarket,
  onError: error => {
    console.error(`Errore Market: ${error.message}`);
  }
}),
eddnEnabled
  ? listenToEddn({
    cache: eddnMarketCache,
    onUpdate: scheduleEddnAdvisorRefresh,
    onError: error => {
      console.error(`Errore EDDN: ${error.message}`);
    }
  })
  : Promise.resolve()
]);

function parseCargoRefreshInterval(value?: string): number {
  const fallbackMinutes = 5;
  const parsed = value ? Number(value) : fallbackMinutes;
  const minutes = Number.isFinite(parsed) && parsed > 0 ? parsed : fallbackMinutes;
  return minutes * 60_000;
}

function parseSellRange(value?: string): number {
  const parsed = value ? Number(value) : 30;
  if (parsed <= 30) return 30;
  if (parsed <= 50) return 50;
  if (parsed <= 100) return 100;
  return 200;
}

function setupManualCargoRefresh(): void {
  if (!process.stdin.isTTY) return;

  process.stdin.setEncoding('utf8');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.on('data', key => {
    const text = String(key);
    if (languageMenuOpen) {
      handleLanguageMenuInput(text);
      return;
    }
    if (text.toLowerCase() === 'r') {
      void refreshAllManually();
    }
    if (text.toLowerCase() === 'm') {
      void refreshMarketManually();
    }
    if (text.toLowerCase() === 'l') {
      languageMenuOpen = true;
      render();
    }
    if (text.toLowerCase() === 's') {
      showSalesHistory = !showSalesHistory;
      render();
    }
    if (text.toLowerCase() === 'f') {
      showRunProfitability = !showRunProfitability;
      render();
    }
    if (text.toLowerCase() === 'g') {
      showProfitabilityHistory = !showProfitabilityHistory;
      render();
    }
    if (text.toLowerCase() === 'd') {
      cycleSellRange();
    }
    if (text === 'h') {
      cycleHotspotView();
    }
    if (text.toLowerCase() === 'n') {
      toggleNewbieSystems();
    }
    if (text.toLowerCase() === 'b') {
      resetSalesBaselineManually();
    }
    if (text.toLowerCase() === 'e') {
      exportSalesHistoryManually();
    }
    if (text.toLowerCase() === 'c') {
      cleanOldMarketCacheManually();
    }
    if (text.toLowerCase() === 'x') {
      closeMiningRunManually();
    }
    if (text.toLowerCase() === 'p') {
      toggleSpanshMiningZones();
    }
    if (text.toLowerCase() === 'z') {
      cycleSpanshRange();
    }
    if (text === '\u0003') {
      process.exit(0);
    }
  });
}

function toggleSpanshMiningZones(): void {
  showSpanshMiningZones = !showSpanshMiningZones;
  if (!showSpanshMiningZones) {
    render();
    return;
  }

  void refreshSpanshMiningZones();
}

async function refreshSpanshMiningZones(): Promise<void> {
  if (spanshSearchStatus === 'loading') return;

  if (!currentState.currentSystem || !currentState.starPos) {
    spanshSearchStatus = 'error';
    spanshSearchError = t(language, 'spanshNoPosition');
    render();
    return;
  }

  spanshSearchStatus = 'loading';
  spanshSearchError = null;
  render();

  try {
    const result = await searchSpanshMiningZones(currentState.currentSystem, currentState.starPos, spanshRangeLy);
    spanshMiningResult = result;
    spanshSearchStatus = 'idle';
    saveSpanshMiningCache(result);
    render();
  } catch (error) {
    spanshSearchStatus = 'error';
    spanshSearchError = (error as Error).message;
    render();
  }
}

function renderSpanshMiningZones(): string {
  const lines = [titleLine(t(language, 'spanshTitle'))];

  if (spanshSearchStatus === 'loading') {
    lines.push(`  ${t(language, 'spanshLoading')}`);
    return lines.join('\n');
  }

  if (spanshSearchStatus === 'error') {
    lines.push(`  ${t(language, 'spanshError', { message: spanshSearchError ?? '-' })}`);
    if (!spanshMiningResult) return lines.join('\n');
  }

  if (!spanshMiningResult) return lines.join('\n');

  const advice = buildCurrentSpanshAdvice();

  lines.push(`  ${t(language, 'spanshSummary', {
    origin: spanshMiningResult.originSystem,
    range: renderSpanshResultRangeLabel(spanshMiningResult),
    time: formatTimestamp(spanshMiningResult.fetchedAt),
    count: advice.length
  })}`);

  if (advice.length === 0) {
    lines.push(`  ${t(language, 'spanshNoResults')}`);
    return lines.join('\n');
  }

  advice.slice(0, 5).forEach((item, index) => {
    lines.push(...renderSpanshAdvice(item, index + 1));
  });
  lines.push(`  ${dim(t(language, 'spanshEconomicNote', { range: sellRangeLy }))}`);

  return lines.join('\n');
}

function renderSpanshAdvice(advice: SpanshMiningZoneAdvice, rank: number): string[] {
  const zone = advice.zone;
  const arrival = zone.distanceToArrivalLs === null ? '-' : Math.round(zone.distanceToArrivalLs);
  const lines = [
    `  ${bold(`#${rank}`)} ${cyan(formatSystemAccessFlag(zone.systemName))} | ${colorDistance(zone.distanceLy)} | ${cyan(zone.bodyName)} | ${arrival} ls`,
    `     ${dim(`${t(language, 'spanshRing')}:`)} ${cyan(advice.ring.name)} | ${colorRingType(advice.ring.type)} | ${green(zone.reserveLevel)}`
  ];

  const targets = advice.targets.slice(0, 2);
  if (targets.length === 0) {
    const knownSignals = advice.ring.signals
      .slice()
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map(signal => `${magenta(signal.name)} x${signal.count}`)
      .join(', ');
    lines.push(`     ${dim(`${t(language, 'spanshTarget')}:`)} ${knownSignals || t(language, 'spanshNoSignals')}`);
    lines.push(`     ${dim(`${t(language, 'spanshMarket')}:`)} ${orange(t(language, 'spanshRatingNoMarket'))}`);
  } else {
    targets.forEach((target, index) => {
      lines.push(`     ${dim(`${t(language, 'spanshTarget')} ${index + 1}:`)} ${renderSpanshTarget(target)}`);
    });
    lines.push(`     ${dim(`${t(language, 'spanshMarket')}:`)} ${renderSpanshMarket(targets[0])}`);
  }

  lines.push(`     ${dim(`${t(language, 'spanshRating')}:`)} ${formatSpanshRating(advice.rating)}`);
  return lines;
}

function renderSpanshTarget(target: SpanshEconomicTarget): string {
  return `${magenta(target.commodityName)} x${target.hotspotCount} | ${bright(formatCredits(target.unitPrice))} cr/t | ${formatSpanshFreshness(target.freshness)}`;
}

function renderSpanshMarket(target: SpanshEconomicTarget): string {
  const demand = target.demand === null
    ? dim('demand n/a')
    : target.demand >= 1_000
      ? green(`demand ${formatCredits(target.demand)}`)
      : target.demand >= 100
        ? orange(`demand ${formatCredits(target.demand)}`)
        : red(`demand ${formatCredits(target.demand)}`);
  return `${cyan(target.stationName)}, ${cyan(formatSystemAccessFlag(target.marketSystem))} | ${colorMarketDistance(target.marketDistanceLy)} dalla zona | ${demand}`;
}

function formatSpanshRating(rating: SpanshMiningZoneAdvice['rating']): string {
  if (rating === 'excellent') return green(t(language, 'spanshRatingExcellent'));
  if (rating === 'good') return green(t(language, 'spanshRatingGood'));
  if (rating === 'moderate') return orange(t(language, 'spanshRatingModerate'));
  if (rating === 'weak') return red(t(language, 'spanshRatingWeak'));
  return orange(t(language, 'spanshRatingNoMarket'));
}

function formatSpanshFreshness(freshness: SpanshEconomicTarget['freshness']): string {
  if (freshness === 'fresh') return green(t(language, 'nearbyFreshnessFresh'));
  if (freshness === 'stale') return orange(t(language, 'nearbyFreshnessStale'));
  if (freshness === 'old') return red(t(language, 'nearbyFreshnessOld'));
  return dim(t(language, 'nearbyFreshnessUnknown'));
}

function colorDistance(distanceLy: number): string {
  const text = `${distanceLy.toFixed(1)} LY`;
  if (distanceLy <= 30) return green(text);
  if (distanceLy <= 100) return orange(text);
  return red(text);
}

function colorMarketDistance(distanceLy: number): string {
  const text = `${distanceLy.toFixed(1)} LY`;
  if (distanceLy <= 20) return green(text);
  if (distanceLy <= 50) return orange(text);
  return red(text);
}

function colorRingType(type: string): string {
  if (type === 'Metallic') return green(type);
  if (type === 'Metal Rich') return cyan(type);
  if (type === 'Icy') return bright(type);
  return orange(type);
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;

  try {
    return new Intl.DateTimeFormat(localeForLanguage(language), {
      timeZone: appConfig.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch {
    return value;
  }
}

function cycleSellRange(): void {
  if (sellRangeLy === 30) sellRangeLy = 50;
  else if (sellRangeLy === 50) sellRangeLy = 100;
  else if (sellRangeLy === 100) sellRangeLy = 200;
  else sellRangeLy = 30;

  persistAppConfig();
  runtimeMessage = `Sell range changed: ${renderSellRangeLabel()}.`;
  recomputeAdvisors();
  render();
}

function cycleSpanshRange(): void {
  if (spanshRangeLy === 30) spanshRangeLy = 50;
  else if (spanshRangeLy === 50) spanshRangeLy = 100;
  else if (spanshRangeLy === 100) spanshRangeLy = 200;
  else spanshRangeLy = 30;

  persistAppConfig();
  runtimeMessage = t(language, 'spanshRangeChanged', { range: renderSpanshRangeLabel() });

  if (showSpanshMiningZones) {
    void refreshSpanshMiningZones();
    return;
  }

  render();
}

function cycleHotspotView(): void {
  if (hotspotView === 'off') hotspotView = 'current';
  else if (hotspotView === 'current') hotspotView = 'nearby';
  else if (hotspotView === 'nearby') hotspotView = 'all';
  else hotspotView = 'off';

  runtimeMessage = `Hotspot view: ${hotspotView}.`;
  render();
}

function toggleNewbieSystems(): void {
  hideNewbieSystems = !hideNewbieSystems;
  persistAppConfig();
  runtimeMessage = hideNewbieSystems
    ? 'Newbie/permit-risk systems hidden from advisors.'
    : 'Newbie/permit-risk systems shown in advisors.';
  recomputeAdvisors();
  render();
}

function renderSellRangeLabel(): string {
  if (sellRangeLy === 30) return '<=30 LY';
  if (sellRangeLy === 50) return '30-50 LY / max 50';
  if (sellRangeLy === 100) return '50-100 LY / max 100';
  return '>100 LY / max 200';
}

function renderSpanshRangeLabel(): string {
  if (spanshRangeLy === 30) return '0-30';
  if (spanshRangeLy === 50) return '30-50';
  if (spanshRangeLy === 100) return '50-100';
  return '100-200';
}

function renderSpanshResultRangeLabel(result: SpanshMiningSearchResult): string {
  return `${result.minRangeLy}-${result.rangeLy}`;
}

function renderHotspotNotebook(): string {
  const hotspots = filterHotspotsForView();
  const title = `Known hotspots (${hotspotView}, ${hotspots.length}/${hotspotCache.length})`;
  if (hotspots.length === 0) return `${title}\n  no known hotspots for this view`;

  const candidates = filterNewbieCandidates(eddnMarketCache.buildCandidates(currentState.starPos, sellRangeLy)) ?? [];
  const analysis = buildHotspotAnalysis(hotspots, candidates);
  const lines = hotspots.slice(-12).reverse().map(hotspot => {
    const sale = findBestSaleForHotspot(hotspot, candidates);
    const distance = formatHotspotDistance(hotspot);
    const where = [hotspot.bodyName, hotspot.ringName].filter(Boolean).join(' | ');
    const system = formatSystemAccessFlag(hotspot.starSystem ?? 'unknown');
    const saleText = sale
      ? `${formatCredits(sale.unitPrice)} cr/t at ${sale.stationName}, ${formatSystemAccessFlag(sale.starSystem)} ${sale.distanceLy.toFixed(1)} LY`
      : 'no live sale in active range';

    return `  ${hotspot.commodityName}: ${where} | ${system}${distance} | now: ${saleText}`;
  });

  return [title, 'Hotspot analysis:', ...analysis, 'Recent/known rings:', ...lines].join('\n');
}

function buildHotspotAnalysis(hotspots: MiningHotspot[], candidates: NearbySellCandidate[]): string[] {
  const byCommodity = new Map<string, MiningHotspot[]>();

  for (const hotspot of hotspots) {
    const key = normalizeCommodityName(hotspot.commodityName);
    byCommodity.set(key, [...(byCommodity.get(key) ?? []), hotspot]);
  }

  return [...byCommodity.values()]
    .map(group => {
      const commodityName = group[0]?.commodityName ?? 'unknown';
      const sale = findBestSaleForCommodity(commodityName, candidates);
      const systems = new Set(group.map(hotspot => hotspot.starSystem ?? 'unknown'));
      const latest = group
        .map(hotspot => hotspot.timestamp)
        .filter((timestamp): timestamp is string => typeof timestamp === 'string')
        .sort()
        .at(-1) ?? 'no timestamp';
      const saleText = sale
        ? `${formatCredits(sale.unitPrice)} cr/t at ${sale.stationName}, ${formatSystemAccessFlag(sale.starSystem)} ${sale.distanceLy.toFixed(1)} LY`
        : 'no live sale in active range';

      return {
        score: sale?.unitPrice ?? 0,
        text: `  ${commodityName}: ${group.length} hotspot(s), ${systems.size} system(s) | best now: ${saleText} | latest scan ${latest}`
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(line => line.text);
}

function filterHotspotsForView(): MiningHotspot[] {
  if (hotspotView === 'current') {
    return filterNewbieHotspots(hotspotCache).filter(hotspot => currentState.currentSystem !== null
      && normalizeCommodityName(hotspot.starSystem ?? '') === normalizeCommodityName(currentState.currentSystem));
  }

  if (hotspotView === 'nearby') {
    return filterNewbieHotspots(hotspotCache).filter(hotspot => {
      const distance = hotspotDistanceLy(hotspot);
      return distance !== null && distance <= sellRangeLy;
    });
  }

  if (hotspotView === 'all') return filterNewbieHotspots(hotspotCache);
  return [];
}

function filterNewbieCandidates(candidates: NearbySellCandidate[] | null): NearbySellCandidate[] | null {
  if (!hideNewbieSystems || candidates === null) return candidates;
  return candidates.filter(candidate => !isNewPilotZoneSystem(candidate.starSystem));
}

function filterNewbieHotspots(hotspots: MiningHotspot[]): MiningHotspot[] {
  if (!hideNewbieSystems) return hotspots;
  return hotspots.filter(hotspot => !isNewPilotZoneSystem(hotspot.starSystem));
}

function findBestSaleForHotspot(
  hotspot: MiningHotspot,
  candidates: NearbySellCandidate[]
): { unitPrice: number; stationName: string; starSystem: string; distanceLy: number } | null {
  return findBestSaleForCommodity(hotspot.commodityName, candidates);
}

function findBestSaleForCommodity(
  commodityName: string,
  candidates: NearbySellCandidate[]
): { unitPrice: number; stationName: string; starSystem: string; distanceLy: number } | null {
  const commodityKey = normalizeCommodityName(commodityName);
  let best: { unitPrice: number; stationName: string; starSystem: string; distanceLy: number } | null = null;

  for (const candidate of candidates) {
    for (const commodity of candidate.commodities) {
      if (normalizeCommodityName(commodity.name) !== commodityKey && normalizeCommodityName(commodity.localisedName) !== commodityKey) continue;
      if (commodity.stationSellPrice <= 0) continue;

      if (!best || commodity.stationSellPrice > best.unitPrice) {
        best = {
          unitPrice: commodity.stationSellPrice,
          stationName: candidate.stationName,
          starSystem: candidate.starSystem,
          distanceLy: candidate.distanceLy
        };
      }
    }
  }

  return best;
}

function formatHotspotDistance(hotspot: MiningHotspot): string {
  const distance = hotspotDistanceLy(hotspot);
  return distance === null ? '' : ` | ${distance.toFixed(1)} LY from here`;
}

function hotspotDistanceLy(hotspot: MiningHotspot): number | null {
  const currentPosition = currentState.starPos;
  const hotspotPosition = eddnMarketCache.getSystemCoordinates(hotspot.starSystem);
  if (currentPosition === null || hotspotPosition === null) return null;
  return calculateDistanceLy(currentPosition, hotspotPosition);
}

function formatSystemAccessFlag(starSystem: string): string {
  return isNewPilotZoneSystem(starSystem) ? `${starSystem} ${orange('! NEWBIE')}` : starSystem;
}

function handleLanguageMenuInput(text: string): void {
  const selectedLanguage = languageFromMenuInput(text);

  if (selectedLanguage !== null) {
    language = selectedLanguage;
    persistAppConfig();
    languageMenuOpen = false;
    render();
    return;
  }

  if (text === '\u001b' || text === '\u0003') {
    languageMenuOpen = false;
    render();
  }
}

function persistAppConfig(): void {
  appConfig = {
    ...appConfig,
    language,
    sellRangeLy: normalizeSellRange(sellRangeLy),
    spanshRangeLy: normalizeSellRange(spanshRangeLy),
    hideNewbieSystems,
    timeZone: appConfig.timeZone
  };
  saveAppConfig(appConfig);
}

function persistResolvedStartupConfig(): void {
  appConfig = {
    ...appConfig,
    language,
    sellRangeLy: normalizeSellRange(sellRangeLy),
    spanshRangeLy: normalizeSellRange(spanshRangeLy),
    hideNewbieSystems
  };
  saveAppConfig(appConfig);
}

function formatClock(): string {
  try {
    return new Intl.DateTimeFormat(localeForLanguage(language), {
      timeZone: appConfig.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat(localeForLanguage(language), {
      timeZone: 'Europe/Rome',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date());
  }
}

function localeForLanguage(value: Language): string {
  if (value === 'it') return 'it-IT';
  if (value === 'fr') return 'fr-FR';
  if (value === 'de') return 'de-DE';
  return 'en-US';
}

function languageFromMenuInput(text: string): Language | null {
  if (text === '1') return 'it';
  if (text === '2') return 'en';
  if (text === '3') return 'fr';
  if (text === '4') return 'de';
  return null;
}

function renderEddnStatus(): string {
  const stats = eddnMarketCache.stats();
  if (!eddnEnabled) {
    return `Market cache: ${stats.stationMarkets} markets loaded | ${stats.systemCoordinates} system coords. EDDN disabled; start with --eddn for live updates.`;
  }

  return `Market cache: ${stats.stationMarkets} markets loaded | ${stats.systemCoordinates} system coords. EDDN: live, updating.`;
}

function scheduleEddnAdvisorRefresh(): void {
  if (eddnRefreshQueued) return;

  eddnRefreshQueued = true;
  setTimeout(() => {
    eddnRefreshQueued = false;
    recomputeAdvisors();
    render();
  }, 5_000);
}

function handleClosedOutputPipe(): void {
  process.stdout.on('error', error => {
    if ((error as NodeJS.ErrnoException).code === 'EPIPE') process.exit(0);
    throw error;
  });

  process.stderr.on('error', error => {
    if ((error as NodeJS.ErrnoException).code === 'EPIPE') process.exit(0);
    throw error;
  });
}

function persistMarketCache(): void {
  saveMarketCacheSnapshot(eddnMarketCache.snapshot());
}

function inferStationLandingPad(stationType: string | null): 'Small' | 'Medium' | 'Large' | 'Unknown' {
  if (!stationType) return 'Unknown';

  const normalized = stationType.toLowerCase();
  if (normalized.includes('outpost')) return 'Medium';
  if (normalized.includes('settlement') || normalized.includes('crater')) return 'Medium';
  if (normalized.includes('coriolis') || normalized.includes('orbis') || normalized.includes('ocellus') || normalized.includes('asteroid') || normalized.includes('dodec')) return 'Large';

  return 'Unknown';
}

function buildLocalUnitPriceMap(market: MarketState): Record<string, number> {
  const prices: Record<string, number> = {};

  for (const line of market.cargoLines) {
    if (isUtilityCargo(line.cargo)) continue;
    if (!line.sellable || line.unitSellPrice <= 0) continue;
    prices[normalizeCommodityName(line.cargo.name)] = line.unitSellPrice;
    prices[normalizeCommodityName(line.cargo.localisedName)] = line.unitSellPrice;
  }

  return prices;
}

function buildReferenceUnitPriceMap(market: MarketState): Record<string, number> {
  const prices: Record<string, number> = {};

  for (const item of market.items) {
    if (item.meanPrice === null || item.meanPrice <= 0) continue;
    prices[normalizeCommodityName(item.name)] = item.meanPrice;
    prices[normalizeCommodityName(item.localisedName)] = item.meanPrice;
  }

  return prices;
}

function closeCargoSessionIfNeeded(hadMiningCargo: boolean, hasNextMiningCargo: boolean): void {
  if (!hadMiningCargo || hasNextMiningCargo) return;

  if (pendingMiningSaleClose && getOpenMiningRun(currentState.miningRunLedger)) {
    const miningRunLedger = closeOpenMiningRun(
      currentState.miningRunLedger,
      'cargo-sold-empty',
      lastMiningSaleTimestamp ?? currentState.lastTimestamp,
      currentState
    );
    currentState = { ...currentState, miningRunLedger };
    saveMiningRunLedger(miningRunLedger);
    pendingMiningSaleClose = false;
    lastMiningSaleTimestamp = null;
  }

  currentState = {
    ...currentState,
    lastProspectedAsteroid: null,
    prospectorAssessment: emptyProspectorAssessmentState()
  };
  runtimeMessage = getOpenMiningRun(currentState.miningRunLedger)
    ? 'Mining cargo cleared: live prospector cleaned; mining run left open until sale-empty or manual close.'
    : 'Mining cargo sold: mining run closed and live prospector cleaned.';
}

function clearDockedProspectorWithoutMiningCargo(): void {
  if (hasMiningCargo(currentState.cargo)) return;
  if (!currentState.docked) return;
  if (currentState.lastProspectedAsteroid === null) return;

  currentState = {
    ...currentState,
    lastProspectedAsteroid: null,
    prospectorAssessment: emptyProspectorAssessmentState()
  };
}

function hasMiningCargo(cargo: CargoItem[]): boolean {
  return cargo.some(item => !isUtilityCargo(item));
}

function isUtilityCargo(item: CargoItem): boolean {
  const normalized = normalizeCommodityName(item.name);
  return normalized === 'drones' || normalized === 'limpet' || normalized === 'limpets';
}

function mergeAndPersistHotspots(incoming: MiningHotspot[]): void {
  const merged = mergeHotspots(hotspotCache, incoming);
  const changed = merged.length !== hotspotCache.length;
  hotspotCache = merged;
  currentState = { ...currentState, miningHotspots: hotspotCache };
  if (changed) saveHotspotCache(hotspotCache);
}

function formatCredits(value: number): string {
  return Math.round(value).toLocaleString(language === 'it' ? 'it-IT' : 'en-US');
}

function orange(text: string): string {
  return `\u001b[38;5;208m${text}\u001b[0m`;
}

function green(text: string): string {
  return `\u001b[32m${text}\u001b[0m`;
}

function red(text: string): string {
  return `\u001b[31m${text}\u001b[0m`;
}

function cyan(text: string): string {
  return `\u001b[36m${text}\u001b[0m`;
}

function magenta(text: string): string {
  return `\u001b[35m${text}\u001b[0m`;
}

function bright(text: string): string {
  return `\u001b[97m${text}\u001b[0m`;
}

function bold(text: string): string {
  return `\u001b[1m${text}\u001b[0m`;
}

function dim(text: string): string {
  return `\u001b[2m${text}\u001b[0m`;
}

function resetSalesBaselineManually(): void {
  const referenceUnitPrices = buildReferenceUnitPriceMap(currentState.market);
  const nextLedger = repriceSalesLedger(currentState.salesLedger, referenceUnitPrices);
  currentState = { ...currentState, salesLedger: nextLedger };
  saveSalesLedger(nextLedger);

  runtimeMessage = Object.keys(referenceUnitPrices).length > 0
    ? `Sales references refreshed: ${Object.keys(referenceUnitPrices).length} mean prices available.`
    : 'Sales references refreshed: no useful mean prices available right now.';
  recomputeAdvisors();
  render();
}

function exportSalesHistoryManually(): void {
  const exported = exportSalesLedger(currentState.salesLedger);
  runtimeMessage = `Sales exported: ${exported.csvPath} and ${exported.jsonPath}`;
  render();
}

function cleanOldMarketCacheManually(): void {
  const result = eddnMarketCache.pruneStationMarketsOlderThan(72);
  persistMarketCache();
  runtimeMessage = `Market cache cleaned: removed ${result.removedStationMarkets}, kept ${result.keptStationMarkets}.`;
  recomputeAdvisors();
  render();
}

function closeMiningRunManually(): void {
  if (!getOpenMiningRun(currentState.miningRunLedger)) {
    runtimeMessage = 'No open mining run to close.';
    render();
    return;
  }

  const miningRunLedger = closeOpenMiningRun(
    currentState.miningRunLedger,
    'manual',
    currentState.lastTimestamp ?? new Date().toISOString(),
    currentState
  );
  currentState = { ...currentState, miningRunLedger };
  saveMiningRunLedger(miningRunLedger);
  pendingMiningSaleClose = false;
  lastMiningSaleTimestamp = null;
  runtimeMessage = 'Mining run closed manually.';
  render();
}

function handleJournalEvent(event: JournalEvent): void {
  const nextRunLedgerFromEvent = applyMiningRunEvent(currentState.miningRunLedger, event, currentState);
  if (nextRunLedgerFromEvent !== currentState.miningRunLedger) {
    currentState = { ...currentState, miningRunLedger: nextRunLedgerFromEvent };
    saveMiningRunLedger(nextRunLedgerFromEvent);
  }

  if (event.event !== 'MarketSell') return;

  const previousTransactionIds = new Set(currentState.salesLedger.seenTransactionIds);
  const nextLedger = applySaleEventToLedger(currentState.salesLedger, event, buildReferenceUnitPriceMap(currentState.market));
  if (nextLedger === currentState.salesLedger) return;

  const newTransaction = nextLedger.transactions.find(transaction => !previousTransactionIds.has(transaction.id)) ?? null;
  if (newTransaction !== null) {
    const miningRunLedger = applyMiningRunSale(currentState.miningRunLedger, newTransaction, currentState);
    currentState = { ...currentState, miningRunLedger };
    saveMiningRunLedger(miningRunLedger);
    pendingMiningSaleClose = true;
    lastMiningSaleTimestamp = newTransaction.timestamp;
  }

  currentState = { ...currentState, salesLedger: nextLedger };
  saveSalesLedger(nextLedger);
  render();
}

async function backfillSalesFromLatestJournal(): Promise<void> {
  try {
    const latestJournal = findLatestJournalFile(journalDirectory);
    const saleEvents = await readSaleEventsFromJournal(latestJournal);
    let ledger = currentState.salesLedger;
    const referenceUnitPrices = buildReferenceUnitPriceMap(currentState.market);

    for (const event of saleEvents) {
      ledger = applySaleEventToLedger(ledger, event, referenceUnitPrices);
    }

    ledger = repriceSalesLedger(ledger, referenceUnitPrices);

    if (ledger !== currentState.salesLedger) {
      currentState = { ...currentState, salesLedger: ledger };
      saveSalesLedger(ledger);
      render();
    }
  } catch {
    // Missing Journal is already reported by the watcher; sales backfill can wait.
  }
}
