import type { CommanderState, MiningTools } from '../commander/types.js';
import type { Language } from './i18n.js';
import { t } from './i18n.js';
import { APP_VERSION } from '../appVersion.js';
import { isNewPilotZoneSystem } from '../market/restrictedSystems.js';
import { calculateProfitabilityHistory, latestCompletedRunProfitability } from '../mining/miningProfitability.js';
import { normalizeCommodityName } from '../market/marketAnalyzer.js';
import type { SpanshMiningZoneAdvice } from '../spansh/spanshMiningAdvisor.js';
import { isMarketAtCurrentDock } from '../market/currentMarket.js';

export interface RenderOptions {
  showSalesHistory?: boolean;
  showRunProfitability?: boolean;
  showProfitabilityHistory?: boolean;
  spanshMiningAdvice?: SpanshMiningZoneAdvice[];
}

const renderWidth = 116;

function titleLine(title: string): string {
  const cleanTitle = ` ${title} `;
  const remaining = Math.max(0, renderWidth - cleanTitle.length - 2);
  const left = Math.floor(remaining / 2);
  const right = remaining - left;
  return cyan(`${'='.repeat(left)}${cleanTitle}${'='.repeat(right)}`);
}

function dividerLine(): string {
  return dim('='.repeat(renderWidth));
}

function sectionLine(title: string): string {
  const label = ` ${title} `;
  return cyan(`--${label}${'-'.repeat(Math.max(0, renderWidth - visibleLength(label) - 2))}`);
}

function renderSection(title: string, lines: string[]): string[] {
  return [
    sectionLine(title),
    ...lines,
    ''
  ];
}

function renderKeyValues(rows: Array<[string, string]>): string[] {
  const labelWidth = Math.min(24, Math.max(...rows.map(([label]) => visibleLength(label)), 1));

  return rows.flatMap(([label, value]) => {
    const prefix = `${label.padEnd(labelWidth)} : `;
    return wrapLine(`${prefix}${value}`, renderWidth, ' '.repeat(visibleLength(prefix)));
  });
}

function wrapLines(lines: string[]): string[] {
  return lines.flatMap(line => wrapLine(line, renderWidth));
}

function wrapLine(line: string, width: number, continuationIndent?: string): string[] {
  if (visibleLength(line) <= width) return [line];

  const indent = continuationIndent ?? leadingWhitespace(line);
  const wrapped: string[] = [];
  let remaining = line;

  while (visibleLength(remaining) > width) {
    const splitAt = findWrapIndex(remaining, width);
    if (splitAt <= 0) break;

    wrapped.push(remaining.slice(0, splitAt).trimEnd());
    remaining = `${indent}${remaining.slice(splitAt).trimStart()}`;
  }

  wrapped.push(remaining);
  return wrapped;
}

