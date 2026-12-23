/* /us/ and /uae/ (build-regions.js): the page and the Worker must agree on
   prices, budgets and which phone numbers count, or a visitor abroad gets an
   error from a form that looked fine. Then the page is used: form, preview
   and the three sample sites. */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadPage, suite, ROOT } = require('./lib');
const { REGIONS } = require('../regions.data');

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const tick = ms => new Promise(r => setTimeout(r, ms));
const squash = t => t.replace(/&nbsp;| /g, ' ').replace(/\s*([–+])\s*/g, '$1');
const PHONES = {
  us: { good: ['(512) 555-0142', '+1 512-555-0142', '5125550142'], wa: '15125550142', bad: ['9876543210123', '512 555', '112 555 0142'] },
  ae: { good: ['050 123 4567', '+971 50 123 4567', '501234567'], wa: '971501234567', bad: ['04 123 4567', '9876543210', '050 123'] }
};

module.exports = async function run() {
  const s = suite('/us/ and /uae/: page, samples and Worker agree');
  const W = await import('../worker/src/lead.js');

  s.check(W.mobile('in', '+91 98765 43210') === '919876543210' && W.mobile('in', '9876543210') === '919876543210' && !W.mobile('in', '512 555 0142'),
    'India: the Worker still takes a 10-digit mobile, with or without +91');
  s.check(W.regionOf('971501234567') === 'ae' && W.regionOf('919876543210') === 'in' && W.regionOf('15125550142') === 'us' && W.regionOf('447700900123') === 'us',
    'the bot reads the market from the country code, dollars when it is neither India nor the UAE');

  for (const R of REGIONS) {
    const file = R.slug + '/index.html', html = read(file).replace(/\u00a0/g, ' '), L = W.REGIONS[R.code], P = PHONES[R.code];
    const m = n => R.cur + n.toLocaleString('en-US');

    const prices = ['starter', 'business', 'premium', 'custom'].filter(k => m(R[k]) !== L.prices[k] || !html.includes(m(R[k])));
    s.check(!prices.length, `/${R.slug}/: four prices match the Worker (${Object.values(L.prices).join(', ')})` + (prices.length ? ' — OFF: ' + prices : ''));
    const budgets = Object.keys(L.budget).filter(k => squash(R.budgets[k]) !== squash(L.budget[k]));
    s.check(!budgets.length, `/${R.slug}/: budget chips match the Worker` + (budgets.length ? ' — OFF: ' + budgets : ''));
    const re = new RegExp(R.phonePattern);
    s.check(P.good.every(p => re.test(p) && W.mobile(R.code, p) === P.wa) && P.bad.every(p => !re.test(p) && !W.mobile(R.code, p)),
      `/${R.slug}/: the form and the Worker accept and refuse the same phone numbers`);
    s.check(!/₹|&#8377;|\bINR\b|\bGST\b/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), `/${R.slug}/: no rupee price or GST line on the page`);
    s.check(/in India/.test(html) && /<html lang="en">/.test(html), `/${R.slug}/: says we are in India`);

    // ── the form ──
    const { window: w, document: d, errors } = loadPage(file, { url: `https://netloom.in/${R.slug}/`, stub: x => { x.Element.prototype.scrollIntoView = () => {}; } });
    const form = d.getElementById('contactForm'), f = form.elements, events = [];
    const pick = (n, v) => { form.querySelector(`input[name="${n}"][value="${v}"]`).checked = true; };
    pick('intent', 'owner'); pick('need', 'new'); pick('budget', '10-25'); pick('timeline', 'now');
    f.name.value = 'Sam'; f.city.value = 'Here'; f.email.value = 'sam@example.com'; f.phone.value = '12345';
    f.package.selectedIndex = 1; f.type.selectedIndex = 1; f.message.value = 'A small place that needs a website with a menu.';
    w.fbq = (...a) => events.push(a.slice(0, 2).join(':'));
    let body = null;
    w.fetch = async (u, init) => { body = JSON.parse(init.body); return { ok: true, json: async () => ({ ok: true, ref: 'NL-7K2QA' }) }; };
    const submit = async () => { form.dispatchEvent(new w.Event('submit', { cancelable: true })); await tick(20); };
    await submit();
    s.check(!body && form.textContent.includes(R.phoneErr), `/${R.slug}/: a wrong number is refused with "${R.phoneErr}"`);
    f.phone.value = P.good[0];
    await submit();
    s.check(body && body.region === R.code && events.includes('track:Lead'), `/${R.slug}/: the enquiry is sent with region "${R.code}" and Lead fires`);
    const done = d.getElementById('formSuccess').textContent;
    s.check(/NL-7K2QA/.test(done) && /one working day/.test(done) && !/within a few hours/.test(done), `/${R.slug}/: success promises one working day, not a few hours`);

    // ── the preview ──
    const biz = d.getElementById('bizNameInput');
    if (s.check(!!biz, `/${R.slug}/: the "put your name on it" box is there`)) {
      biz.value = R.persona;
      biz.form.dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
      await tick(20);
      const frame = d.querySelector('#bizModalFrame');
      const src = frame ? frame.getAttribute('src') || '' : '';
      s.check(src.includes(`/${R.slug}/`) && src.includes('biz='), `/${R.slug}/: the preview opens a sample from this market with the typed name (${src.slice(0, 60)})`);
    }
    s.check(!errors.length, `/${R.slug}/: no script errors` + (errors.length ? ': ' + errors[0] : ''));

    // ── the samples ──
    const bad = [];
    for (const X of R.samples) {
      const dir = path.join(ROOT, R.slug, X.key), pages = fs.readdirSync(dir);
      if (pages.length !== 4) bad.push(X.key + ' has ' + pages.length + ' pages');
      for (const p of pages) {
        const t = read(`${R.slug}/${X.key}/${p}`);
        if (!/<meta name="robots" content="noindex/.test(t)) bad.push(X.key + '/' + p + ' is indexable');
        if (!/A sample business/.test(t)) bad.push(X.key + '/' + p + ' does not say it is a sample');
        if (/₹|\d\.\d\s*★|\d+\+ (?:happy|clients|reviews)/.test(t)) bad.push(X.key + '/' + p + ' has a rupee price or an invented rating');
        for (const i of t.matchAll(/<img[^>]*\ssrc="(\/[^"]+)"/g)) if (!fs.existsSync(path.join(ROOT, i[1]))) bad.push(p + ' misses ' + i[1]);
      }
    }
    s.check(!bad.length, `/${R.slug}/: ${R.samples.length} four-page samples, all noindex, labelled, and free of invented ratings` + (bad.length ? ': ' + bad.slice(0, 5).join('; ') : ''));
  }
  return s.report();
};
