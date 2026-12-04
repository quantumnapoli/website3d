// Cavo Paradiso — "Sulla roccia sopra l'Egeo"
// Lo scroll è una notte intera: dal pelo dell'acqua al club (video MAGI-2), il pesce argentato si scompone in laser
// e stelle e si ricompone all'alba (Three.js), poi la notte vera (secondo piano sequenza), il luogo, il resto della roccia.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, splitText, mediaReady, noWebGLFallback, boot,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const GL = webglAvailable();
const touch = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// progressi di scena letti dal loop 3D (aggiornati dagli ScrollTrigger)
const S = { hero: 0, notte: 0, quote: 0, inHero: true, inNotte: false, inQuote: false };

/* ================================================================= VIDEO IN SCRUB
   Un solo video riceve seek alla volta (quello della sezione attiva), al massimo un seek per frame,
   mai mentre il decoder sta ancora cercando. I file sono all-intra (scripts/encode-scrub.sh). */
const scrubs = [];
function scrubber(video) {
  const src = (isMobile && video.dataset.srcMobile) || video.dataset.src;
  if (src) video.src = src;
  const s = { video, p: 0, shown: 0, active: false };
  scrubs.push(s);
  return s;
}
function scrubTick() {
  for (const s of scrubs) {
    if (!s.active || reducedMotion) continue;
    const v = s.video;
    if (v.readyState < 2 || v.seeking || !v.duration) continue;
    s.shown += (s.p - s.shown) * 0.3;
    const t = clamp01(s.shown) * (v.duration - 0.06);
    if (Math.abs(v.currentTime - t) > 1 / 60) v.currentTime = t;
  }
}
// iOS: un primo play/pause dentro un gesto sblocca i seek dei video muti
function unlockVideos() {
  const go = () => {
    scrubs.forEach(({ video }) => { const p = video.play(); if (p && p.then) p.then(() => video.pause()).catch(() => {}); });
    window.removeEventListener('touchstart', go);
  };
  window.addEventListener('touchstart', go, { passive: true, once: true });
}

/* ================================================================= 3D: AMBIENTE */
function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP;
      void main(){
        float y = vP.y;
        vec3 top = vec3(0.05, 0.12, 0.26), hor = vec3(1.0, 0.74, 0.42) * 1.5, bot = vec3(0.01, 0.02, 0.05);
        vec3 c = y > 0.0 ? mix(hor, top, smoothstep(0.0, 0.55, y)) : mix(hor * 0.35, bot, smoothstep(0.0, 0.3, -y));
        c += vec3(2.6, 2.2, 1.7) * smoothstep(0.93, 0.975, dot(vP, normalize(vec3(0.6, 0.55, 0.6))));
        c += vec3(0.7, 1.5, 2.6) * smoothstep(0.9, 0.96, dot(vP, normalize(vec3(-0.75, 0.25, -0.4))));
        c += vec3(1.6) * smoothstep(0.96, 0.99, dot(vP, normalize(vec3(-0.2, 0.9, 0.5))));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat));
  const tex = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return tex;
}

// squame: archi sovrapposti su canvas, usati come rugosità e rilievo del corpo
function scaleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  const R = 32;
  for (let row = -1; row < 10; row++) {
    for (let col = -1; col < 10; col++) {
      const x = col * R + (row % 2 ? R / 2 : 0), y = row * R * 0.62;
      const gr = g.createRadialGradient(x, y, R * 0.1, x, y, R * 0.62);
      gr.addColorStop(0, '#c8c8c8'); gr.addColorStop(0.82, '#7a7a7a'); gr.addColorStop(1, '#2e2e2e');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, R * 0.62, 0, Math.PI); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(22, 9); t.anisotropy = 4;
  return t;
}

/* ================================================================= 3D: IL PESCE (procedurale)
   Corpo affusolato da una sfera deformata, occhio, pinne-velo come superfici ondeggianti con shader iridescente. */
const BODY = { x0: -1.0, x1: 1.25 };
function profile(t) { // t: 0 coda → 1 muso
  const k = 0.07 + 0.89 * clamp01(t);
  return Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(k, 0.82))), 0.78);
}
const tOfX = (x) => (x - BODY.x0) / (BODY.x1 - BODY.x0);
const hOfX = (x) => 0.68 * profile(tOfX(x)) * (1 - 0.12 * tOfX(x));
const wOfX = (x) => 0.34 * profile(tOfX(x));

const FIN_VS = `
  uniform float uTime, uAmp, uPhase, uSpeed;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vUv = uv;
    vec3 p = position;
    float w = sin(uTime * uSpeed + uPhase - uv.x * 3.6 + uv.y * 1.9) * uAmp * pow(uv.x, 1.25);
    w += sin(uTime * uSpeed * 1.7 + uPhase * 2.0 - uv.x * 7.0) * uAmp * 0.25 * uv.x;
    p.z += w; p.y += w * 0.18;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vV = normalize(-mv.xyz);
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }`;
const FIN_FS = `
  uniform float uTime, uOpacity; uniform vec3 uTint;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  vec3 pal(float t){ return 0.55 + 0.45 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67))); }
  void main(){
    float fres = 1.0 - abs(dot(normalize(vN), normalize(vV)));
    float rays = 0.5 + 0.5 * pow(abs(sin(vUv.y * 64.0 + vUv.x * 3.0)), 3.0);
    vec3 silver = vec3(0.86, 0.89, 0.94), gold = vec3(0.98, 0.8, 0.45);
    vec3 c = mix(silver, gold, smoothstep(0.15, 1.0, vUv.x) * 0.55);
    vec3 irid = pal(fres * 0.9 + vUv.x * 0.4 + vUv.y * 0.15 + uTime * 0.025);
    c = mix(c, irid, 0.28 + 0.32 * fres) * uTint;
    c += pow(fres, 3.0) * 0.5;
    float edge = smoothstep(1.0, 0.8, vUv.x) * smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.93, vUv.y);
    float a = (0.2 + 0.55 * rays * (1.0 - vUv.x * 0.45)) * edge;
    a *= 0.8 + 0.2 * sin(vUv.x * 18.0 - uTime * 1.4);
    gl_FragColor = vec4(c, a * uOpacity);
  }`;

