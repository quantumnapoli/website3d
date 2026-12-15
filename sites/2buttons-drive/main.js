// Two Buttons — Test drive.
// Una Mustang su una strada di notte: un pulsante accende il motore, l'altro (tenuto premuto) accelera.
// Le ruote girano di distanza ÷ raggio, la strada scorre sotto l'auto, il suono del motore è sintetizzato
// (engine-sound.js) e segue giri, carico e velocità. Lo scroll sposta la camera fra quattro inquadrature.
// Si sterza fra le corsie, il boost spinge con fiamme blu e rosse, il turbo fischia e sfiata, lo scarico
// scoppietta con fiammate vere (effects.js); trascinando col mouse si gira la camera attorno all'auto.
import {
  THREE, gsap, smoothScroll, autoReveal, boot, scrollProgress, webglAvailable, noWebGLFallback,
  customCursor, createStage, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { EngineSound } from './engine-sound.js';
import { createFlames, createSmoke, createLampGlows } from './effects.js';
import { createWorld } from './world.js';
import { createTraffic } from './traffic.js';

smoothScroll();
customCursor();
autoReveal();

// ---------------------------------------------------------------------------------------------
// Costanti del modello (misurate sul GLB: asse X = lunghezza, muso verso +X, Y in alto)
// ---------------------------------------------------------------------------------------------
const WHEEL_R = 0.515;          // raggio della ruota in unità del modello
const GROUND_Y = 0.153 - WHEEL_R; // le ruote hanno il centro a y = 0.153
const CAR_Z = 0.116;            // asse di simmetria dell'auto
const UNIT_M = 4.7 / 6.97;      // metri per unità: l'auto è lunga 6,97 unità, una Mustang circa 4,7 m
const LAMP_GAP = 28;            // distanza fra i lampioni, in unità
const BADGES = ['M_GrillLogo1', 'M_GrillLogo2', 'M_BackLogo1', 'M_GasCapLogo', 'M_IntakeText1', 'M_IntakeText2'];

// ---------------------------------------------------------------------------------------------
// Simulazione: cambio a cinque marce, giri dal rapporto velocità/marcia, spinta che cala con la velocità
// ---------------------------------------------------------------------------------------------
const GEAR_TOP = [0, 58, 98, 142, 192, 290]; // velocità massima di ogni marcia (km/h), indice 0 = folle
const GEAR_PUSH = [0, 30, 21, 14, 9.5, 6];   // accelerazione a gas pieno (km/h al secondo)
const IDLE = 850, REDLINE = 6900;

const sim = {
  on: false, throttle: 0, target: 0, kmh: 0, rpm: 0, gear: 0, shiftT: 0, dist: 0, accel: 0,
  spinF: 0, spinR: 0,
  // sterzo e posizione laterale (z rispetto al centro della corsia), imbardata e accelerazione laterale
  steerT: 0, steer: 0, lat: 0, latV: 0, latA: 0, yaw: 0,
  // turbo e boost
  spool: 0, boost: false, charge: 1, burn: 0, want: false,
  events: [],
};
const LAT_MIN = -4.75, LAT_MAX = 0.6; // bordi della strada meno mezza auto
// stato dello Studio: camera scelta, modalità, foto, sterzo con inclinazione; scatto (assegnato dalla scena)
const app = { cam: 'scroll', mode: 'free', photo: false, tilt: false, shake: 0, snap: null };

function stepSim(dt) {
  if (!sim.on) return;
  // boost: si consuma mentre è attivo, si ricarica da solo; tenerlo premuto equivale anche al gas
  if (sim.boost) { sim.charge -= dt * 0.34; if (sim.charge <= 0) { sim.charge = 0; setBoost(false); } }
  else sim.charge = Math.min(1, sim.charge + dt * 0.11);
  const want = sim.target > 0 || sim.boost;
  const wasWant = sim.want;
  sim.want = want;
  sim.throttle += ((want ? 1 : 0) - sim.throttle) * Math.min(1, dt * 9);

  if (sim.gear === 0 && want) sim.gear = 1;
  let a;
  if (sim.shiftT > 0) {
    sim.shiftT -= dt;
    a = sim.boost ? 4 : -1.5;
  } else if (want && sim.gear > 0) {
    a = GEAR_PUSH[sim.gear] * sim.throttle * (1 - sim.kmh / 262);
    if (sim.boost) a = Math.max(a, 0) + 15 * (1 - sim.kmh / 300);
  } else {
    a = -(3.5 + sim.kmh * 0.045); // rilascio: freno motore e attriti
  }
  sim.accel += (a - sim.accel) * Math.min(1, dt * 6);
  sim.kmh = Math.min(sim.boost ? 290 : 255, Math.max(0, sim.kmh + a * dt));

  // giri: dalla velocità nella marcia inserita; da fermo o quasi la frizione slitta e i giri salgono col gas
  let rpm = IDLE;
  if (sim.gear > 0) rpm = (sim.kmh / GEAR_TOP[sim.gear]) * REDLINE;
  const slip = IDLE + sim.throttle * 2600 * Math.max(0, 1 - sim.kmh / 28);
  rpm = Math.max(rpm, slip, IDLE);
  if (sim.shiftT > 0) rpm *= 0.97;

  // cambio automatico: su a 6.500 giri col gas, giù quando i giri scendono troppo
  if (sim.shiftT <= 0) {
    if (want && rpm > 6500 && sim.gear < 5) {
      sim.gear++; sim.shiftT = 0.22; sound.shift();
      // a ogni cambiata in pressione lo scarico spara un colpo
      if (sim.spool > 0.5) sim.events.push({ type: 'pop', delays: sound.pop(1), power: 0.7 });
    }
    else if (sim.gear > 1 && rpm < (want ? 2600 : 1500)) { sim.gear--; }
    else if (sim.kmh < 1 && !want) sim.gear = 0;
  }
  sim.rpm += (Math.min(rpm, REDLINE + 150) - sim.rpm) * Math.min(1, dt * 14);
  // limitatore: a fondo scala vibra intorno alla linea rossa e ogni tanto scoppia
  if (sim.rpm > REDLINE && want) {
    sim.rpm -= Math.random() * 260;
    if (Math.random() < dt * 3) sim.events.push({ type: 'pop', delays: sound.pop(1), power: 0.6 });
  }

  // turbo: la pressione sale col carico e con i giri, scende in fretta quando si molla
  const rpmN = Math.min(1, sim.rpm / REDLINE);
  const spoolT = want ? Math.min(1, sim.throttle * (0.3 + 0.7 * rpmN) + (sim.boost ? 0.35 : 0)) : 0;
  sim.spool += (spoolT - sim.spool) * Math.min(1, dt * (want ? 1.5 : 6));

  // si molla il gas: sfiato del turbo e scoppi allo scarico con fiammate
  if (wasWant && !want) {
    if (sim.spool > 0.4) sound.blowOff(Math.min(1, sim.spool * 1.2));
    if (sim.rpm > 4000 && Math.random() < 0.85) sim.events.push({ type: 'pop', delays: sound.pop(), power: 1 });
  }

  // sterzo: la velocità laterale cresce con la velocità di marcia; ai bordi della strada l'auto si ferma
  sim.steer += (sim.steerT - sim.steer) * Math.min(1, dt * 6);
  const speedF = Math.min(1, sim.kmh / 25);
  const latDrive = -sim.steer * speedF * (2.4 + sim.kmh * 0.035);
  const prevV = sim.latV;
  // sottopassi fissi: il bordo resta morbido anche quando il frame rate cala
  const steps = Math.min(30, Math.ceil(dt / (1 / 120)));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    // bordo morbido: avvicinandosi al limite lo spostamento laterale si smorza da solo e il muso si
    // raddrizza piano (l'imbardata segue la velocità laterale); se lo supera di poco, una molla lo riporta dentro
    // la velocità verso il bordo non supera lo spazio rimasto × 1,6: si avvicina rallentando, senza urti
    let latVT = latDrive;
    if (latVT < 0) latVT = Math.max(latVT, -Math.max(0, sim.lat - LAT_MIN) * 1.6);
    if (latVT > 0) latVT = Math.min(latVT, Math.max(0, LAT_MAX - sim.lat) * 1.6);
    if (sim.lat < LAT_MIN) latVT += (LAT_MIN - sim.lat) * 1.6;
    if (sim.lat > LAT_MAX) latVT += (LAT_MAX - sim.lat) * 1.6;
    sim.latV += (latVT - sim.latV) * Math.min(1, h * 3.5);
    sim.lat += sim.latV * h;
  }
  sim.lat = Math.min(LAT_MAX + 0.5, Math.max(LAT_MIN - 0.5, sim.lat)); // sicurezza, di norma non scatta
  sim.latA += ((sim.latV - prevV) / Math.max(dt, 1e-3) - sim.latA) * Math.min(1, dt * 8);
  const vUnits = Math.max(2, (sim.kmh / 3.6) / UNIT_M);
  sim.yaw = -Math.atan2(sim.latV, vUnits) * 1.1;

  // partenza bruciando le gomme: in prima, da quasi fermi, a gas pieno
  sim.burn = want && sim.gear === 1 && sim.kmh < 40 && sim.throttle > 0.6 ? 1 - sim.kmh / 40 : 0;
  const squeal = Math.max(sim.burn, Math.min(1, Math.max(0, Math.abs(sim.latA) - 1.2) / 5) * Math.min(1, sim.kmh / 40));
  sound.squeal(squeal);

  sound.set({ rpm: sim.rpm, load: want ? sim.throttle : 0, speed: sim.kmh });
  sound.setTurbo(sim.spool, sim.boost);
}

