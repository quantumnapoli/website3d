// Two Buttons — The Loft. Lo studio come plastico 3D navigabile: ogni area è una pagina del sito.
// Navigazione libera come nell'esempio pmndrs (CameraControls): trascina per ruotare, rotella/pinch per avvicinarti,
// tasto destro o due dita per spostarti, doppio clic per andare in un punto, WASD o "Walk" per camminare dentro il loft.
// Click su un'area (o sul suo segnaposto, o dal menu) → la camera vola lì e partono le interazioni dell'area.
// Il biliardo si gioca davvero, il bar prepara cocktail (ed è il contatto), la console apre il mixer vero,
// e tenendo premuto lo schermo di Massimo (o lo storyboard di Guglielmo) escono i loro ricordi.
import * as THREE from 'three';
import { gsap, ScrollTrigger, createStage, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion, isMobile } from './_shared/engine/core.js';
import { quality, adaptiveDPR } from './_shared/engine/immersive/perf.js';
import { fontsReady } from './_shared/engine/immersive/typography.js';
import { buildLoft, COLORS, XL, XR, ZONE_DX } from './loft.js';
import { createHolo } from './holo.js';
import { codeScreen, previewScreen, workScreen, crtScreen, identScreen, SCREEN } from './screens.js';
import { createPipeline } from './post.js';
import { createRig } from './controls.js';
import { createBilliards } from './billiards.js';
import { createBar, DRINKS } from './cocktail.js';
import { createBarman } from './barman.js';
import { INGREDIENTS } from './models/bar.js';
import * as sfx from './sound.js';
import { loadSamples } from './samples.js';
import * as lsfx from './loftsfx.js';
import { createMusic } from './music.js';
import { createWorlds } from './world.js';
import { createPinball, PRIZE } from './pinball.js';
import { createGuglielmo } from './guglielmo.js';
import { createMassimo } from './massimo.js';
import { createPeopleCards } from './peoplecards.js';
import { t as tx, translateDom } from './i18n.js';

// l'HTML nasce in italiano: in inglese lo si traduce prima di leggere qualsiasi testo dalla pagina
translateDom();

/* ---------------- dati ---------------- */
const STOPS = [
  { id: 'intro', label: tx('Il loft'), pos: [4.2, 10.8, 19.5], look: [0.2, 0.9, -0.6], fov: 30, panel: 0 },
  { id: 'mind', label: tx('La mente'), pos: [-3.3, 2.75, 4.6], look: [-7.0, 1.0, 1.4], fov: 38, panel: 1 },
  { id: 'make', label: tx('Cosa facciamo'), pos: [-2.75, 2.0, -0.75], look: [-4.95, 1.6, -3.75], fov: 40, panel: 1, m: { pos: [-3.05, 2.2, -0.75], look: [-4.75, 1.72, -3.65], fov: 56 } },
  { id: 'strategy', label: tx('La strategia'), pos: [2.9, 2.15, 1.7], look: [-0.35, 1.5, -4.3], fov: 40, panel: 1, m: { pos: [0.9, 2.6, 4.3], fov: 52 } },
  { id: 'work', label: 'Portfolio', pos: [4.9, 2.35, 2.5], look: [5.75, 1.75, -5.3], fov: 40, panel: 1, m: { pos: [4.75, 2.6, 2.35], fov: 62 } },
  { id: 'lab', label: tx('Esperimenti'), pos: null, look: null, fov: 44, panel: 1 },
  { id: 'method', label: tx('Il metodo'), pos: [5.75, 3.6, 7.0], look: [5.15, 0.62, 3.2], fov: 40, panel: 1, m: { pos: [6.36, 4.8, 8.7], look: [5.58, 0.62, 3.2], fov: 62 } },
  { id: 'bar', label: tx('Il bar'), pos: [-8.4, 4.1, 8.9], look: [-6.9, 1.2, 3.2], fov: 42, panel: 1, m: { pos: [-4.7, 5.6, 12.4], look: [-4.7, 0.3, 3.4], fov: 62 } },
  { id: 'end', label: tx('Parliamone'), pos: [-10.2, 12.6, 14.2], look: [0.6, 0.2, -0.9], fov: 30, panel: 0 },
];
// le aree lungo i muri si sono spostate con il loro muro (loft.js ZONE_DX): le pose della camera le seguono
for (const s of STOPS) {
  const d = ZONE_DX[s.id];
  if (!d) continue;
  for (const v of [s.pos, s.look, s.m?.pos, s.m?.look]) if (v) v[0] += d;
}
// la vista d'insieme guarda il centro della pianta nuova
STOPS[0].look[0] = (XL + XR) / 2 + 0.2; STOPS[0].pos[0] += (XL + XR) / 2;
STOPS[STOPS.length - 1].look[0] = (XL + XR) / 2 + 0.6;
const N = STOPS.length;
const IDX = Object.fromEntries(STOPS.map((s, i) => [s.id, i]));
// le aree numerate, nell'ordine del percorso della mappa di caricamento: tasti 1-9 su desktop, menu, segnaposto ed
// etichette su ogni schermo. Il bagno e la console non hanno un pannello: stanno dentro Cosa facciamo e il bar
const AREAS = ['mind', 'bath', 'make', 'strategy', 'work', 'lab', 'method', 'dj', 'bar'];
const AREA_N = Object.fromEntries(AREAS.map((id, k) => [id, k + 1]));
const AREA_LABEL = { bath: tx('Il bagno'), dj: tx('La console') };

const CATS = [
  { key: 'product', name: tx('Esperienze di prodotto'), text: tx('Trasformiamo i prodotti nei protagonisti di esperienze da esplorare, capire e desiderare.') },
  { key: 'brand', name: tx('Esperienze di brand'), text: tx('Diamo vita all’identità di un brand con mondi digitali riconoscibili e coinvolgenti.') },
  { key: 'cultural', name: tx('Esperienze culturali'), text: tx('Nuovi modi di raccontare luoghi, musei, opere d’arte, patrimonio culturale e mostre.') },
  { key: 'digital', name: tx('Attivazioni digitali'), text: tx('Esperienze costruite per campagne, eventi, lanci e iniziative speciali, pensate per far parlare di sé.') },
];
const STEPS = [[tx('Attrarre.'), tx('Catturare l’attenzione.')], [tx('Coinvolgere.'), tx('Trasformare la curiosità in coinvolgimento.')], [tx('Ricordare.'), tx('Lasciare un segno che resta.')], [tx('Agire.'), tx('Spingere all’azione.')]];
const WORK = [
  { name: 'Ecohome Specialist', kind: tx('Sito online'), url: 'https://www.ecohomespecialist.it/', domain: 'ecohomespecialist.it', cover: 'media/work/ecohome.webp', video: 'media/work/ecohome.mp4' },
  { name: 'Speaqi Guides', kind: tx('Sito online'), url: 'https://guides.speaqi.com/', domain: 'guides.speaqi.com', cover: 'media/work/speaqi.webp', video: 'media/work/speaqi.mp4' },
  { name: 'Futura Dischi', kind: tx('Sito online'), url: 'https://futuradischi.it/', domain: 'futuradischi.it', cover: 'media/work/futuradischi.webp', video: 'media/work/futuradischi.mp4' },
  { name: 'Studio Crom Animation', kind: tx('Sito online'), url: 'https://www.studiocromanimation.com/', domain: 'studiocromanimation.com', cover: 'media/work/studiocrom.webp', video: 'media/work/studiocrom.mp4' },
  { name: 'Ileven', kind: tx('Sito online'), url: 'https://ileven.it', domain: 'ileven.it', cover: 'media/work/ileven.webp', video: 'media/work/ileven.mp4' },
];
const LAB = [
  { name: 'Gravity', kind: 'Zero-G showroom', url: 'https://gravity-zero-g-showroom.netlify.app/', domain: 'gravity-zero-g-showroom.netlify.app', cover: 'media/work/gravity.webp', video: 'media/work/gravity.mp4' },
  { name: 'Wild Hop', kind: tx('Birrificio artigianale · Brand di fantasia'), url: 'https://wildhop-3d-concept.netlify.app/', domain: 'wildhop-3d-concept.netlify.app', cover: 'media/work/wildhop.webp', video: 'media/work/wildhop.mp4' },
  { name: 'Stadio Maradona', kind: tx('Stadio · Napoli'), url: 'https://stadio-maradona-3d-concept.netlify.app/', domain: 'stadio-maradona-3d-concept.netlify.app', cover: 'media/work/maradona.webp', video: 'media/work/maradona.mp4' },
  { name: 'Anyma', kind: tx('Concept 3D'), url: 'https://anyma-3d-concept.netlify.app/', domain: 'anyma-3d-concept.netlify.app', cover: 'media/work/anyma.webp', video: 'media/work/anyma.mp4' },
  { name: 'Emanuele Esposito', kind: 'Concept', url: 'https://emanueleesposito-concept.netlify.app/', domain: 'emanueleesposito-concept.netlify.app', cover: 'media/work/esposito.webp', video: 'media/work/esposito.mp4' },
  { name: 'Testudo Guscio', kind: 'Concept', url: 'https://testudo-guscio.netlify.app/', domain: 'testudo-guscio.netlify.app', cover: 'media/work/testudo.webp' },
  { name: 'Immersive Concepts', kind: tx('Concept immersivo'), url: 'https://immersive-10-concepts.netlify.app/', domain: 'immersive-10-concepts.netlify.app', cover: 'media/work/immersive.webp', video: 'media/work/immersive.mp4' },
];

/* ---------------- utilità ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth01 = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const smooth = (t) => t * t * (3 - 2 * t);
const pad = (n) => String(n).padStart(2, '0');
const root = document.documentElement;

/* ---------------- testi del pannello (riempiti da JS dai dati sopra) ---------------- */
function fillLists() {
  const mkList = (sel, list) => { const ol = $(sel); if (!ol) return; ol.innerHTML = list.map((w) => `<li><a href="${w.url}" target="_blank" rel="noopener">${w.name}</a> <span>${w.kind}</span></li>`).join(''); };
  mkList('.js-work-list', WORK);
  mkList('.js-lab-list', LAB);
}

/* ======================================================================================= */
// interfaccia di test comune ai siti immersivi (scripts/shots-p.mjs, scripts/check-immersive.mjs)
let readyResolve;
const exp = { ready: new Promise((r) => { readyResolve = r; }), timeline: { beats: STOPS.map((s, i) => ({ id: s.id, start: i / (N - 1), end: i / (N - 1) })) }, seek: () => {} };
window.__exp = exp;

// la musica sintetizzata (la stessa del sito 2Buttons): il bottone Suono la accende e spegne, il mixer è la console DJ nel loft
const bgm = createMusic({ sfx, isMobile });
// dispositivo leggero: telefono o tablet a tocco (anche dentro i browser delle app, come Instagram): profilo di render più snello
const lite = isMobile || window.matchMedia('(hover: none) and (pointer: coarse)').matches;
// telefono: percorso guidato (venticinquesima richiesta). Da una tappa all'altra si passa scorrendo col dito, la
// camera la porta il sito (niente orbita, zoom, due dita, doppio tocco, Cammina) e un tocco sulla scena, dovunque
// cada, fa l'azione di quella tappa. ?free rimette i controlli liberi sul telefono; ?guided accende il percorso anche
// sul computer (per le prove)
const QS0 = new URLSearchParams(location.search);
const GUIDED = QS0.has('guided') || (lite && !QS0.has('free'));
root.classList.toggle('is-guided', GUIDED);

