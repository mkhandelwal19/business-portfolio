#!/usr/bin/env node
/* build-regions.js: /us/ and /uae/, and the sample sites under them, from
   regions.data.js.

   The landing pages reuse the home page's own head scripts, icons, preview
   dialog and stylesheet (cut out of index.html here, so there is one copy to
   edit), and site.js runs on them unchanged, reading SITE_CONFIG.region.

   Each sample is four pages: home, one main page, about, contact. That is what
   Starter buys, so the sample is the product at its real size. They use the
   demo templates' demo.css and demo.js, are noindex, and are marked "Demo".

   Run:  node build-regions.js   (part of npm run build, after build-routes) */
'use strict';
const fs = require('fs');
const path = require('path');
const { FAVICON } = require('./brand');
const { withCsp } = require('./csp');
const { REGIONS } = require('./regions.data');

const ROOT = __dirname;
const ORIGIN = 'https://netloom.in';
const HOME = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (from, to) => {
  const a = HOME.indexOf(from), b = HOME.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('build-regions: index.html no longer has ' + JSON.stringify(a < 0 ? from : to));
  return HOME.slice(a, b);
};
const HEAD_SCRIPTS = cut('<script>\n/* ?biz=', '\n<script type="application/ld+json">');
const ICONS = cut('<svg width="0" height="0"', '\n<a href="#main" class="skip-link">');
const MODAL = cut('<!-- ==================== LIVE PREVIEW MODAL', '<!-- WhatsApp: one button')
  .replace('href="/contact/" data-route="contact" data-bizmodal-close', 'href="#start"');
if (!MODAL.includes('href="#start"')) throw new Error('build-regions: the preview dialog\'s button changed');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const ico = id => `<svg class="ico" aria-hidden="true"><use href="#${id}"/></svg>`;
const ldjson = o => '<script type="application/ld+json">\n' + JSON.stringify(o, null, 2) + '\n</script>';
const WA = 'https://wa.me/919999011395';

