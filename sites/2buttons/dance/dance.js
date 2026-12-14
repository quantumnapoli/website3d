// 2Buttons — /dance: Massimo e Guglielmo in 3D, DJ in uno scantinato post-punk.
//
// Modelli: Meshy 7.1 da tre foto a testa (scheletro Mixamo), texture ripulite dai graffi e materiali fisici:
// una mappa per modello (models/*-mat.png) dice dove c'è tessuto (lucentezza vellutata), camicia, pelle e capelli.
//
// Movimento: niente balli in motion capture (le braccia entravano nel corpo). Sotto c'è solo la clip "idle"
// (respiro, peso); sopra, tutto calcolato in codice e legato all'orologio del brano: molleggio delle ginocchia, busto
// che ondeggia, testa che annuisce sul battito, mani sulla console con cinematica inversa a due ossa (spalla-gomito-
// polso), così restano sempre davanti al corpo, sul giradischi o sul mixer. Ogni quattro battute cambia il gesto:
// scratch, manopole, mano alzata.
//
// Sincronia: ogni brano ha la sua griglia misurata sul file (audio/tracks.json: BPM e primo battito). Il battito si
// legge a ogni fotogramma dall'orologio audio, quindi i movimenti sono a tempo per costruzione.
//
// Ambientazione: tutto disegnato in codice: cemento, manifesti strappati senza scritte, rete, neon sul rullante,
// muro di televisori con la diretta dei due, console in metallo con piatti che girano e VU meter veri.

import * as THREE from 'three';
import { GLTFLoader } from '../_shared/vendor/addons/GLTFLoader.js';
import { RoomEnvironment } from '../_shared/vendor/addons/environments/RoomEnvironment.js';
import { EffectComposer } from '../_shared/vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../_shared/vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from '../_shared/vendor/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../_shared/vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../_shared/vendor/addons/postprocessing/OutputPass.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isMobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = new URLSearchParams(location.search);
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;

// numeri pseudo-casuali ripetibili: la stanza è sempre la stessa
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const ease = (x) => x * x * (3 - 2 * x);
const env = (ph, k) => Math.exp(-ph * k); // forma di un colpo: attacco secco, coda

/* ================= renderer ================= */
const canvas = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const INK = new THREE.Color('#050506');
scene.background = INK;
scene.fog = new THREE.Fog(INK, 7, 17);
// riflessi da studio su pelle, tessuti e metallo: senza, i materiali fisici sembrano di plastica
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
const target = new THREE.Vector3(0, 1.2, 0);

