// Pure calculation engine. No DOM access. Every parameter keeps its source and status.
const P = (label, v, unit, src, status) => ({ label, v, unit, src, status });

const SRC_BSV = 'BSV and compensation offices, 2026';
const SRC_FED = 'ESTV circular 2-215-D-2025';
const SRC_FR = 'Fribourg tax instructions 2025 (SCC). The 2026 ones are not published yet';
const SRC_FT = SRC_FR + '. Matches a complete FriTax 2025 return to the centime';
const CALC = 'federal tax calculator, compared 23 December 2026';
const SRC_ALLOW = 'BSV table of family allowances 2026';

const PARAMS = {
  2026: {
    social: {
      ahv: P('AHV/IV/EO, employee share', 5.3, 'pct', SRC_BSV, 'verified'),
      ahvTotal: P('AHV/IV/EO, both halves', 10.6, 'pct', SRC_BSV, 'verified'),
      alv: P('ALV, employee share', 1.1, 'pct', SRC_BSV, 'verified'),
      alvTotal: P('ALV, both halves', 2.2, 'pct', SRC_BSV, 'verified'),
      alvCapMonth: P('ALV salary ceiling per month (148,200 per year)', 12350, 'chf', SRC_BSV, 'verified'),
      p3aMember: P('Pillar 3a limit with pension fund', 7258, 'chf', 'BSV, 2026', 'verified'),
      p3aNonMember: P('Pillar 3a limit without pension fund', 36288, 'chf', 'BSV, 2026', 'verified'),
      p3aNonMemberPct: P('Pillar 3a without pension fund, share of net earned income', 20, 'pct', 'BSV, 2026', 'verified')
    },
    // Monthly child allowance: base, from the 3rd child, and from a given age. Birth allowance is one-off.
    allowances: {
      ageLimit: P('Child allowance paid until age', 16, 'years', SRC_ALLOW, 'verified'),
      FR: P('Fribourg', { base: 265, third: 285, birth: 1500 }, 'allowance', SRC_ALLOW, 'verified'),
      VD: P('Vaud', { base: 322, third: 365, birth: 1617 }, 'allowance', SRC_ALLOW, 'verified'),
      BE: P('Bern', { base: 250, third: 250, birth: 0 }, 'allowance', SRC_ALLOW, 'verified'),
      ZH: P('Zurich', { base: 215, third: 215, birth: 0, olderFrom: 12, older: 268 }, 'allowance', 'zh.ch and BSV table 2026', 'verified')
    },
    ch: {
      taxUnit: 'joint', // set to 'individual' when individual taxation applies
      tariffMarried: P('Tariff, married couples', [
        [29700, 0, 1], [53400, 237, 2], [61300, 395, 3], [79100, 929, 4], [94900, 1561, 5],
        [108700, 2251, 6], [120600, 2965, 7], [130500, 3658, 8], [138400, 4290, 9],
        [144300, 4821, 10], [148300, 5221, 11], [150400, 5452, 12], [152400, 5692, 13]
      ], 'table', SRC_FED, 'verified'),
      flatMarried: P('Married tariff: flat rate from this income', 941400, 'chf', SRC_FED, 'verified'),
      tariffSingle: P('Tariff, single people', [
        [15200, 0, 0.77], [33200, 138.60, 0.88], [43500, 229.20, 2.64], [58000, 612.00, 2.97],
        [76200, 1152.50, 5.94], [82100, 1502.95, 6.60], [108900, 3271.75, 8.80],
        [141500, 6140.55, 11.00], [185100, 10936.55, 13.20]
      ], 'table', SRC_FED, 'verified'),
      flatSingle: P('Single tariff: flat rate from this income', 794000, 'chf', SRC_FED, 'verified'),
      flatRate: P('Flat rate at the top', 11.5, 'pct', SRC_FED, 'verified'),
      minTax: P('Smallest tax levied', 25, 'chf', SRC_FED, 'verified'),
      commuteMax: P('Commuting, maximum per person', 3300, 'chf', SRC_FED, 'verified'),
      commuteCar: P('Commuting by car, CHF per km', [[0, Infinity, 0.75]], 'km', SRC_FED, 'verified'),
      commuteMoto: P('Commuting by motorcycle, CHF per km', 0.40, 'rate', SRC_FED, 'verified'),
      commuteBike: P('Commuting by bicycle or moped, per year', 700, 'chf', SRC_FED, 'verified'),
      commuteMinKm: P('Commuting counts from this distance, one way in km', 1.5, 'rate', 'As in Fribourg', 'confirm'),
      mealDay: P('Meals away from home, per day', 15, 'chf', SRC_FED, 'verified'),
      mealMax: P('Meals, maximum per person', 3200, 'chf', SRC_FED, 'verified'),
      profPct: P('Other professional costs, share of net salary', 3, 'pct', SRC_FED, 'verified'),
      profMin: P('Other professional costs, minimum', 2000, 'chf', SRC_FED, 'verified'),
      profMax: P('Other professional costs, maximum', 4000, 'chf', SRC_FED, 'verified'),
      insuranceWithPension: P('Insurance premiums, couple paying into pillar 2 or 3a', 3700, 'chf', SRC_FED, 'verified'),
      insuranceNoPension: P('Insurance premiums, couple without pillar 2 or 3a', 5550, 'chf', SRC_FED, 'verified'),
      insuranceChild: P('Insurance premiums, added per child', 700, 'chf', SRC_FED, 'verified'),
      insuranceSinglePension: P('Insurance premiums, single person paying into pillar 2 or 3a', 1800, 'chf', SRC_FED, 'verified'),
      insuranceSingleNoPension: P('Insurance premiums, single person without pillar 2 or 3a', 2700, 'chf', SRC_FED, 'verified'),
      mealDayReduced: P('Meals with a canteen or employer contribution, per day', 7.5, 'chf', SRC_FED, 'verified'),
      mealMaxReduced: P('Meals with a canteen, maximum per person', 1600, 'chf', SRC_FED, 'verified'),
      trainingMax: P('Training and further education, maximum per person', 13000, 'chf', 'Fribourg tax instructions 2025, chapter XI', 'provisional'),
      medicalPct: P('Medical costs: only the part above this share of net income', 5, 'pct', 'DBG art. 33 para. 1 let. h', 'verified'),
      donationMin: P('Donations, minimum per year', 100, 'chf', 'DBG art. 33a', 'verified'),
      donationPct: P('Donations, maximum share of net income', 20, 'pct', 'DBG art. 33a', 'verified'),
      twoEarnerPct: P('Two-earner deduction, share of the lower income', 50, 'pct', SRC_FED + '; ' + CALC, 'checked'),
      twoEarnerMin: P('Two-earner deduction, minimum', 8600, 'chf', SRC_FED + '; ' + CALC, 'checked'),
      twoEarnerMax: P('Two-earner deduction, maximum', 14100, 'chf', SRC_FED + '; ' + CALC, 'checked'),
      childcareMax: P('Childcare, maximum per child', 25800, 'chf', SRC_FED, 'verified'),
      childcareAge: P('Childcare, child under age', 14, 'years', SRC_FED, 'verified'),
      child: P('Child deduction', 6800, 'chf', SRC_FED + '; ' + CALC, 'checked'),
      married: P('Married deduction', 2800, 'chf', SRC_FED + '; ' + CALC, 'checked'),
      childCredit: P('Credit per child, taken off the tax', 263, 'chf', SRC_FED, 'verified'),
      individualChild: P('Child deduction under individual taxation (from 2032)', 12000, 'chf', 'Popular vote of 8 March 2026', 'verified'),
      childSplit: P('Child deduction and credit, Person A share if taxed individually', 50, 'pct', 'Assumption for the preview', 'confirm'),
      childcareSplit: P('Childcare, Person A share if taxed individually', 50, 'pct', 'Assumption for the preview', 'confirm'),
      insuranceSplit: P('Insurance premiums, Person A share if taxed individually', 50, 'pct', 'Assumption for the preview', 'confirm')
    },
    fr: {
      code: 'FR', taxUnit: 'joint',
      // [income from, rate % at that income, percentage points per further 100]
      tariff: P('Income tax rates', [
        [5200, 1.0000, 0.0259], [17500, 4.1745, 0.0147], [31400, 6.2139, 0.0108],
        [48300, 8.0352, 0.0069], [63800, 9.1042, 0.0064], [77600, 9.9846, 0.0036],
        [102100, 10.8662, 0.0032], [128700, 11.7172, 0.0030], [156000, 12.5355, 0.0023],
        [181000, 13.1097, 0.0015], [207100, 13.5000, 0]
      ], 'table', SRC_FT, 'checked'),
      splitPct: P('Married couples: rate taken at this share of income', 50, 'pct', SRC_FT, 'checked'),
      cantonalPct: P('Cantonal tax, share of base tax', 96, 'pct', SRC_FT, 'checked'),
      ...(COMMUNES.FR ? { communes: P('Communal coefficients', 'FR', 'communes', `Federal Tax Administration (ESTV), tax multipliers, read on ${CANTON_DATA.checked}`, 'verified') } : {}),
      commuteMax: P('Commuting, maximum per person', 12000, 'chf', SRC_FR, 'provisional'),
      mealDay: P('Meals away from home, per day', 15, 'chf', SRC_FR, 'provisional'),
      mealMax: P('Meals, maximum per person', 3200, 'chf', SRC_FR, 'provisional'),
      profPct: P('Other professional costs, share of net salary', 3, 'pct', SRC_FR, 'provisional'),
      profMin: P('Other professional costs, minimum', 2000, 'chf', SRC_FR, 'provisional'),
      profMax: P('Other professional costs, maximum', 4000, 'chf', SRC_FR, 'provisional'),
      healthAdult: P('Health insurance, flat amount per adult', 4810, 'chf', SRC_FT, 'checked'),
      healthChild: P('Health insurance, flat amount per child under 18', 1140, 'chf', SRC_FT, 'checked'),
      twoEarner: P('Two-earner deduction', 500, 'chf', SRC_FT, 'checked'),
      childcareMax: P('Childcare, maximum per child', 12000, 'chf', SRC_FR, 'provisional'),
      childcareAge: P('Childcare, child under age', 14, 'years', SRC_FR, 'provisional'),
      child: P('Child deduction', 8600, 'chf', SRC_FT, 'checked'),
      childThird: P('Child deduction from the 3rd child', 9600, 'chf', SRC_FR, 'provisional'),
      childFloor: P('Child deduction, lowest amount', 7100, 'chf', SRC_FT, 'checked'),
      childFloorThird: P('Child deduction from the 3rd child, lowest amount', 8100, 'chf', SRC_FR, 'provisional'),
      healthYoung: P('Health insurance, flat amount per child aged 18 to 25 in training', 4210, 'chf', SRC_FR, 'provisional'),
      otherPremMarried: P('Other insurance (life, daily sickness), maximum for couples', 1500, 'chf', SRC_FR, 'provisional'),
      otherPremSingle: P('Other insurance (life, daily sickness), maximum for others', 750, 'chf', SRC_FR, 'provisional'),
      interestMarried: P('Interest on savings, maximum deduction for couples', 300, 'chf', SRC_FR, 'provisional'),
      interestSingle: P('Interest on savings, maximum deduction for others', 150, 'chf', SRC_FR, 'provisional'),
      mealDayReduced: P('Meals with a canteen or employer contribution, per day', 7.5, 'chf', SRC_FR, 'provisional'),
      mealMaxReduced: P('Meals with a canteen, maximum per person', 1600, 'chf', SRC_FR, 'provisional'),
      commuteMinKm: P('Commuting counts from this distance, one way in km', 1.5, 'rate', SRC_FR, 'provisional'),
      commuteBike: P('Commuting by bicycle or moped, per year', 700, 'chf', SRC_FR, 'provisional'),
      commuteCar: P('Commuting by car, CHF per km: first 10,000 km, next 10,000 km, beyond', [[0, 10000, 0.70], [10000, 20000, 0.60], [20000, Infinity, 0.50]], 'km', SRC_FR, 'provisional'),
      commuteMoto: P('Commuting by motorcycle, CHF per km', 0.40, 'rate', SRC_FR, 'provisional'),
      trainingMax: P('Training and further education, maximum per person', 12000, 'chf', SRC_FR, 'provisional'),
      medicalPct: P('Medical costs: only the part above this share of net income', 5, 'pct', SRC_FR, 'provisional'),
      donationMin: P('Donations, minimum per year', 100, 'chf', SRC_FR, 'provisional'),
      donationPct: P('Donations, maximum share of net income', 20, 'pct', SRC_FR, 'provisional'),
      // [wealth from, tax at that wealth, CHF per further 1,000]
      wealth: P('Wealth tax rates', [[0, 0, 0.5], [50000, 25, 1.1], [100000, 80, 1.8], [200000, 260, 2.5], [400000, 760, 3.1], [700000, 1690, 3.5], [1000000, 2740, 3.7], [1200000, 3480, 2.9]], 'table', SRC_FR, 'provisional'),
      wealthPct: P('Cantonal wealth tax, share of base tax', 100, 'pct', SRC_FT, 'checked'),
      // [net wealth up to, deduction]
      wealthDedFamily: P('Wealth deduction, couples and single parents (falls with wealth)', [[125000, 105000], [160000, 85000], [195000, 65000], [230000, 45000], [265000, 25000], [300000, 5000]], 'steps', SRC_FT, 'checked'),
      wealthDedSingle: P('Wealth deduction, single people (falls with wealth)', [[75000, 55000], [100000, 45000], [125000, 35000], [150000, 25000], [175000, 15000], [200000, 5000]], 'steps', SRC_FR, 'provisional'),
      childLimit: P('Child deduction falls above this net income, one child', 62700, 'chf', SRC_FT, 'checked'),
      childLimitStep: P('Added to that limit per further child', 10100, 'chf', SRC_FT, 'checked'),
      childCut: P('Child deduction cut for each 1,000 or part of it above the limit', 100, 'chf', SRC_FT, 'checked'),
      // [amount, full up to this net income]; 200 less for each 1,000 or part of it above
      lowFamily: P('Relief for low incomes, couples and single parents', [5100, 24300], 'relief', SRC_FR + '; ' + CALC, 'checked'),
      lowSingle: P('Relief for low incomes, single people', [4100, 20300], 'relief', SRC_FR + '; ' + CALC, 'checked'),
      lowCut: P('Relief for low incomes, cut for each 1,000 or part of it above the limit', 200, 'chf', CALC, 'checked'),
      childSplit: P('Child deduction, Person A share if taxed individually', 50, 'pct', 'Assumption, not used in 2026', 'confirm'),
      childcareSplit: P('Childcare, Person A share if taxed individually', 50, 'pct', 'Assumption, not used in 2026', 'confirm'),
      insuranceSplit: P('Children health insurance, Person A share if taxed individually', 50, 'pct', 'Assumption, not used in 2026', 'confirm')
    }
  }
};

