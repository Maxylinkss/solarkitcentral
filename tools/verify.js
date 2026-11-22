'use strict';
/**
 * Pre-deploy integrity check for public/.
 * Every local src/href in every page must resolve to a file that exists.
 */
const fs = require('fs');
const path = require('path');

const PUB = path.join(__dirname, '..', 'public');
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
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const raw = m[1];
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
  for (const m of html.matchAll(/(?:href|src)="([^"]+\?v=[^"]*)"/g)) ver.set(m[1], (ver.get(m[1]) || 0) + 1);
}
console.log('asset versions: ' + [...ver.keys()].join(', '));

const t404 = fs.readFileSync(path.join(PUB, '404.html'), 'utf8');
console.log('404 title     : ' + ((t404.match(/<title>([^<]*)<\/title>/) || [])[1] || '(none)'));
