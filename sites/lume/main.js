// LUME — file di carte in piedi in CSS 3D (nessun WebGL).
// Il campo (.field) è un piano fisso dietro alle sezioni: una "camera" calcolata con DOMMatrix muove il mondo,
// ogni carta è un div con translate3d + rotateY. La carta scelta esce dalla fila interpolando la sua posa
// nello spazio della camera (posizione, inclinazione, scala) fino a mettersi di faccia, poi si gira.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, autoReveal, progress, preload, boot, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];

const COLORS = [
  { id: 'sabbia', name: 'Sabbia', hex: '#cdb893', ink: '#0a0a09', edge: '#e3d5bb', note: 'Chiaro e caldo, come la carta da pacchi.' },
  { id: 'bronzo', name: 'Bronzo', hex: '#9a6b43', ink: '#0a0a09', edge: '#bd9675', note: 'Il più vicino al metallo, senza luccicare.' },
  { id: 'petrolio', name: 'Petrolio', hex: '#24506b', ink: '#f3efe6', edge: '#5d7f93', note: 'Un blu che vira al verde quando cala la luce.' },
  { id: 'mattone', name: 'Mattone', hex: '#a8442f', ink: '#f3efe6', edge: '#c9705c', note: 'Rosso cotto: si trova subito in fondo alla borsa.' },
  { id: 'salvia', name: 'Salvia', hex: '#8b9a7a', ink: '#0a0a09', edge: '#b0bba3', note: 'Verde spento, tranquillo, mai uguale a ieri.' },
  { id: 'antracite', name: 'Antracite', hex: '#33363a', ink: '#f3efe6', edge: '#6a6d70', note: 'Quasi nero. Per chi vuole solo che funzioni.' },
];
const byId = Object.fromEntries(COLORS.map((c) => [c.id, c]));
const MARK = '<svg class="card__mark" viewBox="0 0 32 32"><use href="#lume-mark"/></svg>';

function setChosen(id) {
  const c = byId[id];
  const st = document.documentElement.style;
  st.setProperty('--scelta', c.hex);
  st.setProperty('--scelta-ink', c.ink);
  st.setProperty('--scelta-edge', c.edge);
  qsa('.fan-card').forEach((b) => b.setAttribute('aria-pressed', b.dataset.color === id ? 'true' : 'false'));
}

const lenis = smoothScroll();
const pointer = createPointer();
customCursor();

/* =========================================================================================
   CAMPO DI CARTE
   ========================================================================================= */
const field = qs('.field');
const world = qs('.field__world');
const ROWS = isMobile ? 2 : 3;
const PER = isMobile ? 17 : 24;
const GAP = 46;
const ROWX = isMobile ? 250 : 300;
const CW = 150, CH = 236;            // carta in fila (in piedi sul lato corto)
const PW = 620;                      // carta scelta, larghezza nativa
const PSCALE = CH / PW;              // scala della carta scelta quando sta in fila
const cards = [];
const RING = isMobile ? 330 : 600;   // raggio dell'elica finale
let pick = null;

// sequenza deterministica di colori a gruppi (come dorsi di libri dello stesso editore)
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function colorRun(n) {
  const out = [];
  let last = -1;
  while (out.length < n) {
    let k = Math.floor(rnd() * COLORS.length);
    if (k === last) k = (k + 1) % COLORS.length;
    last = k;
    const len = 2 + Math.floor(rnd() * 4);
    for (let j = 0; j < len && out.length < n; j++) out.push(COLORS[k]);
  }
  return out;
}

