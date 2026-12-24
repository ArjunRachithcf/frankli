
/* ================= User interface ================= */

const STORE = 'family-tax-helper-v1', UISTORE = 'family-tax-helper-ui';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let store = defaultStore();
let result = null; // last calculation
let state = store.years[store.year]; // the year on screen; always one entry of store.years
let ui = { lang: 'en', theme: 'auto', seen: false, expert: false, ticked: {} }; // language, day or night, expert mode and ticked return lines; kept apart from the tax data
const calm = matchMedia('(prefers-reduced-motion: reduce)'), desk = matchMedia('(min-width: 1000px)');

/* ---------- Number formatting ---------- */
const chf = n => (Math.round(n) < 0 ? '\u2212' : '') + francs(Math.abs(n));
function chf2(n) {
  const [whole, cents] = Math.abs(n).toFixed(2).split('.');
  return (n < -0.004 ? '\u2212' : '') + whole.replace(/\B(?=(\d{3})+(?!\d))/g, '\u2019') + '.' + cents;
}
const showNumber = v => {
  if (v === null || v === undefined) return '';
  const [whole, dec] = (v > 0 && v < 1e-6 ? v.toFixed(8).replace(/0+$/, '') : String(v)).split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, '\u2019') + (dec ? '.' + dec : '');
};
const shortNumber = v => showNumber(Math.round(v * 100) / 100);

/* ---------- State: lookup and saving ---------- */
// Every field is addressed as "objectId.field", so removing a row never shifts other fields.
function findObject(id) {
  if (id === 'household' || id === 'residence') return state[id];
  return state.persons.find(p => p.id === id) || state.children.find(c => c.id === id)
    || state.residence.periods.find(a => a.id === id) || state.persons.flatMap(p => p.periods).find(p => p.id === id);
}
const store_ = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: keep working */ } };
const stored = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
const save = () => store_(STORE, store), saveUi = () => store_(UISTORE, ui);

/* ---------- Names and short texts ---------- */
const YESNO = [['yes', 'Yes'], ['no', 'No']];
const MONTH_OPT = MONTHS.map((m, i) => [i + 1, m]);
const DEFAULT_NAME = { personA: ['Person A', 'You'], personB: ['Person B', 'Partner'] };
const nameOf = id => { const p = state.persons.find(x => x.id === id); if (!p) return ''; const t = p.name.trim(); return t && t !== DEFAULT_NAME[id]?.[0] ? t : DEFAULT_NAME[id]?.[1] || 'Partner'; };
const isMarried = () => state.household.civil === 'married';
const activePersons = () => (isMarried() ? state.persons : state.persons.slice(0, 1));
const findPerson = id => activePersons().find(p => p.id === id);
const ownerOf = x => state.persons.find(p => p.periods.includes(x));
const unborn = c => c.year > state.year;
const SHORT = { swiss: 'Swiss employer', eor: 'EOR', eu: 'EU/EFTA employer', noneu: 'Employer abroad', none: 'Not employed' };
const jobName = x => x.label.trim() || SHORT[x.status];
const spanText = x => (x.from > x.to ? 'Check the months' : x.from === x.to ? MONTHS[x.from - 1] : `${MONTHS[x.from - 1]} to ${MONTHS[x.to - 1]}`);
const payText = x => (x.status === 'none' ? '' : x.certificate || !isForeign(x) ? 'CHF ' + chf(annualOf(x)) : `${currencyName(x)} ${chf(x.annual)}`);
const CHEVRON = '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>';
const TICK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.6 4.5L19 7.5"/></svg>';
const rowButton = (attrs, title, sub, value, add) => `<button type="button" class="rowbtn press" ${attrs}><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${add ? `<em class="add">${add}</em>` : value === '' ? CHEVRON : `<em>${value}</em>`}</button>`;
const svgIcon = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  Automatic: svgIcon('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'),
  Day: svgIcon('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5"/>'),
  Night: svgIcon('<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z"/>')
};
const segment = (items, active, attr, label) => `<div class="seg" role="group" aria-label="${label}" style="--n:${items.length};--i:${Math.max(0, items.findIndex(x => x[0] === active))}">${items.map(([v, t]) => `<button type="button" ${attr}="${v}" aria-pressed="${v === active}"${ICON[t] ? ` aria-label="${t}" title="${t}">${ICON[t]}` : `>${esc(t)}`}</button>`).join('')}</div>`;

