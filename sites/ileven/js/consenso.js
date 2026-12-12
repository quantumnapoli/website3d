/* Consenso ai cookie (script classico, nel <head> subito dopo il banner GetTerms).
   - Google Tag Manager, e con lui Google Analytics, si carica SOLO dopo il "sì" alle statistiche:
     prima del consenso il sito non fa nessuna richiesta verso Google.
   - Il banner si chiude anche con la X: equivale a "Rifiuta tutto", restano solo i cookie tecnici.
   - Se il consenso viene revocato, i cookie di Analytics già scritti vengono cancellati. */
(function () {
  'use strict';
  var GTM = 'GTM-5NMJSS85';
  var KEY = 'getterms_cookie_consent';

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  // Consent Mode v2: tutto negato finché la persona non sceglie
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied',
    security_storage: 'granted',
  });

  function saved() {
    try { var c = JSON.parse(localStorage.getItem(KEY)); return (c && c.cookie_preferences) || null; } catch (e) { return null; }
  }

  // cancella i cookie di Google Analytics (_ga, _ga_XXXX, _gid) su tutti i livelli del dominio
  function clearGA() {
    var names = document.cookie.split(';').map(function (s) { return s.split('=')[0].trim(); })
      .filter(function (n) { return /^(_ga|_gid|_gat)/.test(n); });
    var parts = location.hostname.split('.'), doms = [''];
    for (var i = 0; i < parts.length - 1; i++) doms.push('.' + parts.slice(i).join('.'));
    names.forEach(function (n) {
      doms.forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : ''); });
    });
  }

  var loaded = false;
  function loadGTM() {
    if (loaded) return;
    loaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM;
    document.head.appendChild(s);
  }

  function apply(p) {
    if (p && p.Analytics) { loadGTM(); return; }
    if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
    clearGA();
  }

  apply(saved());
  window.addEventListener('getterms:consent', function (e) {
    var d = e && e.detail;
    apply((d && d.preferences) || saved());
  });

  /* ---------------- la X del banner ---------------- */
  // la scheda del banner è già posizionata (fixed): la X si appoggia al suo angolo in alto a destra
  var CSS = '.gt-cookie-widget__content{padding-right:30px}'
    + '.ile-x{position:absolute;top:6px;right:6px;width:36px;height:36px;display:grid;place-items:center;padding:0;'
    + 'border:0;border-radius:2px;background:none;color:var(--gt-cookie-text,#eef1f5);font:300 22px/1 system-ui,sans-serif;'
    + 'cursor:pointer;opacity:.72;transition:opacity .2s}'
    + '.ile-x:hover{opacity:1}.ile-x:focus-visible{opacity:1;outline:2px solid var(--gt-cookie-button-bg,#e95a1a);outline-offset:1px}';

  function rejectButton(root) {
    var b = root.querySelector('[aria-label="Reject all cookies"]');
    if (b) return b;
    var all = root.querySelectorAll('.gt-cookie-widget button');
    for (var i = 0; i < all.length; i++) if (/rifiuta|reject/i.test(all[i].textContent)) return all[i];
    return null;
  }

  function addX(root) {
    var card = root.querySelector('.gt-cookie-widget');
    if (!card || card.querySelector('.ile-x') || !rejectButton(root)) return;
    if (!root.querySelector('style[data-ile-x]')) {
      var st = document.createElement('style');
      st.setAttribute('data-ile-x', '');
      st.textContent = CSS;
      root.appendChild(st);
    }
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'ile-x';
    x.setAttribute('aria-label', 'Chiudi senza accettare: restano solo i cookie tecnici');
    x.title = 'Chiudi senza accettare';
    x.textContent = '×';
    x.addEventListener('click', function () { var r = rejectButton(root); if (r) r.click(); });
    card.appendChild(x);
  }

  var watched = false;
  function watch() {
    if (watched) return true;
    var host = document.querySelector('cookie-widget-wrapper');
    if (!host || !host.shadowRoot) return false;
    watched = true;
    var root = host.shadowRoot;
    addX(root);
    // il banner si ridisegna (preferenze aperte e chiuse): la X va rimessa ogni volta
    new MutationObserver(function () { addX(root); }).observe(root, { childList: true, subtree: true });
    return true;
  }
  if (!watch()) {
    var mo = new MutationObserver(function () { if (watch()) mo.disconnect(); });
    var start = function () { mo.observe(document.documentElement, { childList: true, subtree: true }); watch() && mo.disconnect(); };
    if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
  }
})();
