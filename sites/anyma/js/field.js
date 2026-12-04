// Un solo sistema di particelle che cambia figura sette volte. Ogni figura è un attributo (posizioni precalcolate
// con seme fisso); il vertex shader le concatena con uStage 0 → 5 e un ritardo per particella, così il passaggio
// è un volo organico e reversibile, deciso solo dallo scroll.
//   0 polvere orbitale · 1 griglia della cupola · 2 albero di ÆDEN · 3 globo a punti (terre e confini reali)
//   · 4 tasto play (scena Watch) · 5 onda sonora · 6 collasso nel nucleo
// Interazioni: onda d'urto dal nucleo cliccato (uShock), fioritura dell'albero (uBloom), corda dell'onda sonora
// tirata dal puntatore (uPull) e pizzicata al clic (uPluck).
import * as THREE from 'three';
import { rng } from './glsl.js';
import { STEP, BITS, TONES } from './world-dots.js';

export const DOME_R = 11.4;
export const GLOBE_R = 4.2;
export const FRUIT = new THREE.Vector3(0, 1.55, 0.7);

/** Latitudine/longitudine → punto sulla sfera (stessa convenzione delle texture equirettangolari di Three.js). */
export function latLon(lat, lon, r, out = new THREE.Vector3()) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const th = THREE.MathUtils.degToRad(lon + 180);
  return out.set(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}

const gauss = (R) => { let s = 0; for (let i = 0; i < 4; i++) s += R(); return (s - 2) / 1.15; };

function dust(N, R) {
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    let x, y, z;
    if (R() < 0.72) {
      // disco di accrescimento attorno al nucleo
      const r = 1.9 + Math.pow(R(), 1.7) * 6.5;
      const t = R() * Math.PI * 2;
      x = Math.cos(t) * r; z = Math.sin(t) * r; y = gauss(R) * (0.06 + r * 0.035);
    } else {
      const v = new THREE.Vector3(gauss(R), gauss(R), gauss(R)).normalize().multiplyScalar(2.2 + Math.pow(R(), 0.8) * 7.5);
      x = v.x; y = v.y; z = v.z;
    }
    a.set([x, y, z], i * 3);
  }
  return a;
}

function dome(N, R) {
  // reticolo di "pixel" LED: anelli di latitudine con passo costante, densi verso l'alto
  const cells = [];
  const rings = 46;
  for (let k = 0; k < rings; k++) {
    const lat = -0.32 + (k / (rings - 1)) * (Math.PI / 2 - 0.36);
    const n = Math.max(6, Math.round(210 * Math.cos(lat)));
    for (let j = 0; j < n; j++) {
      const lon = (j / n) * Math.PI * 2 + (k % 2) * (Math.PI / n);
      cells.push([Math.cos(lat) * Math.sin(lon) * DOME_R, Math.sin(lat) * DOME_R, -Math.cos(lat) * Math.cos(lon) * DOME_R]);
    }
  }
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const c = cells[Math.floor(R() * cells.length)];
    a.set([c[0] + gauss(R) * 0.03, c[1] + gauss(R) * 0.03, c[2] + gauss(R) * 0.03], i * 3);
  }
  return a;
}

