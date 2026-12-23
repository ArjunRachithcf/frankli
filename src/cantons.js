/* ---------- Cantons other than Fribourg ---------- */
// The tariffs, rates and deductions are not part of this code. The local server reads them from the federal tax calculator
// (server/estv.mjs) and hands them to the page. Without them only Fribourg is worked out.
// Checked against the federal tax calculator for the 18 cantonal capitals, 2025 and 2026.

const CANTON_NAMES = { AG: 'Aargau', AR: 'Appenzell Ausserrhoden', AI: 'Appenzell Innerrhoden', BL: 'Basel-Landschaft', BS: 'Basel-Stadt', BE: 'Bern', FR: 'Fribourg', GE: 'Geneva', GL: 'Glarus', GR: 'Graubünden', JU: 'Jura', LU: 'Lucerne', NE: 'Neuchâtel', NW: 'Nidwalden', OW: 'Obwalden', SH: 'Schaffhausen', SZ: 'Schwyz', SO: 'Solothurn', SG: 'St. Gallen', TG: 'Thurgau', TI: 'Ticino', UR: 'Uri', VS: 'Valais', VD: 'Vaud', ZG: 'Zug', ZH: 'Zurich' };

// Family allowances 2026 per month: [base, from the 3rd child, birth, from this age, amount from that age]
const ALLOWANCES_2026 = { LU: [215, 215, 1075, 12, 260], UR: [240, 240, 1200], SZ: [230, 230, 1000], OW: [220, 220, 0], NW: [258, 258, 0], GL: [215, 215, 0], ZG: [330, 330, 0], SO: [215, 215, 0], BS: [275, 275, 0], BL: [215, 215, 0], SH: [230, 230, 0], AR: [230, 230, 0], AI: [245, 245, 0], SG: [245, 245, 0], GR: [240, 240, 0], AG: [225, 225, 0], TG: [215, 215, 0], TI: [215, 215, 0], VS: [327, 435, 2142], NE: [240, 270, 1200], GE: [311, 411, 2073], JU: [275, 275, 1500] };