/* ---------- Fields ---------- */
let unread = {}; // typed text that is not a usable number, by field; kept on screen when a sheet is redrawn
const isExample = key => (EXAMPLE_FIELDS.includes(key) || state.examples[key]) && !state.edited[key];
// The cantons in the order of the language on screen. "Other" only shows in saves that still use it.
const cantonList = () => Object.entries(CANTON_NAMES).sort((a, b) => (translator(ui.lang)(a[1]) ?? a[1]).localeCompare(translator(ui.lang)(b[1]) ?? b[1], ui.lang));
const homeCantons = a => [...cantonList(), ...(a.canton === 'OTHER' ? [['OTHER', CANTON.OTHER]] : []), ['ABROAD', CANTON.ABROAD]];
const decCanton = () => addressIn(state, 12).canton;
// Where the official list is known, the commune is picked and brings its coefficient
function communeField(a, label, opt = {}) {
  const list = communesOf(a.canton, state.year);
  if (!list.length) return field(a.id, 'commune', label, { ...opt, text: true });
  const options = list.map(c => [c[1], c[2] ? `${c[1]} (${c[2]})` : c[1]]), known = list.some(c => c[1] === a.commune);
  return field(a.id, 'commune', label, { ...opt, wide: !opt.bare && !opt.big, options: known ? options : [[a.commune, a.commune || 'Choose'], ...options], redraw: true });
}
const coefNote = (year, commune) => {
  const known = knownCoef(year, commune, decCanton());
  return known === null ? (commune ? `No official figure for ${year} in this tool. Enter it yourself.` : 'Choose your commune first.') : known === state.residence.coef ? `The official figure for ${year}.` : `Your own figure. The official one for ${year} is ${showNumber(known)}%.`;
};
const indexNote = (year, commune) => {
  const known = knownIndex(year, commune);
  return known === null ? (commune ? `Not in this tool yet, so the highest index, ${VS_MAX_INDEX}%, is used until you enter yours. Your tax bill or your commune shows it.` : 'Choose your commune first.') : known === state.residence.index ? `The official figure for ${year}.` : `Your own figure. The official one for ${year} is ${known}%.`;
};
const coefFields = (opt = {}) => !isReady(decCanton()) ? '' : field('residence', 'coef', decCanton() === 'FR' ? 'Communal coefficient on 31 December, % of base tax' : 'Communal tax rate on 31 December, %', { rate: true, max: 600, hint: '<span id="coef-chip"></span>', ...opt })
  + (decCanton() === 'VS' ? field('residence', 'index', 'Index of the commune, %', { rate: true, max: 200, optional: true, hint: '<span id="index-chip"></span>', ...opt }) : '');