function tree(N, R) {
  const segs = [], tips = [], roots = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Vector3();
  function grow(start, dir, len, th, depth, list) {
    const end = start.clone().addScaledVector(dir, len);
    list.push({ a: start, b: end, th });
    if (depth === 0) { if (list === segs) tips.push(end); return; }
    const kids = depth > 4 ? 2 : 3;
    const spin = R() * Math.PI * 2;
    for (let k = 0; k < kids; k++) {
      const axis = tmp.set(Math.cos(spin + (k / kids) * Math.PI * 2), 0, Math.sin(spin + (k / kids) * Math.PI * 2)).cross(dir).normalize();
      const ang = (0.42 + R() * 0.38) * (list === roots ? 1.2 : 1);
      const nd = dir.clone().applyAxisAngle(axis, ang);
      if (list === segs) nd.addScaledVector(up, 0.28).normalize();
      else nd.addScaledVector(up, -0.2).normalize();
      grow(end, nd, len * (0.7 + R() * 0.12), th * 0.66, depth - 1, list);
    }
  }
  const base = new THREE.Vector3(0, -4.1, 0);
  grow(base, up.clone(), 2.5, 1, 7, segs);
  grow(base, new THREE.Vector3(0.3, -1, 0.1).normalize(), 0.9, 0.6, 3, roots);
  grow(base, new THREE.Vector3(-0.35, -1, -0.2).normalize(), 0.8, 0.6, 3, roots);
  // normalizza: chioma larga ~9 unità, base a −4.1
  const box = new THREE.Box3();
  segs.forEach((s) => { box.expandByPoint(s.a); box.expandByPoint(s.b); });
  const size = box.getSize(new THREE.Vector3());
  const k = Math.min(9.2 / Math.max(size.x, size.z), 9 / size.y);
  // i segmenti condividono i vettori (la fine del padre è l'inizio del figlio): si scala ogni punto una volta sola
  const pts = new Set();
  [...segs, ...roots].forEach((s) => { pts.add(s.a); pts.add(s.b); });
  const origin = base.clone();
  pts.forEach((v) => v.sub(origin).multiplyScalar(k).add(origin));

  const pick = (list) => {
    const w = list.map((s) => s.a.distanceTo(s.b) * (0.4 + s.th));
    const sum = w.reduce((x, y) => x + y, 0);
    let r = R() * sum, i = 0;
    while (r > w[i] && i < w.length - 1) r -= w[i++];
    return list[i];
  };
  const a = new Float32Array(N * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const q = R();
    if (q < 0.5) {
      const s = pick(segs); v.lerpVectors(s.a, s.b, R());
      const rad = 0.16 * s.th * k;
      v.x += gauss(R) * rad; v.y += gauss(R) * rad * 0.5; v.z += gauss(R) * rad;
    } else if (q < 0.93) {
      const t = tips[Math.floor(R() * tips.length)];
      v.set(t.x + gauss(R) * 0.32, t.y + gauss(R) * 0.26, t.z + gauss(R) * 0.32);
    } else {
      const s = pick(roots); v.lerpVectors(s.a, s.b, R());
      v.x += gauss(R) * 0.05; v.z += gauss(R) * 0.05;
    }
    a.set([v.x, v.y, v.z], i * 3);
  }
  return a;
}

/** Punti delle terre emerse decodificati dalla maschera (vedi world-dots.js): [lat, lon, tono 0..3] per punto. */
function worldDots() {
  const dec = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const bits = dec(BITS), tones = dec(TONES);
  const out = [];
  const NR = Math.round(180 / STEP);
  let i = 0, k = 0;
  for (let r = 0; r < NR; r++) {
    const lat = -90 + (r + 0.5) * STEP;
    const nc = Math.max(1, Math.round(360 * Math.cos(lat * Math.PI / 180) / STEP));
    for (let j = 0; j < nc; j++, i++) {
      if ((bits[i >> 3] >> (i & 7)) & 1) {
        out.push(lat, -180 + (j + 0.5) * 360 / nc, (tones[k >> 2] >> ((k & 3) * 2)) & 3);
        k++;
      }
    }
  }
  return out;
}

