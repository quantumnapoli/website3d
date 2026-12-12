// KINETICA — scultura cinetica su GPU.
// Un solo InstancedMesh di barre: la posizione e l'orientamento di ogni barra non sono memorizzati da nessuna
// parte, sono funzioni del suo numero d'ordine (gl_InstanceID) calcolate nel vertex shader. Una "formazione"
// è una funzione indice → (posizione, asse lungo, normale); la scultura fonde due formazioni con uno
// sfasamento per istanza, poi applica simmetria radiale, torsione e quattro comportamenti dinamici.
// Lo stesso materiale serve la sala d'ingresso, la sala degli specchi e la modalità CREATE.
import * as THREE from 'three';
import { C } from './config.js';

export const FORM = { sphere: 0, ring: 1, spiral: 2, monument: 3, phyllotaxis: 4, ribbon: 5, noise: 6, helix: 7 };

/** Funzioni condivise dalle coreografie (hash, rotazioni). */
export const CHOREO_COMMON = /* glsl */ `
#define K_PI 3.14159265
#define K_TAU 6.2831853
#define K_GOLD 2.39996323
float kHash(float n){ n = fract(n * .1031); n *= n + 33.33; n *= n + n; return fract(n); }
vec3 kHash3(float n){ return vec3(kHash(n), kHash(n + 17.13), kHash(n + 41.71)); }
vec3 kRotY(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
vec3 kRotAxis(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
`;

