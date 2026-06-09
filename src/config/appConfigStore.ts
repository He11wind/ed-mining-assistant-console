import fs from 'node:fs';
import path from 'node:path';
import { readJsonFileSafe } from '../core/fileSafeRead.js';
import { parseLanguage, type Language } from '../cli/i18n.js';

const runtimeDirectory = path.resolve('.runtime');
const configPath = path.join(runtimeDirectory, 'app-config.json');

export interface AppConfig {
  language: Language;
  sellRangeLy: number;
  spanshRangeLy: number;
  hideNewbieSystems: boolean;
  marketMaxAgeHours: number;
  timeZone: string;
}

export const defaultAppConfig = (): AppConfig => ({
  language: detectSystemLanguage(),
  sellRangeLy: 30,
  spanshRangeLy: 30,
  hideNewbieSystems: false,
  marketMaxAgeHours: 72,
  timeZone: detectSystemTimeZone()
});

export async function loadAppConfig(): Promise<AppConfig> {
  const parsed = await readJsonFileSafe<Partial<AppConfig>>(configPath);
  const fallback = defaultAppConfig();
  if (parsed === null) return fallback;

  return {
    language: parseLanguage(parsed.language) ?? fallback.language,
    sellRangeLy: normalizeSellRange(parsed.sellRangeLy),
    spanshRangeLy: normalizeSellRange(parsed.spanshRangeLy),
    hideNewbieSystems: typeof parsed.hideNewbieSystems === 'boolean'
      ? parsed.hideNewbieSystems
      : fallback.hideNewbieSystems,
    marketMaxAgeHours: typeof parsed.marketMaxAgeHours === 'number' && parsed.marketMaxAgeHours > 0
      ? parsed.marketMaxAgeHours
      : fallback.marketMaxAgeHours,
    timeZone: isUsableTimeZone(parsed.timeZone) ? parsed.timeZone : fallback.timeZone
  };
}

export function saveAppConfig(config: AppConfig): void {
  fs.mkdirSync(runtimeDirectory, { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

export function normalizeSellRange(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return 30;
  if (parsed <= 30) return 30;
  if (parsed <= 50) return 50;
  if (parsed <= 100) return 100;
  return 200;
}

const fallbackTimeZone = 'Europe/Rome';

function detectSystemLanguage(): Language {
  const locale = detectSystemLocale();
  const localeLanguage = languageFromLocale(locale);
  if (localeLanguage !== null) return localeLanguage;

  const timeZoneLanguage = languageFromTimeZone(detectSystemTimeZone());
  return timeZoneLanguage ?? 'en';
}

function detectSystemLocale(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale ?? null;
  } catch {
    return null;
  }
}

function detectSystemTimeZone(): string {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isUsableTimeZone(timeZone) ? timeZone : fallbackTimeZone;
  } catch {
    return fallbackTimeZone;
  }
}

function languageFromLocale(locale: string | null): Language | null {
  if (!locale) return null;
  const prefix = locale.toLowerCase().split(/[-_]/)[0];
  return parseLanguage(prefix);
}

function languageFromTimeZone(timeZone: string): Language | null {
  const normalized = timeZone.toLowerCase();
  if (normalized.includes('rome') || normalized.includes('vatican') || normalized.includes('san_marino')) return 'it';
  if (normalized.includes('paris')) return 'fr';
  if (normalized.includes('berlin') || normalized.includes('vienna') || normalized.includes('zurich')) return 'de';
  if (normalized.includes('london') || normalized.includes('dublin') || normalized.includes('new_york') || normalized.includes('chicago') || normalized.includes('los_angeles')) return 'en';
  return null;
}

function isUsableTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}
