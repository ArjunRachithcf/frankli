/* ---------- First questions ---------- */
let askStep = null, askWho = 'personA', askJob = null, askOn = new Set();
const KIND = [['swiss', 'A Swiss employer', 'Contributions are split in half'], ['eor', 'An EOR in Switzerland', 'It employs you for a company abroad'], ['eu', 'An employer in the EU or EFTA', 'You pay the contributions yourself'], ['noneu', 'An employer elsewhere', 'You pay the contributions yourself (ANobAG)'], ['none', 'Nobody, not employed', '']];
const option = (attrs, on, title, sub = '', slim = '') => `<button type="button" class="opt press${slim}" ${attrs} aria-pressed="${on}"><span><span>${title}</span>${sub ? `<small>${sub}</small>` : ''}</span>${TICK.replace('width="16" height="16"', 'width="26" height="26"')}</button>`;
const PAID = [
  ['premiums', 'Health insurance', () => state.household.premiums > 0, premiumFields, s => { s.household.premiums = s.household.subsidies = 0; }],
  ['p3a', 'Pillar 3a', () => activePersons().some(p => p.p3a > 0), () => activePersons().map(p => field(p.id, 'p3a', isMarried() ? `Pillar 3a, ${nameTag(p.id)}` : 'Pillar 3a paid in')).join(''), s => s.persons.forEach(p => { p.p3a = 0; })],
  ['travel', 'Commuting and meals', () => activePersons().some(p => p.commute || p.commuteKm || p.mealDays), () => per(travelFields), s => s.persons.forEach(p => { p.commute = p.commuteKm = p.mealDays = 0; })],
  ['medical', 'Medical bills', () => state.household.medical > 0, () => field('household', 'medical', 'Medical and dental costs paid', { hint: 'Not refunded. Only the part above 5% of net income counts.' }), s => { s.household.medical = 0; }],
  ['donations', 'Donations', () => state.household.donations > 0, () => field('household', 'donations', 'Donations', { hint: 'To recognised charities, from CHF 100.' }), s => { s.household.donations = 0; }],
  ['training', 'Training', () => activePersons().some(p => p.training > 0), () => activePersons().map(p => field(p.id, 'training', isMarried() ? `Training, ${nameTag(p.id)}` : 'Training costs you paid')).join(''), s => s.persons.forEach(p => { p.training = 0; })]
];
const ASK = [
  () => ['Who lives with you?', segmentless() + '<button type="button" class="link press" id="ask-expert" style="margin-top:26px">Show everything at once instead</button>', 104],
  () => {
    const list = state.residence.periods, a = list[0], b = list[1], moved = list.length > 1;
    return [`Where ${new Date().getFullYear() > state.year ? 'did' : 'do'} you live in ${state.year}?`, field(a.id, 'canton', 'Canton', { options: homeCantons(a), redraw: true }) + communeField(a, 'Commune', { big: true, mid: true })
      + `<button type="button" class="switch press" role="switch" aria-checked="${moved}" data-moved><span>I moved during the year</span><i></i></button>`
      + (!moved ? '' : field(b.id, 'canton', 'New canton', { options: homeCantons(b), redraw: true }) + communeField(b, 'New commune', { big: true, mid: true, hold: 'Type its name' })
        + `<p class="line">First month at the new address: ${MONTHS[b.from - 1]}</p><div class="mband">${MONTHS.map((m, i) => `<button type="button" data-move-month="${i + 1}" aria-label="${m}" aria-pressed="${i + 1 === b.from}" class="${i + 1 >= b.from ? 'on' : ''}"${i ? '' : ' disabled'}><span>${m[0]}</span></button>`).join('')}</div>`
        + (list.length > 2 ? '<p class="info">You have more than two addresses. Edit the others under Where you lived.</p>' : '')), 114];
  },
  () => {
    if (!findPerson(askWho)) askWho = 'personA';
    const p = findPerson(askWho), list = [...p.periods].filter(periodValid).sort((x, y) => x.from - y.from);
    if (!list.some(x => x.id === askJob)) askJob = list[0]?.id ?? null;
    const x = list.find(q => q.id === askJob), lanes = lanesOf(p);
    return [isMarried() ? 'Who pays your salaries?' : 'Who pays your salary?', (isMarried() ? segment(activePersons().map(q => [q.id, nameOf(q.id)]), askWho, 'data-ask-who', 'Salary of') : '')
      + lanes.map(l => `<div class="jband">${l.map(({ x: q }, j) => { const gap = q.from - (j ? l[j - 1].x.to : 0) - 1; return `${gap > 0 ? `<span style="grid-column:span ${gap}"></span>` : ''}<button type="button" class="${q.id === askJob ? 'on' : ''}" aria-pressed="${q.id === askJob}" data-ask-job="${q.id}" style="grid-column:span ${q.to - q.from + 1}">${q.to - q.from < 2 ? MONTHS[q.from - 1].slice(0, 3) : spanText(q)}</button>`; }).join('')}</div>`).join('')
      + `<button type="button" class="link press" data-ask-add="${p.id}">${list.length ? 'Add a job change' : 'Add a job'}</button>`
      + (!x ? '' : KIND.map(([v, t, sub]) => option(`data-kind="${v}"`, x.status === v, t, sub, ' slim')).join('')
        + field(x.id, 'from', 'From', { options: MONTH_OPT, int: true, redraw: true }) + field(x.id, 'to', 'To the end of', { options: MONTH_OPT, int: true, redraw: true })
        + (x.status === 'none' || x.certificate ? '' : `<div class="group">${field(x.id, 'annual', `Yearly gross salary, <span data-cur-of="${x.id}"></span>`, { big: true, mid: true })}${currencyFields(x)}</div>`)
        + (list.length > 1 ? `<div class="actions"><button type="button" data-remove="${x.id}">Remove this job</button></div>` : '')), 124];
  },
  () => ['When were your children born?', state.children.map(c => `<div class="group">${field(c.id, 'name', 'Name', { text: true })}${field(c.id, 'month', 'Birth month', { options: MONTH_OPT, int: true })}${field(c.id, 'year', 'Birth year', { options: Array.from({ length: 31 }, (_, i) => [2026 - i, String(2026 - i)]), int: true, redraw: true })}${unborn(c) ? `<p class="info">Not yet born in ${state.year}, so left out for this year.</p>` : field(c.id, 'childcare', `Daycare paid in ${state.year}`)}</div>`).join(''), 134],
  () => [new Date().getFullYear() > state.year ? `What did you pay for in ${state.year}?` : 'What did you pay for this year?', PAID.map(([id, title, has, fields]) => { const on = has() || askOn.has(id); return option(`data-paid="${id}"`, on, title) + (on ? `<div style="padding-bottom:14px">${fields()}</div>` : ''); }).join(''), 144],
  () => ['', `<p style="font-size:20px;font-weight:600">${$('tax-title').textContent && `Your tax for ${state.year}`}</p><p class="huge">${result.total === null ? '\u2013' : chf(result.total)}</p><p>${exampleKeys().length ? 'francs, still with some example values' : 'francs, from what you entered'}</p>`, null]
];
function segmentless() {
  const kids = state.children.length;
  return option('data-civil="married"', isMarried(), 'Married') + option('data-civil="single"', !isMarried(), 'On my own')
    + `<div class="stepper"><div><span>Children</span><output>${kids}</output></div><button type="button" class="press" data-kids="-1" aria-label="One child fewer"${kids ? '' : ' disabled'}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16"/></svg></button><button type="button" class="press" data-kids="1" aria-label="One child more"${kids > 7 ? ' disabled' : ''}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg></button></div>`
    + (isMarried() ? '' : '<div class="group">' + field('household', 'soloParent', 'Do you live alone with your children and pay most of their costs?', { options: YESNO, wide: true }) + '</div>');
}
function drawAsk(focus) {
  if (askStep === null) return;
  const [q, body, level] = ASK[askStep](), page = $('ask-page'), top = page.scrollTop, end = askStep === 5;
  $('ask').classList.toggle('end', end);
  page.innerHTML = `<h2 id="ask-q" tabindex="-1"${q ? '' : ' hidden'}>${q}</h2>${body}`;
  page.scrollTop = focus === 'step' ? 0 : top;
  $('ask').style.setProperty('--lh', level === null ? '100%' : level + 'px');
  $('ask-back').hidden = askStep === 0; $('ask-skip').hidden = end;
  $('ask-next').children[0].textContent = end ? 'See how it adds up' : askStep === 4 ? 'Work it out' : 'Next';
  $('ask-next').children[1].textContent = end ? '' : `${askStep + 1} of 5`;
  syncRates(); liveNotes();
  if (focus === 'step') { slide(page, 1); (q ? $('ask-q') : $('ask-next')).focus({ preventScroll: true }); } else if (focus) $(focus)?.focus({ preventScroll: true });
}
const slide = (el, dir) => { if (!calm.matches && el.animate) el.animate([{ opacity: 0, transform: `translateX(${dir * 70}px)` }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.32,.72,0,1)' }); };
function openAsk() {
  closeMenus(); askStep = 0; askOn = new Set(); askJob = null;
  drawAsk('step');
  if (!$('ask').open) $('ask').showModal();
  void $('ask').offsetHeight; $('ask').classList.add('in');
}
function setExpert(on, quiet) {
  ui.expert = on; saveUi(); document.body.classList.toggle('expert', on);
  if (!quiet) show(on ? 'expert' : 'tax');
}
function closeAsk() {
  askStep = null; ui.seen = true; saveUi();
  $('ask').classList.remove('in');
  setTimeout(() => $('ask').close(), calm.matches ? 0 : 320);
  show(ui.expert ? 'expert' : 'tax');
}
function moveAsk(d) {
  let n = askStep + d;
  if (n === 3 && !state.children.length) n += d;
  if (n > 5) return closeAsk();
  askStep = Math.max(0, n); drawAsk('step');
}

/* ---------- Tabs and menus ---------- */
function moveLens(jump) {
  const b = [...document.querySelectorAll('#tabs button')].find(x => x.getAttribute('aria-current') === 'page' && x.offsetWidth);
  if (!b) return;
  const lens = $('lens');
  lens.style.left = b.offsetLeft + 'px'; lens.style.width = b.offsetWidth + 'px';
  if (!jump) { lens.classList.add('moving'); setTimeout(() => lens.classList.remove('moving'), 190); }
}
function markTab() {
  const view = document.body.dataset.view;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.view === (desk.matches && view === 'year' ? 'tax' : view) ? 'page' : 'false'));
}
function show(view, jump) {
  document.body.dataset.view = view;
  drawExpert(); if (result) drawPanel(result);
  markTab();
  closeMenus(); openBlock = null; moveLens(jump); layoutBlocks();
  if (!jump) { window.scrollTo(0, 0); const el = $('v-' + view); if (!calm.matches && el.animate) el.animate(view === 'return' ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.975)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' }); }
}
function drawYearMenu() {
  $('year-menu').innerHTML = [...YEARS].sort((a, b) => b - a).map(y => `<button type="button" data-go-year="${y}" aria-pressed="${y === state.year}"><span>${y}</span>${y === state.year ? TICK : ''}</button>`).join('');
  $('year').style.setProperty('--yh', $('year-btn').offsetHeight + YEARS.length * 51 + 8 + 'px');
}
function drawPlus() {
  const b = document.querySelector('[data-add="copy"]');
  b.hidden = !lastYear(); b.textContent = `Copy from ${state.year - 1}`;
  $('plus').style.setProperty('--ph', (desk.matches ? 272 : 220) + (b.hidden ? 0 : 50) + 'px');
}
function drawSettings() {
  $('set-menu').innerHTML = segment([['en', 'English'], ['fr', 'Fran\u00e7ais'], ['de', 'Deutsch']], ui.lang, 'data-lang', 'Language') + segment([['auto', 'Automatic'], ['light', 'Day'], ['dark', 'Night']], ui.theme, 'data-theme-set', 'Day or night') + `<button type="button" class="sw" role="switch" aria-checked="${ui.expert}" data-expert><span>Expert mode</span><i></i></button>` + '<button type="button" data-ask>Go through the questions</button><button type="button" data-open="data">Save or load your data</button><button type="button" data-open="sources">Where the numbers come from</button><button type="button" data-open="individual">Individual taxation from 2032</button>';
  $('set').style.setProperty('--sh', $('set-btn').offsetHeight + 116 + 5 * 51 + 6 + 'px');
}
function closeMenus() {
  for (const id of ['year', 'set', 'plus']) { $(id).classList.remove('open', 'thick'); $(id + '-btn').setAttribute('aria-expanded', 'false'); }
  document.body.classList.remove('adding'); $('shade').hidden = true;
}
function toggleMenu(id) {
  const open = !$(id).classList.contains('open');
  closeMenus();
  if (!open) return;
  if (id === 'year') drawYearMenu(); else if (id === 'set') drawSettings(); else { drawPlus(); document.body.classList.add('adding'); }
  $(id).classList.add('open', 'thick'); $(id + '-btn').setAttribute('aria-expanded', 'true'); $('shade').hidden = false;
  if (id === 'plus' && !desk.matches) document.querySelector('#plus .menu button').focus({ preventScroll: true });
}

/* ---------- Changing the data ---------- */
function setValue(key, value) {
  const [objId, name] = key.split('.'), target = findObject(objId);
  state.edited[key] = true;
  if (target[name] === value) return;
  target[name] = value;
  if (name === 'currency') { // a rate belongs to one currency
    Object.assign(target, { rate: null, rateSource: hasFederalRate(target) ? 'auto' : 'user' });
    delete unread[objId + '.rate'];
  }
  // Self-paid work goes through the home canton unless the user picked a fund canton
  if (name === 'status' && !state.edited[objId + '.canton']) {
    if (isSelfPaid(value)) target.canton = 'RES'; else if (target.canton === 'RES') target.canton = 'FR';
  }
}
// Reads one control into the state. Returns false when the entry is not usable.
function readControl(el) {
  const [objId, name] = el.dataset.key.split('.'), target = findObject(objId);
  if (!target) return false;
  let value;
  if (el.tagName === 'SELECT') value = 'int' in el.dataset ? Number(el.value) : el.value;
  else if ('text' in el.dataset) value = el.value;
  else if ('code' in el.dataset) value = el.value.replace(/[^a-z]/gi, '').toUpperCase().slice(0, 3);
  else if ('fx' in el.dataset) {
    value = parseRate(el.value);
    target.rateSource = 'user'; // typed: never overwritten from now on
    if (value === null && el.value.trim()) unread[el.dataset.key] = el.value; else delete unread[el.dataset.key];
    el.setAttribute('aria-invalid', String(value === null));
  } else if ('yr' in el.dataset) {
    const t = el.value.trim(), bad = !/^\d{4}$/.test(t) || t < 1920 || t > state.year - 14;
    el.setAttribute('aria-invalid', String(bad));
    if (bad) { unread[el.dataset.key] = el.value; return false; }
    delete unread[el.dataset.key];
    value = Number(t);
  } else {
    const need = 'need' in el.dataset;
    value = parseNumber(el.value, 'rate' in el.dataset);
    if (value === null && !need && !('optional' in el.dataset)) value = 0;
    const bad = Number.isNaN(value) || value > Number(el.dataset.max);
    el.setAttribute('aria-invalid', String(bad || (need && value === null)));
    if (bad) { unread[el.dataset.key] = el.value; return false; }
    delete unread[el.dataset.key];
  }
  // Typing the example value again confirms it, so the tag goes even when nothing changes
  setValue(el.dataset.key, value);
  const box = el.closest('.field');
  if (box?.classList.contains('example')) { box.classList.remove('example'); box.querySelector('.tag')?.remove(); }
  return true;
}
const redraw = focusId => { drawSheet(focusId); drawAsk(focusId); if (inExpert()) drawExpert(focusId); };
function addPeriod(personId) {
  const p = state.persons.find(x => x.id === personId);
  const last = p.periods.reduce((a, b) => (a && a.to >= b.to ? a : b), null), id = 'p' + state.nextId++;
  p.periods.push(followingPeriod(last, id));
  if (last) {
    for (const k of ['annual', 'pension', 'nbu']) if (!last.certificate && isExample(`${last.id}.${k}`)) state.examples[`${id}.${k}`] = true;
    if (state.edited[last.id + '.canton']) state.edited[id + '.canton'] = true;
  }
  return id;
}
function addAddress() {
  const id = 'a' + state.nextId++, list = state.residence.periods, last = list[list.length - 1];
  list.push({ id, from: Math.min(12, last.to + 1), to: 12, canton: last.canton, commune: '' });
  return id;
}
function addChild() {
  const id = 'c' + state.nextId++;
  state.children.push({ id, name: 'Child ' + (state.children.length + 1), year: state.year, month: 1, home: 'yes', education: 'yes', childcare: 0, leave: 'unsure', leavePay: 'unsure' });
  return id;
}
function removeItem(id) {
  const owner = state.persons.find(p => p.periods.some(x => x.id === id));
  if (owner) { closeDraft(id); owner.periods = owner.periods.filter(x => x.id !== id); }
  else if (state.residence.periods.some(a => a.id === id)) state.residence.periods = state.residence.periods.filter(a => a.id !== id);
  else state.children = state.children.filter(c => c.id !== id);
}

// Expert mode: brings a new entry into view and puts the cursor in it
function reveal(id) {
  if (state.persons.some(p => p.periods.some(x => x.id === id))) { pickJob = id; drawExpert(); }
  const el = $('x-in').querySelector(`[data-key^="${id}."]`);
  if (!el) return;
  el.closest('.mx').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  el.focus({ preventScroll: true });
  const box = el.closest('.mx'); box.scrollLeft = el.closest('.cell').offsetLeft - box.offsetLeft - box.querySelector('.lab').offsetWidth;
}

/* ---------- Day and night ---------- */
let hostTheme = document.documentElement.dataset.theme; // what the surrounding page asked for, used by "Automatic"
function setTheme(theme) {
  ui.theme = theme; saveUi();
  const want = theme === 'auto' ? hostTheme : theme, root = document.documentElement;
  if (want) root.dataset.theme = want; else delete root.dataset.theme;
}
new MutationObserver(() => {
  const now = document.documentElement.dataset.theme;
  if (ui.theme === 'auto') hostTheme = now; else if (now !== ui.theme) { hostTheme = now; document.documentElement.dataset.theme = ui.theme; }
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- Events ---------- */
document.addEventListener('input', e => {
  const c = e.target.dataset;
  if (c?.cert) {
    const d = drafts[c.cert];
    if (!d) return;
    if (c.ck === 'choice') d.choice = e.target.value; else if (c.ck === 'currency') d.currency = e.target.value; else if (c.ck === 'code') d.code = e.target.value; else if (c.ck === 'allowances') d.allowances = e.target.value; else d.values[c.ck] = e.target.value;
    $('ce-' + c.cert).textContent = '';
    refreshChecks(c.cert);
    return;
  }
  if (e.target.id === 'd-range') { const max = Math.floor(limitOf(whoId)); what[whoId] = Math.min(max, Number(e.target.value) * 50); drawSlider(); return; }
  if (c?.key && e.target.closest('.cell') && e.target.classList.contains('number')) e.target.classList.toggle('nil', /^\s*0?\s*$/.test(e.target.value));
  if (c?.key && readControl(e.target)) update();
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset?.file) {
    const file = el.files[0], id = el.dataset.file;
    el.value = '';
    if (file && sample) readCertificate(id, file);
    return;
  }
  if (!el.dataset?.key || !readControl(el)) return;
  const [objId, name] = el.dataset.key.split('.');
  if (name === 'commune' || name === 'canton') { delete state.edited['residence.coef']; delete state.edited['residence.index']; state.residence.index = null; } // typed rates belonged to the old commune
  if (name === 'canton' && findObject(objId).commune !== undefined && COMMUNES[el.value] && !findCommune(el.value, findObject(objId).commune)) findObject(objId).commune = ''; // the old commune is not in the new canton
  // Show the amount in Swiss format once the user leaves the field
  if ('code' in el.dataset) el.value = findObject(objId).currencyCode;
  if (el.classList.contains('number') && !('rate' in el.dataset)) el.value = showNumber(findObject(objId)[name]);
  update();
  if ('redraw' in el.dataset) redraw(document.activeElement === el ? el.id : undefined);
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === $('sheet')) closeSheet(); if (e.target === $('shade')) closeMenus(); return; }
  const d = b.dataset;
  if ('close' in d) closeSheet();
  else if (b.closest('#tabs')) show(d.view);
  else if (b.id === 'year-btn') toggleMenu('year');
  else if (b.id === 'plus-btn') toggleMenu('plus');
  else if (b.id === 'set-btn') toggleMenu('set');
  else if (d.themeSet) { setTheme(d.themeSet); drawSettings(); document.querySelector(`[data-theme-set="${d.themeSet}"]`).focus({ preventScroll: true }); }
  else if (d.pick) { pickJob = d.pick; drawExpert(); document.querySelector(`[data-pick="${d.pick}"]`)?.focus({ preventScroll: true }); }
  else if (d.lang) { setLang(d.lang); drawSettings(); document.querySelector(`[data-lang="${d.lang}"]`).focus({ preventScroll: true }); }
  else if (b.id === 'ask-lang') setLang(LANGS[(LANGS.indexOf(ui.lang) + 1) % LANGS.length]);
  else if (d.goYear) { closeMenus(); if (Number(d.goYear) !== state.year) showYear(Number(d.goYear)); }
  else if (b.id === 'ask-expert') { setExpert(true, true); closeAsk(); }
  else if ('expert' in d) { b.setAttribute('aria-checked', String(!ui.expert)); setExpert(!ui.expert); }
  else if (b.id === 'live' && !inExpert()) window.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  else if (b.id === 'live') $('x-panel').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
  else if (b.id === 'x-mark') { mark = result.total; drawPanel(result); $('x-mark').focus({ preventScroll: true }); }
  else if (b.id === 'x-unmark') { mark = null; drawPanel(result); $('x-mark').focus({ preventScroll: true }); }
  else if (inExpert() && (d.addPeriod || d.add === 'move' || d.add === 'child' || (d.add === 'job' && !isMarried()))) {
    const id = d.add === 'move' ? addAddress() : d.add === 'child' ? addChild() : addPeriod(d.addPeriod || 'personA');
    closeMenus(); update(); redraw();
    if (sheet) { closeSheet(); setTimeout(() => reveal(id), calm.matches ? 30 : 460); } else reveal(id); // a closing sheet hands the focus back first
  } else if (inExpert() && d.scan) { openSheet('cert', d.scan); $('file-' + d.scan)?.click(); }
  else if ('ask' in d) openAsk();
  else if (b.id === 'ask-next') moveAsk(1);
  else if (b.id === 'ask-back') moveAsk(-1);
  else if (b.id === 'ask-skip') closeAsk();
  else if (d.block) { const i = Number(d.block); openBlock = openBlock === i ? null : i; layoutBlocks(); if (!desk.matches && openBlock !== null) window.scrollTo({ top: $('tax-top').offsetHeight - 66, behavior: calm.matches ? 'auto' : 'smooth' }); }
  else if (d.openJob) openSheet('job', d.openJob);
  else if (d.open) openSheet(d.open, d.id);
  else if (d.copyPart) { if (copyOn.has(d.copyPart)) copyOn.delete(d.copyPart); else copyOn.add(d.copyPart); if (copyUndo) copyUndo.fresh = false; drawSheet(); document.querySelector(`[data-copy-part="${d.copyPart}"]`)?.focus({ preventScroll: true }); }
  else if (b.id === 'copy-go') {
    copyUndo = { year: state.year, data: JSON.stringify(state), fresh: true };
    copyParts(lastYear(), state, [...copyOn]); unread = {}; what = {}; Object.keys(drafts).forEach(closeDraft);
    update(); if (inExpert()) drawExpert(); drawSheet('copy-undo');
  } else if (b.id === 'copy-undo') {
    state = store.years[copyUndo.year] = JSON.parse(copyUndo.data); copyUndo = null; unread = {}; what = {};
    update(); if (inExpert()) drawExpert(); drawSheet(); $('sheet-title').focus({ preventScroll: true });
  }
  else if (d.add === 'copy') openSheet('copy');
  else if (d.add === 'scan') openSheet('scan');
  else if (d.add === 'job') { if (isMarried()) openSheet('who'); else { const id = addPeriod('personA'); update(); openSheet('job', id); } }
  else if (d.add === 'move') { addAddress(); update(); openSheet('address'); }
  else if (d.add === 'child') { const id = addChild(); update(); openSheet('child', id); }
  else if (d.scan) { openSheet('job', d.scan); $('file-' + d.scan)?.click(); }
  else if (d.addPeriod) { const id = addPeriod(d.addPeriod); update(); openSheet('job', id); }
  else if (d.askAdd) { askJob = addPeriod(d.askAdd); update(); drawAsk(); }
  else if (b.id === 'add-address') { const id = addAddress(); update(); drawSheet(`f-${id}-commune`); }
  else if (d.end) { findObject(d.end).to = Number(d.month); update(); redraw(); }
  else if (d.currency) { setValue(d.job + '.currency', d.currency); update(); redraw(); document.querySelector(`[data-currency="${d.currency}"]`)?.focus({ preventScroll: true }); }
  else if (d.fxUse) { const x = findObject(d.fxUse); x.rateSource = 'auto'; delete unread[x.id + '.rate']; update(); $(`f-${x.id}-rate`).focus(); }
  else if (d.upload) $('file-' + d.upload).click();
  else if (d.certManual) openPanel(d.certManual, null);
  else if (d.certEdit) editCertificate(d.certEdit);
  else if (d.certUse) useDraft(d.certUse);
  else if (d.certCancel || d.certDiscard) { const id = d.certCancel || d.certDiscard; closeDraft(id); drawCert(id, findObject(id).certificate ? 'edit-' + id : 'man-' + id); }
  else if (d.certRemove) { removeCertificate(findObject(d.certRemove)); update(); redraw('man-' + d.certRemove); }
  else if (d.remove) { removeItem(d.remove); update(); redraw(); }
  else if (d.who) { whoId = d.who; drawDeduct(result); document.querySelector(`[data-who="${whoId}"]`).focus({ preventScroll: true }); }
  else if (b.id === 'd-use') {
    const p = findPerson(whoId), v = Math.min(Math.floor(limitOf(whoId)), what[whoId] ?? (p.p3a || Math.floor(limitOf(whoId)))), counted = p.p3a > 0 && Math.abs(p.p3a - v) < 1;
    what[whoId] = v; setValue(whoId + '.p3a', counted ? 0 : v); update();
  } else if (d.part) { $('v-return').dataset.part = d.part; drawReturn(result); document.querySelector(`#r-seg [data-part="${d.part}"]`).focus({ preventScroll: true }); }
  else if (d.line) { const t = ui.ticked[state.year] = { ...ui.ticked[state.year] }; if (t[d.line]) delete t[d.line]; else t[d.line] = true; saveUi(); drawReturn(result); document.querySelector(`[data-line="${d.line}"]`)?.focus({ preventScroll: true }); }
  else if (d.flag) {
    if (state.confirmed[d.flag]) delete state.confirmed[d.flag]; else state.confirmed[d.flag] = true;
    const open = result.flags.filter(f => !state.confirmed[f.id]).length, n = result.flags.length;
    b.setAttribute('aria-pressed', String(!!state.confirmed[d.flag])); // in place, so the tick can spring
    $('level').textContent = `${n - open} of ${n} checked`; $('level').style.setProperty('--lv', (n - open) / n);
    $('r-seg').firstElementChild.lastChild.data = ' ' + open; save();
  } else if (d.civil) { setValue('household.civil', d.civil); update(); redraw(); document.querySelector(`[data-civil="${d.civil}"]`)?.focus({ preventScroll: true }); }
  else if (d.kids) { if (d.kids > 0) addChild(); else state.children = state.children.slice(0, -1); update(); drawAsk(); document.querySelector(`[data-kids="${d.kids}"]`)?.focus({ preventScroll: true }); }
  else if ('moved' in d) {
    const list = state.residence.periods;
    if (list.length > 1) { state.residence.periods = [Object.assign(list[0], { from: 1, to: 12 })]; }
    else { list[0].to = 6; const id = addAddress(); findObject(id).from = 7; }
    update(); drawAsk(); document.querySelector('[data-moved]').focus({ preventScroll: true });
  } else if (d.moveMonth) { const list = state.residence.periods, m = Number(d.moveMonth); list[1].from = m; if (list[1].to < m) list[1].to = 12; list[0].from = 1; list[0].to = m - 1; update(); drawAsk(); document.querySelector(`[data-move-month="${m}"]`).focus({ preventScroll: true }); }
  else if (d.askWho) { askWho = d.askWho; askJob = null; drawAsk(); }
  else if (d.askJob) { askJob = d.askJob; drawAsk(); }
  else if (d.kind) { setValue(askJob + '.status', d.kind); update(); drawAsk(); }
  else if (d.paid) {
    const item = PAID.find(x => x[0] === d.paid), on = item[2]() || askOn.has(d.paid);
    if (on) { askOn.delete(d.paid); item[4](state); if (d.paid === 'premiums') state.edited['household.premiums'] = true; } else askOn.add(d.paid);
    update(); drawAsk(); document.querySelector(`[data-paid="${d.paid}"]`).focus({ preventScroll: true });
  } else if (b.id === 'btn-copy') copyData();
  else if (b.id === 'btn-load') loadData();
  else if (b.id === 'btn-reviewed') { state.copiedFrom = null; update(); $('year-btn').focus({ preventScroll: true }); }
});
$('sheet').addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
$('ask').addEventListener('cancel', e => { e.preventDefault(); closeAsk(); });
// Expert mode: Enter goes to the next field, Shift and Enter to the one before
$('x-in').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  const list = [...$('x-in').querySelectorAll('input:not([readonly]):not([hidden]), select')], next = list[list.indexOf(e.target) + (e.shiftKey ? -1 : 1)];
  if (next) { e.preventDefault(); next.focus(); next.select?.(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('#year.open, #set.open, #plus.open')) { const id = document.querySelector('#year.open, #set.open, #plus.open').id; closeMenus(); $(id + '-btn').focus(); } });
