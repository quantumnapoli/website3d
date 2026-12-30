// CardField: fino a qualche centinaio di card in una sola draw call. Le immagini stanno in un texture array;
// ogni card ha posizione, rotazione, misura, opacità, sfocatura, tinta e curvatura proprie.
// Le card con layer >= 100 sono "vive": disegni procedurali animati (mezzitoni, raggi, canneté, luce, codice, bottoni).
import * as THREE from 'three';

/** Carica le immagini in un DataArrayTexture (una sola texture, mipmap corrette, nessuna sbavatura tra vicine). */
export async function loadCardTextures(items, { width = 512, height = 640, onProgress } = {}) {
  const n = items.length;
  const data = new Uint8Array(width * height * 4 * n);
  const aspects = new Float32Array(n);
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  let done = 0;
  const imgs = await Promise.all(items.map((it) => new Promise((res) => {
    const im = new Image();
    im.onload = () => { onProgress && onProgress(++done / n); res(im); };
    im.onerror = () => { onProgress && onProgress(++done / n); res(null); };
    im.src = it.src;
  })));
  imgs.forEach((im, i) => {
    aspects[i] = im ? im.naturalWidth / im.naturalHeight : 0.8;
    ctx.fillStyle = '#17171c'; ctx.fillRect(0, 0, width, height);
    if (im) { ctx.save(); ctx.translate(0, height); ctx.scale(1, -1); ctx.drawImage(im, 0, 0, width, height); ctx.restore(); }
    data.set(ctx.getImageData(0, 0, width, height).data, i * width * height * 4);
  });
  const tex = new THREE.DataArrayTexture(data, width, height, n);
  tex.format = THREE.RGBAFormat;
  tex.type = THREE.UnsignedByteType;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  tex.onUpdate = () => { tex.image.data = null; tex.onUpdate = null; }; // la copia su CPU non serve più
  return { texture: tex, aspects, count: n };
}

