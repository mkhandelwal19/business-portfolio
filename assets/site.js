/* site.js: the behaviour of netloom.in (index.html and its five route pages).
   ----------------------------------------------------------------------------
   One classic script, loaded at the end of <body>. A top-level throw anywhere
   here silently kills every block after it: the hero preview button shipped
   dead twice that way. So every block that touches the DOM checks its element
   first, and `npm test` asserts window.__netloomNavigate and
   window.__netloomOpenPreview (both defined late) exist on every route page.

   Removed on 5 Dec 2026 with the redesign (outreach/nextgen-product-plan.md §6):
   the starfield canvas, custom cursor, card tilt, hero parallax, counters,
   magnetic buttons, mouse-follow glow, 93 scroll reveals, city filter,
   ROI calculator, before/after slider, sticky mobile bar and the FAQ accordion
   (now native <details>). */

/* ============================================
   NAV: scrolled border, mobile menu
   ============================================ */
/* Overlays (the mobile menu, the live preview) push a history entry when they
   open, so Android's Back button closes them instead of leaving the page.
   Closing any other way (X, Esc, a tap outside) pops that entry again. */
var overlayClose = null;
function overlayOpened(close){
  overlayClose = close;
  history.pushState({ view: window.__activeView, overlay: 1 }, '');
}
function overlayClosed(){
  overlayClose = null;
  if (history.state && history.state.overlay) history.back();
}
window.addEventListener('popstate', function(){
  if (overlayClose){ var f = overlayClose; overlayClose = null; f(); }
});

/* /us/ and /uae/ are one page each, so a link in the open menu or preview may
   jump to a section: close the overlay and reuse its history entry. */
document.addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('a[href^="#"]');
  var to = a && a.hash.length > 1 && document.querySelector(a.hash);
  if (!to || !overlayClose) return;
  e.preventDefault();
  var f = overlayClose; overlayClose = null; f();
  history.replaceState(null, '', a.hash);
  to.scrollIntoView();
});

/* What differs on /us/ and /uae/ (regions.data.js); empty everywhere else. */
var REGION = (window.SITE_CONFIG || {}).region || {};

var nav = document.getElementById('nav');
var menuButton = document.querySelector('.hamburger');
function shutNav(){
  nav.classList.remove('nav-open');
  if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
}
function closeNav(){
  if (!nav || !nav.classList.contains('nav-open')) return;
  shutNav();
  overlayClosed();
}
if (nav){
  window.addEventListener('scroll', function(){
    nav.classList.toggle('scrolled', window.scrollY > 8);
  }, { passive:true });
}
if (nav && menuButton){
  menuButton.addEventListener('click', function(){
    if (nav.classList.contains('nav-open')) return closeNav();
    nav.classList.add('nav-open');
    menuButton.setAttribute('aria-expanded', 'true');
    overlayOpened(shutNav);
  });
  // A tap anywhere outside the open menu closes it. A tap on the scrim lands
  // on the nav itself (the scrim is its ::after), so that closes it too.
  document.addEventListener('click', function(e){
    if (nav.classList.contains('nav-open') && (!nav.contains(e.target) || e.target === nav)) closeNav();
  });
  window.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeNav(); });
  window.addEventListener('resize', function(){ if (window.innerWidth > 960) closeNav(); });
}

/* ============================================
   ROUTER: six views, no page reload
   Clean URLs via the History API; 404.html restores the route on a direct hit
   or refresh, because GitHub Pages has no server-side rewrites.
   ============================================ */
