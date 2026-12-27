// Two Buttons — Race.
// Due auto su una pista notturna generata dal codice: contro il computer, oppure in due sulla stessa tastiera
// con lo schermo diviso (anche con due gamepad). Partenza con i cinque semafori, giri e posizioni, boost,
// muri e urti fra le auto, suono del motore sintetizzato per ogni auto.
// File: track-data.js (tracciato), track.js (pista 3D), car.js (auto 3D), car-sim.js (fisica e IA).
import './fx/globals.js';   // per primo: sostituisce pezzi di shader di three
import { THREE, gsap, boot, webglAvailable, noWebGLFallback, createStage, customCursor } from './_shared/engine/core.js';
import { sampleTrack, pointAt, inPitBay } from './track-data.js';
import { buildTrack } from './track.js';
import { createWorlds, WORLDS } from './worlds.js';
import { createPipeline, NO_REFLECT } from './fx/pipeline.js';
import { MODELS, loadModel, createCar } from './car.js';
import { createSim, resetSim, stepCar, collideCars, aiInput, DRIFT_E } from './car-sim.js';
import { createParticles, createWeather } from './fx/particles.js';
import { createSkids, surfaceUniforms } from './fx/surface.js';
import { createGameplay, gradeOf } from './gameplay.js';
import { EngineSound } from './engine-sound.js';
import { createMusic } from './music.js';
import { createUiSound, createHaptics, createReplay, confetti, prefs, settings } from './ux.js';
import { joinRoom, roomCode, netAvailable, MAX_PLAYERS } from './net.js';
import { createPowerups, ITEMS } from './powerups.js';
import { createHazards } from './hazards.js';
import { createGarage } from './garage.js';
import { lbAvailable, fetchTop, submitScore, validName, cleanName } from './leaderboard.js';
import { createGhost, createAchievements, createTilt, createAdaptive, snapshot } from './extras.js';

customCursor();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
document.documentElement.classList.toggle('is-touch', touch);

const T = sampleTrack(2);
const L = T.length;
// griglia a due file sfalsate: fino a quattro auto
const GRID = [{ s: L - 11.4, lat: 3.2 }, { s: L - 20.4, lat: -3.2 }, { s: L - 29.4, lat: 3.2 }, { s: L - 38.4, lat: -3.2 }];
const PAINT = [
  { model: 'mustang', color: '#1f35c9', metal: 0.55, css: '#2438d9', key: 'blue' },
  { model: 'mercedes', color: '#c4122e', metal: 0.5, css: '#ff304f', key: 'red' },
  { model: 'beetle', color: '#e9a800', metal: 0.4, css: '#ffc21a', key: 'yellow' },
  { model: 'figaro', color: '#0e4a2c', metal: 0.5, css: '#2fa36b', key: 'green' },
];
// colori del garage: vernice dell'auto e colore del pallino sulla minimappa
const COLORS = {
  blue: { color: '#1f35c9', css: '#2438d9', metal: 0.55 },
  red: { color: '#c4122e', css: '#ff304f', metal: 0.5 },
  black: { color: '#0d0e12', css: '#6b6d78', metal: 0.6 },
  pearl: { color: '#e6e3da', css: '#f3f2ee', metal: 0.35 },
  yellow: { color: '#e9a800', css: '#ffc21a', metal: 0.4 },
  green: { color: '#0e4a2c', css: '#2fa36b', metal: 0.5 },
  // solo per le auto con la livrea disegnata in texture (2CV): la livrea com'è
  original: { color: null, css: '#c4122e', metal: 0.5 },
};
// scelte dell'ultima volta su questo dispositivo: auto e colore del giocatore, giri, rivali, livello
const saved = prefs.get();
if (saved.car && MODELS[saved.car]) PAINT[0].model = saved.car;
if (saved.paint && COLORS[saved.paint]) Object.assign(PAINT[0], COLORS[saved.paint], { key: saved.paint });
// lo showroom: ordine delle pedane, nome sul pannello e colore con cui l'auto è esposta
const SHOWROOM = [
  { key: 'mustang', name: 'Mustang', paint: 'blue' },
  { key: 'mercedes', name: 'Mercedes 300 SL', year: '1954', paint: 'pearl' },
  { key: 'citroen2cv', name: 'Citroën 2CV', paint: 'original' },
  { key: 'beetle', name: 'Beetle', paint: 'yellow' },
  { key: 'fiat500', name: 'Fiat 500', paint: 'red' },
  { key: 'fiat131', name: 'Fiat 131 Abarth', year: '1977', paint: 'blue' },
  { key: 'figaro', name: 'Nissan Figaro', year: '1991', paint: 'green' },
  { key: 'jaguar', name: 'Jaguar Mk 2', year: '1962', paint: 'black' },
].filter((c) => MODELS[c.key]);
const carName = (key) => (SHOWROOM.find((c) => c.key === key) || { name: key }).name;
const BEST_KEY = 'twobuttons-race-bestlap';
const NAME_KEY = 'twobuttons-race-name';

const cfg = { mode: 'cpu', laps: 3, level: 'normal', rivals: 1, n: 2 };   // n: auto in gara (2..4)
// colonna sonora in loop: parte al primo gesto, il volume segue lo stato del gioco
const music = createMusic('media/audio/soundtrack.mp3');
const ui = createUiSound();
const haptics = createHaptics(touch);
const replay = createReplay(9);
const game = {
  state: 'menu',      // menu → grid → countdown → race → done
  paused: false, timeScale: 1, t: 0, lights: 0, cdT: 0, goAt: 0, raceT: 0, firstFinish: 0, camBlend: 1, finalShown: false,
};

if (!webglAvailable()) { noWebGLFallback(); boot([]); throw new Error('WebGL non disponibile'); }

// ---------------------------------------------------------------------------------------------
// Scena
// ---------------------------------------------------------------------------------------------
const stage = createStage({ fov: 60, near: 0.3, far: 3200, cameraPosition: [0, 40, -200], exposure: 1.05, dprMax: 1.5 });
stage.setActive(false); // il render lo fa questo file: una o due viste
const { renderer, scene } = stage;
renderer.setClearColor('#0d1220', 1);
const hemi = new THREE.HemisphereLight('#8a98c8', '#141612', 0.7);
scene.add(hemi);
const key = new THREE.DirectionalLight('#fff2dc', 1.5);
scene.add(key, key.target);
renderer.shadowMap.enabled = !touch;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if (!touch) {
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 420 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05;
}
const worlds = createWorlds(renderer, scene, { key, hemi, mobile: touch });
const pipe = createPipeline(renderer, scene, { mobile: touch });
/** il sole segue l'auto (a scatti di un texel, così le ombre non tremano) */
function followSun(x, z) {
  const st = 124 / 2048 * 8, d = worlds.cur.sun, n = Math.hypot(...d);
  x = Math.round(x / st) * st; z = Math.round(z / st) * st;
  const el = Math.max(d[1] / n, 0.2), hl = Math.hypot(d[0], d[2]) || 1, c = Math.sqrt(1 - el * el);
  key.target.position.set(x, 0, z);
  key.position.set(x + d[0] / hl * c * 200, el * 200, z + d[2] / hl * c * 200);
}

const logoImg = new Image();
logoImg.src = 'media/logo-two-buttons.svg';
const track = buildTrack(scene, T, { mobile: touch, logoImg, renderer });
const smoke = createParticles(scene, { mobile: touch });
const weather = createWeather(scene, { mobile: touch });
const skids = createSkids(scene, touch ? 500 : 1400);
const garage = createGarage(scene, { logoImg, smoke, cars: SHOWROOM });
// power-up: i messaggi a video e i suoni li decide questo file
const power = createPowerups(scene, T, {
  smoke,
  onEvent(e) {
    const p = e.p, mine = p.kind === 'human';
    // raccolto: nome, cosa fa e come si usa, grande in mezzo allo schermo
    if (e.type === 'pickup' && mine) { p.sound.beep(1320, 0.08); itemToast(p, e.item); haptics.pulse(0.3, 40, padOf(p)); }
    if (e.type === 'missile') { p.sound.boostKick(); if (e.target && e.target.kind === 'human') showBanner('Missile incoming!', 1300); }
    if (e.type === 'hit') { p.sound.crash(); if (mine) showBanner({ missile: 'Hit by a missile!', mine: 'Bug bomb! Land it straight', oil: 'Oil! Hold on' }[e.kind] || 'Hit!', 1400); }
    if (e.type === 'blocked' && mine) showBanner('Firewall blocked it', 1100);
    if (e.type === 'turbo') p.sound.boostKick();
    if (e.type === 'jump') { p.sound.boostKick(); if (mine) showBanner('Keep it straight in the air', 1300); }
    if (e.type === 'hotfix' && mine) { showBanner('Hotfix deployed: car repaired', 1400); ach.unlock('hotfixer'); }
    if (e.type === 'hit' && e.kind === 'missile' && !mine && players.some((q) => q !== p && q.kind === 'human')) ach.unlock('sniper');
    if (e.type === 'ghost' && mine) showBanner('Ghost mode: drive through cars', 1400);
    if (e.type === 'lag' && mine) showBanner('Lag spike! Your engine stutters', 1400);
    if (e.type === 'lag' && e.from && e.from.kind === 'human') showBanner('Lag spike sent', 1100);
    if ((e.type === 'oil' || e.type === 'mine') && mine) showBanner(e.type === 'oil' ? 'Oil dropped behind you' : 'Bug bomb dropped', 1000);
  },
});

// imprevisti della pista: online li sceglie l'host e li manda all'altro
const hazards = createHazards(scene, T, {
  smoke,
  onEvent(e) {
    if (e.type === 'warn') { showBanner(e.label, 2200); players.forEach((p) => p.kind === 'human' && p.sound.beep(660, 0.12)); }
    if (e.type === 'schedule' && cfg.mode === 'online' && net.conn) net.conn.send({ t: 'haz', kind: e.kind });
    if (e.type === 'rock') players.forEach((p) => { if (p.kind !== 'remote') p.cam.shake = Math.max(p.cam.shake, 0.25); });
  },
});

// i due bottoni in pista, la scia, lo stile
const play = createGameplay(scene, T, {
  worlds, particles: smoke, skids, power,
  onEvent(e) {
    if (e.type === 'button') {
      players[0].sound.button(e.red); pressFlash(e.red);
      if (e.p) { e.p.cam.shake = Math.max(e.p.cam.shake, 0.5); haptics.pulse(0.9, [40, 30, 120], padOf(e.p)); }
      if (e.p && cfg.mode === 'online' && net.conn) net.conn.send({ t: 'world', red: e.red, k: e.world, x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10 });
      if (game.state !== 'menu') { game.worlds.add(e.world); showBanner(WORLDS[e.world].name, 1500, e.red ? 'red' : 'blue'); }
    }
    if (e.type === 'style' && cfg.mode !== 'duo') stylePop(`${e.label} +${e.pts}`, e.combo);
    if (e.type === 'comboLost' && cfg.mode !== 'duo') stylePop('Combo lost', 0);
  },
});
worlds.onThunder = (delay) => setTimeout(() => { if (!document.hidden && !game.paused) players[0].sound.thunder(1.1 - delay * 0.35); }, delay * 1000);

const ghost = createGhost(scene, { loadModel, createCar });
const ach = createAchievements($('.ach'));
const tilt = createTilt();
const adaptive = createAdaptive(renderer, { min: touch ? 0.6 : 0.75, max: touch ? 1.25 : 1.5, onStep: (n) => { if (settings.get().quality !== 'low') setDetail(n); } });
const camA = stage.camera;
const camB = new THREE.PerspectiveCamera(60, 1, 0.3, 3200);
camA.layers.enable(NO_REFLECT); camB.layers.enable(NO_REFLECT);

// ---------------------------------------------------------------------------------------------
// Piloti
// ---------------------------------------------------------------------------------------------
// HUD: nel documento ce ne sono due; il terzo e il quarto (online con 3-4 persone) sono copie
function hudFor(i) {
  let el = $(`.hud[data-p="${i}"]`);
  if (!el) { el = $('.hud[data-p="1"]').cloneNode(true); el.dataset.p = String(i); el.hidden = true; $('.hud[data-p="1"]').after(el); }
  return el;
}
// ---------------------------------------------------------------------------------------------
const players = [0, 1, 2, 3].map((i) => ({
  i, kind: i === 0 ? 'human' : 'cpu', name: i === 0 ? 'You' : 'CPU',
  sim: createSim(T, GRID[i].s, GRID[i].lat, i * 3.1),
  vis: null, sound: new EngineSound(), input: { throttle: 0, brake: 0, steer: 0, boost: false },
  cam: { pos: new THREE.Vector3(), look: new THREE.Vector3(), hs: 0, mode: 0, shake: 0 },
  lap: -1, last: 0, lapStart: 0, times: [], best: Infinity, finished: false, finishT: 0, progress: 0, pos: i + 1,
  hud: hudFor(i), wrong: false, boostWas: false,
}));
/** le auto in gara: sempre le prime n, così i posti in griglia e gli indici coincidono */
const racers = () => players.slice(0, cfg.n);
players.forEach((p) => { p.last = p.sim.s; });

// ogni pilota sceglie l'auto nel menu; la vernice resta quella del pilota (P1 blu, P2 rossa)
function setCar(p, key) {
  p.carKey = key;
  p.sound.cylinders = MODELS[key].cylinders || 8;
  return loadModel(key).then((tpl) => {
    if (p.carKey !== key) return;          // nel frattempo è stata scelta un'altra auto
    if (p.vis) scene.remove(p.vis.group);
    p.vis = createCar(scene, tpl, key, { paint: PAINT[p.i].color || DEFAULT_PAINT[p.i], metal: PAINT[p.i].metal });
    // la livrea originale esiste solo per la 2CV: sulle altre auto torna il colore del pilota
    if (PAINT[p.i].key === 'original' && !MODELS[key].tintNames) setPaint(p, ['blue', 'red', 'yellow', 'green'][p.i], false);
    else p.vis.setPaint(PAINT[p.i].color, PAINT[p.i].metal);
    p.vis.update(p.sim, 0, 0);
    syncSwatches(p);
    syncShowroom();
  });
}
const DEFAULT_PAINT = ['#1f35c9', '#c4122e', '#e9a800', '#0e4a2c'];
const modelReady = Promise.all(players.map((p, i) => setCar(p, PAINT[i].model)))
  .catch((e) => console.warn('Modello non caricato', e));

// ---------------------------------------------------------------------------------------------
// Showroom: un'auto in esposizione per ogni modello (caricate una alla volta dopo l'avvio)
// ---------------------------------------------------------------------------------------------
const show = { slot: 0, step: 'home', reached: 0, loaded: new Set() };
// nel passo dell'auto quella in primo piano è l'anteprima della scelta di chi sta scegliendo
function previewKey(p) { return game.state === 'menu' && show.step === 'car' && p === slotPlayer() && show.loaded.has(garage.focused) ? garage.focused : p.carKey; }
function ownersList() {
  const duo = cfg.mode === 'duo', online = cfg.mode === 'online';
  if (online && game.state === 'menu') {
    const list = [{ key: previewKey(players[0]), label: 'YOU', color: PAINT[0].css, i: 0 }];
    net.members.filter((m) => !m.me && m.info).forEach((m) => list.push({ key: m.info.car, label: (m.info.name || 'Friend').toUpperCase().slice(0, 10), color: (COLORS[m.info.paint] || COLORS.red).css, i: -1, paint: m.info.paint }));
    return list;
  }
  // contro il computer le auto degli avversari si sorteggiano al via: nel garage c'è solo la propria
  // in due giocatori, mentre sceglie P1, l'auto di P2 non si mostra ancora
  const n = online ? cfg.n : duo && !(game.state === 'menu' && show.step === 'car' && show.slot === 0) ? 2 : 1;
  return players.slice(0, n).map((p) => {
    const mine = !online || p.i === net.me;
    const label = online ? (mine ? 'YOU' : (p.name || 'RIVAL').toUpperCase().slice(0, 10)) : duo ? `P${p.i + 1}` : p.i ? 'CPU' : 'YOU';
    return { key: previewKey(p), label, color: PAINT[p.i].css, i: p.i };
  });
}
function syncShowroom() {
  const owners = ownersList();
  garage.setOwners(owners);
  for (const c of SHOWROOM) {
    const vis = garage.displayOf(c.key);
    if (!vis) continue;
    // nel passo dell'auto vince l'anteprima di chi sta scegliendo (in due giocatori P1 e P2 possono avere la stessa auto)
    const chooser = game.state === 'menu' && show.step === 'car' ? slotPlayer().i : -9;
    const o = owners.find((w) => w.key === c.key && w.i === chooser) || owners.find((w) => w.key === c.key);
    const pk = o ? (o.i >= 0 ? PAINT[o.i] : COLORS[o.paint] || COLORS[c.paint]) : COLORS[c.paint];
    vis.setPaint(pk.color, pk.metal);
  }
  updateCard();
}
async function loadShowroom() {
  for (const c of SHOWROOM) {
    try {
      const tpl = await loadModel(c.key);
      const pk = COLORS[c.paint];
      const vis = createCar(scene, tpl, c.key, { paint: pk.color || '#c4122e', metal: pk.metal });
      vis.setPaint(pk.color, pk.metal);
      vis.update(createSim(T, 0, 0), 0, 0);
      garage.setDisplay(c.key, vis);
      show.loaded.add(c.key);
      if (garage.focused === c.key) updateCard();
    } catch (e) { console.warn('Auto dello showroom non caricata', c.key, e); }
  }
  syncShowroom();
}
modelReady.then(() => loadShowroom()).then(() => idle(() => prewarm(camA)));