const VERT = /* glsl */`
attribute vec3 iPos; attribute vec4 iQuat; attribute vec4 iSize; // larghezza, altezza, curvatura, raggio angoli
attribute vec4 iMeta; // layer, opacità, sfocatura, tinta
varying vec2 vL; varying vec4 vMeta; varying vec4 vSize; varying float vPad;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vMeta = iMeta; vSize = iSize;
  float pad = iMeta.z * 0.16 * iSize.y; // spazio per il bordo sfocato
  vPad = pad;
  vec2 l = position.xy * (iSize.xy + 2.0 * pad);
  vL = l;
  vec3 p = vec3(l, 0.0);
  if (abs(iSize.z) > 0.001) { // curva attorno all'asse verticale: iSize.z = 1 / raggio
    float a = l.x * iSize.z;
    p.x = sin(a) / iSize.z; p.z = (cos(a) - 1.0) / iSize.z;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(qrot(iQuat, p) + iPos, 1.0);
  if (iMeta.y < 0.004 || iSize.y < 0.0005) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

/** GLSL dei disegni animati: vec3 live(int id, vec2 uv, float seed). Vuole uTime, uC0, uC1, uInk, uPaper. */
export const LIVE_GLSL = /* glsl */`
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 live(int id, vec2 uv, float seed) {
  float t = uTime + seed * 3.0;
  if (id == 0) { // mezzitoni
    vec2 g = uv * vec2(20.0, 25.0); vec2 c = floor(g);
    float n = noise(c * 0.16 + vec2(t * 0.35, -t * 0.22)) * 0.75 + noise(c * 0.5 - t * 0.2) * 0.25;
    float r = smoothstep(0.32, 0.85, n) * 0.62;
    float d = length(fract(g) - 0.5);
    return mix(uInk, uC0, smoothstep(r + 0.07, r - 0.07, d));
  }
  if (id == 1) { // raggi
    vec2 p = uv - 0.5; p.y *= 1.25;
    float a = atan(p.y, p.x), r = length(p);
    float s = 0.5 + 0.5 * sin(a * 8.0 + sin(r * 9.0 - t * 1.4) * 1.3);
    float s2 = 0.5 + 0.5 * sin(a * 4.0 - r * 12.0 + t);
    return mix(mix(uC0, uPaper, s * s), uInk, s2 * 0.55 * smoothstep(0.0, 0.5, r));
  }
  if (id == 2) { // canneté
    float k = 9.0; float X = uv.x * k, c = floor(X), f = X - c;
    float e = smoothstep(0.94, 1.0, f); // raccordo tra una canna e l'altra, senza puntini
    float y0 = uv.y + (c / k) * 0.55 + f * 0.09 + sin(t * 0.6 + c * 0.25) * 0.12;
    float y1 = uv.y + ((c + 1.0) / k) * 0.55 + sin(t * 0.6 + (c + 1.0) * 0.25) * 0.12;
    float y = mix(y0, y1, e);
    vec3 col = mix(uC1, uPaper, smoothstep(0.35, 0.8, y));
    col = mix(uInk, col, smoothstep(0.12, 0.5, abs(y - 0.95)));
    return col * (0.82 + 0.18 * mix(f, 0.0, e));
  }
  if (id == 3) { // lama di luce
    float y = uv.y - 0.45 - sin(uv.x * 2.6 + t * 0.7) * 0.13;
    float b = exp(-abs(y) * 17.0), g = exp(-max(y, 0.0) * 5.0) * step(0.0, y) + exp(min(y, 0.0) * 13.0) * step(y, 0.0);
    return uInk + mix(uC0, uC1, uv.x) * g * 0.75 + uPaper * b * 0.9;
  }
  if (id == 4) { // righe di codice
    vec2 g = uv * vec2(30.0, 34.0); vec2 c = floor(g), f = fract(g);
    float len = hash(vec2(c.y + floor(t * 1.5), seed)) * 26.0 + 2.0, ind = floor(hash(vec2(c.y, 3.0)) * 5.0) * 2.0;
    float on = step(ind, c.x) * step(c.x, len) * step(0.22, hash(c + floor(t * 1.5))) * step(0.12, f.x) * step(0.24, f.y);
    return mix(uInk, mix(uC0, uPaper, step(0.72, hash(c.yy + 7.0))), on);
  }
  // due bottoni che si premono a turno
  vec2 p = uv - 0.5; p.y *= 1.25;
  float s0 = 0.5 + 0.5 * sin(t * 2.2), s1 = 1.0 - s0;
  float d0 = length(p - vec2(0.0, 0.27)) - 0.21 - s0 * 0.03, d1 = length(p + vec2(0.0, 0.27)) - 0.21 - s1 * 0.03;
  vec3 col = uPaper; float aa = fwidth(d0) + 0.001;
  col = mix(col, uC0, smoothstep(aa, 0.0, d0)); col = mix(col, uC1, smoothstep(aa, 0.0, d1));
  return col;
}
`;

const FRAG = /* glsl */`
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uTex; uniform float uTime; uniform vec3 uTint, uC0, uC1, uInk, uPaper;
varying vec2 vL; varying vec4 vMeta; varying vec4 vSize; varying float vPad;
${LIVE_GLSL}
void main() {
  vec2 half_ = vSize.xy * 0.5;
  vec2 uv = vL / vSize.xy + 0.5;
  float rad = min(vSize.w, min(half_.x, half_.y));
  vec2 q = abs(vL) - half_ + rad;
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  float aa = fwidth(sd) * 0.7;
  float alpha = vPad > 0.0001 ? 1.0 - smoothstep(-vPad * 1.1, vPad, sd) : 1.0 - smoothstep(-aa, aa, sd);
  alpha *= vMeta.y;
  if (alpha < 0.004) discard;
  uv = clamp(uv, 0.002, 0.998);
  vec3 col;
  if (vMeta.x > 99.5) col = live(int(mod(vMeta.x - 100.0 + 0.1, 6.0)), uv, floor((vMeta.x + 0.5) / 6.0) - 16.0);
  else if (vMeta.z > 0.02) { // sfocatura: mip più piccole e quattro prese
    float b = vMeta.z * 5.6; vec2 o = vec2(vMeta.z * 0.022);
    col = (texture(uTex, vec3(uv + o, vMeta.x), b).rgb + texture(uTex, vec3(uv - o, vMeta.x), b).rgb
      + texture(uTex, vec3(uv + vec2(o.x, -o.y), vMeta.x), b).rgb + texture(uTex, vec3(uv + vec2(-o.x, o.y), vMeta.x), b).rgb) * 0.25;
  } else col = texture(uTex, vec3(uv, vMeta.x)).rgb;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, uTint * (0.35 + l * 1.3), vMeta.w);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;

