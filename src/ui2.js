/* ---------- Tables inside sheets ---------- */
const cell = (n, two) => `<td class="n${Math.abs(n) < 0.005 ? ' zero' : ''}">${two ? chf2(n) : chf(n)}</td>`;
const table = (head, body, cls = '') => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(head[0])}"><table class="${cls}"><thead><tr>${head.slice(1).map((h, i) => `<th scope="col"${i && !['Status', 'Home', 'First-entitled'].includes(h) ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (label, cells, cls = '', rule = '') => `<tr class="${cls}"><th scope="row">${label}${rule ? `<span class="rule">${rule}</span>` : ''}</th>${cells}</tr>`;
const chip = status => `<span class="chip ${status}">${{ verified: 'Verified', checked: 'Checked', provisional: 'Provisional', confirm: 'To confirm' }[status]}</span>`;

// brief leaves out the rules and the lines that are 0
function waterfallHtml(r, brief) {
  const f = r.federal.units[0], c = r.canton.units[0]; // c is missing when the canton is not loaded
  const cells = (a, b) => cell(a) + (c ? cell(b) : '');
  let html = '';
  f.rows.forEach((row, i) => {
    const o = c ? c.rows[i] : row;
    if (!brief || row.amount || o.amount) html += tr(row.key === 'married' ? o.label : row.label, cells(row.amount, o.amount), '', brief ? '' : row.rule === o.rule ? row.rule : `Federal: <span>${row.rule}</span><br><span>${CANTON[r.canton.code]}</span>: <span>${o.rule}</span>`);
    if (row.key === 'otherIncome') html += tr('Gross income', cells(f.income, c?.income), 'total');
    if (row.key === 'otherDed') html += tr('Net income', cells(f.netIncome, c?.netIncome), 'total');
  });
  html += tr('Taxable income', cells(f.taxable, c?.taxable), 'grand', brief || c?.exact ? '' : 'Rounded down to the next 100');
  return (c ? '' : `<p class="info">Federal deductions only. The cantonal ones are not available yet for ${cantonText(r.canton.code)}.</p>`)
    + table(['From gross to taxable income', 'Income and deductions', 'Federal', ...(c ? [CANTON[r.canton.code]] : [])], html);
}

const HOME = { OTHER: 'Other', ABROAD: 'Abroad' };
function allowancesHtml(r) {
  const a = r.allowances;
  let html = a.overridden ? `<p class="info">You entered ${chf(a.total)} as received. This replaces the calculated ${chf(a.computed)} in your taxable income.</p>` : '';
  html += table(['Family allowances', 'Allowance', 'CHF'],
    state.children.filter(c => !unborn(c)).map(c => {
      const own = a.rows.filter(x => x.childId === c.id), birth = a.births.find(b => b.childId === c.id);
      return tr(`<span>${esc(c.name)}</span>, <span>monthly allowances</span>`, cell(sum(own, x => x.total)), '', `${own.length} ${own.length === 1 ? 'month' : 'months'}`)
        + (birth ? tr(`<span>${esc(c.name)}</span>, <span>birth allowance</span>`, cell(birth.amount), '', `${MONTHS[birth.month - 1]}, ${CANTON[birth.canton]}`) : '');
    }).join('') + tr('Calculated total', cell(a.computed), 'grand'));
  html += '<p class="info">One allowance per child and month. Home is the canton where the child lives that month. The parent whose allowance canton matches it comes first, otherwise the parent with the higher salary. The other fund tops up the difference (FamZG art. 7).</p>';
  for (const c of state.children) {
    const own = a.rows.filter(x => x.childId === c.id);
    if (!own.length) continue;
    html += `<h3>${esc(c.name)}</h3>` + table([c.name, 'Month', 'Home', 'First-entitled', 'Amount', 'Top-up', 'Total'],
      own.map(x => tr(MONTHS[x.month - 1].slice(0, 3), `<td>${HOME[x.home] || x.home || ''}</td><td class="t"><span>${esc(nameOf(x.first))}</span>, ${x.firstCanton}</td>${cell(x.amount)}<td class="n${x.diff ? '' : ' zero'}">${x.diff ? `${chf(x.diff)} (${x.otherCanton})` : '0'}</td>${cell(x.total)}`)).join(''), 'months');
  }
  return html;
}

function timelineHtml(r) {
  return r.persons.map(p => {
    const pass = p.passThrough > 0, who = esc(nameOf(p.id));
    const passCell = n => (pass ? `<td class="n${n ? '' : ' zero'}">${n ? `+${chf(n)} / \u2212${chf(n)}` : '0'}</td>` : '');
    const rows = p.timeline.map(m => tr(MONTHS[m.month - 1].slice(0, 3), `<td class="t">${m.statuses.map(s => `<span>${SHORT[s]}</span>`).join(' + ')}${m.hasBonus ? ', <span>with bonus</span>' : ''}</td><td class="n${m.gross ? '' : ' zero'}">${chf(m.gross)}${m.foreign.map(x => `<span class="rule">${esc(x.code)} ${chf(x.amount)}</span>`).join('')}</td>${cell(-m.contrib)}${cell(m.net)}${passCell(m.passThrough)}`)).join('');
    const x = p.extras;
    const extra = Math.abs(x.gross) + Math.abs(x.contrib) > 0.005 ? tr('One-off', `<td class="t">Other contributions paid</td>${cell(x.gross)}${cell(-x.contrib)}${cell(x.net)}${passCell(x.passThrough)}`) : '';
    return `<h3>${who}</h3>` + table([nameOf(p.id), 'Month', 'Status', 'Gross', 'Deducted', 'Net', ...(pass ? ['Employer half, in / out'] : [])],
      rows + extra + tr('Year', `<td></td>${cell(p.gross)}${cell(-p.cashContrib)}${cell(p.cashNet)}${passCell(p.passThrough)}`, 'grand'), 'months')
      + (pass ? `<p class="info">The employer adds its half (CHF ${chf(p.passThrough)} for the year), which is passed on to the compensation office with FAK and admin costs. Net effect zero, so it is not in gross or net.</p>` : '');
  }).join('');
}

function individualHtml(r) {
  const ch = PARAMS[state.year].ch;
  if (!ch.individualChild) return '<p class="info">Preview available for 2026 only.</p>';
  if (!isMarried()) return '<p class="info">The preview compares married couples. You are single, so nothing changes in this comparison.</p>';
  const p = previewIndividual(state), diff = p.tax - r.federal.tax;
  return table(['Individual taxation', 'Federal tax', 'Taxable income', 'Tax'],
    p.units.map(u => tr(`<span>${esc(nameOf(u.ids[0]))}</span>, <span>alone</span>`, cell(u.taxable) + cell(u.tax))).join('')
    + tr('Both, taxed individually', '<td></td>' + cell(p.tax), 'total')
    + tr('Joint tax 2026', cell(r.federal.taxable) + cell(r.federal.tax), 'total')
    + tr('Difference', `<td></td><td class="n">${diff > 0 ? '+' : ''}${chf(diff)}</td>`, 'grand'))
    + `<p class="info">Uses the 2026 single tariff, a child deduction of ${chf(ch.individualChild.v)} (${chf(ch.child.v)} today), and splits children, childcare and insurance premiums ${ch.childSplit.v}/${100 - ch.childSplit.v}. The 2032 tariff is not in this tool yet; cantonal rules are not known.</p>`;
}