desk.addEventListener('change', () => { if (inExpert()) drawExpert(); });
addEventListener('scroll', () => document.body.classList.toggle('scrolled', window.scrollY > 110), { passive: true });
let resizing = 0;
addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { layoutBlocks(); markTab(); moveLens(true); }); });

async function copyData() {
  const box = $('data-text');
  box.value = JSON.stringify(store, null, 1);
  try { await navigator.clipboard.writeText(box.value); $('data-msg').textContent = 'Copied.'; }
  catch (e) { box.focus(); box.select(); $('data-msg').textContent = 'Copying is blocked here. The text is selected: copy it by hand.'; }
}
function loadData() {
  try {
    const clean = cleanStore(JSON.parse($('data-text').value));
    if (!clean) throw new Error('shape');
    store = clean;
    showYear(store.year);
    $('data-msg').textContent = 'Loaded.';
  } catch (e) { $('data-msg').textContent = 'This is not household data from this page. Paste the complete text you copied and press Load again.'; }
}

findSample();

// Puts a tax year on screen and redraws everything that depends on it
function showYear(year) {
  unread = {}; what = {}; openBlock = null; mark = null; copyOn = null;
  Object.keys(drafts).forEach(closeDraft); // open certificate panels belong to the year being left
  state = openYear(store, year);
  update(); if (inExpert()) drawExpert();
}

/* ---------- Start ---------- */
let started = false;
function start(data) {
  const saved = cleanStore(data) || cleanStore(stored(STORE));
  store = saved || defaultStore();
  const u = stored(UISTORE) || {}, wish = (navigator.language || 'en').slice(0, 2);
  ui = { lang: LANGS.includes(u.lang) ? u.lang : LANGS.includes(wish) ? wish : 'en', seen: u.seen === true, expert: u.expert === true, theme: ['light', 'dark'].includes(u.theme) ? u.theme : 'auto', ticked: u.ticked && typeof u.ticked === 'object' ? u.ticked : {} };
  if (!started) { buildBlocks(); started = true; }
  showYear(store.year); setTheme(ui.theme); setLang(ui.lang); setExpert(ui.expert, true); show('tax', true);
  if (!saved && !ui.seen) openAsk();
  requestAnimationFrame(() => { layoutBlocks(); moveLens(true); });
}
window.claude?.hot?.snapshot?.(() => store);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
</script>
</body>
</html>
