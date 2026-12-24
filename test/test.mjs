// Extracts the engine from index.html and checks it. Run: node test/test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { convert, formula, pull, CANTONS } from '../server/estv.mjs';
import { isLocal, withData } from '../server.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const code = html.split('// ENGINE-START')[1]?.split('// ENGINE-END')[0];
assert.ok(code, 'engine markers found');
// The tables of the Federal Tax Administration are not part of this repository. Tests that need them run once "node server.mjs" has read them.
const tables = (() => { try { return JSON.parse(readFileSync(new URL('../data/estv.json', import.meta.url), 'utf8')); } catch { return null; } })();
if (tables) globalThis.FRANKLI_DATA = tables;
const E = new Function(code + `; return { PARAMS, COMMUNES, knownCoef, communesOf, communeName, syncCoef, computeTax, previewIndividual, fedTariff, frRate, frTax,
  fedTwoEarner, frChildDeductions, computePerson, computeAllowances, defaultState, cleanState, defaultStore, cleanStore, openYear, employmentInfo,
  parseAmount, parseCertificateAnswer, certificateChecks, applyCertificate, removeCertificate, annualOf, asEstimate, frWealth, formSheet, commuteCost, followingPeriod, parseRate, parseNumber, autoRate, pensionOf, CANTON_NAMES, CANTON_RULES, CANTON_DATA, stretch, averageRate, cantonWealthTax, cantonSocial, allInCosts, isReady, COPY_PARTS, copyParts, copySame };`)();
// Tests 1 to 48 were written with fixed pension amounts: 450 and 400 a month, mode "amount"
// The household behind the expected amounts: an invented family with a job abroad, a job change and a birth during the year
const freshState = () => {
  const period = o => ({ label: '', status: 'swiss', from: 1, to: 12, currency: 'CHF', currencyCode: '', rate: null, rateSource: 'user', annual: 0, bonus: 0, canton: 'FR', bvg: 'yes', pensionMode: 'bvg', pension: 0, pensionExtra: 0, workload: 100, pensionPct: null, pensionInsured: null, nbu: 0, ktg: 0, employerAdds: 'yes', otherContrib: 0, certificate: null, ...o });
  const person = (id, name, periods) => ({ id, name, birthYear: 1990, church: 'none', commuteMode: 'cost', commute: 0, commuteKm: 0, commuteDays: 220, mealDays: 0, canteen: 'no', p3a: 0, buyin: 0, training: 0, otherIncome: 0, otherDed: 0, periods });
  return {
    year: 2026, nextId: 10, copiedFrom: null,
    household: { civil: 'married', soloParent: 'no', premiums: 14000, subsidies: 0, otherPremiums: 0, medical: 0, donations: 0, rent: 0, savingsInterest: 0, assets: 0, debts: 0, allowanceOverride: null },
    residence: { coef: 65, index: null, askMove: false, periods: [{ id: 'a1', from: 1, to: 12, canton: 'FR', commune: 'Châtillon (FR)' }] },
    persons: [
      person('personA', 'Person A', [
        period({ id: 'p1', label: 'Employer abroad', status: 'eu', from: 1, to: 8, annual: 108000, canton: 'RES', pension: 450, nbu: 1 }),
        period({ id: 'p2', label: 'New job', status: 'swiss', from: 9, to: 12, annual: 108000, canton: 'ZH', pension: 450, nbu: 1 })
      ]),
      person('personB', 'Person B', [
        period({ id: 'p3', status: 'swiss', from: 1, to: 12, annual: 84000, canton: 'VD', pensionMode: 'eth', pension: 400, nbu: 0.5 })
      ])
    ],
    children: [
      { id: 'c1', name: 'Older child', year: 2020, month: 2, home: 'yes', education: 'yes', childcare: 9000, leave: 'unsure', leavePay: 'unsure' },
      { id: 'c2', name: 'Baby', year: 2026, month: 4, home: 'yes', education: 'yes', childcare: 0, leave: 'personB', leavePay: 'yes' }
    ],
    edited: {}, confirmed: {}, examples: {}
  };
};
E.defaultState = () => {
  const s = freshState();
  for (const p of s.persons.flatMap(x => x.periods)) p.pensionMode = 'amount';
  return s;
};
E.defaultStore = () => ({ v: 2, year: 2026, years: { 2026: E.defaultState() } });
const { ch, fr, social } = E.PARAMS[2026];

const near = (got, want, what, tol = 0.01) =>
  assert.ok(Number.isFinite(got) && Math.abs(got - want) <= tol + 1e-9, `${what}: got ${got}, want ${want}`);
let failed = 0, passed = 0;
let skipped = 0;
const withTables = (name, fn) => (tables ? test(name, fn) : skipped++);
const test = (name, fn) => {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); }
};

test('1 federal married tariff', () => {
  for (const [x, t] of [[29700, 0], [53400, 237], [100000, 1816], [152400, 5692], [200000, 11880], [941300, 108249], [941400, 108261], [1000000, 115000]])
    near(E.fedTariff(x, 'married', ch), t, x);
});
test('2 federal single tariff', () => {
  for (const [x, t] of [[15200, 0], [33200, 138.60], [58000, 612], [100000, 2684.35], [793900, 91298.15]])
    near(E.fedTariff(x, 'single', ch), t, x);
});
test('3 Fribourg rate', () => {
  for (const [x, r] of [[5200, 1], [17400, 4.1598], [17500, 4.1745], [31300, 6.2031], [60000, 8.8425], [102100, 10.8662], [207000, 13.4997], [300000, 13.5]])
    near(E.frRate(x, fr), r, x, 0.00005);
});
test('4 Fribourg married, taxable 120,000', () => {
  const t = E.frTax(120000, true, 65, fr);
  near(t.rate, 8.8425, 'rate', 0.00005); near(t.base, 10611, 'base');
  near(t.cantonal, 10186.56, 'cantonal'); near(t.communal, 6897.15, 'communal');
});
test('5 ALV ceiling', () => {
  const p = E.defaultState().persons[1];
  p.periods[0].annual = 240000;
  const r = E.computePerson(p, social);
  near(r.alv, 1630.20, 'ALV'); near(r.ahv, 12720, 'AHV');
});
test('6 allowances, default household', () => {
  const r = E.computeTax(E.defaultState()), a = r.allowances;
  const of = id => a.rows.filter(x => x.childId === id).reduce((s, x) => s + x.total, 0);
  near(of('c1'), 3864, 'older child'); near(of('c2'), 9 * 322, 'baby');
  near(a.births[0].amount, 1617, 'birth'); near(a.total, 8379, 'total');
  assert.ok(r.flags.some(f => f.id === 'birth-allowance'), 'birth flag raised');
});
test('7 Fribourg child deduction, 2 children', () => {
  // Table in the 2025 instructions, code 6.110: the cut starts with every 1,000 begun
  for (const [x, d] of [[72800, 8600], [72801, 8500], [80000, 7800], [86800, 7200], [86801, 7100], [120000, 7100]])
    assert.deepEqual(E.frChildDeductions(2, x, fr), [d, d]);
  const total = (n, x) => E.frChildDeductions(n, x, fr).reduce((a, b) => a + b, 0);
  for (const [n, x, t] of [[1, 62700, 8600], [1, 62701, 8500], [1, 76700, 7200], [1, 76701, 7100], [3, 82900, 26800], [3, 82901, 26500], [3, 96901, 22300], [4, 93000, 36400], [4, 100000, 33600], [4, 107001, 30400]])
    near(total(n, x), t, `${n} children, ${x}`);
});
test('8 federal two-earner deduction', () => {
  for (const [x, d] of [[10000, 8600], [20000, 10000], [40000, 14100], [5000, 5000]])
    near(E.fedTwoEarner(x, ch), d, x);
});
const finite = r => {
  for (const [k, v] of Object.entries({ fedTaxable: r.federal.taxable, before: r.federal.taxBefore, credit: r.federal.credit, fed: r.federal.tax,
    frTaxable: r.canton.taxable, rate: r.canton.rate, base: r.canton.base, cantonal: r.canton.cantonal, communal: r.canton.communal, total: r.total, avg: r.avgRate }))
    assert.ok(Number.isFinite(v), `${k} is ${v}`);
};
test('9 default state finite, joint and individual', () => {
  const s = E.defaultState();
  finite(E.computeTax(s));
  const params = { ...E.PARAMS[2026], ch: { ...ch, taxUnit: 'individual' } };
  const r = E.computeTax(s, params);
  finite(r); assert.equal(r.federal.units.length, 2);
  finite(E.computeTax(s, { ...params, fr: { ...fr, taxUnit: 'individual' } }));
});

