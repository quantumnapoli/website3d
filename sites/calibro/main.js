// CALIBRO — regia della pagina: modelli, cambio a settore che spazza, scroll che apre il fondello, misura del polso, collezione.
import { gsap, ScrollTrigger, smoothScroll, autoReveal, createPointer, customCursor, reducedMotion, isMobile, finePointer, clamp, lerp, span } from './_shared/engine/flat/index.js';
import { MODELS } from './models.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const N = MODELS.length;
const root = document.documentElement;
const easeIO = (t) => t * t * (3 - 2 * t);
const params = new URLSearchParams(location.search);

const S = {
  i: 0, busy: false, ready: false, arcK: 1,
  hero: 0, polso: 0, covered: false, heroVis: true,
  yaw: 0, yawT: 0, yawV: 0, drag: null,
  wrist: 170, dirty: true, lastSec: -1,
};

const watches = [], words = [];

// ———————————————————————————— WebGL disponibile? ————————————————————————————
function hasWebGL() {
  if (params.has('nowebgl')) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const GL = hasWebGL();
if (!GL) { document.body.setAttribute('data-no-webgl', ''); $('#fallback').hidden = false; }

// ———————————————————————————— costruzione del DOM ————————————————————————————
function dialTicks(svg) {
  const g = $('.dialsvg__ticks', svg);
  let html = '';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r0 = big ? 36 : 41, r1 = 46;
    html += `<line class="t${big ? ' b' : ''}" x1="${(Math.sin(a) * r0).toFixed(2)}" y1="${(-Math.cos(a) * r0).toFixed(2)}" x2="${(Math.sin(a) * r1).toFixed(2)}" y2="${(-Math.cos(a) * r1).toFixed(2)}"/>`;
  }
  g.innerHTML = html;
}
$$('.dialsvg').forEach(dialTicks);

const ruler = $('#ruler');
MODELS.forEach((m, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ruler__m'; b.dataset.i = i;
  b.style.left = `${(m.hour / 24) * 100}%`;
  b.setAttribute('aria-label', `${m.name}, ${m.type}, ore ${m.hour}`);
  b.textContent = String(m.hour);
  ruler.appendChild(b);
});

const cards = $('#cards');
MODELS.forEach((m, i) => {
  const li = document.createElement('li');
  li.className = 'card';
  li.innerHTML = `<button type="button" data-i="${i}" style="--cbg:${m.theme.bg};--cink:${m.theme.ink};--cletter:${m.theme.letter}" aria-label="Mostra ${m.name}, ${m.type}">
    <span class="card__h" aria-hidden="true">${String(m.hour).padStart(2, '0')}</span>
    <img src="media/w-${m.id}.webp" alt="Orologio ${m.name}, ${m.type.toLowerCase()}, ${m.data.d} mm" width="800" height="800" loading="lazy" decoding="async">
    <span class="card__b"><span><span class="card__n">${m.name}</span><span class="card__t">${m.type}</span></span><span class="card__d">${m.data.d} mm</span></span>
  </button>`;
  cards.appendChild(li);
});
// frecce del carosello: scorrono di una scheda alla volta (lo swipe resta nativo)
const cardStep = () => (cards.firstElementChild?.getBoundingClientRect().width || 300) + 18;
const updCollNav = () => {
  $('#collPrev').disabled = cards.scrollLeft < 4;
  $('#collNext').disabled = cards.scrollLeft > cards.scrollWidth - cards.clientWidth - 4;
};
$('#collPrev').addEventListener('click', () => cards.scrollBy({ left: -cardStep(), behavior: reducedMotion ? 'auto' : 'smooth' }));
$('#collNext').addEventListener('click', () => cards.scrollBy({ left: cardStep(), behavior: reducedMotion ? 'auto' : 'smooth' }));
cards.addEventListener('scroll', updCollNav, { passive: true });
addEventListener('resize', updCollNav);
updCollNav();

function swatchRow(el, label, items, current, kind) {
  el.innerHTML = `<p class="swatches__l"><b>${label}</b> <span>${items[current].name}</span></p>` + items.map((it, k) =>
    `<button class="sw" type="button" role="radio" aria-checked="${k === current}" aria-label="${label} ${it.name}" data-k="${k}" data-kind="${kind}" style="--c:${it.sw || it.color}"></button>`).join('');
}