// Two amounts for 2025 and 2026; a plain value holds for both years
const Y = (a, b) => ({ y25: a, y26: b });
const ofYear = (x, y) => (x && typeof x === 'object' ? ('y25' in x ? (y === 2025 ? x.y25 : x.y26) : Array.isArray(x) ? x.map(e => ofYear(e, y)) : Object.fromEntries(Object.entries(x).map(([k, e]) => [k, ofYear(e, y)]))) : x);
// What the federal tables do not hold: kilometre rates [up to km, CHF per km], limits from the cantonal guides,
// and how each canton counts. Every other amount is read from the local copy of the federal tables, see cantonRules.
const CANTON_RULES = {
  ZH: { km: [[Infinity, Y(.70, .75)]], train: Y(12400, 12600), med: 5, head: [24, 'adult', 'commune'] },
  BE: { km: [[Infinity, Y(.70, .75)]], train: 12500, med: 5, low: { limM: 22300, limS: 16700, cutM: 300, cutS: 150 }, wealthFrom: 100000 },
  LU: { km: [[Infinity, Y(.70, .75)]], train: 13000, med: 5, capM: 22.4, capS: 22.8, head: [50, 'household', 'canton'] },
  UR: { km: [[10000, Y(.70, .75)], [Infinity, .40]], train: 13000, med: 5, twoAfterPersonal: true, head: [70, 'household', 'canton'], exact: true },
  SZ: { km: [[Infinity, Y(.70, .75)]], train: Y(12000, 16000), med: 3, parentExtra: true, low: { pct: 30 }, split: 1.9, splitMarried: true },
  OW: { km: [[10000, Y(.70, .75)], [Infinity, .40]], train: 12000, med: 5, low: { pct: 10, m: 75000, s: 50000, kids: 100000 } },
  GL: { km: [[10000, Y(.70, .75)], [20000, .60], [Infinity, .50]], train: 13000, med: 2, split: 1.7 },
  ZG: { km: [[Infinity, .70]], train: 12000, med: 5, ownAge: 15, ownOlder: true, ownLess: true, rentPct: 30 },
  SO: { km: [[Infinity, Y(.70, .75)]], train: Y(12000, 12400), med: 5, split: 1.9, exact: true, head: [30, 'adult', 'canton'] },
  BS: { km: [[Infinity, Y(.70, .75)]], bike: 824, allIn: true, train: 19100, med: 5, lowWealth: [[100000, 75], [200000, 50], [400000, 25]], lowWealthIncome: { m: 20000, s: 14000 } },
  BL: { km: [[Infinity, Y(.70, .75)]], train: 12000, med: 0, donMin: 0, donPct: 100, split: 2, exact: true },
  AR: { km: [[Infinity, Y(.70, .75)]], train: 12000, med: 5, ageIds: [[5, 'SozKinderAlterUnter5'], [16, 'SozKinderAlterZwischen5und15'], [99, 'SozKinderAlterUeber15']] },
  AI: { km: [[7500, Y(.70, .75)], [12500, .65], [17500, .56], [22500, .50], [27500, .45], [32500, .41], [Infinity, .38]], train: 12000, med: 5, split: 2 },
  SG: { km: [[Infinity, Y(.70, .75)]], train: 13000, med: 2, ageIds: [[7, 'SozKinderAlterUnter7'], [99, 'SozKinderAlterUeber6']], split: 2 },
  GR: { km: [[15000, .70], [Infinity, .40]], train: 13000, med: 5, ageIds: [[7, 'SozKinderAlterUnter7'], [99, 'SozKinderAlterUeber6']], split: 1.9, exact: true },
  AG: { km: [[Infinity, .70]], train: 18000, med: 5, ageIds: [[14, 'SozKinderAlterUnter14'], [18, 'SozKinderAlterZwischen14und17'], [99, 'SozvolljKinder']], steps: [[0, 12000], [15000, 7500], [20000, 3000], [25000, 2000], [30000, 1000], [35000, 0]], stepsAfterChildren: true, split: 2 },
  VS: { km: [[15000, .75], [20000, .65], [25000, .60], [30000, .55], [35000, .45], [Infinity, .40]], train: 12550, med: 2, ageIds: [[7, 'SozKinderAlterUnter7'], [17, 'SozKinderAlterZwischen7und16'], [99, 'SozKinderAltervon17Jahren']], ownLess: true,
    steps: [[0, 21250], [21251, 19125], [22831, 17000], [24411, 14875], [25991, 12750], [27571, 10625], [29151, 8500], [30731, 6375], [32311, 4250], [33891, 2125], [35471, 0]], stepsSingle: true, credit: 300, rebate: [35, 680, 4900], indexCanton: 173, min: 10 },
  JU: { km: [[8000, Y(.70, .75)], [15000, .65], [Infinity, .60]], allIn: true, rest: 2000, train: 12000, med: 5, donPct: 10, allFromThree: true }
};
const isReady = canton => canton === 'FR' || (canton in CANTON_RULES && !!CANTON_DATA.years[2026]?.[canton]);