// Extra checks beyond the required list
test('10 default household by hand', () => {
  const r = E.computeTax(E.defaultState());
  // A: 108,000 gross; social 6.4% = 6,912; NBU 1,080; pension 5,400 -> net 94,608; 3% = 2,838.24
  // B: 84,000 gross; social 5,376; NBU 420; pension 4,800 -> net 73,404; 3% = 2,202.12
  near(r.persons[0].netSalary, 94608, 'net A'); near(r.persons[1].netSalary, 73404, 'net B');
  // Allowances paid with the salary count for the 3%: A 8 x 215 = 1,720; B 13 x 57 + 8 x 107 + 1,617 = 3,214
  near(r.persons[0].payrollAllowances, 1720, 'payroll A'); near(r.persons[1].payrollAllowances, 3214, 'payroll B');
  const base = 94608 + 73404 + 8379 - (94608 + 1720) * 0.03 - (73404 + 3214) * 0.03;
  // Federal: insurance 3,700+1,400; two-earner 14,100; childcare 9,000; married 2,800; children 13,600
  const fed = Math.floor((base - 5100 - 14100 - 9000 - 2800 - 13600) / 100) * 100;
  assert.equal(r.federal.taxable, fed); assert.equal(fed, 126600);
  near(r.federal.tax, 2965 + 60 * 7 - 526, 'federal tax');
  // Fribourg: health 9,620+2,280; two-earner 500; childcare 9,000; children 2 x 7,100
  const can = Math.floor((base - 11900 - 500 - 9000 - 14200) / 100) * 100;
  assert.equal(r.canton.taxable, can);
  near(r.canton.base, can * E.frRate(Math.floor(can / 200) * 100, fr) / 100, 'base', 0.03);
});
test('11 monthly timeline adds up to the year', () => {
  const s = E.defaultState();
  Object.assign(s.persons[0].periods[0], { bonus: 60000, employerAdds: 'no', otherContrib: 1200, ktg: 0.5 });
  for (const p of E.computeTax(s).persons)
    near(p.timeline.reduce((t, m) => t + m.net, 0) + p.extras.net, p.cashNet, p.name);
});
test('12 self-paid, employer adds nothing: both halves deducted and flagged', () => {
  const s = E.defaultState();
  Object.assign(s.persons[0].periods[0], { employerAdds: 'no', otherContrib: 1000 });
  const r = E.computeTax(s), p1 = r.persons[0].periods[0];
  near(p1.deductible, 72000 * 0.128 + 1000, 'deductible'); near(p1.passThrough, 0, 'pass-through');
  assert.ok(r.flags.some(f => f.id === 'employer-half'));
  near(E.computeTax(E.defaultState()).persons[0].passThrough, 72000 * 0.064, 'default pass-through');
});
test('13 pillar 3a limits', () => {
  const s = E.defaultState(); s.persons[0].p3a = 9000;
  let r = E.computeTax(s);
  near(r.persons[0].p3a, 7258, '3a'); assert.ok(r.flags.some(f => f.id === '3a-excess-personA'));
  s.persons[0].periods[1].bvg = 'no'; r = E.computeTax(s);
  assert.ok(r.flags.some(f => f.id === '3a-mixed-personA'));
  s.persons[0].periods[0].bvg = 'no'; r = E.computeTax(s);
  near(r.persons[0].p3aLimit, 0.2 * r.persons[0].netSalary, 'limit without fund');
});
test('14 ages: under 14, 16, ZH from 12, 3rd child', () => {
  const s = E.defaultState();
  s.persons[1].periods = []; s.persons[0].periods[1] = { ...s.persons[0].periods[1], from: 1 };
  s.persons[0].periods.shift(); // ZH fund, all year
  Object.assign(s.children[0], { year: 2014, month: 6 });
  let r = E.computeTax(s);
  near(r.allowances.rows.filter(x => x.childId === 'c1').reduce((t, x) => t + x.total, 0), 6 * 215 + 6 * 268, 'ZH at 12');
  Object.assign(s.children[0], { year: 2010 }); r = E.computeTax(s);
  assert.equal(r.allowances.rows.filter(x => x.childId === 'c1').length, 6);
  assert.ok(r.flags.some(f => f.id === 'education-c1'));
  const care = y => { s.children[0].year = y; return E.computeTax(s).federal.units[0].rows.find(x => x.key === 'childcare').amount; };
  near(care(2012), -9000, 'turns 14 in 2026'); near(care(2011), 0, 'already 14');
});
test('15 single, empty and override states stay finite', () => {
  const s = E.defaultState();
  s.household.civil = 'single'; finite(E.computeTax(s));
  s.household.soloParent = 'yes'; finite(E.computeTax(s));
  s.persons.forEach(p => { p.periods = []; }); s.children = [];
  const r = E.computeTax(s); finite(r); assert.equal(r.total, 0);
  const o = E.defaultState(); o.household.allowanceOverride = 5000;
  near(E.computeTax(o).persons.reduce((t, p) => t + p.allowances, 0), 5000, 'override');
});

// Address history
const moved = () => {
  const s = E.defaultState();
  s.residence.periods = [{ id: 'a1', from: 1, to: 6, canton: 'VD', commune: 'Lausanne' }, { id: 'a2', from: 7, to: 12, canton: 'FR', commune: 'Châtillon (FR)' }];
  return s;
};
const rowsOf = (r, id) => r.allowances.rows.filter(x => x.childId === id);
const has = (r, id) => r.flags.some(f => f.id === id);
const A = 'personA', B = 'personB';

