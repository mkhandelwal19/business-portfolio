/* lead.js: what the website form and the WhatsApp bot agree a lead is.

   score() turns the answers into a tier, and leadRef() turns a mobile number
   into the NL- reference both channels show. Keeping them in one place is what
   lets the bot recognise a reference the form issued. */

/* The three markets, and everything that differs between them: which mobile
   numbers count, the prices quoted, the budget chips on that market's form and
   how fast a reply is promised. `in` is the default: the home page's form sends
   no region. Prices here must match /pricing/, /us/ and /uae/ (site.test.js). */
export const REGIONS = {
  in: { cc: '91', mobile: /^(?:\+?91)?([6-9]\d{9})$/, shop: 'Sharma Sweets, Jaipur',
    prices: { starter: '₹14,999', business: '₹24,999', premium: '₹44,999', custom: '₹99,999' },
    budget: { '10-25': '₹10k–₹25k', '25-50': '₹25k–₹50k', '50-150': '₹50k–₹1.5L', '150+': '₹1.5L+' } },
  us: { cc: '1', mobile: /^(?:\+?1)?([2-9]\d{2}[2-9]\d{6})$/, shop: "Maggie's Table, Austin", market: 'US', page: 'netloom.in/us',
    prices: { starter: '$699', business: '$1,199', premium: '$1,999', custom: '$4,999' },
    budget: { '10-25': '$500–$1,200', '25-50': '$1,200–$2,500', '50-150': '$2,500–$7,500', '150+': '$7,500+' } },
  ae: { cc: '971', mobile: /^(?:\+?971|0)?(5[024568]\d{7})$/, shop: "Layla's Kitchen, Dubai", market: 'UAE', page: 'netloom.in/uae',
    prices: { starter: 'AED 1,999', business: 'AED 3,499', premium: 'AED 5,999', custom: 'AED 14,999' },
    budget: { '10-25': 'AED 1,500–3,500', '25-50': 'AED 3,500–7,500', '50-150': 'AED 7,500–20,000', '150+': 'AED 20,000+' } }
};

/* A typed number as WhatsApp writes it (country code, digits only), or null if
   it is not a mobile in that market. Both channels then hash the same digits. */
export function mobile(region, typed) {
  const m = REGIONS[region].mobile.exec(String(typed).replace(/[\s().-]/g, ''));
  return m && REGIONS[region].cc + m[1];
}

/* WhatsApp gives no country, only the number. Outside India and the UAE the
   bot quotes dollars. */
export function regionOf(wa) {
  return wa.startsWith('971') ? 'ae' : wa.startsWith('91') ? 'in' : 'us';
}

export function score(d) {
  const b = { '10-25': 1, '25-50': 2, '50-150': 3, '150+': 4 }[d.budget] || 0;
  const t = { now: 2, soon: 1, exploring: 0 }[d.timeline] || 0;
  const s = b + t + (String(d.message || '').length >= 120 ? 1 : 0) + (d.intent === 'owner' ? 1 : 0);
  return s >= 6 ? 'A' : s >= 3 ? 'B' : 'C';
}

/* With REF_SECRET set the reference is an HMAC of the last ten digits of the
   mobile number, so the person quoting it can be checked against the number
   they are writing from, without storing anything. */
export async function leadRef(env, phone10) {
  const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  let bytes;
  if (env.REF_SECRET) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.REF_SECRET),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(phone10)));
  } else {
    bytes = crypto.getRandomValues(new Uint8Array(5));
  }
  return 'NL-' + Array.from(bytes.slice(0, 5), x => ABC[x % ABC.length]).join('');
}

/* The form's time trap: _t is how long the page had been open when it was
   sent, in ms. A person needs well over four seconds for this form. A clock
   stamp (the pre-7 Dec 2026 page format) or anything past ~11 days is not a
   time on page, so it fails too. */
export function humanPace(_t) {
  const t = Number(_t);
  return t >= 4000 && t < 1e9;
}