// The rules of one canton and year with the amounts of the federal tables. ded: { name: [amount, %, minimum, maximum] }
function cantonRules(code, year, ded) {
  const k = ofYear(CANTON_RULES[code], year), has = id => Object.hasOwn(ded, id), at = i => (...ids) => { const id = ids.find(has); return id ? ded[id][i] : 0; };
  const amount = at(0), max = at(3), [fix, pct, lo, hi] = ded.HauptErw_EK, [, twoPct, twoMin, twoMax] = ded.ZweitVerdiener_EK;
  const out = { ...k, care: max('FremdBetr_EK') };
  if (has('Fahrkosten_EK')) out.commute = max('Fahrkosten_EK');
  if (k.allIn) Object.assign(out, { allIn: [pct, hi], prof: [0, 0, 0, 0] }); else out.prof = [fix, pct, pct ? lo : hi, hi];
  out.ins = { m: [max('KKSparzVerhMitBVGS3a_EK', 'KKSparzVerhBeideMitBVGS3a_EK'), max('KKSparVerhOhneBVGS3a_EK', 'KKSparzVerhBeideOhneBVGS3a_EK')], s: [max('KKSparLedigMitBVGS3a_EK'), max('KKSparLedigOhneBVGS3a_EK')], k: max('KKSparProKind_EK', 'KKSparProKindMitBVGS3a_EK', 'KKSparProminderjKind_EK') };
  if (has('KKSparProKindOhneBVGS3a_EK')) out.ins.kNo = max('KKSparProKindOhneBVGS3a_EK');
  if (has('KKSparzVerhEineOhneBVGS3a_EK')) out.ins.mixed = max('KKSparzVerhEineOhneBVGS3a_EK');
  if (twoPct && twoMin) out.twoRange = [twoPct, twoMin, twoMax]; else { out.two = twoMax; if (twoPct) out.twoPct = twoPct; }
  if (k.ageIds) out.ages = k.ageIds.map(([under, id]) => [under, amount(id + '_EK')]);
  else out.child = amount('SozKind_EK', 'SozminderjKinder_EK', 'SozKinderAnzahl1Oder2_EK', 'SozKinderAlterUnter15_EK');
  if (!k.ageIds && has('SozvolljKinder_EK')) out.childAdult = amount('SozvolljKinder_EK');
  if (has('SozKinderAnzahlUeber2_EK')) out[k.allFromThree ? 'childFromThree' : 'childThird'] = amount('SozKinderAnzahlUeber2_EK');
  if (has('SozZusKinderabzugAbAnzahl3_EK')) out.childMore = [3, amount('SozZusKinderabzugAbAnzahl3_EK')];
  if (has('EigenBetr_EK')) out.own = amount('EigenBetr_EK');
  if (has('MaxAbzMiete_EK')) out.rent = [k.rentPct, max('MaxAbzMiete_EK')];
  if (has('StErm\u00e4ssigungProKind_EK')) out.credit = amount('StErm\u00e4ssigungProKind_EK');
  const single = amount('SozLedig_EK');
  if (code === 'BE') Object.assign(out, { person: single, household: amount('SozAlleinEigenemHaushalt_EK'), soloChild: amount('SozKindAlleinerzieher_EK'), low: { ...k.low, m: amount('SozBeschEKverheiratet_EK'), s: amount('SozBeschEKledig_EK'), k: amount('SozBeschEKKind_EK') } });
  else if (single) out.personal = { m: amount('SozVerheiratet_EK'), p: amount('SozAlleinerzieher_EK') + (k.parentExtra ? single : 0), s: single };
  if (k.twoAfterPersonal) out.twoAfter = single;
  if (code === 'LU') out.low = { pct: ded.SozBeschEK_EK[1], m: amount('EntlVerheirateteSchwellwert_EK'), s: amount('EntlAlleinstehendeSchwellwert_EK') };
  if (code === 'SZ') out.low = { ...k.low, m: amount('EntlVerheirateteSchwellwert_EK'), s: amount('EntlAlleinstehendeSchwellwert_EK'), k: amount('EntlKindSchwellwert_EK') };
  if (code === 'OW') Object.assign(out, { everyone: amount('SozZusAbzug_EK'), family: ded.SozVerheiratet_EK.slice(1) });
  if (has('SozVerheiratet_VM')) out.wealthDed = { m: amount('SozVerheiratet_VM'), s: amount('SozLedigMitOhneKinder_VM', 'SozLedigOhneKinder_VM'), k: amount('SozKind_VM'), ...(has('SozAlleinerzieher_VM') ? { p: amount('SozAlleinerzieher_VM') } : {}) };
  return out;
}

