// Barberia — hero 3D demo "Il Taglio".
// Una testa da manichino emerge dal buio, i capelli crescono, le forbici girano intorno alla testa
// e tagliano una sfumatura allo scroll. Le ciocche tagliate cadono legate allo scroll: se ti fermi,
// restano sospese a mezz'aria (bullet time); se torni su, risalgono e si riattaccano.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, boot,
  webglAvailable, noWebGLFallback, customCursor, particles, isMobile, reducedMotion,
} from './_shared/engine/core.js';

smoothScroll();
customCursor();

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------------------------------------
// Regia: un'unica timeline scrubbata sulla hero (durata 1 = tutta la sezione pinnata).
// st.p guida il 3D; la stessa timeline anima i testi, così parole e immagine restano sincroni.
// ---------------------------------------------------------------------------------------------
const st = { p: 0 };
const SWEEP_A = 0.38, SWEEP_B = 0.8; // finestra di scroll del taglio

function buildTimeline() {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 0.9 },
  });
  tl.to(st, { p: 1, duration: 1 }, 0);

  // apertura: il titolo si apre verso l'alto e se ne va
  tl.to('.beat--intro .line', { yPercent: -60, autoAlpha: 0, stagger: 0.012, duration: 0.07, ease: 'power2.in' }, 0.05);
  tl.to('.beat--intro .kicker', { autoAlpha: 0, duration: 0.04 }, 0.05);
  tl.to('.hint', { autoAlpha: 0, duration: 0.03 }, 0.02);

  const beat = (sel, a, b) => {
    tl.fromTo(sel, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.04, ease: 'power2.out' }, a);
    tl.to(sel, { autoAlpha: 0, y: -50, duration: 0.04, ease: 'power2.in' }, b);
  };
  beat('[data-beat="arrive"]', 0.2, 0.33);
  beat('[data-beat="blade"]', 0.37, 0.52);
  beat('[data-beat="fade"]', 0.56, 0.74);

  // finale: wipe del wordmark, poi sottotitolo e pulsante
  tl.fromTo('[data-beat="final"]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 0.84);
  tl.fromTo('.final__pre', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.04, ease: 'power2.out' }, 0.84);
  tl.fromTo('.final__title', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.07, ease: 'power3.inOut' }, 0.87);
  tl.fromTo('.final__sub, .beat--final .btn', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, stagger: 0.02, duration: 0.04, ease: 'power2.out' }, 0.92);

  // parallax del piano di fondo (lento) e del bagliore
  tl.fromTo('.backdrop__word', { xPercent: -38 }, { xPercent: -62, duration: 1 }, 0);
  tl.fromTo('.backdrop__glow', { scale: 0.7, autoAlpha: 0.5 }, { scale: 1.15, autoAlpha: 1, duration: 0.4 }, 0);
  tl.to('.steps__bar b', { scaleY: 1, duration: 1 }, 0);
  return tl;
}

// indicatore a step + colore del bagliore che passa da freddo (arrivo) a caldo (taglio) a oro (uscita)
const stepEls = [...document.querySelectorAll('.steps li')];
const glowEl = document.querySelector('.backdrop__glow');
const GLOWS = [new THREE.Color('#14202a'), new THREE.Color('#3a2616'), new THREE.Color('#4a3418')];
const tmpC = new THREE.Color();
let lastStep = -1;
function updateHud(p) {
  const s = p < 0.34 ? 0 : p < 0.55 ? 1 : p < 0.82 ? 2 : 3;
  if (s !== lastStep) { stepEls.forEach((el, i) => el.classList.toggle('is-on', i === s)); lastStep = s; }
  const k = smooth(0.15, 0.45, p);
  tmpC.copy(GLOWS[0]).lerp(GLOWS[1], k).lerp(GLOWS[2], smooth(0.8, 0.95, p));
  glowEl.style.background = `radial-gradient(closest-side, #${tmpC.getHexString()} 0%, rgba(12,10,9,0) 70%)`;
}

