/* Email templates for netloom-enquiry.
   Pure functions, no Worker runtime imports, so preview.js can render them in
   plain Node. Everything here is table-based with inline styles: Outlook lays
   out with the Word engine, and most clients strip <style> blocks.
*/

import { REGIONS } from './lead.js';

/* ── brand ───────────────────────────────────────────────────────────────── */

const BRAND = {
  navy:      '#0A0F1E',
  gold:      '#C9A84C',
  goldSoft:  '#E8C977',
  ivory:     '#F4EFE6',
  paper:     '#FFFFFF',
  wash:      '#F5F2EC',
  ink:       '#1A1D26',
  inkSoft:   '#5A6070',
  rule:      '#E4E0D6'
};

/* Segoe first for Outlook on Windows, then the Apple stack, then Arial. Email
   clients ignore webfonts often enough that shipping one is not worth it. */
const FONT = "'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,'Helvetica Neue',Arial,sans-serif";

/* ── helpers ─────────────────────────────────────────────────────────────── */

/* btoa() works on binary strings, not UTF-8 text, so a name carrying any
   non-Latin character would throw. Encode to bytes first. */
function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin);
}

/* Non-ASCII in a Subject header has to be RFC 2047 encoded or it arrives as
   mojibake. Indian names and the rupee sign both need this. */
function encodeHeader(str) {
  return /^[\x20-\x7E]*$/.test(str) ? str : '=?UTF-8?B?' + b64(str) + '?=';
}

/* Base64 bodies sidestep SMTP line-length limits and dot-stuffing entirely. */
function wrap76(str) {
  return (str.match(/.{1,76}/g) || []).join('\r\n');
}

function esc(value) {
  return String(value == null ? '' : value).slice(0, 4000);
}

/* Header injection: a newline smuggled into a name or subject would let a
   submitter add arbitrary headers (Bcc, for instance). Strip CR and LF. */
function oneLine(str) {
  return str.replace(/[\r\n]+/g, ' ').trim();
}