const SRC_ESTV = `Federal Tax Administration (ESTV), data of the federal tax calculator, read on ${CANTON_DATA.checked || 'an unknown day'}`, SRC_GUIDE = 'Cantonal tax guides and ESTV information sheets, 2025 and 2026';
// Adds the 18 cantons and the family allowances of all cantons to one tax year
function addCantons(params, year) {
  for (const [c, [base, third, birth, olderFrom, older]] of Object.entries(ALLOWANCES_2026))
    params.allowances[c] = P(CANTON_NAMES[c], { base, third, birth, ...(older ? { olderFrom, older } : {}) }, 'allowance', year === 2026 ? 'BSV table of family allowances 2026' : 'Copied from 2026', year === 2026 ? 'provisional' : 'confirm');
  params.cantons = {};
  for (const c of Object.keys(CANTON_RULES)) {
    const d = CANTON_DATA.years[year]?.[c];
    if (!d) continue; // no local copy of the federal tables
    const k = cantonRules(c, year, d.ded);
    const ok = (label, v, unit) => P(label, v, unit, SRC_ESTV, 'checked'), read = (label, v, unit) => P(label, v, unit, SRC_GUIDE, 'provisional');
    const [fix, pct, lo, hi] = k.prof, ages = k.ages || [[99, k.child]], w = k.wealthDed || { m: 0, s: 0, k: 0 };
    params.cantons[c] = {
      code: c, k, d, taxUnit: 'joint',
      cantonalPct: ok('Cantonal tax, share of base tax', d.canton, 'pct'),
      communes: ok('Communal rates', c, 'communes'),
      commuteMax: ok('Commuting, maximum per person', k.commute ?? Infinity, 'chf'),
      commuteCar: read('Commuting by car, CHF per km', k.km.map(([to, rate], i) => [i ? k.km[i - 1][0] : 0, to, rate]), 'km'),
      commuteMoto: read('Commuting by motorcycle, CHF per km', 0.40, 'rate'), commuteBike: read('Commuting by bicycle or moped, per year', k.bike || 700, 'chf'),
      commuteMinKm: P('Commuting counts from this distance, one way in km', 1.5, 'rate', 'As in Fribourg', 'confirm'),
      mealDay: ok('Meals away from home, per day', 15, 'chf'), mealMax: ok('Meals, maximum per person', 3200, 'chf'),
      mealDayReduced: ok('Meals with a canteen or employer contribution, per day', 7.5, 'chf'), mealMaxReduced: ok('Meals with a canteen, maximum per person', 1600, 'chf'),
      ...(k.allIn ? { allInPct: ok('Flat amount instead of all work costs, share of net salary', k.allIn[0], 'pct'), allInMax: ok('Flat amount instead of all work costs, at most', k.allIn[1], 'chf') }
        : { profPct: ok('Other professional costs, share of net salary', pct, 'pct'), ...(fix ? { profFix: ok('Other professional costs, added to that share', fix, 'chf') } : {}), profMin: ok('Other professional costs, minimum', lo, 'chf'), profMax: ok('Other professional costs, maximum', hi, 'chf') }),
      insMarried: ok('Insurance premiums and interest, maximum for couples', k.ins.m[0], 'chf'), insSingle: ok('Insurance premiums and interest, maximum for others', k.ins.s[0], 'chf'), insChild: ok('Insurance premiums, added per child', k.ins.k, 'chf'),
      twoEarner: ok('Two-earner deduction, maximum', k.twoRange ? k.twoRange[2] : k.two, 'chf'),
      childcareMax: ok('Childcare, maximum per child', k.care, 'chf'), childcareAge: read('Childcare, child under age', 14, 'years'),
      trainingMax: read('Training and further education, maximum per person', k.train, 'chf'), medicalPct: read('Medical costs: only the part above this share of net income', k.med, 'pct'),
      donationMin: read('Donations, minimum per year', k.donMin ?? 100, 'chf'), donationPct: read('Donations, maximum share of net income', k.donPct ?? 20, 'pct'),
      ...(k.credit ? { childCredit: ok('Credit per child, taken off the tax', k.credit, 'chf') } : {}),
      ...(k.ages || k.child ? { child: ok(ages.length > 1 ? 'Child deduction, by age' : 'Child deduction', ages.map(x => x[1]), 'amounts') } : {}),
      ...(k.personal ? { personal: ok('Personal deduction: couples, single parents, others', [k.personal.m, k.personal.p, k.personal.s], 'amounts') } : k.person ? { personal: ok('Personal deduction per adult', [k.person], 'amounts') } : {}),
      ...(k.rent ? { rentPct: ok('Rent deduction, share of the rent', k.rent[0], 'pct'), rentMax: ok('Rent deduction, maximum', k.rent[1], 'chf') } : {}),
      ...(d.income ? { tariff: ok('Income tax rates', Object.values(d.income)[0], 'table') } : { tariff: ok('Income tax rate', d.flat, 'pct') }),
      wealthDed: ok('Wealth deduction: couples, others, per child', [w.m, w.s, w.k], 'amounts'),
      wealthTariff: d.wealth.kind === 'flat' ? ok('Wealth tax rate', d.wealth.all, 'pct') : ok('Wealth tax rates', d.wealth.all || d.wealth.married, 'table'),
      ...(k.head ? { head: read(k.head[1] === 'adult' ? 'Personal tax per adult' : 'Personal tax per household', k.head[0], 'chf') } : {})
    };
  }
}