const PICK_ROW = isMobile ? 0 : 1;
const PICK_I = Math.round(PER * 0.5);
const total = ROWS * PER;
for (let r = 0; r < ROWS; r++) {
  const cols = colorRun(PER);
  for (let i = 0; i < PER; i++) {
    const n = r * PER + i;
    const el = document.createElement('div');
    const isPick = r === PICK_ROW && i === PICK_I;
    const col = cols[i];
    // disposizione A: file dritte lungo Z, carte rivolte verso +Z
    const ax = (r - (ROWS - 1) / 2) * ROWX;
    const az = ((PER - 1) / 2 - i) * GAP + (r % 2 ? 26 : 0);
    // disposizione B: elica intorno al centro (scena finale)
    const th = (n / total) * Math.PI * 2 * (isMobile ? 1.5 : 2);
    const R = RING;
    const c = {
      el, r, i, n, isPick,
      a: { x: ax, y: 0, z: az, ry: 0 },
      b: { x: Math.sin(th) * R, y: (0.5 - n / total) * (isMobile ? 380 : 520), z: Math.cos(th) * R, ry: (th * 180) / Math.PI + 90 },
      x: ax, y: 0, z: az, ry: 0,
      lift: 0, shown: 1e9, intro: reducedMotion ? 0 : 1, dim: -1, dimEl: null,
    };
    if (isPick) {
      el.className = 'card card--pick';
      el.innerHTML = `
        <div class="pick__face pick__face--front">
          <span class="pick__brand"><svg viewBox="0 0 32 32"><use href="#lume-mark"/></svg>Lume</span>
          <svg class="pick__chip" viewBox="0 0 46 34"><use href="#lume-chip"/></svg>
          <span class="pick__name">NOME COGNOME</span>
          <i class="card__dim" style="border-radius:0"></i>
        </div>
        <div class="pick__face pick__face--back">
          <i class="pick__stripe"></i>
          <span class="pick__num">0000 0000 0000 0000</span>
          <span class="pick__meta"><span>SCAD. 00/00</span><span>COD. 000</span></span>
          <span class="pick__fine">Carta dimostrativa, non valida per i pagamenti.</span>
          <svg class="pick__back-mark" viewBox="0 0 32 32"><use href="#lume-mark"/></svg>
        </div>`;
      pick = c;
    } else {
      el.className = 'card';
      el.style.setProperty('--c', col.hex);
      el.style.setProperty('--ink', col.ink);
      el.style.setProperty('--edge', col.edge);
      el.innerHTML = `<i class="card__chip"></i>${MARK}<i class="card__dim"></i>`;
    }
    el.dataset.hover = '';
    c.dimEl = el.querySelector('.card__dim');
    el._card = c;
    if (!reducedMotion) el.style.opacity = '0';
    world.appendChild(el);
    cards.push(c);
  }
}

let mode = 'rows';   // 'rows' | 'helix' | 'off'
function setMode(m) {
  if (m === mode) return;
  mode = m;
  field.style.visibility = m === 'off' ? 'hidden' : 'visible';
  if (m === 'off') return;
  const k = m === 'helix' ? 'b' : 'a';
  for (const c of cards) { c.x = c[k].x; c.y = c[k].y; c.z = c[k].z; c.ry = c[k].ry; c.shown = 1e9; c.dim = -1; }
}

// stato guidato dallo scroll
const S = { hero: 0, sp: 0, fine: 0 };
// onda
const wave = { row: 0, idx: 0, strength: 0, target: 0, lastHit: -10, idle: 0 };

function hit(el) {
  const c = el && el.closest && el.closest('.card');
  if (c && c._card) {
    wave.row = c._card.r; wave.idx = c._card.i; wave.n = c._card.n; wave.target = 1; wave.lastHit = performance.now() / 1000;
  } else wave.target = 0;
}
window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') hit(e.target); }, { passive: true });
document.addEventListener('mouseleave', () => { wave.target = 0; });
// touch: l'onda segue il dito anche mentre la pagina scorre
const touchHit = (e) => { const t = e.touches[0]; if (t && mode !== 'off') hit(document.elementFromPoint(t.clientX, t.clientY)); };
window.addEventListener('touchstart', touchHit, { passive: true });
window.addEventListener('touchmove', touchHit, { passive: true });
window.addEventListener('touchend', () => { wave.target = 0; }, { passive: true });