test('16 default household totals unchanged', () => {
  const r = E.computeTax(E.defaultState());
  assert.deepEqual([r.federal.tax, r.canton.cantonal, r.canton.communal].map(Math.round), [2859, 12185, 8250]);
});
// 17a: Person A's fund fixed to Fribourg, so only Person B matches Vaud from January to June
test('17a move VD to FR, Person A fund fixed to Fribourg', () => {
  const s = moved(); s.persons[0].periods[0].canton = 'FR';
  const rows = rowsOf(E.computeTax(s), 'c1');
  assert.deepEqual(rows.map(x => x.first), [...Array(6).fill(B), ...Array(6).fill(A)]);
  assert.deepEqual(rows.map(x => x.total), Array(12).fill(322));
});
// 17b: default "Canton of residence": both parents match Vaud, so the higher salary (Person A) decides
test('17b move VD to FR, Person A fund follows residence', () => {
  const r = E.computeTax(moved()), rows = rowsOf(r, 'c1');
  assert.deepEqual(rows.map(x => x.first), Array(12).fill(A));
  assert.deepEqual(rows.map(x => x.firstCanton), [...Array(6).fill('VD'), ...Array(2).fill('FR'), ...Array(4).fill('ZH')]);
  assert.deepEqual(rows.map(x => x.home), [...Array(6).fill('VD'), ...Array(6).fill('FR')]);
  assert.deepEqual(r.allowances.rows.map(x => x.total), Array(21).fill(322));
  assert.ok(has(r, 'both-home'));
});
test('18 same move, Person A only', () => {
  const s = moved(); s.persons[1].periods = [];
  assert.deepEqual(rowsOf(E.computeTax(s), 'c1').map(x => x.total), [...Array(6).fill(322), ...Array(2).fill(265), ...Array(4).fill(215)]);
});
test('19 Vaud at 31 December: federal only', () => {
  const s = E.defaultState(); s.residence.periods[0].canton = 'VD';
  const r = E.computeTax(s);
  assert.ok(Number.isFinite(r.federal.tax) && Number.isFinite(r.total) && Number.isFinite(r.avgRate));
  assert.equal(r.canton.cantonal, null); assert.equal(r.canton.communal, null);
  assert.equal(r.total, r.federal.tax); assert.ok(has(r, 'canton-missing')); assert.ok(!has(r, 'fr-rules'));
});
test('20 old saved format loads with the same result', () => {
  const old = E.defaultState();
  old.residence = { canton: 'FR', commune: 'Châtillon (FR)', coef: 65, moved: 'no', unknown: { x: 1 } };
  old.persons[0].periods[0].canton = 'FR'; old.children.forEach(c => { delete c.leavePay; }); old.extra = [1, 2];
  for (const p of old.persons.flatMap(x => x.periods)) { p.gross = p.annual / 12; delete p.annual; delete p.label; }
  const s = E.cleanState(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(s.residence.periods, E.defaultState().residence.periods);
  assert.deepEqual(E.computeTax(s), E.computeTax(E.defaultState()));
  old.residence.coef = 70; old.residence.commune = 'Fribourg';
  const t = E.cleanState(old);
  assert.equal(t.residence.coef, 70); assert.equal(t.residence.periods[0].commune, 'Fribourg');
  const now = moved(); assert.deepEqual(E.cleanState(now).residence, now.residence, 'new format survives');
});
test('21 gap, overlap, reversed months', () => {
  for (const change of [s => { s.residence.periods[0].to = 4; }, s => { s.residence.periods[0].to = 8; }, s => { s.residence.periods[0].from = 9; }]) {
    const s = moved(); change(s);
    const r = E.computeTax(s);
    assert.ok(has(r, 'addresses')); finite(r);
  }
  const s = moved(); s.residence.periods[0].to = 4;
  assert.equal(rowsOf(E.computeTax(s), 'c1')[4].home, 'FR', 'gap month uses December address');
  s.residence.periods[0].to = 8;
  assert.equal(rowsOf(E.computeTax(s), 'c1')[7].home, 'VD', 'overlap uses first match');
  assert.ok(!has(E.computeTax(moved()), 'addresses'));
});
test('22 canton without loaded amounts, and move within Fribourg', () => {
  const s = moved(); s.residence.periods[0].canton = 'OTHER';
  const r = E.computeTax(s);
  assert.ok(has(r, 'fund-unloaded-personA')); assert.equal(rowsOf(r, 'c1')[0].first, B);
  Object.assign(s.residence.periods[0], { canton: 'FR', commune: 'Bulle' });
  assert.ok(has(E.computeTax(s), 'moved-fr'));
});

// Tax year 2025, annual salaries, comparison with the federal tax calculator
const p25 = E.PARAMS[2025];
test('23 federal married tariff 2025, and 2026 after credits', () => {
  for (const [x, before, after] of [[125000, 3275, 2749], [140000, 4437, 3911]]) {
    near(E.fedTariff(x, 'married', p25.ch), before, x);
    near(E.fedTariff(x, 'married', p25.ch) - 2 * p25.ch.childCredit.v, after, x + ' after credits');
  }
  near(E.fedTariff(940800, 'married', p25.ch), 108191, 'top bracket'); near(E.fedTariff(940900, 'married', p25.ch), 108203.5, 'flat rate');
  near(E.fedTariff(140000, 'married', ch) - 2 * ch.childCredit.v, 3908, '2026');
});
test('24 Fribourg, both years alike', () => {
  // Couple with 120,000: rate for 60,000 is 8.8425%, so a base tax of 10,611
  for (const f of [fr, p25.fr]) { const t = E.frTax(120000, true, 100, f); near(t.base, 10611, 'base'); near(t.cantonal, 10186.56, 'cantonal'); near(t.communal, 10611, 'communal at 100%'); }
});
test('25 annual salary pro rata, bonus once', () => {
  const s = E.defaultState(); let a = E.computeTax(s).persons[0];
  near(a.periods[0].gross, 72000, 'Jan to Aug'); near(a.periods[1].gross, 36000, 'Sep to Dec');
  s.persons[0].periods[0].bonus = 5000; a = E.computeTax(s).persons[0];
  near(a.periods[0].gross, 77000, 'with bonus'); near(a.gross, 113000, 'year');
  assert.deepEqual(a.timeline.map(m => Math.round(m.gross)), [...Array(7).fill(9000), 14000, ...Array(4).fill(9000)]);
  near(a.timeline.reduce((t, m) => t + m.net, 0), a.cashNet, 'months add up');
});
test('26 old save with monthly salaries gives the same totals', () => {
  const now = E.defaultState();
  Object.assign(now.persons[0].periods[0], { annual: 9333.35 * 12, bonus: 9333.35 });
  const old = JSON.parse(JSON.stringify(now));
  old.v = 1; old.residence = { canton: 'FR', commune: 'Châtillon (FR)', coef: 65, moved: 'no' }; old.edited = { 'p1.gross': true };
  for (const p of old.persons.flatMap(x => x.periods)) { p.gross = p.id === 'p1' ? 9333.35 : p.annual / 12; delete p.annual; delete p.label; }
  const store = E.cleanStore(old), s = store.years[2026];
  assert.equal(store.year, 2026); assert.ok(s.edited['p1.annual']);
  near(s.persons[0].periods[0].annual, 112000.2, 'annual'); near(s.persons[0].periods[0].bonus, 9333.35, 'bonus');
  near(E.computeTax(s).total, E.computeTax(now).total, 'total'); near(E.computeTax(s).persons[0].gross, 84000.15 + 36000, 'gross');
});
test('27 year 2025 as a copy, and back to 2026 unchanged', () => {
  const store = E.defaultStore(), before = JSON.stringify(store.years[2026]);
  const s = E.openYear(store, 2025);
  assert.equal(s.copiedFrom, 2026);
  const r = E.computeTax(s); finite(r);
  assert.equal(r.year, 2025); assert.equal(r.children.length, 1); assert.equal(s.children.length, 2);
  assert.ok(r.allowances.rows.every(x => x.childId === 'c1')); assert.equal(r.allowances.births.length, 0);
  near(r.federal.credit, 263, 'one credit');
  assert.equal(E.previewIndividual(s), null); assert.ok(has(r, 'allowance-amounts'));
  s.persons[0].periods[0].annual = 1; s.children.pop();
  assert.equal(JSON.stringify(E.openYear(store, 2026)), before);
  assert.equal(E.openYear(store, 2025).children.length, 1, '2025 edits kept');
  assert.deepEqual(E.cleanStore(JSON.parse(JSON.stringify(store))), store, 'both years survive saving');
});
test('28 single in 2025: own federal tariff and insurance limit', () => {
  for (const [x, t] of [[15200, 0], [33200, 138.60], [76100, 1149.55], [82000, 1500], [108800, 3268.80], [184900, 10920.40], [793300, 91229.20], [793400, 91241]]) near(E.fedTariff(x, 'single', p25.ch), t, x);
  const s = E.openYear(E.defaultStore(), 2025); s.household.civil = 'single'; s.children = [];
  let r = E.computeTax(s); finite(r);
  assert.equal(r.federal.units[0].rows.find(x => x.key === 'insurance').amount, -1800);
  s.residence.periods[0].canton = 'VD'; r = E.computeTax(s);
  assert.equal(r.total, r.federal.tax);
});
test('29 default flags, overlap and gap are not errors', () => {
  const s = E.defaultState(), r = E.computeTax(s), ids = r.flags.map(f => f.id).sort();
  assert.deepEqual(ids.filter(x => tables || x !== 'coefficient'), ['birth-allowance', 'fr-rules', 'leave-personB', 'residence-fund', 'subsidies']); // without the tables the coefficient is an example
  s.persons[0].periods[1].from = 8; assert.match(E.employmentInfo(s.persons[0]), /More than one job in August/);
  s.persons[0].periods[1].from = 10; assert.match(E.employmentInfo(s.persons[0]), /No employment in September/);
  assert.ok(!E.computeTax(s).flags.some(f => /^(gap|overlap)/.test(f.id)));
});

// Salary certificates
const certData = (over = {}) => ({ ...E.parseCertificateAnswer(JSON.stringify({ isSalaryCertificate: true, year: 2026, periodFrom: '2026-11-01', periodTo: '2026-12-31',
  employerName: 'Example AG', f8_gross_total: 18430, f9_social_contributions: 1332, f10_1_pension: 900, f10_2_pension_buyin: 0, f11_net: 16198 })).data, ...over });
const certified = (over, included = 430) => {
  const s = E.defaultState();
  E.applyCertificate(s.persons[0].periods[1], certData(over), included, 'upload', 2026);
  return s;
};
test('30 certificate answer parser', () => {
  const answer = 'Here is the result:\n```json\n{"isSalaryCertificate": true, "year": "2026", "periodFrom": "2026-02-30", "f8_gross_total": "18\'000.00", "f9_social_contributions": "18 000.-", "f10_1_pension": 18000, "f11_net": null, "f1_salary": "18.000", "f12_withholding_tax": 5, "unreadable": ["f12_withholding_tax"], "employerName": "<img src=x onerror=alert(1)> AG", "secret": 1, "__proto__": {"polluted": 1}}\n```\nLet me know.';
  const r = E.parseCertificateAnswer(answer), d = r.data;
  assert.ok(r.ok);
  assert.deepEqual([d.f8_gross_total, d.f9_social_contributions, d.f10_1_pension, d.year], [18000, 18000, 18000, 2026]);
  assert.equal(d.f11_net, null); assert.equal(d.f13_expenses_total, null, 'missing key'); assert.equal(d.periodFrom, null, 'impossible date');
  assert.equal(d.f1_salary, null, 'ambiguous amount'); assert.equal(d.f12_withholding_tax, null, 'listed as unreadable');
  assert.equal(d.employerName, '<img src=x onerror=alert(1)> AG'); assert.ok(!('secret' in d)); assert.equal({}.polluted, undefined);
  for (const bad of ['[1,2]', '"text"', 'null', 'no json', '', '{broken', undefined]) assert.equal(E.parseCertificateAnswer(bad).ok, false, String(bad));
  assert.equal(E.parseCertificateAnswer('{"isSalaryCertificate": false, "f8_gross_total": 1}').reason, 'not-certificate');
  for (const [x, want] of [['CHF 1\u2019234.50', 1234.5], ['18,000.50', 18000.5], ['1234,5', 1234.5], ['-5', null], ['12abc', null], [NaN, null], [-1, null], [{}, null]]) assert.equal(E.parseAmount(x), want, String(x));
});
test('31 certificate replaces the estimate', () => {
  const p = E.computeTax(certified()).persons[0], c = p.periods[1];
  near(c.gross, 18000, 'gross'); near(c.deductible, 1332, 'contributions'); near(c.pension, 900, 'pension');
  near(c.gross - c.deductible - c.pension - c.certBuyin, 15768, 'net salary'); near(c.nbu + c.ktg + c.ahv, 0, 'no estimates left');
  const other = E.computeTax(E.defaultState()).persons[0].periods[0];
  near(p.netSalary, 15768 + other.gross - other.deductible - other.nbu - other.pension, 'person net');
  assert.deepEqual(p.timeline.slice(10).map(m => [m.gross, m.net]), [[9000, 7884], [9000, 7884]]);
  near(E.annualOf(certified().persons[0].periods[1]), 108000, 'annualised');
});
test('32 field 10.2 is deducted once', () => {
  // Same salary, buy-in of 5,000 once through the certificate and once typed by hand: same tax
  const cert = certified({ f10_2_pension_buyin: 5000, f11_net: 11198 }), hand = certified(); hand.persons[0].buyin = 5000;
  const a = E.computeTax(cert), b = E.computeTax(hand);
  const row = r => r.federal.units[0].rows.find(x => x.key === 'buyin').amount;
  near(row(a), -5000, 'row'); near(row(b), -5000, 'row by hand');
  near(a.persons[0].netSalary, b.persons[0].netSalary - 5000, 'net salary');
  const other = r => r.federal.units[0].rows.filter(x => !['prof', 'twoEarner'].includes(x.key)).map(x => x.amount);
  assert.deepEqual(other(a).slice(0, 8), other(b).slice(0, 8));
  // Lower earner with a buy-in: the two-earner base must drop by 5,000 only (less the 3% effect)
  const low = E.defaultState(), low0 = E.defaultState();
  low.household.allowanceOverride = low0.household.allowanceOverride = 0;
  const d = { f8_gross_total: 30000, f9_social_contributions: 2000, f10_1_pension: 0, f11_net: null, periodFrom: '2026-01-01', periodTo: '2026-12-31' };
  E.applyCertificate(low.persons[1].periods[0], certData({ ...d, f10_2_pension_buyin: 5000 }), 0, 'manual', 2026);
  E.applyCertificate(low0.persons[1].periods[0], certData(d), 0, 'manual', 2026);
  const two = s => -E.computeTax(s).federal.units[0].rows.find(x => x.key === 'twoEarner').amount;
  near(two(low0), 13000, 'without buy-in'); near(two(low), 10500, 'with buy-in');
  cert.persons[0].buyin = 100; assert.ok(has(E.computeTax(cert), 'buyin-double-personA'));
});
test('33 certificate warnings', () => {
  assert.deepEqual(E.certificateChecks(certData(), 2026), []);
  assert.deepEqual(E.certificateChecks(certData({ f11_net: 16197 }), 2026), [], 'difference of 1 is fine');
  assert.match(E.certificateChecks(certData({ f11_net: 16196.5 }), 2026)[0], /field 11/);
  assert.match(E.certificateChecks(certData(), 2025)[0], /for 2026/);
  assert.ok(has(E.computeTax(certified({ f12_withholding_tax: 100 })), 'withholding-p2'));
});
test('34 round-three saves, removal, saving and year copy', () => {
  const three = E.defaultStore();
  for (const p of three.years[2026].persons.flatMap(x => x.periods)) delete p.certificate;
  const loaded = E.cleanStore(JSON.parse(JSON.stringify(three)));
  assert.deepEqual(loaded, E.defaultStore()); assert.deepEqual(E.computeTax(loaded.years[2026]), E.computeTax(E.defaultState()));
  // Applying sets months, empty label and pension membership; removing undoes it
  const s = E.defaultState(), x = s.persons[0].periods[1];
  Object.assign(x, { label: '', bvg: 'no', from: 10 });
  const before = JSON.stringify(s), total = E.computeTax(s).total;
  E.applyCertificate(x, certData(), 430, 'upload', 2026);
  assert.deepEqual([x.from, x.to, x.label, x.bvg], [11, 12, 'Example AG', 'yes']);
  const store = { ...E.defaultStore(), years: { 2026: s } };
  assert.deepEqual(E.cleanStore(JSON.parse(JSON.stringify(store))), store, 'certificate survives saving');
  E.applyCertificate(x, certData({ f8_gross_total: 20000 }), 0, 'manual', 2026);
  E.removeCertificate(x);
  assert.equal(JSON.stringify(s), before); assert.equal(E.computeTax(s).total, total);
  // The other year starts from estimates, not from this year's certificate
  const y = E.openYear({ ...E.defaultStore(), years: { 2026: certified() } }, 2025).persons[0].periods[1];
  assert.equal(y.certificate, null); assert.deepEqual([y.annual, y.pension], [108000, 450]);
});

// Salary currency
const inCurrency = (over, person = 1) => {
  const s = E.defaultState();
  Object.assign(s.persons[person].periods[0], { currency: 'EUR', ...over });
  return s;
};
test('35 EUR salary converted, then pro rata', () => {
  const gross = over => E.computeTax(inCurrency({ annual: 100000, rate: 0.9370347, ...over })).persons[1].gross;
  near(gross({}), 93703.47, 'full year'); near(gross({ to: 10 }), 78086.23, 'Jan to Oct');
  const r = E.computeTax(inCurrency({ annual: 100000, rate: 0.9370347 }));
  assert.match(r.flags.find(f => f.id.startsWith('fx-p3')).text, /converted at 0\.9370347 CHF per EUR/);
  near(r.persons[1].timeline[0].foreign[0].amount, 8333.33, 'monthly EUR note'); near(r.persons[1].timeline[0].gross, 7808.62, 'monthly CHF');
});
test('36 ALV ceiling applies after conversion', () => {
  const p = E.computeTax(inCurrency({ annual: 200000, rate: 0.95 })).persons[1];
  near(p.gross, 190000, 'gross'); near(p.alv, 148200 * 0.011, 'ALV');
});
test('37 bonus in EUR counted once', () => {
  const p = E.computeTax(inCurrency({ annual: 100000, rate: 0.94, bonus: 5000 })).persons[1];
  near(p.gross, 94000 + 4700, 'gross'); near(p.timeline[11].gross - p.timeline[10].gross, 4700, 'last month');
  near(p.timeline.reduce((t, m) => t + m.net, 0), p.cashNet, 'months add up');
});
test('38 missing or unusable rate counts as 0', () => {
  for (const rate of [null, 0, -1, NaN]) for (const person of [0, 1]) {
    const r = E.computeTax(inCurrency({ rate }, person)), id = person ? 'p3' : 'p1', p = r.persons[person].periods[0];
    finite(r); assert.equal(p.gross, 0); assert.equal(p.net, 0); assert.ok(has(r, 'fx-missing-' + id));
  }
  for (const [x, want] of [['0.9370347', 0.9370347], ['0,94', 0.94], ['0.12345678', 0.12345678], ['0.123456789', null], ['0', null], ['-1', null], ['', null], ['abc', null], ['1e3', null]]) assert.equal(E.parseRate(x), want, x);
});
test('39 round-four saves unchanged; a certificate ignores the currency', () => {
  const strip = store => { for (const p of store.years[2026].persons.flatMap(x => x.periods)) for (const k of ['currency', 'currencyCode', 'rate']) delete p[k]; return JSON.parse(JSON.stringify(store)); };
  for (const s of [E.defaultState(), certified()]) {
    const loaded = E.cleanStore(strip({ v: 2, year: 2026, years: { 2026: JSON.parse(JSON.stringify(s)) } }));
    assert.deepEqual(E.computeTax(loaded.years[2026]), E.computeTax(s));
  }
  const s = certified(), x = s.persons[0].periods[1], plain = E.computeTax(s);
  Object.assign(x, { currency: 'EUR', rate: 0.5 });
  assert.deepEqual(E.computeTax(s), plain);
  E.removeCertificate(x);
  assert.deepEqual([x.currency, x.rate], ['EUR', 0.5]); near(E.computeTax(s).persons[0].periods[1].gross, 18000, 'converted again');
});
test('40 currency in year copies, changes and saves', () => {
  const s = inCurrency({ rate: 0.95, currency: 'OTHER', currencyCode: 'SEK', bonus: 100 }), store = { v: 2, year: 2026, years: { 2026: s } };
  assert.deepEqual(E.cleanStore(JSON.parse(JSON.stringify(store))), store, 'survives saving');
  const y = E.openYear(store, 2025).persons[1].periods[0];
  assert.deepEqual([y.currency, y.currencyCode, y.rate, y.annual], ['OTHER', 'SEK', null, 84000]);
  assert.equal(s.persons[1].periods[0].rate, 0.95, 'original keeps its rate');
  const n = E.followingPeriod(s.persons[1].periods[0], 'p99');
  assert.deepEqual([n.id, n.currency, n.currencyCode, n.rate, n.annual, n.bonus], ['p99', 'OTHER', 'SEK', 0.95, 84000, 0]);
  // Figures taken from a certificate are CHF, so the copy is CHF too
  const c = certified(); Object.assign(c.persons[0].periods[1], { currency: 'EUR', rate: 0.5 });
  const m = E.followingPeriod(c.persons[0].periods[1], 'p99');
  assert.deepEqual([m.currency, m.rate, m.annual], ['CHF', null, 108000]);
});
test('41 federal average rates: 2025 only', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(p25.fx).map(([k, p]) => [k, p.v])), { EUR: 0.9370347, USD: 0.83065179, GBP: 1.09382235 });
  assert.ok(Object.values(p25.fx).every(p => p.status === 'verified' && p.src));
  assert.deepEqual(E.PARAMS[2026].fx, {}); assert.match(E.PARAMS[2026].fxNote, /January 2027/);
});