// 2025: the federal tariff is its own; the rest repeats the 2026 amounts with its own source and status.
PARAMS[2025] = (() => {
  const y = PARAMS[2026], fed25 = 'ESTV circular 2-210-D-2024';
  const each = (group, fn) => Object.fromEntries(Object.entries(group).map(([k, p]) => [k, p && p.label ? fn(p) : p]));
  const ch = each(y.ch, p => ({ ...p, src: p.src.replace(SRC_FED, fed25) }));
  // Not loaded for 2025: what belongs to the individual-taxation preview
  for (const k of ['individualChild', 'childSplit', 'childcareSplit', 'insuranceSplit']) delete ch[k];
  ch.tariffSingle = P('Tariff, single people', [
    [15200, 0, 0.77], [33200, 138.60, 0.88], [43500, 229.20, 2.64], [58000, 612.00, 2.97],
    [76100, 1149.55, 5.94], [82000, 1500.00, 6.60], [108800, 3268.80, 8.80],
    [141500, 6146.40, 11.00], [184900, 10920.40, 13.20]
  ], 'table', fed25, 'verified');
  ch.flatSingle = P('Single tariff: flat rate from this income', 793400, 'chf', fed25, 'verified');
  ch.tariffMarried = P('Tariff, married couples', [
    [29700, 0, 1], [53400, 237, 2], [61300, 395, 3], [79100, 929, 4], [94900, 1561, 5],
    [108600, 2246, 6], [120500, 2960, 7], [130500, 3660, 8], [138300, 4284, 9],
    [144200, 4815, 10], [148200, 5215, 11], [150300, 5446, 12], [152300, 5686, 13]
  ], 'table', fed25, 'verified');
  ch.commuteCar = P('Commuting by car, CHF per km', [[0, Infinity, 0.70]], 'km', fed25, 'verified');
  ch.flatMarried = P('Married tariff: flat rate from this income', 940900, 'chf', fed25, 'verified');
  return {
    social: each(y.social, p => ({ ...p, src: 'Same as 2026', status: 'provisional' })),
    allowances: each(y.allowances, p => ({ ...p, src: 'Copied from 2026', status: 'confirm' })),
    ch,
    // The 2025 instructions are the source of these figures, so for 2025 they are final
    fr: each(y.fr, p => ({ ...p, src: p.src.replace('. The 2026 ones are not published yet', ''), status: p.status === 'provisional' ? 'verified' : p.status }))
  };
})();
// Annual average exchange rates, CHF for 1 unit. A year without a published average uses its monthly rates instead.
// The rates come from src/reference/exchange-rates.json; GitHub adds each new month by itself.
const dayName = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`; };
for (const y of Object.keys(PARAMS)) {
  const yearly = RATES.yearly[y], monthly = RATES.monthly[y];
  const each = (from, label, unit, src, status) => Object.fromEntries(Object.entries(from || {}).map(([c, v]) => [c, P(label(c), v, unit, src, status)]));
  PARAMS[y].fx = each(yearly, c => `CHF for 1 ${c}`, 'rate', `Federal Tax Administration, annual average rates ${y}, published January ${+y + 1}`, 'verified');
  if (!yearly && monthly) PARAMS[y].fxMonthly = each(monthly, c => `CHF for 1 ${c}, by month`, 'months', `Federal monthly average rates ${y} (Federal Office for Customs and Border Security, published via the Federal Tax Administration), as listed on ${dayName(RATES.checked)}`, 'provisional');
}
if (!RATES.yearly[2026]) PARAMS[2026].fxNote = 'The 2026 federal average rates are published in January 2027.';
// Pension fund estimates. Age tables: [from age, to age, %].
for (const y of [2025, 2026]) {
  const bvg = 'Federal Social Insurance Office, thresholds 2025/2026; BVG art. 7, 8, 16, 66';
  const eth = 'PUBLICA pension regulations ETH Domain VR-ETH 1, art. 20, 21, 24, 26, version of 1 January 2025', ethStatus = y === 2025 ? 'verified' : 'provisional';
  PARAMS[y].pension = {
    threshold: P('BVG entry threshold, annual salary', 22680, 'chf', bvg, 'verified'),
    coordination: P('BVG coordination deduction', 26460, 'chf', bvg, 'verified'),
    upper: P('BVG upper salary limit', 90720, 'chf', bvg, 'verified'),
    minInsured: P('BVG smallest coordinated salary', 3780, 'chf', bvg, 'verified'),
    credits: P('BVG age credits, both halves', [[25, 34, 7], [35, 44, 10], [45, 54, 15], [55, 65, 18]], 'ages', bvg, 'verified'),
    employeeShare: P('BVG employee share, at most', 50, 'pct', bvg, 'verified'),
    ethDeductionPct: P('ETH Domain plan: coordination deduction, share of salary', 30, 'pct', eth, ethStatus),
    ethDeductionMax: P('ETH Domain plan: coordination deduction, at most', 26460, 'chf', eth, ethStatus),
    ethSavings: P('ETH Domain plan: employee savings contribution', [[22, 34, 4.80], [35, 44, 6.05], [45, 54, 9.45], [55, 65, 12.15], [66, 70, 4.80]], 'ages', eth, ethStatus),
    ethRisk: P('ETH Domain plan: employee risk premium', 0.55, 'pct', eth, ethStatus)
  };
}
for (const y of [2025, 2026]) addCantons(PARAMS[y], y);
const YEARS = [2025, 2026];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STATUS = {
  swiss: 'Employee of Swiss employer',
  eor: 'EOR (Swiss payroll employer)',
  eu: 'EU/EFTA employer, self-paid contributions (Art. 21 agreement, "EU-ANobAG")',
  noneu: 'Non-EU employer, ANobAG',
  none: 'Not employed'
};
const isSelfPaid = status => status === 'eu' || status === 'noneu';
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const sum = (list, fn) => list.reduce((s, x) => s + fn(x), 0);
// Fribourg rounds each tax amount to the nearest 5 centimes
const VS_MAX_INDEX = 176;
const round5 = x => Math.round((x + 1e-7) * 20) / 20;
const floor100 = x => Math.max(0, Math.floor(x / 100 + 1e-9) * 100);
const francs = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2019');

/* ---------- Tariffs ---------- */

// Federal tariff on taxable income. kind: 'married' or 'single'.
function fedTariff(taxable, kind, ch) {
  const inc = floor100(taxable);
  const table = kind === 'married' ? ch.tariffMarried.v : ch.tariffSingle.v;
  const flatFrom = kind === 'married' ? ch.flatMarried.v : ch.flatSingle.v;
  if (inc >= flatFrom) return inc * ch.flatRate.v / 100;
  let row = null;
  for (const r of table) if (inc >= r[0]) row = r;
  if (!row) return 0;
  const tax = row[1] + (inc - row[0]) / 100 * row[2];
  return tax < ch.minTax.v ? 0 : tax;
}

// Fribourg rate in % for a rate-determining income.
function frRate(income, fr) {
  const inc = floor100(income);
  let row = null;
  for (const r of fr.tariff.v) if (inc >= r[0]) row = r;
  if (!row) return 0;
  return row[1] + row[2] * (inc - row[0]) / 100;
}

// Communes: COMMUNES[canton] holds [official number, name, other name, rate by year in COMMUNE_YEARS order]
const communeKey = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\((fr)\)/g, '').replace(/[^a-z]/g, '');
const findCommune = (canton, name) => { const k = communeKey(name); return k ? (COMMUNES[canton] || []).find(c => communeKey(c[1]) === k || (c[2] && communeKey(c[2]) === k)) || null : null; };
const communeName = (canton, name) => findCommune(canton, name)?.[1] ?? name;
const communesOf = (canton, year) => (COMMUNES[canton] || []).filter(c => c[3 + COMMUNE_YEARS.indexOf(year)] != null).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
// The official coefficient for the year, or null where the list has none
const knownCoef = (year, name, canton = 'FR') => findCommune(canton, name)?.[3 + COMMUNE_YEARS.indexOf(year)] ?? null;
const byYear = (table, canton, name, year) => table[canton]?.[communeName(canton, name)]?.[COMMUNE_YEARS.indexOf(year)] ?? null;
// Valais: the index that goes with the communal coefficient, or null where it is not loaded
const knownIndex = (year, name) => byYear(CANTON_DATA.communeIndex, 'VS', name, year);
// The commune of 31 December sets the coefficient, unless the user typed their own
function syncCoef(state) {
  const dec = addressIn(state, 12), known = isReady(dec.canton) ? knownCoef(state.year, dec.commune, dec.canton) : null;
  if (known !== null && !state.edited['residence.coef']) state.residence.coef = known;
  const index = dec.canton === 'VS' ? knownIndex(state.year, dec.commune) : null;
  if (index !== null && !state.edited['residence.index']) state.residence.index = index;
}
// Fribourg base, cantonal and communal tax. splitting: married couples and single parents.
function frTax(taxable, splitting, coefficient, fr) {
  const inc = floor100(taxable);
  const minIncome = fr.tariff.v[0][0], minRate = fr.tariff.v[0][1];
  let rate = 0;
  if (inc >= minIncome) {
    rate = splitting ? Math.max(minRate, frRate(inc * fr.splitPct.v / 100, fr)) : frRate(inc, fr);
  }
  const base = round5(inc * rate / 100);
  return { rate, base, cantonal: round5(base * fr.cantonalPct.v / 100), communal: round5(base * coefficient / 100) };
}

// Fribourg wealth tax. family: couples and people living alone with children.
function frWealth(netWealth, family, coefficient, fr) {
  const net = Math.max(0, netWealth);
  const step = (family ? fr.wealthDedFamily : fr.wealthDedSingle).v.find(([upTo]) => net <= upTo);
  const deduction = step ? step[1] : 0;
  const taxable = Math.floor(Math.max(0, net - deduction) / 1000 + 1e-9) * 1000;
  let row = fr.wealth.v[0];
  for (const r of fr.wealth.v) if (taxable >= r[0]) row = r;
  const base = round5(row[1] + (taxable - row[0]) / 1000 * row[2]);
  return { net, deduction, taxable, base, cantonal: round5(base * fr.wealthPct.v / 100), communal: round5(base * coefficient / 100) };
}

/* ---------- Deduction rules ---------- */

function fedTwoEarner(lower, ch) {
  if (lower <= 0) return 0;
  return Math.min(lower, clamp(lower * ch.twoEarnerPct.v / 100, ch.twoEarnerMin.v, ch.twoEarnerMax.v));
}

// Fribourg child deduction, one amount per child in birth order.
function frChildDeductions(count, netIncome, fr) {
  const limit = fr.childLimit.v + fr.childLimitStep.v * Math.max(0, count - 1);
  const steps = Math.max(0, Math.ceil((netIncome - limit) / 1000 - 1e-9));
  return Array.from({ length: count }, (_, i) => {
    const [start, floor] = i < 2 ? [fr.child.v, fr.childFloor.v] : [fr.childThird.v, fr.childFloorThird.v];
    return Math.max(floor, start - steps * fr.childCut.v);
  });
}

const COMMUTE = { cost: 'Public transport or actual cost', car: 'Car', moto: 'Motorcycle', bike: 'Bicycle or moped' };
// Yearly commuting cost before any maximum. In Fribourg both levels start from the kilometre rates of the return;
// elsewhere the federal tax uses its own rates and the canton its own.
function commuteCost(input, fr) {
  if (!input.commuteMode || input.commuteMode === 'cost') return input.commute;
  if (!(input.commuteKm > fr.commuteMinKm.v) || !(input.commuteDays > 0)) return 0;
  if (input.commuteMode === 'bike') return fr.commuteBike.v;
  const km = input.commuteKm * 2 * input.commuteDays;
  if (input.commuteMode === 'moto') return km * fr.commuteMoto.v;
  return sum(fr.commuteCar.v, ([from, to, rate]) => clamp(km - from, 0, to - from) * rate);
}

function professionalCosts(person, input, rules, fr) {
  if (person.gross <= 0) return { commute: 0, meals: 0, other: 0, total: 0 };
  const commute = Math.min(Math.round(commuteCost(input, rules.commuteCar && fr.code !== 'FR' ? rules : fr)), rules.commuteMax.v);
  const reduced = input.canteen === 'yes';
  const meals = Math.min(input.mealDays * (reduced ? rules.mealDayReduced : rules.mealDay).v, (reduced ? rules.mealMaxReduced : rules.mealMax).v);
  // 3% of the net salary as on the certificate: with allowances paid through payroll, before a buy-in in field 10.2.
  // The minimum and maximum are for a full year and are reduced to the months worked.
  const net = Math.max(0, person.netSalary + person.certBuyin + person.payrollAllowances), part = person.monthsWorked / 12;
  if (rules.allInMax) { const c = allInCosts({ commute, meals }, net, part, rules.k); return { ...c, total: c.commute + c.meals + c.other }; }
  const other = Math.min(net, clamp((rules.profFix?.v || 0) * part + net * rules.profPct.v / 100, rules.profMin.v * part, rules.profMax.v * part));
  return { commute, meals, other, total: commute + meals + other };
}

/* ---------- Salary currency ---------- */

const CURRENCIES = ['CHF', 'EUR', 'USD', 'GBP', 'OTHER'];
const isForeign = p => p.currency !== 'CHF';
const currencyName = p => (p.currency === 'OTHER' ? p.currencyCode || 'other currency' : p.currency);
// CHF for 1 unit of the entry's currency; 0 while the rate is missing, so nothing is counted by guesswork
const rateOf = p => (!isForeign(p) ? 1 : p.rate > 0 ? p.rate : 0);
const hasFederalRate = p => ['EUR', 'USD', 'GBP'].includes(p.currency);
// Federal rate for an entry: the annual average if published, otherwise the plain average of the months it covers.
// Works in whole ten-thousandths so that 0.93665 rounds up to 0.9367.
function autoRate(p, params) {
  if (!hasFederalRate(p)) return null;
  if (params.fx?.[p.currency]) return params.fx[p.currency].v;
  const monthly = params.fxMonthly?.[p.currency];
  if (!monthly || !periodValid(p)) return null;
  const list = monthly.v.slice(p.from - 1, p.to), total = sum(list, x => Math.round(x * 10000));
  return Math.floor((2 * total + list.length) / (2 * list.length)) / 10000;
}
// Entries with rateSource "auto" always carry the federal rate for their current months and year
const withRate = (p, params) => (isForeign(p) && p.rateSource === 'auto' ? { ...p, rate: autoRate(p, params) } : p);

/* ---------- Pension fund contribution of an entry ---------- */

const PENSION_MODES = {
  bvg: 'Estimate: legal minimum (BVG/LPP)',
  eth: 'Estimate: EPFL / ETH Domain standard plan (PUBLICA)',
  percent: 'Percentages from my pension certificate',
  amount: 'Amount from my payslip'
};
const isPensionEstimate = p => p.pensionMode === 'bvg' || p.pensionMode === 'eth';

// The person's own contribution in CHF: insured salary x rate, plus the additional amount per month.
// Based on the full-year CHF salary of the contract, without bonus. The period must carry its exchange rate.
function pensionOf(p, birthYear, year, params) {
  const none = { insured: 0, pct: 0, base: 0, extra: 0, month: 0, note: '', missing: false };
  if (p.bvg !== 'yes' || !rateOf(p)) return none;
  if (p.pensionMode === 'amount') return { ...none, month: p.pension };
  const k = params.pension, age = year - birthYear, salary = p.annual * rateOf(p);
  const byAge = table => (table.v.find(([from, to]) => age >= from && age <= to) || [0, 0, 0])[2];
  const res = { ...none, extra: p.pensionExtra };
  if (p.pensionMode === 'bvg') {
    if (salary < k.threshold.v) res.note = 'Below the BVG entry threshold.';
    else {
      const bearsAll = isSelfPaid(p.status) && p.employerAdds === 'no';
      res.insured = Math.max(k.minInsured.v, Math.min(salary, k.upper.v) - k.coordination.v);
      res.pct = byAge(k.credits) * (bearsAll ? 100 : k.employeeShare.v) / 100;
      if (age < k.credits.v[0][0]) res.note = 'Under 25 only risk cover is insured; enter it as an additional contribution.';
      else if (!res.pct) res.note = 'The age credits end at 65. Take the contribution from your payslip.';
    }
  } else if (p.pensionMode === 'eth') {
    const w = p.workload / 100;
    if (!(w > 0)) { res.missing = true; res.note = 'Enter the workload.'; }
    else {
      const full = salary / w;
      res.insured = (full - Math.min(full * k.ethDeductionPct.v / 100, k.ethDeductionMax.v)) * w;
      res.pct = byAge(k.ethSavings) + k.ethRisk.v;
      if (age > k.ethSavings.v[k.ethSavings.v.length - 1][1]) res.note = 'The plan has no savings contribution after 70. Take the amount from your payslip.';
    }
  } else if (p.pensionPct === null || p.pensionInsured === null) {
    res.missing = true;
    res.note = 'Enter both figures from your pension certificate. Until then only the additional contribution counts.';
  } else { res.insured = p.pensionInsured; res.pct = p.pensionPct; }
  res.base = res.insured * res.pct / 100;
  res.month = res.base / 12 + res.extra;
  return res;
}
// Entries as the calculation needs them: exchange rate and monthly pension contribution filled in
const resolvePeriod = (p, person, year, params) => {
  const x = withRate(p, params);
  return { ...x, pensionMonth: pensionOf(x, person.birthYear, year, params).month };
};

/* ---------- Typed numbers ---------- */

// Accepts 9000, 9'000, 9 000, 9000.50 and 9000,50. In amounts a separator before exactly three digits
// marks thousands (9,000 or 9.000); in rates and percentages it is always the decimal sign.
// Returns null for an empty text and NaN for anything that is not one number.
function parseNumber(text, isRate) {
  let t = String(text).replace(/['\u2019\u2018\u00b4`\s\u00a0\u202f]/g, '');
  if (t === '') return null;
  if (!isRate && /^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g, '');
  else if (!isRate && /^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}
