// VALICO — regia della pagina.
// Il palco è pinnato: in alto il modello (fondo pieno, nome in 3D, bici), scorrendo la bici gira fino a vedersi da dietro
// mentre sale la scheda scura con la taglia. Il cambio modello è un fronte di curve di livello che porta il colore nuovo:
// la bici esce rotolando, entra la successiva, le lettere del nuovo valico escono dal pavimento.
// Il caricamento è già la UI: il contatore della quota sale con il progresso reale e il righello si disegna tacca per tacca.
import { gsap, ScrollTrigger, smoothScroll, createPointer, autoReveal, isMobile, reducedMotion, finePointer, clamp, span } from './_shared/engine/flat/index.js';
import { MODELLI, RIGHELLO, taglia } from './modelli.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const params = new URLSearchParams(location.search);
const N = MODELLI.length;
const smooth = (t) => t * t * (3 - 2 * t);
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

const startId = params.get('m');
const state = {
  i: Math.max(0, MODELLI.findIndex((m) => m.id === startId)),
  sw: MODELLI.map(() => 0),
  alt: 176, busy: false, queued: null, k: 0, drag: 0, ready: false,
};

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
const useGL = !params.has('nowebgl') && webglOK();
if (!useGL) document.body.setAttribute('data-no-webgl', '');

/* ───────────────────────── tema e HUD ───────────────────────── */
function setTheme(m) {
  const s = root.style;
  s.setProperty('--bg', m.bg); s.setProperty('--ink', m.ink); s.setProperty('--line', m.line); s.setProperty('--dark', m.dark); s.setProperty('--word', m.word);
  $('meta[name="theme-color"]').setAttribute('content', m.bg);
}
const pos = (q) => ((q - RIGHELLO.min) / (RIGHELLO.max - RIGHELLO.min)) * 100;