(function router(){
  var VIEWS = ['home','work','services','pricing','about','contact'];
  // Kept in step with build-routes.js ROUTES by test/routes.test.js.
  var TITLES = {
    home:     'Netloom — Websites for Indian Small Businesses',
    work:     'Website Templates for Indian Businesses — Netloom',
    services: 'Website Design, Online Stores and Care — Netloom',
    pricing:  'Website Prices in India, from ₹14,999 — Netloom',
    about:    'About Netloom, a Website Studio for Local Businesses',
    contact:  'Contact Netloom — Start Your Website'
  };
  if (!document.getElementById('main')) return;

  function pathToView(p){
    // Each route also exists as a real page at /work/index.html, so drop a
    // trailing index.html before reading the segment.
    var parts = (p || '/').replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
    if (parts.length && parts[parts.length - 1] === 'index.html') parts.pop();
    var seg = parts.length ? parts[parts.length - 1] : '';
    if (!seg) return 'home';
    return VIEWS.indexOf(seg) > -1 ? seg : 'home';
  }

  function show(view, opts){
    opts = opts || {};
    if (VIEWS.indexOf(view) === -1) view = 'home';
    /* A route page carries only its own view. Hiding every .view because the
       target is absent would leave a blank page. */
    if (!document.getElementById('view-' + view)) return;

    document.querySelectorAll('.view').forEach(function(v){
      var on = v.dataset.view === view;
      v.classList.toggle('is-active', on);
      // Motion 1 of 2: only on a real route change, never on first paint.
      v.classList.toggle('view-enter', on && !opts.instant);
      if (on) v.removeAttribute('hidden');
      else v.setAttribute('hidden','');
    });

    document.querySelectorAll('.nav-links a[data-route]').forEach(function(a){
      var on = a.dataset.route === view;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });

    document.title = TITLES[view] || TITLES.home;
    var canon = document.querySelector('link[rel="canonical"]');
    if (canon) canon.setAttribute('href','https://netloom.in/' + (view === 'home' ? '' : view + '/'));

    if (!opts.keepScroll) window.scrollTo({ top: 0, behavior: 'auto' });

    if (!opts.silent){
      var el = document.getElementById('view-' + view);
      if (el){ el.setAttribute('tabindex','-1'); el.focus({ preventScroll:true }); }
    }
    window.__activeView = view;
    document.dispatchEvent(new CustomEvent('netloom:viewchange', { detail:{ view:view } }));
  }

  function navigate(view, push){
    if (VIEWS.indexOf(view) === -1) view = 'home';
    var href = view === 'home' ? '/' : '/' + view + '/';
    /* Client-side routing only works between views that are in this
       document. On a route page the others were stripped at build time, so
       hand off to the browser instead of showing nothing. */
    if (!document.getElementById('view-' + view)){
      location.href = href;
      return;
    }
    if (push !== false){
      // Leaving from the open menu: take over its history entry, so Back
      // returns to the page underneath rather than to a closed menu.
      if (history.state && history.state.overlay){
        overlayClose = null;
        history.replaceState({ view: view }, '', href);
      } else {
        history.pushState({ view: view }, '', href);
      }
    }
    show(view);
  }
  // Other components (the hero preview button) need to route without faking a
  // click on a link that may not exist in their part of the page.
  window.__netloomNavigate = navigate;

  document.addEventListener('click', function(e){
    var a = e.target.closest ? e.target.closest('a[data-route]') : null;
    if (!a) return;
    if (a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(a.dataset.route);
    closeNav();
  });

  window.addEventListener('popstate', function(e){
    var v = (e.state && e.state.view) || pathToView(location.pathname);
    if (v === window.__activeView) return;   // an overlay closed; stay put
    show(v, { instant:true, silent:true });
  });

  var start = pathToView(location.pathname);
  // Normalise /index.html and /work/index.html to / and /work in the address bar.
  // Keep the query and hash: the Meta Pixel loads async and reads fbclid from the
  // URL after this runs, so dropping ?fbclid= here loses ad attribution.
  var clean = start === 'home' ? '/' : '/' + start + '/';
  history.replaceState({ view: start }, '',
    (/index\.html$/.test(location.pathname) ? clean : location.pathname) + location.search + location.hash);
  show(start, { instant:true, silent:true, keepScroll:true });
})();

/* ============================================
   CONTACT FORM: ENQUIRY WORKER
   GitHub Pages cannot send mail, so the form posts to a Cloudflare Worker that
   talks to Zoho over authenticated SMTP. The Worker sends two messages: the
   enquiry to hello@netloom.in with Reply-To set to the enquirer, and an
   acknowledgement to the enquirer From: hello@netloom.in.

   The subject line and both message bodies live in the Worker, not here. A
   static page cannot be trusted with them, and the Worker revalidates every
   field regardless. Source and deploy steps: worker/README.md
   ============================================ */
var ENQUIRY_ENDPOINT = 'https://netloom-enquiry.netloom.workers.dev';
var form = document.getElementById('contactForm');
/* Only / and /contact/ carry this view: the build strips the rest so each
   route page is about one thing. Every use below is guarded. */
/* Package preselect: pricing CTAs carry data-pkg. Set it now if the form is in
   this document, and remember it for when /contact/ loads as its own page. */
document.addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('[data-pkg]');
  if (!a) return;
  try { sessionStorage.setItem('nl_pkg', a.dataset.pkg); } catch(err){}
  if (form && form.elements.package) form.elements.package.value = a.dataset.pkg;
});
/* "Get mine" on a template lands here as /contact/?from=<template>[&biz=<name>].
   Note the template in the message so the team knows what was looked at; the
   3D flagships and the store are Premium builds, so preselect that. The head
   script has already moved biz into sessionStorage and out of the address. */
