// Asfalto, cordoli, prato e corsia dei box: materiali PBR di three con dentro il nostro shader.
// Danno: rilievo della ghiaia e dei fili d'erba, traiettoria gommata, righe consumate, pozzanghere con gli anelli della
// pioggia, neve ai bordi e solchi delle ruote, luce delle 14 torri, fasci dei fari delle auto, riflessi planari veri.
import * as THREE from 'three';
import { G } from './globals.js';
import { ROAD_W, WALL_LAT, PIT, pointAt } from '../track-data.js';

export const KERB = 1.3;
export const NO_REFLECT = 2;           // livello degli oggetti che non finiscono nei riflessi
const loader = new THREE.TextureLoader();
function tile(url, aniso) {
  const t = loader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = THREE.NoColorSpace;
  return t;
}

export const surfaceUniforms = {
  uG: { value: G },
  uLamps: { value: new Float32Array(14 * 4) },          // x, z, forza, -
  uCars: { value: new Float32Array(16).fill(1e5) },     // x, z, direzione (quattro auto)
  uBrake: { value: new THREE.Vector4() },
  uReflect: { value: null }, uReflectM: { value: new THREE.Matrix4() }, uReflectK: { value: 0 },
  uPads: { value: new Float32Array([-1, 0, 0, 0]) },    // s, tempo dall'ultimo tocco rosso/blu, attivi
  uAsphalt: { value: null }, uGrassT: { value: null },
};

const HEAD = /* glsl */`
  varying vec3 vP; varying vec4 vT;
  uniform vec4 uLamps[14]; uniform vec4 uCars[4]; uniform vec4 uBrake; uniform vec4 uPads;
  uniform sampler2D uReflect; uniform mat4 uReflectM; uniform float uReflectK; uniform sampler2D uAsphalt, uGrassT;
  float tbGloss = 0.; float tbPud = 0.; vec3 tbN = vec3(0., 1., 0.); vec3 tbGlow = vec3(0.);
  // anelli delle gocce: due griglie sfalsate
  vec2 ripple(vec2 p, float t) {
    vec2 o = vec2(0.);
    for (int k = 0; k < 2; k++) {
      vec2 q = p * (k == 0 ? 2.6 : 3.7) + float(k) * 7.3; vec2 id = floor(q), f = fract(q) - .5;
      float h = tbHash(id + float(k) * 31.); float a = fract(t * 1.3 + h);
      vec2 d = f - (vec2(h, tbHash(id + 5.)) - .5) * .5; float r = length(d);
      o += d / max(r, .02) * sin((r - a * .5) * 46.) * exp(-abs(r - a * .5) * 24.) * (1. - a);
    }
    return o;
  }
  vec3 lampsAt(vec3 w, vec3 n, vec3 v, float rough, out vec3 spec) {
    float k = tbMat(w).w; vec3 L = vec3(0.); spec = vec3(0.);
    if (k > .01) {
      float a2 = max(rough * rough, .004); a2 *= a2;
      for (int i = 0; i < 14; i++) {
        vec3 d = vec3(uLamps[i].x, 30., uLamps[i].y) - w; float q = dot(d.xz, d.xz) / 4200.;
        float e = uLamps[i].z / (1. + q * q * .6 + q * .9);
        if (e < .004) continue;
        vec3 l = normalize(d); L += vec3(1., .91, .76) * e * max(dot(n, l), 0.) * 2.3;
        vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.); float dn = nh * nh * (a2 - 1.) + 1.;
        spec += vec3(1., .91, .76) * e * min(a2 / (3.14 * dn * dn) * .25 * (.03 + pow(1. - max(dot(v, h), 0.), 5.)), 40.) * max(dot(n, l), 0.);
      }
      L *= k; spec *= k * 3.;
    }
    // fari delle auto: due fasci davanti, il rosso dei fanali dietro
    for (int i = 0; i < 4; i++) {
      vec2 d = w.xz - uCars[i].xy; if (dot(d, d) > 5000.) continue;
      vec2 f = uCars[i].zw; float ah = dot(d, f), sd = dot(d, vec2(f.y, -f.x));
      float c = smoothstep(1.6, 7., ah) / (1. + pow(max(ah - 6., 0.) / 17., 2.));
      float b = exp(-pow((sd - .6) / (.65 + ah * .13), 2.)) + exp(-pow((sd + .6) / (.65 + ah * .13), 2.));
      L += vec3(1., .93, .80) * c * b * mix(1.25, .35, smoothstep(1., 4., uG[10].w * 0. + dot(uG[10].rgb, vec3(1.)) * uG[9].w * 2.));
      float bk = smoothstep(-9., -2., ah) * smoothstep(-1.3, -2.4, ah) * exp(-pow(sd / (1.1 - ah * .12), 2.));
      L += vec3(1., .04, .06) * bk * (.22 + uBrake[i] * .95);
    }
    return L;
  }`;

