/* wa.js: the WhatsApp front desk for +91 99990 11395.
   ----------------------------------------------------------------------------
   Meta posts every inbound message to /wa/webhook. A visitor is asked four
   tap-to-answer questions (the package options show their prices) and one
   typed line. Vendors and job seekers are answered politely and go no
   further. Everyone else
   becomes a lead card on the owner's own WhatsApp (ADMIN_WA).

   From then on the bot is a relay. The owner swipe-replies to any message from
   the bot, and the text or media goes to that customer from the business
   number. The customer's replies come back the same way. Customers only ever
   see the business number.

   State lives in one Durable Object (WaStore in index.js), reached as env.WA_KV
   with KV-style get/put/delete:
     u:<wa_id>    one conversation: step, answers, mode, ref, tier (30 days)
     m:<wamid>    which customer a message sent to the owner belongs to (7 days)
     open         the open chats, for /leads
     admin:last:<n>   when owner n last wrote; WhatsApp only lets a business
                      send free-form messages within 24 h of that
     admin:queue:<n>  forwards held while that window is shut; the first one
                      sends the WA_ALERT_TEMPLATE template, and the owner's
                      next message flushes the queue

   Secrets: WA_TOKEN, WA_APP_SECRET, WA_VERIFY_TOKEN, REF_SECRET.
   Vars: WA_PHONE_ID, ADMIN_WA, GRAPH_VERSION, WA_ALERT_TEMPLATE. */

import { REGIONS, regionOf, leadRef, score } from './lead.js';

const DAY = 86400;
const WINDOW_MS = 23.5 * 3600 * 1000;
const HOLD_MS = 12 * 3600 * 1000;   // quiet this long, and a handed-off customer hears back from the bot
const MEDIA = new Set(['image', 'document', 'audio', 'video', 'sticker']);

const TYPES = [
  ['food', 'Restaurant / café / food'], ['health', 'Clinic / healthcare'],
  ['beauty', 'Salon / spa / beauty'], ['fashion', 'Boutique / fashion'],
  ['jewel', 'Jewellery'], ['realty', 'Real estate'],
  ['fitness', 'Yoga / gym / coaching'], ['d2c', 'Online store / D2C'],
  ['retail', 'Shop / retail'], ['other', 'Something else']
];
/* Prices in the customer's own currency, read off their country code. The
   store takes payments through Razorpay, so outside India it is quoted, not
   priced, until another gateway is built and tested. */
const NEEDS = ({ prices: p, market }) => [
  ['new', 'First website', `Starter from ${p.starter} · Business from ${p.business}`],
  ['redesign', 'Redo my current site', `From ${p.starter} · keep your domain`],
  ['store', 'Online store', market ? 'Quoted on a call, before you pay anything' : `Premium from ${p.premium} · up to 50 products`],
  ['custom', 'Something custom', `From ${p.custom} · bigger ${market ? 'builds' : 'stores'}, integrations`]
];
/* The need options show the prices, so there is no budget question: the
   package picked stands in for a budget when the lead is graded (lead.js bands). */
const BAND = { new: '10-25', redesign: '10-25', store: '25-50', custom: '50-150' };
const TIMES = [['now', 'This month'], ['soon', 'In 1–3 months'], ['exploring', 'Just comparing']];
const label = (rows, id) => (rows.find(r => r[0] === id) || [, '—'])[1];

/* ── message builders ───────────────────────────────────────────────────── */
const text = body => ({ type: 'text', text: { body, preview_url: false } });
const buttons = (body, opts) => ({
  type: 'interactive',
  interactive: { type: 'button', body: { text: body },
    action: { buttons: opts.map(([id, title]) => ({ type: 'reply', reply: { id, title } })) } }
});
const list = (body, button, rows) => ({
  type: 'interactive',
  interactive: { type: 'list', body: { text: body },
    action: { button, sections: [{ title: button,
      rows: rows.map(([id, title, description]) => description ? { id, title, description } : { id, title }) }] } }
});
const pre = (step, rows) => rows.map(([id, ...rest]) => [step + ':' + id, ...rest]);