/* Every submitted value lands inside an HTML document. Escape it. */
function h(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* "MAYANK KHANDELWAL" greeted as "Hi MAYANK KHANDELWAL," reads like shouting.
   Take the first name, and normalise case only when the whole thing is caps —
   otherwise trust what they typed, so McDonald and O'Brien survive. */
function firstName(full) {
  const first = (String(full).trim().split(/\s+/)[0] || '').trim();
  if (!first) return 'there';
  if (first.length > 1 && first === first.toUpperCase()) {
    return first.charAt(0) + first.slice(1).toLowerCase();
  }
  return first;
}

const PACKAGES = { starter: 'Starter', business: 'Business', premium: 'Premium', custom: 'Custom build' };
/* Qualification answers, as the form's radio values. */
const LABELS = {
  intent:   { owner: 'Own business', behalf: 'For a client / employer', vendor: 'Vendor / job' },
  need:     { new: 'First website', redesign: 'Redo current site', store: 'Online store', custom: 'Something custom' },
  timeline: { now: 'This month', soon: '1–3 months', exploring: 'Just comparing' }
};
function label(kind, v) { return (LABELS[kind] && LABELS[kind][v]) || v || '—'; }
const market = region => REGIONS[region] || REGIONS.in;
function packageLabel(key, region) {
  const k = String(key).toLowerCase();
  return k === 'unsure' ? 'Not sure yet' : PACKAGES[k] ? PACKAGES[k] + ' — from ' + market(region).prices[k] : key;
}
/* What the acknowledgement may promise. The India form says "within a few
   hours, every day"; /us/ and /uae/ say "within one working day". */
const abroad = d => !!market(d.region).market;
const REPLY = d => abroad(d) ? 'within one working day'
                             : 'usually within a few hours and always the same day';

function istStamp() {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return d.getUTCDate() + ' ' + months[d.getUTCMonth()] + ' ' + d.getUTCFullYear() +
         ', ' + hh + ':' + mm + ' IST';
}

/* ── email chrome ────────────────────────────────────────────────────────── */

/* A hidden first line. Inboxes show it beside the subject; without one they
   scrape the first visible text, which is usually the logo alt text. */
function preheader(text) {
  return '<div style="display:none;max-height:0;overflow:hidden;opacity:0;' +
         'mso-hide:all;font-size:1px;line-height:1px;color:' + BRAND.paper + '">' +
         h(text) + '&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;' +
         '&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;</div>';
}

function header(env, eyebrow) {
  return '' +
  '<tr><td style="background-color:' + BRAND.navy + ';padding:26px 32px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
      /* The logo pack's horizontal-navy lockup (its README: the default for email
         headers), as a raster because email strips SVG. Never retype the wordmark. */
      '<td style="vertical-align:middle">' +
        '<img src="' + env.SITE_URL + '/assets/email-lockup.png" width="240" height="36" alt="Netloom" ' +
             'style="display:block;border:0;width:240px;height:36px">' +
      '</td>' +
      (eyebrow
        ? '<td align="right" style="vertical-align:middle">' +
            '<span style="font-family:' + FONT + ';font-size:10px;font-weight:700;' +
                  'letter-spacing:1.4px;text-transform:uppercase;color:' + BRAND.gold + '">' +
              h(eyebrow) + '</span></td>'
        : '') +
    '</tr></table>' +
  '</td></tr>' +
  '<tr><td style="height:3px;background-color:' + BRAND.gold + ';font-size:0;line-height:0">&nbsp;</td></tr>';
}

function footer(env, note, who) {
  return '' +
  '<tr><td style="background-color:' + BRAND.wash + ';padding:26px 32px;border-top:1px solid ' + BRAND.rule + '">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
      '<td width="34" style="vertical-align:top">' +
        '<img src="' + env.LOGO_URL + '" width="34" height="34" alt="Netloom" ' +
             'style="display:block;border:0;border-radius:8px;width:34px;height:34px">' +
      '</td>' +
      '<td style="vertical-align:top;padding-left:12px;font-family:' + FONT + ';' +
                 'font-size:12px;line-height:19px;color:' + BRAND.inkSoft + '">' +
        '<strong style="color:' + BRAND.ink + ';font-size:13px">Netloom</strong>' +
        ' &nbsp;' + (who || 'Websites for Indian local businesses') + '<br>' +
        'India &nbsp;·&nbsp; ' +
        '<a href="' + env.SITE_URL + '" style="color:' + BRAND.inkSoft + ';text-decoration:underline">netloom.in</a>' +
        ' &nbsp;·&nbsp; ' +
        '<a href="mailto:' + env.MAIL_TO + '" style="color:' + BRAND.inkSoft + ';text-decoration:underline">' +
          env.MAIL_TO + '</a>' +
        (note ? '<br><span style="color:#8A8F9C;font-size:11px">' + h(note) + '</span>' : '') +
      '</td>' +
    '</tr></table>' +
  '</td></tr>';
}

function shell(env, inner) {
  return '' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' +
         'bgcolor="' + BRAND.wash + '" style="background-color:' + BRAND.wash + ';margin:0;padding:0">' +
    '<tr><td align="center" style="padding:28px 12px">' +
      '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" ' +
             'bgcolor="' + BRAND.paper + '" ' +
             'style="width:600px;max-width:600px;background-color:' + BRAND.paper + ';' +
                    'border:1px solid ' + BRAND.rule + ';border-radius:12px;overflow:hidden">' +
        inner +
      '</table>' +
    '</td></tr>' +
  '</table>';
}

/* A label/value row. Tables, not flexbox — Outlook renders with Word. */
function row(label, value, isLink) {
  const shown = isLink
    ? '<a href="' + isLink + '" style="color:' + BRAND.ink + ';text-decoration:none;border-bottom:1px solid ' + BRAND.gold + '">' + h(value) + '</a>'
    : h(value);
  return '<tr>' +
    '<td style="padding:11px 0;border-bottom:1px solid ' + BRAND.rule + ';font-family:' + FONT + ';' +
               'font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;' +
               'color:' + BRAND.inkSoft + ';width:112px;vertical-align:top">' + h(label) + '</td>' +
    '<td style="padding:11px 0;border-bottom:1px solid ' + BRAND.rule + ';font-family:' + FONT + ';' +
               'font-size:15px;line-height:22px;color:' + BRAND.ink + '">' + shown + '</td>' +
  '</tr>';
}

function button(href, label, dark) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>' +
    '<td bgcolor="' + (dark ? BRAND.navy : BRAND.gold) + '" ' +
        'style="background-color:' + (dark ? BRAND.navy : BRAND.gold) + ';border-radius:8px">' +
      '<a href="' + href + '" style="display:inline-block;padding:13px 26px;font-family:' + FONT + ';' +
         'font-size:14px;font-weight:700;letter-spacing:.2px;color:' +
         (dark ? BRAND.ivory : BRAND.navy) + ';text-decoration:none">' + h(label) + '</a>' +
    '</td>' +
  '</tr></table>';
}

