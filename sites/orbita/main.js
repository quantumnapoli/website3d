// ORBITA — il nastro curvo.
// Un nastro di pannelli (Three.js, piani suddivisi) piegato da uno shader di vertice: piatto al centro,
// ai bordi dello schermo viene verso chi guarda e si allarga (profilo a clessidra). Lo stesso nastro,
// visto dall'alto, diventa un anello piatto e nel finale si riapre.
// La matematica della piega è duplicata in JS (project) per sapere dove sta ogni pannello sullo schermo:
// serve per colorare le lettere, posizionare le etichette, capire quale pannello si tocca.
import * as THREE from 'three';
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, autoReveal, progress, preload, boot, customCursor,
  clamp, lerp, span, ease, reducedMotion, finePointer,
} from './_shared/engine/flat/index.js';

const OBJECTS = [
  { id: 'perno', n: '01', name: 'Perno', type: 'Sedia', art: 'la sedia', bg: '#ecaf25', ink: '#111112',
    short: 'Acciaio e betulla', mat: 'Tubo d\'acciaio verniciato, multistrato di betulla tinto nero', size: '46 × 50 × 79 cm', price: '420 €',
    text: 'Quattro gambe in tubo da 16 mm e due gusci curvati a vapore. Si impila fino a sei e non ha viti a vista: i gusci sono fissati con rivetti a filo.',
    alt: 'Sedia nera in tubo d\'acciaio e multistrato su fondo giallo ocra', detail: 'media/perno-dettaglio.webp', detailAlt: 'Dettaglio del giunto tra gamba e seduta' },
  { id: 'faro', n: '02', name: 'Faro', type: 'Lampada', art: 'la lampada', bg: '#030303', ink: '#f3ecd9',
    short: 'Acciaio smaltato', mat: 'Acciaio smaltato a forno, color panna', size: 'ø 24 × 36 cm', price: '260 €',
    text: 'Una cupola smaltata su uno stelo dritto. La luce scende sul piano e non arriva mai agli occhi. Si accende toccando la base.',
    alt: 'Lampada da tavolo a cupola color panna, accesa, su fondo nero', zoom: '260% 22%', detailAlt: 'Dettaglio della cupola accesa' },
  { id: 'gemello', n: '03', name: 'Gemello', type: 'Vaso', art: 'il vaso', bg: '#ef320e', ink: '#fff1e2',
    short: 'Gres bianco', mat: 'Gres bianco, smalto opaco', size: 'ø 19 × 41 cm', price: '180 €',
    text: 'Due bulbi tirati al tornio uno sopra l\'altro, in un pezzo solo. Il collo stretto regge anche un ramo soltanto. Ogni vaso viene un po\' diverso, ed è voluto.',
    alt: 'Vaso bianco a due bulbi su fondo rosso vermiglio', detail: 'media/gemello-dettaglio.webp', detailAlt: 'Dettaglio del collo del vaso con i segni del tornio' },
  { id: 'riga', n: '04', name: 'Riga', type: 'Coperta', art: 'la coperta', bg: '#0041b9', ink: '#f6c436',
    short: 'Lana non tinta', mat: 'Lana non tinta, banda color ruggine', size: '140 × 200 cm', price: '210 €',
    text: 'Lana pesante tessuta a spina e lasciata del suo colore. La banda ruggine è l\'unica tintura. Frange ritorte a mano sui due lati corti.',
    alt: 'Coperta di lana avorio con banda ruggine appesa a un tondino, su fondo blu cobalto', detail: 'media/riga-dettaglio.webp', detailAlt: 'Dettaglio della trama a spina e delle frange' },
  { id: 'conca', n: '05', name: 'Conca', type: 'Ciotola', art: 'la ciotola', bg: '#184020', ink: '#f1e3c6',
    short: 'Frassino tornito', mat: 'Frassino tornito, finitura a olio', size: 'ø 32 × 11 cm', price: '95 €',
    text: 'Tornita da un blocco unico di frassino, con il bordo lasciato spesso perché si prenda bene con due mani. Finita a olio, si pulisce con un panno.',
    alt: 'Ciotola larga in frassino chiaro su fondo verde bosco', zoom: '250% 50% 44%', detailAlt: 'Dettaglio del bordo della ciotola' },
];
OBJECTS.forEach((o) => { o.img = `media/${o.id}.webp`; });
const N = OBJECTS.length;
const COPIES = 2;            // ogni oggetto compare due volte: il nastro è un anello di dieci pannelli
const PANELS = N * COPIES;
const INK = '#111112';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wrap = (v, period) => ((((v + period / 2) % period) + period) % period) - period / 2;
const noWebglForced = new URLSearchParams(location.search).has('nowebgl');