let vw = innerWidth, vh = innerHeight, unit = 1;
function measure() {
  vw = innerWidth; vh = innerHeight;
  unit = isMobile ? clamp(vw / 390, 0.8, 1.4) * 0.6 : clamp(Math.min(vw / 1440, vh / 860), 0.55, 1.5);
}


const mix = (a, b, t) => ({
  pitch: lerp(a.pitch, b.pitch, t), yaw: lerp(a.yaw, b.yaw, t), tx: lerp(a.tx, b.tx, t), ty: lerp(a.ty, b.ty, t),
  tz: lerp(a.tz, b.tz, t), D: lerp(a.D, b.D, t), ox: lerp(a.ox, b.ox, t), oy: lerp(a.oy, b.oy, t),
});
// camere: ox/oy in frazione di viewport, il resto in unità mondo
const CAM = isMobile ? {
  hero: { pitch: 32, yaw: 40, tx: 0, ty: -70, tz: 150, D: 240, ox: 0.04, oy: 0.22 },
  walk: { pitch: 58, yaw: 16, tx: 0, ty: 0, tz: -260, D: 420, ox: 0, oy: 0.2 },
  back: { pitch: 66, yaw: 6, tx: 0, ty: 0, tz: -120, D: 1100, ox: 0, oy: 0.3 },
  ring: { pitch: 50, yaw: 0, tx: 0, ty: 0, tz: 0, D: 1150, ox: 0, oy: -0.17 },
} : {
  hero: { pitch: 35, yaw: 38, tx: 60, ty: -70, tz: 200, D: 300, ox: -0.01, oy: 0.47 },
  walk: { pitch: 60, yaw: 14, tx: 0, ty: 0, tz: -300, D: 420, ox: 0.17, oy: 0.06 },
  back: { pitch: 68, yaw: 6, tx: 0, ty: 0, tz: -140, D: 1000, ox: 0.17, oy: 0.12 },
  ring: { pitch: 48, yaw: 0, tx: 0, ty: 0, tz: 0, D: 760, ox: 0, oy: 0.03 },
};

// su finestre alte e strette le file restano agganciate al nome, non al fondo della finestra
const heroOy = CAM.hero.oy;
const fit = () => { measure(); if (!isMobile) CAM.hero.oy = Math.min(heroOy, (0.3 * vw) / vh); };
fit();
window.addEventListener('resize', fit);