/* ================= texture disegnate su canvas ================= */
function canvasTex(w, h, draw, { repeat = null, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 8;
  return t;
}

// cemento: macchie morbide, grana fine, colature e qualche crepa
function concrete(ctx, w, h, { base = 58, seed = 1, drips = true } = {}) {
  const r = rng(seed);
  ctx.fillStyle = `rgb(${base},${base},${base + 2})`; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * 160, v = r() < 0.5 ? 0 : 255;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${v},${v},${v},${0.03 + r() * 0.05})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  if (drips) for (let i = 0; i < 70; i++) {
    const x = r() * w, y = r() * h * 0.6, len = 60 + r() * 380;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, `rgba(0,0,0,${0.08 + r() * 0.12})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, 1 + r() * 4, len);
  }
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    let x = r() * w, y = r() * h; ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 14; k++) { x += (r() - 0.5) * 40; y += r() * 26; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

// manifesti fotocopiati e strappati, senza scritte: retini, cerchi, righe, blocchi neri, un po' di rosso
function posters(ctx, w, h, seed) {
  const r = rng(seed);
  const halftone = (x, y, pw, ph, dark) => {
    const step = 7 + r() * 5, cx = x + r() * pw, cy = y + r() * ph;
    for (let yy = y; yy < y + ph; yy += step) for (let xx = x; xx < x + pw; xx += step) {
      const k = Math.hypot(xx - cx, yy - cy) / Math.max(pw, ph);
      const rad = step * 0.5 * Math.max(0, 1 - k * 1.4);
      if (rad > 0.4) { ctx.beginPath(); ctx.arc(xx, yy, rad, 0, TAU); ctx.fillStyle = dark; ctx.fill(); }
    }
  };
  for (let i = 0; i < 22; i++) {
    const pw = 120 + r() * 220, ph = pw * (1.25 + r() * 0.3);
    const x = r() * (w - pw * 0.5) - pw * 0.25, y = h * 0.1 + r() * h * 0.55;
    ctx.save(); ctx.translate(x + pw / 2, y + ph / 2); ctx.rotate((r() - 0.5) * 0.12); ctx.translate(-pw / 2, -ph / 2);
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let k = 0; k <= 12; k++) ctx.lineTo((pw * k) / 12, (r() - 0.5) * 6);
    for (let k = 0; k <= 14; k++) ctx.lineTo(pw + (r() - 0.5) * 6, (ph * k) / 14);
    for (let k = 12; k >= 0; k--) ctx.lineTo((pw * k) / 12, ph + (r() - 0.5) * (r() < 0.3 ? 40 : 6));
    ctx.closePath(); ctx.save(); ctx.clip();
    const paper = 200 + r() * 40;
    ctx.fillStyle = `rgb(${paper},${paper},${paper - 6})`; ctx.fillRect(-10, -10, pw + 20, ph + 20);
    const ink = r() < 0.18 ? '#b3121f' : '#0b0b0c';
    const kind = Math.floor(r() * 4);
    if (kind === 0) halftone(0, 0, pw, ph, ink);
    else if (kind === 1) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(pw * 0.5, ph * 0.42, pw * (0.22 + r() * 0.18), 0, TAU); ctx.fill(); halftone(0, ph * 0.6, pw, ph * 0.4, ink); }
    else if (kind === 2) { ctx.fillStyle = ink; const n = 6 + Math.floor(r() * 10); for (let k = 0; k < n; k++) ctx.fillRect(0, (ph * k) / n, pw, (ph / n) * (0.2 + r() * 0.5)); }
    else { ctx.fillStyle = ink; ctx.fillRect(pw * 0.1, ph * 0.1, pw * 0.8, ph * (0.4 + r() * 0.3)); halftone(pw * 0.1, ph * 0.1, pw * 0.8, ph * 0.6, `rgb(${paper},${paper},${paper})`); }
    for (let k = 0; k < 400; k++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.25})`; ctx.fillRect(r() * pw, r() * ph, 1 + r() * 2, 1 + r() * 2); }
    ctx.restore();
    ctx.fillStyle = 'rgba(220,214,190,.55)'; ctx.fillRect(pw * 0.35, -8, pw * 0.3, 16);
    ctx.restore();
  }
}
function grime(c, w, h) { // velatura di sporco sopra i manifesti
  const r = rng(5);
  for (let i = 0; i < 120; i++) {
    const x = r() * w, y = r() * h, rad = 40 + r() * 200, g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(10,10,10,${0.05 + r() * 0.12})`); g.addColorStop(1, 'rgba(10,10,10,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

const floorTex = canvasTex(1024, 1024, (c, w, h) => concrete(c, w, h, { base: 46, seed: 7, drips: false }), { repeat: [3, 3] });
const floorRough = canvasTex(512, 512, (c, w, h) => {
  const r = rng(11); c.fillStyle = 'rgb(225,225,225)'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(40,40,40,.9)'); g.addColorStop(1, 'rgba(40,40,40,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}, { repeat: [3, 3], color: false });
const wallTex = canvasTex(2048, 1024, (c, w, h) => { concrete(c, w, h, { base: 64, seed: 3 }); posters(c, w, h, 21); grime(c, w, h); });
const sideTex = canvasTex(1024, 512, (c, w, h) => concrete(c, w, h, { base: 52, seed: 9 }), { repeat: [2, 1] });
const fenceTex = canvasTex(256, 256, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.strokeStyle = '#d8d8d8'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w / 2, 0); c.lineTo(w, h / 2); c.lineTo(w / 2, h); c.closePath(); c.stroke();
}, { repeat: [16, 9] });
const grilleTex = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#121212'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) { c.fillStyle = y % 8 ? '#1b1b1b' : '#0c0c0c'; c.fillRect(0, y, w, 2); }
  for (let x = 0; x < w; x += 4) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, 0, 1, h); }
}, { repeat: [3, 4] });
// metallo spazzolato: righe sottili orizzontali
const brushed = canvasTex(512, 512, (c, w, h) => {
  const r = rng(77); c.fillStyle = '#7a7a7a'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) { c.fillStyle = `rgba(${r() < 0.5 ? 255 : 0},${r() < 0.5 ? 255 : 0},${r() < 0.5 ? 255 : 0},0)`; const v = 90 + r() * 80; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.fillRect(0, y, w, 1); }
}, { repeat: [2, 1], color: false });
// vinile: solchi concentrici, etichetta piena senza scritte
const vinylTex = (label) => canvasTex(512, 512, (c, w, h) => {
  const r = rng(label.length * 13);
  c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, w, h);
  for (let k = 250; k > 80; k -= 1.6) { const v = 14 + r() * 16; c.strokeStyle = `rgb(${v},${v},${v})`; c.lineWidth = 1; c.beginPath(); c.arc(w / 2, h / 2, k, 0, TAU); c.stroke(); }
  c.fillStyle = label; c.beginPath(); c.arc(w / 2, h / 2, 78, 0, TAU); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(w / 2, h / 2, 40, 0, TAU); c.fill();
  c.fillStyle = '#d8d8d8'; c.beginPath(); c.arc(w / 2, h / 2, 6, 0, TAU); c.fill();
});

/* ================= stanza ================= */
const ROOM = { back: -3.6, side: 5.2, height: 3.4 };

const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({
  map: floorTex, roughnessMap: floorRough, roughness: 1, metalness: 0.15, color: 0x8a8a8a, envMapIntensity: 0.6,
}));
floor.rotation.x = -Math.PI / 2; floor.position.z = 1.4; floor.receiveShadow = true;
scene.add(floor);

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, ROOM.height + 0.4), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, color: 0x5e5e5e, envMapIntensity: 0.2 }));
backWall.position.set(0, (ROOM.height + 0.4) / 2, ROOM.back); backWall.receiveShadow = true;
scene.add(backWall);
for (const s of [-1, 1]) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(10, ROOM.height + 0.4), new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.95, color: 0x4a4a4a, envMapIntensity: 0.2 }));
  w.position.set(s * ROOM.side, (ROOM.height + 0.4) / 2, 1.2); w.rotation.y = -s * Math.PI / 2; w.receiveShadow = true;
  scene.add(w);
}
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 1 }));
ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, ROOM.height, 1); scene.add(ceiling);

const metal = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.5, metalness: 0.8 });
for (let i = 0; i < 4; i++) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12, 0.22, 0.14), metal);
  beam.position.set(0, ROOM.height - 0.11, -2.8 + i * 1.9); scene.add(beam);
}
const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 10, 16), metal);
pipe.rotation.x = Math.PI / 2; pipe.position.set(-3.4, ROOM.height - 0.35, 1); scene.add(pipe);

const fenceMat = new THREE.MeshStandardMaterial({ map: fenceTex, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.9, roughness: 0.35, color: 0x9a9a9a });
const postMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, metalness: 0.9, roughness: 0.4 });
for (const s of [-1, 1]) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), fenceMat);
  f.position.set(s * 3.3, 1.3, -1.3); f.rotation.y = -s * Math.PI / 2.4; f.castShadow = true;
  scene.add(f);
  for (const e of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.7, 10), postMat);
    post.position.copy(f.position).add(new THREE.Vector3(Math.cos(f.rotation.y) * 2.3 * e, 0.05, -Math.sin(f.rotation.y) * 2.3 * e));
    scene.add(post);
  }
}

const cabMat = [new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.95 })];
for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.42), [cabMat[0], cabMat[0], cabMat[0], cabMat[0], cabMat[1], cabMat[0]]);
  cab.position.set(s * 2.55, 0.39 + k * 0.8, ROOM.back + 0.45); cab.rotation.y = -s * 0.18; cab.castShadow = cab.receiveShadow = true;
  scene.add(cab);
}

/* ================= muro di televisori ================= */
const feedRT = new THREE.WebGLRenderTarget(isMobile ? 256 : 384, isMobile ? 192 : 288, { samples: 0 });
const feedCam = new THREE.PerspectiveCamera(26, 4 / 3, 0.1, 30);
const crtUniforms = { tFeed: { value: feedRT.texture }, uTime: { value: 0 }, uKick: { value: 0 }, uOn: { value: 0 } };
const crtMat = (mode, seed, tint) => new THREE.ShaderMaterial({
  uniforms: { ...crtUniforms, uMode: { value: mode }, uSeed: { value: seed }, uTint: { value: new THREE.Color(tint) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `
    uniform sampler2D tFeed; uniform float uTime, uKick, uOn, uMode, uSeed; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv - .5; float r2 = dot(uv, uv); uv *= 1. + r2 * .22; vec2 st = uv + .5;
      float inside = step(0., st.x) * step(st.x, 1.) * step(0., st.y) * step(st.y, 1.);
      float roll = fract(uTime * .11 + uSeed);
      float wob = (h(vec2(floor(st.y * 90.), floor(uTime * 24.) + uSeed)) - .5) * .006 * (1. + uKick * 3.);
      vec3 img;
      if (uMode < .5) {
        vec3 c = texture2D(tFeed, vec2(st.x + wob, st.y)).rgb; float l = dot(c, vec3(.3,.59,.11));
        l = pow(clamp(l * 1.35, 0., 1.), 1.15); img = mix(vec3(l), l * uTint * 1.6, .32);
      } else if (uMode < 1.5) {
        float n = h(floor(st * vec2(160., 120.)) + floor(uTime * 30.) + uSeed * 9.); img = vec3(n * .85);
      } else {
        vec3 c = texture2D(tFeed, vec2(st.x + wob * 3., st.y)).rgb; img = vec3(1. - dot(c, vec3(.3,.59,.11))) * .9;
      }
      float scan = .72 + .28 * sin(st.y * 600.); float band = 1. - .25 * smoothstep(.0, .06, abs(st.y - roll));
      float vig = 1. - r2 * 1.8;
      vec3 col = img * scan * band * vig * inside * (1. + uKick * .7) * uOn;
      gl_FragColor = vec4(col * 2.1 + vec3(.012, .014, .02) * inside, 1.);
    }`,
});
const tvs = [];
{
  const r = rng(42);
  const caseMats = [0x1a1a1a, 0x2b2a27, 0x3a3833, 0x111111].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.5 }));
  const rows = [[5, 0], [5, 0.52], [4, 1.04]];
  const riser = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 0.7), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9 }));
  riser.position.set(0, 0.12, ROOM.back + 0.45); riser.receiveShadow = true; scene.add(riser);
  rows.forEach(([n, y], row) => {
    for (let i = 0; i < n; i++) {
      const w = 0.6 + r() * 0.08, hh = 0.48, d = 0.46;
      const x = (i - (n - 1) / 2) * 0.66 + (r() - 0.5) * 0.04;
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), caseMats[Math.floor(r() * caseMats.length)]);
      box.castShadow = box.receiveShadow = true; g.add(box);
      const mode = r() < 0.2 ? 1 : 0;
      const tint = (i + row) % 2 ? 0x3461ff : 0xff3b47;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.78, hh * 0.74), crtMat(mode, r(), tint));
      scr.position.z = d / 2 + 0.002; g.add(scr);
      g.position.set(x, 0.24 + hh / 2 + y, ROOM.back + 0.45 + (r() - 0.5) * 0.06);
      g.rotation.y = (r() - 0.5) * 0.08; g.rotation.z = (r() - 0.5) * 0.02;
      scene.add(g);
      tvs.push({ scr, mode, base: mode });
    }
  });
}
const tvGlow = new THREE.PointLight(0xaab8ff, 0, 7, 1.6);
tvGlow.position.set(0, 1.4, ROOM.back + 1.2); scene.add(tvGlow);

/* ================= console da DJ ================= */
// davanti ai due (alti circa 1,58 m nei modelli): piano a 88 cm, due giradischi ai lati, mixer in mezzo. I loro gesti mirano a questi punti.
const BOOTH = { y: 0.88, z: 0.44, w: 2.5, d: 0.6 };
const booth = new THREE.Group(); scene.add(booth);
const steel = new THREE.MeshPhysicalMaterial({ color: 0x1b1b1d, metalness: 0.85, roughness: 0.42, roughnessMap: brushed, clearcoat: 0.25, clearcoatRoughness: 0.4 });
const deckMat = new THREE.MeshPhysicalMaterial({ color: 0xb9b9bc, metalness: 1, roughness: 0.32, roughnessMap: brushed });
const blackGloss = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
{
  const top = new THREE.Mesh(new THREE.BoxGeometry(BOOTH.w, 0.05, BOOTH.d), steel);
  top.position.set(0, BOOTH.y - 0.025, BOOTH.z); top.castShadow = top.receiveShadow = true; booth.add(top);
  const front = new THREE.Mesh(new THREE.BoxGeometry(BOOTH.w, BOOTH.y - 0.05, 0.04), steel);
  front.position.set(0, (BOOTH.y - 0.05) / 2, BOOTH.z + BOOTH.d / 2 - 0.02); front.castShadow = front.receiveShadow = true; booth.add(front);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, BOOTH.y - 0.05, BOOTH.d), steel);
    side.position.set(s * (BOOTH.w / 2 - 0.02), (BOOTH.y - 0.05) / 2, BOOTH.z); side.castShadow = true; booth.add(side);
  }
}
// striscia LED sul bordo: metà blu (Massimo), metà rossa (Guglielmo), pulsa sulla cassa
const ledMats = [0x3461ff, 0xff3b47].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c), toneMapped: false }));
ledMats.forEach((m, i) => {
  const led = new THREE.Mesh(new THREE.BoxGeometry(BOOTH.w / 2 - 0.06, 0.012, 0.012), m);
  led.position.set((i ? 1 : -1) * (BOOTH.w / 4), BOOTH.y - 0.06, BOOTH.z + BOOTH.d / 2 + 0.002); booth.add(led);
});
const platters = [];
const DECK_X = 0.8, MIX_W = 0.42;
for (const s of [-1, 1]) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.36), deckMat);
  base.position.set(s * DECK_X, BOOTH.y + 0.045, BOOTH.z); base.castShadow = base.receiveShadow = true; booth.add(base);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.012, 64), blackGloss);
  plinth.position.set(s * DECK_X - 0.03, BOOTH.y + 0.096, BOOTH.z); booth.add(plinth);
  const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.004, 96), [
    new THREE.MeshPhysicalMaterial({ color: 0x080808, roughness: 0.3 }),
    new THREE.MeshPhysicalMaterial({ map: vinylTex(s < 0 ? '#3461ff' : '#ff3b47'), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.2 }),
    new THREE.MeshPhysicalMaterial({ color: 0x080808, roughness: 0.3 }),
  ]);
  vinyl.position.set(s * DECK_X - 0.03, BOOTH.y + 0.104, BOOTH.z); vinyl.castShadow = true; booth.add(vinyl);
  platters.push(vinyl);
  // braccio del giradischi
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.24, 10), deckMat);
  arm.rotation.z = Math.PI / 2; arm.rotation.y = 0.55;
  arm.position.set(s * DECK_X + 0.12, BOOTH.y + 0.12, BOOTH.z - 0.06); booth.add(arm);
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 20), blackGloss);
  pivot.position.set(s * DECK_X + 0.19, BOOTH.y + 0.105, BOOTH.z - 0.12); booth.add(pivot);
}
// mixer: manopole, fader e due colonne di LED che leggono la musica
const mixer = new THREE.Mesh(new THREE.BoxGeometry(MIX_W, 0.1, 0.38), blackGloss);
mixer.position.set(0, BOOTH.y + 0.05, BOOTH.z); mixer.castShadow = mixer.receiveShadow = true; booth.add(mixer);
const knobMat = new THREE.MeshPhysicalMaterial({ color: 0x2a2a2c, roughness: 0.35, metalness: 0.2, clearcoat: 0.6 });
const KNOBS = [];
for (let c = 0; c < 2; c++) for (let rr = 0; rr < 4; rr++) {
  const k = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.02, 20), knobMat);
  const p = new THREE.Vector3((c ? 1 : -1) * 0.07, BOOTH.y + 0.11, BOOTH.z - 0.13 + rr * 0.055);
  k.position.copy(p); booth.add(k); KNOBS.push({ mesh: k, pos: p.clone().setY(BOOTH.y + 0.12), side: c ? 1 : -1 });
}
const faderMat = new THREE.MeshPhysicalMaterial({ color: 0xdedede, roughness: 0.4 });
const FADERS = [];
for (const s of [-1, 1]) {
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.014), faderMat);
  f.position.set(s * 0.07, BOOTH.y + 0.11, BOOTH.z + 0.12); booth.add(f); FADERS.push(f);
}
const vu = [];
for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
  const col = k > 6 ? 0xff3b47 : k > 4 ? 0xffc24a : 0x45e08a;
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), toneMapped: false });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.012), m);
  led.position.set(s * 0.018, BOOTH.y + 0.102, BOOTH.z + 0.1 - k * 0.022); booth.add(led);
  vu.push({ m, col: new THREE.Color(col), k, s });
}
// lampada a collo di cigno sulla console: luce calda sulle mani
const lamp = new THREE.PointLight(0xffd2a0, 0, 2.4, 1.4);
lamp.position.set(0, BOOTH.y + 0.85, BOOTH.z + 0.35); scene.add(lamp);
{
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.006, 8, 40, Math.PI * 0.7), metal);
  neck.position.set(0.24, BOOTH.y + 0.18, BOOTH.z - 0.2); neck.rotation.set(0, Math.PI / 2, 0.4); booth.add(neck);
}

/* ================= luci ================= */
scene.add(new THREE.HemisphereLight(0x9aa3c0, 0x0a0a0c, 0.3));
const key = new THREE.SpotLight(0xfff1e0, 0, 12, Math.PI / 5.5, 0.7, 1.1);
key.position.set(0.5, 3.2, 3.4); key.target.position.set(0, 1.2, 0);
key.castShadow = true; key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const KEY_ON = 16;
// controluce: stacca le sagome scure dal fondo
const rim = new THREE.DirectionalLight(0xc8d2ff, 0);
rim.position.set(0, 3, -3); scene.add(rim);

const beamMat = (color) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uI: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-(viewMatrix * w).xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 uColor; uniform float uI, uTime; varying vec3 vP; varying vec3 vN; varying vec3 vV;
    void main(){ float along = clamp(.5 - vP.y / 3.2, 0., 1.); float edge = pow(abs(dot(vN, vV)), 1.6);
      float dust = .75 + .25 * sin(vP.y * 9. + uTime * 1.3 + vP.x * 7.);
      float a = edge * edge * (1. - along * .7) * dust * uI * .07; gl_FragColor = vec4(uColor * a, 1.); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});
function beam(color, x) {
  const s = new THREE.SpotLight(color, 0, 10, Math.PI / 10, 0.5, 1.2);
  s.position.set(x * 1.3, ROOM.height - 0.2, -0.6); s.target.position.set(x, 1.2, 0);
  scene.add(s, s.target);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.2, 48, 1, true), beamMat(color));
  cone.lookAt(s.target.position.clone().sub(s.position)); cone.rotateX(Math.PI / 2);
  cone.position.copy(s.position).add(s.target.position.clone().sub(s.position).normalize().multiplyScalar(1.6));
  scene.add(cone);
  return { s, cone };
}
// i fasci arrivano da dietro e dall'alto: controluce colorato sulle spalle, non più in faccia
const beams = [beam(0x3461ff, -0.54), beam(0xff3b47, 0.54)];
const BEAM_BASE = 18, BEAM_KICK = 26;

const tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), toneMapped: false });
const tubes = [];
for (let i = 0; i < 5; i++) {
  const m = tubeMat.clone();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 10), m);
  t.rotation.z = Math.PI / 2; t.rotation.y = (i % 2 ? 0.25 : -0.2);
  t.position.set((i - 2) * 1.7, ROOM.height - 0.32, -1.6 + (i % 2) * 2.2);
  scene.add(t);
  const l = new THREE.PointLight(0xdfe8ff, 0, 5, 1.8); l.position.copy(t.position); l.position.y -= 0.1; scene.add(l);
  tubes.push({ m, l, seed: i * 1.7 });
}

/* ================= post: antialiasing, bloom, grana, aberrazione, vignetta ================= */
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: isMobile ? 2 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.5, 1.25);
composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uKick: { value: 0 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uKick, uFlash; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - .5; float ab = .0008 + .0022 * uKick;
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * ab).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ab).b);
      float l = dot(c, vec3(.2126,.7152,.0722));
      float sat = max(max(c.r, c.g), c.b) - min(min(c.r, c.g), c.b);
      c = mix(vec3(l), c, .7 + .3 * smoothstep(.05, .35, sat));
      c = c * (1. + uFlash * 1.2) + uFlash * .03;
      c *= 1. - dot(d, d) * 1.1;
      float g = h(vUv * uRes + fract(uTime * 7.3) * 91.) - .5; c += g * .03 * (.4 + l);
      gl_FragColor = vec4(max(c, 0.), 1.);
    }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ================= caricamento ================= */
const pctEl = $('.js-pct');
const progress = {}; let progressOf = 1;
function setPct(id, p) {
  progress[id] = p;
  const v = Object.values(progress).reduce((a, b) => a + b, 0) / progressOf;
  pctEl.textContent = Math.round(Math.min(1, v) * 100);
}
const loader = new GLTFLoader();
const loadModel = (url, id) => new Promise((res, rej) => loader.load(url, res, (e) => e.total && setPct(id, e.loaded / e.total), rej));
const texLoader = new THREE.TextureLoader();
const loadTex = (url) => new Promise((res, rej) => texLoader.load(url, res, undefined, rej));
const clean = (n) => THREE.PropertyBinding.sanitizeNodeName(n); // "mixamorig:Hips" → "mixamorigHips", come GLTFLoader
async function loadClip(url) {
  const j = await (await fetch(url)).json();
  const tracks = j.tracks.map((t) => {
    const T = t.p === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
    return new T(`${clean(t.n)}.${t.p}`, t.t, t.v);
  });
  return new THREE.AnimationClip('idle', j.duration, tracks);
}

/* ================= materiali fisici dei due ================= */
// R = tessuto (lucentezza vellutata), G = ruvidità, B = pelle
function upgrade(mesh, matTex) {
  const old = mesh.material;
  const m = new THREE.MeshPhysicalMaterial({
    map: old.map, normalMap: old.normalMap, normalScale: new THREE.Vector2(1, 1),
    roughness: 1, roughnessMap: matTex, metalness: 0,
    sheen: 1, sheenColor: new THREE.Color(0.42, 0.44, 0.5), sheenRoughness: 0.55, sheenColorMap: matTex,
    specularIntensity: 0.6, envMapIntensity: 1, side: THREE.FrontSide,
  });
  if (m.map) { m.map.anisotropy = renderer.capabilities.getMaxAnisotropy(); }
  m.onBeforeCompile = (sh) => {
    // la lucentezza segue solo il canale del tessuto; sulla pelle un filo di luce "avvolgente" che ammorbidisce le ombre
    // il blocco va espanso qui: onBeforeCompile vede ancora gli #include
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replace('texture2D( sheenColorMap, vSheenColorMapUv ).rgb', 'texture2D( sheenColorMap, vSheenColorMapUv ).rrr'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_SHEEN_COLORMAP\n totalEmissiveRadiance += diffuseColor.rgb * texture2D( sheenColorMap, vSheenColorMapUv ).b * vec3(.045,.02,.015);\n#endif');
  };
  mesh.material = m;
}

/* ================= i due DJ ================= */
const DANCERS = [
  { name: 'Massimo', file: 'models/massimo.glb', mat: 'models/massimo-mat.png', idle: 'clips/idle.json', x: -0.54, side: -1 },
  { name: 'Guglielmo', file: 'models/guglielmo.glb', mat: 'models/guglielmo-mat.png', idle: 'clips/guglielmo/idle.json', x: 0.54, side: 1 },
];
let TRACKS = [];

function setupDancer(d, gltf, clip, matTex) {
  const root = gltf.scene;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; upgrade(o, matTex); } });
  root.updateMatrixWorld(true);
  const bone = (re) => { let b = null; root.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  d.b = {
    hips: bone(/Hips$/), spine: bone(/Spine$/), spine1: bone(/Spine1$/), spine2: bone(/Spine2$/), neck: bone(/Neck$/), head: bone(/Head$/),
    lArm: bone(/LeftArm$/), lFore: bone(/LeftForeArm$/), lHand: bone(/LeftHand$/),
    rArm: bone(/RightArm$/), rFore: bone(/RightForeArm$/), rHand: bone(/RightHand$/),
    lUp: bone(/LeftUpLeg$/), lLeg: bone(/LeftLeg$/), lFoot: bone(/LeftFoot$/),
    rUp: bone(/RightUpLeg$/), rLeg: bone(/RightLeg$/), rFoot: bone(/RightFoot$/),
  };
  // idle sul posto: il bacino resta sul suo segno
  const hips = d.b.hips;
  if (hips && hips.parent) {
    const toWorld = hips.parent.matrixWorld.clone(), toLocal = toWorld.clone().invert();
    const rest = hips.position.clone().applyMatrix4(toWorld), v = new THREE.Vector3();
    const tr = clip.tracks.find((t) => t.name === `${hips.name}.position`);
    if (tr) {
      const n = tr.times.length, vals = tr.values, w = [];
      for (let k = 0; k < n; k++) w.push(v.fromArray(vals, k * 3).applyMatrix4(toWorld).clone());
      let mx = 0, mz = 0; w.forEach((p) => { mx += p.x; mz += p.z; }); mx /= n; mz /= n;
      w.forEach((p, k) => { p.x += rest.x - mx; p.z += rest.z - mz; p.applyMatrix4(toLocal).toArray(vals, k * 3); });
    }
  }
  root.position.set(d.x, 0, 0.14);
  root.rotation.y = -d.side * 0.06; // appena girati verso il mixer
  scene.add(root);
  d.root = root;
  d.mixer = new THREE.AnimationMixer(root);
  d.mixer.clipAction(clip).play();
  d.mixer.setTime(d.side > 0 ? 1.7 : 0);
  // mani: inseguono il bersaglio con una molla, così ogni cambio di gesto è morbido
  d.hand = { L: new THREE.Vector3(), R: new THREE.Vector3(), init: false };
  d.look = { yaw: 0, pitch: 0 };
}

/* ---------- cinematica inversa a due ossa ---------- */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
const _q = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion();
// ruota un osso (nel mondo) perché la direzione verso il figlio diventi "want"
function aim(bone, childPos, want) {
  bone.getWorldPosition(_a);
  _d.subVectors(childPos, _a).normalize();
  _q.setFromUnitVectors(_d, want);
  bone.getWorldQuaternion(_qw);
  bone.parent.getWorldQuaternion(_qp);
  bone.quaternion.copy(_qp.invert().multiply(_q.multiply(_qw)));
  bone.updateMatrixWorld(true);
}
function ik(A, B, C, t, pole) {
  // vettori propri: aim() usa quelli condivisi e li sovrascrive
  const a = A.getWorldPosition(new THREE.Vector3()), bp = B.getWorldPosition(new THREE.Vector3()), c = C.getWorldPosition(new THREE.Vector3());
  const l1 = a.distanceTo(bp), l2 = bp.distanceTo(c);
  const dir = new THREE.Vector3().subVectors(t, a); let dist = dir.length(); dir.divideScalar(dist || 1);
  dist = clamp(dist, Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999);
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const pd = new THREE.Vector3().subVectors(pole, a); pd.addScaledVector(dir, -pd.dot(dir)).normalize();
  const elbow = a.clone().addScaledVector(dir, l1 * cosA).addScaledVector(pd, l1 * sinA);
  const goal = a.clone().addScaledVector(dir, dist);
  aim(A, bp, elbow.clone().sub(a).normalize());
  B.getWorldPosition(bp); C.getWorldPosition(c);
  aim(B, c, goal.sub(bp).normalize());
}
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
const rotLocal = (bone, axis, ang) => { if (bone && ang) bone.quaternion.multiply(_q.setFromAxisAngle(axis, ang)); };

/* ---------- il gesto: dove vanno le mani in ogni momento ---------- */
// sezioni di quattro battute; i due non fanno mai la stessa cosa nello stesso momento
const ROUTINE = ['mix', 'scratch', 'knobs', 'hype'];
function gestureFor(d, i, beat) {
  const sec = Math.floor(beat / 16);
  const kind = ROUTINE[(sec + i * 2) % ROUTINE.length];
  const ib = Math.floor(beat), ph = beat - ib;
  const s = d.side;                 // Massimo −1 (a sinistra), Guglielmo +1
  const deck = new THREE.Vector3(s * (DECK_X - 0.06), BOOTH.y + 0.17, BOOTH.z - 0.02);
  // la mano "esterna" sta sul suo giradischi, quella "interna" sul mixer
  const outer = deck.clone(), inner = new THREE.Vector3(s * 0.14, BOOTH.y + 0.18, BOOTH.z - 0.04);
  let raise = 0;
  if (kind === 'scratch') {
    // avanti e indietro sul disco, a tempo: due spinte per battito
    outer.x += Math.sin(beat * Math.PI * 2) * 0.05; outer.z += Math.cos(beat * Math.PI * 2) * 0.03;
    inner.z += 0.1; inner.x += s * 0.0; // sul crossfader
    inner.x += Math.sin(beat * Math.PI) * 0.03;
  } else if (kind === 'knobs') {
    // una manopola nuova ogni due battiti, sul lato del mixer di chi suona
    const r = rng(Math.floor(beat / 2) * 31 + i * 7);
    const pick = KNOBS.filter((k) => k.side === s)[Math.floor(r() * 4)];
    inner.copy(pick.pos).add(new THREE.Vector3(0, 0.05, 0.02));
    outer.y += 0.01;
  } else if (kind === 'hype') {
    raise = 1;
  } else {
    // mix: mano sul fader che sale e scende piano, l'altra ferma sul disco
    inner.z += 0.09 - 0.05 * (0.5 + 0.5 * Math.sin(beat * Math.PI / 4));
  }
  // mano alzata: pugno che batte il tempo, sopra la spalla, un po' in avanti
  const up = new THREE.Vector3(s * 0.24, 1.72 + 0.06 * (1 - env(ph, 6)), 0.32);
  // transizione morbida fra sezioni: nell'ultima mezza battuta si anticipa il gesto successivo
  return { outer, inner, raise, up, kind };
}

/* ================= musica: lettore Web Audio con l'orologio del brano ================= */
let actx = null, master = null, analyser = null, freq = null;
const buffers = {};
const player = { track: null, src: null, gain: null, startAt: 0, muted: false, playing: false, fake: null };

function audio() {
  if (actx) return actx;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  master = actx.createGain(); master.gain.value = player.muted ? 0 : 0.9;
  analyser = actx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.6;
  freq = new Uint8Array(analyser.frequencyBinCount);
  master.connect(analyser); analyser.connect(actx.destination);
  return actx;
}
async function buffer(tr) {
  if (buffers[tr.id]) return buffers[tr.id];
  buffers[tr.id] = (async () => {
    const res = await fetch(tr.file);
    const total = +res.headers.get('content-length') || 0;
    const reader = res.body.getReader(); const parts = []; let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; if (total) setPct('a' + tr.id, got / total); }
    const all = new Uint8Array(got); let o = 0; parts.forEach((p) => { all.set(p, o); o += p.length; });
    return audio().decodeAudioData(all.buffer);
  })();
  return buffers[tr.id];
}
async function playTrack(tr) {
  const ctx = audio(); if (ctx.state === 'suspended') ctx.resume();
  const buf = await buffer(tr);
  const t = ctx.currentTime + 0.08;
  if (player.src) {
    const { src, gain } = player; src.onended = null;
    gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t + 0.5);
    src.stop(t + 0.55);
  }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const gain = ctx.createGain(); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 0.03);
  src.connect(gain); gain.connect(master); src.start(t);
  src.onended = () => { if (player.src === src) next(); };
  Object.assign(player, { track: tr, src, gain, startAt: t, playing: true });
  onTrack();
}
function stopTrack() {
  if (player.src) {
    const t = actx.currentTime; player.src.onended = null;
    player.gain.gain.setValueAtTime(player.gain.gain.value, t); player.gain.gain.linearRampToValueAtTime(0, t + 0.4); player.src.stop(t + 0.45);
  }
  Object.assign(player, { track: null, src: null, gain: null, playing: false });
  onTrack();
}
function next() { const i = TRACKS.indexOf(player.track); playTrack(TRACKS[(i + 1) % TRACKS.length]); }
function songBeat() {
  if (player.fake) return player.fake();
  if (!player.playing || !actx) return null;
  const lat = actx.outputLatency || actx.baseLatency || 0;
  const tr = player.track;
  return (actx.currentTime - lat - player.startAt - tr.first) * tr.bpm / 60;
}
// livello della musica (0..1) per i VU meter; senza audio si stima dalla cassa
function level(kickV) {
  if (analyser && player.playing && !player.fake) {
    analyser.getByteFrequencyData(freq);
    let s = 0; for (let i = 1; i < 24; i++) s += freq[i]; return Math.min(1, s / (23 * 200));
  }
  return player.track ? 0.45 + 0.5 * kickV : 0;
}

/* ================= interfaccia ================= */
const beatEls = $$('.js-beat li');
let focus = -1;
function onTrack() {
  const tr = player.track;
  $('.js-name').textContent = tr ? tr.name : 'Silence';
  $('.js-meta').textContent = tr ? `${tr.genre} · ${Math.round(tr.bpm)} BPM` : 'Pick a track';
  $$('.track').forEach((b) => b.setAttribute('aria-pressed', String(!!tr && b.dataset.id === tr.id)));
  if (!tr) beatEls.forEach((el) => el.classList.remove('is-on'));
}
function buildDock() {
  const list = $('.js-list');
  TRACKS.forEach((t, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="track" data-id="${t.id}" aria-pressed="false"><span class="track__n">A${i + 1}</span><span class="track__t">${t.name}</span><span class="track__g">${t.genre} · ${Math.round(t.bpm)} BPM</span></button>`;
    list.append(li);
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.track'); if (!b) return;
    const tr = TRACKS.find((t) => t.id === b.dataset.id);
    if (player.track === tr) stopTrack(); else playTrack(tr);
  });
  $$('.js-who').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.i; focus = focus === i ? -1 : i;
    $$('.js-who').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.i === focus)));
  }));
  const power = $('.js-power');
  const paint = () => { power.setAttribute('aria-pressed', String(!player.muted)); power.textContent = player.muted ? 'Sound off' : 'Sound on'; };
  power.addEventListener('click', () => {
    player.muted = !player.muted;
    if (master) master.gain.setTargetAtTime(player.muted ? 0 : 0.9, actx.currentTime, 0.05);
    paint();
  });
  paint();
}

