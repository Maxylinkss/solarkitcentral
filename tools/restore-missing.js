'use strict';
/**
 * The live sitemap did not list every deployed file, so the initial mirror
 * missed pages like cart.html, gallery.html and the product-*.html set.
 * This walks the exact manifest of the last good deploy and pulls in anything
 * public/ is missing, using that deploy's permanent preview URL.
 */
const fs = require('fs');
const path = require('path');

const PERMALINK = 'https://6b01c489005713ae1d7f31e6--solarkitcentral.netlify.app';
const PUB = path.join(__dirname, '..', 'public');
const MANIFEST = path.join(__dirname, '..', 'deploy-manifest.txt');

const lines = fs
  .readFileSync(MANIFEST, 'utf8')
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l.startsWith('/') && !l.includes(' '));

const unique = [...new Set(lines)];
const missing = unique.filter((p) => !fs.existsSync(path.join(PUB, p.replace(/^\/+/, ''))));

console.log('manifest entries: ' + unique.length);
console.log('missing locally : ' + missing.length);

let ok = 0;
const failed = [];

(async () => {
  for (const p of missing) {
    const dest = path.join(PUB, p.replace(/^\/+/, ''));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      const res = await fetch(PERMALINK + p, { redirect: 'follow' });
      if (!res.ok) { failed.push(p + ' ' + res.status); continue; }
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      ok++;
    } catch (e) {
      failed.push(p + ' ' + e.message);
    }
  }
  console.log('restored        : ' + ok);
  console.log(failed.length ? 'FAILED (' + failed.length + '):\n  ' + failed.join('\n  ') : 'nothing failed');
})();