// ---------------------------------------------------------------------------------------------
// Suono e comandi
// ---------------------------------------------------------------------------------------------
const sound = new EngineSound();
const $ = (s) => document.querySelector(s);
const ignition = $('.ignition'), throttleBtn = $('.throttle'), hud = $('.hud'), hint = $('.hint');
const kmhEl = $('.js-kmh'), rpmEl = $('.js-rpm'), gearEl = $('.js-gear'), ring = $('.throttle__ring');
const soundBtn = $('.sound');
const boostBtn = $('.boost'), steerBtns = document.querySelectorAll('.steer');

ignition.addEventListener('click', async () => {
  ignition.disabled = true;
  await sound.start();
  sim.on = true; sim.rpm = IDLE;
  gsap.to(ignition, { autoAlpha: 0, scale: 0.9, duration: 0.4, onComplete: () => ignition.remove() });
  setTimeout(() => {
    hud.hidden = false; throttleBtn.hidden = false; hint.hidden = false; boostBtn.hidden = false;
    steerBtns.forEach((b) => { b.hidden = false; });
    gsap.from([hud, '.controls', hint], { autoAlpha: 0, y: 16, stagger: 0.08, duration: 0.6, ease: 'power3.out' });
  }, 700);
});

const press = (v) => {
  if (!sim.on) return;
  sim.target = v ? 1 : 0;
  throttleBtn.classList.toggle('is-down', v);
  if (v) hint.hidden = true;
};
throttleBtn.addEventListener('pointerdown', (e) => { throttleBtn.setPointerCapture(e.pointerId); press(true); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => throttleBtn.addEventListener(ev, () => press(false)));
throttleBtn.addEventListener('contextmenu', (e) => e.preventDefault());
// boost: si tiene premuto (Shift o pulsante), parte solo con un po' di carica
function setBoost(v) {
  if (v && (!sim.on || sim.charge < 0.2 || sim.boost)) return;
  if (!v && !sim.boost) return;
  sim.boost = v;
  boostBtn.classList.toggle('is-on', v);
  document.documentElement.classList.toggle('is-boost', v);
  if (v) { sound.boostKick(); hint.hidden = true; }
}
// sterzo: -1 destra, +1 sinistra (guardando nella direzione di marcia)
const steerKeys = { left: false, right: false };
let tilt = 0; // -1..1 dall'inclinazione del telefono (già con il segno dello sterzo)
const updateSteer = () => { sim.steerT = Math.max(-1, Math.min(1, (steerKeys.left ? 1 : 0) - (steerKeys.right ? 1 : 0) + (app.tilt ? tilt : 0))); };
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
window.addEventListener('keydown', (e) => {
  if (!sim.on || e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); press(true); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') setBoost(true);
  if (KEYS[e.code]) { e.preventDefault(); steerKeys[KEYS[e.code]] = true; updateSteer(); }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') press(false);
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') setBoost(false);
  if (KEYS[e.code]) { steerKeys[KEYS[e.code]] = false; updateSteer(); }
});
const holdButton = (el, down, up) => {
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); el.classList.add('is-down'); down(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => el.addEventListener(ev, () => { el.classList.remove('is-down'); up(); }));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
};
holdButton(boostBtn, () => setBoost(true), () => setBoost(false));
steerBtns.forEach((b) => holdButton(b, () => { steerKeys[b.dataset.dir] = true; updateSteer(); }, () => { steerKeys[b.dataset.dir] = false; updateSteer(); }));
const releaseAll = () => { press(false); setBoost(false); steerKeys.left = steerKeys.right = false; updateSteer(); };
window.addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => { releaseAll(); sound.suspend(document.hidden); });

// colore della vernice: cambia il materiale condiviso da tutti i pezzi di carrozzeria
const paintDots = document.querySelectorAll('.paints__dot');
paintDots.forEach((d) => d.addEventListener('click', () => {
  paintDots.forEach((o) => { const on = o === d; o.classList.toggle('is-on', on); o.setAttribute('aria-checked', String(on)); });
  window.dispatchEvent(new CustomEvent('paint', { detail: { color: d.dataset.color, metal: +d.dataset.metal } }));
}));
// ---------------------------------------------------------------------------------------------
// Studio: finitura, cerchi, ora, meteo, camera, modalità corsa nel traffico, foto, sterzo inclinando
// ---------------------------------------------------------------------------------------------
const studio = $('#studio'), studioBtn = $('.studio-btn');
const emit = (key, value) => window.dispatchEvent(new CustomEvent('studio', { detail: { key, value } }));
const openStudio = (open) => { studio.hidden = !open; studioBtn.setAttribute('aria-expanded', String(open)); };
studioBtn.addEventListener('click', () => openStudio(studio.hidden));
studio.querySelectorAll('.chips').forEach((grp) => grp.addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b || !grp.contains(b)) return;
  grp.querySelectorAll('.chip').forEach((o) => o.classList.toggle('is-on', o === b));
  const key = grp.dataset.group, v = b.dataset.v;
  if (key === 'cam') { app.cam = v; document.documentElement.classList.toggle('cam-fixed', v !== 'scroll'); }
  else if (key === 'mode') setMode(v);
  else if (key === 'rain') { emit('rain', v === 'rain'); sound.setRain(v === 'rain' ? 1 : 0); }
  else emit(key, v);
}));
studio.querySelector('.range').addEventListener('input', (e) => {
  emit('tod', e.target.value / 100);
  document.documentElement.classList.toggle('is-day', e.target.value > 55); // di giorno i pulsanti e i testi si scuriscono per restare leggibili
});