// Typed exchange rate: above 0, below 100,000, up to 8 decimals; otherwise null
function parseRate(text) {
  const n = parseNumber(text, true), decimals = (String(text).trim().split(/[.,]/)[1] || '').length;
  return n > 0 && n < 1e5 && decimals <= 8 ? n : null;
}

/* ---------- Salary certificate (Form 11) ---------- */

// [key, form number, name, type, used in the calculation]
const CERT_FIELDS = [
  ['employerName', '', 'Employer', 'text', true],
  ['year', 'D', 'Year', 'year', true],
  ['periodFrom', 'E', 'From', 'date', true],
  ['periodTo', 'E', 'To', 'date', true],
  ['f8_gross_total', '8', 'Gross salary, total', 'amount', true],
  ['f9_social_contributions', '9', 'Contributions AHV/IV/EO/ALV/NBU', 'amount', true],
  ['f10_1_pension', '10.1', 'Pension fund, regular contributions', 'amount', true],
  ['f10_2_pension_buyin', '10.2', 'Pension fund, buy-in', 'amount', true],
  ['f11_net', '11', 'Net salary', 'amount', true],
  ['f12_withholding_tax', '12', 'Withholding tax deducted', 'amount', true],
  ['f13_expenses_total', '13', 'Expenses, total', 'amount', true],
  ['f1_salary', '1', 'Salary', 'amount', false],
  ['f2_1_board', '2.1', 'Meals and lodging', 'amount', false],
  ['f2_2_car', '2.2', 'Private use of company car', 'amount', false],
  ['f2_3_other', '2.3', 'Other fringe benefits', 'amount', false],
  ['f3_irregular', '3', 'Irregular benefits', 'amount', false],
  ['f4_capital', '4', 'Capital benefits', 'amount', false],
  ['f5_participation', '5', 'Participation rights', 'amount', false],
  ['f6_board_fees', '6', 'Board of directors fees', 'amount', false],
  ['f7_other', '7', 'Other benefits', 'amount', false],
  ['f15_remarks', '15', 'Remarks', 'remarks', false]
];

// Strict reading of one amount: 18000, "18'000.00", "18 000.-", "18,000.50", "CHF 18'000". Anything unclear is null.
function parseAmount(x) {
  if (typeof x === 'number') return Number.isFinite(x) && x >= 0 && x <= 1e9 ? Math.round(x * 100) / 100 : null;
  if (typeof x !== 'string') return null;
  let t = x.trim().replace(/^(CHF|Fr\.?)\s*/i, '').replace(/['\u2019\u2018\s\u00a0\u202f]/g, '').replace(/\.?[-\u2013\u2014]+$/, '');
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t)) t = t.replace(/,/g, '');
  else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else t = t.replace(/,(\d{1,2})$/, '.$1');
  return /^\d{1,9}(\.\d{1,2})?$/.test(t) ? Number(t) : null; // "18.000" is ambiguous and stays unread
}
function parseDate(x) {
  const m = typeof x === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(x.trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? m[0] : null;
}
const plainText = (x, max) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) || null : null);
function parseCertificateValue(type, x) {
  if (type === 'amount') return parseAmount(x);
  if (type === 'date') return parseDate(x);
  if (type === 'year') return /^(19|20)\d{2}$/.test(String(x).trim()) ? Number(x) : null;
  return plainText(x, type === 'remarks' ? 200 : 100);
}

// A foreign currency named in a remark, such as "All amounts are in euros"
function mentionedCurrency(text) {
  const t = String(text || ''), found = [['EUR', /\beuros?\b|\bEUR\b|\u20ac/i], ['USD', /\bUSD\b|\bUS[- ]?dollars?\b|\bUS\$/i], ['GBP', /\bGBP\b|\bpounds? sterling\b|\blivres? sterling\b|\u00a3/i]].filter(([, re]) => re.test(t)).map(x => x[0]);
  return found.length === 1 ? found[0] : null;
}