// Federal exchange rates filled in automatically
const auto = (over, year = 2026) => E.autoRate({ currency: 'EUR', from: 1, to: 12, ...over }, E.PARAMS[year]);
test('42 automatic rate 2026: average of the months covered', () => {
  assert.equal(auto({ to: 10 }), 0.9334); assert.equal(auto({ from: 11 }), 0.9367, 'half rounds up');
  assert.equal(auto({}), 0.9340); assert.equal(auto({ from: 4, to: 4 }), 0.9166, 'one month');
  assert.equal(auto({ currency: 'OTHER' }), null); assert.equal(auto({ from: 5, to: 2 }), null);
  for (const c of ['EUR', 'USD', 'GBP']) assert.equal(E.PARAMS[2026].fxMonthly[c].v.length, 12);
});
test('43 automatic rate 2025: annual average for any months', () => {
  for (const m of [{}, { to: 10 }, { from: 11 }]) assert.equal(auto(m, 2025), 0.9370347);
});
test('44 EUR 100,000 for Jan to Oct 2026 at the automatic rate', () => {
  const r = E.computeTax(inCurrency({ annual: 100000, rateSource: 'auto', to: 10 }));
  near(r.persons[1].gross, 77783.33, 'gross');
  assert.match(r.flags.find(f => f.id.startsWith('fxauto-p3')).text, /converted at a provisional rate of 0\.9334 CHF per EUR/);
});
const reload = s => E.cleanStore(JSON.parse(JSON.stringify({ v: 2, year: 2026, years: { 2026: s } }))).years[2026];
test('45 own rate survives new months and a reload; automatic rate follows', () => {
  let s = inCurrency({ annual: 100000, rate: 0.95, rateSource: 'user' });
  s.persons[1].periods[0].to = 6; s = reload(s);
  const x = s.persons[1].periods[0];
  assert.deepEqual([x.rate, x.rateSource], [0.95, 'user']); near(E.computeTax(s).persons[1].gross, 47500, 'own rate');
  x.rateSource = 'auto'; // what "Use the federal rate" does
  near(E.computeTax(s).persons[1].gross, 100000 * auto({ to: 6 }) / 2, 'back to the federal rate');
  assert.equal(reload(s).persons[1].periods[0].rateSource, 'auto');
  const y = E.openYear({ v: 2, year: 2026, years: { 2026: inCurrency({ rate: 0.95, rateSource: 'user' }) } }, 2025).persons[1].periods[0];
  assert.deepEqual([y.currency, y.rate, y.rateSource], ['EUR', 0.9370347, 'auto'], 'other year');
});
test('46 forgiving number entry', () => {
  for (const [x, want] of [['0,94', 0.94], ['0.94', 0.94], ["100'000", 100000], ['100\u2019000,50', 100000.5], ['1 234.5', 1234.5], ['100 000', 100000],
    ['9,000', 9000], ['108.000', 108000], ['108.000,50', 108000.5], ['1,234,567.5', 1234567.5], ['0,940', 0.94], ['', null]]) assert.equal(E.parseNumber(x), want, x);
  for (const x of ['abc', '1,2,3', '1.2.3', '-5', '12a', '1e3']) assert.ok(Number.isNaN(E.parseNumber(x)), x);
  assert.equal(E.parseNumber('0,940', true), 0.94); assert.equal(E.parseNumber('1,125', true), 1.125); assert.equal(E.parseRate('0,9334'), 0.9334);
});
test('47 round-five saves', () => {
  const load = over => { const s = inCurrency(over); for (const p of s.persons.flatMap(x => x.periods)) delete p.rateSource; return reload(s); };
  for (const rate of [null, 0, 'x']) { const x = load({ rate }).persons[1].periods[0]; assert.deepEqual([x.rate, x.rateSource], [0.9340, 'auto']); }
  const kept = load({ rate: 0.95 }).persons[1].periods[0];
  assert.deepEqual([kept.rate, kept.rateSource], [0.95, 'user']);
  assert.deepEqual(load({ currency: 'CHF' }), E.defaultState());
});
test('48 other currency without a rate counts as 0', () => {
  const s = reload(inCurrency({ currency: 'OTHER', currencyCode: 'SEK', rate: null, rateSource: 'auto' })), r = E.computeTax(s);
  assert.equal(s.persons[1].periods[0].rate, null); assert.equal(r.persons[1].gross, 0); assert.ok(has(r, 'fx-missing-p3')); finite(r);
});

