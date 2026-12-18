// Two Buttons Lab, 07 Gelatina: il testo è fatto di gelatina di lampone, in piedi su un piano lucido.
// - Ogni lettera (ogni pezzo staccato del testo) è un corpo morbido 2D: una griglia di masse che copre la sagoma,
//   tenuta insieme da vincoli di distanza (XPBD a piccoli passi) e da uno shape matching che le ricorda la forma.
// - La sagoma resta quella vera del carattere: la mesh deformata porta con sé una texture con maschera e "altezza"
//   (profilo arrotondato ricavato dalla distanza dal bordo). Da lì lo shader ricava le normali e disegna
//   traslucenza, assorbimento (bordi più saturi), rifrazione del fondo, riflessi bianchi netti e bollicine.
// - Sul piano: ombra colorata con caustica (la luce passa attraverso la gelatina) e riflesso.
// - Trascinando si tira una lettera; al rilascio trema a lungo. Un tocco manda un'onda che attraversa tutte le lettere.
// - Al nuovo testo le lettere cadono dall'alto e rimbalzano.
import {
  THREE, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion,
} from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

const DEBUG = new URLSearchParams(location.search).has('debug'); // prima di initLab, che riscrive l'indirizzo
const lab = initLab({ id: '07', hint: 'Tira una lettera e lasciala andare. Tocca il piano: arriva un’onda.' });

// gusti: colori di assorbimento e di luce interna (lampone)
const FLAVOR = {
  sigma: [0.1, 1.95, 1.35],   // quanto assorbe R, G, B per unità di spessore
  glow: [1.0, 0.36, 0.44],    // luce diffusa dentro la gelatina
  deep: [0.55, 0.02, 0.12],   // colore nelle zone più spesse e nell'ombra
  shadow: [0.9, 0.5, 0.58], // tinta dell'ombra sul piano
  caustic: [1.0, 0.42, 0.5],  // luce concentrata dentro l'ombra
};

/* ------------------------------------------------------------------ */
/* Testo -> maschera, componenti, mappa delle altezze                  */
/* ------------------------------------------------------------------ */
// distanza euclidea esatta (Felzenszwalb) su una griglia: f = 0 fuori, INF dentro
function edt1d(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
function edt(inside, w, h) {
  const INF = 1e20, n = Math.max(w, h);
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = inside[i] ? INF : 0;
  const f = new Float32Array(n), d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(d[x]);
  }
  return g;
}

// impaginazione: una riga sullo stesso piano; in verticale, se le parole sono più d'una, due righe su due gradini
const TRACK = 0.05; // spaziatura tra le lettere (in em): la gelatina si gonfia e non deve toccare la vicina
function planRows(W, H, floorY) {
  const f = lab.font;
  const text = f.upper ? lab.text.toUpperCase() : lab.text;
  const words = text.split(/\s+/).filter(Boolean);
  const portrait = H > W * 1.1;
  let lines = [text];
  if (portrait && words.length > 1 && text.length > 8) {
    let best = null;
    for (let k = 1; k < words.length; k++) {
      const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
      const sc = Math.max(a.length, b.length);
      if (!best || sc < best.sc) best = { sc, lines: [a, b] };
    }
    lines = best.lines;
  }
  const m = document.createElement('canvas').getContext('2d');
  m.font = lab.cssFont(100);
  let asc = 0, desc = 0, widest = 1;
  for (const l of lines) {
    const mt = m.measureText(l);
    asc = Math.max(asc, mt.actualBoundingBoxAscent || 72); desc = Math.max(desc, mt.actualBoundingBoxDescent || 20);
    widest = Math.max(widest, mt.width + TRACK * 100 * (l.length - 1));
  }
  const maxW = W * (W < 760 ? 0.92 : 0.84);
  const rows = lines.length;
  const maxH = rows > 1 ? (floorY - 120) / (rows * 1.25) : Math.min(floorY - 90, H * (W < 760 ? 0.36 : 0.46));
  const size = Math.min(maxW / widest * 100, maxH / (asc + desc) * 100);
  const step = (asc + desc) / 100 * size * 1.12 + size * 0.1;
  return { size, asc: asc / 100 * size, desc: desc / 100 * size, rows: lines.map((l, i) => ({ text: l, floorY: floorY - (rows - 1 - i) * step })) };
}
function layoutText(W, plan, row) {
  const { size } = plan;
  const text = row.text;
  const pad = Math.ceil(size * 0.12);
  const S = Math.min(1.5, (window.devicePixelRatio || 1));
  const m = document.createElement('canvas').getContext('2d');
  m.font = lab.cssFont(size);
  const chars = [...text];
  const tr = size * TRACK;
  const widths = chars.map((ch) => m.measureText(ch).width);
  // larghezza con la spaziatura: carattere per carattere, con la crenatura della coppia
  let width = 0;
  const xs = [];
  for (let i = 0; i < chars.length; i++) {
    xs.push(width);
    const pair = i < chars.length - 1 ? m.measureText(chars[i] + chars[i + 1]).width - widths[i] - widths[i + 1] : 0;
    width += widths[i] + pair + tr;
  }
  width -= tr;
  const cw = Math.ceil(width + pad * 2), ch = Math.ceil(plan.asc + plan.desc + pad * 2);
  const c = document.createElement('canvas');
  c.width = Math.ceil(cw * S); c.height = Math.ceil(ch * S);
  const g = c.getContext('2d');
  g.scale(S, S);
  g.font = lab.cssFont(size);
  g.fillStyle = '#000';
  g.textBaseline = 'alphabetic';
  chars.forEach((chr, i) => g.fillText(chr, pad + xs[i], pad + plan.asc));
  // posizione nello schermo: il piede delle lettere (senza discendenti) sul piano
  const left = (W - cw) / 2, top = row.floorY - (pad + plan.asc);
  return { canvas: c, S, size, left, top, cw, ch, floorY: row.floorY, baseline: pad + plan.asc };
}

