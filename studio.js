/* Asset Studio v0.3 extension: logo in pack, image placement, extra layouts. Loads after the main script. */
(function () {
  var _origDraw = drawAsset, _origRender = renderEditor, _origSwitch = switchPack;
  var NEW = { photo: 1, thumb: 1, quote: 1, split: 1 };
  Object.assign(S, { imgZoom: 1, imgFx: 0.5, imgFy: 0.5, scrim: 70, logoOn: true, logoPos: 'tr', logoSize: 100, logoTone: 'orig', imgMode: 'bg', cutScale: 100, cutX: 50, cutY: 100, cutSrc: null });

  /* ---------- colour helpers ---------- */
  function lum(h) {
    h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h.slice(0, 6), 16); if (isNaN(n)) n = 0;
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  }
  function cr(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function tones(P) { return lum(P.ink) <= lum(P.paper) ? { dark: P.ink, light: P.paper } : { dark: P.paper, light: P.ink }; }
  function accentOn(bg, P, fb) { return [P.accent, P.accent2, fb].filter(Boolean).find(function (c) { return cr(c, bg) >= 3; }) || fb; }

  /* ---------- logo ---------- */
  var logoCache = {};
  function logoImg(p) {
    var d = p && p.logo;
    if (typeof d !== 'string' || d.length > 2500000 || !/^data:image\/(png|jpeg|webp);base64,/.test(d)) return null;
    var e = logoCache[d];
    if (!e) { e = logoCache[d] = { img: new Image(), ok: false }; e.img.onload = function () { e.ok = true; refresh(); }; e.img.src = d; }
    return e.ok ? e.img : null;
  }
  function drawLogo(img, x, y, w, h, tone, P) {
    if (tone === 'orig') { ctx.drawImage(img, x, y, w, h); return; }
    var t = document.createElement('canvas'); t.width = img.naturalWidth || img.width; t.height = img.naturalHeight || img.height;
    var g = t.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in';
    var tn = tones(P); g.fillStyle = tone === 'light' ? tn.light : tn.dark; g.fillRect(0, 0, t.width, t.height);
    ctx.drawImage(t, x, y, w, h);
  }
  function M(fmt, W, H) {
    var u = Math.min(W / 1080, H / 540), sf = fmt.safe || {}, m = Math.round(92 * u);
    return { u: u, L: Math.max(m, sf.l || 0), R: W - Math.max(m, sf.r || 0), T: Math.max(m, sf.t || 0), B: H - Math.max(m, sf.b || 0) };
  }
  function overlayLogo(fmt, p, W, H, area) {
    if (!S.logoOn) return; var img = logoImg(p); if (!img) return;
    var k = M(fmt, W, H);
    if (area) { var pd = 48 * k.u; k.L = area.x0 + pd; k.R = area.x1 - pd; k.T = area.y0 + pd; k.B = area.y1 - pd; }
    var ar = (img.naturalWidth || img.width) / (img.naturalHeight || img.height) || 1;
    var h = (S.logoSize / 100) * 110 * k.u, w = h * ar, cap = (k.R - k.L) * 0.4;
    if (w > cap) { w = cap; h = w / ar; }
    var x = S.logoPos.charAt(1) === 'l' ? k.L : k.R - w, y = S.logoPos.charAt(0) === 't' ? k.T : k.B - h;
    drawLogo(img, x, y, w, h, S.logoTone, p.colors);
  }

  /* ---------- image placement ---------- */
  function coverRect(img, x, y, w, h, bw) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var k = Math.max(w / iw, h / ih) * S.imgZoom, dw = iw * k, dh = ih * k;
    if (bw) ctx.filter = 'grayscale(1)';
    ctx.drawImage(img, x - (dw - w) * S.imgFx, y - (dh - h) * S.imgFy, dw, dh);
    ctx.filter = 'none'; ctx.restore();
  }
  window.drawCover = function (img, W, H, bw) { coverRect(img, 0, 0, W, H, bw); };

  /* ---------- cut-out (transparent PNG as a subject layer) ---------- */
  function cutOn() { return S.imgMode === 'cut' && !!S.cutSrc; }
  function prepCut(img) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(1, 2400 / Math.max(iw, ih));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
    var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
    var d; try { d = g.getImageData(0, 0, c.width, c.height).data; } catch (e) { return { cv: c, alpha: false }; }
    var x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, soft = false, x, y, a;
    for (y = 0; y < c.height; y++) for (x = 0; x < c.width; x++) {
      a = d[(y * c.width + x) * 4 + 3]; if (a < 250) soft = true;
      if (a > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (!soft || x1 < 0) return { cv: c, alpha: false };
    var w = x1 - x0 + 1, h = y1 - y0 + 1, t = document.createElement('canvas'); t.width = w; t.height = h;
    t.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h); return { cv: t, alpha: true };
  }
  function cutLayer(W, H, area) {
    if (!cutOn()) return; var a = area || (H > W * 1.1 ? { x0: 0, y0: 0, x1: W, y1: H * 0.62 } : { x0: W * 0.45, y0: 0, x1: W, y1: H }), bw = a.x1 - a.x0, bh = a.y1 - a.y0, im = S.cutSrc;
    var k = Math.min(bw / im.width, bh / im.height) * (S.cutScale / 100), w = im.width * k, h = im.height * k;
    var x = a.x0 + (bw - w) * (S.cutX / 100), y = a.y0 + (bh - h) * (S.cutY / 100);
    ctx.save(); if (S.bw) ctx.filter = 'grayscale(1)'; ctx.drawImage(im, x, y, w, h); ctx.filter = 'none'; ctx.restore();
  }
  function withUnderlay(fn, W, H) {
    var proto = CanvasRenderingContext2D.prototype, orig = proto.fillRect, done = false;
    proto.fillRect = function (x, y, w, h) {
      orig.call(this, x, y, w, h);
      if (!done && x === 0 && y === 0 && w === W && h === H) { done = true; proto.fillRect = orig; cutLayer(W, H, null); }
    };
    try { fn(); } finally { proto.fillRect = orig; }
  }

  /* ---------- renderer ---------- */
  function setup(cv, fmt, o) {
    var W = fmt.w, H = fmt.h, sc = o.scale || 1;
    cv.width = Math.max(1, Math.round(W * sc)); cv.height = Math.max(1, Math.round(H * sc));
    ctx = cv.getContext('2d'); ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); ctx.textBaseline = 'alphabetic';
    return { W: W, H: H };
  }
  function guides(o, k) {
    if (!o.guides) return; ctx.save(); ctx.setLineDash([14 * k.u, 10 * k.u]); ctx.lineWidth = Math.max(2, 3 * k.u); ctx.strokeStyle = '#FF3B30';
    ctx.strokeRect(k.L, k.T, k.R - k.L, k.B - k.T); ctx.restore();
  }
  function fonts(p) { return { HF: fam(p.fonts.head), BF: fam(p.fonts.body), wt: p.rules.headWeight || 800 }; }

  function drawPhoto(cv, fmt, p, c, o, thumb) {
    var d = setup(cv, fmt, o), W = d.W, H = d.H, k = M(fmt, W, H), u = k.u, F = fonts(p), P = p.colors, tn = tones(P);
    var label = (c.label || '').trim(), handle = (c.handle || '').trim(), headline = (c.headline || '').trim() || ' ';
    ctx.fillStyle = tn.dark; ctx.fillRect(0, 0, W, H);
    if (o.image) coverRect(o.image, 0, 0, W, H, o.bw); else { ctx.fillStyle = hexA(tn.light, 0.1); ctx.fillRect(0, 0, W, H); }
    var s = S.scrim / 100, horiz = thumb || W / H > 1.6, g;
    ctx.fillStyle = hexA(tn.dark, 0.12 * s); ctx.fillRect(0, 0, W, H);
    if (horiz) { g = ctx.createLinearGradient(0, 0, W * 0.85, 0); g.addColorStop(0, hexA(tn.dark, Math.min(1, 0.95 * s + 0.05))); g.addColorStop(1, hexA(tn.dark, 0)); }
    else { g = ctx.createLinearGradient(0, H * 0.3, 0, H); g.addColorStop(0, hexA(tn.dark, 0)); g.addColorStop(1, hexA(tn.dark, Math.min(1, 0.95 * s + 0.05))); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    cutLayer(W, H, horiz ? { x0: W * 0.38, y0: 0, x1: W, y1: H } : null);
    var txt = tn.light, acc = accentOn(tn.dark, P, tn.light), compact = (k.B - k.T) < 420 * u;
    var boxW = (k.R - k.L) * (thumb ? 0.62 : 1);
    if (label) spaced(P && p.rules.labelCase === 'upper' ? label.toUpperCase() : label, k.L, k.T + 22 * u, hexA(txt, 0.85), 26 * u, 500, F.HF, 5 * u);
    if (handle) spaced(handle, k.L, k.B, hexA(txt, 0.8), 28 * u, 500, F.BF, 0);
    var headTop = k.T + (compact ? 48 : 100) * u, headBot = k.B - (compact ? 44 : 80) * u, zoneH = Math.max(10, headBot - headTop), lh = thumb ? 0.98 : 1.02;
    var f = fit(headline, c.accent, boxW, zoneH, (thumb ? 200 : (H / W > 1.6 ? 150 : 132)) * u, 36 * u, lh, F.wt, F.HF);
    setFont(F.wt, f.size, F.HF); ctx.letterSpacing = (-f.size * 0.02) + 'px';
    var bh = f.lines.length * f.size * lh, y0 = horiz ? headTop + (zoneH - bh) / 2 + f.size * 0.86 : headBot - bh + f.size * 0.86;
    drawLines(f.lines, k.L, y0, f.size, lh, txt, acc, p.rules.underlineAccent !== false || acc === txt);
    ctx.letterSpacing = '0px'; guides(o, k);
  }

  function drawQuote(cv, fmt, p, c, o) {
    var d = setup(cv, fmt, o), W = d.W, H = d.H, k = M(fmt, W, H), u = k.u, F = fonts(p), P = p.colors;
    var dark = o.theme !== 'light', bg = dark ? P.ink : P.paper, fg = dark ? P.paper : P.ink, acc = (o.accentKey === 'accent2' && !dark) ? P.accent2 : P.accent;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    if (o.image) { coverRect(o.image, 0, 0, W, H, o.bw); ctx.fillStyle = hexA(bg, dark ? 0.7 : 0.85); ctx.fillRect(0, 0, W, H); }
    cutLayer(W, H, H > W * 1.1 ? { x0: 0, y0: H * 0.42, x1: W, y1: H } : { x0: W * 0.5, y0: 0, x1: W, y1: H });
    var label = (c.label || '').trim(), handle = (c.handle || '').trim(), quote = (c.headline || '').trim() || ' ';
    var boxH = k.B - k.T, ms = Math.min(300 * u, boxH * 0.34);
    setFont(F.wt, ms, F.HF); ctx.fillStyle = acc; ctx.fillText('\u201C', k.L - ms * 0.04, k.T + ms * 0.78);
    var top = k.T + ms * 0.78 + 20 * u, bot = k.B - (label ? 100 : 60) * u, zoneH = Math.max(10, bot - top);
    var f = fit(quote, c.accent, k.R - k.L, zoneH, 104 * u, 30 * u, 1.08, F.wt, F.HF);
    setFont(F.wt, f.size, F.HF); ctx.letterSpacing = (-f.size * 0.015) + 'px';
    drawLines(f.lines, k.L, top + f.size * 0.86, f.size, 1.08, fg, acc, false); ctx.letterSpacing = '0px';
    if (label) { setFont(700, 32 * u, F.BF); ctx.fillStyle = fg; ctx.fillText(label, k.L, k.B - 34 * u); }
    if (handle) spaced(handle, k.L, k.B, P.gray, 26 * u, 500, F.BF, 0);
    guides(o, k);
  }

  function drawSplit(cv, fmt, p, c, o) {
    var d = setup(cv, fmt, o), W = d.W, H = d.H, k = M(fmt, W, H), u = k.u, F = fonts(p), P = p.colors;
    var dark = o.theme !== 'light', bg = dark ? P.ink : P.paper, fg = dark ? P.paper : P.ink, acc = (o.accentKey === 'accent2' && !dark) ? P.accent2 : P.accent;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var wide = W / H > 1.25, ix = 0, iy = 0, iw = wide ? W / 2 : W, ih = wide ? H : Math.round(H * 0.46);
    if (o.image) coverRect(o.image, ix, iy, iw, ih, o.bw); else { ctx.fillStyle = hexA(fg, 0.1); ctx.fillRect(ix, iy, iw, ih); }
    cutLayer(W, H, { x0: ix, y0: iy, x1: ix + iw, y1: iy + ih });
    var pad = Math.round(64 * u), tx = (wide ? W / 2 : 0) + (wide ? pad : k.L), tw = (wide ? W / 2 : W) - (wide ? 2 * pad : k.L + (W - k.R));
    var ty = wide ? k.T : ih + pad * 0.9, tb = k.B;
    var label = (c.label || '').trim(), handle = (c.handle || '').trim(), body = (c.body || '').trim();
    if (label) spaced(p.rules.labelCase === 'upper' ? label.toUpperCase() : label, tx, ty + 22 * u, P.gray, 24 * u, 500, F.HF, 5 * u);
    if (handle) spaced(handle, tx, tb, P.gray, 26 * u, 500, F.BF, 0);
    var top = ty + 62 * u, bot = tb - 56 * u, zoneH = Math.max(10, bot - top);
    var f = fit((c.headline || '').trim() || ' ', c.accent, tw, body ? zoneH * 0.62 : zoneH, 110 * u, 30 * u, 1.02, F.wt, F.HF);
    setFont(F.wt, f.size, F.HF); ctx.letterSpacing = (-f.size * 0.02) + 'px';
    drawLines(f.lines, tx, top + f.size * 0.86, f.size, 1.02, fg, acc, p.rules.underlineAccent !== false); ctx.letterSpacing = '0px';
    if (body) {
      var bs = 32 * u; setFont(400, bs, F.BF); var ls = wrap(tokenise(body, ''), tw), hh = f.lines.length * f.size * 1.02;
      ctx.fillStyle = hexA(fg, 0.78); ls.forEach(function (l, i) { ctx.fillText(l.map(function (x) { return x.w; }).join(' '), tx, top + hh + 26 * u + bs + i * bs * 1.4); });
    }
    guides(o, k);
  }

  window.drawAsset = function (cv, fmt, p, c, o) {
    var lay = o.layout || fmt.layout || 'statement', W = fmt.w, H = fmt.h;
    if (cutOn()) o = Object.assign({}, o, { image: null });
    if (NEW[lay]) {
      if (lay === 'photo') drawPhoto(cv, fmt, p, c, o, false);
      else if (lay === 'thumb') drawPhoto(cv, fmt, p, c, o, true);
      else if (lay === 'quote') drawQuote(cv, fmt, p, c, o);
      else drawSplit(cv, fmt, p, c, o);
      overlayLogo(fmt, p, W, H, lay === 'split' ? (W / H > 1.25 ? { x0: 0, y0: 0, x1: W / 2, y1: H } : { x0: 0, y0: 0, x1: W, y1: Math.round(H * 0.46) }) : null); return;
    }
    if (lay === 'mark' && logoImg(p)) {
      setup(cv, fmt, o); var P = p.colors, dark = o.theme !== 'light';
      ctx.fillStyle = dark ? P.ink : P.paper; ctx.fillRect(0, 0, W, H);
      var img = logoImg(p), ar = (img.naturalWidth || img.width) / (img.naturalHeight || img.height) || 1, m = Math.min(W, H) * 0.56, w = ar >= 1 ? m : m * ar, h = ar >= 1 ? m / ar : m;
      drawLogo(img, (W - w) / 2, (H - h) / 2, w, h, S.logoTone, P); return;
    }
    if (cutOn()) withUnderlay(function () { _origDraw(cv, fmt, p, c, o); }, W, H); else _origDraw(cv, fmt, p, c, o);
    overlayLogo(fmt, p, W, H);
  };
  window.renderEditor = function () {
    _origRender(); var l = effLayout(fmtById(S.formatId)); $('bodyWrap').style.display = (l === 'text' || l === 'split') ? '' : 'none';
  };

  /* ---------- UI ---------- */
  $('layoutSel').insertAdjacentHTML('beforeend',
    '<option value="photo">Photo cover: image full bleed, headline on scrim</option>' +
    '<option value="thumb">Thumbnail: big headline left, image right</option>' +
    '<option value="quote">Quote: large quote mark and text</option>' +
    '<option value="split">Split: image and text side by side</option>');
  var q = document.querySelector('.brand small'); if (q) q.textContent = 'v0.3';

  var box = document.createElement('div');
  box.innerHTML =
    '<label>Image mode</label><div class="seg" id="imgMode"><button data-v="bg" aria-pressed="true">Background photo</button><button data-v="cut" aria-pressed="false">Cut-out (PNG)</button></div>' +
    '<div class="hint" id="imgModeHint">Upload any image with Add background image. A PNG with a transparent background switches to Cut-out automatically. Images are never saved in the brand pack.</div>' +
    '<div id="cutCtl" hidden><label>Cut-out size</label><input type="range" id="cutScale" min="20" max="200" step="1" value="100">' +
    '<div class="row"><div><label>Left / right</label><input type="range" id="cutX" min="0" max="100" step="1" value="50"></div>' +
    '<div><label>Up / down</label><input type="range" id="cutY" min="0" max="100" step="1" value="100"></div></div></div>' +
    '<div id="bgCtl"><label>Image zoom</label><input type="range" id="imgZoom" min="1" max="3" step="0.05" value="1">' +
    '<div class="row"><div><label>Focus left / right</label><input type="range" id="imgFx" min="0" max="1" step="0.01" value="0.5"></div>' +
    '<div><label>Focus up / down</label><input type="range" id="imgFy" min="0" max="1" step="0.01" value="0.5"></div></div></div>' +
    '<label>Scrim strength (photo and thumbnail layouts)</label><input type="range" id="scrim" min="0" max="100" step="1" value="70">' +
    '<h2>Logo</h2>' +
    '<div class="row"><button class="btn" id="logoPick">Add logo</button><button class="btn ghost" id="logoClear">Remove</button></div>' +
    '<input type="file" id="logoFile" accept="image/*" hidden>' +
    '<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="logoOn" checked> Show logo</label>' +
    '<label>Position</label><div class="seg" id="logoPos"><button data-v="tl" aria-pressed="false">Top left</button><button data-v="tr" aria-pressed="true">Top right</button><button data-v="bl" aria-pressed="false">Bottom left</button><button data-v="br" aria-pressed="false">Bottom right</button></div>' +
    '<label>Size</label><input type="range" id="logoSize" min="40" max="240" step="5" value="100">' +
    '<label>Colour</label><div class="seg" id="logoTone"><button data-v="orig" aria-pressed="true">Original</button><button data-v="light" aria-pressed="false">Light</button><button data-v="dark" aria-pressed="false">Dark</button></div>' +
    '<div class="hint" id="logoHint">Saved inside the brand pack, so it travels with the exported file. A PNG with a transparent background works best.</div>';
  var dl = $('download'); dl.parentNode.insertBefore(box, dl);
  box.querySelectorAll('input[type=range]').forEach(function (r) { r.style.padding = '0'; r.style.border = '0'; });

  function bind(id, key, num) { $(id).oninput = function (e) { S[key] = num ? +e.target.value : e.target.value; refresh(); }; }
  bind('imgZoom', 'imgZoom', 1); bind('imgFx', 'imgFx', 1); bind('imgFy', 'imgFy', 1); bind('scrim', 'scrim', 1); bind('logoSize', 'logoSize', 1); bind('cutScale', 'cutScale', 1); bind('cutX', 'cutX', 1); bind('cutY', 'cutY', 1);
  $('logoOn').onchange = function (e) { S.logoOn = e.target.checked; refresh(); };
  function seg(id, key) {
    document.querySelectorAll('#' + id + ' button').forEach(function (b) {
      b.onclick = function () { S[key] = b.dataset.v; document.querySelectorAll('#' + id + ' button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); refresh(); };
    });
  }
  seg('logoPos', 'logoPos'); seg('logoTone', 'logoTone');
  function syncMode() {
    document.querySelectorAll('#imgMode button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === S.imgMode); });
    $('cutCtl').hidden = S.imgMode !== 'cut'; $('bgCtl').hidden = S.imgMode === 'cut';
    $('cutScale').value = S.cutScale; $('cutX').value = S.cutX; $('cutY').value = S.cutY;
  }
  function setMode(m) {
    S.imgMode = m; S.bw = (m === 'bg'); $('bw').checked = S.bw;
    if (m === 'cut') { S.cutScale = 100; S.cutX = 50; S.cutY = 100; } syncMode(); refresh();
  }
  document.querySelectorAll('#imgMode button').forEach(function (b) { b.onclick = function () { setMode(b.dataset.v); }; });
  $('imgFile').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return; var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      var r = prepCut(im); URL.revokeObjectURL(url); S.cutSrc = r.cv; setMode(r.alpha ? 'cut' : 'bg');
      $('imgModeHint').textContent = r.alpha ? 'Transparent PNG detected: placed as a cut-out and trimmed to the subject. Switch to Background photo to fill the frame instead.' : 'No transparency found: used as a background photo. Cut-out mode will place it as a rectangle.';
    };
    im.onerror = function () { URL.revokeObjectURL(url); }; im.src = url;
  });
  $('imgClear').addEventListener('click', function () { S.cutSrc = null; S.imgMode = 'bg'; S.bw = true; $('bw').checked = true; syncMode(); });
  $('imgClear').addEventListener('click', function () { S.imgZoom = 1; S.imgFx = 0.5; S.imgFy = 0.5; $('imgZoom').value = 1; $('imgFx').value = 0.5; $('imgFy').value = 0.5; });

  function syncLogoUI() { var has = !!(pack().logo && logoImg(pack()) !== undefined && pack().logo); $('logoClear').disabled = !has; $('logoClear').style.opacity = has ? 1 : 0.4; $('logoPick').textContent = has ? 'Replace logo' : 'Add logo'; }
  $('logoPick').onclick = function () { $('logoFile').click(); };
  $('logoClear').onclick = function () { delete pack().logo; save(); syncLogoUI(); refresh(); };
  $('logoFile').onchange = function (e) {
    var f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 8 * 1024 * 1024) { alert('That file is over 8 MB. Use a smaller logo.'); return; }
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      var iw = im.naturalWidth || 300, ih = im.naturalHeight || 300, k = Math.min(1, 600 / Math.max(iw, ih)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(iw * k)); cv.height = Math.max(1, Math.round(ih * k));
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      var data = cv.toDataURL('image/png');
      if (data.length > 2000000) { alert('That logo is too detailed to store. Try a simpler or smaller file.'); return; }
      pack().logo = data; save(); syncLogoUI(); refresh();
    };
    im.onerror = function () { URL.revokeObjectURL(url); alert('Could not read that image. Try PNG, JPG or WebP.'); };
    im.src = url;
  };
  window.switchPack = async function (id) { await _origSwitch(id); syncLogoUI(); };
  $('packSel').onchange = function (e) { switchPack(e.target.value); };
  $('imgPick').textContent = 'Add image (PNG, JPG, WebP)'; syncMode();
  syncLogoUI(); refresh();

  /* ---------- keep the guide accurate ---------- */
  try {
    var g = document.querySelector('dialog.guide');
    if (g) {
      g.querySelectorAll('li').forEach(function (li) {
        if (/No logo upload yet/.test(li.textContent)) li.innerHTML = '<b>Logos</b> are saved inside the brand pack. Very large or very detailed logos may not store.';
      });
      var warn = g.querySelector('ul.warn');
      if (warn) warn.insertAdjacentHTML('beforeend', '<li><b>A logo travels with the pack.</b> If you export a pack and send it, the logo goes with it. Only add logos you have the right to use.</li>');
      var tests = Array.prototype.filter.call(g.querySelectorAll('h2'), function (h) { return /What to test/.test(h.textContent); })[0];
      if (tests && tests.nextElementSibling) tests.nextElementSibling.insertAdjacentHTML('beforeend',
        '<li>Upload a transparent PNG (a person or product cut-out): it should switch to Cut-out and sit on the brand colour.</li><li>Add your logo, then try all four layouts: photo cover, thumbnail, quote and split.</li>');
    }
  } catch (e) {}
})();