/* ── templates ───────────────────────────────────────────────────────────── */

function enquiryHtml(env, d) {
  const who = firstName(d.name);
  return '<!doctype html><html><body style="margin:0;padding:0;background-color:' + BRAND.wash + '">' +
    preheader(d.name + ' · ' + d.city + ' · ' + packageLabel(d.package, d.region)) +
    shell(env,
      header(env, 'New enquiry') +
      '<tr><td style="padding:30px 32px 6px">' +
        '<h1 style="margin:0 0 4px;font-family:' + FONT + ';font-size:23px;line-height:30px;' +
                   'font-weight:700;letter-spacing:-.3px;color:' + BRAND.ink + '">' + h(d.name) + '</h1>' +
        '<p style="margin:0;font-family:' + FONT + ';font-size:14px;color:' + BRAND.inkSoft + '">' +
          h(d.city) + ' &nbsp;·&nbsp; ' + h(packageLabel(d.package, d.region)) + '</p>' +
      '</td></tr>' +
      '<tr><td style="padding:18px 32px 0">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' +
          row('Email', d.email, 'mailto:' + d.email) +
          row('Phone', d.phone || '—', d.phone ? 'tel:' + String(d.phone).replace(/[^0-9+]/g, '') : null) +
          row('City', d.city) +
          (abroad(d) ? row('Market', market(d.region).market) : '') +
          row('Business', d.type) +
          row('Package', packageLabel(d.package, d.region)) +
          row('Needs', label('need', d.need)) +
          row('Budget', market(d.region).budget[d.budget] || '—') +
          row('Starting', label('timeline', d.timeline)) +
          row('Writing as', label('intent', d.intent)) +
          row('Lead', 'Tier ' + d.tier + ' · ' + d.ref) +
        '</table>' +
      '</td></tr>' +
      '<tr><td style="padding:24px 32px 0">' +
        '<div style="font-family:' + FONT + ';font-size:11px;font-weight:700;letter-spacing:.8px;' +
                    'text-transform:uppercase;color:' + BRAND.inkSoft + ';margin-bottom:9px">Message</div>' +
        '<div style="border-left:3px solid ' + BRAND.gold + ';background-color:' + BRAND.wash + ';' +
                    'padding:15px 18px;border-radius:0 8px 8px 0;font-family:' + FONT + ';' +
                    'font-size:15px;line-height:24px;color:' + BRAND.ink + '">' +
          h(d.message).replace(/\n/g, '<br>') +
        '</div>' +
      '</td></tr>' +
      '<tr><td style="padding:26px 32px 30px">' +
        button('mailto:' + d.email + '?subject=' + encodeURIComponent('Re: your enquiry — Netloom'),
               'Reply to ' + who, true) +
      '</td></tr>' +
      footer(env, 'Sent by the netloom.in enquiry form · ' + istStamp())
    ) +
  '</body></html>';
}

function enquiryText(d) {
  return [
    'NEW ENQUIRY FROM NETLOOM.IN',
    '',
    'Name       ' + d.name,
    'Email      ' + d.email,
    'Phone      ' + (d.phone || '—'),
    'City       ' + d.city + (abroad(d) ? ' (' + market(d.region).market + ')' : ''),
    'Business   ' + d.type,
    'Package    ' + packageLabel(d.package, d.region),
    'Needs      ' + label('need', d.need),
    'Budget     ' + (market(d.region).budget[d.budget] || '—'),
    'Starting   ' + label('timeline', d.timeline),
    'Writing as ' + label('intent', d.intent),
    'Lead       Tier ' + d.tier + ' · ' + d.ref,
    '',
    'MESSAGE',
    '-------',
    d.message,
    '',
    '--',
    'Sent by the netloom.in enquiry form · ' + istStamp(),
    'Reply to this mail to answer ' + d.name + ' directly.'
  ].join('\n');
}