// Pension estimates
const pension = (over, age = 36, year = 2026) => E.pensionOf({ ...freshState().persons[0].periods[1], annual: 108000, ...over }, year - age, year, E.PARAMS[year]);
test('49 BVG minimum by age and salary', () => {
  for (const [age, want] of [[36, 3213], [30, 2249.10], [50, 4819.50], [60, 5783.40], [24, 0]]) for (const y of [2025, 2026]) {
    const e = pension({}, age, y); near(e.insured, 64260, 'insured'); near(e.base, want, 'age ' + age); near(e.month, want / 12, 'month');
  }
  near(pension({}).month, 267.75, 'a month'); assert.match(pension({}, 24).note, /Under 25/);
  for (const [annual, insured] of [[60000, 33540], [25000, 3780], [22680, 3780], [22679, 0]]) near(pension({ annual }).insured, insured, annual);
  near(pension({ annual: 60000 }).base, 1677, '60,000'); near(pension({ annual: 22679 }).month, 0, 'below'); assert.match(pension({ annual: 22679 }).note, /threshold/);
  near(pension({ status: 'eu', employerAdds: 'no' }).base, 6426, 'self-paid, both halves'); near(pension({ status: 'eu' }).base, 3213, 'employer adds its half');
});
test('50 ETH Domain plan', () => {
  const eth = (over, age) => pension({ pensionMode: 'eth', annual: 84000, ...over }, age);
  near(eth().insured, 58800, 'insured'); near(eth().base, 3880.80, 'year'); near(eth().month, 323.40, 'month'); near(eth({}, 30).base, 3145.80, 'age 30');
  near(eth({ annual: 100000 }).insured, 73540, '100,000'); near(eth({ annual: 50000, workload: 50 }).insured, 36770, 'half time');
  near(eth({}, 20).pct, 0.55, 'under 22'); assert.ok(eth({ workload: 0 }).missing);
});
test('51 estimates in the calculation: part year, additional contribution, currency', () => {
  const s = freshState(), p = E.computeTax(s).persons;
  near(p[0].periods[0].pension, 2142, 'Jan to Aug'); near(p[1].pension, 3880.80, 'Person B');
  const before = E.computeTax(s); s.persons[1].periods[0].pensionExtra = 50; const after = E.computeTax(s);
  near(after.persons[1].pension - before.persons[1].pension, 600, '50 a month');
  const row = r => r.federal.units[0].rows.find(x => x.key === 'pension').amount;
  near(row(before) - row(after), 600, 'deducted for tax');
  Object.assign(s.persons[0].periods[0], { currency: 'EUR', rateSource: 'user', rate: 0.5, annual: 120000 });
  near(E.computeTax(s).persons[0].periods[0].pension, (60000 - 26460) * 0.05 * 8 / 12, 'uses the CHF salary');
});
test('52 percentages from the pension certificate', () => {
  near(pension({ pensionMode: 'percent', pensionPct: 7.5, pensionInsured: 80000, pensionExtra: 10 }).month, 510, 'month');
  const s = freshState(); s.persons[0].periods[0].pensionMode = 'percent';
  const r = E.computeTax(s); finite(r); near(r.persons[0].periods[0].pension, 0, 'missing figures'); assert.ok(has(r, 'pension-missing-p1'));
});
const roundSix = s => { // the format before pension modes and birth years
  const o = JSON.parse(JSON.stringify(s));
  for (const p of o.persons) { delete p.birthYear; for (const x of p.periods) for (const k of ['pensionMode', 'pensionExtra', 'workload', 'pensionPct', 'pensionInsured']) delete x[k]; }
  return reload(o);
};
test('53 saves without pension modes', () => {
  assert.deepEqual(roundSix(freshState()), freshState(), 'untouched examples become estimates');
  const s = freshState();
  s.edited = { 'p1.pension': true, 'p2.pension': true }; s.persons[0].periods[1].pension = 0;
  s.persons[1].periods.push({ ...s.persons[1].periods[0], id: 'p10', pension: 512.35 }, { ...s.persons[1].periods[0], id: 'p11' });
  s.examples = { 'p11.pension': true };
  const [a, b] = roundSix(s).persons;
  assert.deepEqual(a.periods.map(x => [x.pensionMode, x.pension]), [['amount', 450], ['amount', 0]], 'edited amounts kept, 0 included');
  assert.deepEqual(b.periods.map(x => x.pensionMode), ['eth', 'amount', 'eth']);
  near(E.computeTax(roundSix(s)).persons[0].periods[0].pension, 3600, 'amount used');
});
test('54 certificate overrides the estimate; modes are copied', () => {
  const s = freshState(), x = s.persons[0].periods[1];
  E.applyCertificate(x, certData(), 430, 'upload', 2026);
  near(E.computeTax(s).persons[0].periods[1].pension, 900, 'field 10.1'); assert.ok(!has(E.computeTax(s), 'pension-bvg-p2'));
  assert.deepEqual(roundSix(s).persons[0].periods[1].certificate, x.certificate);
  E.removeCertificate(x); assert.deepEqual(s, freshState());
  const b = s.persons[1].periods[0]; Object.assign(b, { workload: 80, pensionExtra: 20 });
  const n = E.followingPeriod(b, 'p99'), y = E.openYear({ v: 2, year: 2026, years: { 2026: s } }, 2025).persons[1].periods[0];
  for (const c of [n, y]) assert.deepEqual([c.pensionMode, c.workload, c.pensionExtra], ['eth', 80, 20]);
  assert.equal(E.followingPeriod(null, 'p99').pensionMode, 'bvg');
});
test('55 pension flags', () => {
  const s = freshState(), ids = E.computeTax(s).flags.map(f => f.id);
  for (const id of ['birth-year-personA', 'birth-year-personB', 'pension-bvg-p1', 'pension-bvg-p2', 'pension-eth-p3']) assert.ok(ids.includes(id), id);
  s.edited['personA.birthYear'] = true; assert.ok(!has(E.computeTax(s), 'birth-year-personA'));
  finite(E.computeTax(E.openYear({ v: 2, year: 2026, years: { 2026: s } }, 2025)));
});

