'use strict';
/**
 * Pre-deploy integrity check for public/.
 * Every local src/href in every page must resolve to a file that exists.
 */
const fs = require('fs');
const path = require('path');

const PUB = path.join(__dirname, '..', 'public');
const ORIGIN = 'https://solarkitcentral.com';
const missing = new Map();
let refs = 0;
let pages = 0;

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

function resolveLocal(p) {
  let clean = p.split('#')[0].split('?')[0];
  if (!clean) return null;
  clean = clean.replace(/^\/+/, '');
  if (clean === '') return 'index.html';
  if (clean.endsWith('/')) clean += 'index.html';
  return clean;
}

for (const file of walk(PUB)) {
  pages++;
  const html = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(path.relative(PUB, file));
  for (const m of html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
    const raw = m[1].startsWith(ORIGIN) ? (m[1].slice(ORIGIN.length) || '/') : m[1];
    if (!raw || /^(https?:|mailto:|tel:|data:|javascript:|\/\/|#)/.test(raw)) continue;
    refs++;
    const local = resolveLocal(raw);
    if (!local) continue;
    const abs = raw.startsWith('/') ? path.join(PUB, local) : path.join(PUB, dir, local);
    const withHtml = fs.existsSync(abs) ? abs : abs + '.html';
    if (!fs.existsSync(abs) && !fs.existsSync(withHtml)) {
      if (!missing.has(local)) missing.set(local, []);
      missing.get(local).push(path.relative(PUB, file));
    }
  }
}

const required = [
  'index.html', 'products.html', 'shop.html', 'learning-center.html', '404.html', 'sitemap.xml',
  '_headers', 'robots.txt', 'css/style.css', 'js/main.js', 'js/analytics.js', 'js/quote-basket.js',
  'agm-vs-lifepo4-batteries.html', 'lifepo4-cold-weather-charging.html',
  'how-many-batteries-for-a-48v-inverter.html', 'best-battery-for-off-grid-cabin.html',
  'lithium-battery-shelf-life.html',
];

console.log('pages scanned : ' + pages);
console.log('local refs    : ' + refs);
console.log('required files: ' + required.filter((r) => fs.existsSync(path.join(PUB, r))).length + '/' + required.length);
const absent = required.filter((r) => !fs.existsSync(path.join(PUB, r)));
console.log(absent.length ? 'ABSENT: ' + absent.join(', ') : 'all required files present');
console.log('broken refs   : ' + missing.size);
for (const [ref, from] of [...missing].slice(0, 15)) console.log('  ' + ref + '  (from ' + from.slice(0, 2).join(', ') + ')');

const ver = new Map();
for (const file of walk(PUB)) {
  const html = fs.readFileSync(file, 'utf8');
  for (const m of html.matchAll(/(?:href|src)\s*=\s*["']([^"']+\?v=[^"']*)["']/g)) ver.set(m[1], (ver.get(m[1]) || 0) + 1);
}
console.log('asset versions: ' + [...ver.keys()].join(', '));

// ---- SVG diagrams are XML: a named entity like &mdash; aborts the parse and
// ---- the browser then renders the whole figure as nothing at all.
const svgDir = path.join(PUB, 'img', 'diagrams');
let badSvg = 0;
for (const f of fs.readdirSync(svgDir).filter((x) => x.endsWith('.svg'))) {
  const s = fs.readFileSync(path.join(svgDir, f), 'utf8');
  const hits = [...s.matchAll(/&(?!(amp|lt|gt|quot|apos);|#\d+;|#x[0-9a-fA-F]+;)/g)];
  if (hits.length) {
    badSvg++;
    console.log('  ' + f + ': ' + hits.length + ' invalid entity — diagram will render blank');
  }
}
console.log('svgs checked  : ' + fs.readdirSync(svgDir).filter((x) => x.endsWith('.svg')).length + ' diagrams, ' + badSvg + ' unparseable');

const t404 = fs.readFileSync(path.join(PUB, '404.html'), 'utf8');
console.log('404 title     : ' + ((t404.match(/<title>([^<]*)<\/title>/) || [])[1] || '(none)'));

// ---- orphan check: every page must be reachable from at least one other page ----
const allPages = walk(PUB).map((f) => path.relative(PUB, f).split(path.sep).join('/'));
const inbound = new Map(allPages.map((p) => [p, 0]));
const noindex = new Set();
for (const file of walk(PUB)) {
  const rel = path.relative(PUB, file).split(path.sep).join('/');
  const dir = path.posix.dirname(rel);
  const html = fs.readFileSync(file, 'utf8');
  if (/<meta[^>]+name=["']robots["'][^>]*noindex/i.test(html)) noindex.add(rel);
  const seen = new Set();
  for (const m of html.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/g)) {
    const raw = m[1].startsWith(ORIGIN) ? (m[1].slice(ORIGIN.length) || '/') : m[1];
    if (!raw || /^(https?:|mailto:|tel:|data:|javascript:|\/\/|#)/.test(raw)) continue;
    const local = resolveLocal(raw);
    if (!local) continue;
    const abs = raw.startsWith('/') ? local : path.posix.normalize(path.posix.join(dir, local));
    const page = abs.endsWith('.html') ? abs : abs + '.html';
    if (!inbound.has(page) || page === rel || seen.has(page)) continue;
    seen.add(page);
    inbound.set(page, inbound.get(page) + 1);
  }
}
const orphans = allPages.filter((p) => inbound.get(p) === 0 && p !== 'index.html' && p !== '404.html' && !noindex.has(p));
console.log('orphan pages  : ' + orphans.length + (noindex.size ? '  (' + noindex.size + ' noindex page excluded: ' + [...noindex].join(', ') + ')' : ''));
for (const p of orphans) console.log('  no inbound links: ' + p);