var FROM = { restaurant:'Restaurant & Café', healthcare:'Clinic & Healthcare', salon:'Salon & Spa',
  yoga:'Yoga & Fitness', commerce:'Online Store', ecommerce:'Online Store', boutique:'Boutique',
  jewellery:'Jewellery', barber:'Barbershop', realestate:'Real Estate', 'jewellery-lux':'Jewellery 3D',
  'boutique-lux':'Boutique 3D', 'realestate-lux':'Real Estate 3D' };
var fromTpl = '';
(function(){
  fromTpl = new URLSearchParams(location.search).get('from') || '';
  try {
    if (/-lux$|commerce/.test(fromTpl) && !sessionStorage.getItem('nl_pkg')) sessionStorage.setItem('nl_pkg', 'premium');
  } catch(err){}
})();
if (form){
  // Started, not sent: tells ads that bring readers apart from ads that bring nobody.
  form.addEventListener('focusin', function(){ if (window.fbq) fbq('trackCustom', 'FormStart'); }, { once:true });
  try { var p = sessionStorage.getItem('nl_pkg'); if (p) form.elements.package.value = p; } catch(err){}
  // A name typed into the hero preview, and the template they came from, start
  // the message, so neither is typed twice.
  try {
    var b0 = sessionStorage.getItem('netloom:biz');
    if (!form.elements.message.value)
      form.elements.message.value = (b0 ? b0 + '. ' : '') +
        (FROM[fromTpl] ? 'I liked the ' + FROM[fromTpl] + ' template. ' : '');
  } catch(err){}
}
if (form && fromTpl && REGION.next) form.scrollIntoView();   // "Get mine" on a regional sample
var WA_SVG = '<svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>';
var SEND_LABEL = 'Send enquiry <span aria-hidden="true">&rarr;</span>';
/* First layer. Vendors and sub-₹10k budgets are turned away here, kindly, and
   the Worker repeats every check because a static page can be bypassed. */
var gate = document.getElementById('formGate');
/* Said the moment the chip is picked, under that question, so nobody fills in
   ten fields to be told no at the end. */
function gateCheck(){
  var f = form.elements, msg = '', at = null;
  if (f.intent.value === 'vendor'){
    msg = 'Thanks, but this form is only for businesses that want a website. For partnerships or work, email <a href="mailto:hello@netloom.in?subject=Partnership">hello@netloom.in</a> with that in the subject.';
    at = f.intent[0].closest('fieldset');
  } else if (f.budget.value === 'lt10'){
    msg = REGION.gate || 'Our smallest package is &#8377;14,999, so below &#8377;10,000 we would not be the right fit, and we would rather say so now. <a href="/website-cost-in-india/">The cost guide</a> lists what each budget honestly buys.';
    at = f.budget[0].closest('fieldset');
  }
  if (!msg){ gate.classList.remove('show'); return false; }
  gate.innerHTML = msg;
  at.after(gate);
  gate.classList.add('show');
  return true;
}

/* Our own messages, next to the field, instead of the browser's bubbles,
   which on the chip questions pointed at a hidden 1px radio. */