// shader e texture preparati prima del via: senza, alla prima inquadratura della pista il browser compila decine di
// programmi e carica le texture tutti nello stesso fotogramma, e la partenza va a scatti
const warmTex = new Set();
function idle(fn) { (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(fn, { timeout: 2000 }); }
async function prewarm(cam) {
  scene.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) for (const k in m) {
      const v = m[k];
      if (v && v.isTexture && !warmTex.has(v)) { warmTex.add(v); renderer.initTexture(v); }
    }
  });
  // i riflessi degli altri mondi si calcolano adesso, uno alla volta: premere un bottone in pista non deve costare niente
  for (const k of Object.keys(WORLDS)) { worlds.buildEnv(k); await new Promise((r) => setTimeout(r, 30)); }
  try { await (renderer.compileAsync ? renderer.compileAsync(scene, cam) : renderer.compile(scene, cam)); } catch (e) { console.warn('Precompilazione shader non riuscita', e); }
}
// lo showroom si apre sull'auto scelta l'ultima volta
modelReady.then(() => { if (players[0].carKey !== garage.focused) garage.focusKey(players[0].carKey, focusChanged); });

// scheda dell'auto in primo piano, frecce, trascinamento, clic sull'auto
function slotPlayer(slot = show.slot) { return cfg.mode === 'online' ? players[0] : players[slot]; }
function updateCard() {
  const key = garage.focused, c = SHOWROOM.find((x) => x.key === key);
  if (!c) return;
  const def = MODELS[key];
  $('.js-sr-count').textContent = `${String(garage.index + 1).padStart(2, '0')} / ${String(SHOWROOM.length).padStart(2, '0')}`;
  $('.js-sr-name').textContent = c.name;
  $('.js-sr-meta').textContent = [c.year, `${def.cylinders} cylinders`, `${def.length.toFixed(2)} m`].filter(Boolean).join(' · ');
  const p = slotPlayer();
  const duo = cfg.mode === 'duo';
  $('.js-car-who-txt').textContent = duo ? `Player ${p.i + 1}` : 'Your car';
  $('.js-car-dot').style.background = PAINT[p.i].css;
  $('.js-car-title').textContent = duo ? `P${p.i + 1}, pick your car` : 'Pick your car';
  const pick = $('.js-sr-pick');
  const ready = show.loaded.has(key);
  pick.textContent = !ready ? 'Loading the car…' : duo && p.i === 0 ? 'Next: Player 2' : 'Next: the race';
  pick.disabled = !ready;
  syncSwatches(p);
}
function focusChanged() { if (game.state === 'menu' && show.step === 'car') syncShowroom(); else updateCard(); }
// conferma dell'auto in primo piano per chi sta scegliendo
function pickFocused() {
  const p = slotPlayer(), key = garage.focused;
  if (!show.loaded.has(key)) return;
  if (p.carKey !== key) setCar(p, key).catch((err) => console.warn('Modello non caricato', err));
  garage.flash(key, PAINT[p.i].css);
  rev(p);
  ui.select();
  haptics.pulse(0.3, 60);
  if (p.i === 0) prefs.set({ car: key });
  if (cfg.mode === 'online') netInfoChanged();
}
function confirmCar() {
  pickFocused();
  const p = slotPlayer();
  if (cfg.mode === 'duo' && p.i === 0) goStep('car', 1); else goStep('race');
}
$('.js-sr-prev').addEventListener('click', () => { garage.step(-1, focusChanged); ui.swoosh(); });
$('.js-sr-next').addEventListener('click', () => { garage.step(1, focusChanged); ui.swoosh(); });
$('.js-sr-pick').addEventListener('click', confirmCar);

// ---------------------------------------------------------------------------------------------
// Menu a passi: una scelta alla volta (1 modalità, 2 auto e colore, 3 gara)
// ---------------------------------------------------------------------------------------------
const attract = { on: false, who: 0, shot: 0, shotT: 0, camS: null, side: 1, worldT: 7, k: 0, snap: true, pos: new THREE.Vector3(), look: new THREE.Vector3() };
const STEPS = ['home', 'mode', 'car', 'race'];
function goStep(step, slot = 0) {
  const back = STEPS.indexOf(step) < STEPS.indexOf(show.step) || (step === show.step && slot < show.slot);
  show.step = step; show.slot = cfg.mode === 'online' ? 0 : slot;
  show.reached = Math.max(show.reached, STEPS.indexOf(step));
  $('.menu').dataset.step = step;
  if (step === 'home') startAttract(); else if (attract.on) { attract.on = false; worlds.set('night'); smoke.clear(); }
  $$('.js-goto').forEach((b) => {
    const k = STEPS.indexOf(b.dataset.go);
    b.classList.toggle('is-on', b.dataset.go === step);
    b.classList.toggle('is-done', k < STEPS.indexOf(step));
    b.disabled = k > show.reached;
    if (b.dataset.go === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const panel = $(`.step[data-step="${step}"]`);
  if (step === 'car') {
    $$('.swatches').forEach((g) => { g.hidden = +g.dataset.p !== show.slot; });
    garage.focusKey(slotPlayer().carKey, focusChanged);
    syncShowroom();
  } else syncShowroom();
  if (step === 'race') syncRaceStep();
  // opacità e non visibilità: un elemento nascosto non può ricevere il fuoco
  gsap.fromTo(panel.children, { opacity: 0, x: back ? -28 : 28 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out', stagger: 0.05, overwrite: true });
  // il fuoco va sulla scelta principale del passo, così Invio porta avanti
  const first = step === 'home' ? null : step === 'mode' ? $('.mode.is-on') || $('.mode') : step === 'car' ? $('.js-sr-pick') : $('.js-start');
  if (first && !touch) first.focus({ preventScroll: true });
}
function goBack() {
  if (show.step === 'race') goStep('car', cfg.mode === 'duo' ? 1 : 0);
  else if (show.step === 'car' && show.slot === 1) goStep('car', 0);
  else if (show.step === 'car') goStep('mode');
  else if (show.step === 'mode') goStep('home');
  else return;
  ui.swoosh();
}
$$('.js-back').forEach((b) => b.addEventListener('click', goBack));
$$('.js-goto').forEach((b) => b.addEventListener('click', () => { if (!b.disabled && b.dataset.go !== show.step) { goStep(b.dataset.go); ui.swoosh(); } }));
// riepilogo e pannelli del passo 3 secondo la modalità
function syncRaceStep() {
  const duo = cfg.mode === 'duo', online = cfg.mode === 'online';
  const tag = (p, who) => `<span class="sum"><i style="background:${PAINT[p.i].css}"></i>${who} · ${carName(p.carKey)}</span>`;
  const mode = { cpu: 'Vs computer', duo: 'Two players', online: 'Online' }[cfg.mode];
  $('.js-summary').innerHTML = `<span class="sum sum--mode">${mode}</span>` + (duo ? tag(players[0], 'P1') + tag(players[1], 'P2') : tag(players[0], 'You'));
  updateStartBtn();
}
window.addEventListener('keydown', (e) => {
  if (game.state !== 'menu' || e.target.closest('input') || $('.overlay:not([hidden])')) return;
  const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.code];
  if (show.step === 'car') {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { garage.step(d, focusChanged); ui.swoosh(); e.preventDefault(); }
    if (e.code === 'Enter' && !e.target.closest('button')) { confirmCar(); e.preventDefault(); }
  } else if (d) {
    // negli altri passi le frecce spostano il fuoco fra le scelte (come in un menu da console)
    const list = $$(`.step[data-step="${show.step}"] button`).filter((b) => b.offsetParent && !b.disabled);
    const k = list.indexOf(document.activeElement);
    const next = list[k < 0 ? 0 : (k + d + list.length) % list.length];
    if (next) { next.focus(); e.preventDefault(); }
  }
  if (e.code === 'Escape' || (e.code === 'Backspace' && !e.target.closest('input'))) { goBack(); e.preventDefault(); }
});
{
  // trascina per girarsi nella sala; un tocco breve su un'auto la porta in primo piano (sulla già in primo piano: la sceglie)
  const cv = renderer.domElement;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  cv.addEventListener('pointerdown', (e) => { if (game.state !== 'menu' || show.step !== 'car') return; down = { x: e.clientX, y: e.clientY, last: e.clientX, moved: 0, id: e.pointerId }; });
  window.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.last; down.last = e.clientX;
    down.moved += Math.abs(dx);
    if (down.moved > 6) { garage.drag(dx, window.innerWidth); document.documentElement.classList.add('is-dragging'); }
  });
  window.addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const d = down; down = null;
    document.documentElement.classList.remove('is-dragging');
    if (d.moved > 6) { garage.release(focusChanged); return; }
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camA);
    const key = garage.pick(ray);
    if (!key) return;
    if (key === garage.focused) pickFocused(); else garage.focusKey(key, focusChanged);
  });
}

boot([modelReady, new Promise((r) => { if (logoImg.complete) r(); else logoImg.onload = logoImg.onerror = r; })], {
  onReady: () => { gsap.from('.menu .step.step--home > *', { opacity: 0, y: 24, duration: 0.8, ease: 'power3.out', delay: 0.3, stagger: 0.08 }); },
});

// ---------------------------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------------------------
const menu = $('.menu');
function setMode(mode) {
  cfg.mode = mode;
  $$('.mode').forEach((m) => { const on = m.dataset.mode === mode; m.classList.toggle('is-on', on); m.setAttribute('aria-checked', String(on)); });
  $('.js-level').hidden = mode !== 'cpu';
  $('.js-rivals').hidden = mode !== 'cpu';
  $('.js-online').hidden = mode !== 'online';
  $('.js-keys-panel').hidden = mode !== 'duo';
  $('.menu').dataset.mode = mode;
  $('.js-keys-online').hidden = mode !== 'online';
  $('.js-keys-cpu').hidden = mode === 'online' || touch;
  $('.js-keys-touch').hidden = !(touch && mode !== 'duo');
  updateStartBtn();
}
$$('.mode').forEach((b) => b.addEventListener('click', () => { setMode(b.dataset.mode); ui.select(); goStep('car', 0); }));
if (!netAvailable()) $('[data-mode="online"]').hidden = true;
// colore: solo le auto con la carrozzeria verniciabile (la 2CV tiene la sua livrea originale)
function syncSwatches(p) {
  const g = $(`.swatches[data-p="${p.i}"]`);
  if (!g) return;
  // la 2CV ha anche "Originale"; le auto senza colore né livrea in texture non hanno scelta
  const def = MODELS[previewKey(p)];
  const fixed = !def.paintNames.length && !def.tintNames;
  g.dataset.fixed = fixed ? '1' : '';
  const slot = cfg.mode === 'online' ? (p.i === 0 ? 0 : -1) : p.i;
  g.hidden = fixed || slot !== show.slot;
  if (slot === show.slot) { $('.js-paint-label').textContent = fixed ? 'Original paint' : 'Paint'; }
  const orig = $('[data-c="original"]', g);
  if (orig) orig.hidden = !def.tintNames;
}
function setPaint(p, key, send = true) {
  const c = COLORS[key];
  if (!c) return;
  Object.assign(PAINT[p.i], c, { key });
  if (p.vis) p.vis.setPaint(c.color, c.metal);
  syncShowroom();
  garage.flash(previewKey(p), c.css);
  $$(`.swatches[data-p="${p.i}"] .swatch`).forEach((b) => { const on = b.dataset.c === key; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
  if (send && cfg.mode === 'online' && p.i === 0 && game.state === 'menu') netInfoChanged();
}
// sgasata in garage: il clic è un gesto dell'utente, quindi l'audio può partire
function rev(p) {
  p.sound.start().then(() => { p.revT = 1; });
}
$$('.swatches').forEach((g) => g.addEventListener('click', (e) => {
  const b = e.target.closest('.swatch');
  if (!b) return;
  // online la riga "La tua auto" è quella del proprio posto in griglia
  const p = slotPlayer(+g.dataset.p);
  setPaint(p, b.dataset.c);
  rev(p);
  ui.select();
  if (p.i === 0) prefs.set({ paint: b.dataset.c });
}));
$$('.chips').forEach((g) => g.addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  $$('.chip', g).forEach((c) => { c.classList.toggle('is-on', c === b); c.setAttribute('aria-checked', String(c === b)); });
  if (g.dataset.group === 'laps') cfg.laps = +b.dataset.v;
  if (g.dataset.group === 'level') cfg.level = b.dataset.v;
  if (g.dataset.group === 'rivals') cfg.rivals = +b.dataset.v;
  if (g.dataset.group === 'quality') applySettings({ quality: b.dataset.v });
  else if (e.isTrusted) prefs.set({ [g.dataset.group]: b.dataset.v });
  ui.select();
}));
// opzioni dell'ultima volta: si premono i chip giusti
['laps', 'rivals', 'level'].forEach((k) => { if (saved[k] != null) { const b = $(`.chips[data-group="${k}"] [data-v="${saved[k]}"]`); if (b) b.click(); } });
setMode(cfg.mode);

$('.js-start').addEventListener('click', () => (cfg.mode === 'online' ? onlineStart() : startRace()));
$$('.js-again, .js-restart').forEach((b) => b.addEventListener('click', () => {
  closeOverlays();
  if (cfg.mode !== 'online') startRace();
  else { toMenu(); onlineStart(); }
}));
$$('.js-menu').forEach((b) => b.addEventListener('click', () => { closeOverlays(); toMenu(); }));
$('.js-resume').addEventListener('click', () => setPause(false));
$('.js-replay').addEventListener('click', startReplay);
$('.js-replay-skip').addEventListener('click', endReplay);
// replay degli ultimi secondi: auto mosse dai fotogrammi registrati, telecamere a bordo pista come in TV
function startReplay() {
  if (replay.duration < 2) return;
  $('.results').hidden = true;
  game.replay = { u: 0, out: [], camS: null };
  $('.replaybar').hidden = false;
  document.documentElement.classList.add('is-replay');
}
function endReplay(reshow = true) {
  if (!game.replay) return;
  game.replay = null;
  $('.replaybar').hidden = true;
  document.documentElement.classList.remove('is-replay');
  racers().forEach((p) => p.vis && p.vis.update(p.sim, 0, 0));
  if (reshow && game.state === 'done') { $('.results').hidden = false; $('.js-again').focus(); }
}
function replayFrame(dt, t) {
  const R = game.replay;
  R.u += dt;
  if (R.u >= replay.duration) { endReplay(); return; }
  const states = replay.at(R.u, R.out);
  if (!states) { endReplay(); return; }
  racers().forEach((p, i) => { if (p.vis && states[i]) p.vis.update(states[i], dt, t); });
  // segue il pilota principale (o il vincitore se in due); la telecamera aspetta a bordo pista e salta avanti quando l'auto è passata
  const focus = states[me()] || states[0];
  let ahead = R.camS == null ? -1e9 : R.camS - focus.s;
  if (ahead < -L / 2) ahead += L; else if (ahead > L / 2) ahead -= L;
  if (R.camS == null || ahead < -28) { R.camS = focus.s + 55; R.side = R.side === 1 ? -1 : 1; }
  pointAt(T, R.camS, R.side * 13, tmpP);
  camA.position.set(tmpP.x, 2.6, tmpP.z);
  camA.lookAt(focus.x, (focus.y || 0) + 0.8, focus.z);
  const d = Math.hypot(focus.x - tmpP.x, focus.z - tmpP.z);
  camA.fov += (Math.max(18, Math.min(55, 900 / Math.max(8, d))) - camA.fov) * Math.min(1, dt * 3);
}
$('.pause-btn').addEventListener('click', () => setPause(!game.paused));

