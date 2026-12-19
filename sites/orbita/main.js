// ORBITA — il nastro è un anello vero.
// Dieci pannelli (i cinque oggetti, due volte) stanno su un cilindro in una scena Three.js con camera prospettica.
// Ogni pannello è fatto di tre strati a profondità diverse: fondo a tinta piena, ombra piena, oggetto ritagliato;
// l'oggetto esce dal fondo quando il pannello è al centro. La camera racconta la pagina:
//   apertura  fuori dall'anello, che è ancora una linea sottile percorsa da un punto (il contatore di caricamento)
//   hero      dentro l'anello: i pannelli ai bordi vengono verso chi guarda (clessidra)
//   nastro    si ferma su ogni oggetto e si avvicina; tra una fermata e l'altra i pannelli si piegano per inerzia
//   anello    esce e guarda l'anello da fuori, in prospettiva: si fa girare e si lancia, poi si apre a corolla
//   finale    l'anello torna linea e i cinque oggetti le girano attorno, davanti e dietro al titolo (in DOM)
// La stessa camera serve in JS per sapere dove sta ogni pannello sullo schermo (colore delle lettere, etichette,
// tocco, apertura della scheda, orbita finale).
import * as THREE from 'three';
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, autoReveal, progress, preload, customCursor,
  clamp, lerp, span, ease, reducedMotion, finePointer,
} from './_shared/engine/flat/index.js';
import { createViewer, hasModel, modelAction } from './objects3d.js';

const OBJECTS = [
  { id: 'perno', n: '01', name: 'Perno', type: 'Sedia', art: 'la sedia', bg: '#ecaf25', shade: '#c08a14', ink: '#111112', foot: 0.853, orb: 0.95,
    short: 'Acciaio e betulla', mat: 'Tubo d\'acciaio verniciato, multistrato di betulla tinto nero', size: '46 × 50 × 79 cm', price: '420 €',
    text: 'Quattro gambe in tubo da 16 mm e due gusci curvati a vapore. Si impila fino a sei e non ha viti a vista: i gusci sono fissati con rivetti a filo.',
    alt: 'Sedia nera in tubo d\'acciaio e multistrato su fondo giallo ocra', detail: 'media/perno-dettaglio.webp', detailAlt: 'Dettaglio del giunto tra gamba e seduta' },
  { id: 'faro', n: '02', name: 'Faro', type: 'Lampada', art: 'la lampada', bg: '#030303', shade: '#2a2618', ink: '#f3ecd9', foot: 0.888, orb: 0.92,
    short: 'Acciaio smaltato', mat: 'Acciaio smaltato a forno, color panna', size: 'ø 24 × 36 cm', price: '260 €',
    text: 'Una cupola smaltata su uno stelo dritto. La luce scende sul piano e non arriva mai agli occhi. Si accende toccando la base.',
    alt: 'Lampada da tavolo a cupola color panna, accesa, su fondo nero', zoom: '210% 50% 14%', detailAlt: 'Dettaglio della cupola accesa' },
  { id: 'gemello', n: '03', name: 'Gemello', type: 'Vaso', art: 'il vaso', bg: '#ef320e', shade: '#bd2306', ink: '#fff1e2', foot: 0.891, orb: 0.9,
    short: 'Gres bianco', mat: 'Gres bianco, smalto opaco', size: 'ø 19 × 41 cm', price: '180 €',
    text: 'Due bulbi tirati al tornio uno sopra l\'altro, in un pezzo solo. Il collo stretto regge anche un ramo soltanto. Ogni vaso viene un po\' diverso, ed è voluto.',
    alt: 'Vaso bianco a due bulbi su fondo rosso vermiglio', detail: 'media/gemello-dettaglio.webp', detailAlt: 'Dettaglio del collo del vaso con i segni del tornio' },
  { id: 'riga', n: '04', name: 'Riga', type: 'Coperta', art: 'la coperta', bg: '#0041b9', shade: '#002f8c', ink: '#f6c436', foot: 0.893, orb: 0.8,
    short: 'Lana non tinta', mat: 'Lana non tinta, banda color ruggine', size: '140 × 200 cm', price: '210 €',
    text: 'Lana pesante tessuta a spina e lasciata del suo colore. La banda ruggine è l\'unica tintura. Frange ritorte a mano sui due lati corti.',
    alt: 'Coperta di lana avorio con banda ruggine, su fondo blu cobalto', detail: 'media/riga-dettaglio.webp', detailAlt: 'Dettaglio della trama a spina e delle frange' },
  { id: 'conca', n: '05', name: 'Conca', type: 'Ciotola', art: 'la ciotola', bg: '#184020', shade: '#0f2c15', ink: '#f1e3c6', foot: 0.674, orb: 1.05,
    short: 'Frassino tornito', mat: 'Frassino tornito, finitura a olio', size: 'ø 32 × 11 cm', price: '95 €',
    text: 'Tornita da un blocco unico di frassino, con il bordo lasciato spesso perché si prenda bene con due mani. Finita a olio, si pulisce con un panno.',
    alt: 'Ciotola larga in frassino chiaro su fondo verde bosco', zoom: '230% 30% 46%', detailAlt: 'Dettaglio del bordo della ciotola' },
];
OBJECTS.forEach((o) => { o.img = `media/${o.id}-cut.webp`; o.model = hasModel(o.id); });
const N = OBJECTS.length;
const PANELS = N * 2;                  // ogni oggetto compare due volte: dieci pannelli
const PW = 1, PH = 1.5, PITCH = 1.07;  // unità di mondo: pannello 2:3, passo con lo spazio tra i pannelli
const TAU = Math.PI * 2, STEP = TAU / PANELS, R = PITCH * PANELS / TAU;
const LINE = 0.012;                    // altezza del nastro quando è una linea
const CUT = 1.15;                      // quanto l'oggetto ritagliato è più grande del suo fondo nelle schede
const INK = '#111112';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wrap = (v, period) => ((((v + period / 2) % period) + period) % period) - period / 2;
const noWebglForced = new URLSearchParams(location.search).has('nowebgl');
const root = document.documentElement;

/* ---------- misure (ricalcolate al resize) ---------- */
const G = {};
function measure() {
  const W = window.innerWidth, H = window.innerHeight;
  const mobile = W <= 760;
  const h = Math.round(Math.min(H * (mobile ? 0.5 : 0.52), W * (mobile ? 1.12 : 0.62)));
  const w = Math.round(h * 2 / 3);
  const cy = Math.round(H * (mobile ? 0.47 : 0.51));
  const b = R * (mobile ? 0.62 : 0.8);                       // la camera sta dietro il centro dell'anello
  Object.assign(G, {
    W, H, mobile, w, h, cy, b, pitchPx: w * PITCH,
    fov: 2 * Math.atan((PH / 2) * (H / h) / (R + b)),        // il pannello centrale è alto h pixel
    ringRo: mobile ? W * 0.44 : Math.min(H * 0.4, W * 0.27),
    ringCx: mobile ? W / 2 : W * 0.71,
    loadDiam: mobile ? W * 0.8 : Math.min(W * 0.5, H * 0.9),
    fineDiam: mobile ? W * 0.94 : Math.min(W * 0.74, H * 1.25),
    fineElev: mobile ? 0.5 : 0.3,
    fineCy: H * (mobile ? 0.45 : 0.47),
    orbK: mobile ? 1.0 : 0.52,
  });
  G.ringCy = mobile ? H - G.ringRo * 0.78 - 20 : H * 0.54;
  G.bloomCy = mobile ? H * 0.66 : H * 0.52;
  const st = root.style;
  st.setProperty('--band-top', `${cy - h / 2}px`);
  st.setProperty('--band-h', `${h}px`);
  st.setProperty('--title-size', `${Math.round(Math.min(h * 0.17, W * (mobile ? 0.088 : 0.062)))}px`);
}
measure();

/* ---------- stato ---------- */
const S = { free: 0, vel: 0, v: 0, pos: 0, lastPos: 0, dragging: false, tween: null, iScroll: 0, hold: 0, ringRot: 0, hoverRot: 0, hoverRotTarget: 0,
  current: -1, hoverK: -1, hiddenK: -1, hiddenOrb: -1, ringPick: -1, flight: 0, time: 0 };
const I = { loading: true, done: false, shown: 0, cam: 0, hs: 0, cut: 0, dot: 1, squeeze: 0 };
const Z = { inside: 1, drum: 0, bloom: 0, line: 0, orbit: 0, copy: 1, q: 0, name: 'hero', diam: 1 };
const panels = Array.from({ length: PANELS }, (_, k) => ({ k, o: OBJECTS[k % N], th: 0, dist: 1, side: 1, pop: 0, hov: 0, alpha: 1, on: false, l: 0, r: 0, tl: 0, bl: 0, tr: 0, br: 0 }));
const F = { top: 0, bottom: 0 };     // dove sta sullo schermo la scena finale
const M = { nastroTop: 0, nastroEnd: 0, anelloTop: 0, anelloEnd: 0, schedaTop: 0, schedaH: 1, fineTop: 0, photoTop: 0, photoLeft: 0, photoW: 1, photoH: 1 };