var ERR = {
  intent:   'Choose why you are writing.',
  need:     'Choose what you need.',
  budget:   'Choose a budget range.',
  timeline: 'Choose when you want to start.',
  name:     'Add your name.',
  city:     'Add your city or town.',
  email:    'Add an email address, so we can send you a copy.',
  phone:    REGION.phoneErr || 'Add a 10-digit Indian mobile number.',
  package:  'Choose a package, or “Not sure yet”.',
  type:     'Choose your business type, or “Other”.',
  message:  'A sentence or two, please: at least 30 characters.'
};
function control(name){
  var c = form.elements[name];
  return (c && c[0] && c[0].type === 'radio') ? c[0] : c;
}
function setErr(name, msg){
  var c = control(name), radio = c.type === 'radio';
  var box = radio ? c.closest('fieldset') : c;
  var id = 'err-' + name, p = document.getElementById(id);
  if (!msg){
    if (p) p.remove();
    box.removeAttribute('aria-invalid');
    box.removeAttribute('aria-describedby');
    box.classList.remove('is-invalid');
    return;
  }
  if (!p){
    p = document.createElement('p');
    p.className = 'err';
    p.id = id;
    (radio ? box : c.parentNode).appendChild(p);
  }
  p.textContent = msg;
  // A chip group is a radiogroup, so aria-invalid is valid on it; only its
  // legend and this message turn red (site.css), not every chip.
  box.setAttribute('aria-invalid', 'true');
  if (radio) box.classList.add('is-invalid');
  box.setAttribute('aria-describedby', id);
}
function checkField(name){
  var c = control(name), v = form.elements[name].value || '';
  var bad = !c.checkValidity();
  if (name === 'email') bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  if (name === 'message') bad = v.trim().length < 30;
  setErr(name, bad ? ERR[name] : '');
  return !bad;
}
var msgHint = document.getElementById('msgHint');
if (form){
  // Once a field has been flagged, it clears as soon as it is put right.
  ['input', 'change'].forEach(function(t){
    form.addEventListener(t, function(e){
      var n = e.target.name;
      if (ERR[n] && document.getElementById('err-' + n)) checkField(n);
      if (n === 'intent' || n === 'budget') gateCheck();
      if (n === 'message' && msgHint){
        var len = e.target.value.trim().length;
        msgHint.textContent = len < 30 ? '(' + len + ' of 30 characters)' : '(a sentence or two)';
      }
    });
  });
}

if (form) form.addEventListener('submit', async function(e){
  e.preventDefault();
  var btn = document.getElementById('formBtn');
  var success = document.getElementById('formSuccess');
  var error = document.getElementById('formError');
  if (gateCheck()){ gate.scrollIntoView({ block:'center' }); return; }
  var firstBad = null;
  Object.keys(ERR).forEach(function(n){ if (!checkField(n) && !firstBad) firstBad = n; });
  if (firstBad){ control(firstBad).focus(); return; }
  btn.disabled = true;
  btn.textContent = 'Sending…';
  // Time trap: how long the page has been open, in ms. performance.now() does
  // not depend on the visitor's clock, so a phone set a minute fast is not
  // mistaken for a bot. The Worker wants at least 4000.
  form.elements._t.value = String(Math.round(performance.now()));
  success.classList.remove('show');
  error.classList.remove('show');
  try {
    var res = await fetch(ENQUIRY_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
    });
    if (!res.ok) throw new Error('server error');
    var out = await res.json().catch(function(){ return {}; });
    // Only a reference proves the enquiry was mailed. The Worker answers its
    // spam traps with a bare 200, so anything else gets the WhatsApp fallback
    // rather than a success message for an enquiry nobody received.
    if (!out.ref) throw new Error('no reference');
    if (window.fbq) fbq('track', 'Lead');
    var f = form.elements;
    var txt = 'Hi Netloom, my enquiry reference is ' + out.ref + '. ' + f.name.value.trim() + ', ' + f.city.value + ' (' + f.type.value + ').';
    success.innerHTML = 'Thanks, it is with us: reference <strong class="ref">' + out.ref + '</strong>. ' + (REGION.next || 'Next, we WhatsApp you within a few working hours (Mon–Sat, 10am–7pm) to book the 30-minute call.') + ' ' +
      '<a class="wa-link" style="display:flex;justify-content:flex-start;margin-top:10px" target="_blank" rel="noopener" href="https://wa.me/' + window.SITE_CONFIG.waNumber + '?text=' + encodeURIComponent(txt) + '">' +
      WA_SVG + ' Continue on WhatsApp with this reference</a>';
    success.classList.add('show');
    btn.textContent = 'Sent';
    setTimeout(function(){ form.reset(); btn.disabled = false; btn.innerHTML = SEND_LABEL; }, 4000);
  } catch(err){
    // Offer WhatsApp with the same details, so a failed send loses nothing.
    var g = form.elements;
    var brief = 'Hi Netloom, the form on netloom.in did not go through. ' + g.name.value.trim() + ', ' +
      g.city.value.trim() + ' (' + g.type.value + '). ' + g.message.value.trim();
    error.innerHTML = 'That did not go through. ' +
      '<a class="wa-link" style="display:flex;justify-content:flex-start;margin:8px 0" target="_blank" rel="noopener" href="https://wa.me/' +
      window.SITE_CONFIG.waNumber + '?text=' + encodeURIComponent(brief) + '">' + WA_SVG + ' Send the same details on WhatsApp</a>' +
      'or email us at <a href="mailto:' + (window.__netloomEmail || 'hello@netloom.in') + '">' + (window.__netloomEmail || 'hello@netloom.in') + '</a>.';
    error.classList.add('show');
    btn.disabled = false;
    btn.innerHTML = SEND_LABEL;
  }
});

