/* The Netloom brand on the site comes from one source (8 Dec 2026): brand.js reads
   assets/brand/lockup.svg, the outreach/logo pack's horizontal lockup with its stems
   and wordmark in currentColor. The generators inline it; the hand-written pages are
   held here to the same bytes, so the logo cannot drift page by page again (before
   this, every page carried an off-pack gold, ivory and face). */
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { suite, ROOT } = require('./lib');
const { INNER, VIEWBOX, FAVICON } = require('../brand');

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const served = () => execSync('git ls-files -co --exclude-standard', { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter(f => /\.html$/.test(f) && !/^(test|worker|outreach|node_modules|_site)\//.test(f) && !/^v\d\.html$|^email-signature/.test(f))
  .filter(f => fs.existsSync(path.join(ROOT, f)));

module.exports = function run() {
  const s = suite('brand: one lockup, pack colours everywhere');
  const pack = fs.readFileSync(path.join(ROOT, 'outreach/logo/netloom-logo-horizontal-for-light-transparent.svg'), 'utf8');
  const geo = t => (t.match(/ d="[^"]+"|<rect [^>]+>|transform="[^"]+"/g) || []).join('|').replace(/fill="[^"]*"/g, '');

  s.check(!/<style|clipPath|gradient/i.test(INNER) && (INNER.match(/ id="/g) || []).length === 0,
    'the lockup has no styles, gradients, clip paths or ids of its own');
  s.check(!INNER.includes('#0A0F1E') && INNER.includes('currentColor') && (INNER.match(/#C9A84C/g) || []).length === 3,
    'stems and wordmark are currentColor; thread and full stop stay pack gold #C9A84C');
  s.check(geo(INNER) === geo(pack), 'its geometry is the pack file\'s, unchanged');

  const html = served();
  const light = ['index.html', '404.html', 'privacy/index.html', 'work/index.html', 'services/index.html', 'pricing/index.html',
    'about/index.html', 'contact/index.html', 'us/index.html', 'uae/index.html', ...html.filter(f => /^website-|^ecommerce-website-dev/.test(f))];
  const bad = light.filter(f => read(f).split(INNER).length !== 2);
  s.check(bad.length === 0, light.length + ' light pages carry the lockup byte for byte, exactly once' + (bad.length ? ': ' + bad.join(', ') : ''));
  s.check(read('index.html').includes('<symbol id="i-lockup" viewBox="' + VIEWBOX + '">' + INNER + '</symbol>') &&
    (read('index.html').match(/<use href="#i-lockup"\/>/g) || []).length === 2 &&
    read('index.html').split(INNER).length === 2,
    'the studio page carries it once, as a symbol, used by the header and the footer');
  const proj = html.filter(f => f.startsWith('projects/'));
  s.check(proj.length === 8 && proj.every(f => read(f).includes(INNER)), 'the 8 explainers carry it in their dark nav');

  const demos = html.filter(f => /^(restaurant|healthcare|salon|yoga)\/|-lux\/index\.html$/.test(f));
  const nobar = demos.filter(f => !read(f).includes('<use href="/assets/brand/lockup.svg#lockup"/>'));
  s.check(demos.length === 39 && nobar.length === 0 && read('commerce/chrome.js').includes('/assets/brand/lockup.svg#lockup'),
    'every demo preview bar (36 + 3 flagships + commerce) uses the shared file' + (nobar.length ? ': missing in ' + nobar.join(', ') : ''));

  const off = html.filter(f => /E0A94A|F5F2EC|class="pb-mark"|"#?i-mark"/i.test(read(f)));
  s.check(off.length === 0, 'no served page keeps the old mark colours #E0A94A / #F5F2EC' + (off.length ? ': ' + off.join(', ') : ''));
  const fav = light.filter(f => !read(f).includes('href="' + FAVICON + '"') || !read(f).includes('/assets/brand/apple-touch-icon.png'));
  s.check(fav.length === 0, 'light pages use the pack tile as favicon and apple-touch icon' + (fav.length ? ': ' + fav.join(', ') : ''));
  s.check(fs.existsSync(path.join(ROOT, 'assets/brand/apple-touch-icon.png')), 'the apple-touch icon file exists');

  // ?biz= carries a prospect's business name; a demo must not pass its URL on as the referrer.
  const leak = html.filter(f => /^(restaurant|healthcare|salon|yoga|commerce)\/|-lux\/index\.html$/.test(f))
    .filter(f => !read(f).includes('<meta name="referrer" content="strict-origin">'));
  s.check(leak.length === 0, 'every demo page sends only the origin as referrer' + (leak.length ? ': ' + leak.join(', ') : ''));
  return s.report();
};
