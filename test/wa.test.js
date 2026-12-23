/* wa/: the WhatsApp front desk (worker/src/wa.js).
   Plays whole conversations through the webhook against a fake Graph API and
   an in-memory KV: the questions arrive in order, vendors and bots stop
   short of the owner, a real lead becomes a card, and the owner's swipe-reply
   reaches the customer. Nothing here talks to Meta. */
'use strict';
const crypto = require('crypto');
const { suite } = require('./lib');

module.exports = async function () {
  const s = suite('wa/ WhatsApp bot');
  const { handleWa } = await import('../worker/src/wa.js');
  const { leadRef } = await import('../worker/src/lead.js');

  const kv = new Map();
  const KV = {
    async get(k, type) { const v = kv.get(k); return v == null ? null : type === 'json' ? JSON.parse(v) : v; },
    async put(k, v) { kv.set(k, v); },
    async delete(k) { kv.delete(k); }
  };
  const env = { WA_KV: KV, WA_TOKEN: 't', WA_PHONE_ID: '111', WA_APP_SECRET: 'sec', WA_VERIFY_TOKEN: 'vt',
                ADMIN_WA: '+91 82499 92869, 919811111111', REF_SECRET: 'ref-secret' };
  const ADMIN = '918249992869', PARTNER = '919811111111';

  let sent = [], n = 0;
  global.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    sent.push(body);
    return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'wamid.' + (++n) }] }) };
  };
  const mails = [];
  const notify = async (subject, body, lead) => { mails.push({ subject, body, lead }); };
  const { waLeadHtml, waLeadText } = await import('../worker/src/templates.js');

  const sign = raw => 'sha256=' + crypto.createHmac('sha256', 'sec').update(raw).digest('hex');
  let mid = 0;
  async function inbound(from, msg, name = 'Priya Sharma') {
    const m = { from, id: 'in.' + (++mid), type: msg.type || 'text', ...msg };
    if (!msg.type) m.text = { body: msg.body }, delete m.body;
    const raw = JSON.stringify({ entry: [{ changes: [{ value: { contacts: [{ wa_id: from, profile: { name } }], messages: [m] } }] }] });
    sent = [];
    const res = await handleWa(new Request('https://w/wa/webhook', { method: 'POST', body: raw,
      headers: { 'X-Hub-Signature-256': sign(raw) } }), env, null, notify);
    return res.status;
  }
  const tap = id => ({ type: 'interactive', interactive: { type: 'button_reply', button_reply: { id, title: id } } });
  const pick = id => ({ type: 'interactive', interactive: { type: 'list_reply', list_reply: { id, title: id } } });
  const bodyOf = p => p.text ? p.text.body : p.interactive ? p.interactive.body.text : '';

  /* Meta's verification handshake and signature check */
  let r = await handleWa(new Request('https://w/wa/webhook?hub.mode=subscribe&hub.verify_token=vt&hub.challenge=42'), env);
  s.check(r.status === 200 && await r.text() === '42', 'GET with the verify token echoes the challenge');
  r = await handleWa(new Request('https://w/wa/webhook?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=42'), env);
  s.check(r.status === 403, 'a wrong verify token is refused');
  r = await handleWa(new Request('https://w/wa/webhook?subscribe=123&key=nope'), env);
  s.check(r.status === 403, 'subscribing a WhatsApp account needs the verify token');
  const realFetch = global.fetch, calls = [];
  global.fetch = async (u, init) => { calls.push((init && init.method || 'GET') + ' ' + u); return { json: async () => ({ success: true }) }; };
  r = await handleWa(new Request('https://w/wa/webhook?subscribe=123&key=vt'), env);
  global.fetch = realFetch;
  s.check(r.status === 200 && calls.join() === 'POST https://graph.facebook.com/v25.0/123/subscribed_apps,GET https://graph.facebook.com/v25.0/123/subscribed_apps',
    'with it, the Worker subscribes the account to the app and reads it back');
  r = await handleWa(new Request('https://w/wa/webhook?status&key=nope'), env);
  s.check(r.status === 403, 'the name/limit status needs the verify token');
  calls.length = 0;
  global.fetch = async u => { calls.push(u); return { text: async () => '{"name_status":"APPROVED"}' }; };
  r = await handleWa(new Request('https://w/wa/webhook?status&key=vt'), env);
  global.fetch = realFetch;
  s.check(/name_status/.test(await r.text()) && /^https:\/\/graph\.facebook\.com\/v25\.0\/111\?fields=.*name_status/.test(calls[0]),
    'with it, the Worker reads the number\'s name status from Meta');
  r = await handleWa(new Request('https://w/wa/webhook', { method: 'POST', body: '{}', headers: { 'X-Hub-Signature-256': 'sha256=00' } }), env);
  s.check(r.status === 401, 'a POST without a valid Meta signature is refused');

  /* The site's openers: "my business" is not the Business package */
  await inbound('919800000001', { body: 'Hi Netloom, I found netloom.in and I would like a website for my business.' });
  await inbound('919800000002', { body: 'Hi Netloom, I am interested in the Business package (Rs 24,999) and the care plan.' });
  await inbound('919800000003', { body: 'Hi Netloom, I would like a quote for a custom build.' });
  s.check(!(await KV.get('u:919800000001', 'json')).a.pkg &&
          (await KV.get('u:919800000002', 'json')).a.pkg === 'business' &&
          (await KV.get('u:919800000003', 'json')).a.pkg === 'custom',
    'a package is read only from "X package" or "custom build", not from "my business"');

  /* A real lead, start to finish */
  const C = '919876543210';
  await inbound(C, { body: 'Hi, I saw the Premium package' });
  s.check(sent.length === 1 && sent[0].interactive.type === 'button' && /Hi Priya/.test(bodyOf(sent[0])),
    'first message gets the greeting with three buttons, by first name');
  s.check(sent[0].interactive.action.buttons.every(b => b.reply.title.length <= 20), 'button titles fit WhatsApp\'s 20-character limit');
  await inbound(C, { body: 'how much?' });
  s.check(sent.length === 2 && bodyOf(sent[0]).includes('tap one'), 'typing instead of tapping gets a nudge and the question again');
  await inbound(C, tap('intent:owner'));
  s.check(sent[0].interactive.type === 'list', 'business type comes as a list');
  s.check(sent[0].interactive.action.sections[0].rows.every(x => x.title.length <= 24), 'list rows fit WhatsApp\'s 24-character limit');
  await inbound(C, pick('type:food'));
  s.check(sent[0].interactive.action.sections[0].rows.every(x => /₹/.test(x.description)), 'every need option shows its price');
  await inbound(C, pick('need:custom'));
  s.check(sent[0].interactive.type === 'button' && /When would you like to start/.test(bodyOf(sent[0])),
    'no budget question: the package picked already says it, so the timeline comes next');
  await inbound(C, tap('timeline:now'));
  s.check(/business name and city/.test(bodyOf(sent[0])), 'then asks for business name and city');
  await inbound(C, { body: 'Sharma Sweets, Jaipur' });
  const ref = await leadRef(env, '9876543210');
  s.check(bodyOf(sent[0]).includes(ref), 'customer gets their NL- reference (' + ref + ')');
  s.check(sent.filter(p => p.type === 'template').map(p => p.to).sort().join() === [ADMIN, PARTNER].sort().join(),
    'both owners\' 24-h windows are shut, so each gets the alert template');
  s.check(mails.length === 1 && /^\[A\] WhatsApp lead/.test(mails[0].subject) && /Sharma Sweets/.test(mails[0].body),
    'a custom build starting this month is emailed as an A-lead');
  s.check(/Need: Something custom/.test(mails[0].body) && /Start: This month/.test(mails[0].body) && !/Budget/.test(mails[0].body),
    'the card shows need and start, with no budget line');
  const mailEnv = { SITE_URL: 'https://netloom.in', LOGO_URL: 'https://netloom.in/assets/email-logo.png',
                    MAIL_TO: 'hello@netloom.in', WA_NUMBER: '919999011395' };
  const html = waLeadHtml(mailEnv, mails[0].lead);
  s.check(/assets\/email-whatsapp\.png/.test(html) && /From WhatsApp Business/.test(html) &&
          html.includes('A-lead · ' + ref) && html.includes('+91 98765 43210') && html.includes('Something custom'),
    'the lead email carries the WhatsApp mark, tier, reference, number and answers');
  s.check(/Premium — from ₹44,999/.test(waLeadText(mails[0].lead)), 'its plain-text part names the package asked about');
  s.check(/Premium|premium/.test(mails[0].body), 'the package named in the opener is on the card');

  /* The owner answers */
  await inbound(ADMIN, { body: 'hi' }, 'Mayank');
  const card = sent.find(p => p.to === ADMIN && /A-lead/.test(bodyOf(p)));
  s.check(!!card, 'the owner\'s next message releases the queued lead card');
  const cardId = [...kv.entries()].find(([k, v]) => k.startsWith('m:') && v === C)[0].slice(2);
  await inbound(ADMIN, { body: 'Hello Priya, happy to help!', context: { id: cardId } }, 'Mayank');
  s.check(sent.length === 1 && sent[0].to === C && bodyOf(sent[0]) === 'Hello Priya, happy to help!',
    'a swipe-reply to the card goes to the customer, word for word');
  await inbound(PARTNER, { body: 'hi' }, 'Rohan Gupta');
  s.check(sent.some(p => p.to === PARTNER && /A-lead/.test(bodyOf(p))) &&
          sent.some(p => p.to === PARTNER && bodyOf(p) === '↪️ Mayank → Priya: Hello Priya, happy to help!'),
    'the co-founder gets the card and a copy of Mayank\'s reply, so nobody answers twice');
  await inbound(C, { body: 'Great, when can we talk?' });
  s.check(sent.length === 2 && sent.every(p => bodyOf(p) === '💬 Priya: Great, when can we talk?') &&
          sent.map(p => p.to).sort().join() === [ADMIN, PARTNER].sort().join(),
    'the customer\'s reply reaches both owners while their windows are open');
  const copyId = [...kv.entries()].filter(([k, v]) => k.startsWith('m:') && v === C).pop()[0].slice(2);
  await inbound(PARTNER, { body: 'I can call at 5pm', context: { id: copyId } }, 'Rohan Gupta');
  s.check(sent.some(p => p.to === C && bodyOf(p) === 'I can call at 5pm') &&
          sent.some(p => p.to === ADMIN && bodyOf(p) === '↪️ Rohan → Priya: I can call at 5pm'),
    'the co-founder can answer too, and Mayank sees the copy');
  await inbound(ADMIN, { body: 'random' }, 'Mayank');
  s.check(/owner commands/.test(bodyOf(sent[0])), 'an owner message with no swipe-reply gets the help text');
  await inbound(ADMIN, { body: '/leads' }, 'Mayank');
  s.check(bodyOf(sent[0]).includes(ref), '/leads lists the open chat');

  /* Meta refuses a send we thought was inside the window: it queues instead */
  const okFetch = global.fetch;
  global.fetch = async (url, init) => {
    const b = JSON.parse(init.body);
    if (b.to === PARTNER && b.type === 'text') {
      sent.push(b);
      return { ok: false, status: 400, json: async () => ({ error: { code: 131047, message: 'Re-engagement message' } }) };
    }
    return okFetch(url, init);
  };
  await inbound(C, { body: 'Also need a logo' });
  global.fetch = okFetch;
  s.check(sent.some(p => p.to === PARTNER && p.type === 'template') &&
          JSON.parse(kv.get('admin:queue:' + PARTNER) || '[]').some(i => /logo/.test(i.body)),
    'a send refused for a shut window is queued with an alert, not dropped');
  kv.delete('admin:queue:' + PARTNER);

  /* An alert Meta refuses is tried again on the next lead, not skipped because
     the queue already holds something */
  kv.set('admin:last:' + PARTNER, '0');
  global.fetch = async (url, init) => {
    const b = JSON.parse(init.body);
    sent.push(b);
    if (b.type === 'template') return { ok: false, status: 400, json: async () => ({ error: { code: 131042, message: 'payment' } }) };
    return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'wamid.' + (++n) }] }) };
  };
  await inbound(C, { body: 'one more thing' });
  global.fetch = okFetch;
  await inbound(C, { body: 'and another' });
  s.check(sent.some(p => p.to === PARTNER && p.type === 'template') && kv.get('admin:unalerted:' + PARTNER) === undefined,
    'a refused alert is retried with the next message, and stops once one gets through');
  kv.delete('admin:queue:' + PARTNER);
  kv.set('admin:last:' + PARTNER, String(Date.now()));

  /* A handed-off customer who comes back after a quiet spell */
  const stC = JSON.parse(kv.get('u:' + C));
  stC.seen = Date.now() - 13 * 3600e3;
  kv.set('u:' + C, JSON.stringify(stC));
  await inbound(C, { body: 'Hi again' });
  s.check(sent.some(p => p.to === C && /Netloom team has your message/.test(bodyOf(p))) &&
          sent.some(p => p.to === ADMIN && /Hi again/.test(bodyOf(p))),
    'after 12 quiet hours the customer gets a holding reply, and the owners still get the message');
  await inbound(C, { body: 'menu' });
  s.check(sent.length === 1 && sent[0].to === C && /What brings you here/.test(bodyOf(sent[0])),
    '"menu" starts the questions again, even after the hand-off');

  /* The ones that never reach the owner */
  const V = '919000000001';
  await inbound(V, { body: 'Dear sir we provide SEO services' }, 'SEO Expert');
  await inbound(V, tap('intent:other'), 'SEO Expert');
  s.check(sent.length === 1 && /only for clients/.test(bodyOf(sent[0])) && /type \*menu\*/i.test(bodyOf(sent[0])),
    'a vendor gets the polite redirect, and a way back if they tapped it by mistake');
  await inbound(V, { body: 'Please reply sir' }, 'SEO Expert');
  s.check(sent.length === 0, 'and silence after that');

  await inbound(V, { body: 'menu' }, 'SEO Expert');
  s.check(sent.length === 1 && sent[0].interactive, '"menu" starts a closed chat again');

  const B = '919000000003';
  await inbound(B, { body: 'x' }, 'bot');
  for (let i = 0; i < 3; i++) await inbound(B, { body: 'spam ' + i }, 'bot');
  s.check(/type \*menu\*/.test(bodyOf(sent[0])), 'three non-answers park the chat');
  await inbound(B, { body: 'spam again' }, 'bot');
  s.check(sent.length === 0, 'a parked chat gets no further replies');

  /* Scrolling back and tapping an earlier question */
  const S = '919000000004';
  await inbound(S, { body: 'hi' }, 'Sana');
  await inbound(S, tap('intent:owner'), 'Sana');
  await inbound(S, pick('type:beauty'), 'Sana');
  await inbound(S, pick('type:fashion'), 'Sana');
  s.check(sent.length === 1 && /What do you need/.test(bodyOf(sent[0])),
    'tapping an earlier list again changes that answer and carries on, with no nudge');
  for (let i = 0; i < 4; i++) await inbound(S, tap('intent:owner'), 'Sana');
  s.check(/What kind of business/.test(bodyOf(sent[0])), 'old buttons tapped again and again never park the chat');

  const mailsBefore = mails.length;
  s.check(![V, B].some(x => mails.slice(0, mailsBefore).some(mm => mm.body.includes(x))),
    'no vendor or bot produced a lead card');

  /* A website enquirer who quotes their form reference */
  const W = '919812345678';
  const wref = await leadRef(env, '9812345678');
  await inbound(W, { body: 'Hi Netloom, my enquiry reference is ' + wref + '.' }, 'Anil');
  s.check(/We have your enquiry.*Netloom team will reply/s.test(bodyOf(sent[0])) && mails.length === mailsBefore + 1,
    'a valid website reference skips the questions and goes straight to the owner');
  const X = '919812345679';
  await inbound(X, { body: 'my reference is ' + wref }, 'Faker');
  s.check(sent[0].interactive, 'someone quoting another person\'s reference gets the questions instead');

  /* An owner can play customer with /test, and come back with /owner */
  await inbound(ADMIN, { body: '/test' }, 'Mayank');
  s.check(/Test mode/.test(bodyOf(sent[0])), '/test puts an owner into customer mode');
  await inbound(ADMIN, { body: 'hi' }, 'Mayank');
  s.check(sent[0] && sent[0].interactive && sent[0].to === ADMIN, 'in test mode the owner gets the customer questions');
  await inbound(ADMIN, tap('intent:client'), 'Mayank');
  s.check(sent.some(p => p.to === PARTNER) && !sent.some(p => p.to === ADMIN && /Existing client/.test(bodyOf(p))),
    'the test lead card goes to the other owner, not to the tester');
  const R = '919000000005';
  await inbound(R, { body: 'hi' }, 'Real');
  await inbound(R, tap('intent:client'), 'Real');
  s.check(sent.some(p => p.to === ADMIN && /Existing client/.test(bodyOf(p))), 'a real lead still reaches an owner who is testing');
  await inbound(ADMIN, { body: '/test' }, 'Mayank');
  await inbound(ADMIN, { body: 'hi' }, 'Mayank');
  s.check(sent[0] && sent[0].interactive && /What brings you here/.test(bodyOf(sent[0])), '/test again starts the test over');
  await inbound(ADMIN, { body: '/owner' }, 'Mayank');
  s.check(/Back to owner mode/.test(bodyOf(sent[0])), '/owner switches back');
  await inbound(ADMIN, { body: 'random' }, 'Mayank');
  s.check(/owner commands/.test(bodyOf(sent[0])), 'and the owner is an owner again');

  /* Abroad: the number says which market, and nothing quotes rupees */
  for (const [who, cur, tag, shop] of [['971501234567', 'AED 1,999', 'UAE', 'Layla\'s Kitchen, Dubai'], ['15125550142', '$699', 'US', 'Maggie\'s Table, Austin']]) {
    const seen = [];
    const step = async m => { await inbound(who, m, 'Sam Lee'); seen.push(...sent.filter(p => p.to === who).map(p => JSON.stringify(p))); };
    const before = mails.length;
    await step({ body: 'Hi Netloom' }); await step(tap('intent:owner')); await step(pick('type:food')); await step(pick('need:starter'));
    await step(tap('timeline:now')); await step({ body: shop });
    const all = seen.join(' '), mail = mails[before];
    s.check(all.includes(cur) && /in India/.test(all) && !/₹|Rs /.test(all), tag + ': the bot says we are in India and quotes ' + cur + ', never rupees');
    s.check(/one working day/.test(all), tag + ': the reply promise is one working day');
    s.check(mail && mail.body.includes('Market: ' + tag) && mail.body.includes(shop.split(',')[0]), tag + ': the lead email names the market');
  }

  return s.report();
};