// Reads Claude's answer. The text is untrusted: only known keys, strictly parsed, are taken over.
function parseCertificateAnswer(text) {
  const fail = reason => ({ ok: false, reason });
  if (typeof text !== 'string') return fail('format');
  const t = text.replace(/```[a-z]*/gi, '').trim();
  let raw;
  try { raw = JSON.parse(t); } catch (e) {
    try { raw = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e2) { return fail('format'); }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail('format');
  if (raw.isSalaryCertificate === false || raw.isSalaryCertificate === 'false') return fail('not-certificate');
  const unreadable = Array.isArray(raw.unreadable) ? raw.unreadable : [];
  const read = (key, type) => (Object.hasOwn(raw, key) && !unreadable.includes(key) ? parseCertificateValue(type, raw[key]) : null);
  const data = Object.fromEntries(CERT_FIELDS.map(([key, , , type]) => [key, read(key, type)]));
  data.familyAllowancesAmount = read('familyAllowancesAmount', 'amount');
  const named = mentionedCurrency(data.f15_remarks), code = typeof raw.currency === 'string' && /^[A-Z]{3}$/.test(raw.currency.trim().toUpperCase()) ? raw.currency.trim().toUpperCase() : null;
  data.currency = code && !unreadable.includes('currency') ? code : named || 'CHF';
  return { ok: true, data };
}

// Warnings for the review panel. They never block.
function certificateChecks(d, taxYear) {
  const out = [], n = x => x || 0;
  const years = [d.year, ...[d.periodFrom, d.periodTo].map(x => (x ? Number(x.slice(0, 4)) : null))].filter(Boolean);
  const wrong = years.find(y => y !== taxYear);
  if (wrong) out.push(`This certificate is for ${wrong}, but you are filling in ${taxYear}.`);
  if (d.periodFrom && d.periodTo && d.periodFrom > d.periodTo) out.push('The certificate period ends before it starts. Check fields E.');
  const named = mentionedCurrency(d.f15_remarks);
  if (named && named !== (d.currency || 'CHF')) out.push(`The remarks on the certificate mention ${named}, but the currency here is ${d.currency || 'CHF'}. Check which one the amounts are in.`);
  if (d.f8_gross_total !== null && d.f9_social_contributions !== null && d.f11_net !== null) {
    const net = d.f8_gross_total - d.f9_social_contributions - n(d.f10_1_pension) - n(d.f10_2_pension_buyin);
    if (Math.abs(net - d.f11_net) > 1 + 1e-9) out.push(`Field 8 less fields 9, 10.1 and 10.2 gives ${francs(net)}, but field 11 says ${francs(d.f11_net)}. Check these amounts.`);
  }
  return out;
}

// Months a certificate covers in the tax year, or null when its dates are missing or in another year
function certificateMonths(from, to, taxYear) {
  if (!from || !to || from > to || Number(from.slice(0, 4)) !== taxYear || Number(to.slice(0, 4)) !== taxYear) return null;
  return { from: Number(from.slice(5, 7)), to: Number(to.slice(5, 7)) };
}

// Puts reviewed figures on an employment period. "before" lets the removal undo what the certificate changed.
// Amounts in another currency stay as printed; the exchange rate of the job turns them into CHF.
const certTerms = p => ({ from: p.from, to: p.to, label: p.label, bvg: p.bvg, currency: p.currency, currencyCode: p.currencyCode, rate: p.rate, rateSource: p.rateSource });
function applyCertificate(period, d, allowancesIncluded, source, taxYear) {
  const before = period.certificate ? period.certificate.before : certTerms(period);
  const months = certificateMonths(d.periodFrom, d.periodTo, taxYear);
  if (months) Object.assign(period, months);
  if (!period.label.trim() && d.employerName) period.label = d.employerName.slice(0, 60);
  if (d.f10_1_pension > 0) period.bvg = 'yes';
  const code = d.currency || 'CHF', foreign = code !== 'CHF';
  if (foreign) {
    const own = CURRENCIES.includes(code) && code !== 'OTHER', same = own ? period.currency === code : period.currency === 'OTHER' && period.currencyCode === code;
    if (!same) Object.assign(period, { currency: own ? code : 'OTHER', currencyCode: own ? '' : code, rate: null, rateSource: own ? 'auto' : 'user' });
    Object.assign(period, withRate(period, PARAMS[taxYear]));
  }
  period.certificate = {
    year: d.year, from: d.periodFrom, to: d.periodTo, employerName: d.employerName || '',
    f8: d.f8_gross_total, f9: d.f9_social_contributions, f10_1: d.f10_1_pension || 0, f10_2: d.f10_2_pension_buyin || 0,
    f11: d.f11_net, f12: d.f12_withholding_tax, f13: d.f13_expenses_total, allowancesIncluded, source, foreign,
    before, applied: certTerms(period)
  };
}
// Back to estimates. Values the user changed after applying the certificate are kept.
function removeCertificate(period) {
  const c = period.certificate;
  period.certificate = null;
  if (c && c.before && c.applied) for (const k of ['from', 'to', 'label', 'bvg']) if (period[k] === c.applied[k]) period[k] = c.before[k];
  if (c && c.foreign && c.before?.currency && period.currency === c.applied?.currency) for (const k of ['currency', 'currencyCode', 'rate', 'rateSource']) period[k] = c.before[k];
}
// CHF for 1 unit of the certificate's currency, and its amounts in CHF
const certRate = p => (p.certificate.foreign ? rateOf(p) : 1);
const certInChf = p => { const c = p.certificate, k = certRate(p); return k === 1 ? c : { ...c, f8: c.f8 * k, f9: c.f9 * k, f10_1: c.f10_1 * k, f10_2: c.f10_2 * k, allowancesIncluded: c.allowancesIncluded * k }; };
const certGross = c => Math.max(0, c.f8 - c.allowancesIncluded);
const cents = x => Math.round(x * 100) / 100;
// Full-year salary of a period in CHF: as entered and converted, or annualised from the certificate
const annualOf = p => (p.certificate ? certGross(certInChf(p)) * 12 / Math.max(1, p.to - p.from + 1) : p.annual * rateOf(p));
// A copy of a period without its certificate, with the certificate figures turned into yearly and monthly estimates
function asEstimate(p) {
  if (!p.certificate) return { ...p };
  const n = Math.max(1, p.to - p.from + 1), money = p.certificate.foreign ? {} : { currency: 'CHF', currencyCode: '', rate: null, rateSource: 'user' };
  return { ...p, certificate: null, ...money, pensionMode: 'amount', pensionExtra: 0, annual: cents(certGross(p.certificate) * 12 / n), pension: cents(certInChf(p).f10_1 / n), bonus: 0 };
}

// The entry for a new job, contract or status: same terms as before, starting the month after; one-off amounts are not repeated
function followingPeriod(last, id) {
  const start = last ? asEstimate(last) : { ...defaultState().persons[1].periods[0], annual: 0, pension: 0, pensionMode: 'bvg', nbu: 0, canton: 'FR' };
  return { ...start, id, label: '', bonus: 0, otherContrib: 0, from: last ? Math.min(12, last.to + 1) : 1, to: 12 };
}

/* ---------- Salary and social insurance, per person ---------- */

const periodValid = p => p.from >= 1 && p.to <= 12 && p.from <= p.to;
const periodActive = p => p.status !== 'none' && periodValid(p);

// A period with a certificate: its figures replace every estimate, spread evenly over the months.
function computeCertified(period) {
  const c = certInChf(period), months = period.to - period.from + 1;
  const gross = certGross(c), cashContrib = c.f9 + c.f10_1 + c.f10_2;
  return { id: period.id, status: period.status, from: period.from, to: period.to, months, certified: true,
    gross, ahv: 0, alv: 0, nbu: 0, ktg: 0, pension: c.f10_1, certBuyin: c.f10_2,
    ownEmployerHalf: 0, ownOther: 0, unreimbursed: 0, passThrough: 0,
    deductible: c.f9, cashContrib, net: gross - cashContrib,
    month: { gross: gross / months, contrib: cashContrib / months, passThrough: 0 },
    foreign: null, bonus: { gross: 0, contrib: 0, passThrough: 0 }, extra: { gross: 0, contrib: 0, passThrough: 0 } };
}

function computePeriod(period, social) {
  if (period.certificate) return computeCertified(period);
  const months = period.to - period.from + 1;
  // Conversion to CHF comes first; everything below is in CHF
  const fx = rateOf(period), annual = period.annual * fx, bonus = period.bonus * fx;
  const monthly = annual / 12;                      // annual salary, pro rata to the months
  const gross = annual * months / 12 + bonus;
  const alvBase = Math.min(gross, social.alvCapMonth.v * months); // ceiling pro rata to the period
  const self = isSelfPaid(period.status);
  const ahv = gross * social.ahv.v / 100;
  const alv = alvBase * social.alv.v / 100;
  const employerHalf = gross * (social.ahvTotal.v - social.ahv.v) / 100 + alvBase * (social.alvTotal.v - social.alv.v) / 100;
  const bearsBoth = self && period.employerAdds === 'no';
  const otherOwn = self && fx ? period.otherContrib : 0;   // without a rate the whole entry waits
  const monthPension = period.bvg === 'yes' && fx ? period.pensionMonth ?? period.pension : 0;
  const pension = monthPension * months;
  const r = {
    id: period.id, status: period.status, from: period.from, to: period.to, months, certified: false, certBuyin: 0, gross, ahv, alv, pension,
    nbu: gross * period.nbu / 100,
    ktg: gross * period.ktg / 100,
    ownEmployerHalf: bearsBoth ? employerHalf : 0,      // borne by the person, deducted
    ownOther: bearsBoth ? otherOwn : 0,                 // borne by the person, deducted
    unreimbursed: self && !bearsBoth ? otherOwn : 0,    // cash cost only, not deducted
    passThrough: self && !bearsBoth ? employerHalf : 0  // received and paid on, net zero
  };
  r.deductible = r.ahv + r.alv + r.ownEmployerHalf + r.ownOther;
  r.cashContrib = r.deductible + r.nbu + r.pension + r.ktg + r.unreimbursed;
  r.net = r.gross - r.cashContrib;
  // A regular month. A bonus lands in the last month; other contributions paid as a lump sum stay on their own line.
  const mAlvBase = Math.min(monthly, social.alvCapMonth.v);
  const mHalf = monthly * (social.ahvTotal.v - social.ahv.v) / 100 + mAlvBase * (social.alvTotal.v - social.alv.v) / 100;
  const monthContrib = monthly * (social.ahv.v + period.nbu + period.ktg) / 100 + mAlvBase * social.alv.v / 100
    + monthPension + (bearsBoth ? mHalf : 0);
  const lump = r.ownOther + r.unreimbursed;
  r.month = { gross: monthly, contrib: monthContrib, passThrough: self && !bearsBoth ? mHalf : 0 };
  r.foreign = isForeign(period) ? { code: currencyName(period), month: period.annual / 12, bonus: period.bonus } : null;
  r.bonus = { gross: bonus, contrib: r.cashContrib - lump - monthContrib * months, passThrough: r.passThrough - r.month.passThrough * months };
  r.extra = { gross: 0, contrib: lump, passThrough: 0 };
  return r;
}

function computePerson(input, social) {
  const periods = input.periods.filter(periodActive).map(p => computePeriod(p, social));
  const t = key => sum(periods, p => p[key]);
  const person = {
    id: input.id, name: input.name, periods,
    gross: t('gross'), ahv: t('ahv'), alv: t('alv'), nbu: t('nbu'), ktg: t('ktg'), pension: t('pension'),
    ownEmployerHalf: t('ownEmployerHalf'), ownOther: t('ownOther'), passThrough: t('passThrough'),
    unreimbursed: t('unreimbursed'), deductible: t('deductible'), cashContrib: t('cashContrib'), cashNet: t('net'),
    certBuyin: t('certBuyin'), buyin: input.buyin + t('certBuyin'), certified: periods.some(p => p.certified),
    otherIncome: input.otherIncome, otherDed: input.otherDed, allowances: 0, payrollAllowances: 0,
    monthsWorked: MONTHS.filter((_, i) => periods.some(p => p.from <= i + 1 && p.to >= i + 1)).length
  };
  // A buy-in deducted by the employer (field 10.2) is already out of the net salary
  person.netSalary = person.gross - person.deductible - person.nbu - person.pension - person.certBuyin;

  // Month by month, for the timeline
  person.timeline = MONTHS.map((_, i) => {
    const on = periods.filter(p => p.from <= i + 1 && p.to >= i + 1);
    const ends = on.filter(p => p.to === i + 1 && p.bonus.gross > 0);
    const add = key => sum(on, p => p.month[key]) + sum(ends, p => p.bonus[key]);
    const gross = add('gross'), contrib = add('contrib');
    return { month: i + 1, statuses: on.length ? on.map(p => p.status) : ['none'], hasBonus: ends.length > 0,
      foreign: on.filter(p => p.foreign).map(p => ({ code: p.foreign.code, amount: p.foreign.month + (p.to === i + 1 ? p.foreign.bonus : 0) })), gross, contrib,
      passThrough: add('passThrough'), net: gross - contrib };
  });
  person.extras = {
    gross: sum(periods, p => p.extra.gross), contrib: sum(periods, p => p.extra.contrib),
    passThrough: sum(periods, p => p.extra.passThrough)
  };
  person.extras.net = person.extras.gross - person.extras.contrib;

  // Pillar 3a limit
  const active = input.periods.filter(periodActive);
  const member = active.some(p => p.bvg === 'yes'), nonMember = active.some(p => p.bvg === 'no');
  person.pensionMember = member;
  person.p3aMixed = member && nonMember;
  person.p3aLimit = !active.length ? 0 : member ? social.p3aMember.v
    : Math.min(social.p3aNonMember.v, Math.max(0, person.netSalary) * social.p3aNonMemberPct.v / 100);
  person.p3a = Math.min(input.p3a, person.p3aLimit);
  person.p3aExcess = Math.max(0, input.p3a - person.p3aLimit);
  return person;
}

/* ---------- Address history ---------- */

const CANTON = { ...CANTON_NAMES, OTHER: 'Other Swiss canton', ABROAD: 'Abroad' };
const cantonText = c => ({ OTHER: 'another Swiss canton', ABROAD: 'an address abroad' }[c] || CANTON[c] || 'an unknown canton');

// Address in a month: the first period covering it, otherwise the one covering December.
function addressIn(state, month) {
  const valid = state.residence.periods.filter(periodValid);
  const at = m => valid.find(p => p.from <= m && p.to >= m);
  return at(month) || at(12) || valid.reduce((a, b) => (a && a.to >= b.to ? a : b), null) || { canton: null, commune: '' };
}

// Plain sentence describing gaps, overlaps or reversed months; empty when the year is covered exactly once.
function addressProblem(state) {
  const valid = state.residence.periods.filter(periodValid), out = [];
  const count = MONTHS.map((_, i) => valid.filter(p => p.from <= i + 1 && p.to >= i + 1).length);
  const list = test => MONTHS.filter((_, i) => test(count[i])).join(', ');
  if (valid.length < state.residence.periods.length) out.push('One address ends before it starts and is ignored.');
  if (count.includes(0)) out.push(`No address for ${list(c => c === 0)}.` + (count[11] ? ' The December address is used for these months.' : ' The latest address is used for these months.'));
  if (count.some(c => c > 1)) out.push(`More than one address for ${list(c => c > 1)}. The first in the list is used.`);
  return out.length ? out.join(' ') + ' Change the months so that each month has one address.' : '';
}

// Neutral notes about a person's employment months: two jobs at once and months without work.
function employmentInfo(input) {
  const valid = input.periods.filter(periodValid), out = [];
  const count = MONTHS.map((_, i) => valid.filter(p => p.status !== 'none' && p.from <= i + 1 && p.to >= i + 1).length);
  const list = test => MONTHS.filter((_, i) => test(count[i])).join(', ');
  if (count.some(c => c > 1)) out.push(`More than one job in ${list(c => c > 1)}. All salaries are counted.`);
  if (count.includes(0)) out.push(`No employment in ${list(c => c === 0)}.`);
  return out.join(' ');
}

/* ---------- Children and family allowances ---------- */

// Age in completed years at the end of the given month (only birth month and year are known).
const ageAt = (child, year, month) => Math.floor(((year - child.year) * 12 + month - child.month) / 12);
const bornBy = (child, year, month) => child.year < year || (child.year === year && child.month <= month);

function childAllowance(canton, rank, child, year, month, table) {
  const a = table[canton].v;
  // An age-related change takes effect in the month after the birthday month.
  const elapsed = (year - child.year) * 12 + month - child.month;
  if (a.olderFrom && elapsed > a.olderFrom * 12) return a.older;
  return rank >= 3 ? a.third : a.base;
}

function computeAllowances(state, persons, table, addFlag) {
  const year = state.year, homeIn = month => addressIn(state, month).canton;
  const rows = [], births = [], byPerson = Object.fromEntries(persons.map(p => [p.id, 0])), payroll = Object.fromEntries(persons.map(p => [p.id, 0]));
  // Each fund pays its own part: the first-entitled parent's the main amount, the other parent's the difference.
  // Swiss employers pay it with the salary; people who settle their own contributions get it from the fund (code 1.130).
  const pay = (claim, amount) => { byPerson[claim.person.id] += amount; if (!claim.direct) payroll[claim.person.id] += amount; };
  const children = state.children.filter(c => c.home === 'yes').sort((a, b) => a.year - b.year || a.month - b.month);
  const noParent = new Set(), bothHome = new Set();

  // Each parent's fund in a month: canton and salary of the period that covers it.
  // 'RES' follows the address history. Cantons without loaded amounts do not count.
  const claims = month => persons.map(p => {
    const covering = p.periods.filter(x => periodActive(x) && x.canton !== 'none' && x.from <= month && x.to >= month)
      .map(x => ({ person: p, canton: x.canton === 'RES' ? homeIn(month) : x.canton, salary: annualOf(x), direct: isSelfPaid(x.status) }))
      .filter(x => {
        if (table[x.canton]) return true;
        addFlag('fund-unloaded-' + p.id, `${p.name}: allowance amounts for ${cantonText(x.canton)} are not loaded. ${p.name} is left out of the allowance calculation while living there.`);
        return false;
      }).sort((a, b) => b.salary - a.salary);
    return covering[0] || null;
  }).filter(Boolean);

  // First-entitled parent: allowance canton equal to the child's canton of residence that month, then the higher salary
  const order = month => claims(month).sort((a, b) =>
    (b.canton === homeIn(month)) - (a.canton === homeIn(month)) || b.salary - a.salary);

  children.forEach((child, index) => {
    const rank = index + 1;
    for (let month = 1; month <= 12; month++) {
      if (!bornBy(child, year, month)) continue;
      const elapsed = (year - child.year) * 12 + month - child.month;
      if (elapsed > table.ageLimit.v * 12) {
        addFlag('education-' + child.id, `${child.name}: education allowance not modelled yet (age 16 or over during ${year}).`);
        continue;
      }
      const [first, other] = order(month);
      if (!first) { noParent.add(month); continue; }
      const amount = childAllowance(first.canton, rank, child, year, month, table);
      const second = other ? childAllowance(other.canton, rank, child, year, month, table) : 0;
      const diff = Math.max(0, second - amount);
      if (other && first.canton === homeIn(month) && other.canton === homeIn(month)) bothHome.add(month);
      rows.push({ childId: child.id, month, home: homeIn(month), first: first.person.id, firstCanton: first.canton, amount,
        other: other ? other.person.id : null, otherCanton: other ? other.canton : null, diff, total: amount + diff });
      pay(first, amount);
      if (diff > 0) pay(other, diff);
    }
    // One-off birth allowance
    if (child.year === year) {
      const [first, other] = order(child.month);
      if (!first) return;
      const a = table[first.canton].v.birth, b = other ? table[other.canton].v.birth : 0;
      const amount = Math.max(a, b);
      if (a > 0 && b > 0) addFlag('birth-allowance', 'Birth allowance: confirm with both funds whether the difference between cantons is paid.');
      if (amount > 0) {
        births.push({ childId: child.id, month: child.month, first: first.person.id, canton: a >= b ? first.canton : other.canton, amount });
        pay(a >= b ? first : other, amount);
      }
    }
  });
  if (noParent.size) addFlag('no-allowance', `No allowance computed for ${[...noParent].sort((a, b) => a - b).map(m => MONTHS[m - 1]).join(', ')}: no employed parent with an allowance canton. Check whether you received one.`);

  if (bothHome.size) addFlag('both-home', `Both parents' allowance canton is the child's canton of residence in ${[...bothHome].sort((a, b) => a - b).map(m => MONTHS[m - 1]).join(', ')}. The parent with the higher salary is treated as first-entitled. Confirm with the funds.`);

  const computed = sum(rows, r => r.total) + sum(births, b => b.amount);
  const override = state.household.allowanceOverride;
  const overridden = override !== null && override !== undefined;
  if (overridden) {
    // Spread the received total between the parents as computed, or equally if nothing was computed
    for (const p of persons) {
      payroll[p.id] = computed > 0 ? override * payroll[p.id] / computed : 0;
      byPerson[p.id] = override * (computed > 0 ? byPerson[p.id] / computed : 1 / persons.length);
    }
  }
  return { rows, births, computed, total: overridden ? override : computed, overridden, byPerson, payroll };
}

/* ---------- Taxable income for one tax unit at one level ---------- */

// unit: { persons, share, adults, couple, splitting }. share is applied to child-related amounts.
function computeUnit(level, unit, state, rules, children, fr) {
  const isFed = level === 'ch', individual = unit.individual;
  const inputs = id => state.persons.find(p => p.id === id);
  const costs = unit.persons.map(p => professionalCosts(p, inputs(p.id), rules, fr)), own = !isFed && rules.k; // own: a canton other than Fribourg
  const h = state.household, half = unit.shares.insurance;
  const total = key => sum(unit.persons, p => p[key]);
  const rows = [];
  const add = (key, label, amount, rule) => rows.push({ key, label, amount, rule });

  add('gross', 'Gross salaries and bonus', total('gross'), 'Annual salary for the months worked, plus one-off payments');
  add('allowances', 'Family allowances', total('allowances'), 'Taxable income');
  add('otherIncome', 'Other taxable income', total('otherIncome'), 'As entered');
  add('interest', 'Interest on savings', h.savingsInterest * half, 'As entered');
  const income = sum(rows, r => r.amount);

  add('social', 'AHV/IV/EO and ALV', -total('deductible'), 'Employee share; both halves where you bear them' + (unit.persons.some(p => p.certified) ? '; field 9 of the certificate, which includes NBU' : ''));
  add('nbu', 'Accident insurance (NBU)', -total('nbu'), 'Rate as entered');
  add('pension', 'Pension fund contributions', -total('pension'), 'Actual');
  add('buyin', 'Pension buy-in', -total('buyin'), 'Actual' + (total('certBuyin') > 0 ? ', including field 10.2 of the certificate' : ''));
  add('p3a', 'Pillar 3a', -total('p3a'), 'Up to the legal limit');
  add('commute', 'Commuting', -sum(costs, c => c.commute), rules.commuteMax.v === Infinity ? 'Cost for the year, no maximum' : `Cost for the year, max ${francs(rules.commuteMax.v)} each`);
  add('meals', 'Meals away from home', -sum(costs, c => c.meals), `${rules.mealDay.v} per day, max ${francs(rules.mealMax.v)} each; half with a canteen`);
  add('prof', 'Other professional costs', -sum(costs, c => c.other),
    rules.allInMax ? (rules.allInPct.v ? `${rules.allInPct.v}% of net salary, at most ${francs(rules.allInMax.v)} each, or the actual costs if higher` : `Flat ${francs(rules.allInMax.v)} each for all work costs, or the actual costs if higher`)
      : rules.profMin.v === rules.profMax.v ? `Flat ${francs(rules.profMax.v)} each for a full year`
      : rules.profFix ? `${francs(rules.profFix.v)} plus ${rules.profPct.v}% of net salary, at most ${francs(rules.profMax.v)} each`
      : `${rules.profPct.v}% of net salary, ${francs(rules.profMin.v)} to ${francs(rules.profMax.v)} each for a full year`);

  // Insurance premiums
  const subs = state.household.subsidies, prem = state.household.premiums;
  const minors = children.filter(c => ageAt(c, state.year, 12) < 18).length, young = children.length - minors;
  const insShare = unit.shares.insurance;
  const otherPrem = h.otherPremiums * half + total('ktg');
  if (isFed) {
    // One common limit for all premiums and interest on savings
    const pays = unit.allPersons.some(p => p.pensionMember || p.pension > 0 || p.p3a > 0);
    const [withP, noP] = unit.married ? [rules.insuranceWithPension, rules.insuranceNoPension] : [rules.insuranceSinglePension, rules.insuranceSingleNoPension];
    const cap = ((pays ? withP : noP).v + rules.insuranceChild.v * children.length) * insShare;
    add('insurance', 'Insurance premiums', -Math.min(Math.max(0, prem - subs) * insShare + otherPrem + h.savingsInterest * half, cap),
      `Up to ${francs(withP.v)} if you pay pension fund or 3a contributions, ${francs(noP.v)} if not, plus ${rules.insuranceChild.v} per child`);
    add('otherPrem', 'Other insurance (life, daily sickness)', 0, 'Included in the line above');
    add('savings', 'Deduction for interest on savings', 0, 'Included in the line above');
  } else if (own) {
    // One common limit as at federal level. Jura counts for each spouse whether contributions to pillar 2 or 3a are paid.
    const paying = unit.allPersons.filter(p => p.pensionMember || p.pension > 0 || p.p3a > 0).length, ins = own.ins, no = paying ? 0 : 1;
    const adults = unit.married ? (ins.mixed && paying === 1 ? ins.mixed : ins.m[no]) : ins.s[no], cap = adults + (no && ins.kNo ? ins.kNo : ins.k) * children.length;
    add('insurance', 'Insurance premiums', -Math.min(Math.max(0, prem - subs) + otherPrem + h.savingsInterest, cap), `Premiums and interest you paid or received, at most ${francs(cap)} for your household`);
    add('otherPrem', 'Other insurance (life, daily sickness)', 0, 'Included in the line above');
    add('savings', 'Deduction for interest on savings', 0, 'Included in the line above');
  } else {
    const flat = rules.healthAdult.v * unit.adults + (rules.healthChild.v * minors + rules.healthYoung.v * young) * insShare;
    add('insurance', 'Health insurance', -Math.max(0, flat - subs * insShare),
      `Flat ${francs(rules.healthAdult.v)} per adult, ${francs(rules.healthChild.v)} per child, less subsidies`);
    const maxPrem = unit.married ? rules.otherPremMarried.v * half : rules.otherPremSingle.v, maxInt = unit.married ? rules.interestMarried.v * half : rules.interestSingle.v;
    add('otherPrem', 'Other insurance (life, daily sickness)', -Math.min(otherPrem, maxPrem), `Actual, max ${francs(maxPrem)}`);
    add('savings', 'Deduction for interest on savings', -Math.min(h.savingsInterest * half, maxInt), `Up to the interest received, max ${francs(maxInt)}`);
  }

  // Two-earner deduction, on the lower net earned income
  let twoEarner = 0;
  if (unit.couple) {
    const lower = Math.max(0, Math.min(...unit.persons.map((p, i) => p.netSalary - costs[i].total - (p.buyin - p.certBuyin) - p.p3a + p.payrollAllowances)));
    twoEarner = isFed ? fedTwoEarner(lower, rules) : own ? cantonTwoEarner(own, lower, sum(unit.persons, p => p.netSalary + p.payrollAllowances)) : Math.min(lower, rules.twoEarner.v);
  }
  add('twoEarner', 'Two-earner deduction', -twoEarner, isFed
    ? `${rules.twoEarnerPct.v}% of the lower income, ${francs(rules.twoEarnerMin.v)} to ${francs(rules.twoEarnerMax.v)}`
    : own && own.twoRange ? `${own.twoRange[0]}% of the lower income, ${francs(own.twoRange[1])} to ${francs(own.twoRange[2])}` : own && own.twoPct ? `${own.twoPct}% of both net salaries, at most ${francs(own.two)}` : `Flat ${francs(rules.twoEarner.v)}`);

  const care = sum(children, c => bornBy(c, state.year - rules.childcareAge.v, 0) ? 0 : Math.min(c.childcare, rules.childcareMax.v));
  add('childcare', 'Childcare', -care * unit.shares.childcare, `Actual, max ${francs(rules.childcareMax.v)} per child under ${rules.childcareAge.v}`);
  add('training', 'Training and further education', -sum(unit.persons, p => Math.min(inputs(p.id).training, rules.trainingMax.v)), `Actual, max ${francs(rules.trainingMax.v)} each; not first training`);
  add('otherDed', 'Other deductions', -total('otherDed'), 'As entered');

  // Net income (Fribourg code 4.910). Medical costs, donations and the child deduction are measured against it.
  const net = sum(rows, r => r.amount), ofNet = pct => Math.max(0, net) * pct / 100;
  add('medical', 'Medical and dental costs', -Math.max(0, h.medical * half - ofNet(rules.medicalPct.v)), `Paid by you, only the part above ${rules.medicalPct.v}% of net income`);
  add('donations', 'Donations', h.donations >= rules.donationMin.v ? -Math.min(h.donations * half, ofNet(rules.donationPct.v)) : 0, `From ${rules.donationMin.v}, max ${rules.donationPct.v}% of net income`);
  if (isFed) {
    add('married', 'Married couple deduction', unit.married && !individual ? -rules.married.v : 0, `Flat ${francs(rules.married.v)}`);
    const each = individual ? rules.individualChild.v : rules.child.v;
    add('child', 'Child deduction', -each * children.length * unit.shares.child, `${francs(each)} per child at 31 December`);
  } else if (own) {
    const running = sum(rows, r => r.amount), wealth = h.assets - h.debts;
    const s = cantonSocial(rules, { inc: running, married: unit.married, family: unit.splitting, kids: children.map(c => ({ age: ageAt(c, state.year, 12), care: bornBy(c, state.year - rules.childcareAge.v, 0) ? 0 : Math.min(c.childcare, rules.childcareMax.v) })),
      rent: h.rent, wealth, taxableWealth: cantonWealthTaxable(rules, wealth, unit.married, unit.splitting, children.length).taxable });
    add('married', 'Personal deductions and reliefs', -sum(s.parts, x => x[1]), s.parts.map(([label, amount]) => `<span>${label}</span> ${francs(amount)}`).join('<br>') || 'None; the lower rate applies instead');
    add('child', 'Child deduction', -s.child, s.child ? [...new Set(s.each)].map(francs).join(' / ') + ' per child' : 'Taken off the tax instead');
    const left = Math.max(0, sum(rows, r => r.amount));
    return { ids: unit.persons.map(p => p.id), income, netIncome: net, rows, taxable: own.exact ? left : floor100(left), exact: !!own.exact };
  } else {
    const [most, full] = (unit.splitting ? rules.lowFamily : rules.lowSingle).v, low = Math.min(Math.max(0, net), Math.max(0, most - rules.lowCut.v * Math.max(0, Math.ceil((net - full) / 1000 - 1e-9))));
    if (low > 0) add('married', 'Personal deductions and reliefs', -low, `<span>Relief for low incomes</span> ${francs(low)}`);
    else add('married', 'Married couple deduction', 0, 'None; the lower rate applies instead');
    const list = frChildDeductions(children.length, net, rules);
    add('child', 'Child deduction', -sum(list, x => x) * unit.shares.child,
      `${francs(rules.child.v)} per child, down to ${francs(rules.childFloor.v)} at higher incomes`);
  }
  const taxable = floor100(sum(rows, r => r.amount));
  return { ids: unit.persons.map(p => p.id), income, netIncome: net, rows, taxable };
}

// Splits the household into tax units according to the parameter "taxUnit" of a level.
function taxUnits(state, persons, rules, hasChildren) {
  const married = state.household.civil === 'married';
  const soloParent = !married && hasChildren && state.household.soloParent === 'yes';
  if (married && rules.taxUnit === 'individual') {
    return persons.map((p, i) => {
      const s = r => (i === 0 ? r.v : 100 - r.v) / 100;
      return { persons: [p], allPersons: persons, adults: 1, married, individual: true, couple: false, splitting: false,
        shares: { child: s(rules.childSplit), childcare: s(rules.childcareSplit), insurance: s(rules.insuranceSplit) } };
    });
  }
  return [{ persons, allPersons: persons, adults: persons.length, married, individual: false, couple: married,
    splitting: married || soloParent, shares: { child: 1, childcare: 1, insurance: 1 } }];
}

/* ---------- Flags: everything the user still has to confirm ---------- */

function collectFlags(state, persons, children, addFlag, params) {
  const edited = state.edited || {}, r = state.residence, year = state.year, names = persons.map(p => p.name);
  const range = p => (p.from === p.to ? MONTHS[p.from - 1] : `${MONTHS[p.from - 1]} to ${MONTHS[p.to - 1]}`);
  if (params.allowances.FR.status === 'confirm') addFlag('allowance-amounts', `Family allowance amounts for ${year} are copied from 2026. Compare them with your payslips.`);
  if (params.social.ahv.status !== 'verified') addFlag('social-rates', `Social insurance rates and pillar 3a limits for ${year} are assumed to be the same as 2026. Compare them with your payslips.`);
  const problem = addressProblem(state), dec = addressIn(state, 12), inFR = dec.canton === 'FR';
  const taxOffice = inFR ? 'the Fribourg tax office (SCC)' : 'your cantonal tax office';
  if (problem) addFlag('addresses', 'Addresses: ' + problem);
  if (inFR) {
    if (!edited['residence.coef'] && knownCoef(year, dec.commune) !== state.residence.coef && dec.commune.trim()) addFlag('coefficient', `Communal coefficient: ${state.residence.coef}% is only an example. Enter the ${year} one for ${dec.commune.trim() || 'your commune'}.`);
    if (year >= 2026) addFlag('fr-rules', `Fribourg deductions and rates are those of the 2025 tax instructions. Compare them with the ${year} instructions when they are out.`);
    if (state.household.premiums > 0 && !edited['household.subsidies'] && state.household.subsidies === 0) addFlag('subsidies', 'Did you receive a health premium reduction from the canton? It lowers the Fribourg health insurance deduction. Enter the amount, or tick this if you received none.');
    if (new Set(r.periods.filter(p => periodValid(p) && p.canton === 'FR').map(p => p.commune.trim().toLowerCase())).size > 1)
      addFlag('moved-fr', 'Moved within Fribourg: the tool uses the commune at 31 December for the whole year. Confirm with the tax office (SCC).');
  } else if (isReady(dec.canton)) {
    const c = dec.canton, name = CANTON[c], commune = dec.commune.trim() || 'your commune';
    addFlag('canton-estimate', `The tax of the canton of ${name} is an estimate. Its rules match the federal tax calculator, but no complete tax return of this canton has been compared.`);
    if (!edited['residence.coef'] && knownCoef(year, dec.commune, c) !== r.coef) addFlag('coefficient', `Communal rate: ${r.coef}% is only an example. Choose your commune or enter its ${year} rate.`);
    if (c === 'VS' && !edited['residence.index'] && knownIndex(year, dec.commune) === null) addFlag('index', `Valais: the index of ${commune} is not in this tool yet. The highest one, ${VS_MAX_INDEX}%, is used, so the communal tax may be too low. Enter the right one with your address.`);
    if (c === 'VS' || c === 'SO') addFlag('head-tax', `Some communes add a small personal tax per adult (up to ${c === 'VS' ? 24 : 50} francs). It is not included.`);
    if (c === 'ZG' && !(state.household.rent > 0)) addFlag('rent', 'Zug deducts 30% of your rent, up to 10\u2019800. Enter the rent under Health insurance and rent, or tick this if you own your home.');
    if (c === 'BE' && state.household.civil !== 'married') addFlag('own-household', 'Bern gives single people with their own household 2\u2019400 more. The tool counts it. Confirm you do not share your home.');
    if (['AG', 'BE', 'BS', 'VS'].includes(c) && state.household.assets - state.household.debts > 1000000) addFlag('wealth-cap', `${name} can lower a wealth tax that is high compared with your income. This is not included.`);
    if (new Set(r.periods.filter(p => periodValid(p) && p.canton === c).map(p => p.commune.trim().toLowerCase())).size > 1) addFlag('moved-canton', 'Moved within the canton: the tool uses the commune at 31 December for the whole year. Confirm with the tax office.');
  } else if (dec.canton in CANTON_RULES) addFlag('canton-missing', `The tables for ${cantonText(dec.canton)} are read only when Frankli runs on your own computer with its local server. The totals show federal tax only.`);
  else addFlag('canton-missing', `Cantonal and communal tax are not available yet for ${cantonText(dec.canton)}. The totals show federal tax only.`);
  const valid = r.periods.filter(periodValid);
  if (valid.some(p => p.canton === 'ABROAD')) addFlag('abroad', 'You lived abroad for part or all of the year. The tool taxes the whole year as if you lived in Switzerland. Confirm with the tax office which months count.');
  if (r.askMove && r.periods.length === 1) addFlag('ask-move', 'You said you moved during the year. Add your earlier address with its months.');

  state.persons.slice(0, persons.length).forEach((input, i) => {
    const p = persons[i], name = names[i];
    if (input.church === 'yes') addFlag('church-' + input.id, `${name} is a church member. Church tax is not included.`);
    if (input.periods.some(x => !periodValid(x))) addFlag('dates-' + input.id, `${name}: one employment period ends before it starts and is ignored. Correct the months.`);
    for (const x of input.periods.filter(periodActive)) {
      if (isSelfPaid(x.status)) {
        if (x.canton === 'RES') addFlag('residence-fund', 'Self-paid months: the tool assumes the compensation office of your canton of residence in each month. Confirm.');
        else if (x.canton !== 'none' && MONTHS.some((_, m) => x.from <= m + 1 && x.to >= m + 1 && addressIn(state, m + 1).canton !== x.canton))
          addFlag('office-' + x.id, `${name}: you chose ${CANTON[x.canton]} for the self-paid contributions in ${range(x)}, but did not live there the whole time. Confirm the compensation office.`);
        if (x.certificate) { /* the certificate figures replace the self-paid estimate */ }
        else if (x.employerAdds === 'no') addFlag('employer-half', `Confirm with ${taxOffice} that the employer half you paid yourself is deductible.`);
        else if (x.otherContrib > 0) addFlag('unreimbursed-' + x.id, `${name}: ${francs(x.otherContrib)} of other contributions was not reimbursed. It lowers your cash income but is not deducted from tax. Ask ${taxOffice} whether it can be.`);
        if (x.status === 'eu' && x.bvg === 'no') addFlag('eu-bvg-' + x.id, `${name}: no pension fund with an EU/EFTA employer. It is normally required; check with the employer.`);
        if (x.status === 'noneu' && x.bvg === 'no') addFlag('3a-anobag-' + x.id, `${name}: ANobAG without a pension fund. Confirm the higher pillar 3a limit (20% of net earned income) applies.`);
      }
      const entry = `${name}, ${x.label.trim() || range(x)}`;
      if (isForeign(x) && (!x.certificate || x.certificate.foreign)) {
        const cur = currencyName(x);
        // The rate is part of the id, so a tick does not carry over to a changed rate
        if (!rateOf(x)) addFlag('fx-missing-' + x.id, `${entry}: enter the exchange rate for ${cur}. The entry counts as CHF 0 until then.`);
        else if (x.rateSource === 'auto') addFlag(`fxauto-${x.id}-${x.currency}-${x.rate}`, `Salary of ${entry} converted at a provisional rate of ${x.rate} CHF per ${cur}. Confirm the rate with your tax office or compensation office.`);
        else addFlag(`fx-${x.id}-${x.currency}-${x.rate.toFixed(8)}`, `Salary of ${entry} converted at ${Number(x.rate.toFixed(8))} CHF per ${cur}. Confirm the rate with your tax office or compensation office.`);
      }
      if (x.bvg === 'yes' && !x.certificate) {
        const est = pensionOf(x, input.birthYear, year, params);
        if (x.pensionMode === 'bvg') addFlag('pension-bvg-' + x.id, `Pension of ${entry}: legal minimum only. The real contribution is usually higher; take it from the payslip.`);
        else if (x.pensionMode === 'eth') addFlag('pension-eth-' + x.id, `Pension of ${entry}: estimated with the EPFL / ETH Domain standard plan. Compare with the payslip; management plans and voluntary contributions differ.`);
        if (est.missing) addFlag('pension-missing-' + x.id, `Pension of ${entry}: ${est.note}`);
        if (isPensionEstimate(x) && !edited[input.id + '.birthYear']) addFlag('birth-year-' + input.id, `Enter the year of birth of ${name}: the pension estimate depends on age.`);
      }
      if (x.bvg === 'yes' && (x.certificate ? x.certificate.f10_1 === 0 : x.pensionMode === 'amount' && x.pension === 0)) addFlag('pension-zero-' + x.id, `${name}: pension fund member in ${range(x)}, but the contribution is 0. Check the payslip or certificate.`);
      if (x.certificate) {
        const c = x.certificate, months = certificateMonths(c.from, c.to, year);
        if (c.f12 > 0) addFlag('withholding-' + x.id, `${name}: Withholding tax was deducted; it is credited against your tax, not modelled here (CHF ${francs(c.f12)}).`);
        if (c.year && c.year !== year) addFlag('cert-year-' + x.id, `${name}: the salary certificate for ${range(x)} is for ${c.year}, not ${year}. Check that you used the right one.`);
        if (months && (months.from !== x.from || months.to !== x.to)) addFlag('cert-months-' + x.id, `${name}: the certificate covers ${range(months)}, but the entry says ${range(x)}. Correct one of them.`);
      } else if (x.ktg > 0) addFlag('ktg', 'Daily sickness insurance (KTG) is counted with your other insurance premiums, up to their maximum. It is not part of the net salary on the certificate.');
    }
    const act = input.periods.filter(periodActive);
    if (act.length && MONTHS.some((_, m) => !act.some(x => x.from <= m + 1 && x.to >= m + 1)))
      addFlag('part-year-' + input.id, `${name} did not work the whole year. The flat amount for other professional costs is reduced to the months worked; the tax office decides the exact reduction.`);
    if (p.certBuyin > 0 && input.buyin > 0) addFlag('buyin-double-' + input.id, `${name}: a buy-in of ${francs(p.certBuyin)} comes from the salary certificate and ${francs(input.buyin)} was entered by hand. Confirm these are two different payments.`);
    if (p.p3aMixed) addFlag('3a-mixed-' + input.id, `${name}: part-year pension fund membership. Confirm which 3a limit applies; ${francs(p.p3aLimit)} is used.`);
    if (p.p3aExcess > 0) addFlag('3a-excess-' + input.id, `${name}: ${francs(p.p3aExcess)} paid into pillar 3a is above the limit of ${francs(p.p3aLimit)} and is not deducted.`);
  });

  for (const c of state.children) {
    if (!bornBy(c, year, 12)) continue;
    if (c.home !== 'yes') { addFlag('away-' + c.id, `${c.name} does not live in the household. No allowance, childcare or child deduction is counted; check who may claim them.`); continue; }
    const age = ageAt(c, year, 12);
    if (age === 14 && c.childcare > 0) addFlag('care14-' + c.id, `${c.name} turned 14 in ${year}. Only childcare costs before the 14th birthday count.`);
    if (c.year === year) {
      const who = persons.find(p => p.id === c.leave);
      if (who) addFlag('leave-' + who.id, `Confirm ${who.name}'s employment dates` + {
        yes: '.', no: '. Pay was reduced during maternity leave: enter those months as a separate period with the salary actually paid.',
        unsure: ' and whether full salary continued during maternity leave.' }[c.leavePay]);
      else if (c.leave === 'unsure') addFlag('leave-unsure', `Which parent took maternity leave for ${c.name}? Confirm that person's salary during the leave.`);
    }
  }
  if (sum(children, c => c.childcare) > 0 && persons.some(p => p.gross <= 0)) addFlag('care-work', 'Childcare costs count when they are needed for work, training or illness. One of you has no salary; confirm the deduction applies.');
}

