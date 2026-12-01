// Sistema particellare procedurale e deterministico.
// Un unico buffer di particelle con otto stati bersaglio (BufferGeometry, calcolo in GPU):
//   A origine · B esplosione · C reticolo 3D · D griglia a terra · E superficie della trave · F microstruttura · G città · H simbolo
// Le particelle rappresentano energia (origine), geometria (reticolo), costruzione (terreno), materia (trave → micro),
// informazione (città) e trasformazione (simbolo). Le transizioni dipendono solo da uniform guidate dal progress.
// In più: polvere atmosferica attorno alla camera e flussi lungo le strade (cap. 07).
import * as THREE from 'three';
import { rng } from './util.js';
import { ORIGIN, LAB, STATIONS, BLOCKS } from './world.js';
import { sampleSymbol } from './generators/symbol.js';

export const PU = {
  uStage: { value: 0 },
  uTime: { value: 0 },
  uPointer: { value: new THREE.Vector2(0, 0) },
  uForce: { value: 0 },
  uRadius: { value: 0.28 },
  uAspect: { value: 1 },
  uScale: { value: 800 },
  uPR: { value: 1 },
  uOpacity: { value: 1 },
  uFogDensity: { value: 0.004 },
  uBeamRev: { value: 0 },
  uDisClock: { value: 0 },
  uCTA: { value: 0 },
  uSymC: { value: new THREE.Vector3() },
  uAccent: { value: new THREE.Color('#FF5A1F') },
  uVisible: { value: 1 },
};