/* ---------- DOM generato dai dati ---------- */
const tagsRoot = $('.tags');
const tags = panels.map((p) => { const s = document.createElement('span'); s.textContent = `N. ${p.o.n} · ${p.o.type}`; tagsRoot.appendChild(s); return s; });

function splitChars(el, text) {
  el.textContent = '';
  el.setAttribute('aria-label', text);
  const out = [];
  text.split(' ').forEach((word, i, arr) => {
    const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    for (const ch of word) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); out.push(c); }
    el.appendChild(w);
    if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return out;
}

function sheetMarkup(o) {
  const act = modelAction(o.id);
  return `
    <p class="label sheet__eyebrow"><span>N. ${o.n} / 05</span><span>${o.type}</span></p>
    <h2 class="sheet__name">${o.name}</h2>
    <div class="sheet__photo" style="--bg:${o.bg}">
      <div class="ph-bg"></div>
      <img class="ph-shadow" src="${o.img}" alt="" width="688" height="1024" aria-hidden="true" draggable="false">
      <img class="ph-cut" src="${o.img}" alt="${o.alt}" width="688" height="1024" draggable="false">
    </div>
    <div class="sheet__detail" role="img" aria-label="${o.detailAlt}"></div>
    <div class="sheet__body">
      <p class="sheet__desc">${o.text}</p>
      <dl class="specs">
        <div><dt>Materiale</dt><dd>${o.mat}</dd></div>
        <div><dt>Misure</dt><dd>${o.size}</dd></div>
        <div><dt>Prezzo</dt><dd>${o.price}</dd></div>
      </dl>
      <div class="sheet__tools">
        <span class="label"><span class="hint-arrow" aria-hidden="true">↔</span> ${o.model ? 'Trascina l\'oggetto: gira davvero' : 'Trascina l\'oggetto per inclinarlo'}</span>
        ${act ? `<button class="chip" type="button" data-act aria-pressed="false">${act[0]}</button><button class="chip" type="button" data-zoom aria-pressed="false">Avvicina</button>` : ''}
      </div>
    </div>`;
}

let viewer = null;                 // oggetti 3D veri (creato al primo uso)
function fillSheet(sheet, i) {
  const o = OBJECTS[i];
  if (viewer && viewer.canvas.parentNode && sheet.contains(viewer.canvas)) { viewer.hide(); viewer.host = null; }
  sheet.classList.remove('has-3d');
  sheet.innerHTML = sheetMarkup(o);
  sheet.dataset.index = i;
  const det = $('.sheet__detail', sheet);
  if (o.detail) { det.style.backgroundImage = `url(${o.detail})`; det.style.backgroundSize = 'cover'; det.style.backgroundPosition = 'center'; det.style.backgroundColor = o.bg; }
  else { const [size, ...pos] = o.zoom.split(' '); det.style.backgroundImage = `url(${o.img})`; det.style.backgroundSize = size; det.style.backgroundPosition = pos.join(' ') || '50%'; det.style.backgroundColor = o.bg; }
  sheet._o = o;
  sheet._chars = splitChars($('.sheet__name', sheet), o.name);
  sheet._photo = $('.sheet__photo', sheet);
  sheet._cut = $('.ph-cut', sheet);
  sheet._shadow = $('.ph-shadow', sheet);
  sheet._detail = det;
  sheet._ink = o.ink;
  sheet._tilt = 0; sheet._tiltT = 0;
  const act = $('[data-act]', sheet), zoom = $('[data-zoom]', sheet);
  if (act) act.addEventListener('click', () => {
    if (!viewer || viewer.host !== sheet) return;
    const on = viewer.toggle();
    act.setAttribute('aria-pressed', String(on)); act.textContent = modelAction(o.id)[on ? 1 : 0];
  });
  const setZoom = (on) => {
    if (!viewer || viewer.host !== sheet) return;
    viewer.setZoom(on); zoom.setAttribute('aria-pressed', String(on)); zoom.textContent = on ? 'Allontana' : 'Avvicina';
  };
  if (zoom) {
    zoom.addEventListener('click', () => setZoom(zoom.getAttribute('aria-pressed') !== 'true'));
    det.addEventListener('click', () => setZoom(zoom.getAttribute('aria-pressed') !== 'true'));
    det.classList.add('is-hot');
  }
  // senza modello 3D: l'oggetto ritagliato si inclina trascinandolo e torna dritto da solo
  sheet._photo.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || sheet.classList.contains('has-3d')) return;
    const x0 = e.clientX, id = e.pointerId;
    const move = (ev) => { if (ev.pointerId === id) sheet._tiltT = clamp((ev.clientX - x0) * 0.22, -34, 34); };
    const up = (ev) => { if (ev.pointerId !== id) return; sheet._tiltT = 0; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
}

const inlineSheet = $('.sheet--inline');
const overlay = $('.overlay');
const overlaySheet = $('.sheet--overlay');
const chipsRoot = $('.chips');
const orbitRoot = $('.fine__orbit');
const orbs = [];
OBJECTS.forEach((o, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.textContent = `${o.n} ${o.name}`; b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => setInline(i, true));
  chipsRoot.appendChild(b);

  const li = document.createElement('li');
  li.innerHTML = `<button type="button" data-hover><span class="n">${o.n}</span><span class="t">${o.name}<small>${o.type}</small></span><span class="p">${o.price}</span></button>`;
  const btn = li.firstChild;
  btn.addEventListener('pointerenter', () => ringFocus(i));
  btn.addEventListener('focus', () => ringFocus(i));
  btn.addEventListener('click', () => { ringFocus(i); openSheet(i, null, null); });
  $('.anello__list').appendChild(li);

  const fl = document.createElement('li');
  fl.innerHTML = `<button type="button" style="--bg:${o.bg}"><span class="flat-tile"><img src="${o.img}" alt="${o.alt}" width="688" height="1024"></span><span class="label">N. ${o.n} · ${o.name}</span></button>`;
  fl.firstChild.addEventListener('click', (e) => openSheet(i, null, e.currentTarget.firstChild.getBoundingClientRect()));
  $('.flat-row').appendChild(fl);

  // finale: l'oggetto ritagliato in orbita attorno al titolo
  const orb = document.createElement('button');
  orb.type = 'button'; orb.className = 'orb'; orb.setAttribute('aria-label', `Apri la scheda di ${o.name}, ${o.art}`);
  orb.innerHTML = `<img src="${o.img}" alt="" width="688" height="1024" draggable="false">`;
  orb.addEventListener('click', (e) => { if (e.detail === 0) openSheet(i, null, orb.getBoundingClientRect(), i); });   // tastiera; il tocco passa dal trascinamento
  orbitRoot.appendChild(orb); orbs.push(orb);
});

let inlineIndex = -1, inlineLocked = false;
function setInline(i, fromUser) {
  if (i === inlineIndex) return;
  if (fromUser) inlineLocked = true;
  inlineIndex = i;
  fillSheet(inlineSheet, i);
  $$('.chip', chipsRoot).forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
  if (fromUser && !reducedMotion) {
    // la cornice gira su se stessa e torna con l'oggetto nuovo
    gsap.fromTo(inlineSheet._photo, { rotationY: -90, transformPerspective: 1400 }, { rotationY: 0, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    gsap.from(inlineSheet._detail, { autoAlpha: 0, duration: 0.6, ease: 'power2.out' });
    gsap.from($$('.sheet__body > *', inlineSheet), { y: 28, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05 });
    gsap.from(inlineSheet._chars, { yPercent: 105, duration: 0.8, ease: 'power4.out', stagger: 0.03 });
  }
}
setInline(0, false);

const heroTitle = $('.hero__title');
const heroChars = splitChars(heroTitle, heroTitle.textContent.trim());
const nameEl = $('.nastro__name');
let nameChars = [];
const capN = $('.cap-n'), capMat = $('.cap-mat'), capPrice = $('.cap-price');
const ticks = $$('.nastro__ticks li');

function setCurrent(i) {
  if (i === S.current) return;
  S.current = i;
  const o = OBJECTS[i];
  nameChars = splitChars(nameEl, `${o.name}, ${o.art}`);
  if (!reducedMotion && I.done) gsap.from(nameChars, { yPercent: 105, duration: 0.6, ease: 'power4.out', stagger: 0.015 });
  capN.textContent = `${o.n} / 05`; capMat.textContent = o.short; capPrice.textContent = o.price;
  ticks.forEach((t, k) => t.classList.toggle('is-on', k === i));
  if (!inlineLocked) setInline(i, false);
}

/* ---------- camera: pose ---------- */
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 100);
const V3 = new THREE.Vector3();
/** Dentro l'anello, rivolti alla parete di fondo. dolly > 0 = più vicino al pannello centrale. */
function poseIn(dolly) {
  return { px: 0, py: 0, pz: G.b - dolly, tx: 0, ty: 0, tz: -R, hs: 1, flare: 0, cut: 1, ox: 0, oy: G.cy - G.H / 2 };
}
/** Fuori dall'anello: elev = altezza dello sguardo (rad), diam = diametro dell'anello sullo schermo, (cx, cy) = dove sta il centro. */
function poseOut(elev, diam, cx, cy) {
  const D = R * G.H / (Math.tan(G.fov / 2) * diam);
  return { px: 0, py: D * Math.sin(elev), pz: D * Math.cos(elev), tx: 0, ty: 0, tz: 0, hs: 1, flare: 0, cut: 1, ox: cx - G.W / 2, oy: cy - G.H / 2 };
}
const mixPose = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; };