// Official 2025 source: the instructions of the Fribourg tax office
const SCALE = [[5200,52.0,52.0],[6000,72.45,60.0],[7000,102.65,70.0],[8000,138.0,80.0],[9000,178.6,90.0],[10000,224.3,100.0],[11000,275.25,118.55],[12000,331.35,144.85],[13000,392.65,173.75],[14000,459.1,205.25],[15000,530.75,239.35],[16000,607.55,276.05],[17000,689.55,315.3],[18000,764.65,357.15],[19000,835.05,401.6],[20000,908.4,448.65],[21000,984.7,498.25],[22000,4063.9,550.5],[23000,1146.1,605.3],[24000,1231.2,662.7],[25000,1319.25,722.65],[26000,1410.25,785.25],[27000,1504.15,850.4],[28000,1601.05,918.2],[29000,1700.85,988.5],[30000,1803.6,1061.45],[31000,1909.3,1137.0],[32000,2009.2,1215.1],[33000,2107.6,1295.8],[34000,2208.2,1379.1],[35000,2310.95,1461.1],[36000,2415.85,1529.3],[37000,2522.9,1598.95],[38000,2632.15,1670.1],[39000,2743.55,1742.7],[40000,2857.1,1816.8],[41000,2972.8,1892.35],[42000,3090.65,1969.4],[43000,3210.7,2047.9],[44000,332.85,2127.85],[45000,3457.2,2209.3],[46000,3583.7,2292.2],[47000,3712.4,2376.55],[48000,3843.2,2462.4],[49000,3960.9,2549.7],[50000,4076.25,2638.5],[51000,4192.95,2728.75],[52000,4311.05,2820.5],[53000,4430.55,2913.7],[54000,4551.4,3008.35],[55000,4673.6,3104.45],[56000,4797.25,3202.1],[57000,4922.25,3301.15],[58000,5048.6,3401.7],[59000,5176.35,3503.7],[60000,5305.5,3607.2],[61000,5436.0,3712.15],[62000,5567.9,3818.6],[63000,5701.2,3921.55],[64000,5834.9,4018.35],[65000,5967.65,4116.25],[66000,6101.7,4215.2],[67000,6237.05,4315.25],[68000,6373.65,4416.4],[69000,6511.55,4518.6],[70000,6650.7,4621.9],[75000,7365.75,5154.5],[80000,8056.8,5714.15],[85000,8713.35,6300.8],[90000,9387.9,6914.45],[95000,10080.45,7555.05],[100000,10791.0,8152.5],[105000,11506.95,8741.25],[110000,12230.9,9347.25],[115000,12970.85,9970.5],[120000,13726.8,10611.0],[130000,15283.05,11935.3],[140000,16878.7,13301.4],[150000,18534.3,14731.5],[160000,20204.0,16113.6],[170000,21857.75,17426.7],[180000,23557.5,18775.8],[190000,25164.95,20160.9],[200000,26789.4,21582.0],[250000,33750.0,28997.5],[300000,40500.0,37068.6],[350000,47250.0,45403.75],[400000,54000.0,53578.8],[414100,55903.5,55902.25]];
test('56 the printed Fribourg tax scale, to the centime', () => {
  // Two misprints in the instructions: single 22,000 (4'063.90) and single 44,000 (332.85).
  // Exact halves of 5 centimes are printed rounded either way, so those may differ by 0.05.
  const misprint = [22000, 44000];
  const check = (x, splitting, printed) => {
    const rate = Math.round((splitting ? Math.max(1, E.frRate(x / 2, p25.fr)) : E.frRate(x, p25.fr)) * 10000);
    near(E.frTax(x, splitting, 65, p25.fr).base, printed, `${splitting ? 'couple' : 'single'} ${x}`, x / 100 * rate % 500 === 250 ? 0.05 : 0.001);
  };
  for (const [x, single, couple] of SCALE) { if (!misprint.includes(x)) check(x, false, single); check(x, true, couple); }
  assert.ok(SCALE.length > 60);
});
const invented = () => { // an invented household
  const s = E.cleanState(E.defaultState(), 2025);
  Object.assign(s.household, { premiums: 13000, subsidies: 1000, allowanceOverride: 0, assets: 40000 });
  s.children = [{ ...s.children[0], year: 2021, month: 5, childcare: 6000 }];
  const cert = net => ({ ...certData(), year: 2025, periodFrom: '2025-01-01', periodTo: '2025-12-31', f8_gross_total: net, f9_social_contributions: 0, f10_1_pension: 0, f11_net: net });
  s.persons.forEach((p, i) => { p.periods = [{ ...E.defaultState().persons[1].periods[0], id: 'p' + (i + 1) }]; E.applyCertificate(p.periods[0], cert([60000, 45000][i]), 0, 'manual', 2025); });
  Object.assign(s.persons[1], { commute: 2400, mealDays: 200 });
  return s;
};
test('57 a complete 2025 household, line by line', () => {
  const s = invented(), r = E.computeTax(s), u = r.canton.units[0], amount = k => -u.rows.find(x => x.key === k).amount;
  near(amount('insurance'), 9760, '4.110'); near(amount('childcare'), 6000, '4.380'); near(amount('commute'), 2400, '2.110'); near(amount('meals'), 3000, '2.120');
  near(amount('prof'), 4000, '2.130'); near(amount('twoEarner'), 500, '2.510'); near(u.netIncome, 79340, '4.910'); near(amount('child'), 7100, '6.110');
  assert.equal(r.canton.taxable, 72200); near(r.canton.rate, 6.7215, 'rate', 0.00005); near(r.canton.base, 4852.90, 'base', 0.001);
  near(r.canton.cantonal, 4658.80, 'canton', 0.001); near(r.canton.communal, 3154.40, 'commune', 0.001);
  assert.equal(r.canton.wealth.deduction, 105000); assert.equal(r.canton.wealth.taxable, 0);
  assert.equal(r.federal.taxable, 61500); near(r.federal.taxBefore, 401, 'federal before'); near(r.federal.tax, 138, 'federal');
  near(r.total, 7951.20, 'total due', 0.001);
  const sheet = Object.fromEntries(E.formSheet(s, r).map(l => [l.code, l.values]));
  assert.deepEqual(sheet['1.110'], [60000, 45000]); assert.deepEqual(sheet['4.910'], [79340]); assert.deepEqual(sheet['7.910'], [72200]);
});
test('58 wealth tax', () => {
  const w = (x, family) => E.frWealth(x, family, 65, p25.fr);
  for (const [x, d] of [[125000, 105000], [125001, 85000], [300000, 5000], [300001, 0]]) assert.equal(w(x, true).deduction, d, x);
  for (const [x, d] of [[75000, 55000], [75001, 45000], [200000, 5000], [200001, 0]]) assert.equal(w(x, false).deduction, d, x);
  for (const [x, t] of [[400000, 760], [700000, 1690], [1000000, 2740], [1200000, 3480], [2000000, 5800]]) near(w(x, true).base, t, x, 0.001);
  near(w(-5000, true).base, 0, 'debts above assets');
  const s = E.defaultState(), t0 = E.computeTax(s).total; Object.assign(s.household, { assets: 450000, debts: 50000 });
  near(E.computeTax(s).total - t0, 760 + 494, 'added to the total');
});
test('59 commuting by vehicle, canteen meals', () => {
  const c = (commuteMode, commuteKm, commuteDays = 220) => E.commuteCost({ commuteMode, commuteKm, commuteDays, commute: 99 }, p25.fr);
  near(c('car', 10), 4400 * 0.7, 'car'); near(c('car', 60), 7000 + 6000 + 6400 * 0.5, 'car in three steps'); near(c('moto', 10), 1760, 'motorcycle');
  assert.equal(c('bike', 5), 700); assert.equal(c('car', 1.5), 0); assert.equal(c('cost', 0), 99);
  const s = E.defaultState(); Object.assign(s.persons[0], { commuteMode: 'car', commuteKm: 60, mealDays: 220, canteen: 'yes' });
  const r = E.computeTax(s), row = (x, k) => -x.units[0].rows.find(y => y.key === k).amount;
  assert.deepEqual([row(r.federal, 'commute'), row(r.canton, 'commute'), row(r.canton, 'meals')], [3300, 12000, 1600]);
});
test('60 part-year flat costs, medical costs, donations, training, other premiums', () => {
  const row = (r, l, k) => -r[l].units[0].rows.find(y => y.key === k).amount;
  const s = E.defaultState(); s.household.allowanceOverride = 0; s.persons[1].periods[0].to = 6; s.persons[0].periods = []; s.persons[1].periods[0].annual = 40000;
  near(row(E.computeTax(s), 'canton', 'prof'), 1000, 'half of the minimum');
  const t = E.defaultState(), net = E.computeTax(t).canton.units[0].netIncome, fedNet = E.computeTax(t).federal.units[0].netIncome;
  Object.assign(t.household, { medical: 10000, donations: 99 });
  let r = E.computeTax(t); near(row(r, 'canton', 'medical'), 10000 - net * 0.05, 'medical'); near(row(r, 'federal', 'medical'), 10000 - fedNet * 0.05, 'medical federal'); near(row(r, 'canton', 'donations'), 0, 'below 100');
  t.household.donations = 1e6; near(row(E.computeTax(t), 'canton', 'donations'), net * 0.2, '20% of net income');
  t.persons[0].training = 20000; t.household.otherPremiums = 5000; t.household.savingsInterest = 200; r = E.computeTax(t);
  assert.deepEqual([row(r, 'canton', 'training'), row(r, 'federal', 'training'), row(r, 'canton', 'otherPrem'), row(r, 'canton', 'savings')], [12000, 13000, 1500, 200]);
});
test('61 young adult in training; earlier saves load unchanged', () => {
  const s = E.defaultState(); s.children = [{ ...s.children[0], year: 2006, childcare: 0 }];
  assert.equal(-E.computeTax(s).canton.units[0].rows.find(x => x.key === 'insurance').amount, 9620 + 4210);
  const old = JSON.parse(JSON.stringify(E.defaultState()));
  for (const p of old.persons) for (const k of ['commuteMode', 'commuteKm', 'commuteDays', 'canteen', 'training']) delete p[k];
  for (const k of ['otherPremiums', 'medical', 'donations', 'savingsInterest', 'assets', 'debts']) delete old.household[k];
  assert.deepEqual(E.cleanState(old, 2026), E.defaultState());
});

// Official: Federal Tax Administration, tax multipliers, canton of Fribourg
withTables('63 communes of Fribourg', () => {
  assert.equal(E.communesOf('FR', 2026).length, 119); assert.equal(E.communesOf('FR', 2025).length, 121); // three merged into others on 1 January 2026
  for (const c of tables.communes.FR) assert.deepEqual([E.knownCoef(2025, c[1]), E.knownCoef(2026, c[1])], [c[3], c[4]], c[1]);
  assert.equal(E.knownCoef(2025, 'F\u00e9tigny-M\u00e9ni\u00e8res'), null); assert.equal(E.knownCoef(2026, 'Ulmiz'), null); assert.equal(E.knownCoef(2026, 'Lausanne'), null); assert.equal(E.knownCoef(2026, ''), null);
  const ids = E.COMMUNES.FR.map(c => c[0]); assert.equal(new Set(ids).size, ids.length);
  assert.ok(E.COMMUNES.FR.every(c => c.slice(3).every(v => v === null || (v >= 32 && v <= 100))));
});
withTables('64 names in either language and any spelling', () => {
  for (const [x, want] of [['freiburg', 'Fribourg'], ['MURTEN', 'Murten'], ['Morat', 'Murten'], ['mezieres', 'Mézières (FR)'], ['villars sur glane', 'Villars-sur-Glâne'], ['Lausanne', 'Lausanne']]) assert.equal(E.communeName('FR', x), want);
  assert.equal(E.communeName('VD', 'Fribourg'), 'Fribourg');
});
withTables('65 the commune of 31 December brings its coefficient; a typed one stays', () => {
  const s = E.defaultState(); s.residence.periods = [{ id: 'a1', from: 1, to: 5, canton: 'FR', commune: 'Bulle' }, { id: 'a2', from: 6, to: 12, canton: 'FR', commune: 'Ursy' }];
  const now = E.knownCoef(2026, 'Ursy'), then = E.knownCoef(2025, 'Ursy'); assert.ok(now > 0 && then > 0 && now !== then);
  E.syncCoef(s); assert.equal(s.residence.coef, now);
  s.year = 2025; E.syncCoef(s); assert.equal(s.residence.coef, then);
  s.edited['residence.coef'] = true; s.residence.coef = 70; E.syncCoef(s); assert.equal(s.residence.coef, 70);
  delete s.edited['residence.coef']; s.residence.periods[1].canton = 'VD'; E.syncCoef(s); assert.equal(s.residence.coef, 70);
});

