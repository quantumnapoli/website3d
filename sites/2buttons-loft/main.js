// 2Buttons — The Loft. Lo studio come plastico 3D navigabile: ogni area è una pagina del sito.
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
import { codeScreen, previewScreen, workScreen, crtScreen, identScreen } from './screens.js';
import { createPipeline } from './post.js';
import { createRig } from './controls.js';
import { createBilliards } from './billiards.js';
import { createBar, DRINKS } from './cocktail.js';
import { createBarman } from './barman.js';
import { INGREDIENTS } from './models/bar.js';
import * as sfx from './sound.js';
import * as lsfx from './loftsfx.js';
import { createMusic } from './music.js';
import { createWorlds } from './world.js';
import { createPinball, PRIZE } from './pinball.js';
import { createGuglielmo } from './guglielmo.js';
import { createPeopleCards } from './peoplecards.js';
import { t as tx, translateDom } from './i18n.js';

// l'HTML nasce in italiano: in inglese lo si traduce prima di leggere qualsiasi testo dalla pagina
translateDom();

/* ---------------- dati ---------------- */
const STOPS = [
  { id: 'intro', label: tx('Il loft'), pos: [4.2, 10.8, 19.5], look: [0.2, 0.9, -0.6], fov: 30, panel: 0 },
  { id: 'mind', label: tx('La mente'), pos: [-3.3, 2.75, 4.6], look: [-7.0, 1.0, 1.4], fov: 38, panel: 1 },
  { id: 'make', label: tx('Cosa facciamo'), pos: [-2.9, 2.35, -0.1], look: [-5.35, 1.8, -4.9], fov: 42, panel: 1 },
  { id: 'strategy', label: tx('La strategia'), pos: [2.9, 2.15, 1.7], look: [-0.35, 1.5, -4.3], fov: 40, panel: 1, m: { pos: [0.9, 2.6, 4.3], fov: 52 } },
  { id: 'method', label: tx('Il metodo'), pos: [5.7, 3.35, 6.7], look: [5.15, 0.62, 3.0], fov: 40, panel: 1, m: { pos: [6.36, 4.5, 8.27], look: [5.58, 0.62, 3.0], fov: 62 } },
  { id: 'work', label: 'Portfolio', pos: [4.9, 2.35, 2.5], look: [5.75, 1.75, -5.3], fov: 40, panel: 1, m: { pos: [4.75, 2.6, 2.35], fov: 62 } },
  { id: 'lab', label: tx('Esperimenti'), pos: null, look: null, fov: 44, panel: 1 },
  { id: 'bar', label: tx('Il bar'), pos: [0.3, 4.1, 8.7], look: [1.9, 1.2, 3.1], fov: 42, panel: 1, m: { pos: [5.6, 6.0, 13.4], look: [5.6, 0.2, 3.2], fov: 62 } },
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

async function start() {
  fillLists();
  sfx.setupToggle($('.js-sound'));
  const loader = $('.loader');
  const pct = $('[data-loader-pct]');
  const lbs = $$('.lb');
  const tagEl = $('.js-loader-tag');
  // i due bottoni del logo si riempiono col caricamento; sotto, cosa si sta accendendo nello studio
  const TAGS = [[0, tx('Apriamo lo studio')], [0.2, tx('Accendiamo le lampade')], [0.42, tx('Prepariamo il biliardo')], [0.6, tx('Piantiamo il parco')], [0.75, tx('Mettiamo in fresco il gin')], [0.88, tx('Accendiamo la sala giochi')]];
  const progress = (v) => {
    lbs.forEach((b) => b.style.setProperty('--p', v.toFixed(3)));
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
    wrap.hidden = false;
    $('.js-enter', wrap).focus();
    $$('.js-enter', wrap).forEach((b) => b.addEventListener('click', () => {
      const on = b.dataset.sound === 'on';
      if (on !== sfx.isOn()) sfx.setEnabled(on); else sfx.unlock();
      setTimeout(() => { lsfx.success(); }, 60);
      // entrando col suono parte la musica del loft (si regola e si spegne dalla console DJ)
      if (on) setTimeout(() => { if (sfx.isOn() && !bgm.state().playing) bgm.play(); }, 1400);
      root.classList.add('is-ready');
      if (reducedMotion) { loader.remove(); resolve(); return; }
      // i due bottoni si gonfiano e la porta si apre in un cerchio dal bottone premuto
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      gsap.to(lbs, { scale: 1.25, duration: 0.5, ease: 'back.out(3)', stagger: 0.06 });
      gsap.fromTo(loader, { clipPath: `circle(150% at ${cx}px ${cy}px)` }, { clipPath: `circle(0% at ${cx}px ${cy}px)`, duration: 1.1, ease: 'expo.inOut', delay: 0.25, onComplete: () => loader.remove() });
      setTimeout(resolve, 450);
    }, { once: true }));
  });

  const track = $('.track');
  if (!webglAvailable()) {
    // senza WebGL la pagina torna un documento che scorre
    track.style.height = `${N * 100}svh`;
    smoothScroll();
    noWebGLFallback();
    ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom' });
    await fontsReady(['400 16px Gatega', '700 16px Gatega', '400 16px Fustat']);
    progress(1); reveal();
    readyResolve();
    return;
  }

  root.classList.add('is-free'); // la pagina non scorre: rotella e dita muovono la camera
  await fontsReady(['300 120px Gatega', '400 40px Gatega', '700 220px Gatega', '400 16px Fustat', '600 16px Fustat']);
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
    else quality.tier = isMobile ? 'mid' : 'high'; // con una GPU vera si parte dalla qualità piena: prima la definizione
    quality.shadows = quality.tier !== 'low';
  }
  renderer.shadowMap.enabled = quality.shadows !== false;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  // densità di pixel: nativa (fino a 2× sui Retina). Scende solo sotto i 30 fps e mai sotto 1.5× su Retina:
  // il loft deve restare nitido, anche a costo di qualche fotogramma
  const nativeDpr = Math.min(window.devicePixelRatio || 1, 2);
  const dpr = quality.tier === 'low'
    ? adaptiveDPR(stage, { min: 0.5, max: 1 })
    : adaptiveDPR(stage, { min: Math.min(nativeDpr, nativeDpr >= 2 ? 1.5 : 1), max: nativeDpr, targetMs: 33 });
  void dpr;
  progress(0.2);

  const loft = await buildLoft({ stage, quality, isMobile, progress: (v) => progress(0.2 + v * 0.65) });
  const Z = loft.zones;
  const lens = createPipeline(renderer, scene, camera, { tier: quality.tier });
  // filtro anisotropico al massimo su tutte le texture: pavimento e pareti restano definiti anche di sbieco
  {
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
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

  // schermi
  const code = await codeScreen();
  const preview = previewScreen();
  const scrMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  Z.mind.monitors[0].material = scrMat(code.texture);
  Z.mind.monitors[1].material = scrMat(preview.texture);
  const ws = workScreen(renderer);
  Z.work.screen.material = ws.material;
  // il monitor della scrivania di montaggio: la sigla 2Buttons in loop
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
        let k = 1;
        probe.aspect = aspect; probe.fov = P.fov; probe.updateProjectionMatrix();
        for (let it = 0; it < 40; it++) {
          probe.position.copy(P.look).addScaledVector(dir, base * k); probe.lookAt(P.look); probe.updateMatrixWorld();
          const ok = fitPts.every((p) => { const v = p.clone().project(probe); return Math.abs(v.x) < (aspect < 1 ? 0.84 : 0.8) && Math.abs(v.y) < (aspect < 1 ? 0.62 : 0.74); });
          if (ok) break;
          k *= 1.06;
        }
        if (aspect > 1.9) k *= 0.96;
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
  const hintEl = $('.js-hint');
  const touchUI = matchMedia('(hover: none)').matches;
  function hint() {
    if (!hintEl) return;
    const walk = rig.st.walk;
    const rows = touchUI
      ? (walk ? [[tx('Trascina'), tx('guardati intorno')], [tx('Pizzica'), tx('fai un passo')], [tx('Doppio tocco'), tx('cammina lì')]] : [[tx('Trascina'), tx('ruota')], [tx('Pizzica'), 'zoom'], [tx('Due dita'), tx('sposta')], [tx('Doppio tocco'), tx('vai lì')]])
      : (walk ? [['W A S D', tx('cammina')], [tx('Trascina'), tx('guardati intorno')], [tx('Doppio clic'), tx('cammina lì')], ['Esc', tx('esci')]] : [[tx('Trascina'), tx('ruota')], [tx('Rotellina'), 'zoom'], [tx('Trascina col destro'), tx('sposta')], [tx('Doppio clic'), tx('vai lì')], ['W A S D', tx('muoviti')]]);
    hintEl.innerHTML = rows.map(([k, v]) => `<li><kbd>${k}</kbd> ${v}</li>`).join('');
    root.classList.remove('is-learned'); learnedSet.clear();
  }

  /* ---------------- UI: pannelli, menu, pin ---------------- */
  const panels = STOPS.map((s) => $(`.stop[data-stop="${s.id}"]`));
  const label = $('.js-label');
  const live = $('.js-live');
  const dots = $$('.js-dot');
  panels.forEach((p) => { if (p) { p.inert = true; p.setAttribute('aria-hidden', 'true'); } });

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
      label.textContent = i === 0 ? tx('2Buttons · Il loft') : `${pad(i)} / ${pad(N - 2)} · ${s.label}`;
      if (i === N - 1) label.textContent = s.label;
      live.textContent = s.label;
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      root.dataset.stop = s.id;
      const hash = i === 0 ? location.pathname + location.search : `#${s.id}`;
      history.replaceState(null, '', hash);
      updateTargets();
    } else {
      root.dataset.stop = '';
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
    if (v) { gsap.fromTo($$('.menu li', menu), { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, stagger: 0.035, duration: 0.5, ease: 'expo.out' }); $('.menu button', menu)?.focus(); }
  };
  menuBtn.addEventListener('click', () => openMenu(menu.hidden));
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { const i = IDX[b.dataset.go]; if (i === undefined) return; openMenu(false); go(i); }));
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
    // 1-7: dritti a un'area, 0: vista d'insieme
    if (/^Digit[0-7]$/.test(e.code) && !pin.st.active) { e.preventDefault(); stopTour(); go(Number(e.code.slice(5))); return; }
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

  // pin delle aree, agganciati alle ancore 3D (con la stessa distorsione della lente)
  const pins = $$('.pin').map((el) => ({ el, id: el.dataset.go, anchor: Z[el.dataset.go].anchor }));
  const pinsWrap = $('.pins');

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
  zoneOf.set(bath.bookPick, 'make'); allPicks.push(bath.bookPick);
  zoneOf.set(bath.keyPick, 'make'); allPicks.push(bath.keyPick);
  const bathM = { on: false, t: 0 };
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
  function hit(cx, cy) {
    if (bathM.on) { const b = hitIn(bath.picks, cx, cy); return b ? b.o : null; }
    if (djM.on) { const c = hitIn(Z.bar.djControls, cx, cy); if (c) return c.o; }
    // la console ha la precedenza sul bancone: da certe inquadrature il banco le sta davanti
    { const d = hitIn([Z.bar.djPick], cx, cy); if (d) return d.o; }
    const h = hitIn(allPicks, cx, cy);
    if (h) return h.o;
    if (overview() && (nav.active < 0 || !STOPS[nav.active].panel)) { const z = hitIn(proxies, cx, cy); if (z) return z.o; }
    return null;
  }
  const isUI = (el) => !!(el && el.closest && el.closest('a, button, input, select, textarea, label, [data-ui], .stop.is-on .panel__card, .play'));

  // hover: cursore, etichetta e un piccolo rimbalzo dell'oggetto (come il cubo dell'esempio)
  const tip = $('.tip');
  const visualOf = (o) => o.userData.person || o.userData.barman ? null : o.userData.item || o.userData.bottle || (o === Z.lab.pinPick ? Z.lab.pinball : null) || (proxyOf.has(o) || o === Z.bar.djPick || o === Z.bar.glassPick ? null : o);
  const BATH_TIPS = { tub: tx('Tuffa le mani nelle palline'), duck: tx('Strizza la paperella'), wc: tx('Tira lo sciacquone'), mirror: tx('Appanna lo specchio') };
  function tipText(o) {
    if (o.userData.bath) return BATH_TIPS[o.userData.bath];
    if (o.userData.djc) return tx(o.userData.djc.label);
    const zid = proxyOf.get(o);
    if (zid) return tx('Vai a: {x}', { x: STOPS[IDX[zid]].label });
    const z = zoneOf.get(o);
    if (z !== STOPS[nav.active]?.id && !near(o)) return tx('Vai a: {x}', { x: STOPS[IDX[z]].label });
    if (o.userData.person) return pcards.st.open === o.userData.person ? tx('Spegni l’ologramma') : tx('Conosci {x}', { x: o.userData.person === 'massimo' ? 'Massimo' : 'Guglielmo' });
    if (o.userData.barman) return tx('Ordina un drink');
    if (o.userData.bathDoor) return bath.st.unlocked ? tx('Tira il libro rosso') : tx('Digita il codice');
    if (holdOf.has(o)) return '';
    if (z === 'mind') return tx('Esegui il codice');
    if (z === 'make') return CATS[Z.make.items.indexOf(o.userData.item)]?.name || tx('Cosa facciamo');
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
    if (o) { bump(visualOf(o), o.userData.ball ? 1.12 : 1.05); lsfx.hover3D(); }
    const zid = o && (proxyOf.get(o) || zoneOf.get(o));
    pins.forEach((p) => p.el.classList.toggle('is-hover', p.id === zid));
    if (tip) { tip.textContent = o ? tipText(o) : ''; tip.classList.toggle('is-on', !!o); }
  }
  // un oggetto è "vicino" se la camera gli sta accanto: allora si usa senza volare nell'area
  const tmpN = new THREE.Vector3();
  const near = (o) => o.getWorldPosition(tmpN).distanceTo(camera.position) < 4.2;

  // gesti: trascina = ruota, destro / Maiusc / due dita = sposta, rotella / pinch = avvicina, doppio clic = vai lì
  const ptrs = new Map();
  let drag = null, lastMove = null, lastTap = 0;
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
    lastMove = e;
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
    if (!drag.live) { drag.live = true; interrupt(); setHover(null); root.classList.add('is-dragging'); }
    if (ptrs.size >= 2) {
      const t = twoInfo();
      if (drag.two) {
        rig.dolly(drag.two.d / Math.max(1, t.d), focusAt(t.x, t.y));
        rig.pan(t.x - drag.two.x, t.y - drag.two.y);
      }
      drag.two = t; learned('zoom');
      return;
    }
    const H = innerHeight;
    if (drag.mode === 'pan') { rig.pan(dx, dy); learned('move'); }
    else {
      const sp = rig.st.walk ? 1.6 : 2.6; // in Walk si guarda attorno più lentamente
      rig.orbit((dx / H) * sp, (dy / H) * sp); learned('orbit');
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (isUI(e.target) || state.playing || pin.st.active || dive.on || !menu.hidden || hold.i >= 0) return;
    if (!ptrs.size && (e.button === 0 || e.pointerType !== 'mouse')) {
      // 1) gli schermi da tenere premuti
      const o = hit(e.clientX, e.clientY);
      // 0) la console DJ: fader, manopole, tasti e dischi si toccano e si trascinano direttamente nel 3D
      if (o && o.userData.djc && djM.on) { stopTour(); interrupt(); djDown(e, o); return; }
      if (o && holdOf.has(o) && canHold(o)) { stopTour(); holdPress(holdOf.get(o), o, e.clientX, e.clientY, e.pointerType === 'touch'); return; }
      // 2) il biliardo: si preme sul panno e si tira indietro
      if (atTable() && pool.ready() && !e.shiftKey) {
        const f = feltAt(e.clientX, e.clientY);
        if (f) { stopTour(); interrupt(); aimStart(e, f); return; }
      }
    }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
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
    if (!d || e.type === 'pointercancel' || isUI(e.target)) return;
    if (d.live || d.moved > 6 || e.timeStamp - d.t > 600 || nav.flight) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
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
  window.addEventListener('dblclick', (e) => { if (!isUI(e.target) && !state.playing && !atTable() && !djM.on) goThere(e.clientX, e.clientY); });
  // rotella: avvicina verso il punto sotto il cursore (in Walk cammina avanti)
  window.addEventListener('wheel', (e) => {
    // sopra pannelli e menu la rotella li fa scorrere; altrove (anche sopra pin e barra) muove la camera
    if ((e.target.closest && e.target.closest('.stop.is-on .panel__card, .menu, .play')) || state.playing || pin.st.active || dive.on || hold.i >= 0) return;
    e.preventDefault();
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
    if (o.userData.bath) { lsfx.pick3D(); bath.poke(o.userData.bath, gsap, { sfx: lsfx, reducedMotion, t: bathM.t }); return; }
    const zid = proxyOf.get(o);
    if (zid) { lsfx.pick3D(); go(IDX[zid]); return; }
    const id = zoneOf.get(o);
    if (!id) return;
    lsfx.pick3D();
    // lontano dall'area: prima ci si vola; vicino (o già lì): l'oggetto risponde subito
    if (id !== STOPS[nav.active]?.id && !near(o)) { go(IDX[id]); return; }
    // le persone: da vicino si incontrano (le foto vere, il saluto del barman)
    if (o.userData.person) { meet(o.userData.person); return; }
    if (o.userData.barman) { greet(); return; }
    if (o.userData.bathDoor) { askCode(); return; }
    bump(visualOf(o), 0.94); setTimeout(() => bump(visualOf(o), hovered === o ? 1.05 : 1), 120);
    loadZone(id);
    if (holdOf.has(o)) focusScreen(o);
    else if (id === 'mind') runCode();
    else if (id === 'make') { const i = Z.make.items.indexOf(o.userData.item); if (i >= 0) selectCat(i); }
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
  const gu = createGuglielmo({ root: Z.strategy.person, pool, stick: Z.method.cue, stand: Z.method.stand, reducedMotion, onStep: () => lsfx.step?.() });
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
    if (pool.isIn(i)) { say(tx('{x} già in buca.', { x: STEPS[i][0] })); return; }
    if (pool.aimBall(i)) { pool.showGuide(true); say(tx('Mira alla palla {n}. Regola la potenza e tira.', { n: i + 1 })); }
  }));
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

  /* ---------------- il bagno segreto: la libreria gira, il tetto si apre, la camera entra ---------------- */
  const bathCam = { k: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 46 };
  const bathHud = $('.js-bathhud');
  function bathPose() {
    const v = innerWidth < innerHeight ? bath.view.tall : bath.view.wide;
    bathCam.pos.set(...v.pos); bathCam.look.set(...v.look); bathCam.fov = v.fov;
  }
  function enterBath() {
    if (bathM.on || bath.st.busy) return;
    stopTour();
    if (rig.st.walk) setWalk(false);
    if (nav.active !== IDX.make || nav.flight) { fly(IDX.make, enterBath); return; }
    bathM.on = true;
    bathPose();
    root.classList.add('is-bath');
    if (bathHud) bathHud.hidden = false;
    bath.open(gsap, { sfx: lsfx, reducedMotion });
    gsap.to(bathCam, { k: 1, duration: reducedMotion ? 0.01 : 2.1, delay: reducedMotion ? 0 : 0.6, ease: 'power3.inOut', overwrite: true });
    live.textContent = tx('Il bagno segreto');
  }
  function exitBath() {
    if (!bathM.on) return;
    bathM.on = false;
    root.classList.remove('is-bath');
    if (bathHud) bathHud.hidden = true;
    const back = !nav.flight;
    // la stanza si richiude mentre la camera arretra
    bath.close(gsap, { sfx: lsfx, reducedMotion });
    gsap.to(bathCam, { k: 0, duration: reducedMotion ? 0.01 : 1.4, ease: 'power3.inOut', overwrite: true, onComplete: () => { if (back && !nav.flight) land(IDX.make); } });
  }
  $('.js-bath-exit')?.addEventListener('click', exitBath);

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
    if (bathM.on || bath.st.busy || codeM.on) return;
    if (bath.st.unlocked) { enterBath(); return; }
    stopTour();
    if (rig.st.walk) setWalk(false);
    if (nav.active !== IDX.make || nav.flight) { fly(IDX.make, askCode); return; }
    codeM.on = true; codeM.v = ''; codeM.lock = false;
    drawCode();
    root.classList.add('is-code');
    if (codeHud) { codeHud.hidden = false; $('.js-code-keys button[data-k="1"]')?.focus({ preventScroll: true }); }
    live.textContent = tx('Libreria segreta');
  }
  function closeCode() {
    if (!codeM.on) return;
    codeM.on = false; codeM.v = '';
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
  window.addEventListener('resize', () => { if (bathM.on) bathPose(); });
  // dentro il bagno la tastiera serve solo per uscire
  window.addEventListener('keydown', (e) => {
    if (!bathM.on) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); exitBath(); return; }
    if (e.target.closest && e.target.closest('button, a, input')) return;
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
  // "Benvenuti in 2Buttons": il barman alza la mano e suona il campanello del bancone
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
  // Un clic sulla console porta la camera sui piatti. Poi: tocca il piatto o Play per fermare e far ripartire un disco,
  // ◀ ▶ cambiano disco, i fader dei canali e il crossfader (trascina) mescolano il deck A e il deck B, le manopole
  // (trascina su e giù, doppio clic per azzerare) regolano alti, bassi, filtro ed eco del master.
  const DJ = Z.bar.dj.userData;
  const djHud = $('.js-djhud');
  const djM = { on: false, focus: 1, rate: [0, 0], arm: [0, 0], lvl: [0, 0], energy: 0, drag: null, shown: ['', ''], last: { k: '', t: 0 } };
  const TRK = (id) => bgm.TRACKS.find((t) => t.id === id) || bgm.TRACKS[0];
  function openConsole() {
    if (djM.on) return;
    stopTour();
    sfx.unlock();
    if (!sfx.isOn()) sfx.setEnabled(true);
    if (!bgm.state().playing) bgm.play(bgm.state().track, { fade: 0.4, motor: false });
    djM.focus = 1;
    flyTo(djFrame(), () => {
      djM.on = true;
      root.classList.add('is-dj');
      if (djHud) djHud.hidden = false;
      if (djFocus) djFocus.hidden = !djPortrait();
      syncFocusUI();
      live.textContent = tx('Console DJ');
    });
  }
  // inquadratura della console. In orizzontale entra tutta; su un telefono in verticale la console è più larga dello
  // schermo, quindi si inquadra un pezzo alla volta: deck A, mixer, deck B (selettore in basso)
  const djPortrait = () => innerWidth / innerHeight < 0.85;
  function djFrame() {
    const dj = Z.bar.dj;
    dj.updateWorldMatrix(true, false);
    if (!djPortrait()) {
      return { pos: dj.localToWorld(new THREE.Vector3(0, 2.0, 1.62)), look: dj.localToWorld(new THREE.Vector3(0, 0.95, 0.04)), fov: 40 };
    }
    const x = (djM.focus - 1) * 0.58, mix = djM.focus === 1;
    return { pos: dj.localToWorld(new THREE.Vector3(x, mix ? 2.35 : 1.95, mix ? 1.95 : 1.4)), look: dj.localToWorld(new THREE.Vector3(x, 0.95, 0.04)), fov: mix ? 50 : 46 };
  }
  const djFocus = $('.js-djfocus');
  function syncFocusUI() { djFocus?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.f === djM.focus))); }
  djFocus?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-f]'); if (!b || !djM.on) return;
    djM.focus = +b.dataset.f; syncFocusUI();
    const P = djFrame(); rig.setPose(P.pos, P.look, P.fov);
  });
  function leaveConsole() {
    if (!djM.on) return;
    djM.on = false; djM.drag = null;
    root.classList.remove('is-dj');
    if (djHud) djHud.hidden = true;
    if (djFocus) djFocus.hidden = true;
  }
  function exitConsole() { if (!djM.on) return; leaveConsole(); go(IDX.bar); }
  $('.js-dj-exit')?.addEventListener('click', exitConsole);
  window.addEventListener('keydown', (e) => {
    if (djM.on && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); exitConsole(); }
  }, true);

  // valori dei comandi (0..1 per fader e crossfader; le manopole -1..1, l'eco 0..1)
  const KNOB_RANGE = { high: [-1, 1], low: [-1, 1], filter: [-1, 1], echo: [0, 1] };
  const KNOB_DEF = { high: 0, low: 0, filter: 0, echo: 0.5 };
  const norm = (c) => {
    const D = bgm.desk;
    if (c.kind === 'knob') { const [lo, hi] = KNOB_RANGE[c.key]; return (D[c.key] - lo) / (hi - lo); }
    return c.kind === 'xfade' ? D.cross : D[c.deck ? 'volB' : 'volA'];
  };
  function djSet(c, n) {
    n = clamp(n, 0, 1);
    if (c.kind === 'knob') { const [lo, hi] = KNOB_RANGE[c.key]; bgm.setFx(c.key, lo + (hi - lo) * n); }
    else if (c.kind === 'xfade') bgm.setCross(n);
    else bgm.setDeckVol(c.deck, n);
  }
  const deckPlay = (k, id) => (k ? bgm.playB(id, { fade: 0.4 }) : bgm.play(id, { fade: 0.5, motor: false }));
  function djToggle(k) {
    const d = bgm.decks()[k];
    if (d.playing) { k ? bgm.stopB(0.7) : bgm.stopA(0.7); lsfx.pick3D(); return; }
    let id = d.track;
    // il deck B parte con un disco diverso da quello del deck A
    if (k && id === bgm.decks()[0].track) id = bgm.TRACKS[(bgm.TRACKS.findIndex((t) => t.id === id) + 1) % bgm.TRACKS.length].id;
    deckPlay(k, id); lsfx.pick3D();
  }
  function djStep(k, dir) {
    const T = bgm.TRACKS, cur = T.findIndex((t) => t.id === bgm.decks()[k].track);
    deckPlay(k, T[(cur + dir + T.length) % T.length].id);
    lsfx.pick3D();
  }
  // punta il dito su un comando: i tasti scattano subito; manopole e fader si agganciano per il trascinamento
  function djDown(e, o) {
    const c = o.userData.djc;
    if (c.kind === 'play' || c.kind === 'platter') { djToggle(c.deck); return; }
    if (c.kind === 'prev') { djStep(c.deck, -1); return; }
    if (c.kind === 'next') { djStep(c.deck, 1); return; }
    const key = c.kind + (c.key || c.deck || '');
    const now = performance.now();
    if (c.kind === 'knob' && djM.last.k === key && now - djM.last.t < 380) { djSet(c, (KNOB_DEF[c.key] - KNOB_RANGE[c.key][0]) / (KNOB_RANGE[c.key][1] - KNOB_RANGE[c.key][0])); djM.last.k = ''; lsfx.pick3D(); return; }
    djM.last.k = key; djM.last.t = now;
    const n0 = norm(c);
    const d = { id: e.pointerId, c, n0, x0: e.clientX, y0: e.clientY, ux: 0, uy: -1, len: 160 };
    if (c.a) {
      // l'asse del comando sullo schermo: quanti pixel corrono tra il valore 0 e il valore 1
      Z.bar.dj.updateWorldMatrix(true, true);
      const pa = Z.bar.dj.userData.mx.localToWorld(c.a.clone()).project(camera), pb = Z.bar.dj.userData.mx.localToWorld(c.b.clone()).project(camera);
      const vx = (pb.x - pa.x) * innerWidth / 2, vy = -(pb.y - pa.y) * innerHeight / 2, L = Math.hypot(vx, vy) || 1;
      d.ux = vx / L; d.uy = vy / L; d.len = Math.max(40, L);
    }
    djM.drag = d;
    lsfx.pick3D();
  }
  window.addEventListener('pointermove', (e) => {
    const d = djM.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    djSet(d.c, d.n0 + (d.c.kind === 'knob' ? -dy / 170 : (dx * d.ux + dy * d.uy) / d.len));
  });
  const djUp = (e) => { if (djM.drag && e.pointerId === djM.drag.id) djM.drag = null; };
  window.addEventListener('pointerup', djUp); window.addEventListener('pointercancel', djUp);

  const ledOn = [new THREE.Color('#5ff0a0'), new THREE.Color('#5ff0a0'), new THREE.Color('#5ff0a0'), new THREE.Color('#5ff0a0'), new THREE.Color('#5ff0a0'), new THREE.Color('#f2cf5b'), new THREE.Color('#f2cf5b'), new THREE.Color('#ff3b47')].map((c) => c.multiplyScalar(2.2));
  const ledOff = new THREE.Color('#1c1d22');
  function updateConsole(dt) {
    const decks = bgm.decks(), D = bgm.desk, live = sfx.isOn();
    const ga = Math.cos(D.cross * Math.PI / 2), gb = Math.sin(D.cross * Math.PI / 2);
    decks.forEach((d, k) => {
      const dd = DJ.decks[k], play = d.playing && live;
      // il piatto prende velocità e rallenta come un vero giradischi; il braccio scende sul disco
      djM.rate[k] += ((play ? 3.49 : 0) - djM.rate[k]) * Math.min(1, dt * (play ? 5 : 1.4));
      dd.plat.rotation.y -= djM.rate[k] * dt;
      djM.arm[k] += ((play ? dd.side * 0.36 : 0) - djM.arm[k]) * Math.min(1, dt * 3);
      dd.arm.rotation.y = djM.arm[k];
      const key = `${d.track}|${play}`;
      if (djM.shown[k] !== key) { djM.shown[k] = key; DJ.paintDeck(k, TRK(d.track), play); dd.playMat.emissive.set(play ? '#1fe07a' : '#000000'); dd.playMat.emissiveIntensity = play ? 0.9 : 0; }
      const raw = play ? bgm.deckLevel(k) : 0, g = k ? gb : ga, vol = Math.min(1, (k ? D.volB : D.volA) / 0.8);
      const l = Math.min(1, raw * g * vol * 1.6);
      djM.lvl[k] += (l - djM.lvl[k]) * (l > djM.lvl[k] ? 0.6 : 0.15);
      const lit = Math.round(djM.lvl[k] * 8);
      for (let n = 0; n < 8; n++) DJ.leds.setColorAt(k * 8 + n, n < lit ? ledOn[n] : ledOff);
    });
    DJ.leds.instanceColor.needsUpdate = true;
    // fader, crossfader e manopole seguono i valori veri
    DJ.faders.forEach((f, k) => { const z = f.userData.z0 + (f.userData.z1 - f.userData.z0) * clamp((k ? D.volB : D.volA), 0, 1); f.position.z += (z - f.position.z) * Math.min(1, dt * 16); });
    DJ.xf.position.x += (DJ.xf.userData.x0 + (DJ.xf.userData.x1 - DJ.xf.userData.x0) * D.cross - DJ.xf.position.x) * Math.min(1, dt * 16);
    DJ.knobs.high.rotation.y = -D.high * 2.3; DJ.knobs.low.rotation.y = -D.low * 2.3; DJ.knobs.filter.rotation.y = -D.filter * 2.3; DJ.knobs.echo.rotation.y = -(D.echo - 0.5) * 4.6;
    const en = (decks[0].playing || decks[1].playing) && live ? bgm.energy() : 0;
    djM.energy += (en - djM.energy) * Math.min(1, dt * 18);
    DJ.cone.position.z = djM.energy * 0.025;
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
  const tmpV = new THREE.Vector3();

  /* ---------------- HUD: i richiami seguono i loro oggetti ---------------- */
  // ogni elemento con data-anchor sta accanto a un punto della scena: lo si proietta a ogni frame e si disegna
  // il filo che lo lega all'oggetto. Su schermi stretti i richiami sono impilati in basso (CSS) e qui non si fa nulla
  const hudWide = matchMedia('(min-width: 900px)');
  const aV = new THREE.Vector3();
  const objAt = (o, x = 0, y = 0, z = 0) => (o ? o.localToWorld(aV.set(x, y, z)) : null);
  const headAt = (person, up = 0.3) => { const h = person.userData.rig.head; h.updateWorldMatrix(true, false); return aV.set(0, 0.1 + up, 0).applyMatrix4(h.matrixWorld); };
  const ballAt = (step) => { const b = pool.balls.find((x) => x.step === step); return b && b.on ? b.mesh.getWorldPosition(aV) : null; };
  const ANCHOR = {
    'mind.code': () => objAt(Z.mind.monitors[0], 0.27, 0.06, 0), 'mind.preview': () => objAt(Z.mind.monitors[1], -0.27, 0.06, 0),
    'mind.person': () => headAt(Z.mind.person, 0.16),
    'make.item0': () => objAt(Z.make.items[0], 0, 0.3, 0), 'make.item1': () => objAt(Z.make.items[1], 0, 0.3, 0),
    'make.item2': () => objAt(Z.make.items[2], 0, 0.3, 0), 'make.item3': () => objAt(Z.make.items[3], 0, 0.3, 0),
    'strategy.red': () => objAt(Z.strategy.buttons[0]), 'strategy.blue': () => objAt(Z.strategy.buttons[1]),
    'strategy.board': () => objAt(Z.strategy.board, -0.3, 0, 0), 'strategy.person': () => headAt(Z.strategy.person, 0.16),
    'method.ball0': () => ballAt(0), 'method.ball1': () => ballAt(1), 'method.ball2': () => ballAt(2), 'method.ball3': () => ballAt(3),
    'work.screen': () => objAt(Z.work.screen, 1.1, -0.2, 0), 'lab.screen': () => objAt(Z.lab.bezel, -0.25, 0, 0.05),
    'lab.pinball': () => objAt(Z.lab.pinball, 0, 1.25, 0), 'bar.barman': () => headAt(barman.root, 0.1),
  };
  const anchored = $$('[data-anchor]').map((el) => ({ el, get: ANCHOR[el.dataset.anchor], side: el.dataset.side || 'r', stop: el.closest('.stop')?.dataset.stop, step: el.classList.contains('js-step'), w: 0, h: 0 }));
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
      const st = a.el.style;
      // una palla imbucata: la sua mossa è sbloccata e va in fila a destra
      const dock = a.step && !p;
      a.el.classList.toggle('is-docked', dock);
      a.el.classList.toggle('is-off', !ok && !dock);
      if (dock) { st.setProperty('--x', px(W - a.w - 28)); st.setProperty('--y', px(130 + docked++ * (a.h + 10))); continue; }
      if (!ok) continue;
      const D = a.side === 't' || a.side === 'b' ? 30 : 58;
      let ex = a.side === 'r' ? ax + D : a.side === 'l' ? ax - D - a.w : ax - a.w / 2;
      let ey = a.side === 't' ? ay - D - a.h : a.side === 'b' ? ay + D : ay - a.h / 2 - 14;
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
  let screensAcc = 0, catTimer = 0, guideOn = false;
  // qualità adattiva: se i frame restano lenti si spengono, uno alla volta, gli effetti più costosi
  const fx = { level: 0, ema: 16, last: performance.now(), since: performance.now() + 2500 };
  const shadowsOn = renderer.shadowMap.enabled;
  if (shadowsOn) renderer.shadowMap.autoUpdate = false;
  let shadowTick = 0;
  const DEGRADE = [
    () => { if (lens.gtao) lens.gtao.enabled = false; },
    () => { if (loft.reflector) loft.reflector.uniforms.uReflStrength.value = 0; },
    () => { lens.bloom.enabled = false; }, // l'antialiasing invece resta sempre acceso
    () => { fx.frozenShadows = true; }, // le ombre restano quelle già calcolate
  ];
  function adapt() {
    const now = performance.now(), ms = now - fx.last;
    fx.last = now;
    if (!document.hidden && ms < 5000) fx.ema += (ms - fx.ema) * 0.2;
    if (now > fx.since && fx.ema > 48 && fx.level < DEGRADE.length) {
      DEGRADE[fx.level++]();
      fx.since = now + 1200; fx.ema = 30;
      document.documentElement.dataset.fx = String(fx.level);
    }
  }
  exp.fx = fx;

  stage.onFrame((t, dt, pointer) => {
    if (!rendering || covered) return;
    // mentre si gioca la camera è ferma: il loft intorno si ridisegna a un quarto della frequenza, il resto va al gioco
    if (state.playing && arcCam.k > 0.999 && (++playSkip % 4)) return;
    adapt();
    // posa della camera: tuffo nello schermo, volo verso un'area, oppure i controlli liberi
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
      blend(F.from, F.pose || poses[F.to], F.st.e, cur, F.pose ? 0.12 : 0.28);
      if (F.to >= 0) nav.s = F.from.s + (F.to - F.from.s) * F.st.e;
      cur.panel += ((F.to >= 0 && F.st.e > 0.7 ? STOPS[F.to].panel : 0) - cur.panel) * Math.min(1, dt * 6);
      if (nav.active !== -1) setActive(-1);
    } else {
      steer(dt);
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
    // al flipper, dal posto del giocatore
    if (pinCam.k > 0.0001) { const e = pinCam.k; cur.pos.lerp(pinCam.pos, e); cur.look.lerp(pinCam.look, e); cur.fov += (pinCam.fov - cur.fov) * e; }
    // nel bagno segreto (se intanto si va altrove, si esce)
    if (bathM.on && (nav.flight || nav.active !== IDX.make)) exitBath();
    if (codeM.on && (nav.flight || nav.active !== IDX.make)) closeCode();
    if (djM.on && (nav.flight || nav.active >= 0)) leaveConsole();
    if (bathCam.k > 0.0001) { const e = bathCam.k; cur.pos.lerp(bathCam.pos, e); cur.look.lerp(bathCam.look, e); cur.fov += (bathCam.fov - cur.fov) * e; }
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
    bathM.t = t; bath.update(t, dt, renderer);
    const atMake = 1 - clamp((camera.position.distanceTo(Z.make.holoAt) - 3) / 4, 0, 1);
    holo.update(t, renderer.getPixelRatio(), loft.moodColor, atMake * 0.6);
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
    if (screensAcc > 0.05) {
      if (mindNear) { code.update(screensAcc, nav.active === IDX.mind ? 90 : 45); preview.update(t, screensAcc); }
      screensAcc = 0;
    }
    ws.update(t, workLoaded ? 1 : 0);
    wsTick++;
    if ((wsTick & 1) === 0 && camera.position.distanceTo(Z.work.anchor) < 11) ident.update(t);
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
      else if (dest >= 0 && !pool.st.moving) guWant = 'seat';
      const waited = aim.on || shotQ !== null;
      gu.update(dt, guWant, gu.atTable() && (waited || pool.st.cooling || (guideOn && pool.ready())), t, waited);
      // la stecca sulla bianca solo con lui al suo posto; il colpo in coda parte quando si è chinato
      pool.holdStick((guideOn || shotQ !== null) && gu.inPlace());
      if (shotQ !== null && gu.inPlace() && gu.st.k > 0.6) { const pw = shotQ; shotQ = null; pool.shoot(pw); }
    }
    // la guida di mira si accende quando lui è al tavolo con la stecca
    const want = atTable() && pool.ready() && (gu.atTable() || aim.on);
    if (want !== guideOn && !aim.on) { guideOn = want; pool.showGuide(want); }
    const nearBar = camera.position.distanceTo(Z.bar.anchor) < 9 || rig.cur.r > 8;
    if (nearBar) { updateConsole(dt); barman.update(dt, camera); }
    // lo storyboard cambia schermata ogni pochi secondi
    if (!board.loaded && camera.position.distanceTo(Z.strategy.anchor) < 9) loadBoard();
    if (board.loaded) {
      board.t += dt;
      if (board.t > 3.2) { board.t = 0; board.i = (board.i + 1) % board.tex.length; const tx = board.tex[board.i]; if (tx.image) { boardMat.map = tx; boardMat.needsUpdate = true; } }
    }
    crt.update(t, labLoaded ? 1 : 0);

    // marcatori a terra e pin: solo nella vista d'insieme
    const ovT = nav.flight || dive.on || rig.st.walk || (nav.active >= 0 && STOPS[nav.active].panel) ? 0 : clamp((rig.cur.r - 7) / 5, 0, 1);
    ovS += (ovT - ovS) * Math.min(1, dt * 6);
    const ovM = ovS;
    pinsWrap.style.opacity = String(ovS);
    pinsWrap.classList.toggle('is-off', ovS < 0.05);
    const hoverId = hovered && (proxyOf.get(hovered) || zoneOf.get(hovered));
    for (const [k, m] of Object.entries(loft.markers)) {
      const target = ovM * (k === hoverId ? 0.9 : 0.28 + 0.12 * Math.sin(t * 2 + k.length));
      m.material.opacity += (target - m.material.opacity) * 0.15;
      m.material.color.copy(k === hoverId ? loft.moodColor : new THREE.Color(COLORS.paper));
    }
    if (ovS > 0.01) {
      camera.updateMatrixWorld();
      for (const p of pins) {
        tmpV.copy(p.anchor).project(camera);
        const [x, y] = sceneToScreen((tmpV.x + 1) / 2, (tmpV.y + 1) / 2);
        // se l'etichetta uscirebbe dal bordo destro, il pin si apre verso sinistra
        if (p.wW !== W) { p.el.classList.remove('is-flip'); p.w = p.el.offsetWidth; p.wW = W; }
        const flip = x * W + p.w > W - 8;
        p.el.classList.toggle('is-flip', flip);
        p.el.style.transform = `translate3d(${(x * W).toFixed(1)}px, ${((1 - y) * H).toFixed(1)}px, 0)${flip ? ' translateX(-100%)' : ''}`;
      }
    }

    // hover sugli oggetti 3D (solo mouse)
    if (lastMove) {
      const e = lastMove; lastMove = null;
      let felt = null;
      if (e.pointerType === 'mouse' && !isUI(e.target) && !nav.flight && !dive.on && !(drag && drag.live) && menu.hidden && hold.i < 0 && !aim.on && !djM.drag) {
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
    if (shadowsOn && !fx.frozenShadows && ++shadowTick >= (fx.level >= 2 ? 10 : 3)) { shadowTick = 0; renderer.shadowMap.needsUpdate = true; }
    if (loft.reflector && fx.level < 2) loft.reflector.update(scene, camera, [loft.floor]);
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
  renderer.compile(scene, camera);
  if (!startI && !reducedMotion) { setActive(-1); nav.s = 0; }
  await enterGate();
  // l'intro: dall'alto la camera scende sul plastico
  if (!startI && !reducedMotion) {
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
  window.__loft = { hit, pick, bath, bathM, codeM, askCode, pressCode, closeCode, bathCam, enterBath, exitBath, go, pcards, meet, greet, openSlip, openTicket, closeTicket, tk, jump, nav, rig, setWalk, goThere, STOPS, state, selectCat, pool, rerack, openPlay, closePlay, pinballPlay, pin, pinCam, arcCam, exitPin, gu, setMood, showWork, showLab, runCode, zones: Z, screenOf, dive, loft, lens, bar: barCtl, barCam, barman, pickDrink, openConsole, exitConsole, djM, djSet, bgm, hold, holdPress, holdRelease, worlds, focusScreen, flyTo };
  readyResolve();
}

start().catch((e) => { console.error(e); noWebGLFallback(); root.classList.add('is-ready'); $('.loader')?.remove(); readyResolve(); });