/** Stato di una card: lo riempiono le disposizioni e lo legge CardField.write(). */
export const makeCard = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), h: 1, w: 0.8, bend: 0, r: 0.02, layer: 0, alpha: 1, blur: 0, tint: 0 });

export class CardField {
  constructor({ count, textures, segments = 14, colors = {} }) {
    this.count = count;
    this.cards = Array.from({ length: count }, makeCard);
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1, segments, 1);
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    const mk = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.aPos = mk(3); this.aQuat = mk(4); this.aSize = mk(4); this.aMeta = mk(4);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iQuat', this.aQuat); g.setAttribute('iSize', this.aSize); g.setAttribute('iMeta', this.aMeta);
    g.instanceCount = count;
    const col = (v, d) => ({ value: new THREE.Color(v || d) });
    this.uniforms = {
      uTex: { value: textures.texture }, uTime: { value: 0 }, uTint: col(colors.tint, '#ff3b47'),
      uC0: col(colors.a, '#3461ff'), uC1: col(colors.b, '#ff3b47'), uInk: col(colors.ink, '#08080c'), uPaper: col(colors.paper, '#f3f2ee'),
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    mat.forceSinglePass = true;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.order = this.cards.map((_, i) => i);
    this.depth = new Float32Array(count);
    this._v = new THREE.Vector3();
  }

  /** Scrive gli attributi in ordine di profondità (dal fondo verso la camera), così le trasparenze sono giuste. */
  write(camera) {
    const { cards, order, depth, _v } = this;
    camera.updateMatrixWorld();
    for (let i = 0; i < cards.length; i++) depth[i] = -_v.copy(cards[i].p).applyMatrix4(camera.matrixWorldInverse).z;
    order.sort((a, b) => depth[b] - depth[a]);
    const P = this.aPos.array, Q = this.aQuat.array, S = this.aSize.array, M = this.aMeta.array;
    for (let k = 0; k < order.length; k++) {
      const c = cards[order[k]], k4 = k * 4;
      P[k * 3] = c.p.x; P[k * 3 + 1] = c.p.y; P[k * 3 + 2] = c.p.z;
      Q[k4] = c.q.x; Q[k4 + 1] = c.q.y; Q[k4 + 2] = c.q.z; Q[k4 + 3] = c.q.w;
      S[k4] = c.w; S[k4 + 1] = c.h; S[k4 + 2] = c.bend; S[k4 + 3] = c.r;
      M[k4] = c.layer; M[k4 + 1] = c.alpha; M[k4 + 2] = c.blur; M[k4 + 3] = c.tint;
    }
    this.aPos.needsUpdate = this.aQuat.needsUpdate = this.aSize.needsUpdate = this.aMeta.needsUpdate = true;
  }
}

/** Interpola due stati di card (usato per passare da una disposizione all'altra). */
export function lerpCard(out, a, b, m) {
  out.p.lerpVectors(a.p, b.p, m);
  out.q.slerpQuaternions(a.q, b.q, m);
  for (const k of ['h', 'w', 'bend', 'r', 'alpha', 'blur', 'tint']) out[k] = a[k] + (b[k] - a[k]) * m;
  out.layer = m < 0.5 ? a.layer : b.layer;
  return out;
}
