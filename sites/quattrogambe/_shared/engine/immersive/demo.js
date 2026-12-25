// DEMO PLAY: percorre l'intera esperienza in 30 secondi muovendo lo scroll reale.
// Usa la stessa timeline e lo stesso motore 3D: non registra né riproduce video.
// Si interrompe appena l'utente usa rotella, touch, tastiera o trascina la barra.
import { gsap } from '../core.js';

export function createDemo(timeline, { button = '[data-demo]', duration = 30, lenis = null, onState } = {}) {
  const btn = typeof button === 'string' ? document.querySelector(button) : button;
  const proxy = { p: 0 };
  let tween = null;

  const setUI = (on) => {
    document.documentElement.classList.toggle('is-demo', on);
    if (btn) {
      btn.setAttribute('aria-pressed', String(on));
      const l = btn.querySelector('[data-demo-label]');
      if (l) l.textContent = on ? (btn.dataset.stop || 'Stop') : (btn.dataset.play || 'Demo play');
    }
    if (onState) onState(on);
  };

  function stop() {
    if (!tween) return;
    tween.kill(); tween = null;
    setUI(false);
  }

  function play() {
    stop();
    let from = timeline.p;
    if (from > 0.985) { timeline.seek(0); from = 0; }
    proxy.p = from;
    setUI(true);
    tween = gsap.to(proxy, {
      p: 1, duration: duration * (1 - from), ease: 'none',
      onUpdate: () => timeline.scrollTo(proxy.p, { immediate: true, lenis }),
      onComplete: () => { tween = null; setUI(false); },
    });
  }

  const interrupt = (e) => {
    if (!tween) return;
    if (e && e.target && btn && btn.contains(e.target)) return;
    stop();
  };
  window.addEventListener('wheel', interrupt, { passive: true });
  window.addEventListener('touchstart', interrupt, { passive: true });
  window.addEventListener('keydown', (e) => { if (e.key !== 'Tab') interrupt(e); });
  window.addEventListener('pointerdown', interrupt);

  if (btn) btn.addEventListener('click', () => (tween ? stop() : play()));
  setUI(false);
  return { play, stop, get playing() { return !!tween; } };
}