/* ============================================
   EMAIL DOMAIN SUGGESTIONS
   ============================================ */
(function(){
  var DOMAINS = ['gmail.com','yahoo.com','outlook.com','hotmail.com','icloud.com','rediffmail.com','ymail.com','live.com'];
  var inp = document.getElementById('emailInput');
  var box = document.getElementById('emailSuggestions');
  if (!inp || !box) return;

  inp.addEventListener('input', function(){
    var val = inp.value;
    var at = val.lastIndexOf('@');
    if (at < 0){ box.hidden = true; return; }
    var prefix = val.slice(0, at + 1);
    var after  = val.slice(at + 1).toLowerCase();
    var matches = DOMAINS.filter(function(d){ return d.indexOf(after) === 0; });
    if (!matches.length){ box.hidden = true; return; }
    box.innerHTML = '';
    matches.forEach(function(d){
      var li = document.createElement('li');
      li.textContent = prefix + d;
      li.addEventListener('mousedown', function(e){
        e.preventDefault();
        inp.value = prefix + d;
        box.hidden = true;
      });
      box.appendChild(li);
    });
    box.hidden = false;
  });

  document.addEventListener('click', function(e){
    if (!box.contains(e.target) && e.target !== inp) box.hidden = true;
  });
})();

/* ============================================
   APPLY SITE CONFIG: single source of truth
   Rewrites every wa.me link, the displayed number, the email address and the
   social links from window.SITE_CONFIG.
   ============================================ */
(function applyConfig(){
  var C = window.SITE_CONFIG || {};
  var num = (C.waNumber || '').replace(/[^0-9]/g,'');
  var isPlaceholder = !num || num === '919830000000';

  // Pretty format: +91 98300 00000
  var pretty = num.length === 12
    ? '+' + num.slice(0,2) + ' ' + num.slice(2,7) + ' ' + num.slice(7)
    : '+' + num;

  /* Which inbox is live. The Zoho address only goes live once workEmailLive is
     flipped, so visitors never see an inbox that bounces. */
  var EMAIL = (C.workEmailLive && C.workEmail) ? C.workEmail : (C.email || '');
  window.__netloomEmail = EMAIL;

  document.querySelectorAll('[data-email-display]').forEach(function(el){
    el.textContent = EMAIL;
  });
  document.querySelectorAll('a[href^="mailto:"]').forEach(function(a){
    var subject = a.getAttribute('data-email-subject');
    a.setAttribute('href','mailto:' + EMAIL +
      (subject ? '?subject=' + encodeURIComponent(subject) : ''));
  });

  /* WhatsApp: every link opens with the message already typed.
     data-wa-msg="<key>" picks a more specific opener from SITE_CONFIG.waMessages. */
  var MSGS = C.waMessages || {};
  function waText(a){
    var key  = a.getAttribute('data-wa-msg');
    var base = (key && MSGS[key]) || C.waMessage || '';
    // If they typed a business name into the hero preview, use it: the message
    // arrives already naming the shop, which is most of a qualified lead.
    var biz = '';
    try { biz = sessionStorage.getItem('netloom:biz') || ''; } catch(err){}
    if (biz) base += ' My business is called ' + biz + '.';
    return base;
  }
  function paintWa(){
    document.querySelectorAll('a[href*="wa.me"]').forEach(function(a){
      if (isPlaceholder){
        // Never ship a dead CTA: fall back to email rather than a wrong number.
        a.setAttribute('href','mailto:' + EMAIL + '?subject=' + encodeURIComponent('Website enquiry'));
        a.setAttribute('data-wa-fallback','email');
        return;
      }
      a.setAttribute('href','https://wa.me/' + num + '?text=' + encodeURIComponent(waText(a)));
    });
  }
  paintWa();
  // The name can be typed after this runs, so refresh the links when it changes.
  document.addEventListener('netloom:bizname', paintWa);

  /* Since 5 Dec 2026 a WhatsApp bot qualifies every chat, so a tap on any
     WhatsApp link is a lead, not a leak. Count it as one in Meta. Delegated, so
     links written later (the form's success message) are counted too. */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href*="wa.me"]');
    if (a && window.fbq) fbq('track', 'Contact');
  });

  if (!isPlaceholder){
    document.querySelectorAll('[data-wa-display]').forEach(function(el){
      el.textContent = pretty;
    });
  }

  // Social links: shown with their URL, or removed along with their <li>.
  var S = C.socials || {};
  document.querySelectorAll('[data-social]').forEach(function(a){
    var url = S[a.getAttribute('data-social')];
    if (url){
      a.setAttribute('href', url);
      a.setAttribute('target','_blank');
      a.setAttribute('rel','noopener');
    } else {
      var li = a.closest('li');
      if (li && li.children.length === 1) li.remove();
      else a.remove();
    }
  });
})();