const HEAD = /* glsl */ `
${CHOREO_COMMON}
uniform float uTime, uCount, uSym, uTwist, uMix, uScale, uSeed, uSpin;
uniform int uFormA, uFormB;
uniform vec4 uBehave;
uniform vec3 uElem;
uniform vec4 uPush;

// Formazioni canoniche: raggio ~1, asse di simmetria Y. p posizione, d asse lungo della barra, n normale della faccia.
void kFormation(int id, float i, float n, out vec3 p, out vec3 d, out vec3 nn){
  float u = (i + .5) / n;
  if (id == 0) {
    // sfera di Fibonacci: quote equispaziate, angolo aureo tra un punto e il successivo
    float y = 1. - 2. * u, r = sqrt(max(0., 1. - y * y)), a = i * K_GOLD;
    p = vec3(cos(a) * r, y, sin(a) * r);
    nn = p; d = vec3(-sin(a), 0., cos(a));
  } else if (id == 1) {
    // anello: elica fitta avvolta attorno a un toro
    float a = K_TAU * u, wind = floor(sqrt(n) * 1.15) + .5, b = a * wind;
    vec3 c = vec3(cos(a), 0., sin(a));
    nn = c * cos(b) + vec3(0., sin(b), 0.);
    p = c + nn * .23;
    d = vec3(-sin(a), 0., cos(a));
  } else if (id == 2) {
    // spirale: doppia elica conica, le barre sono i gradini
    float strand = mod(i, 2.), v = (floor(i * .5) + .5) / max(1., floor(n * .5));
    float a = v * K_TAU * 3.25 + strand * K_PI, r = mix(1.02, .16, pow(v, 1.15));
    p = vec3(cos(a) * r, mix(-1.2, 1.45, v), sin(a) * r);
    d = vec3(cos(a), 0., sin(a)); nn = vec3(0., 1., 0.);
  } else if (id == 3) {
    // forma monumentale: una lama rastremata che ruota su se stessa salendo (superficie rigata di lamelle)
    float cols = 9., k = mod(i, cols), row = floor(i / cols), rows = max(1., ceil(n / cols));
    float v = (row + .5) / rows, w = k / (cols - 1.) - .5;
    float th = v * K_PI * 1.3 + .5, width = 1.5 * (1. - .78 * pow(v, 1.3)) + .1;
    vec3 across = vec3(cos(th), 0., sin(th));
    vec3 spine = vec3(.22 * sin(v * K_PI * 1.2), mix(-1.42, 1.72, v), .1 * sin(v * K_TAU));
    p = spine + across * (w * width) + vec3(0., w * .22, 0.);
    d = across; nn = vec3(-sin(th), .25, cos(th));
  } else if (id == 4) {
    // fillotassi: disco di girasole
    float r = sqrt(u) * 1.22, a = i * K_GOLD;
    p = vec3(cos(a) * r, .1 * (1. - r * r), sin(a) * r);
    d = vec3(cos(a), 0., sin(a)); nn = vec3(0., 1., 0.);
  } else if (id == 5) {
    // nastro: striscia di Möbius, mezzo giro a ogni rivoluzione
    float lanes = 6., k = mod(i, lanes), v = (floor(i / lanes) + .5) / max(1., ceil(n / lanes));
    float a = K_TAU * v, w = (k / (lanes - 1.) - .5) * .78;
    vec3 c = vec3(cos(a), 0., sin(a));
    vec3 across = c * cos(a * .5) + vec3(0., sin(a * .5), 0.);
    p = c + across * w;
    d = across; nn = cross(across, vec3(-sin(a), 0., cos(a)));
  } else if (id == 6) {
    // rumore: nuvola pseudo-casuale in una sfera (stesso seme, stessa nuvola)
    vec3 h = kHash3(i * 1.37 + uSeed * 9.1);
    float y = h.x * 2. - 1., r = sqrt(max(0., 1. - y * y)), a = h.y * K_TAU;
    p = vec3(cos(a) * r, y, sin(a) * r) * (.25 + .95 * pow(h.z, .45));
    d = normalize(kHash3(i * 2.11 + 3.) - .5); nn = normalize(cross(d, vec3(.3, 1., .2)));
  } else {
    // elica: doppia elica cilindrica
    float strand = mod(i, 2.), v = (floor(i * .5) + .5) / max(1., floor(n * .5));
    float a = v * K_TAU * 3. + strand * K_PI;
    p = vec3(cos(a) * .62, mix(-1.35, 1.35, v), sin(a) * .62);
    d = vec3(cos(a), 0., sin(a)); nn = vec3(0., 1., 0.);
  }
}

// Formazione con simmetria radiale (S bracci attorno a Y) e torsione, poi l'orientamento proprio della forma.
void kPlaced(int id, float idx, out vec3 p, out vec3 d, out vec3 nn){
  float S = max(1., uSym), arm = mod(idx, S), j = floor(idx / S), n = max(1., ceil(uCount / S));
  kFormation(id, j, n, p, d, nn);
  float a = arm * K_TAU / S + uTwist * (p.y + 1.2 * (length(p.xz) - .6));
  p = kRotY(p, a); d = kRotY(d, a); nn = kRotY(nn, a);
  if (id == 1 || id == 4) {
    // anello e fillotassi guardano l'osservatore: l'asse Y diventa Z
    p = vec3(p.x, -p.z, p.y); d = vec3(d.x, -d.z, d.y); nn = vec3(nn.x, -nn.z, nn.y);
  }
}
`;