const ASK = {
  intent: (first, R) => buttons(
    `Hi${first ? ' ' + first : ''} 👋 Welcome to *Netloom*. ` + (R.market
      ? `We are a studio in India building websites for small businesses, from ${R.prices.starter}. You see your homepage before you pay.`
      : `We build websites and online stores for Indian businesses, with published prices from ${R.prices.starter}.`) +
    `\n\nA few quick taps so our team can reply with a real answer. What brings you here?`,
    [['intent:owner', 'My business website'], ['intent:client', 'Existing client'], ['intent:other', 'Vendor / job / other']]),
  type: () => list('Great! What kind of business is it?', 'Business type', pre('type', TYPES)),
  need: (first, R) => list('What do you need?', 'Choose one', pre('need', NEEDS(R))),
  timeline: () => buttons('When would you like to start?', pre('timeline', TIMES)),
  name: (first, R) => text('Last one ✍️ Type your *business name and city* in one message.\n\nExample: ' + R.shop)
};
const NEXT = { intent: 'type', type: 'need', need: 'timeline', timeline: 'name' };

/* The hours are India's, so abroad they say so, and the promise is the one the
   market's page makes. */
const hours = R => R.market ? '(Mon–Sat, 10am–7pm India time)' : '(Mon–Sat, 10am–7pm)';
const soon = R => (R.market ? 'within one working day ' : 'within a few hours ') + hours(R);
const COPY = {
  vendor: 'Thanks for reaching out! This number is only for clients who want a website. ' +
    'For partnerships or jobs, please email hello@netloom.in 🙏\n\nTapped that by mistake? Type *menu*.',
  client: 'Got it 👍 The Netloom team will reply here shortly.',
  retry: 'Please tap one of the options 👇',
  parked: 'No problem. Whenever you are ready, type *menu* to start again.',
  held: (first, R) => `Thanks${first ? ', ' + first : ''} 🙏 The Netloom team has your message and will reply here ` +
    'soon ' + hours(R) + '.\n\nStarting a new enquiry? Type *menu*.',
  done: (first, ref, tier, R) => `Thank you${first ? ', ' + first : ''}! 🙏 Your reference is *${ref}*.\n\n` +
    'The Netloom team will reply here ' + soon(R) + '.\n\nMeanwhile:\n' +
    (R.market ? '• Samples and prices: ' + R.page : '• Live demos: netloom.in/work\n• Prices: netloom.in/pricing') +
    (tier === 'C' ? '\n\nNo rush at all. Reply here whenever you are ready.' : ''),
  webref: (first, ref, R) => `Thanks${first ? ', ' + first : ''}! 🙏 We have your enquiry *${ref}*. ` +
    'The Netloom team will reply here ' + soon(R) + '.',
  help: 'Netloom bot · owner commands\n• Swipe-reply to a lead\'s message to answer them\n' +
    '• Swipe-reply */done* to close that chat\n• */leads* lists open chats\n' +
    '• */test* to try the bot as a customer, */owner* to come back'
};

/* ── Graph API ──────────────────────────────────────────────────────────── */
const graph = env => 'https://graph.facebook.com/' + (env.GRAPH_VERSION || 'v25.0') + '/';
const auth = env => ({ Authorization: 'Bearer ' + env.WA_TOKEN });