function zonePose(y) {
  const H = G.H, W = G.W;
  let p;
  if (!renderer) {
    // senza WebGL la camera serve solo all'orbita finale, che è in DOM
    p = poseOut(G.fineElev, G.fineDiam, W / 2, F.top + G.fineCy); p.hs = LINE; p.cut = 0;
    Object.assign(Z, { inside: 0, drum: 0, bloom: 0, line: 1, orbit: 1, copy: 1, q: 1, name: 'fine', diam: G.fineDiam });
    return p;
  }
  if (y < M.anelloTop - H) {
    p = poseIn(S.hold * (G.mobile ? 0.22 : 0.36));
    p.oy -= Math.max(0, y - M.nastroEnd);        // dopo la sezione pinnata il nastro sale con la pagina
    Object.assign(Z, { inside: 1, drum: 0, bloom: 0, line: 0, orbit: 0, copy: 1, q: 0, name: y < H * 0.3 ? 'hero' : 'nastro', diam: G.pitchPx * PANELS / Math.PI });
    return p;
  }
  const q = clamp((y - M.anelloTop) / Math.max(1, M.anelloEnd - M.anelloTop));
  const enter = Math.max(0, M.anelloTop - y);
  const b = ease(span(q, 0.36, 0.52)), l = ease(span(q, 0.6, 0.8));
  const elev = lerp(lerp(lerp(0.34, 0.6, span(q, 0, 0.36)), 1.36, b), G.fineElev, l);
  const diam = lerp(lerp(G.ringRo * 1.5, G.ringRo * 1.02, b), G.fineDiam, l);
  p = poseOut(elev, diam, lerp(G.ringCx, W / 2, l), lerp(lerp(G.ringCy, G.bloomCy, b) + enter, F.top + G.fineCy, l));
  p.flare = 1.4 * b * (1 - l); p.hs = lerp(1, LINE, l); p.cut = 1 - span(l, 0.05, 0.6);
  Object.assign(Z, { inside: 0, drum: 1 - span(q, 0.32, 0.4), bloom: b * (1 - l), line: l, orbit: span(l, 0.5, 1), copy: 1 - span(q, 0.44, 0.52), q, name: l > 0.5 ? 'fine' : 'anello', diam });
  return p;
}

