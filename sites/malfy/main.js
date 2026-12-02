// Malfy Gin — hero "La gamma"
// Tre livelli di inquadratura: gamma (carosello) → focus (bottiglia + calice con i punti) → dettaglio (zoom sul punto).

const GINS = [
  {
    id: 'rosa', name: 'Gin Rosa', full: 'Malfy Gin Rosa', note: 'Pink Grapefruit', img: 'media/gin-rosa.webp', accent: '#f08a6a',
    pins: [
      { x: .255, y: .575, label: 'Gin Rosa', k: 'Bottiglia · 70 cl', t: 'Malfy Gin Rosa', d: 'Pink Grapefruit · 41% vol' },
      { x: .53, y: .36, label: 'Pompelmo e rosmarino', k: 'Garnish', t: 'Pompelmo rosa e rosmarino', d: 'Sul bordo del calice' },
      { x: .66, y: .55, label: 'Il calice', k: 'Il serve', t: 'Long drink in calice', d: 'Ghiaccio e bollicine' },
    ],
  },
  {
    id: 'originale', name: 'Originale', full: 'Malfy Gin Originale', note: 'Originale', img: 'media/gin-originale.webp', accent: '#22a3b5',
    pins: [
      { x: .255, y: .59, label: 'Originale', k: 'Bottiglia · 70 cl', t: 'Malfy Gin Originale', d: 'Originale · 41% vol' },
      { x: .54, y: .36, label: 'Fetta di limone', k: 'Garnish', t: 'Fetta di limone', d: 'Sul bordo del calice' },
      { x: .66, y: .55, label: 'Il calice', k: 'Il serve', t: 'Long drink in calice', d: 'Ghiaccio e bollicine' },
    ],
  },
  {
    id: 'arancia', name: 'Con Arancia', full: 'Malfy Gin Con Arancia', note: 'Blood Orange', img: 'media/gin-arancia.webp', accent: '#f39222',
    pins: [
      { x: .255, y: .575, label: 'Con Arancia', k: 'Bottiglia · 70 cl', t: 'Malfy Gin Con Arancia', d: 'Blood Orange · 41% vol' },
      { x: .54, y: .35, label: "Fetta d'agrume", k: 'Garnish', t: "Fetta d'agrume", d: 'Sul bordo del calice' },
      { x: .66, y: .55, label: 'Il calice', k: 'Il serve', t: 'Long drink in calice', d: 'Ghiaccio e bollicine' },
    ],
  },
  {
    id: 'limone', name: 'Con Limone', full: 'Malfy Gin Con Limone', note: 'Con Limone', img: 'media/gin-limone.webp', accent: '#f2c81f',
    pins: [
      { x: .245, y: .57, label: 'Con Limone', k: 'Bottiglia · 70 cl', t: 'Malfy Gin Con Limone', d: 'Con Limone · 41% vol' },
      { x: .54, y: .33, label: 'Fetta di limone', k: 'Garnish', t: 'Fetta di limone', d: 'Sul bordo del calice' },
      { x: .66, y: .52, label: 'Il calice', k: 'Il serve', t: 'Long drink in calice', d: 'Ghiaccio e bollicine' },
    ],
  },
];

// ritaglio delle miniature del pannello: centro (fx, fy) e ingrandimento S
const THUMBS = [
  { fx: .245, fy: .55, s: 1.9 },
  { fx: null, fy: null, s: 3.2 }, // centrato sul punto del garnish
  { fx: .67, fy: .62, s: 2.2 },
];

const N = GINS.length;
const RING = N * 2; // due copie: la gamma mostra 5 bottiglie anche con 4 gin
const ASPECT = 1451 / 2000;
const SLIDE_MS = 6500;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const camera = $('#camera');
const stepsEl = $('#steps');
const cardsEl = $('#cards');
const playBtn = $('#play');

const state = { v: 0, mode: 'lineup', pin: -1, paused: reduced, t0: performance.now(), elapsed: 0 };
const gin = () => state.v % N;

