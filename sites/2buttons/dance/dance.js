// 2Buttons — /dance: Massimo e Guglielmo in 3D ballano sulle basi del mixer.
// Modelli: Meshy 7.1 da quattro foto (scheletro Mixamo). Balli: clip di motion capture della libreria Meshy,
// estratte in JSON (clips/). Massimo usa lo scheletro della libreria; per Guglielmo, che ha pose di riposo diverse
// (fino a 19° su spalle e braccia), le clip sono ritargettate osso per osso in clips/guglielmo/.
// Sincronia: la musica è un sequencer (../music.js) che avvisa a ogni sedicesimo. Ogni clip sa quanto dura il suo
// battito (period, misurato sul bacino): la velocità della clip segue il BPM della base e a ogni battito una piccola
// correzione di fase riporta il colpo del corpo sul colpo della cassa.

import * as THREE from 'three';
import { GLTFLoader } from '../_shared/vendor/addons/GLTFLoader.js';
import * as sfx from '../sound.js';
import { createMusic } from '../music.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isMobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = new URLSearchParams(location.search);

/* ---------- scena ---------- */
const canvas = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const INK = new THREE.Color('#060607');
scene.background = INK;
scene.fog = new THREE.Fog(INK, 7, 16);

const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
const target = new THREE.Vector3(0, 1.0, 0);

// luce di base: morbida, perché i volti si leggano anche fuori dai fasci
scene.add(new THREE.HemisphereLight(0xdfe4ff, 0x16161a, 0.9));
const key = new THREE.DirectionalLight(0xfff4e8, 1.6);
key.position.set(1.5, 4, 5);
key.castShadow = true;
key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 3; key.shadow.camera.bottom = -1;
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key);
// controluce: separa le sagome scure (giacca, gilet) dal fondo nero
const rim = new THREE.DirectionalLight(0xffffff, 2.2);
rim.position.set(0, 3, -4);
scene.add(rim);

// i due fasci del brand: blu su Massimo, rosso su Guglielmo. Pulsano sulla cassa.
function beam(color, x) {
  const s = new THREE.SpotLight(color, 0, 9, Math.PI / 7.5, 0.55, 1.2);
  s.position.set(x * 1.6, 4.4, 1.2);
  s.target.position.set(x, 0, 0);
  scene.add(s, s.target);
  return s;
}
const beams = [beam(0x3461ff, -0.8), beam(0xff3b47, 0.8)];
const BEAM_BASE = 24, BEAM_KICK = 46;

// pavimento: scuro e opaco (lucido rifletterebbe la controluce in una macchia grigia), con i cerchi sotto i piedi
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(9, 96),
  new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.92, metalness: 0 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
function ring(color, x) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.45, 96),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, 0);
  scene.add(m);
  return m;
}
const rings = [ring(0x3461ff, -0.8), ring(0xff3b47, 0.8)];

/* ---------- caricamento ---------- */
const pctEl = $('.js-pct');
const loaded = { n: 0, of: 1 };
const progress = {};
function setPct(id, p) {
  progress[id] = p;
  const vals = Object.values(progress);
  const v = vals.reduce((a, b) => a + b, 0) / Math.max(loaded.of, vals.length);
  pctEl.textContent = Math.round(Math.min(1, v) * 100);
}
const loader = new GLTFLoader();
function loadModel(url, id) {
  return new Promise((res, rej) => loader.load(url, res, (e) => e.total && setPct(id, e.loaded / e.total), rej));
}
async function loadClip(c, dir) {
  const r = await fetch(`${dir}${c.file}`);
  const j = await r.json();
  setPct(dir + c.id, 1);
  const tracks = j.tracks.map((t) => {
    const T = t.p === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
    return new T(`${t.n}.${t.p}`, t.t, t.v);
  });
  // le tracce usano i nomi delle ossa ripuliti, come quelli del modello caricato
  tracks.forEach((tr) => { const [n, p] = tr.name.split('.'); tr.name = `${clean(n)}.${p}`; });
  return new THREE.AnimationClip(c.id, j.duration, tracks);
}

// nome dei nodi come lo scrive GLTFLoader ("mixamorig:Hips" → "mixamorigHips")
const clean = (n) => THREE.PropertyBinding.sanitizeNodeName(n);

