// KINETICA — architettura della galleria: gusci delle sale con i varchi, passaggi ritorti, materiali di
// intonaco e di pavimento. Tutto è geometria costruita in codice; nessuna luce di scena: la sala è illuminata
// "a mano" nello shader (soffitto luminoso, occlusione agli spigoli), così ogni sala resta coerente con il
// proprio verticale anche quando è ruotata di 90° rispetto alle altre.
import * as THREE from 'three';
import { glsl } from '../_shared/engine/vol3/index.js';
import { C } from './config.js';

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/** Le sei facce interne di una sala: origine, assi della faccia (ux × uy = normale verso l'interno), misure. */
function faces([w, h, d]) {
  return {
    floor: { o: [-w / 2, 0, d / 2], ux: [1, 0, 0], uy: [0, 0, -1], W: w, H: d },
    ceil: { o: [-w / 2, h, -d / 2], ux: [1, 0, 0], uy: [0, 0, 1], W: w, H: d },
    back: { o: [-w / 2, 0, -d / 2], ux: [1, 0, 0], uy: [0, 1, 0], W: w, H: h },
    front: { o: [w / 2, 0, d / 2], ux: [-1, 0, 0], uy: [0, 1, 0], W: w, H: h },
    left: { o: [-w / 2, 0, d / 2], ux: [0, 0, -1], uy: [0, 1, 0], W: d, H: h },
    right: { o: [w / 2, 0, -d / 2], ux: [0, 0, 1], uy: [0, 1, 0], W: d, H: h },
  };
}