const runEl = $('.run'), cdEl = $('.countdown'), toastEl = $('.toast'), resEl = $('.result');
const runT = $('.js-run-time'), runD = $('.js-run-dist'), runH = $('.js-run-hits'), runB = $('.js-run-best');
const RUN_LEN = 2000, PENALTY = 3, BEST_KEY = 'twobuttons-drive-best';
const run = { state: 'off', t: 0, dist: 0, hits: 0, hudT: 0, last: 0 };
const getBest = () => { try { return parseFloat(localStorage.getItem(BEST_KEY)) || null; } catch { return null; } };
let toastTimer, cdTimer;
function showToast(msg) {
  toastEl.textContent = msg; toastEl.hidden = false;
  gsap.killTweensOf(toastEl);
  gsap.fromTo(toastEl, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.15 });
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 1500);
}
function updateRunHud(force) {
  if (!force && run.hudT < 0.1) return;
  run.hudT = 0;
  runT.textContent = run.t.toFixed(1);
  runD.textContent = Math.min(RUN_LEN, Math.round(run.dist));
  runH.textContent = run.hits;
  const b = getBest(); runB.textContent = b ? b.toFixed(1) + ' s' : '–';
}
function setMode(v) {
  app.mode = v;
  studio.querySelector('.js-run-note').hidden = studio.querySelector('.js-run-start').hidden = v !== 'run';
  if (v === 'free') endRun();
}
function endRun() { run.state = 'off'; clearTimeout(cdTimer); runEl.hidden = true; cdEl.hidden = true; resEl.hidden = true; }
function startRun() {
  if (!sim.on) { showToast('Start the engine first'); return; }
  openStudio(false);
  clearTimeout(cdTimer);
  Object.assign(run, { state: 'count', t: 0, dist: 0, hits: 0, hudT: 1 });
  Object.assign(sim, { kmh: 0, gear: 0, lat: 0, latV: 0, charge: 1 });
  runEl.hidden = false; resEl.hidden = true; updateRunHud(true);
  let n = 3;
  const tick = () => {
    if (run.state !== 'count') return;
    cdEl.hidden = false;
    if (n > 0) {
      cdEl.textContent = n; sound.beep(660); n--;
      gsap.fromTo(cdEl, { scale: 1.35, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3 });
      cdTimer = setTimeout(tick, 900);
    } else {
      cdEl.textContent = 'GO'; sound.beep(1320, 0.35); run.state = 'go';
      gsap.fromTo(cdEl, { scale: 1.35, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3 });
      cdTimer = setTimeout(() => { cdEl.hidden = true; }, 800);
    }
  };
  tick();
}
function finishRun() {
  run.state = 'done'; run.dist = RUN_LEN;
  const total = run.t + run.hits * PENALTY, prev = getBest();
  const isBest = !prev || total < prev;
  if (isBest) { try { localStorage.setItem(BEST_KEY, String(total)); } catch { /* storage non disponibile */ } }
  resEl.querySelector('.js-res-time').textContent = total.toFixed(1);
  resEl.querySelector('.js-res-sub').textContent = `${run.t.toFixed(1)} s + ${run.hits} hit${run.hits === 1 ? '' : 's'} × ${PENALTY} s` + (isBest ? ' · New best!' : ` · Best ${prev.toFixed(1)} s`);
  resEl.dataset.text = `Two Buttons traffic run: ${total.toFixed(1)} s with ${run.hits} hit${run.hits === 1 ? '' : 's'}. Can you beat it? ${location.href.split('#')[0]}`;
  resEl.hidden = false; sound.beep(1320, 0.4); updateRunHud(true);
}
function onCrash() {
  sim.kmh *= 0.4; sim.accel = -18; app.shake = 0.6; sound.crash();
  if (run.state === 'go') { run.hits++; showToast(`Hit! +${PENALTY} s`); } else showToast('Hit!');
}
function stepRun(dt, v) {
  if (run.state === 'go') { run.t += dt; run.dist += v * UNIT_M * dt; run.hudT += dt; updateRunHud(); if (run.dist >= RUN_LEN) finishRun(); }
}
studio.querySelector('.js-run-start').addEventListener('click', startRun);
resEl.querySelector('.js-res-again').addEventListener('click', startRun);
resEl.querySelector('.js-res-close').addEventListener('click', () => { resEl.hidden = true; });
resEl.querySelector('.js-res-copy').addEventListener('click', async (e) => {
  try { await navigator.clipboard.writeText(resEl.dataset.text); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy failed'; }
  setTimeout(() => { e.target.textContent = 'Copy result'; }, 1600);
});

// sterzo inclinando il telefono: gamma in verticale, beta in orizzontale (da provare su un dispositivo vero)
const tiltBtn = $('.js-tilt');
if (isMobile || 'ontouchstart' in window) tiltBtn.hidden = false;
function onOrient(e) {
  const a = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  const deg = (a === 0 ? e.gamma : a === 90 ? e.beta : (a === 270 || a === -90) ? -e.beta : -e.gamma) || 0;
  const d = Math.sign(deg) * Math.max(0, Math.abs(deg) - 3);
  tilt = -Math.max(-1, Math.min(1, d / 22)); // inclinare a destra = sterzare a destra
  updateSteer();
}
tiltBtn.addEventListener('click', async () => {
  if (!app.tilt) {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
        if (await DeviceOrientationEvent.requestPermission() !== 'granted') { showToast('Tilt not allowed'); return; }
      }
    } catch { showToast('Tilt not available'); return; }
    window.addEventListener('deviceorientation', onOrient); app.tilt = true; showToast('Tilt to steer on');
  } else { window.removeEventListener('deviceorientation', onOrient); app.tilt = false; tilt = 0; updateSteer(); }
  tiltBtn.setAttribute('aria-pressed', String(app.tilt));
});

// modalità foto
const photoBar = $('.photo-bar');
function setPhoto(on) {
  app.photo = on; document.documentElement.classList.toggle('is-photo', on); photoBar.hidden = !on;
  if (on) openStudio(false);
}
$('.js-photo').addEventListener('click', () => setPhoto(true));
$('.js-photo-exit').addEventListener('click', () => setPhoto(false));
$('.js-photo-snap').addEventListener('click', () => app.snap && app.snap());
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { if (app.photo) setPhoto(false); else openStudio(false); }
  if (e.code === 'KeyP' && !e.repeat) setPhoto(!app.photo);
});