/* ---------- Main entry point ---------- */

function computeTax(entered, params = PARAMS[entered.year]) {
  const state = { ...entered, persons: entered.persons.map(p => ({ ...p, periods: p.periods.map(x => resolvePeriod(x, p, entered.year, params)) })) };
  const flags = [];
  const addFlag = (id, text) => { if (!flags.some(f => f.id === id)) flags.push({ id, text }); };
  const married = state.household.civil === 'married';
  const { ch, fr, social, allowances: table } = params;

  // Everything is computed per person first
  const inputs = married ? state.persons : state.persons.slice(0, 1);
  const persons = inputs.map(p => computePerson(p, social));

  // Children who count at 31 December
  const children = state.children
    .filter(c => c.home === 'yes' && bornBy(c, state.year, 12) && (ageAt(c, state.year, 12) < 18 || c.education === 'yes'))
    .sort((a, b) => a.year - b.year || a.month - b.month);

  collectFlags(state, persons, children, addFlag, params);
  const allowances = computeAllowances(state, inputs, table, addFlag);
  persons.forEach(p => { p.allowances = allowances.byPerson[p.id]; p.payrollAllowances = allowances.payroll[p.id]; });

  // Federal
  const fedUnits = taxUnits(state, persons, ch, children.length > 0).map(u => {
    const res = computeUnit('ch', u, state, ch, children, isReady(addressIn(state, 12).canton) && addressIn(state, 12).canton !== 'FR' ? { code: '' } : fr);
    if (!u.splitting && !ch.tariffSingle) return Object.assign(res, { taxBefore: null, credit: null, tax: null });
    res.taxBefore = fedTariff(res.taxable, u.splitting ? 'married' : 'single', ch);
    const credit = u.splitting || u.individual ? ch.childCredit.v * children.length * u.shares.child : 0;
    res.credit = Math.min(res.taxBefore, credit);
    const after = res.taxBefore - res.credit;
    res.tax = after < ch.minTax.v ? 0 : after;
    return res;
  });
  const fedAvailable = fedUnits.every(u => u.tax !== null);
  const fed = key => (fedAvailable ? sum(fedUnits, u => u[key]) : null);
  const federal = { taxUnit: ch.taxUnit, available: fedAvailable, units: fedUnits, taxable: sum(fedUnits, u => u.taxable),
    taxBefore: fed('taxBefore'), credit: fed('credit'), tax: fed('tax') };

  // Canton and commune at 31 December
  const home = addressIn(state, 12), code = home.canton, available = isReady(code), rules = code === 'FR' ? fr : params.cantons[code] || fr;
  const coef = state.residence.coef, index = state.residence.index ?? VS_MAX_INDEX, kids = children.length;
  const canUnits = !available ? [] : taxUnits(state, persons, rules, kids > 0).map(u => {
    const res = computeUnit('canton', u, state, rules, children, rules);
    return Object.assign(res, code === 'FR' ? frTax(res.taxable, u.splitting, coef, fr) : cantonIncomeTax(rules, res.taxable, { married, family: u.splitting, kids, coef, index }));
  });
  const part = key => (available ? sum(canUnits, u => u[key]) : null);
  const canton = { code, available, commune: home.commune, taxUnit: rules.taxUnit, units: canUnits, rules: available ? rules : null,
    taxable: part('taxable'), base: part('base'), cantonal: part('cantonal'), communal: part('communal') };
  // Wealth tax: one household amount, only at cantonal and communal level. A few communes have their own rate for it.
  const wealthCoef = state.edited['residence.coef'] ? coef : byYear(CANTON_DATA.communeWealth, code, home.commune, state.year) ?? coef, family = !!canUnits[0] && taxUnits(state, persons, rules, kids > 0)[0].splitting;
  canton.wealth = !available ? null : code === 'FR' ? frWealth(state.household.assets - state.household.debts, married || kids > 0, coef, fr)
    : cantonWealthTax(rules, state.household.assets - state.household.debts, { married, family, kids, coef: wealthCoef, income: canton.taxable });
  if (available) canton.wealth.coef = wealthCoef;
  // Personal tax: a fixed amount per adult or per household
  const head = available && rules.k?.head;
  canton.head = { cantonal: 0, communal: 0 };
  if (head) canton.head[head[2] === 'commune' ? 'communal' : 'cantonal'] = head[0] * (head[1] === 'adult' ? persons.length : 1);
  canton.rate = !available ? null : canton.taxable > 0 ? canton.base / canton.taxable * 100 : 0;
  if (available) { canton.totalCantonal = canton.cantonal + canton.wealth.cantonal + canton.head.cantonal; canton.totalCommunal = canton.communal + canton.wealth.communal + canton.head.communal; }

  // Flags that depend on the results
  if (persons.some(p => p.gross / Math.max(1, sum(p.periods, x => x.months)) > social.alvCapMonth.v && p.nbu > 0))
    addFlag('nbu-ceiling', 'NBU is charged on the full salary entered. If your insurer applies a salary ceiling, lower the rate to match your payslips.');
  if (allowances.overridden) addFlag('override', `The allowance total you entered (${francs(allowances.total)}) replaces the computed ${francs(allowances.computed)}. Check it against the fund statements.`);
  if (!married) {
    if (children.length) addFlag('single-children', state.household.soloParent === 'yes'
      ? (code === 'FR' || !available ? 'Single parent: the married tariff, the child credit and the Fribourg 50% rate rule are applied. Confirm you meet the conditions.' : 'Single parent: the family rates of the federal tax and of your canton are applied. Confirm you meet the conditions.')
      : 'Single with children: the full child deductions are counted for you, without the child credit. Confirm how both parents share them.');
  }

  if (!fedAvailable) addFlag('federal-missing', `The federal tariff for single people is not loaded for ${state.year}. The total leaves out federal tax.`);

  // The total adds up only what is available; null when nothing is
  const total = !fedAvailable && !available ? null : (federal.tax || 0) + (available ? canton.totalCantonal + canton.totalCommunal : 0);
  const income = sum(persons, p => p.gross + p.allowances + p.otherIncome) + state.household.savingsInterest;
  return { year: state.year, persons, children, allowances, federal, canton, income, total, avgRate: total === null ? null : income > 0 ? total / income * 100 : 0, flags };
}

