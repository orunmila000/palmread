'use strict';
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const { layout, view } = require('./lib/layout');
const { normalize, previewReading, fullReading } = require('./reading');
const db = require('./lib/db');
const auth = require('./lib/auth');
const vision = require('./lib/vision');

const env = process.env;
const PORT = +env.PORT || 3000;
const CURRENCY = (env.PAYSTACK_CURRENCY || 'USD').toUpperCase();
const PRICE_MINOR = +env.PRICE_MINOR || 1000; // 1000 = $10.00 (minor units: cents / kobo)
const SECRET = env.PAYSTACK_SECRET_KEY || '';
const DEMO = env.DEMO_UNLOCK === '1' || env.DEMO_UNLOCK === 'true';
const EMAIL = env.CONTACT_EMAIL || 'westifatechnologyhub@gmail.com';
const SIGN_KEY = env.SESSION_SECRET || (SECRET ? crypto.createHash('sha256').update('palmread:' + SECRET).digest('hex') : crypto.randomBytes(32).toString('hex'));
const ADMIN_EMAIL = (env.ADMIN_EMAIL || 'westifatechnologyhub@gmail.com').trim().toLowerCase();
const ADMIN_PASSWORD = env.ADMIN_PASSWORD || '';
const SESS = auth.sessions(SIGN_KEY);
const USER_TTL = 30 * 86400e3, ADMIN_TTL = 12 * 3600e3;
if (!env.SESSION_SECRET && !SECRET) console.warn('[palmread] No SESSION_SECRET / PAYSTACK_SECRET_KEY: reading links will stop working after a restart.');

let priceLabel;
try { priceLabel = new Intl.NumberFormat('en-US', { style: 'currency', currency: CURRENCY }).format(PRICE_MINOR / 100); }
catch { priceLabel = `${CURRENCY} ${(PRICE_MINOR / 100).toFixed(2)}`; }

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(self)' });
  next();
});

const cfgFor = (req) => ({
  siteUrl: (env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, ''),
  priceLabel, currency: CURRENCY, email: EMAIL, payments: !!SECRET, demo: DEMO, ai: vision.available(),
});
const page = (req, res, opts) => res.type('html').send(layout({ ...opts, cfg: cfgFor(req) }));

/* ---------- signed reading tokens (stateless: the paid reading lives in the signed link) ---------- */
const b64 = (b) => Buffer.from(b).toString('base64url');
const sign = (s) => crypto.createHmac('sha256', SIGN_KEY).update(s).digest('base64url');
function makeToken(answers, ref) {
  const body = b64(JSON.stringify({ a: normalize(answers), r: ref, t: Date.now() }));
  return `${body}.${sign(body)}`;
}
function readToken(tok) {
  const [body, sig] = String(tok || '').split('.');
  if (!body || !sig) return null;
  const good = sign(body);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}

/* ---------- tiny in-memory rate limiter ---------- */
const hits = new Map();
const limit = (max, windowMs) => (req, res, next) => {
  const k = req.ip + req.path, now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  arr.push(now); hits.set(k, arr);
  next();
};
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 600000)) hits.delete(k); }, 600000).unref();