/* ---------- WebGL ---------- */
const canvas = $('#gl');
let renderer = null, scene, dot, rollScene, rollCam, roll;
const VERT = /* glsl */`
  uniform float uTheta, uHs, uFlare, uOff, uScale, uVel, uLag, uLean, uTime;
  varying vec2 vUv; varying float vArc;
  const float R = ${R.toFixed(5)}, PW = ${PW.toFixed(2)}, PH = ${PH.toFixed(2)};
  void main() {
    vUv = uv;
    float x = position.x * uScale, y = position.y * uScale, yy = position.y * 2.0;
    // inerzia: il pannello si stira nel verso del moto, sopra e sotto restano indietro; l'oggetto si inclina
    float a = uTheta + x * PW / R * (1.0 + min(abs(uVel), 8.0) * 0.011) + uVel * (uLag * yy * yy + uLean * (y + 0.5));
    float h = (y + 0.5) * PH * uHs;
    float r = R + h * sin(uFlare) + 0.012 * min(abs(uVel), 8.0) * sin(a * 5.0 + uTime * 4.0) * uHs;
    float Y = -0.5 * PH * uHs + h * cos(uFlare);
    vec3 nrm = vec3(-sin(a) * cos(uFlare), sin(uFlare), cos(a) * cos(uFlare));
    vec3 p = vec3(sin(a) * r, Y, -cos(a) * r) + nrm * uOff;
    vArc = a;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;
const FRAG_PLATE = /* glsl */`
  precision highp float;
  uniform sampler2D uMap;
  uniform vec3 uColor, uShade, uGrey;
  uniform vec2 uShOff;
  uniform float uHs, uAlpha, uShadow, uCutScale, uReveal, uEmpty;
  varying vec2 vUv; varying float vArc;
  const float PW = ${PW.toFixed(2)}, PH = ${PH.toFixed(2)};
  void main() {
    vec2 size = vec2(PW, PH * uHs);
    float rad = min(0.065 * PW, size.y * 0.5);
    vec2 q = abs(vUv - 0.5) * size - (size * 0.5 - rad);
    float d = length(max(q, 0.0)) - rad;
    float aa = max(fwidth(d), 0.00001);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    // ombra piena dell'oggetto sul suo fondo: più l'oggetto esce, più l'ombra si sposta
    vec2 st = (vUv - 0.5) / uCutScale + 0.5 + uShOff;
    float sh = texture2D(uMap, st).a * step(0.0, st.x) * step(st.x, 1.0) * step(0.0, st.y) * step(st.y, 1.0);
    vec3 col = mix(uColor, uShade, smoothstep(0.35, 0.65, sh) * uShadow);
    // apertura: la scia colora la linea fin dove è arrivato il punto; finale: i posti vuoti restano grigi
    float f = fract((vArc - 3.14159265) / 6.2831853);
    col = mix(uGrey, col, step(f, uReveal));
    col = mix(col, uGrey, uEmpty);
    gl_FragColor = vec4(col, mask * uAlpha);
  }`;
const FRAG_CUT = /* glsl */`
  precision highp float;
  uniform sampler2D uMap; uniform float uAlpha;
  varying vec2 vUv;
  void main() { vec4 c = texture2D(uMap, vUv); gl_FragColor = c * uAlpha; }`;
const ROLL_VERT = /* glsl */`
  uniform float uCx, uCy, uHalf, uRad, uHt, uSpan;
  varying float vT; varying float vEdge;
  void main() {
    float d = position.x * uSpan, ad = abs(d), sg = d < 0.0 ? -1.0 : 1.0;
    float t = min(max(0.0, (ad - uHalf) / uRad), 9.4);
    float r = uRad * (1.0 - 0.045 * t);
    float x = ad <= uHalf ? d : sg * (uHalf + r * sin(t));
    float z = ad <= uHalf ? 0.0 : (uRad - r * cos(t));
    vT = t; vEdge = uHalf - ad;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(uCx + x, uCy + position.y * uHt, z, 1.0);
  }`;
const ROLL_FRAG = /* glsl */`
  precision highp float;
  uniform float uRad;
  varying float vT; varying float vEdge;
  void main() {
    vec3 paper = vec3(0.9373, 0.9373, 0.9451), back = vec3(0.985, 0.985, 0.99);
    vec3 col = paper;
    if (vT > 0.0) {
      // il rotolo mostra il retro del foglio: tre toni pieni, e un filo scuro dove la carta gira su se stessa
      float v = -cos(vT) + 0.35 * sin(vT);
      col = v > 0.72 ? back : (v > 0.1 ? vec3(0.84, 0.84, 0.86) : vec3(0.7, 0.7, 0.73));
      if (abs(vT - 6.2831853) < 0.07 || abs(vT - 9.3) < 0.1) col = vec3(0.07);
    } else if (vEdge < uRad * 1.1) col = paper * 0.88;       // ombra piena del rotolo sul foglio
    gl_FragColor = vec4(col, 1.0);
  }`;

const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
function initGL() {
  if (noWebglForced) return false;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) { renderer = null; return false; }
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  scene = new THREE.Scene();
  const geo = new THREE.PlaneGeometry(1, 1, 28, 10);
  const raw = (hex) => { const c = new THREE.Color(); c.setStyle(hex, THREE.LinearSRGBColorSpace); return c; };   // colori piatti: nessuna conversione
  for (const p of panels) {
    const common = () => ({ uTheta: { value: 0 }, uHs: { value: 1 }, uFlare: { value: 0 }, uOff: { value: 0 }, uScale: { value: 1 }, uVel: { value: 0 }, uLag: { value: 0 }, uLean: { value: 0 }, uTime: { value: 0 }, uMap: { value: blank }, uAlpha: { value: 1 } });
    p.plate = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG_PLATE, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { ...common(), uColor: { value: raw(p.o.bg) }, uShade: { value: raw(p.o.shade) }, uGrey: { value: raw('#c9c9cf') }, uShOff: { value: new THREE.Vector2() }, uShadow: { value: 0 }, uCutScale: { value: 1 }, uReveal: { value: 0 }, uEmpty: { value: 0 } },
    }));
    p.cut = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG_CUT, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, premultipliedAlpha: true,
      uniforms: common(),
    }));
    p.plate.material.uniforms.uLag.value = 0.011;
    p.cut.material.uniforms.uLag.value = 0.017; p.cut.material.uniforms.uLean.value = 0.012;
    p.plate.frustumCulled = p.cut.frustumCulled = false;
    scene.add(p.plate, p.cut);
  }
  dot = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: '#ef320e', depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
  dot.renderOrder = 1000; dot.frustumCulled = false; scene.add(dot);

  // il foglio che si srotola quando si apre una scheda (scena in pixel, davanti all'anello)
  rollScene = new THREE.Scene();
  rollCam = new THREE.PerspectiveCamera(40, 1, 10, 10000);
  roll = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 260, 1), new THREE.ShaderMaterial({
    vertexShader: ROLL_VERT, fragmentShader: ROLL_FRAG, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uCx: { value: 0 }, uCy: { value: 0 }, uHalf: { value: 1 }, uRad: { value: 40 }, uHt: { value: 1 }, uSpan: { value: 1 } },
  }));
  roll.frustumCulled = false; rollScene.add(roll);
  resizeGL();
  return true;
}
function setTexture(i, img) {
  if (!renderer || !img) return;
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  for (const p of panels) if (p.k % N === i) { p.plate.material.uniforms.uMap.value = t; p.cut.material.uniforms.uMap.value = t; }
}
function resizeGL() {
  camera.aspect = G.W / G.H; camera.fov = G.fov * 180 / Math.PI;
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, G.mobile ? 1.5 : 2));
  renderer.setSize(G.W, G.H, false);
  const d = G.H * 1.6;
  rollCam.aspect = G.W / G.H; rollCam.fov = 2 * Math.atan(G.H / 2 / d) * 180 / Math.PI; rollCam.position.set(0, 0, d); rollCam.far = d * 3; rollCam.updateProjectionMatrix();
}

/** Punto dell'anello (angolo, altezza) → pixel sullo schermo. */
const PR = { x: 0, y: 0, ok: false };
function project(th, yw, rad = R) {
  V3.set(Math.sin(th) * rad, yw, -Math.cos(th) * rad).applyMatrix4(camera.matrixWorldInverse);
  PR.ok = V3.z < -0.08;
  V3.applyMatrix4(camera.projectionMatrix);
  PR.x = (V3.x * 0.5 + 0.5) * G.W; PR.y = (-V3.y * 0.5 + 0.5) * G.H;
  return PR;
}

/* ---------- scroll: metriche ---------- */
function metrics() {
  const top = (el) => el.getBoundingClientRect().top + window.scrollY;
  const nastro = $('#nastro'), anello = $('#anello'), scheda = $('#scheda');
  M.nastroTop = top(nastro); M.nastroEnd = M.nastroTop + nastro.offsetHeight - G.H;
  M.anelloTop = top(anello); M.anelloEnd = M.anelloTop + anello.offsetHeight - G.H;
  M.schedaTop = top(scheda); M.schedaH = scheda.offsetHeight;
  const ph = inlineSheet._photo;
  M.photoTop = M.schedaTop + inlineSheet.offsetTop + ph.offsetTop; M.photoLeft = inlineSheet.offsetLeft + ph.offsetLeft;
  M.photoW = ph.offsetWidth; M.photoH = ph.offsetHeight;
}

/** Scroll della sezione pinnata: il nastro si ferma su ognuno dei cinque oggetti e riparte. */
function stepped(p) {
  const x = Math.min(p * N, N - 0.0001), k = Math.floor(x), t = x - k;
  const last = k === N - 1;
  S.hold = ease(span(t, 0, 0.1)) * (last ? 1 : 1 - ease(span(t, 0.3, 0.46)));   // sulla fermata la camera si avvicina e l'oggetto esce
  return k + (last ? 0 : ease(span(t, 0.42, 1)));
}

/* ---------- interazione: trascinamento con inerzia, tocco, tastiera ---------- */
const pointer = createPointer();
let drag = null, sheetOpen = false, overlayReady = false, lenis = null, cursorDot = null;

function hit(p, x, y) {
  const a = Math.min(p.l, p.r), b = Math.max(p.l, p.r);
  if (!p.on || x < a || x > b) return false;
  const t = (x - p.l) / (p.r - p.l || 1);
  return y >= lerp(p.tl, p.tr, t) && y <= lerp(p.bl, p.br, t);
}
const byNear = panels.slice();
function pickPanel(x, y) {
  if (!renderer || !I.done || (Z.inside < 0.5 && Z.drum < 0.5)) return -1;
  for (const p of byNear) if (p.k !== S.hiddenK && hit(p, x, y)) return p.k;   // dal più vicino alla camera
  return -1;
}
function panelRect(k) {
  const p = panels[k], left = Math.min(p.l, p.r), top = (p.tl + p.tr) / 2;
  return { left, top, width: Math.abs(p.r - p.l), height: (p.bl + p.br) / 2 - top };
}
const frontness = (p) => (Z.inside > 0.5 ? Math.abs(p.th) : Math.abs(wrap(p.th - Math.PI, TAU)));
function glideBy(d, then) {
  if (S.tween) S.tween.kill();
  S.vel = 0;
  const target = Math.round(S.pos + d) - (S.pos - S.free);
  S.tween = gsap.to(S, { free: target, duration: reducedMotion ? 0.01 : 0.9, ease: 'power3.inOut', onComplete: () => { S.tween = null; if (then) then(); } });
}
/** Di quanti pannelli deve girare l'anello per portare il pannello k davanti a chi guarda. */
const toFront = (k) => (Z.inside > 0.5 ? panels[k].th : wrap(panels[k].th - Math.PI, TAU)) / STEP;
function centerPanel() { let best = panels[0]; for (const p of panels) if (frontness(p) < frontness(best)) best = p; return best.k; }
function openCenter() { const k = centerPanel(); glideBy(toFront(k), () => requestAnimationFrame(() => openSheet(k % N, k, null))); }

$$('.drag-zone').forEach((zone) => {
  zone.addEventListener('pointerdown', (e) => {
    if (sheetOpen || !I.done || e.button > 0 || e.target.closest('button:not(.orb), a')) return;
    if (!renderer && zone.id !== 'fine') return;
    if (S.tween) { S.tween.kill(); S.tween = null; }
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, free0: S.free, lastX: e.clientX, lastT: performance.now(), moved: false, zone, orb: e.target.closest('.orb') };
    S.vel = 0;
  });
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !root.classList.contains('has-pointer')) root.classList.add('has-pointer');
  if (drag && e.pointerId === drag.id) {
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - drag.y0)) {
      drag.moved = true; S.dragging = true; root.classList.add('is-dragging');
      try { drag.zone.setPointerCapture(drag.id); } catch (err) { /* puntatore già rilasciato */ }
    }
    if (drag.moved) {
      // dentro l'anello il pannello segue il dito; da fuori si trascina il lato vicino, che gira al contrario
      const px = Z.inside > 0.5 ? -G.pitchPx : Math.PI * Z.diam / PANELS;
      S.free = drag.free0 + dx / px;
      const now = performance.now(), dt = Math.max(1, now - drag.lastT);
      S.vel = lerp(S.vel, (e.clientX - drag.lastX) / px / dt * 1000, 0.5);
      drag.lastX = e.clientX; drag.lastT = now;
    }
    return;
  }
  if (finePointer && !sheetOpen) {
    const inZone = e.target.closest && e.target.closest('.drag-zone') && !e.target.closest('button:not(.orb), a');
    S.hoverK = inZone ? pickPanel(e.clientX, e.clientY) : -1;
    root.classList.toggle('is-grab', !!inZone);
    if (cursorDot) {
      const k = S.hoverK, onOrb = e.target.closest && e.target.closest('.orb, .ph-3d, .sheet__photo');
      cursorDot.dataset.label = k >= 0 ? (frontness(panels[k]) < 0.3 ? 'Apri' : 'Porta qui') : onOrb ? 'Gira' : inZone ? 'Trascina' : '';
      cursorDot.classList.toggle('is-hover', !!cursorDot.dataset.label || !!(e.target.closest && e.target.closest('a, button, [data-hover], .is-hot')));
    }
  }
}, { passive: true });
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  S.dragging = false; root.classList.remove('is-dragging');
  if (e.type === 'pointercancel') return;
  if (!d.moved) {
    if (d.orb) { const i = orbs.indexOf(d.orb); openSheet(i, null, d.orb.getBoundingClientRect(), i); return; }
    const k = pickPanel(e.clientX, e.clientY);
    if (k < 0) return;
    if (frontness(panels[k]) < 0.32) glideBy(toFront(k), () => requestAnimationFrame(() => openSheet(k % N, k, null)));
    else glideBy(toFront(k));
  } else if (performance.now() - d.lastT > 80) S.vel = 0;
  else S.vel = clamp(S.vel, -14, 14);
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

$$('[data-step]').forEach((b) => b.addEventListener('click', () => glideBy(Number(b.dataset.step))));
$('[data-open]').addEventListener('click', openCenter);
$('.nastro__pin').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') glideBy(1); else if (e.key === 'ArrowLeft') glideBy(-1);
});

/* anello: porta davanti l'oggetto scelto dall'elenco */
function ringFocus(i) {
  if (!renderer) return;
  S.hoverRotTarget = S.hoverRot + wrap(i - S.pos - (S.hoverRotTarget - S.hoverRot), N);
  S.ringPick = i;
}

/* bottoni magnetici (solo con il mouse) */
if (finePointer && !reducedMotion) {
  $$('.pill, .round').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.45, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: 0.45, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.45); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ---------- scheda a tutto schermo: il foglio si srotola dal pannello ---------- */
const P = { on: false, p: 0, cx: 0, cy: 0, w0: 1, h0: 1 };
let lastFocus = null, openFrom = -1, openRect = null;
function rollTo(v, r, done) {
  if (!renderer) { gsap.fromTo($('.overlay__bg'), { opacity: 1 - v }, { opacity: v, duration: 0.4, onComplete: done }); return; }
  if (r) { P.cx = r.left + r.width / 2 - G.W / 2; P.cy = G.H / 2 - (r.top + r.height / 2); P.w0 = r.width; P.h0 = r.height; }
  P.on = true; overlay.classList.add('is-rolling');
  gsap.to(P, { p: v, duration: v ? 1.15 : 0.85, ease: 'power2.inOut', overwrite: true, onComplete: () => {
    if (v) overlay.classList.remove('is-rolling');
    requestAnimationFrame(() => { P.on = v ? false : P.on; if (done) done(); });
  } });
}
function syncViewer() {
  // l'oggetto 3D sta in una sola scheda alla volta: quella aperta, altrimenti quella in pagina
  const want = sheetOpen ? (overlayReady ? overlaySheet : null) : (S.flight >= 1 || !renderer ? inlineSheet : null);
  const o = want && want._o;
  if (!want || !o.model) { if (viewer && viewer.host && (!want || viewer.host === want)) { viewer.host.classList.remove('has-3d'); viewer.hide(); viewer.host = null; } return; }
  if (viewer === null) { viewer = createViewer({ mobile: G.mobile, reducedMotion }) || false; if (viewer) viewer.host = null; }
  if (!viewer || (viewer.host === want && viewer.id === o.id)) return;
  if (viewer.host) viewer.host.classList.remove('has-3d');
  viewer.show(o.id, want._photo, o.shade);
  viewer.host = want; want.classList.add('has-3d');
}
function openSheet(i, k, rect, orbI = -1) {
  if (sheetOpen) return;
  sheetOpen = true; overlayReady = false; lastFocus = document.activeElement; openFrom = k; openRect = rect;
  fillSheet(overlaySheet, i);
  overlay.hidden = false; overlay.scrollTop = 0;
  if (lenis) lenis.stop();
  S.hoverK = -1; if (cursorDot) cursorDot.dataset.label = '';
  const photo = overlaySheet._photo, closeBtn = $('.overlay__close');
  const others = [$('.sheet__eyebrow', overlaySheet), ...$$('.sheet__body > *', overlaySheet), closeBtn];
  gsap.set([overlay, photo, overlaySheet._detail, ...others], { clearProps: 'opacity,visibility' });
  gsap.set([photo, ...others], { clearProps: 'transform' });
  closeBtn.focus({ preventScroll: true });
  root.classList.add('sheet-open');
  if (reducedMotion) { overlayReady = true; return; }
  const fr = photo.getBoundingClientRect();
  const r = rect || (k != null && k >= 0 && renderer ? panelRect(k) : null);
  if (r) {
    if (k != null && k >= 0) S.hiddenK = k;
    S.hiddenOrb = orbI;
    // il pannello si stacca, ruota come una pagina e diventa la fotografia della scheda; dietro, il foglio si srotola
    gsap.set(photo, { transformPerspective: 1500 });
    gsap.fromTo(photo, { x: r.left + r.width / 2 - (fr.left + fr.width / 2), y: r.top + r.height / 2 - (fr.top + fr.height / 2), scale: r.height / fr.height },
      { x: 0, y: 0, scale: 1, duration: 1.1, ease: 'expo.inOut' });
    gsap.fromTo(photo, { rotationY: 0 }, { keyframes: [{ rotationY: -46, duration: 0.5, ease: 'power2.in' }, { rotationY: 0, duration: 0.65, ease: 'back.out(1.5)' }] });
    rollTo(1, r);
  } else {
    rollTo(1, { left: G.W / 2 - 1, top: G.H / 2 - 1, width: 2, height: 2 });
    gsap.from(photo, { yPercent: 12, autoAlpha: 0, duration: 0.9, ease: 'power3.out' });
  }
  gsap.from(overlaySheet._chars, { yPercent: 105, duration: 0.9, ease: 'power4.out', stagger: 0.04, delay: 0.5 });
  gsap.from(others, { y: 30, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05, delay: 0.6 });
  gsap.from(overlaySheet._detail, { autoAlpha: 0, scale: 0.7, duration: 0.6, ease: 'back.out(1.6)', delay: 0.85 });
  gsap.delayedCall(1.05, () => { overlayReady = true; });
}
function closeSheet() {
  if (!sheetOpen || !overlayReady) return;
  const done = () => {
    overlay.hidden = true; sheetOpen = false; overlayReady = false; S.hiddenK = -1; S.hiddenOrb = -1; P.on = false; P.p = 0;
    overlay.classList.remove('is-rolling'); root.classList.remove('sheet-open');
    if (lenis) lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  if (reducedMotion) return done();
  overlayReady = false;                       // l'oggetto 3D lascia il posto al ritaglio, che torna nel nastro
  const photo = overlaySheet._photo;
  overlay.scrollTop = 0;
  const others = [overlaySheet._detail, $('.sheet__eyebrow', overlaySheet), $('.sheet__name', overlaySheet), ...$$('.sheet__body > *', overlaySheet), $('.overlay__close')];
  gsap.to(others, { autoAlpha: 0, duration: 0.25 });
  const r = openRect || (openFrom != null && openFrom >= 0 && renderer && panels[openFrom].on ? panelRect(openFrom) : null);
  if (r) {
    const fr = photo.getBoundingClientRect();
    gsap.to(photo, { x: r.left + r.width / 2 - (fr.left + fr.width / 2), y: r.top + r.height / 2 - (fr.top + fr.height / 2), scale: r.height / fr.height, duration: 0.85, ease: 'expo.inOut', delay: 0.1 });
    gsap.to(photo, { keyframes: [{ rotationY: 40, duration: 0.4, ease: 'power2.in' }, { rotationY: 0, duration: 0.45, ease: 'power2.out' }], delay: 0.1 });
    gsap.delayedCall(0.1, () => rollTo(0, r, done));
  } else { gsap.to(photo, { autoAlpha: 0, duration: 0.3 }); rollTo(0, null, done); }
}
$('.overlay__close').addEventListener('click', closeSheet);
window.addEventListener('keydown', (e) => {
  if (!sheetOpen) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab') {                       // il fuoco resta nella scheda
    const f = $$('button', overlay).filter((b) => b.offsetParent !== null);
    const i = f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
});

/* ---------- colore delle lettere ---------- */
function inkAt(x, y) {
  if (Z.inside < 0.5) return INK;
  const k = pickPanel(x, y);
  return k >= 0 ? OBJECTS[k % N].ink : INK;
}
function paint(chars, fn) {
  for (const c of chars) {
    const r = c.getBoundingClientRect();
    const col = fn(r.left + r.width / 2, r.top + r.height / 2);
    if (c._ink !== col) { c._ink = col; c.style.color = col; }
  }
}
function paintSheet(sheet) {
  if (!sheet._photo) return;
  const pr = sheet._photo.getBoundingClientRect();
  if (pr.bottom < 0 || pr.top > G.H) return;
  // la lettera prende il colore solo se sta sul fondo colorato anche con la parte bassa (resta leggibile sul grigio)
  const hh = sheet._chars[0] ? sheet._chars[0].getBoundingClientRect().height * 0.3 : 0;
  paint(sheet._chars, (x, y) => (x > pr.left && x < pr.right && y > pr.top && y + hh < pr.bottom ? sheet._ink : INK));
}
/** Strati della fotografia in scheda: l'ombra va da una parte, l'oggetto dall'altra e si inclina. */
function sheetLayers(sheet, k, dt) {
  sheet._tilt = lerp(sheet._tilt, sheet._tiltT, 1 - Math.exp(-dt * (sheet._tiltT ? 14 : 5)));
  const tx = pointer.sx, ty = pointer.sy, t = sheet._tilt;
  sheet._shadow.style.transform = `translate3d(${(16 - tx * 12 - t * 0.5).toFixed(1)}px, ${(20 - ty * 9).toFixed(1)}px, 0) scale(${CUT})`;
  sheet._cut.style.transform = `translate3d(${(tx * -16 * k).toFixed(1)}px, ${(ty * -11 * k).toFixed(1)}px, 0) rotateY(${(t + tx * -9).toFixed(2)}deg) scale(${CUT})`;
}

/* ---------- ciclo ---------- */
const heroFoot = $('.hero__foot'), nastroFoot = $('.nastro__foot'), anelloCopy = $('.anello__copy'), fineEl = $('#fine');
const heroNum = $('.hero__num');
const loader = $('.loader'), countChars = $$('.loader__count .c'), orbitSvg = $('.loader__orbit ellipse');
const fineChars = splitChars($('.fine__title'), $('.fine__title').textContent.trim());
const fineBits = [$('.fine__label'), $('.fine__lead'), $('.fine__foot .pill')];
let fineShown = null;
let LOAD = null, last = performance.now(), wasCovered = false;
function frame() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  const y = window.scrollY, H = G.H, W = G.W;
  S.time += dt;

  // caricamento: il contatore non corre più veloce dell'orbita (un giro dura almeno 1,6 s)
  if (I.loading) {
    const target = tasksDone / tasks.length;
    I.shown = Math.min(target, I.shown + dt / (reducedMotion ? 0.4 : 1.6));
    if (now - t0 > 6000 || I.skip) I.shown = Math.min(1, I.shown + dt * 4);
    const n = String(Math.round(I.shown * 100)).padStart(3, '0');
    countChars.forEach((c, i) => { if (c.textContent !== n[i]) c.textContent = n[i]; });
    if (!renderer) orbitSvg.style.strokeDashoffset = (100 - I.shown * 100).toFixed(1);
    if (I.shown >= 1) startIntro();
  }

  const fr = fineEl.getBoundingClientRect(); F.top = fr.top; F.bottom = fr.bottom;

  // posa della camera
  let p = zonePose(y);
  if (!I.done && renderer) {
    if (!LOAD) { LOAD = poseOut(0.5, G.loadDiam, W / 2, H / 2); LOAD.hs = 0; LOAD.cut = 0; }
    const hs = lerp(LINE, 1, I.hs) * p.hs, cut = I.cut * p.cut;
    p = mixPose(LOAD, p, I.cam);
    p.hs = hs; p.cut = cut;
    const k = 1 + 0.16 * I.squeeze * (1 - I.cam);          // anticipo: l'orbita si stringe prima di partire
    p.py = p.py * k + Math.sin(Math.PI * I.cam) * 0.9; p.pz *= k;
  }

  // moto libero: trascinamento, inerzia, deriva nell'hero e nel finale, aggancio al pannello più vicino altrove
  if (!S.dragging && !S.tween) {
    const drift = !reducedMotion && !sheetOpen && (Z.name === 'hero' || Z.name === 'fine');
    S.free += S.vel * dt;
    if (drift) S.vel = lerp(S.vel, Z.name === 'fine' ? 0.22 : 0.11, 1 - Math.exp(-dt * 1.5));
    else {
      S.vel *= Math.exp(-dt * 3.2);
      if (Math.abs(S.vel) < 0.6) S.free = lerp(S.free, Math.round(S.free), 1 - Math.exp(-dt * 5));
    }
  }
  S.ringRot = Z.q * 4.5;
  S.hoverRot = lerp(S.hoverRot, S.hoverRotTarget, 1 - Math.exp(-dt * 4));
  S.pos = S.iScroll + S.free + S.ringRot + S.hoverRot;
  S.v = lerp(S.v, clamp((S.pos - S.lastPos) / Math.max(dt, 0.008), -9, 9), 1 - Math.exp(-dt * 9));
  S.lastPos = S.pos;
  if (reducedMotion) S.v = 0;

  // camera
  const lean = clamp(S.v * 0.012, -0.07, 0.07) * Z.inside;        // la camera si inclina con la velocità
  camera.position.set(p.px + pointer.sx * 0.16, p.py - pointer.sy * 0.1, p.pz);
  camera.up.set(Math.sin(lean), Math.cos(lean), 0);
  camera.lookAt(p.tx, p.ty, p.tz);
  camera.setViewOffset(W, H, -p.ox, -p.oy, W, H);
  camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();

  // pannelli: angolo, distanza, lato da cui si vedono, impronta sullo schermo
  const cf = Math.cos(p.flare), sf = Math.sin(p.flare), half = PW / 2 / R, hh = PH * p.hs / 2;
  let best = panels[0];
  for (const s of panels) {
    s.th = wrap((s.k - S.pos) * STEP, TAU);
    const sx = Math.sin(s.th), cz = -Math.cos(s.th);
    const dx = camera.position.x - sx * R, dy = camera.position.y, dz = camera.position.z - cz * R;
    s.dist = Math.hypot(dx, dy, dz);
    s.side = clamp((-sx * cf * dx + sf * dy - cz * cf * dz) / s.dist * 4, -1, 1);
    s.alpha = span(s.dist, 0.5, 1.25);
    const front = 1 - span(frontness(s), 0.1, 0.55);
    const popT = Z.inside > 0.5 ? front * (0.5 + 0.5 * S.hold) * I.cut : lerp(front * (S.ringPick === s.k % N ? 1 : 0.45) * Z.drum, 0.55, Z.bloom);
    s.pop = lerp(s.pop, popT, 1 - Math.exp(-dt * 8));
    s.hov = lerp(s.hov, S.hoverK === s.k ? 1 : 0, 1 - Math.exp(-dt * 9));
    let a = project(s.th - half, hh); const lx = a.x, tl = a.y, okA = a.ok;
    a = project(s.th - half, -hh); const bl = a.y;
    a = project(s.th + half, hh); const rx = a.x, tr = a.y, okB = a.ok;
    a = project(s.th + half, -hh); const br = a.y;
    s.l = lx; s.r = rx; s.tl = tl; s.bl = bl; s.tr = tr; s.br = br;
    s.on = okA && okB && Math.max(lx, rx) > -40 && Math.min(lx, rx) < W + 40 && s.alpha > 0.5;
    if (frontness(s) < frontness(best)) best = s;
  }
  byNear.sort((a, b) => a.dist - b.dist);
  if (Z.inside > 0.5) setCurrent(best.k % N);
  if (Z.name === 'nastro' && inlineLocked && y < M.nastroEnd - 4) { inlineLocked = false; setInline(S.current, false); }

  // dal nastro alla scheda: il pannello centrale lascia il nastro e diventa la fotografia della sezione
  const ph = inlineSheet._photo, sp = (y + H - M.schedaTop) / (M.schedaH + H);
  if (renderer && y > M.nastroEnd && y < M.schedaTop + H && !reducedMotion && inlineIndex === best.k % N) {
    const t = span(y, M.nastroEnd, M.nastroEnd + H * 0.82), e = ease(t), r = panelRect(best.k);
    const par = (0.5 - sp) * H * 0.16 * (G.mobile ? 0.35 : 1);
    const nx = M.photoLeft + M.photoW / 2, ny = M.photoTop - y + M.photoH / 2 + par;
    const sc = lerp(r.height / M.photoH, 1, e);
    if (!gsap.isTweening(ph)) ph.style.transform = `translate3d(${((r.left + r.width / 2 - nx) * (1 - e)).toFixed(1)}px, ${((r.top + r.height / 2 - ny) * (1 - e) + par).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
    S.flight = t; S.hiddenK = sheetOpen ? S.hiddenK : (t > 0 ? best.k : -1);
  } else {
    if (!sheetOpen) S.hiddenK = -1;
    S.flight = y >= M.schedaTop - H * 0.2 ? 1 : 0;
    if (!reducedMotion && sp > 0 && sp < 1 && !gsap.isTweening(ph)) ph.style.transform = `translate3d(0, ${((0.5 - sp) * H * 0.16 * (G.mobile ? 0.35 : 1)).toFixed(1)}px, 0)`;
  }

  if (renderer) {
    const covered = (y > M.nastroEnd + H * 1.6 && y < M.anelloTop - H) || (sheetOpen && overlayReady && !P.on);
    if (!covered) {
      let rank = 0;
      for (let i = byNear.length - 1; i >= 0; i--, rank++) {
        const s = byNear[i], up = s.plate.material.uniforms, uc = s.cut.material.uniforms;
        const vis = s.alpha > 0.01 && s.k !== S.hiddenK;
        s.plate.visible = vis; s.cut.visible = vis && p.cut > 0.01 && Math.abs(s.side) > 0.02;
        if (!vis) continue;
        s.plate.renderOrder = rank * 3 + 1; s.cut.renderOrder = rank * 3 + 2;
        const scale = 1 + 0.1 * s.pop + 0.04 * s.hov, off = s.side * (0.035 + 0.2 * s.pop + 0.05 * s.hov);
        up.uTheta.value = uc.uTheta.value = s.th; up.uHs.value = uc.uHs.value = p.hs; up.uFlare.value = uc.uFlare.value = p.flare;
        up.uVel.value = uc.uVel.value = S.v; up.uTime.value = uc.uTime.value = S.time;
        uc.uOff.value = off; uc.uScale.value = scale; uc.uAlpha.value = p.cut * s.alpha * Math.abs(s.side);
        up.uAlpha.value = s.alpha; up.uCutScale.value = scale; up.uShadow.value = Math.abs(s.side) * p.cut;
        up.uShOff.value.set(-(0.018 + 0.05 * s.pop) + pointer.sx * 0.012, 0.022 + 0.05 * s.pop - pointer.sy * 0.01);
        up.uReveal.value = I.done || !I.loading ? 2 : I.shown;
        up.uEmpty.value = s.k % 2 ? Z.line : 0;
      }
      dot.visible = I.dot > 0.01 && !I.done;
      if (dot.visible) {
        const a = Math.PI + Math.min(I.shown, 1) * TAU - S.pos * STEP * 0;
        dot.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R);
        dot.quaternion.copy(camera.quaternion);
        dot.scale.setScalar(0.085 * I.dot * (G.mobile ? 1.5 : 1));
      }
      renderer.clear();
      renderer.render(scene, camera);
      if (P.on) {
        // il foglio: due rotoli che partono dal pannello e si allontanano fino a coprire lo schermo
        const u = roll.material.uniforms, e = ease(P.p), dmax = Math.max(W / 2 + P.cx, W / 2 - P.cx) + 40;
        const rad = lerp(8, G.mobile ? 34 : 58, span(P.p, 0, 0.3));
        u.uRad.value = rad; u.uSpan.value = 2 * (dmax + rad * 14);
        u.uHalf.value = lerp(P.w0 * 0.42, dmax + rad * 2.6, e * e);
        u.uHt.value = lerp(P.h0 * 0.96, H * 1.08, ease(span(P.p, 0, 0.7)));
        u.uCx.value = P.cx; u.uCy.value = lerp(P.cy, 0, ease(span(P.p, 0, 0.7)));
        renderer.clearDepth();
        renderer.render(rollScene, rollCam);
      }
      wasCovered = false;
    } else if (!wasCovered) { renderer.clear(); wasCovered = true; }

    // etichette sui pannelli (piano davanti)
    for (const s of panels) {
      const el = tags[s.k];
      const o = Z.inside > 0.5 && I.done && s.on && s.k !== S.hiddenK && !sheetOpen ? (1 - span(Math.abs(s.th), 0.42, 0.7)) * (1 - span(Math.abs(S.v), 1.5, 4)) : 0;
      if (o <= 0.01) { if (el._o !== 0) { el._o = 0; el.style.opacity = 0; } continue; }
      el._o = o; el.style.opacity = o.toFixed(2);
      el.style.transform = `translate3d(${(s.l + 2 + pointer.sx * 8).toFixed(1)}px, ${(s.tl - 22 + pointer.sy * 6).toFixed(1)}px, 0)`;
    }
    if (y < H * 1.1) paint(heroChars, inkAt);
    if (y > H * 0.2 && y < M.nastroEnd + H) paint(nameChars, inkAt);
  }

  // titoli: si inclinano con la velocità del nastro
  const skew = clamp(S.v * -2.2, -16, 16).toFixed(2);
  if (y < H * 1.1) heroTitle.style.transform = `translateY(-50%) skewX(${skew}deg)`;
  if (y > H * 0.2 && y < M.nastroEnd + H) nameEl.style.transform = `translateY(-50%) skewX(${skew}deg)`;

  // interfaccia legata allo scroll (solo opacità)
  heroFoot.style.opacity = heroNum.style.opacity = (1 - span(y / H, 0.02, 0.22)).toFixed(3);
  const ui = span(y, M.nastroTop - H * 0.25, M.nastroTop) * (1 - span(y, M.nastroEnd, M.nastroEnd + H * 0.25));
  nameEl.style.opacity = ui.toFixed(3); nastroFoot.style.opacity = ui.toFixed(3);
  nastroFoot.style.visibility = ui < 0.05 ? 'hidden' : 'visible';
  if (renderer) {
    anelloCopy.style.opacity = Z.copy.toFixed(3);
    anelloCopy.style.visibility = Z.copy < 0.05 ? 'hidden' : 'visible';
  }

  // finale: i cinque oggetti in orbita attorno al titolo (davanti e dietro), mossi dalla stessa camera dell'anello
  if (fr.top < H && fr.bottom > 0 && Z.orbit > 0.01) {
    for (let i = 0; i < N; i++) {
      const k = (i * 2) % PANELS, s = panels[(i * 2) % PANELS], o = s.o, el = orbs[k % N];   // posti pari: cinque oggetti diversi a 72° l'uno dall'altro
      const a = project(s.th, 0); const x = a.x, yl = a.y;
      const top = project(s.th, 1).y, unit = Math.abs(yl - top);
      const hgt = unit * PH * G.orbK * o.orb, sc = hgt / 300, near = Math.cos(s.th) < 0;
      const op = (S.hiddenOrb === k % N ? 0 : Z.orbit);
      el.style.opacity = op.toFixed(2);
      el.style.zIndex = near ? 4 : 1;
      el.style.transform = `translate3d(${(x - hgt / 3).toFixed(1)}px, ${(yl - fr.top - hgt * o.foot).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      el.style.visibility = op < 0.02 ? 'hidden' : 'visible';
    }
    orbitRoot._on = true;
  } else if (orbitRoot._on) { orbs.forEach((el) => { el.style.opacity = 0; el.style.visibility = 'hidden'; }); orbitRoot._on = false; }

  // il finale entra quando l'anello è tornato linea, ed esce se si torna indietro
  const fineOn = Z.orbit > 0.35;
  if (fineOn !== fineShown) {
    fineShown = fineOn; fineEl.classList.toggle('is-on', fineOn);
    gsap.killTweensOf([...fineChars, ...fineBits]);
    if (fineOn && !reducedMotion) {
      gsap.fromTo(fineChars, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.025 });
      gsap.fromTo(fineBits, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.15 });
    } else {
      gsap.set(fineChars, { yPercent: fineOn ? 0 : 110 });
      gsap.to(fineBits, { autoAlpha: fineOn ? 1 : 0, duration: 0.2 });
    }
  }

  // schede: strati della fotografia, oggetto 3D
  syncViewer();
  if (sp > 0 && sp < 1 && !sheetOpen) {
    if (!reducedMotion) {
      sheetLayers(inlineSheet, G.mobile ? 0.5 : 1, dt);
      inlineSheet._detail.style.transform = `translate3d(${(pointer.sx * 22 * (G.mobile ? 0.35 : 1)).toFixed(1)}px, ${((0.5 - sp) * H * 0.42 * (G.mobile ? 0.35 : 1) + pointer.sy * 16).toFixed(1)}px, 0) rotate(-5deg)`;
    }
    paintSheet(inlineSheet);
    if (viewer && viewer.host === inlineSheet) viewer.tick(dt, true, sp, pointer);
  }
  if (sheetOpen) {
    if (!reducedMotion) {
      sheetLayers(overlaySheet, 1, dt);
      if (!gsap.isTweening(overlaySheet._detail)) overlaySheet._detail.style.transform = `translate3d(${(pointer.sx * 24).toFixed(1)}px, ${(pointer.sy * 18).toFixed(1)}px, 0) rotate(-5deg)`;
    }
    paintSheet(overlaySheet);
    if (viewer && viewer.host === overlaySheet) viewer.tick(dt, true, 0, pointer);
  }
}

/* ---------- avvio: caricamento vero, poi la linea diventa il nastro ---------- */
const t0 = performance.now();
const tasks = []; let tasksDone = 0;
const track = (pr) => { tasks.push(pr); Promise.resolve(pr).finally(() => { tasksDone++; }); return pr; };
track(document.fonts ? document.fonts.ready : Promise.resolve());
if (!initGL()) root.classList.add('no-webgl');
OBJECTS.forEach((o, i) => track(preload(o.img).then((img) => setTexture(i, img))));
OBJECTS.forEach((o) => { if (o.detail) track(preload(o.detail)); });

lenis = smoothScroll();
if (lenis) lenis.stop();
progress('#nastro', (p) => { S.iScroll = stepped(p); });
ScrollTrigger.addEventListener('refresh', metrics);
metrics();
setCurrent(0);
window.addEventListener('resize', () => { measure(); resizeGL(); metrics(); LOAD = null; });
gsap.ticker.add(frame);

/* Passaggio di consegne tra loader e interfaccia: nessun elemento del loader sparisce, ognuno vola al suo posto.
   contatore -> numero della hero · punto rosso -> punto del logo · etichetta -> scritta della nav ·
   invito a saltare -> invito a trascinare · linea dell'orbita -> nastro (stesso canvas, stessa geometria) */
const navDot = $('.nav__dot'), navEllipse = $('.nav__logo ellipse'), navWord = $('.nav__logo span'), navLinks = $$('.nav__links a');
const navEdition = $('.nav__edition'), heroHint = $('.hero__hint'), heroLead = $('.hero__lead');
const numN = $('.hero__num .n'), numLabel = $('.hero__num .label');
const lCount = $('.loader__count'), lDot = $('.loader__dot'), lOrbit = $('.loader__orbit');
const lLabel = $('.loader__label .fly'), lRest = $('.loader__label .rest'), lSkip = $('.loader__skip .fly');
const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
let dotTween = null;

function handoffStart() {
  gsap.set([navDot, navWord, navLinks, navEdition, heroHint, numN, numLabel], { opacity: 0 });
  gsap.set(navEllipse, { scale: 0, svgOrigin: '36 6.4' });
  gsap.set(navWord, { x: -14 }); gsap.set(navLinks, { x: -22 }); gsap.set(numLabel, { x: -14 });
  gsap.set(heroLead, { yPercent: -100, y: -30 });
}
function handoffEnd() {
  if (dotTween) dotTween.kill();
  gsap.set([navDot, navWord, navLinks, navEdition, heroHint, numN, numLabel, heroLead, navEllipse], { clearProps: 'all' });
  [navDot, navEllipse].forEach((el) => { el.removeAttribute('style'); el.removeAttribute('data-svg-origin'); el.removeAttribute('transform'); });
}
// il punto rosso lascia l'orbita e va a posarsi sul logo
function flyDot(from, r0, d) {
  const o = { t: 0 };
  gsap.set(lDot, { opacity: 1 });
  const place = () => {
    const to = mid(navDot.getBoundingClientRect()), e = o.t;
    const x = lerp(from.x, to.x, e), y = lerp(from.y, to.y, e) - Math.sin(Math.PI * e) * G.H * 0.08;
    lDot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(lerp(r0, 3.6, e) / 10).toFixed(3)})`;
  };
  place();
  dotTween = gsap.to(o, { t: 1, duration: d, ease: 'power3.inOut', onUpdate: place, onComplete: () => { navDot.style.opacity = 1; lDot.style.opacity = 0; } });
}
function handoff(tl, at, d) {
  // contatore: le ultime due cifre diventano «05», la prima esce; il blocco vola e si stringe sul numero della hero
  const ws = $$('.loader__count .w'), ra = ws[1].getBoundingClientRect(), rb = ws[2].getBoundingClientRect(), rc = lCount.getBoundingClientRect();
  const src = { x: (ra.left + rb.right) / 2, y: (ra.top + ra.bottom) / 2 }, dst = mid(numN.getBoundingClientRect());
  const k = parseFloat(getComputedStyle(numN).fontSize) / parseFloat(getComputedStyle(lCount).fontSize);
  gsap.set(lCount, { transformOrigin: `${(src.x - rc.left).toFixed(1)}px ${(src.y - rc.top).toFixed(1)}px` });
  tl.to(lCount, { x: dst.x - src.x, y: dst.y - src.y, scale: k, duration: d, ease: 'power3.inOut' }, at)
    .to(countChars[0], { yPercent: -110, duration: d * 0.35, ease: 'power3.in' }, at)
    .to(countChars[2], { yPercent: -110, duration: d * 0.3, ease: 'power3.in' }, at + d * 0.15)
    .call(() => { countChars[2].textContent = '5'; }, null, at + d * 0.46)
    .fromTo(countChars[2], { yPercent: 110 }, { yPercent: 0, duration: d * 0.4, ease: 'power3.out', immediateRender: false }, at + d * 0.47)
    .set(numN, { opacity: 1 }, at + d).set(lCount, { opacity: 0 }, at + d)
    .to(numLabel, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, at + d);
  // etichetta: «Collezione 01» vola nella nav, il resto si stacca
  const la = lLabel.getBoundingClientRect(), ea = navEdition.getBoundingClientRect();
  tl.to(lLabel, { x: ea.left - la.left, y: ea.top - la.top, duration: d, ease: 'power3.inOut' }, at)
    .to(lRest, { x: 18, opacity: 0, duration: d * 0.35, ease: 'power2.in' }, at)
    .set(navEdition, { opacity: 1 }, at + d).set(lLabel, { opacity: 0 }, at + d);
  // invito a saltare: scende al posto dell'invito a trascinare e gli lascia la parola
  const sa = mid(lSkip.getBoundingClientRect()), ha = mid(heroHint.getBoundingClientRect());
  tl.to(lSkip, { x: ha.x - sa.x, y: ha.y - sa.y, duration: d, ease: 'power3.inOut' }, at)
    .to(lSkip, { opacity: 0, duration: d * 0.3 }, at + d * 0.7)
    .to(heroHint, { opacity: 1, duration: d * 0.3 }, at + d * 0.7);
}
// il logo si apre attorno al punto appena arrivato; le voci della nav si staccano dal logo
function navOpen(tl, at) {
  tl.to(navEllipse, { scale: 1, duration: 0.6, ease: 'back.out(1.6)' }, at)
    .to(navWord, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, at + 0.1)
    .to(navLinks, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.06 }, at + 0.2);
}

