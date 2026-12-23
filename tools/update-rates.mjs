// Fetches the newest official monthly exchange rates. Run by GitHub every week; run it yourself with: node tools/update-rates.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { readFeed, addMonth, writeRates } from './rates.mjs';
const FILE = new URL('../src/reference/exchange-rates.json', import.meta.url), FEED = 'https://www.backend-rates.bazg.admin.ch/api/xmlavgmonth';
const answer = await fetch(FEED, { signal: AbortSignal.timeout(30000) });
if (!answer.ok) throw new Error(`The rate service answered ${answer.status}.`);
const data = JSON.parse(readFileSync(FILE, 'utf8')), added = addMonth(data, readFeed(await answer.text()));
if (added) { data.checked = new Date().toISOString().slice(0, 10); writeFileSync(FILE, writeRates(data)); }
console.log(added || 'No new month.');
