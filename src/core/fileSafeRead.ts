import fs from 'node:fs';

export async function readTextFileSafe(filePath: string, retries = 3, delayMs = 75): Promise<string | null> {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      if (!fs.existsSync(filePath)) return null;
      return fs.readFileSync(filePath, 'utf8');
    } catch {
      if (attempt === retries) return null;
      await delay(delayMs);
    }
  }

  return null;
}

export async function readJsonFileSafe<T>(filePath: string, retries = 3, delayMs = 75): Promise<T | null> {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const raw = await readTextFileSafe(filePath, 0, delayMs);
    if (raw === null) return null;

    try {
      return JSON.parse(raw) as T;
    } catch {
      if (attempt === retries) return null;
      await delay(delayMs);
    }
  }

  return null;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
