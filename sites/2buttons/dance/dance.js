// 2Buttons — /dance: Massimo e Guglielmo in 3D ballano in uno scantinato post-punk.
//
// Modelli: Meshy 7.1 da tre foto a testa (scheletro Mixamo). Balli: clip di motion capture della libreria Meshy,
// estratte in JSON (clips/); per Guglielmo, che ha pose di riposo diverse, ritargettate osso per osso (clips/guglielmo/).
//
// Sincronia, battito per battito: ogni brano ha una griglia misurata sul file (BPM e primo battito, audio/tracks.json);
// ogni clip ha l'elenco dei suoi colpi (i minimi del bacino, clips.json → beats). A ogni fotogramma la posizione nel
// brano, letta dall'orologio audio, dice in quale battito siamo e a che punto: il tempo della clip si calcola fra il
// colpo k e il colpo k+1, così ogni colpo del corpo cade esattamente su un battito, anche se il ballo originale è
// irregolare. Sopra la clip un piccolo cenno della testa e del busto sottolinea ogni battito.
//
// Ambientazione: tutto disegnato in codice (texture su canvas, shader), nessun file in più: cemento, manifesti
// strappati senza scritte, rete metallica, neon che sfarfallano sul rullante, un muro di televisori che riprende i
// due in diretta, fasci blu e rosso nella foschia. In fondo una passata di grana, aberrazione e vignetta.

import * as THREE from 'three';
import { GLTFLoader } from '../_shared/vendor/addons/GLTFLoader.js';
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

// numeri pseudo-casuali ripetibili: la stanza è sempre la stessa
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ================= renderer ================= */
const canvas = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const INK = new THREE.Color('#050506');
scene.background = INK;
scene.fog = new THREE.Fog(INK, 7, 17);

const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
const target = new THREE.Vector3(0, 1.0, 0);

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
    // bordo strappato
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
    // fotocopia sporca
    for (let k = 0; k < 400; k++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.25})`; ctx.fillRect(r() * pw, r() * ph, 1 + r() * 2, 1 + r() * 2); }
    ctx.restore();
    // scotch
    ctx.fillStyle = 'rgba(220,214,190,.55)'; ctx.fillRect(pw * 0.35, -8, pw * 0.3, 16);
    ctx.restore();
  }
}

const floorTex = canvasTex(1024, 1024, (c, w, h) => concrete(c, w, h, { base: 46, seed: 7, drips: false }), { repeat: [3, 3] });
const floorRough = canvasTex(512, 512, (c, w, h) => {
  // pozze: zone lisce (scure nella mappa = lucide) sparse sul cemento
  const r = rng(11); c.fillStyle = 'rgb(225,225,225)'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(40,40,40,.9)'); g.addColorStop(1, 'rgba(40,40,40,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}, { repeat: [3, 3], color: false });
const wallTex = canvasTex(2048, 1024, (c, w, h) => { concrete(c, w, h, { base: 64, seed: 3 }); posters(c, w, h, 21); concrete2(c, w, h); });
function concrete2(c, w, h) { // velatura di sporco sopra i manifesti
  const r = rng(5);
  for (let i = 0; i < 120; i++) {
    const x = r() * w, y = r() * h, rad = 40 + r() * 200, g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(10,10,10,${0.05 + r() * 0.12})`); g.addColorStop(1, 'rgba(10,10,10,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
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

/* ================= stanza ================= */
const ROOM = { back: -3.6, side: 5.2, height: 3.4 };

const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({
  map: floorTex, roughnessMap: floorRough, roughness: 1, metalness: 0.15, color: 0x8a8a8a,
}));
floor.rotation.x = -Math.PI / 2; floor.position.z = 1.4; floor.receiveShadow = true;
scene.add(floor);

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, ROOM.height + 0.4), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, color: 0x6e6e6e }));
backWall.position.set(0, (ROOM.height + 0.4) / 2, ROOM.back); backWall.receiveShadow = true;
scene.add(backWall);
for (const s of [-1, 1]) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(10, ROOM.height + 0.4), new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.95, color: 0x5a5a5a }));
  w.position.set(s * ROOM.side, (ROOM.height + 0.4) / 2, 1.2); w.rotation.y = -s * Math.PI / 2; w.receiveShadow = true;
  scene.add(w);
}
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 1 }));
ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, ROOM.height, 1); scene.add(ceiling);

