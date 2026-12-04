// ANYMA — ÆDEN. Regia: un unico piano sequenza in tempo reale, deciso solo dallo scroll (timeline 0 → 1).
// Segnale → nucleo di cromo liquido → la camera arretra e attraversa lo schermo: la Sphere vista da lontano, a Las Vegas
// → avvicinamento, la scritta ANYMA diventa un occhio → dentro, tra il pubblico, l'occhio si apre (e a richiesta il film ufficiale
// scorre sulla cupola, da guardare tutto attorno) → giardino di particelle con il frutto di cromo → globo del tour → i flyer del tour
// in orbita attorno al globo → le particelle diventano un tasto play (video ufficiali) → onda sonora → ritorno al punto di luce.
import {
  createExperience, CameraRig, studioEnvironment, gradientSky, seg, env, smooth, clamp01, lerp,
  THREE, gsap, isMobile, reducedMotion,
} from './_shared/engine/immersive/index.js';
import { customCursor } from './_shared/engine/core.js';
import { createNucleus, glowTexture } from './js/nucleus.js';
import { createField, createStars, FRUIT, PLAY_R, GLOBE_R } from './js/field.js';
import { createDome } from './js/dome.js';
import { createGlobe, UPCOMING, PAST } from './js/globe.js';
import { createScore } from './js/score.js';
import { createPlayer } from './js/player.js';
import { createGate } from './js/gate.js';
import { createVegas, SPHERE_R } from './js/vegas.js';
import { createCrowd } from './js/crowd.js';
import { particleLetters } from './js/letters.js';
import { createPosters, POSTERS } from './js/posters.js';
import { sphereVideo, filmWindow, posterWindow } from './js/media.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lin = (x) => x;
const fine = window.matchMedia('(pointer: fine)').matches;

/* ---------------- suono: colonna sonora generativa + brani Spotify nel mini player ---------------- */
// fuori dal motore 3D: il player funziona anche senza WebGL
const score = createScore();
window.__score = score;
const player = createPlayer({ score });
$$('[data-deck-open]').forEach((a) => a.addEventListener('click', (e) => { if (!player) return; e.preventDefault(); player.open(); }));
const gate = createGate({ score, gsap, reducedMotion });

/* ---------------- flyer e video ufficiali: finestre (anche senza WebGL) ---------------- */
const lenisRef = () => (window.__exp && window.__exp.lenis) || null;
// regia condivisa con la scena 3D: carta davanti, salto a una carta, colpo sul tasto play
const shared = { front: 0, goPoster: null, kickPlay: null, openPoster: null };
const pbox = posterWindow({ lenis: lenisRef, sfx: (n) => sfx(n) });
const film = filmWindow({ score, lenis: lenisRef, sfx: (n) => sfx(n) });
const posterList = $('[data-posters]');
POSTERS.forEach((p, i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.poster = String(i);
  // tacca dell'indice: il testo resta per i lettori di schermo
  b.innerHTML = '<span class="sr-only"><span class="c"></span> <span class="d"></span></span>';
  b.querySelector('.c').textContent = p.city;
  b.querySelector('.d').textContent = p.date;
  b.setAttribute('aria-label', `${p.city}, ${p.date}`);
  // con la tastiera l'anello porta davanti la carta che ha il fuoco
  b.addEventListener('focus', () => { if (shared.goPoster) shared.goPoster(i); });
  // con WebGL la tacca porta la carta davanti (il flyer si apre da "View poster" o toccando la carta), senza si apre subito
  b.addEventListener('click', () => { if (shared.goPoster) shared.goPoster(i); else pbox.open(i); });
  li.appendChild(b);
  posterList.appendChild(li);
});
const posterTicks = [...posterList.querySelectorAll('button')];
// con WebGL il flyer si apre dentro la scena (shared.openPoster), senza nella finestra a tutto schermo
$('[data-fly-open]').addEventListener('click', () => (shared.openPoster || pbox.open)(shared.front));
$('[data-watch]').addEventListener('click', () => {
  sfx('bloom');
  if (shared.kickPlay) shared.kickPlay();
  setTimeout(() => film.open(0), reducedMotion ? 0 : 420);
});

/* ---------------- lettere dei loghi che si sgretolano in punti (mouse e dito) ---------------- */
for (const sel of ['.logo--hero', '.logo--aeden', '.logo--end']) {
  let lastDust = 0;
  particleLetters($(sel), { reducedMotion, onBurst: () => { const n = performance.now(); if (n - lastDust > 140) { lastDust = n; sfx('dust'); } } });
}

/* ---------------- suoni dell'interfaccia ---------------- */
const sfx = (n, a) => { if (score) score.sfx(n, a); };
// brani e social: ognuno ha la sua nota (passandoci sopra in fila si suona una melodia); i brani fanno anche
// increspare la palla di metallo liquido, quando è in scena
let ballPoke = null;
$$('.tracks [data-song], .deck__rail [data-song]').forEach((b) => { b.dataset.note = String($$('[data-song]', b.closest('ul, ol')).indexOf(b)); b.dataset.poke = ''; });
$$('.social a').forEach((a, i) => { a.dataset.note = String(i); });
const noteOf = (t) => {
  sfx('note', Number(t.dataset.note));
  if (t.hasAttribute('data-poke') && ballPoke) ballPoke(Number(t.dataset.note));
};
// passaggio del mouse su link e pulsanti
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target.closest('a, button');
  if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
  if (t.dataset.note !== undefined) noteOf(t); else sfx('hover');
});
// variante touch: la nota parte al tocco
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  const t = e.target.closest('[data-note]');
  if (t) noteOf(t);
}, { passive: true });
// clic: un suono per ogni tipo di azione (fase di cattura: lo stato è ancora quello di prima del clic)
document.addEventListener('click', (e) => {
  const t = e.target.closest('a, button');
  if (!t || t.closest('[data-gate], [data-pbox], [data-film], [data-cine], [data-pfocus]') || t.matches('[data-watch], [data-dome-play], [data-poster], [data-fly-open]')) return;
  if (t.matches('[data-menu-open]')) { sfx('open'); return; }
  if (t.matches('[data-menu-close]')) { sfx('close'); return; }
  if (t.matches('[data-deck-toggle]')) sfx($('[data-deck]').classList.contains('is-open') ? 'close' : 'open');
  else if (t.matches('[data-deck-close]')) sfx('close');
  else if (t.matches('[data-deck-open]')) sfx('open');
  else if (t.matches('[data-song]')) sfx('select');
  else if (t.matches('[data-goto]')) sfx('jump');
  else if (t.matches('[data-sound]')) sfx($('[data-mix]').hidden ? 'open' : 'close');
  else if (t.matches('[data-mode]')) setTimeout(() => sfx('toggle'), 30);
  else sfx('click');
}, true);
// cambio di scena: un respiro grave (non durante il DEMO PLAY, che le attraversa tutte in fretta)
let lastScene = '', lastSceneT = 0;
new MutationObserver(() => {
  const b = document.body.dataset.beat;
  if (!b || b === lastScene) return;
  const now = performance.now();
  if (lastScene && now - lastSceneT > 1200 && !document.documentElement.classList.contains('is-demo')) sfx('scene');
  lastScene = b; lastSceneT = now;
}).observe(document.body, { attributes: true, attributeFilter: ['data-beat'] });

/* ---------------- telefono: l'inclinazione muove la camera come il mouse su desktop ---------------- */
// iOS chiede il permesso: la richiesta parte al primo tocco. La posizione di riposo si ricentra piano da sola.
const tilt = { x: 0, y: 0, active: false, b0: null, g0: null };
// orientamento completo del telefono (alfa, beta, gamma), per il cinema nella sfera: lì la vista segue il telefono 1:1
const gyro = { a: 0, b: 0, g: 0, t: 0, on: false };
const onOrient = (e) => {
  if (e.alpha != null && e.beta != null && e.gamma != null) { gyro.a = e.alpha; gyro.b = e.beta; gyro.g = e.gamma; gyro.t = performance.now(); gyro.on = true; }
  if (e.gamma == null || e.beta == null) return;
  if (tilt.b0 === null) { tilt.b0 = e.beta; tilt.g0 = e.gamma; }
  tilt.b0 += (e.beta - tilt.b0) * 0.004;
  tilt.g0 += (e.gamma - tilt.g0) * 0.004;
  tilt.x = Math.max(-1, Math.min(1, (e.gamma - tilt.g0) / 24));
  tilt.y = Math.max(-1, Math.min(1, -(e.beta - tilt.b0) / 24));
  tilt.active = true;
};
// abilitazione: al primo tocco e al tasto del film nella cupola. Il listener si aggiunge sempre (gli eventi arrivano
// appena il browser li concede); dove esiste requestPermission (iOS e i Chrome recenti) si chiede dentro il gesto,
// senza dipendere dalla risposta: Chrome risponde "prompt" e poi manda comunque i dati
let gyroListen = false, gyroAsks = 0;
const enableGyro = () => {
  if (fine || !('DeviceOrientationEvent' in window)) return;
  if (!gyroListen) { gyroListen = true; window.addEventListener('deviceorientation', onOrient); }
  const D = window.DeviceOrientationEvent;
  if (typeof D.requestPermission === 'function' && !gyro.on && gyroAsks < 2) {
    gyroAsks++;
    D.requestPermission().catch(() => {});
  }
};
if (!fine && !reducedMotion) window.addEventListener('touchend', enableGyro, { once: true, passive: true });

// intensità degli strati della musica lungo lo show: [battuta, frazione, pad, arpeggio, cassa, charleston, basso, taglio del filtro]
const MIX = [
  ['signal', 0, 0.8, 0.15, 0, 0, 0, 650],
  ['genesys', 0.4, 0.8, 0.55, 0, 0, 0.35, 1300],
  ['sphere', 0.2, 0.75, 0.5, 0.15, 0.25, 0.5, 1700],
  ['sphere', 0.64, 0.65, 0.6, 0.9, 0.5, 0.7, 2600],
  ['aeden', 0.3, 0.9, 0.75, 0.25, 0.3, 0.4, 1800],
  ['tour', 0.3, 0.7, 0.6, 0.95, 0.7, 0.8, 3200],
  ['flyers', 0.4, 0.75, 0.65, 0.7, 0.6, 0.7, 2800],
  ['watch', 0.4, 0.85, 0.3, 0.15, 0.2, 0.45, 1400],
  ['listen', 0.3, 0.6, 0.7, 1, 0.9, 1, 4600],
  ['return', 0.5, 0.85, 0.2, 0, 0, 0, 600],
];

