/* The enquiry contract between the page and the Worker (7 Dec 2026), and the
   Meta Pixel loader. A spam-trapped or clock-skewed send used to show
   "Thanks, it is with us" and fire Lead for an enquiry nobody received. Now
   only a reference counts as sent, and the time trap uses time-on-page. */
'use strict';
const { loadPage, suite } = require('./lib');

const FBE = 'script[src*="connect.facebook.net"]';
const tick = ms => new Promise(r => setTimeout(r, ms));

function fill(form) {
  const f = form.elements;
  const pick = (n, v) => { form.querySelector('input[name="' + n + '"][value="' + v + '"]').checked = true; };
  pick('intent', [...form.querySelectorAll('input[name="intent"]')].find(i => i.value !== 'vendor').value);
  for (const n of ['need', 'budget', 'timeline']) {
    const opts = [...form.querySelectorAll('input[name="' + n + '"]')].filter(i => i.value !== 'lt10');
    if (opts.length) opts[0].checked = true;
  }
  f.name.value = 'Priya Sharma';
  f.email.value = 'priya@example.com';
  f.phone.value = '9876543210';
  f.city.value = 'Pune';
  if (f.package.tagName === 'SELECT') f.package.selectedIndex = 1;
  else form.querySelector('input[name="package"]').checked = true;
  if (f.type.tagName === 'SELECT') f.type.selectedIndex = 1;
  else form.querySelector('input[name="type"]').checked = true;
  f.message.value = 'We need a website for our sweet shop with a menu and WhatsApp orders.';
}

async function send(reply) {
  const { window: w, document: d } = loadPage('index.html', { url: 'https://netloom.in/contact/' });
  const events = [];
  w.fbq = (...a) => events.push(a.slice(0, 2).join(':'));
  const form = d.getElementById('contactForm');
  fill(form);
  let body = null;
  w.fetch = async (u, init) => { body = JSON.parse(init.body); return { ok: true, json: async () => reply }; };
  form.dispatchEvent(new w.Event('submit', { cancelable: true }));
  await tick(20);
  return { d, events, body,
    ok: d.getElementById('formSuccess').classList.contains('show'),
    fallback: d.getElementById('formError').classList.contains('show') };
}

module.exports = async function run() {
  const s = suite('form contract and Pixel loader');

  // ── the Worker's time trap ──
  const { humanPace } = await import('../worker/src/lead.js');
  const now = 1765000000000;
  s.check(!humanPace(undefined) && !humanPace('') && !humanPace('abc'), 'a missing or junk _t is a script');
  s.check(!humanPace(2500) && humanPace(4000) && humanPace(95000), 'time-on-page: under 4 s is a script, 4 s and up a person');
  s.check(humanPace(now - 9000, now) && !humanPace(now - 1000, now),
    'an epoch stamp from a page cached before the change is still judged the old way');

  // ── the page ──
  const good = await send({ ok: true, ref: 'NL-7K2Q' });
  s.check(good.ok && !good.fallback, 'a reply with a reference shows success');
  s.check(good.d.querySelector('#formSuccess .ref').textContent === 'NL-7K2Q', 'the success message names the reference');
  s.check(good.events.includes('track:Lead'), 'Lead fires for a referenced enquiry');
  const t = Number(good.body && good.body._t);
  s.check(t >= 0 && t < 1e9, '_t is time on page in ms, not a clock stamp (' + t + ')');

  const trapped = await send({ ok: true });
  s.check(!trapped.ok && trapped.fallback, 'a bare 200 (a spam trap) shows the WhatsApp fallback, not success');
  s.check(!trapped.events.includes('track:Lead'), 'and Lead does not fire');

  // ── FormStart and the biz parameter ──
  {
    // Note the address at the moment the Pixel's script is added: an ad click
    // loads it at once, so the business name must already be gone by then.
    let atPixel = null;
    const { window: w, document: d } = loadPage('index.html',
      { url: 'https://netloom.in/contact/?from=restaurant&biz=Sharma%20Sweets&fbclid=AbC',
        stub: win => {
          const ins = win.Node.prototype.insertBefore;
          win.Node.prototype.insertBefore = function (n, ref) {
            if (atPixel === null && /connect\.facebook\.net/.test(n.src || '')) atPixel = win.location.search;
            return ins.call(this, n, ref);
          };
        } });
    s.check(w.location.search === '?from=restaurant&fbclid=AbC', 'biz is dropped from the address; from and fbclid stay');
    s.check(atPixel === '?from=restaurant&fbclid=AbC', 'and it is gone before the Pixel loads (' + atPixel + ')');
    s.check(/^Sharma Sweets\. I liked the Restaurant/.test(d.getElementById('contactForm').elements.message.value),
      'and the business name still starts the message');
    const events = [];
    w.fbq = (...a) => events.push(a.slice(0, 2).join(':'));
    const name = d.getElementById('f-name');
    name.dispatchEvent(new w.FocusEvent('focusin', { bubbles: true }));
    d.getElementById('f-city').dispatchEvent(new w.FocusEvent('focusin', { bubbles: true }));
    s.check(events.filter(e => e === 'trackCustom:FormStart').length === 1, 'FormStart fires once, on the first field');
    s.check(d.querySelector(FBE), 'an ad click (fbclid) loads the Pixel at once');
    s.check(/(^|; )_fbc=fb\.1\.\d+\.AbC/.test(d.cookie), 'and writes the _fbc click cookie first');
  }

  // ── the Pixel waits, and stays off anywhere but netloom.in ──
  {
    const { window: w, document: d } = loadPage('index.html', { url: 'https://netloom.in/pricing/' });
    s.check(typeof w.fbq === 'function' && !d.querySelector(FBE), 'without an ad click the Pixel waits; the stub queues');
    w.dispatchEvent(new w.Event('scroll'));
    s.check(d.querySelector(FBE), 'the first scroll loads it');
    s.check(w.fbq.queue.some(a => a[0] === 'set' && a[1] === 'autoConfig' && a[2] === false),
      'automatic event collection is switched off');
  }
  {
    const { window: w, document: d } = loadPage('index.html', { url: 'http://localhost:8124/?fbclid=AbC' });
    w.dispatchEvent(new w.Event('scroll'));
    w.dispatchEvent(new w.Event('load'));
    await tick(50);
    s.check(typeof w.fbq === 'function' && !d.querySelector(FBE) && !/_fbc=/.test(d.cookie),
      'off netloom.in nothing loads and no cookie is set');
  }

  return s.report();
};