// gamepad del pilota: online è sempre il primo collegato
function padOf(p) { return cfg.mode === 'online' ? 0 : p.i; }
// clic leggero su tutti i pulsanti fuori dalla gara (le scelte hanno il loro suono)
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('button');
  if (!b || b.closest('.chips, .swatches, .touch') || b.classList.contains('js-sr-pick')) return;
  ui.click();
}, true);

function closeOverlays() {
  $('.pause').hidden = true; $('.results').hidden = true; game.paused = false;
  players.forEach((p) => p.sound.suspend(document.hidden));
}

// avversari in più contro il computer: auto diverse da quelle già in griglia, con i colori liberi
async function fillCpuGrid() {
  // avversari sorteggiati fra le auto dello showroom, tutte diverse dalla propria e fra loro
  const used = new Set([players[0].carKey]);
  const pool = SHOWROOM.map((c) => c.key).filter((k) => !used.has(k)).sort(() => Math.random() - 0.5);
  const paints = ['red', 'yellow', 'green', 'pearl', 'black', 'blue'].filter((k) => k !== PAINT[0].key);
  const jobs = [];
  for (let i = 1; i < cfg.n; i++) {
    const p = players[i], key = pool[i - 1] || PAINT[i].model;
    Object.assign(PAINT[i], COLORS[paints[i - 1]], { key: paints[i - 1] });
    if (p.carKey === key && p.vis) p.vis.setPaint(PAINT[i].color, PAINT[i].metal);
    jobs.push(p.carKey === key && p.vis ? Promise.resolve() : setCar(p, key));
  }
  await Promise.all(jobs);
}

async function startRace({ quick = false } = {}) {
  const duo = cfg.mode === 'duo';
  const online = cfg.mode === 'online';
  if (!online) cfg.n = cfg.mode === 'cpu' ? 1 + cfg.rivals : 2;
  // dal pulsante rosso si parte subito con le auto già caricate; dal menu gli avversari si sorteggiano
  if (cfg.mode === 'cpu' && !quick) await fillCpuGrid().catch((e) => console.warn('Avversari non caricati', e));
  if (racers().some((p) => !p.vis)) return;
  endReplay(false);
  await wipe(true);
  attract.on = false;
  worlds.set('night'); smoke.clear();
  players.forEach((p) => { p.kind = 'cpu'; p.name = `CPU ${p.i}`; });
  players[0].kind = 'human';
  players[0].name = duo ? 'P1' : 'You';
  if (duo) { players[1].kind = 'human'; players[1].name = 'P2'; } else if (cfg.n === 2) players[1].name = 'CPU';
  if (online) {
    racers().forEach((p) => { p.kind = p.i === net.me ? 'human' : 'remote'; p.name = p.i === net.me ? 'You' : (net.roster[p.i] && net.roster[p.i].name) || `Player ${p.i + 1}`; p.snaps = []; });
  }
  // l'audio parte solo dentro un gesto dell'utente; online il via arriva da un messaggio: non si aspetta oltre 0,8 s
  const gesture = !navigator.userActivation || navigator.userActivation.hasBeenActive;
  if (gesture) await Promise.race([Promise.all(players.map((p) => p.sound.start())), new Promise((r) => setTimeout(r, 800))]);
  // dopo una pausa (Riparti o Menu) il contesto audio era rimasto sospeso: la gara successiva partiva muta
  players.forEach((p) => p.sound.suspend(false));
  players.forEach((p) => { if (p.i >= cfg.n) { p.hud.hidden = true; p.sound.setMix(0, 0); } });
  racers().forEach((p, i) => {
    p.sim = createSim(T, GRID[i].s, GRID[i].lat, i * 3.1);
    Object.assign(p, { lap: -1, last: p.sim.s, lapStart: 0, times: [], best: Infinity, finished: false, finishT: 0, progress: 0, wrong: false, item: null, nitroLeft: 0, lastItem: '', wrecks: 0, repairT: 0, repairP: 0 });
    if (p.vis) p.vis.repair(1);
    p.cam.hs = p.sim.h; p.cam.shake = 0;
    p.hud.hidden = duo ? false : i !== me();
    $('.js-name', p.hud).textContent = p.name;
    $('.js-laps', p.hud).textContent = cfg.laps;
    p.hud.classList.remove('is-boost');
  });
  power.reset();
  hazards.reset();
  ghost.stop();
  players.forEach((p) => { p.prevPos = 0; p.lapHit = false; });
  if (ach.bump('cars', players[me()].carKey) >= 4) ach.unlock('explorer');
  $('.js-photo').hidden = false;
  Object.assign(game, { state: 'grid', t: 0, lights: 0, cdT: 0, raceT: 0, firstFinish: 0, camBlend: 0, finalShown: false, paused: false, goRand: online ? net.goRand : null, worlds: new Set(['night']), peak: { calls: 0, tris: 0, parts: 0 }, slow: 0 });
  play.reset(racers());
  menuCam.from.copy(camA.position); menuCam.fromLook.copy(menuCam.look);
  document.documentElement.classList.toggle('is-split', duo);
  menu.hidden = true;
  $('.minimap').hidden = false;
  $('.pause-btn').hidden = false;
  $('.js-cam').hidden = false;
  $('.touch').hidden = !(touch && !duo);
  $('.lights').hidden = false;
  $('.hint').hidden = duo;
  setLights(0);
  hideBanner();
  replay.reset();
  game.intro = gridShot();
  // con la tendina ancora chiusa: auto nuove della griglia e materiali mai visti si preparano qui, non nel primo fotogramma
  camA.position.copy(game.intro.pos); camA.lookAt(game.intro.look);
  await Promise.race([prewarm(camA), new Promise((r) => setTimeout(r, 1500))]);
  game.camBlend = 0;   // la ripresa d'apertura parte quando la tendina si apre
  wipe(false);
}

// tendina fra garage e griglia: copre il salto di inquadratura
function wipe(show) {
  const el = $('.wipe');
  if (show) {
    el.hidden = false;
    return new Promise((r) => gsap.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.32, ease: 'power3.in', onComplete: r }));
  }
  gsap.to(el, { clipPath: 'inset(0 0 0 100%)', duration: 0.5, delay: 0.12, ease: 'power3.out', onComplete: () => { el.hidden = true; } });
  return Promise.resolve();
}
// ripresa d'apertura: bassa davanti alla griglia, guarda le auto schierate e il semaforo; poi scivola dietro la propria auto
function gridShot() {
  const last = GRID[Math.max(1, cfg.n) - 1];
  pointAt(T, GRID[0].s + 20, 7.5, tmpP);
  pointAt(T, (GRID[0].s + last.s) / 2, 0, tmpQ);
  return { pos: new THREE.Vector3(tmpP.x, 1.6, tmpP.z), look: new THREE.Vector3(tmpQ.x, 0.8, tmpQ.z) };
}

function toMenu() {
  endReplay(false);
  setPhoto(false);
  hazards.reset();
  game.state = 'menu';
  worlds.set('night'); smoke.clear();
  menu.hidden = false;
  goStep('home');
  players.forEach((p) => { p.hud.hidden = true; p.sound.set({ rpm: 850, load: 0, speed: 0 }); p.sound.squeal(0); });
  ghost.stop();
  $('.js-photo').hidden = true;
  $('.minimap').hidden = true; $('.pause-btn').hidden = true; $('.js-cam').hidden = true; $('.touch').hidden = true; $('.lights').hidden = true;
  document.documentElement.classList.remove('is-split', 'is-split-v');
  hideBanner();
  if (cfg.mode === 'online') restoreAfterOnline();
  // le auto tornano in griglia
  players.forEach((p, i) => { p.sim = createSim(T, GRID[i].s, GRID[i].lat, i * 3.1); });
  menuCam.s = L - 140;
  gsap.fromTo(menu, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' });
}

function setPause(v) {
  if (game.state === 'menu' || game.state === 'done') return;
  if (photo.on) setPhoto(false);
  game.paused = v;
  $('.pause').hidden = !v;
  players.forEach((p) => p.sound.suspend(v));
  if (v) $('.js-resume').focus();
}

// ---------------------------------------------------------------------------------------------
// Comandi: tastiera, gamepad, tocco
// ---------------------------------------------------------------------------------------------
const keys = new Set();
const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
window.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input')) return;
  if (GAME_KEYS.includes(e.code) && game.state !== 'menu') e.preventDefault();
  if (e.repeat) return;
  // apertura: Invio o Spazio premono il bottone rosso anche senza averlo selezionato
  if (game.state === 'menu' && show.step === 'home' && (e.code === 'Enter' || e.code === 'Space') && document.activeElement === document.body && $('.settings').hidden) { e.preventDefault(); $('.js-quick').click(); return; }
  keys.add(e.code);
  if (e.code === 'Escape' && !$('.settings').hidden) { closeSettings(); return; }
  if (e.code === 'Escape' && !$('.board').hidden) { $('.board').hidden = true; return; }
  if (e.code === 'Escape' && photo.on) { setPhoto(false); return; }
  if (e.code === 'KeyF' && (game.state === 'race' || game.state === 'done') && !game.paused) { setPhoto(!photo.on); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (game.state !== 'menu') setPause(!game.paused); }
  if (game.paused || game.state !== 'race') return;
  const duo = cfg.mode === 'duo';
  if (e.code === 'KeyR') respawn(players[me()]);
  if (e.code === 'Enter' && duo) respawn(players[1]);
  if (e.code === 'KeyC') cycleCam();
  if (e.code === 'KeyE') useItem(players[me()]);
  if ((e.code === 'Slash' || e.code === 'NumpadDecimal' || e.code === 'Numpad1') && duo) useItem(players[1]);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state !== 'menu' && !game.paused && game.state !== 'done') setPause(true);
  players.forEach((p) => p.sound.suspend(document.hidden || game.paused));
});

const touchState = { left: false, right: false, gas: false, brake: false, boost: false, item: false, drift: false };
$$('.tbtn').forEach((b) => {
  const k = b.dataset.k;
  const set = (v) => { touchState[k] = v; b.classList.toggle('is-down', v); if (v && k === 'item') useItem(players[me()]); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, () => set(false)));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});

const K = (...codes) => codes.some((c) => keys.has(c));
$('.js-tilt').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  const on = await tilt.toggle();
  b.setAttribute('aria-pressed', String(on));
  showBanner(on ? 'Tilt to steer: hold the phone level' : 'Tilt off', 1300);
});
if (!touch) $('.js-tilt').hidden = true;
function humanInput(p, out) {
  const duo = cfg.mode === 'duo';
  const pi = cfg.mode === 'online' ? 0 : p.i;   // online il gamepad è il primo collegato
  let up, down, left, right, boost, drift;
  if (!duo) {
    up = K('KeyW', 'ArrowUp'); down = K('KeyS', 'ArrowDown'); left = K('KeyA', 'ArrowLeft'); right = K('KeyD', 'ArrowRight');
    boost = K('ShiftLeft', 'ShiftRight'); drift = K('Space') || touchState.drift;
    down ||= touchState.brake;
    // dal telefono l'auto accelera da sola: il pollice destro serve per derapare
    up ||= touchState.gas || (touch && settings.get().autoGas !== false && !down && game.state !== 'grid'); left ||= touchState.left; right ||= touchState.right; boost ||= touchState.boost;
    if (tilt.on && !left && !right) { out.steer = tilt.steer; out.throttle = up ? 1 : 0; out.brake = down ? 1 : 0; out.boost = !!boost; out.drift = !!drift; return out; }
  } else if (p.i === 0) {
    up = K('KeyW'); down = K('KeyS'); left = K('KeyA'); right = K('KeyD'); boost = K('ShiftLeft'); drift = K('Space');
  } else {
    up = K('ArrowUp'); down = K('ArrowDown'); left = K('ArrowLeft'); right = K('ArrowRight'); boost = K('ShiftRight', 'Numpad0'); drift = K('Period', 'Numpad2');
  }
  out.throttle = up ? 1 : 0; out.brake = down ? 1 : 0;
  out.steer = (left ? 1 : 0) - (right ? 1 : 0);
  out.boost = !!boost; out.drift = !!drift;
  // gamepad: uno per pilota (grilletti destro e sinistro, levetta sinistra, A per il boost)
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  const pad = pads[pi];
  if (pad) {
    const ax = pad.axes[0] || 0;
    if (Math.abs(ax) > 0.12) out.steer = -ax;
    const rt = pad.buttons[7] ? pad.buttons[7].value : 0, lt = pad.buttons[6] ? pad.buttons[6].value : 0;
    out.throttle = Math.max(out.throttle, rt);
    out.brake = Math.max(out.brake, lt);
    out.boost ||= !!(pad.buttons[0] && pad.buttons[0].pressed) ; out.drift ||= !!(pad.buttons[5] && pad.buttons[5].pressed) || !!(pad.buttons[4] && pad.buttons[4].pressed);
  }
  return out;
}

// telecamera: tasto C o pulsante in alto (anche da telefono)
const CAM_NAMES = ['Chase', 'Far', 'Hood'];
function cycleCam() {
  const list = cfg.mode === 'duo' ? players : [players[me()]];
  list.forEach((p) => { p.cam.mode = (p.cam.mode + 1) % CAMS.length; });
  $('.js-cam-label').textContent = CAM_NAMES[list[0].cam.mode];
}
$('.js-cam').addEventListener('click', (e) => { cycleCam(); e.currentTarget.blur(); });

function respawn(p) {
  if (p.finished || p.sim.wreckT > 0) return;
  resetSim(T, p.sim, p.sim.s + 2, 0);
  p.cam.hs = p.sim.h;
  showBanner('Car reset', 900);
}