function analyse(t) {
  const { canvas, S } = t;
  const w = canvas.width, h = canvas.height;
  const a = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alpha[i] = a[i * 4 + 3];
  const inside = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) inside[i] = alpha[i] >= 128 ? 1 : 0;
  // componenti connesse (ogni lettera, ogni puntino della i, ogni accento)
  const label = new Int32Array(w * h);
  const comps = [];
  const stack = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!inside[i] || label[i]) continue;
    const id = comps.length + 1;
    let sp = 0; stack[sp++] = i; label[i] = id;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
    while (sp) {
      const p = stack[--sp];
      const x = p % w, y = (p / w) | 0;
      area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && inside[p - 1] && !label[p - 1]) { label[p - 1] = id; stack[sp++] = p - 1; }
      if (x < w - 1 && inside[p + 1] && !label[p + 1]) { label[p + 1] = id; stack[sp++] = p + 1; }
      if (y > 0 && inside[p - w] && !label[p - w]) { label[p - w] = id; stack[sp++] = p - w; }
      if (y < h - 1 && inside[p + w] && !label[p + w]) { label[p + w] = id; stack[sp++] = p + w; }
    }
    comps.push({ id, x0, y0, x1, y1, area });
  }
  // i bordi sfumati (alfa < 128) vanno alla componente vicina
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (label[i] || !alpha[i]) continue;
      const n = label[i - 1] || label[i + 1] || label[i - w] || label[i + w] || label[i - w - 1] || label[i - w + 1] || label[i + w - 1] || label[i + w + 1];
      if (n) label[i] = -n; // negativo: solo bordo
    }
  }
  const dist = edt(inside, w, h);
  const minArea = (t.size * 0.045 * S) ** 2;
  // puntini delle i, accenti, apostrofi: diventano parte della lettera più vicina (stesso corpo),
  // così non cadono per conto loro e la parola resta leggibile
  const kept = comps.filter((c) => c.area >= minArea);
  const tall = Math.max(...kept.map((c) => c.y1 - c.y0), 1);
  const big = kept.filter((c) => (c.y1 - c.y0) > tall * 0.4);
  const groups = big.map((c) => ({ ids: new Set([c.id]), x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }));
  for (const c of kept) {
    if (big.includes(c)) continue;
    const cx = (c.x0 + c.x1) / 2;
    let best = null, bd = Infinity;
    groups.forEach((g) => {
      const d = cx < g.x0 ? g.x0 - cx : cx > g.x1 ? cx - g.x1 : 0;
      const dd = d * 4 + Math.abs((c.y0 + c.y1) / 2 - (g.y0 + g.y1) / 2) * 0.1;
      if (dd < bd) { bd = dd; best = g; }
    });
    if (!best) { groups.push({ ids: new Set([c.id]), x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }); continue; }
    best.ids.add(c.id);
    best.x0 = Math.min(best.x0, c.x0); best.y0 = Math.min(best.y0, c.y0);
    best.x1 = Math.max(best.x1, c.x1); best.y1 = Math.max(best.y1, c.y1);
  }
  return { w, h, alpha, label, dist, comps: groups };
}

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const QUAD_VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
// fondo: parete e piano lucido raccordati (limbo da studio), ombra colorata con caustica
const BG_FRAG = /* glsl */`
  uniform vec2 uRes;      // px CSS
  uniform float uFloor;   // quota del piano (px dal basso)
  uniform sampler2D uShadow;
  uniform vec2 uShTexel;
  uniform vec3 uShadowTint, uCaustic;
  uniform float uSize;
  uniform float uTwo;      // 1 se c'è il gradino per la seconda riga
  uniform float uFloorTop; // quota del gradino (px dal basso)
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 p = vUv * uRes;
    float y = p.y - uFloor;
    float xr = (p.x - uRes.x * 0.5) / uRes.x;
    // parete: più chiara in alto a sinistra, dove sta la luce
    vec3 wallTop = vec3(0.955, 0.965, 0.94), wallLow = vec3(0.905, 0.925, 0.885);
    vec3 wall = mix(wallLow, wallTop, smoothstep(0.0, uRes.y - uFloor, y));
    wall *= 1.0 - 0.05 * smoothstep(0.1, 0.7, abs(xr + 0.1));
    // piano: lucido, più scuro verso chi guarda
    // il piano continua dietro le lettere fino all'orizzonte, poco sopra il loro piede
    vec3 floorFar = vec3(0.872, 0.894, 0.852), floorNear = vec3(0.815, 0.842, 0.795);
    float hz = uSize * 0.34;
    vec3 flo = mix(floorNear, floorFar, smoothstep(-uFloor, hz, y));
    float k = smoothstep(hz - uSize * 0.05, hz + uSize * 0.22, y);
    vec3 col = mix(flo, wall, k);
    // riflesso della luce sul piano lucido
    col += vec3(0.045) * exp(-pow((y + uSize * 0.32) / (uSize * 0.2), 2.0)) * (1.0 - smoothstep(0.0, 0.5, abs(xr)));
    // gradino per la riga di sopra: faccia verticale, spigolo luminoso, piano lucido sopra
    float yt = p.y - uFloorTop, hzT = uSize * 0.2, dT = uSize * 0.12;
    float faceTop = uFloorTop - dT;
    float topBand = 0.0;
    if (uTwo > 0.5) {
      vec3 face = mix(vec3(0.858, 0.878, 0.838), vec3(0.9, 0.915, 0.88), smoothstep(uFloor + hz, faceTop, p.y));
      vec3 topS = mix(floorNear * 1.05, floorFar, smoothstep(-dT, hzT, yt));
      vec3 upper = p.y < faceTop ? face : mix(topS, wall, smoothstep(hzT - uSize * 0.03, hzT + uSize * 0.2, yt));
      upper += vec3(0.06) * exp(-pow((p.y - faceTop) / 1.3, 2.0));
      upper *= 1.0 - 0.06 * exp(-max(faceTop - p.y, 0.0) / 6.0) * step(p.y, faceTop); // ombra sotto lo spigolo
      col = mix(col, upper, smoothstep(hz - uSize * 0.03, hz + uSize * 0.03, y));
      topBand = step(faceTop, p.y) * (1.0 - smoothstep(hzT - uSize * 0.04, hzT + uSize * 0.1, yt));
    }
    // ombra: sfocata a 9 punti
    vec4 s = vec4(0.0);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      s += texture2D(uShadow, vUv + vec2(float(i), float(j)) * uShTexel * 1.6);
    }
    s /= 9.0;
    float onFloor = 1.0 - smoothstep(hz - uSize * 0.06, hz + uSize * 0.12, y);
    if (uTwo > 0.5) onFloor = max(onFloor * (1.0 - smoothstep(hz - uSize * 0.03, hz, y)), topBand);
    float cov = s.g * onFloor, th = s.r * onFloor;
    // vicino al contatto l'ombra è più scura
    float contact = max(exp(-abs(y) / (uSize * 0.04)), uTwo * exp(-abs(yt) / (uSize * 0.04)));
    col *= mix(vec3(1.0), uShadowTint, cov * (0.55 + 0.35 * contact));
    col *= 1.0 - cov * contact * 0.18;
    // caustica: la gelatina fa da lente e concentra la luce al centro dell'ombra
    col += uCaustic * smoothstep(0.35, 1.0, th / max(cov, 0.05)) * cov * 0.32;
    // grana leggerissima, per togliere le bande nei gradienti
    col += (hash(p) - 0.5) * 0.012;
    gl_FragColor = vec4(col, 1.0);
  }
`;
const COPY_FRAG = /* glsl */`
  uniform sampler2D uTex;
  varying vec2 vUv;
  void main() { gl_FragColor = texture2D(uTex, vUv); }
`;
// le lettere: posizione in px CSS (y verso l'alto), uv nella texture della lettera, posizione a riposo
const BODY_VERT = /* glsl */`
  attribute vec2 rest;
  uniform vec2 uRes;
  uniform float uFloor;
  uniform float uMode;    // 0 lettera, 1 ombra, 2 riflesso
  varying vec2 vUv;
  varying vec2 vRest;
  varying float vH;
  void main() {
    vUv = uv; vRest = rest;
    vec2 p = position.xy;
    float hgt = p.y - uFloor;
    vH = hgt;
    if (uMode > 0.5 && uMode < 1.5) p = vec2(p.x + hgt * 0.34, uFloor + hgt * 0.2); // la luce viene da davanti a sinistra: l'ombra cade dietro, a destra
    if (uMode > 1.5) p = vec2(p.x, uFloor - hgt);
    gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0);
  }
`;
const JELLY_FRAG = /* glsl */`
  uniform sampler2D uTex;
  uniform vec2 uTexel;
  uniform sampler2D uBg;
  uniform vec2 uView;      // pixel del buffer
  uniform vec2 uRes;       // px CSS
  uniform float uDpr;
  uniform float uBevel;    // spessore del bordo arrotondato (px CSS)
  uniform float uTexS;     // pixel della texture per px CSS
  uniform vec3 uSigma, uGlow, uDeep;
  uniform float uAlpha;
  uniform float uSize;
  varying vec2 vUv;
  varying vec2 vRest;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float box(vec2 q, vec4 r, float s) {
    return smoothstep(r.x - s, r.x + s, q.x) * (1.0 - smoothstep(r.y - s, r.y + s, q.x))
         * smoothstep(r.z - s, r.z + s, q.y) * (1.0 - smoothstep(r.w - s, r.w + s, q.y));
  }
  void main() {
    vec4 s = texture2D(uTex, vUv);
    float m = s.g;
    if (m < 0.004) discard;
    float h = s.r;
    vec2 e = uTexel * 1.5;
    float hx = texture2D(uTex, vUv + vec2(e.x, 0.0)).r - texture2D(uTex, vUv - vec2(e.x, 0.0)).r;
    float hy = texture2D(uTex, vUv + vec2(0.0, e.y)).r - texture2D(uTex, vUv - vec2(0.0, e.y)).r;
    // pendenza in px di altezza per px a riposo (y a riposo verso il basso)
    vec2 gRest = vec2(hx, hy) * uBevel * uTexS / 3.0;
    // dalla posizione a riposo allo schermo (regola della catena con le derivate della mesh deformata)
    vec2 rx = dFdx(vRest) * uDpr, ry = dFdy(vRest) * uDpr;
    float gx = dot(gRest, rx), gy = dot(gRest, ry);
    vec3 N = normalize(vec3(-gx, -gy, 1.0));

    // rifrazione: il fondo (con ombre e riflessi) visto attraverso la gelatina
    vec2 sc = gl_FragCoord.xy / uView;
    vec2 off = -N.xy * (6.0 + 22.0 * h) / uRes;
    vec3 bg = texture2D(uBg, sc + off).rgb;
    // assorbimento (Beer-Lambert): dove la gelatina è spessa il colore si fa cupo, dove è sottile passa la luce
    float edge = 1.0 - N.z;
    float tau = 0.42 + 1.1 * h;
    vec3 trans = exp(-uSigma * tau);
    vec3 col = bg * trans;
    // luce diffusa sotto la superficie: le zone sottili si accendono di rosa
    col += uGlow * (1.0 - smoothstep(0.1, 0.9, h)) * 0.1;
    // caustica interna: la luce entra in alto a sinistra e si raccoglie sul bordo opposto
    vec2 away = normalize(vec2(0.62, -0.78));
    float side = dot(normalize(N.xy + 1e-5), away);
    float inner = smoothstep(0.1, 0.8, side) * smoothstep(0.03, 0.3, edge) * (1.0 - smoothstep(0.6, 0.97, edge));
    col += uGlow * inner * 0.38;
    // riflessione interna totale sul contorno: un filo più cupo segue il bordo
    col = mix(col, uDeep, smoothstep(0.72, 0.98, edge) * 0.65);
    // bollicine d'aria intrappolate, ferme nella gelatina
    vec2 cell = floor(vRest / (uSize * 0.11));
    vec2 f = fract(vRest / (uSize * 0.11)) - 0.5;
    float rnd = hash(cell);
    if (rnd > 0.86 && h > 0.6) {
      vec2 c = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.5 - 0.25;
      float r = 0.05 + 0.08 * hash(cell + 1.3);
      float d = length(f - c);
      float b = smoothstep(r, r * 0.7, d);
      col = mix(col, col * 1.25 + 0.04, b * 0.5);
      col += smoothstep(r * 0.45, 0.0, length(f - c + vec2(r * 0.35, -r * 0.35))) * 0.5 * b;
    }
    // riflessi: due softbox e una striscia di luce, riflessi netti e bianchi
    vec3 R = vec3(0.0, 0.0, -1.0) + 2.0 * N.z * N;
    vec2 q = R.xy / max(R.z, 0.05);
    float spec = box(q, vec4(-1.15, -0.42, 0.38, 1.05), 0.06) * 0.95 * (1.0 - smoothstep(0.55, 0.85, edge));
    spec += box(q, vec4(0.55, 1.4, -0.25, 0.75), 0.08) * 0.35;
    spec += smoothstep(2.2, 2.5, q.y) * smoothstep(-1.2, 0.0, q.x) * 0.5;
    spec += pow(max(dot(R, normalize(vec3(-0.42, 0.5, 0.76))), 0.0), 600.0) * 1.2;
    // Fresnel: ai bordi riflette di più l'ambiente chiaro
    float F = 0.03 + 0.97 * pow(edge, 5.0);
    col = mix(col, vec3(0.97, 0.93, 0.93), F * 0.12);
    col += spec * (0.25 + 0.75 * smoothstep(0.0, 0.25, h + edge));
    gl_FragColor = vec4(col, m * uAlpha);
  }
`;
// ombra: spessore e copertura, si tiene il massimo
const SHADOW_FRAG = /* glsl */`
  uniform sampler2D uTex;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    vec4 s = texture2D(uTex, vUv);
    gl_FragColor = vec4(s.r * s.g * uAlpha, s.g * uAlpha, 0.0, 1.0);
  }
`;
// riflesso sul piano lucido: sbiadisce in fretta allontanandosi dal piano
const REFL_FRAG = /* glsl */`
  uniform sampler2D uTex;
  uniform float uClip;
  uniform float uDpr;
  uniform vec3 uDeep, uGlow;
  uniform float uAlpha, uSize;
  varying vec2 vUv;
  varying float vH;
  void main() {
    if (gl_FragCoord.y / uDpr < uClip) discard;
    vec4 s = texture2D(uTex, vUv);
    float fade = exp(-max(vH, 0.0) / (uSize * 0.07)) * step(0.0, vH);
    vec3 c = mix(uDeep, uGlow, 0.35 + 0.3 * s.r);
    gl_FragColor = vec4(c, s.g * fade * 0.22 * uAlpha);
  }
`;

