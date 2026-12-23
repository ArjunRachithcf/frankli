// Reads the public tables of the federal tax calculator (https://swisstaxcalculator.estv.admin.ch) for use on this computer only.
// Three requests for each tax year, one after the other. Nothing is sent but the year. The tables are not part of this repository.
const BASE = 'https://swisstaxcalculator.estv.admin.ch/delegate/ost-integration/v1/lg-proxy/operation/c3b67379_ESTV';
const VALAIS = 'https://raw.githubusercontent.com/devbrains-com/swisstaxcalculator/HEAD/lib/taxes/cantonData/vsCommunalIndexation.ts';
const AGENT = 'Frankli, self-hosted (https://github.com/ArjunRachithcf/frankli)';
export const YEARS = [2025, 2026];
export const CANTONS = ['ZH', 'BE', 'LU', 'UR', 'SZ', 'OW', 'GL', 'ZG', 'SO', 'BS', 'BL', 'AR', 'AI', 'SG', 'GR', 'AG', 'VS', 'JU'];
const tidy = x => Math.round(x * 1e4) / 1e4; // 204.99999999999997 is 205
const wait = ms => new Promise(done => setTimeout(done, ms));

async function request(url, options) {
  for (let turn = 0; ; turn++) {
    try {
      const answer = await fetch(url, { ...options, signal: AbortSignal.timeout(90000) });
      if (!answer.ok) throw new Error(`${new URL(url).host} answered ${answer.status}`);
      return await answer.text();
    } catch (e) { if (turn === 2) throw e; await wait(3000 * (turn + 1)); }
  }
}
export const askEstv = async (table, year) => JSON.parse(await request(`${BASE}/API_exportMany${table}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': AGENT }, body: JSON.stringify({ TaxYear: year, TaxGroupID: table === 'SimpleRates' ? 99 : 88 })
})).response;
export const askValais = () => request(VALAIS, { headers: { 'User-Agent': AGENT } });

/* ---------- From the federal format to the one of the page ---------- */
const KIND = { ZUERICH: 'widths', BUND: 'base', FREIBURG: 'average', FLATTAX: 'flat', FORMEL: 'log' };
const NUM = '\\(?(-?\\d+(?:\\.\\d+)?)\\)?';
// Basel-Landschaft: each formula becomes [from, a, b, c], meaning a * x + b * x * (ln x - 1) + c
export function formula(from, text) {
  const f = text.replaceAll('$wert$', 'w').replace(/\s/g, ''), read = pattern => new RegExp(`^${pattern}$`).exec(f)?.slice(1).map(Number);
  let m = read(`${NUM}\\*w/100`);
  if (m) return [from, m[0] / 100, 0, 0];
  if ((m = read(`${NUM}\\*w\\+${NUM}\\*w\\*\\(logw-1\\)\\+${NUM}`))) return [from, ...m];
  if ((m = read(`${NUM}\\+${NUM}\\*\\(w-${NUM}\\)`))) return [from, m[1], 0, Math.round((m[0] - m[1] * m[2]) * 1e6) / 1e6];
  throw new Error('a tax formula has a new form: ' + text.slice(0, 80));
}
function rows(kind, table) {
  if (kind === 'widths') return table.map(r => [r.Amount >= 9e7 ? null : r.Amount, r.Percent]);
  if (kind === 'base') return table.map(r => [r.Amount, r.Taxes, r.Percent]);
  if (kind === 'average') return table.map(r => [r.Amount, r.Percent]);
  return table.filter(r => r.Formula).map(r => formula(r.Amount, r.Formula));
}
// Which people a table is for: everyone, singles, or couples and single parents. Unmarried couples with children are left out.
const groupOf = text => (text === 'ALLE' ? 'all' : text.includes('VERHEIRATET') ? 'married' : text.includes('LEDIG_MIT_KINDER') ? null : 'single');

function cantonOf(code, scales, rates, deductions) {
  const here = x => x.Location.Canton === code, tables = scales.filter(x => here(x) && ['KANTON', 'GEMEINDE'].includes(x.Target)), out = { canton: tidy(rates.find(here).IncomeRateCanton) };
  for (const x of tables.filter(t => t.TaxType === 'EINKOMMENSSTEUER')) {
    const kind = KIND[x.TableType], who = groupOf(x.Group);
    if (!kind) throw new Error(`${code}: unknown kind of tariff ${x.TableType}`);
    if (!who) continue;
    if (kind === 'flat') out.flat = x.Table[0].Percent;
    else { out.kind = kind; (out.income ||= {})[who + (x.Target === 'GEMEINDE' ? 'Commune' : '')] = rows(kind, x.Table); }
  }
  for (const x of tables.filter(t => t.TaxType === 'VERMOEGENSSTEUER' && t.Target === 'KANTON')) {
    const kind = KIND[x.TableType];
    (out.wealth ||= { kind })[groupOf(x.Group)] = kind === 'flat' ? x.Table[0].Percent : rows(kind, x.Table);
  }
  out.ded = Object.fromEntries(deductions.filter(x => here(x) && x.Target === 'KANTON').flatMap(x => x.Table).filter(d => !/^(Immo|NebenErw|VMVerw|AbzEigen|S3aMax|MaxTechn)/.test(d.Name.ID)).map(d => [d.Name.ID, [d.Amount, d.Percent, d.Minimum, d.Maximum]]));
  if (!(out.flat > 0) && !out.income) throw new Error(`${code}: no income tariff`);
  if (!out.wealth || !out.ded.HauptErw_EK || !out.ded.ZweitVerdiener_EK || !(out.canton > 0)) throw new Error(`${code}: tables are missing`);
  return out;
}

// The first list in the file holds the index in % for 2022 and the years after
export function readValais(text) {
  const list = text.slice(text.indexOf('vsCommunalIndexation:')).split('};')[0], out = {};
  for (const [, id, values] of list.matchAll(/(\d{4}): \[([\d, ]+)\]/g)) {
    const v = values.split(',').map(Number), pair = YEARS.map(y => v[y - 2022] ?? null);
    if (pair.every(x => x === null || (x >= 100 && x <= 200))) out[id] = pair;
  }
  return out;
}

// raw: { [year]: { scales, rates, deductions } }. valais: text of the index list, or null.
export function convert(raw, valais, checked, names = {}) {
  const out = { checked, communes: {}, years: {}, communeWealth: {}, communeIndex: {} }, index = valais ? readValais(valais) : {}, all = {};
  YEARS.forEach((year, i) => {
    const { scales, rates, deductions } = raw[year];
    if (!(rates?.length > 1500)) throw new Error(`${year}: the list of communes is incomplete`);
    out.years[year] = Object.fromEntries(CANTONS.map(c => [c, cantonOf(c, scales, rates, deductions)]));
    for (const r of rates) {
      const { Canton: c, BfsID: id, BfsName: name } = r.Location;
      if (c !== 'FR' && !CANTONS.includes(c)) continue;
      const x = ((all[c] ||= {})[id] ||= { name, income: YEARS.map(() => null), wealth: YEARS.map(() => null) });
      x.name = name; x.income[i] = tidy(r.IncomeRateCity); x.wealth[i] = tidy(r.FortuneRateCity);
    }
  });
  for (const [c, list] of Object.entries(all)) {
    out.communes[c] = Object.entries(list).map(([id, x]) => [+id, x.name, names[id] || '', ...x.income]);
    for (const [id, x] of Object.entries(list)) {
      if (x.income.some((v, i) => v !== x.wealth[i])) (out.communeWealth[c] ||= {})[x.name] = x.wealth;
      if (c === 'VS' && index[id]) (out.communeIndex.VS ||= {})[x.name] = index[id];
    }
  }
  return out;
}

export async function pull(names, say = () => {}, ask = askEstv, askIndex = askValais) {
  const raw = {};
  for (const year of YEARS) {
    raw[year] = {};
    for (const [key, table] of [['scales', 'TaxScales'], ['rates', 'SimpleRates'], ['deductions', 'Deductions']]) { say(`Reading ${table} ${year} from the Federal Tax Administration`); raw[year][key] = await ask(table, year); await wait(500); }
  }
  let valais = null;
  try { valais = await askIndex(); } catch (e) { say(`The index of the communes in Valais could not be read (${e.message}). You can type it in the page.`); }
  return convert(raw, valais, new Date().toISOString().slice(0, 10), names);
}