function finGeo(shape, segU = 28, segV = 22) {
  const g = new THREE.PlaneGeometry(1, 1, segU, segV);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = shape(uv.getX(i), uv.getY(i));
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function buildFish(env, shared) {
  const fish = new THREE.Group();
  const inner = new THREE.Group();
  fish.add(inner);
  const samples = []; // punti sulla superficie per il morphing in particelle

  // corpo
  const g = new THREE.SphereGeometry(1, 96, 64);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color('#8e9fb6'), cBelly = new THREE.Color('#f3ead6'), cHead = new THREE.Color('#e7c98a'), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const t = (py + 1) / 2;
    const r = Math.max(1e-5, Math.sqrt(Math.max(0, 1 - py * py)));
    const x = BODY.x0 + t * (BODY.x1 - BODY.x0);
    const h = hOfX(x), w = wOfX(x);
    const ny = px / r, nz = pz / r;
    pos.setXYZ(i, x, ny * h - 0.05 * profile(t), nz * w);
    tmp.copy(cBelly).lerp(cTop, smooth(-0.4, 0.7, ny)).lerp(cHead, smooth(0.78, 0.98, t) * 0.55);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const st = scaleTexture();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, metalness: 0.92, roughness: 0.3, roughnessMap: st, bumpMap: st, bumpScale: 0.7,
    iridescence: 0.65, iridescenceIOR: 1.45, iridescenceThicknessRange: [180, 640],
    clearcoat: 0.7, clearcoatRoughness: 0.18, envMap: env, envMapIntensity: 1.25, transparent: true,
  });
  bodyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = shared.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       transformed.z += sin(uTime * 3.2 + 1.2 - transformed.x * 2.2) * 0.07 * smoothstep(1.2, -1.0, transformed.x);`);
  };
  const body = new THREE.Mesh(g, bodyMat);
  body.renderOrder = 2;
  inner.add(body);
  for (let i = 0; i < pos.count; i += 3) samples.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);

  // occhi
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.15, envMap: env, transparent: true });
  const pupMat = new THREE.MeshPhysicalMaterial({ color: 0x050608, metalness: 0.2, roughness: 0.05, clearcoat: 1, envMap: env, transparent: true });
  const ex = 0.86, et = tOfX(ex);
  [-1, 1].forEach((sd) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24), eyeMat);
    eye.position.set(ex, 0.1, sd * wOfX(ex) * 0.8 * (0.9 + 0.1 * et));
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.072, 32, 24), pupMat);
    pup.position.set(0.012, 0, sd * 0.05);
    eye.add(pup); eye.renderOrder = 3; pup.renderOrder = 3;
    inner.add(eye);
  });

  // pinne
  const fins = [];
  const finMat = (amp, phase, speed = 2.4) => new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uOpacity: shared.uFinOpacity, uTint: shared.uTint, uAmp: { value: amp }, uPhase: { value: phase }, uSpeed: { value: speed } },
    vertexShader: FIN_VS, fragmentShader: FIN_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const addFin = (geo, mat, parent = inner, offset = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 4; parent.add(m); fins.push(m);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 2) samples.push([p.getX(i) + offset[0], p.getY(i) + offset[1], p.getZ(i) + offset[2]]);
    return m;
  };

  // coda a velo (doppia, come il pesce del logo): pivot all'attacco del corpo
  const tail = new THREE.Group(); tail.position.x = BODY.x0 + 0.06; inner.add(tail);
  [-1, 1].forEach((sd, i) => {
    addFin(finGeo((u, v) => {
      const a = lerp(-1.1, 1.1, v);
      const len = 1.75 * (0.58 + 0.55 * Math.pow(Math.abs(2 * v - 1), 1.5)) * (1 + 0.06 * Math.sin(v * 31));
      const by = lerp(-0.14, 0.14, v);
      return [-Math.cos(a) * len * u, by + Math.sin(a) * len * u * 0.92, sd * (0.03 + u * 0.16) + Math.sin(v * Math.PI * 5) * 0.05 * u];
    }, 32, 26), finMat(0.2, i * 0.8, 2.6), tail, [tail.position.x, 0, 0]);
  });
  // dorsale
  addFin(finGeo((u, v) => {
    const xb = lerp(0.42, -0.62, v), yb = hOfX(xb) - 0.05;
    const hgt = 0.82 * Math.sin(Math.PI * Math.pow(v, 0.72)) * (0.55 + 0.45 * v);
    return [xb - u * 0.5 * (0.4 + v), yb + u * hgt, Math.sin(v * Math.PI * 7) * 0.02 * u];
  }), finMat(0.09, 1.3, 2.1));
  // anale (sotto, verso la coda)
  addFin(finGeo((u, v) => {
    const xb = lerp(-0.25, -0.78, v), yb = -hOfX(xb) - 0.02;
    return [xb - u * 0.55, yb - u * 0.62 * Math.sin(Math.PI * Math.pow(v, 0.8)), 0];
  }), finMat(0.14, 2.1, 2.3));
  // ventrali e pettorali, a coppie
  [-1, 1].forEach((sd) => {
    addFin(finGeo((u, v) => {
      const xb = lerp(0.36, 0.12, v);
      return [xb - u * 0.6, -hOfX(xb) * 0.86 - u * 0.5 * Math.sin(Math.PI * v), sd * (wOfX(xb) * 0.45 + u * 0.18)];
    }, 20, 14), finMat(0.12, sd * 1.5 + 3.0, 2.8));
    addFin(finGeo((u, v) => {
      const a = lerp(-0.5, 0.6, v);
      return [0.62 - u * 0.42 * Math.cos(a), -0.16 - u * 0.3 * Math.sin(a + 0.4), sd * (wOfX(0.62) * 0.92 + u * 0.36)];
    }, 18, 14), finMat(0.1, sd * 2.0, 3.4));
  });

  return { fish, inner, tail, body, bodyMat, eyeMat, pupMat, fins, samples };
}

/* ================================================================= 3D: PARTICELLE (pesce → laser e stelle → pesce) */
const PART_VS = `
  attribute vec3 aFish; attribute vec3 aNight; attribute float aKind; attribute float aSeed;
  uniform mat4 uFishM; uniform float uMix, uTime, uPix, uSweep, uSize, uFishPts;
  uniform vec3 uBeamO;
  varying float vA; varying float vKind; varying float vSeed; varying float vM;
  vec3 beam(float k, float d, float j){
    float K = 13.0;
    float th = mix(-1.18, 1.18, k / (K - 1.0)) + sin(uTime * 0.7 + k * 1.7) * 0.24 * uSweep;
    vec3 dir = normalize(vec3(sin(th), cos(th), -0.28));
    vec3 side = normalize(cross(dir, vec3(0.0, 0.0, 1.0)));
    return uBeamO + dir * d * 17.0 + side * j * 0.04;
  }
  void main(){
    float m = clamp(uMix * 1.7 - aSeed * 0.7, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 pf = (uFishM * vec4(aFish, 1.0)).xyz;
    vec3 pn = aKind < 0.5 ? beam(aNight.x, aNight.y, aNight.z) : aNight;
    if (aKind > 0.5) pn.y += sin(uTime * 0.2 + aSeed * 30.0) * 0.15;
    vec3 p = mix(pf, pn, m);
    float tr = m * (1.0 - m) * 4.0;
    p += vec3(sin(aSeed * 91.0 + uTime * 0.9), cos(aSeed * 53.0 + uTime * 0.7), sin(aSeed * 17.0 + uTime * 0.5)) * tr * 1.7;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.6 + 0.4 * sin(uTime * (1.0 + aSeed * 3.0) + aSeed * 50.0);
    float sz = mix(1.0, aKind > 0.5 ? (0.5 + aSeed * 1.7) * tw : 1.25, m);
    gl_PointSize = min(uSize * sz * uPix * (34.0 / max(0.6, -mv.z)), 22.0 * uPix);
    vA = mix(uFishPts, 1.0, m) * (aKind > 0.5 ? mix(1.0, tw, m) : 1.0);
    vKind = aKind; vSeed = aSeed; vM = m;
  }`;
const PART_FS = `
  uniform vec3 uFishC, uBeamC, uStarC, uGoldC; uniform float uAlpha;
  varying float vA; varying float vKind; varying float vSeed; varying float vM;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 night = vKind > 0.5 ? uStarC : mix(uBeamC, uGoldC, step(0.78, fract(vSeed * 13.0)));
    vec3 c = mix(uFishC, night, vM);
    gl_FragColor = vec4(c, a * vA * uAlpha);
  }`;

function buildParticles(samples, shared) {
  const N = isMobile ? 3200 : 9600;
  const K = 13;
  const aFish = new Float32Array(N * 3), aNight = new Float32Array(N * 3), aKind = new Float32Array(N), aSeed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const s = samples[(Math.random() * samples.length) | 0];
    aFish.set([s[0] + (Math.random() - 0.5) * 0.02, s[1] + (Math.random() - 0.5) * 0.02, s[2] + (Math.random() - 0.5) * 0.02], i * 3);
    aSeed[i] = Math.random();
    if (Math.random() < 0.62) {
      aKind[i] = 0;
      aNight.set([(Math.random() * K) | 0, Math.pow(Math.random(), 0.8), (Math.random() - 0.5)], i * 3);
    } else {
      aKind[i] = 1;
      aNight.set([(Math.random() - 0.5) * 60, 1 + Math.random() * 17, -12 - Math.random() * 26], i * 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('aFish', new THREE.BufferAttribute(aFish, 3));
  g.setAttribute('aNight', new THREE.BufferAttribute(aNight, 3));
  g.setAttribute('aKind', new THREE.BufferAttribute(aKind, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
  const U = shared.P;
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: U, vertexShader: PART_VS, fragmentShader: PART_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  pts.frustumCulled = false;
  pts.renderOrder = 6;

  // fasci laser continui sotto le particelle (stessa formula dei fasci)
  const lk = new Float32Array(K * 2 * 3);
  for (let k = 0; k < K; k++) { lk.set([k, 0, 0], k * 6); lk.set([k, 1, 0], k * 6 + 3); }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lk, 3));
  const lasers = new THREE.LineSegments(lg, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uSweep; uniform vec3 uBeamO; varying float vD;
      void main(){ float k = position.x, d = position.y;
        float th = mix(-1.18, 1.18, k / 12.0) + sin(uTime * 0.7 + k * 1.7) * 0.24 * uSweep;
        vec3 dir = normalize(vec3(sin(th), cos(th), -0.28));
        vD = d; gl_Position = projectionMatrix * modelViewMatrix * vec4(uBeamO + dir * d * 17.0, 1.0); }`,
    fragmentShader: `uniform vec3 uBeamC; uniform float uLaser; varying float vD;
      void main(){ gl_FragColor = vec4(uBeamC, (1.0 - vD) * 0.55 * uLaser); }`,
  }));
  lasers.frustumCulled = false;
  lasers.renderOrder = 5;
  return { pts, lasers };
}