const BODY = /* glsl */ `
float kI = float(gl_InstanceID);
vec3 kPa, kDa, kNa, kPb, kDb, kNb;
kPlaced(uFormA, kI, kPa, kDa, kNa);
kPlaced(uFormB, kI, kPb, kDb, kNb);
vec3 kR = kHash3(kI * .731 + uSeed);
// fusione sfasata: ogni barra parte con un ritardo proprio (parte casuale, parte legata all'ordine)
float kU = kI / max(1., uCount);
float kK = clamp(uMix * 1.62 - (kR.x * .34 + kU * .28), 0., 1.);
kK = kK * kK * (3. - 2. * kK);
float kArc = sin(kK * K_PI);
vec3 kP = mix(kPa, kPb, kK);
kP = kRotY(kP, kArc * .55 * (kR.y - .2));
kP *= 1. + kArc * .22 * kR.z;
vec3 kD = normalize(mix(kDa, kDb, kK) + vec3(1e-4, 2e-4, 0.));
vec3 kN = normalize(mix(kNa, kNb, kK) + vec3(0., 1e-4, 2e-4));
kN = kRotAxis(kN, kD, kK * K_TAU * uSpin * (kR.x > .5 ? 1. : -1.));

// comportamenti (pesi in uBehave): respiro, onda, orbita, sciame
float kT = uTime;
kP *= 1. + uBehave.x * .085 * sin(kT * 1.25 - kU * K_TAU * 2.);
float kWave = sin(kP.y * 3.1 + kP.x * 1.6 - kT * 1.9);
kP += kN * (uBehave.y * .15 * kWave);
kN = kRotAxis(kN, kD, uBehave.y * kWave * .9);
float kBand = floor(kP.y * 4.5 + 100.);
float kOrb = uBehave.z * kT * (.16 + .5 * kHash(kBand * 7.31 + uSeed)) * (mod(kBand, 2.) < 1. ? 1. : -1.);
kP = kRotY(kP, kOrb); kD = kRotY(kD, kOrb); kN = kRotY(kN, kOrb);
vec3 kSw = vec3(sin(kT * (.7 + kR.x) + kR.y * K_TAU), sin(kT * (.9 + kR.y) + kR.z * K_TAU), sin(kT * (.6 + kR.z) + kR.x * K_TAU));
kP += uBehave.w * .2 * kSw;
kD = normalize(kD + uBehave.w * .7 * kSw.zxy);

// il puntatore sposta le barre vicine (uPush: xyz nel riferimento della scultura, w intensità)
vec3 kDp = kP - uPush.xyz;
float kF = uPush.w * exp(-dot(kDp, kDp) * 5.);
kP += normalize(kDp + vec3(1e-4)) * kF * .55;
kN = kRotAxis(kN, kD, kF * 2.4);

kN = normalize(kN - kD * dot(kN, kD));
vec3 kB = cross(kN, kD);
kP *= uScale;
vec3 kS = uElem * vec3(.62 + .76 * kR.z, 1., 1.);
`;

// ——— Acciaio: ciò che distingue una barra lucidata da una tessera grigia ———
// 1. la geometria (barGeometry): spigoli smussati e facce appena bombate, così ogni barra riflette un arco
//    dell'ambiente e non una direzione sola, e il riflesso scorre quando la barra ruota;
// 2. la micro-satinatura: la normale oscilla attorno all'asse lungo a striature fini (uBrush), come una
//    spazzolatura nel senso della barra; si spegne da sola quando le striature diventano più piccole di un pixel;
// 3. l'ambiente da riflettere (js/env.js), che ha strisce di luce intense e campiture scure.
// PIXEL.value = (2 × pixel minimi) / altezza del quadro in pixel: a distanza la barra non scende sotto quello
// spessore sullo schermo, così i fili sottili non sfarfallano (lo aggiorna main.js a ogni fotogramma).
export const PIXEL = { value: 0.003 };

const STEEL_VARY = 'varying vec3 vKBar; varying vec3 vKAxis; varying float vKId;';
const STEEL_FRAG_HEAD = /* glsl */ `
${STEEL_VARY}
uniform vec3 uBrush; // x ampiezza (rad), y striature per larghezza, z variazione di rugosità
uniform float uTone; // moltiplicatore del colore di base (finitura grafite)
float kBrushN(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(fract(sin(i * 127.1) * 43758.5453), fract(sin((i + 1.) * 127.1) * 43758.5453), f); }
`;
const STEEL_FRAG_NORMAL = /* glsl */ `
{
  float kx = vKBar.y * uBrush.y + vKId * 13.7;
  float kFade = 1. - smoothstep(.45, 1.1, fwidth(kx));
  float kn = (kBrushN(kx) + .5 * kBrushN(kx * 2.7 + 5.)) / 1.5 - .5;
  vec3 kT = cross(normalize(vKAxis), normal);
  normal = normalize(normal + kT * (kn * 2. * uBrush.x * kFade));
  roughnessFactor = clamp(roughnessFactor + uBrush.z * (kn + .5) * kFade, .03, 1.);
}`;

