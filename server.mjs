// Frankli on your own computer: node server.mjs, then open the address it shows.
// The first start reads the public tables of the Federal Tax Administration into data/estv.json. Later starts reuse that file for a week.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pull } from './server/estv.mjs';

const at = path => new URL(path, import.meta.url), FILE = at('data/estv.json'), PORT = Number(process.env.PORT || 8734), HOST = process.env.HOST || '127.0.0.1', WEEK = 7 * 864e5;
const say = text => console.log(text);
const saved = () => { try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch { return null; } };
const names = Object.fromEntries(readFileSync(at('src/commune-names.txt'), 'utf8').split('\n').filter(l => /^\d/.test(l)).map(l => l.split('|').map(x => x.trim())));

async function tables() {
  const old = saved(), fresh = old && Date.now() - Date.parse(old.checked) < WEEK;
  if (fresh && !process.argv.includes('--refresh')) return old;
  try {
    const data = await pull(names, say);
    mkdirSync(at('data/'), { recursive: true });
    writeFileSync(at('data/estv.new'), JSON.stringify(data)); renameSync(at('data/estv.new'), FILE); // only a complete copy replaces the old one
    return data;
  } catch (e) {
    say(`The federal tables could not be read: ${e.message}${e.cause ? ` (${e.cause.code || e.cause.message})` : ''}.`);
    say(old ? `Using the copy of ${old.checked}.` : 'Only Fribourg works until they can be read, with the communal coefficient typed in. Start again later.');
    return old;
  }
}

// Only this computer and the home network: the tables are not Frankli's to give out on the internet
export const isLocal = address => /^(::1|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|f[cd][0-9a-f]{2}:|fe[89ab][0-9a-f]:)/i.test(String(address).replace(/^::ffff:/i, ''));
export const withData = (html, data) => (data ? html.replace('<script>', () => `<script>globalThis.FRANKLI_DATA = ${JSON.stringify(data).replaceAll('<', '\\u003c')};</script>\n<script>`) : html);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (Number(process.versions.node.split('.')[0]) < 18) { say('Frankli needs Node 18 or newer: https://nodejs.org'); process.exit(1); }
  const page = Buffer.from(withData(readFileSync(at('index.html'), 'utf8'), await tables()));
  const server = createServer((req, res) => {
    const end = (code, text) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(text); };
    if (!isLocal(req.socket.remoteAddress)) return end(403, 'Frankli answers only on this computer and its home network.');
    if (!['GET', 'HEAD'].includes(req.method)) return end(405, 'Not allowed');
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) return end(404, 'Not found');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': page.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    res.end(req.method === 'HEAD' ? undefined : page);
  });
  server.on('error', e => { say(e.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Try: PORT=${PORT + 1} node server.mjs` : e.message); process.exit(1); });
  server.listen(PORT, HOST, () => say(`\nFrankli runs at http://${HOST === '127.0.0.1' || HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}\nPress Ctrl + C to stop it.`));
}
