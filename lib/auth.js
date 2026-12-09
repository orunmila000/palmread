'use strict';
// Password hashing (scrypt) and signed, stateless session cookies. No extra dependencies.
const crypto = require('crypto');

const N = 16384;
function hashPassword(pw) {
  return new Promise((res, rej) => {
    const salt = crypto.randomBytes(16);
    crypto.scrypt(pw, salt, 64, { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => e ? rej(e) : res(`scrypt$${N}$${salt.toString('base64url')}$${k.toString('base64url')}`));
  });
}
function verifyPassword(pw, stored) {
  return new Promise((res) => {
    const [alg, n, salt, key] = String(stored || '').split('$');
    if (alg !== 'scrypt') return res(false);
    const k = Buffer.from(key, 'base64url');
    crypto.scrypt(pw, Buffer.from(salt, 'base64url'), k.length, { N: +n, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, d) => res(!e && d.length === k.length && crypto.timingSafeEqual(d, k)));
  });
}
// Constant-time string comparison (both sides hashed so lengths never leak).
const safeEqual = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());

function sessions(secret) {
  const sig = (s) => crypto.createHmac('sha256', secret).update(s).digest('base64url');
  const issue = (data, ttlMs) => { const b = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + ttlMs })).toString('base64url'); return `${b}.${sig(b)}`; };
  const read = (tok) => {
    const [b, s] = String(tok || '').split('.');
    if (!b || !s) return null;
    const good = sig(b);
    if (s.length !== good.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(good))) return null;
    try { const d = JSON.parse(Buffer.from(b, 'base64url').toString()); return d.exp > Date.now() ? d : null; } catch { return null; }
  };
  return { issue, read };
}
const cookies = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((c) => c.trim()).filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
const isHttps = (req) => req.secure || req.get('x-forwarded-proto') === 'https';
function setCookie(req, res, name, value, maxAgeSec) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSec}`];
  if (isHttps(req)) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}
module.exports = { hashPassword, verifyPassword, safeEqual, sessions, cookies, setCookie };