/* ============================================
   FOOTER YEAR
   ============================================ */
(function(){ var y = document.getElementById('footYear'); if (y) y.textContent = new Date().getFullYear(); })();

/* ============================================
   WHATSAPP BUTTON
   One per screen and never in the first one: shown once the visitor has
   scrolled past the first screen, hidden on the contact view (the page is the
   contact options) and whenever the enquiry form is on screen, where it used
   to sit on top of the form's fields on phones.
   ============================================ */
(function waFloat(){
  var btn = document.getElementById('waFloat');
  if (!btn) return;
  var formOnScreen = false;
  function sync(){
    var onContact = window.__activeView === 'contact';
    var typing = form && form.contains(document.activeElement);
    btn.classList.toggle('visible',
      !onContact && !formOnScreen && !typing && window.scrollY > window.innerHeight * 0.8);
  }
  if (form && 'IntersectionObserver' in window){
    new IntersectionObserver(function(entries){ formOnScreen = entries[0].isIntersecting; sync(); }).observe(form);
    form.addEventListener('focusin', sync);
    form.addEventListener('focusout', function(){ setTimeout(sync, 0); });
  }
  window.addEventListener('scroll', sync, { passive:true });
  document.addEventListener('netloom:viewchange', sync);
  sync();
})();

/* ============================================
   HERO: TRY A TEMPLATE WITH YOUR SHOP'S NAME
   ============================================ */
(function bizPreview(){
  var tryForm = document.getElementById('bizPreviewForm');
  var input   = document.getElementById('bizNameInput');
  var urlEl   = document.getElementById('heroUrl');
  var hint    = document.getElementById('bizPreviewHint');
  if (!tryForm || !input) return;

  var DEFAULT_URL  = urlEl ? urlEl.textContent : '';
  var DEFAULT_HINT = hint ? hint.textContent : '';
  function toSlug(s){ return s.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0, 24) || 'yourshop'; }

  // Restore a name typed earlier in the session so the personalisation survives
  // a route change or a trip into one of the demo sites and back.
  var saved = '';
  try { saved = sessionStorage.getItem('netloom:biz') || ''; } catch(err){}
  if (saved) input.value = saved;

  // The phone in the hero shows the address the shop's own site could have.
  function paintUrl(){
    if (!urlEl) return;
    var name = input.value.trim();
    urlEl.textContent = name ? toSlug(name) + (REGION.tld || '.in') : DEFAULT_URL;
  }
  paintUrl();

  /* Carries the visitor's business name into the demo sites, which read ?biz=
     and swap their own brand name for it. */
  function personaliseDemoLinks(name){
    var q = name ? '?biz=' + encodeURIComponent(name) : '';
    document.querySelectorAll('a[data-demo]').forEach(function(a){
      a.setAttribute('href', a.getAttribute('data-demo') + q);
    });
  }
  if (saved) personaliseDemoLinks(saved);

  input.addEventListener('input', function(){
    paintUrl();
    if (hint){ hint.textContent = DEFAULT_HINT; hint.classList.remove('is-error'); }
  });

  tryForm.addEventListener('submit', function(e){
    e.preventDefault();
    var name = input.value.trim();
    if (!name){
      if (hint){
        hint.textContent = 'Type your business name first, then press Show me.';
        hint.classList.add('is-error');
      }
      input.focus();
      return;
    }
    try { sessionStorage.setItem('netloom:biz', name); } catch(err){}
    // Lets the WhatsApp links rebuild their opening message with the name in it.
    document.dispatchEvent(new CustomEvent('netloom:bizname', { detail:{ name:name } }));
    personaliseDemoLinks(name);
    if (hint){ hint.textContent = 'Opening a live template for ' + name + '…'; hint.classList.remove('is-error'); }
    if (window.__netloomOpenPreview) window.__netloomOpenPreview(name);
    else if (window.__netloomNavigate) window.__netloomNavigate('work');
  });
})();