function fillText(m) {
  $('#bigN').textContent = m.big.n;
  $('#bigLabel').textContent = m.big.label;
  $('#bigUnit').textContent = m.big.unit;
  $('#bigSub').textContent = m.big.sub;
  $('#typeName').textContent = m.name;
  $('#typeT').textContent = m.type;
  $('#phrase').textContent = m.phrase;
  const prev = MODELS[(S.i - 1 + N) % N], next = MODELS[(S.i + 1) % N];
  $('#sidePrev').textContent = prev.name; $('#sideNext').textContent = next.name;
  $('.side--prev').setAttribute('aria-label', `Modello precedente: ${prev.name}`);
  $('.side--next').setAttribute('aria-label', `Modello successivo: ${next.name}`);
  const d = m.data;
  $('#specTable').innerHTML = [
    ['Calibro', `${d.cal} · ${d.mov.split(' ')[0].toLowerCase()}`], ['Frequenza', d.freq.split(' · ')[1]], ['Riserva di carica', d.reserve],
    ['Impermeabilità', d.wr], ['Diametro', `${d.d} mm`],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('#movCal').textContent = d.cal;
  $('#movType').textContent = d.mov;
  $('#movDl').innerHTML = [['Frequenza', d.freq.split(' · ')[0]], ['Riserva', d.reserve], ['Rubini', d.jewels], ['Spessore', `${d.thick} mm`], ['Impermeabilità', d.wr], ['Vetro', d.glass]]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('#movP').textContent = m.auto
    ? `Il fondello si stacca e il calibro ${d.cal} si apre in strati: la massa oscillante che carica la molla a ogni gesto, i ponti decorati a Côtes de Genève, il bilanciere che batte ${m.hz === 4 ? 'otto' : 'sei'} volte al secondo, la platina perlata.`
    : `Carica manuale: niente massa oscillante, dal fondello si vede tutto. La ruota di carica, i ponti ${m.dial.style === 'skeleton' ? 'traforati e anneriti' : 'decorati a Côtes de Genève'}, il bilanciere che batte ${m.hz === 4 ? 'otto' : 'sei'} volte al secondo, la platina.`;
  const w = watches[S.i];
  swatchRow($('#swDial'), 'Quadrante', m.dials, w ? w.dialIndex : 0, 'dial');
  swatchRow($('#swStrap'), m.strap.type === 'bracelet' ? 'Bracciale' : 'Cinturino', m.strap.colors, w ? w.strapIndex : 0, 'strap');
  $$('.ruler__m').forEach((b, k) => b.setAttribute('aria-current', String(k === S.i)));
  $('.ruler__flag').style.left = `${(m.hour / 24) * 100}%`;
  updateCalc();
}

function applyTheme(m, instant = false) {
  const t = m.theme, vars = { '--bg': t.bg, '--ink': t.ink, '--letter': t.letter, '--line': t.line, '--dark': t.dark, '--shade': t.shade };
  if (instant || reducedMotion) { for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v); }
  else gsap.to(root, { ...vars, duration: 0.5, ease: 'power1.inOut' });
  $('meta[name="theme-color"]').setAttribute('content', t.bg);
}

// ———————————————————————————— misura del polso ————————————————————————————
function updateCalc() {
  const m = MODELS[S.i], C = S.wrist, l2l = m.l2l * 10, dia = parseFloat(m.data.d.replace(',', '.'));
  const ideal = 0.15 * C + 15;
  $('#wristOut').textContent = `${C} mm`;
  $('#calcD').textContent = `${Math.round(ideal - 2)}–${Math.round(ideal + 2)} mm`;
  $('#calcFitL').textContent = `${m.name}, ${m.data.d} mm`;
  $('#calcFit').textContent = dia > ideal + 2.5 ? 'Un po\u2019 grande' : dia < ideal - 2.5 ? 'Un po\u2019 piccolo' : 'Ti sta giusto';
  if (m.strap.type === 'bracelet') {
    const links = Math.max(8, Math.round((C + 8 - l2l - 30) / 6.2));
    $('#calcStrapL').textContent = 'Maglie del bracciale';
    $('#calcStrap').textContent = `${links} maglie`;
    $('#calcNote').textContent = 'Regole indicative: diametro ≈ 0,15 × polso + 15 mm (±2); maglie = (polso + 8 mm di agio − ansa-ansa − 30 mm di chiusura) ÷ 6,2 mm di passo.';
  } else {
    const free = C - l2l;
    $('#calcStrapL').textContent = 'Cinturino, pezzo lungo + corto';
    $('#calcStrap').textContent = `${Math.round(free * 0.6 + 30)} + ${Math.round(free * 0.4 + 15)} mm`;
    $('#calcNote').textContent = 'Regole indicative: diametro ≈ 0,15 × polso + 15 mm (±2); pezzo lungo ≈ 0,6 × (polso − ansa-ansa) + 30 mm di sovrapposizione, pezzo corto ≈ 0,4 × (polso − ansa-ansa) + 15 mm.';
  }
  const inp = $('#wrist');
  inp.style.setProperty('--p', `${((C - inp.min) / (inp.max - inp.min)) * 100}%`);
}

S.i = Math.max(0, MODELS.findIndex((m) => m.id === params.get('m')));
fillText(MODELS[S.i]);
applyTheme(MODELS[S.i], true);

// ———————————————————————————— loader ————————————————————————————
const loader = $('.loader');
const lTicks = $$('.loader__ring .t');
let shown = 0;
function setProgress(p) {
  const n = Math.round(clamp(p) * 60);
  for (let k = shown; k < n; k++) lTicks[k].classList.add('on');
  shown = Math.max(shown, n);
  $('.loader__pct span').textContent = String(Math.round(clamp(p) * 100));
  $('.loader__line i').style.transform = `scaleX(${clamp(p)})`;
}
const steps = { total: 6, done: 0 };
const tick = (msg) => { steps.done++; setProgress(steps.done / steps.total); if (msg) $('.loader__msg').textContent = msg; };

// ———————————————————————————— 3D ————————————————————————————
let W3 = null, st = null, floor = null, arcs = null, G = null;
const lay = { u: 40, cx: 0, cy: 0, cap: 6, zL: -5, mob: innerWidth <= 760 };
const tgt = { x: 0, y: 3.4, z: 0 };

