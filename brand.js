// One source for the Netloom brand on the site: the outreach/logo pack's horizontal
// lockup (geometry unchanged; stems and wordmark in currentColor so the same asset is
// navy on paper and ivory on dark, thread and full stop always #C9A84C) and the pack
// tile as the favicon. test/brand.test.js holds every hand-written page to these strings.
const fs = require('fs');
const path = require('path');

const SRC = fs.readFileSync(path.join(__dirname, 'assets/brand/lockup.svg'), 'utf8');
const VIEWBOX = SRC.match(/viewBox="([^"]+)"/)[1];
const INNER = SRC.match(/<g id="lockup">([\s\S]*?)<\/g><\/svg>/)[1];
const [, , VW, VH] = VIEWBOX.split(' ').map(Number);

// Inline lockup at a given pixel height (width follows the pack's proportions).
const lockup = (h, cls = 'logo-lockup') =>
  `<svg class="${cls}" viewBox="${VIEWBOX}" width="${Math.round(h * VW / VH)}" height="${h}" aria-hidden="true" focusable="false">${INNER}</svg>`;

const FAVICON = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>"
  + "<rect width='100' height='100' rx='20' fill='%230A0F1E'/>"
  + "<path d='M31 24 L69 76' stroke='%23C9A84C' stroke-width='15'/>"
  + "<rect x='17' y='18' width='15' height='64' fill='%23F4EFE6'/>"
  + "<rect x='68' y='18' width='15' height='64' fill='%23F4EFE6'/>"
  + "<path d='M31 24 L45 43' stroke='%23C9A84C' stroke-width='15'/></svg>";

module.exports = { VIEWBOX, INNER, lockup, FAVICON };
