'use strict';
// User accounts, credit unlocks, "My readings" and the admin panel.
const crypto = require('crypto');
const db = require('./db');
const auth = require('./auth');

module.exports = function mount(app, o) {
  const { layout, view, cfgFor, SESS, limit, SECRET, CURRENCY, PRICE_MINOR, paystack, makeToken, fullReading, previewTitle, ADMIN_EMAIL, ADMIN_PASSWORD, USER_TTL, ADMIN_TTL } = o;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const page = (req, res, opts) => res.type('html').send(layout({ ...opts, cfg: cfgFor(req) }));
  const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });
  const money = (minor, cur) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur || CURRENCY }).format(minor / 100); } catch { return `${cur} ${(minor / 100).toFixed(2)}`; } };

  async function currentUser(req) {
    if (!db.enabled) return null;
    const s = SESS.read(auth.cookies(req).pr_sess);
    if (!s || s.k !== 'u') return null;
    try { return await db.findUserById(s.id); } catch (e) { console.error('[db]', e.message); return null; }
  }
  const isAdmin = (req) => { const s = SESS.read(auth.cookies(req).pr_admin); return !!(s && s.k === 'a' && ADMIN_PASSWORD); };
  const login = (req, res, user) => auth.setCookie(req, res, 'pr_sess', SESS.issue({ k: 'u', id: user.id }, USER_TTL), USER_TTL / 1000);
  const isUnlimited = (req, u) => !!(ADMIN_PASSWORD && (isAdmin(req) || (u && u.email === ADMIN_EMAIL)));
  const pub = (u) => u && { name: u.name, email: u.email, credits: u.free_credits };

  app.use(require('express').urlencoded({ extended: false, limit: '16kb' }));

  /* ---------------- account API ---------------- */
  app.get('/api/me', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const u = await currentUser(req);
    res.json({ user: pub(u), unlimited: isUnlimited(req, u), accounts: db.enabled });
  });

  const noDb = (res) => res.status(503).json({ error: 'Accounts are not available right now. Please try again later.' });

  app.post('/api/auth/signup', limit(10, 600000), async (req, res) => {
    if (!db.enabled) return noDb(res);
    const name = String(req.body.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const email = String(req.body.email || '').trim().toLowerCase();
    const pw = String(req.body.password || '');
    if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
    if (!EMAIL_RE.test(email) || email.length > 120) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (email === ADMIN_EMAIL) return res.status(403).json({ error: 'This email is reserved. Please use a different email address.' });
    if (pw.length < 8 || pw.length > 128) return res.status(400).json({ error: 'Use a password of at least 8 characters.' });
    try {
      const u = await db.createUser(name, email, await auth.hashPassword(pw));
      if (!u) return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      login(req, res, u);
      res.json({ user: pub(u) });
    } catch (e) { console.error('[signup]', e.message); res.status(500).json({ error: 'Something went wrong. Please try again.' }); }
  });

  app.post('/api/auth/login', limit(10, 600000), async (req, res) => {
    if (!db.enabled) return noDb(res);
    const email = String(req.body.email || '').trim().toLowerCase();
    const pw = String(req.body.password || '');
    try {
      const u = EMAIL_RE.test(email) ? await db.findUserByEmail(email) : null;
      const ok = u ? await auth.verifyPassword(pw, u.pass_hash) : (await auth.hashPassword('x'), false);
      if (!ok) return res.status(401).json({ error: 'Email or password is incorrect.' });
      login(req, res, u);
      res.json({ user: pub(u) });
    } catch (e) { console.error('[login]', e.message); res.status(500).json({ error: 'Something went wrong. Please try again.' }); }
  });

  app.post('/api/auth/logout', (req, res) => { auth.setCookie(req, res, 'pr_sess', '', 0); res.json({ ok: true }); });

  // Unlock with a free credit (only users the admin granted credits to).
  app.post('/api/unlock-credit', limit(20, 60000), async (req, res) => {
    const u = await currentUser(req);
    const answers = o.normalize(req.body && req.body.answers);
    // Admin (account with the admin email, or an admin session): unlimited, no credits spent.
    if (isUnlimited(req, u)) {
      const reference = 'ADMIN-' + crypto.randomBytes(8).toString('hex');
      if (u && db.enabled) { try { await db.addReading({ userId: u.id, reference, kind: 'admin', answers, title: previewTitle(answers) }); } catch (e) { console.error('[db]', e.message); } }
      return res.json({ url: '/r/' + makeToken(answers, reference), credits: u ? u.free_credits : 0, unlimited: true });
    }
    if (!db.enabled) return noDb(res);
    if (!u) return res.status(401).json({ error: 'Please sign in first.' });
    const reference = 'FREE-' + crypto.randomBytes(8).toString('hex');
    try {
      const left = await db.spendCredit(u.id, reference, answers, previewTitle(answers));
      if (left === null) return res.status(402).json({ error: 'You have no free readings left.' });
      res.json({ url: '/r/' + makeToken(answers, reference), credits: left });
    } catch (e) { console.error('[credit]', e.message); res.status(500).json({ error: 'Something went wrong. Please try again.' }); }
  });

  /* ---------------- My readings ---------------- */
  app.get('/account', async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (!db.enabled) return page(req, res.status(503), { title: 'Account', noindex: true, body: '<section class="page-hero"><div class="wrap narrow center"><h1>Accounts are not available right now</h1></div></section>' });
    const u = await currentUser(req);
    if (!u) return page(req, res, { title: 'Sign in', noindex: true, body: authPage('/account') });
    const rows = await db.userReadings(u.id);
    const list = rows.length ? rows.map((r) => `<a class="rd-item" href="/account/reading/${r.id}"><div><b>${esc(r.title)}</b><span>${fmtDate(r.created_at)} · <em class="tag ${r.kind}">${r.kind === 'paid' ? 'Paid' : 'Free reading'}</em></span></div><svg class="i"><use href="#i-arrow"/></svg></a>`).join('')
      : '<div class="empty"><p>You have not unlocked a full reading yet.</p><a class="btn btn-gold" href="/read">Read my palm</a></div>';
    page(req, res, { title: 'My Readings', noindex: true, body: `<section class="page-hero"><div class="wrap narrow">
      <span class="eyebrow">My account</span><h1>Hello, ${esc(u.name.split(' ')[0])}</h1>
      <div class="acct-bar"><div class="acct-stat"><span>Free readings left</span><b>${u.free_credits}</b></div><div class="acct-stat"><span>Readings unlocked</span><b>${rows.length}</b></div>
      <button class="btn btn-ghost btn-sm" id="logout">Sign out</button></div></div></section>
      <section class="wrap narrow pad-sm"><h2 class="faq-h">Your unlocked readings</h2><div class="rd-list">${list}</div></section>
      <script>document.getElementById('logout').onclick=function(){fetch('/api/auth/logout',{method:'POST'}).then(function(){location.href='/'})}</script>` });
  });

  app.get('/account/reading/:id', async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const u = db.enabled ? await currentUser(req) : null;
    const id = +req.params.id;
    const r = u && Number.isInteger(id) ? await db.readingById(id, u.id) : null;
    if (!r) return res.redirect('/account');
    res.redirect('/r/' + makeToken(r.answers, r.reference));
  });

  function authPage(next) {
    return `<section class="page-hero"><div class="wrap narrow"><div class="auth-card" data-next="${esc(next)}">
      <div class="tabs" role="tablist"><button class="tab on" data-tab="signup" type="button">Create account</button><button class="tab" data-tab="login" type="button">Sign in</button></div>
      <h1 class="h2">Your PalmRead account</h1><p class="lead sm">Keep all your unlocked readings in one place.</p>
      ${authForm('signup', true)}${authForm('login', false)}
    </div></div></section>${authScript()}`;
  }

  /* ---------------- admin ---------------- */
  const adminLoginPage = (msg) => `<section class="page-hero"><div class="wrap narrow"><div class="auth-card">
      <span class="eyebrow">PalmRead admin</span><h1 class="h2">Admin sign in</h1>
      ${msg ? `<p class="form-msg">${esc(msg)}</p>` : ''}
      <form method="post" action="/admin/login" class="aform">
        <label>Email<input type="email" name="email" autocomplete="username" required></label>
        <label>Password<input type="password" name="password" autocomplete="current-password" required></label>
        <button class="btn btn-gold btn-block" type="submit">Sign in</button></form></div></div></section>`;

  app.get('/admin', async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (!isAdmin(req)) return page(req, res, { title: 'Admin', noindex: true, body: adminLoginPage(!ADMIN_PASSWORD ? 'The admin password is not configured on the server yet.' : '') });
    if (!db.enabled) return page(req, res, { title: 'Admin', noindex: true, body: '<section class="page-hero"><div class="wrap narrow center"><h1>Database not connected</h1><p class="lead">Set DATABASE_URL to use the admin panel.</p></div></section>' });
    const search = String(req.query.q || '').slice(0, 80);
    const [st, users] = await Promise.all([db.stats(), db.listUsers(search)]);
    const flash = { granted: 'Free readings granted.', revoked: 'Credits updated.' }[req.query.msg] || '';
    const rows = users.map((u) => `<tr>
      <td data-l="User"><b>${esc(u.name)}</b><span class="sub">${esc(u.email)}</span></td>
      <td data-l="Signed up">${fmtDate(u.created_at)}</td>
      <td data-l="Free credits"><b class="gold">${u.free_credits}</b></td>
      <td data-l="Unlocked"><span>${u.paid} paid · ${u.free + u.admin_free} free</span></td>
      <td data-l="Paid"><span>${money(u.spent_minor, CURRENCY)}</span></td>
      <td data-l="Actions" class="acts">
        <form method="post" action="/admin/credits"><input type="hidden" name="id" value="${u.id}"><input type="hidden" name="delta" value="2"><input type="hidden" name="q" value="${esc(search)}"><button class="btn btn-gold btn-xs">Give 2 free readings</button></form>
        <form method="post" action="/admin/credits" class="custom"><input type="hidden" name="id" value="${u.id}"><input type="hidden" name="q" value="${esc(search)}"><input type="number" name="delta" min="1" max="100" placeholder="No." aria-label="Custom number of free readings" required><button class="btn btn-ghost btn-xs">Give</button></form>
        ${u.free_credits > 0 ? `<form method="post" action="/admin/credits"><input type="hidden" name="id" value="${u.id}"><input type="hidden" name="delta" value="-${u.free_credits}"><input type="hidden" name="revoke" value="1"><input type="hidden" name="q" value="${esc(search)}"><button class="btn btn-danger btn-xs">Revoke</button></form>` : ''}
      </td></tr>`).join('');
    page(req, res, { title: 'Admin', noindex: true, body: `<section class="admin"><div class="wrap">
      <div class="admin-head"><div><span class="eyebrow">PalmRead admin</span><h1 class="h2">Users &amp; free readings</h1></div>
        <form method="post" action="/admin/logout"><button class="btn btn-ghost btn-sm">Sign out</button></form></div>
      ${flash ? `<p class="flash">${flash}</p>` : ''}
      <div class="stats">
        <div class="stat"><span>Users</span><b>${st.users}</b></div>
        <div class="stat"><span>Paid unlocks</span><b>${st.paid}</b></div>
        <div class="stat"><span>Free unlocks</span><b>${st.free}</b></div>
        <div class="stat"><span>Revenue (${esc(CURRENCY)})</span><b>${money(st.revenue, CURRENCY)}</b></div>
        <div class="stat"><span>Unused free credits</span><b>${st.credits}</b></div>
      </div>
      <form class="search" method="get" action="/admin"><input type="search" name="q" value="${esc(search)}" placeholder="Search by name or email"><button class="btn btn-gold btn-sm">Search</button>${search ? '<a class="btn btn-ghost btn-sm" href="/admin">Clear</a>' : ''}</form>
      <div class="table-wrap"><table class="utable"><thead><tr><th>User</th><th>Signed up</th><th>Free credits</th><th>Unlocked</th><th>Paid</th><th>Actions</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6" class="none">No users found.</td></tr>'}</tbody></table></div>
      <p class="fine">Each free credit unlocks one full reading without payment. Only users you grant credits to can use them.</p>
    </div></section>` });
  });

  app.post('/admin/login', limit(8, 900000), (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const pw = String(req.body.password || '');
    const okEmail = auth.safeEqual(email, ADMIN_EMAIL);
    const okPw = ADMIN_PASSWORD ? auth.safeEqual(pw, ADMIN_PASSWORD) : false;
    if (!(okEmail && okPw)) return page(req, res.status(401), { title: 'Admin', noindex: true, body: adminLoginPage(ADMIN_PASSWORD ? 'Incorrect email or password.' : 'The admin password is not configured on the server yet.') });
    auth.setCookie(req, res, 'pr_admin', SESS.issue({ k: 'a' }, ADMIN_TTL), ADMIN_TTL / 1000);
    // The admin is also a real account (unlimited readings, saved in "My readings"). Only reachable via this login.
    const finish = () => res.redirect('/admin');
    if (!db.enabled) return finish();
    auth.hashPassword(ADMIN_PASSWORD).then((h) => db.upsertUser('Admin', ADMIN_EMAIL, h)).then((u) => { login(req, res, u); finish(); })
      .catch((e) => { console.error('[admin]', e.message); finish(); });
  });
  app.post('/admin/logout', (req, res) => { auth.setCookie(req, res, 'pr_admin', '', 0); res.redirect('/admin'); });

  app.post('/admin/credits', async (req, res) => {
    if (!isAdmin(req) || !db.enabled) return res.redirect('/admin');
    const id = +req.body.id; let delta = parseInt(req.body.delta, 10);
    const q = encodeURIComponent(String(req.body.q || '').slice(0, 80));
    if (!Number.isInteger(id) || !Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 1000) return res.redirect('/admin');
    await db.adjustCredits(id, delta, delta > 0 ? 'granted by admin' : 'revoked by admin');
    res.redirect(`/admin?q=${q}&msg=${delta > 0 ? 'granted' : 'revoked'}`);
  });

  return { currentUser };
};