/* ---------- Paystack ---------- */
const paystack = async (method, url, body) => {
  const r = await fetch('https://api.paystack.co' + url, {
    method, headers: { Authorization: `Bearer ${SECRET}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000),
  });
  return r.json();
};

// Webhook needs the raw body for signature verification.
app.post('/webhooks/paystack', express.raw({ type: '*/*', limit: '256kb' }), (req, res) => {
  if (!SECRET) return res.sendStatus(503);
  const sig = req.get('x-paystack-signature') || '';
  const good = crypto.createHmac('sha512', SECRET).update(req.body).digest('hex');
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return res.sendStatus(401);
  try {
    const ev = JSON.parse(req.body.toString());
    if (ev.event === 'charge.success' && ev.data) {
      console.log('[paystack] charge.success', ev.data.reference, ev.data.amount, ev.data.currency);
      const d = ev.data;
      if (d.status === 'success' && d.metadata && d.metadata.product === 'palmread-full-reading' && d.currency === CURRENCY && d.amount >= PRICE_MINOR) recordPaid(d, d.reference);
    }
  } catch { /* ignore */ }
  res.sendStatus(200); // readings are restored from the signed link, so nothing to persist
});

// Photo analysis: the (client-downscaled) image lives only in memory for this request. It is never written or logged.
app.post('/api/analyze', limit(8, 600000), express.json({ limit: '3mb' }), async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!vision.available()) return res.json({ fallback: true });
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String((req.body && req.body.image) || ''));
  if (!m || m[1].length < 2000 || m[1].length > 2.6e6) return res.status(400).json({ error: 'Please send a clear JPEG photo of your palm.' });
  try {
    const r = await vision.analyze(m[1]);
    if (r.ok) return res.json({ ok: true, answers: r.answers, preview: previewReading(r.answers), confidence: r.confidence });
    res.json(r);
  } catch (e) { console.error('[analyze]', e.message); res.json({ fallback: true, failed: true }); }
});

app.use(express.json({ limit: '16kb' }));

app.post('/api/preview', limit(60, 60000), (req, res) => {
  res.json(previewReading(req.body && req.body.answers));
});

app.post('/api/checkout', limit(10, 60000), async (req, res) => {
  const answers = normalize(req.body && req.body.answers);
  let email = String((req.body && req.body.email) || '').trim();
  const user = await loggedInUser(req);
  if (db.enabled && !user) return res.status(401).json({ error: 'auth_required', message: 'Please create an account or sign in to unlock your reading.' });
  if (user) email = user.email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (!SECRET) return res.status(503).json({ error: 'not_configured', message: 'Payments are not set up yet. Please check back soon.' });
  try {
    const ref = 'PR-' + crypto.randomBytes(9).toString('hex');
    const site = cfgFor(req).siteUrl;
    const j = await paystack('POST', '/transaction/initialize', {
      email, amount: PRICE_MINOR, currency: CURRENCY, reference: ref,
      callback_url: `${site}/paid`,
      metadata: { product: 'palmread-full-reading', answers, userId: user ? user.id : undefined, cancel_action: `${site}/read?cancelled=1` },
    });
    if (!j.status) { console.error('[paystack] init failed', j.message); return res.status(502).json({ error: 'We could not start the checkout. Please try again.' }); }
    res.json({ url: j.data.authorization_url });
  } catch (e) {
    console.error('[paystack] init error', e.message);
    res.status(502).json({ error: 'We could not reach the payment provider. Please try again.' });
  }
});

// Paystack redirects here after payment. We verify server-side before unlocking.
app.get('/paid', async (req, res) => {
  const ref = String(req.query.reference || req.query.trxref || '');
  if (!/^[\w-]{6,64}$/.test(ref) || !SECRET) return res.redirect('/read?payment=failed');
  try {
    const j = await paystack('GET', '/transaction/verify/' + encodeURIComponent(ref));
    const d = j.data || {};
    const ok = j.status && d.status === 'success' && d.currency === CURRENCY && d.amount >= PRICE_MINOR
      && d.metadata && d.metadata.product === 'palmread-full-reading';
    if (!ok) return res.redirect('/read?payment=failed');
    await recordPaid(d, ref);
    res.redirect('/r/' + makeToken(d.metadata.answers, ref));
  } catch (e) {
    console.error('[paystack] verify error', e.message);
    res.redirect('/read?payment=failed');
  }
});

// Testing only: DEMO_UNLOCK=1 skips payment. Off by default.
app.post('/api/demo-unlock', limit(20, 60000), (req, res) => {
  if (!DEMO) return res.status(404).json({ error: 'Not available' });
  res.json({ url: '/r/' + makeToken(req.body && req.body.answers, 'DEMO') });
});


/* ---------- accounts, credits, admin ---------- */
require('./lib/accounts')(app, {
  layout, view, cfgFor, SESS, limit, SECRET, CURRENCY, PRICE_MINOR, paystack, makeToken, normalize,
  previewTitle: (a) => previewReading(a).title,
  ADMIN_EMAIL, ADMIN_PASSWORD, USER_TTL, ADMIN_TTL,
});
async function loggedInUser(req) {
  if (!db.enabled) return null;
  const s = SESS.read(auth.cookies(req).pr_sess);
  if (!s || s.k !== 'u') return null;
  try { return await db.findUserById(s.id); } catch (e) { console.error('[db]', e.message); return null; }
}
// Save a verified paid reading to the buyer's account (idempotent on the Paystack reference).
async function recordPaid(d, ref) {
  const uid = d.metadata && +d.metadata.userId;
  if (!db.enabled || !uid) return;
  try { await db.addReading({ userId: uid, reference: ref, kind: 'paid', answers: normalize(d.metadata.answers), title: previewReading(d.metadata.answers).title, amount: d.amount, currency: d.currency }); }
  catch (e) { console.error('[db] recordPaid', e.message); }
}

/* ---------- pages ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sv = (id) => `<svg class="i"><use href="#i-${id}"/></svg>`;

function renderFull(r, ref, demo) {
  const sec = r.sections.map((s) => {
    let h = `<section class="r-sec reveal" id="${s.id}"><div class="r-icon">${sv(s.icon)}</div><h2>${esc(s.title)}</h2>`;
    (s.paras || []).forEach((p) => {
      h += p.startsWith('What we see in your palm: ') ? `<div class="obs"><span>${sv('eye')} What we see in your palm</span><p>${esc(p.slice(26))}</p></div>` : `<p>${esc(p)}</p>`;
    });
    if (s.vedic) h += `<div class="callout vedic"><span>Vedic note · Hast Samudrik</span><p>${esc(s.vedic)}</p></div>`;
    if (s.spirit) h += `<div class="callout spirit"><span>${sv('moon')} Spiritual reflection</span><p><em>“${esc(s.spirit.affirm)}”</em></p><p>${esc(s.spirit.practice)}</p></div>`;
    if (s.bullets) h += `<ul class="r-list good">${s.bullets.map((b) => `<li>${sv('check')}<span>${esc(b)}</span></li>`).join('')}</ul>`;
    (s.paras2 || []).forEach((p) => { h += `<p>${esc(p)}</p>`; });
    if (s.bullets2) h += `<ul class="r-list grow">${s.bullets2.map((b) => `<li>${sv('sparkle')}<span>${esc(b)}</span></li>`).join('')}</ul>`;
    if (s.lucky) {
      const l = s.lucky;
      h += `<div class="lucky">${[['Element', l.element], ['Colour', l.colour], ['Day', l.day], ['Numbers', l.numbers.join(', ')], ['Gemstone', l.gem], ['Direction', l.direction]]
        .map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
      h += `<h3>Reflection prompts</h3><ul class="r-list">${s.prompts.map((p) => `<li>${sv('moon')}<span>${esc(p)}</span></li>`).join('')}</ul>`;
      h += `<p class="closing">${esc(s.closing)}</p>`;
    }
    return h + '</section>';
  }).join('');
  const toc = r.sections.map((s) => `<a href="#${s.id}">${esc(s.title.split(':')[0])}</a>`).join('');
  return `<article class="reading">
  <header class="r-hero"><span class="eyebrow">${sv('sparkle')} Your full palm reading</span>
    <h1>${esc(r.name ? r.name + ': ' : '')}${esc(r.title)}</h1>
    <p class="element-badge">${esc(r.element)} hand · ${esc(r.hand)} hand read${demo ? ' · DEMO' : ''}</p>
    <div class="r-actions no-print"><button class="btn btn-gold" onclick="window.print()">${sv('print')} Print / Save PDF</button><button class="btn btn-ghost" id="dl">${sv('download')} Download text</button></div>
    <nav class="r-toc no-print">${toc}</nav></header>
  <div class="r-body">${sec}</div>
  <footer class="r-foot"><p class="ref">Order reference: ${esc(ref)}</p>
    <p class="fine">For entertainment and self-reflection only. ${/* ai note */ ''}Palmistry does not predict the future and this reading is not medical, legal, financial or psychological advice. Keep this page's link to return to your reading.</p>
    <p class="center no-print"><a class="btn btn-ghost" href="/read">Read my other hand</a></p></footer>
</article>
<script>document.getElementById('dl').onclick=function(){var t='PALMREAD - '+document.querySelector('.r-hero h1').innerText+'\\n\\n';document.querySelectorAll('.r-sec').forEach(function(s){t+=s.querySelector('h2').innerText.toUpperCase()+'\\n';s.querySelectorAll('p,li,.lucky div').forEach(function(e){t+=(e.tagName==='LI'?'- ':'')+e.innerText.replace(/\\n/g,': ')+'\\n'});t+='\\n'});t+='For entertainment and self-reflection only.\\n';var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain'}));a.download='palmread-reading.txt';a.click()};</script>`;
}

app.get('/', (req, res) => page(req, res, { body: view('home'), path: '/', bodyClass: 'home' }));
app.get('/read', (req, res) => page(req, res, { title: 'Read My Palm', desc: 'Start your guided palm reading. Free preview in about two minutes.', body: view('read'), path: '/read', bodyClass: 'app-page' }));
app.get('/about', (req, res) => page(req, res, { title: 'About', desc: 'About PalmRead by WESTIFAKAY TECHNOLOGIES: what palmistry is, how our readings work and our honest promise.', body: view('about'), path: '/about' }));
app.get('/faq', (req, res) => page(req, res, { title: 'FAQ', desc: 'Answers about how PalmRead works, photo privacy, accuracy, the $10 full reading, payments and refunds.', body: view('faq'), path: '/faq' }));
app.get('/terms', (req, res) => page(req, res, { title: 'Terms of Service', body: view('terms'), path: '/terms' }));
app.get('/privacy', (req, res) => page(req, res, { title: 'Privacy Policy', body: view('privacy'), path: '/privacy' }));
app.get('/r/:token', (req, res) => {
  const t = readToken(req.params.token);
  res.set('Cache-Control', 'private, no-store');
  if (!t) return page(req, res.status(404), { title: 'Reading not found', noindex: true, body: '<section class="page-hero"><div class="wrap narrow center"><h1>We could not open that reading</h1><p class="lead">The link may be incomplete. Please use the full link from your payment, or <a class="link" href="/faq">contact us</a>.</p></div></section>' });
  page(req, res, { title: 'Your Palm Reading', noindex: true, body: renderFull(fullReading(t.a), t.r, t.r === 'DEMO'), path: '/r', bodyClass: 'reading-page' });
});

app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nAllow: /\nDisallow: /r/\nDisallow: /paid\nSitemap: ${cfgFor(req).siteUrl}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  const s = cfgFor(req).siteUrl;
  res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/read', '/about', '/faq', '/terms', '/privacy'].map((p) => `<url><loc>${s}${p}</loc></url>`).join('')}</urlset>`);
});
app.get('/healthz', (req, res) => res.json({ ok: true }));

app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', extensions: ['html'] }));
app.use((req, res) => page(req, res.status(404), { title: 'Not found', noindex: true, body: '<section class="page-hero"><div class="wrap narrow center"><h1>Page not found</h1><p class="lead">That page has drifted off the map.</p><a class="btn btn-gold" href="/">Back home</a></div></section>' }));

if (require.main === module) {
  db.migrate().then(() => console.log('[db] ready')).catch((e) => console.error('[db] migrate failed:', e.message));
  app.listen(PORT, () => console.log(`PalmRead on :${PORT} · ${priceLabel} · payments ${SECRET ? 'on' : 'OFF'} · accounts ${db.enabled ? 'on' : 'OFF'} · admin ${ADMIN_PASSWORD ? 'on' : 'no password'}${DEMO ? ' · DEMO unlock ON' : ''}`));
}
module.exports = app;
