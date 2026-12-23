// Lists the yearly numbers that should be published by now but are not loaded yet. Prints Markdown, or nothing.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function due(items, today) {
  const year = Number(today.slice(0, 4)), day = today.slice(5);
  return items.flatMap(it => {
    // the newest year that should be out today
    const newest = (day >= it.out ? year : year - 1) + it.forYear;
    return newest > it.loaded ? [{ ...it, want: newest }] : [];
  });
}
export const asText = list => list.map(it => `- [ ] **${it.what}, ${it.want}** (loaded: ${it.loaded})\n  Source: ${it.source}\n  Goes in: \`${it.where}\``).join('\n');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { items } = JSON.parse(readFileSync(new URL('../src/reference/calendar.json', import.meta.url), 'utf8'));
  const list = due(items, process.argv[2] ?? new Date().toISOString().slice(0, 10));
  if (list.length) console.log(asText(list) + '\n\nAfter loading a new set: add a test with official amounts, raise `loaded` in `src/reference/calendar.json`, then run `sh build.sh`.');
}
