'use strict';
const fs = require('fs');
const path = require('path');

const VIEWS = path.join(__dirname, '..', 'views');
const cache = {};
const view = (n) => (cache[n] ||= fs.readFileSync(path.join(VIEWS, n + '.html'), 'utf8'));

const ICONS = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">
<symbol id="palm-base" viewBox="0 0 100 130"><g fill="rgba(255,255,255,.04)" stroke="rgba(233,196,106,.55)" stroke-width="1.2" stroke-linejoin="round">
<rect x="28" y="22" width="11" height="40" rx="5.5"/><rect x="41" y="14" width="11" height="48" rx="5.5"/><rect x="54" y="20" width="11" height="42" rx="5.5"/><rect x="67" y="32" width="10" height="30" rx="5"/>
<path d="M24 56H80V96C80 112 70 124 52 125C34 124 24 114 24 98Z"/><path d="M25 98C12 90 6 76 8 66C10 60 18 62 22 68L28 84"/></g></symbol>
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-back" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-sparkle" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.500-7-10V6z M9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-ticket" viewBox="0 0 24 24"><path d="M4 8a2 2 0 002-2h12a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H6a2 2 0 00-2-2v-2a2 2 0 000-4z M14 7v10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-dasharray="0"/></symbol>
<symbol id="i-book" viewBox="0 0 24 24"><path d="M4 5.500C6.500 4.500 9.500 4.500 12 6c2.500-1.500 5.500-1.500 8-.5V19c-2.500-1-5.500-1-8 .5-2.500-1.500-5.500-1.500-8-.5zM12 6v13.500" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol>
<symbol id="i-camera" viewBox="0 0 24 24"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.400" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
<symbol id="i-upload" viewBox="0 0 24 24"><path d="M12 16V5M7.500 9.500L12 5l4.500 4.500M5 19h14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-eye" viewBox="0 0 24 24"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/></symbol>
<symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 20S4 14.800 4 9.200A4.200 4.200 0 0112 7.300a4.200 4.200 0 018 1.900C20 14.800 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol>
<symbol id="i-brain" viewBox="0 0 24 24"><path d="M9 4.500a3 3 0 00-3 3 3 3 0 00-2 2.800 3 3 0 001.200 2.400A3.200 3.200 0 007 18a3 3 0 005 1.500V6A2.500 2.500 0 009 4.500zM15 4.500a3 3 0 013 3 3 3 0 012 2.800 3 3 0 01-1.200 2.400A3.200 3.200 0 0117 18a3 3 0 01-5 1.500V6a2.500 2.500 0 013-1.500z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></symbol>
<symbol id="i-leaf" viewBox="0 0 24 24"><path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l8-8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M15.500 8.500l-2 5-5 2 2-5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></symbol>
<symbol id="i-moon" viewBox="0 0 24 24"><path d="M19.500 14.500A8 8 0 019.500 4.500a8 8 0 1010 10z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol>
<symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 16.800 6.800 19.600l1-5.800L3.500 9.700l5.900-.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="i-path" viewBox="0 0 24 24"><path d="M6 20c0-5 12-3 12-8S8 9 8 5M6 20h.01M8 5h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
<symbol id="i-hand" viewBox="0 0 24 24"><path d="M8 12V5.500a1.500 1.500 0 013 0V11m0-5.500a1.500 1.500 0 013 0V11m0-4.500a1.500 1.500 0 013 0V13m0-3a1.500 1.500 0 013 0v4.500A6.500 6.500 0 0112 21c-3 0-4.500-1.500-6-4l-2-3a1.500 1.500 0 012.300-1.800L8 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.500" width="14" height="10" rx="2.500" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 10.500V8a4 4 0 018 0v2.500" fill="none" stroke="currentColor" stroke-width="1.7"/></symbol>
<symbol id="i-print" viewBox="0 0 24 24"><path d="M7 9V4h10v5M7 17H4.500v-6.500h15V17H17M7 14h10v6H7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol>
<symbol id="i-download" viewBox="0 0 24 24"><path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8.500" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4.500 20.500c1.200-3.600 4-5.500 7.500-5.500s6.300 1.900 7.500 5.500" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></symbol>
<symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5.500M12 7.800h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
</svg>`;

const LOGO = `<svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true"><use href="/logo.svg#mark"/></svg>`;

