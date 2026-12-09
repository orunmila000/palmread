// Smoke test: boots the app on a random port and checks routes, signing and validation.
const assert = require('assert'); const crypto = require('crypto');
process.env.PAYSTACK_SECRET_KEY = 'sk_test_smoke'; process.env.DEMO_UNLOCK = '1'; process.env.SESSION_SECRET = 'smoke';
const app = require('../server.js');
const db401 = !!process.env.DATABASE_URL;
const srv = app.listen(0, async () => {
  const b = `http://localhost:${srv.address().port}`; const j = (p, body) => fetch(b + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    for (const p of ['/', '/read', '/about', '/faq', '/terms', '/privacy', '/healthz', '/sitemap.xml']) assert.strictEqual((await fetch(b + p)).status, 200, p);
    const pv = await (await j('/api/preview', { answers: { shape: 'water', heart: 'chained' } })).json();
    assert(pv.title && pv.locked.length === 6 && !JSON.stringify(pv).includes('Love & Relationships</h2>'));
    assert.strictEqual((await j('/api/checkout', { email: 'bad', answers: {} })).status, db401 ? 401 : 400);
    const { url } = await (await j('/api/demo-unlock', { answers: { shape: 'earth', mounts: ['saturn', 'bogus'] } })).json();
    const html = await (await fetch(b + url)).text(); assert(html.includes('Lucky Elements') && html.includes('Mount of Saturn'));
    assert.strictEqual((await fetch(b + url + 'x')).status, 404);
    assert.strictEqual((await fetch(b + '/webhooks/paystack', { method: 'POST', body: '{}' })).status, 401);
    const body = JSON.stringify({ event: 'charge.success', data: { reference: 'x' } });
    const sig = crypto.createHmac('sha512', 'sk_test_smoke').update(body).digest('hex');
    assert.strictEqual((await fetch(b + '/webhooks/paystack', { method: 'POST', body, headers: { 'x-paystack-signature': sig } })).status, 200);
    assert.strictEqual((await fetch(b + '/paid?reference=PR-doesnotexist1', { redirect: 'manual' })).status, 302);
    console.log('smoke ok');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { srv.close(); process.exit(); }
});
