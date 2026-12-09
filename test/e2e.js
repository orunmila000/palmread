// Headless browser walkthrough of the reading flow (needs Chrome + a running server with DEMO_UNLOCK=1).
const { spawn } = require('child_process'); const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:3111', OUT = process.env.OUT || '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9333', '--user-data-dir=/tmp/pr-chrome', 'about:blank'], { stdio: 'ignore' });
  await sleep(1500);
  const tab = (await (await fetch('http://localhost:9333/json')).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = {}, errs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) pend[d.id](d); if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || 'exception'); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (n, full) => { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full }); fs.writeFileSync(`${OUT}/${n}.png`, Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE + '/read' }); await sleep(1500);
  await shot('m1-capture');
  await ev(`document.getElementById('btnSkip').click()`); await sleep(700); await shot('m2-q1');
  const picks = ['right', 'fire', 'index', 'firm', 'curved', 'straight', 'wide', 'deep'];
  for (const v of picks) { await ev(`document.querySelector('.opt[data-v="${v}"]').click()`); await sleep(1100); if (v === 'fire') await shot('m3-shape'); if (v === 'curved') await shot('m4-heart'); }
  await ev(`document.querySelector('.opt[data-v="sun"]').click();document.getElementById('btnNext').click()`); await sleep(800);
  await ev(`document.querySelector('.opt[data-v="jupiter"]').click();document.querySelector('.opt[data-v="venus"]').click()`); await sleep(300); await shot('m5-mounts');
  await ev(`document.getElementById('btnNext').click()`); await sleep(500);
  await ev(`document.getElementById('nameIn').value='Ori';document.getElementById('nameIn').dispatchEvent(new Event('input'));document.getElementById('btnNext').click()`); await sleep(900); await shot('m6-build');
  await sleep(2500); await shot('m7-preview', true);
  console.log('payment error msg ->', await ev(`(async()=>{document.getElementById('email').value='x@y.com';return 'ok'})()`));
  await ev(`document.getElementById('btnDemo').hidden`).then((h) => console.log('demo hidden:', h));
  await ev(`document.getElementById('btnDemo').click()`); await sleep(2000);
  console.log('url', await ev('location.pathname.slice(0,6)'), 'title', await ev('document.querySelector("h1").innerText'));
  await shot('m8-full', true);
  console.log('js errors:', errs.length, errs.slice(0, 3));
  ws.close(); ch.kill();
})().catch((e) => { console.error(e); process.exit(1); });