// travi e tubi a soffitto: linee dure contro i neon
const metal = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.5, metalness: 0.8 });
for (let i = 0; i < 4; i++) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12, 0.22, 0.14), metal);
  beam.position.set(0, ROOM.height - 0.11, -2.8 + i * 1.9); scene.add(beam);
}
const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 10, 16), metal);
pipe.rotation.x = Math.PI / 2; pipe.position.set(-3.4, ROOM.height - 0.35, 1); scene.add(pipe);

// rete metallica ai lati, davanti al cemento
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

// casse da chitarra: due colonne ai lati del muro di televisori
const cabMat = [new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.95 })];
for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.42), [cabMat[0], cabMat[0], cabMat[0], cabMat[0], cabMat[1], cabMat[0]]);
  cab.position.set(s * 2.55, 0.39 + k * 0.8, ROOM.back + 0.45); cab.rotation.y = -s * 0.18; cab.castShadow = cab.receiveShadow = true;
  scene.add(cab);
}

/* ================= muro di televisori ================= */
// la telecamera "di regia" riprende i due da vicino; il segnale va su tutti gli schermi, filtrato da uno shader CRT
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
      if (uMode < .5) { // diretta: monocromo con un velo del colore del fascio
        vec3 c = texture2D(tFeed, vec2(st.x + wob, st.y)).rgb; float l = dot(c, vec3(.3,.59,.11));
        l = pow(clamp(l * 1.35, 0., 1.), 1.15); img = mix(vec3(l), l * uTint * 1.6, .32);
      } else if (uMode < 1.5) { // neve
        float n = h(floor(st * vec2(160., 120.)) + floor(uTime * 30.) + uSeed * 9.); img = vec3(n * .85);
      } else { // diretta in negativo, sul battere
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
  const caseMats = [0x1a1a1a, 0x2b2a27, 0x3a3833, 0x111111].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1 }));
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
// la luce dei televisori sul retro dei due: un controluce freddo che respira con gli schermi
const tvGlow = new THREE.PointLight(0xaab8ff, 0, 7, 1.6);
tvGlow.position.set(0, 1.4, ROOM.back + 1.2); scene.add(tvGlow);

/* ================= luci ================= */
scene.add(new THREE.HemisphereLight(0x9aa3c0, 0x0a0a0c, 0.35));
const key = new THREE.SpotLight(0xfff1e0, 0, 12, Math.PI / 5, 0.6, 1.1);
key.position.set(0.6, 3.3, 3.6); key.target.position.set(0, 1, 0);
key.castShadow = true; key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const KEY_ON = 15;

// i due fasci del brand: blu su Massimo, rosso su Guglielmo, dall'alto, con il cono visibile nella foschia
const beamMat = (color) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uI: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-(viewMatrix * w).xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 uColor; uniform float uI, uTime; varying vec3 vP; varying vec3 vN; varying vec3 vV;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
    void main(){ float along = clamp(.5 - vP.y / 3.2, 0., 1.); float edge = pow(abs(dot(vN, vV)), 1.6);
      float dust = .75 + .25 * sin(vP.y * 9. + uTime * 1.3 + vP.x * 7.);
      float a = edge * edge * (1. - along * .7) * dust * uI * .07; gl_FragColor = vec4(uColor * a, 1.); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
});
function beam(color, x) {
  const s = new THREE.SpotLight(color, 0, 10, Math.PI / 9, 0.5, 1.2);
  s.position.set(x * 1.1, ROOM.height - 0.2, 1.4); s.target.position.set(x, 0, 0);
  s.castShadow = false; scene.add(s, s.target);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.2, 48, 1, true), beamMat(color));
  cone.position.copy(s.position).lerp(s.target.position, 0.5);
  cone.lookAt(s.target.position); cone.rotateX(Math.PI / 2);
  cone.position.copy(s.position).add(s.target.position.clone().sub(s.position).normalize().multiplyScalar(1.6));
  scene.add(cone);
  return { s, cone };
}
const beams = [beam(0x3461ff, -0.8), beam(0xff3b47, 0.8)];
const BEAM_BASE = 16, BEAM_KICK = 22;