soundBtn.addEventListener('click', () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.querySelector('.sound__label').textContent = on ? 'Sound on' : 'Sound off';
  sound.setMuted(!on);
});

let hudT = 0;
function updateHud(dt) {
  hudT += dt;
  if (!sim.on || hudT < 1 / 20) return;
  hudT = 0;
  kmhEl.textContent = Math.round(sim.kmh);
  gearEl.textContent = sim.gear === 0 ? 'N' : sim.gear;
  const r = Math.min(1, sim.rpm / 7200);
  rpmEl.style.transform = `scaleX(${r.toFixed(3)})`;
  ring.style.strokeDashoffset = (339.3 * (1 - r)).toFixed(1);
  boostBtn.style.setProperty('--charge', sim.charge.toFixed(3));
  boostBtn.classList.toggle('is-low', sim.charge < 0.2 && !sim.boost);
}

// ---------------------------------------------------------------------------------------------
// Scena
// ---------------------------------------------------------------------------------------------
function buildScene() {
  const stage = createStage({ fov: 30, near: 0.1, far: 400, cameraPosition: [-1.6, 1.5, 12.5], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const FOG = new THREE.Color('#07080c');
  scene.fog = new THREE.Fog(FOG, 40, 170);

  const moon = new THREE.DirectionalLight('#9fb0ff', 0.9);
  moon.position.set(-6, 10, 8); scene.add(moon);
  const rim = new THREE.DirectionalLight('#ff6a7e', 0.6);
  rim.position.set(-10, 3, -6); scene.add(rim);
  const hemi = new THREE.HemisphereLight('#2b3150', '#050506', 0.5);
  scene.add(hemi);

  // due luci che seguono i lampioni più vicini: la luce passa sulla carrozzeria a ogni lampione
  const lampLights = [0, 1].map(() => {
    const l = new THREE.PointLight('#ffd9a8', 0, 34, 1.4);
    scene.add(l); return l;
  });

  // cielo, ora del giorno, pioggia e ambiente riflesso (world.js)
  const world = createWorld({ scene, renderer, lights: { sun: moon, rim, hemi, lampLights }, mobile: isMobile });
  window.addEventListener('studio', (e) => {
    const { key, value } = e.detail;
    if (key === 'tod') world.setTime(value);
    if (key === 'rain') world.setRain(value);
  });
  const road = buildRoad(); scene.add(road.mesh);
  const lamps = buildLamps(); scene.add(lamps.group);
  const streaks = buildStreaks(isMobile ? 90 : 180); scene.add(streaks.mesh);
  const bokeh = buildBokeh(isMobile ? 120 : 240); scene.add(bokeh.points);

  const car = { ready: false };
  const loaded = loadCar(scene, car);
  const smoke = createSmoke(scene, isMobile ? 50 : 80);
  const traffic = createTraffic(scene, { laneZ: [CAR_Z, CAR_Z - 4.2], groundY: GROUND_Y, carX: -0.4, unitM: UNIT_M });

  // scatto: rende un fotogramma, ci mette sopra il logo e lo scarica (o lo condivide su telefono)
  const logoImg = new Image(); logoImg.src = 'media/logo-two-buttons.svg';
  app.snap = async () => {
    renderer.render(scene, camera);
    const src = renderer.domElement;
    const out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
    const g = out.getContext('2d'); g.drawImage(src, 0, 0);
    if (logoImg.complete && logoImg.naturalWidth) {
      const lw = out.width * 0.16, lh = lw * 243 / 551, m = out.width * 0.03;
      g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = out.width * 0.01;
      g.drawImage(logoImg, m, out.height - lh - m, lw, lh);
    }
    const blob = await new Promise((res) => out.toBlob(res, 'image/png'));
    const flash = document.createElement('div'); flash.className = 'flash'; document.body.appendChild(flash);
    gsap.fromTo(flash, { opacity: 0.85 }, { opacity: 0, duration: 0.5, onComplete: () => flash.remove() });
    const file = new File([blob], 'two-buttons-mustang.png', { type: 'image/png' });
    if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Two Buttons' }); return; } catch { /* annullato: scarica */ }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  // camera libera: trascinando col mouse si gira attorno all'auto, dopo un attimo torna all'inquadratura
  const orbit = { yaw: 0, pitch: 0, drag: false, idle: 9, x: 0, y: 0 };
  window.addEventListener('pointerdown', (e) => {
    if ((e.pointerType !== 'mouse' && !app.photo) || e.button !== 0 || e.target.closest('button, a, input, .drive, .nav, .studio, .photo-bar, .result')) return;
    e.preventDefault(); // niente selezione del testo mentre si trascina
    orbit.drag = true; orbit.x = e.clientX; orbit.y = e.clientY;
    document.documentElement.classList.add('is-dragging');
  });
  window.addEventListener('pointermove', (e) => {
    if (!orbit.drag) return;
    orbit.yaw -= (e.clientX - orbit.x) * 0.006;
    orbit.pitch = Math.max(-0.45, Math.min(0.7, orbit.pitch + (e.clientY - orbit.y) * 0.004));
    orbit.x = e.clientX; orbit.y = e.clientY; orbit.idle = 0;
  });
  ['pointerup', 'pointercancel'].forEach((ev) => window.addEventListener(ev, () => { orbit.drag = false; document.documentElement.classList.remove('is-dragging'); }));
  const sph = new THREE.Spherical(), off = new THREE.Vector3();
  let boostFx = 0, puffT = 0;

  // inquadrature: posizione camera, punto guardato, campo visivo
  const SHOTS = isMobile ? [
    { pos: [-0.5, 2.6, 25], look: [-0.5, -0.9, 0.1], fov: 34 },
    { pos: [12.5, 1.6, 9.5], look: [0.3, -0.3, 0.2], fov: 34 },
    { pos: [3.6, 0.45, 4.8], look: [1.585, 0.15, 1.2], fov: 34 },
    { pos: [-15, 3.4, 4.2], look: [0, 0.1, 0.1], fov: 34 },
  ] : [
    { pos: [-1.6, 1.5, 12.5], look: [-2.4, 0.55, 0.1], fov: 30 },
    { pos: [7.8, 0.65, 5.4], look: [0.4, 0.4, 0.2], fov: 30 },
    { pos: [2.95, 0.36, 3.7], look: [1.585, 0.15, 1.2], fov: 28 },
    { pos: [-11.5, 2.6, 3.3], look: [0, 0.6, 0.1], fov: 30 },
  ];
  // camere dello Studio, relative all'auto (x davanti, z laterale): [posizione], [punto guardato], fov desktop/mobile
  const CAMS = {
    chase: { pos: [-13, 2.6, 0], look: [3, 0.6, 0], fov: [30, 36] },
    hood: { pos: [0.95, 1.4, 0], look: [14, 1.0, 0], fov: [58, 66] },
    low: { pos: [5.6, 0.32, 2.0], look: [-0.4, 0.4, 0], fov: [38, 44] },
    top: { pos: [1.6, 13, 0], look: [-0.4, 0, 0], fov: [34, 42] },
  };
  const modePos = new THREE.Vector3(), modeLook = new THREE.Vector3();
  let camBlend = 0, modeFov = 30, lastCam = 'scroll';
  const scroll = scrollProgress(document.querySelector('main'), { start: 'top top', end: 'bottom bottom', scrub: 1.2 });
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const smooth = (x) => x * x * (3 - 2 * x);

  stage.onFrame((t, dt, ptr) => {
    stepSim(dt);
    updateHud(dt);
    const v = (sim.kmh / 3.6) / UNIT_M; // unità al secondo
    sim.dist += v * dt;
    const speedN = Math.min(1, sim.kmh / 240);

    // camera: fra due inquadrature con ease, più ampia con la velocità, tremolio ad alta velocità
    const seg = Math.min(SHOTS.length - 1.0001, scroll.p * (SHOTS.length - 1));
    const i = Math.floor(seg), f = smooth(seg - i);
    const A = SHOTS[i], B = SHOTS[i + 1];
    camPos.lerpVectors(tmpA.fromArray(A.pos), tmpB.fromArray(B.pos), f);
    camLook.lerpVectors(tmpA.fromArray(A.look), tmpB.fromArray(B.look), f);
    // la camera segue l'auto quando cambia corsia
    camLook.z += sim.lat; camPos.z += sim.lat * 0.92;
    // camera scelta nello Studio: sostituisce l'inquadratura dello scroll con una transizione morbida
    const CM = CAMS[app.cam];
    if (CM) {
      const zc = CAR_Z + sim.lat, k = Math.min(1, dt * 4);
      tmpA.set(-0.4 + CM.pos[0], CM.pos[1], zc + CM.pos[2]);
      tmpB.set(-0.4 + CM.look[0], CM.look[1], zc + CM.look[2]);
      if (lastCam !== app.cam && camBlend < 0.02) { modePos.copy(tmpA); modeLook.copy(tmpB); }
      modePos.lerp(tmpA, k); modeLook.lerp(tmpB, k);
      modeFov += (CM.fov[isMobile ? 1 : 0] - modeFov) * k;
    }
    lastCam = app.cam;
    camBlend += ((CM ? 1 : 0) - camBlend) * Math.min(1, dt * 3);
    if (camBlend > 0.001) { camPos.lerp(modePos, camBlend); camLook.lerp(modeLook, camBlend); }
    // orbita col mouse attorno al punto guardato
    if (!orbit.drag) { orbit.idle += dt; if (orbit.idle > 2.2) { const k = Math.min(1, dt * 1.6); orbit.yaw -= orbit.yaw * k; orbit.pitch -= orbit.pitch * k; } }
    if (Math.abs(orbit.yaw) + Math.abs(orbit.pitch) > 1e-4) {
      off.subVectors(camPos, camLook); sph.setFromVector3(off);
      sph.theta += orbit.yaw; sph.phi = Math.max(0.2, Math.min(1.53, sph.phi - orbit.pitch));
      camPos.copy(camLook).add(off.setFromSpherical(sph));
    } else {
      camPos.x += ptr.sx * 0.35; camPos.y += ptr.sy * 0.18;
    }
    boostFx += ((sim.boost ? 1 : 0) - boostFx) * Math.min(1, dt * (sim.boost ? 5 : 2));
    if (!reducedMotion) {
      app.shake = Math.max(0, app.shake - dt);
      const k = speedN * speedN * 0.035 + (sim.on ? 0.0015 : 0) + boostFx * 0.03 + app.shake * 0.15;
      camPos.x += Math.sin(t * 37.1) * k; camPos.y += Math.sin(t * 43.7 + 1.3) * k;
      // la camera resta un poco indietro quando l'auto accelera
      camPos.x -= sim.accel * 0.012;
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    const baseFov = (A.fov + (B.fov - A.fov) * f) * (1 - camBlend) + modeFov * camBlend;
    const fov = baseFov + speedN * 9 + boostFx * 9;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    world.update(dt, camera, v, t);
    road.update(sim.dist, camera, sim.on, CAR_Z + sim.lat, world.cur);
    lamps.update(sim.dist, lampLights);
    lampLights.forEach((l) => { l.intensity *= world.cur.lamp; });
    bokeh.points.material.opacity = 0.7 * world.cur.city;
    stepRun(dt, v);
    if (traffic.update(dt, sim.kmh, sim.lat, run.state === 'count' || run.state === 'go')) onCrash();
    streaks.update(dt, v, Math.min(1, speedN + boostFx * 0.4), boostFx);
    bokeh.update(sim.dist);
    if (car.ready) {
      updateCar(car, t, dt, v, speedN);
      // fiammate dai colpi allo scarico, fiamma continua nel boost
      for (const e of sim.events) e.delays.forEach((d) => car.flames.burst(d, 'pop', e.power * (0.8 + Math.random() * 0.3)));
      car.flames.sustain(boostFx, t);
      car.flames.update(dt, t);
      // fumo: sbuffi leggeri dallo scarico al minimo, nuvole bianche dalle gomme posteriori in partenza
      puffT -= dt;
      if (sim.on && puffT <= 0) {
        puffT = 0.22;
        if (sim.kmh < 30) car.exhaustWorld().forEach((p, i) => { if (i % 2 === 0) smoke.emit(p, { vel: [-0.6, 0.25, 0], size: 0.22, grow: 1.4, life: 1.3, alpha: 0.1 }); });
      }
      if (sim.burn > 0.05 && Math.random() < dt * 22) car.rearContactWorld().forEach((p) => {
        smoke.emit(p, { vel: [-2.2, 0.55, (Math.random() - 0.5) * 1.6], size: 0.9, grow: 1.6, life: 2.2, alpha: 0.2 + 0.4 * sim.burn, color: '#e4e6ee' });
      });
    }
    sim.events.length = 0;
    smoke.update(dt, v);
  });

  return loaded;
}

// ---------------------------------------------------------------------------------------------
// Auto: caricamento, materiali, ruote, logo sulle portiere
// ---------------------------------------------------------------------------------------------
function loadCar(scene, car) {
  const draco = new DRACOLoader().setDecoderPath('./vendor/draco/');
  const loader = new GLTFLoader().setDRACOLoader(draco);
  return new Promise((resolve) => {
    loader.load('media/mustang.glb', (gltf) => {
      const root = gltf.scene;
      // rig: si sposta di lato e ruota (imbardata) attorno al centro dell'auto
      const rig = new THREE.Group();
      rig.position.set(-0.4, 0, CAR_Z);
      scene.add(rig);
      rig.add(root);
      root.position.set(0.4, 0, -CAR_Z);
      setupMaterials(root, car);
      // aggiornare dal rig, non dalla radice: altrimenti la radice resta spostata e i loghi finiscono fuori posto
      rig.updateMatrixWorld(true);

      // il logo va proiettato prima di spostare i pezzi nei gruppi, quando tutto è ancora fermo
      const decals = buildDoorLogos(root, car);

      // gruppo carrozzeria (beccheggio in accelerazione) e quattro ruote con il perno nel centro
      const body = new THREE.Group();
      body.position.set(-0.4, 0.153, CAR_Z);
      root.add(body);
      const corners = { FL: null, FR: null, BL: null, BR: null };
      for (const c of Object.keys(corners)) {
        const tire = root.getObjectByName(`M_Wheel${c}Tire`);
        const center = tire.getWorldPosition(new THREE.Vector3());
        const steer = new THREE.Group(); steer.position.copy(center); root.add(steer);
        const spin = new THREE.Group(); steer.add(spin);
        root.children.slice().forEach((o) => {
          if (o.name.startsWith(`M_Wheel${c}`) && !/brake/i.test(o.name)) spin.attach(o);
        });
        corners[c] = { steer, spin };
      }
      root.children.slice().forEach((o) => {
        if (o === body || Object.values(corners).some((w) => w.steer === o)) return;
        body.attach(o);
      });
      decals.forEach((d) => body.attach(d));

      // bocche dei quattro scarichi (misurate sul modello), in coordinate della carrozzeria
      rig.updateMatrixWorld(true);
      const tips = [1.0, 0.866, -0.634, -0.774].map((z) => body.worldToLocal(new THREE.Vector3(-3.95, 0.248, z)));
      const flames = createFlames(body, tips);
      const tmp = new THREE.Vector3();
      car.exhaustWorld = () => tips.map((p) => body.localToWorld(tmp.copy(p)).clone());
      car.rearContactWorld = () => ['BL', 'BR'].map((c) => {
        const w = corners[c].steer.getWorldPosition(tmp).clone();
        w.y = GROUND_Y + 0.15; w.x -= 0.35; return w;
      });

      // fari davanti (quattro per lato) e fanali dietro: centri misurati sul modello, un filo fuori dalla superficie
      const lp = (x, y, z) => body.worldToLocal(new THREE.Vector3(x, y, z));
      const glows = createLampGlows(body, [
        ...[[2.69, 0.58, 0.85], [2.69, 0.58, -0.61]].map((p) => ({ kind: 'head', pos: lp(...p), size: 0.7, color: '#fff1d6' })),
        ...[[2.45, 0.59, 1.18], [2.45, 0.59, -0.94]].map((p) => ({ kind: 'head', pos: lp(...p), size: 0.6, color: '#fff1d6' })),
        ...[[2.7, 0.29, 0.79], [2.7, 0.29, -0.56]].map((p) => ({ kind: 'head', pos: lp(...p), size: 0.3, color: '#ffe2b0' })),
        ...[[-3.9, 0.69, 0.97], [-3.9, 0.69, -0.74]].map((p) => ({ kind: 'tail', pos: lp(...p), size: 1.0, color: '#ff1634' })),
        ...[[-3.55, 0.44, 1.4], [-3.55, 0.44, -1.17]].map((p) => ({ kind: 'tail', pos: lp(...p), size: 0.35, color: '#ff2a40' })),
      ]);

      Object.assign(car, { root, rig, body, corners, flames, glows, ready: true });
      resolve();
    }, undefined, (err) => { console.warn('Modello non caricato', err); resolve(); });
  });
}

function setupMaterials(root, car) {
  const paint = new THREE.MeshPhysicalMaterial({
    color: '#0d0f16', metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ea', metalness: 1, roughness: 0.14 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e8e8ea', metalness: 1, roughness: 0.14 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#0b0d14', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.62, envMapIntensity: 2,
  });
  const headBulb = new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#fff1d6', emissiveIntensity: 0.4 });
  const headGlass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.35 });
  const tail = new THREE.MeshStandardMaterial({ color: '#2a0006', emissive: '#ff1030', emissiveIntensity: 0.6 });
  const tailGlass = new THREE.MeshPhysicalMaterial({ color: '#ff3048', roughness: 0.1, transparent: true, opacity: 0.45, emissive: '#ff1030', emissiveIntensity: 0.25 });
  const map = {
    M_Paintjob1: paint, M_PaintJob2: paint,
    M_ChromeTrim: chrome, M_ChromeTrim2: chrome, M_Rim2: rimMat, M_Mirror1: chrome,
    M_Glass1: glass, M_WindShield: glass,
    M_HeadLight1: headBulb, M_HeadLight2: headGlass,
    M_Tailight1: tail, M_Tailight2: tailGlass,
    M_dark: new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 }),
  };
  root.traverse((o) => {
    if (BADGES.includes(o.name)) o.visible = false; // stemmi del costruttore nascosti
    if (!o.isMesh) return;
    const name = o.material && o.material.name;
    if (map[name]) o.material = map[name];
    // la vernice è divisa in più pezzi (anche fra i due lati): servono tutti per proiettare i loghi
    if (name === 'M_Paintjob1' || name === 'M_PaintJob2') (car.paintMeshes ||= []).push(o);
  });
  // il cambio colore è graduale: si va dal colore attuale al nuovo in mezzo secondo
  const target = new THREE.Color(paint.color);
  let metalT = paint.metalness;
  let dotMetal = paint.metalness, finishK = 1;
  window.addEventListener('paint', (e) => { target.set(e.detail.color); dotMetal = e.detail.metal; metalT = Math.min(1, dotMetal * finishK); car.paintDirty = true; });
  // finitura (lucida, opaca, metallizzata) e colore dei cerchi dallo Studio
  const FINISH = { gloss: { cc: 1, rough: 0.32, k: 1 }, matte: { cc: 0, rough: 0.78, k: 0.3 }, metal: { cc: 1, rough: 0.2, k: 1.7 } };
  const RIMS = { chrome: ['#e8e8ea', 0.14, 1], black: ['#101113', 0.35, 0.9], gold: ['#d8a93a', 0.2, 1], red: ['#c4122e', 0.25, 0.9] };
  window.addEventListener('studio', (e) => {
    const { key, value } = e.detail;
    if (key === 'finish' && FINISH[value]) {
      const F = FINISH[value]; paint.clearcoat = F.cc; paint.roughness = F.rough; finishK = F.k;
      metalT = Math.min(1, dotMetal * finishK); car.paintDirty = true;
    }
    if (key === 'rim' && RIMS[value]) { const R = RIMS[value]; rimMat.color.set(R[0]); rimMat.roughness = R[1]; rimMat.metalness = R[2]; }
  });
  car.paintStep = (dt) => {
    if (!car.paintDirty) return;
    const k = Math.min(1, dt * 7);
    paint.color.lerp(target, k);
    paint.metalness += (metalT - paint.metalness) * k;
    if (Math.abs(paint.color.r - target.r) + Math.abs(paint.color.g - target.g) + Math.abs(paint.color.b - target.b) < 0.004) { paint.color.copy(target); paint.metalness = metalT; car.paintDirty = false; }
  };
  Object.assign(car, { headBulb, tail, tailGlass, paint });
}