async function init3D() {
  W3 = await import('./watch3d.js');
  tick('Tornitura della cassa');
  G = await fetch('fonts/glifi.json').then((r) => r.json());
  tick('Taglio delle lettere');
  const { THREE } = W3;
  st = W3.createStage($('#gl'), { mobile: isMobile });
  st.renderer.localClippingEnabled = true;
  floor = W3.makeFloor(isMobile);
  floor.blob.scale.set(3.2, 1.5, 1);
  st.scene.add(floor.grp);
  arcs = W3.makeArcs(isMobile ? 5 : 7);
  st.scene.add(arcs.grp);
  S.clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  tick('Lancette e quadrante');
  await nextFrame();
  getWatch(S.i);
  tick('Movimento');
  getWord(S.i);
  setLook(S.i);
  layout();
  updateScene(0);
  st.renderer.compile(st.scene, st.camera);
  st.render();
  tick('Pronto');
}
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

function getWatch(i) {
  if (watches[i]) return watches[i];
  const w = W3.buildWatch(MODELS[i], { mobile: isMobile });
  w.enter = { x: 0, yaw: 0, y: 0 };
  w.root.visible = false;
  st.scene.add(w.root);
  if (w.wrist !== S.wrist / 10) w.setWrist(S.wrist / 10);
  watches[i] = w;
  return w;
}
function getWord(i) {
  if (words[i]) return words[i];
  const { THREE } = W3, m = MODELS[i];
  const mat = new THREE.MeshPhysicalMaterial({ color: m.theme.letter, roughness: 0.7, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.6, clippingPlanes: [S.clip], envMapIntensity: 0.4 });
  const grp = new THREE.Group();
  const letters = [...m.name].map((ch) => {
    const L = W3.letterGeometry(G, ch, 0.22);
    const mesh = new THREE.Mesh(L.geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    grp.add(mesh);
    return { mesh, adv: L.adv, w: L.w, base: { x: 0, z: 0, ry: 0 }, rise: 0 };
  });
  grp.visible = false;
  st.scene.add(grp);
  words[i] = { grp, letters, mat };
  return words[i];
}
/** Posiziona le lettere su un arco leggero dietro l'orologio: le ultime vengono avanti. */
function placeWord(wd) {
  const cap = lay.cap, track = cap * 0.06;
  const total = wd.letters.reduce((s, l) => s + l.adv * cap + track, -track);
  const R = Math.max(total * 0.75, 10);
  let x = -total / 2;
  for (const l of wd.letters) {
    const cx = x + (l.adv * cap) / 2, th = cx / R;
    l.base.x = Math.sin(th) * R; l.base.z = lay.zL + R * (1 - Math.cos(th)); l.base.ry = -th * 0.85;
    l.mesh.scale.setScalar(cap);
    x += l.adv * cap + track;
  }
}
function setLook(i) {
  const m = MODELS[i];
  floor.setColors(m.theme.line, m.theme.shade);
  arcs.setColor(m.theme.line);
}

/** Inquadratura: u = pixel per unità al centro dell'orologio, (cx, cy) dove cade sullo schermo. */
function layout() {
  st.resize();
  const W = st.W, H = st.H;
  lay.mob = W <= 760;
  const tan = Math.tan((24 / 2) * Math.PI / 180);
  if (lay.mob) {
    lay.u = Math.min(W * 0.58 / 4.6, H * 0.36 / 7);
    lay.cx = W / 2; lay.cy = H * 0.29;
  } else {
    lay.u = Math.min(H * 0.5 / 6.9, W * 0.3 / 4.6);
    lay.cx = W / 2; lay.cy = H * 0.53;
  }
  lay.dist = H / (2 * lay.u * tan);
  lay.zL = lay.mob ? -3 : -5.5;
  const uL = H / (2 * (lay.dist - lay.zL) * tan);
  const ratio = (wd) => wd.letters.reduce((s, l) => s + l.adv * 1.06, 0);
  for (const wd of words) {
    if (!wd) continue;
    const r = ratio(wd);
    const capByW = (W * (lay.mob ? 0.94 : 0.64)) / uL / r;
    const capByH = (H * (lay.mob ? 0.3 : 0.6)) / uL;
    wd.cap = Math.min(capByW, capByH);
  }
  lay.cap = words[S.i] ? words[S.i].cap : 6;
  for (const wd of words) if (wd) { const c = lay.cap; lay.cap = wd.cap; placeWord(wd); lay.cap = c; }
  S.dirty = true;
}

// ———————————————————————————— stato della scena in funzione dello scroll ————————————————————————————
const V = {};
function updateScene(t) {
  if (!st) return;
  const { THREE } = W3;
  const w = watches[S.i];
  const hp = S.hero, q = S.polso;
  const a = easeIO(span(hp, 0.0, 0.36));        // si gira sul fondello
  const e = easeIO(span(hp, 0.42, 0.78));       // esploso
  const r = easeIO(span(q, 0.0, 0.55));         // si richiude e torna di tre quarti
  const drop = easeIO(span(hp, 0.1, 0.34)) * (1 - easeIO(span(q, 0.2, 0.6)));
  const sink = easeIO(span(hp, 0.0, 0.26));
  const fl = 1 - span(hp, 0.02, 0.2);
  // rotazione: deriva lenta a riposo + trascinamento + scroll
  const idle = reducedMotion ? 0 : Math.sin(t * 0.35) * 0.22 * (1 - a);
  S.yaw += (S.yawT - S.yaw) * 0.12;
  const yawScroll = lerp(lerp(0, Math.PI + 0.3, a), Math.PI * 2 - 0.55, r);
  for (const [k, ww] of watches.entries()) {
    if (!ww) continue;
    if (!ww.root.visible) continue;
    const isCur = k === S.i;
    ww.spin.rotation.y = -0.42 + idle + (isCur ? S.yaw : 0) + yawScroll * (isCur ? 1 : 0) + ww.enter.yaw;
    ww.root.position.x = ww.enter.x;
    ww.setExplode(isCur ? e * (1 - r) : 0);
    ww.setStrapDrop(isCur ? drop : 0);
  }
  if (!w) return;
  // lettere: salgono dal pavimento (clip a y = 0) e affondano allo scroll
  const wd = words[S.i];
  for (const [k, word] of words.entries()) {
    if (!word || !word.grp.visible) continue;
    for (const l of word.letters) {
      const s = k === S.i ? sink : 0;
      const y = -word.cap * 1.08 * Math.max(l.rise, s);
      l.mesh.position.set(l.base.x, y + (l.dy || 0), l.base.z);
      l.mesh.rotation.set(l.rx || 0, l.base.ry, 0);
    }
  }
  floor.setOpacity(fl);
  arcs.setOpacity(fl * (S.arcK ?? 1));
  if (!reducedMotion) arcs.update(t);
  // bersaglio della camera: dal centro dell'anello al centro della cassa
  w.root.updateMatrixWorld(true);
  const loopC = new THREE.Vector3(0, w.root.position.y, 0);
  arcs.grp.position.copy(loopC);
  const headC = w.head.localToWorld(new THREE.Vector3(0, 0, w.H * 0.5));
  headC.x -= w.root.position.x;
  const k = Math.max(a, drop) * (1 - r * 0.6);
  tgt.x = lerp(loopC.x, headC.x, k); tgt.y = lerp(loopC.y, headC.y, k); tgt.z = lerp(loopC.z, headC.z, k);
  let cx = lay.cx, cy = lay.cy, u = lay.u;
  if (lay.mob) {
    cy = lerp(lerp(lay.cy, st.H * 0.32, a), st.H * 0.27, r) - st.H * 0.06 * e * (1 - r);
    u = lay.u * lerp(lerp(1, 1.35, k), 1.05, r) * (1 - 0.38 * e * (1 - r));
  } else {
    cx = lerp(lerp(lay.cx, st.W * 0.64, easeIO(span(hp, 0.3, 0.6))), st.W * 0.68, r);
    cy = lerp(lay.cy, st.H * 0.5, Math.max(a, r));
    u = lay.u * lerp(lerp(1, 1.3, k), 1.15, r);
  }
  const tan = Math.tan(12 * Math.PI / 180);
  const dist = st.H / (2 * u * tan);
  const px = S.ptr ? S.ptr.sx : 0, py = S.ptr ? S.ptr.sy : 0;
  st.cam({ az: lerp(0, -0.6, e) * (1 - r) + px * 0.06, el: lerp(0.2, 0.3, e) * (1 - r) + 0.16 * r - py * 0.04, dist, target: new THREE.Vector3(tgt.x, tgt.y, tgt.z), cx, cy });
  st.light(new THREE.Vector3(0, 3, lay.zL * 0.4), Math.max(10, (words[S.i] ? words[S.i].cap * 2.2 : 10)));
  V.e = e; V.r = r; V.hp = hp;
}

// ———————————————————————————— cambio modello ————————————————————————————
function go(next, { dir = 0 } = {}) {
  next = ((next % N) + N) % N;
  if (S.busy || next === S.i || !S.ready) return;
  if (S.hero > 0.06) { scrollToHero(() => go(next, { dir })); return; }
  S.busy = true;
  const prev = S.i, d = dir || (next > prev ? 1 : -1);
  const m = MODELS[next];
  S.i = next;
  fillUI(m);
  if (!GL) {
    sweep(m, () => { S.busy = false; });
    swapFallback(m);
    return;
  }
  const w0 = watches[prev], w1 = getWatch(next), wd0 = words[prev], wd1 = getWord(next);
  layout();
  w1.root.visible = true; wd1.grp.visible = true;
  if (w1.wrist !== S.wrist / 10) w1.setWrist(S.wrist / 10);
  const tl = gsap.timeline({ onComplete: () => { w0.root.visible = false; wd0.grp.visible = false; S.busy = false; S.dirty = true; } });
  const dur = reducedMotion ? 0.01 : 1;
  sweep(m);
  // vecchio orologio: esce ruotando; nuovo: entra ruotando dall'altra parte
  // distanza di uscita/entrata calcolata sul viewport: con 16 unità fisse, su schermi larghi l'orologio
  // uscente restava a metà sul bordo fino alla fine della transizione
  const off = (Math.max(lay.cx, innerWidth - lay.cx) + innerWidth * 0.25) / lay.u + 6;
  w1.enter.x = d * off; w1.enter.yaw = -d * 2.6;
  tl.to(w0.enter, { x: -d * off, yaw: d * 2.4, duration: 0.75 * dur, ease: 'power2.in' }, 0);
  tl.call(() => { w0.root.visible = false; S.dirty = true; }, null, 0.76 * dur);
  tl.to(w1.enter, { x: 0, yaw: 0, duration: 1.05 * dur, ease: 'power3.out' }, 0.32 * dur);
  // lettere: le vecchie cadono indietro nel pavimento, le nuove si alzano
  wd0.letters.forEach((l, k) => {
    tl.to(l, { rise: 1, rx: -0.9 - (k % 3) * 0.25, duration: 0.55 * dur, ease: 'power2.in' }, (0.03 * k) * dur);
  });
  const mid = (wd1.letters.length - 1) / 2;
  wd1.letters.forEach((l, k) => { l.rise = 1; l.rx = 0.5; });
  wd1.letters.forEach((l, k) => {
    tl.to(l, { rise: 0, rx: 0, duration: 0.85 * dur, ease: 'power3.out' }, (0.42 + Math.abs(k - mid) * 0.06) * dur);
  });
  tl.call(() => { wd0.letters.forEach((l) => { l.rise = 0; l.rx = 0; }); w0.enter.x = 0; w0.enter.yaw = 0; }, null, 1.6 * dur);
  // pavimento e archi al nuovo colore a metà del giro
  tl.call(() => setLook(next), null, 0.45 * dur);
  tl.fromTo(S, { arcK: 1 }, { arcK: 0, duration: 0.3 * dur, yoyo: true, repeat: 1 }, 0.2 * dur);
}

function fillUI(m) {
  const els = ['.info .big', '.info .type', '.info .phrase', '.spec .table', '.spec .swatches', '.side'];
  if (reducedMotion) { fillText(m); applyTheme(m); return; }
  gsap.to(els, { y: -14, autoAlpha: 0, duration: 0.25, stagger: 0.02, ease: 'power2.in', onComplete: () => {
    fillText(m);
    gsap.fromTo(els, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', delay: 0.25 });
  } });
  gsap.delayedCall(0.4, () => applyTheme(m));
}

/** Il settore che spazza lo schermo come una lancetta, dal centro dell'orologio. */
function sweep(m, done) {
  const sw = $('.bg__sweep'), hand = $('.bg__hand');
  let cx = innerWidth / 2, cy = innerHeight * 0.55;
  if (st && watches[S.i]) { const p = st.project(new W3.THREE.Vector3(tgt.x, tgt.y, tgt.z)); cx = p.x; cy = p.y; }
  sw.style.setProperty('--cx', `${cx}px`); sw.style.setProperty('--cy', `${cy}px`);
  hand.style.setProperty('--hx', `${cx}px`); hand.style.setProperty('--hy', `${cy}px`);
  sw.style.setProperty('--sweep', m.theme.bg); hand.style.setProperty('--hand', m.theme.line);
  const o = { a: 0 };
  sw.style.visibility = 'visible';
  const set = () => { sw.style.setProperty('--a', `${o.a}deg`); hand.style.setProperty('--a', `${o.a}deg`); };
  set();
  gsap.timeline({ onComplete: () => { $('.bg__fill').style.background = m.theme.bg; sw.style.visibility = 'hidden'; o.a = 0; set(); if (done) done(); } })
    .to(hand, { opacity: 0.9, duration: 0.15 }, 0)
    .to(o, { a: 360, duration: reducedMotion ? 0.01 : 1.05, ease: 'power2.inOut', onUpdate: set }, 0)
    .to(hand, { opacity: 0, duration: 0.2 }, reducedMotion ? 0 : 0.9);
}
function swapFallback(m) {
  const img = $('#fallback');
  gsap.to(img, { autoAlpha: 0, x: -60, duration: 0.35, onComplete: () => { img.src = `media/w-${m.id}.webp`; gsap.fromTo(img, { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' }); } });
}

// ———————————————————————————— swatch ————————————————————————————
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('.sw');
  if (!b) return;
  const k = +b.dataset.k, kind = b.dataset.kind, m = MODELS[S.i];
  const row = b.parentElement;
  $$('.sw', row).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  $('.swatches__l span', row).textContent = (kind === 'dial' ? m.dials : m.strap.colors)[k].name;
  const w = watches[S.i];
  if (!w) return;
  if (kind === 'dial') {
    if (k === w.dialIndex) return;
    w.aimDial(k);
    const sw = m.dials[k];
    gsap.fromTo(w.dialU.uSweep, { value: 0 }, { value: 1, duration: reducedMotion ? 0.01 : 0.9, ease: 'power2.inOut', onComplete: () => w.commitDial() });
    if (sw.plate) gsap.to(w.mats.nac.color, { ...hexRGB(sw.plate), duration: 0.8 });
  } else {
    const [c1, t1, c2, t2] = w.strapColorTarget(k);
    gsap.to(c1, { r: t1.r, g: t1.g, b: t1.b, duration: reducedMotion ? 0.01 : 0.7, ease: 'power2.inOut' });
    gsap.to(c2, { r: t2.r, g: t2.g, b: t2.b, duration: reducedMotion ? 0.01 : 0.7, ease: 'power2.inOut', onComplete: () => w.setStrap(k) });
  }
});
function hexRGB(h) { const c = new W3.THREE.Color(h); return { r: c.r, g: c.g, b: c.b }; }

// ———————————————————————————— navigazione tra i modelli ————————————————————————————
document.addEventListener('click', (ev) => {
  const g = ev.target.closest('[data-go]');
  if (g) { go(S.i + +g.dataset.go, { dir: +g.dataset.go }); return; }
  const r = ev.target.closest('.ruler__m');
  if (r) { go(+r.dataset.i); return; }
  const c = ev.target.closest('.card button');
  if (c) { const i = +c.dataset.i; scrollToHero(() => go(i)); }
});
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (S.hero > 0.06 || S.covered) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(S.i + 1, { dir: 1 }); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(S.i - 1, { dir: -1 }); }
});
// trascinamento: gira l'orologio; su touch uno scorrimento veloce di lato cambia modello
const ui = $('.hero__ui');
ui.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, a, input')) return;
  S.drag = { x: e.clientX, y: e.clientY, t: performance.now(), yaw0: S.yawT, type: e.pointerType };
});
addEventListener('pointermove', (e) => {
  if (!S.drag) return;
  const dx = e.clientX - S.drag.x;
  if (S.drag.type === 'mouse' || Math.abs(dx) > Math.abs(e.clientY - S.drag.y)) S.yawT = S.drag.yaw0 + dx * 0.008;
}, { passive: true });
addEventListener('pointerup', (e) => {
  if (!S.drag) return;
  const dx = e.clientX - S.drag.x, dt = performance.now() - S.drag.t;
  if (S.drag.type !== 'mouse' && Math.abs(dx) > 60 && dt < 450 && Math.abs(dx) > Math.abs(e.clientY - S.drag.y) * 1.5) {
    S.yawT = S.drag.yaw0;
    go(S.i + (dx < 0 ? 1 : -1), { dir: dx < 0 ? 1 : -1 });
  } else if (!reducedMotion) gsap.to(S, { yawT: 0, duration: 2.4, delay: 1.2, ease: 'power2.inOut' });
  S.drag = null;
});
addEventListener('pointercancel', () => { S.drag = null; });