// neon a soffitto: sfarfallano all'accensione, poi lampeggiano sul rullante
const tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), toneMapped: false });
const tubes = [];
for (let i = 0; i < 5; i++) {
  const m = tubeMat.clone();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 10), m);
  t.rotation.z = Math.PI / 2; t.rotation.y = (i % 2 ? 0.25 : -0.2);
  t.position.set((i - 2) * 1.7, ROOM.height - 0.32, -1.6 + (i % 2) * 2.2);
  scene.add(t);
  const l = new THREE.PointLight(0xdfe8ff, 0, 5, 1.8); l.position.copy(t.position); l.position.y -= 0.1; scene.add(l);
  tubes.push({ m, l, flick: 0, seed: i * 1.7 });
}

/* ================= post: bloom, grana, aberrazione, vignetta ================= */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 0.92);
composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uKick: { value: 0 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uKick, uFlash; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - .5; float ab = .0012 + .0035 * uKick;
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * ab).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ab).b);
      float l = dot(c, vec3(.2126,.7152,.0722));
      float sat = max(max(c.r, c.g), c.b) - min(min(c.r, c.g), c.b);
      c = mix(vec3(l), c, .55 + .45 * smoothstep(.05, .35, sat)); // grigi più grigi, il blu e il rosso restano
      c = c * (1. + uFlash * 1.6) + uFlash * .04;
      c *= 1. - dot(d, d) * 1.25;
      float g = h(vUv * uRes + fract(uTime * 7.3) * 91.) - .5; c += g * .045 * (.4 + l);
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
const clean = (n) => THREE.PropertyBinding.sanitizeNodeName(n); // "mixamorig:Hips" → "mixamorigHips", come GLTFLoader
async function loadClip(c, dir) {
  const j = await (await fetch(`${dir}${c.file}`)).json();
  setPct(dir + c.id, 1);
  const tracks = j.tracks.map((t) => {
    const T = t.p === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
    return new T(`${clean(t.n)}.${t.p}`, t.t, t.v);
  });
  return new THREE.AnimationClip(c.id, j.duration, tracks);
}

/* ================= ballerini ================= */
const DANCERS = [
  { name: 'Massimo', file: 'models/massimo.glb', clips: 'clips/', x: -0.8, turn: 0.2 },
  { name: 'Guglielmo', file: 'models/guglielmo.glb', clips: 'clips/guglielmo/', x: 0.8, turn: -0.2 },
];
let CLIPS = [];       // manifesto: id, mood, period, offset, beats
let TRACKS = [];
const META = {};

