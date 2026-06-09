import fs from 'node:fs';
import chokidar from 'chokidar';
import type { CommanderState, JournalEvent } from '../commander/types.js';
import { applyJournalEvent, parseJournalLine } from './eventParser.js';
import { findLatestJournalFile } from './journalLocator.js';
import { readJournalFile } from './journalReader.js';
import { createEmptyCommanderState } from '../commander/defaultState.js';

export interface WatchOptions {
  journalDirectory: string;
  onState: (state: CommanderState) => void;
  onEvent?: (event: JournalEvent) => void;
  onError: (error: Error) => void;
}

export async function watchJournal(options: WatchOptions): Promise<void> {
  let currentFile: string | null = null;
  let state = createEmptyCommanderState();
  let offset = 0;

  try {
    currentFile = findLatestJournalFile(options.journalDirectory);
    state = await readJournalFile(currentFile);
    offset = fs.statSync(currentFile).size;
  } catch (error) {
    options.onError(error as Error);
  }

  options.onState(state);

  const watcher = chokidar.watch(options.journalDirectory, {
    ignoreInitial: true,
    depth: 0,
    awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 50 }
  });

  watcher.on('add', async filePath => {
    if (!filePath.includes('Journal.') || !filePath.endsWith('.log')) return;
    try {
      currentFile = findLatestJournalFile(options.journalDirectory);
      state = await readJournalFile(currentFile);
      offset = fs.statSync(currentFile).size;
      options.onState(state);
    } catch (error) {
      options.onError(error as Error);
    }
  });

  watcher.on('change', filePath => {
    if (currentFile === null) return;
    if (filePath !== currentFile) return;

    try {
      const stat = fs.statSync(currentFile);
      if (stat.size < offset) offset = 0;
      if (stat.size === offset) return;

      const fd = fs.openSync(currentFile, 'r');
      const buffer = Buffer.alloc(stat.size - offset);
      fs.readSync(fd, buffer, 0, buffer.length, offset);
      fs.closeSync(fd);
      offset = stat.size;

      const lines = buffer.toString('utf8').split(/\r?\n/);
      for (const line of lines) {
        const event = parseJournalLine(line);
        if (!event) continue;
        state = applyJournalEvent(state, event);
        state.journalFile = currentFile;
        options.onEvent?.(event);
      }

      options.onState(state);
    } catch (error) {
      options.onError(error as Error);
    }
  });

  watcher.on('error', error => options.onError(error as Error));
}