// globo: i continenti a punti (file regolari, paesi separati da un filo scuro); le particelle che avanzano
// si addensano sulle città del tour. tone: 1..4 tono del paese, 0 città.
function globe(N, R, cities, tone) {
  const a = new Float32Array(N * 3);
  const v = new THREE.Vector3();
  const land = worldDots();
  const L = land.length / 3;
  const use = Math.min(L, Math.floor(N * 0.88));
  for (let i = 0; i < use; i++) {
    const q = Math.floor(i * L / use) * 3;
    latLon(land[q], land[q + 1], GLOBE_R, v);
    a.set([v.x, v.y, v.z], i * 3);
    tone[i] = 1 + land[q + 2];
  }
  for (let i = use; i < N; i++) {
    const c = cities[Math.floor(R() * cities.length)];
    latLon(c.lat + gauss(R) * 1.1, c.lon + gauss(R) * 1.1, GLOBE_R * 1.004, v);
    a.set([v.x, v.y, v.z], i * 3);
    tone[i] = 0;
  }
  return a;
}

function wave(N, R) {
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = R() * Math.PI * 2;
    const r = 3.3 + gauss(R) * 0.16 + (R() < 0.18 ? 0.9 + R() * 1.6 : 0);
    a.set([Math.cos(t) * r, Math.sin(t) * r, gauss(R) * 0.18], i * 3);
  }
  return a;
}

// tasto play: un anello doppio e un triangolo pieno (spostato a destra del baricentro, come nei player veri),
// più un velo di polvere attorno. Nel piano xy, rivolto alla camera.
export const PLAY_R = 3.0;
function play(N, R) {
  const a = new Float32Array(N * 3);
  const A = [-0.95, 1.35], B = [-0.95, -1.35], C = [1.5, 0];
  for (let i = 0; i < N; i++) {
    const q = R();
    let x, y, z = gauss(R) * 0.05;
    if (q < 0.4) {
      const t = R() * Math.PI * 2;
      const r = (R() < 0.75 ? PLAY_R : PLAY_R * 1.13) + gauss(R) * 0.025;
      x = Math.cos(t) * r; y = Math.sin(t) * r;
    } else if (q < 0.9) {
      // punto uniforme nel triangolo, più denso sul bordo
      let u = R(), v = R();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      if (R() < 0.35) { const e = Math.floor(R() * 3); if (e === 0) v = 0; else if (e === 1) u = 0; else v = 1 - u; }
      x = A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * v;
      y = A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * v;
    } else {
      const t = R() * Math.PI * 2;
      const r = PLAY_R * (0.2 + R() * 1.6);
      x = Math.cos(t) * r; y = Math.sin(t) * r; z = gauss(R) * 0.6;
    }
    a.set([x, y, z], i * 3);
  }
  return a;
}

function collapse(N, R) {
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3(gauss(R), gauss(R), gauss(R)).normalize().multiplyScalar(0.05 + R() * 0.25);
    a.set([v.x, v.y, v.z], i * 3);
  }
  return a;
}

