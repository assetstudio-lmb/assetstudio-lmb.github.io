/* Asset Studio: background removal for uploaded images. Loads after studio.js. */
(function () {
  var hintEl = $('imgModeHint'); if (!hintEl) return;
  var RM = { full: null, quick: false };
  var HINT = 'AI works on people, products and busy backgrounds. The first run downloads a model (about 40 MB) once; your image never leaves your browser. Quick remove works offline on plain backgrounds.';

  var box = document.createElement('div'); box.hidden = true;
  box.innerHTML =
    '<div class="row"><button class="btn" id="rmAI">Remove background (AI)</button><button class="btn ghost" id="rmQuick">Quick remove</button></div>' +
    '<div id="rmTol" hidden><label>Quick remove strength</label><input type="range" id="rmTolR" min="2" max="80" step="1" value="28" style="padding:0;border:0"></div>' +
    '<div class="row"><button class="btn ghost" id="rmReset">Restore original</button></div>' +
    '<div class="hint" id="rmHint"></div>';
  hintEl.insertAdjacentElement('afterend', box);
  $('rmHint').textContent = HINT;

  function trim(c) {
    var g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, x, y;
    for (y = 0; y < c.height; y++) for (x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null; var t = document.createElement('canvas'); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
    t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height); return t;
  }
  function quickRemove(src, tol) {
    var k = Math.min(1, 1600 / Math.max(src.width, src.height)), W = Math.max(1, Math.round(src.width * k)), H = Math.max(1, Math.round(src.height * k));
    var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W, H);
    var im = g.getImageData(0, 0, W, H), d = im.data, i, x, y, buckets = {}, best = '', bn = 0, key;
    function edge(fn) { for (x = 0; x < W; x++) { fn(x, 0); fn(x, H - 1); } for (y = 1; y < H - 1; y++) { fn(0, y); fn(W - 1, y); } }
    edge(function (px, py) { i = (py * W + px) * 4; key = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); var b = buckets[key] || (buckets[key] = { n: 0, r: 0, g: 0, b: 0 }); b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; if (b.n > bn) { bn = b.n; best = key; } });
    var B = buckets[best], br = B.r / B.n, bg = B.g / B.n, bb = B.b / B.n, thr = tol * 2.2 + 6;
    function dist(j) { var a = d[j] - br, b = d[j + 1] - bg, e = d[j + 2] - bb; return Math.sqrt(a * a + b * b + e * e); }
    var gone = new Uint8Array(W * H), q = new Int32Array(W * H), qh = 0, qt = 0;
    function push(px, py) { var p = py * W + px; if (gone[p]) return; if (dist(p * 4) <= thr) { gone[p] = 1; q[qt++] = p; } }
    edge(push);
    while (qh < qt) { var p = q[qh++], px = p % W, py = (p - px) / W; if (px > 0) push(px - 1, py); if (px < W - 1) push(px + 1, py); if (py > 0) push(px, py - 1); if (py < H - 1) push(px, py + 1); }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var pp = y * W + x, j = pp * 4;
      if (gone[pp]) { d[j + 3] = 0; continue; }
      var near = (x > 0 && gone[pp - 1]) || (x < W - 1 && gone[pp + 1]) || (y > 0 && gone[pp - W]) || (y < H - 1 && gone[pp + W]);
      if (near) { var dd = dist(j); if (dd < thr * 1.6) d[j + 3] = Math.max(0, Math.min(255, Math.round(255 * (dd - thr * 0.6) / thr))); }
    }
    g.putImageData(im, 0, 0); return trim(c);
  }
  function toImg(blob) { return new Promise(function (res, rej) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); res(im); }; im.onerror = rej; im.src = u; }); }
  function toCanvas(img) { var c = document.createElement('canvas'); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height; c.getContext('2d').drawImage(img, 0, 0); return c; }

  function busy(on, msg) { ['rmAI', 'rmQuick', 'rmReset'].forEach(function (id) { $(id).disabled = on; $(id).style.opacity = on ? 0.5 : 1; }); if (msg) $('rmHint').textContent = msg; }
  function apply(cv, msg) {
    S.cutSrc = cv;
    if (S.imgMode !== 'cut') document.querySelector('#imgMode button[data-v="cut"]').click(); else refresh();
    busy(false, msg || HINT);
  }

  $('imgFile').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return; var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      var k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      RM.full = c; RM.quick = false; $('rmTol').hidden = true; box.hidden = false; busy(false, HINT);
    };
    im.onerror = function () { URL.revokeObjectURL(url); }; im.src = url;
  });
  $('imgClear').addEventListener('click', function () { RM.full = null; box.hidden = true; });

  $('rmQuick').onclick = function () {
    if (!RM.full) return; RM.quick = true; $('rmTol').hidden = false; busy(true, 'Removing background…');
    setTimeout(function () {
      try { var r = quickRemove(RM.full, +$('rmTolR').value); r ? apply(r, 'Quick remove works on plain backgrounds. Raise the strength if background is left; lower it if the subject is being eaten.') : busy(false, 'Nothing was left after removal. Lower the strength.'); }
      catch (e) { busy(false, 'Could not process that image.'); }
    }, 30);
  };
  var tmr = null;
  $('rmTolR').oninput = function () {
    if (!RM.quick || !RM.full) return; clearTimeout(tmr);
    tmr = setTimeout(function () { try { var r = quickRemove(RM.full, +$('rmTolR').value); if (r) { S.cutSrc = r; refresh(); } } catch (e) {} }, 120);
  };
  var lib = null;
  function loadAI() { return lib || (lib = import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm').catch(function (e) { lib = null; throw e; })); }
  $('rmAI').onclick = function () {
    if (!RM.full) return; RM.quick = false; $('rmTol').hidden = true; busy(true, 'Loading the background remover. The first run downloads the model, this can take a minute…');
    loadAI().then(function (m) {
      var fn = m.removeBackground || (m.default && m.default.removeBackground) || m.default;
      return new Promise(function (res) { RM.full.toBlob(res, 'image/png'); }).then(function (blob) {
        $('rmHint').textContent = 'Removing background…'; return fn(blob, { output: { format: 'image/png' } });
      });
    }).then(function (out) { return toImg(out); })
      .then(function (img) { var t = trim(toCanvas(img)); t ? apply(t, 'Done. Use Restore original to undo.') : busy(false, 'The remover found no subject. Try Quick remove.'); })
      .catch(function () { busy(false, 'Could not load the AI remover (it needs an internet connection). Use Quick remove, or remove the background elsewhere and upload the PNG.'); });
  };
  $('rmReset').onclick = function () {
    if (!RM.full) return; RM.quick = false; $('rmTol').hidden = true;
    var t = trim(RM.full); S.cutSrc = t || RM.full; refresh(); $('rmHint').textContent = HINT;
  };

  try {
    var g = document.querySelector('dialog.guide'), tests = g && Array.prototype.filter.call(g.querySelectorAll('h2'), function (h) { return /What to test/.test(h.textContent); })[0];
    if (tests && tests.nextElementSibling) tests.nextElementSibling.insertAdjacentHTML('beforeend', '<li>Upload a photo and press Remove background (AI). The first run downloads a model once, then it runs inside your browser.</li>');
  } catch (e) {}
})();