// ———————————————————————————— polso ————————————————————————————
let wristRaf = 0;
$('#wrist').addEventListener('input', (e) => {
  S.wrist = +e.target.value;
  updateCalc();
  if (wristRaf) return;
  wristRaf = requestAnimationFrame(() => { wristRaf = 0; const w = watches[S.i]; if (w) { w.setWrist(S.wrist / 10); S.dirty = true; } });
});

// ———————————————————————————— scroll ————————————————————————————
let lenis = null, heroST = null;
function scrollToY(y, cb) {
  if (lenis) lenis.scrollTo(y, { duration: 1.2, onComplete: cb });
  else { scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' }); if (cb) setTimeout(cb, reducedMotion ? 50 : 900); }
}
function scrollToHero(cb) { scrollToY(0, cb); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="#movimento"]');
  if (!a || !heroST) return;
  e.preventDefault(); e.stopPropagation();
  scrollToY(heroST.start + (heroST.end - heroST.start) * 0.76);
}, true);

function setupScroll() {
  lenis = smoothScroll();
  heroST = ScrollTrigger.create({
    trigger: '.hero', start: 'top top', end: () => `+=${innerHeight * 2.3}`, pin: '.hero__pin', pinSpacing: false, scrub: true,
    onUpdate: (s) => { S.hero = s.progress; S.dirty = true; heroUI(); },
  });
  ScrollTrigger.create({ trigger: '.polso', start: 'top 85%', end: 'top 5%', scrub: true, onUpdate: (s) => { S.polso = s.progress; S.dirty = true; heroUI(); } });
  ScrollTrigger.create({ trigger: '.coll', start: 'top top', end: 'bottom top', onToggle: (s) => { S.covered = s.isActive || s.progress > 0.99; document.body.classList.toggle('on-paper', S.covered); S.dirty = true; } });
  ScrollTrigger.create({ trigger: '.coll', start: 'top bottom', end: 'bottom top', onToggle: (s) => { S.collVis = s.isActive; } });
  autoReveal();
  heroUI();
}
function heroUI() {
  const hp = S.hero, q = S.polso;
  const uiK = 1 - span(hp, 0, 0.1);
  ui.style.opacity = uiK; ui.style.visibility = uiK < 0.01 ? 'hidden' : 'visible';
  const dark = span(hp, 0.06, 0.36);
  $('.bg__dark').style.clipPath = `inset(${((1 - dark) * 100).toFixed(2)}% 0 0 0)`;
  const mk = span(hp, 0.46, 0.6) * (1 - span(q, 0, 0.18));
  const mov = $('.mov');
  mov.style.opacity = mk; mov.style.visibility = mk < 0.01 ? 'hidden' : 'visible';
  mov.style.transform = lay.mob ? `translateY(${(1 - mk) * 30}px)` : `translateY(calc(-50% + ${(1 - mk) * 30}px))`;
  S.partsK = span(hp, 0.6, 0.72) * (1 - span(q, 0, 0.12));
  $('.parts').style.opacity = S.partsK;
}