const VERT = /* glsl */ `
attribute vec3 aB; attribute vec3 aC; attribute vec3 aD; attribute vec3 aE; attribute vec3 aF; attribute vec3 aG; attribute vec3 aH;
attribute vec4 aSeed; // x: ritardo, y: dimensione, z: accento del simbolo, w: libero
uniform float uStage; uniform float uTime; uniform vec2 uPointer; uniform float uForce; uniform float uRadius; uniform float uAspect;
uniform float uScale; uniform float uPR; uniform float uFogDensity; uniform float uBeamRev; uniform float uDisClock; uniform float uCTA;
uniform vec3 uSymC;
varying float vAlpha; varying float vSoft; varying vec3 vCol;
uniform vec3 uAccent;

float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 T(float i) {
  if (i < 0.5) return position; if (i < 1.5) return aB; if (i < 2.5) return aC; if (i < 3.5) return aD;
  if (i < 4.5) return aE; if (i < 5.5) return aF; if (i < 6.5) return aG; return aH;
}
float S(float i) { // dimensione in unità mondo per stato
  if (i < 0.5) return 0.9; if (i < 1.5) return 0.13; if (i < 2.5) return 0.15; if (i < 3.5) return 0.13;
  if (i < 4.5) return 0.04; if (i < 5.5) return 0.07; if (i < 6.5) return 1.1; return 0.2;
}
vec3 C(float i) {
  vec3 w = vec3(0.95, 0.95, 0.93);
  if (i < 0.5) return uAccent;
  if (i < 1.5) return mix(w, uAccent, step(aSeed.w, 0.1));
  if (i < 2.5) return mix(w, uAccent, step(aSeed.w, 0.04));
  if (i < 3.5) return vec3(0.7, 0.74, 0.8);
  if (i < 4.5) return mix(vec3(0.85, 0.9, 0.95), uAccent, 0.6);
  if (i < 5.5) return vec3(0.84, 0.9, 0.96);
  if (i < 6.5) return mix(vec3(1.0, 0.78, 0.5), uAccent, step(aSeed.x, 0.3));
  return mix(w, uAccent, aSeed.z);
}

void main() {
  float st = clamp(uStage, 0.0, 7.0);
  float i0 = floor(st);
  float f = st - i0;
  float i1 = min(i0 + 1.0, 7.0);
  float alpha = 1.0;
  float lk;
  vec3 a = T(i0), b = T(i1);
  vec3 p;
  if (i0 > 3.5 && i0 < 4.5) {
    // trave → materia: ogni particella parte quando il suo voxel della trave si dissolve
    float hv = h3(floor(aE * 2.0) + 0.5);
    float ax = clamp((aE.x - (${LAB[0].toFixed(1)} - 6.0)) / 12.0, 0.0, 1.0);
    float at = (hv + 0.2 - ax * 0.25) / 1.35;
    alpha = step(at, uBeamRev) * step(0.001, f);
    lk = clamp((uBeamRev - at) / 0.9, 0.0, 1.0);
    lk = lk * lk * (3.0 - 2.0 * lk);
    p = mix(a, b, lk) + sin(lk * 3.14159) * vec3(0.0, (aSeed.y - 1.0) * 2.0, (aSeed.x - 0.5) * 3.0);
    if (f > 0.999) { p = b; alpha = 1.0; lk = 1.0; }
  } else if (i0 > 5.5 && i0 < 6.5) {
    // città → simbolo: compaiono quando il loro voxel di città si dissolve, poi convergono a spirale
    float dsv = h3(floor(aG * 0.42) + 0.37);
    float at = (dsv + 0.22 - aG.y * 0.0011) / 1.4;
    alpha = step(at, uDisClock);
    lk = clamp((uDisClock - at - 0.08) / 0.55, 0.0, 1.0);
    lk = lk * lk * lk * (lk * (lk * 6.0 - 15.0) + 10.0);
    vec3 dir = b - a;
    vec3 side = normalize(cross(dir, vec3(0.0, 1.0, 0.0)) + 1e-4);
    p = mix(a, b, lk) + side * sin(lk * 3.14159) * (18.0 + aSeed.x * 30.0) + vec3(0.0, sin(lk * 3.14159) * 22.0 * aSeed.y, 0.0);
    if (uDisClock > 3.0) { p = b; lk = 1.0; alpha = 1.0; }
  } else {
    lk = clamp((f - aSeed.x * 0.38) / 0.62, 0.0, 1.0);
    if (i0 < 0.5) {
      lk = 1.0 - pow(1.0 - lk, 4.0); // la particella accelera e si moltiplica
      alpha = step(aSeed.x, mix(0.0012, 1.0, smoothstep(0.0, 0.8, f)));
    } else {
      lk = lk * lk * (3.0 - 2.0 * lk);
    }
    p = mix(a, b, lk);
  }
  float stNow = mix(i0, i1, lk);
  // respiro ambientale minimo (non strutturale)
  p += vec3(sin(uTime * 0.6 + aSeed.x * 40.0), cos(uTime * 0.5 + aSeed.x * 31.0), sin(uTime * 0.4 + aSeed.x * 17.0)) * 0.03 * step(4.5, stNow) * step(stNow, 5.5);
  // simbolo: al passaggio sul pulsante il simbolo "respira"
  p += (p - uSymC) * 0.05 * uCTA * step(6.9, stNow);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  // particelle magnetiche: spinta in spazio schermo attorno al puntatore, proporzionale alla profondità
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / clip.w;
  vec2 dd = ndc - uPointer; dd.x *= uAspect;
  float r = length(dd);
  float fall = smoothstep(uRadius, 0.0, r);
  mv.xy += (dd / max(r, 1e-3)) * fall * uForce * (-mv.z) * 0.09;
  gl_Position = projectionMatrix * mv;

  float uni = step(4.5, stNow) * step(stNow, 5.5); // microstruttura: dimensioni uniformi, leggibili come reticolo
  float size = mix(S(i0), S(i1), lk) * mix(0.55 + aSeed.y * 0.7, 1.0, uni);
  if (i0 > 5.5 && i0 < 6.5) size *= 1.0 + sin(lk * 3.14159) * 2.2;
  float pulse = 1.0 + 0.35 * sin(uTime * 2.1) * (1.0 - step(0.02, st));
  if (st < 0.02 && aSeed.x < 0.0012) size *= 2.2 * pulse;
  gl_PointSize = clamp(size * uScale / max(-mv.z, 0.1), 1.6 * uPR, 22.0 * uPR);
  vSoft = 1.0 - smoothstep(0.0, 0.6, st);
  vCol = mix(C(i0), C(i1), lk);
  float fog = 1.0 - exp(-pow(uFogDensity * (-mv.z), 2.0));
  vAlpha = alpha * (1.0 - fog) * mix(0.55 + 0.45 * aSeed.y, 0.9, uni);
}
`;