async function start() {
  fillLists();
  sfx.setupToggle($('.js-sound'));
  const loader = $('.loader');
  const pct = $('[data-loader-pct]');
  const lbs = $$('.lb');
  const tagEl = $('.js-loader-tag');
  // la pianta del loft si disegna col caricamento, le due barre corrono in basso; in alto, cosa si sta accendendo
  const TAGS = [[0, tx('Apriamo lo studio')], [0.2, tx('Accendiamo le lampade')], [0.42, tx('Prepariamo il biliardo')], [0.6, tx('Piantiamo il parco')], [0.75, tx('Mettiamo in fresco il gin')], [0.88, tx('Accendiamo la sala giochi')]];
  // la traccia: distanza percorsa (in metri veri della pianta), tempo dall'apertura, tappe toccate; la testa sta
  // sul punto raggiunto
  const stats = $('.loader__stats'), route = $('.js-route'), head = $('.js-route-head');
  const RT = stats ? { total: +stats.dataset.routeTotal, stops: stats.dataset.routeStops.split(',').map(Number), len: route?.getTotalLength?.() || 0, t0: performance.now(), v: 0 } : null;
  const stDist = $('.js-st-dist'), stTime = $('.js-st-time'), stStops = $('.js-st-stops');
  const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const drawRoute = () => {
    if (!RT) return;
    const v = RT.v;
    loader.style.setProperty('--p', v.toFixed(4));
    if (route && head && RT.len) { const q = route.getPointAtLength(v * RT.len); head.setAttribute('cx', q.x.toFixed(2)); head.setAttribute('cy', q.y.toFixed(2)); }
    if (stDist) stDist.textContent = (v * RT.total).toFixed(1).replace('.', document.documentElement.lang === 'en' ? '.' : ',');
    if (stStops) stStops.textContent = String(RT.stops.filter((f) => f <= v + 0.002).length);
  };
  if (RT && stTime) { const tick = () => { if (!document.body.contains(stTime) || loader.classList.contains('is-loaded')) return; stTime.textContent = fmtT((performance.now() - RT.t0) / 1000); setTimeout(tick, 250); }; tick(); }
  const progress = (v) => {
    if (loader && RT) { RT.v = v; drawRoute(); } // subito: mentre si carica il thread è occupato e un'animazione resterebbe indietro
    else if (loader) loader.style.setProperty('--p', v.toFixed(3));
    if (pct) pct.textContent = pad(Math.round(v * 100));
    if (tagEl) { const t = TAGS.filter(([k]) => v >= k).pop()[1]; if (tagEl.textContent !== t) tagEl.textContent = t; }
  };
  const reveal = () => {
    root.classList.add('is-ready');
    if (loader) gsap.to(loader, { autoAlpha: 0, duration: reducedMotion ? 0.01 : 0.8, ease: 'power2.inOut', delay: 0.15, onComplete: () => loader.remove() });
  };
  // la porta: a caricamento finito si entra con un gesto (con o senza suono). Il gesto sblocca l'audio del browser,
  // così da subito suona tutto. Nei test automatici (webdriver) si entra da soli, in silenzio.
  const enterGate = () => new Promise((resolve) => {
    const wrap = $('.js-enter-wrap');
    if (!loader || !wrap || navigator.webdriver || new URLSearchParams(location.search).has('enter')) { reveal(); resolve(); return; }
    loader.classList.add('is-loaded');
    if (tagEl) tagEl.textContent = tx('Il loft è pronto');
    wrap.hidden = false;
    $('.js-enter', wrap).focus();
    $$('.js-enter', wrap).forEach((b) => b.addEventListener('click', () => {
      const on = b.dataset.sound === 'on';
      if (on !== sfx.isOn()) sfx.setEnabled(on); else sfx.unlock();
      setTimeout(() => { lsfx.success(); }, 60);
      // entrando col suono parte la musica del loft (si regola e si spegne dalla console DJ)
      if (on && intro.want) intro.music = true; // con l'intro da film la musica aspetta l'atterraggio
      else if (on) setTimeout(() => { if (sfx.isOn() && !bgm.state().playing) bgm.play(); }, 1400);
      root.classList.add('is-ready');
      if (reducedMotion) { loader.remove(); resolve(); return; }
      // uscita piatta: la barra rossa e poi la blu salgono a coprire tutto, poi il sipario scorre via verso l'alto
      const red = lbs.find((x) => x.classList.contains('lb--red')), blue = lbs.find((x) => x.classList.contains('lb--blue'));
      const out = gsap.timeline({ onComplete: () => loader.remove() });
      out.set(lbs, { transform: 'none', transformOrigin: '50% 100%' })
        .to(red, { height: '100%', duration: 0.55, ease: 'expo.inOut' }, 0)
        .to(blue, { bottom: 0, height: '100%', duration: 0.55, ease: 'expo.inOut' }, 0.16)
        .to(loader, { yPercent: -100, duration: 0.75, ease: 'expo.inOut' }, 0.78);
      setTimeout(resolve, 760);
    }, { once: true }));
  });

  const track = $('.track');
  if (!webglAvailable()) {
    // senza WebGL la pagina torna un documento che scorre
    track.style.height = `${N * 100}svh`;
    smoothScroll();
    noWebGLFallback();
    ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom' });
    await fontsReady(['400 16px Display', '700 16px Display', '400 16px Fustat']);
    progress(1); reveal();
    readyResolve();
    return;
  }

  root.classList.add('is-free'); // la pagina non scorre: rotella e dita muovono la camera
  await fontsReady(['400 120px Display', '400 40px Display', '700 220px Display', '400 16px Fustat', '600 16px Fustat']);
  progress(0.1);
  const stage = createStage({ fov: 30, near: 0.1, far: 120, clearColor: 0xdcdbe4, clearAlpha: 1, exposure: 1.0, toneMapping: THREE.NeutralToneMapping, dprMax: 1.5 });
  stage.setActive(false); // il render lo fa la catena di post-processing
  const { renderer, scene, camera } = stage;
  // senza GPU (rendering software) si parte leggeri; ?q=high|mid|low forza un livello
  {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    const forced = new URLSearchParams(location.search).get('q');
    if (['high', 'mid', 'low'].includes(forced)) quality.tier = forced;
    else if (/swiftshader|llvmpipe|software|basic render/i.test(name)) quality.tier = 'low';
    else quality.tier = lite ? 'mid' : 'high'; // con una GPU vera si parte dalla qualità piena: prima la definizione
    quality.shadows = quality.tier !== 'low';
  }
  renderer.shadowMap.enabled = quality.shadows !== false;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  // densità di pixel: nativa (fino a 2× sui Retina). Scende solo sotto i 30 fps e mai sotto 1.5× su Retina:
  // il loft deve restare nitido, anche a costo di qualche fotogramma
  const nativeDpr = Math.min(window.devicePixelRatio || 1, 2);
  // sul telefono si parte dalla qualità piena: densità fino a 2× (prima 1.6×, e l'immagine era morbida). La abbassa,
  // in pochi scalini, la stessa scala di qualità che spegne gli effetti (più sotto), solo se il telefono non ce la fa;
  // quando torna largo la scala riprova il gradino sopra (vedi adapt)
  const phone = lite && quality.tier !== 'low';
  const phoneDpr = [Math.min(nativeDpr, 2), Math.min(nativeDpr, 1.6), Math.min(nativeDpr, 1.3), Math.min(nativeDpr, 1)];
  const setDpr = (v) => {
    if (Math.abs(renderer.getPixelRatio() - v) < 0.01) return;
    renderer.setPixelRatio(v); renderer.setSize(innerWidth, innerHeight, false);
  };
  if (phone) renderer.setPixelRatio(phoneDpr[0]);
  else if (quality.tier === 'low') adaptiveDPR(stage, { min: 0.5, max: 1 });
  else adaptiveDPR(stage, { min: Math.min(nativeDpr, nativeDpr >= 2 ? 1.5 : 1), max: nativeDpr, targetMs: 33 });
  progress(0.2);

  const loft = await buildLoft({ stage, quality, isMobile: lite, progress: (v) => progress(0.2 + v * 0.65) });
  const Z = loft.zones;
  const lens = createPipeline(renderer, scene, camera, { tier: quality.tier, mobile: lite });
  // filtro anisotropico al massimo su tutte le texture: pavimento e pareti restano definiti anche di sbieco
  {
    // su telefono 4×: a 16× ogni pixel di pavimento visto di sbieco costa fino a 16 letture di texture
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), lite ? 4 : 16);
    scene.traverse((o) => {
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'emissiveMap', 'aoMap']) if (m[k] && m[k].anisotropy < maxAniso) { m[k].anisotropy = maxAniso; m[k].needsUpdate = true; }
    });
  }
  window.__loftStats = loft.stats;

  // ologramma sopra il plinto
  const holo = createHolo({ count: Math.round(4200 * quality.particles) + 600 });
  holo.group.position.copy(Z.make.holoAt);
  loft.root.add(holo.group);

  // schermi (su telefono canvas a risoluzione semplice: vedi screens.js)
  if (lite) { SCREEN.scale = 1; SCREEN.aniso = 4; }
  const code = await codeScreen();
  const preview = previewScreen();
  const scrMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  Z.mind.monitors[0].material = scrMat(code.texture);
  Z.mind.monitors[1].material = scrMat(preview.texture);
  const ws = workScreen(renderer);
  Z.work.screen.material = ws.material;
  // il monitor della scrivania di montaggio: la sigla Two Buttons in loop
  const ident = identScreen();
  Z.work.editMonitor.material = new THREE.MeshBasicMaterial({ map: ident.texture, toneMapped: false });
  const crt = crtScreen();
  Z.lab.crt.material = crt.material;
  progress(0.9);

  // posa della camera per il cabinato, ricavata dalla sua posizione (il flipper resta a destra)
  {
    const a = Z.lab.arcade.getWorldPosition(new THREE.Vector3()), f = Z.lab.fwd;
    STOPS[IDX.lab].pos = [a.x + f.x * 3.7, 2.15, a.z + 1.45];
    STOPS[IDX.lab].look = [a.x + f.x * 0.15, 1.45, a.z + 0.5];
  }

  /* ---------------- pose della camera, adattate allo schermo ---------------- */
  const poses = STOPS.map(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30 }));
  const L = XL - 0.3, R = XR + 0.3;
  const fitPts = [[L, 0, -5.8], [R, 0, -5.8], [L, 4.2, -5.8], [R, 4.2, -5.8], [L, -0.6, 3.5], [R, -0.6, 3.5], [XL + 2, -0.6, 5.6], [XR - 2, -0.6, 5.6], [L, 4.2, 3.5], [R, 4.2, 3.5]].map((p) => new THREE.Vector3(...p));
  const probe = new THREE.PerspectiveCamera();
  const UP = new THREE.Vector3(0, 1, 0);
  function computePoses() {
    const W = innerWidth, H = innerHeight, aspect = W / H;
    STOPS.forEach((s, i) => {
      const P = poses[i];
      P.pos.set(...s.pos); P.look.set(...s.look); P.fov = s.fov;
      if (!s.panel) {
        // vista d'insieme: si allontana finché il plastico entra tutto nell'inquadratura
        const dir = P.pos.clone().sub(P.look);
        const base = dir.length();
        dir.normalize();
        // telefono in verticale: il plastico si guarda più dall'alto e con un obiettivo più ampio, così riempie lo
        // schermo invece di restare una striscia lontana (e annebbiata) in mezzo al cielo; i muri laterali possono uscire un po'
        const tall = aspect < 1;
        if (tall) {
          const h = Math.hypot(dir.x, dir.z), el = 0.74;
          dir.set((dir.x / h) * Math.cos(el), Math.sin(el), (dir.z / h) * Math.cos(el));
          P.fov = s.fov + 16;
        }
        let k = 1;
        probe.aspect = aspect; probe.fov = P.fov; probe.updateProjectionMatrix();
        // vista d'insieme su uno schermo largo: il titolo sta a sinistra, quindi il plastico si sposta a destra e non ci
        // finisce sotto (la camera scivola di lato, sempre della stessa frazione della distanza)
        const side = i === 0 && !tall && W >= 900;
        const right = new THREE.Vector3().crossVectors(dir, UP).negate().normalize();
        const off = side ? 0.1 : 0;
        const look0 = P.look.clone();
        const [x0, x1] = tall ? [-1.06, 1.06] : side ? [-0.47, 0.91] : [-0.8, 0.8];
        for (let it = 0; it < 40; it++) {
          P.look.copy(look0).addScaledVector(right, -base * k * off);
          probe.position.copy(P.look).addScaledVector(dir, base * k); probe.lookAt(P.look); probe.updateMatrixWorld();
          const ok = fitPts.every((p) => { const v = p.clone().project(probe); return v.x > x0 && v.x < x1 && Math.abs(v.y) < (tall ? 0.6 : 0.74); });
          if (ok) break;
          k *= 1.04;
        }
        if (aspect > 1.9) k *= 0.96;
        P.look.copy(look0).addScaledVector(right, -base * k * off);
        P.pos.copy(P.look).addScaledVector(dir, base * k);
      } else if (aspect < 1 && s.m) {
        // telefono in verticale, posa dedicata: indietreggiando la camera finirebbe dietro il bar
        P.pos.set(...s.m.pos); P.fov = s.m.fov;
        if (s.m.look) P.look.set(...s.m.look);
      } else if (aspect < 1) {
        // telefono in verticale: un passo indietro e obiettivo più ampio, il pannello occupa il basso
        const dir = P.pos.clone().sub(P.look);
        P.pos.copy(P.look).addScaledVector(dir, 1.42);
        P.fov = s.fov + 12;
      }
    });
  }
  computePoses();

  const tmpA = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30 };
  const cur = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30, travel: 0, panel: 0, mx: 0 };
  function blend(A, B, e, out, liftK = 0.16) {
    const d = A.pos.distanceTo(B.pos);
    out.pos.lerpVectors(A.pos, B.pos, e);
    out.pos.y += Math.sin(Math.PI * e) * Math.min(3.2, d * liftK);
    out.look.lerpVectors(A.look, B.look, e);
    out.fov = A.fov + (B.fov - A.fov) * e + Math.sin(Math.PI * e) * 5;
    out.travel = Math.sin(Math.PI * e);
    return out;
  }

  /* ---------------- navigazione: controlli liberi + voli verso le aree ---------------- */
  // il loft: pareti a x = ±8 e z = -5.5, alte 4.2; davanti (z > 3.5) la stanza è aperta come in un plastico
  const rig = createRig({ bounds: { minX: XL + 0.1, maxX: XR - 0.1, minZ: -5.45, maxZ: 5.4, maxY: 3.6, wallTop: 4.35, wallXL: XL + 0.15, wallXR: XR - 0.15, wallZ: 5.35, sideEndZ: 3.6, thetaMax: 1.05 }, maxR: 46 });
  const nav = { s: 0, active: -1, flight: null };
  rig.st.maxR = Math.max(46, poses[0].pos.distanceTo(poses[0].look) * 1.25, poses[N - 1].pos.distanceTo(poses[N - 1].look) * 1.25);

  function fly(i, then) {
    i = clamp(i, 0, N - 1);
    if (rig.st.walk) setWalk(false);
    if (nav.flight) nav.flight.tween.kill();
    const from = { pos: cur.pos.clone(), look: cur.look.clone(), fov: cur.fov, s: nav.s };
    const done = () => { nav.flight = null; land(i); lsfx.land(i); if (then) then(); };
    lsfx.fly(i);
    if (reducedMotion) {
      gsap.to(lens.uniforms.uFade, { value: 1, duration: 0.18, onComplete: () => { done(); gsap.to(lens.uniforms.uFade, { value: 0, duration: 0.25 }); } });
      return;
    }
    const st = { e: 0 };
    const d = from.pos.distanceTo(poses[i].pos);
    nav.flight = { from, to: i, st, tween: gsap.to(st, { e: 1, duration: clamp(1.1 + d * 0.06, 1.3, 2.3), ease: 'power3.inOut', onComplete: done }) };
  }
  // arrivo in un'area: i controlli ripartono da quella posa, il pannello si apre
  function land(i) {
    nav.s = i;
    rig.setPose(poses[i].pos, poses[i].look, poses[i].fov, true);
    rig.update(0); rig.apply(cur.pos, cur.look);
    cur.fov = rig.cur.fov;
    setActive(i);
  }
  const go = (i) => fly(i);
  // volo verso una posa libera (la console, uno schermo): all'arrivo i controlli ripartono da lì
  function flyTo(P, then) {
    if (rig.st.walk) setWalk(false);
    if (nav.flight) nav.flight.tween.kill();
    setActive(-1);
    lsfx.fly();
    const from = { pos: cur.pos.clone(), look: cur.look.clone(), fov: cur.fov, s: nav.s };
    const done = () => { nav.flight = null; rig.setPose(P.pos, P.look, P.fov, true); rig.update(0); rig.apply(cur.pos, cur.look); cur.fov = rig.cur.fov; if (then) then(); };
    if (reducedMotion) { done(); return; }
    const st = { e: 0 };
    nav.flight = { from, to: -1, pose: P, st, tween: gsap.to(st, { e: 1, duration: clamp(1.0 + from.pos.distanceTo(P.pos) * 0.06, 1.1, 2.0), ease: 'power3.inOut', onComplete: done }) };
  }
  // un gesto durante un volo lo ferma dove si trova: la camera è di nuovo tua
  function interrupt() {
    if (!nav.flight) return;
    nav.flight.tween.kill(); nav.flight = null;
    rig.setPose(cur.pos, cur.look, cur.fov, true);
  }
  // modalità Walk: ad altezza d'occhi, dentro il loft
  const walkBtn = $('.js-walk');
  function setWalk(on) {
    if (on === rig.st.walk) return;
    interrupt();
    if (on) {
      setActive(-1);
      // si entra dal punto guardato, ma mai fuori dalla stanza
      const t = rig.goal.target.clone();
      if (rig.goal.r > 9) t.set(0.4, 0, 2.6);
      rig.setWalk(true, { from: t });
    } else {
      rig.setWalk(false);
      rig.goal.r = 6.5; rig.goal.phi = 1.05; rig.goal.target.y = 0.9; rig.goal.fov = 40;
    }
    root.classList.toggle('is-walk', on);
    walkBtn?.setAttribute('aria-pressed', String(on));
    hint();
  }
  walkBtn?.addEventListener('click', () => { stopTour(); setWalk(!rig.st.walk); });
  // suggerimento dei comandi: cambia tra mouse, touch e Walk; sparisce quando li hai provati
  // telefono: nella scheda di un'area restano titolo e frase d'apertura; il resto si apre con «Leggi»
  $$('.hud .cap').forEach((cap) => {
    if (!cap.querySelector('.panel__p, .panel__note')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cap__more'; b.setAttribute('aria-expanded', 'false');
    b.textContent = tx('Leggi');
    b.addEventListener('click', () => {
      const open = cap.classList.toggle('is-open');
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? tx('Chiudi') : tx('Leggi');
    });
    const t = cap.querySelector('.panel__t');
    if (t) t.after(b); else cap.append(b);
  });
  const hintEl = $('.js-hint');
  const touchUI = matchMedia('(hover: none)').matches;
  function hint() {
    if (!hintEl) return;
    const walk = rig.st.walk;
    const rows = GUIDED && !walk ? [[tx('Scorri'), tx('tappa dopo')], [tx('Tocca'), tx('la scena')]] : touchUI
      ? (walk ? [[tx('Trascina'), tx('guardati intorno')], [tx('Pizzica'), tx('fai un passo')], [tx('Doppio tocco'), tx('cammina lì')]] : [[tx('Trascina'), tx('ruota')], [tx('Pizzica'), 'zoom'], [tx('Due dita'), tx('sposta')], [tx('Doppio tocco'), tx('vai lì')]])
      : (walk ? [['W A S D', tx('cammina')], [tx('Trascina'), tx('guardati intorno')], [tx('Doppio clic'), tx('cammina lì')], ['Esc', tx('esci')]] : [[tx('Trascina'), tx('ruota')], [tx('Rotellina'), 'zoom'], [tx('Trascina col destro'), tx('sposta')], [tx('Doppio clic'), tx('vai lì')], ['W A S D', tx('muoviti')], ['1 – 9', tx('vai a un’area')]]);
    hintEl.innerHTML = rows.map(([k, v]) => `<li><kbd>${k}</kbd> ${v}</li>`).join('');
    root.classList.remove('is-learned'); learnedSet.clear();
  }

  /* ---------------- UI: pannelli, menu, pin ---------------- */
  const panels = STOPS.map((s) => $(`.stop[data-stop="${s.id}"]`));
  const label = $('.js-label');
  const live = $('.js-live');
  const dots = $$('.js-dot');
  panels.forEach((p) => { if (p) { p.inert = true; p.setAttribute('aria-hidden', 'true'); } });

  // percorso guidato: sotto la barra, cosa fa un tocco sulla scena in questa tappa
  const gtip = $('.js-gtip');
  const GTIP = {
    mind: tx('Tocca la scena: conosci Massimo'),
    make: tx('Tocca la scena: cambia esperienza'),
    strategy: tx('Tocca la scena: conosci Guglielmo'),
    method: tx('Tocca la scena: Guglielmo tira'),
    work: tx('Tocca la scena: progetto successivo'),
    lab: tx('Tocca la scena: gioca a flipper'),
    bar: tx('Tocca la scena: un cocktail'),
  };
  // etichetta in alto: il numero dell'area è anche il tasto che la apre
  const areaLabel = (id, name) => `${pad(AREA_N[id])} / ${pad(AREAS.length)} · ${name}`;
  const stopLabel = (i) => (i === 0 ? tx('Two Buttons · Il loft') : i === N - 1 ? STOPS[i].label : areaLabel(STOPS[i].id, STOPS[i].label));
  // le frecce dei pannelli seguono l'ordine delle tappe: le loro etichette si scrivono da qui
  panels.forEach((p, i) => {
    if (!p) return;
    p.querySelector('.js-prev')?.setAttribute('aria-label', tx('Area precedente: {x}', { x: STOPS[i - 1]?.label || '' }));
    p.querySelector('.js-next')?.setAttribute('aria-label', tx('Area successiva: {x}', { x: STOPS[i + 1]?.label || '' }));
  });
  function setActive(i) {
    if (i === nav.active) return;
    const prev = nav.active;
    nav.active = i;
    if (prev >= 0 && panels[prev]) hidePanel(panels[prev]);
    if (prev === IDX.bar) openSlip(false);
    if (i >= 0) {
      if (panels[i]) showPanel(panels[i]);
      enterZone(STOPS[i].id);
      requestAnimationFrame(() => traysMore());
      const s = STOPS[i];
      label.textContent = stopLabel(i);
      live.textContent = s.label;
      if (gtip) { gtip.textContent = GUIDED ? GTIP[s.id] || '' : ''; gtip.classList.toggle('is-on', GUIDED && !!GTIP[s.id]); }
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      root.dataset.stop = s.id;
      const hash = i === 0 ? location.pathname + location.search : `#${s.id}`;
      history.replaceState(null, '', hash);
      updateTargets();
    } else {
      root.dataset.stop = '';
      gtip?.classList.remove('is-on');
      updateTargets();
    }
  }

  function showPanel(p) {
    p.inert = false; p.removeAttribute('aria-hidden');
    p.classList.add('is-on');
    const items = $$('[data-in]', p);
    gsap.killTweensOf([p, ...items]);
    gsap.set(p, { autoAlpha: 1 });
    if (reducedMotion) { gsap.set(items, { autoAlpha: 1, y: 0, clipPath: 'none' }); return; }
    gsap.fromTo(items, { autoAlpha: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }, { autoAlpha: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: 0.05, onComplete: () => gsap.set(items, { clearProps: 'clipPath' }) });
  }
  function hidePanel(p) {
    p.inert = true; p.setAttribute('aria-hidden', 'true');
    p.classList.remove('is-on');
    gsap.killTweensOf(p);
    gsap.to(p, { autoAlpha: 0, duration: reducedMotion ? 0.01 : 0.25, ease: 'power1.out' });
  }

  // menu delle aree
  const menu = $('.menu');
  const menuBtn = $('.js-menu');
  const openMenu = (v) => {
    if (v === menu.hidden) lsfx.menu(v);
    menu.hidden = !v; menuBtn.setAttribute('aria-expanded', String(v));
    root.classList.toggle('is-menu', v);
    if (v) { gsap.fromTo($$('.menu li', menu), { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, stagger: 0.035, duration: 0.5, ease: 'expo.out' }); $('.menu button', menu)?.focus(); }
  };
  menuBtn.addEventListener('click', () => openMenu(menu.hidden));
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.go; if (IDX[id] === undefined && !AREA_N[id]) return; goArea(id); }));
  // dritti a un'area (numero, menu, segnaposto) da qualsiasi punto: prima si esce dal bagno o dalla console.
  // Dal numero o dal menu si entra dritti anche nel bagno: il codice resta il gioco di chi lo scopre dalla libreria
  function goArea(id) {
    stopTour();
    openMenu(false);
    if (codeM.on) closeCode();
    if (id === 'bath') { if (djM.on) leaveConsole(); enterBath(); return; }
    if (bathM.on) { if (id === 'make') { exitBath(); return; } exitBath(true, false); }
    if (id === 'dj') { openConsole(); return; }
    if (djM.on) leaveConsole();
    if (IDX[id] !== undefined) go(IDX[id]);
  }
  // il tasto premuto (riga dei numeri o tastierino numerico) → l'area: 1-9 le aree, 0 la vista d'insieme
  const keyArea = (e) => { const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code); return m ? (+m[1] ? AREAS[+m[1] - 1] : 'intro') : null; };
  const atIdx = () => (nav.active >= 0 ? nav.active : Math.round(nav.s));
  // suoni dell'interfaccia, per delega: passaggio e clic su ogni bottone, link, scheda e pin; cursori e campi
  {
    const SEL = 'button, a[href], [role="radio"], [role="tab"], select, .pin, input[type="range"], .js-mem';
    let overEl = null;
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest ? e.target.closest(SEL) : null;
      if (el && el !== overEl && e.pointerType === 'mouse' && !el.disabled) lsfx.uiHover();
      overEl = el;
    }, { passive: true });
    document.addEventListener('click', (e) => {
      const el = e.target.closest ? e.target.closest(SEL) : null;
      if (!el || el.matches('.js-menu, .js-enter, input[type="range"], .js-mem') || el.dataset.sfx === 'off') return;
      lsfx.uiClick(el.matches('[type="submit"], .btn--primary, .js-play, .js-shoot'));
    }, true);
    let lastRange = 0;
    document.addEventListener('input', (e) => {
      if (!e.target.matches('input[type="range"]')) return;
      const now = performance.now(); if (now - lastRange < 40) return; lastRange = now;
      lsfx.score(Math.round(e.target.value / 10));
    });
    document.addEventListener('keydown', (e) => {
      if (e.target.matches && e.target.matches('input:not([type="range"]), textarea') && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter')) lsfx.type();
      else if (e.key === 'Tab') lsfx.uiHover();
    });
  }
  $$('.js-prev').forEach((b) => b.addEventListener('click', () => go(atIdx() - 1)));
  $$('.js-next').forEach((b) => b.addEventListener('click', () => go(atIdx() + 1)));

  // tastiera: frecce/pagine tra le aree; WASD si muove (in Walk anche le frecce); Q/E ruotano; Esc esce
  const keys = new Set();
  const MOVE = { KeyW: 1, KeyS: 1, KeyA: 1, KeyD: 1, KeyQ: 1, KeyE: 1, KeyR: 1, KeyF: 1 };
  const WALK_ARROWS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (state.playing || dive.on) { if (e.key === 'Escape') closePlay(); return; }
    if (e.target.closest && e.target.closest('form')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // 1-9: dritti a un'area numerata, 0: vista d'insieme
    const ka = keyArea(e);
    if (ka && !pin.st.active) { e.preventDefault(); goArea(ka); return; }
    const at = atIdx();
    const isBtn = e.target.closest && e.target.closest('button, a');
    if (MOVE[e.code] || (rig.st.walk && WALK_ARROWS[e.code])) {
      if (isBtn && e.code.startsWith('Arrow')) return;
      e.preventDefault(); keys.add(e.code); interrupt();
      learned('move');
      return;
    }
    if (e.key === 'Enter' && at === IDX.lab && nav.active === IDX.lab && !isBtn) { e.preventDefault(); openPlay(state.lab); return; }
    if (e.key === 'Escape') {
      if (pcards.isOpen()) { pcards.hide(); return; }
      if (!menu.hidden) { openMenu(false); menuBtn.focus(); } else if (rig.st.walk) setWalk(false); else if (nav.active !== 0) go(0);
      return;
    }
    if (['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !isBtn)) { e.preventDefault(); go(at + 1); }
    else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(at - 1); }
    else if (e.key === 'ArrowRight' && !isBtn) { e.preventDefault(); go(at + 1); }
    else if (e.key === 'ArrowLeft' && !isBtn) { e.preventDefault(); go(at - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(N - 1); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // i numeri delle aree, dipinti sul pavimento in grassetto (Helvetica Neue / Heros): si cliccano nella vista d'insieme
  const floorNums = [];
  {
    const at = (x, z) => [x, z];
    const bk = new THREE.Vector3(); loft.bath.bookPick.updateWorldMatrix(true, false); loft.bath.bookPick.getWorldPosition(bk);
    const FLOOR_AT = {
      mind: at(Z.mind.anchor.x + 2.0, Z.mind.anchor.z + 1.0),
      bath: at(bk.x, bk.z + 1.35),
      make: at(Z.make.holoAt.x + 2.3, Z.make.holoAt.z - 0.75),
      strategy: at(Z.strategy.anchor.x, Z.strategy.anchor.z + 2.55),
      work: at(Z.work.anchor.x, Z.work.anchor.z + 3.0),
      lab: at(Z.lab.anchor.x - 2.55, Z.lab.anchor.z - 0.35),
      method: at(Z.method.anchor.x - 2.75, Z.method.anchor.z - 0.95),
      dj: at(Z.bar.djAnchor.x, Z.bar.djAnchor.z + 1.45),
      bar: at(Z.bar.anchor.x + 2.85, Z.bar.anchor.z + 0.1),
    };
    const geo = new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2);
    const draw = (cv, n) => {
      const c = cv.getContext('2d'), w = cv.width;
      c.clearRect(0, 0, w, w);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 ${w * 0.82}px Display, "Helvetica Neue", Helvetica, Arial, sans-serif`;
      c.fillText(String(n), w / 2, w * 0.54);
    };
    AREAS.forEach((id, k) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      draw(cv, k + 1);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: COLORS.paper, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      const [x, z] = FLOOR_AT[id];
      m.position.set(x, 0.012, z);
      m.renderOrder = 2;
      m.userData.area = id; m.userData.noAO = true; m.userData.cv = cv; m.userData.n = k + 1;
      scene.add(m);
      floorNums.push(m);
    });
    // il font del titolo arriva dopo: i numeri si ridisegnano appena è pronto
    document.fonts?.load('700 200px Display').then(() => floorNums.forEach((m) => { draw(m.userData.cv, m.userData.n); m.material.map.needsUpdate = true; })).catch(() => {});
  }
  const areaName = (id) => AREA_LABEL[id] || STOPS[IDX[id]].label;

  /* ---------------- lente: stessa distorsione in JS per pin e picking ---------------- */
  const lensK = () => lens.uniforms.uK.value;
  function lensUV(u, v, k, aspect) {
    const px = (u - 0.5) * aspect, py = v - 0.5;
    const r2 = (px * px + py * py) / (0.25 * (aspect * aspect + 1));
    const f = 1 - k + k * r2;
    return [(px * f) / aspect + 0.5, py * f + 0.5];
  }
  function sceneToScreen(u, v) { // inversa per iterazione: dove appare sullo schermo un punto della scena
    const k = lensK(), a = innerWidth / innerHeight;
    let x = u, y = v;
    for (let i = 0; i < 6; i++) { const [lx, ly] = lensUV(x, y, k, a); x += u - lx; y += v - ly; }
    return [x, y];
  }

  /* ---------------- picking e gesti sulla scena ---------------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  const proxyOf = new Map(Object.entries(Z).map(([k, z]) => [z.proxy, k]));
  const proxies = [...proxyOf.keys()];
  // ogni oggetto cliccabile sa a quale area appartiene: nella navigazione libera si clicca ovunque
  const zoneOf = new Map();
  for (const [k, z] of Object.entries(Z)) for (const o of z.picks || []) zoneOf.set(o, k);
  const allPicks = [...zoneOf.keys()];
  const bath = loft.bath;
  // l'ologramma di "Cosa facciamo" si afferra: un cilindro invisibile attorno alla luce
  const holoPick = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.35, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, visible: false }));
  holoPick.position.y = 0.42; holoPick.userData.noAO = true; holoPick.userData.holo = true;
  holo.group.add(holoPick);
  zoneOf.set(holoPick, 'make'); allPicks.push(holoPick);
  zoneOf.set(bath.bookPick, 'make'); allPicks.push(bath.bookPick);
  zoneOf.set(bath.keyPick, 'make'); allPicks.push(bath.keyPick);
  zoneOf.set(bath.signPick, 'make'); allPicks.push(bath.signPick);
  // i tasti "vado in bagno": sulla scrivania di Massimo, sul tavolino di Guglielmo e la pulsantiera fuori dal bagno
  for (const [key, zone] of [['massimo', 'mind'], ['guglielmo', 'strategy'], ['massimoW', 'make'], ['guglielmoW', 'make']]) {
    const b = bath.wcButtons[key]; b.pick.userData.item = b.group;
    zoneOf.set(b.pick, zone); allPicks.push(b.pick);
  }
  const bathM = { on: false, ready: false, t: 0 };
  // chi occupa il bagno (claim: 'massimo' | 'guglielmo' | 'user' | null) e lo stato della gita di ognuno
  const mkTrip = () => ({ want: false, tIn: 0, kT: -1, lastMode: '', wasIn: false, flushed: false, opening: false, shut: false, reopen: false, waitT: 0, reknock: 0, g: { gate: false, wait: false, out: false, knock: -1 } });
  const wcTrip = { claim: null, massimo: mkTrip(), guglielmo: mkTrip() };
  const updateTargets = () => setHover(null);
  function rayAt(cx, cy) {
    const [u, v] = lensUV(cx / innerWidth, 1 - cy / innerHeight, lensK(), innerWidth / innerHeight);
    ndc.set(u * 2 - 1, v * 2 - 1);
    ray.setFromCamera(ndc, camera);
    return ray;
  }
  function hitIn(list, cx, cy) {
    if (!list.length) return null;
    const hits = rayAt(cx, cy).intersectObjects(list, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !list.includes(o)) o = o.parent;
    return o ? { o, d: hits[0].distance } : null;
  }
  // le aree intere si cliccano solo da lontano (vista d'insieme), da vicino si cliccano gli oggetti
  const overview = () => !rig.st.walk && rig.cur.r > 7.5;
  const MAG_OUT = new THREE.Object3D(); MAG_OUT.userData.bath = 'magOut'; // fuori dalla scena: solo un bersaglio per il clic
  function hit(cx, cy) {
    // davanti alla rivista: sulla rivista si gira pagina, fuori ci si allontana
    if (bathM.on) { if (!bathM.ready) return null; if (bath.magSt.on) return hitIn([bath.magPick], cx, cy) ? bath.magPick : MAG_OUT; const b = hitIn(bath.picks, cx, cy); return b ? b.o : null; }
    if (djM.on) { const c = hitIn(Z.bar.djControls, cx, cy); if (c) return c.o; }
    // al cabinato i tasti vengono prima di Guglielmo, che ci sta accanto con le mani sui comandi
    if (nav.active === IDX.lab) { const l = hitIn(Z.lab.buttons, cx, cy); if (l) return l.o; }
    const ov = overview() && (nav.active < 0 || !STOPS[nav.active].panel);
    if (ov && ovS > 0.5) { const f = hitIn(floorNums, cx, cy); if (f) return f.o; }
    const h = hitIn(allPicks, cx, cy);
    if (h) return h.o;
    if (ov) { const z = hitIn(proxies, cx, cy); if (z) return z.o; }
    return null;
  }
  const isUI = (el) => !!(el && el.closest && el.closest('a, button, input, select, textarea, label, [data-ui], .stop.is-on .panel__card, .play'));

  // hover: cursore, etichetta e un piccolo rimbalzo dell'oggetto (come il cubo dell'esempio)
  const tip = $('.tip');
  // l'oggetto che si gonfia al passaggio del puntatore. Il flipper no: è grande e, gonfiandosi, usciva dall'inquadratura
  const visualOf = (o) => o === MAG_OUT || o === holoPick || o.userData.person || o.userData.barman ? null : o.userData.item || o.userData.bottle || (proxyOf.has(o) || o === Z.lab.pinPick || o === Z.bar.djPick || o === Z.bar.glassPick ? null : o);
  const BATH_TIPS = { tub: tx('Tuffa le mani nelle palline'), duck: tx('Strizza la paperella'), wc: tx('Tira lo sciacquone'), mirror: tx('Appanna lo specchio'), roll: tx('Srotola i crediti'), mag: tx('Sfoglia la rivista'), magOut: tx('Torna alla stanza') };
  function tipText(o) {
    if (o.userData.bath === 'mag' && bath.magSt.on) return tx('Gira pagina');
    if (o.userData.bath === 'roll' && bath.rollSt.out) return tx('Riavvolgi i crediti');
    if (o.userData.bath) return BATH_TIPS[o.userData.bath];
    if (o.userData.wcBtn) return o.userData.wcBtn === 'massimo' ? tx('Massimo va in bagno') : tx('Guglielmo va in bagno');
    if (o.userData.djc) return tx(o.userData.djc.label);
    if (o.userData.area) return tx('Vai a: {x}', { x: `${AREA_N[o.userData.area]} · ${areaName(o.userData.area)}` });
    const zid = proxyOf.get(o);
    if (zid) return tx('Vai a: {x}', { x: STOPS[IDX[zid]].label });
    if (o.userData.bathDoor) return bath.st.occ && bath.st.occ !== 'user' ? tx('Occupato: bussa') : bath.st.unlocked ? tx('Entra nel bagno') : tx('Digita il codice');
    const z = zoneOf.get(o);
    if (z !== STOPS[nav.active]?.id && !near(o)) return tx('Vai a: {x}', { x: STOPS[IDX[z]].label });
    if (o.userData.person) return pcards.st.open === o.userData.person ? tx('Spegni l’ologramma') : tx('Conosci {x}', { x: o.userData.person === 'massimo' ? 'Massimo' : 'Guglielmo' });
    if (o.userData.barman) return tx('Ordina un drink');
    if (o.userData.bathDoor) return bath.st.occ && bath.st.occ !== 'user' ? tx('Occupato: bussa') : bath.st.unlocked ? tx('Entra nel bagno') : tx('Digita il codice');
    if (holdOf.has(o)) return '';
    if (z === 'mind') return tx('Esegui il codice');
    if (o === holoPick) return tx('Trascinalo per farlo girare, toccalo per cambiare forma');
    if (z === 'make') return tx('Cosa facciamo');
    if (z === 'strategy') return o === Z.strategy.lamp.userData.bulb ? tx('Accendi la lampada') : o.userData.mood === 'blue' ? tx('Atmosfera blu') : tx('Atmosfera rossa');
    if (z === 'bar') return o === Z.bar.djPick ? tx('Metti un disco') : o.userData.bottle ? INGREDIENTS[o.userData.bottle.userData.key].name : tx('Prepara un {x}', { x: DRINKS[state.drink].name });
    if (z === 'work') return tx('Progetto successivo');
    if (z === 'lab') return o === Z.lab.buttons[0] ? tx('Esperimento precedente') : o === Z.lab.buttons[1] ? tx('Esperimento successivo') : o === Z.lab.pinPick ? tx('Gioca a flipper') : tx('Gioca con {x}', { x: LAB[state.lab].name });
    return '';
  }
  function bump(obj, k) {
    if (!obj || reducedMotion) return;
    const s0 = obj.userData.s0 || (obj.userData.s0 = obj.scale.clone());
    gsap.to(obj.scale, { x: s0.x * k, y: s0.y * k, z: s0.z * k, duration: k > 1 ? 0.35 : 0.5, ease: k > 1 ? 'back.out(3)' : 'elastic.out(1, 0.45)', overwrite: true });
  }
  function setHover(o) {
    if (o === hovered) return;
    if (hovered) bump(visualOf(hovered), 1);
    hovered = o;
    root.classList.toggle('is-picking', !!o);
    root.classList.toggle('is-holo', o === holoPick);
    if (o) { bump(visualOf(o), o.userData.ball ? 1.12 : 1.05); lsfx.hover3D(); }
    if (tip) { tip.textContent = o ? tipText(o) : ''; tip.classList.toggle('is-on', !!o); }
  }
  // un oggetto è "vicino" se la camera gli sta accanto: allora si usa senza volare nell'area
  const tmpN = new THREE.Vector3();
  const near = (o) => o.getWorldPosition(tmpN).distanceTo(camera.position) < 4.2;

  // gesti: trascina = ruota, destro / Maiusc / due dita = sposta, rotella / pinch = avvicina, doppio clic = vai lì
  const ptrs = new Map();
  let drag = null, lastMove = null, lastTap = 0, ptrNow = null;
  const fling = { on: false, vx: 0, vy: 0, ts: 0 };
  const learnedSet = new Set();
  function learned(k) {
    learnedSet.add(k);
    if (learnedSet.has('orbit') && (learnedSet.has('zoom') || learnedSet.has('move'))) root.classList.add('is-learned');
  }
  const twoInfo = () => {
    const [a, b] = [...ptrs.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  window.addEventListener('pointermove', (e) => {
    lastMove = e; ptrNow = isUI(e.target) ? null : e;
    if (hold.i >= 0) {
      // col dito: se si sposta prima che i ricordi si aprano, è un gesto della camera
      if (hold.touch && !hold.open && Math.hypot(e.clientX - hold.sx, e.clientY - hold.sy) > 12) holdRelease(true);
      else if (!hold.touch && !hold.open) ringTo(e.clientX, e.clientY);
      return;
    }
    if (aim.on && e.pointerId === aim.id) {
      // mentre carica si può ancora correggere la mira: la bianca va verso il punto indicato
      ringTo(e.clientX, e.clientY);
      if (!rayAt(e.clientX, e.clientY).ray.intersectPlane(feltPlane, feltPt)) return;
      const c = pool.cueWorld(tmpN), dx = feltPt.x - c.x, dz = feltPt.z - c.z;
      if (Math.hypot(dx, dz) > 0.04) pool.setAim(dx, dz, aim.pw, { pull: aim.pw });
      return;
    }
    if (!ptrs.has(e.pointerId)) return;
    const p = ptrs.get(e.pointerId);
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (!drag) return;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved < 6) return;
    if (!drag.live) { drag.live = true; if (!GUIDED || bathM.on) interrupt(); setHover(null); root.classList.add('is-dragging'); drag.th0 = rig.goal.theta; drag.ph0 = rig.goal.phi; }
    // percorso guidato: il dito non gira la camera, la sposta appena (si sente che la scena lo segue) e al rilascio
    // decide: oltre la soglia la tappa dopo o quella prima, altrimenti la camera torna dov'era
    if (GUIDED && !bathM.on) {
      if (ptrs.size >= 2 || nav.flight) return;
      const W = Math.min(innerWidth, innerHeight), sx = (e.clientX - drag.x) / W, sy = (e.clientY - drag.y) / W;
      rig.goal.theta = drag.th0 - clamp(sx, -0.6, 0.6) * 0.22;
      rig.goal.phi = clamp(drag.ph0 - clamp(sy, -0.6, 0.6) * 0.1, 0.1, Math.PI / 2.05);
      return;
    }
    if (ptrs.size >= 2 && !bathM.on) {
      const t = twoInfo();
      if (drag.two) {
        rig.dolly(drag.two.d / Math.max(1, t.d), focusAt(t.x, t.y));
        rig.pan(t.x - drag.two.x, t.y - drag.two.y);
      }
      drag.two = t; learned('zoom');
      return;
    }
    const H = innerHeight;
    if (bathM.on) { bathDrag(dx / H, dy / H); return; }
    if (drag.mode === 'pan') { rig.pan(dx, dy); learned('move'); }
    else {
      const sp = rig.st.walk ? 1.6 : 2.6; // in Walk si guarda attorno più lentamente
      rig.orbit((dx / H) * sp, (dy / H) * sp); learned('orbit');
      // velocità del dito: al rilascio la vista continua a girare e rallenta (inerzia, come su una mappa)
      const ms = Math.max(4, e.timeStamp - (fling.ts || e.timeStamp - 16)); fling.ts = e.timeStamp;
      fling.vx += ((dx / H) * sp / ms * 1000 - fling.vx) * 0.5; fling.vy += ((dy / H) * sp / ms * 1000 - fling.vy) * 0.5;
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    // nel percorso guidato uno swipe può partire anche sopra le etichette delle aree (un tocco resta un clic sull'etichetta)
    if (isUI(e.target) || state.playing || pin.st.active || dive.on || !menu.hidden || hold.i >= 0) return;
    if (!ptrs.size && (e.button === 0 || e.pointerType !== 'mouse')) {
      // 1) gli schermi da tenere premuti
      const o = hit(e.clientX, e.clientY);
      // 0) la console DJ: fader, manopole, tasti e dischi si toccano e si trascinano direttamente nel 3D
      if (o && o.userData.djc && djM.on) { stopTour(); interrupt(); djDown(e, o); return; }
      const free = !GUIDED || bathM.on;
      if (free && o === holoPick && (nav.active === IDX.make || near(o))) { stopTour(); interrupt(); holoDown(e); return; }
      if (free && o && holdOf.has(o) && canHold(o)) { stopTour(); holdPress(holdOf.get(o), o, e.clientX, e.clientY, e.pointerType === 'touch'); return; }
      // 2) il biliardo: si preme sul panno e si tira indietro
      if (free && atTable() && pool.ready() && !e.shiftKey) {
        const f = feltAt(e.clientX, e.clientY);
        if (f) { stopTour(); interrupt(); aimStart(e, f); return; }
      }
    }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    fling.on = false; fling.vx = fling.vy = 0; fling.ts = 0;
    if (ptrs.size === 1) {
      drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0, live: false, mode: e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : 'orbit', two: null };
    } else if (drag) { drag.two = twoInfo(); drag.moved = 99; }
  }, { passive: true });
  const endPtr = (e) => {
    if (hold.i >= 0) { holdRelease(e.type === 'pointercancel'); return; }
    if (aim.on && e.pointerId === aim.id) { aimEnd(e.type === 'pointercancel'); return; }
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 1 && drag) { drag.two = null; const [p] = ptrs.values(); void p; return; }
    if (ptrs.size) return;
    const d = drag; drag = null;
    root.classList.remove('is-dragging');
    if (GUIDED && !bathM.on && d && d.live) {
      const W = Math.min(innerWidth, innerHeight), sx = (e.clientX - d.x) / W, sy = (e.clientY - d.y) / W;
      const s = Math.abs(sx) >= Math.abs(sy) ? sx : sy, fast = e.timeStamp - d.t < 350;
      const base = nav.flight && nav.flight.to >= 0 ? nav.flight.to : atIdx(), to = clamp(base + (s < 0 ? 1 : -1), 0, N - 1);
      if (e.type !== 'pointercancel' && Math.abs(s) > (fast ? 0.07 : 0.18) && to !== base) {
        stopTour(); if (pcards.isOpen()) pcards.hide(); // le foto di Massimo o Guglielmo non seguono nella tappa dopo
        go(to); learned('orbit'); learned('zoom');
      } else if (!nav.flight) { rig.goal.theta = d.th0; rig.goal.phi = d.ph0; }
      return;
    }
    if (d && d.live && d.mode === 'orbit' && !bathM.on && e.pointerType !== 'mouse' && !rig.st.walk && !reducedMotion && e.timeStamp - fling.ts < 80) {
      const v = Math.hypot(fling.vx, fling.vy);
      if (v > 0.35) { const c = Math.min(1, 4 / v); fling.vx *= c; fling.vy *= c; fling.on = true; }
    }
    if (!d || e.type === 'pointercancel' || isUI(e.target)) return;
    if (d.live || d.moved > 6 || e.timeStamp - d.t > 600 || nav.flight) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (GUIDED && !bathM.on) { guidedTap(hit(e.clientX, e.clientY)); return; }
    // tocco singolo = clic; due tocchi ravvicinati su touch = "vai lì"
    const now = performance.now();
    if (e.pointerType !== 'mouse' && now - lastTap < 320) { lastTap = 0; goThere(e.clientX, e.clientY); return; }
    lastTap = now;
    const o = hit(e.clientX, e.clientY);
    if (pcards.isOpen() && !(o && o.userData.person)) pcards.hide(); // un clic altrove ripone le foto
    if (o) pick(o);
  };
  window.addEventListener('pointerup', endPtr);
  window.addEventListener('pointercancel', endPtr);
  // il canvas lascia passare gli eventi: li riceve la pagina, tranne quelli sopra l'interfaccia
  window.addEventListener('contextmenu', (e) => { if (!isUI(e.target)) e.preventDefault(); });
  window.addEventListener('dblclick', (e) => { if (!GUIDED && !isUI(e.target) && !state.playing && !atTable() && !djM.on) goThere(e.clientX, e.clientY); });
  // rotella: avvicina verso il punto sotto il cursore (in Walk cammina avanti)
  let wheelT = 0;
  window.addEventListener('wheel', (e) => {
    // sopra pannelli e menu la rotella li fa scorrere; altrove (anche sopra pin e barra) muove la camera
    if ((e.target.closest && e.target.closest('.stop.is-on .panel__card, .menu, .play')) || state.playing || pin.st.active || dive.on || hold.i >= 0) return;
    e.preventDefault();
    if (bathM.on) return;
    if (GUIDED) {
      const now = performance.now();
      if (Math.abs(e.deltaY) > 12 && now - wheelT > 900 && !nav.flight) { wheelT = now; stopTour(); go(atIdx() + (e.deltaY > 0 ? 1 : -1)); }
      return;
    }
    interrupt();
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    if (e.ctrlKey && !rig.st.walk) { rig.dolly(Math.exp(dy * 0.01), focusAt(e.clientX, e.clientY)); learned('zoom'); return; } // pinch del trackpad
    rig.dolly(Math.exp(clamp(dy, -120, 120) * 0.0016), focusAt(e.clientX, e.clientY));
    learned('zoom');
  }, { passive: false });
  // punto sotto il cursore sul piano che passa per il centro e guarda la camera
  const plane = new THREE.Plane(), camDir = new THREE.Vector3(), focus = new THREE.Vector3();
  function focusAt(cx, cy) {
    camera.getWorldDirection(camDir);
    plane.setFromNormalAndCoplanarPoint(camDir, rig.goal.target);
    return rayAt(cx, cy).ray.intersectPlane(plane, focus) ? focus : null;
  }
  // doppio clic: la camera va nel punto della stanza sotto il cursore
  const solid = [];
  loft.root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.colorWrite !== false && !o.userData.noAO) solid.push(o); });
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function goThere(cx, cy) {
    if (state.playing || dive.on) return;
    interrupt();
    const r = rayAt(cx, cy);
    const h = r.intersectObjects(solid, false).find((x) => x.object.visible);
    const p = h ? h.point.clone() : r.ray.intersectPlane(floorPlane, new THREE.Vector3());
    if (!p) return;
    if (nav.active >= 0) setActive(-1);
    p.y = clamp(p.y, 0.6, 2.6);
    rig.goTo(p);
    learned('move');
  }

  /* ---------------- interazioni delle aree ---------------- */
  const state = { cat: 0, catAuto: 0, work: 0, lab: 0, lampOn: true, mood: 'red', potted: [false, false, false, false], playing: false };

  function pick(o) {
    if (o.userData.bath) {
      lsfx.pick3D();
      const w = o.userData.bath;
      if (w === 'roll') bathRoll(); else if (w === 'mag') bathMag(); else if (w === 'magOut') magClose(); else bath.poke(w, gsap, { sfx: lsfx, reducedMotion, t: bathM.t });
      return;
    }
    if (o.userData.wcBtn) { lsfx.pick3D(); wcCall(o.userData.wcBtn); return; }
    if (o.userData.area) { lsfx.pick3D(); goArea(o.userData.area); return; }
    if (o.userData.bathDoor) { lsfx.pick3D(); askCode(); return; }
    const zid = proxyOf.get(o);
    if (zid) { lsfx.pick3D(); go(IDX[zid]); return; }
    const id = zoneOf.get(o);
    if (!id) return;
    lsfx.pick3D();
    // lontano dall'area: prima ci si vola; vicino (o già lì): l'oggetto risponde subito
    if (o === Z.bar.djPick) { openConsole(); return; }
    if (id !== STOPS[nav.active]?.id && !near(o)) { go(IDX[id]); return; }
    // le persone: da vicino si incontrano (le foto vere, il saluto del barman)
    if (o.userData.person) { meet(o.userData.person); return; }
    if (o.userData.barman) { greet(); return; }
    bump(visualOf(o), 0.94); setTimeout(() => bump(visualOf(o), hovered === o ? 1.05 : 1), 120);
    loadZone(id);
    if (holdOf.has(o)) focusScreen(o);
    else if (id === 'mind') runCode();
    else if (id === 'make' && o === holoPick) holoTap();
    else if (id === 'strategy') {
      if (o === Z.strategy.lamp.userData.bulb) toggleLamp();
      else if (o.userData.mood) setMood(o.userData.mood, o);
    } else if (id === 'bar') {
      if (o === Z.bar.djPick) openConsole();
      else if (o.userData.bottle) drinkWith(o.userData.bottle.userData.key);
      else pickDrink(state.drink);
    } else if (id === 'work') showWork(state.work + 1);
    else if (id === 'lab') {
      if (o === Z.lab.buttons[0]) { arcadeBtn(0); showLab(state.lab - 1); }
      else if (o === Z.lab.buttons[1]) { arcadeBtn(1); showLab(state.lab + 1); }
      else if (o === Z.lab.pinPick) pinballPlay();
      else openPlay(state.lab);
    }
    if (tip && hovered === o) tip.textContent = tipText(o);
  }
  // percorso guidato: un tocco sulla scena fa l'azione della tappa, dovunque cada (niente bersagli piccoli da
  // centrare col dito). Restano gli oggetti che portano altrove: le aree nella vista d'insieme, la porta del bagno,
  // la console (cambia il disco). Il biliardo, gli esperimenti del cabinato e i tasti del bagno si guardano
  function guidedTap(o) {
    if (o && (proxyOf.has(o) || o.userData.bathDoor || o.userData.area)) { pick(o); return; }
    const i = atIdx(), id = STOPS[i]?.id;
    if (o === Z.bar.djPick) { lsfx.pick3D(); changeRecord(0); return; }
    if (pcards.isOpen()) { pcards.hide(); if (nav.active < 0) go(i); return; }
    if (!GTIP[id]) return;
    lsfx.pick3D();
    loadZone(id);
    if (id === 'mind') meet('massimo');
    else if (id === 'strategy') meet('guglielmo');
    else if (id === 'make') holoTap();
    else if (id === 'method') autoShot();
    else if (id === 'work') showWork(state.work + 1);
    else if (id === 'lab') pinballPlay();
    else if (id === 'bar') pickDrink(state.drink);
  }
  function press(obj, depth = 0.025, axis = 'y') {
    if (reducedMotion) return;
    const base = obj.userData.base ?? (obj.userData.base = obj.position[axis]);
    gsap.killTweensOf(obj.position);
    gsap.fromTo(obj.position, { [axis]: base - depth }, { [axis]: base, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
  }

  // 01 la mente
  function runCode() {
    code.run(); preview.run();
    lsfx.typing(1.4);
    $('.js-run')?.classList.add('is-run');
    setTimeout(() => $('.js-run')?.classList.remove('is-run'), 700);
  }
  $('.js-run')?.addEventListener('click', runCode);

  // 02 cosa facciamo
  const catTabs = $$('.js-cat');
  function selectCat(i, { fromAuto = false } = {}) {
    i = (i + 4) % 4;
    state.cat = i;
    holo.morph(i, gsap, { instant: reducedMotion });
    if (fromAuto) return;
    if (!reducedMotion) holo.burst(gsap);
    lsfx.holoMorph?.(i);
    catTabs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    const c = CATS[i];
    const name = $('.js-cat-name'), text = $('.js-cat-text'), num = $('.js-cat-num');
    num.textContent = `${pad(i + 1)} / 04`;
    if (reducedMotion) { name.textContent = c.name; text.textContent = c.text; }
    else {
      gsap.to([name, text], { autoAlpha: 0, y: -10, duration: 0.18, onComplete: () => { name.textContent = c.name; text.textContent = c.text; gsap.fromTo([name, text], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.05 }); } });
    }
    Z.make.items.forEach((it, k) => {
      const on = k === i;
      gsap.to(it.position, { y: it.userData.home.y + (on ? 0.12 : 0), duration: 0.8, ease: 'expo.out' });
      gsap.to(it.rotation, { y: on ? Math.PI * 2 : 0, duration: on && !reducedMotion ? 1.4 : 0.01, ease: 'expo.out' });
    });
  }
  // l'ologramma si prende in mano: trascinato gira e, lanciato con forza, passa alla forma accanto; un tocco la cambia
  const holoD = { id: -1, x: 0, sx: 0, ts: 0, moved: 0 };
  function holoTap() { selectCat(state.cat + 1); }
  function holoDown(e) {
    holoD.id = e.pointerId; holoD.x = holoD.sx = e.clientX; holoD.ts = e.timeStamp; holoD.moved = 0;
    root.classList.add('is-grabbing'); setHover(null);
    lsfx.holoGrab?.();
    window.addEventListener('pointermove', holoMove);
    window.addEventListener('pointerup', holoUp);
    window.addEventListener('pointercancel', holoUp);
  }
  function holoMove(e) {
    if (e.pointerId !== holoD.id) return;
    const dx = e.clientX - holoD.x, dt = Math.max(1, e.timeStamp - holoD.ts) / 1000;
    holoD.x = e.clientX; holoD.ts = e.timeStamp; holoD.moved += Math.abs(dx);
    holo.drag((dx / Math.min(innerWidth, 900)) * Math.PI * 2.2, dt);
  }
  function holoUp(e) {
    if (e.pointerId !== holoD.id) return;
    holoD.id = -1;
    if (e.pointerType !== 'mouse') ptrNow = null;
    window.removeEventListener('pointermove', holoMove);
    window.removeEventListener('pointerup', holoUp);
    window.removeEventListener('pointercancel', holoUp);
    root.classList.remove('is-grabbing');
    holo.release();
    if (e.type === 'pointercancel') return;
    if (holoD.moved < 8) { lsfx.pick3D(); holoTap(); return; }
    // un lancio deciso o un trascinamento lungo: forma successiva (verso sinistra) o precedente (verso destra)
    const total = e.clientX - holoD.sx, v = holo.velocity;
    if (Math.abs(v) > 5 || Math.abs(total) > Math.min(innerWidth, 900) * 0.28) selectCat(state.cat + (total < 0 ? 1 : -1));
  }
  catTabs.forEach((b, k) => {
    b.addEventListener('click', () => selectCat(k));
    b.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); const n = (k + (e.key === 'ArrowRight' ? 1 : -1) + 4) % 4; selectCat(n); catTabs[n].focus(); } });
  });

  // 03 la strategia: i due bottoni e la lampada
  function setMood(m, obj) {
    state.mood = m;
    root.dataset.mood = m;
    loft.setMood(m);
    $$('.js-mood').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mood === m)));
    const btn = obj || Z.strategy.buttons[m === 'red' ? 0 : 1];
    press(btn, 0.05, 'z');
    sfx.chime(m, true);
    Z.strategy.buttons.forEach((b) => gsap.to(b.userData.mat, { emissiveIntensity: b.userData.mood === m ? 0.9 : 0.15, duration: 0.6 }));
  }
  $$('.js-mood').forEach((b) => b.addEventListener('click', () => setMood(b.dataset.mood)));
  function toggleLamp() {
    state.lampOn = !state.lampOn;
    lsfx.lamp(state.lampOn);
    gsap.to(loft.lights.globeLight, { intensity: state.lampOn ? 1.4 : 0, duration: 0.4 });
    Z.strategy.lamp.userData.bulb.material = state.lampOn ? loft.M.bulb : loft.M.bulbOff;
  }

  // 04 il metodo: un biliardo vero. Tira l'utente (trascinando indietro sul panno, o con potenza e "Shoot");
  // ogni palla del metodo (1…4) che va in buca accende il suo passo
  const stepEls = $$('.js-step');
  if (GUIDED) {
    const lead = $('[data-stop="method"] .panel__note--lead');
    if (lead) lead.textContent = tx('Guglielmo prende la stecca. Tocca una mossa, o la scena, e lui tira alla sua palla: in buca, la mossa è sbloccata.');
    const msg = $('.js-pool-msg');
    if (msg) msg.textContent = tx('Tocca una mossa: Guglielmo tira alla sua palla.');
    $$('.js-mem').forEach((b) => { const t = b.parentElement?.querySelector('.co__t'); if (t) t.textContent = b.dataset.world === '0' ? tx('Tieni premuto il bottone per entrare nei ricordi di Massimo.') : tx('Tieni premuto il bottone per entrare nei ricordi di Guglielmo.'); });
  }
  const powerEl = $('.js-power');
  const poolMsg = $('.js-pool-msg');
  function markStep(i, v) {
    stepEls[i]?.classList.toggle('is-on', v);
    stepEls[i]?.setAttribute('aria-pressed', String(v));
  }
  const say = (t) => { if (poolMsg) poolMsg.textContent = t; };
  // la barra della potenza si colora fino al cursore
  const paintPower = () => powerEl?.style.setProperty('--p', `${((powerEl.value - powerEl.min) / (powerEl.max - powerEl.min)) * 100}%`);
  powerEl?.addEventListener('input', paintPower); paintPower();
  const pool = createBilliards({
    gsap, zone: Z.method, reducedMotion,
    audio: () => (sfx.isOn() && sfx.isRunning() ? sfx.bus() : null),
    onPot: (b) => {
      if (b.step < 0) return;
      state.potted[b.step] = true; markStep(b.step, true);
      lsfx.cheer();
      const [k, v] = STEPS[b.step];
      say(`${k} ${v}`);
      live.textContent = tx('Palla {n} in buca: {x}', { n: b.step + 1, x: `${k} ${v}` });
    },
    onScratch: () => say(tx('Bianca in buca: torna al suo posto.')),
    onShot: (p) => lsfx.cue(p),
    onRest: (r) => {
      const n = state.potted.filter(Boolean).length;
      if (n === 4) say(tx('Tutte e quattro le mosse. Questo è il metodo.'));
      else if (!r.potted.length && !r.scratch) say(n ? tx('{n} su 4. Continua così.', { n }) : tx('Quasi. Mira a una palla numerata: 1, 2, 3 o 4.'));
    },
  });
  // il cabinato: Guglielmo si mette ai comandi sul lato lontano dalla camera, così lo schermo resta libero
  const arcadeSpot = (() => {
    Z.lab.arcade.updateWorldMatrix(true, true);
    const a = Z.lab.arcade.getWorldPosition(new THREE.Vector3()), f = Z.lab.fwd;
    const pan = Z.lab.buttons[0].getWorldPosition(new THREE.Vector3()).add(Z.lab.buttons[1].getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
    const spot = [a.x + f.x * 0.62, a.z - 0.42];
    return {
      path: [[0.3, -1.7], [a.x + f.x * 3.2, -1.45], [spot[0] - 0.35, spot[1] - 0.35]],
      spot, face: Math.atan2(pan.x - spot[0], pan.z - spot[1]),
      btn: (i, out) => Z.lab.buttons[i].getWorldPosition(out),
      stick: (out) => Z.lab.stick.getWorldPosition(out),
    };
  })();
  const gu = createGuglielmo({ root: Z.strategy.person, pool, stick: Z.method.cue, stand: Z.method.stand, arcade: arcadeSpot, reducedMotion, onStep: () => lsfx.step?.(),
    wc: { path: [[-0.9, -1.75], [-7.2, -1.45]], knock: bath.spots.knockG, sill: bath.spots.sill, inside: bath.spots.inside, wait: bath.spots.waitG, knockAt: bath.spots.knockAt } });
  let guWant = 'seat';
  // clic su una persona: le sue foto vere compaiono accanto alla figura (peoplecards.js)
  const pcards = createPeopleCards({
    scene, gsap, reducedMotion,
    people: {
      massimo: { root: Z.mind.person, name: 'Massimo', line: tx('La mente. Il codice. Tutto il resto.'), color: COLORS.red, photos: ['media/people/massimo.webp', 'media/people/massimo-bw.webp'], view: [0.55, 0, 1], dist: 4.4, side: 1.0, ahead: 0.9 },
      guglielmo: { root: Z.strategy.person, name: 'Guglielmo', line: tx('La strategia.'), color: COLORS.blue, photos: ['media/people/guglielmo.webp', 'media/people/guglielmo-bw.webp'], dist: 4.6 },
    },
    onOpen: () => lsfx.holoIn?.(),
    onClose: () => lsfx.holoOut?.(),
    onGlitch: () => lsfx.holoGlitch?.(),
  });
  function meet(id) {
    if (pcards.st.open === id) { pcards.hide(); return; }
    pcards.show(id, camera);
    flyTo(pcards.frame(id, camera));
  }
  function rerack() {
    pool.rerack();
    state.potted = [false, false, false, false];
    stepEls.forEach((_, i) => markStep(i, false));
    say(tx('Palle rimesse. Mira, tieni premuto, rilascia.'));
  }
  // i passi del pannello mirano alla loro palla (il tiro resta tuo)
  stepEls.forEach((b, i) => b.addEventListener('click', () => {
    if (GUIDED) { autoShot(i); return; }
    if (pool.isIn(i)) { say(tx('{x} già in buca.', { x: STEPS[i][0] })); return; }
    if (pool.aimBall(i)) { pool.showGuide(true); say(tx('Mira alla palla {n}. Regola la potenza e tira.', { n: i + 1 })); }
  }));
  // percorso guidato: il biliardo si guarda. Un tocco (sulla scena o su una mossa) e Guglielmo mira alla palla di
  // quella mossa (o alla prossima ancora in gioco) e tira; con tutte e quattro in buca le palle si rimettono
  function autoShot(i = [0, 1, 2, 3].find((k) => !pool.isIn(k))) {
    if (i === undefined) { rerack(); return; }
    if (!pool.ready() || shotQ !== null) { say(tx('Aspetta che le palle si fermino.')); return; }
    if (pool.isIn(i)) { say(tx('{x} già in buca.', { x: STEPS[i][0] })); return; }
    if (!pool.aimBall(i)) return;
    pool.showGuide(true);
    say(tx('Guglielmo mira alla palla {n}.', { n: i + 1 }));
    setTimeout(() => { if (pool.ready()) fire(0.6); }, reducedMotion ? 0 : 700);
  }
  // il tiro lo fa Guglielmo: se non è ancora al suo posto (sta arrivando, o deve girare attorno al tavolo) il colpo
  // resta in coda e parte appena si è chinato sulla stecca. La stecca non va mai da sola sulla bianca
  let shotQ = null;
  function fire(pw) {
    if (!pool.ready()) return false;
    if (gu.inPlace() && gu.st.k > 0.6) return pool.shoot(pw);
    shotQ = pw;
    return true;
  }
  $('.js-shoot')?.addEventListener('click', () => { if (!fire((Number(powerEl?.value) || 50) / 100)) say(tx('Aspetta che le palle si fermino.')); });
  $('.js-rerack')?.addEventListener('click', rerack);
  // mira con il puntatore: punto del panno sotto il dito
  const feltPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -pool.feltY);
  const feltPt = new THREE.Vector3();
  function feltAt(cx, cy) {
    if (!rayAt(cx, cy).ray.intersectPlane(feltPlane, feltPt)) return null;
    const bd = pool.bounds;
    if (Math.abs(feltPt.x - bd.x) > bd.hw + 0.22 || Math.abs(feltPt.z - bd.z) > bd.hd + 0.22) return null;
    return feltPt;
  }
  // il tavolo risponde quando sei lì: nell'area del metodo o vicino, senza volare né camminare
  const atTable = () => !nav.flight && !dive.on && !rig.st.walk && !hold.cam.k && (nav.active === IDX.method || (camera.position.distanceTo(Z.method.anchor) < 6.2 && rig.cur.r < 7.5));
  const aim = { on: false, id: -1, ax: 0, az: 0, pw: 0, len: 0, t0: 0 };
  // il tiro, in tre gesti: punta dove deve andare la bianca, tieni premuto (la stecca arretra, il cerchio si riempie),
  // lascia. Un tocco breve mira soltanto. Lo stesso cerchio dei ricordi fa da misuratore della potenza
  function aimStart(e, f) {
    aim.on = true; aim.id = e.pointerId; aim.pw = 0; aim.t0 = performance.now();
    pool.aimAt(f.x, f.z);
    setHover(null); pool.showGuide(true); guideOn = true; root.classList.add('is-aiming');
    if (tip) tip.classList.remove('is-on');
    if (holdRing) {
      holdLabel.textContent = tx('Rilascia per tirare');
      gsap.set(holdRing, { x: e.clientX, y: e.clientY }); ringOn = false; ringShow(true); holdRing.classList.add('is-hold');
      if (holdArc) holdArc.style.strokeDashoffset = '1';
    }
    lsfx.chalk();
  }
  function aimCharge() {
    if (!aim.on) return;
    aim.pw = clamp((performance.now() - aim.t0 - 160) / 1250, 0, 1);
    pool.setAim(pool.st.aim.x, pool.st.aim.z, aim.pw, { pull: aim.pw });
    if (holdArc) holdArc.style.strokeDashoffset = String(1 - aim.pw);
    if (holdLabel && aim.pw > 0) holdLabel.textContent = `${Math.round(aim.pw * 100)}%`;
  }
  function aimEnd(cancel) {
    aim.on = false;
    root.classList.remove('is-aiming');
    holdRing?.classList.remove('is-hold'); ringShow(false);
    setTimeout(() => { if (!aim.on && hold.i < 0 && holdLabel) holdLabel.textContent = touchUI ? tx('Tocca e tieni premuto') : tx('Clicca e tieni premuto'); }, 300);
    if (cancel) return;
    if (aim.pw > 0.03) { if (fire(aim.pw)) learned('orbit'); }
    else say(tx('Mirato. Ora tieni premuto per caricare e rilascia per tirare.'));
  }

  // 05 portfolio e 06 esperimenti
  function fillItem(prefix, list, i) {
    const w = list[i];
    $(`.js-${prefix}-num`).textContent = `${pad(i + 1)} / ${pad(list.length)}`;
    const name = $(`.js-${prefix}-name`), kind = $(`.js-${prefix}-kind`), link = $(`.js-${prefix}-link`);
    const set = () => { name.textContent = w.name; kind.textContent = w.kind; link.href = w.url; link.querySelector('span').textContent = w.domain; link.setAttribute('aria-label', tx('{x}: apri {d} in una nuova scheda', { x: w.name, d: w.domain })); };
    if (reducedMotion) set();
    else gsap.to([name, kind], { autoAlpha: 0, y: -8, duration: 0.15, onComplete: () => { set(); gsap.fromTo([name, kind], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.05 }); } });
  }
  function showWork(i) {
    state.work = (i + WORK.length) % WORK.length;
    fillItem('work', WORK, state.work);
    ws.show(WORK[state.work], gsap);
  }
  function showLab(i) {
    state.lab = (i + LAB.length) % LAB.length;
    fillItem('lab', LAB, state.lab);
    crt.show(LAB[state.lab], gsap);
  }
  $('.js-work-prev')?.addEventListener('click', () => showWork(state.work - 1));
  $('.js-work-next')?.addEventListener('click', () => showWork(state.work + 1));
  function arcadeBtn(k) {
    gu.press(k);
    press(Z.lab.caps[k], 0.012);
    if (reducedMotion) return;
    gsap.killTweensOf(Z.lab.stick.rotation);
    gsap.fromTo(Z.lab.stick.rotation, { z: k ? -0.38 : 0.38 }, { z: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' });
  }
  $('.js-lab-prev')?.addEventListener('click', () => { arcadeBtn(0); showLab(state.lab - 1); });
  $('.js-lab-next')?.addEventListener('click', () => { arcadeBtn(1); showLab(state.lab + 1); });

  // il flipper: si gioca davvero (pinball.js). Clic sul flipper: la camera va al posto del giocatore
  // superati i punti del premio esce il biglietto: email e telefono per la consulenza gratuita (Netlify Forms)
  const ticket = $('.js-ticket'), claimBtn = $('.js-claim'), ticketMsg = $('.js-ticket-msg');
  const tk = { open: false, sent: false, timer: 0, score: 0 };
  const fmtPts = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  function openTicket() {
    clearTimeout(tk.timer);
    if (!ticket || tk.open || tk.sent || !pin.st.active) return;
    tk.open = true;
    pin.setFlipper(-1, false); pin.setFlipper(1, false);
    tk.score = Math.max(tk.score, pin.st.score);
    $('.js-ticket-score').value = String(tk.score);
    $('.js-ticket-pts').textContent = fmtPts(tk.score);
    ticket.hidden = false;
    lsfx.prize?.();
    setTimeout(() => $('input[name="email"]', ticket)?.focus({ preventScroll: true }), 60);
  }
  function closeTicket() {
    clearTimeout(tk.timer);
    if (!ticket || !tk.open) return;
    tk.open = false; ticket.hidden = true;
    document.activeElement?.blur?.();
  }
  function pinEvent(ev, score) {
    if (ev === 'prize') {
      tk.score = score; live.textContent = tx('Hai vinto una consulenza gratuita.');
      if (tk.sent) return;
      if (claimBtn) claimBtn.hidden = false;
      tk.timer = setTimeout(openTicket, reducedMotion ? 300 : 1600);
    } else if (ev === 'over' && pin.st.prize && !tk.sent) tk.timer = setTimeout(openTicket, 1200);
  }
  const goalEl = $('.js-pin-goal'), goalT = $('.js-pin-goal-t'), goalB = $('.js-pin-goal-b');
  let goalShown = -1;
  function paintGoal() {
    if (!goalEl) return;
    const sc = Math.round(pin.st.score), won = pin.st.prize || tk.sent;
    if (sc === goalShown) return; goalShown = sc;
    goalB.style.setProperty('--p', String(Math.min(1, sc / PRIZE)));
    goalEl.classList.toggle('is-won', !!won);
    goalT.textContent = tk.sent ? tx('Consulenza prenotata') : won ? tx('Consulenza gratuita vinta') : tx('{x} alla consulenza gratuita', { x: fmtPts(Math.max(0, PRIZE - sc)) });
  }
  claimBtn?.addEventListener('click', openTicket);
  $('.js-ticket-x')?.addEventListener('click', closeTicket);
  ticket?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(ticket);
    if (fd.get('bot-field')) return;
    const btn = $('button[type="submit"]', ticket);
    btn.disabled = true; ticketMsg.textContent = tx('Invio…'); ticketMsg.dataset.state = '';
    try {
      const r = await fetch(ticket.getAttribute('action') || '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fd).toString() });
      if (!r.ok) throw new Error(String(r.status));
      tk.sent = true;
      ticketMsg.dataset.state = 'ok';
      ticketMsg.textContent = tx('Ricevuto. Ti richiamiamo noi.');
      ticket.classList.add('is-sent');
      if (claimBtn) claimBtn.hidden = true;
      lsfx.success();
      $('.js-ticket-x')?.focus({ preventScroll: true });
    } catch {
      ticketMsg.dataset.state = 'err';
      ticketMsg.textContent = tx('Non è andato a buon fine. Riprova tra un momento.');
    } finally { btn.disabled = false; }
  });
  const pin = createPinball({ pb: Z.lab.pinball, M: loft.M, gsap, sfx: lsfx, reducedMotion, onEvent: pinEvent });
  const pinCam = { k: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 46 };
  const pinHud = $('.js-pinhud'), pinPad = $('.js-pinpad');
  function pinballPlay() {
    if (pin.st.active || state.playing) return;
    stopTour();
    if (nav.active !== IDX.lab) { fly(IDX.lab, pinballPlay); return; }
    const P = pin.playerPose();
    pinCam.pos.copy(P.pos); pinCam.look.copy(P.look); pinCam.fov = P.fov;
    pin.setActive(true);
    lsfx.coin();
    root.classList.add('is-pin');
    if (pinHud) pinHud.hidden = false;
    if (pinPad) pinPad.hidden = false;
    gsap.to(pinCam, { k: 1, duration: reducedMotion ? 0.01 : 1.2, ease: 'power3.inOut', overwrite: true });
    // il fuoco non va sul pulsante Exit: la barra spaziatrice è il lanciapalla, non deve chiudere il gioco
    document.activeElement?.blur?.();
  }
  function exitPin() {
    if (!pin.st.active) return;
    closeTicket();
    pin.setActive(false);
    root.classList.remove('is-pin');
    if (pinHud) pinHud.hidden = true;
    if (pinPad) pinPad.hidden = true;
    gsap.to(pinCam, { k: 0, duration: reducedMotion ? 0.01 : 1.0, ease: 'power3.inOut', overwrite: true, onComplete: () => land(IDX.lab) });
  }
  $('.js-pin-exit')?.addEventListener('click', exitPin);

  /* ---------------- il bagno segreto: la libreria-porta si apre, si entra camminando, trascinando si guarda attorno ---------------- */
  const bathCam = { k: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 46 };
  // la posa dentro il bagno: posizione e sguardo (yaw 0 = verso +z, π = verso -z; pitch negativo = in basso)
  const bathLook = { pos: new THREE.Vector3(), yaw: Math.PI, pitch: 0, fov: 30, tl: null };
  const bathHud = $('.js-bathhud');
  const bdir = new THREE.Vector3();
  const unwrapTo = (from, to) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return from + d; };
  function bathApply() {
    const cp = Math.cos(bathLook.pitch);
    bdir.set(Math.sin(bathLook.yaw) * cp, Math.sin(bathLook.pitch), Math.cos(bathLook.yaw) * cp);
    bathCam.pos.copy(bathLook.pos);
    bathCam.look.copy(bathLook.pos).addScaledVector(bdir, 3);
    bathCam.fov = bathLook.fov;
  }
  // l'obiettivo si allarga sugli schermi stretti, per avere dentro la stanza
  const bathFov = (v) => v.fov || (innerWidth < innerHeight ? 86 : 72);
  const BATH_VIA = { pos: [-7.7, 2.3, 0.45], yaw: Math.PI + 0.5, pitch: -0.2, fov: 40 };
  // una tappa del cammino: posizione, sguardo e obiettivo insieme
  function bathStep(tl, v, dur, ease = 'power2.inOut', at = '>') {
    const q = reducedMotion ? 0.01 : dur;
    const yaw = unwrapTo(tl.__yaw ?? bathLook.yaw, v.yaw); tl.__yaw = yaw;
    tl.to(bathLook.pos, { x: v.pos[0], y: v.pos[1], z: v.pos[2], duration: q, ease }, at)
      .to(bathLook, { yaw, pitch: v.pitch, fov: bathFov(v), duration: q, ease }, '<');
    return tl;
  }
  function bathMove(v, dur) {
    bathLook.tl?.kill();
    const tl = gsap.timeline(); bathLook.tl = tl;
    return bathStep(tl, v, dur, 'power2.inOut', 0);
  }
  function bathDrag(dx, dy) {
    if (!bathM.ready) return;
    const sp = 2.2 * (bathLook.fov / 72);
    const lo = Math.PI - 1.0, y0 = ((bathLook.yaw - lo) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) + lo;
    bathLook.yaw = clamp(y0 + dx * sp, lo, Math.PI + 3.5);
    bathLook.pitch = clamp(bathLook.pitch + dy * sp, -1.35, 0.7);
  }
  // chi è dentro? bussa, e chi è dentro risponde "occupato"
  function occupiedKnock() {
    const w = wcTrip.claim;
    lsfx.knockDoor();
    if (w && w !== 'user') setTimeout(() => lsfx.occupied(w), reducedMotion ? 80 : 900);
    bath.wrong(gsap, reducedMotion);
    live.textContent = tx('Occupato');
  }
  function enterBath() {
    if (bathM.on || codeM.on) return;
    stopTour();
    if (rig.st.walk) setWalk(false);
    if (nav.active !== IDX.make || nav.flight) { fly(IDX.make, enterBath); return; }
    if (wcTrip.claim && wcTrip.claim !== 'user') { occupiedKnock(); return; }
    bathM.on = true; bathM.ready = false;
    wcTrip.claim = 'user'; bath.setOcc('user');
    root.classList.add('is-bath');
    if (bathHud) bathHud.hidden = false;
    // si parte da dove guarda ora la camera: prima dalla finestra sul corridoio, poi davanti alla porta, poi dentro
    camera.getWorldDirection(bdir);
    bathLook.tl?.kill();
    bathLook.pos.copy(camera.position); bathLook.yaw = Math.atan2(bdir.x, bdir.z); bathLook.pitch = Math.asin(clamp(bdir.y, -1, 1)); bathLook.fov = camera.fov;
    bathApply(); bathCam.k = 1;
    const tl = gsap.timeline({ onComplete: () => { bathM.ready = true; } }); bathLook.tl = tl;
    bathStep(tl, BATH_VIA, 1.0, 'power2.inOut', 0);
    bathStep(tl, bath.view.out, 1.0);
    tl.add(() => bath.setDoor(true, gsap, { sfx: lsfx, reducedMotion, onDone: () => { bath.st.open = true; } }), '<0.15');
    bath.lightOn(true, gsap);
    bathStep(tl, bath.view.in, 2.3, 'power2.inOut', '>0.7');
    live.textContent = tx('Il bagno segreto');
    label.textContent = areaLabel('bath', AREA_LABEL.bath);
  }
  function exitBath(fast = false, back0 = true) {
    if (!bathM.on) return;
    bathM.on = false; bathM.ready = false;
    label.textContent = stopLabel(IDX.make);
    root.classList.remove('is-bath');
    if (bathHud) bathHud.hidden = true;
    if (bath.magSt.on) bath.magPut(gsap, { sfx: lsfx, reducedMotion });
    if (bath.rollSt.out) bath.rollToggle(gsap, { sfx: lsfx, reducedMotion });
    bathLook.tl?.kill();
    const done = () => {
      bath.setDoor(false, gsap, { sfx: lsfx, reducedMotion });
      bath.lightOn(false, gsap);
      bath.st.open = false;
      if (wcTrip.claim === 'user') { wcTrip.claim = null; bath.setOcc(null); }
    };
    const tl = gsap.timeline(); bathLook.tl = tl;
    if (!fast) {
      bathStep(tl, bath.view.out, 1.6, 'power2.inOut', 0);
      tl.add(done);
      bathStep(tl, BATH_VIA, 1.0, 'power2.inOut', '>0.35');
    } else done();
    const back = back0 && !nav.flight;
    tl.to(bathCam, { k: 0, duration: reducedMotion ? 0.01 : 1.1, ease: 'power3.inOut', onComplete: () => { if (back && !nav.flight) land(IDX.make); } }, fast ? 0 : '>-0.2');
  }
  // il rotolo: si srotola e la camera scende a leggere i crediti; di nuovo, si riavvolge e si torna a guardare la stanza
  function bathRoll() {
    const out = !bath.rollSt.out;
    bath.rollToggle(gsap, { sfx: lsfx, reducedMotion });
    bathMove(out ? bath.view.roll : bath.view.in, out ? 1.3 : 1.1);
  }
  // la rivista appesa: il primo tocco avvicina la camera, poi ogni tocco gira la pagina all'insù come un calendario;
  // tornati alla copertina (o con Esc) la camera torna a guardare la stanza
  // davanti al calendario: la camera si mette alla distanza a cui entra tutto, con un po' di margine, su qualsiasi schermo
  const magView = () => {
    const v = bath.view.mag, [mw, mh] = bath.view.magSize, fov = innerWidth < innerHeight ? 64 : v.fov;
    const t = Math.tan((fov * Math.PI) / 360), aspect = innerWidth / innerHeight, tall = aspect < 1;
    // in alto c'è la barra, in basso il riquadro del bagno: in altezza resta libero circa il 70% dello schermo
    const d = Math.max((mh * 1.45) / 2 / t, (mw * 1.12) / 2 / (t * aspect), 0.6);
    // la camera scende un po': il calendario sale nello spazio libero (sul telefono il riquadro in basso è più alto)
    const yOff = d * t * (tall ? 0.15 : 0.06);
    return { ...v, fov, pos: [v.pos[0] - 0.84 + d, v.pos[1] - yOff, v.pos[2]] };
  };
  function magClose() {
    if (!bath.magSt.on) return;
    bath.magPut(gsap, { sfx: lsfx, reducedMotion });
    if (bathM.on) bathMove(bath.view.in, 1.1);
  }
  function bathMag() {
    if (!bath.magSt.on) { bath.magTake(gsap, { sfx: lsfx, reducedMotion }); bathMove(magView(), 1.2); live.textContent = tx('La rivista: tocca per girare pagina'); return; }
    bath.magNext(gsap, { sfx: lsfx, reducedMotion, onDone: (j) => { if (j === -1) setTimeout(magClose, 700); } });
  }
  bath.setWork([...WORK, ...LAB]);

  /* ---------------- le gite in bagno di Massimo e Guglielmo ---------------- */
  // si preme il tasto: la persona si alza, va alla porta, bussa se è occupato (e aspetta il suo turno), altrimenti
  // apre ed entra; dentro resta qualche secondo, tira lo sciacquone, esce e la porta si richiude
  function wcCall(who) {
    const T = wcTrip[who], P = who === 'massimo' ? ms : gu;
    bath.pressButton(who, gsap); lsfx.uiClick?.();
    if (T.want || P.onWc()) return;
    T.want = true; T.tIn = 0;
    live.textContent = who === 'massimo' ? tx('Massimo va in bagno') : tx('Guglielmo va in bagno');
  }
  function wcRelease(who) {
    if (wcTrip.claim !== who) return;
    wcTrip.claim = null; bath.setOcc(null);
    bath.setDoor(false, gsap, { sfx: lsfx, reducedMotion }); bath.lightOn(false, gsap);
    wcTrip[who].opening = false;
  }
  function wcTick(dt) {
    for (const who of ['massimo', 'guglielmo']) {
      const T = wcTrip[who], P = who === 'massimo' ? ms : gu, g = T.g, m = P.st.mode;
      g.gate = false; g.wait = false; g.out = false;
      if (m === 'door' || m === 'wait') {
        const other = wcTrip.claim && wcTrip.claim !== who;
        if (other) {
          g.wait = true;
          if (m === 'door' && T.lastMode !== 'door') { T.kT = 0; T.knocked = false; }
          // dopo un po' d'attesa si torna alla porta a bussare di nuovo (e da dentro rispondono un'altra volta)
          if (m === 'wait') { T.waitT += dt; if (T.waitT > 5.5 && T.reknock < 2) { T.waitT = 0; T.reknock++; g.wait = false; } }
        } else {
          T.waitT = 0; T.reknock = 0;
          if (!wcTrip.claim) { wcTrip.claim = who; bath.setOcc(who); }
          if (!T.opening) { T.opening = true; bath.setDoor(true, gsap, { sfx: lsfx, reducedMotion }); bath.lightOn(true, gsap); }
          g.gate = bath.st.doorK > 0.96 && !bath.st.busy;
        }
      }
      // la mano che bussa e il suono: tre colpi, poi la voce di chi è dentro
      if (T.kT >= 0) {
        T.kT += dt;
        if (!T.knocked && T.kT > 0.25) { T.knocked = true; lsfx.knockDoor(); const o = wcTrip.claim; if (o && o !== 'user') setTimeout(() => lsfx.occupied(o), reducedMotion ? 80 : 900); }
        if (T.kT > 1.4) T.kT = -1;
      }
      g.knock = T.kT;
      // dentro: si chiude la porta alle spalle, sciacquone, si riapre la porta e si esce
      if (m === 'in') {
        T.wasIn = true; T.tIn += dt;
        if (T.tIn > 0.7 && !T.shut) { T.shut = true; bath.setDoor(false, gsap, { sfx: lsfx, reducedMotion }); }
        if (T.tIn > 16 && !T.flushed) { T.flushed = true; bath.poke('wc', gsap, { sfx: lsfx, reducedMotion }); }
        if (T.tIn > 19 && !T.reopen) { T.reopen = true; bath.setDoor(true, gsap, { sfx: lsfx, reducedMotion }); }
        if (T.reopen && bath.st.doorK > 0.96 && !bath.st.busy) g.out = true;
      }
      if (m === 'exit') T.want = false;
      if (m === 'fromWc' || !P.onWc()) {
        if (T.wasIn) { T.wasIn = false; T.tIn = 0; T.flushed = false; T.shut = false; T.reopen = false; wcRelease(who); }
        else if (wcTrip.claim === who) wcRelease(who);   // ci ha rinunciato prima di entrare
      }
      T.lastMode = m;
    }
  }
  $('.js-bath-exit')?.addEventListener('click', () => exitBath());

  /* ---------------- la libreria segreta si apre con un codice di 4 cifre ---------------- */
  const SECRET = '2222';
  const codeHud = $('.js-codehud'), codeD = $('.js-code-d');
  const codeM = { on: false, v: '', lock: false };
  const drawCode = (cls) => {
    if (!codeD) return;
    [...codeD.children].forEach((d, i) => d.classList.toggle('on', i < codeM.v.length));
    codeD.classList.remove('is-no', 'is-ok');
    if (cls) { void codeD.offsetWidth; codeD.classList.add(cls); }
  };
  function askCode() {
    if (bathM.on || codeM.on) return;
    if (wcTrip.claim && wcTrip.claim !== 'user') { occupiedKnock(); return; }
    if (bath.st.busy) return;
    if (bath.st.unlocked) { enterBath(); return; }
    stopTour();
    if (rig.st.walk) setWalk(false);
    if (nav.active !== IDX.make || nav.flight) { fly(IDX.make, askCode); return; }
    codeM.on = true; codeM.v = ''; codeM.lock = false;
    label.textContent = areaLabel('bath', AREA_LABEL.bath);
    drawCode();
    root.classList.add('is-code');
    if (codeHud) { codeHud.hidden = false; $('.js-code-keys button[data-k="1"]')?.focus({ preventScroll: true }); }
    live.textContent = tx('Libreria segreta');
  }
  function closeCode() {
    if (!codeM.on) return;
    codeM.on = false; codeM.v = '';
    if (!bathM.on && nav.active >= 0) label.textContent = stopLabel(nav.active);
    root.classList.remove('is-code');
    if (codeHud) codeHud.hidden = true;
  }
  function pressCode(k) {
    if (!codeM.on || codeM.lock) return;
    if (k === 'del') { codeM.v = codeM.v.slice(0, -1); lsfx.keyBeep(0); drawCode(); return; }
    if (/^\d$/.test(k)) { if (codeM.v.length < 4) { codeM.v += k; lsfx.keyBeep(Number(k)); drawCode(); } if (codeM.v.length < 4) return; }
    else if (k !== 'ok') return;
    if (codeM.v.length < 4) { lsfx.codeNo(); bath.wrong(gsap, reducedMotion); drawCode('is-no'); return; }
    codeM.lock = true;
    if (codeM.v === SECRET) {
      drawCode('is-ok'); bath.unlock(); lsfx.codeOk(); live.textContent = tx('Codice giusto');
      setTimeout(() => { closeCode(); enterBath(); }, reducedMotion ? 60 : 650);
    } else {
      lsfx.codeNo(); bath.wrong(gsap, reducedMotion); drawCode('is-no'); live.textContent = tx('Codice sbagliato');
      setTimeout(() => { codeM.v = ''; codeM.lock = false; drawCode(); }, reducedMotion ? 60 : 520);
    }
  }
  $$('.js-code-keys button').forEach((b) => b.addEventListener('click', () => pressCode(b.dataset.k)));
  $('.js-code-exit')?.addEventListener('click', closeCode);
  // con il tastierino aperto la tastiera serve a digitare (cifre, Backspace, Invio) e a uscire (Esc)
  window.addEventListener('keydown', (e) => {
    if (!codeM.on) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeCode(); return; }
    if (/^\d$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); pressCode(e.key); return; }
    if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); pressCode('del'); return; }
    if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); e.stopImmediatePropagation(); pressCode('ok'); return; }
    if (e.target.closest && e.target.closest('button, a, input')) return;
    if (/^(Arrow|Page|Key[WASDQE])/.test(e.code) || e.key === ' ' || e.key === 'Home' || e.key === 'End') { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('resize', () => { if (bathM.on && !bathLook.tl?.isActive()) bathLook.fov = bathFov(bath.view.in); });
  // dentro il bagno la tastiera serve solo per uscire
  window.addEventListener('keydown', (e) => {
    if (!bathM.on) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (bath.magSt.on) magClose(); else exitBath(); return; }
    const ka = keyArea(e);
    if (ka) { e.preventDefault(); e.stopImmediatePropagation(); if (ka !== 'bath') goArea(ka); return; }
    if (e.target.closest && e.target.closest('button, a, input')) return;
    if (/^Arrow/.test(e.code) && bathM.ready) { e.preventDefault(); e.stopImmediatePropagation(); bathDrag(e.code === 'ArrowLeft' ? 0.06 : e.code === 'ArrowRight' ? -0.06 : 0, e.code === 'ArrowUp' ? -0.04 : e.code === 'ArrowDown' ? 0.04 : 0); return; }
    if (/^(Arrow|Page|Digit|Key[WASDQE])/.test(e.code) || e.key === ' ' || e.key === 'Home' || e.key === 'End') { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('resize', () => { if (!pin.st.active) return; const P = pin.playerPose(); pinCam.pos.copy(P.pos); pinCam.look.copy(P.look); pinCam.fov = P.fov; });
  // tastiera: alette con frecce, Z/M o Shift; lanciapalla con Spazio, Invio o freccia giù
  const PIN_L = { ArrowLeft: 1, KeyZ: 1, ShiftLeft: 1, KeyA: 1 }, PIN_R = { ArrowRight: 1, KeyM: 1, ShiftRight: 1, Slash: 1, KeyL: 1 }, PIN_P = { Space: 1, Enter: 1, ArrowDown: 1 };
  function pinKey(e, down) {
    if (!pin.st.active) return false;
    if (e.key === 'Escape') { if (down) { if (tk.open) closeTicket(); else exitPin(); } e.preventDefault(); return true; }
    if (e.target.closest && e.target.closest('.js-claim')) return false;
    if (tk.open && !(e.target.closest && e.target.closest('.ticket'))) { if (e.code !== 'Tab') e.preventDefault(); return e.code !== 'Tab'; }
    if (e.code === 'Enter' && e.target.closest && e.target.closest('.js-pin-exit, .ticket')) return false; // Invio sul pulsante resta un clic
    if (e.target.closest && e.target.closest('.ticket')) return false; // nel biglietto si scrive
    if (PIN_L[e.code]) { pin.setFlipper(-1, down); e.preventDefault(); return true; }
    if (PIN_R[e.code]) { pin.setFlipper(1, down); e.preventDefault(); return true; }
    if (PIN_P[e.code]) { if (!e.repeat) pin.plunge(down); e.preventDefault(); return true; }
    return true;
  }
  window.addEventListener('keydown', (e) => { if (pinKey(e, true)) e.stopImmediatePropagation(); }, true);
  window.addEventListener('keyup', (e) => { if (pinKey(e, false)) e.stopImmediatePropagation(); }, true);
  // dita e mouse: metà sinistra e metà destra dello schermo sono le due alette; con la pallina nel lanciapalla
  // si tiene premuto per caricare e si lascia per tirare
  if (pinPad) {
    const held = new Map();
    pinPad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (tk.open) return;
      pinPad.setPointerCapture?.(e.pointerId);
      const what = !pin.st.playing || (pin.st.inLane && !pin.st.lost) ? 'p' : e.clientX < innerWidth / 2 ? 'l' : 'r';
      held.set(e.pointerId, what);
      if (what === 'p') pin.plunge(true); else pin.setFlipper(what === 'l' ? -1 : 1, true);
    });
    const up = (e) => {
      const what = held.get(e.pointerId); if (!what) return;
      held.delete(e.pointerId);
      if (what === 'p') pin.plunge(false); else pin.setFlipper(what === 'l' ? -1 : 1, false);
    };
    pinPad.addEventListener('pointerup', up); pinPad.addEventListener('pointercancel', up);
    pinPad.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // il cabinato: l'esperimento si accende DENTRO il suo schermo. La camera si ferma davanti al cabinato con lo schermo
  // all'80% della vista; il sito gira in un iframe allineato al vetro del CRT, il loft resta visibile tutto intorno
  const playEl = $('#play');
  const playScreen = $('.play__screen', playEl);
  const playFrame = $('.js-play-frame'), playVideo = $('.js-play-video'), playFlash = $('.js-play-flash');
  const dive = { on: false, st: { e: 0 }, from: null, to: null, tween: null }; // compatibilità: il tuffo non c'è più
  let rendering = true;
  const arcCam = { k: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 34 };
  const NOOP_AMB = { set() {}, stop() {} };
  let arcAmb = NOOP_AMB, playSkip = 0;
  function crtPose() {
    const bz = Z.lab.bezel;
    bz.updateWorldMatrix(true, false);
    const c = new THREE.Vector3().setFromMatrixPosition(bz.matrixWorld);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(bz.matrixWorld);
    return { c, n };
  }
  // davanti al CRT (0,50 x 0,38 m): l'80% della vista sul lato che arriva prima al bordo; sul telefono un po' di più
  function arcadePose() {
    const { c, n } = crtPose();
    const fov = 34, th = Math.tan(THREE.MathUtils.degToRad(fov / 2)), asp = innerWidth / innerHeight;
    const fill = innerWidth < 700 ? 0.92 : 0.78;
    const d = Math.max(0.38 / (fill * 2 * th), 0.5 / (fill * 2 * th * asp));
    // di fronte al vetro, centrato: sopra resta la barra del sito, sotto quella del gioco
    return { pos: c.clone().addScaledVector(n, d), look: c.clone(), fov };
  }
  // l'iframe segue i quattro angoli del vetro proiettati sullo schermo (con la stessa distorsione della lente)
  const crtCorners = [[-0.25, 0.19], [0.25, 0.19], [0.25, -0.19], [-0.25, -0.19]].map(([x, y]) => new THREE.Vector3(x, y, 0.006));
  const pv = new THREE.Vector3();
  function placePlay() {
    if (!state.playing) return;
    const bz = Z.lab.bezel; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of crtCorners) {
      pv.copy(p).applyMatrix4(bz.matrixWorld).project(camera);
      const [u, v] = sceneToScreen(pv.x * 0.5 + 0.5, pv.y * 0.5 + 0.5);
      const x = u * innerWidth, y = (1 - v) * innerHeight;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    playScreen.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${(x1 - x0).toFixed(1)}px;height:${(y1 - y0).toFixed(1)}px`;
  }
  function fillPlay(i) {
    const it = LAB[i];
    $('.js-play-num').textContent = `${pad(i + 1)} / ${pad(LAB.length)}`;
    $('.js-play-name').textContent = it.name;
    const open = $('.js-play-open');
    open.href = it.url; open.setAttribute('aria-label', tx('Apri {x} in una nuova scheda', { x: it.name }));
    playEl.classList.remove('is-live');
    $('.js-play-boot-t').textContent = tx('Carico {x}', { x: it.name });
    if (it.video) { playVideo.src = it.video; playVideo.play().catch(() => {}); } else { playVideo.removeAttribute('src'); playVideo.poster = it.cover; }
    playFrame.onload = () => { if (playFrame.src.startsWith(it.url)) setTimeout(() => { playEl.classList.add('is-live'); lsfx.success(); }, 350); };
    playFrame.src = it.url;
  }
  // il marquee lampeggia come quando si infila il gettone
  function marqueeFlash(n = 6) {
    const m = Z.lab.marquee?.material;
    if (!m || reducedMotion || m.emissiveIntensity === undefined) return;
    const base = m.userData.base ?? (m.userData.base = m.emissiveIntensity);
    gsap.killTweensOf(m);
    gsap.fromTo(m, { emissiveIntensity: base * 3 }, { emissiveIntensity: base, duration: 0.09, repeat: n, yoyo: true, onComplete: () => { m.emissiveIntensity = base; } });
  }
  // accensione del CRT: una riga bianca che si apre in verticale, poi il quadro
  function powerOn() {
    playEl.hidden = false;
    // la barra resta focalizzabile: entra in opacità, la visibilità torna subito (lo spegnimento la nasconde)
    gsap.killTweensOf('.play__hud');
    gsap.set('.play__hud', { visibility: 'visible', opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 18 });
    placePlay();
    if (reducedMotion) return;
    gsap.fromTo(playScreen, { scaleY: 0.006, scaleX: 0.6, filter: 'brightness(4)' }, { scaleX: 1, duration: 0.18, ease: 'power2.out' });
    gsap.to(playScreen, { scaleY: 1, duration: 0.42, delay: 0.16, ease: 'expo.out' });
    gsap.to(playScreen, { filter: 'brightness(1)', duration: 0.9, delay: 0.2, ease: 'power2.out', clearProps: 'filter,transform' });
    gsap.fromTo(playFlash, { opacity: 1 }, { opacity: 0, duration: 0.9, delay: 0.15, ease: 'power2.out' });
    gsap.to('.play__hud', { opacity: 1, y: 0, duration: 0.6, delay: 0.5, ease: 'expo.out' });
  }
  function openPlay(i = state.lab) {
    if (state.playing || arcCam.k > 0.01) return;
    stopTour();
    state.lab = (i + LAB.length) % LAB.length;
    if (nav.active !== IDX.lab) {
      // prima la camera arriva al cabinato, poi si avvicina allo schermo
      fly(IDX.lab, () => openPlay(state.lab));
      return;
    }
    if (!labLoaded) { labLoaded = true; showLab(state.lab); }
    const P = arcadePose();
    arcCam.pos.copy(P.pos); arcCam.look.copy(P.look); arcCam.fov = P.fov;
    state.playing = true;
    root.classList.add('is-playing');
    lsfx.coin(); marqueeFlash(8);
    fillPlay(state.lab);
    gsap.to(arcCam, { k: 1, duration: reducedMotion ? 0.01 : 1.25, ease: 'power3.inOut', overwrite: true, onComplete: () => {
      if (!state.playing) return;
      lsfx.boot(); powerOn();
      arcAmb.stop(); arcAmb = lsfx.arcadeAmbience() || NOOP_AMB;
      crt.pause();
      requestAnimationFrame(() => { if (state.playing) $('.js-play-exit').focus({ preventScroll: true }); });
    } });
  }
  function closePlay() {
    if (!state.playing) return;
    state.playing = false;
    arcAmb.stop(); arcAmb = NOOP_AMB;
    lsfx.powerDown();
    const done = () => {
      playEl.hidden = true;
      playFrame.onload = null; playFrame.src = 'about:blank'; playVideo.pause();
      root.classList.remove('is-playing');
      crt.resume();
      gsap.to(arcCam, { k: 0, duration: reducedMotion ? 0.01 : 1.0, ease: 'power3.inOut', overwrite: true, onComplete: () => land(IDX.lab) });
      $('.js-play')?.focus({ preventScroll: true });
    };
    if (reducedMotion || playEl.hidden) { done(); return; }
    // spegnimento: il quadro si schiaccia in una riga, poi in un punto
    gsap.timeline({ onComplete: done })
      .to('.play__hud', { autoAlpha: 0, y: 18, duration: 0.25 }, 0)
      .to(playScreen, { scaleY: 0.006, filter: 'brightness(3)', duration: 0.22, ease: 'power3.in' }, 0)
      .to(playScreen, { scaleX: 0, duration: 0.18, ease: 'power2.in' }, 0.22);
  }
  function playStep(d) {
    state.lab = (state.lab + d + LAB.length) % LAB.length;
    arcadeBtn(d > 0 ? 1 : 0);
    lsfx.arcadeStep(d); marqueeFlash(3);
    fillItem('lab', LAB, state.lab);
    crt.show(LAB[state.lab], gsap);
    if (!reducedMotion) gsap.fromTo(playFlash, { opacity: 0.85 }, { opacity: 0, duration: 0.45 });
    fillPlay(state.lab);
  }
  $('.js-play')?.addEventListener('click', () => openPlay(state.lab));
  $('.js-play-exit')?.addEventListener('click', closePlay);
  $('.js-play-prev')?.addEventListener('click', () => playStep(-1));
  $('.js-play-next')?.addEventListener('click', () => playStep(1));
  playEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePlay(); }
  });
  window.addEventListener('resize', () => {
    if (!state.playing) return;
    const P = arcadePose(); arcCam.pos.copy(P.pos); arcCam.look.copy(P.look); arcCam.fov = P.fov;
  });

  // 07 il bar: quattro classici preparati dal barman; poi due righe e ci si vede per un cocktail
  const barCtl = createBar({ gsap, bar: Z.bar.bar, B: Z.bar.B, M: loft.M, reducedMotion, renderer, onServed: served, sfx: lsfx });
  const barman = createBarman({ M: loft.M, bar: Z.bar.bar, hands: barCtl.state.hands, reducedMotion });
  // il barman si clicca: saluta e chiede cosa servire
  const barmanPick = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.62, 4, 10), loft.M.proxy);
  barmanPick.position.set(0, 0.42, 0); barmanPick.userData.barman = true; barmanPick.userData.noAO = true;
  barmanPick.castShadow = false; barmanPick.receiveShadow = false;
  barman.root.add(barmanPick);
  allPicks.push(barmanPick); zoneOf.set(barmanPick, 'bar');
  // mentre il barista prepara, la camera scivola verso il bancone (il pannello resta aperto); torna al primo gesto
  // o qualche secondo dopo il servizio
  const barCam = { k: 0, want: 0, until: Infinity, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 38 };
  // in verticale la camera arretra e si apre: barman, shaker e bicchiere devono stare tutti nella metà libera
  function barPose() {
    const tall = innerWidth / innerHeight < 0.8;
    Z.bar.bar.updateWorldMatrix(true, false);
    Z.bar.bar.localToWorld(barCam.pos.set(tall ? -0.4 : -0.8, tall ? 2.35 : 2.0, tall ? 3.5 : 2.15));
    Z.bar.bar.localToWorld(barCam.look.set(tall ? -0.25 : -0.05, tall ? 1.18 : 1.12, tall ? 0.25 : 0.22));
    barCam.fov = tall ? 46 : 38;
  }
  barPose();
  window.addEventListener('resize', barPose);
  const barCamOff = (e) => { if (barCam.want && !isUI(e.target)) barCam.want = 0; };
  ['wheel', 'pointerdown'].forEach((ev) => window.addEventListener(ev, barCamOff, { passive: true, capture: true }));
  const drinkBtns = $$('.js-drink');
  const recipeEl = $('.js-recipe'), drinkField = $('.js-drink-field'), orderEl = $('.js-order'), orderT = $('.js-order-t'), orderMsg = $('.js-order-msg');
  const slipBtn = $('.js-slip'), slipDrink = $('.js-slip-drink');
  const WELCOME = orderT ? orderT.textContent : '';
  // il conto (il modulo di contatto) esce solo quando lo si chiede
  function openSlip(v) {
    if (!orderEl || orderEl.classList.contains('is-open') === v) return;
    orderEl.classList.toggle('is-open', v);
    slipBtn?.setAttribute('aria-expanded', String(v));
    slipBtn?.classList.remove('is-ready');
    if (v) { lsfx.paper?.(); setTimeout(() => $('input[name="name"]', orderEl)?.focus({ preventScroll: true }), reducedMotion ? 0 : 500); }
    else { lsfx.close3D?.(); if (orderEl.contains(document.activeElement)) slipBtn?.focus({ preventScroll: true }); }
  }
  slipBtn?.addEventListener('click', () => openSlip(!orderEl.classList.contains('is-open')));
  $('.js-slip-x')?.addEventListener('click', () => openSlip(false));
  orderEl?.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); openSlip(false); } });
  // "Benvenuti da Two Buttons": il barman alza la mano e suona il campanello del bancone
  function greet() {
    if (nav.active !== IDX.bar) { go(IDX.bar); return; }
    barman.greet();
    lsfx.bell?.();
    if (orderT && !barCtl.state.busy) orderT.textContent = WELCOME;
    live.textContent = WELCOME;
  }
  state.drink = 0;
  function paintDrink(i) {
    drinkBtns.forEach((b, k) => { b.setAttribute('aria-checked', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    if (recipeEl) recipeEl.textContent = DRINKS[i].recipe;
    if (drinkField) drinkField.value = DRINKS[i].name;
    if (slipDrink) slipDrink.textContent = DRINKS[i].name;
  }
  function pickDrink(i) {
    i = (i + DRINKS.length) % DRINKS.length;
    state.drink = i;
    paintDrink(i);
    if (barCtl.state.busy) barCtl.state.tl?.progress(1);
    barCtl.make(DRINKS[i].id);
    if (!reducedMotion && nav.active === IDX.bar && !nav.flight) { barCam.want = 1; barCam.until = Infinity; }
    if (orderT) orderT.textContent = tx('Preparo un {x}…', { x: DRINKS[i].name });
    slipBtn?.classList.remove('is-ready');
    if (tip && hovered) tip.textContent = tipText(hovered);
  }
  // una bottiglia: il prossimo classico che la usa
  function drinkWith(key) {
    for (let k = 1; k <= DRINKS.length; k++) { const i = (state.drink + k) % DRINKS.length; if (DRINKS[i].parts.some(([x]) => x === key)) { pickDrink(i); return; } }
    pickDrink(state.drink);
  }
  function served(d) {
    barCam.until = performance.now() / 1000 + 3.2;
    if (orderT) orderT.textContent = tx('Il tuo {x} è pronto. Ora, l’idea.', { x: d.name });
    if (!orderEl?.classList.contains('is-open')) slipBtn?.classList.add('is-ready');
    live.textContent = tx('{x} servito.', { x: d.name });
    setTimeout(() => lsfx.cheers(), 250);
  }
  drinkBtns.forEach((b, k) => {
    b.addEventListener('click', () => pickDrink(k));
    b.addEventListener('keydown', (e) => {
      const dd = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!dd) return;
      e.preventDefault(); e.stopPropagation();
      const n = (k + dd + DRINKS.length) % DRINKS.length; pickDrink(n); drinkBtns[n].focus();
    });
  });
  paintDrink(0);
  // il modulo va a Netlify Forms (nessun indirizzo inventato: le richieste arrivano nel pannello del sito)
  orderEl?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(orderEl);
    if (fd.get('bot-field')) return;
    const btn = $('button[type="submit"]', orderEl);
    btn.disabled = true; orderMsg.textContent = tx('Invio…'); orderMsg.dataset.state = '';
    try {
      const r = await fetch(orderEl.getAttribute('action') || '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fd).toString() });
      if (!r.ok) throw new Error(String(r.status));
      orderMsg.dataset.state = 'ok';
      orderMsg.textContent = tx('Salute, {x}. Il tuo {d} è ordinato: ti scriviamo per fissare la data.', { x: String(fd.get('name') || '').split(' ')[0] || tx('amico'), d: fd.get('drink') || 'cocktail' });
      orderEl.classList.add('is-sent');
    } catch {
      orderMsg.dataset.state = 'err';
      orderMsg.textContent = tx('Non è andato a buon fine. Riprova tra un momento.');
    } finally { btn.disabled = false; }
  });

  /* ---------------- la console DJ: il mixer è nel loft, tutto si fa sul 3D ---------------- */
  // Un clic sulla console (da qualunque punto del loft) porta la camera sui piatti e Massimo arriva alla console.
  // Ogni deck: piatto (tocca = play/pausa, gira = scratch), PLAY, CUE (torna all'inizio), SYNC (prende il tempo
  // dell'altro disco), pitch (tempo ±16%), ◀ ▶ e le copertine nella cassetta (cambio disco animato), quattro pad
  // di suoni. Il mixer: gain, alti, medi, bassi e filtro per canale, master, eco, spazio, quattro effetti a tempo,
  // fader di canale e crossfader. Manopole e fader si trascinano; doppio clic su una manopola la rimette al centro.
  const DJ = Z.bar.dj.userData;
  const djHud = $('.js-djhud');
  const djM = {
    on: false, focus: 3, rate: [0, 0], arm: [0, 0], lvl: [0, 0], energy: 0, drag: null, anim: [null, null], dispT: 0,
    last: { k: '', t: 0 }, flash: [[0, 0, 0, 0], [0, 0, 0, 0]], keyF: [{ cue: 0, play: 0, sync: 0 }, { cue: 0, play: 0, sync: 0 }],
    synced: [false, false], fxT: { sweep: 0, roll: 0 }, wantT: 0, touch: null, poke: 0,
    pend: [null, null], pendT: [0, 0], press: null, // dischi in attesa che Massimo arrivi; il tasto play premuto a fine cambio
  };
  const TRK = (id) => bgm.TRACKS.find((t) => t.id === id) || bgm.TRACKS[0];
  const nowS = () => performance.now() / 1000;
  function openConsole() {
    if (djM.on) return;
    stopTour();
    sfx.unlock();
    if (!sfx.isOn()) sfx.setEnabled(true);
    if (!bgm.state().playing) bgm.play(bgm.state().track, { fade: 0.4, motor: false });
    djM.focus = djPortrait() ? 1 : 3;
    flyTo(djFrame(), () => {
      djM.on = true;
      root.classList.add('is-dj');
      if (djHud) djHud.hidden = false;
      if (djFocus) djFocus.hidden = false;
      syncFocusUI();
      live.textContent = tx('Console DJ');
      label.textContent = areaLabel('dj', AREA_LABEL.dj);
    });
  }
  // inquadrature: tutta la console, deck A, mixer, deck B (selettore in basso). Su un telefono in verticale la console
  // è più larga dello schermo, quindi si parte dal mixer e si scorre un pezzo alla volta
  const djPortrait = () => innerWidth / innerHeight < 0.85;
  function djFrame() {
    const dj = Z.bar.dj, P = djPortrait(), asp = innerWidth / innerHeight;
    dj.updateWorldMatrix(true, false);
    let pos, look, fov;
    if (djM.focus === 3) {
      // un po' più bassa: dietro la console si vede Massimo, viso compreso
      const dist = clamp(1.7 / (Math.tan(THREE.MathUtils.degToRad(20)) * asp), 1.7, 4.2);
      pos = [0, 0.95 + dist * 0.62, 0.05 + dist * 0.78]; look = [0, 1.0, -0.17]; fov = 40;
    } else if (djM.focus === 1) {
      pos = P ? [0, 2.3, 1.15] : [0, 1.78, 0.95]; look = [0, 0.95, 0.06]; fov = P ? 52 : 40;
    } else {
      const x = (djM.focus - 1) * DJ.deckX;
      pos = P ? [x * 1.2, 2.05, 1.05] : [x * 1.08, 1.78, 0.98]; look = [x, 0.95, 0.04]; fov = P ? 50 : 40;
    }
    return { pos: dj.localToWorld(new THREE.Vector3(...pos)), look: dj.localToWorld(new THREE.Vector3(...look)), fov };
  }
  const djFocus = $('.js-djfocus');
  function syncFocusUI() { djFocus?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.f === djM.focus))); }
  function setFocus(f) { djM.focus = f; syncFocusUI(); const P = djFrame(); rig.setPose(P.pos, P.look, P.fov); }
  djFocus?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-f]'); if (!b || !djM.on) return;
    setFocus(+b.dataset.f);
  });
  window.addEventListener('resize', () => { if (djM.on && !nav.flight) { const P = djFrame(); rig.setPose(P.pos, P.look, P.fov, true); } });
  function leaveConsole() {
    if (!djM.on) return;
    djM.on = false;
    if (djM.drag?.kind === 'platter') bgm.scratchEnd(djM.drag.k);
    djM.drag = null;
    djM.wantT = nowS() + 4; // Massimo finisce il pezzo e poi torna alla scrivania
    root.classList.remove('is-dj');
    if (djHud) djHud.hidden = true;
    if (djFocus) djFocus.hidden = true;
  }
  function exitConsole() { if (!djM.on) return; leaveConsole(); go(IDX.bar); }
  $('.js-dj-exit')?.addEventListener('click', exitConsole);
  window.addEventListener('keydown', (e) => {
    if (!djM.on) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); exitConsole(); return; }
    const ka = keyArea(e);
    if (ka) { e.preventDefault(); e.stopImmediatePropagation(); if (ka !== 'dj') goArea(ka); return; }
    // frecce sinistra/destra: Console, Deck A, Mixer, Deck B, nell'ordine dei bottoni
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !isUI(e.target)) {
      e.preventDefault(); e.stopImmediatePropagation();
      const F = [3, 0, 1, 2], k = F.indexOf(djM.focus);
      setFocus(F[(k + (e.key === 'ArrowRight' ? 1 : F.length - 1)) % F.length]);
    }
  }, true);

  // valori dei comandi: manopole dei canali -1..1 (0 al centro), master/eco/spazio 0..1, pitch -1..1, fader 0..1
  const KN = { gain: [-1, 1, 0], hi: [-1, 1, 0], mid: [-1, 1, 0], lo: [-1, 1, 0], filter: [-1, 1, 0], vol: [0, 1, 0.62], echo: [0, 1, 0.5], space: [0, 1, 0.5] };
  function djVal(c) {
    const D = bgm.desk;
    if (c.kind === 'knob') return c.deck != null ? D.decks[c.deck][c.key] : D[c.key];
    if (c.kind === 'pitch') return D.decks[c.deck].rate;
    return c.kind === 'xfade' ? D.cross : D[c.deck ? 'volB' : 'volA'];
  }
  function norm(c) {
    const v = djVal(c);
    if (c.kind === 'knob') { const [lo, hi] = KN[c.key]; return (v - lo) / (hi - lo); }
    return c.kind === 'pitch' ? (v + 1) / 2 : v;
  }
  function djSet(c, n) {
    n = clamp(n, 0, 1);
    if (c.kind === 'knob') {
      const [lo, hi] = KN[c.key]; let v = lo + (hi - lo) * n;
      if (lo < 0 && Math.abs(v) < 0.05) v = 0; // scatto al centro
      if (c.deck != null) bgm.setDeck(c.deck, c.key, v); else bgm.setFx(c.key, v);
    } else if (c.kind === 'pitch') {
      let v = n * 2 - 1; if (Math.abs(v) < 0.04) v = 0;
      bgm.setDeck(c.deck, 'rate', v); djM.synced[c.deck] = false;
    } else if (c.kind === 'xfade') bgm.setCross(n);
    else bgm.setDeckVol(c.deck, n);
  }
  const deckPlay = (k, id) => (k ? bgm.playB(id, { fade: 0.4 }) : bgm.play(id, { fade: 0.5, motor: false }));
  const deckStop = (k, f = 0.7) => (k ? bgm.stopB(f) : bgm.stopA(f));
  const otherTrack = (id) => bgm.TRACKS[(bgm.TRACKS.findIndex((t) => t.id === id) + 1) % bgm.TRACKS.length].id;
  function djToggle(k) {
    if (djM.anim[k]) return;
    const d = bgm.decks()[k];
    djM.keyF[k].play = 1;
    if (d.playing) { deckStop(k); lsfx.pick3D(); return; }
    let id = d.track;
    // il deck B parte con un disco diverso da quello del deck A
    if (k && id === bgm.decks()[0].track) id = otherTrack(id);
    deckPlay(k, id); lsfx.pick3D();
  }

  /* cambio disco: il disco si alza dal piatto, torna nella sua copertina nella cassetta, il nuovo esce dalla sua e
     scende sul piatto. Massimo lo accompagna con la mano. */
  const crateLocal = (D, id) => {
    const i = Math.max(0, bgm.TRACKS.findIndex((t) => t.id === id)), n = bgm.TRACKS.length;
    return new THREE.Vector3(D.side * 0.505, 0, -0.24 + (i / Math.max(1, n - 1)) * 0.48);
  };
  const PLAT_Y = 0.0745;
  function changeRecord(k, id, now = false) {
    const D = DJ.decks[k], cur = bgm.decks()[k];
    if (djM.anim[k]) return;
    if (id == null) id = otherTrack(cur.track);
    // il disco lo cambia Massimo: se non è ancora alla console, il disco aspetta che arrivi (al massimo 8 secondi)
    if (!now && !reducedMotion && id !== cur.track && !ms.atConsole()) {
      djM.pend[k] = id; djM.pendT[k] = nowS() + 8; djM.wantT = nowS() + 12;
      lsfx.pick3D();
      live.textContent = tx('Massimo arriva alla console');
      return;
    }
    if (id === cur.track) { if (!cur.playing) deckPlay(k, id); else { bgm.cue(k); djM.keyF[k].cue = 1; } lsfx.pick3D(); return; }
    const tr = TRK(id);
    djM.wantT = nowS() + 9;
    lsfx.pick3D();
    if (cur.playing) deckStop(k, 0.55); // il disco rallenta e si ferma, come togliendo la corrente
    if (reducedMotion) { D.recMat.map = (DJ.paintRecord(D.flyMat, tr), D.flyMat.map); D.recMat.needsUpdate = true; deckPlay(k, id); return; }
    const pl = new THREE.Vector3(D.side * -0.03, PLAT_Y, -0.02), from = crateLocal(D, cur.track), to = crateLocal(D, id);
    const keys = [
      { t: 0, p: pl, rx: 0 },
      { t: 0.32, p: pl.clone().setY(0.22), rx: 0 },
      { t: 0.8, p: from.clone().setY(0.44), rx: Math.PI / 2 - 0.32 },
      { t: 1.05, p: from.clone().setY(0.13), rx: Math.PI / 2 - 0.32, swap: true },
      { t: 1.35, p: to.clone().setY(0.44), rx: Math.PI / 2 - 0.32 },
      { t: 1.85, p: pl.clone().setY(0.2), rx: 0 },
      { t: 2.1, p: pl, rx: 0 },
    ];
    D.fly.position.copy(pl); D.fly.rotation.set(0, D.plat.rotation.y, 0);
    D.flyMat.map = D.recMat.map; D.flyMat.needsUpdate = true;
    D.fly.visible = true; D.rec.visible = false;
    djM.anim[k] = { t: 0, t0: nowS(), keys, id, tr, swapped: false, from: cur.track };
    live.textContent = tx('Deck {x}: {y}', { x: k ? 'B' : 'A', y: tr.name });
  }
  function stepRecord(k) {
    // a tempo reale: anche su un telefono lento il cambio dura due secondi
    const A = djM.anim[k], D = DJ.decks[k];
    A.t = nowS() - A.t0;
    const K = A.keys;
    let i = 0; while (i < K.length - 2 && A.t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], u = smooth01((A.t - a.t) / (b.t - a.t));
    D.fly.position.lerpVectors(a.p, b.p, u);
    D.fly.rotation.x = a.rx + (b.rx - a.rx) * u;
    // le copertine: quella del disco tolto si abbassa, quella del nuovo si alza e torna giù
    const sOld = D.sleeves[bgm.TRACKS.findIndex((t) => t.id === A.from)], sNew = D.sleeves[bgm.TRACKS.findIndex((t) => t.id === A.id)];
    const bump = (s, t0, t1) => { if (s) s.position.y = 0.012 + 0.07 * Math.max(0, Math.sin(clamp((A.t - t0) / (t1 - t0), 0, 1) * Math.PI)); };
    bump(sOld, 0.6, 1.15); bump(sNew, 1.0, 1.6);
    if (!A.swapped && A.t >= 1.05) {
      A.swapped = true;
      const old = D.flyMat.map;
      DJ.paintRecord(D.flyMat, A.tr);
      D.recMat.map = D.flyMat.map; // sotto il disco che vola, il piatto resta vuoto: il nuovo disco è già "suo"
      if (old && old !== DJ.decks[1 - k].recMat.map && old !== DJ.decks[1 - k].flyMat.map) old.dispose();
      D.recMat.needsUpdate = true;
      lsfx.pick3D();
    }
    if (A.t >= K[K.length - 1].t) {
      D.fly.visible = false; D.rec.visible = true;
      if (sOld) sOld.position.y = 0.012; if (sNew) sNew.position.y = 0.012;
      djM.anim[k] = null;
      deckPlay(k, A.id);
      djM.press = { k, t: nowS() + 0.5 }; // e preme play
      djM.rate[k] = 1.2; // il piatto riparte da fermo
    }
  }

  function fxPress(key) {
    if (key === 'echo' || key === 'wash') { bgm.fx(key); return; }
    const L = bgm.fx(key);
    if (L) djM.fxT[key] = nowS() + L;
  }
  // punta il dito su un comando: i tasti scattano subito; manopole, fader e piatto si agganciano per il trascinamento
  function djDown(e, o) {
    const c = o.userData.djc, k = c.deck;
    djM.poke = nowS();
    if (c.kind === 'play') { djToggle(k); return; }
    if (c.kind === 'cue') {
      djM.keyF[k].cue = 1;
      if (!bgm.decks()[k].playing) djToggle(k); else bgm.cue(k);
      lsfx.pick3D(); return;
    }
    if (c.kind === 'sync') {
      djM.keyF[k].sync = 1;
      if (bgm.sync(k)) djM.synced[k] = true;
      else live.textContent = tx('Per il sync servono tutti e due i dischi in play');
      lsfx.pick3D(); return;
    }
    if (c.kind === 'prev' || c.kind === 'next') {
      const T = bgm.TRACKS, cur = T.findIndex((t) => t.id === bgm.decks()[k].track);
      changeRecord(k, T[(cur + (c.kind === 'next' ? 1 : -1) + T.length) % T.length].id); return;
    }
    if (c.kind === 'sleeve') { changeRecord(k, c.track); return; }
    if (c.kind === 'pad') { if (bgm.sample(c.name) !== false) djM.flash[k][c.n] = 1; return; }
    if (c.kind === 'fx') { fxPress(c.key); lsfx.pick3D(); return; }
    if (c.kind === 'platter') {
      // il centro del piatto sullo schermo: l'angolo del puntatore attorno al centro gira il disco
      const p = DJ.decks[k].plat.getWorldPosition(new THREE.Vector3()).project(camera);
      const cx = (p.x + 1) / 2 * innerWidth, cy = (1 - p.y) / 2 * innerHeight;
      djM.drag = { id: e.pointerId, kind: 'platter', k, cx, cy, x0: e.clientX, y0: e.clientY, a: Math.atan2(e.clientY - cy, e.clientX - cx), moved: 0, live: false, tMove: nowS(), speed: 0 };
      return;
    }
    const key = c.kind + (c.key || '') + (c.deck ?? '');
    const now = performance.now();
    if ((c.kind === 'knob' || c.kind === 'pitch') && djM.last.k === key && now - djM.last.t < 380) {
      djSet(c, c.kind === 'pitch' ? 0.5 : (KN[c.key][2] - KN[c.key][0]) / (KN[c.key][1] - KN[c.key][0]));
      djM.last.k = ''; lsfx.pick3D(); return;
    }
    djM.last.k = key; djM.last.t = now;
    const d = { id: e.pointerId, kind: c.kind, c, o, n0: norm(c), x0: e.clientX, y0: e.clientY, ux: 0, uy: -1, len: 160 };
    if (c.a) {
      // l'asse del comando sullo schermo: quanti pixel corrono tra il valore 0 e il valore 1
      o.parent.updateWorldMatrix(true, false);
      const pa = o.parent.localToWorld(c.a.clone()).project(camera), pb = o.parent.localToWorld(c.b.clone()).project(camera);
      const vx = (pb.x - pa.x) * innerWidth / 2, vy = -(pb.y - pa.y) * innerHeight / 2, L = Math.hypot(vx, vy) || 1;
      d.ux = vx / L; d.uy = vy / L; d.len = Math.max(40, L);
    }
    djM.drag = d;
    lsfx.pick3D();
  }
  window.addEventListener('pointermove', (e) => {
    const d = djM.drag;
    if (!d || e.pointerId !== d.id) return;
    if (d.kind === 'platter') {
      const a = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
      let da = a - d.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      d.a = a; d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x0, e.clientY - d.y0));
      if (!d.live && d.moved > 6) d.live = true;
      if (d.live) {
        const t = nowS(), dt = Math.max(0.008, t - d.tMove);
        DJ.decks[d.k].plat.rotation.y -= da;
        d.speed = da / dt; d.tMove = t;
        bgm.scratch(d.k, d.speed);
      }
      return;
    }
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    djSet(d.c, d.n0 + (d.c.kind === 'knob' ? -dy / 170 : (dx * d.ux + dy * d.uy) / d.len));
  });
  const djUp = (e) => {
    const d = djM.drag;
    if (!d || e.pointerId !== d.id) return;
    if (d.kind === 'platter') { if (d.live) bgm.scratchEnd(d.k); else djToggle(d.k); }
    djM.drag = null;
  };
  window.addEventListener('pointerup', djUp); window.addEventListener('pointercancel', djUp);

  // misuratori: 8 verdi, 2 gialli, 2 rossi
  const ledOn = Array.from({ length: DJ.ledCount }, (_, n) => new THREE.Color(n < 8 ? '#5ff0a0' : n < 10 ? '#f2cf5b' : '#ff3b47').multiplyScalar(2.2));
  const ledOff = new THREE.Color('#1c1d22');
  const tmpC = new THREE.Color();
  const lit = (mat, col, k) => mat.color.copy(col).multiplyScalar(k);
  function updateConsole(dt) {
    const decks = bgm.decks(), D = bgm.desk, live = sfx.isOn(), t = nowS();
    const ga = Math.cos(D.cross * Math.PI / 2), gb = Math.sin(D.cross * Math.PI / 2);
    djM.dispT -= dt;
    const redraw = djM.dispT <= 0; if (redraw) djM.dispT = 0.1;
    decks.forEach((d, k) => {
      const dd = DJ.decks[k], play = d.playing && live, A = djM.anim[k];
      const scr = djM.drag?.kind === 'platter' && djM.drag.k === k && djM.drag.live;
      if (A) stepRecord(k);
      else if (djM.pend[k] != null && (ms.atConsole() || nowS() > djM.pendT[k])) { const id = djM.pend[k]; djM.pend[k] = null; changeRecord(k, id, true); }
      // il piatto prende velocità e rallenta come un vero giradischi; il pitch cambia la velocità
      const r = bgm.deckBpm(k) / TRK(d.track).bpm;
      djM.rate[k] += ((play && !A ? 3.49 * r : 0) - djM.rate[k]) * Math.min(1, dt * (play ? 5 : 1.6));
      if (!scr) dd.plat.rotation.y -= djM.rate[k] * dt;
      else if (t - djM.drag.tMove > 0.06) bgm.scratch(k, 0); // la mano ferma sul disco: silenzio
      // il braccio scende sul disco quando suona, si alza durante il cambio
      djM.arm[k] += ((play && !A ? dd.side * 0.36 : 0) - djM.arm[k]) * Math.min(1, dt * 3);
      dd.arm.rotation.y = djM.arm[k];
      // display
      if (redraw) {
        const tr = TRK(A ? A.id : d.track), pos = bgm.deckPos(k);
        dd.disp.draw({ name: tr.name, genre: tr.genre || '', bpm: bgm.deckBpm(k), pitch: D.decks[k].rate * bgm.PITCH * 100, on: play && !!pos, bar: pos?.bar || 0, step: pos?.step || 0, load: !!A });
      }
      // tasti: PLAY verde acceso quando suona, CUE arancio che lampeggia da fermo, SYNC giallo se agganciato
      const kf = djM.keyF[k];
      for (const n of ['play', 'cue', 'sync']) kf[n] = Math.max(0, kf[n] - dt * 4);
      lit(dd.play.led, dd.play.col, play ? 2.2 : 0.25 + kf.play * 2);
      lit(dd.cue.led, dd.cue.col, (!play && !A ? (Math.sin(t * 6) > 0 ? 1.6 : 0.3) : 0.35) + kf.cue * 2);
      lit(dd.sync.led, dd.sync.col, (djM.synced[k] && play ? 1.8 : 0.25) + kf.sync * 2);
      dd.play.k.position.y = 0.008 - kf.play * 0.005; dd.cue.k.position.y = 0.008 - kf.cue * 0.005; dd.sync.k.position.y = 0.008 - kf.sync * 0.005;
      dd.pads.forEach((p, n) => {
        const f = djM.flash[k][n] = Math.max(0, djM.flash[k][n] - dt * 3.2);
        p.mat.emissiveIntensity = 0.18 + f * 2.4;
        p.k.position.y = 0.006 - Math.min(1, f * 2) * 0.004;
      });
      // l'anello attorno al piatto batte il tempo
      const pos = play ? bgm.deckPos(k) : null;
      const beat = pos ? 1 - (pos.step % 4) / 4 : 0;
      lit(dd.ringMat, dd.col, pos ? 0.5 + beat * 1.8 : 0.35);
      dd.pitch.position.z += (dd.pitch.userData.z0 + (dd.pitch.userData.z1 - dd.pitch.userData.z0) * (D.decks[k].rate + 1) / 2 - dd.pitch.position.z) * Math.min(1, dt * 16);
      // VU: livello del deck dopo fader e crossfader
      const raw = play && !A ? bgm.deckLevel(k) : 0, g = k ? gb : ga, vol = Math.min(1, (k ? D.volB : D.volA) / 0.8);
      const l = Math.min(1, raw * g * vol * 1.6 * (1 + D.decks[k].gain * 0.4));
      djM.lvl[k] += (l - djM.lvl[k]) * (l > djM.lvl[k] ? 0.6 : 0.15);
      const n = Math.round(djM.lvl[k] * DJ.ledCount);
      for (let i = 0; i < DJ.ledCount; i++) DJ.leds.setColorAt(k * DJ.ledCount + i, i < n ? ledOn[i] : ledOff);
    });
    DJ.leds.instanceColor.needsUpdate = true;
    // fader, crossfader e manopole seguono i valori veri
    DJ.faders.forEach((f, k) => { const z = f.userData.z0 + (f.userData.z1 - f.userData.z0) * clamp((k ? D.volB : D.volA), 0, 1); f.position.z += (z - f.position.z) * Math.min(1, dt * 16); });
    DJ.xf.position.x += (DJ.xf.userData.x0 + (DJ.xf.userData.x1 - DJ.xf.userData.x0) * D.cross - DJ.xf.position.x) * Math.min(1, dt * 16);
    for (const { kn, djc } of DJ.knobs) kn.rotation.y = -(norm(djc) - 0.5) * 4.7;
    // effetti: ECHO e SPACE restano accesi; SWEEP e ROLL lampeggiano finché durano
    for (const p of DJ.fxPads) {
      const on = p.key === 'echo' || p.key === 'wash' ? D.fx[p.key] : t < djM.fxT[p.key];
      lit(p.led, p.col, on ? (p.key === 'sweep' || p.key === 'roll' ? (Math.sin(t * 14) > 0 ? 2.4 : 0.8) : 2.2) : 0.25);
    }
    const en = (decks[0].playing || decks[1].playing) && live ? bgm.energy() : 0;
    djM.energy += (en - djM.energy) * Math.min(1, dt * 18);
    for (const c of DJ.cones) c.position.z = djM.energy * 0.025;
  }

  /* ---------------- Massimo alla console ---------------- */
  // si alza quando si apre la console o si cambia un disco; le mani vanno sul disco che vola, sul comando che si sta
  // toccando o sul mixer, a tempo
  const djw = (v) => Z.bar.dj.localToWorld(v);
  const topY = DJ.size.TH + 0.008 + 0.07;
  const ms = createMassimo({
    root: Z.mind.person, chair: Z.mind.chair, reducedMotion, onStep: () => lsfx.step?.(),
    path: msPath(), spot: (() => { const p = djw(new THREE.Vector3(0, 0, -0.66)); return [p.x, p.z]; })(),
    face: Z.bar.dj.rotation.y,
    wc: { path: [], knock: bath.spots.knockM, sill: bath.spots.sill, inside: bath.spots.inside, wait: bath.spots.waitM, knockAt: bath.spots.knockAt },
  });
  function msPath() {
    // dalla scrivania verso il centro, dietro il bancone del bar, fino al retro della console
    Z.bar.dj.updateWorldMatrix(true, false);
    const b = Z.bar.bar.getWorldPosition(new THREE.Vector3()), dj = djw(new THREE.Vector3(0, 0, -0.66));
    return [[-8.4, 1.25], [b.x - 2.4, 1.25], [b.x + 2.6, 1.3], [dj.x - 1.7, dj.z - 0.1]];
  }
  const handA = new THREE.Vector3(), handB = new THREE.Vector3();
  function massimoHands() {
    const h = { L: null, R: null, focusX: 0, beat: null, wc: wcTrip.massimo.g };
    if (!ms.atConsole()) return h;
    const t = nowS();
    // le mani "a riposo": sulle manopole del mixer, che si muovono un poco a tempo
    const pos = bgm.deckPos(0) || bgm.deckPos(1);
    h.beat = pos ? (pos.step % 4) / 4 : null;
    const sway = Math.sin(t * 2.1) * 0.02;
    handA.set(-0.12 + sway, topY + 0.02, -0.12); handB.set(0.12 - sway, topY + 0.02, -0.06);
    let fx = 0;
    const d = djM.drag;
    const busy = [0, 1].find((k) => djM.anim[k]);
    if (busy != null) {
      // il disco che vola: la mano dal suo lato lo accompagna
      const D = DJ.decks[busy], rx = D.fly.rotation.x, R = 0.15;
      const w = D.fly.position.clone().add(new THREE.Vector3(0, R * Math.sin(rx) + 0.012, -R * Math.cos(rx)));
      D.fly.parent.localToWorld(w); Z.bar.dj.worldToLocal(w);
      (busy ? handB : handA).copy(w);
      // si sposta verso la cassetta dei dischi, così il braccio non resta teso: piegato anche quando il disco è lontano
      fx = D.side * (0.7 + 0.45 * Math.sin(rx));
      // polso dritto quando tiene il disco in verticale, piegato quando lo posa piatto
      if (busy) h.wL = 0.85 - 0.6 * Math.sin(rx); else h.wR = 0.85 - 0.6 * Math.sin(rx);
      // l'altra mano si appoggia accanto al corpo, sul bordo interno del piatto: niente braccio teso verso il mixer
      // e niente braccia che si incrociano davanti al corpo
      (busy ? handA : handB).set(D.side * 0.42, topY + 0.03, -0.08);
    } else if (djM.press && nowS() < djM.press.t) {
      const D = DJ.decks[djM.press.k], w = D.play.k.getWorldPosition(new THREE.Vector3()); Z.bar.dj.worldToLocal(w);
      const k = clamp((djM.press.t - nowS()) / 0.5, 0, 1); w.y += 0.012 + 0.03 * Math.abs(Math.sin(k * Math.PI));
      (djM.press.k ? handB : handA).copy(w); fx = D.side * 0.5;
    } else if (d && d.o) {
      const w = d.o.getWorldPosition(new THREE.Vector3()); Z.bar.dj.worldToLocal(w); w.y = topY + 0.03;
      (w.x > 0 ? handB : handA).copy(w); fx = clamp(w.x, -0.6, 0.6);
    } else if (d && d.kind === 'platter') {
      const D = DJ.decks[d.k], w = D.plat.getWorldPosition(new THREE.Vector3()); Z.bar.dj.worldToLocal(w);
      w.x += D.side * -0.1; w.z -= 0.08; w.y = topY + 0.03; (d.k ? handB : handA).copy(w); fx = D.side * 0.5;
    }
    // non oltre la portata delle braccia: dalla sua parte della console
    for (const v of [handA, handB]) v.z = clamp(v.z, -0.36, 0.12);
    h.focusX = fx;
    // Massimo guarda verso la sala: la sua sinistra è il lato +x del mondo
    h.L = djw(handB.clone()); h.R = djw(handA.clone());
    return h;
  }

  /* ---------------- click and hold sugli schermi: i ricordi di Massimo e Guglielmo ---------------- */
  // Come nel sito 2Buttons: premendo uno schermo di Massimo (o lo storyboard di Guglielmo) l'anello si carica (1,1 s)
  // e intanto la camera si avvicina allo schermo; a carica piena dal punto premuto escono i ricordi (world.js), con la
  // loro musica (Massimo rock, Guglielmo house), finché si tiene premuto. Un clic breve avvicina la camera e basta.
  const THEMES = { red: { c1: '#ff525c' }, blue: { c1: '#4f7dff' } };
  const holdRing = $('.hold'), holdArc = $('.hold__arc', holdRing), holdLabel = $('.js-hold-t', holdRing);
  if (holdLabel) holdLabel.textContent = touchUI ? tx('Tocca e tieni premuto') : tx('Clicca e tieni premuto');
  const hold = { i: -1, p: 0, open: false, tw: null, snd: null, sx: 0, sy: 0, touch: false, obj: null, t0: 0, cam: { k: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40 } };
  let covered = false;
  // i ricordi si disegnano DENTRO lo schermo premuto (una texture col renderer del loft): niente finestre sopra il sito,
  // il loft resta visibile tutto intorno allo schermo
  const memScr = { obj: null, map: null };
  const worlds = createWorlds({
    THREE, gsap, sfx, isMobile, reducedMotion, webgl: true, music: bgm, renderer,
    getTheme: () => ({ key: state.mood, ...THEMES[state.mood] }),
    onCover: () => {},
    onClose: () => {
      // a ricordi chiusi lo schermo torna a mostrare il codice (o lo storyboard)
      if (memScr.obj) { const m = memScr.obj.material; m.map = memScr.map; m.needsUpdate = true; memScr.obj = null; }
    },
  });
  // le immagini dei ricordi (1,2 MB in tutto) si scaricano a scena pronta, non alla pressione: così non partono a vuoto
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { worlds.preload(1); worlds.preload(0); }), 5000);
  const holdOf = new Map([[Z.mind.monitors[0], 0], [Z.mind.monitors[1], 0], [Z.strategy.board, 1]]);
  const holdZone = ['mind', 'strategy'];
  // anche in Cammina: basta essere vicini allo schermo (in Cammina la camera è a un metro e mezzo da terra, r è quasi zero)
  const canHold = (o) => !nav.flight && (STOPS[nav.active]?.id === holdZone[holdOf.get(o)] || (camera.position.distanceTo(o.getWorldPosition(tmpN)) < 7.2 && (rig.st.walk || rig.cur.r < 7.5)));
  // davanti allo schermo, alla distanza giusta perché occupi circa l'80% della vista (non tutto: il loft resta intorno)
  const scrSize = (o) => { const p = o.geometry.parameters, s = o.getWorldScale(new THREE.Vector3()); return [p.width * s.x, p.height * s.y]; };
  function screenPose(o, fill = 0.8) {
    o.updateWorldMatrix(true, false);
    const c = o.getWorldPosition(new THREE.Vector3());
    const n = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld);
    const fov = 40, th = Math.tan(THREE.MathUtils.degToRad(fov / 2)), asp = innerWidth / innerHeight;
    const [w, h] = scrSize(o);
    // l'80% sul lato che arriva prima al bordo (in verticale su desktop, in orizzontale sul telefono)
    const dist = Math.max(h / (fill * 2 * th), w / (fill * 2 * th * asp));
    return { pos: c.clone().addScaledVector(n, dist), look: c, fov };
  }
  // davanti allo schermo non deve restare niente (la stecca nel suo supporto, una persona che passa):
  // finché lo si guarda da vicino, ciò che sta tra la camera e lo schermo sparisce, poi ricompare
  const view = { obj: null, hid: new Set(), t: 0, fr: new THREE.Frustum(), k: Array.from({ length: 8 }, () => new THREE.Vector3()), c: [0, 1, 2, 3].map(() => new THREE.Vector3()), n: new THREE.Vector3() };
  const viewWhole = () => [Z.method.cue, Z.strategy.person, Z.mind.person].filter(Boolean);
  // la piramide che va dall'occhio ai quattro angoli dello schermo (fermandosi qualche centimetro prima della cornice):
  // quello che ci entra copre lo schermo. Le persone e la stecca spariscono intere, il resto solo se è un pezzo piccolo
  function viewScan(o) {
    const found = new Set(), [w, h] = [o.geometry.parameters.width, o.geometry.parameters.height], E = camera.position, C = view.c;
    o.updateWorldMatrix(true, false);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], k) => C[k].set(x * w / 2, y * h / 2, 0).applyMatrix4(o.matrixWorld));
    const n = view.n.set(0, 0, 1).transformDirection(o.matrixWorld), P = view.fr.planes;
    const mid = C[0].clone().add(C[2]).multiplyScalar(0.5).addScaledVector(n, 0.06);
    for (let k = 0; k < 4; k++) {
      P[k].setFromCoplanarPoints(E, C[k], C[(k + 1) % 4]);
      if (P[k].distanceToPoint(mid) < 0) P[k].negate();
    }
    P[4].setFromNormalAndCoplanarPoint(n, mid); P[5].copy(P[4]);
    const whole = viewWhole(), owner = (m) => { for (let q = m; q; q = q.parent) if (whole.includes(q)) return q; return null; };
    scene.traverseVisible((m) => {
      if (!m.isMesh || m === o) return;
      const g = owner(m);
      if (g && found.has(g)) return;
      // il riquadro dell'oggetto, girato come l'oggetto: è fuori se tutti gli otto spigoli stanno oltre uno stesso piano
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox, K = view.k;
      for (let q = 0; q < 8; q++) K[q].set(q & 1 ? b.max.x : b.min.x, q & 2 ? b.max.y : b.min.y, q & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld);
      if (!g && K[0].distanceTo(K[7]) > 1.8) return;
      for (let p = 0; p < 5; p++) { let out = true; for (let q = 0; q < 8 && out; q++) if (P[p].distanceToPoint(K[q]) >= 0) out = false; if (out) return; }
      found.add(g || m);
    });
    return found;
  }
  function viewTick(dt) {
    const near = view.obj && ((hold.i >= 0 && hold.cam.k > 0.55) || (scr.on && camera.position.distanceTo(scr.at) < 0.5));
    if (!near) { if (view.hid.size) { for (const g of view.hid) g.visible = true; view.hid.clear(); } if (!scr.on && hold.i < 0) view.obj = null; return; }
    view.t -= dt; if (view.t > 0) return;
    view.t = 0.3;
    for (const g of view.hid) g.visible = true;
    const now = viewScan(view.obj);
    for (const g of view.hid) if (!now.has(g)) g.visible = true;
    for (const g of now) g.visible = false;
    view.hid = now;
  }
  // "modalità schermo": il pannello si fa da parte e resta un solo bottone per tornare indietro
  const scr = { on: false, at: new THREE.Vector3(), zone: 'mind' }, scrBack = $('.js-scrback');
  function screenMode(on, P, zone) {
    if (on) { scr.at.copy(P.pos); scr.zone = zone; }
    if (on === scr.on) return;
    scr.on = on;
    document.body.classList.toggle('is-screen', on);
    if (scrBack) scrBack.hidden = !on;
  }
  scrBack?.addEventListener('click', () => { screenMode(false); go(IDX[scr.zone]); });
  // il punto premuto, in coordinate dello schermo (0..1): da lì si aprono i ricordi
  function screenUV(o, x, y) {
    const h = rayAt(x, y).intersectObject(o, false)[0];
    return h && h.uv ? [h.uv.x, h.uv.y] : [0.5, 0.5];
  }
  let ringOn = false;
  const ringShow = (on) => {
    if (on === ringOn || !holdRing) return;
    ringOn = on;
    gsap.to(holdRing, { scale: on ? 1 : 0.4, autoAlpha: on ? 1 : 0, duration: on ? 0.45 : 0.25, ease: on ? 'back.out(1.8)' : 'power2.in', overwrite: 'auto' });
  };
  const rqx = holdRing ? gsap.quickTo(holdRing, 'x', { duration: 0.35, ease: 'power3' }) : () => {};
  const rqy = holdRing ? gsap.quickTo(holdRing, 'y', { duration: 0.35, ease: 'power3' }) : () => {};
  const ringTo = (x, y) => { rqx(x); rqy(y); };
  const memBtns = $$('.js-mem');
  const setArc = () => { if (holdArc) holdArc.style.strokeDashoffset = String(1 - hold.p); memBtns.forEach((b) => b.style.setProperty('--k', Number(b.dataset.world) === hold.i ? hold.p.toFixed(3) : '0')); };
  function holdPress(i, o, x, y, touch) {
    if (hold.i >= 0) return;
    interrupt();
    hold.i = i; hold.obj = o; hold.open = false; hold.sx = x; hold.sy = y; hold.touch = touch; hold.t0 = performance.now();
    const P = screenPose(o);
    hold.cam.pos.copy(P.pos); hold.cam.look.copy(P.look); hold.cam.fov = P.fov;
    screenMode(true, P, holdZone[i]);
    gsap.set(holdRing, { x, y }); ringOn = false; ringShow(true);
    holdRing.classList.add('is-hold');
    setHover(null);
    view.obj = o; view.t = 0;
    worlds.preload(i);
    sfx.unlock();
    hold.snd = sfx.holdStart ? sfx.holdStart(state.mood) : null;
    const dur = reducedMotion ? 0.5 : 1.1;
    gsap.killTweensOf(hold); gsap.killTweensOf(hold.cam);
    hold.tw = gsap.timeline()
      .to(hold, { p: 1, duration: dur * (1 - hold.p), ease: 'none', onUpdate: setArc }, 0)
      .to(hold.cam, { k: 1, duration: dur, ease: 'power2.inOut' }, 0)
      .add(() => holdEnter(i, x, y));
  }
  function holdEnter(i, x, y) {
    hold.open = true; hold.tw = null;
    if (hold.snd) { hold.snd.stop(true); hold.snd = null; }
    ringShow(false); holdRing.classList.remove('is-hold');
    if (i === 0) runCode();
    lsfx.screenOn();
    const o = hold.obj, [u, v] = screenUV(o, x, y), [w, h] = scrSize(o);
    const m = o.material;
    worlds.open(i, x, y, { base: m.map || null, aspect: w / h, u, v });
    if (worlds.texture) { memScr.obj = o; memScr.map = m.map; m.map = worlds.texture; m.needsUpdate = true; }
  }
  function holdRelease(cancel = false) {
    if (hold.i < 0) return;
    const quick = !cancel && !hold.open && performance.now() - hold.t0 < 350;
    const o = hold.obj;
    hold.i = -1; hold.obj = null;
    if (hold.tw) { hold.tw.kill(); hold.tw = null; }
    if (hold.snd) { hold.snd.stop(); hold.snd = null; }
    holdRing.classList.remove('is-hold');
    gsap.to(hold, { p: 0, duration: 0.35, ease: 'power2.out', onUpdate: setArc });
    if (hold.open) { hold.open = false; worlds.close(); }
    if (hold.touch || cancel) ringShow(false);
    if (quick && o) { focusScreen(o); return; }
    if (!scr.focus) screenMode(false);
    gsap.to(hold.cam, { k: 0, duration: reducedMotion ? 0.2 : 1.0, ease: 'power2.inOut', overwrite: true });
  }
  // clic breve su uno schermo: la camera si ferma davanti e i controlli ripartono da lì
  function focusScreen(o) {
    const P = screenPose(o);
    hold.cam.pos.copy(P.pos); hold.cam.look.copy(P.look); hold.cam.fov = P.fov;
    screenMode(true, P, holdZone[holdOf.get(o)]); scr.focus = true;
    view.obj = o; view.t = 0;
    if (holdOf.get(o) === 0) runCode();
    loadZone(holdZone[holdOf.get(o)]);
    gsap.to(hold.cam, { k: 1, duration: reducedMotion ? 0.01 : 1.0, ease: 'power2.inOut', overwrite: true, onComplete: () => {
      rig.setPose(P.pos, P.look, P.fov, true); rig.update(0); rig.apply(cur.pos, cur.look); cur.fov = rig.cur.fov; hold.cam.k = 0;
    } });
  }
  window.addEventListener('blur', () => holdRelease(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) holdRelease(true); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') holdRelease(true); });
  window.addEventListener('touchmove', (e) => { if (hold.open) e.preventDefault(); }, { passive: false });
  // da tastiera (e con un dito sul pannello): i bottoni "Hold" dei pannelli
  $$('.js-mem').forEach((btn) => {
    const i = Number(btn.dataset.world);
    const o = i ? Z.strategy.board : Z.mind.monitors[0];
    const center = () => { const [x, y] = screenOf(o); return [clamp(x, 40, innerWidth - 40), clamp(y, 40, innerHeight - 40)]; };
    btn.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (e.repeat || hold.i >= 0) return;
      const [x, y] = center(); holdPress(i, o, x, y, false);
    });
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); holdRelease(); } });
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); const [x, y] = center(); holdPress(i, o, x, y, e.pointerType === 'touch'); });
    btn.addEventListener('click', (e) => e.preventDefault());
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // lo storyboard di Guglielmo: le sue schermate (le stesse dei ricordi), una ogni pochi secondi
  const boardMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  Z.strategy.board.material = boardMat;
  const board = { tex: [], i: 0, t: 0, loaded: false };
  function loadBoard() {
    if (board.loaded) return;
    board.loaded = true;
    const L = new THREE.TextureLoader();
    for (let k = 1; k <= 16; k++) {
      const t = L.load(`media/mem/g${pad(k)}.webp`, () => { if (!boardMat.map) { boardMat.map = t; boardMat.needsUpdate = true; } });
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      board.tex.push(t);
    }
  }

  let workLoaded = false, labLoaded = false;
  // i contenuti pesanti (copertine, video del cabinato) si caricano la prima volta che ci si avvicina
  function loadZone(id) {
    if (id === 'strategy') loadBoard();
    if (id === 'work' && !workLoaded) { workLoaded = true; showWork(0); ws.preload(WORK.slice(1).map((w) => w.cover)); }
    if (id === 'lab' && !labLoaded) { labLoaded = true; showLab(0); }
  }
  function enterZone(id) {
    loadZone(id);
    if (GUIDED && id === 'mind') setTimeout(() => { if (nav.active === IDX.mind) runCode(); }, reducedMotion ? 0 : 900);
    if (id === 'make') selectCat(state.cat);
    if (id === 'bar') setTimeout(() => { if (nav.active === IDX.bar) greet(); }, reducedMotion ? 0 : 700);
  }

  /* ---------------- tour automatico: visita tutte le aree, si ferma al primo gesto ---------------- */
  const demoBtn = $('[data-demo]');
  const demo = { playing: false, timer: null };
  function tourStep() {
    if (!demo.playing) return;
    const at = atIdx();
    if (at >= N - 1) { stopTour(); return; }
    go(at + 1);
    demo.timer = setTimeout(tourStep, reducedMotion ? 4200 : 5600);
  }
  function startTour() {
    demo.playing = true;
    root.classList.add('is-touring');
    demoBtn.setAttribute('aria-pressed', 'true');
    demoBtn.querySelector('span').textContent = 'Stop';
    setWalk(false);
    const at = atIdx();
    if (at >= N - 1) { go(0); demo.timer = setTimeout(tourStep, 2600); } else tourStep();
  }
  function stopTour() {
    if (!demo.playing) return;
    demo.playing = false;
    clearTimeout(demo.timer);
    root.classList.remove('is-touring');
    demoBtn.setAttribute('aria-pressed', 'false');
    demoBtn.querySelector('span').textContent = 'Tour';
  }
  demoBtn.addEventListener('click', () => (demo.playing ? stopTour() : startTour()));
  const userStop = (e) => { if (e.target && e.target.closest && e.target.closest('[data-demo]')) return; stopTour(); };
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, userStop, { passive: true, capture: true }));

  /* ---------------- ridimensionamento ---------------- */
  const fitMaxR = () => { rig.st.maxR = Math.max(46, poses[0].pos.distanceTo(poses[0].look) * 1.25, poses[N - 1].pos.distanceTo(poses[N - 1].look) * 1.25); };
  stage.onResize(() => { computePoses(); fitMaxR(); });

  /* ---------------- ciclo per frame ---------------- */
  // la mano dentro l'ologramma: il puntatore si proietta sul piano verticale che passa per il suo asse
  const hpPlane = new THREE.Plane(), hpN = new THREE.Vector3(), hpC = new THREE.Vector3(), hpP = new THREE.Vector3();
  function holoPointer(on) {
    const ev = ptrNow;
    if (!on || !ev || ev.pointerType !== 'mouse' && holoD.id < 0 || hold.i >= 0) { holo.setPointer(null); return; }
    holo.group.localToWorld(hpC.set(0, 0.42, 0));
    hpN.copy(camera.position).sub(hpC).setY(0).normalize();
    hpPlane.setFromNormalAndCoplanarPoint(hpN, hpC);
    if (!rayAt(ev.clientX, ev.clientY).ray.intersectPlane(hpPlane, hpP) || hpP.distanceTo(hpC) > 1.1) { holo.setPointer(null); return; }
    holo.setPointer(hpP);
  }
  const tmpV = new THREE.Vector3();

  /* ---------------- HUD: i richiami seguono i loro oggetti ---------------- */
  // ogni elemento con data-anchor sta accanto a un punto della scena: lo si proietta a ogni frame e si disegna
  // il filo che lo lega all'oggetto. Su schermi stretti i richiami sono impilati in basso (CSS) e qui non si fa nulla
  const hudWide = matchMedia('(min-width: 900px)');
  const aV = new THREE.Vector3();
  const objAt = (o, x = 0, y = 0, z = 0) => (o ? o.localToWorld(aV.set(x, y, z)) : null);
  const headAt = (person, up = 0.3) => { const h = person.userData.rig.head; h.updateWorldMatrix(true, false); return aV.set(0, 0.1 + up, 0).applyMatrix4(h.matrixWorld); };
  const ballAt = (step) => { const b = pool.balls.find((x) => x.step === step); return b && b.on ? b.mesh.getWorldPosition(aV) : null; };
  // quattro punti su un arco attorno all'ologramma, nel piano dello schermo
  const ORB = [[-0.5, 0.42], [0.5, 0.42], [0.5, -0.3], [-0.5, -0.3]];
  const orbR = new THREE.Vector3(), orbU = new THREE.Vector3();
  const orbAt = (i) => {
    const c = holo.group.localToWorld(aV.set(0, 0.6, 0));
    orbR.setFromMatrixColumn(camera.matrixWorld, 0); orbU.setFromMatrixColumn(camera.matrixWorld, 1);
    return c.addScaledVector(orbR, ORB[i][0]).addScaledVector(orbU, ORB[i][1]);
  };
  const ANCHOR = {
    'mind.code': () => objAt(Z.mind.monitors[0], 0.27, 0.06, 0), 'mind.preview': () => objAt(Z.mind.monitors[1], -0.27, 0.06, 0),
    'mind.person': () => headAt(Z.mind.person, 0.16),
    'make.orb0': () => orbAt(0), 'make.orb1': () => orbAt(1), 'make.orb2': () => orbAt(2), 'make.orb3': () => orbAt(3),
    'strategy.red': () => objAt(Z.strategy.buttons[0]), 'strategy.blue': () => objAt(Z.strategy.buttons[1]),
    'strategy.board': () => objAt(Z.strategy.board, -0.3, 0, 0), 'strategy.person': () => headAt(Z.strategy.person, 0.16),
    'method.ball0': () => ballAt(0), 'method.ball1': () => ballAt(1), 'method.ball2': () => ballAt(2), 'method.ball3': () => ballAt(3),
    'work.screen': () => objAt(Z.work.screen, 1.1, -0.2, 0), 'lab.screen': () => objAt(Z.lab.bezel, -0.25, 0, 0.05),
    'lab.pinball': () => objAt(Z.lab.pinball, 0, 1.25, 0), 'bar.barman': () => headAt(barman.root, 0.1),
  };
  // dove sta il riquadro, se non accanto al punto del filo: i bottoni del logo sono la "o" di Two, con la scritta a
  // sinistra e sotto, quindi i due richiami stanno ai lati della lastra (il filo va comunque al loro anello)
  // (la lastra è ferma e finisce nella geometria unita: si parte dal gruppo del bottone, che sta al centro della lastra)
  const plateSide = (s) => { const b = Z.strategy.buttons[0], [w, y] = b.userData.plate; return objAt(b.parent, s * w / 2, y, 0); };
  const BOX = { 'strategy.red': () => plateSide(-1), 'strategy.blue': () => plateSide(1) };
  const anchored = $$('[data-anchor]').map((el) => ({ el, get: ANCHOR[el.dataset.anchor], box: BOX[el.dataset.anchor], side: el.dataset.side || 'r', stop: el.closest('.stop')?.dataset.stop, step: el.classList.contains('js-step'), w: 0, h: 0 }));
  for (const id of new Set(anchored.map((a) => a.stop))) anchored.filter((a) => a.stop === id).forEach((a, i) => a.el.style.setProperty('--i', String(i)));
  const px = (v) => v.toFixed(1) + 'px';
  let hudTick = 0;
  function updateHud() {
    if (!hudWide.matches || nav.active < 0) return;
    camera.updateMatrixWorld();
    const id = STOPS[nav.active].id;
    const W = innerWidth, H = innerHeight;
    const list = anchored.filter((a) => a.stop === id && a.get);
    if (!list.length) return;
    const measure = hudTick++ % 12 === 0;
    let docked = 0;
    const placed = [];
    for (const a of list) {
      if (measure || !a.w) { a.w = a.el.offsetWidth; a.h = a.el.offsetHeight; }
      const p = a.get();
      let ax = 0, ay = 0, ok = !!p;
      if (p) {
        tmpV.copy(p).project(camera);
        const [u, v] = sceneToScreen((tmpV.x + 1) / 2, (tmpV.y + 1) / 2);
        ax = u * W; ay = (1 - v) * H;
        ok = tmpV.z < 1 && ax > -60 && ax < W + 60 && ay > -60 && ay < H + 60;
      }
      // il riquadro si posiziona dal suo punto (se ce l'ha), il filo resta sull'oggetto
      let cx = ax, cy = ay;
      if (ok && a.box) {
        tmpV.copy(a.box()).project(camera);
        const [u, v] = sceneToScreen((tmpV.x + 1) / 2, (tmpV.y + 1) / 2);
        cx = u * W; cy = (1 - v) * H;
      }
      const st = a.el.style;
      // una palla imbucata: la sua mossa è sbloccata e va in fila a destra
      const dock = a.step && !p;
      a.el.classList.toggle('is-docked', dock);
      a.el.classList.toggle('is-off', !ok && !dock);
      if (dock) { st.setProperty('--x', px(W - a.w - 28)); st.setProperty('--y', px(130 + docked++ * (a.h + 10))); continue; }
      if (!ok) continue;
      const D = a.side === 't' || a.side === 'b' ? 30 : 58;
      let ex = a.side === 'r' ? cx + D : a.side === 'l' ? cx - D - a.w : cx - a.w / 2;
      let ey = a.side === 't' ? cy - D - a.h : a.side === 'b' ? cy + D : cy - a.h / 2 - 14;
      ex = clamp(ex, 12, W - a.w - 12); ey = clamp(ey, 74, H - a.h - 84);
      // non si coprono tra loro: chi arriva dopo si sposta sopra (o sotto)
      for (const q of placed) {
        if (ex < q.x + q.w + 8 && ex + a.w + 8 > q.x && ey < q.y + q.h + 8 && ey + a.h + 8 > q.y) ey = a.side === 'b' ? q.y + q.h + 8 : q.y - a.h - 8;
      }
      ey = clamp(ey, 74, H - a.h - 84);
      placed.push({ x: ex, y: ey, w: a.w, h: a.h });
      // il filo parte dal punto del bordo più vicino all'oggetto
      const bx = clamp(ax, ex, ex + a.w), by = clamp(ay, ey, ey + a.h);
      st.setProperty('--x', px(ex)); st.setProperty('--y', px(ey));
      st.setProperty('--lx', px(bx - ex)); st.setProperty('--ly', px(by - ey));
      st.setProperty('--len', px(Math.max(0, Math.hypot(ax - bx, ay - by) - 6)));
      st.setProperty('--ang', Math.atan2(ay - by, ax - bx).toFixed(3) + 'rad');
      st.setProperty('--dx', px(ax - ex)); st.setProperty('--dy', px(ay - ey));
    }
  }
  // telefono: la fila dei richiami sfuma a destra finché resta qualcosa da scorrere
  const trays = $$('.tray');
  const trayMore = (el) => el.classList.toggle('is-more', el.scrollWidth - el.clientWidth - el.scrollLeft > 12);
  trays.forEach((el) => el.addEventListener('scroll', () => trayMore(el), { passive: true }));
  const traysMore = () => trays.forEach(trayMore);
  window.addEventListener('resize', traysMore);
  $$('.js-meet').forEach((b) => b.addEventListener('click', () => meet(b.dataset.person)));
  $('.js-pinplay')?.addEventListener('click', () => pinballPlay());

  const roll = { x: 0, v: 0, to: 0, next: 0 };
  let walkK = 0, labNear = false, ovS = 1, wsTick = 0;
  // tasti tenuti premuti: si cammina (in Walk) o si sposta il centro della vista
  function steer(dt) {
    if (!keys.size) return;
    const k = (c) => (keys.has(c) ? 1 : 0);
    const walk = rig.st.walk;
    const f = k('KeyW') - k('KeyS') + (walk ? k('ArrowUp') - k('ArrowDown') : 0);
    const sd = k('KeyD') - k('KeyA') + (walk ? k('ArrowRight') - k('ArrowLeft') : 0);
    const rot = k('KeyE') - k('KeyQ');
    const speed = walk ? 2.4 : Math.max(1.5, rig.goal.r * 0.45);
    if (f || sd) {
      if (nav.active >= 0 && STOPS[nav.active].panel) setActive(-1);
      rig.walk(f * speed * dt, sd * speed * dt);
    }
    if (rot) rig.orbit(rot * dt * 1.4, 0);
    const ud = k('KeyR') - k('KeyF');
    if (ud && !walk) rig.dolly(Math.exp(-ud * dt * 1.6));
  }
  /* ---------------- intro da film: schede, poi il drone che arriva mentre il mondo si compone ---------------- */
  const intro = (() => {
    const build = loft.build, sun = loft.lights.sun;
    const film = $('.film');
    const I = { want: false, on: false, F: null, tl: null, bt: null, drone: null, build };
    const st = { e: 0 }, bst = { t: 0 };
    // percorso del drone: da ~70 m, basso sull'orizzonte e di lato, gira attorno al plastico e scende sulla vista d'insieme
    const L0 = new THREE.Vector3(-1, 0.6, -0.5);
    const sstep = (a, b, x) => smooth01((x - a) / (b - a));
    const tmp = new THREE.Vector3();
    function path(e, out) {
      const P1 = poses[0].pos, L1 = poses[0].look;
      tmp.subVectors(P1, L1);
      const r1 = tmp.length(), az1 = Math.atan2(tmp.x, tmp.z), el1 = Math.asin(tmp.y / r1);
      const k = e * e * e * (e * (e * 6 - 15) + 10); // smootherstep: parte e arriva dolce
      const r = 70 * Math.pow(r1 / 70, k);
      const az = az1 - 2.3 * (1 - sstep(0, 1, e));
      const el = 0.2 + (el1 - 0.2) * k + 0.07 * Math.sin(Math.PI * e);
      out.look.lerpVectors(L0, L1, sstep(0.25, 1, e));
      out.pos.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(r).add(out.look);
      out.fov = 38 + (poses[0].fov - 38) * k;
      out.travel = 0;
      out.bank = -0.085 * Math.sin(Math.PI * Math.min(1, e * 1.15));
      return out;
    }
    // prima della compilazione: i materiali imparano a montarsi, il mondo parte vuoto (resta il cielo)
    I.prepare = () => {
      build.patch(scene);
      build.set(0);
      build.hold(scene);
      if (sun.castShadow) sun.shadow.intensity = 0;
      if (lens.gtao) lens.gtao.enabled = false;
      root.classList.add('is-film');
      film.hidden = false;
      setActive(-1);
      I.F = { from: null, to: 0, st, path, tween: gsap.to(st, { e: 1, duration: 9.6, ease: 'none', paused: true, onComplete: () => I.finish(true) }) };
      nav.flight = I.F;
      I.on = true;
    };
    // fine del montaggio: ombre e occlusione tornano, l'interfaccia entra
    I.finish = (landed) => {
      if (!I.on) return;
      I.on = false;
      if (I.tl) I.tl.kill();
      if (I.bt) I.bt.kill();
      I.F.tween.kill();
      build.set(2);
      build.release();
      if (I.drone) { I.drone.stop(0.8); I.drone = null; }
      if (nav.flight === I.F) { nav.flight = null; land(0); }
      else if (landed) land(0);
      if (sun.castShadow) gsap.to(sun.shadow, { intensity: 1, duration: 1.2, ease: 'power2.out' });
      renderer.shadowMap.needsUpdate = true;
      if (lens.gtao && fx.level < (phone ? 2 : 1)) lens.gtao.enabled = true; // se la scala non l'ha già spenta
      root.classList.remove('is-film');
      window.removeEventListener('keydown', onKey, true);
      gsap.to($$('.film__bar', film), { scaleY: 0, duration: 0.9, ease: 'expo.inOut' });
      gsap.to(film, { autoAlpha: 0, duration: 0.6, delay: 0.5, onComplete: () => film.remove() });
      // la musica del loft parte a intro finita (se si è entrati col suono)
      if (I.music && sfx.isOn() && !bgm.state().playing) setTimeout(() => { if (sfx.isOn() && !bgm.state().playing) bgm.play(); }, 900);
    };
    I.skip = () => { if (I.on) I.finish(true); };
    // per le verifiche: posa del drone e montaggio a un punto preciso
    I.seek = (e) => { if (I.tl) I.tl.pause(); if (I.bt) I.bt.pause(); I.F.tween.pause(); st.e = e; build.set(e * 1.07); gsap.set('.film__black, .fc', { autoAlpha: 0 }); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); I.skip(); }
      else if (!(e.key === 'Tab' || ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.js-skip')))) e.stopImmediatePropagation();
    };
    $('.js-skip', film).addEventListener('click', () => { lsfx.uiClick(); I.skip(); });
    I.play = () => {
      if (!I.on) return;
      window.addEventListener('keydown', onKey, true);
      const C = (n) => $(`.fc--${n}`, film);
      const tl = gsap.timeline();
      I.tl = tl;
      const show = (el, at, hold, y = 16) => {
        tl.fromTo(el, { autoAlpha: 0, y, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out' }, at)
          .to(el, { autoAlpha: 0, y: -10, filter: 'blur(6px)', duration: 0.45, ease: 'power2.in' }, at + hold);
      };
      // ogni scheda ha il suo suono: una folata che atterra su un colpo basso quando entra (il colpo cade ~0,4 s
      // dopo l'inizio del campione, cioè quando la scheda è a fuoco) e una folata che svanisce quando esce
      const sfxAt = (fn, at) => tl.call(fn, null, at);
      show(C(1), 0.4, 1.3);
      sfxAt(() => lsfx.card(0.34), 0.15); sfxAt(() => lsfx.cardOut(), 1.62);
      show(C(2), 2.3, 1.8);
      sfxAt(() => lsfx.card(0.3), 2.05); sfxAt(() => lsfx.cardOut(), 4.02);
      tl.from($$('.sq', film), { scale: 0, duration: 0.5, ease: 'back.out(3)', stagger: 0.12 }, 2.6);
      // i due quadratini dei nomi, rosso a sinistra e blu a destra
      sfxAt(() => lsfx.pop(-0.35, 1), 2.62); sfxAt(() => lsfx.pop(0.35, 1.26), 2.74);
      // il titolo: due barre piatte attraversano lo schermo e lasciano il nome
      const t3 = C(3), wr = $('.fc__wipe--r', t3), wb = $('.fc__wipe--b', t3), title = $('.fc__title span', t3), sub = $('.fc__sub', t3);
      const T = 4.9;
      tl.set(t3, { autoAlpha: 1, y: 0, filter: 'none' }, T - 0.4)
        .set(title, { clipPath: 'inset(0 100% 0 0)' }, T - 0.4)
        .set(sub, { autoAlpha: 0 }, T - 0.4)
        .fromTo(wr, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.4, ease: 'expo.in' }, T - 0.4)
        .fromTo(wb, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.4, ease: 'expo.in' }, T - 0.32)
        .call(() => lsfx.braam(), null, T)
        .set(title, { clipPath: 'inset(0 0% 0 0)' }, T + 0.04)
        .to([wr, wb], { scaleX: 0, transformOrigin: '100% 50%', duration: 0.7, ease: 'expo.out', stagger: 0.06 }, T + 0.04)
        .fromTo(title, { scale: 1.06 }, { scale: 1, duration: 2.2, ease: 'power2.out' }, T + 0.04)
        .to(sub, { autoAlpha: 1, duration: 0.6 }, T + 0.6)
        .to(t3, { autoAlpha: 0, filter: 'blur(8px)', duration: 0.5, ease: 'power2.in' }, T + 2.0);
      sfxAt(() => lsfx.cardOut(0.3), T + 1.95);
      show(C(4), 7.4, 1.6);
      sfxAt(() => lsfx.card(0.3), 7.15);
      // "Si parte.": la salita parte mentre esce la frase e l'impatto cade sulla parola
      sfxAt(() => lsfx.go(), 8.95);
      tl.fromTo(C(5), { autoAlpha: 0, scale: 1.12 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'expo.out' }, 9.5)
        .to(C(5), { autoAlpha: 0, duration: 0.4 }, 10.2);
      // il nero si apre sul cielo vuoto: parte il drone, il prato comincia a stendersi
      const D = 10.2;
      tl.call(() => {
        I.F.tween.play();
        I.drone = lsfx.droneLoop();
        I.bt = gsap.to(bst, { t: 1.07, duration: 9.3, ease: 'none', onUpdate: () => build.set(bst.t) });
      }, null, D)
        .to($('.film__black', film), { autoAlpha: 0, duration: 1.4, ease: 'power2.inOut' }, D)
        .call(() => lsfx.buildUp(), null, D + 3.2)
        .to($('.js-skip', film), { autoAlpha: 0, duration: 0.6 }, D + 8.2);
    };
    return I;
  })();
  let screensAcc = 0, prevAcc = 0.03, catTimer = 0, guideOn = false, booted = false;
  // un punto è nell'inquadratura? (con un margine largo: serve solo a non aggiornare gli schermi che nessuno vede)
  const inView = (p) => { tmpV.copy(p).project(camera); return tmpV.z < 1 && Math.abs(tmpV.x) < 1.5 && Math.abs(tmpV.y) < 1.5; };
  // qualità adattiva: se i frame restano lenti si spengono, uno alla volta, gli effetti più costosi
  const fx = { level: 0, ema: 16, last: performance.now(), since: performance.now() + 2500 };
  const shadowsOn = renderer.shadowMap.enabled;
  if (shadowsOn) renderer.shadowMap.autoUpdate = false;
  let shadowTick = 0;
  // nel riflesso del pavimento entra solo l'interno del loft (e il cielo): visti dall'alto, alberi, lampioni e insegna
  // del parco si specchiavano come quadrati e strisce scure sulle piastrelle
  const reflHide = [loft.floor, ...loft.park.group.children.filter((c) => c !== loft.park.sky)];
  // ogni gradino: [scendi, risali]. Sul telefono la scala comprende anche la densità di pixel, che costa più di tutto:
  // il primo gradino è passare da 2× a 1.6×. Le ombre ferme vengono per ultime (un'ombra che non segue chi cammina si
  // nota più di un'immagine appena più morbida)
  const ao = (v) => () => { if (lens.gtao) lens.gtao.enabled = v; };
  const refl0 = loft.reflector ? loft.reflector.uniforms.uReflStrength.value : 0;
  const DEGRADE = phone ? [
    [() => setDpr(phoneDpr[1]), () => setDpr(phoneDpr[0])],
    [ao(false), ao(true)], // l'occlusione ridisegna tutta la scena una seconda volta
    [() => setDpr(phoneDpr[2]), () => setDpr(phoneDpr[1])],
    [() => { lens.bloom.enabled = false; }, () => { lens.bloom.enabled = true; }], // l'antialiasing invece resta sempre acceso
    [() => setDpr(phoneDpr[3]), () => setDpr(phoneDpr[2])],
    [() => { fx.frozenShadows = true; }, () => { fx.frozenShadows = false; }], // le ombre restano quelle già calcolate
  ] : [
    [ao(false), ao(true)],
    [() => { if (loft.reflector) loft.reflector.uniforms.uReflStrength.value = 0; }, () => { if (loft.reflector) loft.reflector.uniforms.uReflStrength.value = refl0; }],
    [() => { lens.bloom.enabled = false; }, () => { lens.bloom.enabled = true; }],
    [() => { fx.frozenShadows = true; }, () => { fx.frozenShadows = false; }],
  ];
  const stepDown = () => { DEGRADE[fx.level++][0](); document.documentElement.dataset.fx = String(fx.level); };
  const stepUp = () => { DEGRADE[--fx.level][1](); document.documentElement.dataset.fx = String(fx.level); };
  // soglia: sul telefono 22 ms di media (più di un frame su tre perso a 60 Hz), su desktop 48
  function adapt() {
    const now = performance.now(), ms = now - fx.last;
    fx.last = now;
    // contano solo gli intervalli tra due frame veri: dopo una pausa (scheda nascosta, un esperimento a tutto schermo,
    // il gioco che ferma il loft) il primo intervallo è lungo secondi e faceva scendere la qualità senza motivo
    if (!document.hidden && ms < 250) fx.ema += (ms - fx.ema) * 0.2;
    if (now > fx.since && fx.ema > (lite ? 22 : 48) && fx.level < DEGRADE.length) {
      stepDown();
      fx.since = now + 1200; fx.ema = 30;
      if (fx.probe) fx.noUp = true; // il gradino riprovato non reggeva: da qui in poi si resta giù
      fx.probe = false; fx.okT = 0;
      return;
    }
    // telefono: dopo una discesa, se per 8 secondi di fila non si perde nemmeno un frame (media sotto i 18 ms, cioè
    // pieni 60 Hz) si riprova il gradino sopra, una volta: se scatta di nuovo, la discesa qui sopra lo toglie e basta
    if (!phone || fx.noUp || fx.level === 0 || now < fx.since) { fx.okT = 0; return; }
    if (fx.ema < 18) {
      if (!fx.okT) fx.okT = now;
      else if (now - fx.okT > 8000) { stepUp(); fx.probe = true; fx.since = now + 2500; fx.okT = 0; fx.ema = 16; }
    } else fx.okT = 0;
  }
  // qualcosa che fa ombra si sta spostando? (persone in cammino, biliardo, flipper, porta del bagno, console, bar, intro)
  const walkers = [Z.strategy.person, Z.mind.person], walkAt = walkers.map((o) => o.position.clone());
  function sceneMoves() {
    let m = !!(intro.on || pool.st.moving || aim.on || guideOn || pin.st.active || bath.st.doorK !== bath.st.doorTo || barCam.want || djM.on || djM.anim[0] || djM.anim[1] || state.playing);
    for (let i = 0; i < walkers.length; i++) {
      if (walkers[i].position.distanceToSquared(walkAt[i]) > 1e-7) { m = true; walkAt[i].copy(walkers[i].position); }
    }
    return m;
  }
  const markerList = Object.entries(loft.markers), PAPER = new THREE.Color(COLORS.paper);
  let ovLast = -1;
  exp.fx = fx;
  // Taratura all'avvio (solo telefono, dietro il caricamento): si disegna qualche frame della vista più pesante
  // aspettando che la GPU finisca, e se il frame non sta nel tempo di un 60 Hz si scende subito di qualità. Così chi
  // ha un telefono lento parte già al livello giusto, invece di vedere secondi di scatti prima che la scala reagisca
  function calibrate() {
    const gl = renderer.getContext(), px = new Uint8Array(4), P = poses[0];
    camera.position.copy(P.pos); camera.lookAt(P.look); camera.fov = P.fov; camera.updateProjectionMatrix();
    const shot = () => {
      renderer.shadowMap.needsUpdate = false;
      const t0 = performance.now();
      lens.render(0.016);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // obbliga la GPU a finire: il tempo è quello vero
      return performance.now() - t0;
    };
    renderer.shadowMap.needsUpdate = true; lens.render(0.016); shot(); // i primi caricano texture, buffer e ombre
    const best = () => Math.min(shot(), shot());
    const first = best(); let ms = first;
    while (ms > 12 && fx.level < DEGRADE.length - 1) { stepDown(); shot(); ms = best(); }
    fx.calib = { first: +first.toFixed(1), ms: +ms.toFixed(1), level: fx.level };
    fx.last = performance.now(); fx.ema = 16;
  }

  stage.onFrame((t, dt, pointer) => {
    if (!booted || !rendering || covered) return;
    // mentre si gioca la camera è ferma: il loft intorno si ridisegna a un quarto della frequenza, il resto va al gioco
    adapt(); // prima del salto qui sotto: altrimenti, giocando, vedeva un frame su quattro e abbassava la qualità
    if (state.playing && arcCam.k > 0.999 && (++playSkip % 4)) return;
    // posa della camera: tuffo nello schermo, volo verso un'area, oppure i controlli liberi
    cur.bank = 0;
    if (intro.on && nav.flight !== intro.F) intro.finish(false); // qualcosa ha interrotto il volo: il mondo si completa
    if (dive.on) {
      // tuffo: prima davanti allo schermo, poi dentro
      const e = dive.st.e, k1 = smooth(clamp(e / 0.55, 0, 1)), k2 = smooth(clamp((e - 0.55) / 0.45, 0, 1));
      cur.pos.lerpVectors(dive.from.pos, dive.mid.pos, k1).lerp(dive.to.pos, k2);
      cur.look.lerpVectors(dive.from.look, dive.mid.look, k1).lerp(dive.to.look, k2);
      cur.fov = dive.from.fov + (dive.mid.fov - dive.from.fov) * k1 + (dive.to.fov - dive.mid.fov) * k2;
      cur.travel = Math.sin(e * Math.PI) * 0.6;
      if (nav.active !== -1) setActive(-1); // il pannello si chiude mentre si entra nello schermo
    } else if (nav.flight) {
      const F = nav.flight;
      if (F.path) F.path(F.st.e, cur);
      else blend(F.from, F.pose || poses[F.to], F.st.e, cur, F.pose ? 0.12 : 0.28);
      if (F.path) nav.s = 0;
      else if (F.to >= 0) nav.s = F.from.s + (F.to - F.from.s) * F.st.e;
      cur.panel += ((F.to >= 0 && F.st.e > 0.7 ? STOPS[F.to].panel : 0) - cur.panel) * Math.min(1, dt * 6);
      if (nav.active !== -1) setActive(-1);
    } else {
      steer(dt);
      if (fling.on) {
        rig.orbit(fling.vx * dt, fling.vy * dt);
        const f = Math.exp(-dt * 4.2); fling.vx *= f; fling.vy *= f;
        if (Math.hypot(fling.vx, fling.vy) < 0.05) fling.on = false;
      }
      rig.update(reducedMotion ? 1 : dt);
      rig.apply(cur.pos, cur.look, dt);
      cur.fov = rig.cur.fov;
      cur.travel += (0 - cur.travel) * Math.min(1, dt * 5);
      // ci si allontana dall'area: il pannello si chiude e la navigazione resta libera
      if (nav.active >= 0) {
        const P = poses[nav.active], r0 = P.pos.distanceTo(P.look);
        const far = rig.goal.target.distanceTo(P.look) > Math.max(1.4, r0 * 0.3) || rig.goal.r > r0 * 2.2 || rig.goal.r < Math.min(r0 * 0.35, 0.5) || rig.st.walk;
        if (far) setActive(-1);
      } else if (!rig.st.walk && rig.goal.r > poses[0].pos.distanceTo(poses[0].look) * 0.8 && rig.goal.target.distanceTo(poses[0].look) < 4) {
        nav.s = 0; setActive(0); // allontanandosi si torna alla vista d'insieme
      }
      cur.panel += ((nav.active >= 0 && !scr.on ? STOPS[nav.active].panel : 0) - cur.panel) * Math.min(1, dt * 5);
    }

    // tenendo premuto uno schermo la camera gli si avvicina (e torna indietro lasciando)
    const hk = hold.cam.k;
    if (hk > 0.0001) { const e = hk; cur.pos.lerp(hold.cam.pos, e); cur.look.lerp(hold.cam.look, e); cur.fov += (hold.cam.fov - cur.fov) * e; }
    viewTick(dt);
    // al flipper, dal posto del giocatore
    if (pinCam.k > 0.0001) { const e = pinCam.k; cur.pos.lerp(pinCam.pos, e); cur.look.lerp(pinCam.look, e); cur.fov += (pinCam.fov - cur.fov) * e; }
    // nel bagno segreto (se intanto si va altrove, si esce)
    if (bathM.on && (nav.flight || nav.active !== IDX.make)) exitBath(true);
    if (codeM.on && (nav.flight || nav.active !== IDX.make)) closeCode();
    if (djM.on && (nav.flight || nav.active >= 0)) leaveConsole();
    if (bathCam.k > 0.0001) { bathApply(); const e = bathCam.k; cur.pos.lerp(bathCam.pos, e); cur.look.lerp(bathCam.look, e); cur.fov += (bathCam.fov - cur.fov) * e; }
    // davanti al cabinato mentre si gioca
    if (arcCam.k > 0.0001) { const e = arcCam.k; cur.pos.lerp(arcCam.pos, e); cur.look.lerp(arcCam.look, e); cur.fov += (arcCam.fov - cur.fov) * e; }
    // al bar, durante la preparazione del drink
    if (barCam.want && (performance.now() / 1000 > barCam.until || nav.active !== IDX.bar || nav.flight)) barCam.want = 0;
    barCam.k += (barCam.want - barCam.k) * Math.min(1, dt * (barCam.want ? 1.5 : 2.2));
    if (barCam.k > 0.0001) { const e = smooth(Math.min(1, barCam.k)); cur.pos.lerp(barCam.pos, e); cur.look.lerp(barCam.look, e); cur.fov += (barCam.fov - cur.fov) * e; }

    // posa sulla camera, con una lieve oscillazione casuale come nell'esempio pmndrs
    const ov = 1 - cur.panel;
    camera.position.copy(cur.pos);
    camera.lookAt(cur.look);
    if (cur.bank) camera.rotateZ(cur.bank); // il drone si inclina in curva
    if (!reducedMotion && !dive.on) {
      if (t > roll.next) { roll.to = rig.st.walk ? 0 : (Math.random() - 0.5) * 0.03 * ov; roll.next = t + 1.6 + Math.random() * 3.2; }
      roll.v += ((roll.to - roll.x) * 9 - roll.v * 4.5) * dt; roll.x += roll.v * dt;
      camera.rotateZ(roll.x);
    }
    camera.fov = cur.fov;
    // spazio per il pannello: a destra su desktop, in basso su telefono
    const W = innerWidth, H = innerHeight;
    const po = cur.panel * (dive.on ? 1 - smooth(dive.st.e) : 1) * (1 - hk) * (1 - arcCam.k) * (1 - pinCam.k) * (1 - bathCam.k);
    if (W >= 900) camera.setViewOffset(W, H, cur.mx * W * 0.3, po * H * 0.06, W, H);
    else camera.setViewOffset(W, H, 0, po * H * (W > H ? 0.08 : 0.2), W, H);
    camera.updateProjectionMatrix();

    // lente: fisheye più marcato camminando e durante i voli
    walkK += ((rig.st.walk ? 1 : 0) - walkK) * Math.min(1, dt * 4);
    lens.uniforms.uK.value = 0.05 + ov * 0.04 + walkK * 0.1 + cur.travel * (reducedMotion ? 0 : 0.2);
    lens.uniforms.uCA.value = 0.0005 + walkK * 0.0008 + cur.travel * 0.006; // da fermi quasi nessuna frangia di colore
    lens.uniforms.uTime.value = t;
    if (state.playing) { camera.updateMatrixWorld(); placePlay(); }

    // scena
    loft.update(t, dt);
    bathM.t = t; wcTick(dt); bath.update(t, dt, renderer, camera);
    const atMake = 1 - clamp((camera.position.distanceTo(Z.make.holoAt) - 3) / 4, 0, 1);
    const makeOn = nav.active === IDX.make && !nav.flight ? 1 : 0;
    holo.update(t, renderer.getPixelRatio(), loft.moodColor, atMake * 0.6, makeOn);
    holoPointer(makeOn);
    // nella vista d'insieme l'ologramma cambia forma da solo
    catTimer += dt;
    if (nav.active !== IDX.make && catTimer > 3.8) { catTimer = 0; state.catAuto = (state.catAuto + 1) % 4; selectCat(state.catAuto, { fromAuto: true }); }
    if (nav.active === IDX.make) catTimer = 0;

    // schermi (al massimo 20 aggiornamenti al secondo, solo se visibili)
    screensAcc += dt;
    const mindNear = camera.position.distanceTo(Z.mind.anchor) < 9 || rig.cur.r > 8;
    // il cabinato si accende quando ci si avvicina, a riposo quando ci si allontana
    const ln = camera.position.distanceTo(Z.lab.anchor) < 7.5 || nav.active === IDX.lab;
    if (ln !== labNear) { labNear = ln; if (ln) { loadZone('lab'); crt.resume(); } else crt.pause(); }
    if (!workLoaded && camera.position.distanceTo(Z.work.anchor) < 7.5) loadZone('work');
    if (!lite) {
      if (screensAcc > 0.05) {
        if (mindNear) { code.update(screensAcc, nav.active === IDX.mind ? 90 : 45); preview.update(t, screensAcc); }
        screensAcc = 0;
      }
    } else {
      // telefono: ogni aggiornamento è un caricamento di texture sul thread principale. Mai due nello stesso frame,
      // 15 al secondo da vicino e 4 da lontano (nella vista d'insieme i monitor sono larghi pochi pixel), nessuno
      // se la scrivania è fuori dall'inquadratura
      prevAcc += dt;
      const every = camera.position.distanceTo(Z.mind.anchor) < 9 ? 0.066 : 0.25;
      if (!mindNear || !inView(Z.mind.anchor)) { screensAcc = Math.min(screensAcc, every); prevAcc = Math.min(prevAcc, every); }
      else if (screensAcc >= every) { code.update(screensAcc, nav.active === IDX.mind ? 90 : 45); screensAcc = 0; }
      else if (prevAcc >= every) { preview.update(t, prevAcc); prevAcc = 0; }
    }
    ws.update(t, workLoaded ? 1 : 0);
    wsTick++;
    // monitor del podcast: 30 volte al secondo su desktop, 10 su telefono (e solo se è nell'inquadratura)
    if (lite ? wsTick % 6 === 3 && camera.position.distanceTo(Z.work.anchor) < 11 && inView(Z.work.anchor)
      : (wsTick & 1) === 0 && camera.position.distanceTo(Z.work.anchor) < 11) ident.update(t);
    if (workLoaded && (wsTick & 31) === 0) ws.play(camera.position.distanceTo(Z.work.anchor) < 9);
    if (memScr.obj) worlds.step(dt);
    if ((labNear || pin.st.active) && !tk.open) pin.update(dt);
    if (pin.st.active) paintGoal();
    // ci si allontana dallo schermo (orbita, volo, camminata): il pannello torna
    if (scr.on && hold.i < 0 && hold.cam.k < 0.01 && camera.position.distanceTo(scr.at) > 0.4) { scr.focus = false; screenMode(false); }
    // biliardo, bar e console
    aimCharge();
    pool.update(dt);
    pcards.update(t, camera, renderer);
    updateHud();
    {
      // Guglielmo va al tavolo quando si entra nel metodo (o si mira) e ci resta finché non si passa a un'altra area:
      // nessuna dipendenza dalla distanza della camera, quindi niente andirivieni
      const dest = nav.flight ? nav.flight.to : nav.active;
      if (shotQ !== null && (dest !== IDX.method || !pool.ready())) shotQ = null;
      if (dest === IDX.method || aim.on || pool.st.cooling || shotQ !== null) guWant = 'table';
      else if (dest === IDX.lab && !pin.st.active) guWant = 'arcade';
      else if (dest >= 0 && !pool.st.moving) guWant = 'seat';
      const waited = aim.on || shotQ !== null;
      const guGo = wcTrip.guglielmo.want && !aim.on && shotQ === null ? 'wc' : guWant;
      gu.update(dt, guGo, gu.atTable() && (waited || pool.st.cooling || (guideOn && pool.ready())), t, waited, wcTrip.guglielmo.g);
      // la stecca sulla bianca solo con lui al suo posto; il colpo in coda parte quando si è chinato
      pool.holdStick((guideOn || shotQ !== null) && gu.inPlace());
      if (shotQ !== null && gu.inPlace() && gu.st.k > 0.6) { const pw = shotQ; shotQ = null; pool.shoot(pw); }
    }
    // la guida di mira si accende quando lui è al tavolo con la stecca
    const want = atTable() && pool.ready() && (gu.atTable() || aim.on);
    if (want !== guideOn && !aim.on) { guideOn = want; pool.showGuide(want); }
    const nearBar = camera.position.distanceTo(Z.bar.anchor) < 9 || rig.cur.r > 8;
    const nearDj = camera.position.distanceTo(Z.bar.djAnchor) < 9 || rig.cur.r > 8;
    if (nearDj || djM.on || djM.anim[0] || djM.anim[1]) updateConsole(dt);
    if (nearBar) barman.update(dt, camera);
    // Massimo alla console finché la console è aperta (o ha appena cambiato un disco), poi torna alla scrivania
    ms.update(dt, djM.on || nowS() < djM.wantT || djM.anim[0] || djM.anim[1] ? 'console' : wcTrip.massimo.want ? 'wc' : 'desk', massimoHands(), t);
    // lo storyboard cambia schermata ogni pochi secondi (in pausa mentre sullo schermo ci sono i ricordi:
    // altrimenti la schermata successiva prenderebbe il posto dell'animazione e la fermerebbe)
    if (!board.loaded && camera.position.distanceTo(Z.strategy.anchor) < 9) loadBoard();
    if (board.loaded && memScr.obj !== Z.strategy.board && !(hold.i === 1)) {
      board.t += dt;
      if (board.t > 3.2) { board.t = 0; board.i = (board.i + 1) % board.tex.length; const tx = board.tex[board.i]; if (tx.image) { boardMat.map = tx; boardMat.needsUpdate = true; } }
    }
    crt.update(t, labLoaded ? 1 : 0);

    // marcatori a terra e pin: solo nella vista d'insieme
    const ovT = nav.flight || dive.on || rig.st.walk || (nav.active >= 0 && STOPS[nav.active].panel) ? 0 : clamp((rig.cur.r - 7) / 5, 0, 1);
    ovS += (ovT - ovS) * Math.min(1, dt * 6);
    const ovM = ovS;
    const hoverId = hovered && (proxyOf.get(hovered) || zoneOf.get(hovered) || hovered.userData.area);
    for (const [k, m] of markerList) {
      const target = ovM * (k === hoverId ? 0.9 : 0.28 + 0.12 * Math.sin(t * 2 + k.length));
      m.material.opacity += (target - m.material.opacity) * 0.15;
      m.material.color.copy(k === hoverId ? loft.moodColor : PAPER);
    }
    // i numeri a terra: pieni nella vista d'insieme, appena accennati dentro le aree (sono dipinti sul pavimento)
    for (const m of floorNums) {
      const on = m.userData.area === hoverId;
      const target = intro.on ? 0 : 0.07 + ovM * (on ? 0.91 : 0.83);
      m.material.opacity += (target - m.material.opacity) * 0.15;
      m.material.color.copy(on ? loft.moodColor : PAPER);
    }

    // hover sugli oggetti 3D (solo mouse)
    if (lastMove) {
      const e = lastMove; lastMove = null;
      let felt = null;
      if (e.pointerType === 'mouse' && !isUI(e.target) && !nav.flight && !dive.on && !(drag && drag.live) && menu.hidden && hold.i < 0 && !aim.on && !djM.drag && holoD.id < 0) {
        const o = hit(e.clientX, e.clientY);
        setHover(o);
        // sopra uno schermo di Massimo o di Guglielmo: il cerchio tx('Clicca e tieni premuto')
        const onScreen = !!(o && holdOf.has(o) && canHold(o));
        ringShow(onScreen);
        if (onScreen) ringTo(e.clientX, e.clientY);
        // sopra il panno: la stecca segue il puntatore
        if (!o && atTable() && pool.ready()) { felt = feltAt(e.clientX, e.clientY); if (felt) pool.aimAt(felt.x, felt.z); }
      } else if (hold.i < 0 && !aim.on) { setHover(null); ringShow(false); }
      root.classList.toggle('is-aiming', !!felt || aim.on);
      if (felt && tip && !hovered) { tip.textContent = tx('Tieni premuto per caricare, rilascia per tirare'); tip.classList.add('is-on'); }
      else if (!hovered && !aim.on && tip) tip.classList.remove('is-on');
      if (tip && (hovered || felt)) tip.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY + 18}px, 0)`;
    }

    // ombre: la stanza è quasi ferma, si ricalcolano un frame su tre (su uno di dieci se la qualità è scesa)
    // Su telefono ogni ricalcolo è un frame più lungo degli altri (uno scatto a cadenza fissa): a scena ferma basta
    // uno ogni 24 frame, e si torna a uno ogni 6 quando qualcosa che fa ombra si muove davvero
    const shadowEvery = !lite ? (fx.level >= 2 ? 10 : 3) : sceneMoves() ? 6 : 24;
    if (shadowsOn && !fx.frozenShadows && ++shadowTick >= shadowEvery) { shadowTick = 0; renderer.shadowMap.needsUpdate = true; }
    // la nebbia del parco comincia sempre oltre il loft: da lontano (telefono, vista d'insieme) il plastico resta nitido
    if (scene.fog) {
      const d = camera.position.distanceTo(cur.look);
      // mai oltre il piano lontano della camera (da lontano, nell'intro, il prato sfuma senza un bordo netto)
      scene.fog.far = Math.min(Math.max(34, d + 14) + 70, camera.far - 2);
      scene.fog.near = Math.min(Math.max(34, d + 14), scene.fog.far - 40);
    }
    if (loft.reflector && fx.level < 2) loft.reflector.update(scene, camera, reflHide);
    lens.render(dt);
  });

  /* ---------------- partenza ---------------- */
  setMood('red');
  root.dataset.mood = 'red';
  holo.morph(0, null, { instant: true });
  const startId = location.hash.slice(1);
  const startI = IDX[startId] ?? 0;
  land(startI);
  hint();
  progress(1);
  // l'intro da film: nei test automatici solo con ?intro, mai con il movimento ridotto né con un link diretto a un'area
  const qs = new URLSearchParams(location.search);
  intro.want = !startI && !reducedMotion && (!navigator.webdriver || qs.has('intro')) && !qs.has('nointro');
  // Gli shader (un centinaio di programmi) si compilano in parallelo, fuori dal thread principale: la pagina non resta
  // bloccata per secondi e il caricamento continua ad animarsi. Fino ad allora non si disegna nessun frame, perché il
  // primo disegno li pretenderebbe tutti subito, bloccando di nuovo
  // Si compila per il bersaglio su cui la scena viene disegnata davvero (il buffer della catena di effetti): spazio
  // colore e tone mapping fanno parte dello shader, e compilando per il canvas, come prima, i programmi preparati
  // non erano quelli usati: al primo frame si ricompilava tutto da capo
  renderer.setRenderTarget(lens.composer.readBuffer);
  await renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  booted = true;
  // nei test automatici la taratura parte solo con ?calib (così i risultati restano ripetibili)
  if (phone && (!navigator.webdriver || qs.has('calib'))) calibrate();
  if (intro.want) {
    intro.prepare();
    renderer.setRenderTarget(lens.composer.readBuffer); renderer.compile(scene, camera); renderer.setRenderTarget(null);
  }
  if (!startI && !reducedMotion) { setActive(-1); nav.s = 0; }
  await enterGate();
  loadSamples(); // i suoni registrati arrivano in sottofondo: fino ad allora suonano quelli sintetizzati
  // telefono: il 3D resta pieno. Il cartello di benvenuto e i suggerimenti dei gesti si ritirano al primo gesto
  // sulla scena o dopo qualche secondo; il logo in alto riporta comunque alla vista d'insieme
  if (touchUI) {
    const clean = () => root.classList.add('is-clean', 'is-learned');
    let tClean = setTimeout(clean, 6500);
    const onDown = (e) => {
      if (e.target.closest('.bar, .menu, .stop .panel__card')) return;
      clearTimeout(tClean); tClean = setTimeout(clean, 700);
      window.removeEventListener('pointerdown', onDown);
    };
    window.addEventListener('pointerdown', onDown, { passive: true });
  }
  if (intro.want) intro.play();
  // senza l'intro da film (test automatici): dall'alto la camera scende sul plastico
  else if (!startI && !reducedMotion) {
    setActive(-1);
    const from = { pos: poses[0].pos.clone().add(new THREE.Vector3(-4, 7, 6)), look: poses[0].look.clone(), fov: 26, s: 0 };
    const st = { e: 0 };
    nav.flight = { from, to: 0, st, tween: gsap.to(st, { e: 1, duration: 2.6, ease: 'expo.inOut', delay: 0.2, onComplete: () => { nav.flight = null; land(0); } }) };
  }
  // salto istantaneo a un'area (per i test e per i link diretti)
  function jump(i) {
    i = clamp(i, 0, N - 1);
    if (nav.flight) { nav.flight.tween.kill(); nav.flight = null; }
    if (rig.st.walk) setWalk(false);
    land(i);
    cur.panel = STOPS[i].panel;
  }
  exp.seek = (p) => { stopTour(); jump(Math.round(p * (N - 1))); };
  exp.go = go;
  exp.stage = stage;
  Object.defineProperty(exp.timeline, 'p', { get: () => nav.s / (N - 1) });
  exp.demo = demo;
  const screenOf = (obj, dy = 0) => {
    const v = obj.getWorldPosition(new THREE.Vector3()); v.y += dy; v.project(camera);
    const [x, y] = sceneToScreen((v.x + 1) / 2, (v.y + 1) / 2);
    return [x * innerWidth, (1 - y) * innerHeight];
  };
  window.__loft = { floorNums, camera, scene, view, intro, gsap, hit, pick, renderer, holo, holoPick, bath, bathM, bathLook, bathMove, bathRoll, bathMag, wcTrip, wcCall, wcTick, codeM, askCode, pressCode, closeCode, bathCam, enterBath, exitBath, go, pcards, meet, greet, openSlip, openTicket, closeTicket, tk, jump, nav, rig, setWalk, goThere, STOPS, state, selectCat, pool, rerack, openPlay, closePlay, pinballPlay, pin, pinCam, arcCam, exitPin, gu, setMood, showWork, showLab, runCode, zones: Z, screenOf, dive, loft, lens, bar: barCtl, barCam, barman, pickDrink, openConsole, exitConsole, djM, djSet, changeRecord, ms, bgm, hold, holdPress, holdRelease, worlds, focusScreen, flyTo };
  readyResolve();
}

start().catch((e) => { console.error(e); noWebGLFallback(); root.classList.add('is-ready'); $('.loader')?.remove(); readyResolve(); });