/* ================= camera ================= */
const orbit = { yaw: 0, pitch: 0.2, dist: 5, vYaw: 0, drag: false, lx: 0, ly: 0, idle: 0 };
canvas.addEventListener('pointerdown', (e) => {
  orbit.drag = true; orbit.lx = e.clientX; orbit.ly = e.clientY; orbit.idle = 0;
  canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-drag');
});
canvas.addEventListener('pointermove', (e) => {
  if (!orbit.drag) return;
  const dx = e.clientX - orbit.lx, dy = e.clientY - orbit.ly;
  orbit.lx = e.clientX; orbit.ly = e.clientY;
  orbit.vYaw = -dx * 0.006; orbit.yaw = clamp(orbit.yaw + orbit.vYaw, -0.9, 0.9);
  orbit.pitch = clamp(orbit.pitch + dy * 0.003, -0.02, 0.4);
});
const endDrag = () => { orbit.drag = false; canvas.classList.remove('is-drag'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

let baseDist = 5, baseTargetY = 1.2;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  // la console (2,5 m) deve stare intera in larghezza
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  baseDist = Math.max(4.2, (camera.aspect < 0.8 ? 1.3 : 1.4) / (half * camera.aspect) + 0.6);
  baseTargetY = camera.aspect < 0.8 ? 0.95 : 1.12;
  scene.fog.near = baseDist + 1.5; scene.fog.far = baseDist + 11;
  const pr = renderer.getPixelRatio();
  grade.uniforms.uRes.value.set(w * pr, h * pr);
  bloom.resolution.set(w / 2, h / 2);
}
addEventListener('resize', resize);
resize();
orbit.dist = baseDist; target.y = baseTargetY;

/* ================= ciclo ================= */
const clock = new THREE.Clock();
let started = false, startTime = 0;
const tmpV = new THREE.Vector3();
const kick = { v: 0, snare: 0, flash: 0, lastBeat: -1 };
let feedTick = 0;
const footL = new THREE.Vector3(), footR = new THREE.Vector3(), pole = new THREE.Vector3();

function perform(d, i, beat, dt, on) {
  const b = d.b;
  d.mixer.update(dt);
  d.root.updateMatrixWorld(true);
  // i piedi restano dove li mette la clip idle: le ginocchia assorbono il molleggio
  b.lFoot.getWorldPosition(footL); b.rFoot.getWorldPosition(footR);

  const has = beat !== null;
  const bb = has ? beat : clock.elapsedTime * 0.9; // a riposo un respiro lento
  const ph = bb - Math.floor(bb);
  const amt = has ? on : 0;
  const hit = env(ph, 5);
  // molleggio: giù sul battito; peso che passa da un piede all'altro ogni due battiti
  const s = d.side;
  // lo spostamento si fa nel mondo e si riporta nello spazio del padre (l'Armature dei GLB ha scala e rotazione sue)
  b.hips.getWorldPosition(_hp); _hp.y -= (0.035 * hit + 0.012) * amt; _hp.x += Math.sin(bb * Math.PI) * 0.012 * amt;
  b.hips.position.copy(b.hips.parent.worldToLocal(_hp));
  rotLocal(b.hips, AY, Math.sin(bb * Math.PI) * 0.06 * amt);
  b.hips.updateMatrixWorld(true);
  // busto: chino sulla console, ondeggia, sottolinea il battito
  rotLocal(b.spine, AX, 0.035);
  rotLocal(b.spine1, AX, 0.03 + 0.035 * hit * amt);
  rotLocal(b.spine2, AZ, Math.sin(bb * Math.PI) * 0.05 * amt);
  // testa: annuisce sul battito, guarda il disco, a volte l'altro o la sala
  const g = has ? gestureFor(d, i, beat) : null;
  const lookUp = g && g.kind === 'hype' ? 1 : 0;
  d.look.pitch += ((lookUp ? -0.05 : 0.28) - d.look.pitch) * Math.min(1, dt * 3);
  const otherYaw = Math.floor(bb / 8) % 3 === 1 ? -s * 0.45 : 0;
  d.look.yaw += ((lookUp ? 0 : otherYaw) - d.look.yaw) * Math.min(1, dt * 2.5);
  rotLocal(b.neck, AX, d.look.pitch * 0.5 + 0.12 * (hit - 0.2) * amt);
  rotLocal(b.neck, AY, d.look.yaw * 0.5);
  rotLocal(b.head, AX, d.look.pitch * 0.5 + 0.08 * (hit - 0.2) * amt);
  rotLocal(b.head, AY, d.look.yaw * 0.5);
  d.root.updateMatrixWorld(true);

  // gambe: due ossa, il ginocchio in avanti
  pole.copy(footL).add(tmpV.set(0, 0.5, 0.6)); ik(b.lUp, b.lLeg, b.lFoot, footL, pole);
  pole.copy(footR).add(tmpV.set(0, 0.5, 0.6)); ik(b.rUp, b.rLeg, b.rFoot, footR, pole);

  // mani: bersagli sulla console; la mano esterna è quella dalla parte del giradischi
  const G = g || gestureFor(d, i, 0);
  const outerKey = s < 0 ? 'R' : 'L'; // Massimo (a sinistra) ha il giradischi alla sua destra
  const innerKey = s < 0 ? 'L' : 'R';
  const wantOuter = G.outer.clone(), wantInner = G.inner.clone();
  if (!has) { wantOuter.y -= 0.02; wantInner.y -= 0.02; }
  if (G.raise) wantOuter.copy(G.up).add(tmpV.set(d.x, 0, 0));
  if (!d.hand.init) { d.hand[outerKey].copy(wantOuter); d.hand[innerKey].copy(wantInner); d.hand.init = true; }
  const k = Math.min(1, dt * (G.raise ? 7 : 14));
  d.hand[outerKey].lerp(wantOuter, k); d.hand[innerKey].lerp(wantInner, Math.min(1, dt * 12));
  // gomiti: in fuori e un po' indietro, mai dentro al busto
  const sh = (bone) => bone.getWorldPosition(new THREE.Vector3());
  const lS = sh(b.lArm), rS = sh(b.rArm);
  ik(b.lArm, b.lFore, b.lHand, d.hand.L, pole.copy(lS).add(tmpV.set(0.7, -0.45, -0.5)));
  ik(b.rArm, b.rFore, b.rHand, d.hand.R, pole.copy(rS).add(tmpV.set(-0.7, -0.45, -0.5)));
  // polsi: palmo verso il basso sulla console, pugno chiuso quando la mano è alzata
  rotLocal(b.lHand, AX, 0.25); rotLocal(b.rHand, AX, 0.25);
}
const _hp = new THREE.Vector3();

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const beat = started ? songBeat() : null;
  const tr = player.track;
  const on = tr ? 1 : 0;
  const live = beat !== null && tr && beat >= 0 ? beat : null;

  if (live !== null) {
    const ib = Math.floor(live);
    if (ib !== kick.lastBeat) {
      kick.lastBeat = ib;
      const inBar = ((ib % 4) + 4) % 4;
      kick.v = inBar === 0 ? 1 : 0.65;
      if (inBar === 1 || inBar === 3) kick.snare = 1;
      if (inBar === 0 && ((ib / 4) % 4 === 0)) kick.flash = 1;
      beatEls.forEach((el, k) => el.classList.toggle('is-on', k <= inBar));
      const r = rng(ib * 7 + 3);
      tvs.forEach((tv) => { tv.scr.material.uniforms.uMode.value = inBar === 0 && r() < 0.25 ? (r() < 0.5 ? 2 : 1) : tv.base; });
    }
  }
  DANCERS.forEach((d, i) => d.mixer && perform(d, i, live, dt, on));

  // --- console: dischi che girano (33 giri), fader, VU ---
  platters.forEach((p) => (p.rotation.y -= dt * (on ? 3.46 : 0)));
  kick.v *= Math.exp(-dt * 8); kick.snare *= Math.exp(-dt * 11); kick.flash *= Math.exp(-dt * 5);
  const lv = level(kick.v);
  vu.forEach((v) => {
    const thr = (v.k + 1) / 10, lit = lv * (v.s < 0 ? 1 : 0.94) > thr;
    v.m.color.copy(v.col).multiplyScalar(lit ? 1.3 : 0.05);
  });
  ledMats.forEach((m, i) => m.color.set(i ? 0xff3b47 : 0x3461ff).multiplyScalar(started ? 0.6 + 2.4 * kick.v * on : 0.05));
  FADERS.forEach((f, i) => (f.position.z = BOOTH.z + 0.12 - (on ? 0.04 + 0.03 * Math.sin((live || 0) * Math.PI / 8 + i * 2) : 0)));

  // --- luci a tempo ---
  const lightUp = started ? 1 : 0;
  key.intensity += (KEY_ON * lightUp * (0.75 + 0.25 * on) - key.intensity) * Math.min(1, dt * 4);
  rim.intensity += (lightUp * 1.4 - rim.intensity) * Math.min(1, dt * 3);
  lamp.intensity += (lightUp * 0.7 - lamp.intensity) * Math.min(1, dt * 3);
  beams.forEach((b) => {
    const want = lightUp * (BEAM_BASE * (0.5 + on * 0.5) + BEAM_KICK * kick.v * on);
    b.s.intensity += (want - b.s.intensity) * Math.min(1, dt * 16);
    b.cone.material.uniforms.uI.value = b.s.intensity / (BEAM_BASE + BEAM_KICK) * 1.4;
    b.cone.material.uniforms.uTime.value = t;
  });
  tubes.forEach((tb, i) => {
    const boot = started ? Math.min(1, (t - startTime) / 2.2) : 0;
    let v = boot < 1 ? (Math.sin(t * 60 + tb.seed * 9) > 0.2 - boot ? 1 : 0.05) : 0.5;
    if (boot >= 1 && on) v = 0.22 + kick.snare * (i % 2 === kick.lastBeat % 2 ? 1.4 : 0.4);
    if (!started) v = 0;
    tb.m.color.setScalar(v * 2.2); tb.l.intensity = v * 2.4;
  });
  crtUniforms.uTime.value = t; crtUniforms.uKick.value = kick.v * on;
  crtUniforms.uOn.value += ((started ? 1 : 0) - crtUniforms.uOn.value) * Math.min(1, dt * 3);
  tvGlow.intensity = crtUniforms.uOn.value * (3 + kick.v * 4 * on);
  grade.uniforms.uTime.value = t; grade.uniforms.uKick.value = kick.v * on; grade.uniforms.uFlash.value = reduced ? 0 : kick.flash * 0.3 * on;

  // --- camera ---
  if (!orbit.drag) {
    orbit.vYaw *= 0.94; orbit.yaw = clamp(orbit.yaw + orbit.vYaw, -0.9, 0.9); orbit.idle += dt;
    if (!reduced && orbit.idle > 2) orbit.yaw += Math.sin(t * 0.16) * 0.0006;
  }
  const fx = focus >= 0 ? DANCERS[focus].x : 0;
  const wantDist = focus >= 0 ? baseDist * 0.5 : baseDist;
  const wantTY = focus >= 0 ? 1.28 : baseTargetY;
  orbit.dist += (wantDist - orbit.dist) * Math.min(1, dt * 2.5);
  target.x += (fx - target.x) * Math.min(1, dt * 2.5);
  target.y += (wantTY - target.y) * Math.min(1, dt * 2.5);
  const r = orbit.dist;
  camera.position.set(target.x + Math.sin(orbit.yaw) * r * Math.cos(orbit.pitch), target.y + 0.25 + Math.sin(orbit.pitch) * r, Math.cos(orbit.yaw) * r * Math.cos(orbit.pitch));
  camera.lookAt(target);

  // --- regia dei televisori: primo piano alternato, una battuta a testa ---
  if (started && DANCERS[0].b && (++feedTick % (isMobile ? 2 : 1) === 0)) {
    const bar = live !== null ? Math.floor(live / 4) : Math.floor(t / 2);
    const who = DANCERS[bar % 2];
    who.b.head.getWorldPosition(tmpV);
    feedCam.position.set(tmpV.x + (bar % 2 ? -0.3 : 0.3), tmpV.y + 0.05, tmpV.z + 1.25);
    feedCam.lookAt(tmpV.x, tmpV.y - 0.12, tmpV.z);
    tvs.forEach((tv) => (tv.scr.visible = false));
    renderer.setRenderTarget(feedRT); renderer.render(scene, feedCam); renderer.setRenderTarget(null);
    tvs.forEach((tv) => (tv.scr.visible = true));
  }

  composer.render(dt);
  requestAnimationFrame(frame);
}