// The weekly update of the reference data
const { readFeed, addMonth, writeRates, CURRENCIES } = await import('../tools/rates.mjs'), { due } = await import('../tools/due.mjs');
const feed = (month, eur, usd = 0.84, gbp = 1.11) => `<?xml version="1.0"?><monatsmittelkurs><monat>${month}</monat>` + [['eur', eur], ['usd', usd], ['gbp', gbp], ['jpy', 0.53]].map(([c, r]) => `<devise code="${c}"><land_de>x</land_de><waehrung>${c === 'jpy' ? 100 : 1} ${c.toUpperCase()}</waehrung><kurs>${r}</kurs></devise>`).join('') + '</monatsmittelkurs>';
const ratesFile = readFileSync(new URL('../src/reference/exchange-rates.json', import.meta.url), 'utf8');
test('66 new exchange rates: one month at a time, nothing guessed', () => {
  const d = () => ({ about: 'x', checked: '2026-12-23', yearly: {}, monthly: { 2026: { EUR: Array(11).fill(0.93), USD: Array(11).fill(0.84), GBP: Array(11).fill(1.11) } } });
  const a = d(); assert.match(addMonth(a, readFeed(feed('2026-12', 0.9305))), /2026-12: EUR 0.9305/); assert.equal(a.monthly[2026].EUR.length, 12);
  assert.equal(addMonth(a, readFeed(feed('2026-12', 0.9305))), '', 'the same month again changes nothing');
  assert.match(addMonth(a, readFeed(feed('2027-01', 0.94))), /2027-01/, 'a new year starts'); assert.deepEqual(a.monthly[2027].EUR, [0.94]);
  assert.throws(() => addMonth(a, readFeed(feed('2027-01', 0.95))), /Check by hand/, 'an altered month');
  assert.throws(() => addMonth(d(), readFeed(feed('2027-01', 0.93))), /not complete/); assert.throws(() => addMonth(a, readFeed(feed('2027-03', 0.93))), /missing/);
  assert.throws(() => addMonth(d(), readFeed(feed('2026-12', 9.305))), /jumped/); assert.throws(() => readFeed('<html>moved</html>'), /no month/);
  assert.throws(() => readFeed(feed('2026-12', 'n/a')), /no usable rate/);
});
test('67 the rate file: complete, and written back unchanged', () => {
  const d = JSON.parse(ratesFile);
  assert.equal(writeRates(d), ratesFile);
  for (const [y, m] of Object.entries(d.monthly)) for (const c of CURRENCIES) { assert.equal(m[c].length, m.EUR.length, y); assert.ok(m[c].every(x => x > 0.5 && x < 2)); }
});
test('68 yearly reminders: only what is out and not loaded', () => {
  const items = [{ id: 'a', out: '10-01', forYear: 1, loaded: 2026 }, { id: 'b', out: '02-15', forYear: 0, loaded: 2026 }, { id: 'c', out: '01-15', forYear: -1, loaded: 2025 }], ids = day => due(items, day).map(x => x.id + x.want).join(' ');
  assert.equal(ids('2026-09-30'), ''); assert.equal(ids('2026-10-01'), 'a2027'); assert.equal(ids('2027-01-20'), 'a2027 c2026'); assert.equal(ids('2027-02-15'), 'a2027 b2027 c2026');
});

// Other cantons
const living = (canton, commune, change = () => {}) => { const s = E.defaultState(); Object.assign(s.residence.periods[0], { canton, commune }); change(s); E.syncCoef(s); return s; };
withTables('69 every ready canton, both years, every kind of household: amounts add up', () => {
  for (const c of Object.keys(E.CANTON_NAMES)) for (const year of [2025, 2026]) for (const kind of ['couple', 'single', 'solo']) for (const pay of [0, 20000, 60000, 400000]) {
    const s = living(c, E.communesOf(c, year)[0]?.[1] || 'Somewhere', x => { x.year = year; x.household.assets = 900000; if (kind !== 'couple') x.household.civil = 'single'; if (kind === 'solo') x.household.soloParent = 'yes'; if (kind === 'single') x.children = []; x.persons.forEach(p => p.periods.forEach(q => { q.annual = pay; })); });
    const r = E.computeTax(s), k = r.canton; assert.equal(k.available, E.isReady(c), c); if (k.available) finite(r);
    if (!k.available) { assert.equal(r.total, r.federal.tax); assert.ok(r.flags.some(f => f.id === 'canton-missing')); continue; }
    near(r.total, r.federal.tax + k.cantonal + k.communal + k.wealth.cantonal + k.wealth.communal + k.head.cantonal + k.head.communal, `${c} ${year} ${kind} ${pay}`);
    assert.ok(k.cantonal >= 0 && k.communal >= 0 && k.wealth.cantonal >= 0, c);
    k.units.forEach((u, i) => assert.deepEqual(u.rows.map(x => x.key), r.federal.units[i].rows.map(x => x.key), c));
    assert.equal(r.flags.some(f => f.id === 'canton-estimate'), c !== 'FR');
  }
});
withTables('70 published examples of the cantons', () => {
  // Valais: 100,089 at an index of 173% is taxed at 8.6763% before 2026 changed the table; Basel-Landschaft, Aargau and Jura from their own tables
  near(E.stretch(173), 1.1 ** 7 * 1.03, 'steps of 10%, then the rest');
  const w = (c, net, o = {}) => E.cantonWealthTax(E.PARAMS[2026].cantons[c], net, { married: false, family: false, kids: 0, coef: 100, income: 1e5, ...o });
  near(w('BL', 250000 + 90000).base, 455, 'BL'); near(w('AG', 200000 + 130000).base, 167.90, 'AG'); near(w('AG', 1000000 + 130000).base, 1375.30, 'AG'); near(w('AR', 900000, { married: true, family: true }).base, 125 + 500000 * .00055, 'AR');
  near(w('JU', 200000 + 28500).cantonal, 347.70, 'JU'); near(w('JU', 1000000 + 28500).cantonal, 2439.30, 'JU'); near(w('BS', 500000 + 75000).base, 2750, 'BS'); near(w('BS', 1000000 + 150000, { married: true, family: true }).base, 5700, 'BS');
});
withTables('71 communes bring their rate; Valais also its index; a typed one stays', () => {
  let s = living('VS', 'Sion'); assert.deepEqual([s.residence.coef, s.residence.index], [110, 176]);
  s = living('VS', 'Not in the list'); s.residence.coef = 110; assert.ok(E.computeTax(s).flags.some(f => f.id === 'index')); const high = E.computeTax(s).canton.communal;
  s.edited['residence.index'] = true; s.residence.index = 150; E.syncCoef(s); const r = E.computeTax(s); assert.ok(r.canton.communal > high && !r.flags.some(f => f.id === 'index'));
  s = living('BS', 'Riehen', x => { x.household.assets = 1e6; }); assert.equal(s.residence.coef, 40); assert.equal(E.computeTax(s).canton.wealth.coef, 46);
  assert.equal(E.cleanState(living('OW', 'Lungern')).residence.coef, 525);
});
test('72 one flat amount for all work costs, or the actual ones if higher', () => {
  const k = { allIn: [0, 4200] }, j = { allIn: [20, 4100], rest: 2000 };
  assert.deepEqual(E.allInCosts({ commute: 700, meals: 3200 }, 80000, 1, k), { commute: 0, meals: 0, other: 4200 });
  assert.deepEqual(E.allInCosts({ commute: 3200, meals: 3200 }, 80000, 1, k), { commute: 3200, meals: 3200, other: 0 });
  assert.deepEqual(E.allInCosts({ commute: 700, meals: 3200 }, 80000, 1, j), { commute: 700, meals: 3200, other: 2000 });
  assert.deepEqual(E.allInCosts({ commute: 0, meals: 0 }, 10000, 1, j), { commute: 0, meals: 0, other: 2000 });
});
test('73 relief for low incomes in Fribourg', () => {
  const low = pay => { const s = E.defaultState(); s.household.civil = 'single'; s.children = []; s.persons[0].periods.forEach(p => { p.annual = pay; }); const u = E.computeTax(s).canton.units[0]; return [u.netIncome, -u.rows.find(x => x.key === 'married').amount]; };
  const [n1, a1] = low(40000); assert.equal(a1, 4100 - 200 * Math.max(0, Math.ceil((n1 - 20300) / 1000))); assert.ok(a1 > 0 && a1 < 4100, `${n1} ${a1}`); assert.ok(low(80000)[1] === 0);
});

// The local server and its copy of the federal tables, with invented tables in the federal format
const table = (canton, target, type, kind, group, rows) => ({ Location: { Canton: canton }, Target: target, TaxType: type, TableType: kind, Group: group, Table: rows.map(([Amount, Percent, Taxes = 0, Formula = '']) => ({ Amount, Percent, Taxes, Formula })) });
const madeUp = () => {
  const place = (Canton, BfsID, BfsName, a, b) => ({ Location: { Canton, BfsID, BfsName }, IncomeRateCanton: 100, IncomeRateCity: a, FortuneRateCity: b });
  const scales = CANTONS.flatMap(c => [table(c, 'KANTON', 'EINKOMMENSSTEUER', 'ZUERICH', 'ALLE', [[10000, 0], [9999999999, 5]]), table(c, 'KANTON', 'VERMOEGENSSTEUER', 'FLATTAX', 'ALLE', [[0, .1]])]);
  const deductions = CANTONS.map(c => ({ Location: { Canton: c }, Target: 'KANTON', Table: [['HauptErw_EK', 0, 3, 2000, 4000], ['ZweitVerdiener_EK', 0, 0, 0, 500], ['ImmoUnterhalt_EK', 0, 20, 0, 0]].map(([ID, Amount, Percent, Minimum, Maximum]) => ({ Name: { ID }, Amount, Percent, Minimum, Maximum })) }));
  const rates = [...CANTONS.map((c, i) => place(c, i + 1, 'Main ' + c, 90, 90)), place('VS', 6002, 'Alpha', 110.00000000000001, 110), place('BS', 2703, 'Beta', 40, 46), ...Array.from({ length: 1600 }, (_, i) => place('ZH', 100 + i, 'Z' + i, 100, 100))];
  return Object.fromEntries([2025, 2026].map(y => [y, { scales, rates, deductions }]));
};
test('74 federal tables become the tables of the page', () => {
  const index = 'export const vsCommunalIndexation: Record<number, number[]> = {\n  6002: [150, 153, 153, 156, 160],\n};\nexport const older = {\n  6002: [120, 120, 120, 120, 120],\n};', d = convert(madeUp(), index, '2026-12-23', { 6002: 'Alfa' });
  assert.deepEqual(d.communes.VS.find(c => c[0] === 6002), [6002, 'Alpha', 'Alfa', 110, 110]); assert.deepEqual(d.communeIndex.VS, { Alpha: [156, 160] }); assert.deepEqual(d.communeWealth, { BS: { Beta: [46, 46] } });
  assert.deepEqual(d.years[2026].ZH.income, { all: [[10000, 0], [null, 5]] }); assert.deepEqual(Object.keys(d.years[2026].ZH.ded), ['HauptErw_EK', 'ZweitVerdiener_EK']); assert.equal(d.years[2025].VS.wealth.all, .1);
  assert.deepEqual(convert(madeUp(), null, '2026-12-23').communeIndex, {});
  assert.deepEqual(formula(100, '0.49 * $wert$ / 100'), [100, .0049, 0, 0]); assert.deepEqual(formula(5, '-0.8* $wert$ + 0.09* $wert$ * (log $wert$ - 1) + (-20.5)'), [5, -.8, .09, -20.5]); assert.deepEqual(formula(9, '100+ 0.5 * ($wert$ - 40)'), [9, .5, 0, 80]);
});
test('75 incomplete or changed federal tables are refused', () => {
  const broken = change => () => { const raw = madeUp(); change(raw[2026]); convert(raw, null, 'x'); };
  assert.throws(broken(x => { x.rates = x.rates.slice(0, 50); }), /incomplete/); assert.throws(broken(x => { x.scales = x.scales.filter(t => t.Location.Canton !== 'LU'); }), /LU/);
  assert.throws(broken(x => { x.deductions = x.deductions.filter(t => t.Location.Canton !== 'JU'); }), /JU/); assert.throws(broken(x => { x.scales[0] = { ...x.scales[0], TableType: 'NEW' }; }), /unknown/); assert.throws(() => formula(1, 'sqrt($wert$)'), /new form/);
});
test('76 the server answers this computer and the home network only', () => {
  for (const a of ['127.0.0.1', '::1', '::ffff:127.0.0.1', '192.168.1.20', '10.0.0.4', '172.20.3.1', 'fe80::1', 'fd12:3456::1']) assert.ok(isLocal(a), a);
  for (const a of ['8.8.8.8', '172.32.0.1', '192.169.1.1', '2001:db8::1', '', undefined, '100.10.0.1']) assert.ok(!isLocal(a), String(a));
  const page = withData('<script>x</script>', { a: '</script>$&' }); assert.equal(page.match(/<script>/g).length, 2); assert.ok(page.includes('\\u003c/script>$&')); assert.equal(withData('<script>x</script>', null), '<script>x</script>');
});
{ // the whole reading, with stand-ins for the two websites
  const raw = madeUp(), key = { TaxScales: 'scales', SimpleRates: 'rates', Deductions: 'deductions' }, asked = [], said = [];
  const d = await pull({}, x => said.push(x), async (t, y) => { asked.push(t + y); return raw[y][key[t]]; }, async () => { throw new Error('offline'); });
  test('77 six requests, and a missing Valais list does not stop it', () => { assert.equal(asked.length, 6); assert.equal(d.communes.VS.length, 2); assert.ok(said.some(x => /offline/.test(x))); assert.match(d.checked, /^\d{4}-\d\d-\d\d$/); });
}

