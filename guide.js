/* Asset Studio: in-tool beta guide. Self-contained: adds a Guide button and a dialog. */
(function () {
  var SEEN = 'assetstudio.guideSeen', DATA = 'assetstudio.v2';

  var css = '\
dialog.guide{margin:auto;border:0;padding:0;max-width:720px;width:calc(100% - 32px);max-height:calc(100vh - 48px);background:#fff;color:#0A0A0A;font:400 15px/1.5 Inter,system-ui,sans-serif}\
dialog.guide::backdrop{background:rgba(10,10,10,.6)}\
.g-wrap{display:flex;flex-direction:column;max-height:calc(100vh - 48px)}\
.g-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:24px 28px 16px;border-bottom:1px solid #EDEDED}\
.g-head h1{font:800 26px/1.05 "League Spartan",sans-serif;letter-spacing:-.02em}\
.g-head p{color:#6B6B6B;font-size:13px;margin-top:6px}\
.g-x{border:1px solid #EDEDED;background:#fff;width:36px;height:36px;font-size:18px;cursor:pointer;flex:none}\
.g-x:hover{border-color:#0A0A0A}\
.g-body{overflow:auto;padding:8px 28px 8px}\
.g-body h2{font:500 11px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.18em;color:#6B6B6B;margin:26px 0 12px}\
.g-body ol,.g-body ul{padding-left:0;list-style:none}\
.g-body ol{counter-reset:s}\
.g-body ol li{counter-increment:s;display:grid;grid-template-columns:34px 1fr;gap:4px;padding:10px 0;border-bottom:1px solid #EDEDED}\
.g-body ol li:before{content:counter(s);font:800 18px/1.2 "League Spartan",sans-serif;color:#1F4FD8}\
.g-body ul li{padding:8px 0 8px 18px;border-bottom:1px solid #EDEDED;position:relative}\
.g-body ul li:before{content:"";position:absolute;left:0;top:17px;width:8px;height:2px;background:#0A0A0A}\
.g-body b{font-weight:500}\
.g-body .warn li:before{background:#1F4FD8}\
.g-foot{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:16px 28px;border-top:1px solid #EDEDED}\
.g-foot .sp{flex:1}\
.g-btn{padding:10px 14px;font:500 13px Inter,sans-serif;background:#fff;border:1px solid #0A0A0A;color:#0A0A0A;cursor:pointer}\
.g-btn:hover{background:#0A0A0A;color:#fff}\
.g-btn.ghost{border-color:#EDEDED;color:#6B6B6B}\
.g-btn.ghost:hover{border-color:#0A0A0A;background:#fff;color:#0A0A0A}\
.g-btn.pri{background:#1F4FD8;border-color:#1F4FD8;color:#fff}\
.g-btn.pri:hover{background:#0B1F3A;border-color:#0B1F3A}\
.g-btn.danger.armed{background:#0A0A0A;color:#fff}\
.g-badge{display:inline-block;font:500 11px/1 "League Spartan",sans-serif;letter-spacing:.14em;text-transform:uppercase;border:1px solid #1F4FD8;color:#1F4FD8;padding:4px 7px;margin-left:8px;vertical-align:middle}';

  var html = '\
<div class="g-wrap">\
 <div class="g-head"><div><h1>Asset Studio guide <span class="g-badge">Beta</span></h1>\
  <p>Make on-brand assets for any channel. Takes about 10 minutes to try.</p></div>\
  <button class="g-x" aria-label="Close guide" data-g="close">&times;</button></div>\
 <div class="g-body">\
  <h2>Quick start</h2>\
  <ol>\
   <li><div><b>Pick a brand pack</b> (top left). The starter pack is neutral. Press <b>Duplicate</b>, then open <b>Edit brand pack</b> at the bottom of the sidebar to set your colours, fonts and monogram.</div></li>\
   <li><div><b>Choose a format</b> from the Format list. There are 35, from Instagram and LinkedIn to YouTube and email. Leave Layout on Auto.</div></li>\
   <li><div><b>Write your content.</b> Label, headline, accent word(s) and handle. The accent word must appear in the headline, spelled the same, to be coloured.</div></li>\
   <li><div><b>Set the style.</b> Dark or light field, accent colour. Optional: add a background image.</div></li>\
   <li><div><b>Tick Show safe zone.</b> Keep anything important inside the red dashed line. Platforms cover or crop the area outside it.</div></li>\
   <li><div><b>Export.</b> Press <b>Download PNG</b> for this format. Or open the <b>Gallery</b> to see your content in every format, tick the ones you need, then press <b>Export as ZIP</b>.</div></li>\
  </ol>\
  <h2>Brand packs</h2>\
  <ul>\
   <li><b>Export</b> saves your pack as a <b>.brandpack.json</b> file. <b>Import</b> loads one. Send the file to someone to give them your brand system.</li>\
   <li>Missing a size? Use <b>Custom size</b>. Missing a whole format? Add it under <b>Request a format</b>. The note is saved in your pack.</li>\
   <li>Fonts: type the exact name from Google Fonts, for example <b>Playfair Display</b>. If a font does not load, check the spelling.</li>\
  </ul>\
  <h2>Use it safely</h2>\
  <ul class="warn">\
   <li><b>Your content stays on your device.</b> Text, images and exports are processed in your browser. The tool does not send them to a server.</li>\
   <li><b>What is saved:</b> your brand packs, custom sizes and format requests, in this browser only. Text and images are not saved and disappear when you reload.</li>\
   <li><b>Fonts come from Google Fonts.</b> Loading them tells Google your IP address and which fonts you use. Nothing else.</li>\
   <li><b>Client work:</b> only use a client&rsquo;s logo, images or brand system if they agreed to it.</li>\
   <li><b>Keep secrets out of packs.</b> Pack files and request notes are plain text and travel with the file. Do not write passwords, private details or unannounced launches in them.</li>\
   <li><b>Only import packs from people you trust.</b> A pack decides which fonts your browser loads.</li>\
   <li><b>Shared or work computer?</b> Press <b>Clear my data</b> below when you finish.</li>\
   <li><b>Check sizes before a launch.</b> Platform sizes were checked in December 2026 and platforms change them. Preview in the platform before you publish.</li>\
  </ul>\
  <h2>Known limits in this beta</h2>\
  <ul>\
   <li>No logo upload yet. The brand mark is a text monogram.</li>\
   <li>No AI features yet. Layouts follow fixed rules.</li>\
   <li>Black and white on images may not work in Safari.</li>\
   <li>Fonts need an internet connection. Exports are PNG only.</li>\
  </ul>\
  <h2>What to test</h2>\
  <ul>\
   <li>Make one asset for your own brand in three different formats.</li>\
   <li>Export the Gallery as a ZIP and open the files.</li>\
   <li>Export your pack, reload the page, and import it back.</li>\
   <li>Add a custom size and a format request.</li>\
  </ul>\
  <h2>Send feedback</h2>\
  <ul>\
   <li>Tell the person who sent you this link: <b>what you tried, what you expected, what happened</b>, plus your browser and device. A screenshot helps.</li>\
   <li>Say what was confusing. Anything you had to guess is a bug in the guide or the tool.</li>\
  </ul>\
 </div>\
 <div class="g-foot">\
  <button class="g-btn danger ghost" data-g="clear">Clear my data</button>\
  <span class="sp"></span>\
  <button class="g-btn pri" data-g="close">Start using the tool</button>\
 </div>\
</div>';

  var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  var dlg = document.createElement('dialog'); dlg.className = 'guide'; dlg.setAttribute('aria-label', 'Asset Studio guide'); dlg.innerHTML = html;
  document.body.appendChild(dlg);

  function open() { if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } dlg.querySelector('.g-body').scrollTop = 0; } }
  function close() { try { localStorage.setItem(SEEN, '1'); } catch (e) {} if (dlg.open) dlg.close(); }

  var armed = false, clearBtn = dlg.querySelector('[data-g=clear]');
  dlg.addEventListener('click', function (e) {
    var t = e.target.closest('[data-g]'); if (e.target === dlg) { close(); return; } if (!t) return;
    if (t.dataset.g === 'close') close();
    if (t.dataset.g === 'clear') {
      if (!armed) { armed = true; clearBtn.textContent = 'Click again to erase brand packs and settings'; clearBtn.classList.add('armed'); setTimeout(function () { armed = false; clearBtn.textContent = 'Clear my data'; clearBtn.classList.remove('armed'); }, 5000); return; }
      try { localStorage.removeItem(DATA); } catch (er) {}
      location.reload();
    }
  });
  dlg.addEventListener('close', function () { try { localStorage.setItem(SEEN, '1'); } catch (e) {} });

  // Guide button in the top bar
  var top = document.querySelector('.top'), sp = top && top.querySelector('.sp');
  var btn = document.createElement('button'); btn.className = 'btn ghost'; btn.id = 'guideBtn'; btn.textContent = 'Guide'; btn.setAttribute('aria-label', 'Open the user guide'); btn.onclick = open;
  if (top) top.appendChild(btn); else document.body.appendChild(btn);

  // Open automatically on a first visit, or with ?guide in the address
  var seen = false; try { seen = localStorage.getItem(SEEN) === '1'; } catch (e) {}
  if (!seen || /[?&]guide\b/.test(location.search)) open();
  window.AssetStudioGuide = { open: open };
})();