const rentField = opt => field('household', 'rent', 'Rent for the year', { hint: 'Zug deducts 30% of it. Without heating and other extra costs; 0 if you own your home.', ...opt });
function field(objId, name, label, opt = {}) {
  const key = `${objId}.${name}`, id = `f-${objId}-${name}`, value = findObject(objId)[name];
  const ex = isExample(key);
  let err = '';
  const attrs = `id="${id}" data-key="${key}"${opt.hint ? ` aria-describedby="${id}-h"` : ''}${opt.redraw ? ' data-redraw' : ''}${opt.hold ? ` placeholder="${esc(opt.hold)}"` : ''}`;
  const typed = Object.hasOwn(unread, key) ? unread[key] : null, cls = (opt.mid ? 'mid' : 'num') + (opt.bare && value === 0 ? ' nil' : '');
  let control;
  if (opt.options) {
    control = `<select ${attrs}${opt.int ? ' data-int' : ''}>` + opt.options.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(t)}</option>`).join('') + '</select>';
  } else if (opt.fx) {
    control = `<input type="text" inputmode="decimal" class="num" ${attrs} data-fx required autocomplete="off" aria-invalid="${!(value > 0)}" value="${esc(typed ?? showNumber(value))}">`;
    err = '<span class="err">Enter the exchange rate to include this salary</span>';
  } else if (opt.year) {
    control = `<input type="text" inputmode="numeric" class="num" ${attrs} data-yr maxlength="4" autocomplete="off"${typed === null ? '' : ' aria-invalid="true"'} value="${esc(typed ?? value)}">`;
    err = '<span class="err">Enter a year such as 1988. The last valid year is used.</span>';
  } else if (opt.need) {
    control = `<input type="text" inputmode="decimal" class="num" ${attrs} data-need data-max="${opt.max || 1e9}"${opt.rate ? ' data-rate' : ''} required autocomplete="off" aria-invalid="${typed !== null || value === null}" value="${esc(typed ?? showNumber(value))}">`;
    err = '<span class="err">Enter this figure from your pension certificate.</span>';
  } else if (opt.code) {
    control = `<input type="text" ${attrs} data-code maxlength="3" autocapitalize="characters" autocomplete="off" value="${esc(value)}">`;
  } else if (opt.text) {
    const shown = name === 'name' && DEFAULT_NAME[objId]?.[0] === value ? '' : value;
    control = `<input type="text" class="${opt.mid ? 'mid' : ''}" ${attrs} data-text maxlength="60" autocomplete="off" value="${esc(shown)}">`;
  } else {
    control = `<input type="text" inputmode="decimal" class="${cls} number" ${attrs} data-max="${opt.max || 1e9}"${opt.rate ? ' data-rate' : ''}${opt.optional ? ' data-optional' : ''}${typed === null ? '' : ' aria-invalid="true"'} autocomplete="off" value="${esc(typed ?? showNumber(value))}">`;
    err = opt.max ? `<span class="err">Enter a number from 0 to ${opt.max}. The last valid amount is used.</span>` : '<span class="err">Enter a number, 0 or more. The last valid amount is used.</span>';
  }
  // A worksheet cell: the visible label stands once at the start of the row
  if (opt.bare) return `<div class="field cell${opt.strong ? ' strong' : ''}${ex ? ' example' : ''}" data-field="${key}"><label class="vh" for="${id}">${label}</label>${control}<div class="below">${err}${opt.after || ''}</div></div>`;
  return `<div class="field${opt.wide ? ' wide' : ''}${opt.big ? ' big' : ''}${ex ? ' example' : ''}" data-field="${key}"><label for="${id}">${label}${ex ? ' <span class="tag">Example</span>' : ''}</label>${control}`
    + `<div class="below">${err}${opt.hint ? `<span class="hint" id="${id}-h">${opt.hint}</span>` : ''}</div></div>`;
}
const nameTag = id => `<span data-name-of="${id}">${esc(nameOf(id))}</span>`;
const moreBox = (key, title, body) => `<details class="more" data-more="${key}"><summary>${title}</summary>${body}</details>`;

const cantonField = x => field(x.id, 'canton', 'Canton paying the family allowance', { options: [['RES', 'Canton of residence'], ...cantonList(), ['none', 'None']], wide: true, hint: isSelfPaid(x.status) ? 'Self-paid contributions normally go through the compensation office where you live.' : 'Usually the canton where the employer is registered.' });
// How the pension contribution is set, with the calculation shown underneath
const pensionFields = x => field(x.id, 'pensionMode', 'How is the pension contribution set?', { options: Object.entries(PENSION_MODES), redraw: true, wide: true })
  + (x.pensionMode === 'amount' ? field(x.id, 'pension', 'Your pension contribution per month, CHF') : '')
  + (x.pensionMode === 'eth' ? field(x.id, 'workload', 'Workload, %', { rate: true, max: 100 }) : '')
  + (x.pensionMode === 'percent' ? field(x.id, 'pensionPct', 'Your contribution, % of insured salary', { need: true, rate: true, max: 100 })
    + field(x.id, 'pensionInsured', 'Insured salary per year (CHF)', { need: true }) : '')
  + (x.pensionMode === 'amount' ? '' : field(x.id, 'pensionExtra', 'Additional contribution, CHF per month', { hint: 'Risk cover, admin costs or a higher plan.' }))
  + `<div class="info pension">${x.pensionMode === 'amount' ? '' : `<p><strong data-pension-line="${x.id}"></strong></p>`}
    ${x.pensionMode === 'bvg' ? '<p>The legal minimum covers savings only. Risk and admin costs come on top, and many plans insure more.</p>' : ''}
    <p>Your payslip or pension certificate shows the exact amount. Use it if you have it.</p></div>`;
// Salary currency, and for a foreign one the rate that turns it into CHF
const currencyFields = x => segment(CURRENCIES.map(c => [c, c === 'OTHER' ? 'Other' : c]), x.currency, `data-job="${x.id}" data-currency`, 'Salary currency')
  + (x.currency === 'OTHER' ? field(x.id, 'currencyCode', 'Currency code, 3 letters', { code: true }) : '')
  + `<p class="line"><span data-prorata="${x.id}"></span></p>`
  + (!isForeign(x) ? '' : rateField(x));
const rateField = x => (field(x.id, 'rate', `CHF for 1 <span data-cur-of="${x.id}"></span> <span class="tag" data-fx-tag="${x.id}">Provisional</span>`, { fx: true, hint: `<span data-fx-line="${x.id}"></span>` })
    + `<div class="actions" data-fx-box="${x.id}"><button type="button" data-fx-use="${x.id}">Use the federal rate</button></div>`);
// The rate of a job whose certificate is in another currency
const certRateField = x => (!x.certificate.foreign ? '' : (x.currency === 'OTHER' && !x.currencyCode ? field(x.id, 'currencyCode', 'Currency code, 3 letters', { code: true }) : '') + rateField(x));
const buyinHint = p => {
  const x = sum(p.periods.filter(q => periodActive(q) && q.certificate), q => certInChf(q).f10_2);
  return x > 0 ? `CHF ${chf(x)} is already counted from your salary certificate (field 10.2). Do not enter it again.` : '';
};

/* ---------- Sheets ---------- */
// Each entry returns { title, sub, body, wide }, or null when its subject is gone.
const per = (fn, title = true) => activePersons().map(p => `<div class="group">${title && isMarried() ? `<h3>${nameTag(p.id)}</h3>` : ''}${fn(p)}</div>`).join('');
const travelFields = p => field(p.id, 'commuteMode', 'How do you commute?', { wide: true, options: Object.entries(COMMUTE), redraw: true })
  + (p.commuteMode === 'cost' ? field(p.id, 'commute', 'Commuting cost for the year', { hint: 'Your travel pass or tickets. 0 if you work from home.' })
    : field(p.id, 'commuteKm', 'Distance one way, km', { rate: true, max: 500, hint: 'Counts from 1.5 km.' }) + field(p.id, 'commuteDays', 'Days travelled', { max: 366, hint: '220 is a full year. Leave out home-office days.' })
      + (p.commuteMode === 'bike' ? '' : '<p class="info">A car or motorcycle counts only if public transport is missing or unreasonable. Otherwise choose public transport and enter what it would cost.</p>'))
  + field(p.id, 'mealDays', 'Work days with meals away', { max: 366, hint: 'Not on home-office days.' })
  + field(p.id, 'canteen', 'Canteen or meals subsidised?', { options: [['no', 'No'], ['yes', 'Yes']], hint: 'Yes halves the amount per day.' });
const premiumFields = () => field('household', 'premiums', 'Health insurance premiums paid') + field('household', 'subsidies', 'Premium reduction received', { hint: 'From the canton (ECAS in Fribourg).' });

const receivedField = () => field('household', 'allowanceOverride', 'Total actually received (optional)', { optional: true, hint: 'If filled, this replaces the calculated total, birth allowance included.' });
const inExpert = () => document.body.dataset.view === 'expert';

// Copying from the year before: what is switched on, and the year as it was, for one step back
let copyOn = null, copyUndo = null;
const COPY_TEXT = { people: ['Names, births and civil status', ''], premiums: ['Health premiums and rent', ''], care: ['Daycare', ''], travel: ['Commuting and meals', 'Way to work, days and meals away'], medical: ['Medical costs and donations', ''], pension: ['Pillar 3a and buy-ins', ''], wealth: ['Savings and wealth', ''], other: ['Training and other items', ''], jobs: ['Jobs', 'The December job, for the whole year. Replaces all jobs'], address: ['Where you lived', 'The December address, for the whole year'] };
const copyTotal = { premiums: y => y.household.premiums + y.household.otherPremiums + y.household.rent - y.household.subsidies, care: y => sum(y.children, c => c.childcare), medical: y => y.household.medical + y.household.donations, pension: y => sum(y.persons, p => p.p3a + p.buyin), wealth: y => y.household.assets - y.household.debts, other: y => sum(y.persons, p => p.training + p.otherIncome + p.otherDed) };
const lastYear = () => store.years[state.year - 1] || null;
const copyChanges = () => Object.keys(COPY_PARTS).filter(k => !copySame(lastYear(), state, k));
const copyNote = k => (copyTotal[k] && copyTotal[k](lastYear()) !== copyTotal[k](state) ? `<span>${state.year - 1}: CHF ${chf(copyTotal[k](lastYear()))}</span>, <span>now: CHF ${chf(copyTotal[k](state))}</span>` : COPY_TEXT[k][1]);
const SHEET = {
  copy() {
    if (!lastYear()) return null;
    const list = copyChanges(), before = state.year - 1;
    if (!copyOn) copyOn = new Set(list.filter(k => k !== 'jobs' && k !== 'address')); // these two replace a whole list, so they start switched off
    const on = list.filter(k => copyOn.has(k));
    return { title: `Copy from ${before}`, sub: `Into ${state.year}`, body: (list.length ? `<p class="info">Whatever you switch on replaces the entry for ${state.year}. Parts that are already the same are not listed.</p>` : `<p class="info">Everything is already the same as in ${before}.</p>`)
      + list.map(k => `<button type="button" class="switch small press" role="switch" aria-checked="${copyOn.has(k)}" data-copy-part="${k}"><span><b>${COPY_TEXT[k][0]}</b><small>${copyNote(k)}</small></span><i></i></button>`).join('')
      + `<div class="actions">${on.length ? '<button type="button" class="main" id="copy-go">Copy</button>' : ''}${copyUndo?.year === state.year ? '<button type="button" id="copy-undo">Undo the last copy</button>' : ''}</div><p class="line" id="copy-msg" role="status">${copyUndo?.fresh ? 'Values copied.' : ''}</p>` };
  },
  job(id) {
    const x = findObject(id), who = x && ownerOf(x);
    if (!who) return null;
    const self = isSelfPaid(x.status), works = x.status !== 'none', name = `<span data-cur-of="${x.id}"></span>`;
    const clash = who.periods.filter(q => q !== x && q.status !== 'none' && works && periodValid(q) && periodValid(x) && q.from < x.from && q.to >= x.from);
    let body = '';
    if (works) {
      body += x.certificate
        ? `<div class="field big"><label for="f-${x.id}-annual">Yearly salary in CHF, from the certificate</label><input type="text" class="num" id="f-${x.id}-annual" readonly value="${esc(chf(annualOf(x)))}"></div><p class="line"><span data-prorata="${x.id}"></span></p>${certRateField(x)}`
        : field(x.id, 'annual', `Yearly gross salary, ${name}`, { big: true }) + currencyFields(x);
    }
    body += field(x.id, 'status', 'Who pays it?', { options: Object.entries(STATUS), wide: true, redraw: true })
      + field(x.id, 'from', 'From', { options: MONTH_OPT, int: true, redraw: true }) + field(x.id, 'to', 'To the end of', { options: MONTH_OPT, int: true, redraw: true })
      + clash.map(q => `<div class="info keep"><p>${esc(jobName(q))} also runs in ${MONTHS[x.from - 1]}. Both salaries are counted.</p></div><div class="actions"><button type="button" data-end="${q.id}" data-month="${x.from - 1}">End it in ${MONTHS[x.from - 2]}</button></div>`).join('')
      + (x.status === 'eu' ? '<p class="info">With an EU/EFTA employer the employer stays liable under Swiss law; pension fund (BVG) and accident insurance are normally required.</p>' : '');
    if (works) {
      body += `<div class="cert" id="cert-${x.id}">${certBlock(x)}</div>`;
      if (!x.certificate) {
        body += field(x.id, 'bonus', `Bonus or one-off payments, ${name}`, { hint: 'Counted in full, in the last month of the job.' })
          + (self ? field(x.id, 'employerAdds', 'Does the employer add its half of the contributions to the salary?', { options: YESNO, wide: true }) : '')
          + moreBox('pension', 'Pension fund', field(x.id, 'bvg', 'In a pension fund (BVG/LPP)?', { options: YESNO, redraw: true }) + (x.bvg === 'yes' ? pensionFields(x) : ''))
          + moreBox('insurance', 'Insurance and allowance office', field(x.id, 'nbu', 'Accident insurance (NBU), %', { rate: true, max: 100 }) + field(x.id, 'ktg', 'Daily sickness insurance (KTG), %', { rate: true, max: 100 })
            + (self ? field(x.id, 'otherContrib', 'Other contributions you paid and did not get back (FAK, admin costs)', { wide: true, hint: 'Total for this job.' }) : '') + cantonField(x));
      } else body += cantonField(x) + field(x.id, 'bvg', 'In a pension fund (BVG/LPP)?', { options: YESNO });
    }
    body += moreBox('name', 'Name or remove this job', field(x.id, 'label', 'Short name', { text: true, hold: SHORT[x.status], redraw: true }) + `<div class="actions"><button type="button" data-remove="${x.id}">Remove this job</button></div>`);
    return { title: esc(jobName(x)), sub: `${spanText(x)}${isMarried() ? `, ${esc(nameOf(who.id))}` : ''}`, body };
  },
  household() {
    return { title: 'Household', body: field('household', 'civil', 'Civil status on 31 December', { options: [['married', 'Married'], ['single', 'Single']], redraw: true })
      + (isMarried() ? '' : field('household', 'soloParent', 'Do you live alone with your children and pay most of their costs?', { options: YESNO, wide: true })
        + '<p class="info">Single: only your own income is calculated. An unmarried partner files a separate return.</p>')
      + activePersons().map((p, i) => `<div class="group">${field(p.id, 'name', i ? 'Name of your partner' : 'Your name', { text: true, hold: DEFAULT_NAME[p.id][1] })}${field(p.id, 'birthYear', 'Year of birth', { year: true })}${field(p.id, 'church', 'Church member?', { options: [['none', 'No'], ['yes', 'Yes']], redraw: true })}</div>`).join('')
      + (activePersons().some(p => p.church === 'yes') ? '<p class="info">Church tax not yet included.</p>' : '') };
  },
  address() {
    const list = state.residence.periods;
    return { title: 'Where you lived', sub: String(state.year), body: '<p class="info">Your address in December decides the tax. The months decide which canton counts for the family allowances.</p>'
      + '<p class="problem" id="addr-problem" role="status"></p><p class="info keep" id="addr-info"></p>'
      + list.map((a, i) => `<div class="group">${list.length > 1 ? `<div class="rowhead"><h3>Address ${i + 1}</h3><button type="button" class="link" data-remove="${a.id}">Remove</button></div>` : ''}`
        + field(a.id, 'canton', 'Canton', { options: homeCantons(a), redraw: true, wide: true }) + communeField(a, a.canton === 'ABROAD' ? 'Place' : 'Commune')
        + field(a.id, 'from', 'From', { options: MONTH_OPT, int: true, redraw: true }) + field(a.id, 'to', 'To the end of', { options: MONTH_OPT, int: true, redraw: true }) + '</div>').join('')
      + `<div class="actions"><button type="button" id="add-address">Add a move</button></div>`
      + coefFields() };
  },
  child(id) {
    const c = state.children.find(x => x.id === id);
    if (!c) return null;
    const years = Array.from({ length: 31 }, (_, i) => [2026 - i, String(2026 - i)]);
    return { title: esc(c.name.trim() || 'Child'), sub: unborn(c) ? '' : bornText(c), body: field(c.id, 'name', 'Name', { text: true, redraw: true })
      + field(c.id, 'month', 'Birth month', { options: MONTH_OPT, int: true, redraw: true }) + field(c.id, 'year', 'Birth year', { options: years, int: true, redraw: true })
      + (unborn(c) ? `<p class="info">Not yet born in ${state.year}, so left out for this year.</p>` : field(c.id, 'home', 'Lives in your household?', { options: YESNO })
      + field(c.id, 'childcare', `Childcare cost in ${state.year}`, { hint: 'Paid to a creche or carer, after subsidies, without meals.' })
      + (c.year <= state.year - 18 ? field(c.id, 'education', 'If 18 or over on 31 December: still in education?', { options: YESNO, wide: true }) : '')
      + (c.year === state.year ? field(c.id, 'leave', 'Who took maternity leave?', { wide: true, redraw: true, options: [...activePersons().map(p => [p.id, nameOf(p.id)]), ['none', 'Nobody in this household'], ['unsure', 'Not answered yet']] })
        + (findPerson(c.leave) ? field(c.id, 'leavePay', 'Did full salary continue during the leave?', { wide: true, options: [...YESNO, ['unsure', 'Not answered yet']] }) : '') : ''))
      + `<div class="actions"><button type="button" data-remove="${c.id}">Remove this child</button></div>` };
  },
  care: () => ({ title: 'Daycare', body: '<p class="info">Paid to a creche or carer, after subsidies, without meals.</p>' + (state.children.filter(c => !unborn(c)).map(c => field(c.id, 'childcare', esc(c.name))).join('') || '<p class="info">No children entered.</p>') }),
  health: () => ({ title: decCanton() === 'ZG' ? 'Health insurance and rent' : 'Health insurance', body: `<p class="info">${decCanton() === 'FR' || !isReady(decCanton()) ? 'Fribourg counts a flat amount per person and takes off your premium reduction. The federal tax counts the premiums you paid, up to a maximum.' : 'The federal tax and your canton count the premiums you paid, each up to its own maximum.'}</p>` + (decCanton() === 'ZG' ? rentField() : '') + premiumFields()
    + field('household', 'otherPremiums', 'Other insurance premiums', { hint: 'Life insurance (3b), daily sickness.' }) }),
  travel: () => ({ title: 'Commuting and meals', body: per(travelFields) }),
  work() {
    const fr = result.canton.rules || PARAMS[state.year].fr, how = fr.allInMax ? 'The canton takes one flat amount for all work costs, or your commuting and meals if they are higher.'
      : fr.profMin.v === fr.profMax.v ? `The tax office takes a flat ${chf(fr.profMax.v)} for a full year.`
      : fr.profFix || !fr.profMin.v ? `The tax office takes a share of each net salary, at most ${chf(fr.profMax.v)} for a full year.`
      : `The tax office takes ${fr.profPct.v}% of each net salary, at least ${chf(fr.profMin.v)} and at most ${chf(fr.profMax.v)} for a full year.`;
    return { title: 'Work costs', body: `<p class="info"><span>Nothing to enter.</span> <span>${how}</span></p>`
      + `<dl class="figures">${result.persons.map(p => `<div><dt>${esc(nameOf(p.id))}</dt><dd>${chf(professionalCosts(p, state.persons.find(x => x.id === p.id), fr, fr).other)}</dd></div>`).join('')}</dl>` };
  },
  medical: () => ({ title: 'Medical costs and donations', body: field('household', 'medical', 'Medical and dental costs paid', { hint: 'Not refunded. Only the part above 5% of net income counts.' }) + field('household', 'donations', 'Donations', { hint: 'To recognised charities, from CHF 100.' }) }),
  pension: () => ({ title: 'Pillar 3a and buy-ins', body: per(p => field(p.id, 'p3a', 'Pillar 3a paid in') + field(p.id, 'buyin', 'Pension buy-in paid privately', { hint: buyinHint(p) })) }),
  wealth: () => ({ title: 'Savings and wealth', sub: `On 31 December ${state.year}`, body: field('household', 'assets', 'Accounts, securities, other assets', { hint: 'Not pension fund or pillar 3a.' }) + field('household', 'debts', 'Debts') + field('household', 'savingsInterest', 'Interest on savings', { hint: 'Before withholding tax.' }) }),
  other: () => ({ title: 'Training and other items', body: per(p => field(p.id, 'training', 'Training costs you paid', { hint: 'Further education, not first training.' })
    + field(p.id, 'otherIncome', 'Other taxable income', { hint: 'Such as EO allowances paid to you.' }) + field(p.id, 'otherDed', 'Other deductions', { hint: 'Such as debt interest.' })) }),
  who: () => ({ title: 'Whose job changes?', body: activePersons().map(p => rowButton(`data-add-period="${p.id}"`, esc(nameOf(p.id)), p.periods.map(x => esc(jobName(x))).join(', '), '')).join('') }),
  scan: () => ({ title: 'Which job is it for?', body: activePersons().flatMap(p => p.periods.filter(x => x.status !== 'none').map(x => rowButton(`data-scan="${x.id}"`, esc(jobName(x)), `${spanText(x)}${isMarried() ? `, ${esc(nameOf(p.id))}` : ''}`, ''))).join('') || '<p class="info">Add a job first.</p>' }),
  cert(id) {
    const x = findObject(id), who = x && ownerOf(x);
    return who && { title: 'Salary certificate', sub: `${esc(jobName(x))}${isMarried() ? `, ${esc(nameOf(who.id))}` : ''}`, body: `<div class="cert" id="cert-${x.id}">${certBlock(x)}</div>` };
  },
  allowances: () => ({ title: 'Family allowances', sub: `${state.year}`, wide: true, body: `<div id="r-allowances">${allowancesHtml(result)}</div>` + (inExpert() ? '' : receivedField()) }),
  pay: () => ({ title: 'Pay month by month', wide: true, body: `<p class="info">Deducted: AHV/IV/EO, ALV, accident, sickness and pension fund, or the certificate figures spread evenly. Family allowances are listed separately.</p>${timelineHtml(result)}` }),
  income: () => ({ title: 'From gross to taxable income', wide: true, body: waterfallHtml(result) }),
  individual: () => ({ title: 'Individual taxation', sub: 'Illustration only', wide: true, body: `<p class="info">Voters accepted federal individual taxation on 8 March 2026. It takes effect on 1 January 2032.</p>${individualHtml(result)}` }),
  sources: () => ({ title: 'Where the numbers come from', sub: String(state.year), wide: true, body: paramsHtml() }),
  data: () => ({ title: 'Save or load your data', body: `<p class="info">Copy this text and keep it somewhere private: it holds your salaries. Paste it back here to load it on another device.</p>
    <label for="data-text" class="note">Household data (JSON)</label><textarea id="data-text" spellcheck="false" autocomplete="off">${esc(JSON.stringify(store, null, 1))}</textarea>
    <div class="actions"><button type="button" class="main" id="btn-copy">Copy my data</button><button type="button" id="btn-load">Load</button></div><p class="line" id="data-msg" role="status"></p>` })
};
const bornText = c => `Born in ${MONTHS[c.month - 1]} ${c.year}`;

let sheet = null; // { type, id } of the open sheet
function drawSheet(focusId) {
  if (!sheet) return;
  const s = SHEET[sheet.type](sheet.id), box = $('sheet-body');
  if (!s) return closeSheet();
  const top = box.scrollTop, open = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.more));
  $('sheet-title').innerHTML = s.title;
  $('sheet-sub').textContent = ''; $('sheet-sub').innerHTML = s.sub || ''; $('sheet-sub').hidden = !s.sub;
  $('sheet').classList.toggle('table', !!s.wide);
  box.innerHTML = s.body;
  box.querySelectorAll('details').forEach(d => { d.open = open.has(d.dataset.more); });
  box.scrollTop = top;
  if (result) { syncRates(); liveNotes(); Object.keys(drafts).forEach(refreshChecks); }
  footer();
  if (focusId) $(focusId)?.focus({ preventScroll: true });
}
// While certificate figures are being checked, only "Use these figures" and "Discard" close the check
const footer = () => { document.querySelector('.sfoot').hidden = ['job', 'cert'].includes(sheet?.type) && drafts[sheet.id]?.phase === 'review'; };
let closing = 0;
function openSheet(type, id) {
  const dlg = $('sheet');
  closeMenus(); clearTimeout(closing);
  if (type === 'copy') { copyOn = null; if (copyUndo) copyUndo.fresh = false; }
  sheet = { type, id };
  $('sheet-body').innerHTML = '';
  drawSheet();
  $('sheet-body').scrollTop = 0;
  if (!dlg.open) dlg.showModal();
  $('sheet-title').focus({ preventScroll: true });
  void dlg.offsetHeight; // start position first, so the sheet slides in
  document.querySelector('main').style.transformOrigin = `50% ${window.scrollY + innerHeight / 2}px`; // the page steps back around the visible part
  dlg.classList.add('in'); document.body.classList.add('sheeted');
}
function closeSheet() {
  const dlg = $('sheet');
  if (!sheet) return;
  sheet = null;
  dlg.classList.remove('in'); document.body.classList.remove('sheeted');
  closing = setTimeout(() => dlg.close(), calm.matches ? 0 : 420);
}