// ———————————————————————————— etichette dell'esploso ————————————————————————————
const PARTS = [
  ['back', 'Fondello in zaffiro'], ['rotor', null], ['bridges', 'Ponti a Côtes de Genève'], ['balance', null], ['plate', null], ['dial', 'Quadrante'],
];
const partEls = PARTS.map(() => { const d = document.createElement('div'); d.className = 'part'; d.innerHTML = '<i></i><span></span>'; $('.parts').appendChild(d); return d; });
function updateParts() {
  const w = watches[S.i];
  if (!w || !S.partsK) { return; }
  const m = MODELS[S.i], an = w.anchors(), { THREE } = W3;
  const names = { rotor: m.auto ? 'Massa oscillante' : 'Ruota di carica', balance: `Bilanciere a ${m.hz} Hz`, plate: m.dial.style === 'skeleton' ? 'Platina traforata' : 'Platina perlata' };
  const c = st.project(new THREE.Vector3(tgt.x, tgt.y, tgt.z));
  PARTS.forEach(([k, label], j) => {
    const el = partEls[j];
    const p = st.project(w.head.localToWorld(an[k].clone()));
    const left = lay.mob ? p.x > c.x : false;
    el.classList.toggle('part--l', left);
    el.querySelector('span').textContent = label || names[k];
    const off = lay.mob ? 0 : 0;
    el.style.transform = `translate(${(left ? p.x - el.offsetWidth : p.x) + off}px, ${p.y - 6}px)`;
    el.style.opacity = 1;
  });
}