function paramsHtml() {
  const show = p => {
    if (p.unit === 'rate') return String(p.v);
    if (p.unit === 'ages') return p.v.map(([a, b, x]) => `Age ${a} to ${b}: ${x}%`).join('<br>');
    if (p.unit === 'months') return p.v.map((v, i) => `${MONTHS[i]} ${v.toFixed(4)}`).join('<br>');
    if (p.unit === 'communes') { const x = communesOf(p.v, state.year), v = x.map(c => c[3 + COMMUNE_YEARS.indexOf(state.year)]); return `${x.length} communes, ${Math.min(...v)}% to ${Math.max(...v)}%`; }
    if (p.unit === 'pct') return p.v + '%';
    if (p.unit === 'km') return p.v.map(x => x[2].toFixed(2)).join(' / ');
    if (p.unit === 'steps') return `${chf(p.v[0][1])} up to ${chf(p.v[0][0])}, then falling to 0`;
    if (p.unit === 'amounts') return p.v.map(chf).join(' / ');
    if (p.unit === 'relief') return `${chf(p.v[0])}<br>up to ${chf(p.v[1])} of net income`;
    if (p.v === Infinity) return 'No maximum';
    if (p.unit === 'table') return p.v.length + ' brackets';
    if (p.unit === 'years') return p.v + ' years';
    if (p.unit === 'allowance') return `${p.v.base}${p.v.older ? `<br>${p.v.older} after age 12` : ''}${p.v.third > p.v.base ? `<br>${p.v.third} from 3rd child` : ''}<br>${p.v.birth ? `Birth: ${chf(p.v.birth)}` : 'Birth: none'}`;
    return Number.isInteger(p.v) ? chf(p.v) : chf2(p.v);
  };
  const local = PARAMS[state.year].cantons[decCanton()] || PARAMS[state.year].fr, from = { ...PARAMS[state.year], canton: local };
  const names = { social: 'Social insurance and pillar 3a', pension: 'Pension fund estimates', allowances: 'Family allowances per month', ch: 'Federal tax', canton: CANTON[local.code], fx: 'Exchange rates, annual average', fxMonthly: 'Exchange rates, monthly average' };
  const body = Object.entries(names).filter(([k]) => Object.keys(from[k] || {}).length).map(([k, title]) => `<tr class="level"><th scope="rowgroup" colspan="2">${title}</th></tr>`
    + Object.values(from[k]).filter(p => p && p.label)
      .map(p => tr(p.label, `<td class="n">${show(p)}</td>`, '', `<span data-raw>${esc(p.src)}</span> ${chip(p.status)}`)).join('')).join('')
    + (PARAMS[state.year].fxNote ? `<tr><th scope="row" colspan="2">${PARAMS[state.year].fxNote}</th></tr>` : '');
  return table(['Where the numbers come from', 'Parameter and source', 'Value'], body, 'params');
}