/** Aggancia la satinatura al programma di un materiale standard (sh: lo shader di onBeforeCompile). */
function steelFragment(sh, uniforms) {
  if (!uniforms.uBrush) uniforms.uBrush = { value: new THREE.Vector3(0.035, 3.5, 0.03) };
  if (!uniforms.uTone) uniforms.uTone = { value: 1 };
  if (!uniforms.uKPx) uniforms.uKPx = PIXEL;
  Object.assign(sh.uniforms, uniforms);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\n${STEEL_FRAG_HEAD}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uTone;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${STEEL_FRAG_NORMAL}`)
    // Tetto ai colpi di luce: il riflesso di una striscia vale molte volte il bianco, e l'MSAA media i campioni
    // prima della curva dei toni. Senza tetto basta un campione su quattro per bruciare il pixel, e il bordo
    // della barra torna a gradini; con il tetto la media resta una mezza tinta. Il bloom ha ancora di che accendersi.
    .replace('#include <opaque_fragment>', `{ float kPeak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight *= min(1., 2.2 / max(kPeak, 1e-4)); }
#include <opaque_fragment>`);
}

/**
 * Materiale PBR con coreografia nel vertex shader. `head` dichiara uniform e funzioni, `body` (eseguito in
 * main prima delle normali) deve definire kP (posizione), kD, kB, kN (assi dell'elemento) e kS (scala).
 * Vale anche per i target d'ombra e di riflessione: usano lo stesso materiale, quindi la stessa coreografia.
 */