let lastKey = '';
const t0 = performance.now();
function frame() {
  if (mode === 'off') return;
  const time = (performance.now() - t0) / 1000;
  const sp = S.sp;
  const q = mode === 'rows' ? ease(span(sp, 0.44, 0.68)) : 0;       // la carta viene in primo piano
  const flip = mode === 'rows' ? ease(span(sp, 0.78, 0.93)) : 0;    // si gira
  const rise = mode === 'rows' ? ease(span(sp, 0.34, 0.47)) : 0;    // esce dalla fila

  // ---- camera
  let cam;
  if (mode === 'rows') {
    const g = clamp(S.hero * 0.22 + ease(span(sp, 0, 0.42)) * 0.78);
    cam = mix(mix(CAM.hero, CAM.walk, g), CAM.back, q);
  } else {
    cam = { ...CAM.ring, yaw: S.fine * 150 + (reducedMotion ? 0 : time * 5) };
  }
  cam.yaw += pointer.sx * 4 * (1 - q * 0.6);
  cam.pitch += -pointer.sy * 2.5 * (1 - q * 0.6);

  const B = new DOMMatrix()
    .translate(0, 0, -cam.D)
    .rotateAxisAngle(1, 0, 0, -cam.pitch)
    .rotateAxisAngle(0, 1, 0, cam.yaw)
    .translate(-cam.tx, -cam.ty, -cam.tz);
  const V = new DOMMatrix().translate(cam.ox * vw, cam.oy * vh, 0).scale3d(unit).multiply(B);
  const key = V.toString();
  const camMoved = key !== lastKey;
  if (camMoved) { world.style.transform = key; lastKey = key; }

  // ---- onda
  wave.strength += (wave.target - wave.strength) * (reducedMotion ? 1 : 0.12);
  const idleWanted = !reducedMotion && wave.target === 0 && time - wave.lastHit > 2.2 ? 1 : 0;
  wave.idle += (idleWanted - wave.idle) * 0.04;
  const calm = 1 - q;
  const helix = mode === 'helix';

  for (const c of cards) {
    let target = 0;
    if (wave.strength > 0.01) {
      if (helix) {
        const d = c.n - wave.n;
        target += wave.strength * (140 * Math.exp(-(d * d) / 3.2) + 26 * Math.exp(-(d * d) / 40));
      } else {
        const dr = Math.abs(c.r - wave.row), di = c.i - wave.idx;
        target += wave.strength * (dr === 0 ? 150 * Math.exp(-(di * di) / 3.2) + 26 * Math.exp(-(di * di) / 40) : (dr === 1 ? 34 : 12) * Math.exp(-(di * di) / 14));
      }
    }
    if (wave.idle > 0.01) {
      const pos = helix ? c.n : c.i;
      const len = helix ? total : PER;
      const center = ((time * (helix ? 9 : 5) + c.r * 7) % (len + 12)) - 6;
      const d = pos - center;
      target += 44 * wave.idle * Math.exp(-(d * d) / 7);
    }
    target *= calm;
    if (c.isPick) target = target * (1 - rise) + rise * 210;
    target -= c.intro * 150;
    c.lift += (target - c.lift) * (reducedMotion ? 1 : 0.16);

    // buio con la distanza: la profondità nello spazio della camera
    if (camMoved || c.dim < 0) {
      const zv = V.m13 * c.x + V.m23 * (c.y - CH / 2) + V.m33 * c.z + V.m43;
      let dim = helix ? clamp((-zv / unit - (cam.D - RING * 0.45)) / (RING * 1.5)) * 0.9 : clamp((-zv / unit - 120) / 1250) * 0.92;
      dim = Math.max(dim, q * 0.8);
      if (c.isPick) dim *= 1 - q;
      if (Math.abs(dim - c.dim) > 0.012) { c.dim = dim; c.dimEl.style.opacity = dim.toFixed(3); }
    }

    if (c.isPick) continue;
    if (Math.abs(c.lift - c.shown) > 0.05) {
      c.shown = c.lift;
      c.el.style.transform = `translate3d(${c.x}px, ${(c.y - CH / 2 - c.lift).toFixed(2)}px, ${c.z.toFixed(1)}px) rotateY(${c.ry.toFixed(2)}deg) rotateX(${(-Math.max(0, c.lift) * 0.075).toFixed(2)}deg)`;
    }
  }

  // ---- la carta scelta
  const c = pick;
  if (q <= 0.0001) {
    c.el.style.transform = `translate3d(${c.x}px, ${(c.y - CH / 2 - c.lift).toFixed(2)}px, ${c.z.toFixed(1)}px) rotateY(${c.ry.toFixed(2)}deg) rotateZ(90deg) scale(${PSCALE})`;
  } else {
    // posa di partenza nello spazio della camera (prima di offset e scala), posa finale di faccia
    const p0 = B.transformPoint(new DOMPoint(c.x, c.y - CH / 2 - c.lift, c.z));
    const endW = isMobile ? vw * 0.86 : Math.min(vw * 0.4, vh * 0.66 * 1.586);
    const endS = endW / (PW * unit);
    const ex = ((isMobile ? 0 : vw * 0.2) - cam.ox * vw) / unit;
    const ey = ((isMobile ? vh * 0.2 : vh * 0.02) - cam.oy * vh) / unit;
    const px = lerp(p0.x, ex, q), py = lerp(p0.y, ey, q) - Math.sin(q * Math.PI) * 70, pz = lerp(p0.z, 0, q);
    const settle = span(q, 0.7, 1);
    const pose = new DOMMatrix()
      .translate(px, py, pz)
      .rotateAxisAngle(1, 0, 0, -cam.pitch * (1 - q) - pointer.sy * 7 * settle)
      .rotateAxisAngle(0, 1, 0, cam.yaw * (1 - q) + flip * 180 + pointer.sx * 10 * settle)
      .rotateAxisAngle(0, 0, 1, 90 * (1 - q) - 4 * settle * (1 - flip))
      .scale3d(lerp(PSCALE, endS, q));
    c.el.style.transform = B.inverse().multiply(pose).toString();
  }
}
gsap.ticker.add(frame);