function step(n, title, body) {
  return '<tr>' +
    '<td width="30" style="vertical-align:top;padding:0 0 16px">' +
      '<div style="width:24px;height:24px;border-radius:12px;background-color:' + BRAND.navy + ';' +
                  'font-family:' + FONT + ';font-size:12px;font-weight:700;color:' + BRAND.goldSoft + ';' +
                  'text-align:center;line-height:24px">' + n + '</div>' +
    '</td>' +
    '<td style="vertical-align:top;padding:0 0 16px 12px;font-family:' + FONT + '">' +
      '<div style="font-size:15px;font-weight:700;color:' + BRAND.ink + ';line-height:22px">' + h(title) + '</div>' +
      '<div style="font-size:14px;color:' + BRAND.inkSoft + ';line-height:22px">' + h(body) + '</div>' +
    '</td>' +
  '</tr>';
}

function ackHtml(env, d) {
  const who = firstName(d.name);
  const wa = 'https://wa.me/' + env.WA_NUMBER + '?text=' +
             encodeURIComponent('Hi Netloom, I just sent an enquiry through netloom.in.');
  return '<!doctype html><html><body style="margin:0;padding:0;background-color:' + BRAND.wash + '">' +
    preheader('Your enquiry has reached the Netloom team. We will reply ' + (abroad(d) ? 'within one working day.' : 'today.')) +
    shell(env,
      header(env, null) +
      '<tr><td style="padding:32px 32px 0">' +
        '<h1 style="margin:0 0 14px;font-family:' + FONT + ';font-size:24px;line-height:32px;' +
                   'font-weight:700;letter-spacing:-.3px;color:' + BRAND.ink + '">' +
          'Thanks for getting in touch, ' + h(who) + '.</h1>' +
        '<p style="margin:0 0 14px;font-family:' + FONT + ';font-size:16px;line-height:26px;color:' + BRAND.ink + '">' +
          'Your enquiry has reached the Netloom team directly &mdash; not a queue, not a ticketing system. ' +
          'We read every one ourselves and will reply ' + REPLY(d) + '.' +
        '</p>' +
      '</td></tr>' +
      '<tr><td style="padding:12px 32px 0">' +
        '<div style="font-family:' + FONT + ';font-size:11px;font-weight:700;letter-spacing:.8px;' +
                    'text-transform:uppercase;color:' + BRAND.inkSoft + ';margin-bottom:14px">What happens next</div>' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' +
          step(1, 'We read your enquiry properly',
                  (abroad(d) ? 'Along' : 'Today. Along') + ' with a look at your business and what is already online for it.') +
          step(2, 'You get a real reply',
                  'Our initial thinking, an honest view on the package you picked, and a question or two.') +
          step(3, 'You see your homepage before you pay',
                  'If it is a fit, we build the homepage first. No payment until it is in front of you.') +
        '</table>' +
      '</td></tr>' +
      '<tr><td style="padding:8px 32px 0">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' +
               'style="background-color:' + BRAND.wash + ';border:1px solid ' + BRAND.rule + ';border-radius:10px">' +
          '<tr><td style="padding:18px 20px">' +
            '<div style="font-family:' + FONT + ';font-size:11px;font-weight:700;letter-spacing:.8px;' +
                        'text-transform:uppercase;color:' + BRAND.inkSoft + ';margin-bottom:10px">Your enquiry</div>' +
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' +
                   'style="font-family:' + FONT + ';font-size:14px;line-height:24px;color:' + BRAND.ink + '">' +
              '<tr><td width="90" style="color:' + BRAND.inkSoft + '">City</td><td>' + h(d.city) + '</td></tr>' +
              '<tr><td style="color:' + BRAND.inkSoft + '">Business</td><td>' + h(d.type) + '</td></tr>' +
              '<tr><td style="color:' + BRAND.inkSoft + '">Package</td><td>' + h(packageLabel(d.package, d.region)) + '</td></tr>' +
            '</table>' +
          '</td></tr>' +
        '</table>' +
      '</td></tr>' +
      '<tr><td style="padding:26px 32px 4px">' +
        button(wa, 'Message us on WhatsApp', false) +
      '</td></tr>' +
      '<tr><td style="padding:14px 32px 30px">' +
        '<p style="margin:0;font-family:' + FONT + ';font-size:14px;line-height:23px;color:' + BRAND.inkSoft + '">' +
          'Or simply reply to this email &mdash; it comes straight to the team.' +
        '</p>' +
        '<p style="margin:18px 0 0;font-family:' + FONT + ';font-size:15px;line-height:24px;color:' + BRAND.ink + '">' +
          'The Netloom team' +
        '</p>' +
      '</td></tr>' +
      footer(env, 'You are receiving this because you submitted the enquiry form on netloom.in.',
             abroad(d) && 'Websites for small businesses')
    ) +
  '</body></html>';
}