const FRAG = /* glsl */ `
uniform float uOpacity;
varying float vAlpha; varying float vSoft; varying vec3 vCol;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float soft = exp(-dot(c, c) * 16.0);
  float sq = 1.0 - smoothstep(0.3, 0.5, max(abs(c.x), abs(c.y)));
  float shape = mix(sq, soft, vSoft);
  float a = shape * vAlpha * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol * a, a);
}
`;

export function buildParticles(profile, { lab, city, finalPose }) {
  const n = profile.particles;
  const r = rng(4242);
  const A = new Float32Array(n * 3), B = new Float32Array(n * 3), Cc = new Float32Array(n * 3), D = new Float32Array(n * 3);
  const F = new Float32Array(n * 3), G = new Float32Array(n * 3), H = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const [ox, oy, oz] = ORIGIN;

  // reticolo: 11 × 6 × 11 nodi, passo 6
  const NX = 11, NY = 6, NZ = 11, SP = 6;
  const node = (ix, iy, iz) => [(ix - (NX - 1) / 2) * SP, 2 + iy * SP, (iz - (NZ - 1) / 2) * SP];
  const nodes = NX * NY * NZ;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    A[i * 3] = ox + (r() - 0.5) * 0.08; A[i * 3 + 1] = oy + (r() - 0.5) * 0.08; A[i * 3 + 2] = oz + (r() - 0.5) * 0.08;
    // esplosione: tre gusci geodetici (Fibonacci) concentrici, non una nuvola casuale
    const shell = i % 3, m = Math.floor(i / 3), ns = Math.ceil(n / 3);
    const yy = 1 - (m / (ns - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - yy * yy)), th = golden * m;
    const R = [5.5, 10, 15][shell];
    B[i * 3] = ox + Math.cos(th) * rad * R; B[i * 3 + 1] = oy + yy * R; B[i * 3 + 2] = oz + Math.sin(th) * rad * R;
    // reticolo: nodi e poi punti lungo gli spigoli
    let p;
    if (i < nodes) {
      p = node(i % NX, Math.floor(i / NX) % NY, Math.floor(i / (NX * NY)));
    } else {
      const ix = r.int(0, NX - 1), iy = r.int(0, NY - 1), iz = r.int(0, NZ - 1);
      const axis = r.int(0, 2);
      const a = node(ix, iy, iz);
      const lim = axis === 0 ? ix < NX - 1 : axis === 1 ? iy < NY - 1 : iz < NZ - 1;
      const t = r();
      p = [...a];
      if (lim) p[axis] += (axis === 1 ? SP : SP) * t;
    }
    Cc[i * 3] = p[0]; Cc[i * 3 + 1] = p[1]; Cc[i * 3 + 2] = p[2];
    // griglia a terra: il reticolo collassa sulle linee principali del terreno
    D[i * 3] = p[0]; D[i * 3 + 1] = 0.12; D[i * 3 + 2] = p[2];
    seed[i * 4] = r(); seed[i * 4 + 1] = r(); seed[i * 4 + 2] = 0; seed[i * 4 + 3] = r();
  }

  // microstruttura: tre comportamenti lungo il corridoio del laboratorio, costruiti per enumerazione (niente nuvole casuali)
  //   acciaio  → reticolo cubico a corpo centrato con legami a terzi
  //   cemento  → aggregati sferici (gusci di Fibonacci) di diametri diversi
  //   vetro    → fogli paralleli a maglia regolare, leggermente ondulati
  const steelPts = [], concPts = [], glassPts = [];
  const s3 = 2.0;
  for (let ix = 0; ix <= 15; ix++) for (let iy = -4; iy <= 4; iy++) for (let iz = -6; iz <= 6; iz++) {
    const x = LAB[0] - 3 + ix * s3, y = LAB[1] + iy * s3, z = LAB[2] + iz * s3;
    steelPts.push([x, y, z, 0]);
    if (ix < 15 && iy < 4 && iz < 6) steelPts.push([x + s3 / 2, y + s3 / 2, z + s3 / 2, 1]);
    const h = (ix * 73 + iy * 37 + iz * 19) % 7;
    if (h < 3) for (const t of [1 / 3, 2 / 3]) {
      if (ix < 15) steelPts.push([x + s3 * t, y, z, 2]);
      if (iy < 4 && h === 0) steelPts.push([x, y + s3 * t, z, 2]);
      if (iz < 6 && h === 1) steelPts.push([x, y, z + s3 * t, 2]);
    }
  }
  const cr = rng(901);
  for (let c = 0; c < 46; c++) {
    const cx = 46 + cr() * 17, cy = LAB[1] + (cr() - 0.5) * 17, cz = LAB[2] + (cr() - 0.5) * 24;
    const rad = 0.5 + cr() * 1.7;
    const m = Math.round(rad * rad * 26);
    for (let k = 0; k < m; k++) {
      const yy = 1 - (k / (m - 1)) * 2, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), th = golden * k;
      concPts.push([cx + Math.cos(th) * rr * rad, cy + yy * rad, cz + Math.sin(th) * rr * rad]);
    }
  }
  for (let layer = -6; layer <= 6; layer++) {
    for (let gx = 0; gx <= 44; gx++) for (let gy = -14; gy <= 14; gy++) {
      const x = 62 + gx * 0.55, y = LAB[1] + gy * 0.62;
      glassPts.push([x, y, LAB[2] + layer * 1.75 + Math.sin(x * 0.35 + layer * 0.8) * 0.4 + Math.sin(y * 0.5) * 0.15]);
    }
  }
  const pickFrom = (arr, k, seedv) => { const pr = rng(seedv); const out = []; const step = arr.length / k; for (let q = 0; q < k; q++) out.push(arr[Math.min(arr.length - 1, Math.floor(q * step + pr() * step * 0.5))]); return out; };
  // zone intercalate sull'indice: anche con meno particelle (qualità ridotta) restano tutti e tre i materiali
  const zoneOf = (i) => { const f = (i * 0.6180339887) % 1; return f < 0.46 ? 0 : f < 0.7 ? 1 : 2; };
  const cnt = [0, 0, 0];
  for (let i = 0; i < n; i++) cnt[zoneOf(i)]++;
  const lists = [pickFrom(steelPts, cnt[0], 11), pickFrom(concPts, cnt[1], 12), pickFrom(glassPts, cnt[2], 13)];
  const used = [0, 0, 0];
  const micro = [];
  for (let i = 0; i < n; i++) { const z = zoneOf(i); micro.push(lists[z][used[z]++]); }
  const avoid = [STATIONS.steel, STATIONS.concrete, STATIONS.glass];
  for (let i = 0; i < n; i++) {
    let [x, y, z] = micro[i];
    // corridoio libero per la camera e spazio attorno ai materiali
    const dy = y - 64.3, dz = z - 39;
    const dl = Math.hypot(dy, dz);
    if (dl < 2.2 && x < 66) { const k = 2.2 / Math.max(dl, 0.01); y = 64.3 + dy * k; z = 39 + dz * k; }
    for (const s of avoid) {
      const ax = x - s[0], ay = y - s[1], az = z - s[2], d = Math.hypot(ax, ay, az);
      if (d < 5.2) { const k = 5.2 / Math.max(d, 0.01); x = s[0] + ax * k; y = s[1] + ay * k; z = s[2] + az * k; }
    }
    F[i * 3] = x; F[i * 3 + 1] = y; F[i * 3 + 2] = z;
  }

  const E = lab.beamSurfacePoints(n, r);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(A, 3));
  geo.setAttribute('aB', new THREE.BufferAttribute(B, 3));
  geo.setAttribute('aC', new THREE.BufferAttribute(Cc, 3));
  geo.setAttribute('aD', new THREE.BufferAttribute(D, 3));
  geo.setAttribute('aE', new THREE.BufferAttribute(E, 3));
  geo.setAttribute('aF', new THREE.BufferAttribute(F, 3));
  geo.setAttribute('aG', new THREE.BufferAttribute(G, 3));
  geo.setAttribute('aH', new THREE.BufferAttribute(H, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

  const mat = new THREE.ShaderMaterial({
    uniforms: PU, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.name = 'particelle';

  /** Città → particelle: punti sulle superfici degli edifici (e della torre), pesati per area. */
  function setCityTargets(boxes) {
    const all = boxes.slice();
    BLOCKS.forEach((b) => all.push([b.off[0], b.y0, b.off[1], b.w + 2, b.y1 - b.y0, b.d + 2, 0]));
    const areas = all.map(([, , , sx, sy, sz]) => sx * sy * 2 + sz * sy * 2 + sx * sz);
    const cum = []; let tot = 0;
    areas.forEach((a) => { tot += a; cum.push(tot); });
    const rc = rng(31);
    for (let i = 0; i < n; i++) {
      const u = rc() * tot;
      let lo = 0, hi = cum.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < u) lo = m + 1; else hi = m; }
      const [cx, y0, cz, sx, sy, sz] = all[lo];
      const face = rc();
      let x, y, z;
      if (face < 0.2) { x = cx + (rc() - 0.5) * sx; y = y0 + sy; z = cz + (rc() - 0.5) * sz; }
      else if (face < 0.6) { x = cx + (rc() < 0.5 ? -0.5 : 0.5) * sx; y = y0 + rc() * sy; z = cz + (rc() - 0.5) * sz; }
      else { x = cx + (rc() - 0.5) * sx; y = y0 + rc() * sy; z = cz + (rc() < 0.5 ? -0.5 : 0.5) * sz; }
      G[i * 3] = x; G[i * 3 + 1] = y; G[i * 3 + 2] = z;
    }
    geo.attributes.aG.needsUpdate = true;
  }

  /** Simbolo davanti all'ultima inquadratura (ricalcolato se cambia la regia, es. rotazione del telefono). */
  function setSymbolTarget(pose, aspect) {
    const { pos, look, fov } = pose;
    const fwd = look.clone().sub(pos).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const D = 60;
    const vis = 2 * D * Math.tan((fov * Math.PI) / 360);
    const size = Math.min(vis * 0.34, vis * aspect * 0.62);
    const c = pos.clone().addScaledVector(fwd, D).addScaledVector(up, vis * (aspect < 0.8 ? 0.13 : 0.15));
    PU.uSymC.value.copy(c);
    const rs = rng(77);
    const { pos: sp, accent } = sampleSymbol(n, size, rs);
    for (let i = 0; i < n; i++) {
      const lx = sp[i * 3], ly = sp[i * 3 + 1], lz = sp[i * 3 + 2];
      H[i * 3] = c.x + right.x * lx + up.x * ly - fwd.x * lz;
      H[i * 3 + 1] = c.y + right.y * lx + up.y * ly - fwd.y * lz;
      H[i * 3 + 2] = c.z + right.z * lx + up.z * ly - fwd.z * lz;
      seed[i * 4 + 2] = accent[i];
    }
    geo.attributes.aH.needsUpdate = true;
    geo.attributes.aSeed.needsUpdate = true;
    return { center: c, size, right, up };
  }

  // linee del reticolo: collegano i nodi vicini, crescono dai nodi e poi collassano sulla griglia a terra
  const lp = [], ld = [], lg = [];
  const lr = rng(5150);
  for (let iz = 0; iz < NZ; iz++) for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) {
    const a = node(ix, iy, iz);
    const nb = [];
    if (ix < NX - 1) nb.push(node(ix + 1, iy, iz));
    if (iy < NY - 1) nb.push(node(ix, iy + 1, iz));
    if (iz < NZ - 1) nb.push(node(ix, iy, iz + 1));
    nb.forEach((b) => {
      const sd = lr();
      lp.push(...a, ...b); ld.push(a[0], 0.12, a[2], b[0], 0.12, b[2]);
      lg.push(0, sd, 1, sd);
    });
  }
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lgeo.setAttribute('aD', new THREE.Float32BufferAttribute(ld, 3));
  lgeo.setAttribute('aG', new THREE.Float32BufferAttribute(lg, 2));
  lgeo.setAttribute('aOther', new THREE.Float32BufferAttribute(lp.map((v, i) => lp[(Math.floor(i / 6) * 6) + ((i % 6) < 3 ? 3 + (i % 3) : (i % 3))]), 3));
  const LU = { uGrow: { value: 0 }, uCollapse: { value: 0 }, uOpacity: { value: 0 }, uFogDensity: PU.uFogDensity, uAccent: PU.uAccent };
  const lmat = new THREE.ShaderMaterial({
    uniforms: LU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */ `attribute vec3 aD; attribute vec2 aG; attribute vec3 aOther; uniform float uGrow; uniform float uCollapse; uniform float uFogDensity;
      varying float vA; varying float vT;
      void main(){
        float g = clamp((uGrow - aG.y * 0.55) / 0.45, 0.0, 1.0);
        g = g * g * (3.0 - 2.0 * g);
        // il vertice finale parte dal nodo iniziale e si estende verso il vicino
        vec3 start = aG.x > 0.5 ? aOther : position;
        vec3 p = aG.x > 0.5 ? mix(start, position, g) : position;
        vec3 startD = aD; // a terra le linee coincidono con la griglia principale
        float c = clamp((uCollapse - aG.y * 0.3) / 0.7, 0.0, 1.0);
        c = c * c * (3.0 - 2.0 * c);
        vec3 pd = aD;
        p = mix(p, pd, c);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float fog = 1.0 - exp(-pow(uFogDensity * (-mv.z), 2.0));
        vA = (1.0 - fog) * step(0.001, g);
        vT = aG.x;
      }`,
    fragmentShader: /* glsl */ `uniform float uOpacity; uniform vec3 uAccent; varying float vA; varying float vT;
      void main(){ vec3 c = mix(vec3(0.85, 0.88, 0.92), uAccent, vT * 0.35); float a = vA * uOpacity * (0.55 + 0.45 * vT); gl_FragColor = vec4(c * a, a); }`,
  });
  const latticeLines = new THREE.LineSegments(lgeo, lmat);
  latticeLines.frustumCulled = false;
  latticeLines.renderOrder = 4;
  latticeLines.name = 'reticolo';

  if (city) setCityTargets(city.boxes);
  const symbol = setSymbolTarget(finalPose, window.innerWidth / window.innerHeight);

  return { points, latticeLines, LU, setCityTargets, setSymbolTarget, symbol, dispose: () => { geo.dispose(); mat.dispose(); lgeo.dispose(); lmat.dispose(); } };
}

