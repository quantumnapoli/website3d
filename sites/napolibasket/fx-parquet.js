// Parquet LED: dietro il racconto della "casa" c'è il campo (28 × 15 m, linee FIBA) disegnato a luce spenta.
// Dove passa il cursore (o il dito) i LED del parquet si accendono: linee del campo e una griglia di pixel
// che lasciano una scia ciano e si spengono piano. Un tocco/clic manda un'onda. Senza puntatore (mobile, o fermi)
// una "luce guida" percorre il campo da sola. Il campo scorre in parallasse con il racconto orizzontale.
import { gsap, ScrollTrigger, reducedMotion, isMobile } from './_shared/engine/core.js';

const CYAN = '43,188,240';

/** Disegna le linee del campo (metri → px) su un contesto 2D. vertical = campo ruotato (mobile in verticale). */
function drawCourt(g, w, h, vertical) {
  g.save();
  if (vertical) { g.translate(w, 0); g.rotate(Math.PI / 2); [w, h] = [h, w]; }
  const s = w / 28;
  const m = (v) => v * s;
  g.beginPath();
  g.rect(0, 0, m(28), m(15));
  g.moveTo(m(14), 0); g.lineTo(m(14), m(15));
  g.moveTo(m(14) + m(1.8), m(7.5)); g.arc(m(14), m(7.5), m(1.8), 0, Math.PI * 2);
  for (const side of [0, 1]) {
    const x0 = side ? m(28) : 0, dir = side ? -1 : 1;
    const bx = x0 + dir * m(1.575);
    // area dei tre secondi e lunetta del tiro libero
    g.moveTo(x0, m(7.5 - 2.45)); g.lineTo(x0 + dir * m(5.8), m(7.5 - 2.45)); g.lineTo(x0 + dir * m(5.8), m(7.5 + 2.45)); g.lineTo(x0, m(7.5 + 2.45));
    g.moveTo(x0 + dir * m(5.8), m(7.5 - 1.8)); g.arc(x0 + dir * m(5.8), m(7.5), m(1.8), -Math.PI / 2, Math.PI / 2, side === 1);
    // linea da tre: tratti dritti a 0,9 m dalle laterali + arco di 6,75 m
    const a = Math.asin((7.5 - 0.9) / 6.75);
    const cx = Math.cos(a) * 6.75;
    g.moveTo(x0, m(0.9)); g.lineTo(bx + dir * m(cx), m(0.9));
    if (side) g.arc(bx, m(7.5), m(6.75), Math.PI + a, Math.PI - a, true);
    else g.arc(bx, m(7.5), m(6.75), -a, a, false);
    g.lineTo(x0, m(15 - 0.9));
    // semicerchio di non sfondamento e ferro
    g.moveTo(bx, m(7.5 - 1.25)); g.arc(bx, m(7.5), m(1.25), -Math.PI / 2, Math.PI / 2, side === 1);
    g.moveTo(bx + m(0.225), m(7.5)); g.arc(bx, m(7.5), m(0.225), 0, Math.PI * 2);
    g.moveTo(x0 + dir * m(1.2), m(7.5 - 0.9)); g.lineTo(x0 + dir * m(1.2), m(7.5 + 0.9)); // tabellone
  }
  g.stroke();
  g.restore();
}

