import fs from 'node:fs';
import path from 'node:path';
import type { JournalEvent, SalesLedgerState, SalesLedgerTransaction } from '../commander/types.js';
import { emptySalesLedgerState } from '../commander/defaultState.js';
import { readJsonFileSafe } from '../core/fileSafeRead.js';
import { normalizeCommodityName } from './marketAnalyzer.js';

const runtimeDirectory = path.resolve('.runtime');
const ledgerPath = path.join(runtimeDirectory, 'sales-ledger.json');
const baselinePath = path.join(runtimeDirectory, 'sales-baseline.json');
const salesExportJsonPath = path.join(runtimeDirectory, 'sales-export.json');
const salesExportCsvPath = path.join(runtimeDirectory, 'sales-export.csv');

export async function loadSalesLedger(): Promise<SalesLedgerState> {
  return normalizeLoadedLedger(await readJsonFileSafe<unknown>(ledgerPath));
}

export function saveSalesLedger(ledger: SalesLedgerState): void {
  fs.mkdirSync(runtimeDirectory, { recursive: true });
  fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2), 'utf8');
}

export async function loadSalesBaseline(): Promise<Record<string, number>> {
  return await readJsonFileSafe<Record<string, number>>(baselinePath) ?? {};
}

export function saveSalesBaseline(baseline: Record<string, number>): void {
  fs.mkdirSync(runtimeDirectory, { recursive: true });
  fs.writeFileSync(baselinePath, JSON.stringify(baseline, null, 2), 'utf8');
}

export function exportSalesLedger(ledger: SalesLedgerState): { jsonPath: string; csvPath: string } {
  fs.mkdirSync(runtimeDirectory, { recursive: true });
  fs.writeFileSync(salesExportJsonPath, JSON.stringify(ledger, null, 2), 'utf8');
  fs.writeFileSync(salesExportCsvPath, toSalesCsv(ledger), 'utf8');

  return {
    jsonPath: salesExportJsonPath,
    csvPath: salesExportCsvPath
  };
}

export function applySaleEventToLedger(
  ledger: SalesLedgerState,
  event: JournalEvent,
  referenceUnitPrices: Record<string, number>
): SalesLedgerState {
  const transaction = transactionFromEvent(event, referenceUnitPrices);
  if (!transaction) return ledger;
  if (ledger.seenTransactionIds.includes(transaction.id)) return ledger;

  return summarizeLedger({
    transactions: [...ledger.transactions, transaction].slice(-100),
    seenTransactionIds: [...ledger.seenTransactionIds, transaction.id].slice(-500)
  });
}

export function repriceSalesLedger(
  ledger: SalesLedgerState,
  referenceUnitPrices: Record<string, number>
): SalesLedgerState {
  return summarizeLedger({
    transactions: ledger.transactions
      .filter(transaction => !isUtilityCommodity(transaction.commodityName, transaction.localisedName))
      .map(transaction => repriceTransaction(transaction, referenceUnitPrices))
      .slice(-100),
    seenTransactionIds: ledger.seenTransactionIds
      .filter(id => !id.includes(':SellDrones:'))
      .slice(-500)
  });
}

function transactionFromEvent(event: JournalEvent, referenceUnitPrices: Record<string, number>): SalesLedgerTransaction | null {
  if (event.event !== 'MarketSell') return null;

  const commodityName = readString(event.Type);
  if (!commodityName) return null;
  if (isUtilityCommodity(commodityName, readString(event.Type_Localised))) return null;

  const count = readNumber(event.Count);
  const unitPrice = readNumber(event.SellPrice);
  const totalSale = readNumber(event.TotalSale) ?? (count !== null && unitPrice !== null ? count * unitPrice : null);

  if (count === null || unitPrice === null || totalSale === null) return null;

  const localisedName = readString(event.Type_Localised) ?? commodityName;
  const referenceUnitPrice = findReferenceUnitPrice(commodityName, localisedName, referenceUnitPrices);

  return {
    id: [
      readString(event.timestamp) ?? 'no-time',
      readNumber(event.MarketID) ?? 'no-market',
      event.event,
      commodityName,
      count,
      unitPrice,
      totalSale
    ].join(':'),
    timestamp: readString(event.timestamp),
    marketId: readNumber(event.MarketID),
    commodityName,
    localisedName,
    count,
    unitPrice,
    totalSale,
    referenceUnitPrice,
    extraVsReference: referenceUnitPrice === null ? null : totalSale - referenceUnitPrice * count
  };
}