const VERT = (sh) => {
  sh.vertexShader = 'attribute vec4 aT; varying vec4 vT; varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vP = (modelMatrix * vec4(position, 1.)).xyz;');
};

// prato, comune alla banchina e al terreno
const GRASS = /* glsl */`
  vec3 grassAt(vec3 w, vec4 M, float dist, out vec3 nn, out float rg) {
    vec3 a = texture2D(uGrassT, w.xz / 2.1).rgb, b = texture2D(uGrassT, w.zx / 7.3 + .37).rgb;
    float macro = tbFbm(w.xz * .035), dry = smoothstep(.42, .72, tbNoise(w.xz * .11 + 4.));
    float stripe = smoothstep(.46, .54, abs(fract(w.x / 14. + .03 * sin(w.z * .04)) * 2. - 1.));
    float near = 1. - smoothstep(12., 60., dist);
    nn = normalize(vec3((a.xy - .5) * 1.7 * near + (b.xy - .5) * .8, 1.).xzy);
    vec3 g = mix(uG[19].rgb, uG[16].rgb, tbMask(w));
    float t = mix(b.b, a.b, .35 + .4 * near);
    vec3 c = g * (.28 + 1.65 * t) * (.72 + .5 * macro) * mix(.86, 1.12, stripe);
    c = mix(c, c * vec3(1.35, 1.12, .75), dry * .5 * (1. - M.y));
    rg = .92;
    if (M.y > .01) { // neve: riempie dove l'erba è bassa
      float s = smoothstep(.62, .3, t - macro * .35 + .1) * M.y; s = max(s, M.y * .72 * (.6 + .4 * macro));
      c = mix(c, vec3(.60, .66, .74) * (.86 + .2 * b.b), s); rg = mix(rg, .7, s); nn = normalize(mix(nn, vec3(0., 1., 0.), s * .6));
    }
    c *= mix(1., .62, M.x * .8); rg = mix(rg, .55, M.x);
    return c;
  }`;