/* ---------- geometria del nastro (in px, ricalcolata al resize) ---------- */
const G = {};
function measure() {
  const W = window.innerWidth, H = window.innerHeight;
  const mobile = W <= 760;
  const h = Math.round(Math.min(H * (mobile ? 0.5 : 0.52), W * (mobile ? 1.12 : 0.62)));
  const w = Math.round(h * 2 / 3);
  const gap = Math.round(w * 0.07);
  const cy = Math.round(H * (mobile ? 0.47 : 0.51));
  Object.assign(G, {
    W, H, mobile, w, h, gap, pitch: w + gap, L: (w + gap) * PANELS, cy,
    u0: W * (mobile ? 0.3 : 0.24),       // metà della zona piatta
    pow: mobile ? 2.2 : 2,
    d: H * 1.25,                          // distanza della camera
    ringRo: mobile ? W * 0.455 : Math.min(H * 0.43, W * 0.28),
  });
  G.zmax = G.d * (mobile ? 0.74 : 1.1); G.zcap = G.d * 0.8;
  G.ringR = G.ringRo / (1 + Math.PI * h / G.L);   // raggio medio: i pannelli tengono le proporzioni sull'anello
  G.ringCx = mobile ? W / 2 : W * 0.71;
  G.ringCy = mobile ? H - G.ringRo - 14 : H * 0.53;
  G.fineCy = H * (mobile ? 0.84 : 0.88);
  const st = document.documentElement.style;
  st.setProperty('--band-top', `${cy - h / 2}px`);
  st.setProperty('--band-h', `${h}px`);
  st.setProperty('--title-size', `${Math.round(Math.min(h * 0.17, W * (mobile ? 0.088 : 0.062)))}px`);
}
measure();

/** Piega: dato u (px lungo il nastro, 0 = centro schermo) restituisce l'ingrandimento prospettico in quel punto. */
function mag(u, bend) {
  const e = Math.max(0, (Math.abs(u) - G.u0) / (G.W / 2 - G.u0));
  const z = Math.min(G.zmax * bend * Math.pow(e, G.pow), G.zcap);
  return G.d / (G.d - z);
}

/* ---------- stato del nastro ---------- */
const T = { U: 0, bend: 0, ring: 0, ox: 0, oy: 0, scale: 1, intro: reducedMotion ? 1 : 0, alpha: reducedMotion ? 1 : 0 };
const S = { free: 0, vel: 0, dragging: false, tween: null, iScroll: 0, ringRot: 0, hoverRot: 0, hoverRotTarget: 0, current: -1, hoverK: -1, hiddenK: -1, zone: 'hero', q: 0 };
const spans = Array.from({ length: PANELS }, () => ({ on: false, l: 0, r: 0, mL: 1, mR: 1, uc: 0 }));

/* ---------- DOM generato dai dati ---------- */
const tagsRoot = $('.tags');
const tags = spans.map((_, k) => { const s = document.createElement('span'); s.textContent = `N. ${OBJECTS[k % N].n} · ${OBJECTS[k % N].type}`; tagsRoot.appendChild(s); return s; });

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
  return `
    <p class="label sheet__eyebrow"><span>N. ${o.n} / 05</span><span>${o.type}</span></p>
    <h2 class="sheet__name">${o.name}</h2>
    <div class="sheet__photo"><img src="${o.img}" alt="${o.alt}" width="688" height="1024"></div>
    <div class="sheet__detail" role="img" aria-label="${o.detailAlt}" data-depth="1"></div>
    <div class="sheet__body">
      <p class="sheet__desc">${o.text}</p>
      <dl class="specs">
        <div><dt>Materiale</dt><dd>${o.mat}</dd></div>
        <div><dt>Misure</dt><dd>${o.size}</dd></div>
        <div><dt>Prezzo</dt><dd>${o.price}</dd></div>
      </dl>
    </div>`;
}
function fillSheet(root, i) {
  const o = OBJECTS[i];
  root.innerHTML = sheetMarkup(o);
  root.dataset.index = i;
  const det = $('.sheet__detail', root);
  if (o.detail) { det.style.backgroundImage = `url(${o.detail})`; det.style.backgroundSize = 'cover'; det.style.backgroundPosition = 'center'; }
  else { const [size, ...pos] = o.zoom.split(' '); det.style.backgroundImage = `url(${o.img})`; det.style.backgroundSize = size; det.style.backgroundPosition = pos.join(' ') || '50%'; }
  const name = $('.sheet__name', root);
  root._chars = splitChars(name, o.name);
  root._photo = $('.sheet__photo', root);
  root._img = $('.sheet__photo img', root);
  root._detail = det;
  root._ink = o.ink;
}