// The Fribourg return line by line: [code, name, Person A, Person B] or [code, name, household]. Whole francs, as in FriTax.
function formSheet(entered, r) {
  const u = r.canton.units[0];
  if (!u || r.canton.code !== 'FR' || r.canton.units.length > 1) return null;
  const fr = PARAMS[entered.year].fr, row = k => -u.rows.find(x => x.key === k).amount, n = x => Math.round(x) || 0;
  const costs = r.persons.map(p => professionalCosts(p, entered.persons.find(x => x.id === p.id), fr, fr));
  const each = fn => r.persons.map((p, i) => n(fn(p, costs[i])));
  const h = entered.household, w = r.canton.wealth;
  const lines = [
    ['1.110', 'Net salary, main job', each(p => p.netSalary + p.payrollAllowances)],
    ['1.130', 'Allowances not paid by the employer', each(p => p.allowances - p.payrollAllowances)],
    ['2.110', 'Commuting', each((p, c) => c.commute)],
    ['2.120', 'Meals away from home', each((p, c) => c.meals)],
    ['2.130', 'Other professional costs', each((p, c) => c.other)],
    ['2.510', 'Two-earner deduction', [n(row('twoEarner'))]],
    ['3.210', 'Accounts and securities, income', [n(h.savingsInterest)]],
    ['3.210', 'Accounts and securities, wealth at 31 December', [n(h.assets)]],
    ['3.410', 'Other income', [n(sum(r.persons, p => p.otherIncome))]],
    ['4.110', 'Health insurance, flat amount less premium reduction', [n(row('insurance'))]],
    ['4.120', 'Other insurance premiums', [n(row('otherPrem'))]],
    ['4.130', 'Pillar 3a', each(p => p.p3a)],
    ['4.140', 'Pension buy-in paid privately', each(p => p.buyin - p.certBuyin)],
    ['4.150', 'Deduction for interest on savings', [n(row('savings'))]],
    ['4.380', 'Childcare', [n(row('childcare'))]],
    ['4.420', 'Training and further education', each(p => Math.min(entered.persons.find(x => x.id === p.id).training, fr.trainingMax.v))],
    ['4.910', 'Net income', [n(u.netIncome)], true],
    ['5.110', 'Medical costs', [n(row('medical'))]],
    ['5.120', 'Donations', [n(row('donations'))]],
    ['6.110', 'Children', [n(row('child'))]],
    ['\u2013', 'Relief for low incomes', [n(row('married'))]],
    ['7.110', 'Deduction on wealth', [n(Math.min(w.deduction, w.net))]],
    ['7.910', 'Taxable income', [u.taxable], true]
  ];
  return lines.filter(l => l[3] || l[2].some(x => x !== 0)).map(([code, label, values, total]) => ({ code, label, values, total: !!total, split: values.length > 1 }));
}

