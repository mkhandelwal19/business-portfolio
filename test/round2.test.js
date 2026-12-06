/* What the CXO panel's first review changed (5 Dec 2026): the payment track,
   the form's own error messages, the gate that answers at once, a city field
   that takes any town, and a preview dialog that locks the page behind it. */
'use strict';
const fs   = require('fs');
const path = require('path');
const { loadPage, suite, ROOT } = require('./lib');

module.exports = function run(){
  const s = suite('panel round 2: payment track, form errors, dialog');
  const { window: w, document: d, errors } = loadPage('index.html');
  const raw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  s.check(!/imayank|gmail\.com/.test(raw), 'no personal Gmail in the page source');

  // ── the payment track ──
  const halves = [...d.querySelectorAll('.pay[data-half]')];
  const rupees = el => Number(el.textContent.replace(/[^0-9]/g, ''));
  s.check(halves.length === 2 && rupees(halves[0]) + rupees(halves[1]) === 14999,
    'Starter: the two halves add up to ₹14,999');
  d.querySelector('#paySel [data-price="24999"]').click();

  // ── the form ──
  const form = d.getElementById('contactForm');
  s.check(form.noValidate, 'the form validates itself, not with browser bubbles');
  s.check(d.getElementById('f-city').tagName === 'INPUT', 'city takes any town, not a fixed list');

  let posted = false;
  w.fetch = () => { posted = true; return Promise.reject(new Error('offline')); };
  form.dispatchEvent(new w.Event('submit', { cancelable:true }));
  s.check(!posted, 'an empty form is not sent');
  s.check(d.querySelectorAll('#contactForm .err').length === 11, 'every required question shows its own error');
  s.check(d.activeElement === form.elements.intent[0], 'focus goes to the first question to fix');
  s.check(d.getElementById('f-name').getAttribute('aria-describedby') === 'err-name',
    'a field is tied to its error for screen readers');

  form.elements.name.value = 'Priya';
  form.elements.name.dispatchEvent(new w.Event('input', { bubbles:true }));
  s.check(!d.getElementById('err-name'), 'an error clears as soon as the field is put right');

  const lt10 = form.querySelector('input[name="budget"][value="lt10"]');
  lt10.checked = true;
  lt10.dispatchEvent(new w.Event('change', { bubbles:true }));
  const gate = d.getElementById('formGate');
  s.check(gate.classList.contains('show') && gate.previousElementSibling === lt10.closest('fieldset'),
    'under ₹10k is answered at once, under the budget question');

  // ── the preview dialog ──
  const main = d.getElementById('main');
  w.__netloomOpenPreview('Sharma Sweets');
  s.check(main.hasAttribute('inert'), 'the page behind the preview is inert');
  const chip = d.querySelector('#bizModalTabs button');
  s.check(chip.getAttribute('role') !== 'tab' && chip.hasAttribute('aria-pressed'),
    'industry chips are toggle buttons, not a half-built tab list');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key:'Escape', bubbles:true }));
  s.check(!main.hasAttribute('inert'), 'closing the preview gives the page back');

  return new Promise(resolve => setTimeout(() => {
    s.check(rupees(halves[0]) === 12500 && rupees(halves[1]) === 12499,
      'Business: ₹12,500 to start, ₹12,499 before go-live');
    s.check(/Business, from ₹24,999/.test(d.getElementById('paySum').textContent),
      'the summary line names the chosen pack and its starting price');
    s.check(!!d.getElementById('addons') && !!d.querySelector('a[href="/pricing/#addons"]'),
      'the add-on prices have an anchor, and the page links to it');
    resolve(s.report(errors));
  }, 400));
};
