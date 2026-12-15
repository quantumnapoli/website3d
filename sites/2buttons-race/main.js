// Two Buttons — Race.
// Due auto su una pista notturna generata dal codice: contro il computer, oppure in due sulla stessa tastiera
// con lo schermo diviso (anche con due gamepad). Partenza con i cinque semafori, giri e posizioni, boost,
// muri e urti fra le auto, suono del motore sintetizzato per ogni auto.
// File: track-data.js (tracciato), track.js (pista 3D), car.js (auto 3D), car-sim.js (fisica e IA).
import { THREE, gsap, boot, webglAvailable, noWebGLFallback, createStage, customCursor } from './_shared/engine/core.js';
import { sampleTrack, pointAt, inPitBay } from './track-data.js';
import { buildTrack, buildEnvironment } from './track.js';
import { MODELS, loadModel, createCar } from './car.js';
import { createSim, resetSim, stepCar, collideCars, aiInput } from './car-sim.js';
import { createSmoke } from './effects.js';
import { EngineSound } from './engine-sound.js';
import { joinRoom, roomCode, netAvailable } from './net.js';
import { createPowerups, ITEMS } from './powerups.js';
import { createHazards } from './hazards.js';
import { createGarage } from './garage.js';

customCursor();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
document.documentElement.classList.toggle('is-touch', touch);

const T = sampleTrack(2);
const L = T.length;
const GRID = [{ s: L - 11.4, lat: 3.2 }, { s: L - 20.4, lat: -3.2 }];
const PAINT = [
  { model: 'mustang', color: '#1f35c9', metal: 0.55, css: '#2438d9', key: 'blue' },
  { model: 'mercedes', color: '#c4122e', metal: 0.5, css: '#ff304f', key: 'red' },
];
// colori del garage: vernice dell'auto e colore del pallino sulla minimappa
const COLORS = {
  blue: { color: '#1f35c9', css: '#2438d9', metal: 0.55 },
  red: { color: '#c4122e', css: '#ff304f', metal: 0.5 },
  black: { color: '#0d0e12', css: '#6b6d78', metal: 0.6 },
  pearl: { color: '#e6e3da', css: '#f3f2ee', metal: 0.35 },
  yellow: { color: '#e9a800', css: '#ffc21a', metal: 0.4 },
  green: { color: '#0e4a2c', css: '#2fa36b', metal: 0.5 },
};
const BEST_KEY = 'twobuttons-race-bestlap';

const cfg = { mode: 'cpu', laps: 3, level: 'normal' };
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
scene.environment = buildEnvironment(renderer);
scene.add(new THREE.HemisphereLight('#8a98c8', '#141612', 0.7));
const key = new THREE.DirectionalLight('#fff2dc', 1.5);
key.position.set(60, 120, -40);
scene.add(key);