function repriceTransaction(
  transaction: SalesLedgerTransaction,
  referenceUnitPrices: Record<string, number>
): SalesLedgerTransaction {
  const referenceUnitPrice = findReferenceUnitPrice(
    transaction.commodityName,
    transaction.localisedName,
    referenceUnitPrices
  );

  return {
    ...transaction,
    referenceUnitPrice,
    extraVsReference: referenceUnitPrice === null
      ? null
      : transaction.totalSale - referenceUnitPrice * transaction.count
  };
}

function summarizeLedger(
  ledger: Pick<SalesLedgerState, 'transactions' | 'seenTransactionIds'>
): SalesLedgerState {
  return {
    totalRevenue: ledger.transactions.reduce((sum, transaction) => sum + transaction.totalSale, 0),
    totalExtraVsReference: ledger.transactions.reduce((sum, transaction) => sum + (transaction.extraVsReference ?? 0), 0),
    transactions: ledger.transactions,
    seenTransactionIds: ledger.seenTransactionIds
  };
}

function normalizeLoadedLedger(value: unknown): SalesLedgerState {
  if (!isRecord(value)) return emptySalesLedgerState();
  const transactions = Array.isArray(value.transactions)
    ? value.transactions.map(normalizeLoadedTransaction).filter((transaction): transaction is SalesLedgerTransaction => transaction !== null)
    : [];
  const seenTransactionIds = Array.isArray(value.seenTransactionIds)
    ? value.seenTransactionIds.filter((id): id is string => typeof id === 'string')
    : [];

  return summarizeLedger({ transactions, seenTransactionIds });
}

function normalizeLoadedTransaction(value: unknown): SalesLedgerTransaction | null {
  if (!isRecord(value)) return null;

  const commodityName = readString(value.commodityName);
  const localisedName = readString(value.localisedName);
  const count = readNumber(value.count);
  const unitPrice = readNumber(value.unitPrice);
  const totalSale = readNumber(value.totalSale);

  if (!commodityName || !localisedName || count === null || unitPrice === null || totalSale === null) return null;

  const referenceUnitPrice = readNumber(value.referenceUnitPrice) ?? readNumber(value.baselineUnitPrice);
  const extraVsReference = readNumber(value.extraVsReference) ?? readNumber(value.extraVsBaseline);

  return {
    id: readString(value.id) ?? [
      readString(value.timestamp) ?? 'no-time',
      readNumber(value.marketId) ?? 'no-market',
      'MarketSell',
      commodityName,
      count,
      unitPrice,
      totalSale
    ].join(':'),
    timestamp: readString(value.timestamp),
    marketId: readNumber(value.marketId),
    commodityName,
    localisedName,
    count,
    unitPrice,
    totalSale,
    referenceUnitPrice,
    extraVsReference
  };
}

function findReferenceUnitPrice(
  commodityName: string,
  localisedName: string,
  referenceUnitPrices: Record<string, number>
): number | null {
  return referenceUnitPrices[normalizeCommodityName(commodityName)]
    ?? referenceUnitPrices[normalizeCommodityName(localisedName)]
    ?? null;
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

function toSalesCsv(ledger: SalesLedgerState): string {
  const header = [
    'timestamp',
    'marketId',
    'commodity',
    'localisedName',
    'count',
    'unitPrice',
    'totalSale',
    'referenceUnitPrice',
    'extraVsReference'
  ];

  const rows = ledger.transactions.map(transaction => [
    transaction.timestamp ?? '',
    transaction.marketId ?? '',
    transaction.commodityName,
    transaction.localisedName,
    transaction.count,
    transaction.unitPrice,
    transaction.totalSale,
    transaction.referenceUnitPrice ?? '',
    transaction.extraVsReference ?? ''
  ]);

  return [header, ...rows]
    .map(row => row.map(value => csvCell(String(value))).join(','))
    .join('\n');
}

function csvCell(value: string): string {
  if (!/[",\n\r]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}
