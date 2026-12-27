// Il tavolo della cucina: piatti e bicchieri si spazzano via con la mano e sotto compare il menu.
const COSE = { // larghezza rispetto al lato di riferimento, rapporto altezza/larghezza, raggio d'urto rispetto alla larghezza
  piatto2: [0.64, 0.971, 0.42, 1.5], patatine: [0.685, 0.764, 0.37, 1.3], piatto1: [0.514, 0.818, 0.39, 1.4], bicchiere: [0.295, 1.475, 0.46, 1.1],
  tovagliolo1: [0.266, 1.006, 0.33, 0.35], tovagliolo2: [0.318, 1.265, 0.38, 0.35], patatina: [0.109, 1.122, 0.3, 0.2],
};
const TESTI = { piatto1: 'Piatto con hamburger morsicato', piatto2: 'Piatto con mezzo hamburger', patatine: 'Cestino di patatine', bicchiere: 'Bicchiere di cola', tovagliolo1: '', tovagliolo2: '', patatina: '' };
// x, y del centro (0..1 del tavolo), rotazione iniziale
const LARGO = [['piatto2', 0.23, 0.67, 0], ['patatine', 0.5, 0.42, 4], ['piatto1', 0.765, 0.25, 0], ['bicchiere', 0.115, 0.22, 0], ['bicchiere', 0.885, 0.62, 14], ['tovagliolo2', 0.68, 0.77, 0], ['tovagliolo1', 0.31, 0.17, 0], ['patatina', 0.47, 0.82, 20], ['patatina', 0.605, 0.62, -60], ['tovagliolo1', 0.955, 0.2, 80]];
const STRETTO = [['piatto2', 0.3, 0.62, 0], ['patatine', 0.5, 0.36, 0], ['piatto1', 0.79, 0.16, 0], ['bicchiere', 0.17, 0.15, 0], ['bicchiere', 0.88, 0.53, 10], ['tovagliolo2', 0.78, 0.72, 0], ['tovagliolo1', 0.48, 0.12, 0], ['patatina', 0.62, 0.56, 10]];