function findWrapIndex(value: string, width: number): number {
  let visible = 0;
  let lastSpace = -1;

  for (let index = 0; index < value.length; index += 1) {
    const escapeMatch = value.slice(index).match(/^\u001b\[[0-9;]*m/);
    if (escapeMatch) {
      index += escapeMatch[0].length - 1;
      continue;
    }

    const char = value[index];
    visible += 1;
    if (char === ' ' || char === '|' || char === ',') lastSpace = index + 1;
    if (visible >= width) return lastSpace > 0 ? lastSpace : index + 1;
  }

  return value.length;
}

function leadingWhitespace(value: string): string {
  return value.match(/^\s*/)?.[0] ?? '';
}

function visibleLength(value: string): number {
  return value.replace(/\u001b\[[0-9;]*m/g, '').length;
}

export function renderCommanderState(state: CommanderState, language: Language = 'it', options: RenderOptions = {}): string {
  const cargoUsed = state.cargo.reduce((sum, item) => sum + item.count, 0);
  const cargoCapacity = state.ship.cargoCapacity ?? '?';

  const lines = [
    '',
    titleLine(`ED Mining Assistant v${APP_VERSION} - ${t(language, 'title')}`),
    ...renderKeyValues([
      [t(language, 'commander'), bright(state.commander ?? t(language, 'notDetected'))],
      [t(language, 'system'), cyan(state.currentSystem ?? t(language, 'notDetected'))],
      [t(language, 'station'), state.docked ? cyan(state.currentStation ?? t(language, 'dockedUnknownStation')) : dim(t(language, 'notDocked'))],
      [t(language, 'lastDockedStation'), formatLastDockedStation(state, language)],
      [t(language, 'stationType'), state.stationType ?? t(language, 'notDetected')],
      ['Market ID', String(state.marketId ?? t(language, 'notDetected'))],
      [t(language, 'ship'), cyan(state.ship.shipLocalised ?? state.ship.shipType ?? t(language, 'notDetected'))],
      [t(language, 'shipName'), bright(state.ship.shipName ?? t(language, 'notDetected'))],
      [t(language, 'landingPad'), state.ship.landingPadRequired],
      ['Cargo', formatCargoCapacity(cargoUsed, state.ship.cargoCapacity)],
      [t(language, 'miningTools'), renderMiningTools(state.ship.miningTools, language)]
    ]),
    '',
    ...renderSection(t(language, 'miningPlan'), renderMiningPlan(state, language, options.spanshMiningAdvice ?? [])),
    ...renderSection(t(language, 'prospector'), renderProspector(state, language)),
    ...renderSection(t(language, 'miningRun'), renderMiningRun(state, language)),
    ...(options.showRunProfitability
      ? renderSection(t(language, 'profitRunTitle'), renderRunProfitability(state, language))
      : []),
    ...(options.showProfitabilityHistory
      ? renderSection(t(language, 'profitHistoryTitle'), renderProfitabilityHistory(state, language))
      : []),
    ...renderSection(t(language, 'currentCargo'), renderCargo(state, language)),
    ...renderSection(
      t(language, isMarketAtCurrentDock(state, state.market) ? 'localSale' : 'lastVisitedMarket'),
      renderLocalMarket(state, language)
    ),
    ...renderSection(t(language, 'nearbySell', { distance: state.nearbySellAdvisor.maxDistanceLy }), renderNearbySellAdvisor(state, language)),
    ...renderSection(t(language, 'salesLedger'), renderSalesLedger(state, language)),
    ...(options.showSalesHistory ? renderSalesHistory(state, language) : []),
    dividerLine(),
    `${t(language, 'lastEvent')}: ${state.lastEvent ?? t(language, 'none')} ${state.lastTimestamp ? `(${state.lastTimestamp})` : ''}`,
    `Journal: ${state.journalFile ?? t(language, 'notDetected')}`,
    dividerLine(),
    ''
  ];

  return wrapLines(lines).join('\n');
}

function renderRunProfitability(state: CommanderState, language: Language): string[] {
  const metric = latestCompletedRunProfitability(state.miningRunLedger);
  if (!metric) return [`  ${t(language, 'profitRunNone')}`];

  const history = calculateProfitabilityHistory(state.miningRunLedger);
  const comparison = history?.latestVsAveragePercent === null || history?.latestVsAveragePercent === undefined
    ? '-'
    : formatPercentDelta(history.latestVsAveragePercent, language);

  return [
    `  ${t(language, metric.durationEstimated ? 'profitDurationEstimated' : 'profitDuration', {
      value: formatDuration(metric.durationMs)
    })}`,
    `  ${t(language, 'profitProspected', { value: metric.run.prospectedAsteroids })} | ${t(language, 'profitCores', { value: metric.run.coreFinds.length })}`,
    `  ${t(language, 'profitSold', { value: formatDecimal(metric.soldTons, language, 0) })}`,
    `  ${t(language, 'profitRevenue', { value: bright(formatCredits(metric.run.revenue, language)) })}`,
    `  ${t(language, 'profitPerTon', { value: bright(formatNullableCredits(metric.revenuePerTon, language)) })}`,
    `  ${t(language, 'profitPerHour', { value: colorProfitability(metric.revenuePerHour, history?.revenuePerHour, language) })}`,
    `  ${t(language, 'profitTonsPerHour', { value: formatNullableDecimal(metric.tonsPerHour, language) })}`,
    `  ${t(language, 'profitPerProspector', { value: formatNullableDecimal(metric.tonsPerProspector, language) })}`,
    `  ${t(language, 'profitExtra', { value: formatGain(metric.run.extraVsReference, language) })}`,
    `  ${t(language, 'profitComparison', { value: comparison })}`
  ];
}

function renderProfitabilityHistory(state: CommanderState, language: Language): string[] {
  const history = calculateProfitabilityHistory(state.miningRunLedger);
  if (!history) return [`  ${t(language, 'profitHistoryNone')}`];

  const duration = `${formatDuration(history.totalDurationMs)}${history.estimatedDurationRuns > 0 ? ' *' : ''}`;

  return [
    `  ${t(language, 'profitHistoryRuns', { value: history.completedRuns })}`,
    `  ${t(language, 'profitHistoryDuration', { value: duration })}`,
    `  ${t(language, 'profitHistorySold', { value: formatDecimal(history.totalSoldTons, language, 0) })}`,
    `  ${t(language, 'profitHistoryRevenue', { value: bright(formatCredits(history.totalRevenue, language)) })}`,
    `  ${t(language, 'profitHistoryExtra', { value: formatGain(history.totalExtraVsReference, language) })}`,
    `  ${t(language, 'profitHistoryWeighted', { value: bright(formatNullableCredits(history.revenuePerHour, language)) })}`,
    `  ${t(language, 'profitHistoryPerTon', { value: bright(formatNullableCredits(history.revenuePerTon, language)) })}`,
    `  ${t(language, 'profitHistoryTonsPerHour', { value: formatNullableDecimal(history.tonsPerHour, language) })}`,
    `  ${t(language, 'profitHistoryBest', { value: formatNullableCredits(history.bestRevenuePerHour, language) })}`,
    `  ${t(language, 'profitHistoryWorst', { value: formatNullableCredits(history.worstRevenuePerHour, language) })}`
  ];
}

function formatDuration(value: number | null): string {
  if (value === null || value <= 0) return '-';
  const totalMinutes = Math.max(1, Math.round(value / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${minutes}m`;
}

function formatNullableCredits(value: number | null, language: Language): string {
  return value === null ? '-' : formatCredits(Math.round(value), language);
}

function formatNullableDecimal(value: number | null, language: Language): string {
  return value === null ? '-' : formatDecimal(value, language, 2);
}

function formatDecimal(value: number, language: Language, digits: number): string {
  const locale = language === 'it' ? 'it-IT' : language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : 'en-US';
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

function formatPercentDelta(value: number, language: Language): string {
  const formatted = formatDecimal(Math.abs(value), language, 1);
  if (value > 0.05) return green(`+${formatted}%`);
  if (value < -0.05) return red(`-${formatted}%`);
  return `${formatted}%`;
}

function colorProfitability(value: number | null, average: number | null | undefined, language: Language): string {
  if (value === null) return '-';
  const text = formatCredits(Math.round(value), language);
  if (!average || average <= 0) return bright(text);
  if (value >= average * 1.05) return green(text);
  if (value <= average * 0.95) return red(text);
  return orange(text);
}

function renderMiningRun(state: CommanderState, language: Language): string[] {
  const run = state.miningRunLedger.runs.at(-1);
  if (!run) return [`  ${t(language, 'miningRunNone')}`];

  const body = [run.bodyName, run.ringName].filter(Boolean).join(' | ') || '-';
  const lines = [
    `  ${t(language, 'miningRunSummary', {
      status: formatRunStatus(run.status),
      startReason: run.startReason,
      revenue: formatCredits(run.revenue, language),
      extra: formatGain(run.extraVsReference, language)
    })}`,
    `  ${t(language, 'miningRunStarted', { time: run.startedAt ?? '-' })}`,
    `  ${t(language, 'miningRunLocation', { system: run.lastSystem ?? run.startSystem ?? '-', body })}`,
    `  ${t(language, 'miningRunStats', { prospected: run.prospectedAsteroids, cores: run.coreFinds.length })}`
  ];

  if (run.endedAt !== null) {
    lines.push(`  ${t(language, 'miningRunEnded', { time: run.endedAt, endReason: run.endReason ?? '-' })}`);
  }
  if (run.coreFinds.length > 0) {
    lines.push(`  ${green(t(language, 'miningRunCoreFinds', { items: run.coreFinds.join(', ') }))}`);
  }
  if (run.refined.length > 0) {
    lines.push(`  ${t(language, 'miningRunRefined', { items: formatRunCommodities(run.refined) })}`);
  }
  if (run.sold.length > 0) {
    lines.push(`  ${t(language, 'miningRunSold', { items: formatRunCommodities(run.sold) })}`);
  }

  return lines;
}

function formatRunStatus(status: CommanderState['miningRunLedger']['runs'][number]['status']): string {
  if (status === 'open') return cyan('OPEN');
  if (status === 'manual-closed') return orange('MANUAL-CLOSED');
  return green('CLOSED');
}

function formatRunCommodities(commodities: CommanderState['miningRunLedger']['runs'][number]['refined']): string {
  return commodities
    .slice()
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map(item => `${item.localisedName}: ${item.count} t`)
    .join(', ');
}

function renderProspector(state: CommanderState, language: Language): string[] {
  const assessment = state.prospectorAssessment;
  if (assessment.status === 'none') return [`  ${t(language, 'prospectorNone')}`];

  const action = formatProspectorAction(assessment.action, language);
  const score = assessment.score === null ? t(language, 'prospectorUnknown') : formatCredits(assessment.score, language);
  const reason = assessment.reason ?? t(language, 'prospectorUnknown');
  const coreLine = state.lastProspectedAsteroid?.motherlodeMaterial
    ? [`  ${green(t(language, 'prospectorCore', { commodity: state.lastProspectedAsteroid.motherlodeMaterial }))}`]
    : [];

  return [
    `  ${t(language, 'prospectorSummary', { action, score: bright(score), reason })}`,
    ...coreLine,
    ...assessment.bestLines.map(line => `  ${t(language, 'prospectorLine', {
      action: formatProspectorAction(line.action, language),
      commodity: magenta(line.commodityName),
      proportion: Math.round(line.proportion),
      note: line.note ?? '-',
      reference: line.referenceUnitPrice === null ? t(language, 'prospectorUnknown') : formatCredits(line.referenceUnitPrice, language),
      price: line.bestUnitPrice === null ? t(language, 'prospectorUnknown') : formatCredits(line.bestUnitPrice, language),
      value: line.valueIndex === null ? t(language, 'prospectorUnknown') : formatCredits(line.valueIndex, language),
      station: line.stationName && line.starSystem
        ? `${line.stationName}, ${formatSystemWithAccessFlag(line.starSystem)}${line.distanceLy === null ? '' : ` ${line.distanceLy.toFixed(1)} LY`}`
        : t(language, 'prospectorUnknown')
    })}`)
  ];
}

function formatProspectorAction(action: CommanderState['prospectorAssessment']['action'], language: Language): string {
  if (action === 'mine') return green(t(language, 'prospectorMine'));
  if (action === 'consider') return yellow(t(language, 'prospectorConsider'));
  if (action === 'skip') return red(t(language, 'prospectorSkip'));
  return t(language, 'prospectorUnknown');
}

function yellow(text: string): string {
  return `\u001b[33m${text}\u001b[0m`;
}

function renderMiningPlan(
  state: CommanderState,
  language: Language,
  spanshAdvice: SpanshMiningZoneAdvice[]
): string[] {
  const plan = state.miningRecommendations;
  const readiness = plan.shipReady
    ? green(t(language, 'miningShipReady'))
    : red(t(language, 'miningShipNotReady'));
  const lines = [`  ${readiness}`];

  if (!plan.shipReady) {
    lines.push(`  ${red(t(language, 'miningMissingTools', { items: plan.missingTools.join(', ') }))}`);
  }

  if (plan.status === 'not-configured') {
    if (spanshAdvice.some(item => item.targets.length > 0)) {
      lines.push(...renderSpanshOnlyPlan(spanshAdvice, language));
    } else {
      lines.push(`  ${t(language, 'miningNoSource')}`);
    }
    return lines;
  }

  if (plan.status === 'no-market-data' || plan.recommended.length === 0) {
    if (spanshAdvice.some(item => item.targets.length > 0)) {
      lines.push(...renderSpanshOnlyPlan(spanshAdvice, language));
    } else {
      lines.push(`  ${t(language, 'miningNoMarketData')}`);
    }
    return lines;
  }

  lines.push(`  ${t(language, 'miningRecommended')}`);
  lines.push(...plan.recommended.slice(0, 5).flatMap((line, index) =>
    renderUnifiedMiningRecommendation(line, index + 1, language, spanshAdvice)
  ));

  return lines;
}

function renderSpanshOnlyPlan(
  spanshAdvice: SpanshMiningZoneAdvice[],
  language: Language
): string[] {
  const useful: Array<{
    advice: SpanshMiningZoneAdvice;
    target: SpanshMiningZoneAdvice['targets'][number];
  }> = [];
  const seenCommodities = new Set<string>();

  for (const advice of spanshAdvice) {
    for (const target of advice.targets) {
      const key = normalizeCommodityName(target.commodityName);
      if (seenCommodities.has(key)) continue;
      seenCommodities.add(key);
      useful.push({ advice, target });
      if (useful.length >= 5) break;
    }
    if (useful.length >= 5) break;
  }

  return [
    `  ${t(language, 'miningSpanshRecommended')}`,
    ...useful.flatMap(({ advice, target }, index) => {
      return [
        `    ${index + 1}. ${magenta(target.commodityName)} | ${bright(formatCredits(target.unitPrice, language))} cr/t | ${formatFreshness(target.freshness, language)}`,
        `       ${t(language, 'miningLocationSpansh', {
          system: cyan(formatSystemWithAccessFlag(advice.zone.systemName)),
          distance: colorDistance(advice.zone.distanceLy).replace(' LY', ''),
          body: cyan(advice.zone.bodyName),
          ring: cyan(advice.ring.name),
          rating: formatSpanshRating(advice.rating, language)
        })}`,
        `       ${t(language, 'miningSpanshSale', {
          station: cyan(target.stationName),
          system: cyan(formatSystemWithAccessFlag(target.marketSystem)),
          distance: colorDistance(target.marketDistanceLy).replace(' LY', ''),
          price: bright(formatCredits(target.unitPrice, language)),
          demand: formatDemandValue(target.demand, language),
          freshness: formatFreshness(target.freshness, language)
        })}`
      ];
    })
  ];
}

function renderUnifiedMiningRecommendation(
  line: CommanderState['miningRecommendations']['recommended'][number],
  rank: number,
  language: Language,
  spanshAdvice: SpanshMiningZoneAdvice[]
): string[] {
  const advice = findSpanshAdvice(line.commodityName, spanshAdvice);
  const rows = [
    `    ${rank}. ${magenta(line.commodityName)} | ${bright(formatCredits(line.bestUnitPrice, language))} cr/t | ${formatFreshness(line.dataFreshness, language)}`,
    `       MERCATO ORA: ${cyan(line.stationName)}, ${cyan(formatSystemWithAccessFlag(line.starSystem))} | ${colorDistance(line.distanceLy)} | ${formatDemandValue(line.demand, language)}`
  ];

  if (line.miningLocation !== null) {
    const body = [
      line.miningLocation.bodyName,
      line.miningLocation.ringName,
      line.miningLocation.starSystem
    ].filter(Boolean).join(' | ');
    rows.push(`       ${green(t(language, 'miningLocationJournal', { body }))}`);
  }

  if (!advice) {
    rows.push(`       ${orange(t(language, 'miningSpanshUnavailable'))}`);
    return rows;
  }

  rows.push(`       ${t(language, 'miningLocationSpansh', {
    system: cyan(formatSystemWithAccessFlag(advice.zone.systemName)),
    distance: colorDistance(advice.zone.distanceLy).replace(' LY', ''),
    body: cyan(advice.zone.bodyName),
    ring: cyan(advice.ring.name),
    rating: formatSpanshRating(advice.rating, language)
  })}`);

  const target = findSpanshTarget(line.commodityName, advice);
  if (target) {
    rows.push(`       ${t(language, 'miningSpanshSale', {
      station: cyan(target.stationName),
      system: cyan(formatSystemWithAccessFlag(target.marketSystem)),
      distance: colorDistance(target.marketDistanceLy).replace(' LY', ''),
      price: bright(formatCredits(target.unitPrice, language)),
      demand: formatDemandValue(target.demand, language),
      freshness: formatFreshness(target.freshness, language)
    })}`);
  }

  return rows;
}

function findSpanshAdvice(
  commodityName: string,
  advice: SpanshMiningZoneAdvice[]
): SpanshMiningZoneAdvice | null {
  const key = normalizeCommodityName(commodityName);
  return advice.find(item => item.targets.some(target => normalizeCommodityName(target.commodityName) === key))
    ?? advice.find(item => item.ring.signals.some(signal => normalizeCommodityName(signal.name) === key))
    ?? null;
}

function findSpanshTarget(
  commodityName: string,
  advice: SpanshMiningZoneAdvice
): SpanshMiningZoneAdvice['targets'][number] | null {
  const key = normalizeCommodityName(commodityName);
  return advice.targets.find(target => normalizeCommodityName(target.commodityName) === key) ?? null;
}

function formatSpanshRating(rating: SpanshMiningZoneAdvice['rating'], language: Language): string {
  if (rating === 'excellent') return green(t(language, 'spanshRatingExcellent'));
  if (rating === 'good') return green(t(language, 'spanshRatingGood'));
  if (rating === 'moderate') return orange(t(language, 'spanshRatingModerate'));
  if (rating === 'weak') return red(t(language, 'spanshRatingWeak'));
  return orange(t(language, 'spanshRatingNoMarket'));
}

function renderSalesLedger(state: CommanderState, language: Language): string[] {
  const ledger = state.salesLedger;

  return [
    `  ${t(language, 'salesTotalRevenue', { value: formatCredits(ledger.totalRevenue, language) })}`,
    `  ${t(language, 'salesTotalExtra', { value: formatGain(ledger.totalExtraVsReference, language) })}`
  ];
}

function renderSalesHistory(state: CommanderState, language: Language): string[] {
  const transactions = state.salesLedger.transactions.slice(-10).reverse();

  if (transactions.length === 0) {
    return [`${t(language, 'salesHistoryTitle')}:`, `  ${t(language, 'salesHistoryEmpty')}`];
  }

  return [
    `${t(language, 'salesHistoryTitle')}:`,
    ...transactions.map(transaction => `  ${transaction.localisedName}: ${transaction.count} t | ${formatCredits(transaction.totalSale, language)} cr | ${formatGain(transaction.extraVsReference, language)}`)
  ];
}

function renderNearbySellAdvisor(state: CommanderState, language: Language): string[] {
  const advisor = state.nearbySellAdvisor;

  if (advisor.status === 'not-configured') return [`  ${t(language, 'nearbyNotConfigured')}`];
  if (advisor.status === 'no-cargo') return [`  ${t(language, 'nearbyNoCargo')}`];
  if (advisor.status === 'no-candidates') return [`  ${t(language, 'nearbyNoCandidates')}`];
  if (advisor.best === null) return [`  ${t(language, 'nearbyNoCandidates')}`];

  const topResults = advisor.results.slice(0, 3);

  return [
    `  ${renderPrimarySellRecommendation(state, language)}`,
    `  ${t(language, 'nearbyTopMarkets')}`,
    ...topResults.flatMap((result, index) => renderRankedMarket(result, index + 1, language)),
    `  ${t(language, 'nearbyCandidates', { count: advisor.candidateCount })}`,
    `  ${t(language, 'nearbyCovered', { items: advisor.best.matchedCommodityNames.join(', ') || '-' })}`,
    `  ${t(language, 'nearbyPrices')}`,
    ...advisor.best.priceLines.map(line => `    ${t(language, 'nearbyPriceLine', {
      commodity: line.commodityName,
      count: line.count,
      price: formatCredits(line.unitPrice, language),
      delta: formatUnitDelta(line, language),
      value: formatCredits(line.totalValue, language),
      demand: formatDemandForCount(line.demand, line.count, language)
    })}`),
    ...(advisor.best.missingCommodityNames.length > 0
      ? [`  ${t(language, 'nearbyMissing', { items: advisor.best.missingCommodityNames.join(', ') })}`]
      : [])
  ];
}

function renderPrimarySellRecommendation(state: CommanderState, language: Language): string {
  const best = state.nearbySellAdvisor.best;
  if (best === null) return t(language, 'nearbyNoCandidates');

  const bestIsCurrentStation = state.docked
    && normalizeStationName(best.candidate.stationName) === normalizeStationName(state.currentStation)
    && normalizeStationName(best.candidate.starSystem) === normalizeStationName(state.currentSystem);
  const hasCurrentLocalMarket = isMarketAtCurrentDock(state, state.market);
  const localValue = hasCurrentLocalMarket ? state.market.cargoLocalValue ?? 0 : 0;
  const trivialGainThreshold = Math.max(50_000, localValue * 0.01);
  const gain = best.gainVsLocal ?? null;

  if (bestIsCurrentStation) {
    return green(t(language, 'nearbyRecommendationSellHere', {
      station: cyan(best.candidate.stationName),
      value: formatCredits(best.totalValue, language)
    }));
  }

  if (hasCurrentLocalMarket && gain !== null && localValue > 0 && gain > 0 && gain <= trivialGainThreshold) {
    return green(t(language, 'nearbyRecommendationStayLocal', {
      gain: formatGain(gain, language)
    }));
  }

  if (gain === null || gain > 0) {
    return green(t(language, 'nearbyRecommendationTravel', {
      station: cyan(best.candidate.stationName),
      system: cyan(formatSystemWithAccessFlag(best.candidate.starSystem)),
      distance: best.candidate.distanceLy.toFixed(1),
      value: formatCredits(best.totalValue, language),
      gain: formatGain(gain, language)
    }));
  }

  return green(t(language, 'nearbyRecommendationStayLocal', {
    gain: formatGain(0, language)
  }));
}

function renderRankedMarket(
  result: CommanderState['nearbySellAdvisor']['results'][number],
  rank: number,
  language: Language
): string[] {
  const warnings = marketWarnings(result, language);
  return [
    `  ${t(language, 'nearbyRankedMarket', {
      rank,
      station: cyan(result.candidate.stationName),
      system: cyan(formatSystemWithAccessFlag(result.candidate.starSystem)),
      distance: colorDistance(result.candidate.distanceLy).replace(' LY', ''),
      value: bright(formatCredits(result.totalValue, language)),
      gain: formatGain(result.gainVsLocal, language),
      freshness: formatFreshness(result.dataFreshness, language)
    })}`,
    `    ${t(language, 'nearbyOverall', { status: formatOverallGain(result.gainVsLocal, language) })}`,
    ...(warnings.length > 0
      ? [`    ${t(language, 'nearbyWarnings', { items: warnings.join('; ') })}`]
      : [])
  ];
}

function renderCargo(state: CommanderState, language: Language): string[] {
  if (state.cargo.length === 0) return [`  ${t(language, 'noCargo')}`];
  return state.cargo.map(item => `  ${magenta(item.localisedName)}: ${bright(String(item.count))} t`);
}

function renderLocalMarket(state: CommanderState, language: Language): string[] {
  if (state.market.items.length === 0) return [`  ${t(language, 'marketMissing')}`];

  const marketIsCurrent = isMarketAtCurrentDock(state, state.market);
  const header = `  ${t(language, 'market')}: ${cyan(state.market.stationName ?? t(language, 'notDetected'))} | ${cyan(state.market.starSystem ?? t(language, 'notDetected'))} | ${dim(state.market.timestamp ?? t(language, 'notDetected'))}`;
  const total = `  ${t(language, marketIsCurrent ? 'cargoValue' : 'cargoValueAtLastMarket')}: ${bright(formatCredits(state.market.cargoLocalValue ?? 0, language))} cr | ${renderMarketSummary(state, language)}`;
  const locationWarning = marketIsCurrent ? [] : [`  ${orange(t(language, 'marketNotCurrent'))}`];

  if (state.market.cargoLines.length === 0) return [header, ...locationWarning, total, `  ${t(language, 'noCargoToEvaluate')}`];

  return [
    header,
    ...locationWarning,
    total,
    ...state.market.cargoLines.map(line => {
      if (!line.sellable) return `  ${magenta(line.cargo.localisedName)}: ${renderAction(line, language, marketIsCurrent)}`;

      const delta = line.priceVsMeanPercent === null ? '' : `, ${formatColoredPercent(line.priceVsMeanPercent)}`;
      return `  ${magenta(line.cargo.localisedName)}: ${bright(formatCredits(line.unitSellPrice, language))} cr/t${delta} | ${bright(formatCredits(line.totalValue, language))} cr | ${renderAction(line, language, marketIsCurrent)}`;
    })
  ];
}

function formatLastDockedStation(state: CommanderState, language: Language): string {
  if (!state.lastDockedStation) return dim(t(language, 'notDetected'));
  const system = state.lastDockedSystem ? ` | ${state.lastDockedSystem}` : '';
  return dim(`${state.lastDockedStation}${system}`);
}

function renderMiningTools(tools: MiningTools, language: Language): string {
  const labels: string[] = [];
  if (tools.miningLaser) labels.push('Mining Laser');
  if (tools.abrasionBlaster) labels.push('Abrasion Blaster');
  if (tools.subSurfaceDisplacementMissile) labels.push('Sub-surface Missile');
  if (tools.seismicChargeLauncher) labels.push('Seismic Charge');
  if (tools.prospectorLimpetController) labels.push('Prospector Controller');
  if (tools.collectorLimpetController) labels.push('Collector Controller');
  if (tools.detailedSurfaceScanner) labels.push('Detailed Surface Scanner');
  if (tools.refinery) labels.push('Refinery');
  return labels.length > 0 ? cyan(labels.join(', ')) : dim(t(language, 'none'));
}

function renderAction(
  line: CommanderState['market']['cargoLines'][number],
  language: Language,
  marketIsCurrent: boolean
): string {
  if (line.sellable && !marketIsCurrent) return dim(t(language, 'priceAtLastMarket'));
  if (line.sellable && line.meanPrice !== null && line.unitSellPrice >= line.meanPrice * 1.1) return green(t(language, 'goodLocalPrice'));
  if (line.sellable && line.meanPrice !== null && line.unitSellPrice < line.meanPrice * 0.85) return red(t(language, 'belowMean'));
  if (line.sellable) return green(t(language, 'sellHere'));
  if (line.miningPriority === 'High') return green(t(language, 'holdHigh'));
  if (line.miningPriority === 'Medium') return orange(t(language, 'holdMedium'));
  if (line.miningPriority === 'Low') return red(t(language, 'sacrificeLow'));
  if (line.miningPriority === 'Utility') return dim(t(language, 'utilityCargo'));
  return dim(t(language, 'unknownCargo'));
}

function renderMarketSummary(state: CommanderState, language: Language): string {
  const sellableLines = state.market.cargoLines.filter(line => line.sellable);
  if (sellableLines.length === 0) return t(language, 'marketSummaryNoPrice');

  const pricedWithMean = sellableLines.filter(line => line.priceVsMeanPercent !== null);
  if (pricedWithMean.length === 0) return t(language, 'marketSummaryMixed');

  const belowMean = pricedWithMean.filter(line => (line.priceVsMeanPercent ?? 0) < -15).length;
  const good = pricedWithMean.filter(line => (line.priceVsMeanPercent ?? 0) >= 10).length;

  if (belowMean === pricedWithMean.length) return red(t(language, 'marketSummaryLow'));
  if (good === pricedWithMean.length) return green(t(language, 'marketSummaryGood'));
  return orange(t(language, 'marketSummaryMixed'));
}

function formatCargoCapacity(used: number, capacity: number | null): string {
  if (capacity === null || capacity <= 0) return `${used}/? t`;
  const text = `${used}/${capacity} t`;
  const fill = used / capacity;
  if (fill >= 1) return red(text);
  if (fill >= 0.8) return orange(text);
  return green(text);
}

function colorDistance(distanceLy: number): string {
  const text = `${distanceLy.toFixed(1)} LY`;
  if (distanceLy <= 20) return green(text);
  if (distanceLy <= 50) return orange(text);
  return red(text);
}

function formatDemandValue(value: number | null, language: Language): string {
  if (value === null) return dim(t(language, 'demandUnknown'));
  const text = `${t(language, 'demand')} ${formatCredits(value, language)}`;
  if (value >= 1_000) return green(text);
  if (value >= 100) return orange(text);
  return red(text);
}

function formatCredits(value: number, language: Language): string {
  return Math.round(value).toLocaleString(localeForLanguage(language));
}

function formatGain(value: number | null, language: Language): string {
  if (value === null) return 'n/a';
  const sign = value > 0 ? '+' : '';
  return colorBySign(`${sign}${formatCredits(value, language)} cr`, value);
}

function formatDemand(value: number | null, language: Language): string {
  if (value === null) return t(language, 'demandUnknown');
  return `${t(language, 'demand')} ${formatCredits(value, language)}`;
}

function formatDemandForCount(value: number | null, count: number, language: Language): string {
  if (value === null) return t(language, 'demandUnknown');

  const base = formatDemand(value, language);
  if (value >= count) return `${base}, ${green(t(language, 'demandOk'))}`;
  return `${base}, ${red(t(language, 'demandLow'))}`;
}

function formatUnitDelta(line: CommanderState['nearbySellAdvisor']['results'][number]['priceLines'][number], language: Language): string {
  if (line.unitGain === null || line.unitGainPercent === null) return 'vs local n/a';

  const sign = line.unitGain > 0 ? '+' : '';
  return `${colorBySign(`${sign}${formatCredits(line.unitGain, language)} cr/t`, line.unitGain)}, ${formatColoredPercent(line.unitGainPercent)} vs local`;
}

function formatAge(valueHours: number | null, language: Language): string {
  if (valueHours === null) return t(language, 'unknownAge');
  if (valueHours < 1) return `${Math.max(1, Math.round(valueHours * 60))} min`;
  if (valueHours < 48) return `${Math.round(valueHours)} h`;
  return `${Math.round(valueHours / 24)} d`;
}

function formatFreshness(
  freshness: CommanderState['nearbySellAdvisor']['results'][number]['dataFreshness'] | CommanderState['miningRecommendations']['recommended'][number]['dataFreshness'],
  language: Language
): string {
  if (freshness === 'fresh') return green(t(language, 'nearbyFreshnessFresh'));
  if (freshness === 'stale') return orange(t(language, 'nearbyFreshnessStale'));
  if (freshness === 'old') return red(t(language, 'nearbyFreshnessOld'));
  return t(language, 'nearbyFreshnessUnknown');
}

function formatOverallGain(value: number | null, language: Language): string {
  if (value === null) return t(language, 'nearbyOverallPositive');
  if (value >= 1_000_000) return green(t(language, 'nearbyOverallStrong'));
  if (value > 0) return green(t(language, 'nearbyOverallPositive'));
  return red(t(language, 'nearbyOverallWeak'));
}

function marketWarnings(
  result: CommanderState['nearbySellAdvisor']['results'][number],
  language: Language
): string[] {
  const warnings: string[] = [];

  if (result.matchedTons < result.totalTons) {
    warnings.push(t(language, 'nearbyWarningPartialCargo', {
      matched: result.matchedTons,
      total: result.totalTons
    }));
  }

  if (result.dataFreshness === 'stale' || result.dataFreshness === 'unknown') {
    warnings.push(t(language, 'nearbyWarningStaleData'));
  }

  if (isNewPilotZoneSystem(result.candidate.starSystem)) {
    warnings.push(orange(t(language, 'nearbyWarningNewPilotZone')));
  }

  for (const line of result.priceLines) {
    if (line.unitGain !== null && line.unitGain < 0) {
      warnings.push(t(language, 'nearbyWarningWeakLine', { commodity: line.commodityName }));
    }
    if (line.demand !== null && line.demand < line.count) {
      warnings.push(t(language, 'nearbyWarningLowDemand', { commodity: line.commodityName }));
    }
  }

  return warnings.slice(0, 4);
}

function normalizeStationName(value: string | null): string {
  return (value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function formatSystemWithAccessFlag(starSystem: string): string {
  return isNewPilotZoneSystem(starSystem) ? `${starSystem} ${orange('! NEWBIE')}` : starSystem;
}

function formatPercent(value: number): string {
  const rounded = Math.round(value);
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

function formatColoredPercent(value: number): string {
  return colorBySign(formatPercent(value), value);
}

function colorBySign(text: string, value: number): string {
  if (value > 0) return green(text);
  if (value < 0) return red(text);
  return text;
}

function green(text: string): string {
  return `\u001b[32m${text}\u001b[0m`;
}

function red(text: string): string {
  return `\u001b[31m${text}\u001b[0m`;
}

function orange(text: string): string {
  return `\u001b[38;5;208m${text}\u001b[0m`;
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

function dim(text: string): string {
  return `\u001b[2m${text}\u001b[0m`;
}

function localeForLanguage(language: Language): string {
  if (language === 'en') return 'en-US';
  if (language === 'fr') return 'fr-FR';
  if (language === 'de') return 'de-DE';
  return 'it-IT';
}
