/* The whole served site, as build-site.js deploys it (7 Dec 2026).
   ----------------------------------------------------------------------------
   - every local link and asset on a served page resolves inside the deploy
     allowlist (a page linking to a folder that is not deployed is a 404 live)
   - the sitemap lists exactly the indexable pages, none marked noindex
   - pages load from no third party beyond the few each kind of page needs
   - the package prices agree everywhere the studio states them
   - byte budgets, so the next "small" addition is noticed */
'use strict';
const fs = require('fs');
const path = require('path');
const { suite, ROOT } = require('./lib');
const { ALLOW } = require('../build-site.js');

function walk(rel, out) {
  const abs = path.join(ROOT, rel);
  if (fs.statSync(abs).isDirectory()) for (const f of fs.readdirSync(abs)) walk(rel + '/' + f, out);
  else out.push(rel);
  return out;
}
const SERVED = ALLOW.flatMap(a => walk(a, []));
const SERVED_SET = new Set(SERVED);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const top = f => f.includes('/') ? f.split('/')[0] : f;

module.exports = function run() {
  const s = suite('the served site: links, sitemap, third parties, prices, budgets');
  const html = SERVED.filter(f => f.endsWith('.html'));

  // ── local links resolve inside the allowlist ──
  const broken = [];
  for (const f of html) {
    const src = read(f).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');   // markup only, not JS strings
    const base = new URL('https://netloom.in/' + f);
    for (const m of src.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const v = m[1];
      if (/^(https?:|mailto:|tel:|data:|javascript:|#|\/\/)/i.test(v) || v.includes('${')) continue;
      const u = new URL(v, base);
      if (u.origin !== 'https://netloom.in') continue;
      let p = decodeURIComponent(u.pathname).replace(/^\//, '');
      if (p === '' || p.endsWith('/')) p += 'index.html';
      if (!SERVED_SET.has(p)) broken.push(f + ' -> ' + v);
    }
  }
  s.check(broken.length === 0, 'every local link on ' + html.length + ' served pages resolves inside the deploy' +
    (broken.length ? ' (' + broken.slice(0, 8).join(', ') + (broken.length > 8 ? ', …' : '') + ')' : ''));

  // ── sitemap: exactly the indexable pages ──
  const locs = [...read('sitemap.xml').matchAll(/<loc>https:\/\/netloom\.in\/([^<]*)<\/loc>/g)]
    .map(m => (m[1] === '' || m[1].endsWith('/') ? m[1] + 'index.html' : m[1]));
  const noindex = f => /<meta name="robots" content="[^"]*noindex/i.test(read(f));
  const indexable = html.filter(f => /(^|\/)index\.html$/.test(f) && f.split('/').length <= 2 && !noindex(f));
  const missing = indexable.filter(f => !locs.includes(f));
  const wrong = locs.filter(f => !SERVED_SET.has(f) || noindex(f));
  s.check(missing.length === 0 && wrong.length === 0,
    'the sitemap lists the ' + indexable.length + ' indexable pages and nothing noindexed or undeployed' +
    (missing.length ? ' (missing: ' + missing.join(', ') + ')' : '') + (wrong.length ? ' (should not list: ' + wrong.join(', ') + ')' : ''));

  // ── third parties: what loads, and where it is allowed to ──
  const STUDIO = /^(index\.html|work|services|pricing|about|contact|us|uae)$/;
  const OWN = /^(index\.html|work|services|pricing|about|contact|us|uae|privacy|website-design-for-.+|ecommerce-website-development|website-cost-in-india|404\.html)$/;
  const ALLOWED = {
    'connect.facebook.net': STUDIO,                      // Meta Pixel, studio pages only
    'static.cloudflareinsights.com': OWN,                // cookieless visit counter
    'maps.google.com': /^(restaurant|healthcare|salon|yoga|us|uae)$/,   // map embeds on demo contact pages
    'checkout.razorpay.com': /^commerce$/                // payment sheet, store demo checkout
  };
  const loads = [];
  for (const f of SERVED.filter(x => /\.(html|js|css)$/.test(x))) {
    const src = read(f);
    const found = [
      ...[...src.matchAll(/<(?:script|iframe|img|source|audio|video)\b[^>]*\ssrc="(https?:\/\/[^"/]+)/g)].map(m => m[1]),
      ...[...src.matchAll(/<link\b(?![^>]*rel="(?:canonical|alternate|me)")[^>]*\shref="(https?:\/\/[^"/]+)/g)].map(m => m[1]),
      ...[...src.matchAll(/url\(\s*['"]?(https?:\/\/[^'")/]+)/g)].map(m => m[1]),
      ...[...src.matchAll(/['"](https?:\/\/[^'"/]+)\/[^'"\s]*\.(?:js|css|woff2?|mjs)['"]/g)].map(m => m[1])
    ];
    for (const o of found) {
      const host = new URL(o).host;
      if (host === 'netloom.in') continue;
      if (!(ALLOWED[host] && ALLOWED[host].test(top(f)))) loads.push(host + ' in ' + f);
    }
  }
  s.check(loads.length === 0, 'no third party loads anywhere it is not allowed' +
    (loads.length ? ' (' + [...new Set(loads)].slice(0, 8).join(', ') + ')' : ''));

  // ── one set of package prices ──
  const PACKAGES = ['14,999', '24,999', '44,999', '99,999'];
  const SOURCES = ['index.html', 'pricing/index.html', 'website-design-for-restaurants/index.html',
    'ecommerce-website-development/index.html', 'website-cost-in-india/index.html', 'llms.txt',
    'worker/src/lead.js'];
  const odd = [], absent = [];
  for (const f of SOURCES) {
    const t = read(f).replace(/&#8377;/g, '₹').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const m of t.matchAll(/from ₹ ?(\d{2},\d{3})\b/g)) if (!PACKAGES.includes(m[1])) odd.push(f + ': from ₹' + m[1]);
    const need = f === 'website-cost-in-india/index.html' ? PACKAGES.slice(0, 3) : PACKAGES;
    for (const p of need) if (!t.includes('₹' + p) && !t.includes('Rs ' + p)) absent.push(f + ' lacks ₹' + p);
  }
  s.check(odd.length === 0 && absent.length === 0, 'Starter 14,999 / Business 24,999 / Premium 44,999 / Custom 99,999 agree across ' +
    SOURCES.length + ' sources' + (odd.length || absent.length ? ' (' + odd.concat(absent).slice(0, 6).join(', ') + ')' : ''));

  // ── Content-Security-Policy: current hashes, and nothing inline it would block ──
  {
    const { policy, META } = require('../csp');
    const want = html.filter(f => /^(index\.html|(work|services|pricing|about|contact|us|uae|website-design-for-[a-z-]+|ecommerce-website-development|website-cost-in-india)\/index\.html)$/.test(f));
    const missing = [], stale = [], inline = [];
    for (const f of want) {
      const src = read(f), m = src.match(META);
      if (!m) { missing.push(f); continue; }
      if (!m[0].includes('content="' + policy(src) + '"')) stale.push(f);
      const markup = src.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
      if (/<[a-z][^>]*\son[a-z]+\s*=|href="javascript:/i.test(markup)) inline.push(f);
    }
    s.check(want.length >= 15 && !missing.length, want.length + ' studio, trade and guide pages carry a script-src policy' +
      (missing.length ? ' (missing: ' + missing.join(', ') + ')' : ''));
    s.check(!stale.length, 'each policy hashes exactly the inline scripts on its page (npm run build refreshes them)' +
      (stale.length ? ' — STALE: ' + stale.join(', ') : ''));
    s.check(!inline.length, 'no inline event handlers or javascript: links, which the policy would block' +
      (inline.length ? ' (' + inline.join(', ') + ')' : ''));
  }

  // ── the hero image preload is the home page's alone ──
  const PRELOAD = /<link rel="preload" as="image"[^>]*commerce-m\.avif/;
  s.check(PRELOAD.test(read('index.html')) &&
    ['work', 'services', 'pricing', 'about', 'contact'].every(r => !PRELOAD.test(read(r + '/index.html'))),
    'the hero image preload is on the home page and on no route page');

  // ── one nav breakpoint: the CSS that shows the menu button and the JS that closes the menu agree ──
  {
    const css = read('assets/site.css'), js = read('assets/site.js');
    const cssAt = (css.match(/@media \(max-width:(\d+)px\)\{[^@]*?\.hamburger\{display:block\}/) || [])[1];
    const jsAt  = (js.match(/innerWidth > (\d+)\) closeNav\(\)/) || [])[1];
    s.check(cssAt && cssAt === jsAt, 'nav breakpoint: CSS shows the menu button at ' + cssAt + 'px and below; site.js closes the menu above ' + jsAt);
  }

  // ── byte budgets (uncompressed, on disk; about 15% over 7 Dec 2026) ──
  const KB = f => fs.statSync(path.join(ROOT, f)).size / 1024;
  const sum = (dir, re) => fs.readdirSync(path.join(ROOT, dir)).filter(x => re.test(x)).reduce((a, x) => a + KB(dir + '/' + x), 0);
  const BUDGET = [
    ['index.html', KB('index.html'), 85],
    ['largest route page', Math.max(...['work', 'services', 'pricing', 'about', 'contact'].map(r => KB(r + '/index.html'))), 45],
    ['us and uae pages', Math.max(KB('us/index.html'), KB('uae/index.html')), 55],
    ['largest trade page', Math.max(...html.filter(f => /^website-design-for-|^ecommerce-website-dev/.test(f)).map(KB)), 20],   // 19 -> 20 KB: script-src hashes, 8 Dec 2026
    ['assets/site.css', KB('assets/site.css'), 36],
    ['assets/site.js', KB('assets/site.js'), 42],
    ['studio fonts', sum('assets/fonts', /\.woff2$/), 105],
    ['demo.css', KB('demo.css'), 95],
    ['demo.js', KB('demo.js'), 36],
    ['demo-icons.css', KB('assets/demo-icons.css'), 22],
    ['icon fonts', sum('assets/demo-icons', /\.woff2$/), 20],
    ['demo fonts (all faces)', sum('assets/demo-fonts', /\.woff2$/), 520],
    ['flagship/3d-core.js', KB('flagship/3d-core.js'), 80],
    ['largest work image', Math.max(...fs.readdirSync(path.join(ROOT, 'assets/work')).map(x => KB('assets/work/' + x))), 45]
  ];
  const over = BUDGET.filter(([, kb, max]) => kb > max);
  s.check(over.length === 0, 'within byte budgets: ' + BUDGET.map(([n, kb, max]) => n + ' ' + Math.round(kb) + '/' + max).join(', ') +
    (over.length ? ' — OVER: ' + over.map(b => b[0]).join(', ') : ''));

  return s.report();
};