// Base tax for an income or a wealth from one table of the reference file
function tableTax(kind, rows, x) {
  if (kind === 'widths') { let t = 0; for (const [w, pct] of rows) { const a = w === null ? x : Math.min(x, w); t += a * pct / 100; x -= a; if (x <= 0) break; } return t; }
  let row = null;
  for (const r of rows) if (x >= r[0]) row = r;
  if (!row) return 0;
  return kind === 'log' ? row[1] * x + (row[2] ? row[2] * x * (Math.log(x) - 1) : 0) + row[3] : row[1] + (x - row[0]) * row[2] / 100;
}
const stepAt = (steps, x) => steps.reduce((v, [from, amount]) => (x >= from ? amount : v), 0);
// Valais stretches its table by the index, in steps of 10% and then the rest: 173% is 1.1 seven times, then 1.03
const stretch = index => { let f = 1, left = index - 100; while (left >= 10) { f *= 1.1; left -= 10; } return f * (1 + left / 100); };
const averageRate = (rows, x) => { let i = 0; rows.forEach((r, n) => { if (x >= r[0]) i = n; }); const a = rows[i], b = rows[i + 1]; return b ? a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) : a[1]; };

// Work costs where one flat amount can stand for everything (Basel-Stadt, Jura): the better of the two ways
function allInCosts(c, net, part, k) {
  const flat = Math.min(net, k.allIn[0] ? Math.min(net * k.allIn[0] / 100, k.allIn[1] * part) : k.allIn[1] * part), rest = Math.min(net, (k.rest || 0) * part);
  return c.commute + c.meals + rest > flat ? { ...c, other: rest } : { commute: 0, meals: 0, other: flat };
}

// Two-earner deduction. low: the lower income after its costs. both: the two net salaries together.
function cantonTwoEarner(k, low, both) {
  if (low <= 0) return 0;
  if (k.twoRange) return Math.min(low, clamp(low * k.twoRange[0] / 100, k.twoRange[1], k.twoRange[2]));
  if (k.twoPct) return Math.min(low, both * k.twoPct / 100, k.two);
  return Math.min(Math.max(0, low - (k.twoAfter || 0)), k.two);
}

// Personal deductions, reliefs for low incomes and child deductions.
// x: { inc, married, family, kids: [{ age, care }], rent, wealth, taxableWealth }. Returns [label, amount] pairs and the child total.
function cantonSocial(rules, x) {
  const { k, d } = rules, { married, family, kids } = x, n = kids.length, parts = [];
  let inc = x.inc;
  const take = (label, amount) => { if (amount > 0.004) { parts.push([label, amount]); inc -= amount; } };
  if (k.stepsSingle && !family) take('Relief for low incomes', stepAt(k.steps, inc));
  if (rules.code === 'LU') take('Relief for low incomes', Math.max(0, ((family ? k.low.m : k.low.s) - inc) * k.low.pct / 100));
  if (rules.code === 'SZ') take('Relief for low incomes', Math.max(0, ((married ? k.low.m : k.low.s) + k.low.k * n - inc - Math.max(0, x.wealth) * 0.1) * k.low.pct / 100));
  if (rules.code === 'OW') { const before = inc; take('Relief for low incomes', Math.max(0, ((n ? k.low.kids : married ? k.low.m : k.low.s) - before) * k.low.pct / 100)); take('General deduction', k.everyone); if (family) take('Family deduction', clamp(before * k.family[0] / 100, k.family[1], k.family[2])); }
  if (k.personal) take('Personal deduction', married ? k.personal.m : family ? k.personal.p : k.personal.s);
  if (k.person) take('Personal deduction', k.person * (married ? 2 : 1) + (married ? 0 : k.household));
  if (k.rent) take('Rent', Math.min(k.rent[1], x.rent * k.rent[0] / 100));
  let own = 0;
  if (k.own) for (const c of kids) own += c.age < (k.ownAge || 14) ? Math.max(0, k.own - (k.ownLess ? c.care : 0)) : k.ownOlder ? k.own : 0;
  take('Own childcare', own);
  const each = kids.map((c, i) => (k.ages ? k.ages.find(([under]) => c.age < under)[1] : c.age >= 18 && k.childAdult ? k.childAdult : k.childFromThree && n >= 3 ? k.childFromThree : k.childThird && i >= 2 ? k.childThird : k.child)
    + (k.childMore && i + 1 >= k.childMore[0] ? k.childMore[1] : 0) + (k.soloChild && !married && family ? k.soloChild : 0));
  const child = sum(each, a => a);
  if (rules.code === 'BE') { const l = k.low, base = inc - child + Math.max(0, x.taxableWealth) * 0.1; take('Relief for low incomes', Math.max(0, (married ? l.m : l.s) + l.k * n - Math.floor(Math.max(0, base - (married ? l.limM : l.limS)) / 2000 + 1e-9) * (married ? l.cutM : l.cutS))); }
  if (k.stepsAfterChildren) take('Relief for low incomes', stepAt(k.steps, inc - child));
  return { parts, child, each };
}