/* ---------- Tax: total, jobs of the year, three blocks ---------- */
let openBlock = null;
// Jobs of one person, side by side in time; jobs that overlap go to a second lane
function lanesOf(p) {
  const lanes = [];
  [...p.periods].filter(periodValid).sort((a, b) => a.from - b.from).forEach((x, i) => {
    let lane = lanes.find(l => l[l.length - 1].x.to < x.from);
    if (!lane) lanes.push(lane = []);
    lane.push({ x, i });
  });
  return lanes;
}
const births = () => state.children.filter(c => c.year === state.year && c.home === 'yes');
// The jobs of the year as bars. As a picker they choose the job shown below; otherwise they open it.
function lanesHtml(pick) {
  const born = births();
  return (pick ? '' : `<h2 id="lanes-title">Jobs in ${state.year}</h2>`) + activePersons().map((p, n) => {
    const lanes = lanesOf(p), who = pick ? `<span class="who">${esc(nameOf(p.id))}</span>` : `<button type="button" class="who" data-open="household">${esc(nameOf(p.id))}</button>`;
    if (!lanes.length) return `<div class="lane">${who}<button type="button" class="bar idle press" style="grid-column:span 12" data-add-period="${p.id}">Add a job</button></div>`;
    return lanes.map((l, k) => `<div class="lane">${k ? '<span class="who"></span>' : who}${l.map(({ x, i }, j) => { const gap = x.from - (j ? l[j - 1].x.to : 0) - 1;
      return `${gap > 0 ? `<span style="grid-column:span ${gap}"></span>` : ''}<button type="button" class="bar press ${x.status === 'none' ? 'idle' : (n ? 'b' : 'a') + i % 2}${x.to - x.from < 3 ? ' short' : ''}" style="grid-column:span ${x.to - x.from + 1}" ${pick ? `data-pick="${x.id}" aria-pressed="${x.id === pickJob}"` : `data-open-job="${x.id}"`}><span>${esc(jobName(x))}</span><small>${esc(payText(x))}</small></button>`; }).join('')}</div>`).join('');
  }).join('') + `<div class="letters" aria-hidden="true"><span class="who"></span>${MONTHS.map((m, i) => `<span class="${born.some(c => c.month === i + 1) ? 'hot' : ''}"><span class="s">${m[0]}</span><span class="l">${m.slice(0, 3)}</span></span>`).join('')}</div>`;
}
const drawLanes = () => { $('lanes').innerHTML = lanesHtml(); };
function buildBlocks() {
  $('blocks').innerHTML = [0, 1, 2].map(i => `<button type="button" class="block" data-block="${i}" aria-expanded="false"><span class="name"></span><span class="num"></span><span class="steps"></span></button>`).join('');
}
// How the other cantons get to their amount, step by step
const personalTax = (n, step) => (n > 0 ? step('Personal tax', chf(n)) : '');
function cantonSteps(c, step) {
  const u = c.units[0], kids = result.children.length, out = [step('Taxable income', chf(c.taxable))], credit = u.credit > 0 ? step(kids === 1 ? 'One child' : `${kids} children`, chf(-u.credit)) : '';
  if (c.code === 'VS') out.push(step('Tax on that', chf(u.base)), u.rebate > 0 ? step('Family reduction', chf(-u.rebate)) : '', credit);
  else if (c.code === 'BL') out.push(step('Tax on that', chf(u.base)), credit);
  else out.push(step('Base tax', chf(c.base)), step('The canton takes', showNumber(c.rules.cantonalPct.v) + ' %'));
  if (u.capped) out.push(step('Legal maximum reached', chf(c.cantonal)));
  return out.join('') + personalTax(c.head.cantonal, step);
}
function communeSteps(c, step, commune) {
  const u = c.units[0], takes = step(`${esc(commune)} takes`, showNumber(state.residence.coef) + ' %'), out = [];
  if (c.code === 'VS') out.push(step('Tax on that', chf(u.baseCommune)), u.rebateCommune > 0 ? step('Family reduction', chf(-u.rebateCommune)) : '');
  else if (c.code === 'BL') out.push(step('Cantonal tax', chf(c.cantonal)), takes);
  else out.push(step('Base tax', chf(u.baseCommune ?? c.base)), takes);
  if (u.capped) out.push(step('Legal maximum reached', chf(c.communal)));
  return out.join('') + personalTax(c.head.communal, step);
}
function drawBlocks(r) {
  const f = r.federal, c = r.canton, kids = r.children.length, commune = c.commune || 'commune';
  const step = (label, value) => `<span><span>${label}</span><b>${value}</b></span>`;
  const none = `Not available yet for ${cantonText(c.code)}`;
  const wealth = n => (c.available && n > 0 ? step('Wealth tax', chf(n)) : '');
  const data = [
    ['Federal', f.available ? chf(f.tax) : null, `Not available yet for single people in ${state.year}`, step('Taxable income', chf(f.taxable)) + step('Tax on that', chf(f.taxBefore)) + (f.credit > 0 ? step(kids === 1 ? 'One child' : `${kids} children`, chf(-f.credit)) : '')],
    [c.available ? `Canton of ${CANTON[c.code]}` : 'Canton', c.available ? chf(c.totalCantonal) : null, none, c.available && c.code !== 'FR' ? cantonSteps(c, step) + wealth(c.wealth.cantonal) : c.available ? step('Taxable income', chf(c.taxable)) + step(isMarried() ? 'Rate for half of it' : 'Rate', c.rate.toFixed(2) + ' %') + step('Base tax', chf(c.base)) + step('The canton takes', PARAMS[state.year].fr.cantonalPct.v + ' %') + wealth(c.wealth.cantonal) : ''],
    [`Commune of ${commune}`, c.available ? chf(c.totalCommunal) : null, none, c.available && c.code !== 'FR' ? communeSteps(c, step, commune) + wealth(c.wealth.communal) : c.available ? step('Base tax', chf(c.base)) + step(`${esc(commune)} takes`, showNumber(state.residence.coef) + ' %') + wealth(c.wealth.communal) : '']
  ];
  data.forEach(([name, amount, why, steps], i) => {
    const b = $('blocks').children[i], num = b.children[1];
    b.children[0].textContent = name;
    num.textContent = amount ?? why; num.classList.toggle('text', amount === null);
    b.children[2].innerHTML = steps;
    b.disabled = amount === null;
  });
  if (openBlock !== null && data[openBlock][1] === null) openBlock = null;
  layoutBlocks();
}
// Sizes follow the amounts and the window. Opening one block makes the others step aside.
function layoutBlocks() {
  const list = [...$('blocks').children], c = result?.canton;
  if (!list.length || !$('v-tax').offsetWidth) return;
  const W = $('v-tax').clientWidth, top = $('tax-top').offsetHeight, vh = innerHeight, share = c?.available ? Math.min(.66, Math.max(.52, c.cantonal / Math.max(1, c.cantonal + c.communal))) : .59;
  const open = openBlock, sizes = [], rows = i => list[i].children[2].childElementCount;
  let wide, total;
  $('v-tax').classList.toggle('opened', open !== null);
  if (desk.matches) {
    const w = open === 0 ? [.39, .35, .26] : open === 1 ? [.174, .56, .266] : open === 2 ? [.174, .386, .44] : [.174, .826 * (.41 + share * .275), 0];
    if (open === null) w[2] = 1 - w[0] - w[1];
    const steps = Math.max(rows(1), rows(0), rows(2)), H = Math.max(vh - top, 262 + steps * 62);
    w.forEach(x => sizes.push(x * W));
    wide = sizes.map((s, i) => s >= 420 && rows(i) > 0);
    list.forEach((b, i) => { b.style.setProperty('--w', sizes[i] + 'px'); b.style.setProperty('--h', H + 'px'); });
    total = top + H;
  } else {
    // Closed, the page is just tall enough to scroll the total away: the blocks then stand still under the buttons,
    // and the commune shows its steps above the floating bar, wherever the phone puts that bar
    const bar = Math.max(80, vh - $('tabs').getBoundingClientRect().top), head = 66, row = 60 + bar, full = 98 + bar;
    const need = i => 172 + rows(i) * 59 + (i === 2 ? bar + 12 : 6);
    const room = Math.max(vh - head, 0), rest = vh - top - 54;
    if (open === null) { sizes.push(54, Math.max(96, rest - Math.max(full, Math.round(rest * (1 - share))))); sizes.push(Math.max(room - 54 - sizes[1], 118 + rows(2) * 59 + bar)); }
    else if (open === 0) { sizes.push(0, 104, row); sizes[0] = Math.max(need(0), room - 104 - row); }
    else if (open === 1) { sizes.push(54, 0, row); sizes[1] = Math.max(need(1), room - 54 - row); }
    else { sizes.push(54, 76, 0); sizes[2] = Math.max(need(2), room - 130); }
    wide = sizes.map((s, i) => i === open);
    list.forEach((b, i) => { b.style.setProperty('--h', sizes[i] + 'px'); b.style.removeProperty('--w'); });
  }
  $('v-tax').style.height = desk.matches ? Math.max(total, vh) + 'px' : '';
  list.forEach((b, i) => {
    const num = b.children[1], nat = num.offsetWidth || 1, pad = desk.matches ? 72 : 40, box = (desk.matches ? sizes[i] : W) - pad;
    const small = !desk.matches && !wide[i] && (open !== null || i === 0);
    const best = desk.matches ? (i === 1 ? (wide[1] ? 1 : .7) : i === 2 ? (wide[2] ? .8 : .6) : wide[0] ? .8 : .42) : wide[i] ? 1.1 : small ? .32 : i === 1 ? Math.min(1, (sizes[1] - 48) / 80) : Math.min(.66, sizes[1] / 160);
    const k = Math.min(best, box / nat);
    num.style.setProperty('--k', k);
    num.style.setProperty('--x', small ? `${W - 40 - nat * k}px` : `${-nat * k * .012}px`);
    b.classList.toggle('wide', wide[i]); b.classList.toggle('small', small); b.classList.toggle('peek', !desk.matches && open === null && i === 2 && rows(2) > 0);
    b.setAttribute('aria-expanded', String(wide[i]));
  });
}

