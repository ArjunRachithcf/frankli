import json
rows=[]
for f in ('words1.txt','words2.txt'):
    for n,l in enumerate(open(f,encoding='utf-8'),1):
        l=l.rstrip('\n')
        if not l: continue
        p=l.split(' | ')
        assert len(p)==3,(f,n,l[:80]); rows.append(p)
seen={}
for p in rows:
    assert p[0] not in seen or seen[p[0]]==p,('double',p,seen[p[0]]); seen[p[0]]=p
rows=list(seen.values())
js='''/* ---------- Languages ---------- */
// The page is written in English; this list holds the French and German for each text. {0} marks a value.
const LANGS = ['en', 'fr', 'de'];
const WORDS = '''+json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('],["','],\n["').replace('</','<\\/')+''';
// English texts that read badly with "You" as a name
const PLAIN = [["Enter the year of birth of You: {0}", "Enter your year of birth: {0}"], ["Confirm You's employment dates{0}", "Confirm your employment dates{0}"], ["You is a church member. {0}", "You are a church member. {0}"],
  ["Pension of You, {0}", "Your pension, {0}"], ["Salary of You, {0}", "Your salary, {0}"], ["You: allowance amounts for {0} are not loaded. You is left out of the allowance calculation while living there.", "Allowance amounts for {0} are not loaded, so you are left out of the allowance calculation while living there."]];
const translators = {};
function translator(lang) {
  if (translators[lang]) return translators[lang];
  const at = LANGS.indexOf(lang), list = lang === 'en' ? PLAIN : WORDS.map(w => [w[0], w[at]]), exact = new Map(), patterns = [], done = new Map();
  for (const [from, to] of list) {
    if (!from.includes('{')) { exact.set(from, to); continue; }
    const order = [...from.matchAll(/\\{(\\d)\\}/g)].map(m => +m[1]);
    const re = new RegExp('^' + from.split(/\\{\\d\\}/).map(x => x.replace(/[.*+?^$()|[\\]\\\\{}]/g, '\\\\$&')).join('(.+?)') + '$');
    patterns.push({ re, to, order, weight: from.replace(/\\{\\d\\}/g, '').length });
  }
  patterns.sort((a, b) => b.weight - a.weight);
  const numeric = t => /^[\\d\\u2019'.,\\u2212+\\-/ %]+$/.test(t);
  // A value inside a sentence: a known word, a span of months, or a list of these. Names stay as typed.
  const value = t => {
    if (exact.has(t)) return exact.get(t);
    const span = /^([A-Z][a-z]+) to ([A-Z][a-z]+)$/.exec(t);
    if (span && MONTHS.includes(span[1]) && MONTHS.includes(span[2])) return lang === 'fr' ? `${exact.get(span[1])} \\u00e0 ${exact.get(span[2])}` : lang === 'de' ? `${exact.get(span[1])} bis ${exact.get(span[2])}` : t;
    const dated = /^([A-Z][a-z]+) (\\d{4})$/.exec(t);
    if (dated && MONTHS.includes(dated[1])) return `${exact.get(dated[1]) ?? dated[1]} ${dated[2]}`;
    const whole = sentence(t);
    return whole ?? (t.includes(', ') ? t.split(', ').map(value).join(', ') : t);
  };
  const sentence = t => {
    for (const p of patterns) {
      const m = p.re.exec(t);
      if (m) return p.to.replace(/\\{(\\d)\\}/g, (_, n) => { const x = m[p.order.indexOf(+n) + 1]; return numeric(x) ? x : value(x); });
    }
    return null;
  };
  return translators[lang] = text => {
    if (done.has(text)) return done.get(text);
    const month = /^([A-Z][a-z]+) (\\d.*)$/.exec(text); // "October 2026", "June 0.79"
    let out = exact.get(text) ?? (month && MONTHS.includes(month[1]) ? `${value(month[1])} ${month[2]}` : sentence(text));
    if (out === null || out === undefined) { const v = value(text); out = v === text ? null : v; }
    if (out && lang !== 'en' && /^[a-z\\u00e9]/.test(out) && /^[A-Z][a-z]+( to [A-Z][a-z]+)?(,.*)?$/.test(text) && text.length > 9 && / to |, /.test(text)) out = out[0].toUpperCase() + out.slice(1);
    done.set(text, out);
    return out;
  };
}
const written = new WeakMap(); // what each text looked like in English, and what was put on screen
function putText(node) {
  if (node.parentElement?.closest('script, style, textarea, [data-raw]')) return;
  const seen = written.get(node), source = seen && seen.out === node.data ? seen.source : node.data, text = source.replace(/\\s+/g, ' ').trim();
  if (!/[A-Za-z]{2}/.test(text)) return;
  const got = translator(ui.lang)(text), out = got === null ? source : source.match(/^\\s*/)[0] + got + source.match(/\\s*$/)[0];
  written.set(node, { source, out });
  if (node.data !== out) node.data = out;
}
const SPOKEN = ['aria-label', 'placeholder', 'aria-valuetext'];
function putLabels(el) {
  if (el.closest('[data-raw]')) return;
  for (const name of SPOKEN) {
    const now = el.getAttribute(name);
    if (!now) continue;
    const all = written.get(el) || {}, source = all[name]?.out === now ? all[name].source : now, out = translator(ui.lang)(source) ?? source;
    written.set(el, { ...all, [name]: { source, out } });
    if (now !== out) el.setAttribute(name, out);
  }
}
function putAll(root) {
  if (root.nodeType === 3) return putText(root);
  if (root.nodeType !== 1) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = root; n; n = walk.nextNode()) { if (n.nodeType === 3) putText(n); else putLabels(n); }
}
// Every text the page writes passes here before it is painted
new MutationObserver(list => {
  for (const m of list) {
    if (m.type === 'characterData') putText(m.target); else if (m.type === 'attributes') putLabels(m.target); else m.addedNodes.forEach(putAll);
  }
}).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: SPOKEN });
function setLang(lang) {
  ui.lang = lang; saveUi();
  document.documentElement.lang = lang;
  $('ask-lang').textContent = lang.toUpperCase();
  $('ask-lang').setAttribute('aria-label', { en: 'Language: English', fr: 'Langue : fran\\u00e7ais', de: 'Sprache: Deutsch' }[lang]);
  putAll(document.body);
  document.title = 'Frankli ' + state.year;
}

'''
open('i18n.js','w',encoding='utf-8').write(js); print(len(rows),len(js))

# The exchange rates become src/data.js. Commune rates and the tables of the other cantons are never stored here: the local server hands them to the page.
fx = json.load(open('reference/exchange-rates.json', encoding='utf-8'))
open('data.js', 'w', encoding='utf-8').write('''// ENGINE-START
// Made by gen.py. Do not edit.
const RATES = ''' + json.dumps({k: fx[k] for k in ('checked', 'yearly', 'monthly')}) + ''';
// Tables of the Federal Tax Administration, read by the local server (server.mjs) on this computer. Empty when the page is opened as a file.
const CANTON_DATA = globalThis.FRANKLI_DATA || { checked: null, communes: {}, years: {}, communeWealth: {}, communeIndex: {} };
// Communes: [official number, name, other name, then the rate for each year]
const COMMUNES = CANTON_DATA.communes, COMMUNE_YEARS = [2025, 2026];
''')