class Builder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  quad(a, b, c, d, n, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const i = this.pos.length / 3;
    for (const p of [a, b, c, d]) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); }
    this.uv.push(...uv);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Rettangolo di una faccia con un foro opzionale: fino a otto riquadri attorno all'apertura. */
  face(f, holes = []) {
    const o = v3(f.o), ux = v3(f.ux), uy = v3(f.uy), n = new THREE.Vector3().crossVectors(ux, uy);
    const P = (x, y) => o.clone().addScaledVector(ux, x).addScaledVector(uy, y);
    const hole = holes[0];
    const xs = hole ? [0, hole.x0, hole.x1, f.W] : [0, f.W];
    const ys = hole ? [0, hole.y0, hole.y1, f.H] : [0, f.H];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      if (hole && i === 1 && j === 1) continue;
      if (xs[i + 1] - xs[i] < 1e-4 || ys[j + 1] - ys[j] < 1e-4) continue;
      this.quad(P(xs[i], ys[j]), P(xs[i + 1], ys[j]), P(xs[i + 1], ys[j + 1]), P(xs[i], ys[j + 1]), n);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

/** Foro di un varco (o di un'apertura rettangolare) nelle coordinate della faccia. */
function holeOn(f, center, w, h) {
  const o = v3(f.o), rel = center.clone().sub(o);
  const x = rel.dot(v3(f.ux)), y = rel.dot(v3(f.uy));
  return { x0: Math.max(0, x - w / 2), x1: Math.min(f.W, x + w / 2), y0: Math.max(0, y - h / 2), y1: Math.min(f.H, y + h / 2) };
}

/**
 * Geometrie di una sala: guscio (pareti e soffitto) e pavimento, con i fori dei varchi.
 * openings: aperture extra [{ wall, center: Vector3, w, h }] (le finestre degli specchi).
 */
export function roomGeometry(room, openings = []) {
  const F = faces(room.size);
  const holes = { floor: [], ceil: [], back: [], front: [], left: [], right: [] };
  for (const d of room.doors) holes[d.wall].push(holeOn(F[d.wall], d.origin, d.size, d.size));
  for (const o of openings) holes[o.wall].push(holeOn(F[o.wall], o.center, o.w, o.h));
  const shell = new Builder();
  for (const k of ['ceil', 'back', 'front', 'left', 'right']) shell.face(F[k], holes[k]);
  const floor = new Builder();
  floor.face(F.floor, holes.floor);
  return { shell: shell.geometry(), floor: floor.geometry() };
}

/**
 * Passaggio tra due varchi: un tubo a sezione quadrata che ruota su se stesso di `twist` radianti lungo la
 * sua lunghezza (superfici rigate, come un edificio "ritorto"). Coordinate nel riferimento del varco di partenza:
 * z da 0 a gap. Con twist = 0 è un semplice condotto.
 */
export function corridorGeometry(size, gap, twist) {
  const K = Math.abs(twist) > 1e-3 ? 20 : 1;
  const h = size / 2;
  const corners = [[-h, -h], [h, -h], [h, h], [-h, h]];
  const pos = [], uv = [], idx = [];
  for (let s = 0; s < 4; s++) {
    const a = corners[s], b = corners[(s + 1) % 4];
    const base = pos.length / 3;
    for (let k = 0; k <= K; k++) {
      const t = k / K, ang = twist * t, c = Math.cos(ang), sn = Math.sin(ang);
      for (const [p, u] of [[a, 0], [b, 1]]) {
        pos.push(p[0] * c - p[1] * sn, p[0] * sn + p[1] * c, gap * t);
        uv.push(u, t);
      }
    }
    for (let k = 0; k < K; k++) {
      const i = base + k * 2;
      idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Spigoli della sala in linee sottili: compaiono solo nello spaccato finale, come un disegno tecnico. */
export function roomEdges(room) {
  const [w, h, d] = room.size;
  const box = new THREE.BoxGeometry(w, h, d);
  box.translate(0, h / 2, 0);
  const g = new THREE.EdgesGeometry(box);
  box.dispose();
  return g;
}

const IVORY = `vec3(${C.ivory.r.toFixed(4)}, ${C.ivory.g.toFixed(4)}, ${C.ivory.b.toFixed(4)})`;
const FLOOR = `vec3(${C.floor.r.toFixed(4)}, ${C.floor.g.toFixed(4)}, ${C.floor.b.toFixed(4)})`;

const PLASTER_VERT = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying vec2 vUv;
void main(){
  vP = position; vN = normal; vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

// Intonaco: nessuna luce dinamica. Il chiarore scende dal soffitto (le pareti si schiariscono verso l'alto),
// gli spigoli si scuriscono con un'occlusione analitica (distanza dalle facce vicine), il soffitto porta i lucernari.
// uMode 0 = sala, 1 = passaggio (occlusione ai quattro spigoli del tubo, leggera penombra a metà percorso).
const PLASTER_FRAG = /* glsl */ `
uniform vec3 uSize; uniform float uMode; uniform float uSky; uniform float uDim;
varying vec3 vP; varying vec3 vN; varying vec2 vUv;
void main(){
  vec3 n = normalize(vN);
  vec3 ivory = ${IVORY};
  // sala: la luce scende dal soffitto (pareti più chiare in alto), gli spigoli si chiudono in penombra
  vec3 d = vec3(uSize.x * .5 - abs(vP.x), min(vP.y, uSize.y - vP.y), uSize.z * .5 - abs(vP.z));
  vec3 w = 1. - abs(n);
  float occ = dot(w, exp(-max(d, 0.) / 1.5));
  float hgt = clamp(vP.y / uSize.y, 0., 1.);
  vec3 room = ivory * mix(.8, 1., smoothstep(0., 1., hgt)) * (1. - .24 * occ);
  // fuga d'ombra alla base delle pareti: una linea grafite che stacca il muro dal pavimento
  float gap = (1. - step(.5, abs(n.y))) * (1. - smoothstep(.1, .125, vP.y));
  room = mix(room, vec3(.045, .046, .05), gap * .9);
  // soffitto: lucernari a strisce, con un bordo cieco lungo le pareti
  float isCeil = step(.5, -n.y);
  float px = abs(fract(vP.x / uSky + .5) - .5) * uSky;
  float strip = (1. - smoothstep(uSky * .16, uSky * .16 + .06, px))
    * (1. - smoothstep(uSize.z * .5 - 2.6, uSize.z * .5 - 2.5, abs(vP.z)))
    * (1. - smoothstep(uSize.x * .5 - 1.4, uSize.x * .5 - 1.3, abs(vP.x)));
  vec3 ceiling = mix(ivory * .82 * (1. - .16 * occ), vec3(1.34, 1.33, 1.3), strip);
  room = mix(room, ceiling, isCeil);
  // passaggio
  float e = min(vUv.x, 1. - vUv.x);
  float mid = abs(vUv.y * 2. - 1.);
  vec3 tube = ivory * (1. - .24 * exp(-e * uSize.x / 1.1)) * (.6 + .4 * mid * sqrt(mid));
  vec3 col = mix(room, tube, uMode) * uDim;
  gl_FragColor = vec4(col, 1.);
}`;

export function plasterMaterial(size, { mode = 0, sky = 5, side = THREE.FrontSide } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: PLASTER_VERT, fragmentShader: PLASTER_FRAG, side,
    uniforms: { uSize: { value: new THREE.Vector3(...size) }, uMode: { value: mode }, uSky: { value: sky }, uDim: { value: 1 } },
  });
}

const FLOOR_VERT = /* glsl */ `
uniform mat4 uShadowMatrix;
varying vec3 vP; varying vec3 vW; varying vec3 vNw; varying vec4 vClip; varying vec4 vSh;
void main(){
  vP = position;
  vec4 wp = modelMatrix * vec4(position, 1.);
  vW = wp.xyz;
  vNw = normalize(mat3(modelMatrix) * normal);
  vSh = uShadowMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * viewMatrix * wp;
  vClip = gl_Position;
}`;

// Pavimento di resina chiara: riflesso planare (la scena vista da una camera specchiata, a mezza risoluzione,
// sfocata leggendo un livello di mipmap alto e pesata col fresnel) e ombra di contatto (la scultura disegnata
// dall'alto in un piccolo target, sfocata, proiettata con la matrice della camera d'ombra nelle coordinate
// della sala: così vale anche per le copie specchiate della sala).
const FLOOR_FRAG = /* glsl */ `
uniform sampler2D tRefl; uniform sampler2D tShadow;
uniform float uRefl; uniform float uShadow; uniform vec3 uSize; uniform float uDim;
varying vec3 vP; varying vec3 vW; varying vec3 vNw; varying vec4 vClip; varying vec4 vSh;
${glsl.hash}
${glsl.valueNoise}
void main(){
  vec2 dd = vec2(uSize.x * .5 - abs(vP.x), uSize.z * .5 - abs(vP.z));
  float occ = exp(-dd.x / 1.6) + exp(-dd.y / 1.6);
  float mott = vnoise(vP.xz * .21) * .6 + vnoise(vP.xz * .83 + 7.) * .4;
  vec3 col = ${FLOOR} * (1. - .2 * occ) * (.95 + .1 * mott);
  vec2 suv = vSh.xy / vSh.w * .5 + .5;
  float inside = step(0., suv.x) * step(suv.x, 1.) * step(0., suv.y) * step(suv.y, 1.);
  // ombra di contatto: la copertura sfocata viene compressa (le barre sono rade: senza, l'ombra resta un velo)
  float sh = (1. - exp(-texture2D(tShadow, suv).r * inside * 2.8)) * uShadow;
  col *= 1. - sh;
  vec3 V = normalize(cameraPosition - vW);
  float ndv = max(dot(normalize(vNw), V), 0.);
  // pavimento lucido: riflette già guardando dall'alto e molto di più a luce radente
  float fr = .24 + .66 * pow(1. - ndv, 2.4);
  vec2 ruv = vClip.xy / vClip.w * .5 + .5;
  ruv.x = 1. - ruv.x;
  ruv += (mott - .5) * .002;
  // riflesso quasi nitido (le barre si devono riconoscere), con un velo più sfocato sopra
  vec3 refl = textureLod(tRefl, ruv, .35).rgb * .72 + textureLod(tRefl, ruv, 2.2).rgb * .28;
  // dove il riflesso vero non è disegnato (sale non correnti) il pavimento riflette un avorio medio
  vec3 fake = ${IVORY} * .86;
  // l'ombra scurisce in parte anche il riflesso: a luce radente il pavimento è quasi uno specchio e l'ombra,
  // che vive solo nella parte diffusa, sparirebbe proprio nelle inquadrature lunghe
  col = mix(col, mix(fake, refl, uRefl) * (1. - .62 * sh), fr);
  gl_FragColor = vec4(col * uDim, 1.);
}`;

/** shared: { tRefl, tShadow, uShadowMatrix } uniform condivisi (li aggiorna la catena di render). */
export function floorMaterial(size, shared) {
  return new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG,
    uniforms: {
      tRefl: shared.tRefl, tShadow: shared.tShadow, uShadowMatrix: shared.uShadowMatrix,
      uRefl: { value: 0 }, uShadow: { value: 0 }, uDim: { value: 1 },
      uSize: { value: new THREE.Vector3(...size) },
    },
  });
}
