// Store locator — l'Italia fatta di particelle.
// Il contorno viene da Natural Earth 1:50m (data/italy-dots.js, ~2.700 punti: interni su griglia esagonale,
// costa più fitta). Entrando nella sezione le particelle arrivano a spirale e si compongono da nord a sud,
// dietro una linea di scansione arancio: il progresso è guidato dallo scroll (setProgress, 0..1).
// Poi compaiono i punti vendita, in ordine. Il mouse (o il dito) sposta le particelle; un clic o un tocco
// manda un'onda. I punti vendita sono pulsanti veri sopra al canvas: tastiera, lettori di schermo, clic.
// Posizioni indicative per comune (data/content.js → ll), non l'indirizzo del negozio.
import { italy } from '../data/italy-dots.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function rnd(seed) { // mulberry32: lo stesso disegno a ogni visita
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function mountStoreMap({ box, stores, reduced = false, label = (i) => stores[i].city }) {
  const cv = box.querySelector('.map__cv');
  const ctx = cv.getContext('2d');
  const pinsEl = box.querySelector('.map__pins');
  const readout = box.querySelector('.map__coords');
  const P = italy.pts, N = P.length / 3;
  const aspect = italy.w / italy.h;
  const R = rnd(11);

  // particelle: bersaglio (0..1 nel riquadro), peso, ritardo (nord prima), spirale di partenza
  const tx = new Float32Array(N), ty = new Float32Array(N), wt = new Uint8Array(N), dl = new Float32Array(N);
  const spin = new Float32Array(N), far = new Float32Array(N), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    tx[i] = P[i * 3] / 1000; ty[i] = P[i * 3 + 1] / 1000; wt[i] = P[i * 3 + 2];
    dl[i] = ty[i] * 0.52 + R() * 0.1;
    spin[i] = 1.4 + R() * 1.4; far[i] = 0.3 + R() * 0.9; seed[i] = R() * TAU;
  }
  // in pixel, ricalcolati al resize
  const X = new Float32Array(N), Y = new Float32Array(N), rT = new Float32Array(N), thT = new Float32Array(N);
  const r0 = new Float32Array(N), th0 = new Float32Array(N), ox = new Float32Array(N), oy = new Float32Array(N);

  const toN = ([lat, lon]) => [((lon - italy.lon0) * italy.kx - italy.minx) / italy.w, (-(lat - italy.lat0) - italy.miny) / italy.h];
  const sN = stores.map((s) => toN(s.ll));
  const pin = stores.map(() => ({ x: 0, y: 0, qx: 0, qy: 0 }));

  let cw = 0, ch = 0, dpr = 1, mw = 0, mh = 0, mx = 0, my = 0, cx = 0, cy = 0, vh = 0;
  let prog = reduced ? 1 : 0, active = -1, onSet = new Set(stores.map((_, i) => i));
  let px = -1e4, py = -1e4, hover = false, ripples = [], visible = false, t0 = performance.now();

  // pulsanti dei punti vendita
  const btns = stores.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'map__pin'; b.dataset.i = i;
    b.innerHTML = '<span class="map__tag"><span class="mono">' + String(i + 1).padStart(2, '0') + '</span> ' + s.city + '</span>';
    b.setAttribute('aria-label', label(i));
    b.addEventListener('click', () => api.onPick(i));
    b.addEventListener('mouseenter', () => api.onPick(i));
    b.addEventListener('focus', () => api.onPick(i));
    pinsEl.appendChild(b);
    return b;
  });

  function layout() {
    const r = box.getBoundingClientRect();
    cw = r.width; ch = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    // su schermi stretti la scheda sta sotto la mappa: la mappa si compone nello spazio che resta sopra
    const card = box.querySelector('.map__card');
    const below = window.innerWidth <= 760 && card ? card.offsetHeight + 14 : 0;
    const pad = Math.max(20, Math.min(cw, ch) * 0.06), H = ch - below;
    mh = H - pad * 2; mw = mh * aspect;
    if (mw > cw - pad * 2) { mw = cw - pad * 2; mh = mw / aspect; }
    mx = (cw - mw) / 2; my = (H - mh) / 2; cx = mx + mw / 2; cy = my + mh / 2; vh = H;
    for (let i = 0; i < N; i++) {
      X[i] = mx + tx[i] * mw; Y[i] = my + ty[i] * mh;
      const dx = X[i] - cx, dy = Y[i] - cy;
      rT[i] = Math.hypot(dx, dy); thT[i] = Math.atan2(dy, dx);
      r0[i] = rT[i] + far[i] * mh; th0[i] = thT[i] - spin[i];
    }
    // punti vendita: posizione vera e posizione mostrata (allontanati se si sovrappongono, con una linea guida)
    pin.forEach((p, i) => { p.x = p.qx = mx + sN[i][0] * mw; p.y = p.qy = my + sN[i][1] * mh; });
    const gap = cw < 600 ? 15 : 18;
    for (let it = 0; it < 40; it++) {
      for (let a = 0; a < pin.length; a++) for (let b = a + 1; b < pin.length; b++) {
        const A = pin[a], B = pin[b];
        let dx = B.qx - A.qx, dy = B.qy - A.qy; const d = Math.hypot(dx, dy) || 0.01;
        if (d < gap) { const k = (gap - d) / 2 / d; dx *= k; dy *= k; A.qx -= dx; A.qy -= dy; B.qx += dx; B.qy += dy; }
      }
    }
    btns.forEach((b, i) => { b.style.transform = 'translate(' + pin[i].qx.toFixed(1) + 'px,' + pin[i].qy.toFixed(1) + 'px)'; });
    if (!visible) draw(performance.now());
  }

  const pinAt = (i) => 0.6 + i * 0.022; // quando compare ciascun punto vendita
  function draw(now) {
    const t = (now - t0) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const a = prog;

    // reticolo geografico punteggiato, con le etichette dei gradi
    const ga = clamp(a * 2.5 - 0.15) * 0.16;
    if (ga > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(135,147,159,' + ga + ')'; ctx.fillStyle = 'rgba(135,147,159,' + Math.min(0.75, ga * 4.5) + ')';
      ctx.lineWidth = 1; ctx.setLineDash([1, 5]);
      ctx.font = '500 10px "JetBrains Mono", ui-monospace, monospace';
      for (let lat = 38; lat <= 46; lat += 2) {
        const y = my + toN([lat, 12])[1] * mh; if (y < 8 || y > ch - 8) continue;
        ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(cw, y + 0.5); ctx.stroke();
        ctx.fillText(lat + '°N', 6, y - 5);
      }
      for (let lon = 8; lon <= 18; lon += 2) {
        const x = mx + toN([42, lon])[0] * mw; if (x < 8 || x > cw - 30) continue;
        ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, vh); ctx.stroke();
        ctx.fillText(lon + '°E', x + 5, vh - 8);
      }
      ctx.restore();
    }

    // onde dei tocchi
    ripples = ripples.filter((r) => now - r.t < 1400);
    const near = hover && !reduced, RAD = 70;

    for (let i = 0; i < N; i++) {
      const k = clamp((a - dl[i]) / 0.36);
      if (k <= 0) continue;
      let x, y;
      if (k >= 1) { x = X[i]; y = Y[i]; }
      else {
        const e = 1 - (1 - k) * (1 - k) * (1 - k);
        const r = r0[i] + (rT[i] - r0[i]) * e, th = th0[i] + (thT[i] - th0[i]) * e;
        x = cx + r * Math.cos(th); y = cy + r * Math.sin(th);
      }
      // spinta del puntatore e delle onde, con ritorno elastico
      let gx = 0, gy = 0;
      if (near) {
        const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
        if (d2 < RAD * RAD) { const d = Math.sqrt(d2) || 1, f = (1 - d / RAD); const s = f * f * 22 / d; gx += dx * s; gy += dy * s; }
      }
      for (let j = 0; j < ripples.length; j++) {
        const rp = ripples[j], rr = (now - rp.t) * 0.55, dx = x - rp.x, dy = y - rp.y, d = Math.hypot(dx, dy) || 1;
        const band = 1 - Math.abs(d - rr) / 34;
        if (band > 0) { const s = Math.sin(band * Math.PI * 0.5) * 12 * (1 - rr / 770) / d; gx += dx * s; gy += dy * s; }
      }
      ox[i] += (gx - ox[i]) * 0.16; oy[i] += (gy - oy[i]) * 0.16;
      x += ox[i]; y += oy[i];

      const coast = wt[i] === 100;
      let al = clamp(k * 2.4) * (coast ? 0.92 : 0.24 + (wt[i] / 99) * 0.56);
      if (!coast && !reduced) al *= 0.82 + 0.18 * Math.sin(t * 1.6 + seed[i]);
      ctx.globalAlpha = al;
      ctx.fillStyle = coast ? '#F4F7FA' : '#A9B6C4';
      const s = coast ? 1.9 : 1.5;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;

    // linea di scansione: passa da nord a sud mentre le particelle si posano
    const sy = (a - 0.05) / 0.52;
    if (!reduced && sy > -0.05 && sy < 1.05) {
      const y = my + sy * mh, fa = clamp(1 - Math.abs(sy - 0.5) * 1.6 + 0.4);
      const g = ctx.createLinearGradient(0, y - 60, 0, y);
      g.addColorStop(0, 'rgba(243,107,16,0)'); g.addColorStop(1, 'rgba(243,107,16,' + 0.14 * fa + ')');
      ctx.fillStyle = g; ctx.fillRect(mx - 30, y - 60, mw + 60, 60);
      ctx.fillStyle = 'rgba(243,107,16,' + 0.9 * fa + ')'; ctx.fillRect(mx - 30, y, mw + 60, 1);
    }

    // punti vendita
    if (active >= 0 && onSet.has(active) && a >= pinAt(active)) {
      const p = pin[active];
      ctx.fillStyle = 'rgba(243,107,16,.38)';
      ctx.fillRect(0, Math.round(p.qy), cw, 1); ctx.fillRect(Math.round(p.qx), 0, 1, ch);
    }
    for (let i = 0; i < pin.length; i++) {
      const k = clamp((a - pinAt(i)) / 0.08);
      btns[i].classList.toggle('is-in', k > 0.5);
      if (k <= 0) continue;
      const p = pin[i], on = onSet.has(i), act = i === active;
      if (Math.hypot(p.qx - p.x, p.qy - p.y) > 2) {
        ctx.strokeStyle = 'rgba(244,247,250,' + (on ? 0.45 : 0.15) + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.qx, p.qy); ctx.stroke();
        ctx.fillStyle = '#F4F7FA'; ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      const pop = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.8 : 1;
      if (on && !reduced) { // anello che pulsa
        const f = (t * 0.55 + i * 0.137) % 1;
        ctx.strokeStyle = 'rgba(243,107,16,' + (1 - f) * (act ? 0.9 : 0.55) + ')'; ctx.lineWidth = act ? 1.5 : 1;
        ctx.beginPath(); ctx.arc(p.qx, p.qy, (act ? 7 : 4) + f * (act ? 22 : 13), 0, TAU); ctx.stroke();
      }
      ctx.fillStyle = on ? '#F36B10' : 'rgba(135,147,159,.55)';
      ctx.beginPath(); ctx.arc(p.qx, p.qy, (act ? 6 : on ? 4 : 2.5) * pop * Math.min(1, k * 1.5), 0, TAU); ctx.fill();
      if (act) { ctx.strokeStyle = '#F4F7FA'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.qx, p.qy, 9, 0, TAU); ctx.stroke(); }
    }
  }

  function frame() { draw(performance.now()); }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) window.gsap.ticker.add(frame); else window.gsap.ticker.remove(frame);
  });
  io.observe(box);
  const ro = new ResizeObserver(layout); ro.observe(box);
  const cardEl = box.querySelector('.map__card'); if (cardEl) ro.observe(cardEl);

  box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; hover = true; });
  box.addEventListener('pointerleave', () => { hover = false; });
  box.addEventListener('pointerdown', (e) => {
    if (reduced) return;
    const r = box.getBoundingClientRect();
    ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() });
    if (e.pointerType !== 'mouse') hover = false;
  });

  const api = {
    onPick: () => {},
    setProgress(v) { prog = reduced ? 1 : clamp(v); },
    setActive(i) {
      active = i;
      btns.forEach((b, j) => { b.classList.toggle('is-active', j === i); b.setAttribute('aria-pressed', String(j === i)); });
      if (readout) {
        if (i >= 0) { const [la, lo] = stores[i].ll; readout.textContent = la.toFixed(2) + '°N  ' + lo.toFixed(2) + '°E'; }
        else readout.textContent = '42.00°N  12.50°E';
      }
    },
    setFilter(set) {
      onSet = set;
      btns.forEach((b, i) => { const on = set.has(i); b.classList.toggle('is-off', !on); b.tabIndex = on ? 0 : -1; });
    },
    relabel() { btns.forEach((b, i) => b.setAttribute('aria-label', label(i))); },
  };
  api.setActive(-1);
  return api;
}
