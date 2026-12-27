// MINIMA — piccola collezione di microcar di fantasia (Flat Depth Collection Vol. 03).
// Cuore: slider pinned in cui l'auto passa tra le lettere del proprio nome, le ruote girano davvero
// (dischi ritagliati dal profilo e ruotati in base ai pixel percorsi), il corpo beccheggia quando frena
// e il nuovo colore della sala entra come un cerchio pieno che parte dall'auto in arrivo.
// Ogni auto è una sola: il modello 3D di js/auto3d.js. Nella sala tutte le auto visibili sono il modello, in un unico canvas;
// le immagini (media/*-lato.webp, *-ruota*.webp, *-34.webp) sono render dello stesso modello con la stessa inquadratura,
// usate dove un canvas per auto sarebbe troppo (manifesto, anni, misure, finale) e come ripiego senza WebGL.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, tilt, autoReveal, progress, preload, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

/* ------------------------------------------------------------------ dati (tutti di fantasia) */
const CARS = [
  {
    key: 'nocciola', lampV: 0.624, seat: '#efe6d0', name: 'Nocciola', model: '250', country: 'Italia', years: '1955 – 1961', born: 1955,
    bg: '#b99c7b', body: '#b3c6a7', roof: '#efe6d0', len: 2440, wid: 1280, w: 1007, h: 516, w34: 933, h34: 573,
    wheels: [{ x: 0.1857, y: 0.8043, d: 0.1708 }, { x: 0.8173, y: 0.8043, d: 0.1728 }], rt: 0.0983, front: [4],
    shape: { pF: 3.0, pR: 3.2, taper: 0, cab: [0.36, 0.7], lamp: [0.64, 0.0] },
    blurb: 'Due posti, un portapacchi e una valigia sola. Nata per le domeniche al lago e per i parcheggi dove le altre rinunciano.',
    text: 'Guscio tondo, tetto color panna e motore dietro i sedili. Il portapacchi è di serie: dentro, oltre a due persone, non entra altro.',
    specs: [['Motore', 'bicilindrico 247 cm³'], ['Potenza', '12 CV'], ['Velocità', '82 km/h'], ['Posti', '2'], ['Lunghezza', '2 440 mm'], ['Larghezza', '1 280 mm'], ['Altezza', '1 250 mm'], ['Peso', '365 kg']],
    flag: 'Italia. Due posti e un portapacchi: la prima della fila.',
  },
  {
    key: 'pfiff', lampV: 0.59, seat: '#d9c9a6', name: 'Pfiff', model: '300', country: 'Austria', years: '1957 – 1963', born: 1957,
    bg: '#9a97ad', body: '#f6d37c', roof: '#f8da8c', len: 2500, wid: 1300, w: 996, h: 574, w34: 931, h34: 620,
    wheels: [{ x: 0.1717, y: 0.8293, d: 0.1566 }, { x: 0.8173, y: 0.831, d: 0.1566 }], rt: 0.096, front: [2],
    shape: { pF: 3.8, pR: 4.2, taper: 0, cab: [0.28, 0.82], lamp: [0.62, 0.0] },
    blurb: 'Quattro posti veri in due metri e mezzo. Alta come un armadio, gialla come il burro: in salita la sentivi arrivare dal fischio.',
    text: 'La più alta della collezione: ci si sale quasi in piedi. Quattro finestre grandi, due porte incernierate al centro e un motore che in montagna fischia.',
    specs: [['Motore', 'bicilindrico 298 cm³'], ['Potenza', '15 CV'], ['Velocità', '88 km/h'], ['Posti', '4'], ['Lunghezza', '2 500 mm'], ['Larghezza', '1 300 mm'], ['Altezza', '1 440 mm'], ['Peso', '440 kg']],
    flag: 'Austria. Quattro posti veri, in piedi o quasi.',
  },
  {
    key: 'knop', lampV: 0.58, seat: '#9b4038', name: 'Knop', model: '200', country: 'Paesi Bassi', years: '1959 – 1964', born: 1959,
    bg: '#95ad8e', body: '#abe7df', roof: null, len: 2170, wid: 1210, w: 969, h: 440, w34: 958, h34: 559,
    wheels: [{ x: 0.1899, y: 0.7523, d: 0.1816 }, { x: 0.805, y: 0.7568, d: 0.1796 }], rt: 0.1105, front: [1],
    shape: { pF: 2.4, pR: 2.6, taper: 0, cab: [0.4, 0.67], lamp: [0.73, 0.02] },
    blurb: 'Un bottone con il volante. Niente tetto e niente portiere vere: si scavalca, si mette in moto e ci si bagna volentieri.',
    text: 'La più corta e la più leggera. La capote di tela si ripiega dietro il sedile unico in pelle rossa; il parabrezza è l\'unica cosa che sta dritta.',
    specs: [['Motore', 'monocilindrico 197 cm³'], ['Potenza', '9 CV'], ['Velocità', '74 km/h'], ['Posti', '2'], ['Lunghezza', '2 170 mm'], ['Larghezza', '1 210 mm'], ['Altezza', '985 mm'], ['Peso', '290 kg']],
    flag: 'Paesi Bassi. Senza tetto e senza portiere: si scavalca.',
  },
  {
    key: 'bolha', lampV: 0.674, seat: '#efe6d0', name: 'Bolha', model: '350', country: 'Portogallo', years: '1962 – 1966', born: 1962,
    bg: '#88a5af', body: '#f5867e', roof: '#efe6d0', len: 2840, wid: 1260, w: 995, h: 423, w34: 895, h34: 497,
    wheels: [{ x: 0.1779, y: 0.7967, d: 0.1387 }, { x: 0.8, y: 0.7967, d: 0.1367 }], rt: 0.0844, front: [2],
    shape: { pF: 2.9, pR: 2.4, taper: 0.18, cab: [0.32, 0.65], lamp: [0.62, 0.0] },
    blurb: 'Una goccia con il tetto di vetro. La più lunga delle quattro, e comunque più corta di una canoa a due posti.',
    text: 'Coda lunga, muso tondo e un abitacolo tutto vetro con i montanti sottili. La striscia cromata sul fianco è l\'unico vezzo che si concede.',
    specs: [['Motore', 'bicilindrico 346 cm³'], ['Potenza', '18 CV'], ['Velocità', '96 km/h'], ['Posti', '2 + 2'], ['Lunghezza', '2 840 mm'], ['Larghezza', '1 260 mm'], ['Altezza', '1 205 mm'], ['Peso', '480 kg']],
    flag: 'Portogallo. Una goccia con l\'abitacolo di vetro.',
  },
];
const N = CARS.length;
const MAXLEN = 2840;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const q = (s, r = document) => r.querySelector(s);
const outCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);

/* ------------------------------------------------------------------ rig dell'auto
   Corpo (render di profilo del modello 3D, muso a sinistra) + due dischi ruota ritagliati dallo stesso render.
   Nella sala il rig resta il motore del movimento (ruote, beccheggio) anche quando a vederlo è il modello 3D.
   move(x, scala) dichiara la posizione sullo schermo: dal delta si ricavano la rotazione delle ruote
   (delta / raggio del pneumatico) e l'accelerazione, che carica una molla per il beccheggio.
   In frenata il perno è la ruota anteriore (si alza la coda), in partenza la posteriore (si alza il muso). */
const rigs = [];
class Rig {
  constructor(car, { flip = false, alt = '' } = {}) {
    this.car = car; this.flip = flip;
    this.el = el('span', 'car' + (flip ? ' is-flip' : ''));
    this.body = el('span', 'car__body');
    const img = el('img', 'car__img');
    img.src = `media/${car.key}-lato.webp`; img.alt = alt; img.width = car.w; img.height = car.h; img.decoding = 'async'; img.draggable = false;
    this.body.appendChild(img);
    const ar = car.h / car.w;
    this.wheels = car.wheels.map((wh, i) => {
      const w = el('img', 'car__wheel');
      w.src = `media/${car.key}-ruota${i + 1}.webp`; w.alt = ''; w.decoding = 'async'; w.draggable = false;
      w.style.width = (wh.d * 100) + '%';
      w.style.left = ((wh.x - wh.d / 2) * 100) + '%';
      w.style.top = ((wh.y - wh.d / ar / 2) * 100) + '%';
      this.body.appendChild(w);
      return w;
    });
    this.el.appendChild(this.body);
    this.w0 = 100; this.scale = 1; this.x = 0; this.px = null; this.v = 0; this.a = 0; this.pitch = 0; this.pv = 0; this.ang = 0; this.dirty = true;
    rigs.push(this);
  }
  size(w) { this.w0 = w; this.el.style.width = w.toFixed(1) + 'px'; this.px = null; }
  get height() { return this.w0 * this.car.h / this.car.w; }
  move(x, scale = 1) { this.x = x; this.scale = scale; }
  tick(dt) {
    if (this.px === null) { this.px = this.x; this.v = 0; this.a = 0; }
    const W = this.w0 * this.scale;
    let dx = this.x - this.px; this.px = this.x;
    if (Math.abs(dx) > W * 4) dx = 0; // teletrasporto (resize, salto di sezione): niente fisica
    if (dx !== 0) { this.ang += dx / (this.car.rt * W); this.dirty = true; }
    if (!reducedMotion) {
      const v = lerp(this.v, dx / dt, 0.3);
      this.a = lerp(this.a, (v - this.v) / dt, 0.25); this.v = v;
      const target = clamp(-(this.a / W) * 0.5, -2.6, 2.6);
      this.pv += ((target - this.pitch) * 140 - this.pv * 7) * dt;
      this.pitch += this.pv * dt;
      if (Math.abs(this.pitch) > 0.004 || Math.abs(this.pv) > 0.02) this.dirty = true;
    }
    if (!this.dirty) return;
    this.dirty = false;
    const inner = this.flip ? -this.pitch : this.pitch;
    const pivot = inner < 0 ? this.car.wheels[0].x : this.car.wheels[1].x;
    this.body.style.transformOrigin = `${(pivot * 100).toFixed(1)}% 100%`;
    this.body.style.transform = `rotate(${inner.toFixed(3)}deg)`;
    const a = (this.flip ? -this.ang : this.ang).toFixed(4);
    for (const w of this.wheels) w.style.transform = `rotate(${a}rad)`;
  }
}

/* ------------------------------------------------------------------ disegno dall'alto (SVG, muso in su)
   La pianta è la stessa superellisse della scocca 3D (js/auto3d.js, `plan`): muso e coda con i loro esponenti. */
