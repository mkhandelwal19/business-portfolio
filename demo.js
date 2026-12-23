/* demo.js — shared JS for all category demo sites
   v2 · 2026-05-21
   Adds: real filter behaviour, listing count + sort, jump-nav scroll-spy,
   open-now state, FAQ accordion, calendar/time-slot, EMI calc, mobile nav.
*/

(function () {
  'use strict';

  /* ── Track A capability gates ────────────────────────────────────────
     Read once, then used by the reveal hand-off, the scroll progress bar
     and the tilt. Every read is wrapped: demo.js also runs under jsdom in
     the test suite, where matchMedia and CSS.supports are stubs or absent,
     and a throw at this depth would silently kill every behaviour defined
     below it — the exact failure mode the test suite exists to catch. */
  var mq = function (q) {
    try { return !!(window.matchMedia && window.matchMedia(q).matches); }
    catch (e) { return false; }
  };
  var reducedMotion = mq('(prefers-reduced-motion: reduce)');
  var finePointer   = mq('(pointer: fine)');
  var scrollTimelines = false;
  try {
    scrollTimelines = !!(window.CSS && window.CSS.supports &&
                         window.CSS.supports('animation-timeline: view()'));
  } catch (e) {}
  /* When true, demo.css drives the reveals on a view() timeline and this
     file must not also drive them — see TRACK A at the end of demo.css. */
  var cssDrivesReveals = scrollTimelines && !reducedMotion;


  // ── Industry switcher (preview bar) ──
  const pbSwitch = document.getElementById('pbSwitch');
  const pbBtn    = document.getElementById('pbSwitchBtn');
  if (pbSwitch && pbBtn) {
    const setOpen = (open) => {
      pbSwitch.classList.toggle('open', open);
      pbBtn.setAttribute('aria-expanded', String(open));
    };
    pbBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!pbSwitch.classList.contains('open'));
    });
    document.addEventListener('click', (e) => {
      if (!pbSwitch.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
    // Keyboard: arrow through the industry list
    pbSwitch.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const items = [...pbSwitch.querySelectorAll('.pb-item')];
      if (!items.length) return;
      e.preventDefault();
      setOpen(true);
      const i = items.indexOf(document.activeElement);
      const nextI = e.key === 'ArrowDown'
        ? (i + 1) % items.length
        : (i <= 0 ? items.length - 1 : i - 1);
      items[nextI].focus();
    });
  }

  // ── Nav scroll state ──
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    // Not onScroll() here: reading scrollY mid-parse forces a full style and
    // layout pass that first paint then waits for (healthcare LCP 2.4s -> 1.7s
    // at 4x CPU). A frame callback reads it inside the first frame instead.
    requestAnimationFrame(onScroll);
  }

  // ── Mobile nav toggle ──
  const toggle = document.getElementById('navToggle');
  const links  = document.getElementById('navLinks');
  if (toggle && links) {
    const setIcon = (open) => {
      toggle.setAttribute('aria-expanded', open);
      toggle.querySelectorAll('span').forEach((s, i) => {
        if (open) {
          if (i === 0) s.style.transform = 'translateY(7px) rotate(45deg)';
          if (i === 1) s.style.opacity = '0';
          if (i === 2) s.style.transform = 'translateY(-7px) rotate(-45deg)';
        } else {
          s.style.transform = ''; s.style.opacity = '';
        }
      });
    };
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !links.classList.contains('open');
      links.classList.toggle('open', open);
      setIcon(open);
    });
    document.addEventListener('click', (e) => {
      if (!nav.contains(e.target) && links.classList.contains('open')) {
        links.classList.remove('open');
        setIcon(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && links.classList.contains('open')) {
        links.classList.remove('open');
        setIcon(false);
      }
    });
  }

  // ── Active nav link ──
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach((a) => {
    const href = a.getAttribute('href');
    if (href === page || (page === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });

  // ── Scroll reveal ──
  // Skipped entirely when demo.css owns this on a scroll timeline: the two
  // must never drive opacity on the same element at the same time.
  const reveals = cssDrivesReveals ? [] : document.querySelectorAll('.reveal');
  if (reveals.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  // ── FAQ accordion ──
  document.querySelectorAll('.faq-question').forEach((q) => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      item.closest('.faq-list, .wrap, section')
        ?.querySelectorAll('.faq-item').forEach((i) => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });

  // ── Booking calendar ──
  // Drawn from today's date, so a demo never shows a month that has gone.
  // data-closed lists the weekdays it is shut (0 = Sunday).
  document.querySelectorAll('.cal[data-closed]').forEach((cal) => {
    const grid = cal.querySelector('.cal-grid');
    const [prev, next] = cal.querySelectorAll('.cal-nav-btns button');
    const say = (d, o) => d.toLocaleDateString('en-GB', o);
    const now = new Date();
    const off = (d) => d <= now || cal.dataset.closed.includes(d.getDay());
    let pick = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    while (off(pick)) pick = new Date(pick.getFullYear(), pick.getMonth(), pick.getDate() + 1);
    let y = pick.getFullYear(), m = pick.getMonth();
    const draw = () => {
      cal.querySelector('.cal-title').textContent = say(new Date(y, m), { month: 'long', year: 'numeric' });
      prev.disabled = new Date(y, m) <= now;
      grid.querySelectorAll('.cal-date').forEach((x) => x.remove());
      for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
        const d = new Date(y, m, n), b = document.createElement('button'), on = +d === +pick;
        b.type = 'button';
        b.textContent = n;
        b.disabled = off(d);
        b.className = 'cal-date ' + (b.disabled ? 'off' : 'dot') + (on ? ' sel' : '');
        b.setAttribute('aria-label', say(d, { weekday: 'long', day: 'numeric', month: 'long' }));
        b.setAttribute('aria-pressed', on);
        if (n === 1) b.style.gridColumnStart = (d.getDay() + 6) % 7 + 1;
        b.addEventListener('click', () => { pick = d; draw(); grid.querySelector('.sel').focus(); });
        grid.append(b);
      }
      document.querySelectorAll('[data-cal-day]').forEach((el) => {
        el[el.tagName === 'INPUT' ? 'value' : 'textContent'] =
          say(pick, { weekday: 'short', day: 'numeric', month: 'short' });
      });
    };
    const turn = (by) => () => { const d = new Date(y, m + by); y = d.getFullYear(); m = d.getMonth(); draw(); };
    prev.addEventListener('click', turn(-1));
    next.addEventListener('click', turn(1));
    draw();
  });
  document.querySelectorAll('.time-slot:not(.full)').forEach((s) => {
    s.addEventListener('click', () => {
      s.closest('.time-slots').querySelectorAll('.time-slot').forEach((x) => x.classList.remove('sel'));
      s.classList.add('sel');
      const time = document.querySelector('[data-cal-time]');
      if (time) time.textContent = s.textContent.split(' · ')[0];
    });
  });

  // ── EMI calculator ──
  function updateCalc() {
    const loan   = document.getElementById('loanAmt');
    const rate   = document.getElementById('intRate');
    const tenure = document.getElementById('tenureYr');
    const result = document.getElementById('emiResult');
    if (!loan || !result) return;
    const p = parseFloat(loan.value) || 5000000;
    const r = (parseFloat(rate ? rate.value : 8.5)) / 12 / 100;
    const n = (parseFloat(tenure ? tenure.value : 20)) * 12;
    const emi = p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    result.textContent = '₹ ' + Math.round(emi).toLocaleString('en-IN');
    const loanVal = document.getElementById('loanVal');
    const rateVal = document.getElementById('rateVal');
    const tenureVal = document.getElementById('tenureVal');
    if (loanVal) loanVal.textContent = '₹ ' + p.toLocaleString('en-IN');
    if (rateVal) rateVal.textContent = (rate ? rate.value : 8.5) + '%';
    if (tenureVal) tenureVal.textContent = (tenure ? tenure.value : 20) + ' yrs';
  }
  ['loanAmt', 'intRate', 'tenureYr'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', updateCalc);
  });
  updateCalc();

  // ── Preview-bar body class ──
  if (document.querySelector('.preview-bar')) {
    document.body.classList.add('has-preview-bar');
  }

  /* ──────────────────────────────────────────────────────────────────
     NEW IN v2
     ────────────────────────────────────────────────────────────────── */

  // ── REAL filter behaviour (was a no-op before) ──
  // Works for both .filter-tab and .filter-btn. Reads data-filter attr or button text.
  // Filters siblings that carry data-cat (space-separated keywords).
  function setupFilterGroup(group) {
    const buttons = group.querySelectorAll('.filter-tab, .filter-btn');
    if (!buttons.length) return;

    // ARIA roles
    group.setAttribute('role', 'tablist');
    buttons.forEach((b, i) => {
      b.setAttribute('role', 'tab');
      b.setAttribute('tabindex', b.classList.contains('active') ? '0' : '-1');
      b.setAttribute('aria-selected', b.classList.contains('active') ? 'true' : 'false');
    });

    // Find the grid this filter group controls (next listing in DOM)
    const scope = group.closest('section') || document;
    const items = scope.querySelectorAll('[data-cat]');

    const apply = (filter) => {
      const f = String(filter || 'all').toLowerCase().trim();
      let shown = 0;
      items.forEach((card) => {
        const cats = (card.dataset.cat || '').toLowerCase();
        const match = f === 'all' || cats.split(/\s+/).includes(f);
        card.style.display = match ? '' : 'none';
        if (match) shown++;
      });
      // Update count chip if present
      const countEl = scope.querySelector('[data-count]');
      if (countEl) {
        const total = items.length;
        countEl.innerHTML = shown === total
          ? `<strong>${total}</strong> ${countEl.dataset.label || 'results'}`
          : `<strong>${shown}</strong> of ${total} ${countEl.dataset.label || 'results'}`;
      }
    };

    const select = (btn) => {
      buttons.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
      });
      const filter = btn.dataset.filter || btn.textContent;
      apply(filter);
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => select(btn));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const arr = [...buttons];
          const idx = arr.indexOf(btn);
          const next = e.key === 'ArrowRight'
            ? arr[(idx + 1) % arr.length]
            : arr[(idx - 1 + arr.length) % arr.length];
          next.focus();
          select(next);
        }
      });
    });

    // Initial apply (in case "all" isn't the active one)
    const active = group.querySelector('.active') || buttons[0];
    apply(active.dataset.filter || active.textContent);
  }
  document.querySelectorAll('.filter-tabs').forEach(setupFilterGroup);

  // ── Listing sort dropdown ──
  document.querySelectorAll('.listing-sort select').forEach((sel) => {
    sel.addEventListener('change', () => {
      const grid = document.querySelector(sel.dataset.target);
      if (!grid) return;
      const cards = [...grid.children];
      const key = sel.value;
      const priceOf = (c) => {
        const t = (c.querySelector('.product-price, .property-price')?.textContent || '').replace(/[^\d.]/g, '');
        return parseFloat(t) || 0;
      };
      const nameOf = (c) => (c.querySelector('.product-name, .property-name')?.textContent || '').toLowerCase();
      cards.sort((a, b) => {
        if (key === 'price-asc') return priceOf(a) - priceOf(b);
        if (key === 'price-desc') return priceOf(b) - priceOf(a);
        if (key === 'name') return nameOf(a).localeCompare(nameOf(b));
        return 0; // default / featured = original order
      });
      cards.forEach((c) => grid.appendChild(c));
    });
  });

  // ── Jump-nav scroll spy ──
  const jumpLinks = document.querySelectorAll('.jump-link[href^="#"]');
  if (jumpLinks.length) {
    const targets = [...jumpLinks]
      .map((a) => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
      .filter((t) => t.el);

    const spy = () => {
      const navOffset = (document.querySelector('.nav')?.offsetHeight || 0)
                      + (document.querySelector('.jump-nav')?.offsetHeight || 0)
                      + 40;
      let activeIdx = 0;
      targets.forEach((t, i) => {
        if (t.el.getBoundingClientRect().top - navOffset <= 0) activeIdx = i;
      });
      targets.forEach((t, i) => t.link.classList.toggle('active', i === activeIdx));
    };
    window.addEventListener('scroll', spy, { passive: true });
    requestAnimationFrame(spy);   // same reason as the nav state above

    // Smooth scroll with nav offset
    jumpLinks.forEach((a) => {
      a.addEventListener('click', (e) => {
        const target = document.querySelector(a.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        const offset = (document.querySelector('.nav')?.offsetHeight || 0)
                     + (document.querySelector('.jump-nav')?.offsetHeight || 0)
                     + 8;
        const y = target.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      });
    });
  }

  // ── Open-now state for .local-bar[data-hours] ──
  // data-hours format: "Mon-Sat 10:00-20:00" or "Mon-Sun 09:00-13:00,17:00-20:00"
  document.querySelectorAll('.local-bar[data-hours]').forEach((bar) => {
    const dot = bar.querySelector('.live-dot');
    const label = bar.querySelector('[data-open-label]');
    if (!dot || !label) return;

    const spec = bar.dataset.hours;
    const now = new Date();
    const dayShort = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][now.getDay()];
    const minutes = now.getHours() * 60 + now.getMinutes();

    const dayOrder = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const inDayRange = (range) => {
      const [a, b] = range.split('-');
      if (!b) return range === dayShort;
      const ai = dayOrder.indexOf(a);
      const bi = dayOrder.indexOf(b);
      const ci = dayOrder.indexOf(dayShort);
      if (ai === -1 || bi === -1) return false;
      return ai <= bi ? (ci >= ai && ci <= bi) : (ci >= ai || ci <= bi);
    };

    let open = false;
    let closesAt = '';
    spec.split(';').forEach((slot) => {
      const [dayRange, timeRanges] = slot.trim().split(' ');
      if (!timeRanges) return;
      if (!inDayRange(dayRange)) return;
      timeRanges.split(',').forEach((tr) => {
        const [start, end] = tr.split('-').map((t) => {
          const [h, m] = t.split(':').map(Number);
          return h * 60 + (m || 0);
        });
        if (minutes >= start && minutes < end) {
          open = true;
          const h = Math.floor(end / 60), m = end % 60;
          const ampm = h >= 12 ? 'PM' : 'AM';
          const h12 = ((h + 11) % 12) + 1;
          closesAt = `${h12}${m ? ':' + String(m).padStart(2, '0') : ''} ${ampm}`;
        }
      });
    });

    dot.classList.toggle('closed', !open);
    label.textContent = open
      ? `Open now · closes ${closesAt}`
      : 'Closed now · see hours';
  });

  // ── WhatsApp prefill from data-wa attributes ──
  document.querySelectorAll('[data-wa-prefill]').forEach((a) => {
    const msg = a.dataset.waPrefill;
    if (!msg) return;
    try {
      const u = new URL(a.href);
      if (!u.searchParams.has('text')) u.searchParams.set('text', msg);
      a.href = u.toString();
    } catch {}
  });

  // ── Skip-to-main link (a11y) ──
  const main = document.querySelector('main, .section, section');
  if (main) {
    if (!main.id) main.id = 'main-content';
    const skip = document.createElement('a');
    skip.href = '#' + main.id;
    skip.className = 'skip-link';
    skip.textContent = 'Skip to main content';
    document.body.insertBefore(skip, document.body.firstChild);
  }

  // ── Mobile sticky CTA bar (reads data-mobile-cta on body) ──
  const ctaText = document.body.dataset.mobileCta;
  const ctaHref = document.body.dataset.mobileCtatarget || '#';
  const ctaIcon = document.body.dataset.mobileCtagicon || 'fa-regular fa-calendar';
  if (ctaText) {
    const bar = document.createElement('div');
    bar.className = 'mobile-cta-bar';
    bar.innerHTML = `<a href="${ctaHref}" class="mobile-cta-btn"><i class="${ctaIcon}"></i> ${ctaText}</a>`;
    document.body.appendChild(bar);
  }

  /* ── Personalised preview (?biz=) ─────────────────────────────────────────
     The hero on netloom.in asks for a business name and then sends the visitor
     here with ?biz=<name>. Wearing their own name for thirty seconds sells the
     template far harder than "Mallika Jewels" does, so swap the wordmark and
     carry the parameter across the demo's own pages.
     Everything here is presentation only — the name is never stored or sent. */
  (function netloomBizPreview(){
    var biz = '', embed = false;
    try {
      var qs = new URLSearchParams(location.search);
      biz   = (qs.get('biz') || '').trim().slice(0, 40);
      embed = qs.get('embed') === '1';
    } catch (e) { return; }

    // Embedded in the homepage preview modal: drop this page's own preview bar
    // and collapse the space it reserved, so the visitor sees only the site.
    if (embed) {
      document.documentElement.classList.add('is-embedded');
      document.documentElement.style.setProperty('--preview-h', '0px');
      var pb = document.querySelector('.preview-bar');
      if (pb) pb.remove();
    }

    if (!biz) return;

    // The name lands in the DOM as text only — never innerHTML — so a crafted
    // ?biz= cannot inject markup into the page.
    var logo = document.querySelector('.nav-logo');
    if (logo) {
      var em = logo.querySelector('em');
      logo.textContent = biz;
      if (em) logo.appendChild(em);
      fitName(logo);
    }
    function fitName(el){
      // A prospect's name can run to 40 characters: shrink it until it sits on
      // one line, never below 60% of the template's size (past that it wraps).
      el.style.transition = 'none';   // under reduced motion a 0.01 ms transition hides each new size from the loop
      var fit = function(){
        el.style.fontSize = '';
        var fs = parseFloat(getComputedStyle(el).fontSize), min = fs * .6, r = document.createRange();
        if (!r.getBoundingClientRect) return; // the name still swaps, just unshrunk
        r.selectNodeContents(el);
        while (fs > min && r.getBoundingClientRect().height > fs * 1.9){ fs *= .93; el.style.fontSize = fs + 'px'; }
      };
      fit();
      if (document.fonts) document.fonts.ready.then(fit);
      var w = innerWidth;
      addEventListener('resize', function(){ if (innerWidth !== w) { w = innerWidth; fit(); } });
    }

    document.title = biz + ' — website preview by Netloom';

    // Tell them plainly that this is their name on someone else's demo.
    var bar = document.querySelector('.preview-bar .pb-tagline');
    if (bar && bar.parentNode) {
      var pill = document.createElement('span');
      pill.className = 'pb-biz';
      pill.textContent = 'Previewing as ' + biz;
      bar.parentNode.insertBefore(pill, bar.nextSibling);
    }

    // Keep the name while they click around inside the demo. Inside the
    // homepage preview, also stay embedded and keep the theme the homepage
    // chose (it changes these links when the visitor flips light/dark).
    // Standalone demos leave ?theme= off, so the visitor's own toggle wins.
    var q = 'biz=' + encodeURIComponent(biz);
    if (embed) {
      q += '&embed=1';
      var t = qs.get('theme');
      if (t === 'light' || t === 'dark') q += '&theme=' + t;
    }
    document.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || /^(https?:|mailto:|tel:|#)/i.test(href)) return;
      if (href.indexOf('biz=') > -1) return;
      a.setAttribute('href', href + (href.indexOf('?') > -1 ? '&' : '?') + q);
    });
  })();

  /* ── TRACK A · scroll progress ────────────────────────────────────────
     The bar is driven entirely by `animation-timeline: scroll(root)` in
     demo.css. All this does is supply the element, which is why no page
     markup had to change and why there is no scroll listener here. */
  if (cssDrivesReveals) {
    var prog = document.createElement('div');
    prog.className = 'ntl-progress';
    prog.setAttribute('aria-hidden', 'true');
    document.body.appendChild(prog);
  }

  /* ── TRACK A · cursor-reactive tilt ───────────────────────────────────
     Reads as 3D and costs no library. Gated on a fine pointer with motion
     allowed, so touch devices and reduced-motion users keep exactly the
     hover behaviour they had before.

     One delegated listener, not four per card — a listing page carries
     forty of these — and the rect is read inside rAF so a pointermove
     storm cannot force more than one layout per frame. */
  if (finePointer && !reducedMotion) {
    var TILT_SEL = '.card,.feature,.blog-card,.product-card,' +
                   '.property-card,.team-card,.pricing-card,.testimonial';
    document.documentElement.classList.add('tilt');

    var tiltEl = null, tiltX = 0, tiltY = 0, tiltRaf = 0;

    var clearTilt = function () {
      if (!tiltEl) return;
      // Dropping the class restores the long ease, so it settles back flat.
      tiltEl.classList.remove('ntl-tilting');
      ['--rx', '--ry', '--mx', '--my'].forEach(function (p) {
        tiltEl.style.removeProperty(p);
      });
      tiltEl = null;
    };

    var applyTilt = function () {
      tiltRaf = 0;
      if (!tiltEl || !tiltEl.isConnected) return;
      var r = tiltEl.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = (tiltX - r.left) / r.width;
      var py = (tiltY - r.top) / r.height;
      var st = tiltEl.style;
      st.setProperty('--ry', ((px - 0.5) * 7).toFixed(2) + 'deg');
      st.setProperty('--rx', ((0.5 - py) * 5).toFixed(2) + 'deg');
      st.setProperty('--mx', (px * 100).toFixed(1) + '%');
      st.setProperty('--my', (py * 100).toFixed(1) + '%');
    };

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var el = (e.target && e.target.closest) ? e.target.closest(TILT_SEL) : null;
      if (el !== tiltEl) {
        clearTilt();
        tiltEl = el;
        if (el) el.classList.add('ntl-tilting');
      }
      if (!tiltEl) return;
      tiltX = e.clientX; tiltY = e.clientY;
      if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
    }, { passive: true });

    document.addEventListener('pointerleave', clearTilt);
    window.addEventListener('blur', clearTilt);
  }

  /* ── Light / dark ────────────────────────────────────────────────────────
     Two palettes live in demo.css; this picks one. Dark is the default and
     stays the default on purpose -- it is the register the site is selling,
     and following prefers-color-scheme would open the demo in light for
     anyone whose laptop is set that way, who would then never see it.

     The attribute itself is set by a small pre-paint script in every page's
     <head>, not here: demo.js runs after first paint, so doing it here would
     flash dark before turning light on every single navigation. This module
     owns the control, the persistence and the ?theme= link.

     Every storage call is wrapped. localStorage throws outright in some
     privacy modes, and an unguarded throw at this depth would silently kill
     the cookie banner below it -- the failure mode this file is full of
     warnings about. */
  (function netloomTheme(){
    var root  = document.documentElement;
    var KEY   = 'ntl-demo-theme';
    var VALID = { light:1, dark:1 };

    function get(){ try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function put(v){ try { localStorage.setItem(KEY, v); } catch (e) {} }
    function current(){ return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

    var embedded = root.classList.contains('is-embedded');
    var param    = null;
    try { param = new URLSearchParams(location.search).get('theme'); } catch (e) {}

    /* A shared ?theme=light link has to survive the visitor clicking through
       to page two, or the demo appears to break on the first click. Remember
       it -- unless this is the homepage preview iframe, whose choice is the
       homepage's to make and must not leak into the standalone demos. */
    if (param && VALID[param] && !embedded) put(param);

    function apply(next){
      if (!VALID[next]) return;
      /* Repaint every surface in one frame. Letting each element ease to its
         new value independently reads as a smear, so demo.css kills
         transitions while .ntl-theming is on. */
      root.classList.add('ntl-theming');
      root.setAttribute('data-theme', next);
      put(next);
      reflect();
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){ root.classList.remove('ntl-theming'); });
      });
    }

    /* The phone's address bar takes the page colour (demo.css --bg). */
    var tc = document.querySelector('meta[name="theme-color"]');
    function syncBar(){ if (tc) tc.setAttribute('content', current() === 'light' ? '#FBF8F3' : '#0A0F1E'); }

    var btns = [];
    function reflect(){
      var now = current();
      syncBar();
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-set-theme') === now));
      }
    }

    /* The pre-paint script may have left the attribute off entirely (no stored
       choice, no param). Normalise it so the control has something to read and
       so a stylesheet can rely on the attribute always being present. */
    if (!VALID[root.getAttribute('data-theme')]) root.setAttribute('data-theme', 'dark');
    syncBar();

    var bar = document.querySelector('.preview-bar');
    if (!bar || embedded) return;

    var wrap = document.createElement('div');
    wrap.className = 'pb-theme';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Theme');
    wrap.innerHTML =
      '<span class="pb-theme-lbl">Theme</span>' +
      '<button type="button" class="pb-theme-btn" data-set-theme="dark" aria-pressed="true"' +
      ' title="Dark" aria-label="Dark theme"><i class="fa-solid fa-moon" aria-hidden="true"></i></button>' +
      '<button type="button" class="pb-theme-btn" data-set-theme="light" aria-pressed="false"' +
      ' title="Light" aria-label="Light theme"><i class="fa-solid fa-sun" aria-hidden="true"></i></button>';

    /* Sits to the left of the industry switcher, which is the right-hand end
       of the bar on every page. Falls back to appending, so a page whose
       preview bar is laid out differently still gets the control. */
    var before = bar.querySelector('#pbSwitch') || bar.querySelector('.pb-cta');
    if (before) bar.insertBefore(wrap, before); else bar.appendChild(wrap);

    btns = [].slice.call(wrap.querySelectorAll('.pb-theme-btn'));
    btns.forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-set-theme')); });
    });
    reflect();

    /* Two tabs of the same demo should not disagree about the theme. */
    window.addEventListener('storage', function (e) {
      if (e.key === KEY && VALID[e.newValue] && e.newValue !== current()) {
        root.classList.add('ntl-theming');
        root.setAttribute('data-theme', e.newValue);
        reflect();
        requestAnimationFrame(function(){
          requestAnimationFrame(function(){ root.classList.remove('ntl-theming'); });
        });
      }
    });

    /* Lets the test suite and a screenshot harness drive it without a click. */
    window.__netloomSetTheme = apply;
  })();

  /* ── No cookie banner ──
     There was one here, on all 36 demo pages, and it was wrong three ways.

     These pages set no cookies. The only thing stored is the light/dark
     choice in localStorage, which is a functional preference the visitor
     asked for by clicking the control — neither the DPDP Act 2023 nor the
     ePrivacy consent rules require a banner for that.

     Its wording ("by continuing you agree") is the pattern regulators single
     out, because continuing to read is not consent. And its privacy link
     pointed at /privacy.html, which from /restaurant/ or /salon/ is a 404 on
     every one of these pages.

     SEO_SETUP.md turned down GA4 specifically so that no banner would be
     needed. A demo that opens with a consent dialog it does not need is the
     first impression of a studio selling restraint. If a real client site
     ever loads analytics or ad pixels, that site gets a real banner with real
     choices, built then. */

  /* ── Demo phone numbers never dial anyone ─────────────────────────────
     The templates show sample numbers, and India has no reserved fictional
     range, so a tap on Call or WhatsApp could reach a stranger. Every such
     tap opens this sheet instead: it says what the button does on a real
     site and offers Netloom's own WhatsApp, which turns the tap into an
     enquiry. Netloom's number is let through untouched. */
  (function demoNumbers(){
    var NETLOOM = '919999011395';
    var NAMES = { restaurant:'Restaurant & Café', healthcare:'Clinic & Healthcare', salon:'Salon & Spa', yoga:'Yoga & Fitness' };
    var abroad = /^\/(us|uae)\/([a-z]+)\//.exec(location.pathname);   // the regional samples
    var dlg = null;
    function number(href){
      var m = /^tel:\+?(\d+)/i.exec(href) || /^https?:\/\/(?:wa\.me\/|api\.whatsapp\.com\/send\/?\?phone=)(\d+)/i.exec(href);
      return m ? m[1] : null;
    }
    function sheet(kind){
      if (!dlg){
        dlg = document.createElement('dialog');
        dlg.className = 'ntl-demo-sheet';
        dlg.setAttribute('aria-labelledby', 'ntlSheetT');
        dlg.innerHTML =
          '<p class="ntl-sheet-k">This is a demo</p>' +
          '<h2 id="ntlSheetT"></h2>' +
          '<p class="ntl-sheet-p"></p>' +
          '<a class="ntl-sheet-go" target="_blank" rel="noopener">Ask Netloom about this site</a>' +
          '<button type="button" class="ntl-sheet-x">Keep looking</button>';
        document.body.appendChild(dlg);
        dlg.querySelector('.ntl-sheet-x').addEventListener('click', function(){ dlg.close(); });
        dlg.addEventListener('click', function(e){ if (e.target === dlg) dlg.close(); });
      }
      var biz = '';
      try { biz = (new URLSearchParams(location.search).get('biz') || '').trim().slice(0, 40); } catch (e) {}
      var tpl = NAMES[location.pathname.split('/')[1]] || 'website';
      dlg.querySelector('h2').textContent = {
        tel: 'On your site, this button calls your number.',
        form: 'On your site, this form lands in your inbox.'
      }[kind] || 'On your site, this button opens WhatsApp to your number.';
      dlg.querySelector('.ntl-sheet-p').textContent = kind === 'form'
        ? 'This is a sample business, so nothing was sent.'
        : 'The number on this template is a sample, so the button is switched off here.';
      dlg.querySelector('.ntl-sheet-go').href = 'https://wa.me/' + NETLOOM + '?text=' + encodeURIComponent(
        'Hi Netloom team, I am looking at the ' + tpl + ' template' + (biz ? ' for ' + biz : '') + '.');
      if (abroad) dlg.querySelector('.ntl-sheet-go').href = '/' + abroad[1] + '/?from=' + abroad[2] + (biz ? '&biz=' + encodeURIComponent(biz) : '');
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    }
    /* Take the sample number out of the link itself, so a long-press "open in
       new tab", a middle click or "copy link" cannot reach it either: the
       click handler below is then the only way through. */
    function arm(a){
      var n = number(a.getAttribute('href'));
      if (!n || n === NETLOOM) return null;
      a.setAttribute('data-sample', /^tel:/i.test(a.getAttribute('href')) ? 'tel' : 'wa');
      a.setAttribute('href', '#sample-number');
      return a;
    }
    document.querySelectorAll('a[href]').forEach(arm);
    document.addEventListener('click', function(e){
      if (e.target.closest && e.target.closest('[data-demo-send]')) return sheet('form');
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !(a.hasAttribute('data-sample') || arm(a))) return;
      e.preventDefault();
      sheet(a.getAttribute('data-sample'));
    }, true);
  })();

})();