// gamepad fuori dalla guida: frecce o levetta per girare nello showroom, A sceglie, Start parte o mette in pausa,
// LB/RB cambiano colore; negli overlay le frecce spostano il fuoco fra i pulsanti, A preme, B torna indietro
const pad = { was: [], rep: 0 };
function padMenu(dt) {
  const g = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean)[0] : null;
  if (!g) return;
  const btn = (i) => !!(g.buttons[i] && g.buttons[i].pressed);
  const now = g.buttons.map((b) => b.pressed);
  const hit = (i) => btn(i) && !pad.was[i];
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  const dx = btn(15) || ax > 0.6 ? 1 : btn(14) || ax < -0.6 ? -1 : 0;
  const dy = btn(13) || ay > 0.6 ? 1 : btn(12) || ay < -0.6 ? -1 : 0;
  pad.rep -= dt;
  const move = (dx || dy) && pad.rep <= 0;
  if (move) pad.rep = pad.dir === `${dx}${dy}` ? 0.18 : 0.35;
  pad.dir = dx || dy ? `${dx}${dy}` : '';
  pad.was = now;
  const overlay = $('.overlay:not([hidden])');
  if (overlay) {
    const list = $$('button:not([hidden]):not(:disabled), input', overlay).filter((b) => b.offsetParent);
    if (move && list.length) {
      const k = list.indexOf(document.activeElement);
      list[(k + (dx || dy) + list.length) % list.length].focus();
    }
    if (hit(0)) { const b = list.includes(document.activeElement) ? document.activeElement : $('.btn--solid', overlay); if (b) b.click(); }
    if (hit(1) || hit(9)) { if (!$('.pause').hidden) setPause(false); else if (!$('.settings').hidden) closeSettings(); else if (!$('.board').hidden) $('.board').hidden = true; }
    return;
  }
  if (game.replay) { if (hit(0) || hit(1) || hit(9)) endReplay(); return; }
  if (game.state === 'menu') {
    if (hit(1)) { goBack(); return; }
    if (show.step === 'car') {
      if (move && dx) { garage.step(dx, focusChanged); ui.swoosh(); }
      if (hit(0) || hit(9)) confirmCar();
      if (hit(4) || hit(5)) {
        const sw = $$(`.swatches[data-p="${show.slot}"] .swatch`).filter((b) => !b.hidden);
        const k = sw.findIndex((b) => b.classList.contains('is-on'));
        if (sw.length) sw[(k + (hit(5) ? 1 : -1) + sw.length) % sw.length].click();
      }
      return;
    }
    // modalità e gara: croce o levetta tra le scelte, A conferma, Start parte
    const list = $$(`.step[data-step="${show.step}"] button`).filter((b) => b.offsetParent && !b.disabled);
    if (move && list.length) { const k = list.indexOf(document.activeElement); list[k < 0 ? 0 : (k + (dx || dy) + list.length) % list.length].focus(); }
    if (hit(0)) { const b = list.includes(document.activeElement) ? document.activeElement : show.step === 'mode' ? $('.mode.is-on') : $('.js-start'); if (b) b.click(); }
    if (hit(9) && show.step === 'race') $('.js-start').click();
    return;
  }
  if (hit(9) && game.state !== 'done') setPause(!game.paused);
}
window.addEventListener('gamepadconnected', (e) => { showBanner(`Gamepad ready · ${game.state === 'menu' ? 'Start to race' : 'drive on'}`, 1800); haptics.pulse(0.4, 120, e.gamepad.index); });

// impostazioni: volumi, qualità grafica, vibrazione; restano su questo dispositivo
/** Gradini di dettaglio: 0 tutto, 1 riflessi a un quarto, 2 niente riflessi né mosso, 3 anche senza ombre e antialias.
 *  Il numero di luci e di materiali non cambia mai, quindi nessuno shader si ricompila in gara. */
function setDetail(n, hi = false) {
  pipe.configure({
    samples: n > 2 ? 0 : touch || n > 0 ? 2 : 4, reflect: touch || n > 1 ? 0 : n ? 0.25 : hi ? 0.75 : 0.5,
    blur: touch || n > 1 ? 0 : 1, bloom: 1, rays: n > 2 ? 0 : 1,
  });
  key.shadow.intensity = n > 2 ? 0 : 1; renderer.shadowMap.autoUpdate = n < 3;
}
function applySettings(patch = {}) {
  if (Object.keys(patch).length) settings.set(patch);
  const st = settings.get();
  music.setVolume(st.music);
  ui.setVolume(st.sfx);
  EngineSound.setVolume(st.sfx, players.map((p) => p.sound));
  haptics.on = st.vibe;
  const dpr = window.devicePixelRatio || 1;
  if (st.quality === 'low') adaptive.setRange(0.5, 0.75);
  else if (st.quality === 'high') adaptive.setRange(Math.min(1, dpr), Math.min(2, dpr));
  else adaptive.setRange(touch ? 0.6 : 0.75, touch ? 1.25 : 1.5);
  const low = st.quality === 'low';
  setDetail(low ? 3 : 0, st.quality === 'high');
  smoke.scale = low ? 0.4 : touch ? 0.6 : 1;
  $('.js-autogas').checked = st.autoGas !== false;
  $('.js-autogas-row').hidden = !touch;
  document.documentElement.classList.toggle('is-autogas', touch && st.autoGas !== false);
  $('.js-vol-music').value = Math.round(st.music * 100);
  $('.js-vol-sfx').value = Math.round(st.sfx * 100);
  $('.js-vibe').checked = st.vibe;
  $$('.chips[data-group="quality"] .chip').forEach((c) => { const on = c.dataset.v === st.quality; c.classList.toggle('is-on', on); c.setAttribute('aria-checked', String(on)); });
}
function closeSettings() { $('.settings').hidden = true; $('.js-settings').focus(); }
$('.js-settings').addEventListener('click', () => { $('.settings').hidden = false; $('.js-vol-music').focus(); });
$('.js-settings-close').addEventListener('click', closeSettings);
$('.js-settings-reset').addEventListener('click', () => { prefs.clear(); showBanner('Choices forgotten', 1200); });
$('.js-vol-music').addEventListener('input', (e) => applySettings({ music: e.target.value / 100 }));
$('.js-vol-sfx').addEventListener('input', (e) => applySettings({ sfx: e.target.value / 100 }));
$('.js-vibe').addEventListener('change', (e) => { applySettings({ vibe: e.target.checked }); if (e.target.checked) haptics.pulse(0.5, 80); });
$('.js-autogas').addEventListener('change', (e) => applySettings({ autoGas: e.target.checked }));
applySettings();

// ---------------------------------------------------------------------------------------------
// Partenza, giri, arrivo
// ---------------------------------------------------------------------------------------------
const lightsEl = $$('.lights i');
function setLights(n) {
  track.setStartLights(n);
  lightsEl.forEach((el, k) => el.classList.toggle('is-on', k < n));
}
const beep = (f, d) => players[0].sound.beep(f, d);

