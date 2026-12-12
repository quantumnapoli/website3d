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

/**
 * Materiale PBR con coreografia nel vertex shader. `head` dichiara uniform e funzioni, `body` (eseguito in
 * main prima delle normali) deve definire kP (posizione), kD, kB, kN (assi dell'elemento) e kS (scala).
 * Vale anche per i target d'ombra e di riflessione: usano lo stesso materiale, quindi la stessa coreografia.
 */
export function choreoMaterial({ uniforms, head, body, key, fragHead = '', fragColor = '', fragOut = '', ...params }) {
  const mat = new THREE.MeshStandardMaterial(params);
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${head}`)
      .replace('#include <beginnormal_vertex>', `${body}\nvec3 objectNormal = kD * normal.x + kB * normal.y + kN * normal.z;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = kD * (position.x * kS.x) + kB * (position.y * kS.y) + kN * (position.z * kS.z) + kP;');
    if (fragHead) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${fragHead}`);
    if (fragColor) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${fragColor}`);
    // fragOut: ultima parola sul colore, dopo l'illuminazione (outgoingLight)
    if (fragOut) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `${fragOut}\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

/** Geometria dell'elemento: una barra con l'asse lungo su x (lunghezza 1), larghezza su y, spessore su z. */
export function barGeometry() {
  return new THREE.BoxGeometry(1, 1, 1);
}

export const FINISH = {
  lucido: { metalness: 1, roughness: 0.1, label: 'Acciaio lucido' },
  satinato: { metalness: 1, roughness: 0.4, label: 'Acciaio satinato' },
  laccato: { metalness: 0, roughness: 0.2, label: 'Laccato' },
  grafite: { metalness: 0.25, roughness: 0.62, label: 'Grafite' },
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
  setFinish(name) { const f = FINISH[name] || FINISH.lucido; this.material.metalness = f.metalness; this.material.roughness = f.roughness; this.finish = name; }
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