export function initParquet() {
  const pin = document.querySelector('#casa .home__pin');
  if (!pin) return;
  const cv = document.createElement('canvas');
  cv.className = 'parquet';
  cv.setAttribute('aria-hidden', 'true');
  pin.prepend(cv);
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);

  // livelli fuori schermo: campo spento, campo acceso (linee + griglia LED), maschera della scia, composizione
  const dim = document.createElement('canvas'), lit = document.createElement('canvas');
  const mask = document.createElement('canvas'), tmp = document.createElement('canvas');
  const mctx = mask.getContext('2d'), tctx = tmp.getContext('2d');
  let W = 0, H = 0, CW = 0, CH = 0, vertical = false;

  const build = () => {
    const r = pin.getBoundingClientRect();
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
    for (const c of [cv, mask, tmp]) { c.width = W; c.height = H; }
    vertical = r.width < r.height;
    // il campo occupa quasi tutta l'altezza (in verticale su mobile, tutta la larghezza)
    if (vertical) { CW = Math.round(W * 0.9); CH = Math.round(CW * 28 / 15); } else { CH = Math.round(H * 0.84); CW = Math.round(CH * 28 / 15); }
    const pad = Math.round(30 * dpr);
    for (const c of [dim, lit]) { c.width = CW + pad * 2; c.height = CH + pad * 2; }
    const d = dim.getContext('2d');
    d.translate(pad, pad); d.lineWidth = 2 * dpr; d.strokeStyle = `rgba(${CYAN},.13)`;
    drawCourt(d, CW, CH, vertical);
    const l = lit.getContext('2d');
    // griglia di "pixel" LED su tutto il parquet
    const step = Math.round(13 * dpr), dot = Math.max(1.5, 2 * dpr);
    l.fillStyle = `rgba(${CYAN},.35)`;
    for (let y = pad; y < CH + pad; y += step) for (let x = pad; x < CW + pad; x += step) l.fillRect(x, y, dot, dot);
    l.translate(pad, pad);
    l.lineCap = 'round';
    l.shadowColor = `rgb(${CYAN})`; l.shadowBlur = 18 * dpr;
    l.lineWidth = 4 * dpr; l.strokeStyle = `rgba(${CYAN},1)`; drawCourt(l, CW, CH, vertical);
    l.shadowBlur = 0; l.lineWidth = 1.6 * dpr; l.strokeStyle = 'rgba(255,255,255,.95)'; drawCourt(l, CW, CH, vertical);
    mctx.clearRect(0, 0, W, H);
  };

  // stato: avanzamento del racconto (parallasse), puntatore, onde
  const st = { p: 0 };
  const ptr = { x: -1e4, y: -1e4, px: -1e4, py: -1e4, last: -1e9 };
  const waves = [];
  let active = false, idle = 0;

  ScrollTrigger.create({
    trigger: '#casa', start: 'top bottom', end: 'bottom top',
    onToggle: (self) => { active = self.isActive; },
  });
  ScrollTrigger.create({ trigger: '#casa', start: 'top top', end: 'bottom bottom', onUpdate: (self) => { st.p = self.progress; } });

  const toLocal = (e) => {
    const r = pin.getBoundingClientRect();
    return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr];
  };
  pin.addEventListener('pointermove', (e) => {
    const [x, y] = toLocal(e);
    if (ptr.x < -1e3) { ptr.px = x; ptr.py = y; }
    ptr.x = x; ptr.y = y; ptr.last = performance.now();
  }, { passive: true });
  pin.addEventListener('pointerdown', (e) => {
    const [x, y] = toLocal(e);
    waves.push({ x, y, r: 0 });
    ptr.x = ptr.px = x; ptr.y = ptr.py = y; ptr.last = performance.now();
  }, { passive: true });
  pin.addEventListener('pointerleave', () => { ptr.last = -1e9; });

  const offset = () => {
    // il campo scivola verso sinistra mentre il racconto avanza (più lento del testo: profondità)
    if (vertical) return [(W - dim.width) / 2, (H - dim.height) / 2 + (0.5 - st.p) * H * 0.5];
    return [(W - dim.width) / 2 + (0.5 - st.p) * W * 0.9, (H - dim.height) / 2 + H * 0.03];
  };

  const brush = (g, x, y, rad, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };

  const frame = (time) => {
    if (!active) return;
    const t = time / 1000;
    ctx.clearRect(0, 0, W, H);
    const [ox, oy] = offset();
    ctx.drawImage(dim, ox, oy);

    // la scia si spegne piano
    mctx.globalCompositeOperation = 'destination-out';
    mctx.fillStyle = 'rgba(0,0,0,.055)'; mctx.fillRect(0, 0, W, H);
    mctx.globalCompositeOperation = 'source-over';

    // senza puntatore da più di 1,8 s: la luce guida corre sul campo (lemniscata attorno al centrocampo)
    const now = performance.now();
    let x = ptr.x, y = ptr.y;
    if (now - ptr.last > 1800) {
      idle += 1 / 60;
      x = W / 2 + Math.sin(idle * 0.7) * W * 0.36;
      y = H / 2 + Math.sin(idle * 1.4) * H * 0.26;
      if (ptr.px < -1e3) { ptr.px = x; ptr.py = y; }
    }
    // pennellate interpolate tra la posizione precedente e quella attuale (scia continua anche nei movimenti veloci)
    const rad = (vertical ? 90 : 130) * dpr;
    const dx = x - ptr.px, dy = y - ptr.py, dist = Math.hypot(dx, dy);
    if (dist < W) {
      const n = Math.max(1, Math.ceil(dist / (rad * 0.25)));
      for (let i = 1; i <= n; i++) brush(mctx, ptr.px + dx * i / n, ptr.py + dy * i / n, rad, 0.5);
    }
    ptr.px = x; ptr.py = y;

    // onde dal tocco: anelli che accendono tutto il campo al loro passaggio
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.r += 26 * dpr;
      const a = Math.max(0, 1 - w.r / (W * 0.9));
      mctx.lineWidth = 60 * dpr; mctx.strokeStyle = `rgba(255,255,255,${a * 0.8})`;
      mctx.beginPath(); mctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); mctx.stroke();
      if (a <= 0) waves.splice(i, 1);
    }

    // campo acceso ritagliato dalla scia, sommato in luce
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, W, H);
    tctx.drawImage(lit, ox, oy);
    tctx.globalCompositeOperation = 'destination-in';
    tctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.9 + Math.sin(t * 9) * 0.05; // leggero sfarfallio da LED
    ctx.drawImage(tmp, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };

  build();
  window.addEventListener('resize', () => { build(); });

  if (reducedMotion) {
    // niente animazione: campo spento visibile e accensione statica al centro
    active = true; ptr.x = ptr.px = W / 2; ptr.y = ptr.py = H / 2; ptr.last = Infinity;
    frame(0);
    active = false;
    return;
  }
  gsap.ticker.add(() => frame(performance.now()));
}