// ———————————————————————————— orologio SVG, ora nella barra ————————————————————————————
const secHands = $$('.dialsvg__sec');
function clocks(now) {
  const s = now.getSeconds() + (reducedMotion ? 0 : Math.floor(now.getMilliseconds() / 125) * 0.125);
  const deg = s * 6;
  for (const h of secHands) h.setAttribute('transform', `rotate(${deg.toFixed(2)})`);
  const sec = now.getSeconds();
  if (sec !== S.lastSec) {
    S.lastSec = sec;
    const p = (n) => String(n).padStart(2, '0');
    $('#navTime').textContent = `${p(now.getHours())}:${p(now.getMinutes())}:${p(sec)}`;
    $('#clockDeg').textContent = `${Math.round(sec * 6)}°`;
    $('#clockLab').textContent = `lancetta dei secondi · ${sec} s`;
    if (floor) floor.setHour(now.getHours() % 12);
    return true;
  }
  return false;
}

// ———————————————————————————— ciclo di disegno ————————————————————————————
const T0 = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const d = new Date();
  const secChanged = clocks(d);
  if (!st || !S.ready || document.hidden) return;
  if (S.covered && !S.busy) return;
  const t = (now - T0) / 1000;
  // con movimento ridotto si disegna solo quando cambia qualcosa (e una volta al secondo per le lancette)
  if (reducedMotion && !S.dirty && !secChanged && !S.busy && !S.drag) return;
  S.dirty = false;
  const w = watches[S.i];
  for (const ww of watches) if (ww && ww.root.visible) { ww.setTime(d); ww.update(reducedMotion ? 0 : t); }
  updateScene(t);
  st.render();
  updateParts();
  void w;
}