const exampleKeys = () => {
  const keys = [];
  for (const p of activePersons()) {
    keys.push(p.id + '.birthYear');
    for (const x of p.periods) if (x.status !== 'none' && !x.certificate) keys.push(x.id + '.annual', x.id + '.nbu', ...(x.pensionMode === 'amount' && x.bvg === 'yes' ? [x.id + '.pension'] : []));
  }
  for (const c of state.children) keys.push(c.id + '.month', c.id + '.year', c.id + '.childcare');
  return [...keys, 'household.premiums'].filter(isExample);
};
const taxTitle = r => {
  const c = r.canton.available, f = r.federal.available;
  return !f && !c ? `Your tax for ${state.year}` : c && f ? `Your tax for ${state.year}, in francs` : c ? `Your Fribourg tax for ${state.year}, in francs` : `Your federal tax for ${state.year}, in francs`;
};
const estimateNote = r => (r.canton.available && r.canton.code !== 'FR' ? '<span>Canton and commune are an estimate.</span> ' : '');
function drawTotal(r) {
  $('tax-title').textContent = taxTitle(r);
  if (!inExpert()) $('live').textContent = r.total === null ? '\u2013' : 'CHF ' + chf(r.total);
  $('s-total').textContent = r.total === null ? '\u2013' : chf(r.total);
  $('s-share').textContent = r.avgRate === null ? 'Not available yet' : `${r.avgRate.toFixed(r.avgRate < 10 ? 1 : 0)}% of ${isMarried() ? 'your family\u2019s' : 'your'} income`;
  const n = exampleKeys().length;
  $('s-note').innerHTML = estimateNote(r) + (state.copiedFrom ? `<span>Copied from ${state.copiedFrom}. Check every entry.</span> <button type="button" class="link" id="btn-reviewed">Done checking</button> ` : '')
    + (n ? `<span>${n === 1 ? 'One example value is' : `${n} example values are`} still in use.</span> <button type="button" class="link" data-ask>Enter yours</button>` : '');
}

/* ---------- Year ---------- */
function drawYear(r) {
  const people = activePersons(), born = births();
  $('cal').style.setProperty('--n', people.length);
  const pct = n => (n / 12 * 100).toFixed(3) + '%';
  $('cal').innerHTML = '<span class="head"></span>' + people.map(p => `<span class="head">${esc(nameOf(p.id))}</span>`).join('')
    + `<div class="col" aria-hidden="true">${MONTHS.map((m, i) => `<i style="top:calc(${pct(i)} + 10px)" class="${born.some(c => c.month === i + 1) ? 'hot' : ''}">${m.slice(0, 3)}</i>`).join('')}</div>`
    + people.map((p, n) => {
      const lanes = lanesOf(p);
      if (!lanes.length) return `<div class="col"><button type="button" class="job idle press" style="inset:0" data-add-period="${p.id}"><b>Add a job</b></button></div>`;
      return `<div class="col${lanes.length > 1 ? ' narrow' : ''}">${lanes.flatMap((l, k) => l.map(({ x, i }) => { const months = x.to - x.from + 1;
        return `<button type="button" class="job press ${x.status === 'none' ? 'idle' : (n ? 'b' : 'a') + i % 2}${months < 2 ? ' thin' : ''}" data-open-job="${x.id}" style="top:${pct(x.from - 1)};height:calc(${pct(months)} - 4px);left:calc(${k} * 100% / ${lanes.length});width:calc(100% / ${lanes.length}${lanes.length > 1 ? ' - 4px' : ''})"><b>${esc(jobName(x))}</b><span>${esc(payText(x))}</span></button>`; })).join('')}${n ? '' : born.map(c => `<span class="glass born" style="top:calc(${pct(c.month - 1)} + 6px);right:6px"><span>${esc(c.name)}</span> <span>born</span></span>`).join('')}</div>`;
    }).join('');
  const kids = state.children, list = state.residence.periods;
  $('year-rows').innerHTML = rowButton('data-open="household"', 'Household', `${isMarried() ? 'Married' : 'Single'}`, '')
    + rowButton('data-open="address"', 'Where you lived', list.map(a => esc(a.commune.trim() || CANTON[a.canton])).join(', '), '')
    + kids.map(c => rowButton(`data-open="child" data-id="${c.id}"`, esc(c.name.trim() || 'Child'), bornText(c), '')).join('')
    + (lastYear() && copyChanges().length ? rowButton('data-open="copy"', `Copy from ${state.year - 1}`, 'Take over costs, names or jobs from last year', '') : '')
    + rowButton('data-open="allowances"', 'Family allowances', r.allowances.overridden ? 'As you received them' : 'Worked out month by month', chf(r.allowances.total))
    + rowButton('data-open="pay"', 'Pay month by month', 'After social contributions and pension', chf(sum(r.persons, p => p.cashNet)))
    + rowButton('data-open="income"', 'From gross to taxable income', 'Every deduction, federal and cantonal', '');
}

/* ---------- Deductions ---------- */
let what = {}; // slider positions by person, not saved
let whoId = 'personA';
const totalWith = change => { const s = structuredClone(state); change(s); return computeTax(s).total; };
function limitOf(id) { return result.persons.find(p => p.id === id)?.p3aLimit || 0; }
function drawDeduct(r) {
  if (!findPerson(whoId)) whoId = 'personA';
  const p = findPerson(whoId), limit = Math.floor(limitOf(whoId)), name = nameOf(whoId);
  $('d-who').innerHTML = isMarried() ? segment(activePersons().map(x => [x.id, nameOf(x.id)]), whoId, 'data-who', 'Pillar 3a for') : '';
  $('d-track').hidden = $('d-use').hidden = !limit;
  if (!limit) { $('d-label').textContent = 'Pillar 3a'; $('d-save').textContent = '\u2013'; $('d-if').textContent = 'Needs earned income in the year.'; $('d-limit').textContent = ''; }
  else drawSlider();
  void name; void p;
  const units = (r.canton.units[0] || r.federal.units[0]).rows, amount = (...keys) => sum(units.filter(x => keys.includes(x.key)), x => Math.abs(x.amount));
  const h = state.household, people = activePersons(), base = r.total;
  const effect = change => { const d = Math.round(totalWith(change) - base); return d > 0 ? `Lowers your tax by CHF ${chf(d)}` : 'Entered, but it changes nothing'; };
  const rows = [
    ['care', 'Daycare', amount('childcare'), sum(state.children, c => c.childcare) > 0, s => s.children.forEach(c => { c.childcare = 0; })],
    ['health', r.canton.code === 'ZG' ? 'Health insurance and rent' : 'Health insurance', amount('insurance', 'otherPrem'), true, null, r.canton.code === 'FR' ? 'Flat amount in Fribourg' : 'Premiums paid, up to the maximum'],
    ['travel', 'Commuting and meals', amount('commute', 'meals'), people.some(p => p.commute || p.commuteKm || p.mealDays), s => s.persons.forEach(p => { p.commute = p.commuteKm = p.mealDays = 0; })],
    ['work', 'Work costs', amount('prof'), true, null, 'A share of net salary, automatic'],
    ['pension', 'Pillar 3a and buy-ins', amount('p3a', 'buyin'), people.some(p => p.p3a || p.buyin), s => s.persons.forEach(p => { p.p3a = p.buyin = 0; })],
    ['medical', 'Medical costs and donations', amount('medical', 'donations'), h.medical + h.donations > 0, s => { s.household.medical = s.household.donations = 0; }],
    ['wealth', 'Savings and wealth', h.assets, h.assets + h.savingsInterest + h.debts > 0, null, 'On 31 December'],
    ['other', 'Training and other items', amount('training', 'otherDed'), people.some(p => p.training || p.otherDed || p.otherIncome), s => s.persons.forEach(p => { p.training = p.otherDed = 0; })]
  ];
  $('d-rows').innerHTML = rows.map(([id, title, n, entered, off, sub]) => rowButton(`data-open="${id}"`, title, !entered ? 'Nothing entered yet' : off && base !== null ? effect(off) : sub || '', chf(n), entered ? '' : 'Add')).join('');
}
function drawSlider() {
  const p = findPerson(whoId), limit = Math.floor(limitOf(whoId)), v = Math.min(limit, what[whoId] ?? (p.p3a || limit));
  const past = new Date().getFullYear() > state.year, counted = p.p3a > 0 && Math.abs(p.p3a - v) < 1;
  const zero = totalWith(s => { s.persons.find(x => x.id === whoId).p3a = 0; }), with_ = totalWith(s => { s.persons.find(x => x.id === whoId).p3a = v; });
  $('d-label').textContent = counted ? 'Pillar 3a saves you' : past ? 'Pillar 3a would have saved you' : 'Pillar 3a could save you';
  $('d-save').textContent = zero === null ? '\u2013' : chf(zero - with_);
  $('d-if').textContent = counted ? `CHF ${chf(v)} paid in for ${state.year}` : past ? `with CHF ${chf(v)} paid in for ${state.year}` : `if CHF ${chf(v)} is paid in for ${state.year}`;
  $('d-limit').textContent = `The limit is CHF ${chf(limit)}.`;
  const range = $('d-range');
  range.max = Math.ceil(limit / 50); range.value = Math.round(v / 50) >= Math.floor(limit / 50) && v >= limit - 49 ? range.max : Math.round(v / 50);
  range.setAttribute('aria-valuetext', `CHF ${chf(v)}`);
  $('d-track').style.setProperty('--p', limit ? v / limit : 0);
  $('d-knob').textContent = chf(v);
  $('d-use').textContent = counted ? 'Counted. Take it out again' : 'Count it in my tax';
  $('d-use').setAttribute('aria-pressed', String(counted));
}

