// Reads the official monthly exchange rates and adds them to our list. No network here, so it can be tested.
export const CURRENCIES = ['EUR', 'USD', 'GBP'];

// The feed holds one month: <monat>2026-12</monat> and one <devise code="eur"> per currency with <waehrung>1 EUR</waehrung><kurs>…</kurs>
export function readFeed(xml) {
  const month = /<monat>\s*(\d{4})-(\d{2})\s*<\/monat>/.exec(xml);
  if (!month) throw new Error('The feed has no month. Its format may have changed.');
  const rates = {};
  for (const c of CURRENCIES) {
    const block = new RegExp(`<devise code="${c}"[^>]*>([\\s\\S]*?)</devise>`, 'i').exec(xml)?.[1] ?? '';
    const unit = /<waehrung>\s*(\d+)\s+([A-Z]{3})\s*<\/waehrung>/.exec(block), rate = Number(/<kurs>\s*([\d.]+)\s*<\/kurs>/.exec(block)?.[1]);
    if (!unit || unit[2] !== c || !(rate > 0)) throw new Error(`The feed has no usable rate for ${c}.`);
    rates[c] = rate / Number(unit[1]);
  }
  return { year: Number(month[1]), month: Number(month[2]), rates };
}

// Returns what changed ('' for nothing new). Throws instead of guessing: a missing month, a jump above 10 %, or a published rate that was altered.
export function addMonth(data, { year, month, rates }) {
  if (month < 1 || month > 12) throw new Error(`Month ${month} is not a month.`);
  const all = data.monthly, list = c => all[year]?.[c] ?? [];
  const had = list('EUR').length;
  if (month <= had) {
    for (const c of CURRENCIES) if (Math.abs(list(c)[month - 1] - rates[c]) > 1e-9) throw new Error(`${c} for ${year}-${month} is ${list(c)[month - 1]} here and ${rates[c]} in the feed. Check by hand.`);
    return '';
  }
  if (month !== had + 1) throw new Error(`The feed has ${year}-${month}, but month ${had + 1} is missing here. Add it by hand.`);
  if (month === 1 && all[year - 1] && all[year - 1].EUR.length < 12) throw new Error(`${year - 1} is not complete.`);
  for (const c of CURRENCIES) {
    const before = list(c).at(-1) ?? all[year - 1]?.[c]?.at(-1);
    if (before && Math.abs(rates[c] / before - 1) > 0.1) throw new Error(`${c} jumped from ${before} to ${rates[c]}. Check by hand.`);
  }
  all[year] ??= Object.fromEntries(CURRENCIES.map(c => [c, []]));
  for (const c of CURRENCIES) all[year][c].push(rates[c]);
  return `${year}-${String(month).padStart(2, '0')}: ` + CURRENCIES.map(c => `${c} ${rates[c]}`).join(', ');
}

export function writeRates(data) {
  const row = o => `{ ${CURRENCIES.map(c => `"${c}": ${JSON.stringify(o[c])}`).join(', ')} }`;
  const block = (o, one) => Object.entries(o).map(([y, v]) => `    "${y}": ${one(v)}`).join(',\n');
  const months = v => `{\n${CURRENCIES.map(c => `      "${c}": [${v[c].map(x => x.toFixed(4)).join(', ')}]`).join(',\n')}\n    }`;
  return `{\n  "about": ${JSON.stringify(data.about)},\n  "checked": "${data.checked}",\n  "yearly": {\n${block(data.yearly, row)}\n  },\n  "monthly": {\n${block(data.monthly, months)}\n  }\n}\n`;
}
