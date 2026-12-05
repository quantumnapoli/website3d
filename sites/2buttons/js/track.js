// 2Buttons — misurazione degli eventi del funnel.
// Gli eventi restano in questa pagina finché non c'è un consenso esplicito: solo allora vanno nel dataLayer
// (Google Tag Manager o equivalente, da collegare). Nessun cookie, nessun invio a terzi di default.
// Un consenso futuro si registra con: localStorage['2b-consent'] = 'granted' oppure l'evento window '2b:consent'.
const log = [];
const subs = new Set();
const consent = () => { try { return localStorage.getItem('2b-consent') === 'granted'; } catch { return false; } };

export function track(event, props = {}) {
  const ev = { event, ...props, mode: document.documentElement.dataset.mode, ts: Date.now() };
  log.push(ev);
  subs.forEach((f) => f(ev, log.length));
  if (consent()) (window.dataLayer = window.dataLayer || []).push(ev);
}
export const onTrack = (f) => subs.add(f);
export const events = () => log.slice();

window.addEventListener('2b:consent', () => {
  try { localStorage.setItem('2b-consent', 'granted'); } catch { /* storage non disponibile */ }
  window.dataLayer = window.dataLayer || [];
  log.forEach((e) => window.dataLayer.push(e));
});
// per i test: window.__2b.events()
window.__2b = Object.assign(window.__2b || {}, { events });