async function send(env, to, payload) {
  const r = await fetch(graph(env) + env.WA_PHONE_ID + '/messages', {
    method: 'POST',
    headers: { ...auth(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to, ...payload })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error((j.error && j.error.message) || 'send failed ' + r.status);
    e.code = j.error && j.error.code;
    throw e;
  }
  return j.messages && j.messages[0] && j.messages[0].id;
}

/* Inbound media ids cannot be sent on, so the file is fetched and uploaded. */
async function sendMedia(env, to, m) {
  const t = m.type, src = m[t];
  const meta = await (await fetch(graph(env) + src.id, { headers: auth(env) })).json();
  const bin = await fetch(meta.url, { headers: auth(env) });
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', meta.mime_type);
  form.append('file', new Blob([await bin.arrayBuffer()], { type: meta.mime_type }), src.filename || t);
  const up = await (await fetch(graph(env) + env.WA_PHONE_ID + '/media',
    { method: 'POST', headers: auth(env), body: form })).json();
  const p = { id: up.id };
  if (src.caption && t !== 'audio' && t !== 'sticker') p.caption = src.caption;
  if (t === 'document' && src.filename) p.filename = src.filename;
  return send(env, to, { type: t, [t]: p });
}

async function validSignature(secret, raw, header) {
  if (!secret || !header || !header.startsWith('sha256=')) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
  const hex = Array.from(sig, b => b.toString(16).padStart(2, '0')).join('');
  const got = header.slice(7);
  let diff = hex.length ^ got.length;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ (got.charCodeAt(i) || 0);
  return diff === 0;
}

/* ── owner side ─────────────────────────────────────────────────────────── */
/* ADMIN_WA may list several numbers ("9182..., 9198..."): the founders share
   one inbox. Every card goes to each of them, either can swipe-reply, and the
   others get a copy of the reply so nobody answers twice. A plain WhatsApp
   group cannot do this, because a business number cannot post into one. Each
   owner has their own 24-hour window, so the queue and alert are per owner. */
const admins = env => String(env.ADMIN_WA || '').split(',').map(x => x.replace(/\D/g, '')).filter(Boolean);

async function deliver(env, admin, item) {
  const ids = [await send(env, admin, text(item.body))];
  if (item.m) ids.push(await sendMedia(env, admin, item.m));
  for (const id of ids) if (id) await env.WA_KV.put('m:' + id, item.c, { expirationTtl: 7 * DAY });
}

async function toAdmin(env, item, except) {
  for (const admin of admins(env)) {
    if (admin === except || admin === item.c) continue;
    const last = Number(await env.WA_KV.get('admin:last:' + admin)) || 0;
    if (Date.now() - last < WINDOW_MS) {
      /* 131047: Meta says the window is shut after all (our clock is only a
         guess, e.g. after a number change). Fall through and queue it. */
      try { await deliver(env, admin, item); continue; }
      catch (e) { if (e.code !== 131047) { console.error('wa deliver:', e.message); continue; } }
    }
    const qk = 'admin:queue:' + admin;
    const q = (await env.WA_KV.get(qk, 'json')) || [];
    q.push(item);
    await env.WA_KV.put(qk, JSON.stringify(q.slice(-50)), { expirationTtl: 7 * DAY });
    /* Alert on the first queued item, and on every one after it until an alert
       gets through: one refused alert (template not approved yet, no payment
       method) must not silence every lead behind it. */
    const ak = 'admin:unalerted:' + admin;
    if (q.length === 1 || await env.WA_KV.get(ak)) {
      await send(env, admin, { type: 'template', template: {
        name: env.WA_ALERT_TEMPLATE || 'lead_alert', language: { code: env.WA_ALERT_LANG || 'en' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: item.who || 'a customer' }] }] } })
        .then(() => env.WA_KV.delete(ak), e => {
          console.error('wa alert template:', e.code, e.message);
          return env.WA_KV.put(ak, '1', { expirationTtl: 7 * DAY });
        });
    }
  }
}

