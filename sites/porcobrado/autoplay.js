/* =========================================================================
   AUTOPLAY · tasto play in basso a sinistra che fa scorrere la pagina da sola
   Serve a registrare i video dei siti: velocità costante e lenta, così lo scrub
   dei video e le scene 3D si vedono interi. Script autonomo: si copia nella
   cartella del sito come autoplay.js e si include con <script src="autoplay.js" defer>.
   - velocità: 38% dell'altezza dello schermo al secondo (circa 2,6 s per schermo)
   - si ferma da solo in fondo, al tocco, alla rotella, ai tasti, o di nuovo sul tasto
   - ?autoplay=1 nell'indirizzo lo fa partire da solo dopo il caricamento
   ========================================================================= */
(() => {
  if (window.__autoplayScroll) return;
  window.__autoplayScroll = true;
  const SPEED = 0.38; // schermi al secondo
  const css = `
.ap-btn{position:fixed;left:16px;bottom:72px;z-index:2147483000;width:52px;height:52px;border-radius:50%;
 border:1px solid rgba(255,255,255,.55);background:rgba(10,10,10,.62);color:#fff;display:grid;place-items:center;
 cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 6px 24px rgba(0,0,0,.35);
 transition:transform .25s ease,background .25s ease;padding:0}
.ap-btn:hover,.ap-btn:focus-visible{transform:scale(1.08);background:rgba(10,10,10,.85);outline:none}
.ap-btn svg{width:20px;height:20px;fill:currentColor}
.ap-btn .ap-pause{display:none}
.ap-btn.is-on .ap-play{display:none}.ap-btn.is-on .ap-pause{display:block}
.ap-btn::after{content:attr(data-tip);position:absolute;left:62px;white-space:nowrap;font:600 12px/1 system-ui,sans-serif;
 letter-spacing:.04em;background:rgba(10,10,10,.8);color:#fff;padding:7px 10px;border-radius:999px;opacity:0;pointer-events:none;transition:opacity .2s}
.ap-btn:hover::after,.ap-btn:focus-visible::after{opacity:1}
@media (max-width:700px){.ap-btn{left:auto;right:12px;bottom:84px;width:40px;height:40px;opacity:.7}.ap-btn svg{width:16px;height:16px}.ap-btn::after{display:none}}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ap-btn';
  btn.setAttribute('aria-label', 'Scorri la pagina da solo');
  btn.dataset.tip = 'Play';
  btn.innerHTML = '<svg class="ap-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>'
    + '<svg class="ap-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>';

  let on = false, last = 0, y = 0, raf = 0;
  const maxY = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const lenis = () => window.lenis || window.__lenis || null;
  function go(to) {
    const l = lenis();
    if (l && typeof l.scrollTo === 'function') l.scrollTo(to, { immediate: true, force: true });
    else window.scrollTo(0, to);
  }
  function tick(t) {
    if (!on) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    y = Math.min(maxY(), y + innerHeight * SPEED * dt);
    go(y);
    if (y >= maxY() - 1) { stop(); return; }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (on) return;
    on = true;
    y = window.scrollY;
    if (y >= maxY() - 1) { y = 0; go(0); }
    btn.classList.add('is-on');
    btn.dataset.tip = 'Pausa';
    btn.setAttribute('aria-label', 'Ferma lo scorrimento');
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    on = false;
    cancelAnimationFrame(raf);
    btn.classList.remove('is-on');
    btn.dataset.tip = 'Play';
    btn.setAttribute('aria-label', 'Scorri la pagina da solo');
  }
  btn.addEventListener('click', (e) => { e.stopPropagation(); on ? stop() : start(); });
  // l'utente riprende il controllo
  const userStop = () => { if (on) stop(); };
  addEventListener('wheel', userStop, { passive: true });
  addEventListener('touchstart', (e) => { if (!btn.contains(e.target)) userStop(); }, { passive: true });
  addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) userStop(); });

  const mount = () => {
    document.body.appendChild(btn);
    if (/[?&]autoplay=1\b/.test(location.search)) setTimeout(start, 2500);
  };
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  window.autoplayScroll = { start, stop, speed: SPEED };
})();