// Illustration of federal individual taxation: same engine, different tax unit.
function previewIndividual(state, params = PARAMS[state.year]) {
  if (!params.ch.tariffSingle || !params.ch.individualChild) return null; // not loaded for this year
  return computeTax(state, { ...params, ch: { ...params.ch, taxUnit: 'individual' } }).federal;
}

// One tax year of an invented family. Amounts are examples; EXAMPLE_FIELDS lists the ones to replace.
function defaultState() {
  const period = o => ({ label: '', status: 'swiss', from: 1, to: 12, currency: 'CHF', currencyCode: '', rate: null, rateSource: 'user', annual: 0, bonus: 0, canton: 'FR', bvg: 'yes', pensionMode: 'bvg', pension: 0, pensionExtra: 0, workload: 100, pensionPct: null, pensionInsured: null, nbu: 0, ktg: 0, employerAdds: 'yes', otherContrib: 0, certificate: null, ...o });
  const person = (id, name, periods) => ({ id, name, birthYear: 1990, church: 'none', commuteMode: 'cost', commute: 0, commuteKm: 0, commuteDays: 220, mealDays: 0, canteen: 'no', p3a: 0, buyin: 0, training: 0, otherIncome: 0, otherDed: 0, periods });
  return {
    year: 2026, nextId: 10, copiedFrom: null,
    household: { civil: 'married', soloParent: 'no', premiums: 12000, subsidies: 0, otherPremiums: 0, medical: 0, donations: 0, rent: 0, savingsInterest: 0, assets: 0, debts: 0, allowanceOverride: null },
    residence: { coef: 80, index: null, askMove: false, periods: [{ id: 'a1', from: 1, to: 12, canton: 'FR', commune: 'Fribourg' }] },
    persons: [
      person('personA', 'Person A', [
        period({ id: 'p1', label: 'First job', from: 1, to: 6, annual: 84000, pension: 350, nbu: 1 }),
        period({ id: 'p2', label: 'New job', from: 7, to: 12, annual: 90000, pension: 380, nbu: 1 })
      ]),
      person('personB', 'Person B', [
        period({ id: 'p3', from: 1, to: 12, annual: 48000, workload: 60, pension: 150, nbu: 1 })
      ])
    ],
    children: [
      { id: 'c1', name: 'Older child', year: 2018, month: 3, home: 'yes', education: 'yes', childcare: 0, leave: 'unsure', leavePay: 'unsure' },
      { id: 'c2', name: 'Younger child', year: 2022, month: 8, home: 'yes', education: 'yes', childcare: 6000, leave: 'unsure', leavePay: 'unsure' }
    ],
    edited: {}, confirmed: {}, examples: {}
  };
}
// Everything the page saves: one entry per tax year, and the year on screen.
const defaultStore = () => ({ v: 2, year: 2026, years: { 2026: defaultState() } });
// Shows a year. The first time, it starts as a copy of the other year's entries.
function openYear(store, year) {
  if (!store.years[year]) {
    const copy = Object.assign(JSON.parse(JSON.stringify(store.years[store.year])), { year, copiedFrom: store.year, confirmed: {} });
    // A certificate belongs to one year: the copy starts from estimates based on it
    for (const p of copy.persons) {
      // Exchange rates differ by year: back to the federal rate, or empty for other currencies
      p.periods = p.periods.map(asEstimate).map(x => withRate({ ...x, rate: null, rateSource: hasFederalRate(x) ? 'auto' : 'user' }, PARAMS[year]));
    }
    store.years[year] = copy;
  }
  store.year = year;
  return store.years[year];
}
const EXAMPLE_PENSION = { p1: 450, p2: 450, p3: 400 }; // the examples of the first version, still found in old saves
const EXAMPLE_FIELDS = ['personA.birthYear', 'personB.birthYear', 'p1.annual', 'p1.pension', 'p1.nbu', 'p2.annual', 'p2.pension', 'p2.nbu', 'p3.annual', 'p3.pension', 'p3.nbu',
  'c1.year', 'c1.month', 'c1.childcare', 'c2.year', 'c2.month', 'c2.childcare', 'household.premiums'];

/* ---------- Copying from the year before ---------- */