function planW(s, t) {
  const p = t < 0 ? s.pF : s.pR;
  let w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), p)), 1 / p);
  if (s.taper && t > 0.2) w *= 1 - s.taper * Math.pow((t - 0.2) / 0.8, 1.5);
  return w;
}
function bodyPath(W, L, s) {
  const n = 56, R = [], Lf = [];
  for (let i = 0; i <= n; i++) {
    const t = -Math.cos(Math.PI * i / n), y = ((t + 1) / 2 * L).toFixed(1), hw = planW(s, t) * W / 2;
    R.push(`${(W / 2 + hw).toFixed(1)} ${y}`); Lf.unshift(`${(W / 2 - hw).toFixed(1)} ${y}`);
  }
  return `M${R.join('L')}L${Lf.join('L')}Z`;
}
function drawTop(car, { shadow = false, beams = false, dims = false } = {}) {
  const W = car.wid / 10, L = car.len / 10, s = car.shape;
  const path = bodyPath(W, L, s);
  if (shadow) return `<svg viewBox="0 0 ${W} ${L}" aria-hidden="true"><path d="${path}" fill="#15130f"/></svg>`;
  // fari dove la pianta raggiunge la loro distanza dalla mezzeria, come nel modello
  const [lz, ly] = s.lamp, fy = L * car.wheels[0].x, ry = L * car.wheels[1].x;
  const hx = W / 2 * (1 - lz), hy = L * ((1 - Math.pow(1 - Math.pow(lz, s.pF), 1 / s.pF)) / 2 + ly) + 4;
  let g = '';
  for (const y of [fy, ry]) g += `<rect x="-4" y="${y - 24}" width="14" height="48" rx="5" fill="#1c1a17"/><rect x="${W - 10}" y="${y - 24}" width="14" height="48" rx="5" fill="#1c1a17"/>`;
  if (beams) g += `<g class="beam" fill="#f3ead8"><path d="M${hx} ${hy}l-26 -86h52z"/><path d="M${W - hx} ${hy}l-26 -86h52z"/></g>`;
  g += `<path d="${path}" fill="${car.body}"/>`;
  const c0 = L * s.cab[0], c1 = L * s.cab[1];
  if (car.roof) {
    g += `<path d="M${W * 0.16} ${c0 + 4}L${W * 0.22} ${c0 - L * 0.085}Q${W / 2} ${c0 - L * 0.115} ${W * 0.78} ${c0 - L * 0.085}L${W * 0.84} ${c0 + 4}Z" fill="#5f6a66"/>`;
    g += `<path d="M${W * 0.18} ${c1 - 4}L${W * 0.26} ${c1 + L * 0.06}Q${W / 2} ${c1 + L * 0.08} ${W * 0.74} ${c1 + L * 0.06}L${W * 0.82} ${c1 - 4}Z" fill="#5f6a66"/>`;
    g += `<rect x="${W * 0.13}" y="${c0}" width="${W * 0.74}" height="${c1 - c0}" rx="${W * 0.14}" fill="${car.roof}"/>`;
  } else {
    g += `<rect x="${W * 0.15}" y="${c0}" width="${W * 0.7}" height="${c1 - c0}" rx="${W * 0.12}" fill="#3b2a26"/>`;
    g += `<rect x="${W * 0.2}" y="${c0 + (c1 - c0) * 0.42}" width="${W * 0.6}" height="${(c1 - c0) * 0.44}" rx="8" fill="#9b4038"/>`;
    g += `<rect x="${W * 0.14}" y="${c1 - 6}" width="${W * 0.72}" height="${L * 0.1}" rx="9" fill="#d9c49d"/>`;
    g += `<rect x="${W * 0.14}" y="${c0 - 7}" width="${W * 0.72}" height="7" rx="3.5" fill="#cfd8d3"/>`;
    g += `<circle cx="${W * 0.36}" cy="${c0 + (c1 - c0) * 0.22}" r="9" fill="none" stroke="#15130f" stroke-width="3.5"/>`;
  }
  if (car.key === 'nocciola') g += `<rect x="${W * 0.27}" y="${L * 0.83}" width="${W * 0.46}" height="${L * 0.1}" rx="4" fill="#b8743f"/>`;
  g += `<circle cx="${hx}" cy="${hy}" r="6.5" fill="#f3ead8"/><circle cx="${W - hx}" cy="${hy}" r="6.5" fill="#f3ead8"/>`;
  if (!dims) return `<svg viewBox="0 0 ${W} ${L}" aria-hidden="true">${g}</svg>`;
  const t = 'font-family="Antonio, sans-serif" font-size="17" letter-spacing="1" fill="#221e19"';
  const d = `<g stroke="#221e19" stroke-width="1.6" fill="none"><path d="M${W + 30} 0V${L}M${W + 22} 0h16M${W + 22} ${L}h16"/><path d="M0 ${L + 28}H${W}M0 ${L + 20}v16M${W} ${L + 20}v16"/></g>`
    + `<text x="${W + 44}" y="${L / 2 + 6}" ${t}>${car.len} mm</text><text x="${W / 2}" y="${L + 54}" text-anchor="middle" ${t}>${car.wid} mm</text>`;
  return `<svg viewBox="-20 -14 ${W + 150} ${L + 84}" role="img" aria-label="Disegno dall'alto di ${car.name} ${car.model}: lunghezza ${car.len} millimetri, larghezza ${car.wid} millimetri">${g}${d}</svg>`;
}

/* ------------------------------------------------------------------ avvio */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const root = document.documentElement;
const lenis = smoothScroll();
if (lenis) lenis.stop();
const pointer = createPointer({ smooth: 0.09 });
const cursor = customCursor();
const nav = q('#nav');
const layouts = [];
const scrollToY = (y, smooth = true) => {
  if (lenis) lenis.scrollTo(y, smooth ? { duration: 0.95, easing: (t) => 1 - Math.pow(1 - t, 3) } : { immediate: true });
  else window.scrollTo({ top: y, behavior: smooth && !reducedMotion ? 'smooth' : 'auto' });
};

/* 3D vero: il modulo (Three.js + costruzione dei modelli) si carica in parallelo e conta nel caricamento.
   Un solo visore con canvas trasparente, spostato tra palco, giro e scheda: `G.want` dice chi lo usa in questo fotogramma. */
const hasGL = (() => {
  if (/[?&]nowebgl\b/.test(location.search)) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
})();
const G = { ok: false, V: null, build: null, models: {}, owner: null, want: 'hero', key: '' };
const gl3d = !hasGL ? Promise.resolve(false) : import('./js/auto3d.js').then(async (mod) => {
  G.V = mod.createViewer(); G.build = mod.buildCar;
  G.models[CARS[0].key] = await mod.buildCar(CARS[0]);
  G.V.setModel(G.models[CARS[0].key]); G.V.warm(); // gli shader si compilano qui, dentro il caricamento, non al primo fotogramma utile
  G.ok = true; return true;
}).catch(() => false);
const loadOthers = () => { if (G.ok) CARS.slice(1).forEach((c) => G.build(c).then((m) => { G.models[c.key] = m; }).catch(() => {})); };
const useGL = (owner, host) => { if (G.owner !== owner) { G.owner = owner; G.key = ''; G.V.attach(host); } };
const drawGL = (key) => { if (key !== G.key || G.V.dirty) { G.key = key; G.V.render(); } };
const nearAngle = (target, cur) => target + Math.PI * 2 * Math.round((cur - target) / (Math.PI * 2));