function authForm(kind, show) {
  const signup = kind === 'signup';
  return `<form class="aform auth-form" data-form="${kind}" ${show ? '' : 'hidden'} novalidate>
    ${signup ? '<label>Your name<input type="text" name="name" autocomplete="name" maxlength="40" required></label>' : ''}
    <label>Email<input type="email" name="email" autocomplete="email" required></label>
    <label>Password<input type="password" name="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="8" required></label>
    ${signup ? '<p class="fine">At least 8 characters.</p>' : ''}
    <button class="btn btn-gold btn-block" type="submit">${signup ? 'Create account' : 'Sign in'}</button>
    <p class="form-msg" role="status"></p></form>`;
}
function authScript() {
  return `<script>(function(){var card=document.querySelector('.auth-card');card.querySelectorAll('.tab').forEach(function(t){t.onclick=function(){card.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('on',x===t)});card.querySelectorAll('.auth-form').forEach(function(f){f.hidden=f.dataset.form!==t.dataset.tab})}});
card.querySelectorAll('.auth-form').forEach(function(f){f.onsubmit=function(e){e.preventDefault();var fd=new FormData(f),b={};fd.forEach(function(v,k){b[k]=v});var m=f.querySelector('.form-msg');m.textContent='';m.className='form-msg';
fetch('/api/auth/'+f.dataset.form,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})}).then(function(x){if(x.ok){location.href=card.dataset.next||'/account'}else{m.textContent=x.j.error||'Something went wrong.'}}).catch(function(){m.textContent='Network problem. Please try again.'})}})})();</script>`;
}
