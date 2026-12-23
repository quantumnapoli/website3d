// Mare condiviso tra shader e fisica: stesse onde di Gerstner in GLSL e in JavaScript,
// cosi' lo scafo galleggia davvero sull'onda che si vede.
import * as THREE from 'three';

// [direzione rispetto al vento (gradi), lunghezza d'onda (m), ripidita']
const ONDE = [[4, 41, 0.1], [-17, 25, 0.115], [27, 14.5, 0.12], [-38, 8.6, 0.12], [52, 5.1, 0.1]];
const G = 9.81;
export const onde = ONDE.map(([d, L, s]) => {
  const a = (d * Math.PI) / 180, k = (2 * Math.PI) / L;
  return { dx: Math.sin(a), dz: Math.cos(a), k, w: Math.sqrt(G * k), a: s / k * 0.62 };
});

export function altezza(x, z, t, out) {
  let y = 0, nx = 0, nz = 0;
  for (const o of onde) {
    const f = o.k * (o.dx * x + o.dz * z) - o.w * t;
    y += o.a * Math.sin(f);
    const c = o.a * o.k * Math.cos(f);
    nx += o.dx * c; nz += o.dz * c;
  }
  out.y = y; out.nx = nx; out.nz = nz;
  return out;
}

export const GLSL_ONDE = `
const int NO = ${onde.length};
uniform vec4 uOnda[${onde.length}];   // dx, dz, k, a
uniform float uFreq[${onde.length}];
void onda(vec2 q, float t, float dist, out vec3 d, out vec3 n, out float piega){
  d = vec3(0.); vec3 s = vec3(0.); piega = 0.;
  for(int i=0;i<NO;i++){
    vec4 o = uOnda[i];
    float vis = 1. - smoothstep(28., 75., dist * o.z);   // le onde corte spariscono prima, niente sfarfallio
    float f = o.z * dot(o.xy, q) - uFreq[i] * t;
    float A = o.w * vis, c = cos(f), sn = sin(f);
    d.y += A * sn;
    d.xz += o.xy * A * c * 1.25;
    s.xz += o.xy * A * o.z * c;
    piega += A * o.z * sn;
  }
  n = normalize(vec3(-s.x, 1., -s.z));
}`;

export const uniOnde = () => ({
  uOnda: { value: onde.map((o) => new THREE.Vector4(o.dx, o.dz, o.k, o.a)) },
  uFreq: { value: onde.map((o) => o.w) },
});

// Texture 256x256 ripetibile: RG pendenza delle increspature, B rumore morbido, A trina di schiuma.
export function textureMare() {
  const N = 256, dati = new Uint8Array(N * N * 4);
  let sem = 7; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
  const on = [];
  for (let i = 0; i < 44; i++) {
    const f = 2 + Math.floor(Math.pow(rnd(), 1.6) * 24), a = rnd() * Math.PI * 2;
    const kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), m = Math.hypot(kx, ky) || 1;
    on.push([kx, ky, 1 / Math.pow(m, 1.05), rnd() * 6.283]);
  }
  const C = [9, 17], punti = C.map((c) => Array.from({ length: c * c * 2 }, rnd));
  const T = 2 * Math.PI / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0, b = 0;
    for (let i = 0; i < on.length; i++) {
      const o = on[i], f = (o[0] * x + o[1] * y) * T + o[3], c = Math.cos(f) * o[2];
      dx += c * o[0]; dy += c * o[1];
      if (i % 3 === 0 && o[0] * o[0] + o[1] * o[1] < 90) b += Math.sin(f) * o[2];
    }
    let trina = 0;
    for (let l = 0; l < 2; l++) {
      const c = C[l], u = x / N * c, v = y / N * c, iu = Math.floor(u), iv = Math.floor(v);
      let f1 = 9, f2 = 9;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const k = (((iv + j + c) % c) * c + ((iu + i + c) % c)) * 2;
        const e = Math.hypot(iu + i + punti[l][k] - u, iv + j + punti[l][k + 1] - v);
        if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e;
      }
      trina += Math.pow(Math.max(0, 1 - (f2 - f1) * (l ? 1.6 : 2.1)), 2) * (l ? 0.5 : 0.6);
    }
    const p = (y * N + x) * 4;
    dati[p] = 127.5 + dx * 9; dati[p + 1] = 127.5 + dy * 9;
    dati[p + 2] = Math.max(0, Math.min(255, 127.5 + b * 95)); dati[p + 3] = Math.min(255, trina * 235);
  }
  const t = new THREE.DataTexture(dati, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

const c = (h) => new THREE.Color(h);
export const SOLE = new THREE.Vector3();
{ const az = (25 * Math.PI) / 180, el = (33 * Math.PI) / 180; SOLE.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
export const uniCielo = (tex) => ({
  uSole: { value: SOLE }, uTex: { value: tex }, uT: { value: 0 },
  uZenit: { value: c('#1f6fb8') }, uMedio: { value: c('#6fb1de') }, uOrizz: { value: c('#d3e7ee') },
});
export const GLSL_CIELO = `
uniform vec3 uSole, uZenit, uMedio, uOrizz; uniform sampler2D uTex; uniform float uT;
vec3 cielo(vec3 d, float nubi){
  float h = max(d.y, 0.);
  vec3 col = mix(uOrizz, uMedio, 1. - exp(-h * 7.));
  col = mix(col, uZenit, smoothstep(.12, .85, h));
  float s = max(dot(d, uSole), 0.);
  col += vec3(1., .93, .78) * (pow(s, 6.) * .10 + pow(s, 60.) * .25);
  if(nubi > 0.){
    vec2 p = d.xz / (h + .16);
    float n = texture2D(uTex, p * .055 + uT * .0006).b * .62 + texture2D(uTex, p * .17 - uT * .0009).b * .28 + texture2D(uTex, p * .52).b * .12;
    float m = smoothstep(.56, .78, n) * smoothstep(.02, .10, h) * (1. - smoothstep(.45, .8, h));
    col = mix(col, vec3(1.0, .99, .97) * (.86 + .2 * s), m * .62 * nubi);
  }
  return col;
}`;