/* ---------- costruzione ---------- */
const items = [];
for (let j = 0; j < RING; j++) {
  const g = GINS[j % N];
  const el = document.createElement('div');
  el.className = 'item';
  el.innerHTML = `<img src="${g.img}" alt="" decoding="async">` +
    g.pins.map((p, i) => `<div class="pin" style="left:${p.x * 100}%;top:${p.y * 100}%" data-pin="${i}">
      <div class="pin__in"><button class="pin__btn" type="button" aria-label="${p.label}" tabindex="-1"><span>${i + 1}</span></button><span class="pin__label">${p.label}</span></div></div>`).join('');
  el.querySelector('img').alt = j < N ? `${g.full}: bottiglia e calice` : '';
  camera.appendChild(el);
  items.push(el);
}

stepsEl.innerHTML = GINS.map((g, i) => `<li><button class="step" type="button" data-i="${i}" aria-label="Gin ${i + 1}: ${g.name}">
  <span class="step__bar"><i></i></span>${String(i + 1).padStart(2, '0')}<span class="step__name">${g.name}</span></button></li>`).join('');

/* ---------- geometria ---------- */
let geo = {};
function measure() {
  const W = stage.clientWidth, H = stage.clientHeight;
  const mobile = W < 700;
  const Hb = Math.min(H * (mobile ? 0.44 : 0.56), (W * (mobile ? 0.62 : 0.36)) / ASPECT);
  const kf = Math.min(H * (mobile ? 0.78 : 0.86), (W * 0.94) / ASPECT) / Hb;
  geo = { W, H, mobile, Hb, kf, spacing: Hb * ASPECT * (mobile ? 0.8 : 0.95), floor: H * (mobile ? 0.83 : 0.845), camS: mobile ? 2.1 : 2.3 };
  for (const el of items) { el.style.width = `${Hb * ASPECT}px`; el.style.height = `${Hb}px`; }
}

function offsetOf(j) { let o = (((j - state.v) % RING) + RING) % RING; if (o > RING / 2) o -= RING; return o; }

// posizione della bottiglia attiva in modalità focus
function focusBox() {
  const { W, H, Hb, kf, mobile } = geo;
  return { x: W / 2 - (Hb * ASPECT * kf) / 2, y: H * (mobile ? 0.13 : 0.07), k: kf };
}

