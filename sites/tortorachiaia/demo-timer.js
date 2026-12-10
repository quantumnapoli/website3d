/* Conto alla rovescia del sito demo: badge fisso in basso a destra, schermata "demo scaduta" alla scadenza.
   La data di scadenza sta nell'attributo data-expires dello <script> in index.html.
   Script classico (non modulo): funziona anche se WebGL o il resto del sito non partono. */
(() => {
  const script = document.currentScript;
  const end = new Date(script && script.dataset.expires || '2026-12-17T23:59:59+01:00').getTime();
  if (!Number.isFinite(end)) return;

  const dateLabel = new Date(end).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' });
  const pad = (n) => String(n).padStart(2, '0');

  const css = document.createElement('style');
  css.textContent = `
.demo-timer{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:9000;
  display:flex;align-items:center;gap:10px;height:44px;padding:0 16px 0 12px;border-radius:999px;background:#0E0B0A;color:#F4EBDD;
  border:1.5px solid #F4EBDD;font:600 14px/1 'Barlow Condensed','Barlow',sans-serif;letter-spacing:.08em;text-transform:uppercase;
  box-shadow:0 6px 24px rgba(0,0,0,.28);pointer-events:none}
.demo-timer__tag{padding:5px 8px;border-radius:999px;background:#FFC144;color:#0E0B0A;font-weight:700;letter-spacing:.1em}
.demo-timer__t{font-variant-numeric:tabular-nums;text-transform:none;color:#FFC144;letter-spacing:.04em}
.demo-timer__dot{width:7px;height:7px;border-radius:50%;background:#BF2D3E;animation:demo-blink 1s steps(2,start) infinite}
@keyframes demo-blink{to{visibility:hidden}}
@media (max-width:640px){.demo-timer{height:38px;gap:7px;padding:0 12px 0 8px;font-size:12px}.demo-timer__long{display:none}}
@media (prefers-reduced-motion:reduce){.demo-timer__dot{animation:none}}
.demo-over{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;background:#0E0B0A;color:#F4EBDD;text-align:center}
.demo-over h2{margin:0 0 16px;font-family:'Bricolage Grotesque','Barlow Condensed',sans-serif;font-weight:800;font-stretch:75%;
  font-size:clamp(48px,9vw,120px);line-height:.9;text-transform:uppercase;color:#FFC144}
.demo-over p{margin:0 auto 28px;max-width:34ch;font:500 18px/1.5 'Barlow',sans-serif;color:#F4EBDD}
.demo-over a{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:999px;background:#BF2D3E;color:#F4EBDD;
  font:700 16px/1 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;text-decoration:none}
html.is-demo-over,html.is-demo-over body{overflow:hidden!important}`;
  document.head.appendChild(css);

  function expire() {
    document.documentElement.classList.add('is-demo-over');
    if (document.querySelector('.demo-over')) return;
    const o = document.createElement('div');
    o.className = 'demo-over';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-labelledby', 'demo-over-t');
    o.innerHTML = `<div><h2 id="demo-over-t">Demo scaduta</h2>
      <p>Questo concept era visibile fino al ${dateLabel}. Per i panini veri c'è il sito ufficiale di Tortora.</p>
      <a href="https://www.tortorachiaia.com/" rel="noopener">Vai al sito ufficiale</a></div>`;
    document.body.appendChild(o);
    const t = document.querySelector('.demo-timer');
    if (t) t.remove();
  }

  function mount() {
    if (Date.now() >= end) { expire(); return; }
    const el = document.createElement('div');
    el.className = 'demo-timer';
    el.setAttribute('role', 'note');
    el.setAttribute('aria-label', `Sito demo: scade il ${dateLabel}`);
    el.innerHTML = '<span class="demo-timer__dot" aria-hidden="true"></span><span class="demo-timer__tag" aria-hidden="true">Sito demo</span>'
      + '<span aria-hidden="true"><span class="demo-timer__long">scade tra </span><span class="demo-timer__t"></span></span>';
    document.body.appendChild(el);
    const out = el.querySelector('.demo-timer__t');
    let timer = 0;
    const tick = () => {
      const left = end - Date.now();
      if (left <= 0) { clearInterval(timer); expire(); return; }
      const s = Math.floor(left / 1000);
      const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
      out.textContent = `${d}g ${pad(h)}:${pad(m)}:${pad(s % 60)}`;
    };
    tick();
    timer = setInterval(tick, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