// Logo Two Buttons sulle due portiere: tre livelli (testo, "o" rossa, "o" blu) disegnati su un canvas,
// proiettati sulla carrozzeria con una decalcomania. Quando l'auto accelera le due "o" si separano.
function buildDoorLogos(root, car) {
  const targets = car.paintMeshes && car.paintMeshes.length ? car.paintMeshes : [root.getObjectByName('M_Body')];
  const layers = ['text', 'red', 'blue'].map((k) => { const im = new Image(); im.src = `media/layer-${k}.svg`; return im; });
  // due canvas: il logo intero per le portiere, solo "Two" (riga alta del logo) per il cofano
  const LW = 1024, LH = 452;
  const makeTex = (W, H) => {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return { ctx: canvas.getContext('2d'), tex, W, H };
  };
  const door = makeTex(LW, LH), hood = makeTex(560, 236);
  let last = -1;
  const paint = (t, sep) => {
    t.ctx.clearRect(0, 0, t.W, t.H);
    t.ctx.drawImage(layers[0], 0, 0, LW, LH);
    t.ctx.drawImage(layers[1], sep, -sep * 0.15, LW, LH);
    t.ctx.drawImage(layers[2], -sep * 0.35, 0, LW, LH);
    t.tex.needsUpdate = true;
  };
  const draw = (sep) => {
    if (!layers.every((im) => im.complete && im.naturalWidth)) return;
    if (Math.abs(sep - last) < 0.5) return;
    last = sep;
    paint(door, sep); paint(hood, sep);
  };
  Promise.all(layers.map((im) => im.decode().catch(() => {}))).then(() => { last = -1; draw(0); });
  car.drawLogo = draw;

  const makeMat = (tex) => new THREE.MeshPhysicalMaterial({
    map: tex, transparent: true, depthWrite: false, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  const doorMat = makeMat(door.tex), hoodMat = makeMat(hood.tex);
  const ray = new THREE.Raycaster();
  const nrm = new THREE.Vector3();
  // primo punto della vernice colpito dall'esterno (normale verso il raggio): evita le facce interne
  const hitFrom = (origin, dir) => {
    ray.set(origin, dir);
    return ray.intersectObjects(targets, false).find((h) => {
      if (!h.face) return false;
      nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld);
      return nrm.dot(dir) < 0;
    });
  };
  const out = [];
  const add = (hit, euler, size, mat) => {
    if (!hit) return;
    const mesh = new THREE.Mesh(new DecalGeometry(hit.object, hit.point, euler, size), mat);
    mesh.renderOrder = 2;
    root.add(mesh);
    out.push(mesh);
  };
  // portiere: un po' più piccolo di prima e centrato in altezza sulla portiera
  const doorW = 1.12, doorSize = new THREE.Vector3(doorW, doorW * LH / LW, 0.7);
  for (const side of [1, -1]) {
    const hit = hitFrom(new THREE.Vector3(-0.6, 0.56, CAR_Z + side * 6), new THREE.Vector3(0, 0, -side));
    add(hit, new THREE.Euler(0, side > 0 ? 0 : Math.PI, 0), doorSize, doorMat);
  }
  // cofano: "Two" proiettato dall'alto, si legge guardando l'auto da davanti (alto del testo verso l'abitacolo)
  const hoodW = 0.78, hoodSize = new THREE.Vector3(hoodW, hoodW * hood.H / hood.W, 0.6);
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0));
  add(hitFrom(new THREE.Vector3(2.3, 5, CAR_Z), new THREE.Vector3(0, -1, 0)), new THREE.Euler().setFromRotationMatrix(basis), hoodSize, hoodMat);
  return out;
}