const ROAD_MAP = /* glsl */`
  #include <map_fragment>
  vec4 M = tbMat(vP); float dist = distance(vP, gCam);
  float s = vT.x, lat = vT.y, kerbK = vT.z, a = abs(lat);
  float rg = .86; vec3 col; float roadK = 1. - smoothstep(HALF + 1.28, HALF + 1.34, a);
  vec2 p = vP.xz;
  if (roadK > .001) {
    vec3 t1 = texture2D(uAsphalt, p / 1.7).rgb, t2 = texture2D(uAsphalt, (p.yx + 3.7) / 6.1).rgb;
    float nr = 1. - smoothstep(10., 55., dist);
    vec2 bump = (t1.xy - .5) * 1.5 * nr + (t2.xy - .5) * .45;
    float macro = tbFbm(p * .06), patchy = tbNoise(p * .33);
    float tone = mix(t2.b, t1.b, .55);
    col = vec3(.062, .063, .068) * (.35 + 1.45 * tone) * (.75 + .5 * macro);
    // rappezzi, giunto di stesa al centro, gomma lungo la traiettoria
    float seg = floor(s / 37.); float pt = step(.72, tbHash(vec2(seg, floor(lat / 3.3)))); col *= 1. - .22 * pt; rg -= .08 * pt;
    float seam = 1. - smoothstep(.02, .07, abs(lat + sin(s * .05) * .1)); col *= 1. - .4 * seam;
    float rub = exp(-pow((abs(lat - sin(s * .011) * 1.5) - 1.05) / .75, 2.)) * (.5 + .5 * tbNoise(vec2(s * .03, lat)));
    col *= 1. - .42 * rub; rg -= .16 * rub;
    // righe ai bordi, consumate
    float wear = smoothstep(.25, .6, tbNoise(p * 2.1) * .6 + t1.b * .5);
    float edge = smoothstep(HALF - .40, HALF - .36, a) * (1. - smoothstep(HALF - .07, HALF - .03, a));
    vec3 paintC = vec3(.62, .61, .57);
    float paint = edge * mix(.55, 1., wear);
    // traguardo a scacchi e caselle della griglia
    float sl = mod(s, LEN);
    if (sl < 2.6 && a < HALF) { col = mix(col, vec3(.018), .9 * wear); paint = max(paint, mod(floor(sl / .65) + floor((lat + 20.) / .65), 2.) * mix(.7, 1., wear)); }
    for (int k = 0; k < 4; k++) {
      float gs = LEN - 9. - float(k) * 9., gl = (k == 0 || k == 2) ? 3.2 : -3.2, dl = abs(lat - gl);
      float fr = (1. - smoothstep(.08, .12, abs(sl - gs))) * step(dl, 1.6);
      float sd = (1. - smoothstep(.06, .1, abs(dl - 1.6))) * step(gs - 2.2, sl) * step(sl, gs);
      paint = max(paint, max(fr, sd) * mix(.6, 1., wear));
    }
    col = mix(col, paintC, paint); rg = mix(rg, .55, paint);
    // cordoli: blocchi bombati rossi e bianchi, sporchi di gomma
    float kk = smoothstep(HALF - .02, HALF + .02, a) * smoothstep(.35, .5, kerbK);
    if (kk > .01) {
      float u = fract(s / 1.6), v = clamp((a - HALF) / 1.3, 0., 1.);
      vec3 kc = mix(vec3(.55, .022, .045), vec3(.62, .61, .58), step(.5, fract(s / 3.2)));
      float groove = smoothstep(0., .035, u) * smoothstep(1., .965, u);
      kc *= (.45 + .55 * wear) * (.4 + .6 * groove) * (1. - .45 * rub);
      col = mix(col, kc, kk); rg = mix(rg, .5, kk);
      bump += vec2(0., 0.); bump *= 1. - .6 * kk;
    } else if (a > HALF) { col *= .8; }
    // pozzanghere e velo d'acqua
    float low = smoothstep(.50, .66, tbFbm(p * .16 + 20.) + (patchy - .5) * .10 + smoothstep(HALF - 2.4, HALF, a) * .10 - rub * .05);
    float film = smoothstep(.15, .75, M.x);
    tbPud = low * smoothstep(.12, .5, M.x) * (1. - kk * .8);
    float damp = max(film * .85, tbPud);
    col *= mix(1., .46, damp); rg = mix(rg, .24, film * .9); rg = mix(rg, .035, tbPud);
    bump *= 1. - tbPud * .97; bump *= 1. - film * .35;
    if (gRain > .05 && dist < 45.) bump += ripple(p, gTime) * .16 * gRain * (.25 + .75 * tbPud) * (1. - smoothstep(15., 45., dist)) * tbMask(vP);
    // neve: bordi e centro fra i solchi delle ruote
    if (M.y > .01) {
      float tr = exp(-pow((abs(lat - sin(s * .011) * 1.5) - 1.05) / 1.1, 2.));
      float sn = smoothstep(.34, .78, tbFbm(p * .4) * .55 + smoothstep(2.6, HALF + .6, a) * .56 - tr * .55 + t1.b * .12) * M.y;
      col = mix(col, vec3(.55, .61, .69) * (.8 + .3 * t1.b), sn * .92); rg = mix(rg, .75, sn); tbPud *= 1. - sn; bump = mix(bump, (t2.xy - .5) * .7, sn);
    }
    tbN = normalize(vec3(bump.x, 1., bump.y));
    tbGloss = clamp(max(film * .75, tbPud) * (1. - M.y * .5) + .10, 0., 1.);
    // i due bottoni giganti
    if (uPads.x > 0. && uPads.w > .01) {
      float ds = s - uPads.x;
      if (abs(ds) < 6.) for (int k = 0; k < 2; k++) {
        vec2 q = vec2(ds, lat - (k == 0 ? 3.2 : -3.2)); float r = length(q);
        vec3 hue = k == 0 ? vec3(1., .035, .075) : vec3(.035, .10, 1.);
        float t = k == 0 ? uPads.y : uPads.z;              // secondi dal tocco
        float hit = exp(-t * 2.2);
        float disc = 1. - smoothstep(2.72, 2.78, r), ring = smoothstep(2.35, 2.45, r) * disc;
        float beat = .5 + .5 * sin(gTime * 4. - r * 2.2);
        col = mix(col, hue * .55, disc); rg = mix(rg, .16, disc); tbN = normalize(mix(tbN, vec3(q.x * .05 * smoothstep(1.9, 2.7, r), 1., q.y * .05 * smoothstep(1.9, 2.7, r)), disc));
        tbGloss = max(tbGloss, disc * .7); tbPud *= 1. - disc;
        // freccia che punta avanti
        float ar = step(abs(q.y) + abs(q.x + .1) * .0, 1.25) * step(abs(q.x - .55 + abs(q.y) * .9), .30);
        tbGlow += (hue * (ring * 5. + disc * (.55 + .5 * beat) + hit * 9. * disc) + vec3(1.) * ar * disc * 1.5 + hue * exp(-max(r - 2.75, 0.) * 1.1) * (1. - disc) * .30) * uPads.w;
      }
    }
  }
  #ifdef HAS_VERGE
  if (roadK < .999) {
    vec3 gn; float gr; vec3 gc = grassAt(vP, M, dist, gn, gr);
    // terra smossa subito dopo il cordolo
    float dirt = 1. - smoothstep(HALF + 1.3, HALF + 2.2 + tbNoise(p * .9) * 1.2, a);
    gc = mix(gc, vec3(.060, .046, .032) * (.6 + .8 * tbNoise(p * 5.)) * mix(1., .6, M.x), dirt * .7 * (1. - M.y * .7));
    col = roadK > .001 ? mix(gc, col, roadK) : gc; rg = mix(gr, rg, roadK); tbN = normalize(mix(gn, tbN, roadK)); tbGloss *= roadK; tbPud *= roadK;
  }
  #endif
  diffuseColor.rgb = col;`;