function setupDancer(d, gltf, clips) {
  const root = gltf.scene;
  root.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
  });
  // balli sul posto: lo spostamento orizzontale del bacino perde la deriva e resta centrato sul suo segno
  root.updateMatrixWorld(true);
  const bone = (re) => { let b = null; root.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  const hips = bone(/Hips$/);
  if (hips && hips.parent) {
    const toWorld = hips.parent.matrixWorld.clone(), toLocal = toWorld.clone().invert();
    const rest = hips.position.clone().applyMatrix4(toWorld), v = new THREE.Vector3();
    clips.forEach((clip) => {
      const tr = clip.tracks.find((t) => t.name === `${hips.name}.position`);
      if (!tr) return;
      const n = tr.times.length, vals = tr.values, w = [];
      for (let k = 0; k < n; k++) w.push(v.fromArray(vals, k * 3).applyMatrix4(toWorld).clone());
      const a = w[0], b = w[n - 1]; let mx = 0, mz = 0;
      w.forEach((p, k) => { const f = n > 1 ? k / (n - 1) : 0; p.x -= a.x + (b.x - a.x) * f; p.z -= a.z + (b.z - a.z) * f; mx += p.x; mz += p.z; });
      mx /= n; mz /= n;
      w.forEach((p, k) => { p.x += rest.x - mx; p.z += rest.z - mz; p.applyMatrix4(toLocal).toArray(vals, k * 3); });
    });
  }
  root.position.set(d.x, 0, 0);
  root.rotation.y = d.turn;
  scene.add(root);
  d.root = root;
  d.head = bone(/Head$/); d.neck = bone(/Neck$/); d.spine = bone(/Spine2$/) || bone(/Spine1$/);
  d.mixer = new THREE.AnimationMixer(root);
  d.actions = {};
  clips.forEach((clip) => {
    const a = d.mixer.clipAction(clip);
    a.setLoop(THREE.LoopRepeat, Infinity);
    a.timeScale = 0; // il tempo lo decide l'orologio del brano, non il mixer
    d.actions[clip.name] = a;
  });
  d.cur = null; d.clipStart = 0; d.idleT = 0;
}

function setClip(d, id, startBeat, fade) {
  const a = d.actions[id];
  if (!a) return;
  if (d.cur === a) { d.clipStart = startBeat; return; }
  a.reset(); a.timeScale = 0; a.setEffectiveWeight(1); a.play();
  if (d.cur) a.crossFadeFrom(d.cur, fade, false);
  d.cur = a; d.clip = META[id]; d.clipStart = startBeat;
}

// tempo della clip a un dato battito del brano: fra il colpo k e il colpo k+1, in proporzione
function clipTimeAt(m, localBeat) {
  const B = m.beats, N = B.length, L = m.duration;
  const u = localBeat / m.span;
  const k = ((Math.floor(u) % N) + N) % N, f = u - Math.floor(u);
  const t0 = B[k], t1 = k + 1 < N ? B[k + 1] : B[0] + L;
  return (t0 + (t1 - t0) * f) % L;
}

// quanti battiti del brano per ogni colpo della clip (1 o 2): il più vicino alla sua velocità naturale
function spanFor(m, beatDur) {
  const B = m.beats, gap = m.duration / B.length;
  return Math.abs(Math.log(gap / beatDur)) <= Math.abs(Math.log(gap / (2 * beatDur))) ? 1 : 2;
}

/* ================= musica: lettore Web Audio con l'orologio del brano ================= */
let actx = null, master = null, analyser = null;
const buffers = {};
const player = { track: null, src: null, gain: null, startAt: 0, muted: false, playing: false, fake: null };

