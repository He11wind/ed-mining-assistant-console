import fs from 'node:fs';
import readline from 'node:readline';
import type { CommanderState } from '../commander/types.js';
import { createEmptyCommanderState } from '../commander/defaultState.js';
import { applyJournalEvent, parseJournalLine } from './eventParser.js';

export async function readJournalFile(filePath: string): Promise<CommanderState> {
  let state = createEmptyCommanderState();
  state.journalFile = filePath;

  const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const reader = readline.createInterface({ input: stream, crlfDelay: Infinity });

  for await (const line of reader) {
    const event = parseJournalLine(line);
    if (!event) continue;
    state = applyJournalEvent(state, event);
    state.journalFile = filePath;
  }

  return state;
}