const GROUND_MAP = /* glsl */`
  #include <map_fragment>
  vec4 M = tbMat(vP); float rg; diffuseColor.rgb = grassAt(vP, M, distance(vP, gCam), tbN, rg);`;

const PIT_MAP = /* glsl */`
  #include <map_fragment>
  vec4 M = tbMat(vP); float dist = distance(vP, gCam); vec2 p = vP.xz;
  vec3 t1 = texture2D(uAsphalt, p / 1.9).rgb, t2 = texture2D(uAsphalt, p.yx / 7.).rgb;
  vec3 col = vec3(.075, .076, .082) * (.4 + 1.3 * mix(t2.b, t1.b, .5)); float rg = .8;
  float low = smoothstep(.52, .68, tbFbm(p * .2 + 5.)); float film = smoothstep(.15, .75, M.x); tbPud = low * smoothstep(.12, .5, M.x);
  col *= mix(1., .5, max(film * .8, tbPud)); rg = mix(mix(rg, .25, film), .04, tbPud);
  col = mix(col, vec3(.55, .61, .69), M.y * .5 * smoothstep(.45, .7, tbFbm(p * .5)));
  tbN = normalize(vec3((t1.x - .5) * (1. - tbPud), 1., (t1.y - .5) * (1. - tbPud))); tbGloss = max(film * .7, tbPud) + .1;
  diffuseColor.rgb = col;`;

