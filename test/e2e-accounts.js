// Browser walkthrough: preview -> sign-up at unlock -> admin grants credits -> unlock with credit -> My readings.
const { spawn } = require('child_process'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE || 'http://localhost:3112';
(async () => {
  const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9334', '--user-data-dir=/tmp/pr-chrome2', 'about:blank'], { stdio: 'ignore' });
  await sleep(1500);
  const tab = (await (await fetch('http://localhost:9334/json')).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = {}, errs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) pend[d.id](d); if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || 'x'); };
  const send = (m, p = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); require('fs').writeFileSync(`/tmp/shots/${n}.png`, Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: BASE + '/read' }); await sleep(1500);
  await ev(`localStorage.setItem('palmread.answers.v1', JSON.stringify({hand:'right',shape:'water',ratio:'equal',thumb:'firm',heart:'curved',head:'sloping',life:'wide',fate:'none'}))`);
  await ev(`document.getElementById('btnSkip').click()`); await sleep(500);
  for (let i = 0; i < 11; i++) { await ev(`(document.getElementById('btnNext').hidden ? (document.querySelector('.opt.sel')||document.querySelector('.opt')).click() : document.getElementById('btnNext').click())`); await sleep(900); }
  await sleep(2600);
  console.log('preview view:', await ev(`document.getElementById('vPreview').classList.contains('active')`));
  await ev(`document.getElementById('authBox').scrollIntoView()`); await sleep(300); await shot('acct-1-signup');
  console.log('authBox visible:', !(await ev(`document.getElementById('authBox').hidden`)));
  const em = 'e2e' + Date.now() + '@example.com';
  await ev(`var f=document.querySelector('#authBox .auth-form[data-form=signup]');f.querySelector('[name=name]').value='E2E User';f.querySelector('[name=email]').value='${em}';f.querySelector('[name=password]').value='password123';f.requestSubmit()`); await sleep(1500);
  console.log('userBox visible:', !(await ev(`document.getElementById('userBox').hidden`)), 'credit box hidden:', await ev(`document.getElementById('creditBox').hidden`));
  await ev(`document.getElementById('userBox').scrollIntoView()`); await shot('acct-2-signedin');
  console.log('nav acct:', await ev(`document.getElementById('navAcct').hidden`));
  // admin grants 2 via form
  await send('Page.navigate', { url: BASE + '/admin' }); await sleep(1200);
  await ev(`document.querySelector('[name=email]').value='westifatechnologyhub@gmail.com';document.querySelector('[name=password]').value='testpw123';document.querySelector('form.aform').submit()`); await sleep(1500);
  console.log('admin page:', await ev(`document.querySelector('.admin h1') ? document.querySelector('.admin h1').innerText : 'no'`));
  await ev(`var row=[...document.querySelectorAll('tbody tr')].find(r=>r.innerText.includes('${em}'));row.querySelector('form[action="/admin/credits"] button').click()`); await sleep(1500);
  console.log('flash:', await ev(`(document.querySelector('.flash')||{}).innerText`));
  await shot('acct-3-admin');
  // back to reading: credit unlock
  await send('Page.navigate', { url: BASE + '/read' }); await sleep(1500);
  await ev(`document.getElementById('btnSkip').click()`); await sleep(400);
  for (let i = 0; i < 11; i++) { await ev(`(document.getElementById('btnNext').hidden ? (document.querySelector('.opt.sel')||document.querySelector('.opt')).click() : document.getElementById('btnNext').click())`); await sleep(900); }
  await sleep(2600);
  console.log('credit box visible:', !(await ev(`document.getElementById('creditBox').hidden`)), 'count', await ev(`document.getElementById('creditCount').textContent`));
  await ev(`document.getElementById('creditBox').scrollIntoView()`); await shot('acct-4-credit');
  await ev(`document.getElementById('btnCredit').click()`); await sleep(2500);
  console.log('after credit unlock path:', await ev(`location.pathname.slice(0, 3)`), await ev(`(document.querySelector('.r-hero h1')||{}).innerText`));
  await send('Page.navigate', { url: BASE + '/account' }); await sleep(1500); await shot('acct-5-myreadings');
  console.log('my readings items:', await ev(`document.querySelectorAll('.rd-item').length`));
  console.log('js errors:', errs.length, errs.slice(0, 3));
  ws.close(); ch.kill();
})().catch((e) => { console.error(e); process.exit(1); });