export function tavolo(gsap, { ridotto }) {
  const el = document.querySelector('#tavolo'), roba = document.querySelector('#roba'), braccio = document.querySelector('#tavoloBraccio');
  const bott = document.querySelector('#sparecchia'), nota = document.querySelector('#tavoloNota');
  let cose = [], W = 1, H = 1, vivo = false, spazza = null, pulito = false, mano = false, attesa = 0;
  function apparecchia() {
    W = el.clientWidth; H = el.clientHeight; roba.textContent = '';
    const stretto = W < 760, lato = stretto ? W * 1.06 : Math.min(H * 0.98, W * 0.6);
    cose = (stretto ? STRETTO : LARGO).map(([k, x, y, r]) => {
      const [w, h, raggio, m] = COSE[k], i = new Image();
      i.src = `media/tavolo/${k}.webp`; i.alt = TESTI[k]; i.decoding = 'async'; i.draggable = false;
      const L = w * lato; i.style.width = `${L}px`; roba.append(i);
      return { i, L, A: L * h, x: x * W, y: y * H, a: r, vx: 0, vy: 0, va: 0, r: raggio * L, m, via: false };
    });
    cose.forEach(posa); pulito = mano = false; clearTimeout(attesa); el.classList.remove('pulito'); bott.textContent = 'Sparecchia'; nota.textContent = 'Trascina via i piatti: sotto c’è il menu.';
  }
  const posa = (c) => { c.i.style.transform = `translate3d(${(c.x - c.L / 2).toFixed(1)}px,${(c.y - c.A / 2).toFixed(1)}px,0) rotate(${c.a.toFixed(2)}deg)`; };
  function passo(dt) {
    let mosso = false;
    if (spazza) {
      spazza.x += spazza.v * dt; spazza.v = Math.min(spazza.v + W * 2.6 * dt, W * 1.9);
      braccio.style.transform = `translate3d(${spazza.x}px,0,0)`;
      for (const c of cose) if (!c.via && c.x - c.r < spazza.x + 50) { c.vx = Math.max(c.vx, spazza.v * (1.05 + 0.25 / c.m * 0.3)); c.vy += (c.y - H / 2) * 0.5 * dt * 10; c.va += (c.y > H / 2 ? -1 : 1) * 420 * dt / c.m; }
      if (spazza.x > W + 100) { spazza = null; braccio.style.visibility = 'hidden'; } mosso = true;
    }
    for (let i = 0; i < cose.length; i++) for (let j = i + 1; j < cose.length; j++) { // urti tra cerchi
      const a = cose[i], b = cose[j]; if (a.via || b.via || a.m < 0.3 || b.m < 0.3) continue;
      const va = Math.hypot(a.vx, a.vy) + Math.hypot(b.vx, b.vy); if (va < 20) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, s = (a.r + b.r) * 0.92 - d; if (s <= 0) continue;
      const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel <= 0) continue;
      const J = 1.35 * rel / (1 / a.m + 1 / b.m); a.vx -= J * nx / a.m; a.vy -= J * ny / a.m; b.vx += J * nx / b.m; b.vy += J * ny / b.m;
      const g = (a.vx * -ny + a.vy * nx) * 0.05; a.va += g; b.va -= g;
    }
    let restano = 0;
    for (const c of cose) {
      if (c.via) continue;
      const v = Math.hypot(c.vx, c.vy);
      if (v > 3 || Math.abs(c.va) > 1) {
        const f = Math.max(0, 1 - (1.1 + 260 / (v + 60)) * dt); c.vx *= f; c.vy *= f; c.va *= Math.max(0, 1 - 1.7 * dt);
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; posa(c); mosso = true;
        const R = c.L * 0.75; if (c.x < -R || c.x > W + R || c.y < -R || c.y > H + R) { c.via = true; c.i.style.visibility = 'hidden'; }
      }
      if (!c.via) restano++;
    }
    if (!restano && !pulito) { pulito = true; el.classList.add('pulito'); bott.textContent = 'Riapparecchia'; nota.textContent = 'Tavolo libero: scegli cosa mangiare.'; }
    return mosso;
  }
  let prima = 0;
  const giro = (t) => { const dt = Math.min(0.033, (t - prima) / 1000 || 0.016); prima = t; if (passo(dt)) requestAnimationFrame(giro); else { vivo = false; finisci(); } };
  const sveglia = () => { if (!vivo) { vivo = true; prima = performance.now(); requestAnimationFrame(giro); } };
  // quando la mano ha tolto quasi metà della roba e si ferma, il braccio porta via il resto: il testo sotto resta sempre libero
  function finisci() { clearTimeout(attesa); if (!mano || pulito || spazza) return; const via = cose.filter((c) => c.via).length; if (via >= cose.length * 0.4) attesa = setTimeout(sparecchiaTutto, 1100); }
  let ult = null;
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' ? false : !e.isPrimary) return;
    const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, t = e.timeStamp;
    if (ult && t - ult.t < 90 && t > ult.t) {
      const dt = Math.max(0.006, (t - ult.t) / 1000), vx = (x - ult.x) / dt, vy = (y - ult.y) / dt, v = Math.hypot(vx, vy);
      if (v > 260) for (const c of cose) {
        const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy), R = c.r + (W < 760 ? 52 : 34);
        if (c.via || d > R || vx * dx + vy * dy < -R * v * 0.45) continue;
        mano = true; const k = Math.min(1, 0.55 / Math.sqrt(c.m)), lim = 2600;
        c.vx += (Math.max(-lim, Math.min(lim, vx)) - c.vx) * k * 0.6; c.vy += (Math.max(-lim, Math.min(lim, vy)) - c.vy) * k * 0.6;
        c.va += (dx * vy - dy * vx) / (c.L * c.L) * 26; c.va = Math.max(-540, Math.min(540, c.va)); sveglia();
      }
    }
    ult = { x, y, t };
  }, { passive: true });
  el.addEventListener('pointerleave', () => { ult = null; });
  function sparecchiaTutto() {
    if (pulito || spazza) return;
    if (ridotto) { cose.forEach((c) => { c.via = true; c.i.style.visibility = 'hidden'; }); passo(0); return; }
    spazza = { x: -120, v: W * 0.7 }; braccio.style.visibility = 'visible'; sveglia();
  }
  bott.addEventListener('click', () => { if (pulito) { apparecchia(); gsap.from(cose.map((c) => c.i), { opacity: 0, duration: 0.35, stagger: 0.05 }); } else sparecchiaTutto(); });
  let largo = 0;
  addEventListener('resize', () => { if (el.clientWidth !== largo) { largo = el.clientWidth; apparecchia(); } });
  largo = el.clientWidth; apparecchia();
  return { sparecchiaTutto, get pulito() { return pulito; }, get restano() { return cose.filter((c) => !c.via).length; } };
}
