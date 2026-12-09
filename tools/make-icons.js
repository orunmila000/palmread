// Generates the logo, favicon and icon sources, then renders PNGs with headless Chrome.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const P = path.join(__dirname, '..', 'public');
const defs = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2478"/><stop offset="1" stop-color="#0c0a2b"/></linearGradient>
<linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e7ae"/><stop offset=".55" stop-color="#e2b653"/><stop offset="1" stop-color="#b98428"/></linearGradient></defs>`;
const hand = `<g fill="url(#gd)"><rect x="19" y="16" width="5.600" height="18" rx="2.800"/><rect x="26" y="10.500" width="5.600" height="23" rx="2.800"/><rect x="33" y="13.500" width="5.600" height="20" rx="2.800"/><rect x="40" y="20" width="5.200" height="14" rx="2.600"/>
<path d="M17 30H46V40C46 48.500 40 54.500 31.500 54.500 23 54.500 17 48.500 17 40Z"/><path d="M17.500 41C11.500 38 9 32 10.500 26.500 11.500 23.300 15 24 16 27.500L19.500 36Z"/></g>
<g fill="none" stroke="#17124a" stroke-width="1.500" stroke-linecap="round"><path d="M45 36.500C40 35.500 34.500 37 29.500 33"/><path d="M19.500 40.500C27 40 36 42 44.500 44.500"/><path d="M22 36C17.500 42 21 49.500 29.500 53"/></g>
<path d="M50 9l1.200 3.300L54.500 13.500 51.200 14.700 50 18l-1.200-3.300L45.500 13.500l3.300-1.200z" fill="#f8e7ae"/>`;
const mark = `<circle cx="32" cy="32" r="31" fill="url(#bg)" stroke="url(#gd)" stroke-width="1.500"/>${hand}`;
fs.writeFileSync(path.join(P, 'logo.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}<symbol id="mark" viewBox="0 0 64 64">${mark}</symbol><use href="#mark"/></svg>`);
fs.writeFileSync(path.join(P, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}${mark}</svg>`);
// square (maskable-safe) icon: hand scaled into the centre 70%
const sq = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}<rect width="64" height="64" fill="url(#bg)"/><g transform="translate(9.6 10.2) scale(.7)">${hand}</g></svg>`;
fs.writeFileSync(path.join(__dirname, 'icon-square.svg'), sq);
const chrome = 'google-chrome';
function shot(html, out, w, h) {
  const f = path.join('/tmp', 'pr-' + path.basename(out) + '.html');
  fs.writeFileSync(f, html);
  execFileSync(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--window-size=${w},${h}`, `--screenshot=${out}`, 'file://' + f], { stdio: 'ignore' });
}
const sqImg = (s) => `<html><body style="margin:0"><img src="file://${path.join(__dirname, 'icon-square.svg')}" width="${s}" height="${s}" style="display:block"></body></html>`;
for (const [n, s] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) shot(sqImg(s), path.join(P, 'icons', n), s, s);
shot(`<html><body style="margin:0;width:1200px;height:630px;background:radial-gradient(circle at 75% 40%,#35298f 0,#14103a 45%,#080720 100%);font-family:Georgia,serif;color:#f4efe0;display:flex;align-items:center;padding:0 90px;box-sizing:border-box;gap:60px">
<div style="flex:1"><div style="color:#e2b653;letter-spacing:.3em;font:600 22px sans-serif">PALMISTRY, DONE PROPERLY</div><div style="font-size:112px;line-height:1;margin:22px 0;font-weight:600">Palm<span style="color:#e8bf62">Read</span></div>
<div style="font:30px/1.4 sans-serif;color:#cfc8e6;max-width:560px">A guided palm reading with a free preview. Full reading, one time.</div></div>
<img src="file://${path.join(P, 'favicon.svg')}" width="400" height="400"></body></html>`, path.join(P, 'og.png'), 1200, 630);
console.log('icons ok');