export function choreoMaterial({ uniforms, head, body, key, fragHead = '', fragColor = '', fragOut = '', ...params }) {
  const mat = new THREE.MeshStandardMaterial(params);
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (sh) => {
    steelFragment(sh, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${STEEL_VARY}\nuniform float uKPx;\n${head}`)
      .replace('#include <beginnormal_vertex>', `${body}
vec3 objectNormal = kD * normal.x + kB * normal.y + kN * normal.z;
vKBar = position; vKAxis = normalMatrix * kD; vKId = float(gl_InstanceID);`)
      // spessore e larghezza minimi sullo schermo (solo in prospettiva: la camera d'ombra è ortografica)
      .replace('#include <begin_vertex>', `float kMin = isOrthographic ? 0. : uKPx * length((modelViewMatrix * vec4(kP, 1.)).xyz) / projectionMatrix[1][1];
vec3 transformed = kD * (position.x * kS.x) + kB * (position.y * max(kS.y, kMin)) + kN * (position.z * max(kS.z, kMin)) + kP;`);
    if (fragHead) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${fragHead}`);
    if (fragColor) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${fragColor}`);
    // fragOut: ultima parola sul colore, dopo l'illuminazione (outgoingLight)
    if (fragOut) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `${fragOut}\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

/**
 * Acciaio per le istanze mosse dalla CPU (matrice per istanza, come i corpi di GRAVITY): stesso trattamento
 * della superficie, con l'asse lungo ricavato dalla matrice dell'istanza.
 */
export function steelMaterial({ key = 'kinetica-steel', brush, tone, ...params } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: C.steel.clone(), metalness: 1, roughness: 0.08, ...params });
  const uniforms = {};
  if (brush) uniforms.uBrush = { value: new THREE.Vector3(...brush) };
  if (tone !== undefined) uniforms.uTone = { value: tone };
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (sh) => {
    steelFragment(sh, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${STEEL_VARY}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vKBar = position; vKId = float(gl_InstanceID);
#ifdef USE_INSTANCING
  vKAxis = normalMatrix * normalize(instanceMatrix[0].xyz);
#else
  vKAxis = normalMatrix * vec3(1., 0., 0.);
#endif`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

/**
 * Geometria dell'elemento: una barra con l'asse lungo su x (lunghezza 1), larghezza su y, spessore su z, in
 * misure unitarie (la scala vera arriva dallo shader). Sezione esagonale: due facce larghe e quattro smussi che
 * si incontrano sul filo del bordo. Le normali sono scritte a mano: le facce larghe sono appena bombate (verso
 * i bordi e verso le teste), gli smussi girano dalla faccia al bordo. Venti triangoli.
 */
export function barGeometry({ bevel = 0.14, crownY = 0.2, crownX = 0.07 } = {}) {
  const b = bevel, cy = crownY, cx = crownX, e = 0.5 - b;
  const pos = [], nor = [], idx = [];
  const n3 = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
  const quad = (pts, nrm) => {
    const o = pos.length / 3;
    for (let k = 0; k < 4; k++) { pos.push(...pts[k]); nor.push(...n3(...nrm[k])); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  for (const s of [1, -1]) {
    // faccia larga (s = 1 sopra, −1 sotto), bombata
    const face = [[-0.5, -e, 0.5 * s], [0.5, -e, 0.5 * s], [0.5, e, 0.5 * s], [-0.5, e, 0.5 * s]];
    const fn = [[-cx, -cy, s], [cx, -cy, s], [cx, cy, s], [-cx, cy, s]];
    if (s < 0) { face.reverse(); fn.reverse(); }
    quad(face, fn);
    // smussi verso y = +0.5 e y = −0.5: la normale gira dalla faccia (0.45, 0.9) al filo del bordo (0.88, 0.47)
    for (const t of [1, -1]) {
      const bev = [[-0.5, e * t, 0.5 * s], [0.5, e * t, 0.5 * s], [0.5, 0.5 * t, 0], [-0.5, 0.5 * t, 0]];
      const bn = [[-cx, 0.45 * t, 0.9 * s], [cx, 0.45 * t, 0.9 * s], [cx, 0.88 * t, 0.47 * s], [-cx, 0.88 * t, 0.47 * s]];
      if (s * t < 0) { bev.reverse(); bn.reverse(); }
      quad(bev, bn);
    }
  }
  // teste: esagono a ventaglio
  const hex = [[-e, 0.5], [-0.5, 0], [-e, -0.5], [e, -0.5], [0.5, 0], [e, 0.5]]; // antiorario visto da +x
  for (const s of [1, -1]) {
    const o = pos.length / 3;
    for (const [y, z] of hex) { pos.push(0.5 * s, y, z); nor.push(s, 0, 0); }
    for (let k = 1; k < 5; k++) { if (s > 0) idx.push(o, o + k, o + k + 1); else idx.push(o, o + k + 1, o + k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// brush: [ampiezza, striature, variazione di rugosità]; tone: moltiplicatore del colore di base.
// Le quattro finiture devono distinguersi a colpo d'occhio: specchio, spazzolato, vernice, carbone.
export const FINISH = {
  lucido: { metalness: 1, roughness: 0.06, brush: [0.03, 3.5, 0.02], tone: 1, label: 'Acciaio lucido' },
  satinato: { metalness: 1, roughness: 0.38, brush: [0.25, 6, 0.16], tone: 0.66, label: 'Acciaio satinato' },
  // laccato: vernice, non metallo; un filo di metalness alza il riflesso nitido dello smalto sopra il colore
  laccato: { metalness: 0.14, roughness: 0.07, brush: [0, 1, 0], tone: 1, label: 'Laccato' },
  grafite: { metalness: 0.4, roughness: 0.58, brush: [0.12, 5, 0.1], tone: 0.16, label: 'Grafite' },
};
export const TINT = {
  acciaio: { color: C.steel, label: 'Acciaio' },
  grafite: { color: new THREE.Color().setRGB(0.03, 0.032, 0.036), label: 'Grafite' },
  vermiglio: { color: C.vermilion, label: 'Vermiglio' },
  avorio: { color: new THREE.Color().setRGB(0.86, 0.83, 0.76), label: 'Avorio' },
};

export class Sculpture {
  /**
   * @param max    numero massimo di elementi (capacità dell'InstancedMesh)
   * @param count  elementi attivi
   * @param scale  raggio della scultura in metri
   * @param elem   misure della barra [lunghezza, larghezza, spessore]
   */
  constructor({ max = 900, count = max, scale = 4, elem = [0.56, 0.13, 0.035], form = FORM.sphere, finish = 'lucido', tint = 'acciaio' } = {}) {
    this.max = max;
    this.uniforms = {
      uTime: { value: 0 }, uCount: { value: count }, uSym: { value: 1 }, uTwist: { value: 0 }, uMix: { value: 0 },
      uScale: { value: scale }, uSeed: { value: 1 }, uSpin: { value: 1 },
      uFormA: { value: form }, uFormB: { value: form },
      uBehave: { value: new THREE.Vector4(0, 0, 0, 0) },
      uElem: { value: new THREE.Vector3(...elem) },
      uPush: { value: new THREE.Vector4(0, 0, 0, 0) },
      uBrush: { value: new THREE.Vector3(0.03, 3.5, 0.02) },
      uTone: { value: 1 },
    };
    this.material = choreoMaterial({ uniforms: this.uniforms, head: HEAD, body: BODY, key: 'kinetica-sculpture', color: C.steel.clone(), envMapIntensity: 1 });
    this.setFinish(finish); this.setTint(tint);
    this.geometry = barGeometry();
    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, max);
    this.mesh.count = count;
    this.mesh.frustumCulled = false;
    this.mesh.layers.enable(1); // livello 1: proietta l'ombra di contatto
    this.time = 0;
    this.push = 0;
  }

  get count() { return this.mesh.count; }
  setCount(n) { n = Math.max(1, Math.min(this.max, Math.round(n))); this.mesh.count = n; this.uniforms.uCount.value = n; }
  setFinish(name) {
    const f = FINISH[name] || FINISH.lucido;
    this.material.metalness = f.metalness; this.material.roughness = f.roughness;
    this.uniforms.uBrush.value.set(...f.brush);
    this.uniforms.uTone.value = f.tone;
    this.finish = name;
  }
  setTint(name) { const t = TINT[name] || TINT.acciaio; this.material.color.copy(t.color); this.tint = name; }

  /** Fusione: A resta la formazione di partenza, B quella d'arrivo, mix 0..1. */
  setForms(a, b, mix) { this.uniforms.uFormA.value = a; this.uniforms.uFormB.value = b; this.uniforms.uMix.value = mix; }

  /** Avanza il tempo coreografico (dt già scalato dalla velocità). */
  tick(dt) { this.time += dt; this.uniforms.uTime.value = this.time; }

  /**
   * Il puntatore scosta le barre: si prende il punto del raggio (camera → puntatore) più vicino al centro
   * della scultura e lo si passa allo shader nel riferimento della scultura. L'intensità entra ed esce morbida.
   */
  pointerPush(camera, pointer, active, dt, reach = 1.7) {
    let target = 0;
    if (active) {
      _ndc.set(pointer.sx, pointer.sy, 0.5).unproject(camera);
      _ray.origin.setFromMatrixPosition(camera.matrixWorld);
      _ray.direction.copy(_ndc).sub(_ray.origin).normalize();
      this.mesh.getWorldPosition(_c);
      _ray.closestPointToPoint(_c, _p);
      const scale = this.uniforms.uScale.value;
      if (_p.distanceTo(_c) < scale * reach) {
        this.mesh.worldToLocal(_p).divideScalar(scale);
        this.uniforms.uPush.value.set(_p.x, _p.y, _p.z, this.push);
        target = 1;
      }
    }
    this.push += (target - this.push) * Math.min(1, dt * 4);
    this.uniforms.uPush.value.w = this.push;
    return this.push;
  }

  dispose() { this.geometry.dispose(); this.material.dispose(); this.mesh.dispose(); if (this.mesh.parent) this.mesh.parent.remove(this.mesh); }
}

const _ray = new THREE.Ray(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _ndc = new THREE.Vector3();
