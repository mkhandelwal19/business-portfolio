/* csp.js — the Content-Security-Policy meta for the studio pages.
   script-src lets through this site, the two analytics hosts, and each inline
   script on the page by its SHA-256, so a script injected into the markup does
   not run. The hashes are computed from the page itself: the builders call
   withCsp() on every page they write (build-routes.js also refreshes
   index.html), and `npm test` fails if a page's meta is out of date. */
'use strict';
const crypto = require('crypto');

const BASE  = "object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests";
const HOSTS = 'https://static.cloudflareinsights.com https://connect.facebook.net';
const META  = /<meta http-equiv="Content-Security-Policy" content="[^"]*">/;

/* Inline scripts the browser executes: no src, and no type or a JS one.
   JSON-LD is data, not script, so CSP never applies to it. The HTML parser
   turns CRLF into LF before the browser hashes, so hash the LF form. */
function inlineHashes (html) {
  const out = [];
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1] || '';
    if (/\ssrc=/.test(attrs)) continue;
    const type = (attrs.match(/\stype="([^"]*)"/) || [])[1];
    if (type && !/^(text\/javascript|module)$/i.test(type)) continue;
    const body = m[2].replace(/\r\n?/g, '\n');
    const h = "'sha256-" + crypto.createHash('sha256').update(body, 'utf8').digest('base64') + "'";
    if (!out.includes(h)) out.push(h);
  }
  return out;
}

/* A host is listed only on pages that load from it: the trade pages have the
   visit counter but not the Pixel. */
function policy (html) {
  const hosts = HOSTS.split(' ').filter(h => html.includes(h + '/'));
  return BASE + "; script-src 'self' " + inlineHashes(html).concat(hosts).join(' ');
}

function withCsp (html) {
  if (!META.test(html)) throw new Error('No Content-Security-Policy meta to fill in.');
  return html.replace(META, `<meta http-equiv="Content-Security-Policy" content="${policy(html)}">`);
}

module.exports = { withCsp, policy, inlineHashes, META };
