// KineticStrip: sei strisce di testo che prendono la forma di anelli ritorti, bandiera, toro, barra, tunnel o
// stelle filanti e si trasformano l'una nell'altra. Tutto nel vertex shader: su CPU cambiano solo pochi uniform.
import * as THREE from 'three';
import { SDF_GLSL } from './sdf.js';

export const SHAPES = { rings: 0, flag: 1, torus: 2, bar: 3, tunnel: 4, streamers: 5, orbit: 6 };
/** Lunghezza media di una striscia / larghezza della striscia, per tenere il testo in proporzione. */
const RATIO = [2 * Math.PI * 1.25 / 0.8, 6 / 0.62, 2 * Math.PI * 1.55 / 0.72, 7 / 0.98, 2 * Math.PI * 1.5 / 0.75, 15 / 0.62, 2 * Math.PI * 2.05 / 0.62];

const VERT = /* glsl */`
attribute float aU; attribute float aV; attribute float aLane;
uniform float uTime, uMix, uLanes, uScroll, uTwist, uFlow;
uniform int uA, uB;
uniform float uRepA, uRepB;
uniform vec2 uGrid;      // passo della griglia di anelli
uniform float uCols;
uniform vec3 uPointer;   // puntatore nel piano dell'oggetto
varying vec2 vUv; varying float vLane; varying float vDepth; varying float vU; varying vec3 vP; varying float vRun; varying float vM;
const float TAU = 6.28318530718;

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

vec3 shape(int id, float u, float v, float lane) {
  float w = v - 0.5;
  float th = u * TAU;
  if (id == 0) { // anelli ritorti: il profilo della fascia fa un giro completo lungo l'anello
    float phi = sin(th + uTime * 0.35 + lane * 0.6) * (0.8 + uTwist) + 0.2;
    vec3 n = vec3(cos(th), 0.0, sin(th));
    vec3 band = cos(phi) * vec3(0.0, 1.0, 0.0) + sin(phi) * n;
    vec3 p = n * 1.25 + band * w * 0.8;
    p.yz = rot(0.62) * p.yz;
    p.xy = rot(0.32) * p.xy;
    float col = mod(lane, uCols), row = floor(lane / uCols);
    float rows = ceil(uLanes / uCols);
    p.x += (col - (uCols - 1.0) * 0.5) * uGrid.x;
    p.y -= (row - (rows - 1.0) * 0.5) * uGrid.y;
    return p;
  }
  if (id == 1) { // bandiera
    float x = (u - 0.5) * 6.0;
    float y = ((uLanes - 1.0) * 0.5 - lane + w) * 0.62;
    float a = smoothstep(0.0, 0.5, u) * 0.6 + 0.4;
    float z = (sin(x * 1.25 - uTime * 1.9 + y * 0.55) * 0.55 + sin(x * 2.3 + y * 1.2 - uTime * 1.3) * 0.2) * a;
    y += sin(x * 0.95 - uTime * 1.5) * 0.32 * a;
    x += sin(y * 1.1 + uTime) * 0.12;
    return vec3(x, y, z);
  }
  if (id == 2) { // toro
    float ph = (lane + v) / uLanes * TAU + uTime * 0.35;
    float r = 0.8 + sin(th * 3.0 + uTime) * 0.03;
    vec3 n = vec3(cos(th), sin(th), 0.0);
    return n * (1.55 + cos(ph) * r) + vec3(0.0, 0.0, sin(ph) * r);
  }
  if (id == 3) { // barra ritorta: sei facce, il bordo resta vivo
    float a = lane / uLanes * TAU + (u - 0.5) * (4.4 + uTwist * 3.0) + uTime * 0.5;
    float ap = 0.86;
    vec2 q = rot(-a) * vec2(ap, w * 0.994);
    return vec3((u - 0.5) * 7.0, q.y, q.x);
  }
  if (id == 4) { // tunnel: anelli in fila, si guarda da dentro
    float d = lane + v;
    float r = 1.5 + 0.18 * sin(th * 2.0 + d * 0.8 + uTime * 0.7);
    float a = th + d * 0.22 + uTime * 0.12 * (mod(lane, 2.0) * 2.0 - 1.0);
    return vec3(cos(a) * r, sin(a) * r, 2.6 - d * 1.5);
  }
  if (id == 5) { // stelle filanti: la striscia si arriccia attorno all'asse verticale
    float k = lane / (uLanes - 1.0);
    float s = (u - 0.5) * 15.0;
    float ph = s * (0.85 + 0.12 * sin(lane * 2.1)) + lane * 1.9 + uTime * 0.28;
    float amp = 0.95 + 0.35 * sin(lane * 1.7 + 0.6);
    float x = s * 0.86 + sin(ph) * amp;
    float y = mix(2.55, -2.55, k) + sin(s * 0.55 + lane * 2.3 + uTime * 0.35) * 0.5 + cos(ph * 0.5 + lane) * 0.22;
    float z = cos(ph) * amp - 0.4 + sin(lane * 3.0) * 0.5;
    float lean = sin(ph * 0.5 + lane) * 0.25;
    return vec3(x + w * 0.62 * lean, y + w * 0.62, z);
  }
  // orbita attorno a un prodotto
  vec3 p = vec3(sin(th) * 2.05, w * 0.62, cos(th) * 2.05);
  p.yz = rot(-0.16) * p.yz;
  p.xy = rot(-0.22) * p.xy;
  return p;
}

void main() {
  // ogni striscia parte un attimo dopo la precedente, e la trasformazione corre lungo la striscia
  float m = clamp(uMix * 1.55 - aLane / uLanes * 0.35 - aU * 0.2, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 a = shape(uA, aU, aV, aLane);
  vec3 p = a;
  if (m > 0.0 && uA != uB) {
    vec3 b = shape(uB, aU, aV, aLane);
    p = mix(a, b, m);
    p.z += sin(m * 3.14159) * 0.7 * sin(aLane * 1.9 + 0.5);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float dir = mod(aLane, 2.0) * 2.0 - 1.0;
  if (uFlow < 0.5) dir = 1.0;
  float rep = mix(uRepA, uRepB, m);
  vM = m;
  vUv = vec2(aU * rep + uScroll * dir + aLane * 0.37, aV);
  vU = aU; vRun = aU * rep; vLane = aLane; vDepth = -mv.z; vP = p;
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uSdf;
uniform vec3 uFront, uFrontInk, uBack, uBackInk, uHaze;
uniform vec3 uLane[7];
uniform float uVaried, uTime, uWave, uWeight, uCut, uHazeNear, uHazeFar, uGrad, uReveal, uOpacity, uShade;
varying vec2 vUv; varying float vLane; varying float vDepth; varying float vU; varying vec3 vP; varying float vRun; varying float vM;
uniform float uSideA, uSideB;
${SDF_GLSL}
vec3 gradient(float k) { // sette colori, dall'alto in basso
  float x = clamp(k, 0.0, 1.0) * 6.0;
  int i = int(floor(x));
  vec3 a = uLane[0], b = uLane[1];
  for (int j = 0; j < 6; j++) if (j == i) { a = uLane[j]; b = uLane[j + 1]; }
  if (i >= 6) return uLane[6];
  return mix(a, b, fract(x));
}
void main() {
  bool front = gl_FrontFacing == ((vM < 0.5 ? uSideA : uSideB) > 0.0);
  // onda di peso: le lettere ingrassano e dimagriscono mentre corrono sulla striscia
  float w = uWeight + uWave * sin(vU * 12.566 - uTime * 1.6 + vLane * 0.9);
  float ink = sdfText(uSdf, vUv, w);
  vec3 lane = vec3(0.0);
  int li = int(vLane + 0.5);
  for (int j = 0; j < 7; j++) if (j == li) lane = uLane[j];
  vec3 fg = front ? uFrontInk : uBackInk;
  vec3 bg = front ? mix(uFront, lane, uVaried) : mix(uBack, lane * 0.62, uVaried);
  if (uGrad > 0.5) {
    vec3 g = gradient(0.5 - vP.y / 6.2 + sin(vP.x * 0.35) * 0.06);
    bg = front ? g : g * 0.5;
    fg = front ? uFrontInk : mix(uFrontInk, g, 0.12);
  }
  float haze = smoothstep(uHazeNear, uHazeFar, vDepth);
  if (uCut > 0.5) {
    float r = smoothstep(0.0, 0.12, uReveal * 1.12 - abs(fract(vU + 0.5) - 0.5) * 2.0);
    float al = ink * uOpacity * r * mix(1.0, 0.22, haze);
    if (al < 0.01) discard;
    gl_FragColor = vec4(fg, al);
  } else {
    vec3 col = mix(bg, fg, ink);
    col *= 1.0 - uShade * (1.0 - smoothstep(0.0, 0.08, min(vUv.y, 1.0 - vUv.y))) * 0.35;
    gl_FragColor = vec4(mix(col, uHaze, haze), 1.0);
  }
  #include <colorspace_fragment>
}
`;