// Income tax of canton and commune. coef: commune in %. index: Valais only.
function cantonIncomeTax(rules, taxable, { married, family, kids, coef, index }) {
  const { k, d } = rules, kc = d.canton / 100, kg = coef / 100, res = { base: null, baseCommune: null, rebate: 0, credit: 0 };
  const pick = (suffix = '') => d.income[(family ? 'married' : 'single') + suffix] || d.income['all' + suffix];
  // Splitting: the rate comes from the income divided by the splitting factor
  const split = rows => { const by = (k.splitMarried ? married : family) && k.split ? k.split : 1, q = k.exact || rules.code === 'AG' ? taxable / by : floor100(taxable / by); return q > 0 ? tableTax(d.kind, rows, q) / q * taxable : 0; };
  let canton, commune;
  if (d.flat) { res.base = taxable * d.flat / 100; canton = res.base * kc; commune = res.base * kg; }
  else if (rules.code === 'SZ') {
    const who = married ? 'married' : 'single';
    res.base = split(d.income[who]); res.baseCommune = split(d.income[who + 'Commune']);
    canton = res.base * kc; commune = res.baseCommune * kg;
  } else if (rules.code === 'VS') {
    const one = (rows, ix, factor) => { const full = factor * taxable * averageRate(rows, taxable / stretch(ix)) / 100, less = family ? Math.min(full, clamp(full * k.rebate[0] / 100, k.rebate[1], k.rebate[2])) : 0; return { full, less, due: full - less }; };
    const a = one(d.income.all, k.indexCanton, 1), b = one(d.income.allCommune, index, kg);
    res.credit = Math.min(Math.max(0, a.due - k.min), k.credit * kids);
    Object.assign(res, { base: a.full, baseCommune: b.full, rebate: a.less, rebateCommune: b.less });
    canton = Math.max(k.min, a.due - res.credit); commune = b.due;
  } else if (rules.code === 'BL') {
    const full = family ? 2 * tableTax('log', d.income.married, taxable / 2) : tableTax('log', d.income.single, taxable);
    res.credit = Math.min(Math.max(0, full), k.credit * kids);
    res.base = Math.max(0, full); canton = res.base - res.credit; commune = canton * kg;
  } else { res.base = k.split ? split(d.income.all) : tableTax(d.kind, pick(), taxable); canton = res.base * kc; commune = res.base * kg; }
  if (k.capS) { const cap = taxable * (family ? k.capM : k.capS) / 100, all = canton + commune; if (all > cap && all > 0) { res.capped = true; canton *= cap / all; commune *= cap / all; } }
  return Object.assign(res, { cantonal: round5(canton), communal: round5(commune), rate: taxable > 0 && res.base ? res.base / taxable * 100 : 0 });
}

function cantonWealthTaxable(rules, netWealth, married, family, kids) {
  const w = rules.k.wealthDed || { m: 0, s: 0, k: 0 }, net = Math.max(0, netWealth), deduction = (married ? w.m : family && w.p ? w.p : w.s) + w.k * kids;
  return { net, deduction, taxable: Math.floor(Math.max(0, net - deduction) / 1000 + 1e-9) * 1000 };
}
// Wealth tax of canton and commune. income: taxable income, for the relief in Basel-Stadt.
function cantonWealthTax(rules, netWealth, { married, family, kids, coef, income }) {
  const { k, d } = rules, w = d.wealth, res = cantonWealthTaxable(rules, netWealth, married, family, kids), t = res.taxable;
  let base = w.kind === 'flat' ? t * w.all / 100 : t < (k.wealthFrom || 0) ? 0 : tableTax(w.kind, w.all || (family ? w.married : w.single), t);
  if (k.lowWealth && income <= (family ? k.lowWealthIncome.m : k.lowWealthIncome.s)) base *= 1 - (k.lowWealth.find(([upTo]) => t <= upTo)?.[1] || 0) / 100;
  base = Math.max(0, base);
  return { ...res, base: round5(base), cantonal: round5(base * d.canton / 100), communal: round5(base * coef / 100) };
}