export function createField({ count = 18000, cities = [] } = {}) {
  const R = rng(7);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(dust(count, R), 3));
  g.setAttribute('aB', new THREE.BufferAttribute(dome(count, R), 3));
  g.setAttribute('aC', new THREE.BufferAttribute(tree(count, R), 3));
  const tone = new Float32Array(count);
  g.setAttribute('aD', new THREE.BufferAttribute(globe(count, R, cities, tone), 3));
  g.setAttribute('aG', new THREE.BufferAttribute(tone, 1));
  g.setAttribute('aP', new THREE.BufferAttribute(play(count, R), 3));
  g.setAttribute('aE', new THREE.BufferAttribute(wave(count, R), 3));
  g.setAttribute('aF', new THREE.BufferAttribute(collapse(count, R), 3));
  const rnd = new Float32Array(count * 4);
  for (let i = 0; i < rnd.length; i++) rnd[i] = R();
  g.setAttribute('aR', new THREE.BufferAttribute(rnd, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);

  const u = {
    uNear: { value: 1 },
    uTime: { value: 0 }, uStage: { value: 0 }, uIntro: { value: 0 }, uBurst: { value: 0 }, uPush: { value: new THREE.Vector4(0, 0, 0, 0) },
    uPlayHot: { value: 0 }, uPlayKick: { value: 0 },
    uShock: { value: new THREE.Vector4(0, 0, 0, 99) }, uBloom: { value: 99 },
    uPull: { value: new THREE.Vector4(0, 0, 0, 0) }, uPluck: { value: new THREE.Vector4(0, 99, 0, 0) },
    uPix: { value: 1 }, uSize: { value: 62 }, uWave: { value: 0 }, uBright: { value: 1 },
    uGlobeRot: { value: 0 }, uGlobeTilt: { value: 0.32 }, uFruit: { value: FRUIT.clone() },
    uCols: { value: ['#9fb3c8', '#6fcaff', '#7ee8d6', '#8fd6ff', '#bfe6ff', '#cfe9ff', '#ffffff'].map((c) => new THREE.Color(c)) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uTime, uStage, uIntro, uPix, uSize, uWave, uGlobeRot, uGlobeTilt, uBright, uNear, uBurst, uPlayHot, uPlayKick, uBloom;
      uniform vec4 uPush, uShock, uPull, uPluck;
      uniform vec3 uFruit;
      uniform vec3 uCols[7];
      attribute vec3 aB, aC, aD, aP, aE, aF;
      attribute vec4 aR;
      attribute float aG;
      varying vec3 vCol;
      varying float vA;
      float st(float s, float r){ return smoothstep(0.0, 1.0, clamp(s * 1.45 - r * 0.45, 0.0, 1.0)); }
      vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
      void main(){
        float t = uTime;
        // 0 · polvere: orbita kepleriana, si apre dal punto all'intro
        vec3 A = position;
        float rr = length(A.xz);
        A.xz = rot(A.xz, t * 0.55 / (0.6 + rr * 0.45) + (1.0 - uIntro) * 3.0);
        A *= mix(0.02, 1.0, uIntro);
        // 1 · cupola: i pixel respirano
        vec3 B = aB * (1.0 + sin(t * 1.4 + aR.x * 30.0) * 0.004);
        // 2 · albero: oscilla piano, più in alto più si muove
        vec3 C = aC;
        float hgt = clamp((C.y + 4.1) / 9.0, 0.0, 1.0);
        C.x += sin(t * 0.7 + C.y * 0.5 + aR.z * 2.0) * 0.07 * hgt * hgt;
        C.z += cos(t * 0.6 + C.x * 0.4) * 0.05 * hgt * hgt;
        // fioritura (clic sull'albero): un'onda di luce sale dalle radici alla chioma; le particelle della chioma
        // si staccano come petali, scendono girando nel vento e dopo qualche secondo tornano al loro ramo
        float bloomFront = uBloom * 0.85;
        float bloomLit = exp(-pow(hgt - bloomFront, 2.0) * 60.0) * step(uBloom, 3.0);
        if (uBloom < 6.0 && aR.x > 0.78 && hgt > 0.5) {
          float lt = max(0.0, uBloom - hgt * 1.18);
          float pk = smoothstep(0.0, 0.5, lt) * (1.0 - smoothstep(3.2, 5.2, lt));
          vec3 drift = vec3(sin(aR.z * 40.0 + lt * 1.3) * 0.9 + lt * 0.45, -lt * 0.85 + sin(lt * 2.0 + aR.w * 9.0) * 0.25, cos(aR.w * 33.0 + lt * 1.1) * 0.9);
          C += drift * pk * (0.6 + aR.y * 0.8);
        }
        // 3 · globo: inclinazione + rotazione (identiche al gruppo dei marcatori)
        vec3 D = aD;
        D.xz = rot(D.xz, -uGlobeRot);
        D.yz = rot(D.yz, uGlobeTilt);
        // 4 · tasto play: l'anello gira piano; al passaggio si allarga e il triangolo vibra, al clic esplode e si ricompone
        vec3 P = aP;
        float pr = length(P.xy);
        float onRing = step(${(PLAY_R * 0.92).toFixed(3)}, pr) * step(pr, ${(PLAY_R * 1.25).toFixed(3)});
        P.xy = rot(P.xy, onRing * t * 0.12);
        P.xy *= 1.0 + uPlayHot * (onRing * 0.06 + (1.0 - onRing) * 0.04 * sin(t * 9.0 + aR.x * 20.0));
        P += normalize(P + vec3(1e-3)) * uPlayKick * (0.6 + aR.y * 2.4);
        P.z += uPlayHot * sin(t * 3.0 + pr * 2.0) * 0.12;
        // 5 · onda sonora: l'anello pulsa
        float ang = atan(aE.y, aE.x);
        float rad = length(aE.xy);
        rad += (sin(ang * 6.0 + t * 2.2) * 0.26 + sin(ang * 15.0 - t * 3.6) * 0.08) * uWave * (0.5 + aR.x);
        // corda: il puntatore vicino all'anello lo tira verso di sé (uPull: angolo, spostamento radiale)
        float dPull = atan(sin(ang - uPull.x), cos(ang - uPull.x));
        rad += uPull.y * exp(-dPull * dPull * 7.0);
        // pizzico: due onde partono dal punto toccato e corrono in versi opposti lungo l'anello, smorzandosi
        float dPl = abs(atan(sin(ang - uPluck.x), cos(ang - uPluck.x)));
        float plF = uPluck.y * 2.6;
        float plW = sin((dPl - plF) * 14.0) * exp(-pow(dPl - plF, 2.0) * 9.0) * exp(-uPluck.y * 1.3) * uPluck.z;
        rad += plW * 0.55;
        vec3 E = vec3(cos(ang) * rad, sin(ang) * rad, aE.z + plW * 0.4);
        // 6 · collasso nel nucleo
        vec3 F = aF;

        float s = uStage;
        float k1 = st(s, aR.y), k2 = st(s - 1.0, aR.y), k3 = st(s - 2.0, aR.y), kp = st(s - 3.0, aR.y), k4 = st(s - 4.0, aR.y), k5 = st(s - 5.0, aR.w);
        vec3 p = mix(A, B, k1); p = mix(p, C, k2); p = mix(p, D, k3); p = mix(p, P, kp); p = mix(p, E, k4); p = mix(p, F, k5);
        // durante il volo le particelle si avvolgono a spirale (curl semplice)
        float fly = k1 * (1.0 - k1) + k2 * (1.0 - k2) + k3 * (1.0 - k3) + kp * (1.0 - kp) + k4 * (1.0 - k4) + k5 * (1.0 - k5);
        vec3 sw = vec3(sin(aR.z * 31.0 + t * 0.9 + p.y * 0.3), cos(aR.w * 27.0 + t * 0.7 + p.x * 0.3), sin(aR.x * 23.0 - t * 0.8 + p.z * 0.3));
        p += sw * fly * 2.6;
        // punto di luce finale: il nucleo si apre a nebulosa (uBurst) e le particelle fuggono dal puntatore (uPush)
        if (uBurst > 0.001 || uPush.w > 0.001) {
          vec3 fd = normalize(aF + vec3(1e-4));
          p += fd * k5 * uBurst * (0.5 + aR.x * 2.6);
          p += k5 * uBurst * 0.45 * vec3(sin(aR.z * 40.0 + t * 3.0), cos(aR.w * 37.0 + t * 2.6), sin(aR.x * 29.0 - t * 2.2));
          vec3 dp = p - uPush.xyz;
          float dd = length(dp);
          p += k5 * uPush.w * (dp / max(dd, 1e-3)) * exp(-dd * dd * 2.2) * 0.9;
        }
        // onda d'urto dal nucleo cliccato: un guscio che si allarga e spinge via le particelle, poi tornano
        float shock = 0.0;
        if (uShock.w < 4.0) {
          vec3 sd = p - uShock.xyz;
          float sl = length(sd);
          float front = uShock.w * 7.5;
          shock = exp(-pow(sl - front, 2.0) * 0.9) * exp(-uShock.w * 1.1);
          p += (sd / max(sl, 1e-3)) * shock * (0.9 + aR.y * 1.4);
        }

        vec3 col = mix(uCols[0], uCols[1], k1); col = mix(col, uCols[2], k2); col = mix(col, uCols[3], k3); col = mix(col, uCols[4], kp); col = mix(col, uCols[5], k4); col = mix(col, uCols[6], k5);
        col *= 1.0 + kp * (1.0 - k4) * uPlayHot * 0.5;
        col += vec3(0.75, 1.0, 0.95) * bloomLit * k2 * (1.0 - k3) * 1.6;
        col += vec3(0.7, 0.9, 1.0) * shock * 1.4;
        col += vec3(0.6, 0.85, 1.0) * k4 * (1.0 - k5) * (abs(plW) * 2.5 + abs(uPull.y) * exp(-dPull * dPull * 7.0) * 1.5);
        // globo: tono per paese (confinanti diversi), città quasi bianche
        float gw = k3 * (1.0 - kp);
        vec3 tc = aG < 0.5 ? vec3(0.95, 0.98, 1.0) : aG < 1.5 ? vec3(0.56, 0.84, 1.0) : aG < 2.5 ? vec3(0.33, 0.66, 1.0) : aG < 3.5 ? vec3(0.8, 0.9, 1.0) : vec3(0.42, 0.84, 0.9);
        col = mix(col, tc, gw * 0.9);
        float size = mix(1.0, 1.25, k1); size = mix(size, 1.25, k2); size = mix(size, 1.0, k3); size = mix(size, 1.1, kp); size = mix(size, 1.15, k4); size = mix(size, 1.4, k5);
        // poche particelle più luminose: scintille
        float spark = step(0.965, aR.x);
        col = mix(col, vec3(1.0), spark * 0.6 * (1.0 - gw));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = -mv.z;
        gl_PointSize = uSize * uPix * size * mix(0.45 + aR.w * 0.9 + spark * 1.2, aG < 0.5 ? 0.95 + aR.w * 0.6 : 1.05, gw) / max(dist, 0.1);
        vA = smoothstep(0.25 * uNear, 1.6 * uNear, dist) * (0.55 + aR.z * 0.45) * uBright * (0.35 + 0.65 * uIntro);
        // l'emisfero nascosto del globo si spegne quasi del tutto: si legge solo la faccia rivolta alla camera
        vec3 wp = (modelMatrix * vec4(p, 1.0)).xyz;
        vec3 gc = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float facing = dot(normalize(wp - gc), normalize(cameraPosition - wp));
        vA *= mix(1.0, 0.1, gw * smoothstep(0.08, -0.12, facing)) * (1.0 + 0.5 * gw);
        vCol = col;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol;
      varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        gl_FragColor = vec4(vCol * a * vA, a * vA);
      }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.userData.u = u;
  return pts;
}

/** Stelle lontane: terzo piano di parallasse, quasi fermo. */
export function createStars(count = 1600) {
  const R = rng(99);
  const g = new THREE.BufferGeometry();
  const a = new Float32Array(count * 3);
  const s = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3(gauss(R), gauss(R), gauss(R)).normalize().multiplyScalar(45 + R() * 50);
    a.set([v.x, v.y, v.z], i * 3);
    s[i] = R();
  }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const u = { uPix: { value: 1 }, uTime: { value: 0 }, uOp: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `uniform float uPix, uTime; attribute float aS; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = uPix * (1.0 + aS * 2.2); vA = 0.25 + 0.75 * (0.5 + 0.5 * sin(uTime * (0.4 + aS) + aS * 40.0)); }`,
    fragmentShader: `uniform float uOp; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d);
        gl_FragColor = vec4(vec3(0.75, 0.84, 0.95) * a * vA * uOp * 0.7, a); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.userData.u = u;
  return pts;
}