function ackText(env, d) {
  const who = firstName(d.name);
  return [
    'Hi ' + who + ',',
    '',
    'Thanks for getting in touch. Your enquiry has reached the Netloom team',
    'directly - not a queue, not a ticketing system. We read every one',
    'ourselves and will reply ' + REPLY(d) + '.',
    '',
    'WHAT HAPPENS NEXT',
    '',
    '  1. We read your enquiry properly',
    '     ' + (abroad(d) ? 'Along' : 'Today. Along') + ' with a look at your business and what is already online.',
    '',
    '  2. You get a real reply',
    '     Our initial thinking, an honest view on the package you picked, and a',
    '     question or two.',
    '',
    '  3. You see your homepage before you pay',
    '     If it is a fit, we build the homepage first. No payment until it is in',
    '     front of you.',
    '',
    'YOUR ENQUIRY',
    '',
    '  City       ' + d.city,
    '  Business   ' + d.type,
    '  Package    ' + packageLabel(d.package, d.region),
    '',
    'Message us on WhatsApp: https://wa.me/' + env.WA_NUMBER,
    'Or simply reply to this email - it comes straight to the team.',
    '',
    'The Netloom team',
    '',
    '--',
    'Netloom - Websites for ' + (abroad(d) ? 'small businesses' : 'Indian local businesses'),
    'India | ' + env.SITE_URL + ' | ' + env.MAIL_TO,
    'You are receiving this because you submitted the enquiry form on netloom.in.'
  ].join('\n');
}

/* ── WhatsApp lead (wa.js → index.js notify) ─────────────────────────────── */
/* d: { kind, tier, ref, name, phone, biz, type, need, start, pkg, src }.
   The owners reply on WhatsApp, not by mail: the button opens their chat with
   the business number, where the bot has put the same lead card. */

const TIER = { A: ['#E3F6EA', '#11703A'], B: ['#FDF3D8', '#8A6100'], C: ['#EEF0F3', '#4A5160'] };

function waPhone(n) {
  const d = String(n || '').replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? '+91 ' + d.slice(2, 7) + ' ' + d.slice(7) : '+' + d;
}