/* ── landing page ──────────────────────────────────────────────────────── */
function landing (R) {
  const url = `${ORIGIN}/${R.slug}/`;
  const m = n => R.cur + n.toLocaleString('en-US');
  const half = Math.ceil(R.starter / 2);
  const zero = R.cur + '0';
  const wa = (cls, label) => `<a href="${WA}" target="_blank" rel="noopener" data-wa-msg="quick" class="${cls}">${ico('i-wa')} ${label}</a>`;
  const mail = (cls, label) => `<a href="mailto:hello@netloom.in" data-email-subject="Website enquiry" class="${cls}">${ico('i-mail')} ${label}</a>`;
  const reach = R.whatsapp ? wa : mail;
  const pack = (key, name, pages, days, list, note, rec) => `      <div class="tier${rec ? ' is-rec' : ''}">
        ${rec ? '<span class="tier-badge">Recommended</span>\n        ' : ''}<div class="tier-name">${name} <span class="tier-pages">&middot; ${pages}</span></div>
        <span class="tier-amt num"><span class="tier-from">from</span> ${m(R[key])}</span>
        <div class="tier-terms">Live in ${days}</div>
        <ul>
${list.map(l => `          <li>${l}</li>`).join('\n')}
        </ul>
        <p class="tier-run">${note}</p>
        <div class="tier-actions"><a href="#start" data-pkg="${key}" class="btn ${rec ? 'btn-primary' : 'btn-ghost'}">Choose ${name}</a></div>
      </div>`;
  const faqs = [
    ...R.faqs,
    ['What do the domain and hosting cost?', `${R.facts.domain} Both are bought in your name, on your card. We set them up and walk you through renewals.`],
    ['Do I own the website?', 'Yes. The domain and hosting are in your name from day one, and the site files are handed over when the final payment clears. If we part ways, your site keeps running.'],
    ['Can you build an online store?', `Ask us on the call. Our store takes payments through an Indian gateway today, so a store for ${R.where} has to be built around a payment provider you can use, and we quote that in writing before you pay anything.`],
    ['What if I do not like it?', 'If the homepage is wrong, you walk away owing nothing. If you go ahead and the design is still not right after two full rounds of changes, we refund everything you have paid. That is in the agreement before work starts.']
  ];

  const config = {
    waNumber: '919999011395',
    waMessage: `Hi Netloom, I found netloom.in/${R.slug} and I would like a website for my business.`,
    waMessages: { quick: `Hi Netloom, I saw netloom.in/${R.slug} and I want a website for my business.` },
    email: 'hello@netloom.in', workEmail: 'hello@netloom.in', workEmailLive: true, socials: {},
    region: {
      cur: R.cur.replace(' ', '\u00a0'), tld: R.tld, next: R.next, phoneErr: R.phoneErr,
      gate: `Our smallest package is ${m(R.starter)}, so below ${R.lowAt} we would not be the right fit, and we would rather say so now.`,
      demos: R.samples.map(s => ({ key: s.key, label: s.label, path: `/${R.slug}/${s.key}/index.html`, re: s.match }))
    }
  };

  return `<!DOCTYPE html>
<!-- Generated by build-regions.js from regions.data.js. Do not edit by hand. -->
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Content-Security-Policy" content="">
<title>${esc(R.title)}</title>
<meta name="description" content="${esc(R.desc)}" />
<link rel="canonical" href="${url}" />
${ALTERNATES}
<meta name="robots" content="index, follow" />
<meta name="theme-color" content="#F5F1EA" />
<meta property="og:type" content="website" />
<meta property="og:locale" content="${R.locale}" />
<meta property="og:site_name" content="Netloom" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(R.title)}" />
<meta property="og:description" content="${esc(R.desc)}" />
<meta property="og:image" content="${ORIGIN}/og-${R.slug}.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="Netloom: see your website before you pay" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" type="image/svg+xml" href="${FAVICON}" />
<link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/tokens.css">
<link rel="stylesheet" href="/assets/site.css">
<link rel="preload" href="/assets/site.js" as="script">
${HEAD_SCRIPTS}
${ldjson({
    '@context': 'https://schema.org', '@type': 'Service', name: `Websites for small businesses in ${R.where}`,
    serviceType: 'Website design and development', url, areaServed: { '@type': 'Country', name: R.country },
    provider: { '@type': 'ProfessionalService', name: 'Netloom', url: ORIGIN + '/', email: 'hello@netloom.in', telephone: '+91-99990-11395', address: { '@type': 'PostalAddress', addressCountry: 'IN' } },
    offers: [['Starter website', R.starter], ['Business website', R.business], ['Premium website', R.premium], ['Custom build', R.custom]]
      .map(([name, n]) => ({ '@type': 'Offer', name, priceSpecification: { '@type': 'PriceSpecification', minPrice: String(n), priceCurrency: R.currency } }))
  })}
${ldjson({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
<script>
window.SITE_CONFIG = ${JSON.stringify(config, null, 2)};
</script>
</head>
<body>
${ICONS}
<a href="#main" class="skip-link">Skip to main content</a>

<nav class="nav" id="nav" aria-label="Main">
  <a href="/${R.slug}/" class="logo" aria-label="Netloom, ${R.where}">
    <svg class="logo-lockup" viewBox="0 0 619 89" width="195" height="28" aria-hidden="true" focusable="false"><use href="#i-lockup"/></svg>
  </a>
  <ul class="nav-links" id="site-menu">
    <li><a href="#samples">Samples</a></li>
    <li><a href="#how">How it works</a></li>
    <li><a href="#prices">Prices</a></li>
    <li><a href="#faq">Questions</a></li>
    <li class="nav-cta"><a href="#start" class="btn btn-primary">Start with my homepage</a></li>
  </ul>
  ${R.whatsapp
    ? `<a class="nav-wa" href="${WA}" target="_blank" rel="noopener" data-wa-msg="quick" aria-label="WhatsApp us">${ico('i-wa')}</a>`
    : `<a class="nav-wa" style="color:var(--ink)" href="mailto:hello@netloom.in" data-email-subject="Website enquiry" aria-label="Email us">${ico('i-mail')}</a>`}
  <button class="hamburger" aria-label="Menu" aria-controls="site-menu" aria-expanded="false"><span></span></button>
</nav>

<main id="main">
<section class="hero" id="top">
  <div class="container hero-grid">
    <div class="hero-copy">
      <h1>See your new website before you pay ${R.zero}.</h1>
      <p class="hero-sub">
        Netloom builds websites for restaurants, salons and local businesses in ${R.where}. We make
        your homepage first, with your name, your photos and your prices. Like it,
        and we finish the site. Don&rsquo;t, and you owe nothing.
      </p>
      <ul class="facts">
        <li><span class="num">${zero}</span>until you see your homepage</li>
        <li><span class="num">${m(R.starter)}</span>Starter builds start at</li>
        <li><span class="num">5&#8288;&ndash;&#8288;7 days</span>to go live</li>
      </ul>
      <div class="hero-cta">
        <a href="#start" class="btn btn-primary">Start with my homepage <span aria-hidden="true">&rarr;</span></a>
        ${reach('hero-wa', R.whatsapp ? 'or WhatsApp us' : 'or email us')}
      </div>
      <form class="try" id="bizPreviewForm" autocomplete="off">
        <label for="bizNameInput">Or put your name on a sample site</label>
        <div class="try-row">
          <input type="text" id="bizNameInput" maxlength="40" placeholder="${esc(R.persona)}" autocomplete="off" />
          <button type="submit" id="bizPreviewBtn">Show me</button>
        </div>
        <p class="try-hint" id="bizPreviewHint">Opens a live sample with your name on it.</p>
      </form>
      <p class="byline">Built by a studio in India, priced in ${R.code === 'us' ? 'US dollars' : 'dirhams'}. Founded by <strong>Mayank Khandelwal</strong>: the people who reply to you are the people who build your site.</p>
    </div>
    <div class="hero-visual">
      <a class="phone" href="/${R.slug}/${R.samples[0].key}/index.html" data-demo="/${R.slug}/${R.samples[0].key}/index.html" aria-label="Open the sample ${R.samples[0].label.toLowerCase()} site: ${esc(R.samples[0].name)}">
        <div class="phone-bar"><span class="phone-url" id="heroUrl">yourbusiness${R.tld}</span></div>
        <div class="phone-screen"><img src="/assets/work/${R.slug}-${R.samples[0].key}-m.webp" width="600" height="1108" alt="" decoding="async"></div>
      </a>
      <p class="phone-cap">A sample restaurant site at Starter size: four pages, from ${m(R.starter)}.</p>
    </div>
  </div>
</section>

<section class="demos" id="samples">
  <div class="container">
    <div class="sec-head">
      <h2>Three sample sites. Open one on your phone.</h2>
      <p>Each is a working four-page site for an invented business, at the size our Starter pack buys. Tap through the menu, the prices and the contact page. Yours is built to the same standard, with your own photos.</p>
    </div>
    <div class="demo-grid is-three">
${R.samples.map(s => `      <a href="/${R.slug}/${s.key}/index.html" data-demo="/${R.slug}/${s.key}/index.html" class="demo">
        <img src="/assets/work/${R.slug}-${s.key}-p.webp" width="480" height="600" alt="" loading="lazy" decoding="async">
        <div class="demo-body"><h3>${esc(s.label)}</h3><p>${esc(s.card)}</p><span class="demo-open">Open it &rarr;</span></div>
      </a>`).join('\n')}
    </div>
    <div class="demos-foot">
      <span>Bigger builds, made for the Indian market and priced in rupees, are on our main site: a full store, a clinic and three 3D showcases.</span>
      <a href="/work/" class="btn btn-ghost">See those too <span aria-hidden="true">&rarr;</span></a>
    </div>
  </div>
</section>

<section id="how">
  <div class="container">
    <div class="sec-head">
      <h2>Four steps. You pay at two of them.</h2>
      <p>Every step ends with something you can open, check or keep. Pick a pack to see what you pay at its starting price, and when.</p>
    </div>
    <div class="paysel" id="paySel" role="group" aria-label="Show the payments for">
${[['Starter', R.starter], ['Business', R.business], ['Premium', R.premium]].map(([n, p], i) => `      <button type="button" data-price="${p}" data-name="${n}" aria-pressed="${!i}">${n} <span class="num">${m(p)}</span></button>`).join('\n')}
    </div>
    <p class="paysum" id="paySum" aria-live="polite">Starter, from ${m(R.starter)}: ${zero} until you see your homepage &middot; ${m(half)} to start the build &middot; ${m(R.starter - half)} before go-live</p>
    <ol class="steps paytrack">
      <li class="step">
        <span class="pay num">${zero}</span>
        <h3><span class="step-n">1</span> A 30-minute call</h3>
        <p>We learn what you sell, who buys it and what the site has to do. ${R.facts.call}</p>
        <dl><dt>You get</dt><dd>A written scope and a fixed price.</dd></dl>
      </li>
      <li class="step">
        <span class="pay num">${zero}</span>
        <h3><span class="step-n">2</span> Your homepage, first</h3>
        <p>Built with your name, your photos and your prices, at a private link you can open on your phone. If it is wrong, you walk away.</p>
        <dl><dt>You get</dt><dd>A working homepage.</dd></dl>
      </li>
      <li class="step">
        <span class="pay num" data-half="1">${m(half)}</span>
        <h3><span class="step-n">3</span> The rest of the site</h3>
        <p>Every page in your pack, with two rounds of changes agreed in writing. Half the price starts this step.</p>
        <dl><dt>You get</dt><dd>The full site at the same link.</dd></dl>
      </li>
      <li class="step">
        <span class="pay num" data-half="2">${m(R.starter - half)}</span>
        <h3><span class="step-n">4</span> Launch</h3>
        <p>Your domain goes live and we walk you through everything. The other half is due before go-live.</p>
        <dl><dt>You get</dt><dd>Domain, hosting and logins, all in your name.</dd></dl>
      </li>
    </ol>
  </div>
</section>

<section id="prices">
  <div class="container">
    <div class="sec-head">
      <h2>Starting prices, in public.</h2>
      <p>Paid once, in ${R.code === 'us' ? 'US dollars' : 'dirhams'}. More pages or features add to the price, and we fix your exact figure in writing after the first call, before you pay anything. We add no tax on top.</p>
    </div>
    <div class="tiers">
${pack('starter', 'Starter', '4 pages', '5&#8288;&ndash;&#8288;7 days', ['Home, your main page, about, contact', 'Built for phones first', R.facts.contact + ', map and opening hours', 'Enquiry form to your email', 'Search basics: titles, descriptions, schema, alt text', '1 month of support'], '<strong>Good for</strong> salons, barbers, studios, cafés and trades.')}
${pack('business', 'Business', '7 pages', '10&#8288;&ndash;&#8288;14 days', ['Everything in Starter', 'Plus a gallery, reviews and FAQ', 'Google Business Profile set up', 'Search and speed tuning', 'A light and a dark version of your site', '3 months of support'], `<strong>Good for</strong> restaurants, clinics and boutiques. Optional care plan, ${m(R.care)} a month.`, true)}
${pack('premium', 'Premium', '10 pages or 3D', '3&#8288;&ndash;&#8288;4 weeks', ['Everything in Business', 'Ten pages with online booking, or', 'A 3D showcase page for one product or property', '6 months of support'], '<strong>Online store?</strong> Quoted on the call, around a payment provider you can use.')}
    </div>
    <div class="price-foot">
      <p>Something bigger? Custom builds start at ${m(R.custom)}, quoted in writing after a 30-minute call. The care plan covers renewals, backups, monitoring and up to four changes a month; cancel with 30 days&rsquo; notice.</p>
    </div>
  </div>
</section>

<section id="terms">
  <div class="container">
    <div class="statement-head">
    <h2 class="statement">We are in India. Here is what that means for you.</h2>
    <p class="statement-sub">We have no testimonials yet. Netloom is a young studio with few finished projects, so there is nothing honest to quote at you. What we can do is carry the risk ourselves, in writing.</p>
    </div>
    <ul class="terms terms-4">
      <li class="term"><h3>You see it before you pay</h3><p>We build your homepage first, with your photos, prices and name. If it is wrong, you owe nothing, and that does not depend on where we sit.</p></li>
      <li class="term"><h3>The clock</h3><p>${R.facts.clock}</p></li>
      <li class="term"><h3>Full refund, two rounds in</h3><p>If the design is still not right after two full rounds of changes, we refund everything you paid. It is in the agreement before work starts.</p></li>
      <li class="term"><h3>Everything is in your name</h3><p>Domain and hosting are registered to you, on your card. We hold access, never ownership. If we part ways, your site keeps running.</p></li>
    </ul>
  </div>
</section>

<section id="start" class="closing">
  <div class="container contact-grid">
    <div class="contact-left">
      <h2>Tell us about your business.</h2>
      <p>We reply within one working day. Your homepage comes first, and it costs nothing to look.</p>
      <ul class="channels">
${R.whatsapp ? `        <li><a class="channel" href="${WA}" target="_blank" rel="noopener" data-wa-msg="quick">${ico('i-wa')}<span><span class="k">WhatsApp, fastest</span><span class="v" data-wa-display>+91 99990 11395</span></span></a></li>\n` : ''}        <li><a class="channel" href="mailto:hello@netloom.in" data-email-subject="Website enquiry">${ico('i-mail')}<span><span class="k">Email</span><span class="v" data-email-display>hello@netloom.in</span></span></a></li>
${R.whatsapp ? '' : `        <li><a class="channel" href="${WA}" target="_blank" rel="noopener" data-wa-msg="quick">${ico('i-wa')}<span><span class="k">WhatsApp, if you use it</span><span class="v" data-wa-display>+91 99990 11395</span></span></a></li>\n`}        <li><div class="channel">${ico('i-pin')}<span><span class="k">Where</span><span class="v">India, working with ${R.where}</span></span></div></li>
      </ul>
    </div>
    <form class="form" id="contactForm" novalidate>
      <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0" />
      <input type="hidden" name="_t" value="" />
      <input type="hidden" name="region" value="${R.code}" />
${choice('I am writing because', 'intent', [['owner', 'I want a website for my business'], ['behalf', 'I am asking for a client or employer'], ['vendor', 'I am offering a service or looking for work']])}
${choice('What do you need', 'need', [['new', 'A first website'], ['redesign', 'Redo my current site'], ['store', 'An online store'], ['custom', 'Something custom']])}
${choice('Budget you have set aside', 'budget', [['lt10', R.low], ...Object.entries(R.budgets)])}
${choice('When do you want to start', 'timeline', [['now', 'This month'], ['soon', 'In 1–3 months'], ['exploring', 'Just comparing options']])}
      <div class="form-row">
        <div class="form-field"><label for="f-name">Your name</label><input type="text" id="f-name" name="name" required placeholder="${esc(R.personName)}" autocomplete="name" /></div>
        <div class="form-field"><label for="f-city">City</label><input type="text" id="f-city" name="city" required placeholder="${esc(R.personCity)}" autocomplete="address-level2" /></div>
      </div>
      <div class="form-row">
        <div class="form-field"><label for="emailInput">Email address</label><input type="text" name="email" id="emailInput" required placeholder="${esc(R.personMail)}" autocomplete="email" inputmode="email" /><ul id="emailSuggestions" hidden></ul></div>
        <div class="form-field"><label for="f-phone">${R.phoneLabel}</label><input type="tel" id="f-phone" name="phone" required placeholder="${R.phoneHint}" inputmode="tel" autocomplete="tel" pattern="${esc(R.phonePattern)}" title="${esc(R.phoneErr)}" /></div>
      </div>
      <div class="form-row">
        <div class="form-field"><label for="f-package">Interested in</label><select id="f-package" name="package" required>
          <option value="">Select a package</option>
          <option value="starter">Starter, from ${m(R.starter)}</option>
          <option value="business">Business, from ${m(R.business)}</option>
          <option value="premium">Premium, from ${m(R.premium)}</option>
          <option value="custom">Custom build, from ${m(R.custom)}</option>
          <option value="unsure">Not sure yet, help me choose</option>
        </select></div>
        <div class="form-field"><label for="f-type">Business type</label><select id="f-type" name="type" required>
          <option value="">Select one</option>
${R.types.map(t => `          <option>${esc(t)}</option>`).join('\n')}
        </select></div>
      </div>
      <div class="form-field">
        <label for="f-message">Business name, and what the site must do <span class="hint" id="msgHint">(a sentence or two)</span></label>
        <textarea id="f-message" name="message" required minlength="30" maxlength="2000" placeholder="${esc(R.example)}"></textarea>
      </div>
      <button type="submit" class="btn btn-primary" id="formBtn">Send enquiry <span aria-hidden="true">&rarr;</span></button>
      <p class="form-note">No spam and no sales sequences. A reply from a person. <a href="/privacy/">Privacy</a></p>
      <div class="form-gate" id="formGate" role="status"></div>
      <div class="form-success" id="formSuccess" role="status">Thanks, your message is on its way. ${R.next}</div>
      <div class="form-error" id="formError" role="alert">Something went wrong. Please email us at <a href="mailto:hello@netloom.in" data-email-subject="Website enquiry"><span data-email-display>hello@netloom.in</span></a></div>
    </form>
  </div>
</section>

<section id="faq">
  <div class="container">
    <div class="sec-head">
      <h2>Questions you will have.</h2>
      <p>Answered plainly. If yours is not here, ask us.</p>
    </div>
    <div class="faq">
${faqs.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
    </div>
  </div>
</section>
</main>

<footer>
  <div class="container">
    <div class="foot-bottom" style="margin-top:0">
      <div>&copy; <span id="footYear">2026</span> Netloom &middot; A web studio in India, working with ${R.where} &middot; <a href="/privacy/">Privacy</a></div>
      <div>${REGIONS.filter(x => x !== R).map(x => `<a href="/${x.slug}/">${x.country}</a>`).join(' &middot; ')} &middot; <a href="/">India</a></div>
    </div>
  </div>
</footer>

${MODAL}${R.whatsapp ? `<a href="${WA}" target="_blank" rel="noopener" class="wa-float" id="waFloat" data-wa-msg="quick" aria-label="Chat on WhatsApp">${ico('i-wa')}</a>\n` : ''}
<script src="/assets/site.js"></script>
</body>
</html>
`;
}
function choice (legend, name, opts) {
  return `      <fieldset class="choice" role="radiogroup">
        <legend>${legend}</legend>
        <div class="choice-row">
${opts.map(([v, t], i) => `          <label><input type="radio" name="${name}" value="${v}"${i ? '' : ' required'} /><span>${esc(t)}</span></label>`).join('\n')}
        </div>
      </fieldset>`;
}
/* Same four lines on the home page, /us/ and /uae/: hreflang only counts when
   every page in the set points at all the others. */