/* ================= avvio ================= */
async function boot() {
  TRACKS = (await (await fetch('audio/tracks.json')).json()).tracks;
  progressOf = DANCERS.length * 2 + 1;
  const sets = await Promise.all(DANCERS.map((d) => Promise.all([loadModel(d.file, d.name), loadClip(d.idle), loadTex(d.mat)])));
  DANCERS.forEach((d, i) => {
    const [gltf, clip, matTex] = sets[i];
    matTex.flipY = false; // come le texture dei GLB
    setPct(d.mat, 1);
    setupDancer(d, gltf, clip, matTex);
  });
  buildDock();
  const first = TRACKS.find((t) => t.id === q.get('track')) || TRACKS[0];
  if (!q.has('auto')) await buffer(first).catch(() => {});
  setPct('a' + first.id, 1);

  $('.js-load').hidden = true;
  const go = $('.js-go'); go.hidden = false;
  const enter = () => { $('.js-gate').classList.add('is-off'); started = true; startTime = clock.elapsedTime; };
  go.addEventListener('click', () => { enter(); playTrack(first); TRACKS.forEach((t) => buffer(t).catch(() => {})); });

  // verifiche automatiche: ?auto entra senza gesto e senza audio; ?beat fissa il battito, ?run lo fa scorrere
  if (q.has('focus')) { focus = +q.get('focus'); }
  if (q.has('auto')) {
    enter(); startTime = -10;
    if (q.has('beat')) { const b = +q.get('beat'); Object.assign(player, { track: first, playing: true, fake: () => b }); onTrack(); }
    else if (q.has('run')) { const t0 = performance.now(); Object.assign(player, { track: first, playing: true, fake: () => ((performance.now() - t0) / 1000) * first.bpm / 60 }); onTrack(); }
  }
  window.__dance = { ready: true, DANCERS, TRACKS, player, songBeat };
}

requestAnimationFrame(frame);
boot().catch((e) => {
  console.error(e);
  $('.js-load').textContent = 'The room could not load. Reload the page to try again.';
});