function waLeadHtml(env, d) {
  const tier = TIER[d.tier] || TIER.C;
  const pill = (d.tier ? d.tier + '-lead' : d.kind) + (d.ref ? ' · ' + d.ref : '');
  const phone = waPhone(d.phone);
  const rows = [
    ['WhatsApp', phone, 'tel:+' + String(d.phone).replace(/\D/g, '')],
    ['Market', d.region && market(d.region).market],
    ['Type', d.type], ['Needs', d.need], ['Starting', d.start],
    ['Asked about', d.pkg && packageLabel(d.pkg, d.region)], ['Source', d.src]
  ].filter(r => r[1]);
  return '<!doctype html><html><body style="margin:0;padding:0;background-color:' + BRAND.wash + '">' +
    preheader(pill + ' · ' + (d.name || phone) + (d.biz ? ' · ' + d.biz : '')) +
    shell(env,
      header(env, 'WhatsApp lead') +
      '<tr><td style="background-color:#E9F9EF;padding:16px 32px;border-bottom:1px solid #CDEFD9">' +
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>' +
          '<td width="36" style="vertical-align:middle">' +
            '<img src="' + env.SITE_URL + '/assets/email-whatsapp.png" width="36" height="36" alt="WhatsApp" ' +
                 'style="display:block;border:0;width:36px;height:36px">' +
          '</td>' +
          '<td style="vertical-align:middle;padding-left:12px;font-family:' + FONT + ';font-size:13px;' +
                     'line-height:19px;color:#1F5E3A">' +
            '<strong style="font-size:14px;color:#0F3D24">From WhatsApp Business</strong><br>' +
            'Qualified by the Netloom assistant on ' + waPhone(env.WA_NUMBER) +
          '</td>' +
        '</tr></table>' +
      '</td></tr>' +
      '<tr><td style="padding:28px 32px 4px">' +
        '<span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:' + tier[0] + ';' +
              'font-family:' + FONT + ';font-size:11px;font-weight:700;letter-spacing:.6px;color:' + tier[1] + '">' +
          h(pill) + '</span>' +
        '<h1 style="margin:12px 0 4px;font-family:' + FONT + ';font-size:23px;line-height:30px;' +
                   'font-weight:700;letter-spacing:-.3px;color:' + BRAND.ink + '">' + h(d.name || phone) + '</h1>' +
        (d.biz ? '<p style="margin:0;font-family:' + FONT + ';font-size:14px;color:' + BRAND.inkSoft + '">' +
          h(d.biz) + '</p>' : '') +
      '</td></tr>' +
      '<tr><td style="padding:18px 32px 0">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' +
          rows.map(r => row(r[0], r[1], r[2])).join('') +
        '</table>' +
      '</td></tr>' +
      '<tr><td style="padding:24px 32px 0">' +
        '<div style="border:1px solid #CDEFD9;background-color:#F4FBF7;' +
                    'padding:14px 18px;border-radius:8px;font-family:' + FONT + ';' +
                    'font-size:14px;line-height:22px;color:' + BRAND.ink + '">' +
          '<strong>To reply:</strong> open WhatsApp and swipe-reply to this lead\'s card from the Netloom bot. ' +
          'It reaches them from the business number, so your own number stays private. ' +
          'Swipe-reply <strong>/done</strong> when the chat is finished.' +
        '</div>' +
      '</td></tr>' +
      '<tr><td style="padding:24px 32px 30px">' +
        button('https://wa.me/' + String(env.WA_NUMBER).replace(/\D/g, ''), 'Open WhatsApp', true) +
      '</td></tr>' +
      footer(env, 'Sent by the Netloom WhatsApp assistant · ' + istStamp())
    ) +
  '</body></html>';
}

function waLeadText(d) {
  const line = (k, v) => v ? (k + '            ').slice(0, 12) + v : null;
  return [
    'NEW WHATSAPP LEAD · ' + (d.tier ? d.tier + '-lead' : d.kind) + (d.ref ? ' · ' + d.ref : ''),
    '',
    line('Name', d.name),
    line('WhatsApp', waPhone(d.phone)),
    line('Business', d.biz),
    line('Market', d.region && market(d.region).market),
    line('Type', d.type),
    line('Needs', d.need),
    line('Starting', d.start),
    line('Asked about', d.pkg && packageLabel(d.pkg, d.region)),
    line('Source', d.src),
    '',
    'To reply, swipe-reply to this lead\'s card from the Netloom bot on WhatsApp.',
    'Your own number stays private. Swipe-reply /done when the chat is finished.',
    '',
    '--',
    'Sent by the Netloom WhatsApp assistant · ' + istStamp()
  ].filter(x => x !== null).join('\n');
}

export {
  BRAND, FONT,
  b64, encodeHeader, wrap76, esc, oneLine, h,
  firstName, packageLabel, istStamp,
  enquiryHtml, enquiryText, ackHtml, ackText,
  waLeadHtml, waLeadText
};