const navEl = $('.nav');
let introTl = null;
function finishIntro() {
  if (I.done) return;
  I.done = true; I.cam = 1; I.hs = 1; I.cut = 1; I.dot = 0;
  root.classList.remove('is-loading'); root.classList.add('is-ready');
  handoffEnd();
  if (loader.parentNode) loader.remove();
  if (lenis) lenis.start();
  cursorDot = customCursor();
  autoReveal();
  ScrollTrigger.refresh();
}
function startIntro() {
  if (!I.loading) return;
  I.loading = false;
  root.classList.remove('is-loading');
  handoffStart();
  introTl = gsap.timeline({ onComplete: finishIntro });
  if (reducedMotion || !renderer) {
    // versione breve: stessi legami, senza la corsa del nastro
    const d = reducedMotion ? 0.45 : 0.9;
    handoff(introTl, 0, d);
    if (renderer) {
      const a = project(Math.PI, 0), from = a.ok ? { x: a.x, y: a.y } : { x: G.W / 2, y: G.H / 2 };
      introTl.set(I, { dot: 0 }, 0).call(() => flyDot(from, 9, d), null, 0)
        .to(I, { hs: 1, cam: 1, cut: 1, duration: d, ease: 'power2.inOut' }, 0);
    } else {
      // senza WebGL l'orbita disegnata si stringe fino a diventare il logo
      const lo = lOrbit.getBoundingClientRect(), to = $('.nav__logo svg').getBoundingClientRect();
      gsap.set(navDot, { opacity: 1 }); gsap.set(navEllipse, { opacity: 0, scale: 1 });
      introTl.to(lOrbit, { x: mid(to).x - mid(lo).x, y: mid(to).y - mid(lo).y, scale: to.width / lo.width, duration: d, ease: 'power3.inOut' }, 0)
        .set(navEllipse, { opacity: 1 }, d).set(lOrbit, { opacity: 0 }, d)
        .from($$('.flat-row > *'), { y: 30, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 }, d * 0.5);
    }
    navOpen(introTl, d);
    introTl.to(heroLead, { yPercent: 0, y: 0, duration: 0.5, ease: 'power3.out' }, d);
    if (!reducedMotion) introTl.from(heroChars, { yPercent: 105, duration: 0.9, ease: 'power4.out', stagger: 0.02 }, d * 0.6);
    return;
  }
  handoff(introTl, 0.05, 1.15);
  introTl
    // anticipo: l'orbita si stringe
    .to(I, { squeeze: 1, duration: 0.45, ease: 'power2.in' }, 0)
    // colpo: il punto lascia l'orbita verso il logo, la linea si srotola in altezza e diventa il nastro, che parte
    // a tutta velocità; la camera ci entra dentro
    .call(() => {
      const a = project(Math.PI, 0), from = { x: a.x, y: a.y }, b = project(Math.PI, 0.085 * (G.mobile ? 1.5 : 1));
      flyDot(from, Math.max(4, Math.abs(b.y - from.y)), 0.95);
    }, null, 0.45)
    .set(I, { dot: 0 }, 0.46)
    .add(() => { S.vel = -9; }, 0.45)
    .to(I, { hs: 1, duration: 1.0, ease: 'back.out(1.7)' }, 0.45)
    .to(I, { cam: 1, duration: 2.1, ease: 'power3.inOut' }, 0.5)
    .to(I, { cut: 1, duration: 0.7, ease: 'power2.out' }, 1.1);
  navOpen(introTl, 1.4);
  // assestamento: il nastro frena sull'hero, il titolo sale da dietro il nastro, il testo esce dal suo bordo inferiore
  introTl
    .from(heroChars, { yPercent: 105, duration: 1, ease: 'power4.out', stagger: 0.022 }, 2.0)
    .to(heroLead, { yPercent: 0, y: 0, duration: 0.8, ease: 'power3.out' }, 2.3);
}
// l'apertura si può saltare: un tocco, un tasto o uno scroll portano subito all'hero
const skip = () => { if (I.done) return; if (I.loading) I.skip = true; else if (introTl) introTl.progress(1); };
window.addEventListener('pointerdown', skip); window.addEventListener('keydown', skip);
window.addEventListener('scroll', () => { if (!I.done && window.scrollY > 10) { I.skip = true; if (introTl) introTl.progress(1); } }, { passive: true });
setTimeout(() => { if (!I.done) { I.skip = true; if (introTl) introTl.progress(1); } }, 8000);