/* ---------- Tax return ---------- */
function drawReturn(r) {
  const lines = r.canton.available ? formSheet(state, r) : null, two = r.persons.length > 1, ticked = ui.ticked[state.year] || {};
  const open = r.flags.filter(f => !state.confirmed[f.id]).length, part = $('v-return').dataset.part;
  $('r-seg').innerHTML = [['check', 'To check', open], ['codes', 'By code', lines?.length ?? 0]].map(([v, t, n]) => `<button type="button" data-part="${v}" aria-pressed="${v === part}"><span>${t}</span> ${n}</button>`).join('');
  $('r-seg').style.setProperty('--i', part === 'codes' ? 1 : 0);
  $('codes').innerHTML = !lines ? `<p class="info">The lines of the return are ready for the canton of Fribourg with one address there on 31 December.</p>`
    : `<div class="chead"><span>Tap a line once you have entered it in FriTax.</span>${two ? r.persons.map(p => `<span>${esc(nameOf(p.id))}</span>`).join('') : '<span>CHF</span>'}</div>`
      + lines.map((l, i) => { const key = l.code + (lines.findIndex(x => x.code === l.code) === i ? '' : 'b'), on = !!ticked[key];
        return `<button type="button" class="code press${l.total ? ' total' : ''}" data-line="${key}" aria-pressed="${on}"><i>${on ? '\u2713' : l.code}</i><span>${esc(l.label)}</span>${two && !l.split ? '<b></b>' : ''}${l.values.map(v => `<b>${chf(v)}</b>`).join('')}</button>`; }).join('');
  $('checks').innerHTML = r.flags.map(f => `<button type="button" class="check" data-flag="${esc(f.id)}" aria-pressed="${!!state.confirmed[f.id]}"><i>${TICK}</i><span>${esc(f.text)}</span></button>`).join('');
  const n = r.flags.length;
  $('level').textContent = n ? `${n - open} of ${n} checked` : 'Nothing to check';
  $('level').style.setProperty('--lv', n ? (n - open) / n : 1);
}

