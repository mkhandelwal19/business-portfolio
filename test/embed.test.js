/* ?biz= personalisation and ?embed=1 chrome-stripping on the demo templates. */
'use strict';
const { loadPage, suite } = require('./lib');

function demo(query){
  return loadPage('salon/index.html', {
    url: 'https://netloom.in/salon/index.html' + query,
    inline: { '<script src="../demo.js"></script>': 'demo.js' }
  });
}

module.exports = function run(){
  const s = suite('demo ?biz= personalisation and ?embed=1');

  let r = demo('?biz=Sharma%20Salon&embed=1');
  s.check(!r.document.querySelector('.preview-bar'), 'embed=1: demo preview bar removed');
  s.check(r.document.documentElement.classList.contains('is-embedded'), 'embed=1: is-embedded set');
  s.check(r.document.documentElement.style.getPropertyValue('--preview-h') === '0px', 'embed=1: --preview-h collapsed');
  s.check(/Sharma Salon/.test(r.document.querySelector('.nav-logo').textContent), 'embed=1: wordmark swapped');
  s.check(!r.document.querySelector('.cookie-banner'), 'embed=1: cookie banner suppressed');

  // Page two inside the homepage preview must stay embedded and keep the
  // theme the visitor picked there, or the demo bar and dark mode come back.
  const inner = l => /^(?!https?:|mailto:|tel:|#)/.test(l.getAttribute('href'));
  r = demo('?biz=Sharma%20Salon&embed=1&theme=light');
  const embLinks = [...r.document.querySelectorAll('a[href]')].filter(inner);
  s.check(embLinks.length > 0 && embLinks.every(l => /embed=1/.test(l.href) && /theme=light/.test(l.href)),
    'embed=1: internal links carry embed=1 and the theme');

  r = demo('');
  const hrefs = [...r.document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  const armed = r.document.querySelectorAll('a[data-sample]');
  s.check(armed.length > 0 && !hrefs.some(h => /(tel:\+?|wa\.me\/)\d/.test(h) && !/919999011395/.test(h)),
    'sample numbers are out of every link (' + armed.length + ' armed), so a long-press cannot dial them');
  s.check(!!r.document.querySelector('.preview-bar'), 'no params: preview bar untouched');
  s.check(!r.document.documentElement.classList.contains('is-embedded'), 'no params: is-embedded not set');

  r = demo('?biz=Sharma%20Salon');
  s.check(!!r.document.querySelector('.preview-bar'), 'biz only: preview bar kept');
  s.check(/Sharma Salon/.test(r.document.querySelector('.nav-logo').textContent), 'biz only: wordmark swapped');
  s.check(!!r.document.querySelector('.pb-biz'), 'biz only: "Previewing as" pill shown');

  r = demo('?biz=Sharma%20Salon&theme=light');
  const ownLinks = [...r.document.querySelectorAll('a[href]')].filter(inner);
  s.check(ownLinks.length > 0 && ownLinks.every(l => !/theme=|embed=/.test(l.href)),
    'standalone: links carry neither theme nor embed, so the visitor toggle wins');

  return Promise.resolve(s.report());
};