const ALTERNATES = [['en-IN', '/'], ...REGIONS.map(R => [R.lang, `/${R.slug}/`]), ['x-default', '/']]
  .map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${ORIGIN}${p}" />`).join('\n');

/* ── sample sites ──────────────────────────────────────────────────────── */
const photo = p => path.posix.join('/assets/photos/abroad', p + '.webp');
const LOCKUP = '<svg class="pb-lockup" viewBox="62 63.5 619 89" width="76" height="11" aria-hidden="true" focusable="false"><use href="/assets/brand/lockup.svg#lockup"/></svg>';

function sample (R, S) {
  const main = S.page.file;
  const pages = [['index.html', 'Home'], [main, S.page.nav], ['about.html', 'About'], ['contact.html', 'Contact']];
  const waBtn = S.wa ? `https://wa.me/${S.wa}` : '';
  const chat = (cls, label) => S.wa
    ? `<a href="${waBtn}" class="${cls}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ${label || 'WhatsApp us'}</a>`
    : `<a href="tel:${S.tel}" class="${cls}"><i class="fa-solid fa-phone"></i> ${label || 'Call ' + S.phone}</a>`;
  const name = esc(S.name);
  const frame = (file, title, desc, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="referrer" content="strict-origin"><!-- ?biz= carries a prospect's business name: never send it on -->
<!-- Generated by build-regions.js. Demo site: fictional business. Must not be indexed as a real entity. -->
<meta name="robots" content="noindex, nofollow">
<title>${title} — ${name}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0A0F1E">
<link rel="icon" type="image/svg+xml" href="${FAVICON}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Netloom">
<meta property="og:title" content="${esc(S.label)} website, live sample by Netloom">
<meta property="og:description" content="${esc(S.card)}">
<meta property="og:image" content="${ORIGIN}/og-${R.slug}.png">
<link rel="stylesheet" href="/assets/demo-fonts.css">
<link rel="stylesheet" href="/assets/demo-icons.css">
<link rel="stylesheet" href="/demo.css">
<!-- Theme before first paint; see restaurant/index.html. -->
<script>(function(){try{var q=new URLSearchParams(location.search),t=q.get('theme');
if(!t&&q.get('embed')!=='1')t=localStorage.getItem('ntl-demo-theme');
document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');}catch(e){}})();</script>
</head>
<body class="${S.theme}">

<div class="preview-bar">
  <span class="pb-left">
    <span class="pb-badge">Demo</span>
    <span class="pb-tagline">Built by <a href="/${R.slug}/" aria-label="Netloom">${LOCKUP}</a></span>
  </span>
  <span class="pb-spacer"></span>
  <div class="pb-switch" id="pbSwitch">
    <button class="pb-switch-btn" id="pbSwitchBtn" aria-expanded="false" aria-haspopup="true">
      <i class="fa-solid fa-table-cells-large" style="font-size:9px"></i>
      <span>${esc(S.label)}</span>
      <i class="fa-solid fa-chevron-down chev"></i>
    </button>
    <div class="pb-menu" role="menu" aria-label="Browse sample sites">
      <div class="pb-menu-head">See another sample</div>
${R.samples.map(o => `      <a class="pb-item${o === S ? ' current' : ''}" href="/${R.slug}/${o.key}/index.html"><i class="${o.icon}"></i><span class="pb-item-txt"><span class="pb-item-name">${esc(o.label)}</span><span class="pb-item-biz">${esc(o.name)}</span></span></a>`).join('\n')}
    </div>
  </div>
  <a class="pb-cta" href="/${R.slug}/?from=${S.key}" target="_top"><i class="fa-solid fa-bolt" style="font-size:9px"></i><span>Get mine</span></a>
</div>

<nav class="nav" id="nav">
  <div class="nav-inner">
    <a href="index.html" class="nav-logo">${name}<em>.</em></a>
    <ul class="nav-links" id="navLinks">
${pages.map(([f, n]) => `      <li><a href="${f}"${f === file ? ' class="active" aria-current="page"' : ''}>${n}</a></li>`).join('\n')}
      <li><a href="contact.html" class="nav-cta">${S.cta}</a></li>
    </ul>
    <button class="nav-toggle" id="navToggle" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</nav>

${body}

<footer class="footer">
  <div class="footer-inner">
    <div class="footer-brand">
      <div class="name">${name}<em>.</em></div>
      <p>${esc(S.sub)}</p>
    </div>
    <div class="footer-col"><h5>Pages</h5><ul>
${pages.map(([f, n]) => `      <li><a href="${f}">${n}</a></li>`).join('\n')}
    </ul></div>
    <div class="footer-col"><h5>Visit</h5><ul>
      <li><a href="contact.html">${plain(S.addr.replace('<br>', ', '))}</a></li>
      <li><a href="tel:${S.tel}">${S.phone}</a></li>
      <li><a>${S.hours}</a></li>
    </ul></div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 ${name} · A sample business</span>
    <span>Site by <a href="/${R.slug}/">Netloom</a></span>
  </div>
</footer>
${S.wa ? `<a href="${waBtn}" class="wa-float" target="_blank" rel="noopener" aria-label="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>\n` : ''}<script src="/demo.js"></script>
</body>
</html>
`;

  const banner = `<section class="section">
  <div class="wrap">
    <div class="cta-banner">
      <div class="cta-text"><h3>${S.cta}</h3><p>${S.hours}. ${S.closed}.</p></div>
      <div class="btns">
        <a href="contact.html" class="btn btn-primary"><i class="${S.ctaIcon}"></i> ${S.cta}</a>
        ${chat('btn btn-ghost')}
      </div>
    </div>
  </div>
</section>`;
  const header = (eyebrow, h1, p, extra = '') => `<div class="page-header">
  <div class="eyebrow">${eyebrow}</div>
  <h1>${h1}</h1>
  <p>${p}</p>${extra}
</div>`;

  const home = `<div class="local-bar" data-hours="${S.spec}">
  <span class="local-bar-item"><span class="live-dot"></span> <span data-open-label>${S.hours}</span></span>
  <span class="local-bar-sep"></span>
  <span class="local-bar-item"><i class="fa-solid fa-location-dot"></i> ${S.place}</span>
  <span class="local-bar-sep"></span>
  <a class="local-bar-item" href="tel:${S.tel}"><i class="fa-solid fa-phone"></i> ${S.phone}</a>
</div>

<section class="hero photo-first">
  <div class="hero-inner">
    <div>
      <div class="hero-eyebrow">${S.place}</div>
      <h1>${S.h1}</h1>
      <p class="hero-sub">${S.sub}</p>
      <div class="hero-meta">
${S.meta.map(([l, v]) => `        <div class="hero-meta-item"><span class="label">${l}</span><span class="value">${esc(v)}</span></div>`).join('\n')}
      </div>
      <div class="btns">
        <a href="contact.html" class="btn btn-primary"><i class="${S.ctaIcon}"></i> ${S.cta}</a>
        <a href="${main}" class="btn btn-ghost">See the ${S.page.nav.toLowerCase()} <i class="fa-solid fa-arrow-right"></i></a>
      </div>
    </div>
    <div class="hero-art"><img src="${photo(S.hero)}" alt="${esc(S.heroAlt)}" loading="eager" decoding="async" fetchpriority="high"></div>
  </div>
</section>

<section class="section section-alt">
  <div class="wrap">
    <div class="eyebrow reveal">${S.offer[0]}</div>
    <h2 class="section-title reveal">${S.offer[1]}</h2>
    <p class="section-sub reveal">${S.offer[2]}</p>
    <div class="features">
${S.features.map(([img, h, p], i) => `      <div class="feature reveal" data-d="${i + 1}"><div class="feature-img"><img src="${photo(img)}" alt="" loading="lazy" decoding="async"></div><h4>${h}</h4><p>${p}</p></div>`).join('\n')}
    </div>
  </div>
</section>

${banner}`;

  const row = ([n, d, price, mins]) => S.style === 'menu'
    ? `        <div class="menu-item"><div class="menu-item-info"><div class="menu-item-name">${n}</div><div class="menu-item-desc">${d}</div></div><div class="menu-item-price">${price}</div></div>`
    : `        <div class="service-item"><div><div class="service-name">${n}</div><div class="service-desc">${d}</div></div><div style="text-align:right"><div class="service-price">${price}</div>${mins ? `<div class="service-duration">${mins}</div>` : ''}</div></div>`;
  const list = header(S.page.eyebrow, S.page.h1, S.page.p, `
  <div class="header-chips">${S.page.chips.map(c => `<span class="header-chip">${c}</span>`).join('')}</div>`) + `

<section class="section">
  <div class="wrap">
${S.sections.map(([t, icon, items]) => `    <div class="menu-section reveal">
      <div class="menu-section-title"><i class="${icon}"></i> ${t}</div>
      <div class="${S.style === 'menu' ? 'menu-items' : 'service-list'}">
${items.map(row).join('\n')}
      </div>
    </div>`).join('\n')}
  </div>
</section>

${banner}`;

  const about = header('About', S.about.h1, S.about.p) + `

<section class="section">
  <div class="wrap">
    <div class="split reveal">
      <div class="split-text">
        <h3>${S.about.h}</h3>
${S.about.text.map(t => `        <p>${t}</p>`).join('\n')}
        <ul>
${S.about.list.map(l => `          <li>${l}</li>`).join('\n')}
        </ul>
      </div>
      <div class="hero-art"><img src="${photo(S.about.img)}" alt="${esc(S.about.alt)}" loading="lazy" decoding="async"></div>
    </div>
  </div>
</section>

${banner}`;

  const info = (icon, label, value) => `        <div class="contact-item"><div class="contact-icon"><i class="${icon}"></i></div><div class="contact-detail"><div class="label">${label}</div><div class="value">${value}</div></div></div>`;
  const q = encodeURIComponent(S.map);
  const contact = header('Find us', 'Come and <em>see</em> us.', `${S.place}. ${S.hours}.`) + `

<section class="section">
  <div class="wrap">
    <div class="contact-grid">
      <div class="contact-info reveal">
${[info('fa-solid fa-location-dot', 'Address', S.addr),
   info('fa-solid fa-phone', 'Phone', `<a href="tel:${S.tel}">${S.phone}</a>`),
   S.wa && info('fa-brands fa-whatsapp', 'WhatsApp', `<a href="${waBtn}">Message us</a>`),
   info('fa-solid fa-envelope', 'Email', S.mail),
   info('fa-solid fa-clock', 'Hours', `${S.hours}<br><span style="color:var(--text-3);font-size:13px">${S.closed}</span>`),
   info('fa-solid fa-car', 'Getting here', S.travel)].filter(Boolean).join('\n')}
      </div>
      <div class="reveal" data-d="1">
        <div class="map-embed">
          <iframe src="https://maps.google.com/maps?q=${q}&amp;z=14&amp;output=embed" title="Map of ${esc(S.map)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
          <a class="map-open" href="https://www.google.com/maps/search/?api=1&amp;query=${q}" target="_blank" rel="noopener" aria-label="Open this area in Google Maps"><i class="fa-solid fa-diamond-turn-right"></i> Directions</a>
        </div>
        <div style="background:var(--bg-card);border:1px solid var(--line);border-radius:var(--r);padding:32px">
          <div class="eyebrow" style="margin-bottom:20px">${S.form[0]}</div>
          <div class="form-wrap">
            <div class="form-row">
              <div class="form-group"><label for="c-name">Your name</label><input id="c-name" type="text" placeholder="${esc(R.personName)}"></div>
              <div class="form-group"><label for="c-phone">Phone</label><input id="c-phone" type="tel" placeholder="${R.phoneHint}"></div>
            </div>
            <div class="form-group"><label for="c-what">${S.form[1]}</label><select id="c-what">${S.form[2].map(o => `<option>${o}</option>`).join('')}</select></div>
            <div class="form-group"><label for="c-msg">Details</label><textarea id="c-msg" placeholder="${esc(S.form[3])}"></textarea></div>
            <button type="button" class="btn btn-primary" data-demo-send style="width:100%;justify-content:center">Send <i class="fa-solid fa-arrow-right"></i></button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`;

  return {
    'index.html': frame('index.html', 'Home', `${S.name}, ${S.place}. ${S.sub}`, home),
    [main]: frame(main, S.page.nav, `${plain(S.page.h1)} at ${S.name}, ${S.place}.`, list),
    'about.html': frame('about.html', 'About', `About ${S.name}, ${S.place}.`, about),
    'contact.html': frame('contact.html', 'Contact', `Hours, directions and contact details for ${S.name}, ${S.place}.`, contact)
  };
}

module.exports = { ALTERNATES };

if (require.main === module) {
  if (!HOME.includes(ALTERNATES)) throw new Error('build-regions: index.html needs these hreflang lines in its head:\n' + ALTERNATES);
  let n = 0;
  const write = (file, html) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, html, 'utf8'); n++; };
  for (const R of REGIONS) {
    write(path.join(ROOT, R.slug, 'index.html'), withCsp(landing(R).replace(/AED (?=\d)/g, 'AED\u00a0')));
    for (const S of R.samples)
      for (const [f, html] of Object.entries(sample(R, S))) write(path.join(ROOT, R.slug, S.key, f), html);
  }
  console.log(`/us/ and /uae/: ${n} pages generated.`);
}
