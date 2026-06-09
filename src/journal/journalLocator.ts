import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export function getDefaultJournalDirectory(): string {
  if (process.platform === 'win32') {
    const profile = process.env.USERPROFILE ?? os.homedir();
    return path.join(profile, 'Saved Games', 'Frontier Developments', 'Elite Dangerous');
  }

  return path.join(os.homedir(), 'Saved Games', 'Frontier Developments', 'Elite Dangerous');
}

export function resolveJournalDirectory(cliPath?: string): string {
  return cliPath ? path.resolve(cliPath) : getDefaultJournalDirectory();
}

export function findLatestJournalFile(journalDirectory: string): string {
  if (!fs.existsSync(journalDirectory)) {
    throw new Error(`Cartella Journal non trovata: ${journalDirectory}`);
  }

  const files = fs.readdirSync(journalDirectory)
    .filter(file => file.startsWith('Journal.') && file.endsWith('.log'))
    .map(file => {
      const fullPath = path.join(journalDirectory, file);
      const stat = fs.statSync(fullPath);
      return { file: fullPath, modifiedAt: stat.mtimeMs };
    })
    .sort((a, b) => b.modifiedAt - a.modifiedAt);

  if (files.length === 0) {
    throw new Error(`Nessun file Journal trovato in: ${journalDirectory}`);
  }

  return files[0].file;
}