/** Polvere atmosferica: campo che avvolge la camera (wrap), deriva lenta, reagisce al puntatore. */
export function buildDust(profile) {
  const n = profile.dust;
  const r = rng(99);
  const pos = new Float32Array(n * 3), sd = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = r(); pos[i * 3 + 1] = r(); pos[i * 3 + 2] = r(); sd[i] = r(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(sd, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const U = {
    uCam: { value: new THREE.Vector3() }, uBox: { value: 70 }, uTime: { value: 0 }, uOpacity: { value: 0 },
    uScale: PU.uScale, uPointer: PU.uPointer, uForce: PU.uForce, uAspect: PU.uAspect, uColor: { value: new THREE.Color('#cfd4da') }, uSize: { value: 0.12 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */ `attribute float aS; uniform vec3 uCam; uniform float uBox; uniform float uTime; uniform float uScale; uniform float uSize;
      uniform vec2 uPointer; uniform float uForce; uniform float uAspect; varying float vA;
      void main(){
        vec3 drift = vec3(uTime * 0.6, sin(uTime * 0.1 + aS * 6.0) * 2.0, uTime * 0.25) * (0.4 + aS);
        vec3 p = mod(position * uBox + drift - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vec4 clip = projectionMatrix * mv; vec2 ndc = clip.xy / clip.w; vec2 dd = ndc - uPointer; dd.x *= uAspect;
        float r = length(dd); mv.xy += (dd / max(r, 1e-3)) * smoothstep(0.3, 0.0, r) * uForce * (-mv.z) * 0.12;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * (0.5 + aS) * uScale / max(-mv.z, 0.1), 0.0, 6.0);
        float edge = 1.0 - smoothstep(uBox * 0.3, uBox * 0.5, length(p - uCam));
        vA = edge * (0.3 + 0.7 * aS);
      }`,
    fragmentShader: /* glsl */ `uniform float uOpacity; uniform vec3 uColor; varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float a = exp(-dot(c,c) * 14.0) * vA * uOpacity; if (a < 0.01) discard; gl_FragColor = vec4(uColor * a, a); }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.name = 'polvere';
  return { points, U, dispose: () => { geo.dispose(); mat.dispose(); } };
}

/** Flussi urbani (cap. 07): particelle su traiettorie definite lungo le strade, nei due sensi. */
export function buildFlow(profile) {
  const n = profile.flow;
  const r = rng(17);
  const R = profile.cityRadius;
  const a = new Float32Array(n * 4), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = r.int(-Math.floor(R / 52), Math.floor(R / 52));
    const street = k * 52 - 26 + (r() < 0.5 ? -2.6 : 2.6);
    const axis = r() < 0.5 ? 0 : 1;
    const dir = r() < 0.5 ? -1 : 1;
    a[i * 4] = axis; a[i * 4 + 1] = street; a[i * 4 + 2] = dir * (8 + r() * 14); a[i * 4 + 3] = r();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aFlow', new THREE.BufferAttribute(a, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const U = { uTime: { value: 0 }, uOpacity: { value: 0 }, uR: { value: R }, uScale: PU.uScale, uAccent: PU.uAccent, uDissolve: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */ `attribute vec4 aFlow; uniform float uTime; uniform float uR; uniform float uScale; varying float vK; varying float vA;
      void main(){
        float L = uR * 2.0;
        float s = mod(aFlow.w * L + aFlow.z * uTime, L) - uR;
        vec3 p = aFlow.x < 0.5 ? vec3(s, 0.6, aFlow.y) : vec3(aFlow.y, 0.6, s);
        vK = step(0.0, aFlow.z);
        vA = 1.0 - smoothstep(uR * 0.7, uR, length(p.xz));
        if (max(abs(p.x), abs(p.z)) < 34.0) vA = 0.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(1.4 * uScale / max(-mv.z, 0.1), 1.0, 5.0);
      }`,
    fragmentShader: /* glsl */ `uniform float uOpacity; uniform vec3 uAccent; uniform float uDissolve; varying float vK; varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float a = exp(-dot(c,c) * 10.0) * uOpacity * vA * (1.0 - uDissolve);
        if (a < 0.01) discard; vec3 col = mix(uAccent, vec3(1.0, 0.95, 0.88), vK); gl_FragColor = vec4(col * a, a); }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.name = 'flussi';
  return { points, U, dispose: () => { geo.dispose(); mat.dispose(); } };
}