// ---------------------------------------------------------------------------------------------
// Testa da manichino: sfera ad alta risoluzione deformata (cranio, mandibola, naso, occhi, orecchie)
// ---------------------------------------------------------------------------------------------
function deform(d) {
  const x = d.x, y = d.y, z = d.z;
  let px = x * 0.74, py = y, pz = z * 0.9;
  const up = smooth(-0.3, 0.9, y);
  pz -= 0.11 * up * (z < 0 ? 1 : 0.25);
  py += 0.05 * up;
  const low = smooth(-0.15, -1.0, y);
  px *= 1 - 0.34 * low;
  pz *= z < 0 ? 1 - 0.55 * low : 1 - 0.1 * low;
  if (z > 0) pz -= 0.07 * z * z * (1 - up * 0.5);
  const fr = smooth(0.35, 0.92, z);
  const g = (v, c, s) => { const q = (v - c) / s; return Math.exp(-q * q); };
  pz += fr * 0.19 * g(x, 0, 0.085) * g(y, -0.1, 0.2) * (0.45 + 0.55 * smooth(0.15, -0.28, y)); // naso
  pz += fr * 0.05 * g(y, 0.2, 0.07) * g(x, 0, 0.4);                                             // arcata
  pz -= fr * 0.05 * (g(x, 0.26, 0.1) + g(x, -0.26, 0.1)) * g(y, 0.08, 0.08);                   // orbite
  pz += fr * 0.035 * g(x, 0, 0.17) * g(y, -0.43, 0.07);                                         // labbra
  pz += fr * 0.05 * g(x, 0, 0.19) * g(y, -0.74, 0.1);                                           // mento
  px += Math.sign(x) * 0.03 * fr * g(y, -0.05, 0.12) * g(Math.abs(x), 0.6, 0.15);               // zigomi
  const ear = g(y, -0.06, 0.15) * g(z, -0.06, 0.12) * smooth(0.72, 0.96, Math.abs(x));
  px += Math.sign(x) * 0.11 * ear;
  return new THREE.Vector3(px, py, pz);
}

// dove crescono i capelli (sulla direzione della sfera unitaria, prima della deformazione)
function hairInfo(d) {
  const a = Math.atan2(d.x, -d.z);           // 0 = nuca, ±π = fronte
  const f = Math.abs(a) / Math.PI;           // 0 dietro → 1 davanti
  const hl = lerp(-0.42, 0.44, smooth(0.25, 0.95, f));
  const isEar = f > 0.42 && f < 0.64 && d.y > -0.32 && d.y < 0.12;
  const edge = d.y - hl;                     // >0 dentro l'attaccatura
  return { a, f, hl, edge, hair: edge > 0 && !isEar, isEar };
}

const SKIN = new THREE.Color('#e9dfd2');
const SCALP = new THREE.Color('#8a7464');

