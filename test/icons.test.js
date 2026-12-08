/* assets/demo-icons.css is a 124-icon subset of Font Awesome Free 6.5.1,
   self-hosted so the demos make no third-party requests (7 Dec 2026).
   The first build silently lost its last third: one stray "}" swallowed the
   Brands @font-face and the per-style font-weight rules, so the WhatsApp
   button on every demo showed an empty box. These checks fail on that, and on
   an icon used in a demo that the subset does not carry. */
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { suite, ROOT } = require('./lib');

// Shipped files only: tracked or new, never gitignored drafts (v1.html, uplift.html).
function files() {
  return execSync('git ls-files -co --exclude-standard', { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter(f => /\.(html|js)$/.test(f) && !/^(test|worker|outreach|node_modules)\//.test(f))
    .map(f => path.join(ROOT, f)).filter(f => fs.existsSync(f));
}

module.exports = function run() {
  const s = suite('demo icons: the Font Awesome subset');
  const css = fs.readFileSync(path.join(ROOT, 'assets/demo-icons.css'), 'utf8');
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');

  s.check(/CC BY 4\.0/.test(css) && /Fonticons/.test(css), 'the Font Awesome licence notice is kept');
  let depth = 0, stray = false;
  for (const ch of body.replace(/"[^"]*"/g, '""')) {
    if (ch === '{') depth++;
    else if (ch === '}' && --depth < 0) { stray = true; break; }
  }
  s.check(!stray && depth === 0, 'braces balance, so no rule swallows the next');
  for (const [fam, w, file] of [['Font Awesome 6 Brands', 400, 'fa-brands-400'],
                                ['Font Awesome 6 Free', 400, 'fa-regular-400'],
                                ['Font Awesome 6 Free', 900, 'fa-solid-900']]) {
    const face = new RegExp('@font-face\\{font-family:"' + fam + '";[^}]*font-weight:' + w + ';[^}]*/assets/demo-icons/' + file + '\\.woff2');
    s.check(face.test(body) && fs.existsSync(path.join(ROOT, 'assets/demo-icons', file + '.woff2')),
      fam + ' ' + w + ': @font-face and its file are present');
  }
  s.check(['.fa-solid,.fas{font-weight:900}', '.fa-regular,.far{font-weight:400}', '.fa-brands,.fab{font-weight:400}']
    .every(r => body.includes(r)), 'each style class picks its own weight (solid 900, regular and brands 400)');

  const have = new Set([...body.matchAll(/\.(fa-[a-z0-9-]+):before/g)].map(m => m[1]));
  const UTIL = /^fa-(solid|regular|brands|classic|sharp|fw|lg|xs|sm|xl|2xs|2xl|\dx|10x|spin|spin-pulse|spin-reverse|pulse|beat|beat-fade|bounce|fade|flip|shake|rotate-\d+|rotate-by|flip-(horizontal|vertical|both)|border|pull-(left|right)|stack|stack-[12]x|inverse|ul|li|sr-only|sr-only-focusable)$/;
  const missing = new Map();
  for (const f of files()) {
    const src = fs.readFileSync(f, 'utf8');
    if (!/demo-icons\.css|fa-solid|fa-brands|fa-regular/.test(src)) continue;
    for (const m of src.matchAll(/class="([^"]*\bfa-[^"]*)"|['"]fa-[a-z0-9-]+['"]/g)) {
      const tokens = (m[1] || m[0].slice(1, -1)).split(/\s+/).filter(t => /^fa-[a-z0-9-]+$/.test(t));
      for (const t of tokens) if (!UTIL.test(t) && !have.has(t))
        missing.set(t, path.relative(ROOT, f).replace(/\\/g, '/'));
    }
  }
  s.check(missing.size === 0, 'every icon a demo uses is in the subset' +
    (missing.size ? ' (missing: ' + [...missing].map(([t, f]) => t + ' in ' + f).join(', ') + ')' : ''));
  s.check(!files().some(f => /cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome/.test(fs.readFileSync(f, 'utf8'))),
    'no page loads Font Awesome from the CDN');

  return s.report();
};