/** Materiale di superficie: kind = road | ground | pit */
function surfaceMaterial(kind, L) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, envMapIntensity: kind === 'ground' ? .5 : .35 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, surfaceUniforms);
    VERT(sh);
    const map = kind === 'road' ? ROAD_MAP : kind === 'pit' ? PIT_MAP : GROUND_MAP;
    sh.fragmentShader = `#define TB_NO_LAMPS\n${kind === 'road' ? '#define HAS_VERGE\n' : ''}#define HALF ${(ROAD_W / 2).toFixed(3)}\n#define LEN ${L.toFixed(3)}\n` + sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + HEAD + (kind === 'pit' ? '' : GRASS))
      .replace('#include <map_fragment>', map)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rg, .03, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(tbN, 0.)).xyz);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 sp; vec3 vv = normalize(gCam - vP); vec3 lm = lampsAt(vP, tbN, vv, roughnessFactor, sp);
          reflectedLight.directDiffuse += diffuseColor.rgb * lm; reflectedLight.directSpecular += sp * (uReflectK > .5 ? .55 : 1.); totalEmissiveRadiance += tbGlow; }`)
      .replace('#include <opaque_fragment>', kind === 'ground' ? '#include <opaque_fragment>' : `
        if (uReflectK > .01 && tbGloss > .02) {
          vec3 vv = normalize(gCam - vP); float nv = clamp(dot(tbN, vv), 0., 1.);
          float F = .025 + .975 * pow(1. - nv, 5.); F *= mix(.5, 1., tbPud);
          vec4 q = uReflectM * vec4(vP, 1.); vec2 uv = q.xy / q.w + tbN.xz * vec2(.10, .16) * (1. - .6 * tbPud);
          float r = roughnessFactor, lod = r * 5.5;
          // l'asfalto bagnato allunga i riflessi in verticale
          vec3 R = vec3(0.); float ws = 0.;
          for (int i = 0; i < 6; i++) { float o = (float(i) - 1.2) * r * .085; float w = exp(-abs(float(i) - 1.2) * .55); R += min(textureLod(uReflect, uv + vec2(0., o), lod).rgb, vec3(14.)) * w; ws += w; }
          outgoingLight = mix(outgoingLight, R / ws, clamp(F * tbGloss * uReflectK * 1.35, 0., .96));
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tb-surf-' + kind;
  return m;
}

