// Loader con progresso reale e ingresso "rompi la superficie".
// Il progresso pesa compiti veri (font, poster, primo video, scena 3D, musica): il numero non corre più veloce
// del caricamento. A fine corsa compare la scelta audio; dentro quel click il browser permette di avviare la musica.
// Nei test automatici (navigator.webdriver) e con ?nointro si entra subito, in silenzio.
const gsap = window.gsap;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function createLoader({ tasks, timeout = 12000 }) {
  const root = document.querySelector('.ldr');
  const num = root.querySelector('.ldr__num');
  const status = root.querySelector('.ldr__status');
  const gate = root.querySelector('.ldr__gate');
  const lanes = [...root.querySelectorAll('.ldr__lane')];
  const auto = navigator.webdriver || /[?&]nointro\b/.test(location.search);
  const t0 = performance.now();
  let shown = 0, done = false, resolveChoice, last = t0;
  const choice = new Promise((r) => { resolveChoice = r; });
  const total = tasks.reduce((a, t) => a + t.w, 0);

  function target() {
    if (performance.now() - t0 > timeout) return 1;
    return tasks.reduce((a, t) => a + t.w * clamp(t.get()), 0) / total;
  }

  function frame() {
    if (done) return;
    const tg = target();
    // segue il valore reale con morbidezza, a tempo (non a fotogrammi), senza mai superarlo
    const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now;
    shown = Math.min(tg, shown + Math.max((tg - shown) * (1 - Math.exp(-dt * 5)), dt * 0.4));
    const p = shown;
    root.style.setProperty('--p', p.toFixed(4));
    num.textContent = String(Math.round(p * 100)).padStart(3, '0');
    lanes.forEach((l, i) => l.style.setProperty('--lp', clamp(p * 1.2 - i * 0.05).toFixed(4)));
    if (tg >= 1 && p > 0.997 && performance.now() - t0 > (auto ? 0 : 1400)) return ready();
    requestAnimationFrame(frame);
  }

  function ready() {
    done = true;
    root.style.setProperty('--p', 1);
    num.textContent = '100';
    lanes.forEach((l) => l.style.setProperty('--lp', 1));
    root.classList.add('is-ready');
    if (auto) { resolveChoice(false); return; }
    status.textContent = status.dataset.ready || status.textContent;
    gate.hidden = false;
    gsap.fromTo(gate.children, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'expo.out' });
    gate.querySelector('[data-sound="on"]').focus({ preventScroll: true });
    gate.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => resolveChoice(b.dataset.sound === 'on'), { once: true }));
  }

  requestAnimationFrame(frame);

  /** uscita: due pannelli con bordo a onda salgono (navy, poi arancio) e scoprono la scena */
  function exit(reduced) {
    const tl = gsap.timeline({ onComplete: () => { root.hidden = true; document.documentElement.classList.remove('is-loading'); } });
    const under = document.querySelector('.ldr-under');
    if (reduced) {
      tl.to([root, under], { autoAlpha: 0, duration: 0.5, ease: 'power2.out' });
      return tl;
    }
    const waves = [root.querySelector('.ldr__wave path'), under.querySelector('.ldr__wave path')];
    const flat = 'M0,0 L1440,0 L1440,8 C1260,8 1080,8 900,8 C720,8 540,8 360,8 C180,8 90,8 0,8 Z'; // stessa struttura dell'onda
    tl.to(gate, { autoAlpha: 0, y: -10, duration: 0.3, ease: 'power2.in' }, 0)
      .to(root.querySelector('.ldr__logo'), { scale: 1.12, autoAlpha: 0, duration: 0.7, ease: 'power3.in' }, 0)
      .to(root.querySelectorAll('.ldr__lane'), { xPercent: 12, autoAlpha: 0, duration: 0.6, stagger: 0.03, ease: 'power3.in' }, 0)
      .to(root.querySelectorAll('.ldr__foot > :not(.ldr__gate), .ldr__claim'), { autoAlpha: 0, duration: 0.35 }, 0)
      .set(under, { autoAlpha: 1 }, 0.2)
      .to(root, { yPercent: -100, duration: 1.15, ease: 'expo.inOut' }, 0.3)
      .to(waves[0], { attr: { d: flat }, duration: 1.15, ease: 'expo.inOut' }, 0.3)
      .to(under, { yPercent: -100, duration: 1.15, ease: 'expo.inOut' }, 0.42)
      .to(waves[1], { attr: { d: flat }, duration: 1.15, ease: 'expo.inOut' }, 0.42)
      .set(under, { autoAlpha: 0 });
    return tl;
  }

  return { choice, exit, get auto() { return auto; } };
}

// --- compiti tipici -------------------------------------------------------
export const task = {
  promise(p, w = 1) { const t = { w, v: 0, get: () => t.v }; Promise.resolve(p).then(() => { t.v = 1; }, () => { t.v = 1; }); return t; },
  video(v, w = 3) {
    return {
      w,
      get() {
        if (v.readyState >= 3) return 1;
        try { if (v.duration && v.buffered.length) return clamp(v.buffered.end(v.buffered.length - 1) / v.duration / 0.6); } catch (e) { /* buffered non leggibile */ }
        return v.readyState >= 2 ? 0.5 : 0;
      },
    };
  },
  /** scarica un file contando i byte; restituisce anche i dati (per decodificare la musica al click) */
  fetch(url, w = 1) {
    const t = { w, v: 0, get: () => t.v, data: null };
    t.data = fetch(url).then(async (r) => {
      const len = +r.headers.get('content-length') || 0;
      if (!r.body || !len) { const b = await r.arrayBuffer(); t.v = 1; return b; }
      const reader = r.body.getReader(); const chunks = []; let got = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; t.v = Math.min(0.99, got / len); }
      const out = new Uint8Array(got); let o = 0; chunks.forEach((c) => { out.set(c, o); o += c.length; });
      t.v = 1; return out.buffer;
    }).catch(() => { t.v = 1; return null; });
    return t;
  },
};
