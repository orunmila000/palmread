(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'palmread.answers.v1';

  /* ---------- illustrated options (original SVG, left-hand palm view) ---------- */
  var BASE = '<use href="#palm-base"/>';
  function art(hl, extra, cls) { return '<svg class="art ' + (cls || '') + '" viewBox="0 0 100 130" aria-hidden="true">' + BASE + (extra || '') + hl + '</svg>'; }
  function p(d, dash) { return '<path class="hl' + (dash ? ' dash' : '') + '" d="' + d + '"/>'; }
  var LINES = {
    heart: {
      curved: p('M80 72C68 70 54 70 46 64C43 62 42 60 41 58'),
      straight: p('M80 70L34 68'),
      jupiter: p('M80 72C64 70 48 70 33 60'),
      forked: p('M80 72C66 70 52 68 40 62M52 69C46 71 40 72 34 70'),
      chained: p('M80 70q-5 -5 -9 0t-9 0t-9 0t-9 0t-9 0')
    },
    head: {
      straight: p('M28 82C46 82 62 82 78 84'),
      sloping: p('M28 82C46 84 62 92 74 106'),
      short: p('M28 82C36 82 46 83 54 84'),
      forked: p('M28 82C46 84 62 90 74 100M60 88C66 82 72 80 78 80'),
      separate: p('M38 80C52 82 64 86 76 92') + '<circle cx="30" cy="74" r="2.2" fill="#f6e2a3"/>'
    },
    life: {
      wide: p('M32 72C14 86 16 108 44 124'),
      narrow: p('M32 74C28 90 34 106 42 122'),
      faint: p('M32 72C14 86 16 108 44 124', 1),
      broken: p('M32 72C20 80 16 94 22 106M27 112C32 118 38 121 44 124')
    },
    fate: {
      none: '<text x="50" y="100" text-anchor="middle">no line</text>',
      deep: p('M52 124L52 60'),
      faint: p('M52 124L52 60', 1),
      fromlife: p('M38 116C48 106 52 84 52 62')
    },
    extras: {
      sun: p('M62 108L61 66'),
      mercury: p('M62 120C68 100 72 84 73 62'),
      marriage: p('M80 62L72 62M80 67L74 67'),
      travel: p('M80 104L72 102M80 110L72 108'),
      intuition: p('M78 82C70 96 70 108 76 118')
    }
  };
  var MOUNT_POS = { jupiter: [33, 62], saturn: [46, 60], apollo: [59, 61], mercury: [72, 64], venus: [34, 100], luna: [68, 106], mars: [74, 84] };
  function mountArt(m) { var c = MOUNT_POS[m]; return art('<circle class="mt" cx="' + c[0] + '" cy="' + c[1] + '" r="9"/>'); }
  function shapeArt(pw, ph, fh) {
    var top = 124 - ph, f = [[28, .95], [41, 1.08], [54, .95], [67, .75]], s = '<g class="tipf" fill="none">';
    f.forEach(function (x) { var h = fh * x[1]; s += '<rect x="' + x[0] + '" y="' + (top - h) + '" width="' + (x[0] === 67 ? 10 : 11) + '" height="' + (h + 4) + '" rx="5.5"/>'; });
    s += '<path d="M24 ' + top + 'H80V96C80 114 70 124 52 125C34 124 24 114 24 100Z"/><path d="M25 100C12 92 6 78 8 70C10 64 18 66 22 72L28 88"/></g>';
    return '<svg class="art" viewBox="0 0 100 130" aria-hidden="true">' + s + '</svg>';
  }
  function fingersArt(i, r) {
    var h = { index: [38, 30], equal: [34, 34], ring: [28, 38] }[i];
    function f(x, hh, on) { return '<rect class="tipf' + (on ? ' on' : '') + '" x="' + x + '" y="' + (58 - hh) + '" width="16" height="' + hh + '" rx="8"/>'; }
    return '<svg class="art wide" viewBox="0 0 100 62" aria-hidden="true">' + f(8, h[0], 1) + f(28, 46) + f(48, h[1], 1) + f(68, 28) +
      '<line x1="4" x2="96" y1="' + (58 - h[1]) + '" y2="' + (58 - h[1]) + '" stroke="#f6e2a3" stroke-dasharray="2 3" opacity=".6"/><text x="16" y="9" text-anchor="middle">index</text><text x="56" y="9" text-anchor="middle">ring</text></svg>';
  }
  function thumbArt(t) {
    return art(t === 'flexible' ? p('M25 98C12 90 4 76 4 60C4 54 9 52 11 56') : p('M25 98C16 88 12 76 14 62'));
  }
  function handArt(h) { return '<svg class="art" viewBox="0 0 100 130" aria-hidden="true"><g transform="' + (h === 'right' ? 'translate(100 0) scale(-1 1)' : '') + '">' + BASE + '</g></svg>'; }

  var STEPS = [
    { key: 'hand', title: 'Which hand are you reading?', hint: 'Most palmists read your dominant hand, the one you write with. Guides show a left palm, so mirror them for your right.', opts: [['right', 'Right hand', 'I write with my right'], ['left', 'Left hand', 'I write with my left']], art: handArt, cols: 2 },
    { key: 'shape', title: 'What is your hand shape?', hint: 'Look at the palm (without fingers) and compare it to the fingers. Is the palm square or longer? Are the fingers short or long?', opts: [['earth', 'Earth', 'Square palm, shorter fingers'], ['air', 'Air', 'Square palm, longer fingers'], ['fire', 'Fire', 'Longer palm, shorter fingers'], ['water', 'Water', 'Longer palm, longer fingers']], art: function (v) { return { earth: shapeArt(56, 50, 20), air: shapeArt(56, 50, 36), fire: shapeArt(56, 68, 20), water: shapeArt(56, 68, 36) }[v]; } },
    { key: 'ratio', title: 'Compare your index and ring fingers', hint: 'Hold your hand flat. Is your index finger (next to the thumb) longer or shorter than your ring finger?', opts: [['index', 'Index is longer', 'Jupiter finger leads'], ['equal', 'About equal', 'They are level'], ['ring', 'Ring is longer', 'Apollo finger leads']], art: fingersArt, cols: 3 },
    { key: 'thumb', title: 'How does your thumb bend?', hint: 'Gently push your thumb back toward your wrist.', opts: [['flexible', 'Bends back easily', 'Curves like an arch'], ['firm', 'Firm and straight', 'Barely bends']], art: thumbArt, cols: 2 },
    { key: 'heart', title: 'Find your heart line', hint: 'The topmost main crease, running from the little-finger edge across the palm. How does it end?', opts: [['curved', 'Curves up', 'Ends between index and middle fingers'], ['straight', 'Straight across', 'Runs flat beneath the fingers'], ['jupiter', 'Rises to index', 'Ends under the index finger'], ['forked', 'Forked end', 'Splits into two branches'], ['chained', 'Wavy or chained', 'Little loops or waves']], art: function (v) { return art(LINES.heart[v]); } },
    { key: 'head', title: 'Find your head line', hint: 'The middle crease, starting between thumb and index and crossing the palm.', opts: [['straight', 'Straight', 'Runs across fairly level'], ['sloping', 'Slopes down', 'Drifts toward the wrist edge'], ['short', 'Short', 'Stops around the middle'], ['forked', 'Forked end', 'Splits near the end'], ['separate', 'Starts apart', 'Does not touch the life line']], art: function (v) { return art(LINES.head[v]); } },
    { key: 'life', title: 'Trace your life line', hint: 'The curve around the base of your thumb. It speaks of vitality, never of lifespan.', opts: [['wide', 'Wide, deep arc', 'Sweeps far into the palm'], ['narrow', 'Close to the thumb', 'A tight, narrow curve'], ['faint', 'Light or shallow', 'Hard to see in places'], ['broken', 'Breaks or chains', 'Has gaps or islands']], art: function (v) { return art(LINES.life[v]); } },
    { key: 'fate', title: 'Do you have a fate line?', hint: 'A vertical line rising from the wrist toward the middle finger. Many hands do not have one.', opts: [['none', 'No clear line', 'Most common'], ['deep', 'Deep and clear', 'Runs most of the way up'], ['faint', 'Faint or partial', 'Appears in sections'], ['fromlife', 'Starts at life line', 'Rises from the thumb curve']], art: function (v) { return art(LINES.fate[v]); } },
    { key: 'extras', multi: 4, optional: 1, title: 'Any of these extra lines?', hint: 'Pick all that you can see, or none. Tap again to deselect.', opts: [['sun', 'Sun line', 'Vertical, under ring finger'], ['mercury', 'Mercury line', 'Diagonal, toward pinky'], ['marriage', 'Marriage lines', 'Short, on the outer edge'], ['travel', 'Travel lines', 'Short, near the wrist edge'], ['intuition', 'Intuition curve', 'Arc on the outer palm']], art: function (v) { return art(LINES.extras[v]); } },
    { key: 'mounts', multi: 2, optional: 1, title: 'Which mounts look fullest?', hint: 'Mounts are the soft pads of the palm. Choose up to two that look or feel most raised, or skip if none stands out.', opts: [['venus', 'Venus', 'Base of thumb'], ['jupiter', 'Jupiter', 'Under index'], ['saturn', 'Saturn', 'Under middle'], ['apollo', 'Apollo', 'Under ring'], ['mercury', 'Mercury', 'Under pinky'], ['luna', 'Luna', 'Outer palm, low'], ['mars', 'Mars', 'Outer palm, mid']], art: mountArt, cols: 3 },
    { key: 'name', text: 1, title: 'Who is this reading for?', hint: 'Optional. A first name makes your reading more personal.' }
  ];

  /* ---------- state ---------- */
  var A = {}; try { A = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { A = {}; }
  var photoUrl = null, stream = null, cur = 0, view = 'vCapture';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) {} }
  function show(id) {
    ['vCapture', 'vScan', 'vRetake', 'vQuiz', 'vBuild', 'vPreview'].forEach(function (v) { $(v).classList.toggle('active', v === id); });
    view = id; window.scrollTo({ top: 0, behavior: 'smooth' });
    var total = STEPS.length + 2, n = id === 'vCapture' ? 0 : (id === 'vScan' || id === 'vRetake') ? Math.round((total - 1) / 2) : id === 'vQuiz' ? cur + 1 : total - 1;
    $('progressBar').style.width = Math.round(n / (total - 1) * 100) + '%';
    $('stepCount').textContent = id === 'vQuiz' ? (cur + 1) + '/' + STEPS.length : '';
    $('btnBack').disabled = id === 'vCapture' || id === 'vBuild' || id === 'vScan';
  }

  /* ---------- 1. capture ---------- */
  var video = $('video'), photo = $('photo');
  function setMode(m) {
    $('capActions').hidden = m !== 'idle'; $('camActions').hidden = m !== 'cam'; $('doneActions').hidden = m !== 'done';
    $('btnSkip').hidden = m === 'done'; $('placeholder').hidden = m !== 'idle'; $('guide').hidden = m !== 'cam';
    video.hidden = m !== 'cam'; photo.hidden = m !== 'done';
  }
  function stopCam() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } }
  $('btnCamera').onclick = function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('fileIn').click(); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }).then(function (s) {
      stream = s; video.srcObject = s; video.play(); setMode('cam');
    }).catch(function () { alert('We could not open the camera. You can upload a photo instead.'); $('fileIn').click(); });
  };
  $('btnCamCancel').onclick = function () { stopCam(); setMode('idle'); };
  $('btnShutter').onclick = function () {
    var c = $('canvas'), w = video.videoWidth, h = video.videoHeight; if (!w) return;
    var tw = 900, th = Math.round(tw * 4 / 3), sr = w / h, tr = 3 / 4, sx = 0, sy = 0, sw = w, sh = h;
    if (sr > tr) { sw = h * tr; sx = (w - sw) / 2; } else { sh = w / tr; sy = (h - sh) / 2; }
    c.width = tw; c.height = th; c.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, tw, th);
    stopCam(); usePhoto(c.toDataURL('image/jpeg', .85));
  };
  $('fileIn').onchange = function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 20e6) { alert('That photo is quite large. Please choose one under 20 MB.'); return; }
    photoUrl && photoUrl.indexOf('blob:') === 0 && URL.revokeObjectURL(photoUrl);
    usePhoto(URL.createObjectURL(f));
  };
  function usePhoto(url) {
    photoUrl = url; photo.src = url; $('miniImg').src = url; $('modalImg').src = url; setMode('done');
    var sc = $('scan'), msgs = ['Opening your palm', 'Preparing your guide', 'Ready to read'], i = 0; sc.hidden = false; $('scanMsg').textContent = msgs[0];
    var t = setInterval(function () { i++; if (i < msgs.length) $('scanMsg').textContent = msgs[i]; }, 900);
    setTimeout(function () { clearInterval(t); sc.hidden = true; }, 2800);
  }
  $('btnRetake').onclick = function () { photoUrl = null; $('scan').hidden = true; setMode('idle'); };
  var AI = !!(window.PALM && window.PALM.ai);
  $('btnContinue').onclick = function () { if (AI && photoUrl) analyze(); else startQuiz(0); };
  $('btnSkip').onclick = function () { stopCam(); startQuiz(0); };
  if (AI) {
    $('capEyebrow').textContent = 'Step 1 of 2';
    $('capLead').textContent = 'Take a photo or upload one. We read your lines automatically, so there is nothing to fill in.';
    $('capPrivacy').lastElementChild.textContent = 'Your photo is sent securely to an AI for analysis and is never stored by us.';
    $('btnContinue').firstChild.nodeValue = 'Read my palm '; $('btnSkip').textContent = 'Describe my palm manually instead';
  }
  setMode('idle');

  /* ---------- 1b. automatic reading ---------- */
  var SCAN = ['Preparing your photo', 'Detecting hand shape', 'Measuring finger lengths', 'Tracing the heart line', 'Tracing the head line', 'Following the life and fate lines', 'Checking mounts and special marks', 'Weaving your reading'];
  function downscale(url) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () {
        var m = 1024, s = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .82));
      };
      im.onerror = rej; im.src = url;
    });
  }
  function retake(reason, tips) {
    $('rtTitle').textContent = reason === 'not_palm' ? 'We could not see a palm' : reason === 'error' ? 'Something went wrong' : 'That photo is a little hard to read';
    $('rtMsg').textContent = reason === 'not_palm' ? 'The photo does not seem to show the inside of an open hand. Please try again with your palm facing the camera.' : reason === 'error' ? 'We could not reach the reading service. Please try again, or describe your palm manually.' : 'The lines are not clear enough yet. A sharper, brighter photo will give you a much better reading.';
    $('rtTips').innerHTML = (tips || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    show('vRetake');
  }
  function analyze() {
    show('vScan'); $('scanImg').src = photoUrl;
    var ul = $('scanSteps'), i = 0, done = false;
    ul.innerHTML = SCAN.map(function (s) { return '<li><i></i>' + s + '</li>'; }).join('');
    var li = ul.children;
    function tick() { if (i > 0) li[i - 1].className = 'done'; if (i < li.length) { li[i].className = 'on'; i++; } }
    tick(); var t = setInterval(function () { if (i < li.length - 1 || done) tick(); }, 1500), started = Date.now();
    function finish(fn) { setTimeout(function () { clearInterval(t); for (var k = 0; k < li.length; k++) li[k].className = 'done'; setTimeout(fn, 500); }, Math.max(0, 6500 - (Date.now() - started))); }
    downscale(photoUrl).then(function (img) { return post('/api/analyze', { image: img }); }).then(function (x) {
      var d = x.j || {};
      if (d.ok) { var nm = A.name; A = d.answers; if (nm) A.name = nm; save(); finish(function () { renderPreview(d.preview); show('vPreview'); }); }
      else if (d.retake) { clearInterval(t); retake(d.reason, d.tips); }
      else if (d.fallback) { clearInterval(t); AI = false; alert('Automatic reading is unavailable right now, so we will guide you through a few quick questions.'); startQuiz(0); }
      else { clearInterval(t); retake('error', []); }
    }).catch(function () { clearInterval(t); retake('error', []); });
  }
  $('btnRetry').onclick = function () { photoUrl = null; $('scan').hidden = true; setMode('idle'); show('vCapture'); };
  $('btnManual').onclick = function () { startQuiz(0); };

  /* ---------- 2. quiz ---------- */
  function startQuiz(i) { cur = i; renderStep(); show('vQuiz'); }
  function renderStep() {
    var s = STEPS[cur], box = $('qOpts'); box.innerHTML = '';
    $('qKicker').textContent = 'Step 2 of 3 · Question ' + (cur + 1);
    $('qTitle').textContent = s.title; $('qHint').textContent = s.hint;
    $('miniPhoto').hidden = !photoUrl; $('btnNext').hidden = true;
    box.className = 'opts' + (s.cols === 3 ? ' three' : '');
    if (s.text) {
      box.innerHTML = '<div class="text-opt"><input id="nameIn" type="text" maxlength="24" autocomplete="given-name" placeholder="Your first name (optional)"></div>';
      var inp = $('nameIn'); inp.value = A.name || '';
      inp.oninput = function () { A.name = inp.value; save(); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') finishQuiz(); };
      $('btnNext').hidden = false; $('btnNext').firstChild.nodeValue = 'See my reading '; return;
    }
    $('btnNext').firstChild.nodeValue = s.optional ? 'Continue ' : 'Continue ';
    s.opts.forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.dataset.v = o[0];
      b.setAttribute(s.multi ? 'aria-pressed' : 'aria-checked', 'false');
      b.innerHTML = (s.art ? s.art(o[0]) : '') + '<b>' + o[1] + '</b><small>' + o[2] + '</small>';
      b.onclick = function () { choose(s, o[0]); };
      box.appendChild(b);
    });
    markSel(s);
    if (s.optional) $('btnNext').hidden = false;
  }
  function markSel(s) {
    var v = A[s.key]; [].forEach.call($('qOpts').children, function (b) {
      var on = s.multi ? (v || []).indexOf(b.dataset.v) > -1 : v === b.dataset.v; b.classList.toggle('sel', on); b.setAttribute(s.multi ? 'aria-pressed' : 'aria-checked', on);
    });
    if (s.multi) $('btnNext').hidden = false; else if (v) $('btnNext').hidden = false;
  }
  function choose(s, v) {
    if (s.multi) {
      var l = A[s.key] || [], i = l.indexOf(v);
      if (i > -1) l.splice(i, 1); else { if (l.length >= s.multi) l.shift(); l.push(v); }
      A[s.key] = l; save(); markSel(s); return;
    }
    A[s.key] = v; save(); markSel(s);
    setTimeout(function () { if (view === 'vQuiz' && STEPS[cur] === s && A[s.key] === v) next(); }, 420);
  }
  function next() { if (cur < STEPS.length - 1) { cur++; renderStep(); show('vQuiz'); } else finishQuiz(); }
  $('btnNext').onclick = next;
  $('btnBack').onclick = function () {
    if (view === 'vQuiz') { if (cur > 0) { cur--; renderStep(); show('vQuiz'); } else show('vCapture'); }
    else if (view === 'vRetake') show('vCapture');
    else if (view === 'vPreview') { if (A.ai) show('vCapture'); else { cur = STEPS.length - 1; renderStep(); show('vQuiz'); } }
  };
  $('miniPhoto').onclick = function () { $('photoModal').hidden = false; };
  $('photoModal').onclick = function () { this.hidden = true; };

  /* ---------- 3. build + preview ---------- */
  function finishQuiz() {
    show('vBuild');
    var msgs = ['Gathering your lines', 'Weighing the mounts', 'Reading the shape of your hand', 'Weaving your reading'], i = 0, el = $('buildMsg');
    var t = setInterval(function () { i = (i + 1) % msgs.length; el.textContent = msgs[i]; }, 700);
    var started = Date.now();
    fetch('/api/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: A }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { setTimeout(function () { clearInterval(t); renderPreview(d); show('vPreview'); }, Math.max(0, 2400 - (Date.now() - started))); })
      .catch(function () { clearInterval(t); alert('Something went wrong. Please try again.'); show('vQuiz'); });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var FILLER = ['The shape of your hand and the way your lines meet reveal how this part of your life tends to unfold for you.', 'Your lines suggest a particular rhythm here, with strengths to lean on and a few gentle lessons worth knowing.'];
  function renderPreview(d) {
    $('pvTitle').textContent = d.title; $('pvElement').textContent = d.element + ' hand';
    $('pvTeasers').innerHTML = (d.observation ? '<div class="obs pv-obs"><span><svg class="i"><use href="#i-eye"/></svg> What we see in your palm</span><p>' + esc(d.observation) + '</p></div>' : '') + d.teasers.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
    $('pvLocked').innerHTML = d.locked.map(function (l, i) {
      return '<div class="lk"><span class="lockico"><svg class="i"><use href="#i-lock"/></svg></span><h4><svg class="i"><use href="#i-' + l.icon + '"/></svg>' + esc(l.title) + '</h4><p class="blur" aria-hidden="true">' + FILLER[i % 2] + ' ' + FILLER[(i + 1) % 2] + '</p></div>';
    }).join('');
    $('btnDemo').hidden = !(window.PALM && window.PALM.demo);
    var q = new URLSearchParams(location.search);
    if (q.get('payment') === 'failed') say('We could not confirm that payment. If you were charged, email us and we will sort it out.', 0);
    else if (q.get('cancelled')) say('Payment cancelled. Your preview is still here whenever you are ready.', 1);
  }
  function say(msg, ok, id) { var m = $(id || 'payMsg'); m.textContent = msg; m.className = 'form-msg' + (ok ? ' ok' : ''); }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); });
  }

  /* ---------- account-aware unlock ---------- */
  var me = null, accountsOn = false, unlimited = false;
  function creditLabel() { return unlimited ? 'Unlock full reading · free (admin)' : 'Unlock with 1 free reading'; }
  function renderUnlock() {
    var who = me || (unlimited ? { name: 'Admin', credits: 0 } : null);
    $('authBox').hidden = !(accountsOn && !who);
    $('userBox').hidden = !(accountsOn && who);
    $('payForm').hidden = accountsOn || unlimited;
    if (who) {
      $('signedName').textContent = who.name;
      var c = who.credits || 0;
      $('creditBox').hidden = c < 1 && !unlimited;
      $('btnCredit').textContent = creditLabel();
      if (unlimited) { $('creditLine').textContent = 'Admin access: unlimited full readings, no credits used.'; $('btnPay').hidden = true; $('payMsg').hidden = true; var o = $('creditBox').querySelector('.or'); if (o) o.hidden = true; }
      $('creditCount').textContent = c; $('creditPlural').textContent = c === 1 ? '' : 's';
      $('btnPay').classList.toggle('btn-gold', c < 1); $('btnPay').classList.toggle('btn-ghost', c >= 1);
    }
  }
  function loadMe() {
    return fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); })
      .then(function (j) { me = j.user; accountsOn = !!j.accounts; unlimited = !!j.unlimited; renderUnlock(); }).catch(function () { renderUnlock(); });
  }
  loadMe();

  // tabs + auth forms inside the unlock card
  var authBox = $('authBox');
  [].forEach.call(authBox.querySelectorAll('.tab'), function (t) {
    t.onclick = function () {
      [].forEach.call(authBox.querySelectorAll('.tab'), function (x) { x.classList.toggle('on', x === t); });
      [].forEach.call(authBox.querySelectorAll('.auth-form'), function (f) { f.hidden = f.dataset.form !== t.dataset.tab; });
    };
  });
  [].forEach.call(authBox.querySelectorAll('.auth-form'), function (f) {
    f.onsubmit = function (e) {
      e.preventDefault();
      var b = {}; new FormData(f).forEach(function (v, k) { b[k] = v; });
      var m = f.querySelector('.form-msg'); m.textContent = ''; m.className = 'form-msg';
      var btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      post('/api/auth/' + f.dataset.form, b).then(function (x) {
        btn.disabled = false;
        if (x.ok && x.j.user) { me = x.j.user; loadMe(); var na = document.getElementById('navAcct'); if (na) { na.hidden = false; document.getElementById('navAcctName').textContent = me.name.split(' ')[0]; } }
        else m.textContent = x.j.error || 'Something went wrong. Please try again.';
      }).catch(function () { btn.disabled = false; m.textContent = 'Network problem. Please try again.'; });
    };
  });

  function checkout(btn, labelEl, msgId, email) {
    var label = labelEl.textContent; btn.disabled = true; labelEl.textContent = 'Opening secure checkout…'; say('', 0, msgId);
    post('/api/checkout', { email: email, answers: A }).then(function (x) {
      if (x.ok && x.j.url) { location.href = x.j.url; return; }
      if (x.status === 401) { me = null; renderUnlock(); }
      say(x.j.message || x.j.error || 'Something went wrong. Please try again.', 0, msgId);
      btn.disabled = false; labelEl.textContent = label;
    }).catch(function () { say('Network problem. Please try again.', 0, msgId); btn.disabled = false; labelEl.textContent = label; });
  }
  $('btnPay').onclick = function () { checkout(this, $('payLabel'), 'payMsg'); };
  $('payForm').onsubmit = function (e) {
    e.preventDefault();
    var email = $('email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('Please enter a valid email address.', 0, 'payMsgLegacy'); $('email').focus(); return; }
    checkout($('btnPayLegacy'), $('btnPayLegacy').querySelector('span'), 'payMsgLegacy', email);
  };
  $('btnCredit').onclick = function () {
    var btn = this; btn.disabled = true; btn.textContent = 'Unlocking…';
    post('/api/unlock-credit', { answers: A }).then(function (x) {
      if (x.ok && x.j.url) { location.href = x.j.url; return; }
      btn.disabled = false; btn.textContent = creditLabel();
      say(x.j.error || 'Something went wrong. Please try again.');
      loadMe();
    }).catch(function () { btn.disabled = false; btn.textContent = creditLabel(); say('Network problem. Please try again.'); });
  };
  $('btnDemo').onclick = function () {
    fetch('/api/demo-unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: A }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (j.url) location.href = j.url; });
  };
  $('btnRestart').onclick = function () { A = {}; save(); photoUrl = null; setMode('idle'); show('vCapture'); };
  window.addEventListener('pagehide', stopCam);

  // Returning from a cancelled / failed checkout: jump straight to the preview.
  var qs = new URLSearchParams(location.search);
  if ((qs.get('payment') || qs.get('cancelled')) && A.shape) { finishQuiz(); }
  show('vCapture');
})();
