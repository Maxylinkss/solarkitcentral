'use strict';
/**
 * The mirror walks the sitemap, so it misses files that are never linked from a
 * sitemap page: the custom 404 and any og:image / twitter:image files handed to
 * crawlers as absolute URLs. This pulls those in.
 */
const fs = require('fs');
const path = require('path');

const ORIGIN = 'https://solarkitcentral.com';
const PUB = path.join(__dirname, '..', 'public');
const EXT = /\.(jpe?g|png|webp|avif|gif|svg|ico|css|js|pdf|mp4|xml|txt)$/i;

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

async function grab(p) {
  const clean = p.split('#')[0].split('?')[0];
  const local = path.join(PUB, clean.replace(/^\/+/, ''));
  if (fs.existsSync(local)) return 'present';
  fs.mkdirSync(path.dirname(local), { recursive: true });
  const res = await fetch(ORIGIN + clean, { redirect: 'follow' });
  if (!res.ok) return 'FAILED ' + res.status;
  fs.writeFileSync(local, Buffer.from(await res.arrayBuffer()));
  return 'fetched ' + clean;
}

(async () => {
  const wanted = new Set(['/404.html']);

  for (const f of walk(PUB)) {
    const html = fs.readFileSync(f, 'utf8');
    for (const m of html.matchAll(new RegExp(ORIGIN.replace(/\./g, '\\.') + '(/[^"\'\\s)]+)', 'g'))) {
      const p = m[1].split('#')[0].split('?')[0];
      if (EXT.test(p)) wanted.add(p);
    }
  }

  for (const p of wanted) console.log(p.padEnd(52) + await grab(p));
})();