// Copying from the year before
const twoYears = () => {
  const st = { v: 2, year: 2025, years: { 2025: E.defaultState() } }, a = st.years[2025]; a.year = 2025; a.children = a.children.slice(0, 1);
  Object.assign(a.household, { premiums: 11000, subsidies: 900, assets: 5000 }); a.edited['household.premiums'] = true; Object.assign(a.persons[1], { commute: 1234, mealDays: 77 }); a.persons[0].birthYear = 1980; a.edited['personA.birthYear'] = true; a.children[0].childcare = 4321;
  st.years[2026] = E.defaultState(); return [a, st.years[2026], st];
};
test('78 copy from last year: only the chosen parts, and what is an example stays one', () => {
  const [a, b] = twoYears(), jobs = JSON.stringify(b.persons.map(p => p.periods)), before = JSON.stringify(a);
  E.copyParts(a, b, ['premiums', 'care', 'travel', 'people']);
  assert.deepEqual([b.household.premiums, b.household.subsidies, b.household.assets], [11000, 900, 0]); assert.equal(b.children[0].childcare, 4321); assert.equal(b.children[1].childcare, 0, 'the baby stays'); assert.equal(b.children.length, 2);
  assert.deepEqual([b.persons[1].commute, b.persons[1].mealDays, b.persons[0].birthYear], [1234, 77, 1980]);
  assert.ok(b.edited['household.premiums'] && b.edited['personA.birthYear']); assert.ok(!b.edited['c1.childcare'], 'an example stays an example');
  assert.equal(JSON.stringify(b.persons.map(p => p.periods)), jobs); assert.equal(JSON.stringify(a), before, 'last year is not touched'); finite(E.computeTax(b));
  for (const k of ['premiums', 'care', 'travel', 'people', 'medical']) assert.ok(E.copySame(a, b, k), k); assert.ok(!E.copySame(a, b, 'wealth'));
});
test('79 copied jobs: the one of December, for the whole year', () => {
  const [a, b] = twoYears(); assert.ok(!E.copySame(a, b, 'jobs')); a.persons[0].periods[1].bonus = 5000; E.copyParts(a, b, ['jobs']);
  assert.deepEqual(b.persons.map(p => p.periods.map(x => [x.label, x.from, x.to, x.annual, x.bonus])), [[['New job', 1, 12, 108000, 0]], [['', 1, 12, 84000, 0]]]);
  assert.ok(E.copySame(a, b, 'jobs')); const ids = b.persons.flatMap(p => p.periods.map(x => x.id)); assert.equal(new Set(ids).size, 2); assert.deepEqual(E.cleanState(JSON.parse(JSON.stringify(b)), 2026), b, 'survives saving');
  const [c, d] = twoYears(); E.applyCertificate(c.persons[1].periods[0], certData({ year: 2025, periodFrom: '2025-01-01', periodTo: '2025-12-31', f8_gross_total: 60000 }), 0, 'manual', 2025); E.copyParts(c, d, ['jobs']);
  const x = d.persons[1].periods[0]; assert.equal(x.certificate, null); assert.equal(x.annual, 60000); assert.ok(d.edited[x.id + '.annual']);
});
test('80 copied address: the one of December, with its rate', () => {
  const [a, b] = twoYears(); a.residence.periods = [{ id: 'a1', from: 1, to: 5, canton: 'VD', commune: 'Lausanne' }, { id: 'a2', from: 6, to: 12, canton: 'FR', commune: 'Bulle' }]; a.residence.coef = 77; a.edited['residence.coef'] = true;
  assert.ok(!E.copySame(a, b, 'address')); E.copyParts(a, b, ['address']);
  assert.deepEqual(b.residence.periods.map(x => [x.from, x.to, x.canton, x.commune]), [[1, 12, 'FR', 'Bulle']]); assert.equal(b.residence.coef, 77); assert.ok(E.copySame(a, b, 'address'));
});

// A certificate in another currency
const euro = (over = {}) => ({ isSalaryCertificate: true, year: 2026, periodFrom: '2026-01-01', periodTo: '2026-10-31', employerName: 'Example Inc.', f8_gross_total: '60,000', f9_social_contributions: 3840, f10_1_pension: 2400, f11_net: 53760, f15_remarks: 'Tous les montants sont en euros. (All amounts are in euros.)', ...over });
const readCert = over => E.parseCertificateAnswer(JSON.stringify(euro(over))).data;
test('81 the currency of a certificate is recognised', () => {
  assert.equal(readCert({ currency: 'EUR' }).currency, 'EUR'); assert.equal(readCert({ currency: ' eur ' }).currency, 'EUR'); assert.equal(readCert().currency, 'EUR', 'from the remark'); assert.equal(readCert({ currency: 'nonsense' }).currency, 'EUR');
  assert.equal(readCert({ f15_remarks: null }).currency, 'CHF'); assert.equal(readCert({ f15_remarks: 'Works in Neuro research, European office' }).currency, 'CHF'); assert.equal(readCert({ f15_remarks: 'All values in US dollars' }).currency, 'USD'); assert.equal(readCert({ currency: 'SEK' }).currency, 'SEK');
  assert.match(E.certificateChecks(readCert({ currency: 'CHF' }), 2026)[0], /mention EUR/); assert.deepEqual(E.certificateChecks(readCert({ currency: 'EUR' }), 2026), []);
});
test('82 a certificate in euros is converted once, at the rate of its months', () => {
  const s = E.defaultState(), x = s.persons[0].periods[0], before = JSON.stringify(s); s.persons[0].periods.length = 1; const alone = JSON.stringify(s);
  E.applyCertificate(x, readCert(), 0, 'upload', 2026); const rate = E.autoRate({ currency: 'EUR', from: 1, to: 10 }, E.PARAMS[2026]);
  assert.ok(rate > .5 && rate < 1.5); assert.deepEqual([x.from, x.to, x.currency, x.rateSource, x.rate], [1, 10, 'EUR', 'auto', rate]);
  let p = E.computeTax(s).persons[0].periods[0]; near(p.gross, 60000 * rate, 'gross'); near(p.deductible, 3840 * rate, 'field 9'); near(p.pension, 2400 * rate, 'field 10.1'); near(p.net, 53760 * rate, 'net');
  assert.ok(E.computeTax(s).flags.some(f => f.id.startsWith('fxauto-')), 'the rate is to be confirmed'); assert.deepEqual(E.cleanState(JSON.parse(JSON.stringify(s)), 2026), s, 'survives saving');
  Object.assign(x, { rate: .9, rateSource: 'user' }); near(E.computeTax(s).persons[0].periods[0].gross, 54000, 'own rate');
  const e = E.asEstimate(x); assert.deepEqual([e.currency, e.annual, e.pension], ['EUR', 72000, 216]);
  x.rate = null; assert.equal(E.computeTax(s).persons[0].periods[0].gross, 0); assert.ok(E.computeTax(s).flags.some(f => f.id.startsWith('fx-missing-')));
  E.removeCertificate(x); assert.equal(JSON.stringify(s), alone, 'as before'); assert.ok(before.length > alone.length);
  E.applyCertificate(x, readCert({ currency: 'SEK' }), 0, 'manual', 2026); assert.deepEqual([x.currency, x.currencyCode, x.rate], ['OTHER', 'SEK', null]);
});
test('83 a certificate in francs is never converted, also on a job in euros', () => {
  const s = E.defaultState(), x = s.persons[0].periods[0]; Object.assign(x, { currency: 'EUR', rate: .9, rateSource: 'user' }); E.applyCertificate(x, readCert({ f15_remarks: null }), 0, 'manual', 2026);
  near(E.computeTax(s).persons[0].periods[0].gross, 60000, 'francs'); delete x.certificate.foreign; near(E.computeTax(E.cleanState(s, 2026)).persons[0].periods[0].gross, 60000, 'older saves'); assert.ok(!E.computeTax(s).flags.some(f => /^fx/.test(f.id)));
});

console.log(`\n${passed} passed, ${failed} failed${skipped ? `, ${skipped} left out (they need the federal tables: run node server.mjs once)` : ''}`);
process.exit(failed ? 1 : 0);