/* ---------- ballerini ---------- */
const DANCERS = [
  { name: 'Massimo', file: 'models/massimo.glb', clips: 'clips/', x: -0.8, turn: 0.18 },
  { name: 'Guglielmo', file: 'models/guglielmo.glb', clips: 'clips/guglielmo/', x: 0.8, turn: -0.18 },
];

let CLIPS = [];     // manifesto: id, mood, period, offset
const byMood = {};  // mood → [id]
let music = null;

function setupDancer(d, gltf, clips) {
  const root = gltf.scene;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      o.frustumCulled = false; // i bounding box della posa ad A non contengono le braccia in movimento
      if (o.material) { o.material.envMapIntensity = 1; }
    }
  });
  // balli sul posto: lo spostamento orizzontale del bacino perde la deriva e resta centrato sul cerchio,
  // così nessuno esce dal suo fascio di luce. Il molleggio verticale resta intatto.
  root.updateMatrixWorld(true);
  let hips = null;
  root.traverse((o) => { if (!hips && o.isBone && /Hips$/.test(o.name)) hips = o; });
  if (hips && hips.parent) {
    const toWorld = hips.parent.matrixWorld.clone();
    const toLocal = toWorld.clone().invert();
    const rest = hips.position.clone().applyMatrix4(toWorld);
    const v = new THREE.Vector3();
    clips.forEach((clip) => {
      const tr = clip.tracks.find((t) => t.name === `${hips.name}.position`);
      if (!tr) return;
      const n = tr.times.length, vals = tr.values;
      const w = [];
      for (let k = 0; k < n; k++) w.push(v.fromArray(vals, k * 3).applyMatrix4(toWorld).clone());
      const a = w[0], b = w[n - 1];
      let mx = 0, mz = 0;
      w.forEach((p, k) => { const f = n > 1 ? k / (n - 1) : 0; p.x -= a.x + (b.x - a.x) * f; p.z -= a.z + (b.z - a.z) * f; mx += p.x; mz += p.z; });
      mx /= n; mz /= n;
      w.forEach((p, k) => { p.x += rest.x - mx; p.z += rest.z - mz; p.applyMatrix4(toLocal).toArray(vals, k * 3); });
    });
  }
  root.position.set(d.x, 0, 0);
  root.rotation.y = d.turn;
  scene.add(root);
  d.root = root;
  d.mixer = new THREE.AnimationMixer(root);
  d.actions = {};
  clips.forEach((clip) => {
    const a = d.mixer.clipAction(clip);
    a.setLoop(THREE.LoopRepeat, Infinity);
    d.actions[clip.name] = a;
  });
  d.cur = null;
}

// sceglie la clip per un ballerino: stesso carattere della base, ma una mossa diversa per ciascuno
function clipFor(i, mood) {
  const list = byMood[mood] && byMood[mood].length ? byMood[mood] : byMood.idle;
  return list[i % list.length];
}

function play(d, id, fade = 0.7) {
  const a = d.actions[id];
  if (!a || d.cur === a) return;
  const meta = CLIPS.find((c) => c.id === id);
  a.reset();
  a.time = meta ? meta.offset || 0 : 0; // la clip parte sul suo primo colpo
  a.setEffectiveWeight(1);
  a.play();
  if (d.cur) a.crossFadeFrom(d.cur, fade, true);
  d.cur = a;
  d.meta = meta;
  d.base = 1;
  retime(d);
}

// velocità della clip: un battito della clip = un battito della base (piegato all'ottava più vicina)
function retime(d) {
  if (!d.cur) return;
  const m = d.meta;
  if (!m || !m.period || !music || !playingTrack) { d.base = 1; d.cur.timeScale = 1; return; }
  const want = 60 / playingTrack.bpm;
  let k = m.period / want;
  while (k > 1.45) k /= 2;
  while (k < 0.7) k *= 2;
  d.base = k;
  d.cur.timeScale = k;
}

// a ogni battito: quanto è lontano il colpo della clip dal colpo della cassa? Si corregge un poco la velocità.
function nudge(d) {
  const m = d.meta;
  if (!d.cur || !m || !m.period) return;
  let ph = (((d.cur.time - (m.offset || 0)) / m.period) % 1 + 1) % 1;
  if (ph > 0.5) ph -= 1;            // −0.5..0.5: negativo = la clip è indietro
  d.cur.timeScale = THREE.MathUtils.clamp(d.base * (1 - ph * 0.6), d.base * 0.75, d.base * 1.25);
}