async function onAdmin(env, m, adminName) {
  const admin = m.from, me = (adminName || 'Owner').split(' ')[0];
  await env.WA_KV.put('admin:last:' + admin, String(Date.now()));
  const qk = 'admin:queue:' + admin;
  const q = (await env.WA_KV.get(qk, 'json')) || [];
  if (q.length) {
    await env.WA_KV.delete(qk);
    for (const item of q) await deliver(env, admin, item).catch(e => console.error('wa flush:', e.message));
  }
  const t = m.type === 'text' ? m.text.body.trim() : '';
  const open = (await env.WA_KV.get('open', 'json')) || {};
  if (t.toLowerCase() === '/test') {
    await env.WA_KV.put('as-customer:' + admin, '1', { expirationTtl: 2 * 3600 });
    await env.WA_KV.delete('u:' + admin);
    return send(env, admin, text('🧪 Test mode for 2 hours: you are now a customer. Send "hi" to start. ' +
      '/test starts over, /owner switches back.'));
  }
  if (t.toLowerCase() === '/leads') {
    const rows = Object.entries(open).map(([id, o]) => `• ${o.r || '—'} · ${o.n || '+' + id} · ${o.b || ''}`);
    return send(env, admin, text(rows.length ? 'Open chats\n' + rows.join('\n') : 'No open chats.'));
  }
  const customer = m.context && m.context.id && await env.WA_KV.get('m:' + m.context.id);
  if (!customer) return q.length ? null : send(env, admin, text(COPY.help));
  const cname = ((open[customer] && open[customer].n) || '+' + customer).split(' ')[0];
  if (t.toLowerCase() === '/done') {
    delete open[customer];
    await env.WA_KV.put('open', JSON.stringify(open));
    await toAdmin(env, { c: customer, body: '✅ ' + me + ' closed the chat with ' + cname + '.' }, admin);
    return send(env, admin, text('Closed ✓ (' + cname + ')'));
  }
  try {
    if (m.type === 'text') await send(env, customer, text(m.text.body));
    else if (MEDIA.has(m.type)) await sendMedia(env, customer, m);
    else return send(env, admin, text('Only text and media can be relayed.'));
  } catch (e) {
    return send(env, admin, text('⚠️ Not delivered to ' + cname + ': ' + (e.code === 131047
      ? 'their 24-hour window has closed. They need to message Netloom first.' : e.message)));
  }
  await toAdmin(env, { c: customer, body: '↪️ ' + me + ' → ' + cname + ': ' +
    (m.type === 'text' ? m.text.body : '(' + m.type + ')') }, admin);
}

/* ── customer side ──────────────────────────────────────────────────────── */
async function handOff(env, from, st, notify, headline) {
  const a = st.a, first = (st.name || '').split(' ')[0], region = regionOf(from), R = REGIONS[region];
  const card = [
    headline + (st.ref ? ' · ' + st.ref : ''),
    (st.name || 'No name') + ' (+' + from + ')',
    a.biz,
    R.market && 'Market: ' + R.market,
    a.type && 'Type: ' + label(TYPES, a.type) + ' · Need: ' + label(NEEDS(R), a.need),
    a.timeline && 'Start: ' + label(TIMES, a.timeline),
    a.pkg && 'Asked about: ' + a.pkg,
    'Source: ' + (st.src || 'Direct'),
    '',
    '↩️ Swipe-reply to answer ' + (first || 'them') + '. Swipe-reply /done to close.'
  ].filter(x => x !== undefined && x !== null && x !== false).join('\n');
  const open = (await env.WA_KV.get('open', 'json')) || {};
  open[from] = { n: st.name, r: st.ref, b: a.biz, t: Date.now() };
  await env.WA_KV.put('open', JSON.stringify(open));
  await toAdmin(env, { c: from, body: card, who: first });
  const lead = { kind: headline.replace(/^\S+\s/, ''), tier: st.tier, ref: st.ref, name: st.name, phone: from, region,
    biz: a.biz, type: a.type && label(TYPES, a.type), need: a.need && label(NEEDS(R), a.need),
    start: a.timeline && label(TIMES, a.timeline), pkg: a.pkg, src: st.src || 'Direct' };
  if (notify) await notify('[' + (st.tier || '-') + '] WhatsApp lead ' + (st.ref || '') + ' — ' + (st.name || from), card, lead)
    .then(sent => console.log('wa email:', sent && sent.length ? 'sent ' + st.ref : 'NOT sent ' + st.ref))
    .catch(e => console.error('wa email:', e.message));
}

function forward(env, from, st, m) {
  const who = (st.name || '+' + from).split(' ')[0];
  if (m.type === 'text') return toAdmin(env, { c: from, who, body: '💬 ' + who + ': ' + m.text.body });
  if (MEDIA.has(m.type)) {
    const cap = m[m.type].caption;
    return toAdmin(env, { c: from, who, m, body: '📎 ' + who + ' sent ' + m.type + (cap ? ': ' + cap : '') });
  }
  const r = m.interactive && (m.interactive.button_reply || m.interactive.list_reply);
  return toAdmin(env, { c: from, who, body: '💬 ' + who + ': ' + (r ? r.title : '(' + m.type + ' message)') });
}