/* ============================================
   LIVE PREVIEW MODAL
   Loads a real demo site in an iframe with ?biz= applied, so the visitor sees
   their own name on a working template without leaving the page.
   ============================================ */
(function bizModal(){
  var modal = document.getElementById('bizModal');
  if (!modal) return;

  var frame  = document.getElementById('bizModalFrame');
  var tabsEl = document.getElementById('bizModalTabs');
  var nameEl = document.getElementById('bizModalName');
  var loadEl = document.getElementById('bizModalLoading');
  var openEl = document.getElementById('bizModalOpen');
  var closeB = document.getElementById('bizModalClose');

  /* Root-absolute paths: this markup is also served from /about/, /work/ etc,
     where a relative path would resolve into the subdirectory. */
  var INDUSTRIES = [
    { key:'restaurant', label:'Restaurant & Café', path:'/restaurant/index.html',
      re:/restaurant|cafe|café|kitchen|biryani|thali|dhaba|food|sweet|mishti|bakery|bakes|chai|tiffin|cater|pizza|juice|resto/i },
    { key:'salon',      label:'Salon & Spa',       path:'/salon/index.html',
      re:/salon|spa|beauty|hair|makeup|make-up|parlour|parlor|nail|barber|groom|studio/i },
    { key:'healthcare', label:'Clinic',            path:'/healthcare/index.html',
      re:/clinic|hospital|dental|dentist|doctor|medical|diagnost|physio|health|pharma|ortho|neuro|child|nursing/i },
    { key:'boutique',   label:'Boutique',          path:'/boutique-lux/index.html',
      re:/boutique|fashion|saree|sari|cloth|apparel|textile|handloom|designer|tailor|garment|wear|couture/i },
    { key:'yoga',       label:'Yoga & Fitness',    path:'/yoga/index.html',
      re:/yoga|fitness|gym|wellness|pilates|meditat|ayurved|zumba|crossfit/i },
    { key:'jewellery',  label:'Jewellery',         path:'/jewellery-lux/index.html',
      re:/jewel|gold|diamond|silver|ornament|bangle|alanka|ratna|gems/i },
    { key:'ecommerce',  label:'Online Store',      path:'/commerce/index.html',
      re:/store|shop|mart|craft|emporium|trader|enterprise|online|bazaar|bazar/i },
    { key:'realestate', label:'Real Estate',       path:'/realestate-lux/index.html',
      re:/propert|realty|estate|builder|construct|housing|infra|develop|land/i }
  ];

  // /us/ and /uae/ open their own samples; the first one is the fallback.
  if (REGION.demos) INDUSTRIES = REGION.demos.map(function(d){
    return { key:d.key, label:d.label, path:d.path, re:new RegExp(d.re, 'i') };
  });

  // A name often says the industry outright; opening on the right one makes
  // the preview feel instant rather than like a menu to work through.
  function guess(name){
    for (var i = 0; i < INDUSTRIES.length; i++){
      if (INDUSTRIES[i].re.test(name)) return INDUSTRIES[i].key;
    }
    return REGION.demos ? INDUSTRIES[0].key : 'ecommerce';
  }

  var current = null, bizName = '', lastFocus = null;

  /* Light / dark. Only these four templates have both; the 3D flagships and
     the store are single-theme, so the control hides for them. The demo's
     own pre-paint script honours ?theme= in embed mode and demo.js carries it
     to the demo's other pages. */
  var THEMED  = /^(restaurant|salon|healthcare|yoga|barber)$/;
  var theme   = 'dark';
  var themeEl = document.getElementById('bizModalTheme');
  function themeQ(key, always){
    return THEMED.test(key) && (always || theme === 'light') ? '&theme=' + theme : '';
  }
  if (themeEl) themeEl.addEventListener('click', function(e){
    var b = e.target.closest('[data-modal-theme]');
    if (!b || b.getAttribute('data-modal-theme') === theme) return;
    theme = b.getAttribute('data-modal-theme');
    [].forEach.call(themeEl.querySelectorAll('[data-modal-theme]'), function(x){
      x.setAttribute('aria-pressed', String(x === b));
    });
    // Repaint the open page in place, so the visitor keeps their scroll
    // position, and retarget its links so page two keeps the choice.
    try {
      var doc = frame.contentDocument;
      doc.documentElement.setAttribute('data-theme', theme);
      [].forEach.call(doc.querySelectorAll('a[href*="theme="]'), function(a){
        a.setAttribute('href', a.getAttribute('href').replace(/theme=(light|dark)/, 'theme=' + theme));
      });
    } catch (err) {}
    openEl.href = openEl.href.replace(/&theme=(light|dark)/, '') + themeQ(current);
  });

  // The store leads the tabs, as it leads the homepage; matching order above is unchanged.
  INDUSTRIES.slice().sort(function(x, y){ return (y.key === 'ecommerce') - (x.key === 'ecommerce'); }).forEach(function(ind){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'bizmodal-tab';
    b.setAttribute('aria-pressed', 'false');
    b.textContent = ind.label;
    b.addEventListener('click', function(){ select(ind.key); });
    ind.btn = b;
    tabsEl.appendChild(b);
  });

  function select(key){
    var ind = null;
    INDUSTRIES.forEach(function(x){ if (x.key === key) ind = x; });
    if (!ind || current === key) return;
    current = key;
    INDUSTRIES.forEach(function(x){
      var on = x.key === key;
      x.btn.classList.toggle('is-current', on);
      x.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var q = '?biz=' + encodeURIComponent(bizName);
    loadEl.classList.add('show');
    frame.src   = ind.path + q + '&embed=1' + themeQ(key, true);   // embed=1 drops the demo's own preview bar
    openEl.href = ind.path + q + themeQ(key);
    if (themeEl) themeEl.hidden = !THEMED.test(key);
  }

  frame.addEventListener('load', function(){
    if (frame.src && frame.src.indexOf('about:blank') === -1) loadEl.classList.remove('show');
  });

  // Everything behind the dialog: inert while it is open, so Tab stays inside.
  var behind = ['main', 'nav', 'footer', 'waFloat'].map(function(id){
    return document.getElementById(id) || document.querySelector(id);
  }).filter(Boolean);

  function open(name){
    bizName = name;
    nameEl.textContent = name;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('bizmodal-open');
    behind.forEach(function(el){ el.setAttribute('inert', ''); });
    current = null;
    select(guess(name));
    closeB.focus();
    overlayOpened(shut);
  }

  function shut(){
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('bizmodal-open');
    behind.forEach(function(el){ el.removeAttribute('inert'); });
    frame.src = 'about:blank';     // stop the demo animating behind the page
    current = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function close(){ shut(); overlayClosed(); }

  modal.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('[data-bizmodal-close]');
    if (!t) return;
    // A link that routes takes over the dialog's history entry itself.
    if (t.hasAttribute('data-route')) shut(); else close();
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && !modal.hidden) close();
  });

  window.__netloomOpenPreview = open;
})();