export class KineticStrip {
  constructor({ lanes = 6, segments = 260, across = 6, cut = false, gradient = false, sdf }) {
    const verts = lanes * (segments + 1) * (across + 1);
    const aU = new Float32Array(verts), aV = new Float32Array(verts), aL = new Float32Array(verts);
    const idx = [];
    let k = 0;
    for (let l = 0; l < lanes; l++) {
      const base = k;
      for (let i = 0; i <= segments; i++) for (let j = 0; j <= across; j++) { aU[k] = i / segments; aV[k] = j / across; aL[k] = l; k++; }
      const row = across + 1;
      for (let i = 0; i < segments; i++) for (let j = 0; j < across; j++) {
        const a = base + i * row + j, b = a + row;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    g.setAttribute('aU', new THREE.BufferAttribute(aU, 1));
    g.setAttribute('aV', new THREE.BufferAttribute(aV, 1));
    g.setAttribute('aLane', new THREE.BufferAttribute(aL, 1));
    g.setIndex(idx);
    this.uniforms = {
      uSdf: { value: null }, uTime: { value: 0 }, uMix: { value: 0 }, uLanes: { value: lanes }, uScroll: { value: 0 }, uTwist: { value: 0 }, uFlow: { value: 1 },
      uA: { value: 0 }, uB: { value: 0 }, uRepA: { value: 3 }, uRepB: { value: 3 }, uSideA: { value: -1 }, uSideB: { value: -1 }, uGrid: { value: new THREE.Vector2(3.4, 2.7) }, uCols: { value: 3 },
      uPointer: { value: new THREE.Vector3() },
      uFront: { value: new THREE.Color('#08080a') }, uFrontInk: { value: new THREE.Color('#fff') }, uBack: { value: new THREE.Color('#f00') }, uBackInk: { value: new THREE.Color('#08080a') },
      uHaze: { value: new THREE.Color('#000') }, uHazeNear: { value: 50 }, uHazeFar: { value: 60 },
      uLane: { value: Array.from({ length: 7 }, () => new THREE.Color('#fff')) },
      uVaried: { value: 0 }, uWave: { value: 0.09 }, uWeight: { value: 0 }, uCut: { value: cut ? 1 : 0 }, uGrad: { value: gradient ? 1 : 0 },
      uReveal: { value: 1 }, uOpacity: { value: 1 }, uShade: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, side: THREE.DoubleSide, transparent: cut, depthWrite: !cut });
    // con DoubleSide e trasparenza three disegna due volte: qui basta una
    mat.forceSinglePass = true;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.aspect = 1;
    if (sdf) this.setText(sdf);
  }

  setText(sdf) {
    this.uniforms.uSdf.value = sdf.texture;
    this.aspect = sdf.aspect;
    this._rep();
  }

  /** Numero intero di ripetizioni: così gli anelli chiusi non mostrano la giunta. */
  _rep() {
    const r = (id) => Math.max(1, Math.round(RATIO[id] / this.aspect)) * (id === SHAPES.streamers ? 1.15 : 1);
    this.uniforms.uRepA.value = r(this.uniforms.uA.value) * this.flip(this.uniforms.uA.value);
    this.uniforms.uRepB.value = r(this.uniforms.uB.value) * this.flip(this.uniforms.uB.value);
    this.uniforms.uSideA.value = this.flip(this.uniforms.uA.value);
    this.uniforms.uSideB.value = this.flip(this.uniforms.uB.value);
  }

  /** Verso di lettura (e faccia esterna) per forma: sugli anelli visti da fuori il testo va percorso al contrario. */
  flip(id) { return id === SHAPES.rings ? -1 : 1; }

  /** Forma di partenza, forma di arrivo e avanzamento 0..1. */
  morph(a, b, m) {
    const u = this.uniforms;
    if (u.uA.value !== a || u.uB.value !== b) { u.uA.value = a; u.uB.value = b; this._rep(); }
    u.uMix.value = m;
  }
}
