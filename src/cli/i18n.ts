export type Language = 'it' | 'en' | 'fr' | 'de';

type TranslationKey =
  | 'title'
  | 'notDetected'
  | 'notDocked'
  | 'dockedUnknownStation'
  | 'commander'
  | 'system'
  | 'station'
  | 'lastDockedStation'
  | 'stationType'
  | 'ship'
  | 'shipName'
  | 'landingPad'
  | 'miningTools'
  | 'currentCargo'
  | 'noCargo'
  | 'localSale'
  | 'lastVisitedMarket'
  | 'miningPlan'
  | 'miningShipReady'
  | 'miningShipNotReady'
  | 'miningMissingTools'
  | 'miningNoMarketData'
  | 'miningNoSource'
  | 'miningRecommended'
  | 'miningRecommendationLine'
  | 'miningLocationKnown'
  | 'miningLocationUnknown'
  | 'miningLocationJournal'
  | 'miningLocationSpansh'
  | 'miningSpanshSale'
  | 'miningSpanshUnavailable'
  | 'miningSpanshRecommended'
  | 'prospector'
  | 'prospectorNone'
  | 'prospectorMine'
  | 'prospectorConsider'
  | 'prospectorSkip'
  | 'prospectorUnknown'
  | 'prospectorSummary'
  | 'prospectorCore'
  | 'prospectorLine'
  | 'miningRun'
  | 'miningRunNone'
  | 'miningRunSummary'
  | 'miningRunStarted'
  | 'miningRunEnded'
  | 'miningRunLocation'
  | 'miningRunStats'
  | 'miningRunCoreFinds'
  | 'miningRunRefined'
  | 'miningRunSold'
  | 'profitRunTitle'
  | 'profitHistoryTitle'
  | 'profitRunNone'
  | 'profitHistoryNone'
  | 'profitDuration'
  | 'profitDurationEstimated'
  | 'profitSold'
  | 'profitRevenue'
  | 'profitPerTon'
  | 'profitPerHour'
  | 'profitTonsPerHour'
  | 'profitPerProspector'
  | 'profitExtra'
  | 'profitProspected'
  | 'profitCores'
  | 'profitComparison'
  | 'profitHistoryRuns'
  | 'profitHistoryDuration'
  | 'profitHistorySold'
  | 'profitHistoryRevenue'
  | 'profitHistoryExtra'
  | 'profitHistoryWeighted'
  | 'profitHistoryPerTon'
  | 'profitHistoryTonsPerHour'
  | 'profitHistoryBest'
  | 'profitHistoryWorst'
  | 'profitRunControl'
  | 'profitHistoryControl'
  | 'marketMissing'
  | 'market'
  | 'cargoValue'
  | 'cargoValueAtLastMarket'
  | 'marketNotCurrent'
  | 'priceAtLastMarket'
  | 'noCargoToEvaluate'
  | 'demand'
  | 'demandLow'
  | 'demandOk'
  | 'demandUnknown'
  | 'mean'
  | 'meanUnknown'
  | 'lastEvent'
  | 'none'
  | 'goodLocalPrice'
  | 'belowMean'
  | 'sellHere'
  | 'holdHigh'
  | 'holdMedium'
  | 'sacrificeLow'
  | 'utilityCargo'
  | 'unknownCargo'
  | 'marketSummaryGood'
  | 'marketSummaryLow'
  | 'marketSummaryMixed'
  | 'marketSummaryNoPrice'
  | 'nearbySell'
  | 'nearbyNotConfigured'
  | 'nearbyNoCargo'
  | 'nearbyNoCandidates'
  | 'nearbyBest'
  | 'nearbyCovered'
  | 'nearbyMissing'
  | 'nearbyCandidates'
  | 'nearbyPrices'
  | 'nearbyPriceLine'
  | 'nearbyRecommendationSellHere'
  | 'nearbyRecommendationStayLocal'
  | 'nearbyRecommendationTravel'
  | 'nearbyTopMarkets'
  | 'nearbyRankedMarket'
  | 'nearbyOverall'
  | 'nearbyOverallStrong'
  | 'nearbyOverallPositive'
  | 'nearbyOverallWeak'
  | 'nearbyFreshnessFresh'
  | 'nearbyFreshnessStale'
  | 'nearbyFreshnessOld'
  | 'nearbyFreshnessUnknown'
  | 'nearbyWarnings'
  | 'nearbyWarningWeakLine'
  | 'nearbyWarningLowDemand'
  | 'nearbyWarningPartialCargo'
  | 'nearbyWarningStaleData'
  | 'nearbyWarningNewPilotZone'
  | 'salesLedger'
  | 'salesTotalRevenue'
  | 'salesTotalExtra'
  | 'salesLast'
  | 'salesHistoryTitle'
  | 'salesHistoryEmpty'
  | 'salesHistoryControl'
  | 'dataAge'
  | 'unknownAge'
  | 'vsLocal'
  | 'refreshCargo'
  | 'refreshMarket'
  | 'startup'
  | 'clock'
  | 'languageControl'
  | 'languageMenuTitle'
  | 'languageMenuCancel'
  | 'spanshControl'
  | 'spanshRangeControl'
  | 'spanshRangeChanged'
  | 'spanshTitle'
  | 'spanshLoading'
  | 'spanshNoPosition'
  | 'spanshNoResults'
  | 'spanshSummary'
  | 'spanshZone'
  | 'spanshSignals'
  | 'spanshNoSignals'
  | 'spanshError'
  | 'spanshRing'
  | 'spanshTarget'
  | 'spanshMarket'
  | 'spanshRating'
  | 'spanshRatingExcellent'
  | 'spanshRatingGood'
  | 'spanshRatingModerate'
  | 'spanshRatingWeak'
  | 'spanshRatingNoMarket'
  | 'spanshEconomicNote';