/* =========================================================================================
   SCENE GUIDATE DALLO SCROLL
   ========================================================================================= */

// 2. scelta: pinned. Creata per prima perché sposta tutto ciò che segue.
const steps = qsa('.step');
const gauge = qs('.scelta__gauge i');
const windows = [[-1, 0.36], [0.52, 0.76], [0.83, 2]];
const stScelta = progress('.scelta__pin', (p) => {
  S.sp = p;
  steps.forEach((el, k) => {
    const [a, b] = windows[k];
    const o = clamp(span(p, a - 0.05, a + 0.02) * (1 - span(p, b - 0.02, b + 0.05)));
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    const shift = (1 - o) * (p < (a + b) / 2 ? 30 : -30);
    el.style.transform = isMobile ? `translate3d(0, ${shift.toFixed(1)}px, 0)` : `translate3d(0, calc(-50% + ${shift.toFixed(1)}px), 0)`;
  });
  gauge.style.transform = isMobile ? `scaleX(${p.toFixed(3)})` : `scaleY(${p.toFixed(3)})`;
}, { start: 'top top', end: '+=340%', pin: true, anticipatePin: 1 });

// hero: quanto è uscita
progress('#hero', (p) => { S.hero = p; }, { start: 'top top', end: 'bottom top' });

// 5. colori: pinned, ventaglio
const fanCards = qsa('.fan-card');
const fan = qs('.colori__fan');
const nameEl = qs('.colori__name span');
const noteEl = qs('.colori__note');
const countEl = qs('.colori__count span');
fanCards.forEach((b) => {
  const c = byId[b.dataset.color];
  b.style.setProperty('--c', c.hex); b.style.setProperty('--ink', c.ink); b.style.setProperty('--edge', c.edge);
  b.insertAdjacentHTML('beforeend', `<i class="fan-card__pin"></i><i class="fan-card__chip"></i><svg class="fan-card__mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#lume-mark"/></svg><span class="fan-card__label" aria-hidden="true">${c.name}</span>`);
  b.dataset.hover = '';
});
const F = { p: 0, open: 0, active: 0, hover: -1, lift: fanCards.map(() => 0), live: false, chosen: 'petrolio' };
const FAN_A = isMobile ? 8.5 : 12.5;
const OPEN_END = 0.2;
function showColor(k) {
  const c = COLORS[k];
  nameEl.textContent = c.name;
  noteEl.innerHTML = `<b>${c.name}</b><span>${c.note}</span><i>${F.chosen === c.id ? 'La tua scelta' : (finePointer ? 'Clicca la carta per sceglierla' : 'Tocca la carta per sceglierla')}</i>`;
  countEl.textContent = String(k + 1).padStart(2, '0');
  if (!reducedMotion) gsap.fromTo(nameEl, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', overwrite: true });
}
const stColori = progress('.colori__pin', (p) => {
  F.p = p;
  F.open = ease(span(p, 0, OPEN_END));
  const k = Math.min(5, Math.floor(span(p, OPEN_END, 1) * 6));
  if (k !== F.active) { F.active = k; showColor(k); }
}, { start: 'top top', end: '+=300%', pin: true, anticipatePin: 1, onToggle: (st) => { F.live = st.isActive; } });
showColor(0);
setChosen('petrolio');
function fanFrame() {
  const r = qs('.colori__pin').getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  fan.style.transform = `rotateX(${(10 - pointer.sy * 6).toFixed(2)}deg) rotateY(${(pointer.sx * 12).toFixed(2)}deg)`;
  fanCards.forEach((b, i) => {
    const on = F.open > 0.6 && i === F.active ? 1 : 0;
    const hov = i === F.hover && !on ? 0.4 : 0;
    F.lift[i] += (Math.max(on, hov) - F.lift[i]) * (reducedMotion ? 1 : 0.14);
    const a = F.lift[i];
    const ang = (i - 2.5) * FAN_A * F.open;
    const stackY = (1 - F.open) * i * -3;
    b.style.transform = `rotate(${ang.toFixed(2)}deg) translate3d(0, ${(stackY - a * (isMobile ? 46 : 78)).toFixed(1)}px, ${(a * 70 + i * 0.5).toFixed(1)}px) scale(${(1 + a * 0.07).toFixed(3)})`;
    b.style.zIndex = a > 0.5 ? 10 : i;
  });
}
gsap.ticker.add(fanFrame);
fanCards.forEach((b, i) => {
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') F.hover = i; });
  b.addEventListener('pointerleave', () => { if (F.hover === i) F.hover = -1; });
  b.addEventListener('click', () => {
    F.chosen = b.dataset.color;
    setChosen(F.chosen);
    const pT = OPEN_END + ((i + 0.5) / 6) * (1 - OPEN_END);
    const y = stColori.start + (stColori.end - stColori.start) * pT;
    if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo(0, y);
    showColor(i);
  });
});

// 6. strati: pinned, la carta si apre
const stack = qs('.stack');
const layers = qsa('.layer');
const floor = qs('.stack__floor');
const items = qsa('.strati__list li');
const L = { p: 0 };
progress('.strati__pin', (p) => { L.p = p; }, { start: 'top top', end: '+=260%', pin: true, anticipatePin: 1 });
function stackFrame() {
  const r = stack.getBoundingClientRect();
  if (r.bottom < -200 || r.top > innerHeight + 200) return;
  const p = L.p;
  const w = stack.offsetWidth;
  const back = 1 - ease(span(p, 0.88, 1));
  const gapZ = w * 0.15;
  stack.style.transform = `rotateX(${(58 - pointer.sy * 5).toFixed(2)}deg) rotateZ(${(-30 - p * 24 + pointer.sx * 7).toFixed(2)}deg)`;
  const base = ease(span(p, 0, 0.16)) * w * 0.07 * back;
  layers.forEach((el, k) => {
    const s = k === 0 ? 0 : ease(span(p, 0.1 + 0.16 * (k - 1), 0.36 + 0.16 * (k - 1))) * back;
    el.style.transform = `translate3d(0, 0, ${(base + s * k * gapZ).toFixed(1)}px)`;
    const on = k === 0 ? p > 0.02 : s > 0.45;
    const li = items.find((n) => +n.dataset.layer === k);
    if (li) li.classList.toggle('is-on', on || p >= 0.88);
  });
  // l'ombra piatta sul foglio si allontana quando la carta si stacca
  floor.style.transform = `translate3d(${(base * 0.9).toFixed(1)}px, ${(base * 0.9).toFixed(1)}px, 0)`;
}
gsap.ticker.add(stackFrame);

// 3. chiaro: telefono, solidi a velocità diverse, la carta che si avvicina
const chiaroStage = qs('.chiaro__stage');
const phoneWrap = qs('.phone-wrap');
const tap = qs('.tap');
const movers = qsa('.chiaro [data-speed]').map((el) => ({ el, v: parseFloat(el.dataset.speed) * (isMobile ? 0.5 : 1) }));
progress('#chiaro', (p) => {
  for (const m of movers) {
    if (m.el === tap) continue;
    m.el.style.transform = `translate3d(0, ${((0.5 - p) * m.v).toFixed(1)}px, 0) rotate(${((p - 0.5) * m.v * 0.06).toFixed(2)}deg)`;
  }
  phoneWrap.style.transform = `translate(-50%, -50%) rotateY(${lerp(-24, 12, p).toFixed(2)}deg) rotateZ(${lerp(4, -3, p).toFixed(2)}deg)`;
  const t = ease(span(p, 0.3, 0.56));
  tap.style.transform = `translate(-50%, -50%) translate3d(${(-t * (isMobile ? 46 : 62)).toFixed(1)}%, ${(t * 30).toFixed(1)}%, 0) rotate(${(-14 * t).toFixed(2)}deg)`;
  chiaroStage.classList.toggle('is-paid', p > 0.5);
}, { start: 'top bottom', end: 'bottom top' });

// 4. manifesto: la carta attraversa le due righe
const lineA = qs('.manifesto__line--a');
const lineB = qs('.manifesto__line--b');
const mCard = qs('.manifesto__card');
const mShadow = qs('.manifesto__shadow');
progress('#manifesto', (p) => {
  const k = isMobile ? 0.5 : 1;
  lineA.style.transform = `translate3d(${lerp(-5, 5, p) * k}vw, 0, 0)`;
  lineB.style.transform = `translate3d(${lerp(7, -5, p) * k}vw, 0, 0)`;
  const y = lerp(-30, 30, p), rz = lerp(-30, 18, p), ry = lerp(-46, 38, p);
  mCard.style.transform = `translate3d(0, ${y.toFixed(2)}vh, 0) rotateZ(${rz.toFixed(2)}deg) rotateY(${(ry + pointer.sx * 8).toFixed(2)}deg) rotateX(14deg)`;
  mShadow.style.transform = `translate3d(${isMobile ? 16 : 34}px, calc(${y.toFixed(2)}vh + ${isMobile ? 20 : 42}px), 0) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateX(14deg)`;
}, { start: 'top bottom', end: 'bottom top' });

// 7. fine: l'anello gira con lo scroll
const stFine = progress('#fine', (p) => { S.fine = p; }, { start: 'top bottom', end: 'bottom bottom' });
const stChiaro = ScrollTrigger.create({ trigger: '#chiaro', start: 'top top' });
function modeFrame() {
  const y = window.scrollY;
  setMode(y < stChiaro.start ? 'rows' : y > stFine.start ? 'helix' : 'off');
}
gsap.ticker.add(modeFrame);

// tema della nav sopra le sezioni chiare
const nav = qs('.nav');
qsa('main > section').forEach((s) => {
  ScrollTrigger.create({
    trigger: s.closest('.pin-spacer') || s, start: 'top 36px', end: 'bottom 36px',
    onToggle: (st) => { if (st.isActive) nav.dataset.theme = s.dataset.theme || 'dark'; },
  });
});

// piani che seguono il puntatore
depthLayers(document, pointer, { strength: 22 });

// pulsanti magnetici (solo mouse)
if (finePointer && !reducedMotion) {
  qsa('[data-magnet]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.28); yTo((e.clientY - r.top - r.height / 2) * 0.28);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* =========================================================================================
   AVVIO
   ========================================================================================= */
boot(['media/cubo.webp', 'media/monete.webp'].map(preload), {
  onReady: () => {
    autoReveal();
    if (reducedMotion) return;
    // le carte salgono dal buio, dalla più lontana alla più vicina
    for (const c of cards) {
      const delay = 0.15 + (PER - c.i) * 0.035 + c.r * 0.12;
      gsap.to(c, { intro: 0, duration: 1.1, delay, ease: 'power3.out' });
      gsap.to(c.el, { opacity: 1, duration: 0.5, delay });
    }
  },
});