// What can be taken over, part by part. h: household fields, p: fields of each person, c: fields of each child.
const COPY_PARTS = {
  people: { h: ['civil', 'soloParent'], p: ['name', 'birthYear', 'church'], c: ['name', 'year', 'month', 'home', 'education'] },
  premiums: { h: ['premiums', 'subsidies', 'otherPremiums', 'rent'] },
  care: { c: ['childcare'] },
  travel: { p: ['commuteMode', 'commute', 'commuteKm', 'commuteDays', 'mealDays', 'canteen'] },
  medical: { h: ['medical', 'donations'] },
  pension: { p: ['p3a', 'buyin'] },
  wealth: { h: ['assets', 'debts', 'savingsInterest'] },
  other: { p: ['training', 'otherIncome', 'otherDed'] },
  jobs: {}, address: {}
};
const sameChild = (list, c) => list.find(x => x.id === c.id) || list.find(x => x.year === c.year && x.month === c.month);
const decemberJobs = p => p.periods.filter(x => periodActive(x) && x.to === 12);
// The rows a part consists of: [object in the old year, object in the new year, field names]. Children who are missing in the new year have no second object.
function copyPairs(from, to, part) {
  const { h = [], p = [], c = [] } = COPY_PARTS[part];
  return [...(h.length ? [[from.household, to.household, h, 'household', 'household']] : []), ...(p.length ? from.persons.map((x, i) => [x, to.persons[i], p, x.id, to.persons[i].id]) : []),
    ...(c.length ? from.children.map(x => { const y = sameChild(to.children, x); return [x, y || null, c, x.id, y?.id]; }) : [])];
}
const jobFacts = x => { const { id, from, to, label, bonus, otherContrib, rate, certificate, ...rest } = asEstimate(x); return JSON.stringify(rest); };
// True when copying this part would change nothing
function copySame(from, to, part) {
  if (part === 'address') { const a = addressIn(from, 12), list = to.residence.periods; return list.every(x => x.canton === a.canton && communeName(x.canton, x.commune) === communeName(a.canton, a.commune)); }
  if (part === 'jobs') return from.persons.every((p, i) => { const a = decemberJobs(p), b = to.persons[i].periods; return a.length === b.length && a.every((x, k) => b[k].from === 1 && b[k].to === 12 && jobFacts(x) === jobFacts(b[k])); });
  return copyPairs(from, to, part).every(([a, b, fields]) => (b ? fields.every(f => a[f] === b[f]) : part !== 'people'));
}
// Copies the chosen parts into the later year. A value that was only an example stays marked as one.
function copyParts(from, to, parts) {
  const mark = (oldKey, newKey) => {
    const example = (EXAMPLE_FIELDS.includes(oldKey) || from.examples[oldKey]) && !from.edited[oldKey];
    if (example) { delete to.edited[newKey]; to.examples[newKey] = true; } else { to.edited[newKey] = true; delete to.examples[newKey]; }
  };
  for (const part of Object.keys(COPY_PARTS).filter(x => parts.includes(x))) {
    for (const [a, b, fields, oldId, newId] of copyPairs(from, to, part)) {
      if (b) fields.forEach(f => { if (a[f] === b[f] && !from.edited[`${oldId}.${f}`]) return; b[f] = a[f]; mark(`${oldId}.${f}`, `${newId}.${f}`); });
      else if (part === 'people') { const id = 'c' + to.nextId++; to.children.push({ ...a, id }); ['year', 'month', 'childcare'].forEach(f => mark(`${oldId}.${f}`, `${id}.${f}`)); }
    }
    if (part === 'jobs') from.persons.forEach((p, i) => {
      to.persons[i].periods = decemberJobs(p).map(x => {
        const id = 'p' + to.nextId++, job = asEstimate(x);
        ['annual', 'nbu', 'pension', 'canton'].forEach(f => mark(`${x.id}.${f}`, `${id}.${f}`)); if (x.certificate) { to.edited[id + '.annual'] = true; delete to.examples[id + '.annual']; }
        return withRate({ ...job, id, from: 1, to: 12, bonus: 0, otherContrib: 0, rate: null, rateSource: hasFederalRate(job) ? 'auto' : 'user' }, PARAMS[to.year]);
      });
    });
    if (part === 'address') {
      const a = addressIn(from, 12), id = 'a' + to.nextId++, own = from.edited['residence.coef'];
      to.residence.periods = [{ ...a, id, from: 1, to: 12 }];
      for (const f of ['coef', 'index']) { delete to.edited['residence.' + f]; to.residence[f] = from.residence[f]; if (own && f === 'coef') to.edited['residence.coef'] = true; }
      syncCoef(to);
    }
  }
}

// Rebuilds one clean tax year from saved or pasted data, and converts older formats (one address, monthly salaries). Unknown or invalid values fall back to defaults.
function cleanState(raw, taxYear = 2026) {
  const base = defaultState();
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const num = (x, d, max = 1e9) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : d);
  const int = (x, d, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
  const pick = (x, list, d) => (list.includes(x) ? x : d);
  const text = (x, d) => (typeof x === 'string' ? x.slice(0, 60) : d);
  const seen = new Set();
  let next = 10;
  const newId = (x, prefix) => {
    let id = typeof x === 'string' && new RegExp('^' + prefix + '\\d{1,6}$').test(x) && !seen.has(x) ? x : null;
    if (id) next = Math.max(next, Number(id.slice(1)) + 1);
    seen.add(id);
    return id;
  };
  const r = obj(raw), h = obj(r.household), res = obj(r.residence);
  const old = !Array.isArray(res.periods);
  // First format: one address without months. Its self-paid periods named the home canton directly.
  const addresses = old ? [{ id: 'a1', from: 1, to: 12, canton: res.canton, commune: res.commune }] : res.periods.slice(0, 24).map(obj);
  const fund = x => (old && isSelfPaid(x.status) && x.canton === (res.canton || 'FR') ? 'RES' : x.canton);
  const yesNo = ['yes', 'no'];
  // Saves without a pension mode: an amount the user entered stays an amount; untouched examples and blanks become estimates
  const pensionMode = (x, personIndex) => {
    if (Object.hasOwn(PENSION_MODES, x.pensionMode)) return x.pensionMode;
    const key = x.id + '.pension', amount = num(x.pension, 0);
    const example = amount === EXAMPLE_PENSION[x.id] || (obj(r.examples)[key] === true && Object.values(EXAMPLE_PENSION).includes(amount));
    return obj(r.edited)[key] === true || (amount > 0 && !example) ? 'amount' : personIndex === 1 && example ? 'eth' : 'bvg';
  };
  const certificate = raw => {
    const c = obj(raw), f8 = num(c.f8, null);
    if (f8 === null) return null;
    const undo = x => { const u = obj(x); return { from: int(u.from, 1, 1, 12), to: int(u.to, 12, 1, 12), label: text(u.label, ''), bvg: pick(u.bvg, yesNo, 'yes'), currency: pick(u.currency, CURRENCIES, 'CHF'), currencyCode: /^[A-Z]{1,3}$/.test(u.currencyCode) ? u.currencyCode : '', rate: u.rate > 0 && u.rate < 1e5 ? u.rate : null, rateSource: pick(u.rateSource, ['auto', 'user'], 'user') }; };
    const known = c.before && c.applied;
    return { year: parseCertificateValue('year', c.year), from: parseDate(c.from), to: parseDate(c.to), employerName: plainText(c.employerName, 100) || '',
      f8, f9: num(c.f9, 0), f10_1: num(c.f10_1, 0), f10_2: num(c.f10_2, 0), f11: num(c.f11, null), f12: num(c.f12, null), f13: num(c.f13, null),
      allowancesIncluded: Math.min(f8, num(c.allowancesIncluded, 0)), source: pick(c.source, ['upload', 'manual'], 'manual'), foreign: c.foreign === true,
      before: known ? undo(c.before) : null, applied: known ? undo(c.applied) : null };
  };
  const out = {
    year: taxYear, nextId: 10, copiedFrom: pick(r.copiedFrom, YEARS, null),
    household: { civil: pick(h.civil, ['married', 'single'], 'married'), soloParent: pick(h.soloParent, yesNo, 'no'),
      premiums: num(h.premiums, 0), subsidies: num(h.subsidies, 0), otherPremiums: num(h.otherPremiums, 0), medical: num(h.medical, 0), donations: num(h.donations, 0),
      rent: num(h.rent, 0), savingsInterest: num(h.savingsInterest, 0), assets: num(h.assets, 0), debts: num(h.debts, 0), allowanceOverride: num(h.allowanceOverride, null) },
    residence: { coef: num(res.coef, base.residence.coef, 600), index: num(res.index, null, 200), askMove: res.askMove === true || (old && res.moved === 'yes'),
      periods: (addresses.length ? addresses : base.residence.periods).map(x => ({ id: newId(x.id, 'a'), from: int(x.from, 1, 1, 12), to: int(x.to, 12, 1, 12),
        canton: pick(x.canton, Object.keys(CANTON), 'FR'), commune: communeName(pick(x.canton, Object.keys(CANTON), 'FR'), text(x.commune, '')) })) },
    persons: base.persons.map((b, i) => {
      const p = obj((Array.isArray(r.persons) ? r.persons : [])[i]);
      return { id: b.id, name: text(p.name, b.name), birthYear: int(p.birthYear, b.birthYear, 1920, taxYear - 14), church: pick(p.church, ['none', 'yes'], 'none'),
        commuteMode: pick(p.commuteMode, Object.keys(COMMUTE), 'cost'), commute: num(p.commute, 0), commuteKm: num(p.commuteKm, 0, 500), commuteDays: num(p.commuteDays, 220, 366),
        mealDays: num(p.mealDays, 0, 366), canteen: pick(p.canteen, yesNo, 'no'), training: num(p.training, 0), p3a: num(p.p3a, 0), buyin: num(p.buyin, 0),
        otherIncome: num(p.otherIncome, 0), otherDed: num(p.otherDed, 0),
        periods: (Array.isArray(p.periods) ? p.periods : []).slice(0, 24).map(obj).map(x => ({
          id: newId(x.id, 'p'), status: pick(x.status, Object.keys(STATUS), 'swiss'), from: int(x.from, 1, 1, 12), to: int(x.to, 12, 1, 12),
          label: text(x.label, ''),
          currency: pick(x.currency, CURRENCIES, 'CHF'), currencyCode: /^[A-Z]{1,3}$/.test(x.currencyCode) ? x.currencyCode : '',
          rate: typeof x.rate === 'number' && x.rate > 0 && x.rate < 1e5 ? x.rate : null, rateSource: x.rateSource,
          // Older saves hold a monthly salary
          annual: num(x.annual, Math.round(num(x.gross, 0) * 1200) / 100), bonus: num(x.bonus, 0), canton: pick(fund(x), ['RES', ...Object.keys(CANTON_NAMES), 'none'], isSelfPaid(x.status) ? 'RES' : 'FR'),
          bvg: pick(x.bvg, yesNo, 'yes'), pension: num(x.pension, 0), pensionMode: pensionMode(x, i), pensionExtra: num(x.pensionExtra, 0),
          workload: num(x.workload, 100, 100), pensionPct: num(x.pensionPct, null, 100), pensionInsured: num(x.pensionInsured, null), nbu: num(x.nbu, 0, 100), ktg: num(x.ktg, 0, 100),
          employerAdds: pick(x.employerAdds, yesNo, 'yes'), otherContrib: num(x.otherContrib, 0), certificate: certificate(x.certificate) })) };
    }),
    children: (Array.isArray(r.children) ? r.children : []).slice(0, 15).map(obj).map(c => ({
      id: newId(c.id, 'c'), name: text(c.name, 'Child'), year: int(c.year, 2026, 1996, 2026), month: int(c.month, 1, 1, 12),
      home: pick(c.home, yesNo, 'yes'), education: pick(c.education, yesNo, 'yes'), childcare: num(c.childcare, 0),
      leave: pick(c.leave, ['personA', 'personB', 'none', 'unsure'], 'unsure'),
      leavePay: pick(c.leavePay, ['yes', 'no', 'unsure'], old && ['personA', 'personB'].includes(c.leave) ? 'yes' : 'unsure') })),
    edited: {}, confirmed: {}, examples: {}
  };
  for (const p of out.persons.flatMap(x => x.periods)) {
    p.id = p.id || 'p' + next++;
    // Saves without a rate source: a stored rate is the user's own, a missing one becomes the federal rate
    if (hasFederalRate(p) && (p.rateSource === 'auto' || p.rate === null)) Object.assign(p, { rateSource: 'auto', rate: autoRate(p, PARAMS[taxYear]) });
    else p.rateSource = 'user';
  }
  for (const a of out.residence.periods) a.id = a.id || 'a' + next++;
  for (const c of out.children) c.id = c.id || 'c' + next++;
  out.nextId = Math.max(next, int(r.nextId, 10, 10, 1e6));
  for (const key of ['edited', 'confirmed', 'examples'])
    for (const [k, v] of Object.entries(obj(r[key])).slice(0, 500)) if (v === true && /^[\w.-]+$/.test(k)) out[key][k.replace(/\.gross$/, '.annual')] = true;
  return out;
}
const looksLikeYear = x => !!x && typeof x === 'object' && Array.isArray(x.persons) && Array.isArray(x.children);
// Accepts the current format (one entry per year) and the older one (a single year, 2026). Returns null for anything else.
function cleanStore(raw) {
  if (looksLikeYear(raw)) return { v: 2, year: 2026, years: { 2026: cleanState(raw, 2026) } };
  if (!raw || typeof raw !== 'object' || !raw.years || typeof raw.years !== 'object') return null;
  const years = {};
  for (const y of YEARS) if (looksLikeYear(raw.years[y])) years[y] = cleanState(raw.years[y], y);
  const found = Object.keys(years).map(Number);
  return found.length ? { v: 2, year: found.includes(raw.year) ? raw.year : found[found.length - 1], years } : null;
}
// ENGINE-END
