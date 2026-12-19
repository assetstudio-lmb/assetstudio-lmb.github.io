/* Asset Studio: drag, scroll-zoom and arrow-key placement for the uploaded image. Loads after rmbg.js. */
(function () {
  var cv = $('c'); if (!cv) return;
  S.cutDX = S.cutDX || 0; S.cutDY = S.cutDY || 0;

  /* The cut-out is drawn by studio.js at a computed spot; shift it by the user's drag offset (fractions of the canvas). */
  var od = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (im, a, b, c, d) {
    if (arguments.length === 5 && im && im === S.cutSrc && (S.cutDX || S.cutDY)) {
      var t = this.getTransform(), W = this.canvas.width / t.a, H = this.canvas.height / t.d;
      return od.call(this, im, a + S.cutDX * W, b + S.cutDY * H, c, d);
    }
    return od.apply(this, arguments);
  };

  function cutActive() { return S.imgMode === 'cut' && !!S.cutSrc; }
  function hasImg() { return cutActive() || (S.imgMode !== 'cut' && !!S.image); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt() { return fmtById(S.formatId); }
  function bgBox(f) {
    var l = effLayout(f), W = f.w, H = f.h;
    if (l === 'split') return W / H > 1.25 ? { w: W / 2, h: H } : { w: W, h: Math.round(H * 0.46) };
    return { w: W, h: H };
  }
  function sync() {
    ['imgZoom', 'imgFx', 'imgFy', 'cutScale'].forEach(function (id) { if ($(id)) $(id).value = S[id]; });
  }
  function nudge(dx, dy) { /* dx, dy in logical pixels of the current format */
    var f = fmt(); if (!f) return;
    if (cutActive()) { S.cutDX += dx / f.w; S.cutDY += dy / f.h; return; }
    var im = S.image, bx = bgBox(f), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    var k = Math.max(bx.w / iw, bx.h / ih) * S.imgZoom, ox = iw * k - bx.w, oy = ih * k - bx.h;
    if (ox > 1) S.imgFx = clamp(S.imgFx - dx / ox, 0, 1);
    if (oy > 1) S.imgFy = clamp(S.imgFy - dy / oy, 0, 1);
    sync();
  }
  function zoomBy(factor) {
    if (cutActive()) S.cutScale = clamp(Math.round(S.cutScale * factor), 20, 200);
    else if (S.image) S.imgZoom = clamp(Math.round(S.imgZoom * factor * 100) / 100, 1, 3);
    sync();
  }

  var raf = 0;
  function redraw() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; renderEditor(); }); }

  var drag = null;
  cv.addEventListener('pointerdown', function (e) {
    if (!hasImg() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var r = cv.getBoundingClientRect(), f = fmt(); if (!f || !r.width) return;
    drag = { x: e.clientX, y: e.clientY, sx: f.w / r.width, sy: f.h / r.height };
    cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return;
    nudge((e.clientX - drag.x) * drag.sx, (e.clientY - drag.y) * drag.sy); drag.x = e.clientX; drag.y = e.clientY; redraw();
  });
  function end(e) { if (!drag) return; drag = null; cv.style.cursor = hasImg() ? 'grab' : ''; try { cv.releasePointerCapture(e.pointerId); } catch (x) {} refresh(); }
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  cv.addEventListener('wheel', function (e) {
    if (!hasImg()) return; e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.06 : 1 / 1.06); redraw();
    clearTimeout(cv._wt); cv._wt = setTimeout(refresh, 250);
  }, { passive: false });

  cv.tabIndex = 0;
  cv.addEventListener('keydown', function (e) {
    var m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!m || !hasImg()) return; var f = fmt(), step = (e.shiftKey ? 0.05 : 0.01);
    nudge(m[0] * step * f.w, m[1] * step * f.h); e.preventDefault(); redraw();
    clearTimeout(cv._kt); cv._kt = setTimeout(refresh, 250);
  });

  function state() { cv.style.cursor = hasImg() ? 'grab' : ''; cv.style.touchAction = hasImg() ? 'none' : ''; box.hidden = !hasImg(); }

  var box = document.createElement('div'); box.hidden = true;
  box.innerHTML = '<div class="hint" id="dragHint">Drag the image on the preview to place it. Scroll to zoom, or click the preview and use the arrow keys (Shift for bigger steps). Turn on Show safe zone to keep it clear of platform buttons. For a background photo, zoom in first so there is room to move.</div>' +
    '<div class="row"><button class="btn ghost" id="posReset">Reset position</button></div>';
  var anchor = $('imgModeHint'); if (anchor) anchor.insertAdjacentElement('afterend', box);
  $('posReset').onclick = function () {
    S.cutDX = 0; S.cutDY = 0; S.cutScale = 100; S.cutX = 50; S.cutY = 100; S.imgFx = 0.5; S.imgFy = 0.5; S.imgZoom = 1;
    ['cutX', 'cutY'].forEach(function (id) { if ($(id)) $(id).value = S[id]; }); sync(); refresh();
  };

  /* offsets belong to one placement: clear them when the image or the mode changes */
  document.querySelectorAll('#imgMode button').forEach(function (b) { b.addEventListener('click', function () { S.cutDX = 0; S.cutDY = 0; setTimeout(state, 0); }); });
  $('imgFile').addEventListener('change', function () { S.cutDX = 0; S.cutDY = 0; setTimeout(state, 600); setTimeout(state, 2000); });
  $('imgClear').addEventListener('click', function () { S.cutDX = 0; S.cutDY = 0; setTimeout(state, 0); });
  ['cutX', 'cutY'].forEach(function (id) { if ($(id)) $(id).addEventListener('input', function () { S.cutDX = 0; S.cutDY = 0; }); });
  var rr = window.renderEditor; window.renderEditor = function () { rr(); state(); };
  state();

  try {
    var g = document.querySelector('dialog.guide'), tests = g && Array.prototype.filter.call(g.querySelectorAll('h2'), function (h) { return /What to test/.test(h.textContent); })[0];
    if (tests && tests.nextElementSibling) tests.nextElementSibling.insertAdjacentHTML('beforeend', '<li>Add an image, then drag it on the preview and scroll to zoom. Turn on Show safe zone and place the subject inside it.</li>');
  } catch (e) {}
})();
