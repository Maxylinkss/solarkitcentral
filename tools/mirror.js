'use strict';
/**
 * Mirrors the live solarkitcentral.com into ./public so the site can be
 * version-controlled and deployed from GitHub instead of a manual Drop.
 * Zero dependencies. Run: node tools/mirror.js
 */

const fs = require('fs');
const path = require('path');

const ORIGIN = 'https://solarkitcentral.com';
const OUT = path.join(__dirname, '..', 'public');
const ASSET_EXT = /\.(jpe?g|png|webp|avif|gif|svg|ico|css|js|woff2?|ttf|mp4|webm|pdf|xml|txt|json)$/i;

function ensure(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function toLocal(urlPath) {
  let p = urlPath.split('#')[0].split('?')[0];
  if (!p || p === '/') p = '/index.html';
  if (p.endsWith('/')) p += 'index.html';
  if (!path.extname(p) && !p.endsWith('/')) p += '.html';
  return p.replace(/^\/+/, '');
}

async function get(url) {
  const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'solarkitcentral-site-mirror/1.0' } });
  const buf = Buffer.from(await res.arrayBuffer());
  return { ok: res.ok, status: res.status, buf, type: res.headers.get('content-type') || '' };
}

async function main() {
  ensure(OUT);

  const sm = await get(ORIGIN + '/sitemap.xml');
  if (!sm.ok) throw new Error('sitemap fetch failed: ' + sm.status);
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sm.buf);

  const locs = [...sm.buf.toString().matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  const pages = [...new Set(locs)];
  const failures = [];
  const assets = new Set(['/css/style.css', '/robots.txt']);

  // ---- HTML pages -----------------------------------------------------------
  for (const loc of pages) {
    const u = new URL(loc);
    const local = toLocal(u.pathname);
    const r = await get(ORIGIN + u.pathname);
    if (!r.ok) { failures.push(u.pathname + ' ' + r.status); continue; }
    fs.writeFileSync(path.join(OUT, local), r.buf);
    const html = r.buf.toString();
    for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const raw = m[1].split('#')[0].split('?')[0];
      if (!raw || /^(https?:|mailto:|tel:|data:|\/\/|#)/.test(raw)) continue;
      if (!ASSET_EXT.test(raw)) continue;
      const abs = raw.startsWith('/') ? raw : '/' + raw;
      assets.add(abs);
    }
    console.log('page  ' + local);
  }

  // ---- stylesheet asset references -----------------------------------------
  const cssQueue = [];
  for (const a of [...assets]) if (a.endsWith('.css')) cssQueue.push(a);
  for (const cssPath of cssQueue) {
    const r = await get(ORIGIN + cssPath);
    if (!r.ok) { failures.push(cssPath + ' ' + r.status); continue; }
    for (const m of r.buf.toString().matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
      const raw = m[1].split('#')[0].split('?')[0];
      if (!raw || /^(https?:|data:|\/\/)/.test(raw)) continue;
      const abs = raw.startsWith('/') ? raw : '/' + path.posix.join(path.posix.dirname(cssPath), raw);
      assets.add(abs);
    }
  }

  // ---- assets ---------------------------------------------------------------
  const list = [...assets].filter((a) => !pages.some((p) => new URL(p).pathname === a));
  let done = 0;
  for (const a of list) {
    const local = toLocal(a);
    const dest = path.join(OUT, local);
    if (fs.existsSync(dest)) { done++; continue; }
    ensure(path.dirname(dest));
    const r = await get(ORIGIN + a);
    if (!r.ok) { failures.push(a + ' ' + r.status); continue; }
    fs.writeFileSync(dest, r.buf);
    done++;
    if (done % 20 === 0) console.log('assets ' + done + '/' + list.length);
  }

  console.log('\npages mirrored: ' + pages.length);
  console.log('assets mirrored: ' + done + '/' + list.length);
  console.log(failures.length ? 'FAILURES (' + failures.length + '):\n  ' + failures.join('\n  ') : 'no failures');
}

main().catch((e) => { console.error(e); process.exit(1); });