/* ------------------------------------------------------------------ */
/* Corpi morbidi                                                       */
/* ------------------------------------------------------------------ */
function makeBody(t, A, comp, cell) {
  const { S, left, top } = t;
  const { w, label, alpha, dist } = A;
  // riquadro della componente in px CSS
  const bx0 = comp.x0 / S, bx1 = (comp.x1 + 1) / S, by0 = comp.y0 / S, by1 = (comp.y1 + 1) / S;
  const nx = Math.max(2, Math.ceil((bx1 - bx0) / cell) + 1), ny = Math.max(2, Math.ceil((by1 - by0) / cell) + 1);
  const ox = bx0 - ((nx - 1) * cell - (bx1 - bx0)) / 2;
  // la fila di nodi più bassa coincide con il piede della lettera: così poggia davvero sul piano
  const oy = by1 - (ny - 1) * cell;
  const covered = (cx, cy) => {
    // la cella (cx, cy) contiene un pezzo della lettera?
    const x0 = (ox + cx * cell) * S, y0 = (oy + cy * cell) * S, sz = cell * S;
    for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) {
      const px = Math.min(A.w - 1, Math.max(0, Math.round(x0 + (a / 4) * sz))), py = Math.min(A.h - 1, Math.max(0, Math.round(y0 + (b / 4) * sz)));
      if (comp.ids.has(Math.abs(label[py * w + px])) && alpha[py * w + px] > 8) return true;
    }
    return false;
  };
  const nodeIdx = new Int32Array(nx * ny).fill(-1);
  const cells = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) if (covered(i, j)) cells.push([i, j]);
  const px = [], py = [];
  const node = (i, j) => {
    const k = j * nx + i;
    if (nodeIdx[k] < 0) { nodeIdx[k] = px.length / 1; px.push(ox + i * cell); py.push(oy + j * cell); }
    return nodeIdx[k];
  };
  const tris = [];
  const cons = new Map();
  const addC = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!cons.has(k)) cons.set(k, [a, b]); };
  for (const [i, j] of cells) {
    const a = node(i, j), b = node(i + 1, j), c = node(i, j + 1), d = node(i + 1, j + 1);
    tris.push(a, c, b, b, c, d);
    addC(a, b); addC(c, d); addC(a, c); addC(b, d); addC(a, d); addC(b, c);
  }
  // vincoli "di flessione" a due celle di distanza: la lettera non si affloscia
  const bend = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = nodeIdx[j * nx + i];
    if (a < 0) continue;
    if (i + 2 < nx && nodeIdx[j * nx + i + 1] >= 0 && nodeIdx[j * nx + i + 2] >= 0) bend.push(a, nodeIdx[j * nx + i + 2]);
    if (j + 2 < ny && nodeIdx[(j + 1) * nx + i] >= 0 && nodeIdx[(j + 2) * nx + i] >= 0) bend.push(a, nodeIdx[(j + 2) * nx + i]);
  }
  const n = px.length;
  const restX = new Float32Array(px), restY = new Float32Array(py);
  const cA = [], cB = [], cL = [], cK = [];
  for (const [a, b] of cons.values()) { cA.push(a); cB.push(b); cL.push(Math.hypot(px[a] - px[b], py[a] - py[b])); cK.push(0); }
  for (let k = 0; k < bend.length; k += 2) { const a = bend[k], b = bend[k + 1]; cA.push(a); cB.push(b); cL.push(Math.hypot(px[a] - px[b], py[a] - py[b])); cK.push(1); }

  // texture della lettera: maschera e altezza (profilo arrotondato), solo i suoi pixel
  const m = Math.ceil(cell * S * 1.2);
  const tx0 = Math.max(0, comp.x0 - m), ty0 = Math.max(0, comp.y0 - m);
  const tx1 = Math.min(A.w - 1, comp.x1 + m), ty1 = Math.min(A.h - 1, comp.y1 + m);
  const tw = tx1 - tx0 + 1, th = ty1 - ty0 + 1;
  const bevel = t.size * 0.12 * S; // in pixel della texture
  const H0 = new Float32Array(tw * th), M0 = new Float32Array(tw * th);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const si = (ty0 + y) * A.w + (tx0 + x);
    if (!comp.ids.has(Math.abs(label[si]))) continue;
    const d = dist[si];
    const u = Math.min(d / bevel, 1);
    // profilo a cuscino: bordo tondo, sommità appena bombata
    H0[y * tw + x] = Math.sqrt(1 - (1 - u) * (1 - u)) * 0.85 + 0.3 * Math.min(d / (bevel * 2.5), 1);
    M0[y * tw + x] = alpha[si] / 255;
  }
  // sfocatura del profilo: niente spigoli sulle creste interne (dove la distanza dal bordo fa angolo)
  const blur = (src, r) => {
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let y = 0; y < th; y++) {
      let acc = 0; const row = y * tw;
      for (let x = -r; x <= r; x++) acc += src[row + Math.min(tw - 1, Math.max(0, x))];
      for (let x = 0; x < tw; x++) {
        tmp[row + x] = acc / (2 * r + 1);
        acc += src[row + Math.min(tw - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < tw; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(th - 1, Math.max(0, y)) * tw + x];
      for (let y = 0; y < th; y++) {
        out[y * tw + x] = acc / (2 * r + 1);
        acc += tmp[Math.min(th - 1, y + r + 1) * tw + x] - tmp[Math.max(0, y - r) * tw + x];
      }
    }
    return out;
  };
  const rB = Math.max(1, Math.round(bevel * 0.16));
  let Hb = blur(blur(H0, rB), rB);
  const data = new Uint16Array(tw * th * 4);
  const toH = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < tw * th; k++) {
    // dentro la sagoma il profilo sfocato, ma il bordo resta a zero (la maschera decide il contorno)
    const hh = M0[k] > 0 ? Hb[k] * Math.min(1, M0[k] * 1.2) : 0;
    data[k * 4] = toH(hh); data[k * 4 + 1] = toH(M0[k]); data[k * 4 + 2] = 0; data[k * 4 + 3] = toH(1);
  }
  const tex = new THREE.DataTexture(data, tw, th, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  tex.needsUpdate = true;

  // geometria
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), rest = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    uv[i * 2] = ((restX[i] * S) - tx0) / tw;
    uv[i * 2 + 1] = ((restY[i] * S) - ty0) / th;
    rest[i * 2] = restX[i]; rest[i * 2 + 1] = restY[i];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('rest', new THREE.BufferAttribute(rest, 2));
  geo.setIndex(tris);

  // posizioni sullo schermo (px CSS, y verso il basso)
  const X = new Float32Array(n), Y = new Float32Array(n), PX = new Float32Array(n), PY = new Float32Array(n);
  const VX = new Float32Array(n), VY = new Float32Array(n);
  const qx = new Float32Array(n), qy = new Float32Array(n);
  let cx0 = 0, cy0 = 0;
  for (let i = 0; i < n; i++) { X[i] = restX[i] + left; Y[i] = restY[i] + top; cx0 += X[i]; cy0 += Y[i]; }
  cx0 /= n; cy0 /= n;
  for (let i = 0; i < n; i++) { qx[i] = X[i] - cx0; qy[i] = Y[i] - cy0; }
  return {
    n, X, Y, PX, PY, VX, VY, qx, qy, restCx: cx0, restCy: cy0,
    cA: Int32Array.from(cA), cB: Int32Array.from(cB), cL: Float32Array.from(cL), cK: Uint8Array.from(cK),
    geo, tex, tw, th, wave: new Int32Array(n).fill(-1),
    floorOff: Float32Array.from(py, (y) => Math.max(0, y - t.baseline)),
    stick: new Uint8Array(n),
    homeX: cx0, live: false, delay: 0, alpha: 1, out: 0, angle: 0, bottom: by1 + top,
  };
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
async function build() {
  await lab.ready();
  const stage = createStage({ dprMax: 1.5 });
  const { renderer } = stage;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // colori già pensati per lo schermo
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0xeef1ea, 1);
  renderer.autoClear = false;
  stage.setActive(false); // il disegno lo facciamo noi, in tre passaggi

  const view = { W: window.innerWidth, H: window.innerHeight, floorY: 0, dpr: renderer.getPixelRatio() };
  const placeFloor = () => {
    view.W = window.innerWidth; view.H = window.innerHeight;
    view.floorY = view.H * (view.W < 760 ? 0.6 : 0.66);
  };
  placeFloor();
  const buf = new THREE.Vector2();
  renderer.getDrawingBufferSize(buf);
  const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false };
  const rtBg = new THREE.WebGLRenderTarget(buf.x, buf.y, rtOpts);
  const SH_DIV = isMobile ? 4 : 3;
  const rtSh = new THREE.WebGLRenderTarget(Math.ceil(view.W / SH_DIV), Math.ceil(view.H / SH_DIV), rtOpts);

  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const common = {
    uRes: { value: new THREE.Vector2(view.W, view.H) },
    uFloor: { value: view.H - view.floorY },
    uSize: { value: 200 },
  };
  const v3 = (a) => new THREE.Vector3(...a);
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      ...common, uShadow: { value: rtSh.texture }, uShTexel: { value: new THREE.Vector2(1 / rtSh.width, 1 / rtSh.height) },
      uShadowTint: { value: v3(FLAVOR.shadow) }, uCaustic: { value: v3(FLAVOR.caustic) },
      uTwo: { value: 0 }, uFloorTop: { value: 0 },
    },
  });
  const bgScene = new THREE.Scene();
  bgScene.add(new THREE.Mesh(quadGeo, bgMat));
  const shScene = new THREE.Scene();
  const mainScene = new THREE.Scene();
  const copyMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: COPY_FRAG, uniforms: { uTex: { value: rtBg.texture } }, depthTest: false, depthWrite: false });
  const copyQuad = new THREE.Mesh(quadGeo, copyMat); copyQuad.renderOrder = -1;
  mainScene.add(copyQuad);

  /* ---- costruzione del testo ---- */
  let bodies = [];   // in scena
  let size = 200, cell = 16;
  let waveSeq = 0;
  const makeMeshes = (b) => {
    const uBody = {
      ...common, uTex: { value: b.tex }, uAlpha: { value: 1 },
      uFloor: { value: view.H - b.floorY },
      // il riflesso della riga di sopra resta sul gradino (non scende sulla sua faccia)
      uClip: { value: b.floorY < view.floorY - 1 ? view.H - b.floorY - size * 0.12 : -1 },
    };
    b.mJelly = new THREE.Mesh(b.geo, new THREE.ShaderMaterial({
      vertexShader: BODY_VERT, fragmentShader: JELLY_FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: {
        ...uBody, uMode: { value: 0 }, uTexel: { value: new THREE.Vector2(1 / b.tw, 1 / b.th) }, uBg: { value: rtBg.texture },
        uView: { value: buf }, uDpr: { value: view.dpr }, uBevel: { value: size * 0.12 }, uTexS: { value: b.S },
        uSigma: { value: v3(FLAVOR.sigma) }, uGlow: { value: v3(FLAVOR.glow) }, uDeep: { value: v3(FLAVOR.deep) },
      },
    }));
    b.mShadow = new THREE.Mesh(b.geo, new THREE.ShaderMaterial({
      vertexShader: BODY_VERT, fragmentShader: SHADOW_FRAG, depthTest: false, depthWrite: false,
      transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { ...uBody, uMode: { value: 1 } },
    }));
    b.mRefl = new THREE.Mesh(b.geo, new THREE.ShaderMaterial({
      vertexShader: BODY_VERT, fragmentShader: REFL_FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { ...uBody, uMode: { value: 2 }, uDpr: { value: view.dpr }, uDeep: { value: v3(FLAVOR.deep) }, uGlow: { value: v3(FLAVOR.glow) } },
    }));
    for (const m of [b.mJelly, b.mShadow, b.mRefl]) { m.frustumCulled = false; m.material.side = THREE.DoubleSide; } // ombra e riflesso sono specchiati
    b.u = uBody;
    mainScene.add(b.mJelly); shScene.add(b.mShadow); bgScene.add(b.mRefl);
  };
  const dispose = (b) => {
    mainScene.remove(b.mJelly); shScene.remove(b.mShadow); bgScene.remove(b.mRefl);
    b.geo.dispose(); b.tex.dispose();
    b.mJelly.material.dispose(); b.mShadow.material.dispose(); b.mRefl.material.dispose();
  };

  let plan = null;
  const createText = (drop = true) => {
    plan = planRows(view.W, view.H, view.floorY);
    size = plan.size;
    common.uSize.value = size;
    cell = Math.max(isMobile ? 7 : 10, size / (isMobile ? 8.5 : 11));
    const list = [];
    plan.rows.forEach((row) => {
      const t = layoutText(view.W, plan, row);
      const A = analyse(t);
      A.comps.sort((a, b) => a.x0 - b.x0).forEach((c) => {
        const b = makeBody(t, A, c, cell);
        b.S = t.S; b.floorY = row.floorY;
        list.push(b);
      });
    });
    // gradino per la riga di sopra (solo con due righe)
    const two = plan.rows.length > 1;
    bgMat.uniforms.uTwo.value = two ? 1 : 0;
    bgMat.uniforms.uFloorTop.value = two ? view.H - plan.rows[0].floorY : 0;
    list.forEach((b, i) => {
      makeMeshes(b);
      b.mJelly.material.uniforms.uBevel.value = size * 0.12;
      if (drop) {
        // parte sopra lo schermo; cade con un piccolo ritardo dopo la lettera precedente
        const lift = b.bottom + 40 + (i % 2) * size * 0.25 + Math.random() * size * 0.2;
        for (let k = 0; k < b.n; k++) { b.Y[k] -= lift; }
        b.delay = (reducedMotion ? 0.04 : 0.09) * i + Math.random() * 0.05;
        // ogni lettera arriva appena inclinata
        const tilt = (Math.random() - 0.5) * (reducedMotion ? 0.03 : 0.1);
        let cx = 0, cy = 0;
        for (let k = 0; k < b.n; k++) { cx += b.X[k]; cy += b.Y[k]; }
        cx /= b.n; cy /= b.n;
        const c = Math.cos(tilt), s = Math.sin(tilt);
        for (let k = 0; k < b.n; k++) {
          const dx = b.X[k] - cx, dy = b.Y[k] - cy;
          b.X[k] = cx + dx * c - dy * s; b.Y[k] = cy + dx * s + dy * c;
          b.VY[k] = 200 + Math.random() * 60;
        }
      } else b.delay = 0;
      b.PX.set(b.X); b.PY.set(b.Y);
      writeGeo(b);
    });
    return list;
  };
  const writeGeo = (b) => {
    const p = b.geo.attributes.position.array;
    const squash = b.out;
    for (let i = 0; i < b.n; i++) {
      let y = b.Y[i];
      if (squash > 0) y = b.floorY + (y - b.floorY) * (1 - squash * 0.85); // le vecchie lettere si afflosciano
      p[i * 3] = b.X[i]; p[i * 3 + 1] = view.H - y; p[i * 3 + 2] = 0;
    }
    b.geo.attributes.position.needsUpdate = true;
    b.u.uAlpha.value = b.alpha;
  };

  /* ---- fisica ---- */
  const SUB = isMobile ? 6 : 8;
  const P = { comp: reducedMotion ? 0.0000025 : 0.0000055, bendComp: 0.00002, shape: 0.012, damp: reducedMotion ? 3.5 : 0.55, g: 0 };
  let simTime = 0;
  const waves = [];
  const grab = { body: null, idx: [], w: [], ox: [], oy: [], x: 0, y: 0, downX: 0, downY: 0, downT: 0, moved: false };

  const step = (b, h) => {
    const { n, X, Y, PX, PY, VX, VY } = b;
    const g = P.g;
    for (let i = 0; i < n; i++) {
      VY[i] += g * h;
      PX[i] = X[i]; PY[i] = Y[i];
      X[i] += VX[i] * h; Y[i] += VY[i] * h;
    }
    // vincoli di distanza (XPBD, un passaggio per sottopasso)
    const aT = P.comp / (h * h), aB = P.bendComp / (h * h);
    const { cA, cB, cL, cK } = b;
    for (let k = 0; k < cA.length; k++) {
      const a = cA[k], c = cB[k];
      const dx = X[c] - X[a], dy = Y[c] - Y[a];
      const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      const C = d - cL[k];
      const s = -C / (2 + (cK[k] ? aB : aT)) / d;
      X[a] -= dx * s; Y[a] -= dy * s; X[c] += dx * s; Y[c] += dy * s;
    }
    // shape matching: la lettera ricorda la sua forma; la rotazione è frenata, così resta in piedi
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { cx += X[i]; cy += Y[i]; }
    cx /= n; cy /= n;
    let sa = 0, sb = 0;
    const { qx, qy } = b;
    for (let i = 0; i < n; i++) { const px = X[i] - cx, py = Y[i] - cy; sa += qx[i] * py - qy[i] * px; sb += qx[i] * px + qy[i] * py; }
    const th = Math.atan2(sa, sb) * 0.75;
    b.angle = th;
    const cs = Math.cos(th), sn = Math.sin(th), ks = P.shape;
    for (let i = 0; i < n; i++) {
      const gx = cx + qx[i] * cs - qy[i] * sn, gy = cy + qx[i] * sn + qy[i] * cs;
      X[i] += (gx - X[i]) * ks; Y[i] += (gy - Y[i]) * ks;
    }
    // richiamo debolissimo verso il posto della lettera nella parola: dopo uno strattone torna leggibile
    if (grab.body !== b) {
      const dx = (b.homeX - cx) * 0.0006;
      for (let i = 0; i < n; i++) X[i] += dx;
    }
    // presa del dito
    if (grab.body === b) {
      for (let j = 0; j < grab.idx.length; j++) {
        const i = grab.idx[j], w = grab.w[j];
        X[i] += (grab.x + grab.ox[j] - X[i]) * w; Y[i] += (grab.y + grab.oy[j] - Y[i]) * w;
      }
    }
    // piano e bordi dello schermo, con attrito
    const fy = b.floorY, W = view.W, fo = b.floorOff, st = b.stick, peel = cell * (grab.body === b ? 1.6 : 0.5);
    for (let i = 0; i < n; i++) {
      const lim = fy + fo[i]; // le code (p, g, y…) si appoggiano in avanti sul piano, la parola resta allineata
      // la gelatina aderisce al piano: si stacca solo se la si tira abbastanza (così prima si allunga)
      if (st[i]) {
        if (lim - Y[i] > peel) st[i] = 0;
        else { Y[i] = lim; X[i] = PX[i] + (X[i] - PX[i]) * 0.04; }
      } else if (Y[i] >= lim) { Y[i] = lim; X[i] = PX[i] + (X[i] - PX[i]) * 0.04; st[i] = 1; }
      if (X[i] < 4) X[i] = 4; else if (X[i] > W - 4) X[i] = W - 4;
    }
    const kd = Math.max(0, 1 - P.damp * h);
    for (let i = 0; i < n; i++) { VX[i] = (X[i] - PX[i]) / h * kd; VY[i] = (Y[i] - PY[i]) / h * kd; }
  };

  const applyWaves = (list, t) => {
    const speed = Math.max(view.W, 900) * 0.9;
    for (let w = waves.length - 1; w >= 0; w--) {
      const wv = waves[w];
      const R = (t - wv.t0) * speed;
      if (R > Math.hypot(view.W, view.H) * 1.2) { waves.splice(w, 1); continue; }
      for (const b of list) {
        if (!b.live) continue;
        for (let i = 0; i < b.n; i++) {
          if (b.wave[i] >= wv.id) continue;
          const dx = b.X[i] - wv.x, dy = b.Y[i] - wv.y, d = Math.hypot(dx, dy);
          if (d > R) continue;
          b.wave[i] = wv.id;
          const fall = wv.a / (1 + d / (view.W * 0.6));
          // un colpetto: spinge via dal punto toccato e schiaccia verso il piano
          b.VX[i] += (dx / (d || 1)) * fall * 0.55;
          b.VY[i] += fall * 0.5 + (dy / (d || 1)) * fall * 0.2;
        }
      }
    }
  };
  const wave = (x, y, strength = 1) => {
    waves.push({ x, y, t0: simTime, id: ++waveSeq, a: size * 3.2 * strength * (reducedMotion ? 0.4 : 1) });
  };

  bodies = createText(true);
  P.g = size * 9;

  /* ---- puntatore ---- */
  const pick = (x, y) => {
    let best = null, bd = cell * 1.6, bi = -1;
    for (const b of bodies) {
      if (!b.live || b.out > 0) continue;
      for (let i = 0; i < b.n; i++) {
        const d = Math.hypot(b.X[i] - x, b.Y[i] - y);
        if (d < bd) { bd = d; best = b; bi = i; }
      }
    }
    return best ? { b: best, i: bi } : null;
  };
  window.addEventListener('pointerdown', (e) => {
    grab.downX = e.clientX; grab.downY = e.clientY; grab.downT = performance.now(); grab.moved = false;
    grab.x = e.clientX; grab.y = e.clientY;
    const hit = pick(e.clientX, e.clientY);
    if (!hit) return;
    const b = hit.b, R = cell * 2.6;
    grab.body = b; grab.idx = []; grab.w = []; grab.ox = []; grab.oy = [];
    for (let i = 0; i < b.n; i++) {
      const d = Math.hypot(b.X[i] - e.clientX, b.Y[i] - e.clientY);
      if (d < R) { grab.idx.push(i); grab.w.push(0.22 * (1 - d / R) ** 1.5 + 0.01); grab.ox.push(b.X[i] - e.clientX); grab.oy.push(b.Y[i] - e.clientY); }
    }
    document.body.classList.add('is-pulling');
  });
  window.addEventListener('pointermove', (e) => {
    grab.x = e.clientX; grab.y = e.clientY;
    if (Math.hypot(e.clientX - grab.downX, e.clientY - grab.downY) > 8) grab.moved = true;
    if (!grab.body && e.pointerType === 'mouse') document.body.classList.toggle('on-jelly', !!pick(e.clientX, e.clientY));
  });
  const release = (e) => {
    const quick = performance.now() - grab.downT < 260 && !grab.moved;
    grab.body = null;
    document.body.classList.remove('is-pulling');
    if (e && e.type === 'pointerup' && quick) wave(e.clientX, e.clientY, 1);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  /* ---- nuovo testo ---- */
  let leaving = [];
  lab.onChange(() => {
    grab.body = null;
    for (const b of bodies) { b.leaving = true; b.leaveT = 0; leaving.push(b); }
    bodies = createText(true);
    // le nuove cadono un istante dopo che le vecchie si sono afflosciate
    bodies.forEach((b) => { b.delay += 0.28; });
  });

  /* ---- ridimensionamento ---- */
  let resizeT = 0;
  stage.onResize(() => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      placeFloor();
      view.dpr = renderer.getPixelRatio();
      renderer.getDrawingBufferSize(buf);
      rtBg.setSize(buf.x, buf.y);
      rtSh.setSize(Math.ceil(view.W / SH_DIV), Math.ceil(view.H / SH_DIV));
      bgMat.uniforms.uShTexel.value.set(1 / rtSh.width, 1 / rtSh.height);
      common.uRes.value.set(view.W, view.H);
      common.uFloor.value = view.H - view.floorY;
      for (const b of [...bodies, ...leaving]) dispose(b);
      leaving = [];
      bodies = createText(false);
      bodies.forEach((b) => { b.live = true; });
      P.g = size * 9;
    }, 200);
  });

  /* ---- ciclo ---- */
  stage.onFrame((t, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    simTime += dt;
    // sottopassi piccoli e costanti (circa 1/480 s): la gelatina resta stabile anche se un fotogramma tarda
    const sub = Math.max(SUB, Math.ceil(dt * 480));
    const h = dt / sub;
    for (const b of bodies) {
      if (!b.live) { b.delay -= dt; if (b.delay <= 0) b.live = true; }
    }
    applyWaves(bodies, simTime);
    for (let s = 0; s < sub; s++) for (const b of bodies) if (b.live) step(b, h);
    for (const b of bodies) writeGeo(b);
    // le lettere vecchie si afflosciano e svaniscono
    for (let k = leaving.length - 1; k >= 0; k--) {
      const b = leaving[k];
      b.leaveT += dt;
      const p = Math.min(1, b.leaveT / 0.35);
      b.out = p * p; b.alpha = 1 - p;
      writeGeo(b);
      if (p >= 1) { dispose(b); leaving.splice(k, 1); }
    }
    // 1) ombra (bassa risoluzione)  2) fondo + riflessi  3) fondo copiato + gelatina
    renderer.setRenderTarget(rtSh);
    renderer.setClearColor(0x000000, 1); renderer.clear();
    renderer.render(shScene, ortho);
    renderer.setRenderTarget(rtBg);
    renderer.clear();
    renderer.render(bgScene, ortho);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0xeef1ea, 1); renderer.clear();
    renderer.render(mainScene, ortho);
  });

  if (DEBUG) window.__exp = { get bodies() { return bodies; }, wave, grab, P, view, pick, renderer, rtSh, get simTime() { return simTime; } };
  return true;
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  const still = document.querySelector('.js-still');
  const fill = () => { if (still) { still.textContent = lab.text; still.style.fontFamily = `"${lab.font.family}"`; still.style.fontStyle = lab.font.style; } };
  fill();
  let ok = false;
  if (webglAvailable()) {
    try { ok = await build(); } catch (e) { console.warn(e); ok = false; }
  }
  if (!ok) { noWebGLFallback(); lab.onChange(fill); }
}
start();
