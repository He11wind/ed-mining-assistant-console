import fs from 'node:fs';
import readline from 'node:readline';
import type { JournalEvent } from '../commander/types.js';
import { parseJournalLine } from './eventParser.js';

export async function readSaleEventsFromJournal(filePath: string): Promise<JournalEvent[]> {
  const events: JournalEvent[] = [];

  const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const reader = readline.createInterface({ input: stream, crlfDelay: Infinity });

  for await (const line of reader) {
    const event = parseJournalLine(line);
    if (!event) continue;
    if (event.event === 'MarketSell') {
      events.push(event);
    }
  }

  return events;
}