function layout({ title, desc, body, cfg, path: p = '/', noindex = false, bodyClass = '' }) {
  const t = title ? `${title} | PalmRead` : 'PalmRead: Guided Palm Reading with a Free Preview';
  const d = desc || 'Read your own palm with PalmRead. Identify your lines, get a free preview, and unlock a full personal palmistry reading for a one-time fee. By WESTIFAKAY TECHNOLOGIES.';
  const url = cfg.siteUrl + p;
  const sub = (s) => s.replace(/{{PRICE}}/g, cfg.priceLabel).replace(/{{EMAIL}}/g, cfg.email).replace(/{{CURRENCY}}/g, cfg.currency);
  return sub(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t}</title><meta name="description" content="${d}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#0b0a24"><link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/icons/icon-192.png" sizes="192x192" type="image/png"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="PalmRead"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${url}"><meta property="og:image" content="${cfg.siteUrl}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css?v=4">
</head><body class="${bodyClass}">
${ICONS}
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="wrap nav">
  <a class="brand" href="/" aria-label="PalmRead home">${LOGO}<span>Palm<b>Read</b></span></a>
  <nav class="nav-links" aria-label="Main"><a href="/#how">How it works</a><a href="/about">About</a><a href="/faq">FAQ</a></nav>
  <a class="nav-acct" id="navAcct" href="/account" hidden><svg class="i"><use href="#i-user"/></svg><span id="navAcctName">Account</span></a>
  <span class="nav-auth" id="navAuth"><a href="/account#login">Log in</a><a class="btn btn-ghost btn-sm" href="/account#signup">Sign up</a></span>
  <a class="btn btn-gold btn-sm nav-cta" href="/read">Read my palm</a>
</div></header>
<div id="main">${body}</div>
<footer class="site-footer"><div class="wrap">
  <div class="foot-grid">
    <div><a class="brand" href="/">${LOGO}<span>Palm<b>Read</b></span></a><p class="foot-blurb">Guided palmistry readings with a free preview and a one-time full reading. Made with care by WESTIFAKAY TECHNOLOGIES.</p></div>
    <div><h4>Explore</h4><a href="/read">Read my palm</a><a href="/about">About</a><a href="/faq">FAQ</a></div>
    <div><h4>Legal</h4><a href="/terms">Terms of Service</a><a href="/privacy">Privacy Policy</a><a href="mailto:${cfg.email}">Contact</a></div>
  </div>
  <p class="disclaimer">PalmRead is for entertainment and self-reflection only. Palmistry is not a science and does not predict the future. Readings are not medical, legal, financial or psychological advice.</p>
  <p class="copy">&copy; ${new Date().getFullYear()} WESTIFAKAY TECHNOLOGIES. All rights reserved.</p>
</div></footer>
<script>window.PALM=${JSON.stringify({ price: cfg.priceLabel, payments: cfg.payments, demo: cfg.demo, ai: cfg.ai })};
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});document.querySelectorAll('.reveal').forEach(function(el){io.observe(el)})}else{document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in')})}
fetch('/api/me',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(j){if(j.user){var a=document.getElementById('navAcct');a.hidden=false;document.getElementById('navAuth').style.display='none';document.getElementById('navAcctName').textContent=j.user.name.split(' ')[0]}}).catch(function(){});
if(location.hash==='#login'){var lt=document.querySelector('[data-tab=login]');if(lt)lt.click()}
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(function(){})}</script>
</body></html>`);
}

module.exports = { layout, view };