const logoImg = new Image();
logoImg.src = 'media/logo-two-buttons.svg';
const track = buildTrack(scene, T, { mobile: touch, logoImg });
const smoke = createSmoke(scene, touch ? 50 : 90);
const garage = createGarage(scene, { logoImg, smoke });
// power-up: i messaggi a video e i suoni li decide questo file
const power = createPowerups(scene, T, {
  smoke,
  onEvent(e) {
    const p = e.p, mine = p.kind === 'human';
    if (e.type === 'pickup' && mine) { p.sound.beep(1320, 0.08); }
    if (e.type === 'missile') { p.sound.boostKick(); if (e.target && e.target.kind === 'human') showBanner('Missile incoming!', 1300); }
    if (e.type === 'hit') { p.sound.crash(); if (mine) showBanner(e.kind === 'missile' ? 'Hit by a missile!' : 'Oil! Hold on', 1300); }
    if (e.type === 'blocked' && mine) showBanner('Shield blocked it', 1100);
    if (e.type === 'turbo') p.sound.boostKick();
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

const camA = stage.camera;
const camB = new THREE.PerspectiveCamera(60, 1, 0.3, 3200);

// ---------------------------------------------------------------------------------------------
// Piloti
// ---------------------------------------------------------------------------------------------
const players = [0, 1].map((i) => ({
  i, kind: i === 0 ? 'human' : 'cpu', name: i === 0 ? 'You' : 'CPU',
  sim: createSim(T, GRID[i].s, GRID[i].lat, i * 3.1),
  vis: null, sound: new EngineSound(), input: { throttle: 0, brake: 0, steer: 0, boost: false },
  cam: { pos: new THREE.Vector3(), look: new THREE.Vector3(), hs: 0, mode: 0, shake: 0 },
  lap: -1, last: 0, lapStart: 0, times: [], best: Infinity, finished: false, finishT: 0, progress: 0, pos: i + 1,
  hud: $(`.hud[data-p="${i}"]`), wrong: false, boostWas: false,
}));
players.forEach((p) => { p.last = p.sim.s; });

// ogni pilota sceglie l'auto nel menu; la vernice resta quella del pilota (P1 blu, P2 rossa)
function setCar(p, key) {
  p.carKey = key;
  p.sound.cylinders = MODELS[key].cylinders || 8;
  return loadModel(key).then((tpl) => {
    if (p.carKey !== key) return;          // nel frattempo è stata scelta un'altra auto
    if (p.vis) scene.remove(p.vis.group);
    p.vis = createCar(scene, tpl, key, { paint: PAINT[p.i].color, metal: PAINT[p.i].metal });
    p.vis.update(p.sim, 0, 0);
    if (game.state === 'menu') garage.place(p.i, p.vis.group, 0);
    syncSwatches(p);
  });
}
const modelReady = Promise.all(players.map((p, i) => setCar(p, PAINT[i].model)))
  .catch((e) => console.warn('Modello non caricato', e));

boot([modelReady, new Promise((r) => { if (logoImg.complete) r(); else logoImg.onload = logoImg.onerror = r; })], {
  onReady: () => gsap.from('.menu', { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out', delay: 0.3 }),
});

// ---------------------------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------------------------
const menu = $('.menu');
$$('.mode').forEach((b) => b.addEventListener('click', () => {
  cfg.mode = b.dataset.mode;
  $$('.mode').forEach((m) => { m.classList.toggle('is-on', m === b); m.setAttribute('aria-checked', String(m === b)); });
  $('.js-level').hidden = cfg.mode !== 'cpu';
  $('.js-online').hidden = cfg.mode !== 'online';
  $('.js-car1-label').parentElement.hidden = cfg.mode === 'online';
  $('.js-keys-online').hidden = cfg.mode !== 'online';
  updateStartBtn();
  $('.js-car1-label').textContent = cfg.mode === 'duo' ? 'P2 car' : 'Computer car';
  $('.js-car0-label').textContent = cfg.mode === 'duo' ? 'P1 car' : 'Your car';
  $('.js-keys-cpu').hidden = cfg.mode !== 'cpu' || touch;
  $('.js-keys-duo').hidden = cfg.mode !== 'duo';
  $('.js-keys-touch').hidden = !(touch && cfg.mode === 'cpu');
}));
if (!netAvailable()) $('[data-mode="online"]').hidden = true;
// colore: solo le auto con la carrozzeria verniciabile (la 2CV tiene la sua livrea originale)
function syncSwatches(p) {
  const g = $(`.swatches[data-p="${p.i}"]`);
  if (!g) return;
  const fixed = !MODELS[p.carKey].paintNames.length;
  g.hidden = fixed;
  const note = $(`.js-livery[data-p="${p.i}"]`);
  if (note) note.hidden = !fixed;
  garage.setColor(p.i, PAINT[p.i].css);
}
function setPaint(p, key, send = true) {
  const c = COLORS[key];
  if (!c) return;
  Object.assign(PAINT[p.i], c, { key });
  if (p.vis) p.vis.setPaint(c.color, c.metal);
  garage.setColor(p.i, c.css);
  garage.flash(p.i, c.css);
  $$(`.swatches[data-p="${p.i}"] .swatch`).forEach((b) => { const on = b.dataset.c === key; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
  if (send && cfg.mode === 'online' && net.conn && p.i === net.me) net.conn.send({ t: 'paint', c: key });
}
// sgasata in garage: il clic è un gesto dell'utente, quindi l'audio può partire
function rev(p) {
  p.sound.start().then(() => { p.revT = 1; });
}
$$('.swatches').forEach((g) => g.addEventListener('click', (e) => {
  const b = e.target.closest('.swatch');
  if (!b) return;
  // online la riga "La tua auto" è quella del proprio posto in griglia
  const p = cfg.mode === 'online' && g.dataset.p === '0' ? players[net.me] : players[+g.dataset.p];
  setPaint(p, b.dataset.c);
  rev(p);
}));
$$('.chips').forEach((g) => g.addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  $$('.chip', g).forEach((c) => { c.classList.toggle('is-on', c === b); c.setAttribute('aria-checked', String(c === b)); });
  if (g.dataset.group === 'laps') cfg.laps = +b.dataset.v;
  if (g.dataset.group === 'level') cfg.level = b.dataset.v;
  if (g.dataset.group === 'car0' || g.dataset.group === 'car1') {
    // online "La tua auto" è quella del proprio posto in griglia (host 0, ospite 1)
    const p = cfg.mode === 'online' && g.dataset.group === 'car0' ? players[net.me] : players[+g.dataset.group.slice(3)];
    setCar(p, b.dataset.v).then(() => garage.flash(p.i)).catch((err) => console.warn('Modello non caricato', err));
    rev(p);
    if (cfg.mode === 'online' && net.conn) net.conn.send({ t: 'car', key: b.dataset.v });
  }
}));
if (touch) { $('.js-keys-cpu').hidden = true; $('.js-keys-touch').hidden = false; }

$('.start').addEventListener('click', () => (cfg.mode === 'online' ? onlineStart() : startRace()));
$$('.js-again, .js-restart').forEach((b) => b.addEventListener('click', () => {
  closeOverlays();
  if (cfg.mode !== 'online') startRace();
  else if (net.host) onlineStart();
  else { net.conn && net.conn.send({ t: 'again' }); toMenu(); showBanner('Waiting for the host to start', 2200); }
}));
$$('.js-menu').forEach((b) => b.addEventListener('click', () => { closeOverlays(); toMenu(); }));
$('.js-resume').addEventListener('click', () => setPause(false));
$('.pause-btn').addEventListener('click', () => setPause(!game.paused));

function closeOverlays() {
  $('.pause').hidden = true; $('.results').hidden = true; game.paused = false;
  players.forEach((p) => p.sound.suspend(document.hidden));
}

async function startRace() {
  if (!players[0].vis || !players[1].vis) return;
  const duo = cfg.mode === 'duo';
  const online = cfg.mode === 'online';
  players[1].kind = duo ? 'human' : 'cpu';
  players[0].kind = 'human';
  players[0].name = duo ? 'P1' : 'You';
  players[1].name = duo ? 'P2' : 'CPU';
  if (online) {
    players.forEach((p) => { p.kind = p.i === net.me ? 'human' : 'remote'; p.name = p.i === net.me ? 'You' : 'Rival'; p.snaps = []; });
  }
  // l'audio parte solo dentro un gesto dell'utente
  await Promise.all(players.map((p) => p.sound.start()));
  // dopo una pausa (Riparti o Menu) il contesto audio era rimasto sospeso: la gara successiva partiva muta
  players.forEach((p) => p.sound.suspend(false));
  players.forEach((p, i) => {
    p.sim = createSim(T, GRID[i].s, GRID[i].lat, i * 3.1);
    Object.assign(p, { lap: -1, last: p.sim.s, lapStart: 0, times: [], best: Infinity, finished: false, finishT: 0, progress: 0, wrong: false, item: null, repairT: 0, repairP: 0 });
    if (p.vis) p.vis.repair(1);
    p.cam.hs = p.sim.h; p.cam.shake = 0;
    p.hud.hidden = duo ? false : i !== me();
    $('.js-name', p.hud).textContent = p.name;
    $('.js-laps', p.hud).textContent = cfg.laps;
    p.hud.classList.remove('is-boost');
  });
  power.reset();
  hazards.reset();
  Object.assign(game, { state: 'grid', t: 0, lights: 0, cdT: 0, raceT: 0, firstFinish: 0, camBlend: 0, finalShown: false, paused: false, goRand: online ? net.goRand : null });
  menuCam.from.copy(camA.position); menuCam.fromLook.copy(menuCam.look);
  document.documentElement.classList.toggle('is-split', duo);
  menu.hidden = true;
  $('.minimap').hidden = false;
  $('.pause-btn').hidden = false;
  $('.js-cam').hidden = false;
  $('.touch').hidden = !(touch && !duo);
  $('.lights').hidden = false;
  setLights(0);
  hideBanner();
}

function toMenu() {
  hazards.reset();
  game.state = 'menu';
  menu.hidden = false;
  players.forEach((p) => { p.hud.hidden = true; p.sound.set({ rpm: 850, load: 0, speed: 0 }); p.sound.squeal(0); });
  $('.minimap').hidden = true; $('.pause-btn').hidden = true; $('.js-cam').hidden = true; $('.touch').hidden = true; $('.lights').hidden = true;
  document.documentElement.classList.remove('is-split', 'is-split-v');
  hideBanner();
  // le auto tornano in griglia
  players.forEach((p, i) => { p.sim = createSim(T, GRID[i].s, GRID[i].lat, i * 3.1); });
  menuCam.s = L - 140;
  gsap.fromTo(menu, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' });
}

function setPause(v) {
  if (game.state === 'menu' || game.state === 'done') return;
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
  if (GAME_KEYS.includes(e.code) && game.state !== 'menu') e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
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

const touchState = { left: false, right: false, gas: false, brake: false, boost: false, item: false };
$$('.tbtn').forEach((b) => {
  const k = b.dataset.k;
  const set = (v) => { touchState[k] = v; b.classList.toggle('is-down', v); if (v && k === 'item') useItem(players[me()]); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, () => set(false)));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});

const K = (...codes) => codes.some((c) => keys.has(c));
function humanInput(p, out) {
  const duo = cfg.mode === 'duo';
  const pi = cfg.mode === 'online' ? 0 : p.i;   // online il gamepad è il primo collegato
  let up, down, left, right, boost;
  if (!duo) {
    up = K('KeyW', 'ArrowUp'); down = K('KeyS', 'ArrowDown'); left = K('KeyA', 'ArrowLeft'); right = K('KeyD', 'ArrowRight');
    boost = K('ShiftLeft', 'ShiftRight', 'Space');
    up ||= touchState.gas; down ||= touchState.brake; left ||= touchState.left; right ||= touchState.right; boost ||= touchState.boost;
  } else if (p.i === 0) {
    up = K('KeyW'); down = K('KeyS'); left = K('KeyA'); right = K('KeyD'); boost = K('ShiftLeft');
  } else {
    up = K('ArrowUp'); down = K('ArrowDown'); left = K('ArrowLeft'); right = K('ArrowRight'); boost = K('ShiftRight', 'Numpad0');
  }
  out.throttle = up ? 1 : 0; out.brake = down ? 1 : 0;
  out.steer = (left ? 1 : 0) - (right ? 1 : 0);
  out.boost = !!boost;
  // gamepad: uno per pilota (grilletti destro e sinistro, levetta sinistra, A per il boost)
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  const pad = pads[pi];
  if (pad) {
    const ax = pad.axes[0] || 0;
    if (Math.abs(ax) > 0.12) out.steer = -ax;
    const rt = pad.buttons[7] ? pad.buttons[7].value : 0, lt = pad.buttons[6] ? pad.buttons[6].value : 0;
    out.throttle = Math.max(out.throttle, rt);
    out.brake = Math.max(out.brake, lt);
    out.boost ||= !!(pad.buttons[0] && pad.buttons[0].pressed) || !!(pad.buttons[5] && pad.buttons[5].pressed);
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
  if (p.finished) return;
  resetSim(T, p.sim, p.sim.s + 2, 0);
  p.cam.hs = p.sim.h;
  showBanner('Car reset', 900);
}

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
    game.camBlend = Math.min(1, game.camBlend + dt / 2.6);   // dal garage alla griglia
    if (game.camBlend >= 1) { game.state = 'countdown'; game.cdT = 0; }
  }
  if (game.state === 'countdown') {
    game.cdT += dt;
    // un semaforo al secondo; poi una pausa casuale e si spengono tutti insieme
    const n = Math.min(5, Math.floor(game.cdT / 0.9));
    if (n !== game.lights && n > 0) { game.lights = n; setLights(n); beep(440, 0.16); if (n === 5) game.goAt = game.cdT + 0.6 + (game.goRand ?? Math.random()) * 1.1; }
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
  for (const p of players) {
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
      }
      p.lapStart = game.raceT;
      if (p.lap >= cfg.laps) finish(p);
      else if (p.lap === cfg.laps - 1 && !game.finalShown && cfg.laps > 1) { game.finalShown = true; showBanner('Final lap', 1600); }
    } else if (p.last < 150 && s > L - 150) p.lap--;
    p.last = s;
    p.progress = p.lap * L + s;
    // contromano: la direzione dell'auto è opposta a quella della pista
    if (p.kind === 'human') {
      const i = p.sim.i;
      const dot = Math.cos(p.sim.h) * T.tx[i] - Math.sin(p.sim.h) * T.tz[i];
      p.wrong = dot < -0.3 && Math.abs(p.sim.v) > 2;
    }
  }
  for (const p of players) pitStop(p, dt);
  // classifica: chi ha finito prima, poi chi è più avanti
  const order = [...players].sort((a, b) => (a.finished && b.finished ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
  order.forEach((p, k) => { p.pos = k + 1; });
  // fine gara: arrivati entrambi, o 15 secondi dopo il primo (in singolo, appena arriva il giocatore umano)
  const all = players.every((p) => p.finished);
  const humanDone = cfg.mode === 'cpu' && players[0].finished;
  if (cfg.mode === 'online' && net.conn && !net.conn.peer() && players[me()].finished && game.state === 'race') { game.state = 'done'; setTimeout(showResults, 1200); }
  if (all || humanDone || (game.firstFinish && game.raceT - game.firstFinish > 15)) {
    if (game.state === 'race') { game.state = 'done'; setTimeout(showResults, humanDone && !all ? 1600 : 1200); }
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
      if (p.kind === 'human') showBanner('Repaired!', 1200);
    }
    p.repairP = Math.min(1, p.repairT / total);
  } else { p.repairT = 0; p.repairP = 0; }
}

function finish(p) {
  p.finished = true; p.finishT = game.raceT;
  if (!game.firstFinish) game.firstFinish = game.raceT;
  const first = players.filter((q) => q.finished).length === 1;
  if (cfg.mode === 'duo') showBanner(`${p.name} ${first ? 'wins' : 'finishes'}`, 2200);
  else if (cfg.mode === 'online') showBanner(p.kind === 'human' ? (first ? 'You win' : 'Finish') : (first ? 'Rival finishes first' : 'Rival finishes'), 2200);
  else if (p.kind === 'human') showBanner(first ? 'You win' : 'Finish', 2200);
  else if (first) showBanner('CPU finishes first', 2000);
  beep(first ? 1046 : 660, 0.35);
}

const fmt = (t) => {
  if (!isFinite(t)) return '—';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
};
const suffix = (n) => (n === 1 ? 'st' : n === 2 ? 'nd' : 'rd');

function showResults() {
  if (game.state === 'menu') return;
  const order = [...players].sort((a, b) => (a.finished && b.finished ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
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
  $('.js-res-title').textContent = cfg.mode === 'duo' ? `${winner.name} wins` : cfg.mode === 'online' ? (winner.kind === 'human' ? 'You win' : 'Rival wins') : winner.i === 0 ? 'You win' : 'CPU wins';
  // miglior giro di sempre su questo dispositivo
  const best = Math.min(...players.filter((p) => p.kind === 'human').map((p) => p.best));
  let note = '';
  try {
    const prev = parseFloat(localStorage.getItem(BEST_KEY));
    if (isFinite(best) && (!isFinite(prev) || best < prev)) { localStorage.setItem(BEST_KEY, String(best)); note = `New best lap on this device: ${fmt(best)}`; }
    else if (isFinite(prev)) note = `Best lap on this device: ${fmt(prev)}`;
  } catch (e) { /* localStorage non disponibile */ }
  $('.js-res-note').textContent = note;
  $('.results').hidden = false;
  $('.js-again').focus();
}

let bannerT = null;
function showBanner(msg, ms = 1200) {
  const b = $('.banner');
  b.textContent = msg; b.hidden = false;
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
    if (!slow) continue;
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
      $('.js-item', p.hud).textContent = ITEMS[p.item].name;
      $('.js-item-icon', p.hud).style.setProperty('--item', ITEMS[p.item].color);
      $('.js-item-key', p.hud).textContent = touch ? 'Tap Item to use' : cfg.mode === 'duo' && p.i === 1 ? '/ to use' : 'E to use';
    }
    const rep = $('.hud__repair', p.hud);
    rep.hidden = !p.repairP;
    if (p.repairP) $('.js-repair', p.hud).style.transform = `scaleX(${p.repairP.toFixed(3)})`;
  }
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
  [...players].reverse().forEach((p) => {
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
  garage.camera(performance.now() / 1000, window.innerWidth / window.innerHeight, cfg.mode === 'online' ? net.me : 0, v3, v3b);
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
  cam.position.lerpVectors(menuCam.pos, p.cam.pos, b);
  v3.lerpVectors(menuCam.look, p.cam.look, b);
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
  else if (p.kind === 'human' || game.state === 'menu') s.setMix(game.state === 'menu' ? 0.35 : 1, 0);
  else {
    // auto del computer: volume e posizione stereo rispetto al giocatore
    const dx = c.x - listener.x, dz = c.z - listener.z, d = Math.hypot(dx, dz);
    const vol = Math.max(0.05, Math.min(0.9, 1 - d / 140)) * 0.85;
    const pan = d > 1 ? Math.max(-0.8, Math.min(0.8, (dx * right.x + dz * right.z) / d)) : 0;
    s.setMix(vol, pan);
  }
}

function handleEvents(p, t) {
  const c = p.sim;
  for (const e of c.events) {
    if (e === 'shift') p.sound.shift();
    if (e === 'pop') { const d = p.sound.pop(); if (p.vis) d.forEach((x) => p.vis.flames.burst(x, 'pop', 1)); }
    if (e === 'blowoff') p.sound.blowOff(Math.min(1, c.spool * 1.2));
    if (e === 'repaired' && p.vis && p.kind === 'remote') p.vis.repair(1);
    if (e === 'wheeloff') { p.sound.crash(); if (p.kind === 'human') showBanner('Lost a wheel!', 1500); }
  }
  c.events.length = 0;
  if (c.boost && !p.boostWas) p.sound.boostKick();
  p.boostWas = c.boost;
  if (p.vis && c.boost) p.vis.flames.sustain(1, t);
  const hit = Math.max(c.hitWall, c.hitCar);
  if (hit > 0.15) {
    p.sound.crash();
    p.cam.shake = Math.max(p.cam.shake, hit);
    if (p.kind === 'human' && navigator.vibrate && touch) navigator.vibrate(Math.round(30 + hit * 60));
  }
  c.hitWall = 0; c.hitCar = 0;
  // ammaccature e incidenti esagerati
  if (c.impact) {
    if (p.vis) p.vis.dent(c.impact);
    c.damage = Math.min(1, c.damage + c.impact.str * 0.18);
    if (cfg.mode === 'online' && p.kind === 'human') net.imps.push(c.impact);
    c.impact = null;
  }
  if (c.landed > 0.25) { p.sound.crash(); p.cam.shake = Math.max(p.cam.shake, c.landed * 0.8); }
  c.landed = 0;
  // auto rovinata: fumo dal cofano
  if (p.vis && c.damage > 0.45 && Math.random() < c.damage * 0.35) {
    smoke.emit(p.vis.group.localToWorld(v3.set(1.2, 1.1, 0)), { size: 0.5, grow: 2.6, life: 1.4, alpha: 0.12 + c.damage * 0.15, color: '#55565c', vel: [0, 1.4, 0] });
  }
  // caduto nel vuoto: si riparte oltre il buco
  if (c.fall) { c.fall = 0; resetSim(T, c, c.s + 45, 0); p.cam.hs = c.h; if (p.kind === 'human') showBanner('Into the void!', 1300); }
  // fumo: gomme che slittano o partenza bruciando le gomme
  if (p.vis && ((c.slide > 0.35 && Math.abs(c.v) > 10) || c.burn > 0.2 || (c.off && Math.abs(c.v) > 12))) {
    if (Math.random() < 0.6) p.vis.rearContactWorld().forEach((w) => smoke.emit(w, {
      size: c.off ? 0.9 : 0.6, grow: 2.2, life: 1.2, alpha: c.off ? 0.22 : 0.3, color: c.off ? '#6b5a3e' : '#c9ccd6', vel: [0, 0.6, 0],
    }));
  }
}

// ---------------------------------------------------------------------------------------------
// Ciclo
// ---------------------------------------------------------------------------------------------
// oggetto in mano: tasto E (P2: /), pulsante Item sul telefono, tasto X/B del gamepad; il computer lo usa da solo
function useItem(p) {
  if (!p || !p.item || game.state !== 'race' || game.paused || p.kind === 'remote') return;
  const info = power.use(p, players);
  if (info && cfg.mode === 'online' && net.conn) net.conn.send({ t: 'item', ...info });
}
function cpuItems(p, dt) {
  if (p.kind !== 'cpu' || !p.item) { p.itemT = 0; return; }
  p.itemT = (p.itemT || 0) + dt;
  const other = players[0];
  const ahead = other.progress > p.progress && other.progress - p.progress < 250;
  if ((p.item === 'missile' && ahead && p.itemT > 1) || (p.item !== 'missile' && p.itemT > 1.5 + Math.random() * 3) || p.itemT > 9) useItem(p);
}
const padWas = [false, false];

const aiOut = {};
stage.onFrame((t, dtReal) => {
  // timeScale serve solo alle verifiche automatiche (gara accelerata); in uso normale vale 1
  const dt = dtReal * game.timeScale;
  if (!players[0].vis) { updateMenuCam(dt); camA.position.copy(menuCam.pos); camA.lookAt(menuCam.look); render(); return; }
  const running = !game.paused;
  if (running) {
    // comandi
    for (const p of players) {
      if (p.kind === 'remote') continue;
      if (p.kind === 'human' && game.state !== 'menu') humanInput(p, p.input);
      else if (p.kind === 'cpu' && (game.state === 'race' || game.state === 'done')) Object.assign(p.input, aiInput(T, p.sim, players[0].sim, cfg.level, aiOut));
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
      for (const p of players) if (p.kind !== 'remote') stepCar(T, p.sim, p.input, h, { tune: p.kind === 'cpu' ? (p.input.tune || 1) : 1 });
      collideCars(players[0].sim, players[1].sim);
    }
    if (cfg.mode === 'online' && game.state !== 'menu') netFrame();
    stepRace(dt);
    power.update(dt, t, players, { racing: game.state === 'race' || game.state === 'done' });
    hazards.update(dt, t, players, { racing: game.state === 'race', auto: cfg.mode !== 'online' || net.host });
    for (const p of players) {
      cpuItems(p, dt);
      // gamepad: X o B usa l'oggetto
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      const pad = pads[cfg.mode === 'online' ? 0 : p.i];
      const pr = !!(pad && ((pad.buttons[2] && pad.buttons[2].pressed) || (pad.buttons[1] && pad.buttons[1].pressed)));
      if (pr && !padWas[p.i] && p.kind === 'human') useItem(p);
      padWas[p.i] = pr;
    }
    for (const p of players) handleEvents(p, t);
    smoke.update(dt, 0);
  }

  // telecamere
  const duo = cfg.mode === 'duo' && game.state !== 'menu';
  if (game.state === 'menu') {
    updateMenuCam(dt);
    camA.position.copy(menuCam.pos); camA.lookAt(menuCam.look); camA.fov = 50;
  } else {
    updateMenuCam(dt * 0.2);
    chaseCam(players[me()], camA, dt);
    if (duo) chaseCam(players[1], camB, dt);
  }

  // auto, suono
  const right = new THREE.Vector3().setFromMatrixColumn(camA.matrixWorld, 0);
  for (const p of players) {
    p.vis.update(p.sim, running ? dt : 0, t);
    if (game.state === 'menu') garage.place(p.i, p.vis.group, dt);
    if (p.revT > 0) p.revT = Math.max(0, p.revT - dt / 1.3);
    updateSound(p, camA.position, right);
  }
  updateHud(dt);
  drawMinimap();
  document.documentElement.classList.toggle('is-racing', game.state !== 'menu' && !game.paused && $('.results').hidden);
  render(duo);
});

function render(duo = false) {
  const W = window.innerWidth, H = window.innerHeight;
  const cars = players.map((p) => p.sim && { x: p.sim.x, z: p.sim.z, h: p.sim.h, brakeLight: p.sim.brakeLight });
  renderer.setScissorTest(duo);
  if (!duo) {
    renderer.setViewport(0, 0, W, H);
    camA.aspect = W / H; camA.updateProjectionMatrix();
    track.update(camA, cars);
    renderer.render(scene, camA);
    layoutHud(false);
    return;
  }
  // schermo diviso: affiancato se lo schermo è largo, uno sopra l'altro se è stretto
  const side = W / H >= 1.15;
  document.documentElement.classList.toggle('is-split-v', !side);
  const views = side
    ? [[0, 0, W / 2, H], [W / 2, 0, W / 2, H]]
    : [[0, H / 2, W, H / 2], [0, 0, W, H / 2]];
  [camA, camB].forEach((cam, i) => {
    const [x, y, w, h] = views[i];
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    track.update(cam, cars);
    renderer.render(scene, cam);
  });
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
});

// per le verifiche automatiche
// ---------------------------------------------------------------------------------------------
// Online: stanza, scelta dell'auto, partenza comandata dall'host, stato delle auto 30 volte al secondo
// ---------------------------------------------------------------------------------------------
const net = { conn: null, host: false, me: 0, code: '', peer: false, goRand: 0, sendT: 0, sentEvents: [], peerCar: null, imps: [] };
function me() { return cfg.mode === 'online' ? net.me : 0; }

const STATUS = {
  waiting: ['Waiting for a friend to join…', ''],
  peer: ['Friend connected', 'is-on'],
  direct: ['Friend connected · direct link', 'is-on'],
  relay: ['Friend connected · relay link', 'is-on'],
  reconnecting: ['Connection lost, retrying…', ''],
  error: ['Online play is not reachable right now', 'is-off'],
  taken: ['This room already has a host: pick another code', 'is-off'],
  nohost: ['Waiting for the room creator…', ''],
  left: ['Your friend left the room', 'is-off'],
};
function netStatus(k) {
  const [txt, cls] = STATUS[k] || STATUS.waiting;
  $('.js-net-status').textContent = txt;
  $('.js-net-dot').className = `online__dot js-net-dot ${cls}`;
}
function updateStartBtn() {
  const b = $('.start');
  if (cfg.mode !== 'online') { b.disabled = false; b.textContent = 'Start race'; return; }
  b.disabled = !(net.conn && net.peer && net.host);
  b.textContent = !net.conn ? 'Create or join a room' : !net.peer ? 'Waiting for a friend' : net.host ? 'Start race' : 'The host starts the race';
}

async function openRoom(code, host) {
  leaveRoom();
  // il gesto (clic su Crea o Entra) serve anche a sbloccare l'audio: la partenza arriverà da un messaggio
  await Promise.all(players.map((p) => p.sound.start()));
  Object.assign(net, { code, host, me: host ? 0 : 1, peer: false, peerCar: null });
  $('.js-online-actions').hidden = true;
  $('.js-room').hidden = false;
  $('.js-room-code').textContent = code;
  netStatus('waiting');
  // la mia auto passa al mio posto in griglia
  const mine = $('[data-group="car0"] .is-on').dataset.v;
  setCar(players[net.me], mine);
  net.conn = joinRoom(code, {
    host,
    onStatus: (k) => { if (k === 'direct' || k === 'relay') { if (net.peer) netStatus(k); } else if (!net.peer || k === 'reconnecting') netStatus(k); },
    onPeer: (on) => {
      net.peer = on;
      netStatus(on ? 'peer' : 'left');
      if (on) { net.conn.send({ t: 'car', key: players[net.me].carKey }); if (PAINT[net.me].key) net.conn.send({ t: 'paint', c: PAINT[net.me].key }); }
      else if (game.state !== 'menu' && game.state !== 'done') showBanner('Your rival left the race', 2400);
      updateStartBtn();
    },
    onMessage: onNetMessage,
  });
  history.replaceState(null, '', `?room=${code}${location.search.includes('net=local') ? '&net=local' : ''}`);
  updateStartBtn();
}
function leaveRoom() {
  if (net.conn) net.conn.close();
  Object.assign(net, { conn: null, peer: false });
  $('.js-online-actions').hidden = false;
  $('.js-room').hidden = true;
  updateStartBtn();
}

function onNetMessage(m) {
  const other = players[1 - net.me];
  if (m.t === 'car' && MODELS[m.key] && other.carKey !== m.key) setCar(other, m.key);
  if (m.t === 'start' && !net.host) {
    cfg.laps = m.laps; net.goRand = m.go;
    if (MODELS[m.car] && other.carKey !== m.car) setCar(other, m.car).then(() => { closeOverlays(); startRace(); });
    else { closeOverlays(); startRace(); }
  }
  if (m.t === 'item') power.remote(other, players, m);
  if (m.t === 'paint') setPaint(other, m.c, false);
  if (m.t === 'haz' && !net.host) hazards.announce(m.kind);
  if (m.t === 'again' && net.host && (game.state === 'done' || game.state === 'menu')) showBanner('Your rival wants a rematch', 2200);
  if (m.t === 's') {
    other.snaps = other.snaps || [];
    other.snaps.push({ at: performance.now(), d: m });
    if (other.snaps.length > 30) other.snaps.shift();
    if (m.ev && m.ev.length) other.sim.events.push(...m.ev);
    if (m.hit) other.sim.hitWall = Math.max(other.sim.hitWall, m.hit);
    if (m.imp && other.vis) m.imp.forEach((im) => other.vis.dent(im));
  }
}

function onlineStart() {
  if (!net.host || !net.peer) return;
  net.goRand = Math.random();
  net.conn.send({ t: 'start', laps: cfg.laps, go: net.goRand, car: players[net.me].carKey });
  closeOverlays();
  startRace();
}

// invio: posizione e stato dell'auto locale, con gli eventi (cambi marcia, scoppi) accumulati dall'ultimo invio
const SNAP_KEYS = ['x', 'z', 'h', 'drift', 'v', 'rpm', 'steer', 's', 'i', 'gear', 'charge', 'boost', 'brakeLight', 'burn', 'slide', 'off', 'want', 'throttle', 'spool', 'accel', 'latAcc',
  'y', 'vy', 'air', 'ground', 'rollA', 'wheelOff', 'damage', 'shield', 'magnet'];
const ANGLE = new Set(['h', 'drift', 'steer']);
function netFrame() {
  const mine = players[net.me];
  if (mine.sim.events.length) net.sentEvents.push(...mine.sim.events.filter((e) => e !== 'shift' || net.sentEvents.length < 4));
  const now = performance.now();
  if (now - net.sendT >= 33 && net.conn && net.peer) {
    net.sendT = now;
    const d = { t: 's' };
    for (const k of SNAP_KEYS) { const v = mine.sim[k]; d[k] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v; }
    Object.assign(d, { lap: mine.lap, prog: mine.progress, fin: mine.finished, finT: mine.finishT, best: mine.best === Infinity ? null : mine.best, ev: net.sentEvents.splice(0), imp: net.imps.splice(0, 3), hit: Math.round(Math.max(mine.sim.hitWall, mine.sim.hitCar) * 100) / 100 });
    net.conn.sendFast(d);
  }
  // l'auto dell'altro: interpolata fra due stati ricevuti, 110 ms indietro (150 se passa dal relay)
  const other = players[1 - net.me];
  const sn = other.snaps;
  if (!sn || !sn.length) return;
  const tR = now - (net.conn.link === 'direct' ? 110 : 160);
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
// giri, arrivo e progresso dell'altro li decide il suo browser
function applyRemoteRace(p) {
  const sn = p.snaps && p.snaps[p.snaps.length - 1];
  if (!sn) return;
  const d = sn.d;
  if (d.lap > p.lap && d.lap === cfg.laps - 1 && !game.finalShown && cfg.laps > 1) { game.finalShown = true; showBanner('Final lap', 1600); }
  p.lap = d.lap; p.progress = d.prog; p.best = d.best ?? Infinity;
  if (d.fin && !p.finished) { p.finishT = d.finT; finish(p); p.finishT = d.finT; }
}

$('.js-create').addEventListener('click', () => openRoom(roomCode(), true));
$('.js-join').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#room-code').value.trim().toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(code)) openRoom(code, false);
  else $('#room-code').focus();
});
$('.js-leave').addEventListener('click', () => { leaveRoom(); history.replaceState(null, '', location.pathname); });
$('.js-copy').addEventListener('click', async (e) => {
  const url = `${location.origin}${location.pathname}?room=${net.code}`;
  try { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copied'; } catch (err) { e.target.textContent = url; }
  setTimeout(() => { e.target.textContent = 'Copy invite link'; }, 2200);
});
window.addEventListener('pagehide', () => net.conn && net.conn.close());
// link d'invito: ?room=CODE apre la modalità online con il codice già scritto (serve un clic per l'audio)
{
  const q = new URLSearchParams(location.search).get('room');
  if (q && netAvailable()) {
    $('[data-mode="online"]').click();
    $('#room-code').value = q.toUpperCase().slice(0, 4);
  }
}

window.__race = { game, players, cfg, T, startRace, setPause, net, power, hazards };