function stepRace(dt) {
  if (game.state === 'grid') {
    game.camBlend = Math.min(1, game.camBlend + dt / 2.3);   // dalla ripresa davanti alla griglia alla propria auto
    if (game.camBlend >= 1) { game.state = 'countdown'; game.cdT = 0; }
  }
  if (game.state === 'countdown') {
    game.cdT += dt;
    // un semaforo al secondo; poi una pausa casuale e si spengono tutti insieme
    const n = Math.min(5, Math.floor(game.cdT / 0.62));
    if (n !== game.lights && n > 0) { game.lights = n; setLights(n); beep(440, 0.16); if (n === 5) game.goAt = game.cdT + 0.5 + (game.goRand ?? Math.random()) * 0.8; }
    if (game.lights === 5 && game.cdT >= game.goAt) {
      game.state = 'race'; game.raceT = 0; setLights(0); beep(880, 0.4);
      players.forEach((p) => { p.sim.held = false; });
      showBanner('Go!', 900);
      setTimeout(() => { if (game.state !== 'menu') $('.lights').hidden = true; }, 900);
    }
  }
  // anche dopo l'arrivo del primo si continua a contare: l'altro può ancora tagliare il traguardo
  if (game.state !== 'race' && game.state !== 'done') return;
  game.raceT += dt;
  const field = racers();
  for (const p of field) {
    if (p.kind === 'remote') { applyRemoteRace(p); continue; }
    if (p.finished) continue;
    const s = p.sim.s;
    // passaggio sul traguardo in avanti (o all'indietro: il giro si toglie)
    if (p.last > L - 150 && s < 150) {
      p.lap++;
      if (p.lap >= 1) {
        const lt = game.raceT - p.lapStart;
        p.times.push(lt);
        if (lt < p.best) p.best = lt;
        // giro del pilota principale: distacco dal suo record e nuovo fantasma
        if (p === players[me()] && p.kind === 'human') {
          const d = ghost.lapDone(lt, p.carKey);
          if (p.lap < cfg.laps) showBanner(d === null ? `Lap ${fmt(lt)}` : `Lap ${fmt(lt)}  ${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`, 1600);
          if (!p.lapHit) { ach.unlock('cleanLap'); play.cleanLap(p); }
        }
      }
      p.lapStart = game.raceT;
      p.lapHit = false;
      if (p === players[me()] && p.kind === 'human') ghost.lapStart(game.raceT);
      if (p.lap >= cfg.laps) finish(p);
      else if (p.lap === cfg.laps - 1 && !game.finalShown && cfg.laps > 1 && p.kind === 'human') { game.finalShown = true; showBanner('Final lap', 2000, 'final'); ui.alert(); haptics.pulse(0.5, [60, 60, 60], padOf(p)); }
    } else if (p.last < 150 && s > L - 150) p.lap--;
    p.last = s;
    p.progress = p.lap * L + s;
    // sorpassi del pilota principale
    if (p === players[me()] && p.kind === 'human' && cfg.mode !== 'duo') {
      if (p.prevPos && p.pos !== p.prevPos && game.raceT > 4 && !p.finished) showBanner(p.pos < p.prevPos ? `Overtake! P${p.pos}` : `Overtaken · P${p.pos}`, 900);
      p.prevPos = p.pos;
      if (Math.abs(p.sim.v) * 3.6 >= 250) ach.unlock('ton');
      if (p.sim.air) { p.airT = (p.airT || 0) + dt; if (p.airT > 1.5) ach.unlock('airtime'); } else p.airT = 0;
      ghost.sample(game.raceT, p.sim);
    }
    // contromano: la direzione dell'auto è opposta a quella della pista
    if (p.kind === 'human') {
      const i = p.sim.i;
      const dot = Math.cos(p.sim.h) * T.tx[i] - Math.sin(p.sim.h) * T.tz[i];
      p.wrong = dot < -0.3 && Math.abs(p.sim.v) > 2;
    }
  }
  for (const p of field) pitStop(p, dt);
  // classifica: chi ha finito prima, poi chi è più avanti
  const order = [...field].sort((a, b) => (a.finished && b.finished ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
  order.forEach((p, k) => { p.pos = k + 1; });
  // fine gara: arrivati entrambi, o 15 secondi dopo il primo (in singolo, appena arriva il giocatore umano)
  const all = field.every((p) => p.finished);
  const humanDone = cfg.mode === 'cpu' && players[0].finished && game.raceT - players[0].finishT > 3.5;   // si aspetta chi è a ruota
  // online: chi è uscito dalla stanza non va aspettato
  const gone = cfg.mode === 'online' && field.every((p) => p.finished || (p.kind === 'remote' && !net.present.has(p.netId)));
  if (gone && players[me()].finished && game.state === 'race') { game.state = 'done'; setTimeout(showResults, 1200); }
  if (all || humanDone || (game.firstFinish && game.raceT - game.firstFinish > 15)) {
    if (game.state === 'race') { game.state = 'done'; setTimeout(showResults, humanDone && !all ? 400 : 1600); }
  }
}

// box: fermi nella piazzola, la macchina si ripara in 6 secondi (8 se manca una ruota); col gas si riparte prima
const REPAIR = 6;
function pitStop(p, dt) {
  const c = p.sim;
  if (p.kind === 'remote') return;
  const need = c.damage > 0.01 || !!c.wheelOff;
  const still = inPitBay(T, c.s, c.lat) && Math.abs(c.v) < 3 && !c.air;
  if (still && need && !(p.input.throttle > 0.2 && p.repairT > 0.4)) {
    const total = REPAIR + (c.wheelOff ? 2 : 0);
    if (!p.repairT) { p.repairT = 0; if (p.kind === 'human') showBanner('Pit stop', 900); }
    const left = Math.max(dt, total - p.repairT);
    p.repairT += dt;
    const k = Math.min(1, dt / left);
    if (p.vis) p.vis.repair(k);
    c.damage *= 1 - k;
    c.v = 0;
    if (p.repairT >= total) {
      if (p.vis) p.vis.repair(1);
      c.damage = 0;
      if (c.wheelOff) { c.wheelOff = ''; c.wheelT = 0; }
      c.events.push('repaired');
      p.repairT = 0;
      if (p.kind === 'human') { showBanner('Repaired!', 1200); ach.unlock('pitcrew'); }
    }
    p.repairP = Math.min(1, p.repairT / total);
  } else { p.repairT = 0; p.repairP = 0; }
}

function finish(p) {
  p.finished = true; p.finishT = game.raceT;
  if (p === players[me()]) ghost.stop();
  if (p.kind === 'human' && cfg.mode !== 'duo') game.slow = 1;       // l'arrivo si guarda al rallentatore
  if (p.kind === 'human' && p.sim.damage > 0.8 && p.sim.wreckT <= 0) ach.unlock('survivor');
  if (!game.firstFinish) game.firstFinish = game.raceT;
  const rank = racers().filter((q) => q.finished).length, first = rank === 1;
  if (cfg.mode === 'duo') showBanner(`${p.name} ${first ? 'wins' : 'finishes'}`, 2200);
  else if (p.kind === 'human') { showBanner(first ? 'You win' : `Finish · P${rank}`, 2200); if (first && cfg.mode === 'cpu') ach.unlock('firstWin'); }
  else if (first) showBanner(`${p.name} finishes first`, 2000);
  beep(first ? 1046 : 660, 0.35);
  if (p.kind === 'human') { if (first) ui.jingle(); else ui.finish(); haptics.pulse(0.6, first ? [80, 50, 80, 50, 200] : 150, padOf(p)); }
}

const fmt = (t) => {
  if (!isFinite(t)) return '—';
  // si arrotonda prima di separare minuti e secondi: 69,999 diventava 1:010.00
  const c = Math.round(t * 100), m = Math.floor(c / 6000), s = (c - m * 6000) / 100;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
};
const suffix = (n) => (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

function showResults() {
  if (game.state === 'menu') return;
  const order = [...racers()].sort((a, b) => (a.finished && b.finished ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
  const rows = $('.js-res-rows');
  rows.innerHTML = '';
  order.forEach((p, k) => {
    const tr = document.createElement('tr');
    const cells = [`${k + 1}`, '', p.finished ? fmt(p.finishT) : 'Not finished', fmt(p.best)];
    cells.forEach((c, j) => {
      const td = document.createElement('td');
      if (j === 1) {
        const dot = document.createElement('span'); dot.className = 'res-dot'; dot.style.background = PAINT[p.i].css;
        td.append(dot, document.createTextNode(p.name));
      } else td.textContent = c;
      tr.append(td);
    });
    rows.append(tr);
  });
  const winner = order[0];
  // podio: i primi tre con il colore e l'auto
  const pod = $('.js-podium');
  pod.innerHTML = '';
  if (order.length > 1) order.slice(0, 3).forEach((p, k) => {
    const li = document.createElement('li');
    const who = document.createElement('span'); who.className = 'podium__who';
    who.textContent = p.name;
    const car = document.createElement('small'); car.textContent = carName(p.carKey); who.append(car);
    const step = document.createElement('span'); step.className = 'podium__step'; step.style.setProperty('--c', PAINT[p.i].css); step.textContent = String(k + 1);
    li.append(who, step); pod.append(li);
  });
  const iWon = winner.kind === 'human' && (cfg.mode !== 'online' || winner.i === net.me);
  if (iWon) confetti($('.confetti'), [PAINT[winner.i].css, '#f3f2ee', '#ffcf5a', '#ff304f', '#2438d9']);
  $('.js-replay').hidden = replay.duration < 2;
  $('.js-res-title').textContent = cfg.mode !== 'duo' && winner.kind === 'human' ? 'You win' : `${winner.name} wins`;
  // miglior giro di sempre su questo dispositivo
  const best = Math.min(...racers().filter((p) => p.kind === 'human').map((p) => p.best));
  let note = '';
  try {
    const prev = parseFloat(localStorage.getItem(BEST_KEY));
    if (isFinite(best) && (!isFinite(prev) || best < prev)) { localStorage.setItem(BEST_KEY, String(best)); note = `New best lap on this device: ${fmt(best)}`; }
    else if (isFinite(prev)) note = `Best lap on this device: ${fmt(prev)}`;
  } catch (e) { /* localStorage non disponibile */ }
  $('.js-res-note').textContent = note;
  const mineP = players[me()];
  const dEl = $('.js-res-delta');
  dEl.hidden = !(mineP.kind === 'human' && mineP.times.length);
  if (!dEl.hidden) dEl.textContent = `Laps: ${mineP.times.map(fmt).join(' · ')}${mineP.wrecks ? ` · wrecked ${mineP.wrecks}×` : ''}`;
  fillReport(mineP);
  setupPost();
  $('.results').hidden = false;
  $('.js-again').focus({ preventScroll: true });
  $('.results .card').scrollTop = 0; $('.results').scrollTop = 0;
}

// ---------------------------------------------------------------------------------------------
// Classifica globale: dopo la gara chi ha guidato può pubblicare il suo miglior giro (anche dal telefono)
// ---------------------------------------------------------------------------------------------
const lb = { rec: null, sent: false };
function lbRow(r, k, mineName) {
  const li = document.createElement('li');
  if (mineName && r.name.toLowerCase() === mineName.toLowerCase()) li.className = 'is-me';
  const pos = document.createElement('span'); pos.className = 'lb__pos'; pos.textContent = String(k + 1);
  const nm = document.createElement('span'); nm.className = 'lb__name'; nm.textContent = r.name;
  const car = document.createElement('span'); car.className = 'lb__car'; car.textContent = carName(r.car) + (r.device === 'mobile' ? ' · phone' : '');
  const tm = document.createElement('span'); tm.className = 'lb__time'; tm.textContent = fmt(r.best_lap_ms / 1000);
  li.append(pos, nm, car, tm);
  return li;
}
async function fillBoard(list, status, mineName, limit = 10) {
  status.textContent = 'Loading the leaderboard…';
  try {
    const rows = await fetchTop(50);
    list.innerHTML = '';
    rows.slice(0, limit).forEach((r, k) => list.append(lbRow(r, k, mineName)));
    const me = mineName ? rows.findIndex((r) => r.name.toLowerCase() === mineName.toLowerCase()) : -1;
    if (me >= limit) { const gap = document.createElement('li'); gap.className = 'lb__gap'; gap.textContent = '…'; list.append(gap, lbRow(rows[me], me, mineName)); }
    status.textContent = rows.length ? '' : 'No laps yet: be the first.';
    return { rows, me };
  } catch (e) {
    console.warn(e);
    status.textContent = 'The leaderboard is not reachable right now.';
    return { rows: [], me: -1 };
  }
}
function setupPost() {
  const form = $('.js-lb-post');
  const human = racers().find((p) => p.kind === 'human' && isFinite(p.best) && cfg.mode !== 'duo') || (cfg.mode === 'duo' ? [...racers()].sort((a, b) => a.best - b.best).find((p) => isFinite(p.best)) : null);
  $('.js-lb-res').hidden = true;
  if (!lbAvailable() || !human || human.best < 20) { form.hidden = true; lb.rec = null; return; }
  lb.sent = false;
  lb.rec = {
    car: human.carKey, mode: cfg.mode, laps: cfg.laps, best_lap_ms: Math.round(human.best * 1000),
    race_ms: human.finished ? Math.round(human.finishT * 1000) : null, device: touch ? 'mobile' : 'desktop',
  };
  $('.js-lb-lap').textContent = fmt(human.best);
  $('.js-lb-car').textContent = carName(human.carKey) + (cfg.mode === 'duo' ? ` · ${human.name}` : '');
  try { $('#lb-name').value = localStorage.getItem(NAME_KEY) || ''; } catch (e) { /* niente */ }
  $('.js-lb-status').textContent = 'Only the name you type is stored, with your lap and car.';
  $('.js-lb-send').disabled = false;
  form.hidden = false;
}
$('.js-lb-post').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!lb.rec || lb.sent) return;
  const name = cleanName($('#lb-name').value);
  const st = $('.js-lb-status');
  if (!validName(name)) { st.textContent = 'Use 2 to 16 letters, numbers, spaces, dots or dashes.'; $('#lb-name').focus(); return; }
  try { localStorage.setItem(NAME_KEY, name); } catch (err) { /* niente */ }
  $('.js-lb-send').disabled = true;
  st.textContent = 'Posting…';
  try {
    await submitScore({ ...lb.rec, name });
    lb.sent = true;
    ach.unlock('world');
    const { me } = await fillBoard($('.js-lb-list'), st, name, 5);
    $('.js-lb-res').hidden = false;
    st.textContent = me >= 0 ? `You are #${me + 1} in the world${me === 0 ? '. Fastest lap on the planet!' : '.'}` : 'Lap posted.';
  } catch (err) {
    console.warn(err);
    $('.js-lb-send').disabled = false;
    st.textContent = 'Could not post the lap. Try again in a moment.';
  }
});
// condividi: il tempo e il link al gioco (menu di condivisione del telefono, altrimenti negli appunti)
$('.js-share').addEventListener('click', async (e) => {
  const p = players[me()];
  const text = isFinite(p.best) ? `I did a ${fmt(p.best)} lap at Two Buttons Race. Beat that:` : 'Race me at Two Buttons Race:';
  const url = `${location.origin}${location.pathname}`;
  const b = e.currentTarget;
  try {
    if (navigator.share) await navigator.share({ title: 'Two Buttons Race', text, url });
    else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Link copied'; setTimeout(() => { b.textContent = 'Share'; }, 2000); }
  } catch (err) { /* annullato */ }
});
$('.js-board').addEventListener('click', () => {
  $('.board').hidden = false;
  let mine = '';
  try { mine = localStorage.getItem(NAME_KEY) || ''; } catch (e) { /* niente */ }
  fillBoard($('.js-board-list'), $('.js-board-status'), mine, 15);
  $('.js-board-close').focus();
});
$('.js-board-close').addEventListener('click', () => { $('.board').hidden = true; $('.js-board').focus(); });
if (!lbAvailable()) $('.js-board').hidden = true;
// legenda degli oggetti nel menu
$('.js-items-list').innerHTML = '';
for (const [k, I] of Object.entries(ITEMS)) {
  const li = document.createElement('li');
  const ic = document.createElement('span'); ic.className = 'items__icon'; ic.textContent = I.icon; ic.style.setProperty('--item', I.color);
  const tx = document.createElement('span'); tx.innerHTML = '<b></b> '; tx.querySelector('b').textContent = I.name; tx.append(document.createTextNode(I.desc));
  li.append(ic, tx); li.dataset.item = k;
  $('.js-items-list').append(li);
}

let bannerT = null;
function showBanner(msg, ms = 1200, kind = '') {
  const b = $('.banner');
  b.textContent = msg; b.hidden = false;
  b.classList.toggle('is-final', kind === 'final' || kind === 'red');
  b.classList.toggle('is-blue', kind === 'blue');
  gsap.fromTo(b, { autoAlpha: 0, y: -10, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'back.out(2)' });
  clearTimeout(bannerT);
  bannerT = setTimeout(hideBanner, ms);
}
function hideBanner() { const b = $('.banner'); gsap.to(b, { autoAlpha: 0, duration: 0.25, onComplete: () => { b.hidden = true; } }); }

// ---------------------------------------------------------------------------------------------
// HUD e minimappa
// ---------------------------------------------------------------------------------------------
let hudT = 0;
function updateHud(dt) {
  hudT -= dt;
  const slow = hudT <= 0;
  if (slow) hudT = 1 / 15;
  for (const p of players) {
    if (p.hud.hidden) continue;
    const c = p.sim;
    $('.js-charge', p.hud).style.transform = `scaleX(${c.charge.toFixed(3)})`;
    p.hud.classList.toggle('is-boost', c.boost);
    // contagiri: arco riempito fino al regime, rosso vicino al limitatore
    const rpmN = Math.max(0, Math.min(1, ((c.rpm || 850) - 850) / (6900 - 850)));
    $('.js-rev', p.hud).style.strokeDasharray = `${(rpmN * 100).toFixed(1)} 100`;
    p.hud.classList.toggle('is-redline', rpmN > 0.9);
    if (!slow) continue;
    $('.js-of', p.hud).textContent = `/${cfg.n}`;
    hudGap(p);
    $('.js-kmh', p.hud).textContent = Math.round(Math.abs(c.v) * 3.6);
    $('.js-gear', p.hud).textContent = c.gear === -1 ? 'R' : c.gear === 0 ? 'N' : c.gear;
    $('.js-pos', p.hud).textContent = p.pos;
    $('.js-suffix', p.hud).textContent = suffix(p.pos);
    $('.js-lap', p.hud).textContent = Math.max(1, Math.min(cfg.laps, p.lap + 1));
    const t = game.state === 'race' || game.state === 'done' ? (p.finished ? p.finishT : game.raceT) : 0;
    $('.js-time', p.hud).textContent = fmt(t);
    $('.hud__wrong', p.hud).hidden = !p.wrong;
    const itEl = $('.hud__item', p.hud);
    itEl.hidden = !p.item;
    if (p.item) {
      const I = ITEMS[p.item];
      $('.js-item', p.hud).textContent = p.item === 'nitro' ? `Nitro x${p.nitroLeft || 3}` : I.name;
      $('.js-item-icon', p.hud).style.setProperty('--item', I.color);
      $('.js-item-icon', p.hud).textContent = I.icon;
      $('.js-item-desc', p.hud).textContent = I.desc;
      $('.js-item-key', p.hud).textContent = touch ? 'Tap ITEM' : cfg.mode === 'duo' && p.i === 1 ? 'Press /' : cfg.mode === 'duo' ? 'Press E' : 'Press E';
    }
    const dmg = Math.min(1, c.damage);
    $('.js-dmg', p.hud).style.transform = `scaleX(${dmg.toFixed(3)})`;
    $('.hud__dmg', p.hud).classList.toggle('is-high', dmg > 0.7);
    $('.js-dmg-label', p.hud).textContent = c.wreckT > 0 ? 'Wrecked' : dmg > 0.7 ? 'Critical: pit lane!' : 'Damage';
    const rep = $('.hud__repair', p.hud);
    rep.hidden = !p.repairP;
    if (p.repairP) $('.js-repair', p.hud).style.transform = `scaleX(${p.repairP.toFixed(3)})`;
  }
}

// distacco dall'auto davanti (o, se si è primi, da quella dietro), stimato con la velocità; giro migliore
function hudGap(p) {
  const gap = $('.js-gap', p.hud), best = $('.js-best', p.hud);
  best.textContent = isFinite(p.best) ? `Best ${fmt(p.best)}` : '';
  const racing = game.state === 'race' && !p.finished && cfg.n > 1;
  const order = racing ? [...racers()].sort((a, b) => a.pos - b.pos) : [];
  const other = p.pos > 1 ? order[p.pos - 2] : order[1];
  if (!other || other.finished) { gap.textContent = ''; return; }
  const sec = Math.abs(other.progress - p.progress) / Math.max(12, Math.abs(p.sim.v));
  gap.textContent = p.pos > 1 ? `P${other.pos} +${sec.toFixed(1)}s` : `Lead +${sec.toFixed(1)}s`;
  gap.className = `js-gap ${p.pos > 1 ? 'is-behind' : 'is-ahead'}`;
}

const mini = $('.minimap');
const mctx = mini.getContext('2d');
let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
for (let i = 0; i < T.N; i++) { minX = Math.min(minX, T.x[i]); maxX = Math.max(maxX, T.x[i]); minZ = Math.min(minZ, T.z[i]); maxZ = Math.max(maxZ, T.z[i]); }
function drawMinimap() {
  if (mini.hidden) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = mini.clientWidth, H = mini.clientHeight;
  if (mini.width !== Math.round(W * dpr)) { mini.width = Math.round(W * dpr); mini.height = Math.round(H * dpr); }
  const pad = 12;
  const k = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
  const ox = (W - (maxX - minX) * k) / 2, oz = (H - (maxZ - minZ) * k) / 2;
  const X = (x) => (ox + (x - minX) * k) * dpr, Z = (z) => (oz + (z - minZ) * k) * dpr;
  mctx.clearRect(0, 0, mini.width, mini.height);
  mctx.lineJoin = 'round';
  mctx.beginPath();
  for (let i = 0; i <= T.N; i += 3) { const j = i % T.N; i ? mctx.lineTo(X(T.x[j]), Z(T.z[j])) : mctx.moveTo(X(T.x[j]), Z(T.z[j])); }
  mctx.closePath();
  mctx.strokeStyle = 'rgba(243,242,238,.28)'; mctx.lineWidth = 5 * dpr; mctx.stroke();
  mctx.strokeStyle = 'rgba(243,242,238,.75)'; mctx.lineWidth = 1.5 * dpr; mctx.stroke();
  // imprevisto annunciato o in corso: tratto ambra che lampeggia
  const hz = hazards.span;
  if (hz && (!hz.warn || Math.sin(performance.now() / 90) > 0)) {
    mctx.beginPath();
    for (let s = hz.s0; s <= hz.s1; s += 4) { pointAt(T, s, 0, tmpP); s === hz.s0 ? mctx.moveTo(X(tmpP.x), Z(tmpP.z)) : mctx.lineTo(X(tmpP.x), Z(tmpP.z)); }
    mctx.strokeStyle = '#ffb000'; mctx.lineWidth = 5 * dpr; mctx.lineCap = 'round'; mctx.stroke();
  }
  // traguardo
  mctx.fillStyle = '#f3f2ee';
  mctx.fillRect(X(T.x[0]) - 1 * dpr, Z(T.z[0]) - 5 * dpr, 2 * dpr, 10 * dpr);
  // auto: la seconda sotto, la prima sopra
  [...racers()].reverse().forEach((p) => {
    mctx.beginPath();
    mctx.arc(X(p.sim.x), Z(p.sim.z), 4.5 * dpr, 0, Math.PI * 2);
    mctx.fillStyle = PAINT[p.i].css; mctx.fill();
    mctx.strokeStyle = '#f3f2ee'; mctx.lineWidth = 1.5 * dpr; mctx.stroke();
  });
}

// ---------------------------------------------------------------------------------------------
// Telecamere
// ---------------------------------------------------------------------------------------------
const CAMS = [
  { back: 6.6, up: 2.3, ahead: 4, lookUp: 1.0, fov: 60, lag: 6 },   // inseguimento
  { back: 10.5, up: 3.8, ahead: 6, lookUp: 0.8, fov: 56, lag: 4.5 }, // lontana
  { back: -0.6, up: 1.18, ahead: 24, lookUp: 0.9, fov: 72, lag: 30 }, // cofano
];
const menuCam = { s: L - 140, pos: new THREE.Vector3(), look: new THREE.Vector3(), from: new THREE.Vector3(), fromLook: new THREE.Vector3(), init: false };
const tmpP = {}, tmpQ = {};
const v3 = new THREE.Vector3(), v3b = new THREE.Vector3();

function updateMenuCam(dt) {
  // in garage: la camera oscilla davanti alle pedane
  garage.camera(performance.now() / 1000, window.innerWidth / window.innerHeight, v3, v3b);
  const k = menuCam.init ? 1 - Math.exp(-dt * 1.5) : 1;
  menuCam.pos.lerp(v3, k); menuCam.look.lerp(v3b, k);
  menuCam.init = true;
}

function chaseCam(p, cam, dt) {
  const C = CAMS[p.cam.mode];
  const c = p.sim;
  // la camera segue la direzione dell'auto con un po' di ritardo: in curva si vede il fianco
  let d = c.h - p.cam.hs; d = Math.atan2(Math.sin(d), Math.cos(d));
  p.cam.hs += d * Math.min(1, dt * C.lag);
  if (c.v < -0.5) p.cam.hs = c.h;
  const fx = Math.cos(p.cam.hs), fz = -Math.sin(p.cam.hs);
  const hx = Math.cos(c.h), hz = -Math.sin(c.h);
  v3.set(c.x - fx * C.back, C.up, c.z - fz * C.back);
  v3b.set(c.x + hx * C.ahead, C.lookUp, c.z + hz * C.ahead);
  p.cam.pos.copy(v3); p.cam.look.copy(v3b);
  // tremolio: velocità alta, urti, erba
  p.cam.shake = Math.max(0, p.cam.shake - dt * 2.5);
  const sp = Math.min(1, Math.abs(c.v) / 70);
  const sh = 0.012 * sp * sp + p.cam.shake * 0.25 + (c.off ? 0.03 * sp : 0);
  const t = performance.now() / 1000;
  p.cam.pos.x += Math.sin(t * 37 + p.i) * sh; p.cam.pos.y += Math.sin(t * 43) * sh;
  const fov = C.fov + sp * 10 + (c.boost ? 6 : 0);
  cam.fov += (fov - cam.fov) * Math.min(1, dt * 4);
  // dal menu alla gara: transizione morbida dalla ripresa aerea
  const b = game.camBlend < 1 ? gsap.parseEase('power2.inOut')(game.camBlend) : 1;
  const from = game.intro || menuCam;
  cam.position.lerpVectors(from.pos, p.cam.pos, b);
  cam.position.y += Math.sin(Math.PI * b) * 2.2;   // arco sopra le auto
  v3.lerpVectors(from.look, p.cam.look, b);
  cam.lookAt(v3);
}

// ---------------------------------------------------------------------------------------------
// Suono e effetti per auto
// ---------------------------------------------------------------------------------------------
function updateSound(p, listener, right) {
  const c = p.sim, s = p.sound;
  const kmh = Math.abs(c.v) * 3.6;
  // in garage, dopo un cambio d'auto o di colore: una sgasata
  const rv = p.revT > 0 ? Math.sin(Math.PI * (1 - p.revT)) : 0;
  s.set({ rpm: c.rpm + rv * 5200, load: rv > 0 ? rv : (c.want ? c.throttle : 0), speed: kmh });
  s.setTurbo(c.spool, c.boost);
  s.squeal(game.state === 'menu' ? 0 : Math.max(c.burn, c.slide * Math.min(1, kmh / 40), c.off ? 0 : 0));
  if (cfg.mode === 'duo' && game.state !== 'menu') s.setMix(0.8, p.i === 0 ? -0.55 : 0.55);
  // nel garage i motori tacciono (suona la colonna sonora): si sentono solo nella sgasata dopo un cambio
  else if (game.state === 'menu') s.setMix(rv > 0 ? 0.6 : 0, 0);
  else if (p.kind === 'human') s.setMix(1, 0);
  else {
    // auto del computer: volume e posizione stereo rispetto al giocatore
    const dx = c.x - listener.x, dz = c.z - listener.z, d = Math.hypot(dx, dz);
    const vol = Math.max(0.05, Math.min(0.9, 1 - d / 140)) * 0.85;
    const pan = d > 1 ? Math.max(-0.8, Math.min(0.8, (dx * right.x + dz * right.z) / d)) : 0;
    s.setMix(vol, pan);
  }
}

// auto distrutta: esplosione, pezzi che volano, telecamera che trema, messaggio grande
function wreckFx(p) {
  if (p.vis) { const q = p.vis.group.position.clone().setY(0.8); smoke.burst(26, q, { kind: 4, spread: 5, up: 6, size: 1.5, grow: 1.6, life: 0.7, alpha: 0.8, color: '#ff7a1a' }); smoke.burst(140, q, { kind: 1, spread: 12, up: 14, size: 0.05, life: 1.4 }); smoke.burst(40, q, { kind: 2, spread: 7, up: 10, size: 0.16, life: 2, color: '#15161a' }); }
  const c = p.sim;
  p.sound.crash(); setTimeout(() => p.sound.crash(), 180);
  if (p.vis) { p.vis.explode(Math.abs(c.v)); power.boom(p.vis.group.position.clone().setY(1), 2.2); }
  if (p.kind !== 'remote') p.cam.shake = 1.2;
  if (p.kind === 'human') {
    showBanner(c.why === 'landing' ? 'Wrecked! Land it straight next time' : 'Wrecked! Too much damage', 2200);
    if (p.kind === 'human') haptics.pulse(1, [80, 40, 160], padOf(p));
    p.wrecks = (p.wrecks || 0) + 1;
    ach.unlock('totaled');
  }
}

/** raccolta di un oggetto: scheda grande con icona, nome, effetto e tasto */
function itemToast(p, item) {
  const I = ITEMS[item];
  if (cfg.mode === 'duo') { showBanner(`${p.name}: ${I.name}`, 1200); return; }
  // la scheda dell'oggetto sta già nell'HUD: qui le si dà un colpo d'occhio, senza coprire la pista
  const el = $('.hud__item', p.hud);
  $('.hint').hidden = true;
  requestAnimationFrame(() => gsap.fromTo(el, { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'scale' }));
}

function handleEvents(p, t) {
  const c = p.sim;
  // nella dimostrazione dietro al menu le auto corrono mute
  if (attract.on) { c.events.length = 0; if (p.vis && c.boost) p.vis.flames.sustain(1, t); if (c.impact) { play.impact(p, c.impact); c.impact = null; } c.damage = 0; c.hitWall = c.hitCar = c.landed = 0; return; }
  for (const e of c.events) {
    if (e === 'mini1' || e === 'mini2') { p.sound.boostKick(); if (p.vis) p.vis.flames.burst(0, 'boost', 1); if (p.kind === 'human') haptics.pulse(0.5, 60, padOf(p)); }
    if (e === 'shift') p.sound.shift();
    if (e === 'pop') { const d = p.sound.pop(); if (p.vis) d.forEach((x) => p.vis.flames.burst(x, 'pop', 1)); }
    if (e === 'blowoff') p.sound.blowOff(Math.min(1, c.spool * 1.2));
    if (e === 'repaired' && p.vis && p.kind === 'remote') p.vis.repair(1);
    if (e === 'wheeloff') { p.sound.crash(); if (p.kind === 'human') showBanner('Lost a wheel!', 1500); }
    if (e === 'wreck') wreckFx(p);
    if (e === 'respawn' && p.kind !== 'remote') { resetSim(T, c, c.s + 6, 0); c.damage = 0; c.wheelOff = ''; p.cam.hs = c.h; if (p.vis) p.vis.restore(); if (p.kind === 'human') showBanner('Back in the race', 1000); }
    if (e === 'respawn' && p.kind === 'remote' && p.vis) p.vis.restore();
  }
  c.events.length = 0;
  if (c.boost && !p.boostWas) { p.sound.boostKick(); if (p.kind === 'human') haptics.pulse(0.35, 70, padOf(p)); }
  p.boostWas = c.boost;
  if (p.vis && c.boost) p.vis.flames.sustain(1, t);
  const hit = Math.max(c.hitWall, c.hitCar);
  if (hit > 0.15) {
    play.hit(p, hit);
    p.sound.crash();
    p.cam.shake = Math.max(p.cam.shake, hit);
    if (p.kind === 'human') haptics.pulse(Math.min(1, 0.3 + hit), 30 + hit * 60, padOf(p));
  }
  c.hitWall = 0; c.hitCar = 0;
  // ammaccature e incidenti esagerati
  if (c.impact) {
    if (p.vis) p.vis.dent(c.impact);
    play.impact(p, c.impact);
    p.lapHit = true;
    c.damage = Math.min(1, c.damage + c.impact.str * 0.22);
    if (cfg.mode === 'online' && p.kind === 'human') net.imps.push(c.impact);
    c.impact = null;
  }
  if (c.landed > 0.25) { p.sound.crash(); p.cam.shake = Math.max(p.cam.shake, c.landed * 0.8); }
  c.landed = 0;
  // auto rovinata: fumo dal cofano, sopra l'80% anche fiamme; il relitto brucia
  if (p.vis && c.damage > 0.4 && Math.random() < c.damage * 0.45) {
    smoke.emit(p.vis.group.localToWorld(v3.set(1.2, 1.1, 0)), { size: 0.5, grow: 2.6, life: 1.4, alpha: 0.12 + c.damage * 0.18, color: c.damage > 0.75 ? '#2a2a2e' : '#55565c', vel: [0, 1.4, 0] });
  }
  if (p.vis && (c.damage > 0.78 || c.wreckT > 0) && Math.random() < (c.wreckT > 0 ? 0.9 : 0.4)) {
    const w = p.vis.group.localToWorld(v3.set(0.9 + Math.random() * 0.8, c.wreckT > 0 ? 0.6 : 1.0, (Math.random() - 0.5) * 1.2));
    smoke.emit(w, { kind: 4, size: 0.8, grow: 1.2, life: 0.6, alpha: 0.75, color: Math.random() < 0.5 ? '#ff7a1a' : '#ffc23a', vel: [0, 2.4, 0] });
    if (c.wreckT > 0 && Math.random() < 0.5) smoke.emit(w, { size: 1.2, grow: 3, life: 2.2, alpha: 0.35, color: '#1d1d21', vel: [0, 2.2, 0] });
  }
  // fantasma: l'auto lampeggia
  if (p.vis) p.vis.group.visible = !(c.ghost > 0 && Math.sin(t * 28) > 0.2);
  // caduto nel vuoto: si riparte oltre il buco
  if (c.fall) { c.fall = 0; resetSim(T, c, c.s + 45, 0); p.cam.hs = c.h; if (p.kind === 'human') showBanner('Into the void!', 1300); }
}

// ---------------------------------------------------------------------------------------------
// Ciclo
// ---------------------------------------------------------------------------------------------
// oggetto in mano: tasto E (P2: /), pulsante Item sul telefono, tasto X/B del gamepad; il computer lo usa da solo
function useItem(p) {
  if (!p || !p.item || game.state !== 'race' || game.paused || p.kind === 'remote') return;
  const info = power.use(p, racers());
  if (info && cfg.mode === 'online' && net.conn) net.conn.send({ t: 'item', ...info });
}
function cpuItems(p, dt) {
  if (p.kind !== 'cpu' || !p.item) { p.itemT = 0; return; }
  p.itemT = (p.itemT || 0) + dt;
  const ahead = racers().some((o) => o !== p && o.progress > p.progress && o.progress - p.progress < 250);
  const hurt = p.item === 'hotfix' && p.sim.damage > 0.3;
  if ((p.item === 'missile' && ahead && p.itemT > 1) || hurt || (p.item !== 'missile' && p.item !== 'hotfix' && p.itemT > 1.5 + Math.random() * 3) || p.itemT > 9) useItem(p);
}
const padWas = [false, false, false, false];

// ---------------------------------------------------------------------------------------------
// Modalità foto: tasto F o pulsante Photo. Gioco fermo, camera libera intorno all'auto, foto con il logo
// ---------------------------------------------------------------------------------------------
const photo = { on: false, yaw: 0, pitch: 0.25, dist: 7, drag: null };
function setPhoto(on) {
  if (on === photo.on || (on && game.state !== 'race' && game.state !== 'done')) return;
  photo.on = on;
  document.documentElement.classList.toggle('is-photo', on);
  $('.photobar').hidden = !on;
  players.forEach((p) => p.sound.suspend(on || game.paused));
  if (on) {
    const c = players[me()].sim;
    photo.yaw = -(c.h + c.drift) + Math.PI * 0.8; photo.pitch = 0.22; photo.dist = 7;
    $('.js-photo-save').focus();
  }
}
function photoCam(dt) {
  const g = players[me()].vis.group.position;
  if (!photo.drag) photo.yaw += dt * 0.12;
  const cp = Math.cos(photo.pitch);
  camA.position.set(g.x + Math.cos(photo.yaw) * cp * photo.dist, g.y + 0.6 + Math.sin(photo.pitch) * photo.dist, g.z + Math.sin(photo.yaw) * cp * photo.dist);
  camA.lookAt(g.x, g.y + 0.7, g.z);
  camA.fov += (45 - camA.fov) * 0.2;
}
$('.js-photo').addEventListener('click', (e) => { setPhoto(true); e.currentTarget.blur(); });
$('.js-photo-exit').addEventListener('click', () => setPhoto(false));
$('.js-photo-save').addEventListener('click', () => {
  render(false);   // il disegno va letto subito dopo il render, nello stesso compito
  const url = snapshot(renderer.domElement, logoImg);
  const a = document.createElement('a');
  a.href = url; a.download = 'two-buttons-race.jpg';
  document.body.append(a); a.click(); a.remove();
  ach.unlock('photo');
  showBanner('Photo saved', 1000);
});
{
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { if (photo.on) photo.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  window.addEventListener('pointermove', (e) => {
    if (!photo.drag || e.pointerId !== photo.drag.id) return;
    photo.yaw += (e.clientX - photo.drag.x) * 0.008;
    photo.pitch = Math.max(0.03, Math.min(1.2, photo.pitch + (e.clientY - photo.drag.y) * 0.005));
    photo.drag.x = e.clientX; photo.drag.y = e.clientY;
  });
  window.addEventListener('pointerup', () => { photo.drag = null; });
  cv.addEventListener('wheel', (e) => { if (photo.on) { photo.dist = Math.max(3.5, Math.min(18, photo.dist * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); } }, { passive: false });
}

// ---------------------------------------------------------------------------------------------
// Dimostrazione dietro al menu iniziale: quattro auto guidate dal computer, riprese da bordo pista, mondi che cambiano
// ---------------------------------------------------------------------------------------------
const camPrev = new THREE.Vector3(), camVel = new THREE.Vector3(), flash = { k: 0 };
const pressEl = $('.press');
function pressFlash(red) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  flash.k = 0.16; gsap.to(flash, { k: 0, duration: 0.5, ease: 'power2.out', overwrite: true });
  if (game.state === 'menu') return;
  pressEl.style.setProperty('--c', red ? '#ff304f' : '#2438d9');
  gsap.fromTo(pressEl, { opacity: 0.75 }, { opacity: 0, duration: 0.9, ease: 'power2.out', overwrite: true });
}
function startAttract() {
  if (racers().some((p) => !p.vis) || players.some((p) => !p.vis)) { modelReady.then(() => { if (show.step === 'home' && game.state === 'menu' && !attract.on && players.every((p) => p.vis)) startAttract(); }); return; }
  cfg.n = 4;
  players.forEach((p, i) => {
    p.kind = 'cpu'; p.hud.hidden = true; p.finished = false; p.item = null;
    p.sim = createSim(T, L - 260 - i * 13, i % 2 ? 2.6 : -2.2, i * 3.1);
    Object.assign(p.sim, { held: false, v: 48, gear: 4 });
    p.progress = 0; p.cam.hs = p.sim.h; p.vis.restore(); p.vis.group.visible = true;
  });
  Object.assign(attract, { on: true, who: 0, shot: 0, shotT: 0, camS: null, worldT: 6.5, k: 0 });
  play.state.on = false;
  worlds.set('sunset'); skids.clear();
}
const TOUR = ['storm', 'winter', 'blueprint', 'night', 'sunset'];
function attractStep(dt) {
  attract.worldT -= dt;
  if (attract.worldT <= 0) {
    attract.worldT = 8.5;
    const f = players[attract.who].sim, k = TOUR[attract.k++ % TOUR.length], red = attract.k % 2 === 0;
    worlds.press(k, f.x + Math.cos(f.h) * 14, f.z - Math.sin(f.h) * 14, red ? [1, 0.06, 0.12] : [0.08, 0.18, 1]);
  }
}
function attractCam(dt) {
  const A = attract; A.shotT -= dt;
  if (A.shotT <= 0) { A.shot = (A.shot + 1) % 4; A.shotT = [6, 5, 5.5, 5][A.shot]; A.who = (A.who + 1) % 3; A.camS = null; A.side = -(A.side || 1); A.snap = true; }
  const c = players[A.who].sim, fx = Math.cos(c.h), fz = -Math.sin(c.h), lx = fz, lz = -fx;
  const P = v3, Q = v3b; let fov = 50;
  Q.set(c.x, (c.y || 0) + 0.8, c.z);
  if (A.shot === 1) {                                        // bordo pista, bassa
    if (A.camS == null) A.camS = c.s + 75;
    pointAt(T, A.camS, A.side * 8.6, tmpP); P.set(tmpP.x, 1.1, tmpP.z);
    const d = Math.hypot(c.x - P.x, c.z - P.z); fov = Math.max(20, Math.min(58, 760 / Math.max(9, d)));
    const past = ((c.s - A.camS + L * 1.5) % L) - L / 2; if (past > 45) A.shotT = 0;
  } else if (A.shot === 2) { P.set(c.x - fx * 7.4 + lx * A.side * 2.2, 1.5 + (c.y || 0), c.z - fz * 7.4 + lz * A.side * 2.2); Q.x += fx * 6; Q.z += fz * 6; fov = 62; }
  else if (A.shot === 3) { P.set(c.x + fx * 6.4 + lx * A.side * 2.6, 0.9 + (c.y || 0), c.z + fz * 6.4 + lz * A.side * 2.6); fov = 54; }
  else { P.set(c.x - fx * 13 + lx * A.side * 5, 7.5, c.z - fz * 13 + lz * A.side * 5); Q.x += fx * 9; Q.z += fz * 9; fov = 52; }
  const k = A.snap || A.shot === 1 ? 1 : Math.min(1, dt * 7);
  A.pos.lerp(P, k); A.look.lerp(Q, A.snap ? 1 : Math.min(1, dt * 14)); A.snap = false;
  camA.position.copy(A.pos); camA.lookAt(A.look);
  camA.fov += (fov - camA.fov) * Math.min(1, dt * 5);
}
$('.js-quick').addEventListener('click', () => {
  setMode('cpu'); cfg.rivals = 3; cfg.laps = 3; $$('.js-laps').forEach((e) => { e.textContent = '3'; });
  ui.select(); startRace({ quick: true });
});
$('.js-custom').addEventListener('click', async () => { ui.select(); await wipe(true); setMode(cfg.mode); goStep('mode'); wipe(false); });
$('.js-cars-n').textContent = String(SHOWROOM.length);

/** elastico: chi è lontano davanti al giocatore alza un po' il piede, chi è rimasto indietro spinge */
function rubber(p) {
  const h = players[me()];
  if (attract.on || cfg.mode !== 'cpu' || h.kind !== 'human' || game.state !== 'race') return 1;
  return 1 + Math.max(-0.1, Math.min(0.16, (h.progress - p.progress) / (h.progress > p.progress ? 500 : 900)));
}

// punti stile, barra della derapata, dati veri della scheda video nel mondo "Source code"
const popEl = $('.stylepop'), meterEl = $('.meter'), codeEl = $('.code');
function stylePop(txt, combo) {
  $('.js-pop', popEl).textContent = txt;
  $('.js-combo', popEl).textContent = combo > 1 ? `x${combo}` : '';
  popEl.classList.toggle('is-lost', !combo); popEl.hidden = false;
  gsap.killTweensOf(popEl);
  gsap.fromTo(popEl, { autoAlpha: 0, y: 14, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.25, ease: 'back.out(2.4)' });
  gsap.to(popEl, { autoAlpha: 0, y: -12, duration: 0.3, delay: 1.5, onComplete: () => { popEl.hidden = true; } });
}
const nf = new Intl.NumberFormat('en-US');
let liveT = 0;
function updateLive() {
  const p = players[me()], c = p.sim, racing = game.state === 'race' && p.kind === 'human';
  const single = racing && cfg.mode !== 'duo';
  const drift = single && c.dr !== 0, draft = single && !drift && c.draft > 0.45;
  meterEl.hidden = !(drift || draft);
  if (drift) {
    const lv = c.drE > DRIFT_E[1] ? 2 : c.drE > DRIFT_E[0] ? 1 : 0;
    $('.js-meter', meterEl).textContent = lv === 2 ? 'Release: full turbo' : lv ? 'Release: turbo' : 'Drift';
    $('.js-meter-bar', meterEl).style.transform = `scaleX(${Math.min(1, c.drE / DRIFT_E[1]).toFixed(3)})`;
    meterEl.dataset.lv = String(lv);
  } else if (draft) { $('.js-meter', meterEl).textContent = 'Slipstream'; $('.js-meter-bar', meterEl).style.transform = `scaleX(${c.draft.toFixed(3)})`; meterEl.dataset.lv = 's'; }
  if (racing && game.peak) { const k = game.peak; k.calls = Math.max(k.calls, pipe.stats.calls); k.tris = Math.max(k.tris, pipe.stats.triangles); k.parts = Math.max(k.parts, smoke.count); }
  if (racing && game.raceT > 11 || game.state === 'menu') $('.hint').hidden = true;
  liveT -= 1; if (liveT > 0) return; liveT = 8;
  const st = play.styleOf(p), se = $('.js-style', p.hud); if (se) se.textContent = st && st.total ? `Style ${nf.format(st.total)}` : '';
  const showCode = worlds.cur.print > 0.5 && !game.paused && !photo.on;
  codeEl.hidden = !showCode;
  if (showCode) codeEl.textContent = [
    `draw calls   ${nf.format(pipe.stats.calls)}`, `triangles    ${nf.format(pipe.stats.triangles)}`, `shaders      ${renderer.info.programs.length}`,
    `particles    ${nf.format(smoke.count)}`, `speed        ${(Math.abs(players[attract.on ? attract.who : me()].sim.v)).toFixed(1)} m/s`, 'video files  0',
  ].join('\n');
}
/** il rapporto finale: numeri misurati in questa gara, in questo browser */
function fillReport(p) {
  const st = play.styleOf(p), box = $('.js-report');
  box.hidden = !st;
  if (!st) return;
  $('.js-grade').textContent = gradeOf(st.total);
  $('.js-style-total').textContent = nf.format(st.total);
  $('.js-style-sub').textContent = [`Best combo x${st.best}`, st.longest > 0.7 ? `longest drift ${st.longest.toFixed(1)} s` : '', st.passes ? `${st.passes} overtake${st.passes > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
  const bytes = performance.getEntriesByType('resource').reduce((a, r) => a + (r.encodedBodySize || 0), 0);
  const rows = [[String(game.worlds.size), `of ${Object.keys(WORLDS).length} worlds seen`], [nf.format(game.peak.tris), 'triangles in a single frame'], [nf.format(game.peak.parts), 'particles at once, simulated in WebAssembly'], ['0', 'video files: every frame was drawn live']];
  if (bytes > 1e6) rows.push([`${(bytes / 1048576).toFixed(0)} MB`, 'downloaded in total, no app to install']);
  $('.js-tech').innerHTML = '';
  rows.forEach(([n, t]) => { const li = document.createElement('li'), b = document.createElement('b'), sp = document.createElement('span'); b.textContent = n; sp.textContent = t; li.append(b, sp); $('.js-tech').append(li); });
}

const aiOut = {};
/** per l'IA: l'auto più vicina davanti (da schivare o da superare) */
function aheadOf(p) {
  let best = null, bd = Infinity;
  for (const o of racers()) {
    if (o === p) continue;
    let ds = o.sim.s - p.sim.s;
    if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L;
    if (ds > -4 && ds < bd) { bd = ds; best = o; }
  }
  return best ? best.sim : null;
}
const speedFx = $('.speedfx');
stage.onFrame((t, dtReal) => { if (!window.__race.hold) frame(t, dtReal); });   // hold: nelle verifiche i fotogrammi li fa avanzare lo script
function frame(t, dtReal) {
  // timeScale serve solo alle verifiche automatiche (gara accelerata); in uso normale vale 1
  game.slow = Math.max(0, (game.slow || 0) - dtReal / 1.9);
  const dt = dtReal * game.timeScale * (game.slow > 0 ? 0.28 + 0.72 * Math.pow(1 - game.slow, 3) : 1);
  if (!game.paused && !photo.on) worlds.update(Math.min(dt, 0.1), t);
  if (!players[0].vis) { updateMenuCam(dt); camA.position.copy(menuCam.pos); camA.lookAt(menuCam.look); render(); return; }
  const running = !game.paused && !photo.on && !game.replay;
  const field = racers();
  if (running) {
    // comandi
    for (const p of field) {
      if (p.kind === 'remote') continue;
      if (p.kind === 'human' && game.state !== 'menu') { if (window.__race.auto) window.__race.auto(p, p.input, aiInput(T, p.sim, aheadOf(p), 'hard', aiOut)); else humanInput(p, p.input); }
      else if (p.kind === 'cpu' && (game.state === 'race' || game.state === 'done' || attract.on)) { Object.assign(p.input, aiInput(T, p.sim, aheadOf(p), cfg.level, aiOut, worlds.cur.grip * Math.max(0.9, rubber(p)) ** 2)); p.input.tune = (p.input.tune || 1) * rubber(p); }
      else Object.assign(p.input, { throttle: 0, brake: 0, steer: 0, boost: false });
      // dopo l'arrivo l'auto rallenta da sola
      if (p.finished) Object.assign(p.input, { throttle: p.kind === 'cpu' ? 0.3 : 0, brake: Math.abs(p.sim.v) > 20 ? 0.3 : 0, boost: false });
      // in griglia l'IA dà qualche colpo di gas
      if (p.kind === 'cpu' && game.state === 'countdown') p.input.throttle = Math.sin(t * 5) > 0.3 ? 0.8 : 0;
    }
    // fisica a 120 Hz
    const steps = Math.min(12 * game.timeScale, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      for (const p of field) if (p.kind !== 'remote') stepCar(T, p.sim, p.input, h, { tune: p.kind === 'cpu' ? (p.input.tune || 1) : 1, grip: worlds.cur.grip * (p.kind === 'cpu' ? Math.max(1, rubber(p)) ** 2 : 1) });
      for (let a = 0; a < field.length; a++) for (let b = a + 1; b < field.length; b++) collideCars(field[a].sim, field[b].sim);
    }
    if (cfg.mode === 'online' && game.state !== 'menu') netFrame();
    stepRace(dt);
    if (attract.on) attractStep(dt);
    play.update(dt, field, attract.on ? null : players[me()], { racing: game.state === 'race', canPress: true });
    power.update(dt, t, field, { racing: game.state === 'race' || game.state === 'done' });
    hazards.update(dt, t, field, { racing: game.state === 'race', auto: cfg.mode !== 'online' || net.host });
    for (const p of field) {
      cpuItems(p, dt);
      // gamepad: X o B usa l'oggetto
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      const pad = pads[cfg.mode === 'online' ? 0 : p.i];
      const pr = !!(pad && ((pad.buttons[2] && pad.buttons[2].pressed) || (pad.buttons[1] && pad.buttons[1].pressed)));
      if (pr && !padWas[p.i] && p.kind === 'human') useItem(p);
      padWas[p.i] = pr;
    }
    for (const p of field) handleEvents(p, t);
    field.forEach((p, i) => smoke.car(i, p.sim));
    smoke.update(dt, camA);
    if (game.state === 'race' || game.state === 'done') replay.record(dt, field.map((p) => p.sim), game.raceT);
  }
  padMenu(dtReal);

  // telecamere
  const duo = cfg.mode === 'duo' && game.state !== 'menu' && !photo.on;
  if ((game.state === 'menu' && !attract.on) || game.camBlend < 1) garage.update(dt, t);
  if (attract.on) attractCam(dtReal);
  else if (game.state === 'menu') {
    updateMenuCam(dt);
    camA.position.copy(menuCam.pos); camA.lookAt(menuCam.look); camA.fov = 50;
  } else if (game.replay) {
    replayFrame(dtReal, t);
  } else if (photo.on) {
    photoCam(dtReal);
  } else {
    updateMenuCam(dt * 0.2);
    chaseCam(players[me()], camA, dt);
    if (duo) chaseCam(players[1], camB, dt);
  }

  // auto, suono
  const right = new THREE.Vector3().setFromMatrixColumn(camA.matrixWorld, 0);
  for (const p of players) {
    if (p.i >= cfg.n) { if (p.vis) p.vis.group.visible = false; p.sound.setMix(0, 0); continue; }
    if (!p.vis) continue;
    if (game.replay) { p.sound.setMix(0.25, 0); continue; }
    p.vis.update(p.sim, running ? dt : 0, t);
    p.vis.setFar(camA.position.distanceTo(p.vis.group.position) > (touch ? 38 : 75) && cfg.mode !== 'duo');
    if (p.revT > 0) p.revT = Math.max(0, p.revT - dt / 1.3);
    updateSound(p, camA.position, right);
  }
  music.setScene(game.state);
  camVel.copy(camA.position).sub(camPrev).divideScalar(Math.max(dtReal, 0.001)); if (camVel.length() > 140) camVel.set(0, 0, 0); camPrev.copy(camA.position);
  weather.update(t, game.state === 'menu' && !attract.on ? 0 : Math.max(worlds.cur.rain, worlds.cur.snowfall), camVel);
  { const rain = attract.on || game.state === 'menu' || game.paused ? 0 : worlds.cur.rain; if (Math.abs(rain - (game.rainK || 0)) > 0.02) { game.rainK = rain; players[0].sound.setRain(rain); } }
  updateLive();
  updateHud(dt);
  drawMinimap();
  // linee di velocità: oltre i 150 km/h e con il boost
  {
    const c = players[me()].sim;
    const racing = game.state === 'race' && cfg.mode !== 'duo' && !game.paused;
    const k = racing ? Math.max(0, Math.min(1, (Math.abs(c.v) * 3.6 - 150) / 120)) * 0.12 + (c.boost || c.turboT > 0 ? 0.3 : 0) : 0;
    speedFx.style.opacity = k.toFixed(2);
  }
  const gp = players[me()];
  ghost.update(game.raceT - gp.lapStart, cfg.mode !== 'duo' && game.state === 'race' && gp.kind === 'human' && gp.lap >= 0 && !gp.finished);
  adaptive.frame(dtReal);
  document.documentElement.classList.toggle('is-racing', game.state !== 'menu' && !game.paused && !photo.on && $('.results').hidden);
  if (!window.__race.skip) render(duo);
}

function render(duo = false) {
  const W = window.innerWidth, H = window.innerHeight;
  const cars = racers().map((p) => p.sim && { x: p.sim.x, y: p.sim.y, z: p.sim.z, h: p.sim.h, brakeLight: p.sim.brakeLight });
  const look = worlds.cur, inMenu = game.state === 'menu' && !attract.on, f = attract.on ? players[attract.who] : players[me()];
  const view = (cam, rect, p) => {
    cam.aspect = rect[2] / rect[3]; cam.updateProjectionMatrix();
    track.update(cam, cars, look.lamps);
    pipe.render(cam, rect, look, {
      wet: inMenu ? 0 : Math.max(look.wet, look.rain), print: look.print,
      blur: inMenu || photo.on || game.paused ? 0 : 0.5,
      drops: inMenu ? 0 : look.rain * 0.8, shake: Math.min(1, (attract.on ? 0 : p.cam.shake) + (p.sim.turboT > 0 || p.sim.boost ? 0.35 : 0)),
      flash: flash.k,
    });
  };
  garage.setVisible(inMenu || game.camBlend < 0.02);
  followSun(inMenu ? camA.position.x : f.sim.x, inMenu ? camA.position.z : f.sim.z);
  pipe.cars(cars);
  if (!duo) { view(camA, [0, 0, W, H], f); layoutHud(false); return; }
  // schermo diviso: affiancato se lo schermo è largo, uno sopra l'altro se è stretto
  const side = W / H >= 1.15;
  document.documentElement.classList.toggle('is-split-v', !side);
  const views = side
    ? [[0, 0, W / 2, H], [W / 2, 0, W / 2, H]]
    : [[0, H / 2, W, H / 2], [0, 0, W, H / 2]];
  [camA, camB].forEach((cam, i) => view(cam, views[i], players[i]));
  layoutHud(side ? 'h' : 'v');
}

let lastLayout = null;
function layoutHud(split) {
  const key = `${split}-${window.innerWidth}-${window.innerHeight}`;
  if (key === lastLayout) return;
  lastLayout = key;
  const W = window.innerWidth, H = window.innerHeight;
  players.forEach((p, i) => {
    const s = p.hud.style;
    if (!split) Object.assign(s, { left: '0px', top: '0px', width: `${W}px`, height: `${H}px` });
    else if (split === 'h') Object.assign(s, { left: `${i * W / 2}px`, top: '0px', width: `${W / 2}px`, height: `${H}px` });
    else Object.assign(s, { left: '0px', top: `${i * H / 2}px`, width: `${W}px`, height: `${H / 2}px` });
  });
}

// suono acceso/spento
const soundBtn = $('.sound');
soundBtn.addEventListener('click', () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', String(on));
  $('.sound__label', soundBtn).textContent = on ? 'Sound on' : 'Sound off';
  players.forEach((p) => p.sound.setMuted(!on));
  music.setMuted(!on);
  ui.setMuted(!on);
});

// ---------------------------------------------------------------------------------------------
// Online, da 2 a 4: stanza simmetrica (chiunque può dare il via), stato delle auto 30 volte al secondo
// ---------------------------------------------------------------------------------------------
const net = {
  conn: null, code: '', members: [], present: new Set(), roster: [], me: 0, host: false,
  goRand: 0, sendT: 0, sentEvents: [], imps: [], saved: null, mine: null, starting: 0, link: 'open',
};
function me() { return cfg.mode === 'online' ? net.me : 0; }
const myName = () => cleanName($('#net-name').value);   // vuoto: gli altri vedono "Player N"
// quello che gli altri vedono di me nella stanza: in gara resta l'auto scelta nel menu
function myInfo() {
  const inMenu = game.state === 'menu';
  const car = inMenu || !net.mine ? players[0].carKey : net.mine.car;
  const paint = inMenu || !net.mine ? PAINT[0].key : net.mine.paint;
  return { name: myName(), car, paint, busy: ['grid', 'countdown', 'race'].includes(game.state) };
}
let infoT = null;
function netInfoChanged() {
  clearTimeout(infoT);
  infoT = setTimeout(() => net.conn && net.conn.refresh(), 150);
}

const STATUS = {
  open: ['Share the invite link: waiting for friends…', ''],
  ready: ['{n} players in the room. Anyone can press Start.', 'is-on'],
  reconnecting: ['Connection lost, retrying…', ''],
  error: ['Online play is not reachable right now', 'is-off'],
  full: ['This room is full (4 players): try another code', 'is-off'],
  busy: ['A race is in progress: you are in the next one', ''],
};
function netStatus() {
  const n = Math.min(MAX_PLAYERS, net.members.length);
  const full = net.members.findIndex((m) => m.me) >= MAX_PLAYERS;
  const busy = game.state === 'menu' && net.members.some((m) => !m.me && m.info && m.info.busy);
  const k = full ? 'full' : net.link !== 'open' ? net.link : busy ? 'busy' : n >= 2 ? 'ready' : 'open';
  const [txt, cls] = STATUS[k];
  $('.js-net-status').textContent = txt.replace('{n}', n);
  $('.js-net-dot').className = `online__dot js-net-dot ${cls}`;
}
// i quattro posti della stanza: chi c'è, con che auto, e i posti ancora liberi
function renderRoster() {
  const ol = $('.js-roster');
  ol.innerHTML = '';
  for (let k = 0; k < MAX_PLAYERS; k++) {
    const m = net.members[k];
    const li = document.createElement('li');
    if (!m) {
      li.className = 'is-empty';
      li.textContent = k === net.members.length ? 'Waiting for a player…' : 'Free seat';
      ol.append(li);
      continue;
    }
    const info = m.info || {};
    if (m.me) li.className = 'is-me';
    const dot = document.createElement('span'); dot.className = 'roster__dot';
    dot.style.background = (COLORS[info.paint] || COLORS.blue).css;
    const tx = document.createElement('span'); tx.className = 'roster__txt';
    const b = document.createElement('b'); b.textContent = `${info.name || `Player ${k + 1}`}${m.me ? ' (you)' : ''}`;
    const sm = document.createElement('small');
    sm.textContent = [carName(info.car), info.busy ? 'racing' : ''].filter(Boolean).join(' · ');
    tx.append(b, sm);
    li.append(dot, tx);
    ol.append(li);
  }
}
function updateStartBtn() {
  const b = $('.js-start');
  if (cfg.mode !== 'online') { b.disabled = false; b.textContent = 'Start race'; return; }
  const n = Math.min(MAX_PLAYERS, net.members.filter((m) => !m.info || !m.info.busy || m.me).length);
  const full = net.members.findIndex((m) => m.me) >= MAX_PLAYERS;
  const starting = performance.now() - net.starting < 3000;
  b.disabled = !net.conn || n < 2 || full || starting;
  const busy = net.members.some((m) => !m.me && m.info && m.info.busy);
  b.textContent = !net.conn ? 'Create or join a room' : starting ? 'Starting…' : n < 2 ? (busy ? 'Race in progress…' : 'Waiting for friends') : `Start race · ${n} players`;
}

function openRoom(code) {
  leaveRoom();
  // l'audio parte al primo gesto; qui non si aspetta (il link d'invito entra nella stanza da solo)
  if (!navigator.userActivation || navigator.userActivation.hasBeenActive) players.forEach((p) => p.sound.start().catch(() => {}));
  Object.assign(net, { code, members: [], present: new Set(), link: 'open' });
  $('.js-online-actions').hidden = true;
  $('.js-room').hidden = false;
  $('.js-room-code').textContent = code;
  net.conn = joinRoom(code, {
    getInfo: myInfo,
    onStatus: (k) => { net.link = k === 'open' ? 'open' : k; netStatus(); },
    onMembers: (list) => {
      const before = net.present;
      net.members = list;
      net.present = new Set(list.map((m) => m.id));
      // chi è uscito durante la gara
      if (game.state !== 'menu') {
        for (const p of racers()) if (p.kind === 'remote' && before.has(p.netId) && !net.present.has(p.netId)) showBanner(`${p.name} left the race`, 2200);
      } else syncShowroom();
      renderRoster();
      netStatus();
      updateStartBtn();
    },
    onMessage: onNetMessage,
  });
  history.replaceState(null, '', `?room=${code}${location.search.includes('net=local') ? '&net=local' : ''}`);
  renderRoster();
  netStatus();
  updateStartBtn();
}
function leaveRoom() {
  if (net.conn) net.conn.close();
  Object.assign(net, { conn: null, members: [], present: new Set() });
  $('.js-online-actions').hidden = false;
  $('.js-room').hidden = true;
  updateStartBtn();
  if (game.state === 'menu') syncShowroom();
}

const byNetId = (id) => racers().find((p) => p.netId === id);
function onNetMessage(m, from) {
  if (!m) return;
  // il via: arriva a tutti i giocatori della stanza, ognuno prende il suo posto in griglia
  if (m.t === 'start') { beginOnline(m); return; }
  if (m.t === 'startReq') { if (isHost() && (game.state === 'menu' || game.state === 'done')) hostStart(); return; }
  if (game.state === 'menu') return;
  const p = byNetId(from);
  if (!p || p.kind !== 'remote') return;
  if (m.t === 'item') power.remote(p, racers(), m);
  if (m.t === 'world' && WORLDS[m.k] && isFinite(m.x) && isFinite(m.z)) play.press(!!m.red, m.x, m.z, null, m.k);
  if (m.t === 'haz' && !net.host) hazards.announce(m.kind);
  if (m.t === 's') {
    p.snaps = p.snaps || [];
    p.snaps.push({ at: performance.now(), d: m });
    if (p.snaps.length > 30) p.snaps.shift();
    if (m.ev && m.ev.length) p.sim.events.push(...m.ev);
    if (m.hit) p.sim.hitWall = Math.max(p.sim.hitWall, m.hit);
    if (m.imp && p.vis) m.imp.forEach((im) => p.vis.dent(im));
  }
}

// il primo della stanza (ingresso più vecchio) è l'host: compone la griglia e dà il via a tutti
const isHost = () => !!(net.members[0] && net.members[0].me);
function onlineStart() {
  if (!net.conn || net.members.length < 2) return;
  net.starting = performance.now();
  updateStartBtn();
  setTimeout(updateStartBtn, 3100);
  if (isHost()) hostStart();
  else net.conn.send({ t: 'startReq' }, net.members[0].id);
}
function hostStart() {
  const seats = net.members.filter((m) => m.me || (m.info && !m.info.busy)).slice(0, MAX_PLAYERS);
  if (seats.length < 2) return;
  // colori tutti diversi: chi ha lo stesso colore di uno prima di lui prende il primo libero
  const taken = new Set();
  const roster = seats.map((m, i) => {
    const info = m.me ? myInfo() : m.info;
    let paint = info.paint;
    if (!COLORS[paint] || taken.has(paint)) paint = ['blue', 'red', 'yellow', 'green', 'pearl', 'black'].find((c) => !taken.has(c));
    taken.add(paint);
    return { id: m.id, name: info.name || `Player ${i + 1}`, car: info.car, paint };
  });
  const msg = { t: 'start', laps: cfg.laps, go: Math.random(), roster };
  net.conn.send(msg);
  beginOnline(msg);
}
async function beginOnline(m) {
  if (['grid', 'countdown', 'race'].includes(game.state)) return;   // già in gara
  const seat = m.roster.findIndex((r) => r.id === net.conn.me);
  if (seat < 0) return;                                               // stanza piena: si guarda la prossima
  if (game.state === 'menu' || !net.saved) {
    net.mine = { car: players[0].carKey, paint: PAINT[0].key };
    net.saved = players.map((p) => ({ car: p.carKey, paint: { ...PAINT[p.i] } }));
  }
  closeOverlays();
  cfg.laps = m.laps; net.goRand = m.go;
  net.roster = m.roster; net.me = seat; net.host = seat === 0;
  cfg.n = m.roster.length;
  await Promise.all(m.roster.map((r, i) => {
    const p = players[i];
    p.netId = r.id;
    const c = COLORS[r.paint] || COLORS[['blue', 'red', 'yellow', 'green'][i]];
    Object.assign(PAINT[i], c, { key: r.paint });
    const car = MODELS[r.car] ? r.car : PAINT[i].model;
    return (p.carKey === car && p.vis ? Promise.resolve() : setCar(p, car)).then(() => p.vis && p.vis.setPaint(c.color, c.metal));
  })).catch((e) => console.warn('Auto online non caricate', e));
  await startRace();
  netInfoChanged();
}
// tornati al menu: le auto del menu tornano quelle scelte prima della gara online
function restoreAfterOnline() {
  if (!net.saved) return;
  const saved = net.saved;
  net.saved = null;
  saved.forEach((s, i) => {
    Object.assign(PAINT[i], s.paint);
    if (players[i].carKey !== s.car) setCar(players[i], s.car);
    else if (players[i].vis) players[i].vis.setPaint(PAINT[i].color, PAINT[i].metal);
  });
  net.me = 0;
  netInfoChanged();
}

// invio: posizione e stato dell'auto locale, con gli eventi (cambi marcia, scoppi) accumulati dall'ultimo invio
const SNAP_KEYS = ['x', 'z', 'h', 'drift', 'v', 'rpm', 'steer', 's', 'i', 'gear', 'charge', 'boost', 'brakeLight', 'burn', 'slide', 'off', 'want', 'throttle', 'spool', 'accel', 'latAcc',
  'y', 'vy', 'air', 'ground', 'rollA', 'wheelOff', 'damage', 'shield', 'magnet', 'wreckT', 'ghost'];
const ANGLE = new Set(['h', 'drift', 'steer']);
function netFrame() {
  const mine = players[net.me];
  if (mine.sim.events.length) net.sentEvents.push(...mine.sim.events.filter((e) => e !== 'shift' || net.sentEvents.length < 4));
  const now = performance.now();
  if (now - net.sendT >= 33 && net.conn) {
    net.sendT = now;
    const d = { t: 's' };
    for (const k of SNAP_KEYS) { const v = mine.sim[k]; d[k] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v; }
    Object.assign(d, { lap: mine.lap, prog: mine.progress, fin: mine.finished, finT: mine.finishT, best: mine.best === Infinity ? null : mine.best, ev: net.sentEvents.splice(0), imp: net.imps.splice(0, 3), hit: Math.round(Math.max(mine.sim.hitWall, mine.sim.hitCar) * 100) / 100 });
    net.conn.sendFast(d);
  }
  // le auto degli altri: interpolate fra due stati ricevuti, 110 ms indietro (160 se passano dal relay)
  for (const other of racers()) {
    if (other.kind !== 'remote') continue;
    const sn = other.snaps;
    if (!sn || !sn.length) continue;
    const mem = net.members.find((x) => x.id === other.netId);
    const tR = now - (mem && mem.direct ? 110 : 160);
    let a = sn[0], b = sn[sn.length - 1];
    for (let k = 0; k < sn.length - 1; k++) if (sn[k].at <= tR && sn[k + 1].at >= tR) { a = sn[k]; b = sn[k + 1]; break; }
    const f = b.at > a.at ? THREE.MathUtils.clamp((tR - a.at) / (b.at - a.at), 0, 1) : 1;
    const c = other.sim;
    for (const k of SNAP_KEYS) {
      const va = a.d[k], vb = b.d[k];
      if (typeof vb !== 'number' || typeof va !== 'number') { c[k] = vb; continue; }
      if (ANGLE.has(k)) { let dd = vb - va; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); c[k] = va + dd * f; }
      else if (k === 's' && Math.abs(vb - va) > L / 2) c[k] = f < 0.5 ? va : vb;   // passaggio sul traguardo
      else if (k === 'i' || k === 'gear') c[k] = f < 0.5 ? va : vb;
      else c[k] = va + (vb - va) * f;
    }
    c.held = false;
  }
}
// giri, arrivo e progresso degli altri li decide il loro browser
function applyRemoteRace(p) {
  const sn = p.snaps && p.snaps[p.snaps.length - 1];
  if (!sn) return;
  const d = sn.d;
  if (d.lap > p.lap && d.lap === cfg.laps - 1 && !game.finalShown && cfg.laps > 1) { game.finalShown = true; showBanner('Final lap', 1600); }
  p.lap = d.lap; p.progress = d.prog; p.best = d.best ?? Infinity;
  if (d.fin && !p.finished) { p.finishT = d.finT; finish(p); p.finishT = d.finT; }
}

$('.js-create').addEventListener('click', () => openRoom(roomCode()));
$('.js-join').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#room-code').value.trim().toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(code)) openRoom(code);
  else $('#room-code').focus();
});
$('.js-leave').addEventListener('click', () => { leaveRoom(); history.replaceState(null, '', location.pathname); });
// invito: sul telefono il foglio di condivisione (WhatsApp, Messaggi…), sul computer il link copiato
$('.js-copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  const url = `${location.origin}${location.pathname}?room=${net.code}`;
  const text = `Race me on Two Buttons Race: room ${net.code}`;
  try {
    if (navigator.share && touch) { await navigator.share({ title: 'Two Buttons Race', text, url }); return; }
    await navigator.clipboard.writeText(url);
    b.textContent = 'Link copied';
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    b.textContent = url;
  }
  setTimeout(() => { b.textContent = 'Invite friends'; }, 2200);
});
{
  const inp = $('#net-name');
  try { inp.value = localStorage.getItem(NAME_KEY) || ''; } catch (e) { /* niente */ }
  inp.addEventListener('input', () => {
    try { localStorage.setItem(NAME_KEY, cleanName(inp.value)); } catch (e) { /* niente */ }
    netInfoChanged();
    renderRoster();
  });
}
// cambiare app per mandare il link non deve far uscire dalla stanza: si esce solo chiudendo davvero la pagina
window.addEventListener('pagehide', (e) => { if (!e.persisted && net.conn) net.conn.close(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && net.conn) net.conn.refresh(); });
// l'audio si sblocca al primo tocco o tasto (chi arriva dal link d'invito entra nella stanza senza cliccare)
{
  const unlock = () => { music.start().catch(() => {}); players.forEach((p) => p.sound.start().catch(() => {})); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}
// link d'invito: ?room=CODE apre la modalità online ed entra subito nella stanza
{
  const q = new URLSearchParams(location.search).get('room');
  if (q && netAvailable() && /^[A-Za-z0-9]{4}$/.test(q)) {
    $('[data-mode="online"]').click();
    $('#room-code').value = q.toUpperCase();
    openRoom(q.toUpperCase());
  }
}

if (show.step === 'home') startAttract();

window.__race = { play, attract, smoke, surfaceUniforms, frame, track, worlds, WORLDS, pipe, render, stage, renderer, scene, game, players, cfg, T, startRace, setPause, net, power, hazards, garage, showResults, itemToast };
