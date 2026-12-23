#!/usr/bin/env node
/* build-site.js: copy what netloom.in serves into _site/ for the Pages deploy
   (.github/workflows/site.yml). Run after `npm run build`.

   An allowlist, not a denylist. While Pages served the branch, every file in
   the repo was public at netloom.in: worker source, tests, internal docs,
   outreach notes. Now a new file stays private unless it is listed here, and
   test/site.test.js fails if a served page links to something that is not. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, '_site');

const ALLOW = [
  // root files
  'index.html', '404.html', 'CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml', 'llms.txt',
  'LICENCES.md', 'og-cover.png', 'og-us.png', 'og-uae.png', 'demo.css', 'demo.js', 'vertical.css',
  '7d174953d83cc5147f2533a3dbd6273e.txt',   // IndexNow key, read by indexnow.js
  // shared assets
  'assets', 'flagship', 'projects',
  // studio routes (build-routes.js) and the privacy page
  'work', 'services', 'pricing', 'about', 'contact', 'privacy',
  // US and UAE pages with their sample sites (build-regions.js)
  'us', 'uae',
  // demo templates
  'restaurant', 'healthcare', 'salon', 'yoga', 'commerce',
  'jewellery-lux', 'boutique-lux', 'realestate-lux',
  // trade pages and guides (build-verticals.js, build-guides.js)
  'ecommerce-website-development', 'website-cost-in-india',
  ...fs.readdirSync(ROOT).filter(d => d.startsWith('website-design-for-')).sort()
];

module.exports = { ALLOW };

if (require.main === module) {
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const p of ALLOW) {
    const from = path.join(ROOT, p);
    if (!fs.existsSync(from)) { console.error('build-site: missing ' + p); process.exit(1); }
    fs.cpSync(from, path.join(OUT, p), { recursive: true });
  }
  console.log('_site/: ' + ALLOW.length + ' entries copied.');
}