function buildRuler() {
  const ticks = $('#ticks');
  let html = '';
  for (let v = RIGHELLO.min; v <= RIGHELLO.max; v += 25) {
    const major = v % 100 === 0;
    html += `<span class="tick${major ? ' is-major' : ''}" style="left:${pos(v)}%"></span>`;
    if (v % 200 === 0) html += `<span class="tick__l${(v - RIGHELLO.min) % 400 ? ' is-odd' : ''}" style="left:${pos(v)}%">${v}</span>`;
  }
  ticks.innerHTML = html;
  MODELLI.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'mark'; b.type = 'button'; b.tabIndex = -1;
    b.style.left = pos(m.quota) + '%';
    b.title = `${m.nome} · ${m.quota} m`;
    b.innerHTML = '<i></i>';
    b.addEventListener('click', () => go(i));
    $('#track').appendChild(b);
  });
  // quadrante dell'inclinometro
  const dial = $('#dial');
  let d = '';
  for (let a = 0; a < 360; a += 10) {
    const major = a % 30 === 0, r0 = major ? 36 : 40, r1 = 45, t = (a * Math.PI) / 180;
    d += `<line x1="${50 + Math.sin(t) * r0}" y1="${50 - Math.cos(t) * r0}" x2="${50 + Math.sin(t) * r1}" y2="${50 - Math.cos(t) * r1}" stroke="currentColor" stroke-width="${major ? 1.6 : 0.9}" opacity="${major ? 0.9 : 0.55}"/>`;
  }
  d += '<circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" stroke-width="1" opacity=".35"/><line x1="8" y1="50" x2="92" y2="50" stroke="currentColor" stroke-width=".8" opacity=".4"/>';
  dial.innerHTML = d;
}
function fillSpecs(el, m, n) {
  el.innerHTML = m.specs.slice(0, n).map(([k, v], i) => `<dt${i > 3 ? ' class="is-extra"' : ''}>${k}</dt><dd${i > 3 ? ' class="is-extra"' : ''}>${v}</dd>`).join('');
}
function fillSwatches() {
  const m = MODELLI[state.i], k = state.sw[state.i];
  for (const [rowSel, nameSel] of [['#swatches', '#swName'], ['#pSwatches', '#pSwName']]) {
    const row = $(rowSel);
    row.innerHTML = '';
    m.swatches.forEach((s, j) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sw' + (s.k ? ' is-chrome' : '');
      b.style.setProperty('--c', s.c);
      b.setAttribute('aria-label', s.nome);
      b.setAttribute('aria-pressed', String(j === k));
      b.addEventListener('click', () => setSwatch(j));
      row.appendChild(b);
    });
    $(nameSel).textContent = m.swatches[k].nome;
  }
}
/** Testo in una maschera: esce verso l'alto, entra dal basso. */
function swapText(el, text, delay = 0) {
  if (reducedMotion || !state.ready) { el.textContent = text; return; }
  gsap.timeline({ delay })
    .to(el, { yPercent: -110, duration: 0.32, ease: 'power2.in' })
    .add(() => { el.textContent = text; })
    .fromTo(el, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out' });
}
const quotaObj = { v: 0 };
function setQuota(q, dur = 1.1) {
  gsap.to(quotaObj, { v: q, duration: reducedMotion ? 0 : dur, ease: 'power3.inOut', onUpdate: () => { $('#quota').textContent = Math.round(quotaObj.v); } });
}
function sizeText() {
  const m = MODELLI[state.i], t = taglia(state.alt);
  const road = m.tipo !== 'mtb' && m.tipo !== 'citta';
  $('#altOut').textContent = state.alt + ' cm';
  $('#fitTaglia').textContent = road ? `${t.lettera} · ${t.cm}` : t.lettera;
  $('#fitSella').textContent = t.sella + ' cm';
  $('#ctaSize').textContent = road ? `${t.cm} · ${t.lettera}` : t.lettera;
  $('#navSize').textContent = t.lettera;
}
let dialRot = 0;
function updateHud(m, dir = 1) {
  const prev = MODELLI[(state.i - 1 + N) % N], next = MODELLI[(state.i + 1) % N];
  setQuota(m.quota);
  swapText($('#valico'), m.valico, 0.05);
  swapText($('#tipo'), m.tipoLabel, 0.1);
  swapText($('#frase'), m.frase, 0.15);
  $('#nomeSr').textContent = m.nome + ', ';
  $('#sterzo').textContent = fmt(m.sterzo) + '°';
  dialRot += dir * -40;
  const dur = reducedMotion || !state.ready ? 0 : 1.2;
  gsap.to('#dial', { rotation: dialRot, svgOrigin: '50 50', duration: dur, ease: 'power3.inOut' });
  gsap.to('#needle', { rotation: -(90 - m.sterzo), svgOrigin: '50 50', duration: dur, ease: 'elastic.out(1, 0.45)', delay: dur ? 0.3 : 0 });
  gsap.to('#flag', { left: pos(m.quota) + '%', duration: dur, ease: 'power3.inOut' });
  fillSpecs($('#specs'), m, 4);
  fillSpecs($('#pSpecs'), m, 6);
  fillSwatches();
  $('#sidePrevT').textContent = prev.nome; $('#sideNextT').textContent = next.nome;
  $('#nextVName').textContent = next.nome;
  $('#pTipo').textContent = m.tipoLabel; $('#pValico').textContent = m.valico; $('#pQuota').textContent = m.quota;
  $('#pNome').textContent = m.nome; $('#pFrase').textContent = m.frase;
  $('#fbWord').textContent = m.nome;
  $('#status').textContent = `${m.nome}, ${m.tipoLabel}. ${m.valico}, ${m.quota} metri.`;
  sizeText();
  $$('.card').forEach((c, j) => c.classList.toggle('is-on', j === state.i));
}

/* ───────────────────────── vento ───────────────────────── */
function buildWind() {
  const svg = $('#wind'), n = isMobile ? 4 : 7;
  svg.setAttribute('viewBox', '0 0 1000 1000');
  let html = '';
  for (let k = 0; k < n; k++) {
    const y = 140 + (k / (n - 1)) * 600 + (k % 2 ? 30 : -20), a = 18 + (k % 3) * 10;
    let d = `M -60 ${y}`;
    for (let x = -60; x < 1060; x += 220) d += ` C ${x + 70} ${y - a} ${x + 150} ${y + a} ${x + 220} ${y + (k % 2 ? 6 : -6)}`;
    html += `<path d="${d}"/>`;
  }
  svg.innerHTML = html;
  $$('path', svg).forEach((p, k) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len * 0.16} ${len * 1.2}`;
    p.style.setProperty('--len', len * 1.36 + 'px');
    p.style.setProperty('--dur', 6 + (k % 3) * 1.7 + 's');
    p.style.setProperty('--del', -k * 1.3 + 's');
  });
}

/* ───────────────────────── card dei valichi ───────────────────────── */
function buildCards() {
  const wrap = $('#cards');
  MODELLI.forEach((m, i) => {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'card'; c.setAttribute('role', 'listitem');
    c.style.setProperty('--cbg', m.bg); c.style.setProperty('--cink', m.ink); c.style.setProperty('--cword', m.word);
    c.setAttribute('aria-label', `${m.nome}, ${m.tipoLabel}, ${m.quota} metri: mostra questo modello`);
    c.innerHTML = `<span class="card__q" aria-hidden="true">${m.quota}</span><img class="card__img" src="media/${m.id}.webp" alt="" width="1120" height="760" loading="lazy" decoding="async"><span class="card__nome">${m.nome}</span><span class="card__meta"><span>${m.tipoLabel}</span><span>${m.specs[0][1]}</span></span>`;
    c.addEventListener('click', () => {
      const go2 = () => go(i);
      if (lenis) lenis.scrollTo(0, { duration: 1.4, onComplete: go2 }); else { window.scrollTo(0, 0); setTimeout(go2, 50); }
    });
    wrap.appendChild(c);
  });
  const step = (d) => { const c = wrap.querySelector('.card'); wrap.scrollBy({ left: d * (c.offsetWidth + 18), behavior: reducedMotion ? 'auto' : 'smooth' }); };
  $('#cPrev').addEventListener('click', () => step(-1));
  $('#cNext').addEventListener('click', () => step(1));
}

/* ───────────────────────── scena 3D ───────────────────────── */
let st = null, pointer = null, lenis = null;
const BASE_YAW = -0.52, REAR_YAW = 1.3, EL = 0.19;

function frames() {
  const W = st.W, H = st.H, mob = W < 761 || W / H < 0.85, L = 1.82;
  if (!mob) {
    const u = Math.min((W * 0.43) / L, (H * 0.52) / 1.12);
    const u2 = Math.min((W * 0.5) / L, (H * 0.66) / 1.12);
    return { mob, hero: { u, cx: W * 0.5, cy: H * 0.775 - 0.5 * u }, dark: { u: u2, cx: W * 0.7, cy: H * 0.54 - 0.05 * u2 }, wordW: W * 0.84, wordZ: -6.2, capPx: H * 0.36 };
  }
  const u = (W * 0.98) / L, u2 = (W * 0.88) / L;
  return { mob, hero: { u, cx: W * 0.5, cy: H * 0.6 - 0.5 * u }, dark: { u: u2, cx: W * 0.5, cy: Math.max(150, H * 0.27) }, wordW: W * 0.82, wordZ: -2.4, capPx: H * 0.2 };
}
let F = null;
function relayout() {
  st.resize();
  F = frames();
  st.cam({ ...F.hero, el: EL });
  for (const id in st.words) st.layoutWord(st.words[id], { widthPx: F.wordW, z: F.wordZ, capPx: F.capPx, maxCap: F.mob ? 2.2 : 2.6, minCap: F.mob ? 0.3 : 0.5 });
  st.dirty = true;
}
let lastP = { x: 0, y: 0 };
function apply() {
  const k = smooth(state.k), m = MODELLI[state.i];
  const h = F.hero, d = F.dark, L = (a, b) => a + (b - a) * k;
  const px = pointer ? pointer.sx : 0, py = pointer ? pointer.sy : 0;
  st.cam({ u: L(h.u, d.u), cx: L(h.cx, d.cx), cy: L(h.cy, d.cy), az: px * 0.07 * (1 - k), el: EL + (0.08 - EL) * k + py * 0.025 });
  for (const id in st.bikes) {
    const b = st.bikes[id];
    if (!b.holder.visible) continue;
    b.holder.rotation.y = BASE_YAW + (REAR_YAW - BASE_YAW) * k + b.yaw + (id === m.id ? state.drag : 0);
    b.holder.position.x = b.x;
    b.setSpin((b.spin0 || 0) + b.x / b.R);
  }
  for (const id in st.words) { const w = st.words[id]; if (w.group.visible) w.group.position.y = -k * (w.cap || 1) * 1.75; }
  st.floorK(1 - span(k, 0, 0.6));
  st.setClip(st.H * (1 - k));
}
function domScroll() {
  const k = smooth(state.k), H = st ? st.H : innerHeight;
  gsap.set(['#panelBg', '#scheda'], { y: 0, yPercent: (1 - k) * 100, visibility: k > 0.001 ? 'visible' : 'hidden' });
  const hk = 1 - span(state.k, 0, 0.35);
  gsap.set('#hud', { autoAlpha: hk });
  gsap.set('#wind', { opacity: 0.32 * hk });
  $('#nav').classList.toggle('is-dark', k > 0.55);
  void H;
}

/** Cambio modello: fronte topografico, bici che esce rotolando, lettere che escono dal pavimento. */
function sceneSwap(from, to, dir) {
  const ob = st.bike(from), nb = st.bike(to), ow = st.word(from), nw = st.word(to);
  nb.setPaint(to.swatches[state.sw[state.i]]);
  st.layoutWord(nw, { widthPx: F.wordW, z: F.wordZ, capPx: F.capPx, maxCap: F.mob ? 2.2 : 2.6, minCap: F.mob ? 0.3 : 0.5 });
  nw.letters.forEach((_, i) => st.setRise(nw, i, 0));
  nw.group.visible = true;
  nb.holder.visible = true;
  // avanti: la nuova bici entra da destra, come il fronte delle isoipse; indietro il contrario
  const v = st.view, s = -dir;
  const out = s > 0 ? (st.W - v.cx) / v.u + 1.6 : -(v.cx / v.u + 1.6);
  const inn = s > 0 ? -(v.cx / v.u + 1.6) : (st.W - v.cx) / v.u + 1.6;
  nb.x = inn; nb.yaw = -s * 0.75; nb.spin0 = -inn / nb.R;
  ob.spin0 = ob.spin0 ?? 0;
  const T = reducedMotion ? 0.001 : 1;
  st.animating++;
  const tl = gsap.timeline({ onUpdate: () => { st.dirty = true; }, onComplete: () => {
    ob.holder.visible = false; ow.group.visible = false; ob.x = 0; ob.yaw = 0;
    st.bg.uA.value.set(to.bg); st.bg.uLineA.value.set(to.line); st.bg.uP.value = 0;
    st.animating--; st.dirty = true;
  } });
  // fondo
  st.bg.uA.value.set(from.bg); st.bg.uB.value.set(to.bg); st.bg.uLineA.value.set(from.line); st.bg.uLineB.value.set(to.line);
  st.bg.uDir.value = dir; st.bg.uP.value = 0;
  tl.to(st.bg.uP, { value: 1, duration: 1.3 * T, ease: 'power1.inOut' }, 0);
  tl.add(() => { setTheme(to); st.setColors(to); }, 0.66 * T);
  // bici
  tl.to(ob, { x: out, yaw: s * 0.7, duration: 0.95 * T, ease: 'power2.in' }, 0);
  tl.to(nb, { x: 0, yaw: 0, duration: 1.25 * T, ease: 'power3.out' }, 0.42 * T);
  // lettere
  const oldR = ow.letters.map((_, i) => ({ v: ow.rise[i] }));
  oldR.forEach((o, i) => tl.to(o, { v: 0, duration: 0.55 * T, ease: 'power2.in', onUpdate: () => st.setRise(ow, i, o.v, -1) }, (dir < 0 ? i : oldR.length - 1 - i) * 0.035 * T));
  const newR = nw.letters.map(() => ({ v: 0 }));
  newR.forEach((o, i) => tl.to(o, { v: 1, duration: 0.95 * T, ease: 'back.out(1.25)', onUpdate: () => st.setRise(nw, i, o.v, 1) }, (0.5 + (dir < 0 ? i : newR.length - 1 - i) * 0.055) * T));
  gsap.to(state, { drag: 0, duration: 0.6 });
  return tl;
}

function go(next, dir) {
  next = ((next % N) + N) % N;
  if (next === state.i || !state.ready) return;
  if (state.busy) { state.queued = [next, dir]; return; }
  state.busy = true;
  const from = MODELLI[state.i], to = MODELLI[next];
  dir = dir ?? (next > state.i ? 1 : -1);
  state.i = next;
  // i testi cambiano quando il fronte è a metà schermo
  if (st && !reducedMotion) gsap.delayedCall(0.5, () => updateHud(to, dir)); else updateHud(to, dir);
  const done = () => {
    state.busy = false;
    if (state.queued) { const [a, b] = state.queued; state.queued = null; go(a, b); }
  };
  if (st) sceneSwap(from, to, dir).then(done);
  else {
    setTheme(to);
    $('#fbImg').src = `media/${to.id}.webp`;
    setTimeout(done, 300);
  }
}

function setSwatch(j) {
  const m = MODELLI[state.i];
  state.sw[state.i] = j;
  fillSwatches();
  if (!st) return;
  const b = st.bike(m), sw = m.swatches[j];
  const from = b.mats.frame.color.clone();
  b.setPaint(sw);
  const to = b.mats.frame.color.clone();
  b.mats.frame.color.copy(from);
  st.animating++;
  gsap.to(b.mats.frame.color, { r: to.r, g: to.g, b: to.b, duration: reducedMotion ? 0 : 0.6, ease: 'power2.out', onUpdate: () => { st.dirty = true; }, onComplete: () => { st.animating--; refreshCard(state.i); } });
}
/** La card del modello mostra il colore scelto: miniatura ridisegnata dalla stessa scena. */
function refreshCard(i) {
  const run = () => { const img = $$('.card__img')[i]; if (img && st) img.src = st.thumb(MODELLI[i]); };
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 800 }); else setTimeout(run, 120);
}

/* ───────────────────────── interazione ───────────────────────── */
function bindInput() {
  $('#prev').addEventListener('click', () => go(state.i - 1, -1));
  $('#next').addEventListener('click', () => go(state.i + 1, 1));
  $('#sidePrev').addEventListener('click', () => go(state.i - 1, -1));
  $('#sideNext').addEventListener('click', () => go(state.i + 1, 1));
  $('#nextV').addEventListener('click', () => go(state.i + 1, 1));
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    const r = $('#stage').getBoundingClientRect();
    if (r.bottom < innerHeight * 0.5) return;
    if (e.key === 'ArrowRight') { go(state.i + 1, 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(state.i - 1, -1); e.preventDefault(); }
  });
  $('#altezza').addEventListener('input', (e) => { state.alt = +e.target.value; sizeText(); });
  // trascinamento: col mouse gira la bici, col dito uno scatto orizzontale cambia valico
  const cv = $('#gl');
  let down = null;
  cv.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), d0: state.drag, type: e.pointerType };
    gsap.killTweensOf(state, 'drag');
    if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    state.drag = down.d0 + dx * (down.type === 'mouse' ? 0.009 : 0.004);
    if (st) st.dirty = true;
    hideHint();
  });
  const up = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y, dt = performance.now() - down.t;
    if (down.type !== 'mouse') {
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3 && dt < 900) go(state.i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      gsap.to(state, { drag: 0, duration: 0.8, ease: 'power3.out', onUpdate: () => { if (st) st.dirty = true; } });
    }
    down = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  // salti alla scheda
  $$('[data-goto="scheda"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const y = pin ? pin.end : innerHeight;
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, true));
}
let hintGone = false;
function hideHint() { if (hintGone) return; hintGone = true; gsap.to('#hint', { autoAlpha: 0, duration: 0.5 }); }

/* ───────────────────────── scroll ───────────────────────── */
let pin = null;
function bindScroll() {
  pin = ScrollTrigger.create({
    trigger: '#stage', start: 'top top', end: () => '+=' + Math.round(innerHeight * 1.5), pin: true, scrub: true, anticipatePin: 1,
    onUpdate: (s) => { state.k = span(s.progress, 0.04, 0.88); domScroll(); if (st) st.dirty = true; },
  });
  ScrollTrigger.create({ trigger: '#valichi', start: 'top 68px', end: 'max', toggleClass: { targets: '#nav', className: 'is-paper' } });
  // le card entrano da destra, la prima in avanti
  if (!reducedMotion) gsap.from('.card', { x: 120, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: '#cards', start: 'top 85%' } });
  domScroll();
}

/* ───────────────────────── avvio ───────────────────────── */
let stageVisible = true;
async function start() {
  const m0 = MODELLI[state.i];
  setTheme(m0);
  $('#fbImg').src = `media/${m0.id}.webp`;
  buildRuler(); buildWind(); buildCards();
  updateHud(m0, 1);
  $('#quota').textContent = '0';
  quotaObj.v = 0;
  gsap.killTweensOf(quotaObj);
  gsap.set('#flag', { left: pos(m0.quota) + '%' });
  lenis = smoothScroll();
  bindInput();
  autoReveal();

  // caricamento reale: ogni passo fa salire il contatore e disegna altre tacche del righello
  const ticks = $$('.tick');
  gsap.set(ticks, { scaleY: 0 });
  let prog = 0, shown = 0;
  const steps = useGL ? 6 : 2;
  const stepDone = () => { prog = Math.min(1, prog + 1 / steps); };
  const counter = () => {
    shown += (prog - shown) * (reducedMotion ? 1 : 0.09);
    if (prog >= 1 && 1 - shown < 0.004) shown = 1;
    $('#quota').textContent = Math.round(shown * m0.quota);
    const n = Math.round(shown * ticks.length);
    for (let i = 0; i < ticks.length; i++) { const on = i < n; if (ticks[i].dataset.on !== String(on)) { ticks[i].dataset.on = on; gsap.to(ticks[i], { scaleY: on ? 1 : 0, duration: 0.35, ease: 'back.out(2)' }); } }
  };
  gsap.ticker.add(counter);

  const fonts = Promise.all([document.fonts.load('900 100px "Sofia XC"'), document.fonts.load('400 16px "Sofia"')]).catch(() => {}).finally(stepDone);
  if (useGL) {
    try {
      const S = await import('./scene.js'); stepDone();
      await S.loadFont('fonts/glifi.json'); stepDone();
      st = S.createScene($('#gl'), { mobile: isMobile }); stepDone();
      F = frames();
      st.cam({ ...F.hero, el: EL });
      const b = st.bike(m0); const w = st.word(m0);
      b.setPaint(m0.swatches[0]);
      st.layoutWord(w, { widthPx: F.wordW, z: F.wordZ, capPx: F.capPx, maxCap: F.mob ? 2.2 : 2.6, minCap: F.mob ? 0.3 : 0.5 });
      w.letters.forEach((_, i) => st.setRise(w, i, 0));
      w.group.visible = true; b.holder.visible = true;
      b.x = -((F.hero.cx) / F.hero.u + 1.8); b.spin0 = -b.x / b.R; b.yaw = -0.6;
      st.setColors(m0);
      st.bg.uA.value.set(m0.bg); st.bg.uB.value.set(m0.bg); st.bg.uLineA.value.set(m0.line); st.bg.uLineB.value.set(m0.line);
      await new Promise((r) => requestAnimationFrame(r)); stepDone();
      apply(); st.renderer.compile(st.scene, st.camera); st.render(); stepDone();
    } catch (err) {
      console.warn('WebGL non disponibile, passo alla versione statica', err);
      st = null; document.body.setAttribute('data-no-webgl', '');
      prog = 1;
    }
  }
  await fonts;
  prog = 1;
  await new Promise((r) => { const w = () => (shown >= 1 ? r() : requestAnimationFrame(w)); w(); });
  gsap.ticker.remove(counter);
  intro();
}

function intro() {
  const m0 = MODELLI[state.i];
  root.classList.remove('is-boot');
  root.classList.add('is-ready');
  quotaObj.v = m0.quota;
  swapText($('#valico'), m0.valico);
  state.ready = true;
  bindScroll();
  const T = reducedMotion ? 0.01 : 1;
  // fromTo con valori finali espliciti: non dipende dallo stile calcolato al momento della creazione
  if (!reducedMotion) {
    const tl = gsap.timeline();
    const show = (sel, from, to, at) => tl.fromTo(sel, { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, scale: 1, clearProps: 'opacity,visibility,transform', ...to }, at);
    show('#nav', { y: -16 }, { duration: 0.7, ease: 'power3.out' }, 0);
    show(['.info__valico', '.info__tipo', '.info__frase', '.info__cta'], { y: 18 }, { duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0.15);
    show(['.incl', '.specs', '.meter .swatches'], { x: 24 }, { duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 0.25);
    show(['.side', '#hint'], {}, { duration: 0.8 }, 0.5);
    show(['.ruler .rbtn', '#flag'], { scale: 0.6 }, { duration: 0.6, ease: 'back.out(2)', stagger: 0.05 }, 0.1);
    show('#wind', {}, { duration: 1.2 }, 0.3);
  }
  if (st) {
    const b = st.bike(m0), w = st.word(m0);
    gsap.set('#gl', { opacity: 1 });
    st.animating++;
    const sl = gsap.timeline({ onUpdate: () => { st.dirty = true; }, onComplete: () => { st.animating--; } });
    w.letters.forEach((_, i) => { const o = { v: 0 }; sl.to(o, { v: 1, duration: 1 * T, ease: 'back.out(1.25)', onUpdate: () => st.setRise(w, i, o.v, 1) }, i * 0.06 * T); });
    sl.to(b, { x: 0, yaw: 0, duration: 1.5 * T, ease: 'power3.out' }, 0.2 * T);
    pointer = finePointer && !reducedMotion ? createPointer({ smooth: 0.06, idle: false }) : null;
    gsap.ticker.add(tick);
    new IntersectionObserver((e) => { stageVisible = e[0].isIntersecting; if (stageVisible) st.dirty = true; }).observe($('#stage'));
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { relayout(); }, 120); });
    window.__valico = { thumb: (id) => st.thumb(MODELLI.find((m) => m.id === id)), go: (id) => go(MODELLI.findIndex((m) => m.id === id)), frame: () => { st.dirty = true; tick(); }, st };
  }
  if (!hintGone) setTimeout(hideHint, 7000);
}
function tick() {
  if (!st || !stageVisible) return;
  if (pointer && (Math.abs(pointer.sx - lastP.x) > 1e-4 || Math.abs(pointer.sy - lastP.y) > 1e-4)) { lastP.x = pointer.sx; lastP.y = pointer.sy; st.dirty = true; }
  if (!st.dirty && st.animating <= 0) return;
  apply();
  st.render();
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', start, { once: true });
else start();