/** Nastro lungo il tracciato con le quote laterali date; aT = s, lat, cordolo, 0 */
function ribbon(T, lats, ys) {
  const { N } = T, K = lats.length, n = (N + 1) * K;
  const pos = new Float32Array(n * 3), aT = new Float32Array(n * 4), nor = new Float32Array(n * 3), idx = [];
  for (let r = 0; r <= N; r++) {
    const i = r % N, lx = T.tz[i], lz = -T.tx[i], k = Math.abs(T.curv[i]);
    const kerb = Math.min(1, Math.max(0, (k - 1 / 150) / (1 / 90 - 1 / 150)));
    for (let j = 0; j < K; j++) {
      const v = r * K + j;
      pos.set([T.x[i] + lx * lats[j], ys[j], T.z[i] + lz * lats[j]], v * 3); aT.set([r * T.ds, lats[j], kerb, 0], v * 4); nor.set([0, 1, 0], v * 3);
      if (r < N && j < K - 1) { const a = v, b = v + 1, c = v + K, d = v + K + 1; idx.push(a, b, c, b, d, c); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aT', new THREE.BufferAttribute(aT, 4));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}

export function buildSurfaces(T, lamps, renderer) {
  const an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  surfaceUniforms.uAsphalt.value = tile('media/world/asphalt.webp', an);
  surfaceUniforms.uGrassT.value = tile('media/world/grass.webp', an);
  lamps.forEach((l, i) => surfaceUniforms.uLamps.value.set([l.x, l.z, l.k, 0], i * 4));
  const g = new THREE.Group(), h = ROAD_W / 2;
  // carreggiata, cordoli e banchina in un solo nastro; ai bordi scende sotto il terreno
  const lats = [WALL_LAT + 3.4, WALL_LAT + 1.2, h + KERB + .05, h + KERB, h, 0, -h, -h - KERB, -h - KERB - .05, -WALL_LAT - 1.2, -WALL_LAT - 3.4];
  const ys = [-.3, .0, .0, .02, .006, .012, .006, .02, .0, .0, -.3];
  const road = new THREE.Mesh(ribbon(T, lats, ys), surfaceMaterial('road', T.length));
  road.receiveShadow = true; g.add(road);
  const pg = new THREE.PlaneGeometry(3400, 2600, 34, 26); pg.rotateX(-Math.PI / 2);
  pg.setAttribute('aT', new THREE.Float32BufferAttribute(new Float32Array(pg.attributes.position.count * 4), 4));
  const ground = new THREE.Mesh(pg, surfaceMaterial('ground', T.length));
  ground.position.y = -.2; ground.receiveShadow = true; g.add(ground);
  // corsia dei box
  const L = T.length, n = Math.ceil((PIT.s1 - PIT.s0) / 2), pos = [], idx = [], p = {}, q = {};
  for (let k = 0; k <= n; k++) {
    const sv = PIT.s0 + (PIT.s1 - PIT.s0) * k / n, f = Math.min(1, Math.min(sv - PIT.s0, PIT.s1 - sv) / 12);
    const inner = -h - KERB, outer = -h - KERB - .4 - (PIT.out - h - KERB) * f;
    pointAt(T, (sv + L) % L, inner, p); pointAt(T, (sv + L) % L, outer, q);
    pos.push(p.x, .024, p.z, q.x, .024, q.z);
    if (k < n) { const j = k * 2; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setIndex(idx); lg.computeVertexNormals();
  if (lg.attributes.normal.getY(0) < 0) { lg.setIndex(idx.map((v, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); lg.computeVertexNormals(); }
  lg.setAttribute('aT', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 4), 4));
  const lane = new THREE.Mesh(lg, surfaceMaterial('pit', T.length)); lane.receiveShadow = true; g.add(lane);
  // l'asfalto non si specchia in sé stesso
  [road, ground, lane].forEach((m) => m.layers.set(NO_REFLECT));
  g.userData = { road, ground, lane };
  return g;
}

// ---------------------------------------------------------------------------------------------
// Segni di gomma: un nastro circolare di quadretti scuri che resta sull'asfalto
// ---------------------------------------------------------------------------------------------
export function createSkids(scene, max = 1400) {
  const pos = new Float32Array(max * 12), al = new Float32Array(max * 8), idx = new Uint16Array(max * 6);
  for (let i = 0; i < max; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
  const g = new THREE.BufferGeometry();
  const pA = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), aA = new THREE.BufferAttribute(al, 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pA); g.setAttribute('aA', aA); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 aA; varying vec2 vA; varying vec3 vP; void main() { vA = aA; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vA; varying vec3 vP; void main() { float e = smoothstep(1., .55, abs(vA.y)); gl_FragColor = vec4(vec3(.006), vA.x * e * (.75 + .25 * sin(vP.x * 40.) * sin(vP.z * 37.))); }',
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
  let n = 0; const last = new Map();
  return {
    mesh,
    /** key: ruota; w: posizione a terra; k: forza 0..1 */
    add(key, x, z, k, width = .13) {
      const l = last.get(key);
      if (k < .05) { last.delete(key); return; }
      if (!l) { last.set(key, { x, z, k, a: null }); return; }
      const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz);
      if (d < .35) return;
      if (d > 6) { last.set(key, { x, z, k, a: null }); return; }
      const nx = -dz / d * width, nz = dx / d * width, i = n % max, o = i * 12, y = .042;
      const a = l.a || [l.x + nx, l.z + nz, l.x - nx, l.z - nz], b = [x + nx, z + nz, x - nx, z - nz];
      pos.set([a[0], y, a[1], a[2], y, a[3], b[0], y, b[1], b[2], y, b[3]], o); al.set([l.k, -1, l.k, 1, k, -1, k, 1], i * 8);
      pA.addUpdateRange(o, 12); aA.addUpdateRange(i * 8, 8); pA.needsUpdate = aA.needsUpdate = true; n++;
      last.set(key, { x, z, k, a: b });
    },
    clear() { al.fill(0); aA.clearUpdateRanges(); aA.needsUpdate = true; last.clear(); },
  };
}