const inlineSheet = $('.sheet--inline');
const overlay = $('.overlay');
const overlaySheet = $('.sheet--overlay');
const chipsRoot = $('.chips');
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
  btn.addEventListener('click', () => { ringFocus(i); openSheet(i, null); });
  $('.anello__list').appendChild(li);

  const fl = document.createElement('li');
  fl.innerHTML = `<button type="button"><img src="${o.img}" alt="${o.alt}" width="688" height="1024" loading="lazy"><span class="label">N. ${o.n} · ${o.name}</span></button>`;
  fl.firstChild.addEventListener('click', () => openSheet(i, null));
  $('.flat-row').appendChild(fl);
});

let inlineIndex = -1, inlineLocked = false;
function setInline(i, fromUser) {
  if (i === inlineIndex) return;
  if (fromUser) inlineLocked = true;
  inlineIndex = i;
  fillSheet(inlineSheet, i);
  $$('.chip', chipsRoot).forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
  if (fromUser && !reducedMotion) {
    gsap.from([inlineSheet._photo, inlineSheet._detail], { autoAlpha: 0, duration: 0.6, ease: 'power2.out', stagger: 0.08 });
    gsap.from($$('.sheet__body > *', inlineSheet), { y: 28, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05 });
    gsap.from(inlineSheet._chars, { yPercent: 105, duration: 0.8, ease: 'power4.out', stagger: 0.03 });
  }
}
setInline(0, false);

/* titoli con le lettere che prendono il colore del pannello che hanno dietro */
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
  if (!reducedMotion) gsap.from(nameChars, { yPercent: 105, duration: 0.6, ease: 'power4.out', stagger: 0.015 });
  capN.textContent = `${o.n} / 05`; capMat.textContent = o.short; capPrice.textContent = o.price;
  ticks.forEach((t, k) => t.classList.toggle('is-on', k === i));
  if (!inlineLocked) setInline(i, false);
}

/* ---------- WebGL ---------- */
const canvas = $('#gl');
let renderer = null, scene, camera, meshes = [];
const VERT = /* glsl */`
  uniform float uU, uU0, uHalfW, uZmax, uZcap, uPow, uBend, uRing, uL, uRingR, uScale, uHover;
  uniform vec2 uSize, uOffset, uRes;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float lift = 1.0 + 0.045 * uHover;
    float u = uU + position.x * uSize.x * lift;
    float y = position.y * uSize.y * lift;
    // nastro: piatto al centro, ai bordi viene verso la camera (la prospettiva lo allarga)
    float e = max(0.0, (abs(u) - uU0) / (uHalfW - uU0));
    float z = min(uZmax * uBend * pow(e, uPow), uZcap);
    vec3 rib = vec3(u, y, z);
    // anello piatto visto dall'alto: la coordinata lungo il nastro diventa un angolo
    float a = u / uL * 6.2831853;
    float r = uRingR + y * (6.2831853 * uRingR / uL);
    vec3 ring = vec3(sin(a) * r, cos(a) * r, 0.0);
    vec4 clip = projectionMatrix * viewMatrix * vec4(mix(rib, ring, uRing), 1.0);
    clip.xy *= uScale;
    clip.xy += vec2(uOffset.x, -uOffset.y) / uRes * 2.0 * clip.w;
    gl_Position = clip;
  }`;
const FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D uMap;
  uniform vec2 uSize, uPar;
  uniform float uRadius, uAlpha, uHover;
  varying vec2 vUv;
  void main() {
    // angoli arrotondati (distanza con segno in px del pannello)
    vec2 q = abs(vUv - 0.5) * uSize - (uSize * 0.5 - uRadius);
    float dist = length(max(q, 0.0)) - uRadius;
    float aa = max(fwidth(dist), 0.0001);
    float mask = 1.0 - smoothstep(-aa, aa, dist);
    // la fotografia sta un po' più in basso (in alto resta fondo pieno per il titolo) e scorre dentro il pannello
    vec2 st = (vUv - 0.5) / (1.04 + 0.05 * uHover) + 0.5 + vec2(uPar.x, 0.06 + uPar.y);
    vec3 col = texture2D(uMap, st).rgb;
    gl_FragColor = vec4(col, mask * uAlpha);
  }`;

function initGL(images) {
  if (noWebglForced) return false;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) { renderer = null; return false; }
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 1, 10000);
  const geo = new THREE.PlaneGeometry(1, 1, 40, 4);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = images.map((img) => {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.NoColorSpace;      // colori piatti: nessuna conversione, nessun tonemapping
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(8, maxAniso);
    t.needsUpdate = true;
    return t;
  });
  for (let k = 0; k < PANELS; k++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: {
        uMap: { value: textures[k % N] }, uU: { value: 0 }, uU0: { value: 1 }, uHalfW: { value: 2 }, uZmax: { value: 0 }, uZcap: { value: 0 }, uPow: { value: 2 },
        uBend: { value: 0 }, uRing: { value: 0 }, uL: { value: 1 }, uRingR: { value: 1 }, uScale: { value: 1 }, uHover: { value: 0 },
        uSize: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) },
        uPar: { value: new THREE.Vector2() }, uRadius: { value: 10 }, uAlpha: { value: 1 },
      },
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    scene.add(m); meshes.push(m);
  }
  resizeGL();
  return true;
}
function resizeGL() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(G.W, G.H, false);
  camera.aspect = G.W / G.H;
  camera.fov = 2 * Math.atan(G.H / 2 / G.d) * 180 / Math.PI;
  camera.position.set(0, 0, G.d);
  camera.updateProjectionMatrix();
  for (const m of meshes) {
    const u = m.material.uniforms;
    u.uU0.value = G.u0; u.uHalfW.value = G.W / 2; u.uZmax.value = G.zmax; u.uZcap.value = G.zcap; u.uPow.value = G.pow; u.uL.value = G.L; u.uRingR.value = G.ringR;
    u.uSize.value.set(G.w, G.h); u.uRes.value.set(G.W, G.H); u.uRadius.value = G.w * 0.065;
  }
}

/* ---------- scroll: metriche e zone ---------- */
const M = { nastroTop: 0, nastroEnd: 0, anelloTop: 0, anelloEnd: 0, schedaTop: 0, schedaH: 1 };
function metrics() {
  const top = (el) => el.getBoundingClientRect().top + window.scrollY;
  const nastro = $('#nastro'), anello = $('#anello'), scheda = $('#scheda');
  M.nastroTop = top(nastro); M.nastroEnd = M.nastroTop + nastro.offsetHeight - G.H;
  M.anelloTop = top(anello); M.anelloEnd = M.anelloTop + anello.offsetHeight - G.H;
  M.schedaTop = top(scheda); M.schedaH = scheda.offsetHeight;
}

/** Scroll della sezione pinnata: il nastro si ferma su ognuno dei cinque oggetti e riparte. */
function stepped(p) {
  const x = Math.min(p * N, N - 0.0001), k = Math.floor(x), t = x - k;
  return k + (k < N - 1 ? ease(span(t, 0.42, 1)) : 0);
}

/* ---------- interazione: trascinamento con inerzia, tocco, tastiera ---------- */
const pointer = createPointer();
let drag = null, sheetOpen = false, lenis = null;

function pickPanel(x, y) {
  if (T.ring > 0.02 || !renderer) return -1;
  const cy = G.H / 2 + T.oy;
  for (let k = 0; k < PANELS; k++) {
    const s = spans[k];
    if (!s.on || x < s.l || x > s.r) continue;
    const m = lerp(s.mL, s.mR, (x - s.l) / (s.r - s.l));
    if (Math.abs(y - cy) <= T.scale * G.h / 2 * m) return k;
  }
  return -1;
}
function panelRect(k) {
  const s = spans[k], cy = G.H / 2 + T.oy, hh = T.scale * G.h * (s.mL + s.mR) / 2;
  return { left: s.l, top: cy - hh / 2, width: s.r - s.l, height: hh };
}
function glideBy(px, then) {
  if (S.tween) S.tween.kill();
  S.vel = 0;
  const target = Math.round((S.free + px) / G.pitch) * G.pitch;
  S.tween = gsap.to(S, { free: target, duration: reducedMotion ? 0.01 : 0.9, ease: 'power3.inOut', onComplete: () => { S.tween = null; if (then) then(); } });
}
function centerPanel() { let best = 0; for (let k = 1; k < PANELS; k++) if (Math.abs(spans[k].uc) < Math.abs(spans[best].uc)) best = k; return best; }
function openCenter() { const k = centerPanel(); glideBy(spans[k].uc, () => requestAnimationFrame(() => openSheet(k % N, k))); }

$$('.drag-zone').forEach((zone) => {
  zone.addEventListener('pointerdown', (e) => {
    if (!renderer || sheetOpen || e.button > 0 || e.target.closest('button, a')) return;
    if (S.tween) { S.tween.kill(); S.tween = null; }
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, free0: S.free, lastX: e.clientX, lastT: performance.now(), moved: false, zone };
    S.vel = 0;
  });
});
window.addEventListener('pointermove', (e) => {
  if (drag && e.pointerId === drag.id) {
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true; S.dragging = true; document.documentElement.classList.add('is-dragging');
      try { drag.zone.setPointerCapture(drag.id); } catch (err) { /* puntatore già rilasciato */ }
    }
    if (drag.moved) {
      S.free = drag.free0 - dx / T.scale;
      const now = performance.now(), dt = Math.max(1, now - drag.lastT);
      S.vel = lerp(S.vel, -(e.clientX - drag.lastX) / dt * 1000, 0.5);
      drag.lastX = e.clientX; drag.lastT = now;
    }
    return;
  }
  if (finePointer && renderer && !sheetOpen) {
    const inZone = e.target.closest && e.target.closest('.drag-zone') && !e.target.closest('button, a');
    S.hoverK = inZone ? pickPanel(e.clientX, e.clientY) : -1;
    document.documentElement.classList.toggle('is-grab', !!inZone);
    if (cursorDot) cursorDot.classList.toggle('is-hover', S.hoverK >= 0 || !!(e.target.closest && e.target.closest('a, button')));
  }
}, { passive: true });
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  S.dragging = false; document.documentElement.classList.remove('is-dragging');
  if (e.type === 'pointercancel') return;
  if (!d.moved) {
    const k = pickPanel(e.clientX, e.clientY);
    if (k < 0) return;
    if (Math.abs(spans[k].uc) < G.pitch * 0.5 && S.zone !== 'fine') glideBy(spans[k].uc, () => requestAnimationFrame(() => openSheet(k % N, k)));
    else glideBy(spans[k].uc);
  } else if (performance.now() - d.lastT > 80) S.vel = 0;
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

$$('[data-step]').forEach((b) => b.addEventListener('click', () => glideBy(G.pitch * Number(b.dataset.step))));
$('[data-open]').addEventListener('click', openCenter);
$('.nastro__pin').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') glideBy(G.pitch); else if (e.key === 'ArrowLeft') glideBy(-G.pitch);
});

/* anello: porta davanti l'oggetto scelto dall'elenco */
function ringFocus(i) {
  if (!renderer) return;
  const aT = G.mobile ? 0 : -Math.PI / 2;
  const base = G.pitch * S.iScroll + S.free + S.ringRot;
  const want = i * G.pitch - aT / (Math.PI * 2) * G.L;
  S.hoverRotTarget = S.hoverRot + wrap(want - (base + S.hoverRot), G.pitch * N);
  S.ringPick = i;
}

/* ---------- scheda a tutto schermo ---------- */
let lastFocus = null, openFrom = -1;
function openSheet(i, k) {
  if (sheetOpen) return;
  sheetOpen = true; lastFocus = document.activeElement; openFrom = k;
  fillSheet(overlaySheet, i);
  overlay.hidden = false; overlay.scrollTop = 0;
  if (lenis) lenis.stop();
  S.hoverK = -1;
  const photo = overlaySheet._photo, bg = $('.overlay__bg'), closeBtn = $('.overlay__close');
  const others = [$('.sheet__eyebrow', overlaySheet), ...$$('.sheet__body > *', overlaySheet), closeBtn];
  gsap.set([overlay, bg, photo, overlaySheet._detail, ...others], { clearProps: 'opacity,visibility' });
  gsap.set([photo, ...others], { clearProps: 'transform' });
  closeBtn.focus({ preventScroll: true });
  if (reducedMotion) return;
  const fr = photo.getBoundingClientRect();
  if (k != null && k >= 0 && renderer) {
    const r = panelRect(k);
    S.hiddenK = k;
    gsap.fromTo(photo, { x: r.left + r.width / 2 - (fr.left + fr.width / 2), y: r.top + r.height / 2 - (fr.top + fr.height / 2), scale: r.width / fr.width },
      { x: 0, y: 0, scale: 1, duration: 1.05, ease: 'expo.inOut' });
    gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: 'power2.out', delay: 0.1 });
  } else {
    gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    gsap.from(photo, { yPercent: 12, autoAlpha: 0, duration: 0.9, ease: 'power3.out' });
  }
  gsap.from(overlaySheet._chars, { yPercent: 105, duration: 0.9, ease: 'power4.out', stagger: 0.04, delay: 0.45 });
  gsap.from(others, { y: 30, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05, delay: 0.55 });
  gsap.from(overlaySheet._detail, { autoAlpha: 0, duration: 0.6, ease: 'power2.out', delay: 0.75 });
}
function closeSheet() {
  if (!sheetOpen) return;
  const done = () => {
    overlay.hidden = true; sheetOpen = false; S.hiddenK = -1;
    if (lenis) lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  if (reducedMotion) return done();
  const photo = overlaySheet._photo;
  overlay.scrollTop = 0;
  const others = [overlaySheet._detail, $('.sheet__eyebrow', overlaySheet), $('.sheet__name', overlaySheet), ...$$('.sheet__body > *', overlaySheet), $('.overlay__close')];
  gsap.to(others, { autoAlpha: 0, duration: 0.25 });
  if (openFrom != null && openFrom >= 0 && renderer && spans[openFrom].on) {
    const fr = photo.getBoundingClientRect(), r = panelRect(openFrom);
    gsap.to($('.overlay__bg'), { opacity: 0, duration: 0.45, delay: 0.25 });
    gsap.to(photo, { x: r.left + r.width / 2 - (fr.left + fr.width / 2), y: r.top + r.height / 2 - (fr.top + fr.height / 2), scale: r.width / fr.width, duration: 0.75, ease: 'expo.inOut', onComplete: done });
  } else gsap.to(overlay, { autoAlpha: 0, duration: 0.4, onComplete: done });
}
$('.overlay__close').addEventListener('click', closeSheet);
window.addEventListener('keydown', (e) => {
  if (!sheetOpen) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab') { e.preventDefault(); $('.overlay__close').focus(); }   // un solo controllo nella scheda
});

/* ---------- colore delle lettere ---------- */
function inkAt(x, y) {
  const k = pickPanel(x, y);
  return k >= 0 && k !== S.hiddenK ? OBJECTS[k % N].ink : INK;
}
function paint(chars, fn) {
  for (const c of chars) {
    const r = c.getBoundingClientRect();
    const col = fn(r.left + r.width / 2, r.top + r.height / 2);
    if (c._ink !== col) { c._ink = col; c.style.color = col; }
  }
}
function paintSheet(root) {
  if (!root._photo) return;
  const pr = root._photo.getBoundingClientRect();
  if (pr.bottom < 0 || pr.top > G.H) return;
  // la lettera prende il colore solo se sta sulla fotografia anche con la parte bassa (resta leggibile sul grigio)
  const hh = root._chars[0] ? root._chars[0].getBoundingClientRect().height * 0.3 : 0;
  paint(root._chars, (x, y) => (x > pr.left && x < pr.right && y > pr.top && y + hh < pr.bottom ? root._ink : INK));
}

/* ---------- ciclo ---------- */
let cursorDot = null;
const heroFoot = $('.hero__foot'), nastroFoot = $('.nastro__foot'), anelloCopy = $('.anello__copy');
let last = performance.now();
function frame() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  const y = window.scrollY, H = G.H;

  // zona
  let ring = 0, bend = T.intro, scale = 1, ox = 0, oy = G.cy - H / 2, q = 0, m = 0;
  if (y < M.anelloTop - H) {
    oy -= Math.max(0, y - M.nastroEnd);
    S.zone = y < H * 0.3 ? 'hero' : 'nastro';
  } else {
    q = clamp((y - M.anelloTop) / Math.max(1, M.anelloEnd - M.anelloTop));
    m = ease(span(q, 0.7, 1));
    ring = 1 - m; scale = lerp(1, 1.12, m); bend = lerp(1, 1.35, m);
    ox = lerp(G.ringCx - G.W / 2, 0, m);
    oy = lerp(G.ringCy - H / 2 + Math.max(0, M.anelloTop - y), G.fineCy - H / 2, m);
    S.zone = m > 0.98 ? 'fine' : 'anello';
  }
  S.q = q;
  S.ringRot = q * G.L * 0.45;

  // moto libero: trascinamento, inerzia, deriva nell'hero e nel finale, aggancio al pannello più vicino altrove
  if (!S.dragging && !S.tween) {
    const drift = !reducedMotion && !sheetOpen && (S.zone === 'hero' || S.zone === 'fine');
    S.free += S.vel * dt;
    if (drift) S.vel = lerp(S.vel, G.pitch * 0.11, 1 - Math.exp(-dt * 1.6));
    else {
      S.vel *= Math.exp(-dt * 3.2);
      if (Math.abs(S.vel) < G.pitch * 0.6) S.free = lerp(S.free, Math.round(S.free / G.pitch) * G.pitch, 1 - Math.exp(-dt * 5));
    }
  }
  S.hoverRot = lerp(S.hoverRot, S.hoverRotTarget, 1 - Math.exp(-dt * 4));

  T.ring = ring; T.bend = bend; T.scale = scale;
  T.ox = ox - pointer.sx * (ring > 0.5 ? 14 : 9);
  T.oy = oy - pointer.sy * 7;
  T.U = G.pitch * S.iScroll + S.free + S.ringRot + S.hoverRot;

  // pannelli: posizione lungo il nastro e impronta sullo schermo
  const cx = G.W / 2 + T.ox;
  let best = 0, bestD = Infinity;
  for (let k = 0; k < PANELS; k++) {
    const uc = wrap(k * G.pitch - T.U, G.L), s = spans[k];
    s.uc = uc;
    const a = uc - G.w / 2, b = uc + G.w / 2;
    s.on = Math.abs(uc) - G.w / 2 < G.W * 0.5;
    s.mL = mag(a, T.bend); s.mR = mag(b, T.bend);
    s.l = cx + T.scale * a * s.mL; s.r = cx + T.scale * b * s.mR;
    if (Math.abs(uc) < bestD) { bestD = Math.abs(uc); best = k; }
  }
  if (ring < 0.5) setCurrent(best % N);

  if (renderer) {
    const visible = T.alpha > 0.001 && (ring > 0.001 || (oy > -H * 1.2 && !(sheetOpen && S.hiddenK < 0 && !gsap.isTweening(overlaySheet._photo))));
    if (visible) {
      for (let k = 0; k < PANELS; k++) {
        const mesh = meshes[k], u = mesh.material.uniforms, s = spans[k];
        mesh.visible = (ring > 0.001 || s.on) && k !== S.hiddenK;
        if (!mesh.visible) continue;
        const hov = ring > 0.5 ? (S.ringPick === k % N && S.zone === 'anello' ? 1 : 0) : (S.hoverK === k ? 1 : 0);
        u.uHover.value = lerp(u.uHover.value, hov, 1 - Math.exp(-dt * 9));
        u.uU.value = s.uc; u.uBend.value = T.bend; u.uRing.value = ring; u.uScale.value = T.scale;
        u.uOffset.value.set(T.ox, T.oy);
        u.uPar.value.set(clamp(s.uc / G.W, -1, 1) * -0.035 * (1 - ring) - pointer.sx * 0.012, pointer.sy * 0.008);
        u.uAlpha.value = T.alpha;
      }
      renderer.render(scene, camera);
      canvas._clear = false;
    } else if (!canvas._clear) { renderer.clear(); canvas._clear = true; }

    // etichette sui pannelli (piano davanti: si muovono più del nastro)
    const cyS = G.H / 2 + T.oy;
    for (let k = 0; k < PANELS; k++) {
      const s = spans[k], el = tags[k];
      const o = ring < 0.01 && s.on && k !== S.hiddenK && !sheetOpen ? T.alpha * (1 - span(Math.abs(s.uc), G.u0 * 0.95, G.u0 * 1.35)) : 0;
      if (o <= 0.01) { if (el._o !== 0) { el._o = 0; el.style.opacity = 0; } continue; }
      el._o = o; el.style.opacity = o.toFixed(2);
      el.style.transform = `translate3d(${(s.l + 2 + pointer.sx * 8).toFixed(1)}px, ${(cyS - T.scale * G.h / 2 * s.mL - 22 + pointer.sy * 6).toFixed(1)}px, 0)`;
    }

    // titoli
    if (y < H * 1.1) paint(heroChars, inkAt);
    if (y > H * 0.2 && y < M.nastroEnd + H) paint(nameChars, inkAt);
  }

  // interfaccia legata allo scroll (solo opacità)
  heroFoot.style.opacity = (1 - span(y / H, 0.02, 0.22)).toFixed(3);
  const ui = span(y, M.nastroTop - H * 0.25, M.nastroTop);
  nameEl.style.opacity = ui.toFixed(3); nastroFoot.style.opacity = ui.toFixed(3);
  nastroFoot.style.visibility = ui < 0.05 ? 'hidden' : 'visible';
  if (renderer) {
    const ao = 1 - span(q, 0.66, 0.78);
    anelloCopy.style.opacity = ao.toFixed(3);
    anelloCopy.style.visibility = ao < 0.05 ? 'hidden' : 'visible';
  }

  // schede: la fotografia scorre più del testo, il dettaglio più della fotografia
  const sp = (y + H - M.schedaTop) / (M.schedaH + H);
  if (sp > 0 && sp < 1) {
    if (!reducedMotion) {
      const k = G.mobile ? 0.35 : 1;
      inlineSheet._photo.style.transform = `translate3d(0, ${((0.5 - sp) * H * 0.16 * k).toFixed(1)}px, 0)`;
      inlineSheet._img.style.transform = `translate3d(${(pointer.sx * -8).toFixed(1)}px, ${(pointer.sy * -6).toFixed(1)}px, 0) scale(1.06)`;
      inlineSheet._detail.style.transform = `translate3d(${(pointer.sx * 22 * k).toFixed(1)}px, ${((0.5 - sp) * H * 0.42 * k + pointer.sy * 16).toFixed(1)}px, 0) rotate(-5deg)`;
    }
    paintSheet(inlineSheet);
  }
  if (sheetOpen) {
    if (!reducedMotion && overlaySheet._img) {
      overlaySheet._img.style.transform = `translate3d(${(pointer.sx * -10).toFixed(1)}px, ${(pointer.sy * -8).toFixed(1)}px, 0) scale(1.06)`;
      overlaySheet._detail.style.transform = `translate3d(${(pointer.sx * 24).toFixed(1)}px, ${(pointer.sy * 18).toFixed(1)}px, 0) rotate(-5deg)`;
    }
    paintSheet(overlaySheet);
  }
}

/* ---------- avvio ---------- */
const images = OBJECTS.map((o) => preload(o.img));
boot(images, {
  onReady: async () => {
    const imgs = await Promise.all(images);
    const ok = imgs.every(Boolean) && initGL(imgs);
    if (!ok) document.documentElement.classList.add('no-webgl');
    lenis = smoothScroll();
    cursorDot = customCursor();
    autoReveal();
    progress('#nastro', (p) => { S.iScroll = stepped(p); });
    ScrollTrigger.addEventListener('refresh', metrics);
    metrics();
    setCurrent(0);
    gsap.ticker.add(frame);
    window.addEventListener('resize', () => { measure(); resizeGL(); metrics(); });
    ScrollTrigger.refresh();
    if (!reducedMotion) {
      // ingresso: il nastro arriva piatto e veloce, poi si piega e rallenta fino alla deriva
      S.vel = G.pitch * 3.2;
      gsap.to(T, { alpha: 1, duration: 0.5, ease: 'power1.out' });
      gsap.to(T, { intro: 1, duration: 1.7, ease: 'expo.out', delay: 0.1 });
      gsap.from(heroChars, { yPercent: 105, duration: 1, ease: 'power4.out', stagger: 0.022, delay: 0.25 });
      gsap.from(heroFoot.children, { y: 24, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.7 });
    }
  },
});
