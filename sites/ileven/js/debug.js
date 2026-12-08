/* Diagnostica su dispositivo vero: si accende solo con ?debug nell'indirizzo (la carica lo script in testa).
   Mostra in alto lo stato del video del prologo, le misure dello schermo e gli errori JS, per leggerli da uno
   screenshot su telefoni dove non si può aprire la console (Safari su iPhone). */
(function () {
  var errs = [];
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window) errs.push('risorsa non caricata: ' + ((t.currentSrc || t.src || t.href || t.tagName) + '').replace(/^https?:\/\//, '').slice(0, 60));
    else errs.push((e.message || 'errore') + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno);
  }, true);
  window.addEventListener('unhandledrejection', function (e) { errs.push('promise: ' + (e.reason && (e.reason.name + ' ' + e.reason.message) || e.reason)); });
  function r(el) { if (!el) return '-'; var b = el.getBoundingClientRect(); return Math.round(b.left) + ',' + Math.round(b.top) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height); }
  function draw() {
    var box = document.getElementById('ile-dbg');
    if (!box) {
      box = document.createElement('pre');
      box.id = 'ile-dbg';
      box.style.cssText = 'position:fixed;left:6px;right:6px;top:env(safe-area-inset-top,0);z-index:99999;margin:0;padding:8px;background:rgba(0,0,0,.82);color:#9f9;font:11px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;pointer-events:none';
      document.body.appendChild(box);
    }
    var v = document.querySelector('[data-prologue-video]'), p = document.querySelector('[data-prologue]'), I = window.__ileDbg || {};
    var vv = window.visualViewport;
    var cue = document.querySelector('.prologue__cue');
    var lines = [
      navigator.userAgent.replace(/^Mozilla\/5.0 /, '').slice(0, 120),
      'win ' + innerWidth + 'x' + innerHeight + (vv ? ' vv ' + Math.round(vv.width) + 'x' + Math.round(vv.height) + ' s' + vv.scale.toFixed(2) : '') + ' dpr ' + devicePixelRatio + ' scrollY ' + Math.round(scrollY),
      'html: ' + document.documentElement.className,
      'prologo ' + r(p) + ' vis=' + (p ? getComputedStyle(p).visibility : '-') + ' mask=' + (p ? (p.style.webkitMaskImage || p.style.maskImage ? 'si' : 'no') : '-'),
      'video ' + r(v),
      v ? 'rs=' + v.readyState + ' ns=' + v.networkState + ' err=' + (v.error ? v.error.code : '-') + ' paused=' + v.paused + ' t=' + v.currentTime.toFixed(2) + '/' + (v.duration || 0).toFixed(2) + ' vw=' + v.videoWidth + 'x' + v.videoHeight + ' seeking=' + v.seeking : 'nessun video',
      v ? 'src=' + (v.currentSrc || v.src || '-').split('/').pop() + ' poster=' + (v.poster || '-').split('/').pop() : '',
      'play(): ' + (I.play || 'non chiamato') + '  st=' + (I.st && I.st() ? I.st().progress.toFixed(3) : '-') + '  cue op=' + (cue ? getComputedStyle(cue).opacity : '-'),
      'errori: ' + (errs.length ? errs.slice(-4).join(' | ') : 'nessuno'),
    ];
    box.textContent = lines.join('\n');
  }
  document.addEventListener('DOMContentLoaded', function () { draw(); setInterval(draw, 400); });
})();