async function step(env, from, st, m, notify) {
  const reply = p => send(env, from, p);
  const r = m.interactive && (m.interactive.button_reply || m.interactive.list_reply);
  const id = (r && r.id) || (m.button && m.button.payload) || '';
  const t = m.type === 'text' ? m.text.body.trim() : '';
  const first = (st.name || '').split(' ')[0], R = REGIONS[regionOf(from)];

  /* "menu" starts over from a parked chat, or from one already with the team. */
  if ((st.step === 'closed' || st.step === 'human') && /^(menu|start|restart)$/i.test(t)) {
    st.step = 'intent'; st.a = {}; st.n = 0;
    return reply(ASK.intent(first, R));
  }
  if (st.step === 'closed') return;
  if (st.step === 'human') {
    /* Back after a quiet spell: a word from the bot instead of silence. */
    if (Date.now() - (st.seen || 0) > HOLD_MS) await reply(text(COPY.held(first, R)));
    return forward(env, from, st, m);
  }

  if (st.step === 'new') {
    const ref = (t.match(/\bNL-[A-Z0-9]{5}\b/i) || [])[0];
    if (ref && env.REF_SECRET && ref.toUpperCase() === await leadRef(env, from.slice(-10))) {
      st.step = 'human'; st.ref = ref.toUpperCase(); st.src = st.src || 'Website form';
      await reply(text(COPY.webref(first, st.ref, R)));
      return handOff(env, from, st, notify, '🌐 Website lead (details in email)');
    }
    /* "Business package", not the "business" in "a website for my business". */
    const pkg = (t.match(/\b(starter|business|premium) (package|plan)\b/i) || [])[1] ||
      (/\bcustom (build|website|site|quote)\b/i.test(t) ? 'custom' : '');
    if (pkg) st.a.pkg = pkg.toLowerCase();
    st.step = 'intent';
    return reply(ASK.intent(first, R));
  }

  if (st.step === 'name' && !id) {
    if (t.length < 3 || t.length > 120 || !/\p{L}{2}/u.test(t)) return retry(env, from, st, reply);
    st.a.biz = t;
    st.tier = score({ budget: BAND[st.a.need], timeline: st.a.timeline, intent: 'owner', message: t });
    st.ref = await leadRef(env, from.slice(-10));
    st.step = 'human';
    await reply(text(COPY.done(first, st.ref, st.tier, R)));
    return handOff(env, from, st, notify, { A: '🟢 A-lead', B: '🟡 B-lead', C: '⚪ C-lead' }[st.tier]);
  }

  /* A tap answers its own question, even an earlier one scrolled back to: the
     chat picks up from there instead of counting it as a wrong answer. */
  const [q, opt] = id.split(':');
  if (!opt || !NEXT[q]) return retry(env, from, st, reply);
  st.step = q; st.a[q] = opt; st.n = 0;
  if (st.step === 'intent' && opt === 'other') { st.step = 'closed'; return reply(text(COPY.vendor)); }
  if (st.step === 'intent' && opt === 'client') {
    st.step = 'human'; st.src = st.src || 'Existing client';
    await reply(text(COPY.client));
    return handOff(env, from, st, notify, '🔁 Existing client');
  }
  st.step = NEXT[st.step];
  return reply(ASK[st.step](first, R));
}

/* Three wrong answers in a row and the conversation is parked. A bot or a
   spammer gets nothing further; a person can type "menu" and start again. */
async function retry(env, from, st, reply) {
  st.n = (st.n || 0) + 1;
  if (st.n >= 3) { st.step = 'closed'; return reply(text(COPY.parked)); }
  if (st.step !== 'name') await reply(text(COPY.retry));
  return reply(ASK[st.step]((st.name || '').split(' ')[0], REGIONS[regionOf(from)]));
}