/* ---------- musica ---------- */
let playingTrack = null;
let unStep = () => {};
let pendingMood = null;
const beatEls = $$('.js-beat li');
let kick = [0, 0];

function onStep(s) {
  if (s % 4 !== 0) return;
  const beat = s / 4;
  beatEls.forEach((el, k) => el.classList.toggle('is-on', k <= beat));
  // il cambio di passo avviene sul primo battito della battuta
  if (s === 0 && pendingMood) {
    const mood = pendingMood; pendingMood = null;
    DANCERS.forEach((d, i) => d.mixer && play(d, clipFor(i, mood)));
  }
  DANCERS.forEach((d) => d.mixer && nudge(d));
  const strong = s === 0 ? 1 : 0.6;
  kick = [strong, strong];
}

function nowPlaying(st) {
  const tr = music.TRACKS.find((t) => t.id === st.track);
  const playing = st.playing && tr;
  $('.js-name').textContent = playing ? tr.name : 'Silence';
  $('.js-meta').textContent = playing ? `${tr.genre} · ${tr.bpm} BPM` : 'Pick a base';
  $$('.base').forEach((b) => b.setAttribute('aria-pressed', String(!!playing && b.dataset.id === tr.id)));
  $$('.js-who').forEach((b) => b.setAttribute('aria-pressed', String(!!playing && music.MEMORY[+b.dataset.i] === tr.id)));
  document.documentElement.style.setProperty('--accent', playing && tr.id === music.MEMORY[1] ? '#ff3b47' : '#3461ff');
  const changed = (playing ? tr.id : null) !== (playingTrack ? playingTrack.id : null);
  playingTrack = playing ? tr : null;
  if (!changed) return;
  unStep();
  unStep = playing ? music.onStep(onStep) : () => {};
  if (!playing) {
    pendingMood = null;
    beatEls.forEach((el) => el.classList.remove('is-on'));
    DANCERS.forEach((d, i) => d.mixer && play(d, clipFor(i, 'idle'), 1.0));
    return;
  }
  // prima battuta della nuova base: il passo cambia lì. Il tempo si aggiorna subito.
  pendingMood = tr.mood;
  DANCERS.forEach((d) => retime(d));
  // se nessuno sta ballando ancora (dal silenzio), si parte senza aspettare
  if (DANCERS.every((d) => !d.meta || d.meta.mood === 'idle')) {
    DANCERS.forEach((d, i) => d.mixer && play(d, clipFor(i, tr.mood), 0.5));
    pendingMood = null;
  }
}