function updateCar(car, t, dt, v, speedN) {
  car.paintStep(dt);
  // ruote: angolo = distanza / raggio (rotazione attorno a Z, negativa per avanzare verso +X)
  // in partenza bruciando le gomme le posteriori girano più veloci della strada
  sim.spinF -= (v / WHEEL_R) * dt;
  sim.spinR -= (v / WHEEL_R + sim.burn * 38) * dt;
  for (const [c, w] of Object.entries(car.corners)) {
    w.spin.rotation.z = c[0] === 'F' ? sim.spinF : sim.spinR;
    if (c[0] === 'F') w.steer.rotation.y = sim.steer * 0.32;
  }
  // l'auto si sposta di corsia e punta il muso dove va; la carrozzeria si inclina verso l'esterno
  car.rig.position.z = CAR_Z + sim.lat;
  car.rig.rotation.y = sim.yaw;
  // carrozzeria: si siede dietro in accelerazione, vibra al minimo
  const pitch = THREE.MathUtils.clamp(sim.accel * 0.0011, -0.012, 0.026);
  car.body.rotation.z += (pitch - car.body.rotation.z) * Math.min(1, dt * 5);
  const idleShake = sim.on ? Math.sin(t * (sim.rpm / 60) * 2 * Math.PI * 0.5) * 0.0025 * (1 - speedN) : 0;
  car.body.position.y = 0.153 + idleShake;
  const roll = THREE.MathUtils.clamp(-sim.latA * 0.006, -0.035, 0.035);
  car.body.rotation.x = (sim.on ? Math.sin(t * 1.7) * 0.0015 * (1 + speedN * 2) : 0) + roll;

  // luci: fari accesi col motore, posteriori più forti quando si molla il gas
  // la sera i fari sono già accesi da fermi (livello medio), col motore al massimo
  const lamp = sim.on ? 1 : 0.55;
  car.headBulb.emissiveIntensity = sim.on ? 9 : 4;
  const lift = sim.on && sim.target === 0 && sim.kmh > 4;
  car.tail.emissiveIntensity += ((sim.on ? (lift ? 7 : 3.2) : 1.6) - car.tail.emissiveIntensity) * Math.min(1, dt * 10);
  car.glows.update(lamp, Math.min(1, car.tail.emissiveIntensity / 6 + (sim.on ? 0.15 : 0)));
  car.tailGlass.emissiveIntensity = car.tail.emissiveIntensity * 0.4;

  // logo: le due "o" si separano con la spinta
  if (car.drawLogo) car.drawLogo(Math.max(0, Math.min(40, sim.accel * 1.2)) * (sim.want ? 1 : 0.5));
}