// ———————————————————————————— avvio ————————————————————————————
addEventListener('resize', () => { if (st) { layout(); updateScene((performance.now() - T0) / 1000); } heroUI(); });

async function start() {
  steps.total = GL ? 6 : 2;
  await document.fonts.ready;
  await Promise.all([document.fonts.load("800 40px 'Big Shoulders Display'"), document.fonts.load("700 20px 'Schibsted Grotesk'")]).catch(() => {});
  tick('Caratteri');
  if (GL) {
    try { await init3D(); } catch (err) { console.warn('3D non disponibile', err); document.body.setAttribute('data-no-webgl', ''); $('#fallback').hidden = false; }
  } else tick('Pronto');
  setupScroll();
  setupEsploso();
  S.ptr = createPointer({ smooth: 0.06 });
  if (finePointer) customCursor();
  requestAnimationFrame(loop);
  await outro();
  S.ready = true;
  // ricalcola le posizioni ora che loader, font e pin sono a posto (con movimento ridotto l'uscita del loader è istantanea)
  requestAnimationFrame(() => ScrollTrigger.refresh());
  setTimeout(() => ScrollTrigger.refresh(), 400);
  if (st) idleBuild();
}

/** Meccanismo: il video Cycles (all-intra, ogni fotogramma è una chiave) avanza e torna indietro con lo scroll. */
function setupEsploso() {
  const sec = $('.esploso');
  if (!sec) return;
  const v = $('#espV'), bar = $('#espBar'), caps = [...sec.querySelectorAll('.esploso__cap')];
  const src = isMobile ? 'media/laudi-meccanismo-m.mp4' : 'media/laudi-meccanismo.mp4';
  if (reducedMotion) {
    // movimento ridotto: niente scrub, il video si guarda con i comandi
    v.src = src; v.preload = 'metadata'; v.controls = true; v.removeAttribute('aria-hidden');
    return;
  }
  // tutti i byte in memoria prima dello scrub: le ricerche avanti e indietro non aspettano la rete
  let asked = false, dur = 30, target = 0, cur = 0, raf = 0;
  const load = () => {
    if (asked) return;
    asked = true;
    v.addEventListener('loadedmetadata', () => { dur = v.duration || 30; kick(); }, { once: true });
    fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => { v.src = URL.createObjectURL(b); }).catch(() => { v.preload = 'auto'; v.src = src; });
  };
  new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '200% 0px' }).observe(sec);
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
  function step() {
    raf = 0;
    cur += (target - cur) * 0.2;
    if (Math.abs(target - cur) < 0.0004) cur = target;
    let off = 0;
    if (v.readyState >= 1) {
      const t = cur * (dur - 0.04);
      off = Math.abs(v.currentTime - t);
      if (off > 0.012 && !v.seeking) v.currentTime = t;
    }
    if (cur !== target || off > 0.012) kick();
  }
  const show = (p) => {
    const on = [p < 0.16, p > 0.32 && p < 0.47, p > 0.52 && p < 0.78];
    caps.forEach((c, k) => c.classList.toggle('is-on', on[k]));
  };
  show(0);
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => { target = st.progress; bar.style.transform = `scaleX(${st.progress.toFixed(4)})`; show(st.progress); kick(); },
  });
}