function buildHead() {
  const geo = new THREE.SphereGeometry(1, isMobile ? 120 : 180, isMobile ? 90 : 140);
  const pos = geo.attributes.position;
  const dirs = new Float32Array(pos.count * 3);
  const cols = new Float32Array(pos.count * 3);
  const d = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    dirs.set([d.x, d.y, d.z], i * 3);
    const v = deform(d);
    pos.setXYZ(i, v.x, v.y, v.z);
    const h = hairInfo(d);
    const k = h.isEar ? 0 : smooth(-0.02, 0.06, h.edge);
    c.copy(SKIN).lerp(SCALP, k * 0.85);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('dir', new THREE.BufferAttribute(dirs, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

// Campionamento delle radici: triangoli pesati per area, solo dentro l'attaccatura
function sampleRoots(geo, count) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, dir = geo.attributes.dir, idx = geo.index;
  const tris = [], areas = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
  let total = 0;
  for (let t = 0; t < idx.count; t += 3) {
    const i0 = idx.getX(t), i1 = idx.getX(t + 1), i2 = idx.getX(t + 2);
    D.fromBufferAttribute(dir, i0).add(B.fromBufferAttribute(dir, i1)).add(C.fromBufferAttribute(dir, i2)).normalize();
    if (!hairInfo(D).hair) continue;
    A.fromBufferAttribute(pos, i0); B.fromBufferAttribute(pos, i1).sub(A); C.fromBufferAttribute(pos, i2).sub(A);
    const ar = B.cross(C).length() * 0.5;
    if (ar <= 0) continue;
    total += ar; tris.push(t); areas.push(total);
  }
  const out = [];
  const P = new THREE.Vector3(), N = new THREE.Vector3(), Dd = new THREE.Vector3(), tmp = new THREE.Vector3();
  for (let n = 0; n < count; n++) {
    const r = Math.random() * total;
    let lo = 0, hi = areas.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (areas[m] < r) lo = m + 1; else hi = m; }
    const t = tris[lo];
    let u = Math.random(), v = Math.random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v;
    const ids = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    const ws = [w, u, v];
    P.set(0, 0, 0); N.set(0, 0, 0); Dd.set(0, 0, 0);
    ids.forEach((id, k) => {
      P.addScaledVector(tmp.fromBufferAttribute(pos, id), ws[k]);
      N.addScaledVector(tmp.fromBufferAttribute(nor, id), ws[k]);
      Dd.addScaledVector(tmp.fromBufferAttribute(dir, id), ws[k]);
    });
    out.push({ p: P.clone(), n: N.normalize().clone(), d: Dd.normalize().clone() });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Capelli: ciocche istanziate (nastri rivolti alla camera) piegate nel vertex shader.
// Passata 0 = parte attaccata (accorciata dopo il taglio). Passata 1 = parte tagliata che cade.
// ---------------------------------------------------------------------------------------------
const HAIR_VS = /* glsl */`
attribute float aS;
attribute float aSide;
attribute vec3 iRoot;
attribute vec3 iNorm;
attribute vec3 iComb;
attribute vec4 iData; // x lunghezza, y random, z istante del taglio, w frazione che resta
uniform float uGrow, uSweep, uTime, uPass, uWidth, uBoost;
varying float vS;
varying vec3 vT;
varying vec3 vN;
varying vec3 vV;
varying float vRand;
varying float vFade;

vec3 strandPos(float t, float L) {
  vec3 b = normalize(cross(iComb, iNorm) + 1e-4);
  vec3 p = iRoot + iNorm * (0.1 * L * t * (1.0 - 0.5 * t)) + iComb * (L * t) + vec3(0.0, -0.42, 0.0) * L * t * t;
  p += b * sin(t * 3.2 + iData.y * 6.283) * 0.035 * L * t;
  p += b * sin(uTime * 1.1 + iData.y * 30.0) * 0.01 * t * t * (1.0 - uPass);
  return p;
}
vec3 rotAxis(vec3 v, vec3 k, float a) {
  float c = cos(a), s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
void main() {
  float L = iData.x * uGrow;
  bool cut = uSweep > iData.z;
  float s0 = 0.0, s1 = 1.0;
  vFade = 1.0;
  if (uPass < 0.5) {
    s1 = cut ? iData.w : 1.0;
  } else {
    if (!cut) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    s0 = iData.w;
  }
  float ss = mix(s0, s1, aS);
  vec3 P = strandPos(ss, L);
  vec3 T = normalize(strandPos(min(ss + 0.02, 1.0), L) - strandPos(max(ss - 0.02, 0.0), L) + 1e-5);

  if (uPass > 0.5) {
    float dt = (uSweep - iData.z) * 11.0 + uBoost;
    vec3 pc = strandPos(iData.w, L);
    vec3 k = normalize(vec3(sin(iData.y * 41.0), 0.4, cos(iData.y * 37.0)));
    float ang = dt * (2.0 + iData.y * 4.0) + sin(uTime * 0.6 + iData.y * 9.0) * 0.08;
    P = pc + rotAxis(P - pc, k, ang);
    T = rotAxis(T, k, ang);
    P += vec3(iNorm.x * 0.55, 0.0, iNorm.z * 0.55) * dt + vec3(0.0, -2.6 * dt * dt - 0.2 * dt, 0.0);
    vFade = 0.998 - smoothstep(0.7, 1.25, dt);
  }

  vec4 wp = modelMatrix * vec4(P, 1.0);
  vec3 wT = normalize(mat3(modelMatrix) * T);
  vec3 view = normalize(cameraPosition - wp.xyz);
  vec3 side = normalize(cross(wT, view) + 1e-5);
  float w = uWidth * (1.0 - 0.7 * ss) * (0.75 + iData.y * 0.5);
  wp.xyz += side * w * (aSide - 0.5) * 2.0;

  vS = ss; vT = wT; vN = normalize(mat3(modelMatrix) * iNorm); vV = view; vRand = iData.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const HAIR_FS = /* glsl */`
uniform vec3 uKeyDir, uKeyCol, uRimDir, uRimCol, uAmb, uRoot, uTip;
varying float vS;
varying vec3 vT;
varying vec3 vN;
varying vec3 vV;
varying float vRand;
varying float vFade;
float kk(vec3 T, vec3 L, vec3 V, float e) {
  vec3 H = normalize(L + V);
  float th = dot(T, H);
  return pow(sqrt(max(0.0, 1.0 - th * th)), e);
}
void main() {
  if (vFade < 0.01) discard;
  if (vFade < 0.999 && vRand > 0.65) discard; // meno ciocche in caduta: pioggia più leggera
  vec3 base = mix(uRoot, uTip, smoothstep(0.0, 1.0, vS)) * (0.8 + vRand * 0.45);
  float ao = mix(0.5, 1.0, smoothstep(0.0, 0.4, vS));
  float dif = clamp(dot(vN, uKeyDir) * 0.55 + 0.45, 0.0, 1.0);
  vec3 col = base * (uAmb + uKeyCol * dif) * ao;
  col += uKeyCol * kk(vT, uKeyDir, vV, 80.0) * 0.14 * ao;
  col += uKeyCol * base * kk(vT, uKeyDir, vV, 12.0) * 0.6 * ao;
  col += uRimCol * base * kk(vT, uRimDir, vV, 30.0) * 1.2 * smoothstep(0.1, 0.8, vS);
  gl_FragColor = vec4(col * vFade, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function buildHair(roots) {
  const S = isMobile ? 5 : 7;
  const base = new THREE.InstancedBufferGeometry();
  const aS = [], aSide = [], index = [];
  for (let i = 0; i <= S; i++) {
    aS.push(i / S, i / S); aSide.push(0, 1);
    if (i < S) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  base.setAttribute('position', new THREE.Float32BufferAttribute(new Array(aS.length * 3).fill(0), 3));
  base.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  base.setAttribute('aSide', new THREE.Float32BufferAttribute(aSide, 1));
  base.setIndex(index);

  const n = roots.length;
  const iRoot = new Float32Array(n * 3), iNorm = new Float32Array(n * 3), iComb = new Float32Array(n * 3), iData = new Float32Array(n * 4);
  const comb = new THREE.Vector3(), jit = new THREE.Vector3();
  roots.forEach((r, i) => {
    const h = hairInfo(r.d);
    const top = r.d.y > 0.7;
    // direzione di pettinatura: indietro e in basso, con un po' di disordine (capelli "cresciuti")
    comb.set((r.d.x + (Math.random() - 0.5) * 0.25) * 0.6, -0.6, -0.85);
    if (h.f > 0.7 && r.d.y > 0.3) comb.set(r.d.x * 0.7, 0.1, -1.0); // ciuffo verso dietro
    jit.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.36);
    comb.add(jit).addScaledVector(r.n, -comb.dot(r.n)).normalize();
    const len = (top ? 0.5 : lerp(0.32, 0.46, smooth(-0.4, 0.6, r.d.y))) * (0.75 + Math.random() * 0.5);
    // istante del taglio: giro intorno alla testa (tempia sinistra → nuca → tempia destra), poi la cima da dietro in avanti
    let cutT, keep;
    if (top) {
      cutT = 1 + 0.25 * clamp01((r.p.z + 0.75) / 1.5) + Math.random() * 0.01;
      keep = 0.48 + (h.f > 0.85 ? 0.08 : 0);
    } else {
      const a = THREE.MathUtils.clamp(h.a, -1.95, 1.95);
      cutT = (a + 1.95) / 3.9 + (Math.random() - 0.5) * 0.02;
      keep = lerp(0.06, 0.44, smooth(-0.15, 0.72, r.d.y));
    }
    iRoot.set([r.p.x, r.p.y, r.p.z], i * 3);
    iNorm.set([r.n.x, r.n.y, r.n.z], i * 3);
    iComb.set([comb.x, comb.y, comb.z], i * 3);
    iData.set([len, Math.random(), cutT, keep], i * 4);
  });
  base.setAttribute('iRoot', new THREE.InstancedBufferAttribute(iRoot, 3));
  base.setAttribute('iNorm', new THREE.InstancedBufferAttribute(iNorm, 3));
  base.setAttribute('iComb', new THREE.InstancedBufferAttribute(iComb, 3));
  base.setAttribute('iData', new THREE.InstancedBufferAttribute(iData, 4));
  base.instanceCount = n;
  base.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);

  const uniforms = {
    uGrow: { value: 0 }, uSweep: { value: 0 }, uBoost: { value: 0 }, uTime: { value: 0 }, uPass: { value: 0 },
    uWidth: { value: isMobile ? 0.0085 : 0.006 },
    uKeyDir: { value: new THREE.Vector3(0, 1, 0) }, uKeyCol: { value: new THREE.Color('#ffd9a8') },
    uRimDir: { value: new THREE.Vector3(0, 0, -1) }, uRimCol: { value: new THREE.Color('#ffcf9a') },
    uAmb: { value: new THREE.Color('#1a1714') },
    uRoot: { value: new THREE.Color('#2a1b12') }, uTip: { value: new THREE.Color('#5a3e29') },
  };
  const mk = (pass) => {
    const u = THREE.UniformsUtils.clone(uniforms);
    u.uPass.value = pass;
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: HAIR_VS, fragmentShader: HAIR_FS, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(base, m);
    mesh.frustumCulled = false;
    return mesh;
  };
  return { attached: mk(0), falling: mk(1) };
}

// ---------------------------------------------------------------------------------------------
// Forbici da barbiere: due metà estruse (lama + gambo + anello), vite in ottone
// ---------------------------------------------------------------------------------------------
function buildScissors(steel, brass, dark) {
  const half = (sgn) => {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    const P = (x, y) => [x, y * sgn];
    s.moveTo(...P(-0.2, -0.035));
    s.lineTo(...P(2.15, -0.004));               // filo della lama (dritto)
    s.quadraticCurveTo(...P(2.05, 0.03), ...P(1.7, 0.07));
    s.quadraticCurveTo(...P(0.8, 0.165), ...P(0.15, 0.15));
    s.quadraticCurveTo(...P(-0.15, 0.13), ...P(-0.3, 0.05));
    s.lineTo(...P(-0.2, -0.035));
    const depth = 0.034;
    const blade = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24 });
    blade.translate(0, 0, -depth / 2);
    g.add(new THREE.Mesh(blade, steel));
    // gambo verso l'anello (lato opposto alla lama rispetto al perno)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.02 * sgn, 0), new THREE.Vector3(-0.55, -0.1 * sgn, 0), new THREE.Vector3(-0.92, -0.26 * sgn, 0),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.048, 12), steel));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 16, 48), dark);
    ring.scale.set(1.25, 1, 1);
    ring.position.set(-1.16, -0.36 * sgn, 0);
    g.add(ring);
    if (sgn < 0) { // appoggio per il mignolo
      const tang = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.3, 0.55, 0), new THREE.Vector3(-1.55, 0.72, 0), new THREE.Vector3(-1.72, 0.66, 0),
      ]), 16, 0.032, 10), dark);
      g.add(tang);
    }
    g.position.z = 0.024 * sgn;
    return g;
  };
  const root = new THREE.Group();
  const inner = new THREE.Group(); // centrato sul perno, spostato per bilanciare la rotazione
  const a = half(1), b = half(-1);
  inner.add(a, b);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 24), brass);
  screw.rotation.x = Math.PI / 2;
  inner.add(screw);
  inner.position.x = -0.35;
  root.add(inner);
  root.userData = { a, b, setOpen: (o) => { a.rotation.z = o * 0.5; b.rotation.z = -o * 0.5; } };
  return root;
}