// mare di particelle: griglia che respira sotto la scena, con la scia di luce al centro
function buildSea(shared) {
  const GX = isMobile ? 80 : 160, GZ = isMobile ? 40 : 76;
  const p = new Float32Array(GX * GZ * 3);
  let i = 0;
  for (let z = 0; z < GZ; z++) for (let x = 0; x < GX; x++) {
    p[i++] = lerp(-30, 30, x / (GX - 1)) + (Math.random() - 0.5) * 0.2;
    p[i++] = 0;
    p[i++] = lerp(-42, 6, Math.pow(z / (GZ - 1), 0.85));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const sea = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: shared.Sea, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uPix; varying float vA; varying float vG;
      void main(){ vec3 q = position; q.y = -3.1 + sin(q.x * 0.33 + uTime * 0.8) * 0.2 + sin(q.z * 0.5 + uTime * 0.6 + q.x * 0.1) * 0.16;
        vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
        vG = exp(-q.x * q.x * 0.045) * (0.55 + 0.45 * sin(q.z * 2.3 + uTime * 2.2 + q.x));
        vA = smoothstep(-42.0, -18.0, q.z) * smoothstep(6.0, 1.0, q.z);
        gl_PointSize = min(uPix * (1.2 + vG * 2.2) * (26.0 / max(1.0, -mv.z)), 6.0 * uPix); }`,
    fragmentShader: `uniform vec3 uSeaC, uGlintC; uniform float uSeaA; varying float vA; varying float vG;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(mix(uSeaC, uGlintC, vG), a * vA * uSeaA * (0.35 + vG)); }`,
  }));
  sea.frustumCulled = false;
  sea.renderOrder = 1;
  return sea;
}

/* ================================================================= SCENA */
function initScene() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 9], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  const env = makeEnv(renderer);
  const pix = renderer.getPixelRatio();

  const shared = {
    uTime: { value: 0 },
    uFinOpacity: { value: 1 },
    uTint: { value: new THREE.Color(1, 1, 1) },
  };
  shared.P = {
    uFishM: { value: new THREE.Matrix4() }, uMix: { value: 0 }, uTime: shared.uTime, uPix: { value: pix },
    uSweep: { value: 0 }, uSize: { value: isMobile ? 1.5 : 1.25 }, uFishPts: { value: 0 }, uBeamO: { value: new THREE.Vector3(0, -2.4, -6) },
    uFishC: { value: new THREE.Color('#f1dca0') }, uBeamC: { value: new THREE.Color('#4fb6ff') }, uStarC: { value: new THREE.Color('#fff6e4') },
    uGoldC: { value: new THREE.Color('#e9c46e') }, uAlpha: { value: 0 }, uLaser: { value: 0 },
  };
  shared.Sea = { uTime: shared.uTime, uPix: { value: pix }, uSeaC: { value: new THREE.Color('#2a6fa8') }, uGlintC: { value: new THREE.Color('#ffcf7a') }, uSeaA: { value: 0 } };

  const F = buildFish(env, shared);
  scene.add(F.fish);
  const P = buildParticles(F.samples, shared);
  scene.add(P.lasers, P.pts);
  const sea = buildSea(shared);
  scene.add(sea);

  // luci dinamiche: key calda, rim fredda, colpo di luce dal basso (dal "mare")
  const key = new THREE.DirectionalLight('#ffbf6b', 2.6); key.position.set(4, 3, 5);
  const rim = new THREE.DirectionalLight('#5fb0ff', 2.0); rim.position.set(-5, 2, -4);
  const low = new THREE.PointLight('#ffb36b', 6, 14, 1.6); low.position.set(0, -3, 2.5);
  scene.add(key, rim, low, new THREE.AmbientLight('#20314a', 0.6));

  // percorso del pesce nell'hero (spazio camera a z=0): entra dal mare a destra, sale con la camera, chiude al centro
  const heroPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(6.5, -1.5, -1), new THREE.Vector3(3.1, -1.2, 0), new THREE.Vector3(2.5, -0.35, 0.6),
    new THREE.Vector3(2.0, 0.35, 0.2), new THREE.Vector3(-2.6, 0.15, 0), new THREE.Vector3(-2.3, 0.95, 0.3),
    new THREE.Vector3(1.9, 1.05, 0.6), new THREE.Vector3(0, 0.15, 0.4),
  ], false, 'centripetal');

  const C = {
    tramonto: { key: new THREE.Color('#ffb75e'), rim: new THREE.Color('#ff7a45'), fish: new THREE.Color('#f3d595'), sea: new THREE.Color('#7a4a1c'), glint: new THREE.Color('#ffcf7a') },
    notte: { key: new THREE.Color('#7ab8ff'), rim: new THREE.Color('#3d7bff'), fish: new THREE.Color('#bfe2ff'), sea: new THREE.Color('#1d5d99'), glint: new THREE.Color('#9fd4ff') },
    alba: { key: new THREE.Color('#ffc2a6'), rim: new THREE.Color('#f39ab0'), fish: new THREE.Color('#ffd9b0'), sea: new THREE.Color('#9a5e7e'), glint: new THREE.Color('#ffd29a') },
  };
  const mix3 = (out, a, b, c, t1, t2) => out.copy(a).lerp(b, t1).lerp(c, t2);

  const look = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const tap = { x: 0, y: 0, k: 0 };
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    tap.x = (e.clientX / innerWidth) * 2 - 1; tap.y = -(e.clientY / innerHeight) * 2 + 1; tap.k = 1;
  }, { passive: true });

  let sm = { hero: 0, notte: 0, quote: 0 };
  let clockT = 0;

  stage.onFrame((t, dt, pointer) => {
    if (!reducedMotion) clockT += dt;
    shared.uTime.value = clockT;
    sm.hero += (S.hero - sm.hero) * 0.12;
    sm.notte += (S.notte - sm.notte) * 0.12;
    sm.quote += (S.quote - sm.quote) * 0.12;
    tap.k *= 0.97;

    const visible = S.inHero || S.inNotte || S.inQuote;
    canvas.style.visibility = visible ? 'visible' : 'hidden';
    stage.setActive(visible);
    if (!visible) return;

    const aspect = camera.aspect;
    const visW = 2 * 9 * Math.tan(THREE.MathUtils.degToRad(17.5)) * aspect;
    const fit = Math.min(1, Math.max(0.42, visW / 8.2));
    const q = sm.notte;

    // --- stato della notte: 0 tramonto · 1 mezzanotte · 2 alba
    const toNight = smooth(0.2, 0.42, q), toDawn = smooth(0.66, 0.88, q);
    const mixV = S.inNotte ? toNight * (1 - toDawn) : 0;
    shared.P.uMix.value = mixV;
    shared.P.uSweep.value = smooth(0.35, 0.5, q) * (1 - smooth(0.62, 0.75, q));
    shared.P.uLaser.value = S.inNotte ? smooth(0.32, 0.46, q) * (1 - smooth(0.64, 0.76, q)) : 0;
    shared.P.uFishPts.value = S.inNotte ? 1 : 0;
    shared.P.uAlpha.value = S.inNotte ? smooth(0.0, 0.08, q) : 0;
    shared.Sea.uSeaA.value = S.inNotte ? smooth(0.0, 0.1, q) * 0.9 : 0;
    // niente draw call per ciò che è trasparente
    P.pts.visible = shared.P.uAlpha.value > 0.002;
    P.lasers.visible = shared.P.uLaser.value > 0.002;
    sea.visible = shared.Sea.uSeaA.value > 0.002;

    // il pesce sparisce mentre diventa particelle e riappare all'alba
    const meshA = 1 - smooth(0.02, 0.14, mixV);
    F.bodyMat.opacity = meshA; F.eyeMat.opacity = meshA; F.pupMat.opacity = meshA;
    shared.uFinOpacity.value = meshA;
    F.fish.visible = meshA > 0.01;

    // luci e colori
    mix3(key.color, C.tramonto.key, C.notte.key, C.alba.key, toNight, toDawn);
    mix3(rim.color, C.tramonto.rim, C.notte.rim, C.alba.rim, toNight, toDawn);
    mix3(shared.P.uFishC.value, C.tramonto.fish, C.notte.fish, C.alba.fish, toNight, toDawn);
    mix3(shared.Sea.uSeaC.value, C.tramonto.sea, C.notte.sea, C.alba.sea, toNight, toDawn);
    mix3(shared.Sea.uGlintC.value, C.tramonto.glint, C.notte.glint, C.alba.glint, toNight, toDawn);
    key.position.set(Math.cos(clockT * 0.25) * 5, 3 + Math.sin(clockT * 0.3), 5);
    low.intensity = S.inHero ? 2 : 6;

    // --- pesce: posizione per scena
    const f = F.fish;
    let px, py, pz, sc, heading, roll = 0;
    if (S.inHero && !S.inNotte) {
      const p = clamp01(sm.hero);
      const pt = heroPath.getPoint(p);
      const tg = heroPath.getTangent(Math.min(0.999, p + 0.001));
      px = pt.x * Math.max(0.55, Math.min(1, visW / 9)); py = pt.y + (isMobile ? 0.9 * (1 - smooth(0.85, 1, p)) : 0); pz = pt.z;
      sc = lerp(0.5, 0.95, smooth(0.8, 1, p)) * fit;
      heading = Math.atan2(-tg.z, tg.x);
      const end = smooth(0.86, 1, p);
      heading = lerp(heading, -0.55, end);
      roll = Math.atan2(tg.y, Math.abs(tg.x) + 0.3) * 0.5 * (1 - end);
    } else if (S.inNotte) {
      px = 0; py = isMobile ? 0.9 : 0.25; pz = 0;
      sc = lerp(1.0, 1.12, Math.sin(q * Math.PI)) * fit;
      heading = -0.55 + Math.sin(clockT * 0.35) * 0.35 + q * 0.9;
      roll = Math.sin(clockT * 0.5) * 0.06;
    } else {
      const p = clamp01(sm.quote);
      px = lerp(5.2, -5.2, p) * Math.max(0.6, Math.min(1, visW / 9)); py = Math.sin(p * Math.PI * 2) * 0.6 - 0.4; pz = -1.5;
      sc = 0.62 * fit;
      heading = Math.PI + Math.sin(clockT * 0.8) * 0.12;
      roll = Math.cos(p * Math.PI * 2) * 0.15;
    }
    // il pesce si sposta verso il puntatore (mouse) o verso il tocco (touch)
    const ax = touch ? tap.x * tap.k : pointer.sx, ay = touch ? tap.y * tap.k : pointer.sy;
    px += ax * 0.45; py += ay * 0.3;
    const sw = reducedMotion ? 0 : 1;
    f.position.set(px + Math.sin(clockT * 0.9) * 0.08 * sw, py + Math.sin(clockT * 1.3) * 0.1 * sw, pz);
    f.scale.setScalar(sc);
    f.rotation.set(0, heading + ax * 0.35, roll + ay * 0.12);
    F.tail.rotation.y = Math.sin(clockT * 3.2) * 0.3 * sw;
    F.tail.position.z = Math.sin(clockT * 3.2 + 3.4) * 0.07 * sw;
    F.inner.rotation.y = Math.sin(clockT * 1.6) * 0.06 * sw;
    f.updateMatrixWorld(true);
    shared.P.uFishM.value.copy(F.inner.matrixWorld);

    // --- camera: dolly e crane nella notte, parallasse col puntatore
    const crane = S.inNotte ? smooth(0.25, 0.48, q) * (1 - smooth(0.62, 0.86, q)) : 0;
    const dolly = S.inNotte ? Math.sin(q * Math.PI) * 1.6 : 0;
    camera.position.set(pointer.sx * 0.5, -crane * 1.1 + pointer.sy * 0.3, 9 - dolly + crane * 2.5);
    look.set(0, crane * 2.6, 0);
    camera.lookAt(look);
    prev.copy(f.position);
  });

  return { stage, canvas };
}

/* ================================================================= SEZIONI */
function capsAt(els, p) {
  els.forEach((el) => {
    const [a, b] = el.dataset.at.split(',').map(Number);
    const fi = smooth(a, a + 0.05, p), fo = 1 - smooth(b - 0.05, b, p);
    const o = Math.min(fi, fo);
    el.style.opacity = o.toFixed(3);
    el.style.translate = `0 ${((1 - fi) * 40 - (1 - fo) * 40).toFixed(1)}px`;
    el.style.visibility = o > 0.005 ? 'visible' : 'hidden';
  });
}

function setupHero(heroScrub) {
  const caps = $$('.hero__cap');
  const intro = $('.hero__intro');
  const media = $('.hero__media');
  ScrollTrigger.create({
    trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (st) => {
      const p = st.progress;
      S.hero = p;
      heroScrub.p = clamp01(p / 0.9);
      capsAt(caps, p);
      const out = smooth(0.04, 0.15, p);
      intro.style.opacity = (1 - out).toFixed(3);
      intro.style.translate = `0 ${(-out * 80).toFixed(1)}px`;
      // iride: il video si chiude in un cerchio attorno al pesce e lascia la notte
      const iris = smooth(0.9, 1, p);
      media.style.clipPath = iris > 0 ? `circle(${(150 * (1 - iris)).toFixed(2)}% at 50% 48%)` : '';
    },
  });
  ScrollTrigger.create({
    trigger: '#hero', start: 'top bottom', end: 'bottom top',
    onToggle: (st) => { S.inHero = st.isActive; heroScrub.active = st.isActive; },
  });
}

function setupNotte() {
  const chapters = $$('.chapter');
  const lbls = $$('.notte__rail-lbl');
  const sky = $('.notte__sky');
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#notte', start: 'top top', end: () => '+=' + Math.round(innerHeight * 3.4), pin: true, scrub: true,
      onUpdate: (st) => {
        const q = st.progress;
        S.notte = q;
        const blue = smooth(0.22, 0.44, q) * (1 - smooth(0.66, 0.86, q)), dawn = smooth(0.68, 0.9, q);
        sky.style.setProperty('--blue', blue.toFixed(3));
        sky.style.setProperty('--dawn', dawn.toFixed(3));
        const idx = q < 0.4 ? 0 : q < 0.72 ? 1 : 2;
        lbls.forEach((l, i) => l.classList.toggle('is-on', i === idx));
      },
      onToggle: (st) => { S.inNotte = st.isActive; },
    },
  });
  tl.to('.notte__rail-fill', { scaleY: 1, ease: 'none', duration: 10 }, 0);
  const spans = [[0.4, 2.6], [4.0, 6.6], [7.6, 10]];
  chapters.forEach((ch, i) => {
    const [a, b] = spans[i];
    const kids = ch.children;
    tl.fromTo(ch, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, a);
    tl.fromTo(kids, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.12, duration: 0.6, ease: 'power3.out' }, a);
    if (i < 2) {
      tl.to(kids, { yPercent: -50, opacity: 0, stagger: 0.08, duration: 0.5, ease: 'power2.in' }, b - 0.5);
      tl.to(ch, { autoAlpha: 0, duration: 0.01 }, b);
    }
  });
}

function setupAlba(scrub) {
  const caps = $$('.alba__cap');
  const clock = $('.alba__h');
  const media = $('.alba__media');
  const v = scrub.video;
  // il video entra dal basso come una linea d'orizzonte che sale
  gsap.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
    scrollTrigger: { trigger: '#alba', start: 'top bottom', end: 'top top', scrub: true },
  });
  ScrollTrigger.create({
    trigger: '#alba', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (st) => {
      const p = st.progress;
      scrub.p = p;
      capsAt(caps, p);
      // orologio della notte: dalle 23:00 alle 07:00, quando il cielo è già buio
      const k = smooth(0.18, 0.98, p);
      const mins = Math.round((23 * 60 + k * 8 * 60) / 5) * 5;
      const h = Math.floor(mins / 60) % 24, m = mins % 60;
      clock.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      clock.parentElement.style.opacity = smooth(0.12, 0.2, p).toFixed(3);
    },
  });
  ScrollTrigger.create({
    trigger: '#alba', start: 'top bottom', end: 'bottom top',
    onToggle: (st) => { scrub.active = st.isActive; },
  });
  // il video lontano carica solo i metadati; si scarica quando la sezione si avvicina
  ScrollTrigger.create({
    trigger: '#alba', start: 'top 300%', once: true,
    onEnter: () => { v.preload = 'auto'; v.load(); },
  });
}

// seme fisso: la disposizione sparsa della galleria è la stessa a ogni visita
function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

function setupLuogo() {
  const track = $('.luogo__track');
  const shots = $$('.shot', track);
  const rnd = seeded(1993);
  shots.forEach((s) => gsap.set(s, { x: (rnd() - 0.5) * 0.04 * innerWidth, y: (rnd() - 0.5) * 0.16 * innerHeight }));
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  const scrollTween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.luogo', pin: true, scrub: true, start: 'top top', end: () => '+=' + dist(), invalidateOnRefresh: true },
  });
  shots.forEach((s) => {
    gsap.from(s, {
      rotation: (rnd() - 0.5) * 50, yPercent: (rnd() - 0.5) * (isMobile ? 60 : 160), xPercent: isMobile ? 20 + rnd() * 40 : 60 + rnd() * 140, ease: 'power1.out',
      scrollTrigger: { trigger: s, containerAnimation: scrollTween, start: isMobile ? 'left 100%' : 'left 115%', end: isMobile ? 'left 75%' : 'left 60%', scrub: true },
    });
    const img = $('img', s);
    gsap.fromTo(img, { xPercent: -6 }, {
      xPercent: 6, ease: 'none',
      scrollTrigger: { trigger: s, containerAnimation: scrollTween, start: 'left right', end: 'right left', scrub: true },
    });
  });
  gsap.from('.luogo__title span, .luogo__title em', {
    yPercent: 100, opacity: 0, stagger: 0.1, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: '.luogo', start: 'top 70%' },
  });
}

function setupMarquee() {
  gsap.fromTo('.marquee__row', { xPercent: 0 }, {
    xPercent: -50, ease: 'none',
    scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
  });
}

function setupOltre() {
  const title = $('.oltre__title');
  const pieces = splitText(title, 'words');
  gsap.from(pieces, { yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: title, start: 'top 85%' } });
  gsap.from('.oltre__list li', { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.oltre__list', start: 'top 85%' } });
  if (touch) return; // su touch le miniature sono già dentro le righe
  const sec = $('#oltre'), list = $('.oltre__list'), box = $('.oltre__media');
  const xTo = gsap.quickTo(box, 'x', { duration: 0.6, ease: 'power4' });
  const yTo = gsap.quickTo(box, 'y', { duration: 0.6, ease: 'power4' });
  list.addEventListener('mouseenter', () => box.classList.add('on'));
  list.addEventListener('mouseleave', () => { box.classList.remove('on'); setTimeout(() => { if (!box.classList.contains('on')) box.replaceChildren(); }, 400); });
  list.addEventListener('mousemove', (e) => {
    const r = sec.getBoundingClientRect();
    xTo(e.clientX - r.left + 40); yTo(e.clientY - r.top - box.offsetHeight * 0.5);
  });
  $$('a', list).forEach((a) => a.addEventListener('mouseenter', () => {
    const d = document.createElement('div'), img = document.createElement('img');
    img.src = a.dataset.img; img.alt = ''; d.appendChild(img); box.appendChild(d);
    gsap.fromTo(d, { yPercent: 100 }, { yPercent: 0, duration: 0.6, ease: 'expo.out' });
    gsap.fromTo(img, { yPercent: -100, scale: 1.3 }, { yPercent: 0, scale: 1, duration: 0.6, ease: 'expo.out' });
    while (box.children.length > 3) box.firstElementChild.remove();
  }));
}

function setupQuote() {
  const q = $('.quote__en');
  const text = q.textContent.trim();
  q.setAttribute('aria-label', text);
  q.textContent = '';
  const gold = ['rock', 'aegean', 'paradise'];
  const words = text.split(/\s+/).map((w) => {
    const s = document.createElement('span');
    s.className = 'qw'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
    if (gold.some((g) => w.toLowerCase().includes(g))) s.dataset.gold = '1';
    q.appendChild(s); q.appendChild(document.createTextNode(' '));
    return s;
  });
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#citazione', start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: (st) => { S.quote = st.progress; },
    },
  });
  words.forEach((w, i) => tl.to(w, { opacity: 1, color: w.dataset.gold ? '#e2cd8f' : '#f4efe4', duration: 1, ease: 'none' }, i * 0.6));
  tl.from('.quote__it', { opacity: 0, y: 20, duration: 2 }, words.length * 0.6 - 1);
  ScrollTrigger.create({ trigger: '#citazione', start: 'top bottom', end: 'bottom top', onToggle: (st) => { S.inQuote = st.isActive; } });
}

function setupFinale() {
  gsap.fromTo('.finale__flood', { scaleY: 0 }, {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '#programma', start: 'top bottom', end: 'top 20%', scrub: true },
  });
  gsap.from('.finale__line > span', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.finale__title', start: 'top 80%' } });
  gsap.from('.finale__ctas .btn, .finale__info > div', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: '.finale__ctas', start: 'top 90%' } });
  const nav = $('#nav');
  ScrollTrigger.create({ trigger: '#programma', start: 'top 70px', end: 'bottom 70px', onToggle: (st) => nav.classList.toggle('is-light', st.isActive) });
}

/* ================================================================= MICROINTERAZIONI */
function setupCursor() {
  if (touch || isMobile) return;
  document.documentElement.classList.add('has-cursor');
  const c = document.createElement('div');
  c.className = 'cp-cursor';
  c.innerHTML = '<span class="cp-cursor__ring"></span><span class="cp-cursor__dot"></span><span class="cp-cursor__lbl">Apri</span>';
  document.body.appendChild(c);
  const xTo = gsap.quickTo(c, 'x', { duration: 0.28, ease: 'power3' });
  const yTo = gsap.quickTo(c, 'y', { duration: 0.28, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => { if (e.target.closest('a, button')) c.classList.add('is-hover'); });
  document.addEventListener('pointerout', (e) => { if (e.target.closest('a, button')) c.classList.remove('is-hover'); });
}

function setupMagnetic() {
  if (touch) return;
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.25); yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

// parallasse col puntatore: video, didascalie e pesce si muovono a velocità diverse
function setupPointerParallax() {
  if (touch || reducedMotion) return;
  const layers = [['.hero__media', -14, 1.05], ['.alba__media', -12, 1.05], ['.hero__intro', 10, 1], ['.chapter', 14, 1], ['.quote__en', 8, 1]];
  const tos = layers.flatMap(([sel, k, sc]) => $$(sel).map((el) => {
    if (sc !== 1) gsap.set(el, { scale: sc });
    return [gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }), gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }), k];
  }));
  window.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    tos.forEach(([x, y, k]) => { x(nx * k * 2); y(ny * k * 1.4); });
  }, { passive: true });
}

function heroEntrance() {
  if (reducedMotion) return;
  gsap.from('.hero__line > span', { yPercent: 115, duration: 1.5, ease: 'expo.out', stagger: 0.14, delay: 0.25 });
  gsap.from('.hero__kicker > *', { opacity: 0, y: 14, duration: 1, ease: 'power3.out', stagger: 0.06, delay: 0.5 });
  gsap.from('.hero__hint', { opacity: 0, duration: 1, delay: 1.1 });
  gsap.from('.nav > *', { opacity: 0, y: -16, duration: 1, ease: 'power3.out', stagger: 0.08, delay: 0.4 });
}

/* ================================================================= AVVIO */
function init() {
  smoothScroll();
  const heroVideo = $('.hero video'), albaVideo = $('.alba video');
  const heroScrub = scrubber(heroVideo);
  heroScrub.active = true; // la pagina parte dentro l'hero: onToggle non scatta al primo refresh
  const albaScrub = scrubber(albaVideo);
  unlockVideos();
  gsap.ticker.add(scrubTick);

  if (GL) {
    try { initScene(); } catch (e) { noWebGLFallback(); }
  } else noWebGLFallback();

  // ordine della pagina: i pin (notte, luogo) vengono creati nella loro posizione
  setupHero(heroScrub);
  setupNotte();
  setupAlba(albaScrub);
  setupLuogo();
  setupMarquee();
  setupOltre();
  setupQuote();
  setupFinale();
  setupCursor();
  setupMagnetic();
  setupPointerParallax();

  // loader con avanzamento reale (font + video hero)
  const pct = $('.loader__pct');
  const crit = [mediaReady(heroVideo)];
  let done = 0;
  const total = crit.length + 1;
  [document.fonts ? document.fonts.ready : Promise.resolve(), ...crit].forEach((p) => Promise.resolve(p).finally(() => {
    done++; if (pct) pct.textContent = String(Math.round((done / total) * 100)).padStart(2, '0');
  }));
  boot(crit, { onReady: () => { heroEntrance(); ScrollTrigger.refresh(); } });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