const translations: Record<Language, Record<TranslationKey, string>> = {
  it: {
    title: 'stato comandante',
    notDetected: 'non rilevato',
    notDocked: 'non attraccato',
    dockedUnknownStation: 'attraccato, stazione non rilevata',
    commander: 'Commander',
    system: 'Sistema',
    station: 'Stazione',
    lastDockedStation: 'Ultima stazione',
    stationType: 'Tipo stazione',
    ship: 'Nave',
    shipName: 'Nome nave',
    landingPad: 'Landing pad richiesto',
    miningTools: 'Strumenti mining',
    currentCargo: 'Cargo attuale',
    noCargo: 'nessun cargo rilevato',
    localSale: 'Vendita locale',
    lastVisitedMarket: 'Ultimo mercato visitato',
    miningPlan: 'Piano mining',
    miningShipReady: 'nave pronta per mining',
    miningShipNotReady: 'nave non pronta per mining',
    miningMissingTools: 'Manca: {items}',
    miningNoMarketData: 'nessun dato mercato utile per consigliare cosa minare',
    miningNoSource: 'fonte dati mercati non configurata',
    miningRecommended: 'Target vendita migliori se li mini:',
    miningRecommendationLine: '{commodity}: {price} cr/t | vendi a {station}, {system} | {distance} LY | domanda {demand} | {freshness} | dove: {location}',
    miningLocationKnown: '{body}',
    miningLocationUnknown: 'hotspot/ring non noto, scansiona anelli',
    miningLocationJournal: 'DOVE JOURNAL: {body}',
    miningLocationSpansh: 'DOVE SPANSH: {system} | {distance} LY | {body} | {ring} | {rating}',
    miningSpanshSale: 'VENDI DALLA ZONA: {station}, {system} | {distance} LY | {price} cr/t | {demand} | {freshness}',
    miningSpanshUnavailable: 'SPANSH: nessuna zona compatibile nella ricerca corrente; premi p o cambia fascia con z',
    miningSpanshRecommended: 'Opportunita complete Spansh + EDDN:',
    prospector: 'Prospector live',
    prospectorNone: 'nessun asteroide prospettato',
    prospectorMine: 'MINA',
    prospectorConsider: 'VALUTA',
    prospectorSkip: 'SALTA',
    prospectorUnknown: 'n/d',
    prospectorSummary: '{action} | score {score} | {reason}',
    prospectorCore: 'Core rilevato: {commodity} | metodo certo: seismic charge',
    prospectorLine: '{action} {commodity}: {proportion}% | {note} | ref {reference} cr/t | live {price} cr/t | indice {value} | vendi a {station}',
    miningRun: 'Run mining',
    miningRunNone: 'nessuna run mining tracciata',
    miningRunSummary: '{status} | motivo start {startReason} | incasso {revenue} cr | extra {extra}',
    miningRunStarted: 'Start: {time}',
    miningRunEnded: 'Fine: {time} | motivo {endReason}',
    miningRunLocation: 'Dove: {system} | {body}',
    miningRunStats: 'Asteroidi prospettati: {prospected} | core: {cores}',
    miningRunCoreFinds: 'Core trovati: {items}',
    miningRunRefined: 'Raffinato: {items}',
    miningRunSold: 'Venduto: {items}',
    profitRunTitle: 'Profittevolezza run conclusa',
    profitHistoryTitle: 'Profittevolezza storica',
    profitRunNone: 'nessuna run conclusa e completamente venduta',
    profitHistoryNone: 'storico insufficiente',
    profitDuration: 'Tempo mining attivo: {value}',
    profitDurationEstimated: 'Durata run stimata: {value}',
    profitSold: 'Venduto: {value} t',
    profitRevenue: 'Incasso tracciato: {value} cr',
    profitPerTon: 'Valore medio: {value} cr/t',
    profitPerHour: 'Redditivita oraria: {value} cr/h',
    profitTonsPerHour: 'Rendimento mining: {value} t/h',
    profitPerProspector: 'Rendimento prospector: {value} t/asteroide',
    profitExtra: 'Extra vs media mercato: {value}',
    profitProspected: 'Asteroidi prospettati: {value}',
    profitCores: 'Core trovati: {value}',
    profitComparison: 'Confronto con media storica: {value}',
    profitHistoryRuns: 'Run concluse: {value}',
    profitHistoryDuration: 'Tempo mining totale: {value}',
    profitHistorySold: 'Tonnellate vendute: {value} t',
    profitHistoryRevenue: 'Incasso totale: {value} cr',
    profitHistoryExtra: 'Extra totale vs media: {value}',
    profitHistoryWeighted: 'Media ponderata: {value} cr/h',
    profitHistoryPerTon: 'Valore medio: {value} cr/t',
    profitHistoryTonsPerHour: 'Rendimento medio: {value} t/h',
    profitHistoryBest: 'Migliore run: {value} cr/h',
    profitHistoryWorst: 'Peggiore run: {value} cr/h',
    profitRunControl: 'Premi f per mostrare/nascondere la profittevolezza dell ultima run conclusa.',
    profitHistoryControl: 'Premi g per mostrare/nascondere la profittevolezza storica.',
    marketMissing: 'Market.json non rilevato',
    market: 'Market',
    cargoValue: 'Valore cargo locale',
    cargoValueAtLastMarket: 'Valore cargo all ultimo mercato',
    marketNotCurrent: 'Nave non presente in questo mercato: prezzi conservati come riferimento, non come vendita locale.',
    priceAtLastMarket: 'prezzo ultimo mercato',
    noCargoToEvaluate: 'nessun cargo da valutare',
    demand: 'domanda',
    demandLow: 'LOW demand',
    demandOk: 'OK demand',
    demandUnknown: 'domanda n/d',
    mean: 'media',
    meanUnknown: 'media n/d',
    lastEvent: 'Ultimo evento',
    none: 'nessuno',
    goodLocalPrice: 'vendi qui',
    belowMean: 'sotto media',
    sellHere: 'vendibile qui',
    holdHigh: 'tieni',
    holdMedium: 'tieni se hai spazio',
    sacrificeLow: 'sacrificabile',
    utilityCargo: 'utility',
    unknownCargo: 'non prezzato',
    marketSummaryGood: 'prezzi locali buoni',
    marketSummaryLow: 'prezzi sotto media',
    marketSummaryMixed: 'prezzi misti',
    marketSummaryNoPrice: 'nessun prezzo locale utile',
    nearbySell: 'Vendita entro {distance} LY',
    nearbyNotConfigured: 'fonte dati mercati non configurata',
    nearbyNoCargo: 'nessun cargo minerario da vendere',
    nearbyNoCandidates: 'nessun candidato utile nella cache live EDDN finora',
    nearbyBest: 'Best: {station} | {system} | {distance} LY | {value} cr | {gain} vs locale | dato {age}',
    nearbyCovered: 'Copre: {items}',
    nearbyMissing: 'Manca: {items}',
    nearbyCandidates: 'Candidati valutati: {count}',
    nearbyPrices: 'Prezzi best market:',
    nearbyPriceLine: '{commodity}: {count} t x {price} cr/t ({delta}) = {value} cr ({demand})',
    nearbyRecommendationSellHere: 'Raccomandazione: VENDI QUI a {station} | {value} cr | miglior opzione attuale',
    nearbyRecommendationStayLocal: 'Raccomandazione: VENDI QUI | alternativa migliore solo {gain} sopra il locale',
    nearbyRecommendationTravel: 'Raccomandazione: vai a {station}, {system} | {distance} LY | {value} cr | {gain} vs locale',
    nearbyTopMarkets: 'Top mercati, cargo complessivo:',
    nearbyRankedMarket: '#{rank}: {station} | {system} | {distance} LY | {value} cr | {gain} vs locale | {freshness}',
    nearbyOverall: 'Totale: {status}',
    nearbyOverallStrong: 'guadagno complessivo forte',
    nearbyOverallPositive: 'guadagno complessivo positivo',
    nearbyOverallWeak: 'guadagno complessivo debole',
    nearbyFreshnessFresh: 'dati OK',
    nearbyFreshnessStale: 'dati non freschi',
    nearbyFreshnessOld: 'dati vecchi',
    nearbyFreshnessUnknown: 'eta dati n/d',
    nearbyWarnings: 'Note: {items}',
    nearbyWarningWeakLine: '{commodity} debole',
    nearbyWarningLowDemand: '{commodity} LOW demand',
    nearbyWarningPartialCargo: 'copre {matched}/{total} t',
    nearbyWarningStaleData: 'dato mercato non fresco',
    nearbyWarningNewPilotZone: 'sistema newbie/permit-risk',
    salesLedger: 'Incassi tracciati',
    salesTotalRevenue: 'Totale incassato: {value} cr',
    salesTotalExtra: 'Extra vs media mercato: {value}',
    salesLast: 'Ultima vendita: {commodity} {count} t | {value} cr | extra {extra}',
    salesHistoryTitle: 'Storico vendite',
    salesHistoryEmpty: 'nessuna vendita tracciata',
    salesHistoryControl: 'Premi s per mostrare/nascondere lo storico vendite.',
    dataAge: '{age}',
    unknownAge: 'eta n/d',
    vsLocal: '{gain}',
    refreshCargo: 'Refresh: watcher live + refresh automatico ogni {minutes} min. Premi r per rileggere tutto subito.',
    refreshMarket: 'Market.json: watcher live + refresh automatico ogni {minutes} min. Premi m per rileggere subito.',
    startup: 'Lettura Journal in corso. Lascia questa finestra aperta mentre giochi.',
    clock: 'Ora sistema: {time} ({timeZone})',
    languageControl: 'Lingua: {language}. Premi l per cambiare lingua.',
    languageMenuTitle: 'Scegli lingua: 1 Italiano, 2 English, 3 Francais, 4 Deutsch',
    languageMenuCancel: 'Esc per annullare',
    spanshControl: 'Spansh: premi p per mostrare/nascondere e aggiornare le zone minerarie.',
    spanshRangeControl: 'Range zone Spansh: {range} LY. Premi z per cambiarlo.',
    spanshRangeChanged: 'Range zone Spansh cambiato: {range} LY.',
    spanshTitle: 'Zone minerarie Spansh',
    spanshLoading: 'ricerca Spansh in corso...',
    spanshNoPosition: 'coordinate del sistema non disponibili',
    spanshNoResults: 'nessun anello Pristine conosciuto nel raggio selezionato',
    spanshSummary: 'Da {origin} | fascia {range} LY | aggiornato {time} | {count} risultati',
    spanshZone: '#{rank}: {system} | {distance} LY | {body} | {reserve} | {arrival} ls',
    spanshSignals: '{ring} | {type} | hotspot: {signals} | dati {updated}',
    spanshNoSignals: 'nessun hotspot noto',
    spanshError: 'ricerca Spansh non riuscita: {message}',
    spanshRing: 'ANELLO',
    spanshTarget: 'TARGET',
    spanshMarket: 'MERCATO',
    spanshRating: 'VALUTAZIONE',
    spanshRatingExcellent: 'ECCELLENTE',
    spanshRatingGood: 'INTERESSANTE',
    spanshRatingModerate: 'DISCRETA',
    spanshRatingWeak: 'DEBOLE',
    spanshRatingNoMarket: 'MERCATO NON TROVATO',
    spanshEconomicNote: 'Stima basata su hotspot Spansh e mercati EDDN entro {range} LY dalla zona.'
  },
  en: {
    title: 'commander status',
    notDetected: 'not detected',
    notDocked: 'not docked',
    dockedUnknownStation: 'docked, station not detected',
    commander: 'Commander',
    system: 'System',
    station: 'Station',
    lastDockedStation: 'Last docked station',
    stationType: 'Station type',
    ship: 'Ship',
    shipName: 'Ship name',
    landingPad: 'Required landing pad',
    miningTools: 'Mining tools',
    currentCargo: 'Current cargo',
    noCargo: 'no cargo detected',
    localSale: 'Local sale',
    lastVisitedMarket: 'Last visited market',
    miningPlan: 'Mining plan',
    miningShipReady: 'ship ready for mining',
    miningShipNotReady: 'ship not ready for mining',
    miningMissingTools: 'Missing: {items}',
    miningNoMarketData: 'no useful market data to recommend what to mine',
    miningNoSource: 'market data source not configured',
    miningRecommended: 'Best sale targets if mined:',
    miningRecommendationLine: '{commodity}: {price} cr/t | sell at {station}, {system} | {distance} LY | demand {demand} | {freshness} | where: {location}',
    miningLocationKnown: '{body}',
    miningLocationUnknown: 'hotspot/ring unknown, scan rings',
    miningLocationJournal: 'JOURNAL LOCATION: {body}',
    miningLocationSpansh: 'SPANSH LOCATION: {system} | {distance} LY | {body} | {ring} | {rating}',
    miningSpanshSale: 'SELL FROM ZONE: {station}, {system} | {distance} LY | {price} cr/t | {demand} | {freshness}',
    miningSpanshUnavailable: 'SPANSH: no compatible zone in the current search; press p or change band with z',
    miningSpanshRecommended: 'Complete Spansh + EDDN opportunities:',
    prospector: 'Live prospector',
    prospectorNone: 'no asteroid prospected',
    prospectorMine: 'MINE',
    prospectorConsider: 'CONSIDER',
    prospectorSkip: 'SKIP',
    prospectorUnknown: 'n/a',
    prospectorSummary: '{action} | score {score} | {reason}',
    prospectorCore: 'Core detected: {commodity} | confirmed method: seismic charge',
    prospectorLine: '{action} {commodity}: {proportion}% | {note} | ref {reference} cr/t | live {price} cr/t | index {value} | sell at {station}',
    miningRun: 'Mining run',
    miningRunNone: 'no tracked mining run',
    miningRunSummary: '{status} | start reason {startReason} | revenue {revenue} cr | extra {extra}',
    miningRunStarted: 'Start: {time}',
    miningRunEnded: 'End: {time} | reason {endReason}',
    miningRunLocation: 'Where: {system} | {body}',
    miningRunStats: 'Prospected asteroids: {prospected} | cores: {cores}',
    miningRunCoreFinds: 'Core finds: {items}',
    miningRunRefined: 'Refined: {items}',
    miningRunSold: 'Sold: {items}',
    profitRunTitle: 'Completed run profitability',
    profitHistoryTitle: 'Historical profitability',
    profitRunNone: 'no completed and fully sold mining run',
    profitHistoryNone: 'not enough history',
    profitDuration: 'Active mining time: {value}',
    profitDurationEstimated: 'Estimated run duration: {value}',
    profitSold: 'Sold: {value} t',
    profitRevenue: 'Tracked revenue: {value} cr',
    profitPerTon: 'Average value: {value} cr/t',
    profitPerHour: 'Hourly profitability: {value} cr/h',
    profitTonsPerHour: 'Mining yield: {value} t/h',
    profitPerProspector: 'Prospector yield: {value} t/asteroid',
    profitExtra: 'Extra vs market mean: {value}',
    profitProspected: 'Prospected asteroids: {value}',
    profitCores: 'Core finds: {value}',
    profitComparison: 'Compared with historical average: {value}',
    profitHistoryRuns: 'Completed runs: {value}',
    profitHistoryDuration: 'Total mining time: {value}',
    profitHistorySold: 'Tons sold: {value} t',
    profitHistoryRevenue: 'Total revenue: {value} cr',
    profitHistoryExtra: 'Total extra vs mean: {value}',
    profitHistoryWeighted: 'Weighted average: {value} cr/h',
    profitHistoryPerTon: 'Average value: {value} cr/t',
    profitHistoryTonsPerHour: 'Average yield: {value} t/h',
    profitHistoryBest: 'Best run: {value} cr/h',
    profitHistoryWorst: 'Worst run: {value} cr/h',
    profitRunControl: 'Press f to show/hide the latest completed run profitability.',
    profitHistoryControl: 'Press g to show/hide historical profitability.',
    marketMissing: 'Market.json not detected',
    market: 'Market',
    cargoValue: 'Local cargo value',
    cargoValueAtLastMarket: 'Cargo value at last market',
    marketNotCurrent: 'Ship is not at this market: prices are retained as reference, not as a local sale.',
    priceAtLastMarket: 'last market price',
    noCargoToEvaluate: 'no cargo to evaluate',
    demand: 'demand',
    demandLow: 'LOW demand',
    demandOk: 'OK demand',
    demandUnknown: 'demand n/a',
    mean: 'mean',
    meanUnknown: 'mean n/a',
    lastEvent: 'Last event',
    none: 'none',
    goodLocalPrice: 'sell here',
    belowMean: 'below mean',
    sellHere: 'sellable here',
    holdHigh: 'hold',
    holdMedium: 'hold if space allows',
    sacrificeLow: 'sacrificeable',
    utilityCargo: 'utility',
    unknownCargo: 'not priced',
    marketSummaryGood: 'good local prices',
    marketSummaryLow: 'prices below mean',
    marketSummaryMixed: 'mixed prices',
    marketSummaryNoPrice: 'no useful local price',
    nearbySell: 'Sell within {distance} LY',
    nearbyNotConfigured: 'market data source not configured',
    nearbyNoCargo: 'no mining cargo to sell',
    nearbyNoCandidates: 'no useful candidate in the live EDDN cache yet',
    nearbyBest: 'Best: {station} | {system} | {distance} LY | {value} cr | {gain} vs local | data {age}',
    nearbyCovered: 'Covers: {items}',
    nearbyMissing: 'Missing: {items}',
    nearbyCandidates: 'Candidates checked: {count}',
    nearbyPrices: 'Best market prices:',
    nearbyPriceLine: '{commodity}: {count} t x {price} cr/t ({delta}) = {value} cr ({demand})',
    nearbyRecommendationSellHere: 'Recommendation: SELL HERE at {station} | {value} cr | best current option',
    nearbyRecommendationStayLocal: 'Recommendation: SELL HERE | best alternative is only {gain} above local',
    nearbyRecommendationTravel: 'Recommendation: go to {station}, {system} | {distance} LY | {value} cr | {gain} vs local',
    nearbyTopMarkets: 'Top markets, overall cargo:',
    nearbyRankedMarket: '#{rank}: {station} | {system} | {distance} LY | {value} cr | {gain} vs local | {freshness}',
    nearbyOverall: 'Overall: {status}',
    nearbyOverallStrong: 'strong overall gain',
    nearbyOverallPositive: 'positive overall gain',
    nearbyOverallWeak: 'weak overall gain',
    nearbyFreshnessFresh: 'data OK',
    nearbyFreshnessStale: 'stale data',
    nearbyFreshnessOld: 'old data',
    nearbyFreshnessUnknown: 'data age n/a',
    nearbyWarnings: 'Notes: {items}',
    nearbyWarningWeakLine: '{commodity} weak line',
    nearbyWarningLowDemand: '{commodity} LOW demand',
    nearbyWarningPartialCargo: 'covers {matched}/{total} t',
    nearbyWarningStaleData: 'market data not fresh',
    nearbyWarningNewPilotZone: 'newbie/permit-risk system',
    salesLedger: 'Tracked sales',
    salesTotalRevenue: 'Total cashed: {value} cr',
    salesTotalExtra: 'Extra vs market mean: {value}',
    salesLast: 'Last sale: {commodity} {count} t | {value} cr | extra {extra}',
    salesHistoryTitle: 'Sales history',
    salesHistoryEmpty: 'no tracked sales',
    salesHistoryControl: 'Press s to show/hide sales history.',
    dataAge: '{age}',
    unknownAge: 'age n/a',
    vsLocal: '{gain}',
    refreshCargo: 'Refresh: live watcher + automatic refresh every {minutes} min. Press r to reload everything now.',
    refreshMarket: 'Market.json: live watcher + automatic refresh every {minutes} min. Press m to reload now.',
    startup: 'Reading Journal. Keep this window open while you play.',
    clock: 'System time: {time} ({timeZone})',
    languageControl: 'Language: {language}. Press l to change language.',
    languageMenuTitle: 'Choose language: 1 Italiano, 2 English, 3 Francais, 4 Deutsch',
    languageMenuCancel: 'Esc to cancel',
    spanshControl: 'Spansh: press p to show/hide and refresh mining zones.',
    spanshRangeControl: 'Spansh zone range: {range} LY. Press z to change it.',
    spanshRangeChanged: 'Spansh zone range changed: {range} LY.',
    spanshTitle: 'Spansh mining zones',
    spanshLoading: 'searching Spansh...',
    spanshNoPosition: 'current system coordinates are unavailable',
    spanshNoResults: 'no known Pristine ring in the selected range',
    spanshSummary: 'From {origin} | band {range} LY | updated {time} | {count} results',
    spanshZone: '#{rank}: {system} | {distance} LY | {body} | {reserve} | {arrival} ls',
    spanshSignals: '{ring} | {type} | hotspots: {signals} | data {updated}',
    spanshNoSignals: 'no known hotspot',
    spanshError: 'Spansh search failed: {message}',
    spanshRing: 'RING',
    spanshTarget: 'TARGET',
    spanshMarket: 'MARKET',
    spanshRating: 'RATING',
    spanshRatingExcellent: 'EXCELLENT',
    spanshRatingGood: 'INTERESTING',
    spanshRatingModerate: 'MODERATE',
    spanshRatingWeak: 'WEAK',
    spanshRatingNoMarket: 'MARKET NOT FOUND',
    spanshEconomicNote: 'Estimate based on Spansh hotspots and EDDN markets within {range} LY of the zone.'
  },
  fr: {
    title: 'etat commandant',
    notDetected: 'non detecte',
    notDocked: 'non arrime',
    dockedUnknownStation: 'arrime, station non detectee',
    commander: 'Commandant',
    system: 'Systeme',
    station: 'Station',
    lastDockedStation: 'Derniere station',
    stationType: 'Type station',
    ship: 'Vaisseau',
    shipName: 'Nom vaisseau',
    landingPad: 'Pad requis',
    miningTools: 'Outils minage',
    currentCargo: 'Cargo actuel',
    noCargo: 'aucun cargo detecte',
    localSale: 'Vente locale',
    lastVisitedMarket: 'Dernier marche visite',
    miningPlan: 'Plan minage',
    miningShipReady: 'vaisseau pret pour le minage',
    miningShipNotReady: 'vaisseau pas pret pour le minage',
    miningMissingTools: 'Manque: {items}',
    miningNoMarketData: 'aucune donnee marche utile pour recommander quoi miner',
    miningNoSource: 'source donnees marche non configuree',
    miningRecommended: 'Meilleurs objectifs de vente si mines:',
    miningRecommendationLine: '{commodity}: {price} cr/t | vendre a {station}, {system} | {distance} LY | demande {demand} | {freshness} | ou: {location}',
    miningLocationKnown: '{body}',
    miningLocationUnknown: 'hotspot/anneau inconnu, scanner les anneaux',
    miningLocationJournal: 'LIEU JOURNAL: {body}',
    miningLocationSpansh: 'LIEU SPANSH: {system} | {distance} LY | {body} | {ring} | {rating}',
    miningSpanshSale: 'VENDRE DEPUIS LA ZONE: {station}, {system} | {distance} LY | {price} cr/t | {demand} | {freshness}',
    miningSpanshUnavailable: 'SPANSH: aucune zone compatible dans la recherche; appuyez sur p ou changez la plage avec z',
    miningSpanshRecommended: 'Opportunites completes Spansh + EDDN:',
    prospector: 'Prospector live',
    prospectorNone: 'aucun asteroide prospecte',
    prospectorMine: 'MINER',
    prospectorConsider: 'EVALUER',
    prospectorSkip: 'PASSER',
    prospectorUnknown: 'n/d',
    prospectorSummary: '{action} | score {score} | {reason}',
    prospectorCore: 'Core detecte: {commodity} | methode certaine: charge sismique',
    prospectorLine: '{action} {commodity}: {proportion}% | {note} | ref {reference} cr/t | live {price} cr/t | indice {value} | vendre a {station}',
    miningRun: 'Run minage',
    miningRunNone: 'aucune run minage suivie',
    miningRunSummary: '{status} | raison depart {startReason} | revenu {revenue} cr | extra {extra}',
    miningRunStarted: 'Debut: {time}',
    miningRunEnded: 'Fin: {time} | raison {endReason}',
    miningRunLocation: 'Ou: {system} | {body}',
    miningRunStats: 'Asteroides prospectes: {prospected} | cores: {cores}',
    miningRunCoreFinds: 'Cores trouves: {items}',
    miningRunRefined: 'Raffine: {items}',
    miningRunSold: 'Vendu: {items}',
    profitRunTitle: 'Rentabilite de la run terminee',
    profitHistoryTitle: 'Rentabilite historique',
    profitRunNone: 'aucune run terminee et entierement vendue',
    profitHistoryNone: 'historique insuffisant',
    profitDuration: 'Temps de minage actif: {value}',
    profitDurationEstimated: 'Duree estimee de la run: {value}',
    profitSold: 'Vendu: {value} t',
    profitRevenue: 'Revenu suivi: {value} cr',
    profitPerTon: 'Valeur moyenne: {value} cr/t',
    profitPerHour: 'Rentabilite horaire: {value} cr/h',
    profitTonsPerHour: 'Rendement minage: {value} t/h',
    profitPerProspector: 'Rendement prospector: {value} t/asteroide',
    profitExtra: 'Extra vs moyenne marche: {value}',
    profitProspected: 'Asteroides prospectes: {value}',
    profitCores: 'Cores trouves: {value}',
    profitComparison: 'Comparaison moyenne historique: {value}',
    profitHistoryRuns: 'Runs terminees: {value}',
    profitHistoryDuration: 'Temps minage total: {value}',
    profitHistorySold: 'Tonnes vendues: {value} t',
    profitHistoryRevenue: 'Revenu total: {value} cr',
    profitHistoryExtra: 'Extra total vs moyenne: {value}',
    profitHistoryWeighted: 'Moyenne ponderee: {value} cr/h',
    profitHistoryPerTon: 'Valeur moyenne: {value} cr/t',
    profitHistoryTonsPerHour: 'Rendement moyen: {value} t/h',
    profitHistoryBest: 'Meilleure run: {value} cr/h',
    profitHistoryWorst: 'Pire run: {value} cr/h',
    profitRunControl: 'Appuyez sur f pour afficher/masquer la rentabilite de la derniere run terminee.',
    profitHistoryControl: 'Appuyez sur g pour afficher/masquer la rentabilite historique.',
    marketMissing: 'Market.json non detecte',
    market: 'Marche',
    cargoValue: 'Valeur cargo locale',
    cargoValueAtLastMarket: 'Valeur cargo au dernier marche',
    marketNotCurrent: 'Le vaisseau n est pas a ce marche : prix conserves comme reference, pas comme vente locale.',
    priceAtLastMarket: 'prix du dernier marche',
    noCargoToEvaluate: 'aucun cargo a evaluer',
    demand: 'demande',
    demandLow: 'demande BASSE',
    demandOk: 'demande OK',
    demandUnknown: 'demande n/d',
    mean: 'moyenne',
    meanUnknown: 'moyenne n/d',
    lastEvent: 'Dernier event',
    none: 'aucun',
    goodLocalPrice: 'vendre ici',
    belowMean: 'sous moyenne',
    sellHere: 'vendable ici',
    holdHigh: 'garder',
    holdMedium: 'garder si place',
    sacrificeLow: 'sacrifiable',
    utilityCargo: 'utilitaire',
    unknownCargo: 'non cote',
    marketSummaryGood: 'prix locaux bons',
    marketSummaryLow: 'prix sous moyenne',
    marketSummaryMixed: 'prix mixtes',
    marketSummaryNoPrice: 'aucun prix local utile',
    nearbySell: 'Vente dans {distance} LY',
    nearbyNotConfigured: 'source donnees marche non configuree',
    nearbyNoCargo: 'aucun cargo minier a vendre',
    nearbyNoCandidates: 'aucun candidat utile dans le cache EDDN live pour le moment',
    nearbyBest: 'Meilleur: {station} | {system} | {distance} LY | {value} cr | {gain} vs local | donnees {age}',
    nearbyCovered: 'Couvre: {items}',
    nearbyMissing: 'Manque: {items}',
    nearbyCandidates: 'Candidats verifies: {count}',
    nearbyPrices: 'Prix du meilleur marche:',
    nearbyPriceLine: '{commodity}: {count} t x {price} cr/t ({delta}) = {value} cr ({demand})',
    nearbyRecommendationSellHere: 'Recommandation: VENDRE ICI a {station} | {value} cr | meilleure option actuelle',
    nearbyRecommendationStayLocal: 'Recommandation: VENDRE ICI | meilleure alternative seulement {gain} au-dessus du local',
    nearbyRecommendationTravel: 'Recommandation: aller a {station}, {system} | {distance} LY | {value} cr | {gain} vs local',
    nearbyTopMarkets: 'Top marches, cargo global:',
    nearbyRankedMarket: '#{rank}: {station} | {system} | {distance} LY | {value} cr | {gain} vs local | {freshness}',
    nearbyOverall: 'Global: {status}',
    nearbyOverallStrong: 'gain global fort',
    nearbyOverallPositive: 'gain global positif',
    nearbyOverallWeak: 'gain global faible',
    nearbyFreshnessFresh: 'donnees OK',
    nearbyFreshnessStale: 'donnees pas fraiches',
    nearbyFreshnessOld: 'donnees anciennes',
    nearbyFreshnessUnknown: 'age donnees n/d',
    nearbyWarnings: 'Notes: {items}',
    nearbyWarningWeakLine: '{commodity} ligne faible',
    nearbyWarningLowDemand: '{commodity} demande BASSE',
    nearbyWarningPartialCargo: 'couvre {matched}/{total} t',
    nearbyWarningStaleData: 'donnees marche pas fraiches',
    nearbyWarningNewPilotZone: 'systeme newbie/risque permit',
    salesLedger: 'Ventes suivies',
    salesTotalRevenue: 'Total encaisse: {value} cr',
    salesTotalExtra: 'Extra vs moyenne marche: {value}',
    salesLast: 'Derniere vente: {commodity} {count} t | {value} cr | extra {extra}',
    salesHistoryTitle: 'Historique ventes',
    salesHistoryEmpty: 'aucune vente suivie',
    salesHistoryControl: 'Appuyez sur s pour afficher/masquer l historique.',
    dataAge: '{age}',
    unknownAge: 'age n/d',
    vsLocal: '{gain}',
    refreshCargo: 'Refresh: watcher live + refresh auto chaque {minutes} min. Appuyez sur r pour tout recharger.',
    refreshMarket: 'Market.json: watcher live + refresh auto chaque {minutes} min. Appuyez sur m pour recharger.',
    startup: 'Lecture du Journal. Gardez cette fenetre ouverte pendant le jeu.',
    clock: 'Heure systeme: {time} ({timeZone})',
    languageControl: 'Langue: {language}. Appuyez sur l pour changer.',
    languageMenuTitle: 'Choisir langue: 1 Italiano, 2 English, 3 Francais, 4 Deutsch',
    languageMenuCancel: 'Esc pour annuler',
    spanshControl: 'Spansh: appuyez sur p pour afficher/masquer et actualiser les zones minieres.',
    spanshRangeControl: 'Rayon zones Spansh: {range} LY. Appuyez sur z pour le changer.',
    spanshRangeChanged: 'Rayon zones Spansh modifie: {range} LY.',
    spanshTitle: 'Zones minieres Spansh',
    spanshLoading: 'recherche Spansh en cours...',
    spanshNoPosition: 'coordonnees du systeme actuel indisponibles',
    spanshNoResults: 'aucun anneau Pristine connu dans le rayon choisi',
    spanshSummary: 'Depuis {origin} | plage {range} LY | actualise {time} | {count} resultats',
    spanshZone: '#{rank}: {system} | {distance} LY | {body} | {reserve} | {arrival} ls',
    spanshSignals: '{ring} | {type} | hotspots: {signals} | donnees {updated}',
    spanshNoSignals: 'aucun hotspot connu',
    spanshError: 'echec de la recherche Spansh: {message}',
    spanshRing: 'ANNEAU',
    spanshTarget: 'CIBLE',
    spanshMarket: 'MARCHE',
    spanshRating: 'EVALUATION',
    spanshRatingExcellent: 'EXCELLENTE',
    spanshRatingGood: 'INTERESSANTE',
    spanshRatingModerate: 'CORRECTE',
    spanshRatingWeak: 'FAIBLE',
    spanshRatingNoMarket: 'MARCHE INTROUVABLE',
    spanshEconomicNote: 'Estimation basee sur les hotspots Spansh et les marches EDDN dans {range} LY de la zone.'
  },
  de: {
    title: 'Commander-Status',
    notDetected: 'nicht erkannt',
    notDocked: 'nicht angedockt',
    dockedUnknownStation: 'angedockt, Station nicht erkannt',
    commander: 'Commander',
    system: 'System',
    station: 'Station',
    lastDockedStation: 'Letzte Station',
    stationType: 'Stationstyp',
    ship: 'Schiff',
    shipName: 'Schiffsname',
    landingPad: 'Benotigtes Landepad',
    miningTools: 'Mining-Werkzeuge',
    currentCargo: 'Aktuelle Fracht',
    noCargo: 'keine Fracht erkannt',
    localSale: 'Lokaler Verkauf',
    lastVisitedMarket: 'Zuletzt besuchter Markt',
    miningPlan: 'Mining-Plan',
    miningShipReady: 'Schiff bereit fur Mining',
    miningShipNotReady: 'Schiff nicht bereit fur Mining',
    miningMissingTools: 'Fehlt: {items}',
    miningNoMarketData: 'keine nutzbaren Marktdaten fur Mining-Empfehlung',
    miningNoSource: 'Marktdatenquelle nicht konfiguriert',
    miningRecommended: 'Beste Verkaufsziele wenn abgebaut:',
    miningRecommendationLine: '{commodity}: {price} cr/t | verkaufen bei {station}, {system} | {distance} LY | Nachfrage {demand} | {freshness} | wo: {location}',
    miningLocationKnown: '{body}',
    miningLocationUnknown: 'Hotspot/Ring unbekannt, Ringe scannen',
    miningLocationJournal: 'JOURNAL-ORT: {body}',
    miningLocationSpansh: 'SPANSH-ORT: {system} | {distance} LY | {body} | {ring} | {rating}',
    miningSpanshSale: 'VERKAUF AB ZONE: {station}, {system} | {distance} LY | {price} cr/t | {demand} | {freshness}',
    miningSpanshUnavailable: 'SPANSH: kein passendes Gebiet in der aktuellen Suche; p drucken oder Bereich mit z andern',
    miningSpanshRecommended: 'Vollstandige Spansh + EDDN-Moglichkeiten:',
    prospector: 'Live-Prospector',
    prospectorNone: 'kein Asteroid prospektiert',
    prospectorMine: 'MINEN',
    prospectorConsider: 'PRUFEN',
    prospectorSkip: 'UBERSPRINGEN',
    prospectorUnknown: 'n/v',
    prospectorSummary: '{action} | Score {score} | {reason}',
    prospectorCore: 'Kern erkannt: {commodity} | sichere Methode: Seismic Charge',
    prospectorLine: '{action} {commodity}: {proportion}% | {note} | Ref {reference} cr/t | live {price} cr/t | Index {value} | verkaufen bei {station}',
    miningRun: 'Mining-Run',
    miningRunNone: 'kein Mining-Run verfolgt',
    miningRunSummary: '{status} | Startgrund {startReason} | Einnahmen {revenue} cr | Extra {extra}',
    miningRunStarted: 'Start: {time}',
    miningRunEnded: 'Ende: {time} | Grund {endReason}',
    miningRunLocation: 'Wo: {system} | {body}',
    miningRunStats: 'Prospektierte Asteroiden: {prospected} | Kerne: {cores}',
    miningRunCoreFinds: 'Kerne gefunden: {items}',
    miningRunRefined: 'Raffiniert: {items}',
    miningRunSold: 'Verkauft: {items}',
    profitRunTitle: 'Rentabilitat des abgeschlossenen Runs',
    profitHistoryTitle: 'Historische Rentabilitat',
    profitRunNone: 'kein abgeschlossener und vollstandig verkaufter Run',
    profitHistoryNone: 'nicht genug Historie',
    profitDuration: 'Aktive Mining-Zeit: {value}',
    profitDurationEstimated: 'Geschatzte Run-Dauer: {value}',
    profitSold: 'Verkauft: {value} t',
    profitRevenue: 'Erfasster Umsatz: {value} cr',
    profitPerTon: 'Durchschnittswert: {value} cr/t',
    profitPerHour: 'Stundliche Rentabilitat: {value} cr/h',
    profitTonsPerHour: 'Mining-Ertrag: {value} t/h',
    profitPerProspector: 'Prospector-Ertrag: {value} t/Asteroid',
    profitExtra: 'Extra vs Marktdurchschnitt: {value}',
    profitProspected: 'Prospektierte Asteroiden: {value}',
    profitCores: 'Gefundene Kerne: {value}',
    profitComparison: 'Vergleich mit historischem Durchschnitt: {value}',
    profitHistoryRuns: 'Abgeschlossene Runs: {value}',
    profitHistoryDuration: 'Gesamte Mining-Zeit: {value}',
    profitHistorySold: 'Verkaufte Tonnen: {value} t',
    profitHistoryRevenue: 'Gesamtumsatz: {value} cr',
    profitHistoryExtra: 'Gesamtextra vs Mittel: {value}',
    profitHistoryWeighted: 'Gewichteter Durchschnitt: {value} cr/h',
    profitHistoryPerTon: 'Durchschnittswert: {value} cr/t',
    profitHistoryTonsPerHour: 'Durchschnittlicher Ertrag: {value} t/h',
    profitHistoryBest: 'Bester Run: {value} cr/h',
    profitHistoryWorst: 'Schlechtester Run: {value} cr/h',
    profitRunControl: 'f zeigt/verbirgt die Rentabilitat des letzten abgeschlossenen Runs.',
    profitHistoryControl: 'g zeigt/verbirgt die historische Rentabilitat.',
    marketMissing: 'Market.json nicht erkannt',
    market: 'Markt',
    cargoValue: 'Lokaler Frachtwert',
    cargoValueAtLastMarket: 'Frachtwert am letzten Markt',
    marketNotCurrent: 'Das Schiff befindet sich nicht an diesem Markt: Preise dienen nur als Referenz, nicht als lokaler Verkauf.',
    priceAtLastMarket: 'Preis am letzten Markt',
    noCargoToEvaluate: 'keine Fracht zu bewerten',
    demand: 'Nachfrage',
    demandLow: 'NIEDRIGE Nachfrage',
    demandOk: 'Nachfrage OK',
    demandUnknown: 'Nachfrage n/v',
    mean: 'Mittel',
    meanUnknown: 'Mittel n/v',
    lastEvent: 'Letztes Event',
    none: 'keins',
    goodLocalPrice: 'hier verkaufen',
    belowMean: 'unter Mittel',
    sellHere: 'hier verkaufbar',
    holdHigh: 'behalten',
    holdMedium: 'behalten wenn Platz',
    sacrificeLow: 'opferbar',
    utilityCargo: 'Utility',
    unknownCargo: 'kein Preis',
    marketSummaryGood: 'gute lokale Preise',
    marketSummaryLow: 'Preise unter Mittel',
    marketSummaryMixed: 'gemischte Preise',
    marketSummaryNoPrice: 'kein nutzbarer lokaler Preis',
    nearbySell: 'Verkauf in {distance} LY',
    nearbyNotConfigured: 'Marktdatenquelle nicht konfiguriert',
    nearbyNoCargo: 'keine Mining-Fracht zu verkaufen',
    nearbyNoCandidates: 'noch kein nutzbarer Kandidat im Live-EDDN-Cache',
    nearbyBest: 'Beste: {station} | {system} | {distance} LY | {value} cr | {gain} vs lokal | Daten {age}',
    nearbyCovered: 'Deckt ab: {items}',
    nearbyMissing: 'Fehlt: {items}',
    nearbyCandidates: 'Geprufte Kandidaten: {count}',
    nearbyPrices: 'Preise bester Markt:',
    nearbyPriceLine: '{commodity}: {count} t x {price} cr/t ({delta}) = {value} cr ({demand})',
    nearbyRecommendationSellHere: 'Empfehlung: HIER VERKAUFEN bei {station} | {value} cr | beste aktuelle Option',
    nearbyRecommendationStayLocal: 'Empfehlung: HIER VERKAUFEN | beste Alternative nur {gain} uber lokal',
    nearbyRecommendationTravel: 'Empfehlung: fliege zu {station}, {system} | {distance} LY | {value} cr | {gain} vs lokal',
    nearbyTopMarkets: 'Top-Markte, Gesamtfracht:',
    nearbyRankedMarket: '#{rank}: {station} | {system} | {distance} LY | {value} cr | {gain} vs lokal | {freshness}',
    nearbyOverall: 'Gesamt: {status}',
    nearbyOverallStrong: 'starker Gesamtgewinn',
    nearbyOverallPositive: 'positiver Gesamtgewinn',
    nearbyOverallWeak: 'schwacher Gesamtgewinn',
    nearbyFreshnessFresh: 'Daten OK',
    nearbyFreshnessStale: 'Daten nicht frisch',
    nearbyFreshnessOld: 'alte Daten',
    nearbyFreshnessUnknown: 'Datenalter n/v',
    nearbyWarnings: 'Notizen: {items}',
    nearbyWarningWeakLine: '{commodity} schwache Zeile',
    nearbyWarningLowDemand: '{commodity} NIEDRIGE Nachfrage',
    nearbyWarningPartialCargo: 'deckt {matched}/{total} t ab',
    nearbyWarningStaleData: 'Marktdaten nicht frisch',
    nearbyWarningNewPilotZone: 'Newbie/Permit-Risiko-System',
    salesLedger: 'Verfolgte Verkaufe',
    salesTotalRevenue: 'Gesamt kassiert: {value} cr',
    salesTotalExtra: 'Extra vs Marktdurchschnitt: {value}',
    salesLast: 'Letzter Verkauf: {commodity} {count} t | {value} cr | Extra {extra}',
    salesHistoryTitle: 'Verkaufshistorie',
    salesHistoryEmpty: 'keine Verkaufe verfolgt',
    salesHistoryControl: 's zum Anzeigen/Ausblenden der Verkaufshistorie.',
    dataAge: '{age}',
    unknownAge: 'Alter n/v',
    vsLocal: '{gain}',
    refreshCargo: 'Refresh: Live-Watcher + Auto-Refresh alle {minutes} Min. r zum kompletten Neuladen.',
    refreshMarket: 'Market.json: Live-Watcher + Auto-Refresh alle {minutes} Min. m zum Neuladen.',
    startup: 'Journal wird gelesen. Dieses Fenster beim Spielen offen lassen.',
    clock: 'Systemzeit: {time} ({timeZone})',
    languageControl: 'Sprache: {language}. l zum Andern drucken.',
    languageMenuTitle: 'Sprache wahlen: 1 Italiano, 2 English, 3 Francais, 4 Deutsch',
    languageMenuCancel: 'Esc zum Abbrechen',
    spanshControl: 'Spansh: p drucken, um Mininggebiete anzuzeigen/auszublenden und zu aktualisieren.',
    spanshRangeControl: 'Spansh-Gebietsradius: {range} LY. z zum Andern drucken.',
    spanshRangeChanged: 'Spansh-Gebietsradius geandert: {range} LY.',
    spanshTitle: 'Spansh-Mininggebiete',
    spanshLoading: 'Spansh-Suche lauft...',
    spanshNoPosition: 'Koordinaten des aktuellen Systems fehlen',
    spanshNoResults: 'kein bekannter Pristine-Ring im gewahlten Radius',
    spanshSummary: 'Von {origin} | Bereich {range} LY | aktualisiert {time} | {count} Ergebnisse',
    spanshZone: '#{rank}: {system} | {distance} LY | {body} | {reserve} | {arrival} ls',
    spanshSignals: '{ring} | {type} | Hotspots: {signals} | Daten {updated}',
    spanshNoSignals: 'kein bekannter Hotspot',
    spanshError: 'Spansh-Suche fehlgeschlagen: {message}',
    spanshRing: 'RING',
    spanshTarget: 'ZIEL',
    spanshMarket: 'MARKT',
    spanshRating: 'BEWERTUNG',
    spanshRatingExcellent: 'AUSGEZEICHNET',
    spanshRatingGood: 'INTERESSANT',
    spanshRatingModerate: 'MITTEL',
    spanshRatingWeak: 'SCHWACH',
    spanshRatingNoMarket: 'MARKT NICHT GEFUNDEN',
    spanshEconomicNote: 'Schatzung aus Spansh-Hotspots und EDDN-Markten im Umkreis von {range} LY der Zone.'
  }
};

export function parseLanguage(value?: string): Language | null {
  if (value === 'en' || value === 'fr' || value === 'de' || value === 'it') return value;
  return null;
}

export function t(language: Language, key: TranslationKey, values: Record<string, string | number> = {}): string {
  let text = translations[language][key] ?? translations.en[key] ?? translations.it[key] ?? key;
  for (const [name, value] of Object.entries(values)) {
    text = text.replace(`{${name}}`, String(value));
  }
  return text;
}