createExperience({
  stage: { fov: 30, near: 0.05, far: 760, clearColor: '#03050a', exposure: 1.05, cameraPosition: [0, 0, 16] },
  damping: 9,
  build: async (ctx) => {
    const { stage, timeline: tl, quality } = ctx;
    const progress = (v) => { ctx.progress(v); gate.set(v); };
    const { scene, camera, renderer } = stage;
    const R = (id, f = 0) => { const [a, b] = tl.range(id); return a + (b - a) * f; };
    const S = (f) => R('sphere', f);

    /* ---------------- cielo, ambiente, luci ---------------- */
    const sky = gradientSky({ top: '#0a1a33', middle: '#03050a', bottom: '#010204', radius: 160, power: 0.85 });
    scene.add(sky.mesh);
    const envMap = studioEnvironment(renderer, {
      top: '#0b1730', horizon: '#05080f', bottom: '#000000', sigma: 0.018,
      panels: [
        { pos: [0, 9, 2], size: [16, 0.7], color: '#ffffff', intensity: 5 },
        { pos: [-9, 1, 3], size: [0.5, 12], color: '#2bb2fc', intensity: 6 },
        { pos: [9, 0, -2], size: [0.8, 10], color: '#c0ccda', intensity: 3 },
        { pos: [2, -8, 5], size: [14, 0.5], color: '#2bb2fc', intensity: 3 },
        { pos: [-4, 4, -9], size: [7, 0.35], color: '#ffffff', intensity: 4 },
        { pos: [5, 3, 9], size: [3, 3], color: '#9fd8ff', intensity: 1.2 },
        { pos: [-6, -2, 8], size: [9, 0.25], color: '#ffffff', intensity: 5 },
        { pos: [7, 6, 4], size: [0.3, 7], color: '#ffffff', intensity: 4 },
        { pos: [0, 0, -12], size: [20, 1.2], color: '#16365e', intensity: 1 },
      ],
    });
    scene.environment = envMap.texture;
    const keyL = new THREE.PointLight('#ffffff', 30, 30, 2);
    const blueL = new THREE.PointLight('#2bb2fc', 40, 30, 2);
    scene.add(keyL, blueL);
    progress(0.2);

    /* ---------------- nucleo, alone, anelli ---------------- */
    const core = createNucleus({ detail: quality.tier === 'high' ? 40 : quality.tier === 'mid' ? 28 : 18, iridescence: !isMobile });
    const cu = core.userData.u;
    scene.add(core);
    const haloTex = glowTexture();
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: '#7fcfff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 }));
    halo.renderOrder = -1;
    scene.add(halo);
    const point = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: '#ffffff', transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 1 }));
    point.renderOrder = 10;
    scene.add(point);
    const rings = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    [[2.05, 0.35, 0.1], [2.55, -0.5, 0.6], [3.2, 1.2, -0.3]].forEach(([r, rx, rz]) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0055, 6, 320), ringMat);
      m.rotation.set(Math.PI / 2 + rx, 0, rz);
      m.userData.spin = 0.06 + r * 0.02;
      rings.add(m);
    });
    scene.add(rings);
    progress(0.35);

    /* ---------------- particelle, stelle, cupola, globo ---------------- */
    const field = createField({ count: Math.round(20000 * quality.particles), cities: [...UPCOMING, ...PAST] });
    const fu = field.userData.u;
    scene.add(field);
    progress(0.6);
    const stars = createStars(isMobile ? 700 : 1600);
    scene.add(stars);
    const dome = createDome(12);
    const du = dome.userData.u;
    scene.add(dome);
    const globe = createGlobe();
    scene.add(globe.group);
    globe.tilt.rotation.x = fu.uGlobeTilt.value;
    progress(0.8);
    // Las Vegas attorno alla Sphere (fuori) e il pubblico sulle gradinate (dentro)
    const vegas = createVegas({ tier: quality.tier });
    vegas.group.visible = false;
    scene.add(vegas.group);
    const crowd = createCrowd({ tier: quality.tier });
    crowd.group.visible = false;
    scene.add(crowd.group);
    // i flyer del tour: l'atlante si scarica quando la scena si avvicina, o comunque qualche secondo dopo l'ingresso
    const posters = createPosters();
    posters.group.visible = false;
    scene.add(posters.group, posters.focusGroup);
    gate.entered.then(() => setTimeout(posters.load, 6000));
    progress(0.88);

    /* ---------------- camera ---------------- */
    const rig = new CameraRig(camera, [
      { p: 0, pos: [0, 0, 16], target: [0, 0, 0], fov: 30 },
      { p: R('signal', 1), pos: [0, 0.25, 9.6], target: [0, 0, 0], fov: 32 },
      { p: R('genesys', 0.5), pos: [4.4, 1.1, 5.6], target: [0, 0, 0], fov: 34, m: { target: [0, -0.7, 0] } },
      { p: R('genesys', 1), pos: [-2.6, -0.5, 4.9], target: [0, 0, 0], fov: 36, m: { target: [0, -0.6, 0] } },
      // la camera arretra dal nucleo e attraversa lo schermo dall'interno: fuori c'è Las Vegas
      { p: S(0.075), pos: [-9, 2.6, 20], target: [0, 0.5, 0], fov: 36 },
      // da lontano, come da un drone a un chilometro: la Sphere sulla valle illuminata, la Strip alle spalle
      { p: S(0.15), pos: [-62, 30, 140], target: [0, -2, -12], fov: 30, m: { pos: [-48, 26, 112], target: [0, 0, -6] } },
      { p: S(0.3), pos: [14, 22, 158], target: [0, -1, -14], fov: 27, m: { pos: [10, 20, 120], target: [0, 0, -8] } },
      { p: S(0.4), pos: [34, 12, 92], target: [0, 1.5, 0], fov: 30, m: { pos: [26, 10, 74], target: [0, 2, 0] } },
      // avvicinamento: la scritta diventa un occhio chiuso, poi si vedono i singoli LED
      { p: S(0.48), pos: [12, 6, 44], target: [0, 2.4, 0], fov: 33 },
      { p: S(0.55), pos: [2.6, 3.8, 21], target: [0, 2.8, 0], fov: 38 },
      { p: S(0.6), pos: [0, 3.05, 12.75], target: [0, 2.9, 0], fov: 44 },
      // dentro: dall'alto si scende tra le gradinate, l'occhio si apre davanti al pubblico
      { p: S(0.63), pos: [0, 2.4, 10.6], target: [0, 2.6, -11], fov: 46 },
      { p: S(0.7), pos: [0, -1.0, 3.7], target: [0, -0.4, -11], fov: 60 },
      { p: S(0.8), pos: [0, -1.0, 3.3], target: [0, 0.9, -11], fov: 64 },
      { p: S(0.88), pos: [0.3, -1.05, 3.2], target: [-5, 1.4, -10], fov: 66 },
      { p: S(0.95), pos: [0, 0.4, 5], target: [0, 1, -8], fov: 50 },
      { p: S(1), pos: [0, 1.6, 13], target: [0, 1.2, 0], fov: 38, m: { target: [0, -0.4, 0] } },
      { p: R('aeden', 0.45), pos: [0, 1.4, 15.2], target: [-2.6, 1.0, 0], fov: 36, m: { pos: [0, 1.4, 15], target: [0, -0.9, 0] } },
      { p: R('aeden', 0.9), pos: [4.6, 3.4, 12.4], target: [-2.2, 1.4, 0], fov: 36, m: { pos: [5, 3.4, 12], target: [0, -0.4, 0] } },
      { p: R('tour', 0.22), pos: [0, 1.2, 18], target: [-4.6, 0.3, 0], fov: 34, m: { pos: [0, 2.2, 18.5], target: [0, -4.4, 0] } },
      { p: R('tour', 0.85), pos: [1.6, 2.4, 17.2], target: [-4.4, 0.2, 0], fov: 34, m: { pos: [1.2, 2.8, 18], target: [0, -4.2, 0] } },
      // i flyer: si sale sopra l'anello che orbita attorno al globo, la carta davanti sotto il centro
      { p: R('flyers', 0.18), pos: [-2.7, 4.4, 24.5], target: [-2.7, 0.2, 0], fov: 34, m: { pos: [0, 3.4, 21.5], target: [0, -1.6, 0] } },
      { p: R('flyers', 0.84), pos: [-2.5, 3.4, 23.5], target: [-2.5, 0.3, 0], fov: 34, m: { pos: [0, 2.8, 21], target: [0, -1.4, 0] } },
      // il tasto play di particelle, frontale
      { p: R('watch', 0.3), pos: [0, 0, 15.5], target: [0, 0, 0], fov: 34, m: { pos: [0, 0, 25], target: [0, 0, 0] } },
      { p: R('watch', 0.8), pos: [0, 0, 14.8], target: [0, 0, 0], fov: 34, m: { pos: [0, 0, 24], target: [0, 0, 0] } },
      { p: R('listen', 0.3), pos: [0, 0, 15], target: [3.8, 0, 0], fov: 34, m: { pos: [0, 0, 15], target: [0, -3.9, 0] } },
      { p: R('listen', 0.95), pos: [-1.2, 0.6, 14.2], target: [3.5, 0, 0], fov: 34, m: { pos: [-1, 0.6, 14.5], target: [0, -3.7, 0] } },
      { p: R('return', 0.5), pos: [0, 0, 13], target: [0, -1.4, 0], fov: 32, m: { target: [0, -2.4, 0] } },
      { p: 1, pos: [0, 0, 16], target: [0, -1.7, 0], fov: 30, m: { target: [0, -2.8, 0] } },
    ], { parallax: [0.3, 0.18], parallaxTarget: 0.15 });
    // parallasse del puntatore smorzata sul tempo reale (non sui frame): stessa risposta a 30 o 120 fps
    const ptr = { sx: 0, sy: 0 };
    let lastNow = performance.now();

    /* ---------------- colore di fondo per scena ---------------- */
    const bgKeys = [
      [0, '#03050a'], [R('genesys', 0.4), '#061430'], [R('sphere', 0.2), '#020308'], [R('aeden', 0.3), '#02120f'],
      [R('tour', 0.3), '#040b1a'], [R('flyers', 0.4), '#030a1a'], [R('watch', 0.4), '#020610'], [R('listen', 0.4), '#05060f'], [1, '#02030a'],
    ].map(([p, c]) => [p, new THREE.Color(c)]);
    const bg = new THREE.Color();
    const blueC = new THREE.Color('#2bb2fc');
    const whiteC = new THREE.Color('#dcecff');
    const crowdRim = new THREE.Color();
    const bgAt = (p) => {
      let i = 0;
      while (i < bgKeys.length - 2 && p > bgKeys[i + 1][0]) i++;
      const [a, ca] = bgKeys[i], [b, cb] = bgKeys[i + 1];
      return bg.copy(ca).lerp(cb, smooth((p - a) / (b - a)));
    };

    /* ---------------- interazione col nucleo ---------------- */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const sph = new THREE.Sphere();
    const hit = new THREE.Vector3();
    let ptrTarget = 0, stir = 0, lastBlob = 0, lastPx = null;
    const cursor = () => $('.cursor');
    // il puntatore sopra la palla: la deforma, e muovendosi la agita; ogni tanto un suono liquido intonato sull'altezza
    const overBall = (x, y, d) => {
      const now = performance.now();
      const speed = lastPx ? Math.hypot(x - lastPx.x, y - lastPx.y) : 0;
      lastPx = { x, y };
      if (!d) { if (ptrTarget) lastPx = null; ptrTarget = 0; return; }
      const entering = !ptrTarget;
      ptrTarget = 1;
      cu.uPtr.value.lerp(d, 0.5).normalize();
      stir = Math.min(1, stir + Math.min(speed, 60) * 0.006);
      if (entering || (speed > 4 && now - lastBlob > 170)) {
        lastBlob = now;
        sfx('blob', { v: entering ? 0.25 : stir, y: (d.y + 1) / 2 });
      }
    };
    // nota di un brano: un'onda parte dalla faccia della palla rivolta a noi, ogni brano da un lato diverso
    const toCamW = new THREE.Vector3(), ripW = new THREE.Vector3(), side = new THREE.Vector3();
    ballPoke = (i) => {
      if (!core.visible || core.scale.x < 0.05) return;
      toCamW.copy(camera.position).sub(core.position).normalize();
      const a = (i / 6) * Math.PI * 2;
      side.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(camera.quaternion);
      ripW.copy(toCamW).addScaledVector(side, 0.75).normalize().multiplyScalar(core.scale.x).add(core.position);
      cu.uRipO.value.copy(core.worldToLocal(ripW)).normalize();
      cu.uRipT.value = 0;
      stir = Math.min(1, stir + 0.3);
    };
    const pick = (x, y) => {
      ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      sph.set(core.position, core.scale.x * 1.12);
      if (core.scale.x < 0.05 || !ray.ray.intersectSphere(sph, hit)) return null;
      return core.worldToLocal(hit.clone()).normalize();
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const d = e.target.closest('.menu, a, button, .deck') ? null : pick(e.clientX, e.clientY);
      overBall(e.clientX, e.clientY, d);
      const c = cursor();
      if (c) c.classList.toggle('is-hover', !!d || !!e.target.closest('a, button'));
    }, { passive: true });
    // variante touch: il dito che scorre sopra la palla la deforma e la fa suonare, senza bloccare lo scroll
    const touchBall = (e) => {
      const t = e.touches[0];
      if (!t || (e.target.closest && e.target.closest('.menu, a, button, .deck'))) return;
      overBall(t.clientX, t.clientY, pick(t.clientX, t.clientY));
    };
    window.addEventListener('touchstart', touchBall, { passive: true });
    window.addEventListener('touchmove', touchBall, { passive: true });
    window.addEventListener('touchend', () => { ptrTarget = 0; lastPx = null; }, { passive: true });

    /* ---------------- punto di luce finale: si apre al passaggio, fiorisce al clic (mouse e dito) ---------------- */
    const ptPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const ptHit = new THREE.Vector3();
    let ptNow = 0, ptHover = false, ptBurst = 0, ptKick = 0, ptPush = 0, ptLastTw = 0, ptLast = null;
    const ptAt = (x, y) => {
      if (ptNow < 0.3) return null;
      ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(ptPlane, ptHit)) return null;
      return ptHit;
    };
    const overPoint = (x, y, target) => {
      const h = target && target.closest && target.closest('.menu, a, button, .deck') ? null : ptAt(x, y);
      const near = h && h.length() < 0.8;
      if (near && !ptHover) sfx('spark');
      ptHover = !!near;
      if (h) fu.uPush.value.set(h.x, h.y, h.z, fu.uPush.value.w);
      if (near) {
        const now = performance.now();
        const sp = ptLast ? Math.hypot(x - ptLast.x, y - ptLast.y) : 0;
        ptPush = Math.min(1, ptPush + sp * 0.01);
        if (sp > 5 && now - ptLastTw > 140) { ptLastTw = now; sfx('twinkle', Math.round((1 - y / innerHeight) * 10)); }
        const c = cursor(); if (c) c.classList.add('is-hover');
      }
      ptLast = near ? { x, y } : null;
    };
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') overPoint(e.clientX, e.clientY, e.target); }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.menu, a, button, .deck')) return;
      const h = ptAt(e.clientX, e.clientY);
      if (!h || h.length() > 0.9) return;
      ptKick = 1;
      sfx('bloom');
    });
    const touchPoint = (e) => { const t = e.touches[0]; if (t) overPoint(t.clientX, t.clientY, e.target); };
    window.addEventListener('touchstart', touchPoint, { passive: true });
    window.addEventListener('touchmove', touchPoint, { passive: true });
    window.addEventListener('touchend', () => { ptHover = false; ptLast = null; }, { passive: true });

    /* ---------------- interazioni della quindicesima richiesta ----------------
       clic (o tocco breve e fermo: uno swipe resta scroll) → un solo effetto, nell'ordine palla, occhio, albero, onda;
       globo: trascinamento col mouse, swipe orizzontale col dito. */
    const tapBlocked = (e) => (e.target.closest && e.target.closest('.menu, a, button, .deck, .city-tip, [data-pbox], [data-film], [data-pfocus], [data-cine], [data-gate]')) || pf.on || cine.on;
    const onTap = (fn) => {
      let d = null;
      window.addEventListener('pointerdown', (e) => {
        if (tapBlocked(e)) { d = null; return; }
        if (e.pointerType === 'mouse') { if (e.button === 0) fn(e.clientX, e.clientY); return; }
        d = { x: e.clientX, y: e.clientY, t: performance.now() };
      });
      window.addEventListener('pointerup', (e) => {
        if (e.pointerType === 'mouse' || !d) return;
        const ok = Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12 && performance.now() - d.t < 500;
        d = null;
        if (ok) fn(e.clientX, e.clientY);
      });
    };
    const toNdc = (x, y) => ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const zHit = new THREE.Vector3();
    const onZ = (x, y) => { toNdc(x, y); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(zPlane, zHit); };

    // 1 · palla: tonfo di metallo liquido. Si schiaccia e rimbalza, si irrigidisce in punte di ferrofluido,
    // un'onda d'urto spinge via le particelle attorno e il bordo si accende di bianco
    let splash = 0, splashT = 9;
    const rimBase = cu.uRimColor.value.clone();
    const tapBall = (x, y) => {
      const d = pick(x, y);
      if (!d || !core.visible) return false;
      cu.uRipO.value.copy(d);
      cu.uRipT.value = 0;
      cu.uSeed.value.set(Math.random() * 60, Math.random() * 60, Math.random() * 60);
      splash = Math.min(1.5, splash + 1);
      splashT = 0;
      stir = Math.min(1, stir + 0.6);
      fu.uShock.value.set(core.position.x, core.position.y, core.position.z, 0);
      sfx('splash');
      return true;
    };

    // 2 · occhio nella cupola: segue il puntatore; al clic batte la palpebra e la pupilla si stringe
    const domeS = new THREE.Sphere(new THREE.Vector3(), 12);
    const EYE_E = new THREE.Vector3(0, 0.3, -1).normalize();
    const EYE_X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), EYE_E).normalize();
    const EYE_Y = new THREE.Vector3().crossVectors(EYE_E, EYE_X);
    const eyeHit = new THREE.Vector3(), eyeQv = new THREE.Vector2();
    const gz = { x: 0, y: 0, fx: 0, fy: 0, last: 0, k: 0, seen: -1e9, blinkT: 9, flinch: 0, finger: null, fingerT: -1e9 };
    // punto della cupola sotto le coordinate NDC, nello spazio dell'occhio (q come nello shader di dome.js)
    const eyeQ = (nx, ny) => {
      ndc.set(nx, ny);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectSphere(domeS, eyeHit)) return null;
      eyeHit.normalize();
      if (eyeHit.dot(EYE_E) < 0.2) return null;
      return eyeQv.set(eyeHit.dot(EYE_X) / 0.62, eyeHit.dot(EYE_Y) / 0.62);
    };
    const eyeLive = () => dome.visible && du.uL.value > 0.05 && du.uL.value < 0.5 && !cine.on && cine.k < 0.05;
    const tapEye = (x, y) => {
      if (!eyeLive()) return false;
      const q = eyeQ((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
      if (!q || Math.abs(q.x) > 1.05 || q.y > 0.6 || q.y < -0.45) return false;
      gz.blinkT = 0;
      gz.flinch = 1;
      sfx('blink');
      return true;
    };
    // col dito: l'occhio guarda dove tocchi (per un secondo e mezzo), poi torna all'inclinazione del telefono
    const fingerEye = (e) => { const t = e.touches[0]; if (t) { gz.finger = { x: (t.clientX / innerWidth) * 2 - 1, y: -(t.clientY / innerHeight) * 2 + 1 }; gz.fingerT = performance.now(); } };
    window.addEventListener('touchstart', fingerEye, { passive: true });
    window.addEventListener('touchmove', fingerEye, { passive: true });
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') gz.seen = performance.now(); }, { passive: true });

    // 3 · albero di ÆDEN: al clic fiorisce (onda di luce dalle radici, petali che si staccano e tornano)
    let treeNow = 0, bloomT = 99;
    const onTree = (x, y) => {
      if (treeNow < 0.6) return false;
      const h = onZ(x, y);
      return !!h && Math.abs(h.x) < 5.4 && h.y > -4.8 && h.y < 5.6;
    };
    const tapTree = (x, y) => {
      if (!onTree(x, y)) return false;
      if (bloomT < 1.2) return true;
      bloomT = 0;
      sfx('blossom');
      return true;
    };

    // 4 · onda sonora (Listen): il puntatore vicino all'anello lo tira come una corda; attraversandolo lo pizzica,
    // il clic lo pizzica forte. La nota dipende dal punto dell'anello.
    const WAVE_R = 3.3;
    let waveNow = 0, pullA = 0, pullT = 0, pullV = 0, waveSide = null, lastPluck = 0, pluckT = 99;
    const noteAt = (a) => Math.round(((a + Math.PI) / (Math.PI * 2)) * 8) % 8;
    const pluckAt = (a, v) => {
      fu.uPluck.value.set(a, 0, Math.min(1, v), 0);
      pluckT = 0;
      sfx('pluck', { i: noteAt(a), v });
    };
    const overWave = (x, y) => {
      if (waveNow < 0.5) { pullT = 0; waveSide = null; return false; }
      const h = onZ(x, y);
      if (!h) { pullT = 0; return false; }
      const r = Math.hypot(h.x, h.y), dr = r - WAVE_R;
      if (Math.abs(dr) > 1.3) { pullT = 0; waveSide = null; return false; }
      pullA = Math.atan2(h.y, h.x);
      pullT = dr * 0.75 * (1 - Math.abs(dr) / 1.3);
      const side = dr > 0;
      const now = performance.now();
      if (waveSide !== null && side !== waveSide && now - lastPluck > 90) { lastPluck = now; pluckAt(pullA, 0.55); }
      waveSide = side;
      return true;
    };
    const tapWave = (x, y) => {
      if (waveNow < 0.5) return false;
      const h = onZ(x, y);
      if (!h || Math.abs(Math.hypot(h.x, h.y) - WAVE_R) > 1.4) return false;
      pluckAt(Math.atan2(h.y, h.x), 1);
      return true;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.target.closest('.menu, a, button, .deck')) return;
      const hot = overWave(e.clientX, e.clientY) || (eyeLive() && (() => {
        const q = eyeQ((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
        return !!q && Math.abs(q.x) < 1 && q.y < 0.55 && q.y > -0.4;
      })()) || onTree(e.clientX, e.clientY) || (gVisNow > 0.5 && onGlobe(e.clientX, e.clientY));
      const c = cursor();
      if (c && hot) c.classList.add('is-hover');
    }, { passive: true });
    const touchWave = (e) => { const t = e.touches[0]; if (t && !(e.target.closest && e.target.closest('.menu, a, button, .deck'))) overWave(t.clientX, t.clientY); };
    window.addEventListener('touchstart', touchWave, { passive: true });
    window.addEventListener('touchmove', touchWave, { passive: true });
    window.addEventListener('touchend', () => { pullT = 0; waveSide = null; }, { passive: true });

    onTap((x, y) => { if (!tapBall(x, y) && !tapEye(x, y) && !tapTree(x, y)) tapWave(x, y); });

    // 5 · globo del tour: si fa girare a mano, con inerzia; lasciato stare finisce il giro e torna sulla data del tour
    const globeS = new THREE.Sphere(new THREE.Vector3(), GLOBE_R * 1.08);
    let spinOff = 0, spinV = 0, spinDrag = null, spinIdle = 0, spinAcc = 0, lastSpinSfx = 0;
    const onGlobe = (x, y) => { toNdc(x, y); ray.setFromCamera(ndc, camera); return ray.ray.intersectsSphere(globeS); };
    const spinBy = (dx) => {
      const now = performance.now();
      const d = dx * (innerWidth < 700 ? 0.012 : 0.007);
      const dtS = Math.max(0.008, (now - spinDrag.t) / 1000);
      spinOff += d;
      spinV = spinV * 0.4 + (d / dtS) * 0.6;
      spinDrag.t = now;
      spinIdle = 0;
      spinAcc += Math.abs(d);
      if (spinAcc > 0.35 && now - lastSpinSfx > 60) { spinAcc = 0; lastSpinSfx = now; sfx('spin', Math.min(1, Math.abs(spinV) / 8)); }
    };
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || gVisNow < 0.5 || tapBlocked(e) || !onGlobe(e.clientX, e.clientY)) return;
      e.preventDefault();
      spinDrag = { x: e.clientX, t: performance.now() };
      spinV = 0;
      document.documentElement.classList.add('is-spin');
    });
    window.addEventListener('pointermove', (e) => {
      if (!spinDrag || e.pointerType !== 'mouse') return;
      spinBy(e.clientX - spinDrag.x);
      spinDrag.x = e.clientX;
    }, { passive: true });
    const spinEnd = () => { if (!spinDrag) return; if (performance.now() - spinDrag.t > 160) spinV = 0; spinDrag = null; document.documentElement.classList.remove('is-spin'); };
    window.addEventListener('pointerup', spinEnd);
    window.addEventListener('pointercancel', spinEnd);
    // variante touch: swipe orizzontale sul globo (quello verticale resta scroll della pagina)
    let tSpin = null;
    window.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      tSpin = t && e.touches.length === 1 && gVisNow > 0.5 && !tapBlocked(e) && onGlobe(t.clientX, t.clientY) ? { x0: t.clientX, y0: t.clientY, lock: null } : null;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      if (!tSpin || !t) return;
      const dx = t.clientX - tSpin.x0, dy = t.clientY - tSpin.y0;
      if (tSpin.lock === null && Math.hypot(dx, dy) > 10) tSpin.lock = Math.abs(dx) > Math.abs(dy) * 1.2;
      if (!tSpin.lock) return;
      if (!spinDrag) { spinDrag = { x: t.clientX, t: performance.now() }; spinV = 0; }
      spinBy(t.clientX - spinDrag.x);
      spinDrag.x = t.clientX;
    }, { passive: true });
    window.addEventListener('touchend', () => { if (tSpin && tSpin.lock) spinEnd(); tSpin = null; }, { passive: true });

    /* ---------------- flyer: passaggio, clic, tocco ---------------- */
    let flyVisNow = 0, flyHot = -1, flyHotK = 0, flyFront = -1, flyTurn = 0, flyDown = null;
    const flyNdc = new THREE.Vector2();
    const flyPick = (x, y) => {
      if (flyVisNow < 0.6) return -1;
      flyNdc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
      return posters.pick(flyNdc, camera);
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const h = pf.on || e.target.closest('.menu, a, button, .deck, [data-pbox], [data-film]') ? -1 : flyPick(e.clientX, e.clientY);
      if (h >= 0 && h !== flyHot) sfx('hover');
      flyHot = h;
      const c = cursor();
      if (c && h >= 0) c.classList.add('is-hover');
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      flyDown = pf.on || e.target.closest('.menu, a, button, .deck') ? null : { x: e.clientX, y: e.clientY, i: flyPick(e.clientX, e.clientY) };
    });
    window.addEventListener('pointerup', (e) => {
      if (!flyDown || flyDown.i < 0) return;
      const moved = Math.hypot(e.clientX - flyDown.x, e.clientY - flyDown.y);
      const i = flyDown.i;
      flyDown = null;
      if (moved < 10 && flyPick(e.clientX, e.clientY) === i) pfOpen(i);
    });
    // con la tastiera: lo scroll porta davanti la carta scelta nella lista
    const flyA = () => R('flyers', 0.16), flyB = () => R('flyers', 0.84);
    const posterP = (i) => flyA() + (flyB() - flyA()) * (i / (POSTERS.length - 1));
    shared.goPoster = (i) => {
      const lenis = lenisRef();
      if (lenis) lenis.scrollTo(tl.yFor(posterP(i)), { duration: 1.1, force: true });
    };

    /* ---------------- flyer aperto dentro la scena ----------------
       Al clic la carta lascia l'anello e vola davanti alla camera, quasi a tutto schermo in verticale; la rotella,
       lo swipe o le frecce passano alla carta dopo (scorre in alto ed entra la successiva da sotto). Esc, la ×
       o un clic fuori dalla carta la riportano al suo posto. */
    const pf = { on: false, k: 0, idx: 0, o: 0, phase: null, dir: 1, t: 0, next: 0, rect: null, lastStep: 0, wheelT: 0, down: null, back: null };
    const pfEl = $('[data-pfocus]');
    const pfTix = $('[data-pf-tix]', pfEl), pfSold = $('[data-pf-s]', pfEl);
    $('[data-pf-hint]', pfEl).textContent = isMobile ? 'Swipe for the next poster' : 'Scroll for the next poster';
    const pfCaption = (i) => {
      const ps = POSTERS[i];
      $('[data-pf-n]', pfEl).textContent = `${String(i + 1).padStart(2, '0')} / ${POSTERS.length}`;
      $('[data-pf-c]', pfEl).textContent = ps.city;
      $('[data-pf-d]', pfEl).textContent = ps.date;
      pfTix.hidden = !ps.href;
      pfSold.hidden = !!ps.href;
      if (ps.href) { pfTix.href = ps.href; pfTix.setAttribute('aria-label', `Tickets, ${ps.city}`); }
      pfEl.setAttribute('aria-label', `Tour poster: ${ps.city}, ${ps.date}`);
    };
    function pfOpen(i) {
      if (pf.on || html.classList.contains('is-cine')) return;
      pf.on = true; pf.idx = i; pf.o = 0; pf.phase = null;
      pf.back = document.activeElement;
      const lenis = lenisRef();
      if (lenis) lenis.stop();
      html.classList.add('is-pfocus');
      pfEl.hidden = false;
      requestAnimationFrame(() => pfEl.classList.add('is-open'));
      pfCaption(i);
      posters.sharp(i);
      sfx('open');
      setTimeout(() => $('[data-pf-close]', pfEl).focus({ preventScroll: true }), 60);
    }
    function pfClose() {
      if (!pf.on) return;
      pf.on = false;
      pf.phase = null; pf.o = 0;
      // lo scroll si porta sulla carta aperta: l'anello la riporta al suo posto, davanti
      const lenis = lenisRef();
      const y = tl.yFor(posterP(pf.idx));
      if (lenis) { lenis.scrollTo(y, { immediate: true, force: true }); lenis.start(); } else window.scrollTo(0, y);
      html.classList.remove('is-pfocus');
      pfEl.classList.remove('is-open');
      setTimeout(() => { if (!pf.on) pfEl.hidden = true; }, 450);
      sfx('close');
      if (pf.back && pf.back.focus) pf.back.focus({ preventScroll: true });
    }
    function pfStep(d) {
      if (!pf.on || pf.phase) return;
      const now = performance.now();
      if (now - pf.lastStep < 420) return;
      pf.lastStep = now;
      pf.dir = d;
      pf.next = (pf.idx + d + POSTERS.length) % POSTERS.length;
      posters.sharp(pf.next);
      sfx('note', pf.next % 8);
      if (reducedMotion) { pf.idx = pf.next; pfCaption(pf.idx); return; }
      pf.phase = 'out'; pf.t = 0;
    }
    shared.openPoster = pfOpen;
    pfEl.querySelectorAll('[data-pf-step]').forEach((b) => b.addEventListener('click', () => pfStep(Number(b.dataset.pfStep))));
    $('[data-pf-close]', pfEl).addEventListener('click', pfClose);
    window.addEventListener('keydown', (e) => {
      if (!pf.on) return;
      if (e.key === 'Escape') { e.preventDefault(); pfClose(); return; }
      if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key) && !(e.key === ' ' && e.target.closest && e.target.closest('button, a'))) { e.preventDefault(); pfStep(1); return; }
      if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); pfStep(-1); return; }
      if (e.key === 'Tab') {
        const f = [...pfEl.querySelectorAll('button, a[href]')].filter((x) => x.offsetParent !== null);
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    // rotella e trackpad: un passo per gesto (un gesto finisce dopo 200 ms di quiete, o dopo 800 ms continui)
    window.addEventListener('wheel', (e) => {
      if (!pf.on) return;
      e.preventDefault();
      const now = performance.now();
      const fresh = now - pf.wheelT > 200;
      pf.wheelT = now;
      const dv = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(dv) < 4) return;
      if (fresh || now - pf.lastStep > 800) pfStep(dv > 0 ? 1 : -1);
    }, { passive: false });
    window.addEventListener('pointerdown', (e) => {
      pf.down = pf.on && !(e.target.closest && e.target.closest('button, a')) ? { x: e.clientX, y: e.clientY } : null;
    });
    window.addEventListener('pointerup', (e) => {
      if (!pf.on || !pf.down) return;
      const dx = e.clientX - pf.down.x, dy = e.clientY - pf.down.y;
      pf.down = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 40) { pfStep((Math.abs(dy) >= Math.abs(dx) ? dy : dx) < 0 ? 1 : -1); return; }
      if (Math.hypot(dx, dy) > 10 || pf.k < 0.9 || !pf.rect) return;
      // un clic fuori dalla carta la chiude
      const inX = Math.abs(e.clientX - innerWidth / 2) <= pf.rect.w / 2;
      const inY = Math.abs(e.clientY - (innerHeight / 2 + pf.rect.y)) <= pf.rect.h / 2;
      if (!(inX && inY)) pfClose();
    });
    const flyN = $('[data-fly-n]'), flyC = $('[data-fly-c]'), flyD = $('[data-fly-d]'), flyS = $('[data-fly-s]'), flyCap = $('.fly');

    /* ---------------- tasto play di particelle ---------------- */
    const playBtn = $('[data-watch]');
    let playHot = 0, playHotK = 0, playKick = 0, playR = -1;
    playBtn.addEventListener('pointerenter', () => { playHot = 1; sfx('spark'); });
    playBtn.addEventListener('pointerleave', () => { playHot = 0; });
    playBtn.addEventListener('focus', () => { playHot = 1; });
    playBtn.addEventListener('blur', () => { playHot = 0; });
    shared.kickPlay = () => { playKick = 1; };

    /* ---------------- cinema nella Sphere: il film ufficiale sulla cupola, sguardo libero a 360° ---------------- */
    const html = document.documentElement;
    const cineEl = $('[data-cine]');
    const cineMsg = $('[data-cine-msg]');
    const cineSnd = $('[data-cine-sound]');
    const domeBtn = $('[data-dome-play]');
    const film360 = sphereVideo();
    const cine = { on: false, k: 0, vid: 0, yaw: 0, pitch: 0.2, vy: 0, vp: 0, fov: 70, drag: null, last: 0, playing: false, gyroRef: null, gq: null };
    let vtex = null;
    const cinePos = new THREE.Vector3(0, -0.85, 3.2);
    const camFrom = new THREE.Vector3(), qFrom = new THREE.Quaternion(), qTo = new THREE.Quaternion();
    const lookM = new THREE.Matrix4(), lookAt = new THREE.Vector3(), upY = new THREE.Vector3(0, 1, 0);
    const lookHint = isMobile ? 'Move your phone or drag to look around' : 'Drag to look around · scroll to zoom';
    // telefono come finestra sulla cupola: quaternione del dispositivo (come DeviceOrientationControls di three.js)
    const gE = new THREE.Euler(), gQ = new THREE.Quaternion(), gQs = new THREE.Quaternion(), gOff = new THREE.Quaternion();
    const qBack = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // la camera guarda fuori dal retro del telefono
    const zAx = new THREE.Vector3(0, 0, 1), gF = new THREE.Vector3();
    const D2R = Math.PI / 180;
    const gyroLive = () => gyro.on && performance.now() - gyro.t < 1000;
    const deviceQuat = (out) => {
      const sa = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      gE.set(gyro.b * D2R, gyro.a * D2R, -gyro.g * D2R, 'YXZ');
      out.setFromEuler(gE).multiply(qBack).multiply(gQs.setFromAxisAngle(zAx, -sa * D2R));
      return out;
    };
    const setCineSound = (on) => {
      const v = film360.video;
      if (v) v.muted = !on;
      cineSnd.setAttribute('aria-pressed', String(on));
      cineSnd.classList.toggle('is-live', on);
      if (score) score.duck(on);
    };
    async function cineOpen() {
      if (cine.on) return;
      enableGyro(); // anche con "riduci movimento": qui lo sguardo lo muove l'utente
      cine.on = true;
      cine.gyroRef = null;
      cine.yaw = 0; cine.pitch = 0.22; cine.vy = 0; cine.vp = 0; cine.fov = isMobile ? 84 : 70; cine.last = performance.now();
      const lenis = lenisRef();
      if (lenis) lenis.stop();
      html.classList.add('is-cine');
      cineEl.hidden = false;
      requestAnimationFrame(() => cineEl.classList.add('is-open'));
      cineMsg.textContent = 'Loading the film from anyma.com…';
      sfx('open');
      try {
        const v = await film360.get();
        if (!vtex) {
          vtex = new THREE.VideoTexture(v);
          vtex.colorSpace = THREE.SRGBColorSpace;
          vtex.generateMipmaps = false;
          du.uVid.value = vtex;
        }
        if (!cine.on) return;
        // suono del film: acceso se l'utente ha scelto musica + effetti
        const withSound = !score || score.state().mode === 'all';
        v.volume = 0.9;
        setCineSound(withSound);
        // il primo fotogramma deve arrivare entro 25 s, altrimenti si dice che il film non è disponibile
        const first = new Promise((res, rej) => {
          if (v.readyState >= 2) return res();
          const to = setTimeout(() => rej(new Error('timeout')), 25000);
          v.addEventListener('loadeddata', () => { clearTimeout(to); res(); }, { once: true });
        });
        try { await v.play(); } catch (e) {
          if (!cine.on) return; // uscito mentre caricava: il video resta fermo
          setCineSound(false);
          await v.play();
        }
        await first;
        if (!cine.on) { v.pause(); return; }
        cine.playing = true;
        cineMsg.textContent = lookHint;
        $('[data-cine-exit]').focus({ preventScroll: true });
      } catch (_) {
        if (!cine.on) return;
        cineMsg.textContent = 'The film could not be loaded. Exit to keep exploring.';
      }
    }
    function cineClose() {
      if (!cine.on) return;
      cine.on = false;
      cine.playing = false;
      const v = film360.video;
      if (v) v.pause();
      if (score) score.duck(false);
      html.classList.remove('is-cine');
      cineEl.classList.remove('is-open');
      setTimeout(() => { if (!cine.on) cineEl.hidden = true; }, 500);
      const lenis = lenisRef();
      if (lenis) lenis.start();
      sfx('close');
      domeBtn.focus({ preventScroll: true });
    }
    domeBtn.addEventListener('click', cineOpen);
    $('[data-cine-exit]').addEventListener('click', cineClose);
    cineSnd.addEventListener('click', () => { setCineSound(cineSnd.getAttribute('aria-pressed') !== 'true'); sfx('toggle'); });
    window.addEventListener('keydown', (e) => {
      if (!cine.on) return;
      if (e.key === 'Escape') { cineClose(); return; }
      const step = 0.12;
      if (e.key === 'ArrowLeft') cine.vy -= step * 4;
      else if (e.key === 'ArrowRight') cine.vy += step * 4;
      else if (e.key === 'ArrowUp') cine.vp += step * 3;
      else if (e.key === 'ArrowDown') cine.vp -= step * 3;
      else return;
      cine.last = performance.now();
      e.preventDefault();
    });
    // trascinare con mouse o dito: lo sguardo segue, con un po' di inerzia al rilascio
    window.addEventListener('pointerdown', (e) => {
      if (!cine.on || e.target.closest('button, a')) return;
      cine.drag = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    window.addEventListener('pointermove', (e) => {
      if (!cine.on || !cine.drag) return;
      const k = (camera.fov / 70) * 0.0042;
      const dx = e.clientX - cine.drag.x, dy = e.clientY - cine.drag.y;
      const now = performance.now();
      const dts = Math.max(0.008, (now - cine.drag.t) / 1000);
      cine.yaw -= dx * k;
      cine.pitch = THREE.MathUtils.clamp(cine.pitch + dy * k, -0.35, 1.45);
      cine.vy = (-dx * k) / dts; cine.vp = (dy * k) / dts;
      cine.drag = { x: e.clientX, y: e.clientY, t: now };
      cine.last = now;
    }, { passive: true });
    const endDrag = () => { cine.drag = null; };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('wheel', (e) => {
      if (!cine.on) return;
      e.preventDefault();
      cine.fov = THREE.MathUtils.clamp(cine.fov + e.deltaY * 0.03, 38, 96);
      cine.last = performance.now();
    }, { passive: false });
    window.addEventListener('touchmove', (e) => { if ((cine.on && !e.target.closest('.cine__bar')) || pf.on) e.preventDefault(); }, { passive: false });

    /* ---------------- tour: righe ↔ marcatori ---------------- */
    const rows = $$('[data-dates] li');
    let hover = -1, lastHot = -2, rotOff = 0;
    // freccia dalla riga scelta alla città: tracciato, punta, anello che pulsa sulla città
    const link = $('[data-tour-link]');
    const [linkP, linkH, linkR, linkO] = ['.tour-link__p', '.tour-link__h', '.tour-link__r', '.tour-link__o'].map((q) => $(q, link));
    let linkDraw = 0, linkOp = -1, linkFor = -2;
    const drawLink = (i, vis, dt) => {
      const q = i >= 0 && vis > 0.01 ? screenOf(i) : null;
      const r = q ? rows[i].getBoundingClientRect() : null;
      const on = q && r && r.bottom > 0 && r.top < innerHeight;
      if (i !== linkFor) { linkFor = i; linkDraw = 0; }
      const op = on ? Math.round(vis * 100) / 100 : 0;
      if (op !== linkOp) { linkOp = op; link.style.opacity = op; }
      if (!on) { linkDraw = 0; return; }
      linkDraw = Math.min(1, linkDraw + dt * (reducedMotion ? 99 : 1.8));
      const e = 1 - Math.pow(1 - linkDraw, 3);
      // parte dal bordo destro della riga (su telefono, dal margine accanto alla riga)
      const sx = Math.min(r.right + 14, innerWidth - 7), sy = r.top + r.height / 2;
      const dx = q.x - sx, dy = q.y - sy;
      const wide = dx > 90;
      // verso destra esce orizzontale; con la città sopra o sotto sale lungo il margine
      const c1x = wide ? sx + dx * 0.45 : sx, c1y = wide ? sy : sy + dy * 0.55;
      const c2x = q.x - dx * 0.22 + (wide ? 0 : 46), c2y = q.y + (dy < 0 ? 70 : -70) * (wide ? 0.6 : 1);
      // la linea si ferma prima del marcatore, lasciando spazio alla punta
      let ux = q.x - c2x, uy = q.y - c2y;
      const ul = Math.hypot(ux, uy) || 1;
      ux /= ul; uy /= ul;
      const ex = q.x - ux * 11, ey = q.y - uy * 11;
      const n = (v) => v.toFixed(1);
      linkP.setAttribute('d', `M${n(sx)} ${n(sy)}C${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(ex)} ${n(ey)}`);
      linkP.style.strokeDashoffset = (1 - e).toFixed(3);
      const hk = Math.max(0, (linkDraw - 0.75) / 0.25);
      const px = -uy, py = ux, L = 8, W = L * 0.62;
      linkH.setAttribute('d', `M${n(ex - ux * L + px * W)} ${n(ey - uy * L + py * W)}L${n(ex)} ${n(ey)}L${n(ex - ux * L - px * W)} ${n(ey - uy * L - py * W)}`);
      for (const c of [linkR, linkO]) { c.setAttribute('cx', n(q.x)); c.setAttribute('cy', n(q.y)); }
      for (const el of [linkH, linkR, linkO]) el.style.opacity = hk;
    };
    rows.forEach((li, i) => {
      li.addEventListener('pointerenter', () => { hover = i; });
      li.addEventListener('pointerleave', () => { hover = -1; });
      li.addEventListener('focusin', () => { hover = i; });
      li.addEventListener('focusout', () => { hover = -1; });
    });

    /* ---------------- globo: città cliccabili (passaggio del mouse e tocco) ---------------- */
    const tip = $('[data-city-tip]');
    let sbRef = () => ({});
    let gVisNow = 0, pinned = -1, mHover = -1, lastTip = -2, tipW = 0;
    const wp = new THREE.Vector3(), toCam = new THREE.Vector3(), gc = new THREE.Vector3();
    const screenOf = (i) => {
      globe.up[i].getWorldPosition(wp);
      globe.group.getWorldPosition(gc);
      toCam.copy(camera.position).sub(gc);
      if (wp.clone().sub(gc).dot(toCam) < 0) return null; // dietro al globo
      wp.project(camera);
      return { x: (wp.x + 1) / 2 * innerWidth, y: (1 - wp.y) / 2 * innerHeight };
    };
    const pickCity = (x, y, r) => {
      if (gVisNow < 0.5) return -1;
      let best = -1, bd = r * r;
      for (let i = 0; i < globe.up.length; i++) {
        const q = screenOf(i);
        if (!q) continue;
        const d = (q.x - x) ** 2 + (q.y - y) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.target.closest('.menu, a, button, .city-tip')) { if (e.pointerType === 'mouse') mHover = -1; return; }
      const mh = pickCity(e.clientX, e.clientY, 26);
      if (mh >= 0 && mh !== mHover) sfx('hover');
      mHover = mh;
      const c = cursor();
      if (c && mHover >= 0) c.classList.add('is-hover');
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.menu, a, button, .city-tip, .deck')) return;
      const i = pickCity(e.clientX, e.clientY, e.pointerType === 'mouse' ? 26 : 40);
      pinned = i >= 0 && i !== pinned ? i : -1;
      if (pinned >= 0) sfx('city');
    });
    const fillTip = (i) => {
      const li = rows[i];
      tip.querySelector('.d').textContent = li.querySelector('.d').textContent;
      tip.querySelector('.c').textContent = li.querySelector('.c').textContent;
      tip.querySelector('a').href = li.querySelector('a').href;
      tip.querySelector('a').setAttribute('aria-label', `Tickets, ${li.querySelector('.c').textContent}`);
    };

    // aggancio per le verifiche automatiche (posizione a schermo delle città, bande audio)
    window.__anyma = {
      cityScreen: (i) => screenOf(i), bands: () => ({ ...sbRef() }),
      // stato delle interazioni (quindicesima richiesta): palla, occhio, albero, onda, globo
      fx: () => ({ splash, splashT, gaze: [gz.x, gz.y, gz.k], blinkT: gz.blinkT, tree: treeNow, bloomT, wave: waveNow, pluckT, pull: pullV, spinOff, eye: eyeLive() }),
    };

    /* ---------------- intro ---------------- */
    const intro = { v: reducedMotion ? 1 : 0 };
    if (!reducedMotion) gate.entered.then(() => gsap.to(intro, { v: 1, duration: 3.2, delay: 0.15, ease: 'expo.out' }));

    const bandsNow = { low: 0, mid: 0, high: 0 };
    const sb = { low: 0, mid: 0, high: 0 };
    const bAvg = { low: 0, mid: 0, high: 0 };
    sbRef = () => sb;
    const mixKeys = MIX.map(([id, f, ...v]) => [R(id, f), v]);
    const mixNow = [0, 0, 0, 0, 0, 0];
    let mixP = -1, mixLive = false;
    const mixAt = (p) => {
      let i = 0;
      while (i < mixKeys.length - 2 && p > mixKeys[i + 1][0]) i++;
      const [a, va] = mixKeys[i], [b, vb] = mixKeys[i + 1];
      const k = smooth(clamp01((p - a) / (b - a)));
      for (let j = 0; j < 6; j++) mixNow[j] = lerp(va[j], vb[j], k);
      return mixNow;
    };

    const flash = $('.flash');
    let lastFlash = -1, lastSide = null, lastWarp = 0;
    progress(0.95);

    return {
      update(p, t, dt, pointer) {
        const I = intro.v;
        const now = performance.now();
        const kp = 1 - Math.exp(-Math.min(0.5, (now - lastNow) / 1000) * 5);
        lastNow = now;
        const src = tilt.active ? tilt : pointer;
        ptr.sx += (src.x - ptr.sx) * kp;
        ptr.sy += (src.y - ptr.sy) * kp;
        rig.update(p, dt, ptr);

        /* cinema nella Sphere: la camera lascia il percorso e guarda dove vuole l'utente */
        cine.k += ((cine.on ? 1 : 0) - cine.k) * Math.min(1, dt * (cine.on ? 1.8 : 2.6));
        if (cine.k < 0.0005) cine.k = 0;
        cine.vid += ((cine.on && cine.playing ? 1 : 0) - cine.vid) * Math.min(1, dt * 1.4);
        if (cine.k > 0) {
          const useGyro = cine.on && isMobile && gyroLive();
          if (cine.on && !cine.drag) {
            cine.yaw += cine.vy * dt; cine.pitch = THREE.MathUtils.clamp(cine.pitch + cine.vp * dt, -0.35, 1.45);
            cine.vy *= Math.exp(-dt * 3); cine.vp *= Math.exp(-dt * 3);
            // fermo da qualche secondo: lo sguardo gira piano da solo, per mostrare tutta la cupola (non col giroscopio)
            if (now - cine.last > 3500 && !useGyro) cine.yaw += dt * 0.07;
          }
          const e = smooth(cine.k);
          camFrom.copy(camera.position);
          qFrom.copy(camera.quaternion);
          if (useGyro) {
            // orientamento assoluto del telefono: giri su te stesso e la cupola gira con te, alzi il telefono e guardi lo zenit.
            // All'ingresso la direzione in cui punta il telefono diventa "verso il palco"; il dito aggiunge solo una rotazione orizzontale.
            deviceQuat(gQ);
            gF.set(0, 0, -1).applyQuaternion(gQ);
            const head = Math.atan2(gF.x, -gF.z);
            if (cine.gyroRef === null) cine.gyroRef = head;
            gOff.setFromAxisAngle(upY, cine.gyroRef - cine.yaw);
            qTo.copy(gOff).multiply(gQ);
            if (!cine.gq) cine.gq = qTo.clone();
            // un filo di filtro contro il tremolio dei sensori, senza ritardo percepibile
            cine.gq.slerp(qTo, 1 - Math.exp(-dt * 22));
            qTo.copy(cine.gq);
          } else {
            cine.gq = null;
            const yaw = cine.yaw + (tilt.active && isMobile ? tilt.x * 0.9 : 0);
            const pitch = THREE.MathUtils.clamp(cine.pitch + (tilt.active && isMobile ? tilt.y * 0.5 : 0), -0.4, 1.45);
            lookAt.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).add(cinePos);
            lookM.lookAt(cinePos, lookAt, upY);
            qTo.setFromRotationMatrix(lookM);
          }
          camera.position.lerpVectors(camFrom, cinePos, e);
          camera.quaternion.slerpQuaternions(qFrom, qTo, e);
          camera.fov = lerp(camera.fov, cine.fov, e);
          camera.updateProjectionMatrix();
        }

        /* fondo */
        const c = bgAt(p);
        sky.uniforms.uMid.value.copy(c);
        sky.uniforms.uTop.value.copy(c).lerp(blueC, 0.09);
        renderer.setClearColor(c, 1);
        sky.mesh.position.copy(camera.position);
        scene.environmentRotation.y = p * Math.PI * 2.2 + t * 0.03;
        keyL.position.set(Math.cos(t * 0.3) * 4, 3, Math.sin(t * 0.3) * 4 + 2);
        blueL.position.set(Math.cos(t * 0.3 + Math.PI) * 4, -2, Math.sin(t * 0.3 + Math.PI) * 4);

        /* nucleo: scala, posizione, forma */
        const sSignal = lerp(0.42, 1, seg(p, 0, R('signal', 1)));
        const inside = seg(p, S(0.01), S(0.06), lin);
        const grow = seg(p, R('aeden', 0.3), R('aeden', 0.62), (x) => 1 - Math.pow(1 - clamp01(x), 3));
        const toGlobe = seg(p, R('tour', 0), R('tour', 0.22));
        const toListen = seg(p, R('listen', 0), R('listen', 0.3));
        const fade = seg(p, R('return', 0.1), R('return', 0.5));
        let scale;
        if (p < R('sphere', 0.5)) scale = sSignal * (1 - inside);
        // nel tour il frutto si riduce a un piccolo nucleo al centro del globo, per lasciar leggere i continenti
        else scale = lerp(0, 0.62, grow) - 0.3 * toGlobe + 0.9 * toListen;
        scale *= Math.max(0.001, I) * (1 - fade) * (1 - env(p, R('flyers', 0.88), R('watch', 0.2), R('watch', 0.86), R('listen', 0.12)));
        core.scale.setScalar(Math.max(0.0001, scale));
        // tonfo al clic: la palla si schiaccia e rimbalza (gelatina), le punte escono di colpo e rientrano piano
        splashT += dt;
        splash *= Math.exp(-dt * 1.9);
        if (splash > 0.002) {
          const jig = Math.min(1, splash) * Math.sin(splashT * 19) * Math.exp(-splashT * 3.2) * 0.2;
          core.scale.x *= 1 + jig; core.scale.y *= 1 - jig; core.scale.z *= 1 + jig * 0.6;
        }
        cu.uSplash.value = splash * (1 - Math.exp(-splashT * 30));
        fu.uShock.value.w = Math.min(99, fu.uShock.value.w + dt);
        core.visible = scale > 0.002;
        core.position.copy(FRUIT).multiplyScalar(p > R('sphere', 0.5) ? 1 - toGlobe : 0);
        core.rotation.y = t * 0.06;
        // battito: con la musica del sito accesa segue il suo orologio audio, altrimenti 120 BPM sul tempo della scena
        const ph = score ? score.phase() : null;
        const kick = Math.exp(-(ph ?? ((t * 2) % 1)) * 5);
        const m = mixAt(p);
        if (score && score.started && (!mixLive || Math.abs(mixP - p) > 0.004)) {
          mixLive = true;
          mixP = p;
          score.setMix({ pad: m[0], arp: m[1], kick: m[2], hat: m[3], bass: m[4], cutoff: m[5] });
        }
        const beat = ph === null ? 0 : m[2] * kick;
        // bassi → nucleo e alone, medi → anelli e cupola, alti → particelle (attacco veloce, rilascio lento)
        if (score) score.bands(bandsNow);
        // conta lo scarto dalla media recente (i colpi), non il livello assoluto: così la scena pulsa invece di restare accesa
        for (const k of ['low', 'mid', 'high']) {
          const v = bandsNow[k];
          bAvg[k] += (v - bAvg[k]) * Math.min(1, dt * 1.5);
          const hitV = v > 0 ? clamp01((v - bAvg[k]) * 7 + 0.1) : 0;
          sb[k] += (hitV - sb[k]) * Math.min(1, dt * (hitV > sb[k] ? 28 : 7));
        }
        const listenOn = env(p, R('watch', 0.9), R('listen', 0.25), R('return', 0.05), R('return', 0.5));
        cu.uTime.value = t;
        cu.uApple.value = grow * (1 - toGlobe);
        cu.uAmp.value = 0.055 + 0.05 * env(p, R('signal', 0.6), R('genesys', 0.3), R('sphere', 0), R('sphere', 0.2)) + (1 - I) * 0.25;
        cu.uPulse.value = Math.max(listenOn * kick, sb.low * 0.9);
        cu.uPtrAmt.value += (ptrTarget - cu.uPtrAmt.value) * Math.min(1, dt * 6);
        stir *= Math.exp(-dt * 1.3);
        cu.uStir.value += (stir - cu.uStir.value) * Math.min(1, dt * 5);
        cu.uRipT.value += dt;
        cu.uRim.value = 0.35 + 0.5 * Math.max(listenOn * kick, beat * 0.6) + splash * 2.4;
        cu.uRimColor.value.copy(rimBase).lerp(whiteC, Math.min(1, splash * 0.9));

        halo.position.copy(core.position);
        halo.scale.setScalar(Math.max(0.001, scale) * (6.5 + listenOn * kick * 1.5 + beat * 0.5 + sb.low * 2.2 + splash * 2.5));
        halo.material.opacity = 0.42 * (1 - inside * (1 - grow));

        /* punto di luce: all'inizio (prima dell'intro) e alla fine */
        const pt = Math.max(1 - I, seg(p, R('return', 0.3), R('return', 0.7)) * 0.75);
        ptNow = pt * seg(p, R('return', 0.2), R('return', 0.5));
        if (ptNow < 0.3) { ptHover = false; ptKick = 0; }
        // apertura: un respiro al passaggio, un'esplosione al clic che si richiude da sola
        ptKick *= Math.exp(-dt * 1.6);
        ptPush *= Math.exp(-dt * 1.8);
        const burstT = (ptHover ? 0.35 + 0.12 * Math.sin(t * 3.1) : 0) + ptKick * 1.6;
        ptBurst += (burstT - ptBurst) * Math.min(1, dt * (burstT > ptBurst ? 7 : 2.4));
        fu.uBurst.value = ptBurst * Math.min(1, ptNow * 1.5);
        fu.uPush.value.w = (ptHover ? 0.45 : 0) + ptPush * 0.6;
        point.position.copy(core.position);
        point.scale.setScalar((0.6 + pt * 1.6 + Math.sin(t * 2.2) * 0.08) * (1 + ptBurst * 0.7));
        point.material.opacity = Math.min(1, pt * (1 + ptBurst * 0.4));
        point.visible = pt > 0.002;

        /* anelli */
        const ringVis = Math.max(
          env(p, -1, 0, R('genesys', 0.7), S(0.05)),
          env(p, R('listen', 0.05), R('listen', 0.4), R('return', 0.4), R('return', 0.85)),
        ) * I;
        rings.visible = ringVis > 0.002;
        rings.position.copy(core.position);
        rings.scale.setScalar(Math.max(0.001, scale) * (1 + 0.6 * listenOn + sb.mid * 0.12));
        ringMat.opacity = Math.min(1, (0.42 + sb.mid * 0.9) * ringVis);
        rings.children.forEach((m, i) => { m.rotation.z += dt * m.userData.spin * (i % 2 ? -1 : 1); });

        /* particelle */
        const stage1 = seg(p, S(0.62), S(0.72), lin)
          + seg(p, R('sphere', 0.88), R('aeden', 0.38), lin)
          + seg(p, R('aeden', 0.78), R('tour', 0.2), lin)
          + seg(p, R('flyers', 0.9), R('watch', 0.28), lin)
          + seg(p, R('watch', 0.86), R('listen', 0.22), lin)
          + seg(p, R('return', 0.05), R('return', 0.6), lin);
        fu.uStage.value = stage1;
        // albero di ÆDEN a fuoco (per il clic) e fioritura in corso
        treeNow = clamp01(1 - Math.abs(stage1 - 2) * 1.6) * (p > R('sphere', 0.9) && p < R('tour', 0.2) ? 1 : 0);
        bloomT = Math.min(99, bloomT + dt);
        fu.uBloom.value = bloomT;
        // onda sonora: corda tirata dal puntatore e pizzico che corre lungo l'anello
        waveNow = listenOn * clamp01(stage1 - 4.4) * (1 - clamp01(stage1 - 5.3));
        if (waveNow < 0.5) pullT = 0;
        pullV += (pullT - pullV) * Math.min(1, dt * 9);
        fu.uPull.value.set(pullA, pullV, 0, 0);
        pluckT = Math.min(99, pluckT + dt);
        fu.uPluck.value.y = pluckT;
        playHotK += (playHot - playHotK) * Math.min(1, dt * 5);
        playKick *= Math.exp(-dt * 2.2);
        fu.uPlayHot.value = playHotK;
        fu.uPlayKick.value = playKick;
        fu.uTime.value = t;
        fu.uIntro.value = I;
        fu.uPix.value = renderer.getPixelRatio() * (innerHeight / 900) * (isMobile ? 1.5 : 1.3);
        fu.uWave.value = listenOn * (0.55 + 0.7 * kick);
        const hush = 1 - 0.75 * env(p, S(0.6), S(0.64), S(0.88), S(0.95));
        fu.uNear.value = 1 + 2.5 * (1 - hush) / 0.75;
        fu.uBright.value = (1 - 0.55 * fade) * (1 + beat * 0.15 + sb.high * 1.1) * hush * (1 - 0.85 * cine.k);
        fu.uSize.value = 62 * (1 + sb.high * 0.35 + sb.low * 0.12);

        /* cupola LED */
        const domeOn = Math.max(env(p, S(0.6), S(0.62), S(0.86), S(0.96)), cine.k);
        du.uOn.value = domeOn;
        du.uVidK.value = smooth(cine.vid);
        du.uGain.value = sb.mid * 1.4 + sb.low * 0.6;
        du.uL.value = seg(p, S(0.62), S(0.97), lin);
        du.uTime.value = t;
        dome.visible = domeOn > 0.002 && camera.position.length() < 11.9;
        // occhio: lo sguardo va verso il puntatore (il mouse, il dito appena posato o l'inclinazione del telefono),
        // a scatti brevi come le saccadi vere; senza nessuno da guardare torna a vagare da solo
        if (dome.visible && du.uL.value < 0.6) {
          const fingerOn = now - gz.fingerT < 1500;
          const gsrc = fingerOn ? gz.finger : fine && now - gz.seen < 6000 ? pointer : tilt.active ? { x: tilt.x * 0.8, y: tilt.y * 0.8 } : null;
          const q = gsrc ? eyeQ(gsrc.x, gsrc.y) : null;
          if (q) {
            const tx = THREE.MathUtils.clamp(q.x * 0.34, -0.5, 0.5);
            const ty = THREE.MathUtils.clamp(q.y * 0.3, -0.12, 0.14);
            if (Math.hypot(tx - gz.fx, ty - gz.fy) > 0.03 || now - gz.last > 350) { gz.fx = tx; gz.fy = ty; gz.last = now; }
          }
          gz.k += ((q ? 1 : 0) - gz.k) * Math.min(1, dt * (q ? 4 : 0.8));
          gz.x += (gz.fx - gz.x) * Math.min(1, dt * 20);
          gz.y += (gz.fy - gz.y) * Math.min(1, dt * 20);
          du.uGaze.value.set(gz.x, gz.y);
          du.uGazeK.value = gz.k;
        }
        gz.blinkT += dt;
        gz.flinch *= Math.exp(-dt * 0.9);
        du.uBlink.value = gz.blinkT < 0.3 ? Math.pow(Math.sin(Math.PI * gz.blinkT / 0.3), 0.6) : 0;
        du.uFlinch.value = gz.flinch * smooth(clamp01((gz.blinkT - 0.12) / 0.3));
        const camR = camera.position.length();

        /* Las Vegas: solo con la camera fuori dalla sfera, nel tratto della Sphere */
        const inSphereBeat = p > S(0) && p < S(0.66);
        const outside = inSphereBeat && camR > SPHERE_R + 0.05;
        vegas.group.visible = outside;
        if (outside) {
          const local = (p - S(0)) / (S(1) - S(0));
          vegas.update({
            t, cam: camera.position, pix: renderer.getPixelRatio(),
            scroll: t * 0.045 + local * 3.2,
            eye: smooth(seg(p, S(0.4), S(0.5), lin)),
            open: 0.16 + 0.4 * seg(p, S(0.44), S(0.615)),
            pulse: sb.low,
          });
          // cielo di Las Vegas: blu notte in alto, il bagliore caldo della città sull'orizzonte
          sky.uniforms.uTop.value.set('#03050c');
          sky.uniforms.uMid.value.set('#2a1c26');
          renderer.setClearColor(sky.uniforms.uMid.value, 1);
        }

        /* il pubblico sulle gradinate */
        const crowdOn = p > S(0.58) && p < S(0.985) && camR < SPHERE_R - 0.1;
        crowd.group.visible = crowdOn;
        if (crowdOn) {
          const lit = Math.max(domeOn * (1 - smooth((du.uL.value - 0.82) / 0.15)), cine.vid * 0.9) * (1 + sb.mid * 0.8);
          crowdRim.copy(blueC).lerp(whiteC, 0.35 * (1 - smooth((du.uL.value - 0.55) / 0.2)));
          crowd.update({ t, viewH: renderer.domElement.height, rim: crowdRim, screen: whiteC, on: lit });
        }

        const covered = dome.visible && domeOn > 0.98;
        sky.mesh.visible = !covered;
        stars.visible = !covered && !outside;
        stars.userData.u.uTime.value = t;
        stars.userData.u.uPix.value = renderer.getPixelRatio();
        stars.rotation.y = p * 0.4;

        /* attraversamento della superficie: lampo legato alla distanza dalla pelle del nucleo */
        let fl = 0;
        if (inSphereBeat) {
          fl = Math.pow(clamp01(1 - Math.abs(camR - SPHERE_R) / 1.5), 2) * 0.96;
          // un soffio con colpo ogni volta che si passa attraverso lo schermo (uscita e ingresso)
          const side = camR > SPHERE_R;
          if (side !== lastSide && lastSide !== null && now - lastWarp > 700) { sfx('warp'); lastWarp = now; }
          lastSide = side;
        } else lastSide = null;
        const qf = Math.round(fl * 200) / 200;
        if (qf !== lastFlash) { lastFlash = qf; flash.style.opacity = qf; }

        /* globo del tour */
        const gVis = env(p, R('aeden', 0.85), R('tour', 0.2), R('tour', 0.86), R('flyers', 0.12));
        globe.group.visible = gVis > 0.002;
        const f = seg(p, R('tour', 0.22), R('tour', 0.82), lin) * (UPCOMING.length - 1);
        const i0 = Math.min(UPCOMING.length - 1, Math.floor(f));
        const i1 = Math.min(UPCOMING.length - 1, i0 + 1);
        let a0 = globe.facing[i0], a1 = globe.facing[i1];
        if (a1 - a0 > Math.PI) a1 -= Math.PI * 2; else if (a0 - a1 > Math.PI) a1 += Math.PI * 2;
        const rotBase = -lerp(a0, a1, smooth(f - i0));
        // passando su una riga il globo gira verso quella città
        let want = 0;
        if (hover >= 0 && gVis > 0.3) { want = -globe.facing[hover] - rotBase; want = Math.atan2(Math.sin(want), Math.cos(want)); }
        rotOff += (want - rotOff) * Math.min(1, dt * 3.2);
        // giro a mano: inerzia, poi dopo un paio di secondi fermo finisce il giro e torna sulla data del tour
        if (!spinDrag) {
          spinOff += spinV * dt;
          spinV *= Math.exp(-dt * 1.4);
          spinIdle += dt;
          if (spinIdle > 2.2 && Math.abs(spinV) < 0.25) {
            const home = Math.round(spinOff / (Math.PI * 2)) * Math.PI * 2;
            spinOff += (home - spinOff) * Math.min(1, dt * 1.6);
          }
          if (gVisNow < 0.05) { spinOff = 0; spinV = 0; }
        }
        const rotY = rotBase + rotOff + spinOff + seg(p, R('flyers', 0), R('watch', 0.3), lin) * Math.PI * 1.6;
        globe.spin.rotation.y = rotY;
        fu.uGlobeRot.value = rotY;
        gVisNow = gVis;
        if (gVis < 0.3) pinned = -1;
        const cityPick = mHover >= 0 ? mHover : pinned;
        const sel = hover >= 0 ? hover : cityPick;
        globe.setHot(sel);
        if (gVis > 0.002) globe.update(f, gVis, t);
        const hot = sel >= 0 ? sel : (gVis > 0.5 ? Math.round(f) : -1);
        // etichetta della città scelta sul globo, agganciata al marcatore
        const q = cityPick >= 0 && gVis > 0.5 ? screenOf(cityPick) : null;
        if (q) {
          if (cityPick !== lastTip) { fillTip(cityPick); lastTip = cityPick; tip.hidden = false; tipW = tip.offsetWidth; }
          // se a destra non c'è spazio l'etichetta passa a sinistra del marcatore
          const left = q.x + 18 + tipW > innerWidth - 12;
          tip.classList.toggle('is-left', left);
          const x = left ? q.x - 18 - tipW : q.x + 18;
          const y = Math.max(70, Math.min(innerHeight - 90, q.y));
          tip.style.transform = `translate3d(${Math.round(Math.max(8, x))}px, ${Math.round(y)}px, 0)`;
        } else if (lastTip !== -2) { tip.hidden = true; lastTip = -2; }
        // la freccia arriva solo quando il globo si è formato
        drawLink(hot, Math.min(clamp01((gVis - 0.55) / 0.3), seg(p, R('tour', 0.14), R('tour', 0.22))), dt);
        if (hot !== lastHot) {
          lastHot = hot;
          rows.forEach((li, i) => li.classList.toggle('is-hot', i === hot));
        }

        /* flyer: escono dal globo e girano sull'anello; ogni carta si ferma un attimo davanti */
        const flyVis = env(p, R('tour', 0.86), R('flyers', 0.16), R('flyers', 0.86), R('watch', 0.14));
        flyVisNow = flyVis;
        if (flyVis > 0.002) posters.load();
        const NP = POSTERS.length;
        const fx = seg(p, flyA(), flyB(), lin) * (NP - 1);
        const fi = Math.floor(fx);
        const turnT = Math.min(NP - 1, fi + smooth(clamp01(((fx - fi) - 0.3) / 0.4)));
        // con un flyer aperto l'anello segue la carta scelta, sotto il velo
        flyTurn += ((pf.k > 0 ? pf.idx : turnT) - flyTurn) * Math.min(1, dt * 8);
        pf.k = reducedMotion ? (pf.on ? 1 : 0) : clamp01(pf.k + (pf.on ? 1 : -1) * dt / 0.6);
        if (pf.phase === 'out') {
          pf.t += dt / 0.2;
          pf.o = pf.dir * Math.min(1, pf.t) * Math.min(1, pf.t);
          if (pf.t >= 1) { pf.idx = pf.next; pfCaption(pf.idx); pf.phase = 'in'; pf.t = 0; }
        } else if (pf.phase === 'in') {
          pf.t += dt / 0.36;
          pf.o = -pf.dir * Math.pow(1 - Math.min(1, pf.t), 3);
          if (pf.t >= 1) { pf.phase = null; pf.o = 0; }
        }
        pf.rect = posters.focus({ k: pf.k, idx: pf.idx, o: pf.o, camera, mobile: isMobile, dt });
        if (flyVis < 0.6) flyHot = -1;
        flyHotK += ((flyHot >= 0 ? 1 : 0) - flyHotK) * Math.min(1, dt * 8);
        posters.update({ vis: flyVis, turn: flyTurn, t, hot: flyHot >= 0 ? flyHot : posters.lastHot ?? -1, hotK: flyHotK });
        if (flyHot >= 0) posters.lastHot = flyHot;
        const front = Math.round(flyTurn) % NP;
        if (front !== flyFront && flyVis > 0.002) {
          flyFront = front;
          shared.front = front;
          const ps = POSTERS[front];
          flyN.textContent = `${String(front + 1).padStart(2, '0')} / ${NP}`;
          flyC.textContent = ps.city;
          flyD.textContent = ps.date;
          flyS.textContent = ps.href ? 'On sale' : 'Sold out';
          flyS.classList.toggle('is-sold', !ps.href);
          flyCap.classList.remove('is-swap'); void flyCap.offsetWidth; flyCap.classList.add('is-swap');
          posterTicks.forEach((b, k) => { b.classList.toggle('is-current', k === front); if (k === front) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
          if (flyVis > 0.5 && !pf.on && pf.k === 0 && !html.classList.contains('is-demo')) sfx('note', front % 8);
        }

        /* tasto play: il pulsante HTML (accessibile) copre l'anello di particelle */
        const camD = camera.position.length();
        const rpx = Math.round((PLAY_R * 1.18) / (camD * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * innerHeight / 2);
        if (rpx !== playR) { playR = rpx; playBtn.style.setProperty('--r', `${rpx}px`); }
      },
    };
  },
}).then((api) => {
  gate.ready();
  if (!document.documentElement.classList.contains('is-entered')) {
    if (api.lenis) api.lenis.stop();
    gate.entered.then(() => { if (api.lenis) api.lenis.start(); });
  }
  /* ---------------- salti dalla navigazione ---------------- */
  $$('[data-goto]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const [id, f] = a.dataset.goto.split(':');
    let p = 0;
    if (f !== undefined) { const [s, en] = api.timeline.range(id); p = s + (en - s) * parseFloat(f); } else p = parseFloat(id) || 0;
    if (api.demo) api.demo.stop();
    const x = document.querySelector('[data-cine-exit]');
    if (document.documentElement.classList.contains('is-cine') && x) x.click();
    const pc = document.querySelector('[data-pf-close]');
    if (document.documentElement.classList.contains('is-pfocus') && pc) pc.click();
    if (api.lenis) api.lenis.scrollTo(api.timeline.yFor(p), { duration: 2.2, force: true });
    else window.scrollTo({ top: api.timeline.yFor(p), behavior: reducedMotion ? 'instant' : 'smooth' });
  }));

  /* ---------------- indice delle sezioni ----------------
     Tasto Index nell'intestazione: un elenco a tutto schermo di tutte le sezioni (anche "Inside the Sphere", che è
     una parte della stessa battuta), con la sezione corrente segnata e, per ognuna, l'interazione che offre.
     Esc, clic sul fondo o la X chiudono; il fuoco resta dentro finché è aperto. */
  const menu = $('[data-menu]'), menuBtn = $('[data-menu-open]');
  if (menu && menuBtn) {
    const html = document.documentElement;
    const items = $$('a[data-goto]', menu);
    const nowEl = $('[data-menu-now]', menu);
    let menuBack = null, menuT = 0;
    const pOf = (g) => { const [id, f] = g.split(':'); const [s, en] = api.timeline.range(id); return s + (en - s) * parseFloat(f); };
    const markNow = () => {
      let k = 0;
      items.forEach((a, i) => { if (api.timeline.p >= pOf(a.dataset.from) - 1e-3) k = i; });
      items.forEach((a, i) => {
        a.classList.toggle('is-now', i === k);
        if (i === k) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
      nowEl.textContent = String(k + 1).padStart(2, '0');
      return k;
    };
    const menuOpen = () => {
      if (!menu.hidden) return;
      clearTimeout(menuT);
      menuBack = document.activeElement;
      const k = markNow();
      menu.hidden = false;
      menu.scrollTop = 0;
      requestAnimationFrame(() => html.classList.add('is-menu'));
      menuBtn.setAttribute('aria-expanded', 'true');
      if (api.demo) api.demo.stop();
      if (api.lenis) api.lenis.stop();
      items[k].focus({ preventScroll: true });
    };
    const menuClose = (refocus = true) => {
      if (menu.hidden) return;
      html.classList.remove('is-menu');
      menuBtn.setAttribute('aria-expanded', 'false');
      if (api.lenis) api.lenis.start();
      menuT = setTimeout(() => { menu.hidden = true; }, reducedMotion ? 0 : 450);
      if (refocus && menuBack && menuBack.focus) menuBack.focus({ preventScroll: true });
    };
    menuBtn.addEventListener('click', () => (menu.hidden ? menuOpen() : menuClose()));
    $('[data-menu-close]', menu).addEventListener('click', () => menuClose());
    // la voce scelta: il salto lo fa il gestore di [data-goto]. Il pannello si chiude prima (fase di cattura),
    // perché riavviare Lenis annulla uno scrollTo già partito; il fuoco torna sul tasto Index
    menu.addEventListener('click', (e) => { if (e.target.closest('a[data-goto]')) { menuBack = menuBtn; menuClose(); } }, true);
    // clic sul fondo (fuori dalle voci) chiude
    menu.addEventListener('click', (e) => { if (!e.target.closest('a, button')) { sfx('close'); menuClose(); } });
    // i gesti sul pannello non arrivano alla scena 3D sotto (palla, globo, onda, flyer)
    ['pointerdown', 'pointerup', 'touchstart', 'touchmove'].forEach((n) => menu.addEventListener(n, (e) => e.stopPropagation(), { passive: true }));
    document.addEventListener('keydown', (e) => {
      if (menu.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); sfx('close'); menuClose(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
        return;
      }
      if (e.key === 'Tab') {
        const f = [$('[data-menu-close]', menu), ...items];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    }, true);
  }

  /* ---------------- microinterazioni ---------------- */
  customCursor();
  if (fine && !reducedMotion) {
    $$('[data-magnetic]').forEach((b) => {
      const label = $('span', b);
      const bx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
      const by = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
      const lx = gsap.quickTo(label, 'x', { duration: 0.5, ease: 'power3.out' });
      const ly = gsap.quickTo(label, 'y', { duration: 0.5, ease: 'power3.out' });
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        bx(dx * 0.22); by(dy * 0.32); lx(dx * 0.1); ly(dy * 0.12);
      });
      b.addEventListener('pointerleave', () => { bx(0); by(0); lx(0); ly(0); });
    });
  }
});