// Mappa d'ambiente procedurale (studio con softbox) per il cromo delle forbici
function studioEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.06, 0.05, 0.045), side: THREE.BackSide })));
  const box = (w, h, col, x, y, z, ry = 0, rx = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m);
  };
  box(10, 5, new THREE.Color(6, 5, 3.8), 0, 7, 2, 0, Math.PI / 2);   // softbox caldo dall'alto
  box(2.5, 12, new THREE.Color(2.4, 2.8, 3.6), -7, 1, -2, Math.PI / 2); // striscia fredda a sinistra
  box(2.5, 12, new THREE.Color(4, 2.8, 1.6), 7, 0, -3, -Math.PI / 2);  // striscia ambra a destra
  box(9, 1.2, new THREE.Color(3, 3, 3), 0, -1, 8);
  box(4, 4, new THREE.Color(1.2, 1.1, 1), 0, 2, -8);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.04);
  pm.dispose();
  return rt.texture;
}

// ---------------------------------------------------------------------------------------------
function buildScene() {
  const stage = createStage({ fov: 30, cameraPosition: [0, 0, 7], exposure: 1.05, dprMax: 1.5 });
  const { scene, camera, renderer } = stage;
  const env = studioEnv(renderer);
  scene.environment = env;
  scene.fog = new THREE.Fog(0x0c0a09, 7, 16);

  // luci: il rig segue l'azimut della camera, così la testa resta sempre in controluce
  const amb = new THREE.HemisphereLight(0x8a7a6a, 0x0c0a09, 0.25);
  const key = new THREE.SpotLight(0xffd9a8, 60, 20, 0.55, 0.6, 1.6);
  const rim = new THREE.DirectionalLight(0x9fc2ff, 2.4);
  const rim2 = new THREE.DirectionalLight(0xffa860, 1.6);
  scene.add(amb, key, key.target, rim, rim2);

  // testa + collo
  const headGroup = new THREE.Group();
  scene.add(headGroup);
  const headGeo = buildHead();
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.32, envMapIntensity: 0.35 });
  const head = new THREE.Mesh(headGeo, skin);
  headGroup.add(head);
  const neckGeo = new THREE.CylinderGeometry(0.34, 0.42, 2.2, 48, 1, true);
  neckGeo.translate(0, -1.55, -0.1);
  const neck = new THREE.Mesh(neckGeo, new THREE.MeshPhysicalMaterial({ color: SKIN, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.32, envMapIntensity: 0.35 }));
  neck.rotation.x = 0.12;
  headGroup.add(neck);

  const roots = sampleRoots(headGeo, isMobile ? 9000 : 24000);
  const hair = buildHair(roots);
  headGroup.add(hair.attached, hair.falling);
  const hairMats = [hair.attached.material, hair.falling.material];

  // forbici
  const steel = new THREE.MeshStandardMaterial({ color: 0xdcdde2, metalness: 1, roughness: 0.16, envMapIntensity: 1.6, emissive: 0xffe2b8, emissiveIntensity: 0 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a36a, metalness: 1, roughness: 0.3, envMapIntensity: 1.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2622, metalness: 0.8, roughness: 0.35, envMapIntensity: 1.2 });
  const scissors = buildScissors(steel, brass, dark);
  scene.add(scissors);

  // bagliore del colpo di forbice
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color: 0xfff1d6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  glint.scale.setScalar(0.6);
  scene.add(glint);

  // polvere nel fascio di luce (piano di profondità vicino)
  const dust = particles({ count: isMobile ? 260 : 800, spread: [9, 7, 7], size: 0.02, color: 0xffe6c4, opacity: 0.5 });
  scene.add(dust);

  // fascio di luce dall'alto (cono additivo)
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOp: { value: 0 }, uCol: { value: new THREE.Color('#ffcf94') } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uOp; uniform vec3 uCol; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float e=pow(abs(dot(vN,vV)),2.0); float a=smoothstep(0.,0.7,vUv.y)*e*uOp*0.16; gl_FragColor=vec4(uCol*a,a); }',
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 2.2, 9, 48, 1, true), beamMat);
  beam.position.y = 2.6;
  scene.add(beam);

  // ---- stato del puntatore e dello "snip" interattivo dell'apertura
  const snip = { v: 0 };
  const doSnip = () => gsap.fromTo(snip, { v: 1 }, { v: 0, duration: 0.5, ease: 'power3.out' });
  window.addEventListener('pointerdown', (e) => { if (st.p < 0.2 && !e.target.closest('a,button')) doSnip(); });

  // intro automatica entro 2 s: le forbici arrivano dal fondo ruotando e fanno il primo colpo
  const intro = { k: 0 };

  // ---- rig camera
  const target = new THREE.Vector3();
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  const vX = new THREE.Vector3(), vY = new THREE.Vector3(), vZ = new THREE.Vector3();
  const pA = new THREE.Vector3(), pB = new THREE.Vector3();
  const introEuler = new THREE.Euler();
  const keyCold = new THREE.Color('#bcd2ff'), keyWarm = new THREE.Color('#ffd2a0'), keyGold = new THREE.Color('#ffc277');
  const kc = new THREE.Color();
  const tipV = new THREE.Vector3();
  let boost = 0;

  // posa delle forbici sul percorso di taglio, in funzione di sweep (0..1.25)
  function cutPose(sw, outP, outQ) {
    let tang, rad;
    if (sw <= 1) {
      const a = -1.95 + 3.9 * sw;
      const y = 0.02 + 0.12 * Math.sin(sw * Math.PI * 5);
      outP.set(Math.sin(a) * 0.86, y, -Math.cos(a) * 1.02);
      tang = vX.set(Math.cos(a), 0, Math.sin(a));
      rad = vZ.set(Math.sin(a), 0.25, -Math.cos(a)).normalize();
    } else {
      const v = (sw - 1) / 0.25;
      outP.set(0.12 * Math.sin(v * Math.PI * 4), 1.2, -0.8 + 1.5 * v);
      tang = vX.set(0, 0, 1);
      rad = vZ.set(0, 1, 0.15).normalize();
    }
    vY.crossVectors(rad, tang).normalize();
    const z = vZ.crossVectors(tang, vY).normalize();
    m4.makeBasis(tang, vY, z);
    outQ.setFromRotationMatrix(m4);
  }

  stage.onFrame((t, dt, ptr) => {
    const p = st.p;
    updateHud(p);

    // --- testa: emerge dal basso mentre i capelli crescono
    const emerge = easeOut(seg(p, 0.06, 0.3));
    const grow = easeIO(seg(p, 0.1, 0.32));
    const sweep = seg(p, SWEEP_A, SWEEP_B) * 1.25;
    const outro = easeIO(seg(p, 0.8, 0.97));
    headGroup.position.y = lerp(-3.4, 0, emerge);
    headGroup.rotation.y = lerp(-0.5, 0, emerge) + Math.sin(t * 0.4) * 0.03 + lerp(0, 0.55, outro);
    headGroup.rotation.x = lerp(0.25, 0, emerge);
    head.visible = neck.visible = hair.attached.visible = emerge > 0.001;
    hair.falling.visible = sweep > 0;
    boost = p > SWEEP_B ? Math.min(boost + dt * 1.6, 3) : Math.max(boost - dt * 6, 0);
    hairMats.forEach((m) => { m.uniforms.uBoost.value = boost; m.uniforms.uGrow.value = grow; m.uniforms.uSweep.value = sweep; m.uniforms.uTime.value = t; });

    // --- camera: orbita attorno alla testa seguendo le forbici, poi torna di 3/4
    const sA = sweep <= 1 ? -1.95 + 3.9 * sweep : 1.95;
    const cutK = smooth(SWEEP_A - 0.04, SWEEP_A + 0.06, p);
    let az = lerp(-2.75, sA * 0.82 - 0.55, cutK);
    az = lerp(az, Math.PI - 0.62, smooth(0.74, 0.92, p));
    let el = lerp(0.05, 0.18, cutK) + 0.22 * smooth(SWEEP_A + 0.34, SWEEP_A + 0.38, p) * (1 - smooth(0.82, 0.92, p));
    let r = lerp(7.6, 5.0, easeIO(seg(p, 0.02, 0.34)));
    r = lerp(r, isMobile ? 6.8 : 6.2, outro);
    if (isMobile) r *= 1.5;
    target.set(0, lerp(0.6, 0.1, emerge), 0);
    az += ptr.sx * 0.12; el += ptr.sy * 0.06;
    // spostamento in spazio schermo (vettore "destra" della camera): testa a destra, testi a sinistra
    if (!isMobile) {
      const shift = lerp(lerp(0, 0.7, smooth(0.12, 0.3, p)), 0.95, outro);
      target.x += Math.cos(az) * shift; target.z += Math.sin(az) * shift;
    } else target.y += lerp(-0.55 * emerge, -0.75, outro);
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * r, target.y + Math.sin(el) * r, target.z - Math.cos(az) * Math.cos(el) * r);
    camera.lookAt(target);

    // --- luci agganciate all'azimut della camera; la temperatura cambia con lo scroll
    const L = (dAz, y, dist, obj) => obj.position.set(Math.sin(az + dAz) * dist, y, -Math.cos(az + dAz) * dist);
    L(-0.7, 4.5, 4, key); key.target.position.set(0, 0, 0);
    L(Math.PI - 0.6, 2.0, 5, rim);
    L(Math.PI + 0.9, 0.5, 5, rim2);
    kc.copy(keyCold).lerp(keyWarm, smooth(0.25, 0.45, p)).lerp(keyGold, outro);
    key.color.copy(kc);
    key.intensity = lerp(25, 70, smooth(0.04, 0.3, p));
    hairMats.forEach((m) => {
      m.uniforms.uKeyDir.value.copy(key.position).normalize();
      m.uniforms.uRimDir.value.copy(rim.position).normalize();
      m.uniforms.uKeyCol.value.copy(kc);
    });
    beamMat.uniforms.uOp.value = smooth(0.08, 0.3, p) * (1 - 0.4 * outro);
    beamMat.uniforms.uCol.value.copy(kc);

    // --- forbici: posa d'apertura → percorso di taglio → riposo accanto alla testa
    const ik = intro.k;
    pA.set(isMobile ? 0.2 : 1.05, lerp(0.4, isMobile ? 0.55 : 0.2, ik), lerp(-6, 1.6, ik));
    pA.x += ptr.sx * 0.25; pA.y += ptr.sy * 0.15;
    introEuler.set(0.35 + ptr.sy * 0.3, -0.5 + ptr.sx * 0.5, 0.62 + (1 - ik) * 6 + t * 0.05);
    qA.setFromEuler(introEuler);
    let scale = 0.62;
    const toCut = easeIO(seg(p, 0.22, SWEEP_A));
    let open;
    if (toCut < 1) {
      cutPose(0, pB, qB);
      scissors.position.lerpVectors(pA, pB, toCut);
      // il percorso è nello spazio della testa: compensa la posizione della testa
      scissors.position.y += headGroup.position.y * toCut;
      scissors.quaternion.slerpQuaternions(qA, qB, toCut);
      scale = lerp(0.62, 0.36, toCut);
      open = lerp(0.28 + 0.18 * Math.sin(t * 1.6) * (1 - snip.v) + snip.v * -0.28 + 0.28 * (1 - ik) , 0.4, toCut);
    } else {
      cutPose(sweep, pB, qB);
      scissors.position.copy(pB);
      scissors.quaternion.copy(qB);
      scale = 0.36;
      open = 0.42 * (0.5 + 0.5 * Math.cos(sweep * Math.PI * 2 * 22));
    }
    if (outro > 0) {
      // riposo: chiuse, ruotano lente accanto alla testa
      pA.set(isMobile ? 0.75 : 1.2, isMobile ? 1.25 : 0.05, 0.9).applyAxisAngle(vY.set(0, 1, 0), headGroup.rotation.y * 0);
      introEuler.set(0.2, t * 0.35, 1.0);
      qA.setFromEuler(introEuler);
      scissors.position.lerp(pA, outro);
      scissors.quaternion.slerp(qA, outro);
      scale = lerp(scale, isMobile ? 0.32 : 0.42, outro);
      open = lerp(open, 0.12, outro);
    }
    scissors.scale.setScalar(scale);
    scissors.userData.setOpen(Math.max(0, open));

    // colpo: bagliore quando le lame si chiudono durante il taglio
    const closing = sweep > 0 && sweep < 1.25 ? Math.pow(1 - clamp01(open / 0.42), 10) : 0;
    const flash = Math.max(closing, snip.v * (p < 0.2 ? 1 : 0));
    steel.emissiveIntensity = flash * 0.25;
    tipV.set(0.9, 0, 0.05);
    scissors.localToWorld(tipV);
    glint.position.copy(tipV);
    glint.material.opacity = flash * 0.9;
    glint.material.rotation = t * 0.5;
    glint.scale.setScalar(0.25 + flash * 0.35);

    dust.rotation.y = t * 0.015;
    dust.position.y = Math.sin(t * 0.2) * 0.1;
  });

  return { intro, doSnip };
}

function starTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.15, 'rgba(255,240,215,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'rgba(255,245,225,.85)';
  g.fillRect(0, 62, 128, 4); g.fillRect(62, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

// pulsanti magnetici (solo puntatore fine; su touch restano il riempimento e il focus)
function magnetic() {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('[data-magnetic], .nav__cta').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      xTo((e.clientX - b.left - b.width / 2) * 0.3); yTo((e.clientY - b.top - b.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

// ---------------------------------------------------------------------------------------------
let ctl = null;
if (webglAvailable()) {
  try { ctl = buildScene(); } catch (e) { console.warn('WebGL non disponibile', e); noWebGLFallback(); }
} else noWebGLFallback();
if (ctl) buildTimeline();
magnetic();

// entrata del titolo
const titleLines = document.querySelectorAll('.beat--intro .line');
gsap.set(titleLines, { yPercent: 110, autoAlpha: 0 });
gsap.set('.beat--intro .kicker, .nav, .hint, .steps', { autoAlpha: 0 });

boot([], {
  onReady: () => {
    const tl = gsap.timeline({ delay: 0.25 });
    if (ctl) tl.to(ctl.intro, { k: 1, duration: reducedMotion ? 0.01 : 1.6, ease: 'expo.out' }, 0).add(() => ctl.doSnip(), 1.25);
    tl.to(titleLines, { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12, ease: 'expo.out' }, 0.35)
      .to('.beat--intro .kicker', { autoAlpha: 1, duration: 0.6 }, 0.6)
      .to('.nav, .hint, .steps', { autoAlpha: 1, duration: 0.8 }, 0.9);
    ScrollTrigger.refresh();
  },
});
