'use strict';
/**
 * Breadth-first crawl from the homepage, following real <a href> links only,
 * to measure how far a crawler or visitor has to go to reach each guide.
 */
const ORIGIN = 'https://solarkitcentral.com';
const MAX_DEPTH = Number(process.env.MAX_DEPTH || 3);
const TARGETS = [
  '/agm-vs-lifepo4-batteries',
  '/lifepo4-cold-weather-charging',
  '/how-many-batteries-for-a-48v-inverter',
  '/best-battery-for-off-grid-cabin',
  '/lithium-battery-shelf-life',
  '/how-long-do-solar-batteries-last',
];

function canon(href, base) {
  let u;
  try { u = new URL(href, ORIGIN + base); } catch { return null; }
  if (u.origin !== ORIGIN) return null;
  let p = decodeURIComponent(u.pathname);
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  if (p.toLowerCase().endsWith('.html')) p = p.slice(0, -5);
  if (p === '/index') p = '/';
  if (/\.(css|js|m?js|jpg|jpeg|png|gif|svg|webp|avif|json|xml|txt|ico|pdf|zip|woff2?)$/i.test(p)) return null;
  return p;
}

async function text(path) {
  const res = await fetch(ORIGIN + (path === '/' ? '/' : path), { redirect: 'follow' });
  return res.ok ? await res.text() : null;
}

function links(html) {
  const out = new Set();
  // The site mixes " and ' quoting, so match both.
  const re = /<a\b[^>]*href\s*=\s*["']([^"']*)["']/gi;
  let m;
  while ((m = re.exec(html))) out.add(m[1]);
  return [...out];
}

(async () => {
  const seen = new Map([['/', { depth: 0, via: null }]]);
  let frontier = ['/'];
  const pages = {};

  for (let depth = 1; depth <= MAX_DEPTH; depth++) {
    const next = [];
    for (const p of frontier) {
      const html = pages[p] || (pages[p] = await text(p));
      if (!html) continue;
      for (const href of links(html)) {
        const c = canon(href, p);
        if (!c || seen.has(c)) continue;
        seen.set(c, { depth, via: p });
        next.push(c);
      }
    }
    console.log('depth ' + depth + ': ' + next.length + ' new pages');
    frontier = next;
  }

  const home = pages['/'] || '';
  const homeLinks = new Set(links(home).map((h) => canon(h, '/')).filter(Boolean));

  console.log('\nreachable pages total: ' + seen.size + '\n');
  console.log('page'.padEnd(42) + 'depth  parent');
  for (const t of TARGETS) {
    const hit = seen.get(t);
    if (!hit) { console.log(t.padEnd(42) + 'UNREACHABLE within ' + MAX_DEPTH + ' hops'); continue; }
    console.log(t.padEnd(42) + String(hit.depth).padEnd(7) + (hit.via || '-'));
  }

  console.log('\ndirect link from the homepage?');
  for (const t of TARGETS) console.log('  ' + (homeLinks.has(t) ? 'yes' : 'NO ') + '  ' + t);

  if (process.env.LIST === '1') {
    console.log('\nall reachable pages:');
    const rows = [...seen.entries()].sort((a, b) => a[1].depth - b[1].depth || a[0].localeCompare(b[0]));
    for (const [p, info] of rows) console.log('  ' + p.padEnd(44) + info.depth + '  ' + (info.via || '-'));
  }
})();