function audio() {
  if (actx) return actx;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  master = actx.createGain(); master.gain.value = player.muted ? 0 : 0.9;
  analyser = actx.createAnalyser(); analyser.fftSize = 256;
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

// battito corrente (con frazione) del brano in riproduzione; null se non suona niente
function songBeat() {
  if (player.fake) return player.fake();
  if (!player.playing || !actx) return null;
  const lat = actx.outputLatency || actx.baseLatency || 0;
  const pos = actx.currentTime - lat - player.startAt;
  const tr = player.track;
  return (pos - tr.first) * tr.bpm / 60;
}

/* ================= regia: quale ballo, quando ================= */
const SECTION = 16; // si cambia passo ogni quattro battute, sempre sul battere
let lastSection = -1;
function choreo(beat) {
  const tr = player.track;
  const sec = Math.floor(beat / SECTION);
  if (sec === lastSection) return;
  const first = lastSection === -1;
  lastSection = sec;
  const L = tr.clips, n = L.length;
  DANCERS.forEach((d, i) => {
    const id = L[(sec + i * 2) % n];
    const m = META[id];
    m.span = spanFor(m, 60 / tr.bpm);
    setClip(d, id, Math.max(0, sec * SECTION), first ? 0.25 : 0.45);
  });
}

/* ================= interfaccia ================= */
const beatEls = $$('.js-beat li');
let focus = -1; // -1 = tutti e due; 0/1 = primo piano su uno
function onTrack() {
  const tr = player.track;
  $('.js-name').textContent = tr ? tr.name : 'Silence';
  $('.js-meta').textContent = tr ? `${tr.genre} · ${Math.round(tr.bpm)} BPM` : 'Pick a track';
  $$('.track').forEach((b) => b.setAttribute('aria-pressed', String(!!tr && b.dataset.id === tr.id)));
  lastSection = -1;
  if (!tr) {
    beatEls.forEach((el) => el.classList.remove('is-on'));
    DANCERS.forEach((d) => { if (d.mixer) { setClip(d, 'idle', 0, 0.8); } });
  }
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
const orbit = { yaw: 0, pitch: 0.07, dist: 5.6, vYaw: 0, drag: false, lx: 0, ly: 0, idle: 0 };
canvas.addEventListener('pointerdown', (e) => {
  orbit.drag = true; orbit.lx = e.clientX; orbit.ly = e.clientY; orbit.idle = 0;
  canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-drag');
});
canvas.addEventListener('pointermove', (e) => {
  if (!orbit.drag) return;
  const dx = e.clientX - orbit.lx, dy = e.clientY - orbit.ly;
  orbit.lx = e.clientX; orbit.ly = e.clientY;
  orbit.vYaw = -dx * 0.006; orbit.yaw = THREE.MathUtils.clamp(orbit.yaw + orbit.vYaw, -1.1, 1.1);
  orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.003, -0.04, 0.4);
});
const endDrag = () => { orbit.drag = false; canvas.classList.remove('is-drag'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

let baseDist = 5.6, baseTargetY = 1;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  // la camera arretra quanto serve perché i due (braccia comprese) stiano interi in larghezza
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  baseDist = Math.max(5.6, (camera.aspect < 0.8 ? 1.55 : 1.8) / (half * camera.aspect) + 1);
  baseTargetY = camera.aspect < 0.8 ? 0.6 : 1.0;
  scene.fog.near = baseDist + 1.5; scene.fog.far = baseDist + 11;
  const pr = renderer.getPixelRatio();
  grade.uniforms.uRes.value.set(w * pr, h * pr);
  bloom.resolution.set(w / 2, h / 2);
}
addEventListener('resize', resize);
resize();

/* ================= ciclo ================= */
const clock = new THREE.Clock();
let started = false;
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
const kick = { v: 0, snare: 0, flash: 0, lastBeat: -1 };
let feedTick = 0;
const env = (ph, k) => Math.exp(-ph * k); // attacco secco e coda: la forma di un colpo

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const beat = started ? songBeat() : null;
  const tr = player.track;

  // --- balli ---
  if (beat !== null && tr && beat >= 0) {
    choreo(beat);
    const ib = Math.floor(beat), ph = beat - ib;
    if (ib !== kick.lastBeat) {
      kick.lastBeat = ib;
      const inBar = ((ib % 4) + 4) % 4;
      kick.v = inBar === 0 ? 1 : 0.65;
      if (inBar === 1 || inBar === 3) kick.snare = 1;
      if (inBar === 0 && ((ib / 4) % 4 === 0)) kick.flash = 1;
      beatEls.forEach((el, k) => el.classList.toggle('is-on', k <= inBar));
      // televisori: sul battere di ogni battuta alcuni vanno in negativo o in neve
      const r = rng(ib * 7 + 3);
      tvs.forEach((tv) => { tv.scr.material.uniforms.uMode.value = inBar === 0 && r() < 0.25 ? (r() < 0.5 ? 2 : 1) : tv.base; });
    }
    DANCERS.forEach((d) => {
      if (!d.cur || !d.clip || !d.clip.beats || !d.clip.beats.length) return;
      d.cur.time = clipTimeAt(d.clip, beat - d.clipStart);
      // anche la clip che sfuma resta a tempo
      Object.values(d.actions).forEach((a) => {
        if (a !== d.cur && a.isRunning() && a.getEffectiveWeight() > 0.001) {
          const m = META[a.getClip().name]; if (m && m.beats && m.beats.length) a.time = clipTimeAt(m, beat - (a._start || 0));
        }
      });
      d.cur._start = d.clipStart;
    });
  } else {
    // a riposo: la clip "idle" scorre col suo tempo
    DANCERS.forEach((d) => { if (d.cur) { d.idleT += dt; d.cur.time = d.idleT % d.cur.getClip().duration; } });
  }
  DANCERS.forEach((d) => d.mixer && d.mixer.update(dt));

  // cenno sul battito: testa e busto scendono sul colpo e risalgono (sopra la clip)
  if (beat !== null && tr && beat >= 0) {
    const ph = beat - Math.floor(beat);
    const nod = env(ph, 7) - 0.15;
    DANCERS.forEach((d, i) => {
      const amp = i ? 1 : 0.85;
      if (d.neck) d.neck.quaternion.multiply(tmpQ.setFromAxisAngle(X, 0.13 * nod * amp));
      if (d.head) d.head.quaternion.multiply(tmpQ.setFromAxisAngle(X, 0.09 * nod * amp));
      if (d.spine) d.spine.quaternion.multiply(tmpQ.setFromAxisAngle(X, 0.05 * nod * amp));
    });
  }

  // --- luci a tempo ---
  kick.v *= Math.exp(-dt * 8); kick.snare *= Math.exp(-dt * 11); kick.flash *= Math.exp(-dt * 5);
  const on = tr ? 1 : 0;
  const lightUp = started ? 1 : 0;
  key.intensity += (KEY_ON * lightUp * (0.75 + 0.25 * on) - key.intensity) * Math.min(1, dt * 4);
  beams.forEach((b, i) => {
    const want = lightUp * (BEAM_BASE * (0.5 + on * 0.5) + BEAM_KICK * kick.v * on);
    b.s.intensity += (want - b.s.intensity) * Math.min(1, dt * 16);
    b.cone.material.uniforms.uI.value = b.s.intensity / (BEAM_BASE + BEAM_KICK) * 1.6;
    b.cone.material.uniforms.uTime.value = t;
  });
  tubes.forEach((tb, i) => {
    // accensione: sfarfallio da neon vecchio; poi un lampo sul rullante, uno sì e uno no
    const boot = started ? Math.min(1, (t - startTime) / 2.2) : 0;
    let v = boot < 1 ? (Math.sin(t * 60 + tb.seed * 9) > 0.2 - boot ? 1 : 0.05) : 0.55;
    if (boot >= 1 && on) v = 0.25 + kick.snare * (i % 2 === kick.lastBeat % 2 ? 1.6 : 0.5);
    if (!started) v = 0;
    tb.m.color.setScalar(v * 2.2);
    tb.l.intensity = v * 3;
  });
  crtUniforms.uTime.value = t; crtUniforms.uKick.value = kick.v * on;
  crtUniforms.uOn.value += ((started ? 1 : 0) - crtUniforms.uOn.value) * Math.min(1, dt * 3);
  tvGlow.intensity = crtUniforms.uOn.value * (3 + kick.v * 4 * on);
  grade.uniforms.uTime.value = t; grade.uniforms.uKick.value = kick.v * on; grade.uniforms.uFlash.value = reduced ? 0 : kick.flash * 0.35 * on;

  // --- camera ---
  if (!orbit.drag) {
    orbit.vYaw *= 0.94; orbit.yaw = THREE.MathUtils.clamp(orbit.yaw + orbit.vYaw, -1.1, 1.1); orbit.idle += dt;
    if (!reduced && orbit.idle > 2) orbit.yaw += Math.sin(t * 0.16) * 0.0007;
  }
  const fx = focus >= 0 ? DANCERS[focus].x : 0;
  const wantDist = focus >= 0 ? baseDist * 0.55 : baseDist;
  const wantTY = focus >= 0 ? 1.3 : baseTargetY;
  orbit.dist += (wantDist - orbit.dist) * Math.min(1, dt * 2.5);
  target.x += (fx - target.x) * Math.min(1, dt * 2.5);
  target.y += (wantTY - target.y) * Math.min(1, dt * 2.5);
  const shake = reduced ? 0 : kick.v * on * 0.012;
  const r = orbit.dist;
  camera.position.set(target.x + Math.sin(orbit.yaw) * r * Math.cos(orbit.pitch), target.y + 0.3 + Math.sin(orbit.pitch) * r + shake, Math.cos(orbit.yaw) * r * Math.cos(orbit.pitch));
  camera.lookAt(target);

  // --- regia dei televisori: primo piano alternato, una battuta a testa ---
  if (started && (++feedTick % (isMobile ? 2 : 1) === 0)) {
    const bar = beat !== null && beat >= 0 ? Math.floor(beat / 4) : Math.floor(t / 2);
    const who = DANCERS[bar % 2];
    if (who.head) {
      who.head.getWorldPosition(tmpV);
      feedCam.position.set(tmpV.x + (bar % 2 ? -0.3 : 0.3), tmpV.y + 0.05, tmpV.z + 1.25);
      feedCam.lookAt(tmpV.x, tmpV.y - 0.12, tmpV.z);
      tvs.forEach((tv) => (tv.scr.visible = false));
      renderer.setRenderTarget(feedRT); renderer.render(scene, feedCam); renderer.setRenderTarget(null);
      tvs.forEach((tv) => (tv.scr.visible = true));
    }
  }

  composer.render(dt);
  requestAnimationFrame(frame);
}
let startTime = 0;

/* ================= avvio ================= */
async function boot() {
  const [man, tj] = await Promise.all([(await fetch('clips/clips.json')).json(), (await fetch('audio/tracks.json')).json()]);
  CLIPS = man.clips; TRACKS = tj.tracks;
  CLIPS.forEach((c) => (META[c.id] = c));
  progressOf = DANCERS.length * (1 + CLIPS.length) + 1;
  const sets = await Promise.all(DANCERS.map((d) => Promise.all([
    loadModel(d.file, d.name),
    Promise.all(CLIPS.map((c) => loadClip(c, d.clips))),
  ])));
  DANCERS.forEach((d, i) => {
    setupDancer(d, sets[i][0], sets[i][1]);
    sets[i][1].forEach((clip) => (META[clip.name].duration = clip.duration));
    setClip(d, 'idle', 0, 0);
    d.idleT = i * 1.3;
  });
  buildDock();
  // il primo brano si scarica prima di aprire la porta, gli altri dopo, in sottofondo
  const first = TRACKS.find((t) => t.id === q.get('track')) || TRACKS[0];
  if (!q.has('auto')) await buffer(first).catch(() => {});
  setPct('a' + first.id, 1);

  $('.js-load').hidden = true;
  const go = $('.js-go'); go.hidden = false;
  const enter = () => {
    $('.js-gate').classList.add('is-off');
    started = true; startTime = clock.elapsedTime;
  };
  go.addEventListener('click', () => { enter(); playTrack(first); TRACKS.forEach((t) => buffer(t).catch(() => {})); });

  // verifiche automatiche: ?auto entra senza gesto e senza audio; ?track e ?beat fissano brano e battito
  if (q.has('auto')) {
    enter(); startTime = -10;
    const tr = first;
    if (q.has('beat')) {
      const b = +q.get('beat');
      Object.assign(player, { track: tr, playing: true, fake: () => b });
      onTrack();
    } else if (q.has('run')) {
      const t0 = performance.now();
      Object.assign(player, { track: tr, playing: true, fake: () => ((performance.now() - t0) / 1000) * tr.bpm / 60 });
      onTrack();
    }
  }
  window.__dance = { ready: true, DANCERS, CLIPS, TRACKS, player, songBeat };
}

requestAnimationFrame(frame);
boot().catch((e) => {
  console.error(e);
  $('.js-load').textContent = 'The room could not load. Reload the page to try again.';
});