/** Il caricamento diventa la pagina: l'anello va all'orologio a destra (o al logo su mobile), la percentuale al numero grande. */
async function outro() {
  const m = MODELS[S.i], w = watches[S.i], wd = words[S.i];
  const ring = $('.loader__ring'), pct = $('.loader__pct'), line = $('.loader__line');
  const target = lay.mob || !$('.clock__dial').offsetParent ? $('.nav__logo svg') : $('.clock__dial');
  const big = $('#bigN'), rk = $('.ruler__track');
  const fly = (el, to, extra = {}) => {
    const a = el.getBoundingClientRect(), b = to.getBoundingClientRect();
    return { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), scale: b.width / a.width, ...extra };
  };
  gsap.set([target, big, '.ruler', '.info .type', '.info .phrase', '.info .cta', '.spec .table', '.spec .swatches', '.side', '.hint', '.nav__links', '.nav__time'], { autoAlpha: 0 });
  if (w) { w.root.visible = true; wd.grp.visible = true; wd.letters.forEach((l) => { l.rise = 1; l.rx = 0.4; }); w.enter.y = 0; w.enter.yaw = -2.2; w.enter.x = 0; }
  const D = reducedMotion ? 0.01 : 1;
  const tl = gsap.timeline();
  tl.to(['.loader__msg', '.loader__brand'], { autoAlpha: 0, duration: 0.3 * D }, 0);
  tl.to(ring, { ...fly(ring, target), duration: 0.9 * D, ease: 'power3.inOut' }, 0.1 * D);
  // la percentuale scende fino al numero del modello mentre vola al suo posto
  const n0 = { v: 100 }, nTo = parseFloat(m.big.n.replace(',', '.'));
  tl.to(pct, { ...fly(pct, big, { scale: big.getBoundingClientRect().height / pct.getBoundingClientRect().height }), duration: 0.9 * D, ease: 'power3.inOut' }, 0.1 * D);
  tl.to(n0, { v: nTo, duration: 0.9 * D, ease: 'power2.out', onUpdate: () => { $('.loader__pct span').textContent = Number.isInteger(nTo) ? Math.round(n0.v) : n0.v.toFixed(1).replace('.', ','); } }, 0.1 * D);
  tl.to($('.loader__pct small'), { autoAlpha: 0, duration: 0.2 }, 0.1 * D);
  const lr = line.getBoundingClientRect(), rr = rk.getBoundingClientRect();
  tl.to(line, { x: rr.left + rr.width / 2 - (lr.left + lr.width / 2), y: rr.bottom - 8 - lr.top, scaleX: rr.width / lr.width, duration: 0.9 * D, ease: 'power3.inOut' }, 0.1 * D);
  tl.to(loader, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.5 * D }, 0.35 * D);
  // il 3D entra: l'orologio gira su se stesso fino a fermarsi, le lettere salgono dal pavimento
  if (w) {
    tl.to(w.enter, { yaw: 0, duration: 1.4 * D, ease: 'power3.out' }, 0.3 * D);
    const mid = (wd.letters.length - 1) / 2;
    wd.letters.forEach((l, k) => tl.to(l, { rise: 0, rx: 0, duration: 0.9 * D, ease: 'power3.out' }, (0.45 + Math.abs(k - mid) * 0.07) * D));
  }
  tl.set([target, big], { autoAlpha: 1 }, 1.0 * D);
  tl.set('.ruler', { autoAlpha: 1 }, 1.0 * D);
  tl.to([ring, pct, line], { autoAlpha: 0, duration: 0.15 }, 1.0 * D);
  tl.fromTo(['.info .type', '.info .phrase', '.info .cta', '.spec .table', '.spec .swatches', '.side', '.hint', '.nav__links', '.nav__time'], { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7 * D, stagger: 0.05 * D, ease: 'power3.out' }, 0.95 * D);
  tl.set(loader, { display: 'none' });
  // senza movimento ridotto il loader non deve restare sopra per più di due secondi
  await tl.then();
  loader.remove();
  ScrollTrigger.refresh();
}

/** Gli altri modelli si costruiscono nei momenti liberi, uno alla volta. */
function idleBuild() {
  const order = [1, -1, 2, 3, -2].map((k) => (S.i + k + N) % N);
  const step = () => {
    const i = order.find((k) => !watches[k]);
    if (i === undefined) { layout(); return; }
    const run = () => { getWatch(i); getWord(i); layout(); setTimeout(step, 120); };
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1500 }); else setTimeout(run, 200);
  };
  setTimeout(step, 600);
}

start();