// ---------------------------------------------------------------------------------------------
// Strada: shader con asfalto, segnaletica che scorre, pozze di luce dei lampioni, fascio dei fari
// ---------------------------------------------------------------------------------------------
function buildRoad() {
  const geo = new THREE.PlaneGeometry(420, 90, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uDist: { value: 0 }, uHead: { value: 0 }, uGap: { value: LAMP_GAP }, uCam: { value: new THREE.Vector3() },
      uFog: { value: new THREE.Color('#07080c') }, uCarZ: { value: CAR_Z }, uAutoZ: { value: CAR_Z },
      uAsphalt: { value: 1 }, uLampMul: { value: 1 }, uBeam: { value: 1 }, uWet: { value: 0 }, uSheen: { value: 0.4 }, uSky: { value: new THREE.Color('#0a0c14') },
    },
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform float uDist, uHead, uGap, uCarZ, uAutoZ, uAsphalt, uLampMul, uBeam, uWet, uSheen; uniform vec3 uCam, uFog, uSky; varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float band(float x, float c, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.02, abs(x - c)); }
      void main() {
        float x = vW.x + uDist, z = vW.z - uCarZ;
        // asfalto: grana fine e chiazze larghe
        float g = (hash(floor(vec2(x, z) * 38.0)) * 0.035 + hash(floor(vec2(x, z) * 2.0)) * 0.02) * (1.0 - 0.55 * uWet);
        vec3 col = (vec3(0.022, 0.023, 0.028) + g * 0.7) * uAsphalt;
        float onRoad = step(-6.3, z) * step(z, 2.4);
        col = mix((vec3(0.02, 0.021, 0.024) + g * 0.5) * uAsphalt, col, onRoad);
        // segnaletica: linea tratteggiata fra le corsie, linee continue ai bordi
        float dash = band(z, -2.05, 0.14) * step(fract(x / 7.0), 0.5);
        float edge = band(z, 2.2, 0.16) + band(z, -6.1, 0.16);
        col = mix(col, vec3(0.78, 0.78, 0.74), clamp(dash + edge, 0.0, 1.0) * 0.9);
        // pozze di luce dei lampioni (sul lato sinistro, ogni uGap unità)
        float lx = mod(x, uGap) - uGap * 0.5;
        float pool = exp(-(lx * lx) / 48.0 - pow(z + 4.6, 2.0) / 30.0);
        col += vec3(1.0, 0.82, 0.6) * pool * 0.42 * uLampMul * (1.0 + 1.3 * uWet);
        // fascio dei fari davanti all'auto
        float ahead = vW.x - 2.9;
        float za = vW.z - uAutoZ;
        float cone = step(0.0, ahead) * exp(-ahead / 22.0) * smoothstep(1.6 + ahead * 0.28, 0.4 + ahead * 0.12, abs(za));
        col += vec3(1.0, 0.93, 0.8) * cone * 0.34 * uHead * uBeam * (1.0 + 0.9 * uWet);
        // riflesso rosso dei fanali sulla strada dietro l'auto
        float behind = -(vW.x + 4.0);
        float tcone = smoothstep(-1.2, 0.5, behind) * exp(-max(behind, 0.0) / 2.8) * smoothstep(2.2, 0.2, abs(za));
        col += vec3(0.95, 0.05, 0.12) * tcone * 0.32 * uHead * (1.0 + 0.8 * uWet);
        // strada bagnata: il cielo si riflette a angolo radente
        vec3 vd = normalize(uCam - vW);
        float fres = pow(1.0 - clamp(vd.y, 0.0, 1.0), 3.0);
        col += uSky * fres * uWet * (0.35 + uSheen) * 0.6;
        // ombra di contatto sotto l'auto
        float sh = smoothstep(4.4, 2.6, abs(vW.x + 0.4)) * smoothstep(1.9, 1.1, abs(za));
        col *= 1.0 - sh * 0.75;
        float d = distance(vW, uCam);
        col = mix(col, uFog, smoothstep(40.0, 170.0, d));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(40, GROUND_Y, CAR_Z - 10);
  let head = 0;
  return {
    mesh,
    update(dist, camera, on, autoZ, w) {
      mat.uniforms.uDist.value = dist;
      if (w) {
        const u = mat.uniforms;
        u.uFog.value.copy(w.fog); u.uSky.value.copy(w.hor);
        u.uAsphalt.value = w.asphalt; u.uLampMul.value = w.lamp; u.uBeam.value = w.beam; u.uWet.value = w.wet; u.uSheen.value = w.sheen;
      }
      mat.uniforms.uAutoZ.value = autoZ;
      mat.uniforms.uCam.value.copy(camera.position);
      head += ((on ? 1 : 0.5) - head) * 0.08;
      mat.uniforms.uHead.value = head;
    },
  };
}