/* ================================================================== 1. COLLEZIONE (e apertura) */
const show = (() => {
  const sec = q('#collezione'), stage = q('#stage'), glHost = q('#heroGl');
  const bg = q('.show__bg', sec), back = q('.show__names--back', sec), front = q('.show__names--front', sec);
  const shadows = q('.show__shadows', sec), carsL = q('.show__cars', sec), rail = q('.rail', sec), ring = q('.rail__ring', sec), blurbs = q('.blurbs', sec);
  const prev = q('#prev'), next = q('#next'), openBtn = q('#openSheet');
  stage.dataset.drag = '';
  const S = CARS.map((car, j) => {
    const disc = el('div', 'disc'); disc.style.background = car.bg; bg.appendChild(disc);
    const mk = (layer) => {
      const nm = el('div', 'nm', `<div class="nm__meta"><span>${car.country}</span><span>${car.years}</span></div><span class="nm__word">${[...car.name.toUpperCase()].map((c, i) => `<span${car.front.includes(i) ? ' class="is-front"' : ''}>${c}</span>`).join('')}</span>`);
      layer.appendChild(nm); return nm;
    };
    const nb = mk(back), nf = mk(front);
    const shd = el('div', 'shd'); shadows.appendChild(shd);
    const slot = el('button', 'slot'); slot.type = 'button'; slot.setAttribute('aria-label', `${car.name} ${car.model}, ${car.country}, ${car.years}: apri la scheda`);
    const rig = new Rig(car); slot.appendChild(rig.el); carsL.appendChild(slot);
    const blurb = el('p', 'blurb', `<b>${car.name} ${car.model}.</b> ${car.blurb}`); blurbs.appendChild(blurb);
    const tick = el('button', 'rail__tick'); tick.type = 'button'; tick.setAttribute('aria-label', `${car.name} ${car.model}`);
    rail.insertBefore(tick, ring);
    return { car, disc, nb, nf, shd, slot, rig, blurb, tick, word: [q('.nm__word', nb), q('.nm__word', nf)] };
  });
  // contatore di caricamento: sta al posto del nome, con lo stesso carattere e la stessa misura
  const count = el('div', 'nm count', '<div class="nm__meta"><span>Caricamento</span><span>Minima · 1955 – 1966</span></div><span class="nm__word"><span>0</span><span>0</span><span>0</span></span>');
  back.appendChild(count);
  const digits = [...q('.nm__word', count).children], pct = q('#loadPct');
  const num = q('#showNum'), numB = q('b', num), numD = [...numB.children], numV = { v: +CARS[0].model, shown: '' };
  const setNum = (v) => { const t = String(Math.round(v)).padStart(3, '0'); if (t === numV.shown) return; numV.shown = t; numD.forEach((d, i) => { d.textContent = t[i]; }); };
  const lineEl = q('.rail__line', sec);
  const m = { vw: 0, vh: 0, ground: 0, gapCar: 0, gapName: 0, D: 0, railW: 0, step: 1 };
  const st = { pos: 0, target: 0, intro: reducedMotion ? 1 : -0.3, burst: reducedMotion ? 1 : 0, cur: -1, open: false, entered: false, gl: false, ringP: 0, ringOn: true, tiltA: 0, inView: 1 };

  function layout() {
    m.vw = sec.clientWidth; m.vh = sec.clientHeight;
    const mob = m.vw <= 760;
    const tallest = Math.max(...CARS.map((c) => c.len * c.h / c.w));
    const unit = Math.min((mob ? 0.88 : 0.43) * m.vw / MAXLEN, (mob ? 0.26 : 0.36) * m.vh / tallest);
    m.ground = Math.round(m.vh * (mob ? 0.55 : 0.63));
    m.gapCar = m.vw * (mob ? 0.76 : 0.6); m.gapName = m.vw * 1.12;
    m.D = Math.hypot(m.vw, m.vh) * 2.5;
    m.step = window.innerHeight * (mob ? 0.8 : 1);
    m.railW = rail.clientWidth - 44;
    for (const s of S) {
      s.w = s.car.len * unit; s.h = s.w * s.car.h / s.car.w; s.rig.size(s.w);
      s.slot.style.width = s.w + 'px';
      for (const w of s.word) w.style.fontSize = '100px';
      const em = s.word[0].offsetWidth / 100;
      const F = Math.min(m.vh * (mob ? 0.24 : 0.33), (m.vw * (mob ? 0.92 : 0.74)) / em);
      for (const w of s.word) w.style.fontSize = F.toFixed(1) + 'px';
      s.F = F; s.nw = s.nb.offsetWidth; s.nh = s.nb.offsetHeight;
      s.lift = s.h * 0.5 - F * 0.05;
      s.sw = s.w * 0.94; s.sh = s.w * 0.06;
      s.shd.style.width = s.sw + 'px'; s.shd.style.height = s.sh + 'px';
      s.disc.style.width = s.disc.style.height = m.D + 'px'; s.disc.style.margin = (-m.D / 2) + 'px 0 0 ' + (-m.D / 2) + 'px';
      s.bw = Math.round(s.w * 1.5); s.bh = Math.round(s.h * 1.9);
      s.foc = { x: 0, y: 0, z: 0 };
    }
    // il canvas 3D copre tutto il palco: ci stanno tutte le auto visibili, ognuna nel suo posto
    glHost.style.width = m.vw + 'px'; glHost.style.height = m.vh + 'px';
    if (G.owner === 'hero') G.V.size();
    if (count.isConnected) {
      q('.nm__word', count).style.fontSize = Math.min(m.vh * (mob ? 0.24 : 0.33), m.vw * 0.5).toFixed(1) + 'px';
      const cw = count.offsetWidth, ch = count.offsetHeight;
      count.style.transform = `translate3d(${(-cw / 2).toFixed(1)}px, ${(m.ground - S[0].lift - ch).toFixed(1)}px, 0)`;
    }
    G.key = '';
  }

  function render(p) {
    const P = st.pos - (1 - st.intro);
    const k = m.vw <= 760 ? 0.5 : 1;
    // chi usa il visore 3D in questo fotogramma
    G.want = st.open ? 'sheet' : (giro.on ? 'giro' : 'hero');
    /* Tutte le auto della sala sono il modello 3D, nello stesso canvas: quella al centro, quelle che entrano ed escono e
       quelle tagliate dai bordi. Le immagini di profilo (render dello stesso modello, stessa inquadratura) restano solo
       finché il modello non è pronto, quando il canvas serve al giro o alla scheda, e senza WebGL: di lato coincidono
       al pixel, quindi il passaggio non si vede. Il puntatore gira solo l'auto al centro, e il suo peso torna a zero
       prima di ogni passaggio (apertura, uscita dalla sala). */
    const heroGL = G.ok && G.want === 'hero' && window.scrollY < trig.end + m.vh * 0.5;
    const items = [];
    let key = '';
    S.forEach((s, j) => {
      const d = j - P, ad = Math.min(Math.abs(d), 1);
      const far = Math.abs(d) > 1.7;
      const sc = lerp(1, 0.82, ad);
      const cx = d * m.gapCar + p.sx * (16 + 20 * ad) * k;
      const hide = far || (st.open && j === st.cur);
      s.slot.style.visibility = hide ? 'hidden' : 'visible';
      s.shd.style.visibility = hide ? 'hidden' : 'visible';
      const gy = m.ground + p.sy * 3 * k;
      s.slot.style.transform = `translate3d(${(cx - s.w / 2).toFixed(2)}px, ${(gy - s.h).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
      s.rig.move(cx, sc);
      s.shd.style.transform = `translate3d(${(cx - s.sw / 2 - p.sx * 9 * k).toFixed(2)}px, ${(m.ground - s.sh * 0.55).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
      const nx = d * m.gapName - p.sx * 12 * k - s.nw / 2, ny = m.ground - s.lift - s.nh - p.sy * 5 * k;
      const nt = `translate3d(${nx.toFixed(2)}px, ${ny.toFixed(2)}px, 0)`;
      s.nb.style.transform = nt; s.nf.style.transform = nt;
      s.nb.style.visibility = s.nf.style.visibility = far ? 'hidden' : 'visible';
      // il colore entra come cerchio pieno centrato sull'auto in arrivo (il primo lo fa esplodere l'apertura)
      // parte solo quando l'auto in arrivo è entrata bene nella sala: prima non c'è nessun cerchio a metà dietro di lei
      const e = j === 0 ? st.burst : ease(span(P - (j - 1), 0.4, 1));
      s.disc.style.transform = `translate3d(${(m.vw / 2 + cx).toFixed(1)}px, ${(m.ground - s.h * 0.45).toFixed(1)}px, 0) scale(${Math.max(e, 0.0001).toFixed(4)})`;
      const bd = j - st.pos, o = 1 - clamp(Math.abs(bd) * 2.4);
      s.blurb.style.opacity = o.toFixed(3); s.blurb.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      s.blurb.style.transform = `translate3d(${(bd * 70).toFixed(1)}px, 0, 0)`;
      const model = G.models[s.car.key];
      const W = s.w * sc, ox = m.vw / 2 + cx;
      s.gl = !!(heroGL && model && !hide && ox + W * 0.75 > 0 && ox - W * 0.75 < m.vw);
      s.rig.el.style.visibility = s.gl ? 'hidden' : '';
      if (!s.gl) return;
      // beccheggio: stessa rotazione dell'immagine (perno sulla ruota anteriore in frenata, sulla posteriore in partenza)
      const pitch = s.rig.pitch, piv = pitch < 0 ? s.car.wheels[0].x : s.car.wheels[1].x;
      const ky = (1 - ease(clamp(Math.abs(d) / 0.5))) * st.tiltA * st.inView;
      s.foc.x = (piv - 0.5) * model.L;
      const V = {
        yaw: -p.sx * 0.6 * ky, elev: Math.max(0, (0.04 + Math.abs(p.sx) * 0.12 - p.sy * 0.08) * ky),
        ppm: W / model.L, gx: ox + (piv - 0.5) * W, gy, pitch: -pitch * Math.PI / 180,
        explode: 0, spin: -s.rig.ang, shadow: 0, focus: s.foc,
      };
      s.pose = V;
      items.push({ model, s: V });
      key += `${j}|${V.yaw.toFixed(4)}|${V.elev.toFixed(4)}|${V.gx.toFixed(2)}|${gy.toFixed(2)}|${V.spin.toFixed(3)}|${V.pitch.toFixed(4)}|${sc.toFixed(4)};`;
    });
    if (items.length) {
      useGL('hero', glHost);
      if (key !== G.key || G.V.dirty) { G.key = key; G.V.renderMany(items); }
    }
    const use3d = items.length > 0;
    if (use3d !== st.gl) { st.gl = use3d; glHost.classList.toggle('is-on', use3d); }
    // durante il caricamento l'anello della barra dei modelli è l'indicatore di avanzamento; poi torna sul primo modello
    ring.style.transform = `translate3d(${((st.ringOn ? st.ringP : st.pos / (N - 1)) * m.railW).toFixed(2)}px, 0, 0)`;
    const cur = clamp(Math.round(st.pos), 0, N - 1);
    if (cur !== st.cur) {
      st.cur = cur;
      if (st.entered) gsap.to(numV, { v: +CARS[cur].model, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => setNum(numV.v) });
      S.forEach((s, j) => { s.slot.classList.toggle('is-current', j === cur); s.blurb.setAttribute('aria-hidden', j === cur ? 'false' : 'true'); s.tick.setAttribute('aria-current', j === cur ? 'true' : 'false'); });
      prev.disabled = cur === 0; next.disabled = cur === N - 1;
    }
  }

  layout();
  const trig = ScrollTrigger.create({
    trigger: sec, start: 'top top', end: () => '+=' + Math.round(m.step * (N - 1) + window.innerHeight * 0.35), pin: true, scrub: true,
    onUpdate: (t) => { st.target = clamp((t.scroll() - t.start) / m.step, 0, N - 1); },
    onRefresh: (t) => { st.target = clamp((t.scroll() - t.start) / m.step, 0, N - 1); },
  });
  const go = (i, smooth = true) => scrollToY(trig.start + clamp(i, 0, N - 1) * m.step, smooth);

  pointer.onFrame((p) => {
    // peso del puntatore sull'auto al centro: entra piano dopo l'apertura, esce mentre la sala lascia lo schermo
    st.tiltA = !st.entered ? 0 : reducedMotion ? 1 : Math.min(1, st.tiltA + 0.025);
    st.inView = clamp((sec.getBoundingClientRect().bottom / m.vh - 0.74) / 0.22);
    st.pos = reducedMotion ? st.target : lerp(st.pos, st.target, 0.16);
    if (Math.abs(st.pos - st.target) < 0.0004) st.pos = st.target;
    render(p);
  });

  /* trascinamento con inerzia e aggancio: il dito o il mouse spostano lo scroll della sezione pinned */
  const drag = { down: false, on: false, x: 0, y: 0, y0: 0, vx: 0, lx: 0, lt: 0, moved: false, id: null };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || st.open || !st.entered) return;
    Object.assign(drag, { down: true, on: false, x: e.clientX, y: e.clientY, y0: window.scrollY, vx: 0, lx: e.clientX, lt: performance.now(), moved: false, id: e.pointerId });
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag.down || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return;
      drag.on = true; drag.moved = true; stage.classList.add('is-drag');
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* puntatore già rilasciato */ }
    }
    const now = performance.now(), dt = Math.max(now - drag.lt, 1);
    drag.vx = lerp(drag.vx, (e.clientX - drag.lx) / dt, 0.4); drag.lx = e.clientX; drag.lt = now;
    const y = clamp(drag.y0 - dx * (m.step / m.gapCar), trig.start, trig.start + m.step * (N - 1));
    scrollToY(y, false);
  }, { passive: true });
  const release = (e) => {
    if (!drag.down || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    drag.down = false;
    if (!drag.on) return;
    drag.on = false; stage.classList.remove('is-drag');
    const proj = (window.scrollY - trig.start) / m.step - (drag.vx * 260) / m.gapCar; // inerzia: proietta 260 ms di velocità
    go(Math.round(proj));
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  S.forEach((s, j) => {
    s.slot.addEventListener('click', () => {
      if (drag.moved) { drag.moved = false; return; }
      if (!st.entered) return;
      if (j === st.cur) sheet.open(j, s.slot); else go(j);
    });
    s.tick.addEventListener('click', () => go(j));
  });
  prev.addEventListener('click', () => go(st.cur - 1));
  next.addEventListener('click', () => go(st.cur + 1));
  openBtn.addEventListener('click', () => { if (!st.entered) { skipLoad(); return; } sheet.open(st.cur, openBtn); });
  window.addEventListener('keydown', (e) => {
    if (st.open || !st.entered || !trig.isActive || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight' && st.cur < N - 1) { e.preventDefault(); go(st.cur + 1); }
    if (e.key === 'ArrowLeft' && st.cur > 0) { e.preventDefault(); go(st.cur - 1); }
  });

  /* aggancio a riposo: se lo scroll si ferma a metà tra due auto, si va alla più vicina */
  let lastY = window.scrollY, lastMove = performance.now(), touching = false;
  window.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  window.addEventListener('touchend', () => { touching = false; lastMove = performance.now(); }, { passive: true });
  window.addEventListener('touchcancel', () => { touching = false; }, { passive: true });
  if (!reducedMotion) gsap.ticker.add(() => {
    const y = window.scrollY, now = performance.now();
    if (Math.abs(y - lastY) > 0.5) { lastY = y; lastMove = now; return; }
    if (drag.down || touching || st.open || !st.entered || !trig.isActive || now - lastMove < 190) return;
    const f = st.target - Math.round(st.target);
    if (Math.abs(f) > 0.012 && st.target < N - 1) { lastMove = now + 900; go(Math.round(st.target)); }
  });

  /* ---------------- apertura: il caricamento è la prima scena.
     L'auto entra da destra quanto è avanti il caricamento (font, immagini, Three.js, primo modello 3D), davanti al contatore.
     Al 100%: arretra un filo (anticipo), scatta al centro e frena (colpo), il colore della sala esplode dall'auto,
     le cifre salgono via e al loro posto salgono le lettere del nome; poi entrano interfaccia e auto vicina (assestamento). */
  const load = { p: 0, real: 0, t0: performance.now(), skip: false, tl: null, done: false };
  const skipLoad = () => { load.skip = true; if (load.tl) load.tl.timeScale(3); };
  const name0 = S[0].word.flatMap((w) => [...w.children]);
  const meta0 = q('.nm__meta', S[0].nb), metaC = q('.nm__meta', count), wordC = q('.nm__word', count);
  const navBits = [q('.nav__title', nav), q('.nav__links', nav)], ticks = S.map((s) => s.tick);
  const lblMain = q('span', openBtn), lblAlt = q('.btn__alt', openBtn), blurb0 = S[0].blurb, hint = q('.show__hint', sec);
  function track(list) { let n = 0; list.forEach((pr) => Promise.resolve(pr).catch(() => {}).then(() => { n++; load.real = n / list.length; })); }
  function ready() {
    if (load.done) return; load.done = true;
    if (load.tl) load.tl.kill();
    count.remove(); q('#loadNote').remove();
    gsap.set([...navBits, ...ticks, prev, next, lblMain, lblAlt, blurb0, hint, num, numB, meta0, ...name0, lineEl], { clearProps: 'all' });
    openBtn.removeAttribute('aria-label');
    root.classList.remove('is-loading'); root.classList.add('is-ready');
    st.entered = true; st.intro = 1; st.burst = 1; st.ringOn = false;
    numV.v = +CARS[Math.max(st.cur, 0)].model; setNum(numV.v);
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
    loadOthers();
  }
  function setPct(v) {
    const n = Math.round(v * 100), t = String(n).padStart(3, '0');
    digits.forEach((d, i) => { if (d.textContent !== t[i]) d.textContent = t[i]; });
    if (pct.textContent !== String(n)) pct.textContent = String(n);
    st.ringP = v; lineEl.style.transform = `scaleX(${Math.max(v, 0.001).toFixed(4)})`;
  }
  /* Al 100% ogni pezzo del caricamento diventa un pezzo dell'interfaccia:
     contatore → numero del modello (vola al suo posto continuando a contare da 100 a 250);
     linea e anello di avanzamento → barra dei modelli (l'anello torna sul primo, i punti spuntano al suo passaggio);
     "Caricamento / Minima" → paese e anni del modello; "Salta" → "Apri la scheda", da cui si staccano le frecce;
     marchio → resto della nav, che si srotola; foglio chiaro → colore della sala, che esplode dall'auto. */
  function finish() {
    if (reducedMotion) { ready(); return; }
    // dove deve posarsi il contatore: il numero del modello (misurato visibile ma trasparente)
    gsap.set(num, { visibility: 'visible', opacity: 0 });
    const a = wordC.getBoundingClientRect(), b = numB.getBoundingClientRect(), mc = metaC.getBoundingClientRect(), m0 = meta0.getBoundingClientRect();
    const cnt = { v: 100 };
    const tl = load.tl = gsap.timeline({ onComplete: ready });
    tl.to(st, { intro: 0.49, duration: 0.3, ease: 'power2.out' }, 0)
      .to(st, { burst: 0.03, duration: 0.3, ease: 'power2.out' }, 0)
      .to(st, { intro: 1, duration: 1.2, ease: 'power4.out' }, 0.32)
      .to(st, { burst: 1, duration: 1.05, ease: 'power3.inOut' }, 0.36)
      // contatore → numero del modello
      .set(wordC, { overflow: 'visible', transformOrigin: '0 0' }, 0.3)
      .to(wordC, { x: b.left - a.left, y: b.top - a.top, scale: b.height / a.height, duration: 0.95, ease: 'power3.inOut' }, 0.3)
      .to(cnt, { v: +CARS[0].model, duration: 0.95, ease: 'power2.inOut', onUpdate: () => { const t = String(Math.round(cnt.v)).padStart(3, '0'); digits.forEach((d, i) => { d.textContent = t[i]; }); } }, 0.3)
      .set(num, { opacity: 1 }, 1.25).set(wordC, { autoAlpha: 0 }, 1.25)
      .fromTo(q('small', num), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 1.2)
      // etichette del caricamento → paese e anni
      .to(metaC, { y: m0.top - mc.top, duration: 0.5, ease: 'power3.inOut' }, 0.4)
      .to(metaC.children, { yPercent: -120, autoAlpha: 0, duration: 0.3, ease: 'power2.in', stagger: 0.05 }, 0.5)
      .to(meta0.children, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', stagger: 0.05 }, 0.78)
      .to(S[0].word.map((w) => [...w.children]), { yPercent: 0, duration: 0.85, ease: 'power4.out', stagger: 0.045 }, 0.85)
      // avanzamento → barra dei modelli
      .to(st, { ringP: 0, duration: 0.8, ease: 'power3.inOut' }, 0.95)
      .to(ticks.slice().reverse(), { scale: 1, duration: 0.45, ease: 'back.out(2.4)', stagger: 0.16 }, 1.0)
      // marchio → nav
      .to(navBits, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power3.out', stagger: 0.1 }, 1.2)
      // "Salta" → "Apri la scheda", e le frecce si staccano dal bottone
      .to(lblAlt, { yPercent: -130, duration: 0.35, ease: 'power2.in' }, 1.3)
      .to(lblMain, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' }, 1.5)
      .to(prev, { x: 0, scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, 1.45)
      .to(next, { x: 0, scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, 1.45)
      // la descrizione si srotola da sotto la barra
      .to(blurb0, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.out' }, 1.55)
      .to(hint, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power2.out' }, 1.8)
      .to({}, { duration: 0.2 });
    if (load.skip) tl.timeScale(3);
  }
  function start() {
    openBtn.setAttribute('aria-label', 'Salta l\'apertura');
    if (reducedMotion) gsap.set([...name0, meta0], { autoAlpha: 0 });
    if (!reducedMotion) {
      gsap.set(S[0].word.map((w) => [...w.children]), { yPercent: 112 });
      gsap.set(meta0.children, { yPercent: 120, autoAlpha: 0 });
      gsap.set(navBits, { clipPath: 'inset(0% 100% 0% 0%)', visibility: 'visible' });
      gsap.set(ticks, { scale: 0, visibility: 'visible' });
      gsap.set(prev, { x: 60, scale: 0, visibility: 'visible' }); gsap.set(next, { x: -60, scale: 0, visibility: 'visible' });
      gsap.set(lblMain, { yPercent: 130, autoAlpha: 0 });
      gsap.set(blurb0, { clipPath: 'inset(0% 0% 100% 0%)' });
      gsap.set(hint, { autoAlpha: 0, x: 16 });
    }
    const key = (e) => { if (load.done) { window.removeEventListener('keydown', key); return; } if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { if (e.target === openBtn) return; skipLoad(); } };
    window.addEventListener('keydown', key);
    stage.addEventListener('pointerdown', () => { if (!load.done) skipLoad(); });
    const step = () => {
      if (load.tl || load.done) return;
      const t = (performance.now() - load.t0) / 1000;
      const min = reducedMotion ? 0.35 : 1.6;
      let target = load.skip ? 1 : Math.min(load.real, t / min);
      if (t > 6) target = 1;
      load.p = Math.min(1, load.p + Math.max((target - load.p) * 0.14, target > load.p ? 0.004 : 0));
      if (target >= 1 && load.p > 0.992) load.p = 1;
      setPct(load.p);
      if (!reducedMotion) st.intro = lerp(-0.3, 0.55, 1 - Math.pow(1 - load.p, 2));
      if (load.p >= 1) { gsap.ticker.remove(step); finish(); }
    };
    gsap.ticker.add(step);
    setTimeout(() => { if (!load.done && !load.tl) { load.skip = true; } }, 7000);
    setTimeout(() => { if (!load.done) ready(); }, 11000);
  }
  layouts.push(layout);
  return { S, st, m, go, trig, track, start };
})();

/* ================================================================== SCHEDA */
const sheet = (() => {
  const root = q('#sheet'), card = q('.sheet__card', root), fly = q('.sheet__fly', root), box = q('.sheet__box', root), media = q('.sheet__media', root);
  const img = q('#sheetImg'), draw = q('#sheetDraw'), close = q('#sheetClose'), glHost = q('#sheetGl');
  const slides = [...root.querySelectorAll('.sheet__slide')], views = [...root.querySelectorAll('.sheet__views button')];
  const main = q('main');
  let tl = null, opener = null, slide = 0, mode3d = false, model = null, view = 'giro', swapAt = 0.72, lastTouch = 0;
  const sv = { yaw: 0, elev: 0, zoom: 1, ex: 0, fx: 0, fy: 0, fz: 0, gx: 0.5, gy: 0.7, vy: 0, ve: 0 };
  const hm = { w: 1, h: 1, ppm: 100 };
  card.setAttribute('data-lenis-prevent', ''); glHost.dataset.drag = '';

  function setSlide(i) {
    if (i === slide) return;
    const from = slides[slide], to = slides[i];
    slide = i;
    to.classList.add('is-on');
    if (reducedMotion) { from.classList.remove('is-on'); gsap.set(to, { clearProps: 'all' }); return; }
    gsap.killTweensOf([from, to]);
    gsap.to(from, { xPercent: -14, autoAlpha: 0, duration: 0.4, ease: 'power2.in', onComplete: () => { from.classList.remove('is-on'); gsap.set(from, { clearProps: 'all' }); } });
    gsap.fromTo(to, { xPercent: 18, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', delay: 0.25, clearProps: 'all' });
  }
  // il riquadro colorato, in frazioni dell'area 3D: i primi piani restano dentro, come da un oblò
  const boxIn = () => { const W = media.clientWidth, H = media.clientHeight, l = box.offsetLeft, t = box.offsetTop, w = box.offsetWidth, h = box.offsetHeight; return { t, r: W - l - w, bo: H - t - h, l, cx: (l + w / 2) / W, cy: (t + h / 2) / H, by: (t + h) / H }; };
  const clipOf = (inside) => { if (!inside) return 'inset(0px 0px 0px 0px)'; const k = boxIn(); return `inset(${k.t.toFixed(1)}px ${k.r.toFixed(1)}px ${k.bo.toFixed(1)}px ${k.l.toFixed(1)}px)`; };
  const restY = () => (window.innerWidth <= 760 ? boxIn().by - 0.06 : 0.7);
  const POSE = {
    giro: () => ({ zoom: 1.08, elev: 0.2, ex: 0, fx: 0, fy: 0, fz: 0, gx: 0.5, gy: restY() }),
    ruota: () => { const k = boxIn(); return { yaw: nearAngle(0.45, sv.yaw), zoom: 2.3, elev: 0.1, ex: 0, fx: model.wheelPoint.x, fy: model.wheelPoint.y, fz: model.wheelPoint.z, gx: k.cx, gy: k.cy }; },
    fari: () => { const k = boxIn(); return { yaw: nearAngle(1.12, sv.yaw), zoom: 2.1, elev: 0.12, ex: 0, fx: model.lampPoint.x, fy: model.lampPoint.y, fz: 0, gx: k.cx, gy: k.cy }; },
    smonta: () => ({ yaw: nearAngle(0.75, sv.yaw), zoom: 0.78, elev: 0.5, ex: 1, fx: 0, fy: 0, fz: 0, gx: 0.5, gy: restY() - 0.02 }),
  };
  function setView(v) {
    view = v;
    views.forEach((b) => { const on = b.dataset.view === v; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    lastTouch = performance.now();
    if (v === 'disegno') { setSlide(1); if (mode3d) { gsap.to(glHost, { opacity: 0, duration: 0.3 }); glHost.style.pointerEvents = 'none'; } return; }
    setSlide(0);
    if (!mode3d) return;
    gsap.to(glHost, { opacity: 1, duration: 0.4 }); glHost.style.pointerEvents = '';
    sv.vy = 0; sv.ve = 0;
    gsap.to(glHost, { clipPath: clipOf(v === 'ruota' || v === 'fari'), duration: reducedMotion ? 0 : 0.7, ease: 'power3.inOut' });
    gsap.to(sv, { ...POSE[v](), duration: reducedMotion ? 0 : 1.1, ease: 'power3.inOut', overwrite: true });
  }
  views.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

  function fill(car) {
    root.style.setProperty('--sheet-bg', car.bg);
    q('#sheetKicker').textContent = `${car.country} · ${car.years}`;
    q('#sheetName').innerHTML = `${car.name} <small>${car.model}</small>`;
    q('#sheetText').textContent = car.text;
    q('#sheetSpecs').innerHTML = car.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    img.src = `media/${car.key}-34.webp`; img.width = car.w34; img.height = car.h34;
    img.alt = `${car.name} ${car.model} vista di tre quarti`;
    draw.innerHTML = drawTop(car, { dims: true });
    slides.forEach((s, k) => { s.classList.toggle('is-on', k === 0); gsap.set(s, { clearProps: 'all' }); });
    slide = 0; view = 'giro';
    views.forEach((b) => { const on = b.dataset.view === 'giro'; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }

  function open(i, from) {
    if (show.st.open || !show.st.entered) return;
    const car = CARS[i], s = show.S[i];
    opener = from;
    model = G.ok ? G.models[car.key] : null; mode3d = !!model;
    const r = s.rig.el.getBoundingClientRect();
    /* l'auto che vola verso la scheda è esattamente quella che si vede: se nella sala è il modello 3D se ne ritaglia il
       fotogramma (stessa posa, stesse ruote), altrimenti è l'immagine di profilo, che è un render dello stesso modello */
    let shot = null, pose = null;
    if (mode3d && s.gl && s.pose && G.owner === 'hero') {
      const sc = s.pose.ppm * model.L / s.w, bw = s.bw * sc, bh = s.bh * sc;
      const bx = s.pose.gx - bw / 2, by = s.pose.gy - bh * 0.84;
      pose = { ...s.pose, piv: s.foc.x / model.L + 0.5 };
      const gr = G.V.canvas.getBoundingClientRect();
      shot = { el: G.V.snap(bx, by, bw, bh), w: bw, ox: bw / 2, oy: bh * 0.84, px: gr.left + pose.gx, py: gr.top + pose.gy, base: s.w * sc };
    }
    show.st.open = true;
    fill(car);
    root.classList.toggle('has-gl', mode3d);
    root.hidden = false;
    if (lenis) lenis.stop();
    main.inert = true; nav.inert = true;
    card.scrollTop = 0;
    gsap.set(glHost, { opacity: 1, clipPath: 'inset(0px 0px 0px 0px)' });
    glHost.classList.remove('is-on');
    let target;
    if (mode3d) {
      hm.w = media.clientWidth; hm.h = media.clientHeight; hm.ppm = Math.min(hm.w * 0.68 / model.L, hm.h * 0.42 / model.H);
      Object.assign(sv, { yaw: 0, elev: 0, zoom: 1, ex: 0, fx: 0, fy: 0, fz: 0, gx: 0.5, gy: restY(), vy: 0, ve: 0 });
      const mr = media.getBoundingClientRect(), w = model.L * hm.ppm;
      target = { left: mr.left + hm.w * 0.5 - w / 2, bottom: mr.top + hm.h * sv.gy, width: w };
      useGL('sheet', glHost); G.V.size(); G.V.setModel(model);
    } else {
      const tr = img.getBoundingClientRect();
      target = { left: tr.left + tr.width * 0.04, bottom: tr.bottom, width: tr.width * 0.92 };
    }
    const done = () => { close.focus({ preventScroll: true }); lastTouch = performance.now(); };
    if (reducedMotion) { if (mode3d) { Object.assign(sv, { yaw: 0.72, elev: 0.2, zoom: 1.08 }); glHost.classList.add('is-on'); } done(); return; }
    // l'auto si stacca dal palco e viene avanti; arrivata, è il modello 3D che gira da profilo a tre quarti
    fly.innerHTML = '';
    if (!shot) {
      const fi = el('img'); fi.src = `media/${car.key}-lato.webp`; fi.alt = '';
      shot = { el: fi, w: r.width, ox: r.width / 2, oy: r.height, px: r.left + r.width / 2, py: r.bottom, base: r.width };
      pose = { yaw: 0, elev: 0, piv: 0.5 };
    }
    fly.appendChild(shot.el);
    fly.style.width = shot.w + 'px';
    const cr = card.getBoundingClientRect();
    const cx = r.left + r.width / 2 - cr.left, cy = r.top + r.height / 2 - cr.top;
    const R = Math.hypot(cr.width, cr.height), k = target.width / shot.base;
    // il punto d'appoggio (perno della posa) vola dal palco al riquadro: lì il modello della scheda lo riprende identico
    const tx = target.left + target.width * pose.piv, ty = target.bottom;
    const fly0 = { x: shot.px - shot.ox, y: shot.py - shot.oy, scale: 1, scaleX: 1, autoAlpha: 1, transformOrigin: `${shot.ox}px ${shot.oy}px` };
    gsap.set(fly, fly0); // subito: la timeline disegna il suo primo fotogramma solo al tick successivo
    tl = gsap.timeline({ onComplete: done, onReverseComplete: finish });
    tl.set(fly, fly0)
      .fromTo(card, { clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${R}px at ${cx}px ${cy}px)`, duration: 0.85, ease: 'power3.inOut' }, 0)
      .fromTo(root.querySelector('.sheet__frame'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0)
      .to(fly, { x: tx - shot.ox, y: ty - shot.oy, scale: k, duration: 0.67, ease: 'power3.inOut' }, 0.05)
      .fromTo(box, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.6, ease: 'power3.out' }, 0.35)
      .fromTo([...q('.sheet__info', root).children, ...q('#sheetSpecs').children, q('.sheet__views', root), q('.sheet__drag', root)], { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out', stagger: 0.035 }, 0.55);
    if (mode3d) {
      const mr = media.getBoundingClientRect(), gy0 = sv.gy;
      tl.set(fly, { autoAlpha: 0 }, swapAt)
        .fromTo(sv, { yaw: pose.yaw, elev: pose.elev, zoom: 1, fx: (pose.piv - 0.5) * model.L, gx: (tx - mr.left) / hm.w, gy: gy0 },
          { yaw: 0.72, elev: 0.2, zoom: 1.08, fx: 0, gx: 0.5, gy: gy0, duration: 1.0, ease: 'back.out(1.5)' }, swapAt);
    } else {
      tl.to(fly, { scaleX: k * 0.5, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0.5)
        .fromTo(img, { scaleX: 0.5, scale: 0.86, autoAlpha: 0, transformOrigin: '50% 100%' }, { scaleX: 1, scale: 1, autoAlpha: 1, duration: 0.75, ease: 'back.out(1.6)' }, 0.62);
    }
  }
  function finish() {
    root.hidden = true; show.st.open = false; fly.innerHTML = '';
    glHost.classList.remove('is-on');
    main.inert = false; nav.inert = false;
    if (lenis) lenis.start();
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    tl = null; model = null; mode3d = false;
  }
  function shut() {
    if (!show.st.open) return;
    if (!tl || reducedMotion) { finish(); return; }
    if (slide !== 0) { slides[1].classList.remove('is-on'); slides[0].classList.add('is-on'); gsap.set(slides, { clearProps: 'all' }); slide = 0; }
    gsap.set(glHost, { opacity: 1 });
    const back = () => { gsap.killTweensOf(sv); tl.timeScale(1.7).reverse(); };
    if (mode3d) { sv.vy = 0; sv.ve = 0; view = 'giro'; gsap.to(glHost, { clipPath: clipOf(false), duration: 0.3 }); gsap.to(sv, { yaw: nearAngle(0.72, sv.yaw), elev: 0.2, zoom: 1.08, ex: 0, fx: 0, fy: 0, fz: 0, gx: 0.5, gy: restY(), duration: 0.35, ease: 'power2.inOut', overwrite: true, onComplete: back }); } else back();
  }
  close.addEventListener('click', shut);

  // trascinamento della scheda: gira il modello di 360 gradi, con inerzia
  const dg = { on: false, x: 0, y: 0, id: null };
  glHost.addEventListener('pointerdown', (e) => {
    if (!mode3d || e.button > 0) return;
    dg.on = true; dg.x = e.clientX; dg.y = e.clientY; dg.id = e.pointerId; glHost.classList.add('is-drag');
    gsap.killTweensOf(sv, 'yaw,elev'); sv.vy = 0; sv.ve = 0;
    try { glHost.setPointerCapture(e.pointerId); } catch (err) { /* niente cattura */ }
  });
  glHost.addEventListener('pointermove', (e) => {
    if (!dg.on || e.pointerId !== dg.id) return;
    const dx = e.clientX - dg.x, dy = e.clientY - dg.y; dg.x = e.clientX; dg.y = e.clientY;
    sv.vy = dx * 0.009; sv.ve = dy * 0.004;
    sv.yaw += sv.vy; sv.elev = clamp(sv.elev + sv.ve, 0, 0.75);
    lastTouch = performance.now();
  });
  const drop = (e) => { if (e.pointerId === dg.id) { dg.on = false; glHost.classList.remove('is-drag'); } };
  glHost.addEventListener('pointerup', drop); glHost.addEventListener('pointercancel', drop);

  pointer.onFrame(() => {
    if (!show.st.open || !mode3d || G.want !== 'sheet') return;
    const live = !tl || tl.time() >= swapAt || reducedMotion;
    glHost.classList.toggle('is-on', live);
    if (!live) return;
    if (!dg.on) {
      if (Math.abs(sv.vy) > 0.0002) { sv.yaw += sv.vy; sv.vy *= 0.94; }
      if (Math.abs(sv.ve) > 0.0002) { sv.elev = clamp(sv.elev + sv.ve, 0, 0.75); sv.ve *= 0.9; }
      // a riposo, in vista libera, gira piano da sola
      if (view === 'giro' && !reducedMotion && performance.now() - lastTouch > 2600 && (!tl || !tl.isActive())) sv.yaw += 0.0045;
    }
    useGL('sheet', glHost);
    const V = G.V.s;
    V.yaw = sv.yaw; V.elev = sv.elev; V.ppm = hm.ppm * sv.zoom; V.explode = sv.ex; V.pitch = 0; V.shadow = 1;
    V.focus.set(sv.fx, sv.fy, sv.fz); V.gx = hm.w * sv.gx; V.gy = hm.h * sv.gy; V.spin = -sv.yaw * 1.5;
    drawGL(`${sv.yaw.toFixed(4)}|${sv.elev.toFixed(4)}|${sv.zoom.toFixed(4)}|${sv.ex.toFixed(4)}|${sv.fx.toFixed(3)}|${sv.gy.toFixed(3)}`);
  });
  layouts.push(() => { if (show.st.open && mode3d) { hm.w = media.clientWidth; hm.h = media.clientHeight; hm.ppm = Math.min(hm.w * 0.68 / model.L, hm.h * 0.42 / model.H); G.V.size(); } });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); shut(); return; }
    if (mode3d && document.activeElement && document.activeElement.dataset.view && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { sv.vy = e.key === 'ArrowLeft' ? -0.05 : 0.05; lastTouch = performance.now(); e.preventDefault(); return; }
    if (e.key !== 'Tab') return;
    const f = [close, ...views.filter((b) => b.offsetParent !== null)];
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && show.st.open) shut(); });
  // la pagina sotto non deve scorrere mentre la scheda è aperta (la scheda scorre da sola su mobile)
  const block = (e) => { if (!card.contains(e.target) || card.scrollHeight <= card.clientHeight + 1) e.preventDefault(); };
  root.addEventListener('wheel', block, { passive: false });
  root.addEventListener('touchmove', block, { passive: false });
  return { open, shut };
})();

/* ================================================================== 2. GIRO (3D vero, pinned) */
const giro = (() => {
  const sec = q('#giro'), host = q('#giroGl'), shd = q('.giro__shd', sec), still = q('.giro__still', sec);
  const words = [...sec.querySelectorAll('.giro__word')], notes = [...sec.querySelectorAll('.giro__notes li')];
  const car = CARS[3], state = { on: false };
  const TAU = Math.PI * 2;
  host.dataset.drag = '';
  let model = null, pr = 0, sm = 0, note = -1, degTxt = '', dyaw = 0, vyaw = 0;
  const m = { vw: 1, vh: 1, ppm: 100, cy: 0.52 };
  // fotogrammi chiave lungo lo scroll: giro completo, ruota, fari, scocca aperta
  const K = [
    { t: 0.00, yaw: 0, elev: 0.1, zoom: 1, f: 0, ex: 0 },
    { t: 0.40, yaw: -TAU, elev: 0.2, zoom: 1, f: 0, ex: 0 },
    { t: 0.50, yaw: -TAU + 0.42, elev: 0.1, zoom: 2.5, f: 1, ex: 0 },
    { t: 0.61, yaw: -TAU + 0.56, elev: 0.1, zoom: 2.5, f: 1, ex: 0 },
    { t: 0.70, yaw: -TAU + 1.08, elev: 0.12, zoom: 2.3, f: 2, ex: 0 },
    { t: 0.79, yaw: -TAU + 1.2, elev: 0.12, zoom: 2.3, f: 2, ex: 0 },
    { t: 0.91, yaw: -TAU + 0.8, elev: 0.5, zoom: 0.8, f: 0, ex: 1 },
    { t: 1.00, yaw: -TAU + 0.55, elev: 0.52, zoom: 0.8, f: 0, ex: 1 },
  ];
  const pts = () => [model.centre, model.wheelPoint, model.lampPoint];
  const layout = () => { m.vw = sec.clientWidth; m.vh = sec.clientHeight; const mob = m.vw <= 760; m.ppm = (mob ? 0.86 : 0.46) * m.vw / (car.len / 1000); m.cy = mob ? 0.46 : 0.52; };
  layout(); layouts.push(() => { layout(); if (G.owner === 'giro') G.V.size(); });
  gl3d.then((ok) => { if (ok) G.build(car).then((mm) => { model = mm; sec.classList.add('has-gl'); }); });
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 3.4), pin: true, scrub: true,
    onUpdate: (t) => { pr = t.progress; }, onRefresh: (t) => { pr = t.progress; },
  });
  // trascinamento: gira l'auto oltre lo scroll, con inerzia
  const dg = { on: false, x: 0, id: null, moved: false };
  host.addEventListener('pointerdown', (e) => { if (e.button > 0) return; dg.on = true; dg.moved = false; dg.x = e.clientX; dg.y = e.clientY; dg.id = e.pointerId; vyaw = 0; });
  window.addEventListener('pointermove', (e) => {
    if (!dg.on || e.pointerId !== dg.id) return;
    const dx = e.clientX - dg.x;
    if (!dg.moved) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - dg.y)) return; dg.moved = true; host.classList.add('is-drag'); }
    dg.x = e.clientX; vyaw = dx * 0.009; dyaw += vyaw;
  }, { passive: true });
  const drop = (e) => { if (e.pointerId === dg.id || e.pointerId === undefined) { dg.on = false; host.classList.remove('is-drag'); } };
  window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);

  pointer.onFrame((p) => {
    const r = sec.getBoundingClientRect();
    state.on = r.top < m.vh * 0.72 && r.bottom > m.vh * 0.28;
    if (r.top > m.vh || r.bottom < 0) return;
    sm = reducedMotion ? pr : lerp(sm, pr, 0.14);
    if (!dg.on && Math.abs(vyaw) > 0.0002) { dyaw += vyaw; vyaw *= 0.95; }
    // nei primi piani (ruota, fari, scocca) il giro fatto a mano rientra da solo al giro intero più vicino
    if (!dg.on && sm > 0.4) { const rest = dyaw - TAU * Math.round(dyaw / TAU); dyaw -= rest * 0.08; vyaw *= 0.8; }
    let i = 0; while (i < K.length - 2 && sm > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], u = ease(span(sm, a.t, b.t));
    const yaw = lerp(a.yaw, b.yaw, u) + dyaw, elev = lerp(a.elev, b.elev, u), zoom = lerp(a.zoom, b.zoom, u), ex = lerp(a.ex, b.ex, u);
    // gradi del contatore gigante
    const turns = -yaw / TAU;
    const deg = turns >= 0 && turns <= 1.0005 ? Math.round(turns * 360) : Math.round((((turns % 1) + 1) % 1) * 360);
    const txt = String(deg).padStart(3, '0');
    if (txt !== degTxt) { degTxt = txt; for (const w of words) for (let k = 0; k < 3; k++) w.children[k].textContent = txt[k]; }
    const wz = 1 + (zoom - 1) * 0.3, wx = -(zoom - 1) * m.vw * 0.16 - p.sx * 14;
    for (const w of words) w.style.transform = `translate3d(-50%, -50%, 0) translate3d(${wx.toFixed(1)}px, ${(-p.sy * 6).toFixed(1)}px, 0) scale(${wz.toFixed(4)})`;
    const n = sm < 0.42 ? 0 : sm < 0.64 ? 1 : sm < 0.82 ? 2 : 3;
    if (n !== note) {
      note = n;
      notes.forEach((li, k) => gsap.to(li, { autoAlpha: k === n ? 1 : 0, y: k === n ? 0 : (k < n ? -26 : 26), duration: reducedMotion ? 0 : 0.5, ease: 'power3.out', overwrite: true }));
    }
    const cxs = m.vw / 2 + p.sx * 10, cys = m.vh * m.cy;
    if (model && G.want === 'giro') {
      useGL('giro', host); G.V.setModel(model);
      const P3 = pts(), V = G.V.s;
      V.focus.copy(P3[a.f]).lerp(P3[b.f], u);
      V.yaw = yaw; V.elev = elev; V.ppm = m.ppm * zoom; V.explode = ex; V.pitch = 0; V.shadow = 1; V.spin = sm * 26 + dyaw * 2;
      V.gx = cxs; V.gy = cys;
      drawGL(`${yaw.toFixed(4)}|${elev.toFixed(4)}|${zoom.toFixed(4)}|${ex.toFixed(4)}|${cxs.toFixed(1)}|${V.spin.toFixed(3)}`);
      shd.style.opacity = '0'; // l'ombra a terra è nel modello 3D
    } else if (!model) {
      // senza WebGL: l'immagine di tre quarti scivola e si inclina con lo scroll
      still.style.transform = `translate3d(-50%, -50%, 0) translate3d(${(Math.sin(sm * TAU) * m.vw * 0.05 + p.sx * 12).toFixed(1)}px, 0, 0) rotate(${(Math.sin(sm * TAU * 2) * 2.5).toFixed(2)}deg) scale(${(1 + (zoom - 1) * 0.25).toFixed(3)})`;
      shd.style.opacity = '0';
    }
  });
  return state;
})();

/* ================================================================== 3. MANIFESTO */
(() => {
  const sec = q('#manifesto'), text = q('#manifestoText'), lane = q('.garage__lane');
  const words = text.textContent.trim().split(/\s+/);
  text.innerHTML = words.map((w) => `<span class="mw">${w}</span>`).join(' ');
  const spans = [...text.querySelectorAll('.mw')];
  if (!reducedMotion) progress(text, (p) => {
    const n = spans.length, f = p * (n + 3);
    spans.forEach((s, i) => { s.style.opacity = (0.2 + 0.8 * clamp(f - i)).toFixed(3); });
  }, { start: 'top 78%', end: 'bottom 45%' });
  // la Bolha del giro attraversa il confine tra il foglio chiaro e l'asfalto: sta a cavallo delle due sezioni
  const car = CARS[3], rig = new Rig(car), runner = el('div', 'runner');
  runner.appendChild(el('span', 'runner__shd')); runner.appendChild(rig.el); lane.appendChild(runner);
  let w = 0, vw = 0, pr = reducedMotion ? 0.55 : 0;
  const layout = () => { vw = sec.clientWidth; w = vw * (vw <= 760 ? 0.62 : 0.3); rig.size(w); runner.style.bottom = (-rig.height * 0.4) + 'px'; };
  layout(); layouts.push(layout);
  if (!reducedMotion) progress(lane, (p) => { pr = p; }, { start: 'top bottom', end: 'top top' });
  pointer.onFrame((p) => {
    const x = lerp(vw + 30, -w - 30, pr) + p.sx * 18;
    runner.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    rig.move(x);
  });
})();

/* ================================================================== 4. GARAGE */
(() => {
  const sec = q('#garage'), floor = q('#floor');
  const B = CARS.map((car, j) => {
    const bay = el('button', 'bay'); bay.type = 'button'; bay.setAttribute('aria-pressed', 'false');
    bay.setAttribute('aria-label', `Posto ${j + 1}, ${car.name} ${car.model}: accendi o spegni i fari`);
    bay.innerHTML = `<span class="bay__no" aria-hidden="true">0${j + 1}</span><span class="bay__park"><span class="bay__shadow">${drawTop(car, { shadow: true })}</span><span class="bay__car">${drawTop(car, { beams: true })}</span></span><span class="bay__name" aria-hidden="true">${car.name} ${car.model}</span>`;
    bay.addEventListener('click', () => bay.setAttribute('aria-pressed', bay.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'));
    floor.appendChild(bay);
    return { car, bay, park: q('.bay__park', bay), shadow: q('.bay__shadow', bay), carEl: q('.bay__car', bay), svgs: [...bay.querySelectorAll('svg')] };
  });
  let parkH = 0, pr = reducedMotion ? 1 : 0, mob = false;
  const layout = () => {
    mob = sec.clientWidth <= 760;
    const mm = B[0].bay.clientWidth / (mob ? 1900 : 1750);
    parkH = MAXLEN * mm + (mob ? 44 : 46);
    for (const b of B) {
      b.park.style.height = parkH + 'px';
      b.park.style.marginBottom = mob ? '0' : (-MAXLEN * mm * 0.16) + 'px';
      for (const s of b.svgs) { s.style.width = (b.car.wid * mm) + 'px'; s.style.height = (b.car.len * mm) + 'px'; }
    }
  };
  layout(); layouts.push(layout);
  if (!reducedMotion) progress(floor, (p) => { pr = p; }, { start: 'top 88%', end: 'top 28%' });
  tilt(floor, { max: 5, global: true, pointer });
  pointer.onFrame((p) => {
    B.forEach((b, j) => {
      const e = outCubic(span(pr, j * 0.13, 0.52 + j * 0.16));
      const y = (1 - e) * parkH * 1.7;
      b.carEl.style.transform = `translate3d(${(p.sx * 5).toFixed(2)}px, ${y.toFixed(2)}px, 46px)`;
      b.shadow.style.transform = `translate3d(${(9 - p.sx * 11).toFixed(2)}px, ${(y + 12 - p.sy * 9).toFixed(2)}px, 1px)`;
    });
  });
  ScrollTrigger.create({ trigger: sec, start: 'top 44px', end: 'bottom 44px', onToggle: (t) => nav.classList.toggle('is-light', t.isActive) });
})();

/* ================================================================== 5. ANNI */
(() => {
  const sec = q('#anni'), back = q('.anni__back', sec), road = q('.anni__road', sec), holder = q('.anni__car', sec), front = q('.anni__front', sec), yearNow = q('#yearNow');
  const Y0 = 1955, Y1 = 1966, SPAN = Y1 - Y0;
  const flags = [...CARS.map((c) => ({ y: c.born, t: `${c.name} ${c.model}`, s: c.flag })), { y: 1966, t: 'Fine corsa', s: 'L\'ultima Bolha lascia l\'officina. La collezione comincia qui.' }];
  q('#anniList').innerHTML = flags.map((f) => `<li>${f.y}: ${f.t}. ${f.s}</li>`).join('');
  const ground = el('div', 'ground'), sun = el('div', 'sun'), sky = el('div', 'strip'), rstrip = el('div', 'strip'), fstrip = el('div', 'strip');
  back.append(sun, sky, ground); road.appendChild(rstrip); front.appendChild(fstrip);
  // fondale: blocchi pieni a distanze pseudo-casuali ma stabili
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const blocks = Array.from({ length: 26 }, () => { const b = el('div', 'sky'); sky.appendChild(b); return { b, x: rnd(), w: 0.04 + rnd() * 0.07, h: 0.06 + rnd() * 0.2 }; });
  const ticks = Array.from({ length: SPAN + 1 }, (_, i) => { const t = el('div', 'tick', `<b>${Y0 + i}</b>`); rstrip.appendChild(t); return t; });
  const F = flags.map((f) => { const e = el('div', 'flag', `<div class="flag__card"><b>${f.t}</b><span>${f.s}</span></div>`); rstrip.appendChild(e); return { ...f, e }; });
  const shd = el('span', 'shd'); holder.appendChild(shd);
  const R = CARS.map((c) => { const r = new Rig(c, { flip: true }); holder.appendChild(r.el); return r; });
  const bands = CARS.slice(1).map((c) => { const b = el('div', 'band'); b.style.background = c.bg; fstrip.appendChild(b); return { b, y: c.born }; });
  const m = { vw: 0, vh: 0, gap: 0, gy: 0, carX: 0, maxW: 0 };
  let pr = 0, cur = -1;
  const layout = () => {
    m.vw = sec.clientWidth; m.vh = sec.clientHeight;
    const mob = m.vw <= 760;
    const unit = (mob ? 0.62 : 0.3) * m.vw / MAXLEN;
    m.gap = m.vw * (mob ? 0.8 : 0.36); m.gy = Math.round(m.vh * (mob ? 0.66 : 0.72)); m.carX = m.vw * (mob ? 0.5 : 0.4);
    R.forEach((r) => r.size(r.car.len * unit));
    m.maxW = MAXLEN * unit; const maxH = Math.max(...R.map((r) => r.height));
    holder.style.width = m.maxW + 'px';
    shd.style.cssText = `left:5%;right:5%;width:auto;top:auto;height:${(m.maxW * 0.055).toFixed(1)}px;bottom:${(-m.maxW * 0.03).toFixed(1)}px`;
    ground.style.top = m.gy + 'px';
    const sd = m.vh * 0.2; sun.style.width = sun.style.height = sd + 'px'; sun.style.left = (m.vw * 0.62) + 'px'; sun.style.top = (m.gy - sd * (mob ? 2.4 : 1.9)) + 'px';
    const skyW = SPAN * m.gap * 0.35 + m.vw;
    blocks.forEach(({ b, x, w, h }) => { b.style.left = (x * skyW) + 'px'; b.style.width = (w * m.vw + 30) + 'px'; b.style.height = (h * m.vh) + 'px'; b.style.bottom = (m.vh - m.gy) + 'px'; });
    ticks.forEach((t, i) => { t.style.left = (i * m.gap) + 'px'; t.style.top = m.gy + 'px'; });
    const pole = maxH + (mob ? 140 : 118);
    F.forEach((f) => { f.e.style.left = ((f.y - Y0) * m.gap) + 'px'; f.e.style.height = pole + 'px'; f.e.style.bottom = (m.vh - m.gy) + 'px'; });
    const bw = m.maxW * 1.3;
    bands.forEach(({ b, y }) => { b.style.width = bw + 'px'; b.style.left = ((y - Y0) * m.gap * 1.7 - bw / 2) + 'px'; });
  };
  layout(); layouts.push(layout);
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * (m.vw <= 760 ? 2.6 : 2.8)), pin: true, scrub: true,
    onUpdate: (t) => { pr = t.progress; }, onRefresh: (t) => { pr = t.progress; },
  });
  let sm = 0;
  pointer.onFrame((p) => {
    sm = reducedMotion ? pr : lerp(sm, pr, 0.18);
    const off = sm * SPAN * m.gap;
    sky.style.transform = `translate3d(${(-off * 0.35 - p.sx * 5).toFixed(2)}px, 0, 0)`;
    rstrip.style.transform = `translate3d(${(m.carX - off - p.sx * 9).toFixed(2)}px, 0, 0)`;
    fstrip.style.transform = `translate3d(${(m.carX - off * 1.7 + p.sx * 16).toFixed(2)}px, 0, 0)`;
    holder.style.transform = `translate3d(${(m.carX - m.maxW / 2 + p.sx * 4).toFixed(2)}px, ${m.gy}px, 0)`;
    let idx = 0; for (const b of bands) if ((b.y - Y0) * m.gap <= off) idx++;
    if (idx !== cur) { cur = idx; R.forEach((r, i) => { r.el.classList.toggle('is-on', i === idx); r.el.style.left = ((m.maxW - r.w0) / 2) + 'px'; }); }
    R.forEach((r) => r.move(off));
    const y = String(Y0 + Math.round(sm * SPAN));
    if (yearNow.textContent !== y) yearNow.textContent = y;
  });
})();

/* ================================================================== 6. MISURE */
(() => {
  const sec = q('#misure'), scene = q('.misure__scene', sec), box = q('.sagome', sec), ruler = q('.ruler', sec), chips = q('.chips', sec);
  const SEDAN = 4.6;
  const sedan = el('div', 'sag sag--sedan', '<svg viewBox="0 0 460 145" preserveAspectRatio="none" aria-hidden="true"><path fill="#c3b08a" d="M8 118Q3 100 14 88L72 74Q122 36 200 30H300Q362 34 412 70L448 78Q459 92 454 118H420A37 37 0 0 0 346 118H147A37 37 0 0 0 73 118Z"/><circle cx="110" cy="112" r="33" fill="#c3b08a"/><circle cx="383" cy="112" r="33" fill="#c3b08a"/></svg>');
  box.appendChild(sedan);
  const order = [3, 1, 0, 2]; // dalla più lunga alla più corta: la più corta sta davanti
  const G = order.map((ci, k) => {
    const car = CARS[ci], e = el('div', 'sag');
    e.style.setProperty('--c', car.body); e.style.setProperty('--m', `url(media/${car.key}-lato.webp)`);
    e.innerHTML = `<span class="sag__fill"></span><img src="media/${car.key}-lato.webp" alt="" width="${car.w}" height="${car.h}" loading="lazy" decoding="async">`;
    box.appendChild(e);
    const chip = el('button', 'chip', `<i></i>${car.name}`); chip.type = 'button'; chip.style.setProperty('--c', car.body); chip.setAttribute('aria-pressed', 'false');
    return { car, e, chip, depth: 3 + k * 4 };
  });
  [0, 1, 2, 3].forEach((ci) => chips.appendChild(G.find((g) => g.car === CARS[ci]).chip));
  const person = el('div', 'sag sag--person', '<svg viewBox="0 0 50 175" preserveAspectRatio="none" aria-hidden="true"><circle cx="25" cy="14" r="13" fill="#221e19"/><path fill="#221e19" d="M9 34H41Q49 34 49 44V98H41V175H28V104H22V175H9V98H1V44Q1 34 9 34Z"/></svg>');
  box.appendChild(person);
  const marks = [];
  for (let i = 0; i <= 12; i++) { const s = el('span', i % 2 ? '' : 'is-m', i % 2 ? '' : `<b>${i / 2} m</b>`); ruler.appendChild(s); marks.push(s); }
  let pxm = 100, pr = reducedMotion ? 1 : 0, active = null; const px = { v: 0 };
  const fmt = (v) => v.toFixed(2).replace('.', ',');
  const select = (g, animate = true) => {
    active = g;
    G.forEach((o) => { o.e.classList.toggle('is-on', o === g); o.e.style.zIndex = o === g ? 9 : ''; o.chip.setAttribute('aria-pressed', o === g ? 'true' : 'false'); });
    q('#readName').textContent = `${g.car.name} ${g.car.model}`;
    q('#readLen').textContent = `${fmt(g.car.len / 1000)} m`;
    q('#readNote').textContent = `${fmt(SEDAN - g.car.len / 1000)} m in meno della berlina`;
    const to = (g.car.len / 1000 + 0.12) * pxm;
    if (animate && !reducedMotion) gsap.to(px, { v: to, duration: 0.7, ease: 'power3.out', overwrite: true }); else { gsap.killTweensOf(px); px.v = to; }
  };
  G.forEach((g) => {
    g.chip.addEventListener('click', () => select(g));
    if (finePointer) g.chip.addEventListener('pointerenter', () => select(g));
  });
  const layout = () => {
    const W = scene.clientWidth, mob = sec.clientWidth <= 760;
    pxm = W / (mob ? 3.2 : 5.3);
    box.style.height = (1.82 * pxm) + 'px';
    sedan.style.width = (SEDAN * pxm) + 'px'; sedan.style.height = (1.45 * pxm) + 'px';
    person.style.width = (0.5 * pxm) + 'px'; person.style.height = (1.75 * pxm) + 'px';
    G.forEach((g) => { g.w = g.car.len / 1000 * pxm; g.e.style.width = g.w + 'px'; g.e.style.height = (g.w * g.car.h / g.car.w) + 'px'; });
    marks.forEach((s, i) => { s.style.left = (i * 0.5 * pxm) + 'px'; });
    if (active) select(active, false);
  };
  layout(); layouts.push(layout);
  select(G[0], false);
  if (!reducedMotion) progress(scene, (p) => { pr = p; }, { start: 'top 88%', end: 'top 30%' });
  pointer.onFrame((p) => {
    const W = scene.clientWidth + 80;
    const es = outCubic(span(pr, 0, 0.5));
    sedan.style.transform = `translate3d(${((1 - es) * W - p.sx * 8).toFixed(2)}px, 0, 0)`;
    G.forEach((g, k) => {
      const e = outCubic(span(pr, 0.12 + k * 0.12, 0.6 + k * 0.13));
      const lift = g === active ? -p.sy * 4 : 0;
      g.e.style.transform = `translate3d(${(-(1 - e) * (g.w + 120) + p.sx * (g.depth + (g === active ? 8 : 0))).toFixed(2)}px, ${lift.toFixed(2)}px, 0)`;
    });
    const ep = outCubic(span(pr, 0.6, 1));
    person.style.transform = `translate3d(${(px.v + p.sx * 22).toFixed(2)}px, ${((1 - ep) * 40).toFixed(2)}px, 0)`;
    person.style.opacity = ep.toFixed(3);
  });
})();

/* ================================================================== 7. FINALE */
(() => {
  const sec = q('#finale'), word = q('#finaleWord');
  const halves = [...word.querySelectorAll('.half')];
  const pairs = [[0, 1], [2, 3]];
  const H = halves.map((h, i) => {
    const w = h.dataset.word, mk = (cls) => el('span', 'half__t ' + cls, [...w].map((c, k) => `<span${k === 1 ? ' class="is-front"' : ''}>${c}</span>`).join(''));
    const backT = mk('half__t--back'), lane = el('div', 'half__lane'), frontT = mk('half__t--front');
    frontT.setAttribute('aria-hidden', 'true');
    h.append(backT, lane, frontT);
    const runners = pairs[i].map((ci) => { const rig = new Rig(CARS[ci]); const r = el('div', 'runner'); r.appendChild(el('span', 'runner__shd')); r.appendChild(rig.el); lane.appendChild(r); return { rig, r, x: 0 }; });
    return { h, lane, runners };
  });
  word.setAttribute('role', 'img'); word.setAttribute('aria-label', 'Minima');
  let vw = 0, pr = reducedMotion ? 1 : 0;
  const layout = () => {
    vw = sec.clientWidth;
    for (const h of H) {
      const hw = h.h.clientWidth, [a, b] = h.runners, gapMm = 260;
      const unit = hw * 0.96 / (a.rig.car.len + b.rig.car.len + gapMm);
      a.rig.size(a.rig.car.len * unit); b.rig.size(b.rig.car.len * unit);
      a.x = hw * 0.02; b.x = a.x + a.rig.w0 + gapMm * unit;
      h.lane.style.bottom = (-Math.max(a.rig.height, b.rig.height) * 0.36) + 'px';
    }
  };
  layout(); layouts.push(layout);
  if (!reducedMotion) progress(word, (p) => { pr = p; }, { start: 'top 90%', end: 'center 42%' });
  const all = H.flatMap((h) => h.runners);
  pointer.onFrame((p) => {
    all.forEach((r, g) => {
      const e = outCubic(span(pr, g * 0.1, 0.6 + g * 0.13));
      const x = r.x + (1 - e) * vw * 1.15 + p.sx * 10;
      r.r.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      r.rig.move(x);
    });
  });
})();


/* ================================================================== transizioni tra scene
   La scena successiva si annuncia come una collina piena del suo colore che sale dal bordo di quella precedente. */
(() => {
  const pairs = [['#giro', '#manifesto', 'var(--paper)'], ['#manifesto', '#garage', 'var(--asphalt)'], ['#garage', '#anni', 'var(--paper)'], ['#anni', '#misure', '#dccdb0'], ['#misure', '#finale', 'var(--coral)']];
  for (const [a, b, c] of pairs) {
    const d = el('span', 'dome'); d.style.background = c; d.setAttribute('aria-hidden', 'true'); q(a).appendChild(d);
    if (reducedMotion) continue;
    progress(q(b), (p) => { d.style.transform = `translate3d(0, ${(-Math.sin(clamp(p) * Math.PI) * window.innerHeight * 0.2).toFixed(1)}px, 0)`; }, { start: 'top bottom', end: 'top 22%' });
  }
})();

/* ------------------------------------------------------------------ micro-interazioni */
// i titoli si inclinano con la velocità dello scroll
if (!reducedMotion) {
  const els = [...document.querySelectorAll('[data-vel]')];
  let sk = 0, ly = window.scrollY, shown = 0;
  gsap.ticker.add(() => {
    const y = window.scrollY, v = y - ly; ly = y;
    sk = lerp(sk, clamp(v * 0.09, -5, 5), 0.12);
    const s = Math.abs(sk) < 0.03 ? 0 : sk;
    if (Math.abs(s - shown) < 0.02) return;
    shown = s;
    for (const e of els) e.style.transform = s ? `skewX(${(-s).toFixed(2)}deg)` : '';
  });
}
// pulsanti magnetici (solo mouse) e cursore con stato "trascina"
if (finePointer && !reducedMotion) {
  document.querySelectorAll('.btn, .arrow, .sheet__close, .chip').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.45, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: 0.45, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.3); y((e.clientY - r.top - r.height / 2) * 0.4); });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
    b.addEventListener('pointerdown', () => gsap.fromTo(b, { scale: 0.93 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' }));
  });
}
if (cursor) document.addEventListener('pointerover', (e) => {
  const t = e.target.closest ? e.target : null;
  cursor.classList.toggle('is-drag', !!t && !!t.closest('[data-drag]') && !t.closest('button, a'));
});

/* ------------------------------------------------------------------ ciclo, reveal, avvio */
gsap.ticker.add((time, delta) => { const dt = clamp(delta / 1000, 1 / 144, 1 / 20); for (const r of rigs) r.tick(dt); });
autoReveal();
let rw = window.innerWidth;
const relayout = () => { for (const fn of layouts) fn(); };
ScrollTrigger.addEventListener('refreshInit', relayout);
window.addEventListener('resize', () => { if (window.innerWidth !== rw) { rw = window.innerWidth; relayout(); } });

// il contatore dell'apertura conta cose vere: font, profili, ruote, Three.js e il primo modello 3D
show.track([
  document.fonts ? document.fonts.ready : null,
  ...CARS.map((c) => preload(`media/${c.key}-lato.webp`)),
  ...CARS[0].wheels.map((_, i) => preload(`media/nocciola-ruota${i + 1}.webp`)),
  preload('media/nocciola-maschere.png'),
  gl3d,
]);
if (document.fonts) document.fonts.ready.then(relayout);
show.start();