/* ---------- Expert mode ---------- */
let mark = null; // total to compare with, not saved
let pickJob = null; // the job shown on a phone, where one column fits
const CROSS = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14"/></svg>';
const PLUS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
// cols: { id, title, sub, cls, remove }. rows: a group title, or [label, column => cell or '', hint]. Rows without any cell are left out.
function matrix(cols, rows, cls = '') {
  const body = rows.map(r => (typeof r === 'string' ? r : { label: r[0], cells: cols.map(c => r[1](c.x, c)), hint: r[2] })).filter(r => typeof r === 'string' || r.cells.some(Boolean));
  const shown = body.filter((r, i) => typeof r !== 'string' || (body[i + 1] && typeof body[i + 1] !== 'string'));
  return `<div class="mx ${cls}" style="--c:${cols.length}" tabindex="-1"><div class="hd"><div class="lab"></div>${cols.map(c => `<div class="${c.cls || ''}${c.remove ? ' x' : ''}"><b>${c.title}</b>${c.sub ? `<small>${c.sub}</small>` : ''}${c.remove ? `<button type="button" class="rm" data-remove="${c.x.id}" aria-label="${c.remove}">${CROSS}</button>` : ''}</div>`).join('')}</div>`
    + shown.map(r => (typeof r === 'string' ? `<div class="g"><div class="lab">${r}</div></div>` : `<div class="r"><div class="lab"><span>${r.label}</span>${r.hint ? `<small>${r.hint}</small>` : ''}</div>${r.cells.map(c => c || '<div class="o"></div>').join('')}</div>`)).join('') + '</div>';
}
const heading = (title, action = '') => `<div class="xh"><h3>${title}</h3>${action}</div>`;
const adder = (attrs, label) => `<button type="button" class="plus press" ${attrs} aria-label="${label}">${PLUS}</button>`;
const PENSION_SHORT = { bvg: 'Legal minimum', eth: 'EPFL / ETH plan', percent: 'Percentages', amount: 'Payslip amount' };
const COMMUTE_SHORT = { cost: 'Tickets', car: 'Car', moto: 'Motorcycle', bike: 'Bicycle' };
function drawExpert(focusId) {
  if (!inExpert()) { $('x-in').innerHTML = ''; return; }
  const people = activePersons(), list = state.residence.periods, dec = addressIn(state, 12), kids = state.children, year = state.year;
  const cell = (name, label, opt = {}) => x => field(x.id, name, label, { ...opt, bare: true }), when = (test, make) => (x, c) => (test(x, c) ? make(x, c) : '');
  const yes = { options: YESNO }, month = { options: MONTH_OPT, int: true, redraw: true };
  const persons = people.map((p, n) => ({ x: p, title: `<span>${esc(nameOf(p.id))}</span>`, cls: n ? '' : 'me' }));
  const home = heading('Household', segment([['married', 'Married'], ['single', 'Single']], state.household.civil, 'data-civil', 'Civil status on 31 December'))
    + matrix(persons, [['Name', x => field(x.id, 'name', 'Name', { text: true, bare: true, hold: DEFAULT_NAME[x.id][1] })], ['Year of birth', cell('birthYear', 'Year of birth', { year: true })], ['Church member?', cell('church', 'Church member?', { options: [['none', 'No'], ['yes', 'Yes']] })],
      ['Alone with children', when(() => !isMarried(), () => field('household', 'soloParent', 'Alone with children', { ...yes, bare: true })), 'You live alone with them and pay most of their costs.']]);
  const place = heading('Where you lived', adder('data-add="move"', 'Add a move')) + '<p class="problem" id="addr-problem" role="status"></p><p class="info" id="addr-info"></p>'
    + matrix(list.map((a, i) => ({ x: a, title: `<span>${list.length > 1 ? `Address ${i + 1}` : 'All year'}</span>`, sub: list.length > 1 ? spanText(a) : '', cls: a === dec ? 'me' : '', remove: list.length > 1 ? 'Remove' : '' })),
      [['Canton', a => field(a.id, 'canton', 'Canton', { options: homeCantons(a), redraw: true, bare: true })], ['Commune', a => communeField(a, 'Commune', { bare: true })], ['From', when(() => list.length > 1, cell('from', 'From', month))], ['To the end of', when(() => list.length > 1, cell('to', 'To the end of', month))],
        [dec.canton === 'FR' ? 'Communal coefficient, %' : 'Communal tax rate, %', when(a => a === dec && isReady(a.canton), () => field('residence', 'coef', 'Communal tax rate, %', { rate: true, max: 600, bare: true })), '<span id="coef-chip"></span>'],
        ['Index of the commune, %', when(a => a === dec && a.canton === 'VS', () => field('residence', 'index', 'Index of the commune, %', { rate: true, max: 200, optional: true, bare: true })), '<span id="index-chip"></span>']]);
  // Jobs: every job side by side on a wide screen; on a phone the year itself is the switch
  const all = people.flatMap((p, n) => lanesOf(p).flat().map(({ x, i }) => ({ x, p, n, i })).concat(p.periods.filter(x => !periodValid(x)).map(x => ({ x, p, n, i: 0 }))));
  if (!all.some(j => j.x.id === pickJob)) pickJob = all[0]?.x.id ?? null;
  const jobs = (desk.matches ? all : all.filter(j => j.x.id === pickJob)).map(j => ({ x: j.x, p: j.p, title: `<span>${esc(jobName(j.x))}</span>`, sub: `${spanText(j.x)}${isMarried() ? `, ${esc(nameOf(j.p.id))}` : ''}`, cls: j.x.status === 'none' ? '' : (j.n ? 'b' : 'a') + j.i % 2, remove: 'Remove this job' }));
  const works = x => x.status !== 'none', typed = x => works(x) && !x.certificate, self = x => typed(x) && isSelfPaid(x.status), member = x => typed(x) && x.bvg === 'yes', mode = m => x => member(x) && x.pensionMode === m;
  const output = (kind, strong) => x => `<output class="o${strong ? ' strong' : ''}" data-live="${kind}" data-id="${x.id}"></output>`;
  const clash = (x, c) => (works(x) && periodValid(x) ? c.p.periods.find(q => q !== x && works(q) && periodValid(q) && q.from < x.from && q.to >= x.from) : null);
  const work = heading('Jobs', isMarried() ? adder('data-add="job"', 'Add a job change') : adder(`data-add-period="${people[0].id}"`, 'Add a job change'))
    + (desk.matches || !all.length ? '' : `<div id="x-pick" role="group" aria-label="Jobs">${lanesHtml('pick')}</div>`)
    + (!jobs.length ? '<p class="info">Add a job first.</p>' : matrix(jobs, [
      ['Employer', cell('status', 'Employer', { options: Object.entries(SHORT), redraw: true })], ['Short name', x => field(x.id, 'label', 'Short name', { text: true, bare: true, hold: SHORT[x.status], redraw: true })], ['From', cell('from', 'From', month)], ['To the end of', cell('to', 'To the end of', month)],
      ['Runs into an earlier job', (x, c) => { const q = clash(x, c); return q ? `<div class="o"><button type="button" data-end="${q.id}" data-month="${x.from - 1}">End it in ${MONTHS[x.from - 2]}</button></div>` : ''; }],
      'Salary',
      ['Yearly gross salary', x => (typed(x) ? cell('annual', 'Yearly gross salary', { strong: true })(x) : works(x) ? output('annual', true)(x) : '')],
      ['Salary currency', when(typed, cell('currency', 'Salary currency', { options: CURRENCIES.map(c => [c, c === 'OTHER' ? 'Other' : c]), redraw: true }))], ['Currency code, 3 letters', when(x => typed(x) && x.currency === 'OTHER', cell('currencyCode', 'Currency code, 3 letters', { code: true }))],
      ['Exchange rate to CHF', when(x => works(x) && isForeign(x) && (!x.certificate || x.certificate.foreign), x => field(x.id, 'rate', 'Exchange rate to CHF', { fx: true, bare: true, after: `<button type="button" class="link" data-fx-box="${x.id}" data-fx-use="${x.id}">Use the federal rate</button>` })), 'Federal rate until you type your own.'],
      ['Counted for the months worked, CHF', when(works, output('share'))],
      ['Bonus or one-off payments', when(typed, cell('bonus', 'Bonus or one-off payments')), 'Counted in full, in the last month of the job.'],
      ['Employer adds its half', when(self, cell('employerAdds', 'Employer adds its half', yes)), 'Of the social contributions, on top of the salary.'], ['Other contributions, not refunded', when(self, cell('otherContrib', 'Other contributions, not refunded')), 'FAK and admin costs, total for this job.'],
      ['Salary certificate', when(works, x => `<div class="o"><button type="button" data-open="cert" data-id="${x.id}">${x.certificate ? 'Change' : drafts[x.id]?.phase === 'review' ? 'Check it' : 'Add'}</button></div>`)],
      'Pension fund',
      ['Member', when(works, cell('bvg', 'Member', { ...yes, redraw: true }))], ['Contribution from', when(member, cell('pensionMode', 'Contribution from', { options: Object.entries(PENSION_SHORT), redraw: true }))],
      ['Workload, %', when(mode('eth'), cell('workload', 'Workload, %', { rate: true, max: 100 }))], ['Your rate, %', when(mode('percent'), cell('pensionPct', 'Your rate, %', { need: true, rate: true, max: 100 }))], ['Insured salary per year (CHF)', when(mode('percent'), cell('pensionInsured', 'Insured salary per year (CHF)', { need: true }))],
      ['Extra per month, CHF', when(x => member(x) && x.pensionMode !== 'amount', cell('pensionExtra', 'Extra per month, CHF')), 'Risk cover, admin costs or a higher plan.'],
      ['You pay per month, CHF', x => (mode('amount')(x) ? cell('pension', 'You pay per month, CHF')(x) : works(x) && x.bvg === 'yes' ? output('pension')(x) : '')],
      'Insurance and allowances',
      ['Accident insurance (NBU), %', when(typed, cell('nbu', 'Accident insurance (NBU), %', { rate: true, max: 100 }))], ['Daily sickness insurance (KTG), %', when(typed, cell('ktg', 'Daily sickness insurance (KTG), %', { rate: true, max: 100 }))],
      ['Canton paying the family allowance', when(works, cell('canton', 'Canton paying the family allowance', { options: [['RES', 'Where you live'], ...cantonList(), ['none', 'None']] })), 'Usually where the employer is registered; where you live if you pay the contributions yourself.']
    ], 'jobs') + (desk.matches ? '' : `<button type="button" class="link" data-remove="${pickJob}">Remove this job</button>`));
  const here = c => !unborn(c), baby = c => c.year === year;
  const children = heading('Children', adder('data-add="child"', 'Add a child')) + (!kids.length ? '<p class="info">No children entered.</p>' : matrix(kids.map(c => ({ x: c, title: `<span>${esc(c.name.trim() || 'Child')}</span>`, sub: `${MONTHS[c.month - 1]} ${c.year}`, remove: 'Remove this child' })), [
    ['Name', cell('name', 'Name', { text: true, redraw: true })], ['Birth month', cell('month', 'Birth month', month)], ['Birth year', cell('year', 'Birth year', { options: Array.from({ length: 31 }, (_, i) => [2026 - i, String(2026 - i)]), int: true, redraw: true })],
    ['Lives with you', when(here, cell('home', 'Lives with you', yes))], ['Childcare costs', when(here, cell('childcare', 'Childcare costs')), 'Paid to a creche or carer, after subsidies, without meals.'], ['Still in education', when(c => here(c) && c.year <= year - 18, cell('education', 'Still in education', yes))],
    ['Maternity leave', when(baby, cell('leave', 'Maternity leave', { redraw: true, options: [...people.map(p => [p.id, nameOf(p.id)]), ['none', 'Nobody'], ['unsure', 'Open']] }))], ['Full salary during the leave', when(c => baby(c) && findPerson(c.leave), cell('leavePay', 'Full salary during the leave', { options: [...YESNO, ['unsure', 'Open']] }))]]));
  const ride = m => x => (x.commuteMode === 'cost') === m;
  const each = heading('Deductions') + matrix(persons, [['Pillar 3a paid in', cell('p3a', 'Pillar 3a paid in')], ['Pension buy-in paid privately', cell('buyin', 'Pension buy-in paid privately'), people.map(buyinHint).filter(Boolean)[0]],
    ['Way to work', cell('commuteMode', 'Way to work', { options: Object.entries(COMMUTE_SHORT), redraw: true }), 'Car or motorcycle only if public transport is missing or unreasonable.'], ['Tickets for the year', when(ride(true), cell('commute', 'Tickets for the year'))], ['Distance one way, km', when(ride(false), cell('commuteKm', 'Distance one way, km', { rate: true, max: 500 })), 'Counts from 1.5 km.'], ['Days travelled', when(ride(false), cell('commuteDays', 'Days travelled', { max: 366 })), '220 is a full year. Leave out home-office days.'],
    ['Days with meals away', cell('mealDays', 'Days with meals away', { max: 366 }), 'Not on home-office days.'], ['Meals subsidised', cell('canteen', 'Meals subsidised', { options: [['no', 'No'], ['yes', 'Yes']] }), 'Yes halves the amount per day.'],
    ['Training costs', cell('training', 'Training costs'), 'Further education, not first training.'], ['Other deductions', cell('otherDed', 'Other deductions'), 'Such as debt interest.'], ['Other taxable income', cell('otherIncome', 'Other taxable income'), 'Such as EO allowances paid to you.']]);
  const house = (name, label, hint, opt) => [label, () => field('household', name, label, { ...opt, bare: true }), hint];
  const family = heading(isMarried() ? 'Family' : 'Costs and wealth') + matrix([{ x: state.household, title: isMarried() ? 'Together' : 'You', cls: 'me' }], [house('premiums', 'Health premiums paid'), house('subsidies', 'Premium reduction received', 'From the canton (ECAS in Fribourg).'), house('otherPremiums', 'Other insurance premiums', 'Life insurance (3b), daily sickness.'), ...(dec.canton === 'ZG' ? [house('rent', 'Rent for the year', 'Zug deducts 30% of it. Without heating and other extra costs; 0 if you own your home.')] : []),
    house('medical', 'Medical and dental costs', 'Not refunded. Only the part above 5% of net income counts.'), house('donations', 'Donations', 'To recognised charities, from CHF 100.'), house('assets', 'Accounts and other wealth', 'Not pension fund or pillar 3a.'), house('debts', 'Debts'), house('savingsInterest', 'Interest on savings', 'Before withholding tax.'), house('allowanceOverride', 'Family allowances received', 'If filled, this replaces the calculated total, birth allowance included.', { optional: true, hold: 'calculated' })]);
  const y = window.scrollY, side = [...$('x-in').querySelectorAll('.mx')].map(m => m.scrollLeft);
  $('x-in').innerHTML = `<div class="xpair"><section id="x-home">${home}</section><section id="x-place">${place}</section></div><section id="x-jobs">${work}</section><section id="x-kids">${children}</section><div class="xpair wide"><section>${each}</section><section>${family}</section></div>`;
  [...$('x-in').querySelectorAll('.mx')].forEach((m, i) => { m.scrollLeft = side[i] || 0; });
  window.scrollTo(0, y);
  if (result) { syncRates(); liveNotes(); }
  if (focusId) $(focusId)?.focus({ preventScroll: true });
}
function drawPanel(r) {
  if (!inExpert()) return;
  const f = r.federal, c = r.canton, old = $('x-panel').firstElementChild, top = old ? old.scrollTop : 0, n = exampleKeys().length;
  const line = (label, v) => `<tr><th scope="row">${label}</th><td class="n">${v}</td></tr>`;
  $('x-note').innerHTML = estimateNote(r) + (state.copiedFrom ? `<span>Copied from ${state.copiedFrom}. Check every entry.</span> <button type="button" class="link" id="btn-reviewed">Done checking</button> ` : '')
    + (n ? `<span>${n === 1 ? 'One example value is' : `${n} example values are`} still in use, shown in orange.</span>` : '');
  const diff = mark === null || r.total === null ? null : Math.round(r.total - mark);
  $('live').textContent = r.total === null ? '\u2013' : (diff ? '' : 'CHF ') + chf(r.total) + (diff ? ` (${diff > 0 ? '+' : ''}${chf(diff)})` : '');
  $('x-panel').innerHTML = `<div tabindex="0" role="region" aria-label="Calculation"><p class="sub">${taxTitle(r)}</p><p class="huge">${r.total === null ? '\u2013' : chf(r.total)}</p>`
    + (diff === null ? '' : `<p class="diff">${diff === 0 ? 'No difference so far' : diff > 0 ? `CHF ${chf(diff)} more than before` : `CHF ${chf(-diff)} less than before`}</p>`)
    + `<button type="button" class="link" id="x-mark">${mark === null ? 'Compare from here' : 'Start again from here'}</button>${mark === null ? '' : '<button type="button" class="link" id="x-unmark">Stop comparing</button>'}`
    + (f.available && c.available && r.total > 0 ? `<div class="tri" style="grid-template-columns:${[f.tax, c.totalCantonal, c.totalCommunal].map(n => `minmax(min(104px, 31%), ${Math.max(1, Math.round(n))}fr)`).join(' ')}">${[['Federal', f.tax], ['Canton', c.totalCantonal], ['Commune', c.totalCommunal]].map(([t, n]) => `<div><span>${t}</span><b>${chf(n)}</b></div>`).join('')}</div>` : '')
    + `<table><tbody>${c.available ? line(isMarried() && c.code === 'FR' ? 'Rate for half of it' : 'Rate', c.rate.toFixed(4) + ' %') + line('Base tax', chf2(c.base)) + (c.wealth.net > 0 ? line('Taxable wealth', chf(c.wealth.taxable)) : '') : ''}${r.avgRate === null ? '' : line('Average rate', r.avgRate.toFixed(2) + ' %')}</tbody></table>`
    + waterfallHtml(r, true) + rowButton('data-open="allowances"', 'Family allowances', '', chf(r.allowances.total)) + rowButton('data-open="pay"', 'Pay month by month', '', chf(sum(r.persons, p => p.cashNet))) + rowButton('data-open="income"', 'All rules, line by line', '', '') + '</div>';
  $('x-panel').firstElementChild.scrollTop = top;
}