// Lampioni: pali instanziati che scorrono e si riciclano; due luci puntiformi seguono i più vicini all'auto
function buildLamps() {
  const N = 14;
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1a1c22', metalness: 0.6, roughness: 0.5 });
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 7.2, 8), poleMat, N);
  const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 1.9), poleMat, N);
  const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.1, 0.32),
    new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffd9a8', emissiveIntensity: 3 }), N);
  group.add(pole, arm, head);
  const m = new THREE.Matrix4();
  const Z = CAR_Z - 7.4;
  return {
    group,
    update(dist, lights) {
      const base = LAMP_GAP * 0.5 - (dist % LAMP_GAP);
      const near = [];
      for (let k = 0; k < N; k++) {
        const x = base + (k - 5) * LAMP_GAP;
        m.makeTranslation(x, GROUND_Y + 3.6, Z); pole.setMatrixAt(k, m);
        m.makeTranslation(x, GROUND_Y + 7.1, Z + 0.95); arm.setMatrixAt(k, m);
        m.makeTranslation(x, GROUND_Y + 7.0, Z + 1.8); head.setMatrixAt(k, m);
        near.push(x);
      }
      pole.instanceMatrix.needsUpdate = arm.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
      near.sort((a, b) => Math.abs(a + 0.4) - Math.abs(b + 0.4));
      lights.forEach((l, i) => {
        const x = near[i];
        l.position.set(x, GROUND_Y + 6.6, Z + 1.8);
        const w = Math.exp(-((x + 0.4) ** 2) / 260);
        l.intensity = 70 * w;
      });
    },
  };
}

// Scie di velocità: segmenti che sfrecciano accanto all'auto, più lunghi e visibili quanto più si va forte
function buildStreaks(n) {
  const pos = new Float32Array(n * 6);
  const seed = [];
  for (let i = 0; i < n; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    seed.push({
      x: (Math.random() - 0.5) * 120,
      y: GROUND_Y + 0.1 + Math.random() * 5,
      z: CAR_Z + side * (2.4 + Math.random() * 10),
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#9fb0ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.frustumCulled = false;
  const BASE = new THREE.Color('#9fb0ff'), BOOST = new THREE.Color('#ff304f');
  return {
    mesh,
    update(dt, v, speedN, boost = 0) {
      mat.color.lerpColors(BASE, BOOST, boost);
      mat.opacity = reducedMotion ? 0 : Math.max(0, speedN - 0.25) * 0.7 + boost * 0.25;
      if (mat.opacity <= 0) return;
      const len = 0.5 + v * 0.07;
      for (let i = 0; i < n; i++) {
        const s = seed[i];
        s.x -= v * dt * 1.15;
        if (s.x < -70) s.x += 140;
        pos.set([s.x, s.y, s.z, s.x + len, s.y, s.z], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// Luci lontane della città, nei due colori del logo: il piano più lontano, scorre piano (parallasse)
function buildBokeh(n) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const palette = [new THREE.Color('#2438d9'), new THREE.Color('#ff304f'), new THREE.Color('#ffd9a8'), new THREE.Color('#9fb0ff')];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 400;
    pos[i * 3 + 1] = GROUND_Y + 1 + Math.random() * 26;
    pos[i * 3 + 2] = CAR_Z - 70 - Math.random() * 90;
    palette[i % palette.length].toArray(col, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const mat = new THREE.PointsMaterial({
    size: 2.6, vertexColors: true, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.7,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const x0 = Float32Array.from({ length: n }, (_, i) => pos[i * 3]);
  return {
    points,
    update(dist) {
      // ogni luce rientra dall'altro lato da sola: nessuno scatto quando il campo si ricicla
      const off = dist * 0.06;
      for (let i = 0; i < n; i++) pos[i * 3] = ((((x0[i] - off + 200) % 400) + 400) % 400) - 200;
      geo.attributes.position.needsUpdate = true;
    },
  };
}

if (webglAvailable()) {
  const loaded = buildScene();
  boot([loaded]);
} else {
  noWebGLFallback();
  boot([]);
}