async function onMessage(env, m, profileName, notify) {
  const from = m.from;
  if (admins(env).includes(from)) {
    const cmd = m.type === 'text' ? m.text.body.trim().toLowerCase() : '';
    const testing = await env.WA_KV.get('as-customer:' + from);
    if (testing && cmd === '/owner') {
      await env.WA_KV.delete('as-customer:' + from);
      return send(env, from, text('Back to owner mode ✓'));
    }
    if (!testing || cmd === '/test') return onAdmin(env, m, profileName);
  }
  const key = 'u:' + from;
  const st = (await env.WA_KV.get(key, 'json')) || { step: 'new', a: {}, n: 0 };
  if (st.last === m.id) return;                      // Meta redelivered it
  st.last = m.id;
  const now = Date.now();
  if (now - (st.t0 || 0) > 60000) { st.t0 = now; st.c = 0; }
  st.c = (st.c || 0) + 1;
  if (st.c <= 15) {        // the questions take 5 messages; 15+ a minute is a script
    st.name = st.name || profileName;
    if (m.referral && !st.src) st.src = 'Ad: ' + (m.referral.headline || m.referral.source_id || 'click-to-WhatsApp');
    try { await step(env, from, st, m, notify); }
    catch (e) { console.error('wa step:', e.message); }
  }
  st.seen = now;
  await env.WA_KV.put(key, JSON.stringify(st), { expirationTtl: 30 * DAY });
}

/* ── entry point ────────────────────────────────────────────────────────── */
export async function handleWa(request, env, ctx, notify) {
  const url = new URL(request.url);
  if (request.method === 'GET') {
    /* ?subscribe=<WABA id>&key=<verify token>: Meta only delivers a WhatsApp
       account's messages once that account is subscribed to the app. Run once per
       WABA (test now, production at go-live); uses the Worker's own token. */
    const owner = !!env.WA_VERIFY_TOKEN && url.searchParams.get('key') === env.WA_VERIFY_TOKEN;
    const waba = url.searchParams.get('subscribe');
    if (owner && waba && /^\d+$/.test(waba)) {
      const sub = await (await fetch(graph(env) + waba + '/subscribed_apps', { method: 'POST', headers: auth(env) })).json();
      const now = await (await fetch(graph(env) + waba + '/subscribed_apps', { headers: auth(env) })).json();
      return new Response(JSON.stringify({ sub, now }), { headers: { 'Content-Type': 'application/json' } });
    }
    /* ?status&key=…: the number's name approval and messaging limit, which the
       WhatsApp Manager screens do not show. The name appears in chats only once
       name_status is APPROVED. */
    if (owner && url.searchParams.has('status')) {
      const r = await fetch(graph(env) + env.WA_PHONE_ID + '?fields=verified_name,name_status,new_name_status,' +
        'messaging_limit_tier,quality_rating,code_verification_status', { headers: auth(env) });
      return new Response(await r.text(), { headers: { 'Content-Type': 'application/json' } });
    }
    const ok = url.searchParams.get('hub.mode') === 'subscribe' && !!env.WA_VERIFY_TOKEN &&
      url.searchParams.get('hub.verify_token') === env.WA_VERIFY_TOKEN;
    return new Response(ok ? url.searchParams.get('hub.challenge') : 'forbidden', { status: ok ? 200 : 403 });
  }
  if (request.method !== 'POST') return new Response('method not allowed', { status: 405 });
  const raw = await request.text();
  if (!(await validSignature(env.WA_APP_SECRET, raw, request.headers.get('X-Hub-Signature-256')))) {
    return new Response('bad signature', { status: 401 });
  }
  if (!env.WA_KV || !env.WA_TOKEN || !env.WA_PHONE_ID) {
    console.error('wa: not configured');
    return new Response('ok');
  }
  let body;
  try { body = JSON.parse(raw); } catch { return new Response('bad json', { status: 400 }); }
  const jobs = [];
  for (const entry of body.entry || []) for (const ch of entry.changes || []) {
    const v = ch.value || {};
    const names = Object.fromEntries((v.contacts || []).map(c => [c.wa_id, c.profile && c.profile.name]));
    for (const m of v.messages || []) jobs.push(onMessage(env, m, names[m.from] || '', notify));
  }
  /* Answer Meta at once; it retries anything slower. The work carries on. */
  const all = Promise.all(jobs).catch(e => console.error('wa:', e.message));
  if (ctx && ctx.waitUntil) ctx.waitUntil(all); else await all;
  return new Response('ok');
}