/* ---------- Live lines in an open sheet ---------- */
// Exchange rate fields: value, tag and explanation follow the entry. A field being typed in is never touched.
function syncRates() {
  for (const p of state.persons.flatMap(x => x.periods)) {
    p.rate = withRate(p, PARAMS[state.year]).rate;
    const el = $(`f-${p.id}-rate`);
    if (!el) continue;
    const auto = p.rateSource === 'auto';
    if (auto && el !== document.activeElement) el.value = showNumber(p.rate);
    el.setAttribute('aria-invalid', String(!(p.rate > 0)));
    const tag = document.querySelector(`[data-fx-tag="${p.id}"]`), box = document.querySelector(`[data-fx-box="${p.id}"]`), note = document.querySelector(`[data-fx-line="${p.id}"]`);
    if (tag) tag.hidden = !auto;
    if (box) { box.hidden = auto || !hasFederalRate(p); if (box.parentElement.classList.contains('below')) box.parentElement.style.display = box.hidden ? '' : 'block'; }
    if (note) note.textContent = !auto
      ? 'Use the federal tax office\u2019s average annual rate, or the rate at which your salary was actually converted. The tax office may apply its own rate.'
      : PARAMS[state.year].fx[p.currency] ? `Federal annual average rate ${state.year}.`
      : `Average of the federal monthly rates for ${spanText(p)}. Replace it with the rate your salary was actually converted at, or with the federal annual average when it is published in January 2027.`;
  }
}
function pensionLine(p, person) {
  const e = pensionOf(p, person.birthYear, state.year, PARAMS[state.year]);
  if (!rateOf(p)) return 'Enter the exchange rate first.';
  const pct = Number(e.pct.toFixed(2)) === e.pct || Math.abs(e.pct * 100 - Math.round(e.pct * 100)) < 1e-6 ? e.pct.toFixed(2) : String(e.pct);
  const both = p.pensionMode === 'bvg' && isSelfPaid(p.status) && p.employerAdds === 'no';
  const out = [];
  if (e.insured > 0) out.push(`Insured salary ${chf(e.insured)} \u00d7 ${pct}% = CHF ${chf2(e.base / 12)} a month, ${both ? 'both halves' : 'your share'}.`);
  if (e.extra > 0) out.push(`With the additional contribution: CHF ${chf2(e.month)} a month.`);
  if (e.note) out.push(e.note);
  return out.map(x => `<span>${esc(x)}</span>`).join(' ');
}
function salaryLine(p) {
  const n = p.to - p.from + 1, year = annualOf(p);
  if (n < 1) return 'The job ends before it starts. Correct the months.';
  if (isForeign(p) && (!p.certificate || p.certificate.foreign) && !rateOf(p)) return 'No exchange rate yet, so it counts as CHF 0.';
  const line = `${n} of 12 months: CHF ${chf(p.certificate ? certGross(certInChf(p)) : year * n / 12)}`;
  return isForeign(p) && !p.certificate ? `<span>\u00d7 ${p.rate < 0.01 ? showNumber(p.rate) : p.rate.toFixed(4)} = CHF ${chf(year)} a year</span><br><span>${line}</span>` : `<span>${line}</span>`;
}
function liveNotes() {
  const r = result, c = r.canton, year = state.year;
  for (const e of document.querySelectorAll('[data-prorata]')) {
    const p = findObject(e.dataset.prorata);
    if (!p) continue;
    if (p.certificate && $(`f-${p.id}-annual`)) $(`f-${p.id}-annual`).value = chf(annualOf(p));
    e.innerHTML = salaryLine(p);
  }
  for (const e of document.querySelectorAll('[data-pension-line]')) { const p = findObject(e.dataset.pensionLine); if (p) e.innerHTML = pensionLine(p, ownerOf(p)); }
  for (const e of document.querySelectorAll('[data-live]')) {
    const p = findObject(e.dataset.id), n = p && p.to - p.from + 1, c = p?.certificate ? certInChf(p) : null;
    if (p) e.textContent = e.dataset.live === 'annual' ? chf(annualOf(p)) : n < 1 ? 'Check the months' : e.dataset.live === 'share' ? chf(c ? certGross(c) : annualOf(p) * n / 12) : chf2(c ? c.f10_1 / n : pensionOf(p, ownerOf(p).birthYear, year, PARAMS[year]).month);
  }
  document.querySelectorAll('[data-cur-of]').forEach(e => { const p = findObject(e.dataset.curOf); if (p) e.textContent = currencyName(p); });
  document.querySelectorAll('[data-name-of]').forEach(e => { e.textContent = nameOf(e.dataset.nameOf); });
  if ($('addr-problem')) {
    const cantons = new Set(MONTHS.map((_, i) => addressIn(state, i + 1).canton));
    $('addr-problem').textContent = addressProblem(state);
    $('addr-info').textContent = cantons.has('ABROAD') ? 'Months abroad are not modelled: the tax shown treats the whole year as lived in Switzerland.'
      : cantons.size > 1 ? 'The canton where you live on 31 December taxes the whole year.' : '';
  }
  if ($('coef-chip')) $('coef-chip').textContent = coefNote(year, c.commune || '');
  if ($('index-chip')) $('index-chip').textContent = indexNote(year, c.commune || '');
  if ($('r-allowances')) $('r-allowances').innerHTML = allowancesHtml(r);
}

/* ---------- Everything on screen ---------- */
function update() {
  syncCoef(state);
  syncRates();
  // Default names inside the results
  const view = { ...state, persons: state.persons.map(p => ({ ...p, name: nameOf(p.id) })) };
  const r = result = computeTax(view);
  document.title = 'Frankli ' + state.year;
  $('year-now').textContent = state.year;
  drawTotal(r); drawLanes(); drawBlocks(r); drawYear(r); drawDeduct(r); drawReturn(r); drawPanel(r); liveNotes();
  save();
}
