/* lead.js: what the website form and the WhatsApp bot agree a lead is.

   score() turns the answers into a tier, and leadRef() turns a mobile number
   into the NL- reference both channels show. Keeping them in one place is what
   lets the bot recognise a reference the form issued. */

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
