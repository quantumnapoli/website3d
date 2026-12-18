// Google Analytics tramite Google Tag Manager (contenitore GTM-546CLR9S), solo dopo il consenso (rev. 33).
// Prima del "sì" ai cookie di analisi non parte nessuna richiesta verso Google: gtm.js si carica solo quando
// il banner GetTerms registra il consenso "Analytics" (subito, se il visitatore lo aveva già dato).
// Google Consent Mode v2: tutto negato di base, poi aggiornato con le scelte del banner a ogni cambio.
(function () {
  var ID = 'GTM-546CLR9S';
  var loaded = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  });

  function yes(p, k) { return !!p && (p[k] === true || p[k.toLowerCase()] === true); }
  function apply(p) {
    var ads = yes(p, 'Marketing') ? 'granted' : 'denied';
    gtag('consent', 'update', {
      analytics_storage: yes(p, 'Analytics') ? 'granted' : 'denied',
      ad_storage: ads, ad_user_data: ads, ad_personalization: ads,
    });
    if (yes(p, 'Analytics')) load();
  }
  function load() {
    if (loaded) return;
    loaded = true;
    gtag('js', new Date());
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + ID;
    document.head.appendChild(s);
  }

  // consenso già dato in una visita precedente (lo salva il banner GetTerms)
  try {
    var saved = JSON.parse(localStorage.getItem('getterms_cookie_consent') || 'null');
    if (saved && saved.cookie_preferences) apply(saved.cookie_preferences);
  } catch (e) { /* nessun consenso salvato */ }
  // consenso dato o cambiato adesso
  window.addEventListener('getterms:consent', function (e) {
    var d = e.detail || {};
    if (d.preferences) apply(d.preferences);
  });
})();