function layout() {
  const { W, Hb, spacing, floor, camS } = geo;
  const zoomed = state.mode !== 'lineup';
  const s = state.mode === 'detail' ? camS : 1;
  items.forEach((el, j) => {
    const o = offsetOf(j);
    const a = Math.abs(o);
    let x, y, k, blur = 0, bright = 1;
    if (zoomed && o === 0) {
      ({ x, y, k } = focusBox());
    } else {
      const oc = Math.max(-3, Math.min(3, o));
      k = 1 - Math.min(a, 3) * 0.17;
      x = W / 2 + oc * spacing * (zoomed ? 2.4 : 1) - (Hb * ASPECT * k) / 2;
      y = floor - Hb * k;
      blur = Math.min(a, 3) * 3.2;
      bright = 1 - Math.min(a, 3) * 0.12;
    }
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${k})`;
    el.style.filter = blur ? `blur(${blur}px) brightness(${bright})` : 'none';
    el.style.zIndex = String(10 - a);
    el.style.setProperty('--inv', String(1 / (k * s)));
    el.classList.toggle('is-active', o === 0);
    el.classList.toggle('is-hidden', a > 2 || (zoomed && o !== 0));
    el.setAttribute('aria-hidden', o === 0 ? 'false' : 'true');
    el.querySelectorAll('.pin__btn').forEach((b) => { b.tabIndex = o === 0 && zoomed ? 0 : -1; });
    el.querySelectorAll('.pin').forEach((p, i) => p.classList.toggle('is-on', o === 0 && state.mode === 'detail' && i === state.pin));
  });

  // camera: zoom verso il punto scelto
  if (state.mode === 'detail') {
    const f = focusBox();
    const p = GINS[gin()].pins[state.pin];
    const px = f.x + p.x * Hb * ASPECT * f.k;
    const py = f.y + p.y * Hb * f.k;
    camera.style.transform = `translate3d(${geo.W / 2 - px * camS}px, ${geo.H * 0.5 - py * camS}px, 0) scale(${camS})`;
  } else {
    camera.style.transform = 'translate3d(0,0,0) scale(1)';
  }
}

/* ---------- testi e pannello ---------- */
function thumbStyle(g, i) {
  const t = THUMBS[i];
  const fx = t.fx ?? g.pins[i].x, fy = t.fy ?? g.pins[i].y;
  const R = t.s * (1 / ASPECT) / 1.25; // rapporto altezze immagine/miniatura (4:5)
  const clamp = (v) => Math.max(0, Math.min(100, v * 100));
  const bx = clamp((fx * t.s - 0.5) / (t.s - 1));
  const by = clamp((fy * R - 0.5) / (R - 1));
  return `background-image:url(${g.img});background-size:${t.s * 100}% auto;background-position:${bx}% ${by}%`;
}

function renderCards() {
  const g = GINS[gin()];
  cardsEl.innerHTML = g.pins.map((p, i) => `<li><div class="card" role="button" tabindex="0" data-i="${i}" aria-label="${p.t}: vedi da vicino">
    <div class="card__thumb" style="${thumbStyle(g, i)}"><span class="card__n">${i + 1}</span></div>
    <div><p class="card__k">${p.k}</p><p class="card__t">${p.t}</p><p class="card__d">${p.d}</p></div>
    <span class="card__go" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6"/></svg></span>
  </div></li>`).join('');
  syncCards();
}
function syncCards() {
  cardsEl.querySelectorAll('.card').forEach((c, i) => c.classList.toggle('is-on', state.mode === 'detail' && i === state.pin));
}

function renderTexts() {
  const i = gin(), g = GINS[i];
  const nn = String(i + 1).padStart(2, '0');
  document.documentElement.style.setProperty('--accent', g.accent);
  $('#sysJson').innerHTML = `{ "gin": "<b>${nn}</b>/0${N}",\n  "nome": "<b>${g.name}</b>",\n  "note": "${g.note}",\n  "vol": "41%", "formato": "70 cl" }`;
  $('#focusK').textContent = `Gin ${nn}`;
  $('#focusT').textContent = g.name;
  $('#specS').textContent = `70 cl · ${g.full}`;
  stepsEl.querySelectorAll('li').forEach((li, k) => {
    li.classList.toggle('is-active', k === i);
    li.classList.toggle('is-done', k < i);
    li.querySelector('.step__bar i').style.transform = k < i ? 'scaleX(1)' : 'scaleX(0)';
  });
}

function renderHint() {
  const hint = $('#hint');
  hint.textContent = state.mode === 'detail' ? 'Tocca fuori dal dettaglio per tornare'
    : state.mode === 'focus' ? 'Tocca un punto per il dettaglio' : '';
  if (state.mode === 'detail') {
    const p = GINS[gin()].pins[state.pin];
    $('#coords').innerHTML = `X ${(p.x * 100).toFixed(1)} / Y ${(p.y * 100).toFixed(1)}<br>ASSE : PUNTO ${state.pin + 1}`;
  } else {
    $('#coords').innerHTML = 'X 50.0 / Y 100.0<br>ASSE : CENTRO';
  }
}

function render() {
  stage.dataset.mode = state.mode;
  layout();
  syncCards();
  renderHint();
}

/* ---------- azioni ---------- */
let swapTimer;
function go(delta) {
  if (!delta) return;
  if (state.mode !== 'lineup') { state.mode = 'lineup'; state.pin = -1; }
  state.v = (((state.v + delta) % RING) + RING) % RING;
  state.elapsed = 0; state.t0 = performance.now();
  renderTexts();
  render();
  cardsEl.classList.add('is-swapping');
  clearTimeout(swapTimer);
  swapTimer = setTimeout(() => { renderCards(); cardsEl.classList.remove('is-swapping'); }, 320);
}
function goTo(i) {
  const cur = gin();
  let d = i - cur;
  if (d > N / 2) d -= N; if (d < -N / 2) d += N;
  go(d);
}
function focus() { state.mode = 'focus'; state.pin = -1; render(); }
function detail(i) {
  if (state.mode === 'lineup') { state.mode = 'focus'; render(); setTimeout(() => { state.mode = 'detail'; state.pin = i; render(); }, reduced ? 0 : 450); return; }
  state.mode = 'detail'; state.pin = i; render();
}
function back() {
  if (state.mode === 'detail') { state.mode = 'focus'; state.pin = -1; render(); }
  else if (state.mode === 'focus') { state.mode = 'lineup'; state.elapsed = 0; state.t0 = performance.now(); render(); }
}

/* ---------- eventi ---------- */
camera.addEventListener('click', (e) => {
  const pin = e.target.closest('.pin');
  if (pin && state.mode !== 'lineup') { e.stopPropagation(); detail(+pin.dataset.pin); return; }
  const item = e.target.closest('.item');
  if (state.mode === 'lineup' && item) {
    const o = offsetOf(items.indexOf(item));
    o === 0 ? focus() : go(o);
  }
});
stage.addEventListener('click', (e) => {
  if (state.mode === 'detail' && !e.target.closest('.pin, .close, .rail')) back();
});
$('#close').addEventListener('click', (e) => { e.stopPropagation(); state.mode = 'focus'; back(); });
$('#prev').addEventListener('click', () => go(-1));
$('#next').addEventListener('click', () => go(1));
$('#explore').addEventListener('click', () => (state.mode === 'lineup' ? focus() : detail(0)));
stepsEl.addEventListener('click', (e) => { const b = e.target.closest('.step'); if (b) goTo(+b.dataset.i); });
playBtn.addEventListener('click', () => {
  state.paused = !state.paused;
  playBtn.setAttribute('aria-pressed', String(state.paused));
  playBtn.setAttribute('aria-label', state.paused ? 'Riprendi lo scorrimento' : 'Metti in pausa lo scorrimento');
  state.t0 = performance.now() - state.elapsed;
});
// su mobile il pannello sta sotto la scena: prima si riporta la scena in vista
function fromCard(i) {
  const r = stage.getBoundingClientRect();
  if (r.top < -40 || r.bottom > innerHeight + 40) {
    stage.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
    setTimeout(() => detail(i), reduced ? 0 : 500);
  } else detail(i);
}
cardsEl.addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) fromCard(+c.dataset.i); });
cardsEl.addEventListener('keydown', (e) => {
  const c = e.target.closest('.card');
  if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fromCard(+c.dataset.i); }
});
// la bottiglia centrale si apre anche da tastiera
stage.tabIndex = 0;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') back();
  if (state.mode === 'lineup' && document.activeElement === stage) {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'Enter') focus();
  }
});

// swipe orizzontale sulla gamma (touch)
let sx = null, sy = null;
stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
stage.addEventListener('pointerup', (e) => {
  if (sx === null) return;
  const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
  if (state.mode === 'lineup' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
});

// riposizionamento senza animazione al resize
let rz;
addEventListener('resize', () => {
  items.forEach((el) => (el.style.transition = 'none')); camera.style.transition = 'none';
  measure(); layout();
  clearTimeout(rz);
  rz = setTimeout(() => { items.forEach((el) => (el.style.transition = '')); camera.style.transition = ''; }, 100);
});

/* ---------- autoplay ---------- */
let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; state.t0 = performance.now() - state.elapsed; });
function tick(now) {
  const running = !state.paused && visible && state.mode === 'lineup';
  if (running) {
    state.elapsed = now - state.t0;
    const bar = stepsEl.querySelector('.is-active .step__bar i');
    if (bar) bar.style.transform = `scaleX(${Math.min(1, state.elapsed / SLIDE_MS)})`;
    if (state.elapsed >= SLIDE_MS) go(1);
  } else {
    state.t0 = now - state.elapsed;
  }
  requestAnimationFrame(tick);
}

/* ---------- avvio ---------- */
if (reduced) { playBtn.setAttribute('aria-pressed', 'true'); playBtn.setAttribute('aria-label', 'Riprendi lo scorrimento'); }
measure();
renderTexts();
renderCards();
items.forEach((el) => (el.style.transition = 'none'));
render();
requestAnimationFrame(() => requestAnimationFrame(() => { items.forEach((el) => (el.style.transition = '')); }));
requestAnimationFrame(tick);