function buildDock() {
  const list = $('.js-list');
  music.TRACKS.forEach((t) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="base" data-id="${t.id}" aria-pressed="false"><span class="base__t">${t.name}</span><span class="base__g">${t.genre} · ${t.bpm} BPM</span></button>`;
    list.append(li);
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.base');
    if (!b) return;
    sfx.unlock();
    if (playingTrack && playingTrack.id === b.dataset.id) music.stop();
    else music.play(b.dataset.id, { fade: 1 });
  });
  $$('.js-who').forEach((b) => {
    const tr = music.TRACKS.find((t) => t.id === music.MEMORY[+b.dataset.i]);
    $('.js-who-t', b).textContent = tr ? tr.genre : '';
    b.addEventListener('click', () => {
      sfx.unlock();
      const id = music.MEMORY[+b.dataset.i];
      if (playingTrack && playingTrack.id === id) music.stop();
      else music.play(id, { fade: 1 });
    });
  });
  const power = $('.js-power');
  const paint = () => { const on = sfx.isOn(); power.setAttribute('aria-pressed', String(on)); power.textContent = on ? 'Sound on' : 'Sound off'; };
  power.addEventListener('click', () => {
    sfx.unlock();
    sfx.setEnabled(!sfx.isOn());
    music.power(sfx.isOn());
    paint();
  });
  paint();
}

/* ---------- camera: giro lento, trascinabile ---------- */
const orbit = { yaw: 0, pitch: 0.06, dist: 5.6, vYaw: 0, drag: false, lx: 0, ly: 0, idle: 0 };
canvas.addEventListener('pointerdown', (e) => {
  orbit.drag = true; orbit.lx = e.clientX; orbit.ly = e.clientY; orbit.idle = 0;
  canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-drag');
});
canvas.addEventListener('pointermove', (e) => {
  if (!orbit.drag) return;
  const dx = e.clientX - orbit.lx, dy = e.clientY - orbit.ly;
  orbit.lx = e.clientX; orbit.ly = e.clientY;
  orbit.vYaw = -dx * 0.006;
  orbit.yaw += orbit.vYaw;
  orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.003, -0.05, 0.45);
});
const endDrag = () => { orbit.drag = false; canvas.classList.remove('is-drag'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // la camera arretra quanto serve perché i due ballerini (braccia comprese, ~3,6 m) stiano interi in larghezza
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  orbit.dist = Math.max(5.6, (camera.aspect < 0.8 ? 1.55 : 1.8) / (half * camera.aspect) + 1);
  // in verticale il palco sale: sotto ci sono i comandi
  target.y = camera.aspect < 0.8 ? 0.55 : 1.0;
  // la nebbia segue la distanza: sfuma il fondo, mai i ballerini
  scene.fog.near = orbit.dist + 1.5; scene.fog.far = orbit.dist + 10;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/* ---------- ciclo ---------- */
const clock = new THREE.Clock();
let started = false;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  DANCERS.forEach((d) => d.mixer && d.mixer.update(dt));

  // camera: inerzia dopo il trascinamento, poi un respiro lento attorno a loro
  if (!orbit.drag) {
    orbit.vYaw *= 0.94;
    orbit.yaw += orbit.vYaw;
    orbit.idle += dt;
    if (!reduced && orbit.idle > 2) orbit.yaw += Math.sin(t * 0.18) * 0.0009;
  }
  const r = orbit.dist;
  camera.position.set(Math.sin(orbit.yaw) * r * Math.cos(orbit.pitch), target.y + 0.35 + Math.sin(orbit.pitch) * r, Math.cos(orbit.yaw) * r * Math.cos(orbit.pitch));
  camera.lookAt(target);

  // luci sulla cassa: salgono di colpo e scendono in fretta
  const on = playingTrack ? 1 : 0;
  beams.forEach((b, i) => {
    kick[i] *= Math.exp(-dt * 7);
    const want = started ? BEAM_BASE * (0.55 + on * 0.45) + BEAM_KICK * kick[i] * on : 0;
    b.intensity += (want - b.intensity) * Math.min(1, dt * 14);
    rings[i].material.opacity = started ? 0.18 + 0.7 * kick[i] * on : 0;
    rings[i].scale.setScalar(1 + kick[i] * 0.25 * on);
  });

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* ---------- avvio ---------- */
async function boot() {
  const man = await (await fetch('clips/clips.json')).json();
  CLIPS = man.clips;
  CLIPS.forEach((c) => (byMood[c.mood] ||= []).push(c.id));
  loaded.of = DANCERS.length * (1 + CLIPS.length);
  const sets = await Promise.all(DANCERS.map((d) => Promise.all([
    loadModel(d.file, d.name),
    Promise.all(CLIPS.map((c) => loadClip(c, d.clips))),
  ])));
  DANCERS.forEach((d, i) => setupDancer(d, sets[i][0], sets[i][1]));
  DANCERS.forEach((d, i) => play(d, clipFor(i, 'idle'), 0));

  music = createMusic({ sfx, isMobile });
  buildDock();
  music.onChange(nowPlaying);
  nowPlaying(music.state());

  $('.js-load').hidden = true;
  const go = $('.js-go');
  go.hidden = false;
  const enter = (withMusic) => {
    $('.js-gate').classList.add('is-off');
    started = true;
    if (withMusic) { sfx.unlock(); music.play(q.get('track') || 'night', { fade: 0.6 }); }
  };
  go.addEventListener('click', () => enter(true));
  // per le verifiche automatiche: ?auto entra senza gesto (senza audio) e ?track sceglie la base
  if (q.has('auto')) {
    enter(false);
    if (q.get('mood')) DANCERS.forEach((d, i) => play(d, clipFor(i, q.get('mood')), 0));
    if (q.get('t')) DANCERS.forEach((d) => d.mixer.update(+q.get('t')));
  }
  window.__dance = { ready: true, DANCERS, CLIPS, music };
}

requestAnimationFrame(frame);
boot().catch((e) => {
  console.error(e);
  $('.js-load').textContent = 'The dancers could not load. Reload the page to try again.';
});