/* ============================================
   HOW IT WORKS: THE PAYMENT TRACK
   Shows what changes hands at each step for the pack picked. The first half
   is rounded up to the rupee so the two halves add up to the exact price.
   ============================================ */
(function payTrack(){
  var sel = document.getElementById('paySel');
  if (!sel) return;
  var halves = document.querySelectorAll('.pay[data-half]');
  var sum = document.getElementById('paySum');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function inr(n){ return (REGION.cur || '\u20B9') + n.toLocaleString(REGION.cur ? 'en-US' : 'en-IN'); }
  sel.addEventListener('click', function(e){
    var b = e.target.closest('button[data-price]');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    [].forEach.call(sel.querySelectorAll('button'), function(x){
      x.setAttribute('aria-pressed', String(x === b));
    });
    var price = Number(b.getAttribute('data-price')), first = Math.ceil(price / 2);
    var amounts = [first, price - first];
    // Said in one line under the switch: on a phone the track itself is below the fold.
    if (sum) sum.textContent = b.getAttribute('data-name') + ', from ' + inr(price) + ': ' + inr(0) + ' until you see your homepage · ' +
      inr(amounts[0]) + ' to start the build · ' + inr(amounts[1]) + ' before go-live';
    [].forEach.call(halves, function(el, i){
      function paint(){ el.textContent = inr(amounts[i]); el.classList.remove('is-swapping'); }
      if (reduce) return paint();
      el.classList.add('is-swapping');
      setTimeout(paint, 160);
    });
  });
})();
