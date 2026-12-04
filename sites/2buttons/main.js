// 2Buttons — intro a due bottoni + hero particellare con le due persone insieme.
// Flusso: caricamento reale → la linea si spezza nei due bottoni → il bottone premuto apre il sito
// col suo gradiente e il suo modo di entrare:
//   blu   = "onda": le particelle arrivano da sinistra come una corrente e si posano da sinistra a destra;
//   rosso = "esplosione": le particelle esplodono dal bottone, riempiono lo schermo e implodono nei volti.
// La pagina che si apre è la stessa: le due persone staccate, a tutto schermo, e la homepage del brief in 8 sezioni.
// Suoni: sound.js (Web Audio sintetizzato, nessun file).
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, createStage, smoothScroll, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';
import * as sfx from './sound.js';

const THEMES = {
  blue: { mode: 0, c1: '#4f7dff', c2: '#1f43c9', glow: '#8fa8ff', other: 'red', switch: 'Riapri col rosso' },
  red: { mode: 1, c1: '#ff525c', c2: '#bd1726', glow: '#ff9aa1', other: 'blue', switch: 'Riapri col blu' },
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

const html = document.documentElement;
let useGL = webglAvailable() && !new URLSearchParams(location.search).has('nogl');
const N = isMobile ? 26000 : 72000; // particelle per persona

/* ------------------------------------------------------------------ */
/* Caricamento con progresso reale                                     */
/* ------------------------------------------------------------------ */
function loadImage(src) {
  return new Promise((res) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}
const count = $('.js-count');
const load = { shown: 0, target: 0 };
function track(promises) {
  let done = 0;
  promises.forEach((p) => p.finally(() => { done++; load.target = done / promises.length; }));
}

/* ------------------------------------------------------------------ */
/* Campionamento del ritratto in particelle                            */
/* ------------------------------------------------------------------ */
// Le due foto hanno la stessa inquadratura (testa-petto, testa alla stessa altezza).
// Coordinate normalizzate: altezza del ritaglio = 1, x centrata, y = 0 in alto.
const HEAD_V = 0.4; // il mento cade al 40% dell'altezza (mezzo busto a braccia conserte)

function samplePersona(img, n, opt = {}) {
  // Punteggiato a diffusione d'errore: la luce del volto diventa densità di punti
  // (come un'incisione), invece di punti a caso tinti più o meno chiari. Si legge molto meglio.
  const UP = opt.up ?? 2; // l'immagine si lavora a risoluzione doppia per un punteggiato più fine
  const headV = opt.headV ?? HEAD_V;
  const W = img.naturalWidth * UP, H = img.naturalHeight * UP;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const NP = W * H;
  const alpha = new Float32Array(NP), lum = new Float32Array(NP);
  for (let k = 0; k < NP; k++) {
    lum[k] = (0.2126 * d[k * 4] + 0.7152 * d[k * 4 + 1] + 0.0722 * d[k * 4 + 2]) / 255;
    // mezza faccia su fondo nero: la maschera nasce dalla luce, non dal canale alfa
    alpha[k] = opt.lumMask ? clamp01((lum[k] - 0.035) / 0.08) : d[k * 4 + 3] / 255;
  }
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : alpha[y * W + x];

  // livelli automatici sul volto: ogni foto esce con lo stesso contrasto
  const faceY = H * headV;
  const smp = [];
  for (let i = 0; i < 6000; i++) {
    const k = (Math.random() * faceY * W) | 0;
    if (alpha[k] > 0.6) smp.push(lum[k]);
  }
  smp.sort((a, b) => a - b);
  const lo = smp[Math.floor(smp.length * 0.02)] ?? 0, hi = smp[Math.floor(smp.length * 0.98)] ?? 1;
  for (let k = 0; k < NP; k++) lum[k] = clamp01((lum[k] - lo) / Math.max(0.05, hi - lo));

  // contrasto locale (tipo CLAHE leggero): occhi, sopracciglia e barba escono anche su un viso scuro
  const R = 7 * UP;
  const I = new Float64Array((W + 1) * (H + 1)), IA = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let r = 0, ra = 0;
    for (let x = 0; x < W; x++) {
      const k = y * W + x; r += lum[k] * alpha[k]; ra += alpha[k];
      I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r;
      IA[(y + 1) * (W + 1) + x + 1] = IA[y * (W + 1) + x + 1] + ra;
    }
  }
  const box = (T, x, y) => {
    const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(W, x + R + 1), y1 = Math.min(H, y + R + 1);
    return T[y1 * (W + 1) + x1] - T[y0 * (W + 1) + x1] - T[y1 * (W + 1) + x0] + T[y0 * (W + 1) + x0];
  };
  const tone = new Float32Array(NP), det = new Float32Array(NP);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if (alpha[k] < 0.02) continue;
    const m = box(I, x, y) / Math.max(1e-3, box(IA, x, y));
    const diff = lum[k] - m;
    det[k] = Math.min(1, Math.abs(diff) * 6);
    // tono finale: luce + dettaglio locale rinforzato, un filo di gamma per aprire le ombre
    tone[k] = clamp01(Math.pow(lum[k], 0.85) * 0.7 + 0.3 * m + diff * (y < faceY * 1.1 ? (opt.detail ?? 1.6) : 0.9));
  }

  // densità: luce del pixel, volto più denso del corpo, bordo del ritaglio sfumato
  const dens = new Float32Array(NP);
  let sum = 0;
  for (let y = 0; y < H; y++) {
    const wy = y < faceY * 1.08 ? 1.15 : 0.85;
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      if (alpha[k] < 0.3) continue;
      // inchiostro: dove la foto è scura i punti si addensano (incisione nera su fondo colorato)
      const tt = opt.invert ? 1 - tone[k] : tone[k];
      const fl = opt.floor ?? 0.04;
      let v = alpha[k] * (fl + (1 - fl) * Math.pow(tt, opt.gamma ?? 1.45)) * wy;
      // contorno della figura più marcato, così la sagoma si legge anche dove la foto è chiara
      if (opt.outline && (A(x + 3 * UP, y) < 0.5 || A(x - 3 * UP, y) < 0.5 || A(x, y + 3 * UP) < 0.5 || A(x, y - 3 * UP) < 0.5)) v += 0.55;
      dens[k] = v; sum += v;
    }
  }
  // diffusione d'errore (Floyd–Steinberg, serpentina) sulla densità scalata a n punti
  const kk = n / sum;
  const pts = [];
  const err = new Float32Array(NP);
  for (let y = 0; y < H; y++) {
    const ltr = (y & 1) === 0;
    for (let i = 0; i < W; i++) {
      const x = ltr ? i : W - 1 - i, k = y * W + x;
      if (!dens[k] && !err[k]) continue;
      const v = dens[k] * kk + err[k];
      const q = v >= 0.5 ? Math.max(1, Math.round(v)) : 0;
      for (let c = 0; c < q; c++) pts.push(k);
      const e = v - q, sx = ltr ? 1 : -1;
      if (x + sx >= 0 && x + sx < W) err[k + sx] += e * 7 / 16;
      if (y + 1 < H) {
        if (x - sx >= 0 && x - sx < W) err[k + W - sx] += e * 3 / 16;
        err[k + W] += e * 5 / 16;
        if (x + sx >= 0 && x + sx < W) err[k + W + sx] += e * 1 / 16;
      }
    }
  }
  // esattamente n punti
  while (pts.length > n) { const j = (Math.random() * pts.length) | 0; pts[j] = pts[pts.length - 1]; pts.pop(); }
  while (pts.length < n) pts.push(pts[(Math.random() * pts.length) | 0]);

  const minX = new Int32Array(H).fill(W), maxX = new Int32Array(H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha[y * W + x] > 0.5) { if (x < minX[y]) minX[y] = x; if (x > maxX[y]) maxX[y] = x; }

  const pos = new Float32Array(n * 3), le = new Float32Array(n * 3), rnd = new Float32Array(n * 4), dir = new Float32Array(n * 3);
  const s = 1 / H, cx0 = W / 2;
  for (let i = 0; i < n; i++) {
    const k = pts[i];
    const px = k % W, py = (k / W) | 0;
    let edge = 0;
    if (opt.edge !== false) for (const [ex, ey] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (A(px + ex, py + ey) < 0.5) edge = 1;
    // volume: sezione ellittica della riga
    const hw = Math.max(1, (maxX[py] - minX[py]) / 2), rc = (maxX[py] + minX[py]) / 2;
    const dx = (px - rc) / hw;
    const zr = Math.sqrt(Math.max(0, 1 - dx * dx)) * hw * s * 0.45;
    pos.set([(px + Math.random() * 0.8 - cx0) * s, -(py + Math.random() * 0.8) * s, zr * (0.85 + Math.random() * 0.15)], i * 3);
    le.set([tone[k], edge, det[k]], i * 3);
    rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    dir.set([r * Math.cos(th), u, r * Math.sin(th)], i * 3);
  }
  return { pos, le, rnd, dir, aspect: W / H };
}

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const NOISE = /* glsl */`
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }`;

const personaVert = /* glsl */`
uniform float uIn, uMode, uExplode, uScatter, uTime, uTilt, uSize, uPScale, uMouseF, uVisW, uLoad, uLReveal, uLScale, uDim, uOrbR, uInk;
uniform vec3 uOrigin, uPOrigin, uMouse, uLOrigin, uOrbC;
uniform vec4 uLMap;
uniform float uText, uSwap, uWarp, uBoom, uName, uPulse, uCharge, uTextCy, uNameCx, uNameW, uHide;
attribute vec3 aT1, aT2, aT3, aName;
attribute vec4 aRnd; attribute vec3 aLE; attribute vec3 aDir; attribute vec4 aLoad;
varying float vLum; varying float vEdge; varying float vAlpha; varying float vSettle; varying float vInk;
float vLumS; float vRv = 1.;
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x + s*v.y, -s*v.x + c*v.y); }
float ease(float t){ return t*t*(3.-2.*t); }
void main(){
  vLumS = aLE.x;
  // posizione finale nel ritratto: volume ruotato dal puntatore + respiro
  vec3 por = position * uPScale; por.xz = rot(por.xz, uTilt); por += uPOrigin;
  por += aDir * 0.004 * sin(uTime * 1.6 + aRnd.w * 40.) * uPScale;

  vec3 p;
  float settle;
  if (uMode < .5) {
    // BLU — onda: dal proprio bottone esce una corrente che ondeggia e si posa nel busto
    float t = clamp(uIn * 1.6 - aRnd.x * .6, 0., 1.);
    float e = 1. - pow(1. - t, 3.);
    vec3 src = uOrigin + aDir * uOrbR * (.35 + aRnd.z * .65);
    p = mix(src, por, e);
    float sw = sin(e * 3.1416);
    p.y += sw * sin(e * 7. + aRnd.z * 6.28 + uTime * 1.5) * (.35 + aRnd.w * .4);
    p.x += sw * cos(e * 5. + aRnd.y * 6.28) * .25;
    p.z += sw * (aRnd.w - .5) * 2.;
    settle = e;
  } else {
    // ROSSO — esplosione: dal bottone tutto si espande a riempire lo schermo, poi implode nei volti
    float t = clamp(uIn * 1.35 - aRnd.x * .35, 0., 1.);
    vec3 burst = uOrigin + aDir * (.8 + aRnd.y * 3.6) * vec3(1.5, 1., 1.);
    float a = ease(clamp(t / .38, 0., 1.));
    float b = ease(clamp((t - .38) / .62, 0., 1.));
    vec3 swirl = vec3(-aDir.y, aDir.x, 0.) * sin(b * 3.1416) * 1.2;
    p = mix(mix(uOrigin, burst, 1. - pow(1. - a, 3.)), por, b * b * (3. - 2. * b)) + swirl * (1. - b) * a;
    settle = b;
  }
  // brusio residuo che si spegne mentre si posano
  p += vec3(sin(aRnd.y*50. + uTime*2.), cos(aRnd.z*50. + uTime*1.7), sin(aRnd.w*50. + uTime*1.3)) * (1. - settle) * .12;


  // CARICAMENTO: le particelle compongono le mezze facce ai lati dello schermo, poi volano nel ritratto
  float lm = 1.;
  if (uLoad > 0.) {
    vec3 lp = aLoad.xyz * uLScale + uLOrigin;
    lp += aDir * .0025 * sin(uTime * 1.4 + aRnd.w * 40.) * uLScale;
    float rv = smoothstep(aRnd.x * .82, aRnd.x * .82 + .18, uLReveal);
    lp += aDir * vec3(1.6, 1.2, 1.) * (1. - rv) * (1. + aRnd.y);
    // al click, in due tempi:
    // A) la mezza faccia trasla intera e si posa sulla testa del busto (naso sul naso, occhi sugli occhi)
    // B) dalla mezza faccia le particelle si ridistribuiscono e completano il busto
    vec3 lt = vec3(uLMap.x + aLoad.x * uLMap.w, uLMap.y + (aLoad.y - uLMap.z) * uLMap.w, aLoad.z * uLMap.w) * uPScale + uPOrigin;
    float t = 1. - uLoad;
    float A = ease(clamp(t / .48 - aRnd.z * .08, 0., 1.));
    float B = ease(clamp((t - .4) / .6 * 1.35 - aRnd.y * .35, 0., 1.));
    float sa = sin(A * 3.1416), sb = sin(B * 3.1416);
    vec3 q = mix(lp, lt, A);
    if (uMode < .5) {
      // BLU — un'onda attraversa la faccia mentre scivola, poi le particelle ondeggiano fino al busto
      q.z += sa * sin(aLoad.y * 9. - A * 9.) * .35;
      q.y += sa * sin(aLoad.x * 14. - A * 7.) * .08;
      vec3 r = mix(q, p, B);
      r.y += sb * sin(B * 6.2832 + aLoad.y * 6. + aRnd.z * 2.) * .22;
      r.z += sb * (.5 + aRnd.w * 1.2);
      p = r;
    } else {
      // ROSSO — la faccia vibra e si gonfia mentre si sposta, poi esplode e si ricompone nel busto
      q += aDir * sa * (.04 + aRnd.y * .12) * (1. + sin(uTime * 40. + aRnd.w * 60.) * .5);
      vec3 r = mix(q, p, B);
      r += aDir * sb * (.35 + aRnd.y * 1.6) + vec3(-aDir.y, aDir.x, 0.) * sb * .4;
      p = r;
    }
    float prog = B;
    lm = prog;
    // in volo le particelle prendono il colore del bottone, poi si posano in inchiostro
    settle = 1. - sin(prog * 3.1416) * .9;
    vLumS = mix(aLoad.w, aLE.x, prog);
    vRv = rv;
  }

  // esplosione (riapertura) e dispersione con lo scroll
  p += aDir * uExplode * (1.5 + aRnd.y * 5.) + vec3(0., uExplode * uExplode * 1.5, 0.);
  p += (aDir * vec3(2.4, 1., 2.4) + vec3(0., 3. + aRnd.z * 4., 0.)) * uScatter * (.3 + aRnd.x);

  // PRESENTAZIONE — le tre frasi (poco meno di metà delle particelle), scritte dalla polvere delle mezze facce.
  // Nel cambio frase le parole uguali restano ferme; quelle nuove si sciolgono in polvere e si ricompongono
  float isT = step(aRnd.w, .46);
  // ordine di scrittura: da sinistra a destra, come una mano che scrive (più un filo di casualità)
  float o1 = clamp(aT1.x / uVisW * 1.12 + .5, 0., 1.), o2 = clamp(aT2.x / uVisW * 1.12 + .5, 0., 1.), o3 = clamp(aT3.x / uVisW * 1.12 + .5, 0., 1.);
  float tt = ease(clamp(uText * 2.2 - o1 - aRnd.x * .2, 0., 1.)) * isT;
  float s1 = ease(clamp(uSwap * 2.2 - o2 - aRnd.x * .2, 0., 1.));
  float s2 = ease(clamp((uSwap - 1.) * 2.2 - o3 - aRnd.x * .2, 0., 1.));
  vec3 tp = mix(mix(aT1, aT2, s1), aT3, s2);
  float sw = sin(s1 * 3.1416) * step(.0001, length(aT2 - aT1)) + sin(s2 * 3.1416);
  tp += (aDir * vec3(1., 1.4, 2.) + vec3(0., .25, 0.)) * sw * (.12 + aRnd.y * .42);
  tp += vec3(sin(uTime * 1.2 + aRnd.y * 40.), cos(uTime * 1.1 + aRnd.z * 40.), 0.) * .006;
  // terza frase: pulsa sui battiti, poi si carica (si schiaccia in una linea che trema) prima di esplodere
  tp.xy *= 1. + uPulse * .07;
  tp.y = mix(tp.y, uTextCy, uCharge * .82);
  tp.x *= 1. - uCharge * .1;
  tp += aDir * uCharge * uCharge * .06 * sin(uTime * 70. + aRnd.w * 90.);
  p = mix(p, tp, tt) + aDir * sin(tt * 3.1416) * (.3 + aRnd.y * .7) * isT;
  // NOMI: i punti di una persona scrivono il nome dell'altra (un terzo delle particelle, punti più grossi)
  float isN = step(aRnd.w, .34);
  float on = clamp((aName.x - uNameCx) / uNameW + .5, 0., 1.);
  float nn = ease(clamp(uName * 2.2 - on - aRnd.x * .2, 0., 1.)) * isN;
  vec3 np = aName + vec3(sin(uTime * 1.3 + aRnd.y * 40.), cos(uTime * 1.2 + aRnd.z * 40.), 0.) * .008;
  p = mix(p, np, nn) + (aDir * vec3(1., 1., 2.)) * sin(nn * 3.1416) * (.4 + aRnd.y * 1.1) * isN;
  // ESPLOSIONE dell'ultima frase: la polvere schizza ovunque, poi ricade nei busti e nei nomi
  // (resta quasi tutta dentro lo schermo: così il rallentatore si vede)
  p += aDir * vec3(1.8, 1.15, 1.5) * uBoom * (.35 + aRnd.y * 2.9) + vec3(-aDir.y, aDir.x, 0.) * uBoom * .9;
  // EFFETTO WOW: l'ultima frase si stacca e vola contro lo schermo, come un salto nell'iperspazio
  float w = clamp(uWarp * 1.4 - aRnd.y * .4, 0., 1.); w = w * w * w;
  p.xy *= 1. + w * 1.3;
  p.z += w * (11. + aRnd.z * 6.);

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float ps = uSize * (1. + uBoom * .6) * mix(.62 + aRnd.w * .7, .62 + aRnd.w * .2, settle) * (1. + aLE.y * .25) * mix(1.4, 1., settle) * mix(.62, 1., lm) * mix(1., .72, tt) * mix(1., 1.35, nn) * (1. + uCharge * .5) * (1. + w * 2.5) / -mv.z;
  gl_PointSize = min(ps, 90.);
  float tn = max(tt, nn);
  vLum = mix(vLumS, 1., tn); vEdge = aLE.y * lm * (1. - tn); vSettle = settle; vInk = uInk * lm;
  // bordo basso sfumato (il ritaglio finisce al petto)
  float fade = mix(1., mix(1., smoothstep(-1., -.74, position.y), settle), lm);
  float base = (uIn > 0. ? 1. : 0.) * (1. - uExplode) * (1. - uScatter * .8) * fade * vRv * mix(1., uDim, lm) * mix(.82, 1., lm);
  vAlpha = mix(base, .95, tn) * (1. - uText * (1. - isT)) * (1. - uName * (1. - isN)) * (1. - uBoom * .3) * (1. - uHide * (1. - isN)) * (1. - smoothstep(.8, 1., w)) * step(mv.z, -.4);
}`;

const personaFrag = /* glsl */`
uniform vec3 uC1, uGlow;
varying float vLum; varying float vEdge; varying float vAlpha; varying float vSettle; varying float vInk;
void main(){
  float d = length(gl_PointCoord - .5); if (d > .5) discard;
  float a = smoothstep(.5, .25, d);
  // tutto bianco, dal caricamento alla hero: il chiaroscuro lo fa solo la densità dei punti
  vec3 col = vec3(1., .985, .96);
  float al = .48 + .42 * max(smoothstep(.1, .8, vLum), vEdge * .6);
  gl_FragColor = vec4(col, a * al * vAlpha);
}`;

const dustVert = /* glsl */`
uniform float uTime, uSize, uPull; uniform vec3 uAttract;
attribute vec4 aRnd;
varying float vA;
void main(){
  vec3 p = position;
  p.y += mod(uTime * (0.05 + aRnd.x * 0.12) + aRnd.y * 20., 20.) - 10.;
  p.x += sin(uTime * .3 + aRnd.z * 6.28) * .25;
  vec3 tp = (modelMatrix * vec4(p, 1.)).xyz;
  vec3 to = uAttract - tp; float dl = length(to);
  tp += to * uPull * smoothstep(9., 0., dl) * (0.35 + aRnd.w * 0.5);
  vec4 mv = viewMatrix * vec4(tp, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.5 + aRnd.w) / -mv.z;
  vA = 0.25 + aRnd.z * 0.6;
}`;
const dustFrag = /* glsl */`
uniform vec3 uTint; uniform float uOpacity;
varying float vA;
void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
  gl_FragColor = vec4(uTint, smoothstep(.5, 0., d) * vA * uOpacity); }`;

const bgFrag = /* glsl */`
uniform vec3 uA1, uA2, uB1, uB2; uniform float uBFill, uRad, uAspect, uTime, uRing; uniform vec2 uWave, uFocus, uRes, uShockC; uniform vec4 uShock;
varying vec2 vUv;
${NOISE}
vec3 grad(vec3 c1, vec3 c2, vec2 uv){
  vec2 q = (uv - uFocus) * vec2(uAspect * .7, 1.);
  float n = noise(uv * 2.4 + vec2(uTime * .03, -uTime * .02));
  float r = length(q) + (n - .5) * .22;
  vec3 col = vec3(.012);
  col += c2 * smoothstep(1.15, 0., r) * .95;
  col += c1 * smoothstep(.6, 0., r) * .4;
  col += c1 * smoothstep(.42, 0., uv.y) * .1 * (0.6 + n);
  return col;
}
void main(){
  vec2 uv = vUv;
  float d = length((uv - uWave) * vec2(uAspect, 1.));
  vec2 wd = normalize((uv - uWave) * vec2(uAspect, 1.) + 1e-5);
  float edge = noise(wd * 1.6 + vec2(uTime * .6, -uTime * .3)) * .05;
  float inside = smoothstep(uRad + edge, uRad + edge - .015, d);
  vec3 outside = mix(vec3(.012), grad(uB1, uB2, uv), uBFill);
  vec3 col = mix(outside, grad(uA1, uA2, uv), inside);
  float ring = exp(-pow((d - uRad - edge) * 16., 2.)) * uRing;
  col += uA1 * ring * .9 + vec3(ring * .25);
  // onde d'urto della presentazione: due anelli che si alternano
  float sd = length((uv - uShockC) * vec2(uAspect, 1.));
  float sk = exp(-pow((sd - uShock.x) * 20., 2.)) * uShock.y + exp(-pow((sd - uShock.z) * 20., 2.)) * uShock.w;
  col += (uA1 * .8 + vec3(.35)) * sk;
  col += uA1 * (smoothstep(uShock.x, 0., sd) * uShock.y + smoothstep(uShock.z, 0., sd) * uShock.w) * .12;
  col *= 1. - smoothstep(.55, 1.25, length((uv - .5) * vec2(uAspect * .8, 1.)));
  col += (hash(uv * uRes + fract(uTime) * 100.) - .5) * .03;
  gl_FragColor = vec4(col, 1.);
}`;

// Bottoni di particelle: una sfera viva (guscio + nucleo) che ruota, respira e reagisce al puntatore
const orbVert = /* glsl */`
uniform float uTime, uHover, uPress, uForm, uBurst, uRadius, uSize, uSpin;
uniform vec3 uCenter, uLineA, uLineB;
attribute vec3 aSph; attribute vec4 aRnd;
varying float vFront; varying float vA; varying float vCore;
vec3 rotY(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z); }
vec3 rotX(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z); }
void main(){
  float core = step(.7, aRnd.w);                    // 30% nucleo, 58% guscio, 12% alone
  float halo = step(aRnd.w, .12);
  float rr = mix(.93 + aRnd.x * .07, pow(aRnd.x, .5) * .78, core);
  rr = mix(rr, 1.05 + aRnd.x * .55, halo);
  vec3 q = rotX(rotY(aSph, uSpin + uTime * (.22 + uHover * .5) * (core > .5 ? -1.3 : 1.)), .42);
  // increspatura della superficie, più viva quando ci passi sopra
  float rip = sin(dot(aSph, vec3(3.1, 2.3, 1.7)) * 3. + uTime * (1.6 + uHover * 3.)) * .5 + .5;
  float rad = uRadius * (1. + uHover * .1 + rip * (.035 + uHover * .07) - uPress * .28);
  // con l'hover alcune particelle si staccano e orbitano larghe
  float loose = step(aRnd.y, .14) * uHover;
  rad *= 1. + loose * (.25 + aRnd.z * .45) * (sin(uTime * 1.5 + aRnd.x * 30.) * .3 + .8);
  vec3 orb = uCenter + q * rr * rad;
  // nascita: dalla linea del caricamento alla sfera
  float f = clamp(uForm * 1.7 - aRnd.y * .7, 0., 1.); f = f * f * (3. - 2. * f);
  vec3 src = mix(uLineA, uLineB, aRnd.z) + vec3(0., (aRnd.x - .5) * .02, 0.);
  vec3 p = mix(src, orb, f) + vec3(-aSph.y, aSph.x, aSph.z) * sin(f * 3.1416) * uRadius * .9;
  // esplosione alla scelta
  p += aSph * uBurst * (1.5 + aRnd.x * 6.) + vec3(0., 0., uBurst * 2.);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (.55 + aRnd.x * .9) * (1. + uHover * .25 + uPress * .4) * (1. + halo * 2.2) / -mv.z;
  vFront = mix(q.z, 0., halo); vCore = core - halo;
  vA = (uForm > 0. ? 1. : 0.) * (1. - uBurst) * mix(.5, 1., f);
}`;
const orbFrag = /* glsl */`
uniform vec3 uColor, uGlow; uniform float uHover, uPress;
varying float vFront; varying float vA; varying float vCore;
void main(){
  float d = length(gl_PointCoord - .5); if (d > .5) discard;
  float a = smoothstep(.5, .05, d);
  float fr = smoothstep(-1., 1., vFront);
  float halo = step(vCore, -.5);
  float core = max(vCore, 0.);
  vec3 col = mix(uColor * .9, mix(uGlow, vec3(1.), .45 + uPress * .4), fr * .75 + core * .45);
  float al = (.2 + .8 * fr) * mix(1., .75, core) * (.8 + uHover * .3 + uPress * .4);
  col = mix(col, uColor, halo); al = mix(al, .07 + uHover * .06, halo);
  gl_FragColor = vec4(col, a * al * vA);
}`;

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
let stage, bg, lenis;
const dustLayers = [];
const people = [];
const orbs = {};
const S = { attract: new THREE.Vector3(), pull: 0, dustTint: rgb('#f3f2ee'), mouseF: 0, scatter: 0, warp: 0, follow: false, orbShow: 0 };
// stato della presentazione, una voce per persona (0 Massimo, 1 Guglielmo)
const P = [0, 1].map(() => ({ text: 0, swap: 0, boom: 0, name: 0, pulse: 0, charge: 0, spin: 0, hide: 0 }));
// camera della presentazione: avvicinamento lento, colpi brevi, tremolio
const CAM = { push: 0, kick: 0, shake: 0 };
// rotazione dei busti trascinati: angolo, velocità, mano sopra o no, secondi senza tocco
const ROT = [0, 1].map(() => ({ a: 0, v: 0, drag: false, idle: 9 }));
// tempi di scrittura (0..1 nella finestra della frase) delle parole e delle lettere, per i micro suoni
const WRITE = { words: [[], [], []], letters: [[], []] };
const layout = { visH: 1, visW: 1 };

function visibleAt(z) {
  const cam = stage.camera;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (cam.position.z - z);
  return { h, w: h * cam.aspect };
}
function computeLayout() {
  const { h, w } = visibleAt(0);
  layout.visH = h; layout.visW = w;
  const wide = !isMobile && window.innerWidth > window.innerHeight * 0.9;
  // le due persone staccate, a tutto schermo: mezzo busto che scende fino al bordo basso
  const asp = Math.max(...people.map((p) => p.aspect));
  const Hp = wide ? Math.min(h * 0.96, (w * 0.42) / asp) : Math.min(h * 0.46, (w * 0.64) / asp);
  const top = wide ? h / 2 - h * 0.05 : h / 2 - h * 0.12;
  const cx = wide ? w * 0.235 : w * 0.25;
  // mezze facce del caricamento: tagliate dal bordo dello schermo, a tutta altezza (su mobile in diagonale)
  const la = people.length ? people[0].laspect : 0.5;
  const Hl = wide ? h * 1.0 : Math.min(h * 0.42, (w * 0.5) / la);
  people.forEach((p, i) => {
    p.u.uLScale.value = Hl;
    if (wide) p.u.uLOrigin.value.set(i === 0 ? -w / 2 : w / 2, h / 2, 0.4);
    else p.u.uLOrigin.value.set(i === 0 ? -w / 2 : w / 2, i === 0 ? h / 2 - h * 0.03 : -h / 2 + Hl, 0.4);
    p.u.uPScale.value = Hp;
    p.u.uPOrigin.value.set(i === 0 ? -cx : cx, top, 0);
    p.u.uVisW.value = w;
    p.u.uSize.value = (wide ? 32 : 24) * stage.renderer.getPixelRatio() * Math.sqrt(window.innerHeight / 900);
  });
  buildTextTargets();
  if (bg) {
    bg.material.uniforms.uAspect.value = window.innerWidth / window.innerHeight;
    bg.material.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
    bg.material.uniforms.uFocus.value.set(0.5, 0.5 + (top - Hp * 0.35) / h);
  }
}

// MANIFESTO: i punti delle tre frasi, campionati da un canvas e portati in unità del mondo.
// Stesso corpo per le tre frasi; una riga che non cambia tra una frase e la successiva tiene gli stessi punti
const PHRASES = [['Non basta', 'essere online.'], ['Non basta', 'essere belli.'], ['Bisogna essere', 'indimenticabili.']];
let textKey = '';
function buildTextTargets() {
  const { visW, visH } = layout;
  const wide = !isMobile && window.innerWidth > window.innerHeight * 0.9;
  const key = `${Math.round(visW * 100)}x${Math.round(visH * 100)}`;
  if (key === textKey || !people.length) return;
  textKey = key;
  const cw = 1800;
  const font = (fs) => `600 ${fs}px Geist, system-ui, sans-serif`;
  const m = document.createElement('canvas').getContext('2d');
  m.font = font(200);
  const widest = Math.max(...PHRASES.flat().map((l) => m.measureText(l).width));
  const fs = Math.floor((200 * cw * 0.98) / widest);
  const lh = fs * 1.02;
  const ch = Math.ceil(lh * 2 + fs * 0.3);
  // per ogni frase, i pixel accesi divisi per riga
  const rows = PHRASES.map((lines) => {
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.font = font(fs); g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, cw / 2, fs * 0.62 + i * lh));
    const d = g.getImageData(0, 0, cw, ch).data;
    const per = lines.map(() => []);
    for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) {
      if (d[(y * cw + x) * 4 + 3] > 140) per[Math.min(lines.length - 1, Math.floor(y / lh))].push(x, y);
    }
    return per;
  });
  const sc = Math.min((visW * (wide ? 0.84 : 0.92)) / cw, (visH * 0.5) / ch);
  const cy = visH * (wide ? 0.03 : 0.05);
  // dove cade ogni parola nuova (stesso ordine da sinistra a destra dello shader)
  m.font = font(fs);
  WRITE.words = PHRASES.map((lines, t) => {
    const out = [];
    lines.forEach((l, k) => {
      if (t > 0 && l === PHRASES[t - 1][k]) return;
      let x = cw / 2 - m.measureText(l).width / 2;
      l.split(' ').forEach((w) => {
        const ww = m.measureText(w).width;
        out.push(clamp01(((x + ww / 2 - cw / 2) * sc) / visW * 1.12 + 0.5));
        x += ww + m.measureText(' ').width;
      });
    });
    return out.sort((a, b) => a - b);
  });
  people.forEach((p) => { p.u.uTextCy.value = cy; }); // centro della frase: lì la terza frase si schiaccia in una linea
  people.forEach((p) => {
    const attrs = ['aT1', 'aT2', 'aT3'].map((k) => p.pts.geometry.attributes[k]);
    for (let i = 0; i < N; i++) {
      let line = -1, px = 0, py = 0, pz = 0;
      PHRASES.forEach((lines, t) => {
        const per = rows[t];
        const changed = lines.map((l, k) => t === 0 || l !== PHRASES[t - 1][k]);
        // se la riga del punto non cambia rispetto alla frase precedente, il punto resta dov'è
        if (line < 0 || changed[line]) {
          const pool = per.map((r, k) => (changed[k] ? r.length : 0));
          let k = (((Math.random() * pool.reduce((n, v) => n + v, 0)) / 2) | 0) * 2;
          line = 0;
          while (k >= pool[line]) { k -= pool[line]; line++; }
          px = per[line][k] + Math.random() * 2; py = per[line][k + 1] + Math.random() * 2; pz = (Math.random() - 0.5) * 0.08;
        }
        const a = attrs[t].array;
        a[i * 3] = (px - cw / 2) * sc;
        a[i * 3 + 1] = -(py - ch / 2) * sc + cy;
        a[i * 3 + 2] = pz;
      });
    }
    attrs.forEach((a) => { a.needsUpdate = true; });
  });
  buildNameTargets();
}

// NOMI: "Massimo" scritto dai punti di Guglielmo (a destra, accanto al busto di Massimo) e viceversa.
// Su mobile il nome va sotto i due busti, a tutta larghezza
const NAMES = ['Guglielmo', 'Massimo'];
function buildNameTargets() {
  const { visW, visH } = layout;
  const wide = !isMobile && window.innerWidth > window.innerHeight * 0.9;
  const cw = 1400;
  const font = (fs) => `600 ${fs}px Geist, system-ui, sans-serif`;
  const m = document.createElement('canvas').getContext('2d');
  m.font = font(200);
  const fs = Math.floor((200 * cw * 0.98) / Math.max(...NAMES.map((n) => m.measureText(n).width)));
  const ch = Math.ceil(fs * 1.25);
  const boxW = wide ? visW * 0.36 : visW * 0.84;
  const sc = boxW / cw;
  people.forEach((p, i) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.font = font(fs); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(NAMES[i], cw / 2, ch * 0.54);
    const d = g.getImageData(0, 0, cw, ch).data;
    const on = [];
    for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (d[(y * cw + x) * 4 + 3] > 140) on.push(x, y);
    // a destra il nome di Massimo (punti di Guglielmo), a sinistra quello di Guglielmo (punti di Massimo)
    const side = i === 0 ? -1 : 1;
    const cx = wide ? side * visW * 0.235 : 0;
    const cy = wide ? visH * 0.08 : -visH * 0.2;
    const a = p.pts.geometry.attributes.aName;
    p.u.uNameCx.value = cx; p.u.uNameW.value = boxW * 0.9;
    // centro di ogni lettera, nella stessa scala dello shader
    g.font = font(fs);
    let lx = cw / 2 - g.measureText(NAMES[i]).width / 2;
    WRITE.letters[i] = [...NAMES[i]].map((ch) => {
      const lw = g.measureText(ch).width;
      const o = clamp01(((lx + lw / 2 - cw / 2) * sc) / (boxW * 0.9) + 0.5);
      lx += lw;
      return o;
    });
    for (let k = 0; k < N; k++) {
      const j = (((Math.random() * on.length) / 2) | 0) * 2;
      a.array[k * 3] = (on[j] + Math.random() * 2 - cw / 2) * sc + cx;
      a.array[k * 3 + 1] = -(on[j + 1] + Math.random() * 2 - ch / 2) * sc + cy;
      a.array[k * 3 + 2] = (Math.random() - 0.5) * 0.1;
    }
    a.needsUpdate = true;
  });
}

function buildScene(imgs) {
  stage = createStage({ cameraPosition: [0, 0, 10], fov: 35, toneMapping: THREE.NoToneMapping });
  const { scene } = stage;

  // sfondo: gradiente del colore scelto che si apre a onda dal bottone
  bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: bgFrag, depthTest: false, depthWrite: false,
    uniforms: {
      uA1: { value: new THREE.Vector3() }, uA2: { value: new THREE.Vector3() }, uB1: { value: new THREE.Vector3() }, uB2: { value: new THREE.Vector3() },
      uBFill: { value: 0 }, uRad: { value: 0 }, uRing: { value: 0 }, uAspect: { value: 1 }, uTime: { value: 0 },
      uWave: { value: new THREE.Vector2(0.5, 0.5) }, uFocus: { value: new THREE.Vector2(0.5, 0.6) }, uRes: { value: new THREE.Vector2(1, 1) },
      uShock: { value: new THREE.Vector4(0, 0, 0, 0) }, uShockC: { value: new THREE.Vector2(0.5, 0.5) },
    },
  }));
  bg.frustumCulled = false; bg.renderOrder = -10;
  scene.add(bg);

  // polvere su tre piani di profondità (parallax con il puntatore)
  const dustCount = isMobile ? [260, 200, 90] : [700, 480, 220];
  [[-8, 30], [-2, 16], [3, 8]].forEach(([z, spread], li) => {
    const n = dustCount[li];
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), r = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() - 0.5) * spread, (Math.random() - 0.5) * 20, z + (Math.random() - 0.5) * 2], i * 3);
      r.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aRnd', new THREE.BufferAttribute(r, 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: dustVert, fragmentShader: dustFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSize: { value: (li === 2 ? 70 : 38) * stage.renderer.getPixelRatio() }, uPull: { value: 0 },
        uAttract: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3(...S.dustTint) }, uOpacity: { value: 0 } },
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false; pts.userData.depth = [0.15, 0.35, 0.8][li];
    scene.add(pts);
    dustLayers.push(pts);
  });

  // le due persone
  [[imgs.a, imgs.la], [imgs.b, imgs.lb]].forEach(([img, limg], idx) => {
    // Massimo (idx 0) senza contorno: il bordo luminoso attorno alla figura non serve
    const data = samplePersona(img, N, { floor: 0.06, outline: idx === 1, edge: idx === 1, gamma: idx === 1 ? 1.1 : 1.45 });
    // mezza faccia del caricamento: stessi N punti, accoppiati al ritratto per quota (dall'alto in basso),
    // così nel morph la fronte va alla fronte e il mento scende verso il busto
    const ld = samplePersona(limg, N, { up: 1, headV: 0.8, lumMask: true, gamma: 1.9, detail: 1.1 });
    const byY = (pos) => Array.from({ length: N }, (_, i) => i).sort((a, b) => pos[b * 3 + 1] - pos[a * 3 + 1]);
    const oP = byY(data.pos), oL = byY(ld.pos);
    const aLoad = new Float32Array(N * 4);
    const lx0 = idx === 0 ? 0 : -ld.aspect; // x della mezza faccia: dal bordo dello schermo verso il centro
    for (let r = 0; r < N; r++) {
      const i = oP[r], j = oL[r];
      aLoad[i * 4] = ld.pos[j * 3] + ld.aspect / 2 + lx0;
      aLoad[i * 4 + 1] = ld.pos[j * 3 + 1];
      aLoad[i * 4 + 2] = ld.pos[j * 3 + 2] * 0.5;
      aLoad[i * 4 + 3] = ld.le[j * 3];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3));
    g.setAttribute('aLE', new THREE.BufferAttribute(data.le, 3));
    g.setAttribute('aRnd', new THREE.BufferAttribute(data.rnd, 4));
    g.setAttribute('aDir', new THREE.BufferAttribute(data.dir, 3));
    g.setAttribute('aLoad', new THREE.BufferAttribute(aLoad, 4));
    const u = {
      uIn: { value: 0 }, uMode: { value: 0 }, uExplode: { value: 0 }, uScatter: { value: 0 }, uTime: { value: 0 }, uTilt: { value: 0 },
      uSize: { value: 30 }, uPScale: { value: 1 }, uMouseF: { value: 0 }, uVisW: { value: 10 },
      uOrigin: { value: new THREE.Vector3() }, uPOrigin: { value: new THREE.Vector3() }, uMouse: { value: new THREE.Vector3(99, 99, 0) },
      uC1: { value: new THREE.Vector3(...rgb('#3a3a40')) }, uGlow: { value: new THREE.Vector3(...rgb('#b9b9c2')) },
      uLoad: { value: 1 }, uLReveal: { value: 0 }, uLScale: { value: 1 }, uLOrigin: { value: new THREE.Vector3() }, uDim: { value: 1 },
      uOrbR: { value: 0.3 }, uOrbC: { value: new THREE.Vector3() }, uInk: { value: 0 },
    };
    // naso e occhi misurati sulle foto (coordinate normalizzate sull'altezza): x naso e y occhi nel ritratto,
    // y occhi nella mezza faccia, scala mezza faccia -> ritratto
    u.uLMap = { value: new THREE.Vector4(...(idx === 0 ? [0.06, -0.2, -0.33, 0.6] : [-0.043, -0.205, -0.335, 0.6])) };
    u.uText = { value: 0 }; u.uSwap = { value: 0 }; u.uWarp = { value: 0 };
    u.uBoom = { value: 0 }; u.uName = { value: 0 }; u.uPulse = { value: 0 }; u.uCharge = { value: 0 }; u.uTextCy = { value: 0 };
    u.uNameCx = { value: 0 }; u.uNameW = { value: 1 }; u.uHide = { value: 0 };
    for (const k of ['aT1', 'aT2', 'aT3', 'aName']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    u.uIn.value = 1; // durante caricamento e scelta il ritratto è già "posato": l'ingresso a colori arriva col bottone
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: personaVert, fragmentShader: personaFrag, uniforms: u, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    }));
    pts.frustumCulled = false;
    scene.add(pts);
    people.push({ pts, u, aspect: data.aspect, laspect: ld.aspect });
  });

  // due sfere-bottone (punti distribuiti su una spirale di Fibonacci)
  const ON = isMobile ? 3200 : 6500;
  for (const key of ['blue', 'red']) {
    const g = new THREE.BufferGeometry();
    const sph = new Float32Array(ON * 3), r = new Float32Array(ON * 4);
    for (let i = 0; i < ON; i++) {
      const y = Math.random() * 2 - 1, rad = Math.sqrt(1 - y * y), th = Math.random() * Math.PI * 2;
      sph.set([Math.cos(th) * rad, y, Math.sin(th) * rad], i * 3);
      r.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    g.setAttribute('position', new THREE.BufferAttribute(sph, 3));
    g.setAttribute('aSph', new THREE.BufferAttribute(sph, 3));
    g.setAttribute('aRnd', new THREE.BufferAttribute(r, 4));
    const th = THEMES[key];
    const u = {
      uTime: { value: 0 }, uHover: { value: 0 }, uPress: { value: 0 }, uForm: { value: 0 }, uBurst: { value: 0 },
      uRadius: { value: 0.5 }, uSize: { value: 20 }, uSpin: { value: key === 'blue' ? 0 : 2 },
      uCenter: { value: new THREE.Vector3() }, uLineA: { value: new THREE.Vector3() }, uLineB: { value: new THREE.Vector3() },
      uColor: { value: new THREE.Vector3(...rgb(th.c1)) }, uGlow: { value: new THREE.Vector3(...rgb(th.glow)) },
    };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: orbVert, fragmentShader: orbFrag, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    pts.frustumCulled = false; pts.renderOrder = 5;
    scene.add(pts);
    orbs[key] = { pts, u, btn: $(`.js-pick[data-theme="${key}"]`) };
  }
  html.classList.add('gl-orbs');

  computeLayout();
  stage.onResize(computeLayout);

  const mouse = new THREE.Vector3(99, 99, 0);
  window.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / window.innerWidth - 0.5) * layout.visW, -(e.clientY / window.innerHeight - 0.5) * layout.visH, 0);
  }, { passive: true });
  document.addEventListener('pointerleave', () => mouse.set(99, 99, 0));

  stage.onFrame((t, dt, ptr) => {
    bg.material.uniforms.uTime.value = t;
    dustLayers.forEach((l) => {
      const m = l.material.uniforms;
      m.uTime.value = t; m.uPull.value = S.pull; m.uAttract.value.copy(S.attract);
      m.uTint.value.set(...S.dustTint);
    });
    if (S.follow) followOrbs(t, dt);
    for (const o of Object.values(orbs)) {
      if (S.follow || !o.pts.visible || !o.btn.isConnected) continue;
      const r = o.btn.getBoundingClientRect();
      o.u.uTime.value = t;
      o.u.uCenter.value.copy(screenToWorld(r.left + r.width / 2, r.top + r.height / 2));
      o.u.uRadius.value = (r.width / 2 / window.innerWidth) * layout.visW * 0.9;
      o.u.uSize.value = (isMobile ? 26 : 30) * stage.renderer.getPixelRatio();
    }
    // camera: avvicinamento + colpo + tremolio (a riposo torna esattamente in 0, 0, 10)
    const sh = CAM.shake * 0.08;
    stage.camera.position.set(sh * (Math.sin(t * 53.1) + Math.sin(t * 31.7)) * 0.5, sh * (Math.sin(t * 47.3 + 1) + Math.sin(t * 29.1)) * 0.5, 10 - CAM.push - CAM.kick);
    people.forEach((p, i) => {
      p.u.uTime.value = t;
      // appena girati l'uno verso l'altro; chi li trascina li fa ruotare, poi tornano piano al loro posto
      const r = ROT[i];
      if (!r.drag) {
        r.a += r.v * dt; r.v *= Math.exp(-dt * 2.8); r.idle += dt;
        if (Math.abs(r.a) > 0.95) { r.a = Math.sign(r.a) * 0.95; r.v = 0; }
        if (r.idle > 2.4) r.a *= Math.exp(-dt * 1.3);
      }
      p.u.uTilt.value = (i === 0 ? -0.06 : 0.06) + r.a + P[i].spin;
      p.u.uScatter.value = S.scatter;
      const q = P[i];
      p.u.uText.value = q.text; p.u.uSwap.value = q.swap; p.u.uBoom.value = q.boom;
      p.u.uName.value = q.name; p.u.uPulse.value = q.pulse; p.u.uCharge.value = q.charge; p.u.uHide.value = q.hide;
      p.u.uWarp.value = S.warp;
    });
  });
}

/* ------------------------------------------------------------------ */
/* I due bottoni che ci seguono in tutto il sito                       */
/* ------------------------------------------------------------------ */
// ogni zona con [data-orbs] ha due punti di ancoraggio (.oa per il blu, .ob per il rosso):
// le sfere raggiungono quelli della zona più vicina al centro dello schermo, con un leggero ritardo
let anchors = [];
const pfState = { active: 0 };
function anchorPair(el) {
  if (el.dataset.orbs === 'pf') {
    const c = $$('.pfc', el)[pfState.active];
    return c ? [$('.oa', c), $('.ob', c)] : [null, null];
  }
  return [$('.oa', el), $('.ob', el)];
}
const orbPos = { blue: new THREE.Vector3(), red: new THREE.Vector3() };
let orbFirst = true;
function followOrbs(t, dt) {
  if (!anchors.length) anchors = $$('[data-orbs]');
  const vh = window.innerHeight;
  let best = null, bd = Infinity;
  for (const el of anchors) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) continue;
    const d = Math.abs(Math.max(r.top, 0) + Math.min(r.bottom, vh) - vh) / 2 + Math.abs((r.top + r.bottom) / 2 - vh / 2) * 0.25;
    if (d < bd) { bd = d; best = el; }
  }
  if (!best) return;
  const pair = anchorPair(best);
  const fast = best.dataset.orbs === 'pf' ? 16 : 5;
  ['blue', 'red'].forEach((k, i) => {
    const m = pair[i], o = orbs[k];
    if (!m || !o) return;
    const r = m.getBoundingClientRect();
    const target = screenToWorld(r.left + r.width / 2, r.top + r.height / 2);
    // un respiro lento, sfasato tra i due
    target.y += Math.sin(t * 1.3 + i * 2.1) * 0.025;
    if (orbFirst) orbPos[k].copy(target);
    orbPos[k].lerp(target, 1 - Math.exp(-dt * fast));
    o.u.uCenter.value.copy(orbPos[k]);
    const rad = (m.offsetWidth / 2 / window.innerWidth) * layout.visW * 0.9;
    o.u.uRadius.value += (rad - o.u.uRadius.value) * (1 - Math.exp(-dt * 6));
    o.u.uTime.value = t;
    o.u.uBurst.value = 1 - S.orbShow;
    o.u.uSize.value = (isMobile ? 26 : 30) * stage.renderer.getPixelRatio();
    o.pts.visible = S.orbShow > 0.001;
  });
  orbFirst = false;
}

/* ------------------------------------------------------------------ */
/* Sequenze                                                            */
/* ------------------------------------------------------------------ */
function screenToWorld(x, y) {
  return new THREE.Vector3((x / window.innerWidth - 0.5) * layout.visW, -(y / window.innerHeight - 0.5) * layout.visH, 0);
}

let current = null;
let busy = false;

// onda di colore dal punto (x, y) dello schermo
function wave(th, x, y, prev) {
  const u = bg.material.uniforms;
  if (prev) { u.uB1.value.set(...rgb(prev.c1)); u.uB2.value.set(...rgb(prev.c2)); u.uBFill.value = 1; }
  else u.uBFill.value = 0;
  u.uA1.value.set(...rgb(th.c1)); u.uA2.value.set(...rgb(th.c2));
  u.uWave.value.set(x / window.innerWidth, 1 - y / window.innerHeight);
  u.uRad.value = 0; u.uRing.value = 1;
  return gsap.timeline()
    .to(u.uRad, { value: 2.4, duration: 2.2, ease: 'power2.inOut' })
    .to(u.uRing, { value: 0, duration: 0.8, ease: 'power1.in' }, 1.4);
}

// al click le mezze facce diventano i busti: a sinistra Massimo, a destra Guglielmo
const ENTER_DUR = { blue: 4, red: 4.2 };
function morphPeople(theme) {
  const th = THEMES[theme];
  const tl = gsap.timeline();
  tl.call(() => people.forEach((p) => {
    // le persone restano bianche come nel caricamento: cambia solo lo sfondo
    p.u.uMode.value = th.mode;
    p.u.uIn.value = 1; p.u.uExplode.value = 0;
  }), null, 0);
  people.forEach((p, i) => {
    tl.fromTo(p.u.uLoad, { value: 1 }, { value: 0, duration: reducedMotion ? 0.01 : ENTER_DUR[theme],
      ease: theme === 'blue' ? 'power1.inOut' : 'power2.inOut', immediateRender: false }, 0.01 + i * 0.12);
  });
  return tl;
}

function updateCopy(theme) {
  const th = THEMES[theme];
  html.dataset.theme = theme;
  $('.js-switch-label').textContent = th.switch;
  $('.js-switch').setAttribute('aria-label', `${th.switch}: le due persone rientrano nell'altro modo`);
}

// la hero resta pulita: solo i due busti, i nomi e due suggerimenti (trascina, scorri)
function revealHero(delay = 0) {
  return gsap.timeline({ delay })
    .set(['.hero__name', '.hero__cue'], { visibility: 'visible', autoAlpha: 1 })
    .fromTo('.hero__name', { autoAlpha: 0, x: (i) => (i ? 16 : -16) }, { autoAlpha: 1, x: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }, 0.5)
    .to('.nav', { autoAlpha: 1, duration: 1, ease: 'power2.out' }, 0)
    .fromTo('.hero__cue p', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.15 }, 0.9);
}

// BUSTI GIREVOLI: trascina a sinistra o a destra (mouse o dito); lo scroll verticale resta libero
let rotateReady = false;
function setupRotate() {
  if (!useGL || rotateReady) return;
  rotateReady = true;
  const pin = $('.hero__pin');
  html.classList.add('can-rotate');
  let id = null, who = 0, lx = 0, lt = 0, acc = 0, used = false;
  pin.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || S.scatter > 0.05 || id !== null) return;
    who = e.clientX < window.innerWidth / 2 ? 0 : 1;
    id = e.pointerId; lx = e.clientX; lt = performance.now(); acc = 0;
    Object.assign(ROT[who], { drag: true, v: 0, idle: 0 });
    pin.classList.add('is-grab');
    try { pin.setPointerCapture(id); } catch { /* niente cattura: va bene lo stesso */ }
    sfx.unlock(); sfx.grab(who);
  });
  pin.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const now = performance.now(), r = ROT[who];
    const da = ((e.clientX - lx) / (window.innerWidth * (isMobile ? 0.5 : 0.32))) * 1.5;
    r.a = Math.max(-0.95, Math.min(0.95, r.a + da));
    r.v = r.v * 0.6 + (da / (Math.max(8, now - lt) / 1000)) * 0.4;
    r.idle = 0;
    acc += Math.abs(da);
    if (acc > 0.05) { acc = 0; sfx.grain(who, Math.min(1, Math.abs(r.v) / 5)); }
    if (!used && Math.abs(r.a) > 0.2) { used = true; gsap.to('.hero__drag', { autoAlpha: 0, duration: 0.6 }); }
    lx = e.clientX; lt = now;
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    const r = ROT[who];
    r.drag = false; r.idle = 0;
    pin.classList.remove('is-grab');
    sfx.fling(who, Math.min(1, Math.abs(r.v) / 5));
  };
  pin.addEventListener('pointerup', end);
  pin.addEventListener('pointercancel', end);
}

function unlock() {
  document.body.classList.remove('is-locked');
  if (useGL) {
    // le sfere tornano in vita: restano esplose (invisibili) finché la scena 2 non le fa rinascere
    for (const o of Object.values(orbs)) { o.u.uForm.value = 1; o.u.uPress.value = 0; o.u.uHover.value = 0.35; o.u.uBurst.value = 1; }
    S.follow = true;
  }
  $('.intro')?.remove();
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
  setupScroll();
}

function choose(theme, btn) {
  if (busy) return;
  busy = true;
  if (introTl) introTl.progress(1).kill();
  document.body.classList.remove('on-orb');
  sfx.unlock();
  sfx.humStop('blue'); sfx.humStop('red');
  if (reducedMotion) playEntrance(theme, 0.25); else sfx.dissolve();
  const th = THEMES[theme];
  const r = btn.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  current = theme;
  updateCopy(theme);
  btn.classList.add('is-pressed');
  $$('.js-pick').forEach((b) => { b.disabled = true; });

  const otherBtn = $$('.js-pick').find((b) => b !== btn);
  const tl = gsap.timeline();
  tl.to([...$$('.intro__title, .intro__hint, .intro__or, .pick__label')], { autoAlpha: 0, y: -10, duration: 0.5, ease: 'power2.in' }, 0);
  if (useGL) {
    // la sfera premuta si comprime ed esplode, l'altra si disperde
    const mine = orbs[theme], other = orbs[th.other];
    tl.to(mine.u.uPress, { value: 1, duration: 0.25, ease: 'power3.in' }, 0)
      .to(mine.u.uHover, { value: 1, duration: 0.25 }, 0)
      .to(mine.u.uBurst, { value: 1, duration: 1.1, ease: 'power2.out' }, 0.28)
      .to(other.u.uBurst, { value: 1, duration: 1.4, ease: 'power2.in' }, 0.05)
      .add(() => { mine.pts.visible = false; other.pts.visible = false; }, 1.6);
  } else {
    tl.to(otherBtn.closest('.pick'), { scale: 0.6, autoAlpha: 0, filter: 'blur(8px)', duration: 0.6, ease: 'power3.in' }, 0.05)
      .to(btn, { scale: 0.2, autoAlpha: 0, duration: 0.55, ease: 'back.in(2)' }, 0.25);
  }

  if (!useGL) {
    tl.add(() => { unlock(); revealHero(); busy = false; }, 0.9);
    return;
  }
  S.attract.copy(screenToWorld(cx, cy));
  tl.to(S, { pull: 1.2, duration: 0.5, ease: 'power2.in' }, 0)
    .add(() => { S.dustTint = rgb(th.glow); }, 0.3)
    .to(S, { pull: 0, duration: 2.2, ease: 'power2.out' }, 0.7)
    .add(wave(th, cx, cy, null), 0.3);
  if (reducedMotion) {
    // movimento ridotto: niente presentazione, i busti compaiono già composti
    tl.add(morphPeople(theme), 0.45)
      .add(() => { html.classList.add('pres-skipped'); heroShown = true; revealHero(); setupRotate(); busy = false; unlock(); }, 0.6);
    return;
  }
  tl.add(() => presentation(theme), 0.45);
}

/* ------------------------------------------------------------------ */
/* Presentazione: un piccolo film a tempo di musica (120 BPM)          */
/* ------------------------------------------------------------------ */
// tempi in secondi dall'inizio: le tre frasi, la carica, l'esplosione al rallentatore, Massimo, Guglielmo, la hero
const PRES = {
  form1: [0.4, 2.6], swap2: [4.5, 5.6], swap3: [8.5, 9.6], pulses: [10, 10.5, 11, 11.5], charge: [12, 14], boom: 14.5,
  slow: 14.85, form: 15.6, nameA: 17.6, swapB: 19.5, nameB: 21.4, final: 23.3, end: 25.5,
};
let presTl = null, music = null, presDone = false, heroShown = false;
const say = (txt) => { const el = $('.js-pres-live'); if (el) el.textContent = txt; };
function showHero() { if (heroShown) return; heroShown = true; revealHero(); setupRotate(); }

// onda d'urto sullo sfondo (due anelli che si alternano) e piccolo colpo di camera
let shockSlot = 0;
function shock(amp = 1, dur = 1.2) {
  const u = bg.material.uniforms.uShock.value, k = shockSlot++ % 2, o = { r: 0.02, a: amp };
  gsap.to(o, { r: 1.5, a: 0, duration: dur, ease: 'power2.out', onUpdate: () => { if (k) { u.z = o.r; u.w = o.a; } else { u.x = o.r; u.y = o.a; } } });
}
function camKick(push = 0.3, shake = 0.3) {
  gsap.timeline().to(CAM, { kick: push, duration: 0.07, ease: 'power2.out' }).to(CAM, { kick: 0, duration: 0.8, ease: 'power3.out' });
  if (shake) gsap.fromTo(CAM, { shake }, { shake: 0, duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
}
// quando una parola o una lettera è scritta: il punto medio del suo arrivo (vedi shader: valore*2,2 − ordine − 0,1 = 0,5)
const writeAt = (o, t0, dur) => t0 + dur * clamp01((0.6 + o) / 2.2);

function presentation(theme) {
  const th = THEMES[theme];
  const T = PRES;
  const skip = $('.js-skip');
  P.forEach((q) => Object.assign(q, { text: 0, swap: 0, boom: 0, name: 0, pulse: 0, charge: 0, spin: 0, hide: 0 }));
  people.forEach((p) => { p.u.uMode.value = th.mode; p.u.uIn.value = 1; p.u.uExplode.value = 0; });
  bg.material.uniforms.uShockC.value.set(0.5, 0.5 + people[0].u.uTextCy.value / layout.visH);
  const dNameA = 2.2, dNameB = 2;
  music = sfx.presentation(theme, {
    ...T,
    words1: WRITE.words[0].map((o) => writeAt(o, T.form1[0], T.form1[1] - T.form1[0])),
    words2: WRITE.words[1].map((o) => writeAt(o, T.swap2[0], T.swap2[1] - T.swap2[0])),
    words3: WRITE.words[2].map((o) => writeAt(o, T.swap3[0], T.swap3[1] - T.swap3[0])),
    letA: WRITE.letters[1].map((o) => writeAt(o, T.form + 0.35, dNameA)),
    letB: WRITE.letters[0].map((o) => writeAt(o, T.swapB, dNameB)),
  });
  if (skip) {
    gsap.fromTo(skip, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.8 });
    skip.hidden = false;
    skip.addEventListener('click', skipPresentation, { once: true });
    skip.focus({ preventScroll: true });
  }
  const tl = presTl = gsap.timeline();
  // 1) le mezze facce si sciolgono e la polvere scrive la prima frase, da sinistra a destra
  tl.add(() => say('Non basta essere online.'), T.form1[0])
    .to(P, { text: 1, duration: T.form1[1] - T.form1[0], ease: 'none' }, T.form1[0])
    .add(() => { shock(0.7); camKick(0.25, 0.15); }, T.form1[1] - 0.25)
    // la frase copre tutto: sotto, le mezze facce lasciano il posto ai busti (invisibili finché la frase c'è)
    .add(() => people.forEach((p) => { p.u.uLoad.value = 0; }), T.form1[1] + 0.15)
    // camera che si avvicina piano mentre si legge
    .fromTo(CAM, { push: 0 }, { push: 0.55, duration: T.charge[0] - T.form1[1], ease: 'none' }, T.form1[1])
    // 2) seconda frase: cambia solo la parola nuova
    .add(() => say('Non basta essere belli.'), T.swap2[0])
    .to(P, { swap: 1, duration: T.swap2[1] - T.swap2[0], ease: 'none' }, T.swap2[0])
    .add(() => { shock(0.75); camKick(0.3, 0.2); }, T.swap2[1] - 0.2)
    // 3) terza frase, poi quattro pulsazioni sui battiti
    .add(() => say('Bisogna essere indimenticabili.'), T.swap3[0])
    .to(P, { swap: 2, duration: T.swap3[1] - T.swap3[0], ease: 'none' }, T.swap3[0])
    .add(() => { shock(1); camKick(0.4, 0.3); }, T.swap3[1] - 0.2);
  T.pulses.forEach((s, k) => {
    tl.to(P, { pulse: 1 + k * 0.25, duration: 0.05, ease: 'power2.out' }, s)
      .to(P, { pulse: 0, duration: 0.42, ease: 'power3.out' }, s + 0.05)
      .add(() => { shock(0.6 + k * 0.15, 0.9); camKick(0.18 + k * 0.08, 0.15 + k * 0.1); }, s);
  });
  // carica: la scritta si schiaccia in una linea che trema, la camera si avvicina, un attimo di silenzio, poi esplode
  tl.to(P, { charge: 1, duration: T.charge[1] - T.charge[0], ease: 'power2.in' }, T.charge[0])
    .to(CAM, { push: 1.7, shake: 0.7, duration: T.charge[1] - T.charge[0], ease: 'power2.in' }, T.charge[0])
    .to('.pres__flash', { autoAlpha: 0.25, scale: 0.6, duration: T.charge[1] - T.charge[0], ease: 'power2.in' }, T.charge[0])
    .set('.pres__flash', { autoAlpha: 0 }, T.charge[1])
    .set(CAM, { shake: 0 }, T.charge[1])
    .set(P, { charge: 0 }, T.boom)
    .set(P[1], { hide: 1 }, T.boom)
    // ESPLOSIONE: scatto fuori, onde d'urto, poi la polvere fluttua al rallentatore
    .to(P, { boom: 1, duration: 0.3, ease: 'expo.out' }, T.boom)
    .to(P, { boom: 1.16, duration: T.form - T.slow + 0.4, ease: 'sine.out' }, T.slow)
    .to(CAM, { push: -0.9, duration: 0.3, ease: 'expo.out' }, T.boom)
    .to(CAM, { push: 0, duration: 2.6, ease: 'power2.inOut' }, T.slow)
    .fromTo(CAM, { shake: 1.8 }, { shake: 0, duration: 1.7, ease: 'power2.out', immediateRender: false }, T.boom)
    .add(() => { shock(1.7, 1.5); }, T.boom)
    .add(() => { shock(1.1, 2.2); }, T.boom + 0.14)
    .fromTo('.pres__flash', { autoAlpha: 1, scale: 0.3 }, { autoAlpha: 0, scale: 2.6, duration: 1.1, ease: 'power2.out', immediateRender: false }, T.boom)
    // 4) dall'esplosione: il busto di Massimo entra ruotando, a destra il suo nome scritto dai punti di Guglielmo
    .to(P[0], { text: 0, boom: 0, duration: 2.3, ease: 'power3.inOut' }, T.form)
    .fromTo(P[0], { spin: -1.2 }, { spin: 0, duration: 3, ease: 'power3.out', immediateRender: false }, T.form)
    .to(P[1], { text: 0, boom: 0, duration: 2.3, ease: 'power3.inOut' }, T.form)
    .to(P[1], { name: 1, duration: dNameA, ease: 'none' }, T.form + 0.35)
    .add(() => { say('Massimo'); shock(0.5, 1.1); }, T.nameA)
    // 5) il nome si scioglie nel busto di Guglielmo (che entra ruotando); il busto di Massimo diventa il nome di Guglielmo
    .to(P[1], { name: 0, duration: dNameB, ease: 'none' }, T.swapB)
    .to(P[1], { hide: 0, duration: dNameB * 0.8, ease: 'power1.in' }, T.swapB + 0.3)
    .fromTo(P[1], { spin: 1.2 }, { spin: 0, duration: 3, ease: 'power3.out', immediateRender: false }, T.swapB + 0.4)
    .to(P[0], { name: 1, duration: dNameB, ease: 'none' }, T.swapB)
    .add(() => { say('Guglielmo'); shock(0.5, 1.1); }, T.nameB)
    // 6) tutti e due: la hero
    .to(P[0], { name: 0, duration: 1.8, ease: 'power2.inOut' }, T.final)
    .add(() => { shock(0.9, 1.8); camKick(0.2, 0); }, T.final + 0.4)
    .add(showHero, T.final + 0.6)
    .add(() => finishPresentation(false), T.end);
}

// "Salta": i punti vanno subito ai busti, la musica sfuma, le tre frasi restano leggibili più in basso
function skipPresentation() {
  if (presDone) return;
  html.classList.add('pres-skipped');
  if (music) music.stop();
  if (presTl) presTl.kill();
  gsap.to(P, { text: 0, name: 0, boom: 0, charge: 0, pulse: 0, spin: 0, hide: 0, duration: 1.1, ease: 'power2.inOut', overwrite: true });
  gsap.to(CAM, { push: 0, kick: 0, shake: 0, duration: 0.8, ease: 'power2.out', overwrite: true });
  people.forEach((p) => { if (p.u.uLoad.value > 0) gsap.to(p.u.uLoad, { value: 0, duration: 1.1, ease: 'power2.inOut' }); });
  gsap.set('.pres__flash', { autoAlpha: 0 });
  gsap.delayedCall(0.5, showHero);
  gsap.delayedCall(1.15, () => finishPresentation(true));
}

function finishPresentation() {
  if (presDone) return;
  presDone = true;
  say('');
  showHero();
  busy = false;
  unlock();
}

// suono dell'ingresso, allineato all'animazione delle particelle
function playEntrance(theme, delay) {
  if (reducedMotion) return;
  if (theme === 'blue') sfx.waveIn(delay, 0.35 + ENTER_DUR.blue * 0.62);
  else sfx.burst(delay, 0.35 + ENTER_DUR.red * 0.78);
}

// "Riapri col rosso/blu": i busti restano neri, cambia solo il colore dello sfondo
function reopen() {
  if (busy || !current) return;
  busy = true;
  const prevTh = THEMES[current];
  const next = prevTh.other;
  const th = THEMES[next];
  current = next;
  updateCopy(next);
  if (!useGL) { busy = false; return; }
  const r = $('.js-switch .switch__dot').getBoundingClientRect();
  sfx.press(next);
  sfx.dissolve();
  S.dustTint = rgb(th.glow);
  gsap.timeline({ onComplete: () => { busy = false; } })
    .add(wave(th, r.left + r.width / 2, r.top + r.height / 2, prevTh), 0)
    .to(people.map((p) => p.u.uExplode), { value: 0.05, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.25);
}

let scrollReady = false;
function setupScroll() {
  if (scrollReady) return;
  scrollReady = true;
  if (reducedMotion || !useGL) {
    // movimento ridotto o niente WebGL: nessuna scena pinnata, le frasi del manifesto sono testo in pagina
    gsap.to(['.hero__cue', '.hero__name'], { autoAlpha: 0.15, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  } else {
    // hero pinnata: i busti si disintegrano, la polvere vola contro lo schermo (salto nell'iperspazio),
    // lampo, e dal lampo rinascono i due bottoni che accompagnano il resto del sito
    // suoni del salto: soffio quando la polvere parte verso lo schermo, colpo sul lampo (solo scendendo)
    let warpSnd = false, flashSnd = false;
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: () => `+=${isMobile ? 200 : 240}%`, scrub: 0.8, pin: true,
      onUpdate: (self) => {
        const p = self.progress;
        if (p > 0.3 && !warpSnd && self.direction > 0) { warpSnd = true; sfx.warp(); }
        if (p > 0.6 && !flashSnd && self.direction > 0) { flashSnd = true; sfx.flash(current || 'blue'); }
        if (p < 0.2) { warpSnd = false; flashSnd = false; }
      } } })
      .to(S, { scatter: 1, ease: 'power1.in', duration: 0.4 }, 0)
      .to(['.hero__cue', '.hero__name'], { autoAlpha: 0, ease: 'none', duration: 0.1 }, 0)
      .to(S, { warp: 1, ease: 'power1.in', duration: 0.4 }, 0.3)
      .fromTo('.hero__flash', { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 0.95, scale: 1.4, ease: 'power2.in', duration: 0.12 }, 0.62)
      .to('.hero__flash', { autoAlpha: 0, scale: 2.4, ease: 'power2.out', duration: 0.16 }, 0.74)
      .to(S, { orbShow: 1, ease: 'power2.out', duration: 0.14 }, 0.74);
  }
  setupSections();
  ScrollTrigger.refresh();
}

/* ------------------------------------------------------------------ */
/* Sezioni 02–08 del brief                                             */
/* ------------------------------------------------------------------ */
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function splitWords(el, cls = 'w') {
  // le parole dentro <em> restano in <em> (colore d'accento)
  const toks = [];
  const walk = (node, em) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === 3) n.textContent.split(/\s+/).filter(Boolean).forEach((w) => toks.push(em ? `<em>${w}</em>` : w));
    else walk(n, em || n.nodeName === 'EM');
  });
  walk(el, false);
  el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
  el.innerHTML = toks.map((w) => `<span class="${cls}" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  return $$(`.${cls} > span`, el);
}

// nuvola di particelle dei territori (canvas 2D): quattro forme in 3D, una per territorio, che si trasformano l'una nell'altra
function serviceDots(canvas) {
  const ctx = canvas.getContext('2d');
  const n = isMobile ? 1700 : 3400;
  const R = Math.random;
  const pick = (f) => Array.from({ length: n }, (_, i) => f(i));
  const jit = (v, a) => v + (R() - 0.5) * a;
  // le quattro forme del wireframe, in volume: bottiglia, rombo, corridoio di museo, raggiera
  const seg = (p, q, j = 0.025) => { const t = R(); return [jit(p[0] + (q[0] - p[0]) * t, j), jit(p[1] + (q[1] - p[1]) * t, j), jit(p[2] + (q[2] - p[2]) * t, j)]; };
  const ring = (r, y = 0, j = 0.02) => { const a = R() * Math.PI * 2; return [jit(Math.cos(a) * r, j), jit(Math.sin(a) * r + y, j), jit(0, j * 4)]; };
  // PRODUCT: una bottiglia inclinata (corpo, spalle, collo, tappo) con due righe d'etichetta
  const tilt = (p, a = -0.28) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
  const bottle = pick(() => {
    const r = R(), th = R() * Math.PI * 2;
    let p;
    if (r < 0.62) { const y = -0.78 + R() * 1.05; p = [Math.cos(th) * 0.4, y, Math.sin(th) * 0.4]; }
    else if (r < 0.74) { const f = R(), rr = 0.4 - f * 0.2; p = [Math.cos(th) * rr, 0.27 + f * 0.2, Math.sin(th) * rr]; }
    else if (r < 0.88) { const y = 0.47 + R() * 0.38, rr = y > 0.66 ? 0.23 : 0.19; p = [Math.cos(th) * rr, y, Math.sin(th) * rr]; }
    else if (r < 0.94) { const rr = Math.sqrt(R()) * 0.4; p = [Math.cos(th) * rr, -0.78, Math.sin(th) * rr]; }
    else { const y = R() < 0.5 ? -0.12 : -0.2, a2 = -0.9 + R() * 1.8; p = [Math.sin(a2) * 0.41, y, Math.cos(a2) * 0.41]; }
    return tilt([jit(p[0], 0.02), jit(p[1], 0.02), jit(p[2], 0.02)]);
  });
  // BRAND: un rombo (ottaedro) con dentro un rombo più piccolo e un anello
  const OV = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const OE = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];
  const diamond = pick(() => {
    const r = R();
    if (r < 0.62) { const [i, j] = OE[(R() * 12) | 0]; return seg(OV[i].map((c) => c * 0.95), OV[j].map((c) => c * 0.95)); }
    if (r < 0.86) { const [i, j] = OE[(R() * 12) | 0]; return seg(OV[i].map((c) => c * 0.48), OV[j].map((c) => c * 0.48), 0.02); }
    return ring(0.2, 0, 0.015);
  });
  // CULTURAL: un corridoio di museo in prospettiva, colonne ai lati e un quadro in fondo
  const BX = 0.85, BY = 0.6, BZ = 1;
  const corridor = pick(() => {
    const r = R();
    if (r < 0.46) { // spigoli del corridoio
      const k = (R() * 4) | 0, sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1;
      return seg([sx * BX, sy * BY, -BZ], [sx * BX, sy * BY, BZ]);
    }
    if (r < 0.62) { // cornice d'ingresso e di fondo
      const z = R() < 0.5 ? -BZ : BZ, t = R() * 4, e = t | 0, f = t - e;
      const P4 = [[-BX, -BY], [BX, -BY], [BX, BY], [-BX, BY]];
      const p = P4[e], q = P4[(e + 1) % 4];
      return [jit(p[0] + (q[0] - p[0]) * f, 0.02), jit(p[1] + (q[1] - p[1]) * f, 0.02), z];
    }
    if (r < 0.84) { // il quadro sulla parete di fondo
      return [jit((R() - 0.5) * 0.62, 0.01), jit((R() - 0.5) * 0.36, 0.01), -BZ + 0.02];
    }
    // due colonne per lato
    const sx = R() < 0.5 ? -1 : 1, z = R() < 0.5 ? -0.35 : 0.35;
    return [sx * (BX - 0.02), jit(-BY + R() * 2 * BY, 0.01), jit(z, 0.02)];
  });
  // ACTIVATIONS: una raggiera — sfera, nucleo, anello e otto raggi che escono
  const RAYS = Array.from({ length: 14 }, (_, i) => { const y = 1 - (i + 0.5) / 7, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; });
  const burstS = pick(() => {
    const r = R();
    if (r < 0.34) { const u = R() * 2 - 1, a = R() * Math.PI * 2, q = Math.sqrt(1 - u * u); return [Math.cos(a) * q * 0.46, u * 0.46, Math.sin(a) * q * 0.46]; }
    if (r < 0.5) { const u = R() * 2 - 1, a = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), rr = 0.26 * Math.cbrt(R()); return [Math.cos(a) * q * rr, u * rr, Math.sin(a) * q * rr]; }
    if (r < 0.62) return ring(0.72, 0, 0.012);
    const d = RAYS[(R() * RAYS.length) | 0], t = 0.56 + R() * 0.5;
    return [jit(d[0] * t, 0.012), jit(d[1] * t, 0.012), jit(d[2] * t, 0.012)];
  });
  // ordine dei territori: prodotto, brand, cultura, attivazioni
  const shapes = [bottle, diamond, corridor, burstS];
  const rnd = pick(() => [R(), R(), R(), R() < 0.3 ? 1 : 0]);
  const dir = pick(() => { const t = R() * Math.PI * 2, u = R() * 2 - 1, q = Math.sqrt(1 - u * u); return [Math.cos(t) * q, u, Math.sin(t) * q]; });
  let m = 0, on = false, W = 0, H = 0, dpr = 1;
  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
  };
  size();
  window.addEventListener('resize', size);
  const draw = () => {
    if (!on) return;
    const t = performance.now() / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const k = Math.min(shapes.length - 2, Math.floor(m)), f = m - k;
    const A = shapes[k], B = shapes[k + 1];
    const ay = t * 0.35 + m * 1.2, ax = 0.32 + Math.sin(t * 0.3) * 0.08;
    const ca = Math.cos(ay), sa = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    const S = Math.min(W, H) * 0.38, X0 = W / 2, Y0 = H / 2;
    for (let i = 0; i < n; i++) {
      const r = rnd[i];
      let e = Math.min(1, Math.max(0, (f - r[0] * 0.35) / 0.65)); e = e * e * (3 - 2 * e);
      const sw = Math.sin(e * Math.PI) * (0.35 + r[1] * 0.6);
      let x = A[i][0] + (B[i][0] - A[i][0]) * e + dir[i][0] * sw;
      let y = A[i][1] + (B[i][1] - A[i][1]) * e + dir[i][1] * sw;
      let z = A[i][2] + (B[i][2] - A[i][2]) * e + dir[i][2] * sw;
      y += Math.sin(t * 1.3 + r[2] * 30) * 0.008;
      const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
      const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const p = 3.2 / (3.2 + z2);
      const s = (1.6 + r[1] * 1.6) * p * (W < 600 ? 1.1 : 1.45);
      ctx.globalAlpha = Math.min(1, 0.5 + p * 0.5);
      ctx.fillStyle = r[3] ? '#060607' : '#f3f2ee';
      ctx.fillRect(X0 + x1 * S * p - s / 2, Y0 - y2 * S * p - s / 2, s, s);
    }
  };
  return {
    setMorph(v) { m = Math.max(0, Math.min(shapes.length - 1, v)); },
    run(v) {
      if (v === on) return;
      on = v;
      if (on) { size(); gsap.ticker.add(draw); } else { gsap.ticker.remove(draw); }
    },
  };
}

function setupSections() {
  // titoli di sezione: le parole salgono dalla propria riga
  $$('.js-rise').forEach((el) => {
    const w = splitWords(el, 'rw');
    if (!reducedMotion) gsap.from(w, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  if (!reducedMotion) $$('.js-fade').forEach((el) => gsap.from(el, { autoAlpha: 0, y: 24, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));

  // 02 RACCONTO — subito dopo i busti, pinnato: un quadro alla volta a tutto schermo.
  // La promessa (lettere che cadono, 027), il posizionamento che si accende parola per parola (006),
  // le tre frasi se la presentazione è stata saltata (009), "pochi secondi", i quattro verbi che ruotano in 3D (031), la CTA
  const mf = $('.mf');
  if (mf) {
    const leadW = splitWords($('.mf__lead', mf), 'mw');
    if (!reducedMotion) {
      mf.classList.add('is-pinned');
      const withLines = !html.classList.contains('gl-orbs') || html.classList.contains('pres-skipped');
      mf.style.height = `${(withLines ? 1080 : 860) * (isMobile ? 0.9 : 1)}svh`;
      const prom = $('.mf__promise', mf);
      // lettere della promessa, parola per parola senza spezzarle a capo
      const walk = (node) => [...node.childNodes].forEach((n) => {
        if (n.nodeType !== 3) { walk(n); return; }
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(' '); return; }
          const ws = document.createElement('span'); ws.className = 'pw';
          ws.innerHTML = [...w].map((c) => `<span class="pl"><span>${c}</span></span>`).join('');
          frag.append(ws);
        });
        n.replaceWith(frag);
      });
      walk(prom);
      const letters = $$('.pl > span', prom);
      const worldW = splitWords($('.mf__world', mf), 'rw');
      const verbs = $$('.mf__v', mf);
      const F = (k) => $(`.mf__f--${k}`, mf);
      const oa = $('.mf__orbs .oa', mf), ob = $('.mf__orbs .ob', mf);
      // posizioni delle due sfere rispetto al centro dello schermo (in frazioni di larghezza e altezza)
      const orbsTo = (tl, at, [ax, ay], [bx, by], dur = 0.6) => tl
        .to(oa, { x: () => ax * window.innerWidth, y: () => ay * window.innerHeight, duration: dur, ease: 'power2.inOut' }, at)
        .to(ob, { x: () => bx * window.innerWidth, y: () => by * window.innerHeight, duration: dur, ease: 'power2.inOut' }, at);
      const wide = window.innerWidth > 760;
      gsap.set($$('.mf__f', mf), { autoAlpha: 0 });
      gsap.set(verbs, { rotationX: -90, yPercent: 40, autoAlpha: 0 });
      gsap.set([oa, ob], { x: 0, y: 0 });
      ScrollTrigger.create({ trigger: mf, start: 'top top', end: 'bottom bottom', pin: '.mf__stage', pinSpacing: false });
      const tl = gsap.timeline({ scrollTrigger: { trigger: mf, start: 'top 70%', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true } });
      const marks = []; // inizio di ogni quadro, per i suoni
      // promessa: le lettere cadono in ordine casuale e si posano
      marks.push(0);
      tl.set(F('promise'), { autoAlpha: 1 }, 0)
        .fromTo('.mf__eye', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 0)
        .fromTo(shuffle([...letters]), { yPercent: -130, rotation: () => (Math.random() - 0.5) * 30, autoAlpha: 0 }, { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: 0.035 }, 0.05);
      orbsTo(tl, 0, wide ? [-0.4, 0.05] : [-0.3, 0.26], wide ? [0.4, 0.05] : [0.3, 0.26], 0.8);
      let t = 0.05 + letters.length * 0.035 + 1.5;
      tl.to(prom, { scale: 1.06, yPercent: -10, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, t);
      // posizionamento: le parole si accendono una per una
      t += 0.35; marks.push(t);
      tl.set(F('lead'), { autoAlpha: 1 }, t)
        .fromTo($('.mf__lead', mf), { yPercent: 12 }, { yPercent: 0, duration: 0.6, ease: 'power2.out' }, t)
        .to(leadW, { opacity: 1, duration: 0.1, stagger: 0.09, ease: 'none' }, t + 0.2);
      orbsTo(tl, t, wide ? [-0.44, -0.3] : [-0.34, -0.3], wide ? [0.44, 0.3] : [0.34, 0.3]);
      t += 0.2 + leadW.length * 0.09 + 0.6;
      tl.to(F('lead'), { autoAlpha: 0, y: -40, duration: 0.45, ease: 'power2.in' }, t);
      // le tre frasi del manifesto (solo se non le ha già scritte la presentazione)
      if (withLines) {
        const lines = $$('.mf__lines span', mf);
        t += 0.35; marks.push(t);
        tl.set(F('lines'), { autoAlpha: 1 }, t);
        lines.forEach((l, k) => {
          tl.fromTo(l, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' }, t + k * 0.7);
          if (k < 2) tl.to(l, { autoAlpha: 0.25, duration: 0.3 }, t + k * 0.7 + 0.6);
        });
        orbsTo(tl, t, [-0.42, 0.2], [0.42, -0.2]);
        t += 2.6;
        tl.to(F('lines'), { autoAlpha: 0, y: -40, duration: 0.45, ease: 'power2.in' }, t);
      }
      // "pochi secondi di attenzione"
      t += 0.35; marks.push(t);
      tl.set(F('world'), { autoAlpha: 1 }, t)
        .fromTo(worldW, { yPercent: 110 }, { yPercent: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 }, t);
      orbsTo(tl, t, [-0.12, -0.32], [0.12, -0.32], 0.5);
      t += 0.5 + worldW.length * 0.04 + 1.1;
      tl.to(F('world'), { autoAlpha: 0, y: -40, duration: 0.45, ease: 'power2.in' }, t);
      // i quattro verbi: uno alla volta, ruotano come pagine; le sfere fanno quello che il verbo dice
      t += 0.35; marks.push(t);
      tl.set(F('verbs'), { autoAlpha: 1 }, t)
        .fromTo('.mf__pre', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.4 }, t);
      const vPos = wide
        ? [[[-0.05, 0.3], [0.05, 0.3]], [[-0.42, -0.34], [0.42, 0.34]], [[-0.32, 0.02], [0.32, 0.02]], [[-0.03, -0.3], [0.03, 0.3]]]
        : [[[-0.08, 0.3], [0.08, 0.3]], [[-0.36, -0.32], [0.36, 0.32]], [[-0.38, 0.14], [0.38, 0.14]], [[-0.05, -0.28], [0.05, 0.28]]];
      verbs.forEach((v, k) => {
        const at = t + 0.3 + k * 1.1;
        if (k) marks.push(at);
        tl.to(v, { rotationX: 0, yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, at);
        orbsTo(tl, at, vPos[k][0], vPos[k][1], 0.5);
        if (k < verbs.length - 1) tl.to(v, { rotationX: 90, yPercent: -40, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, at + 0.85);
      });
      t += 0.3 + verbs.length * 1.1 + 0.3;
      tl.to(F('verbs'), { autoAlpha: 0, y: -40, duration: 0.45, ease: 'power2.in' }, t);
      // la CTA verso le esperienze, tra le due sfere
      t += 0.35; marks.push(t);
      tl.set(F('cta'), { autoAlpha: 1 }, t)
        .fromTo($('.mf__f--cta .cta', mf), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, t);
      orbsTo(tl, t, wide ? [-0.2, 0] : [-0.36, -0.1], wide ? [0.2, 0] : [0.36, -0.1], 0.5);
      tl.to({}, { duration: 1.2 }, t + 0.5);
      tl.fromTo('.mf__prog i', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: tl.duration() }, 0);
      // occhiello e suoni: il quadro corrente decide l'etichetta; a ogni quadro nuovo un soffio, ai verbi una nota
      const eye = $('.js-mf-eye', mf), eyeTxt = eye.textContent;
      let shown = -1;
      tl.eventCallback('onUpdate', () => {
        const tt = tl.time();
        let k = -1;
        marks.forEach((m, i) => { if (tt >= m) k = i; });
        if (k === shown) return;
        const fwd = k > shown;
        shown = k;
        eye.textContent = k <= 1 ? eyeTxt : 'Manifesto';
        if (k < 0 || !fwd) return;
        const verbK = k - (marks.length - 1 - verbs.length);
        if (k === 0) gsap.delayedCall(0, () => { for (let i = 0; i < 14; i++) gsap.delayedCall(i * 0.05, sfx.letter); });
        else if (verbK >= 0 && verbK < verbs.length) { sfx.note(4 + verbK * 2, 0.05, 0, current || 'blue'); sfx.whoosh(-0.4, 0.4, 0.05, 0.5); }
        else sfx.whoosh(-0.6, 0.6, 0.07, 0.8);
      });
    }
  }

  // marquee legati allo scroll (024): le righe scorrono in versi opposti
  if (!reducedMotion) {
    $$('.mq__row').forEach((row) => {
      const rev = row.classList.contains('mq__row--r');
      gsap.fromTo(row, { xPercent: rev ? -30 : 0 }, { xPercent: rev ? 0 : -30, ease: 'none',
        scrollTrigger: { trigger: row.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  // 03 ESPERIENZE — i due bottoni partono uniti al centro, si separano verso due angoli opposti e tra loro si apre
  // il rettangolo (il contorno si disegna dagli angoli, poi compare il sito). Finito, il lavoro si rimpicciolisce
  // e va a posarsi in una fila in basso: alla fine ci sono tutti e dieci.
  const pf = $('.pf');
  if (pf && reducedMotion) {
    // movimento ridotto: griglia statica, ogni scheda porta con sé nome e settore
    const metas = $$('.pfm', pf);
    const cards = $$('.pfc', pf);
    cards.forEach((card, k) => { if (metas[k]) card.appendChild(metas[k]); });
    $$('.js-cat', pf).forEach((b) => b.addEventListener('click', () => {
      const c = cards[+b.dataset.first];
      if (lenis) lenis.scrollTo(c, { offset: -90 }); else c.scrollIntoView();
      c.focus({ preventScroll: true });
    }));
  } else if (pf) {
    const cards = $$('.pfc', pf), metas = $$('.pfm', pf), n = cards.length;
    // posto nella fila in basso, rispetto al centro della card
    const slot = (k) => () => {
      const cw = cards[0].offsetWidth, vw = window.innerWidth, vh = window.innerHeight;
      const sw = Math.min(vw * (isMobile ? 0.084 : 0.062), vh * 0.1), gap = sw * 0.16;
      const total = n * sw + (n - 1) * gap;
      const cx = (vw - total) / 2 + k * (sw + gap) + sw / 2;
      const cyCard = vh * (isMobile ? 0.4 : 0.46), cy = vh * (isMobile ? 0.9 : 0.89);
      return { x: cx - vw / 2, y: cy - cyCard, s: sw / cw };
    };
    gsap.set(cards, { xPercent: -50, yPercent: -50, scale: 0.02, autoAlpha: 0 });
    gsap.set($$('.pfc__l', pf), { scale: 0 });
    gsap.set($$('.pfc__media', pf), { autoAlpha: 0 });
    ScrollTrigger.create({ trigger: pf, start: 'top top', end: 'bottom bottom', pin: '.pf__stage', pinSpacing: false });
    const tl = gsap.timeline({ scrollTrigger: { trigger: pf, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
    const starts = [];
    tl.fromTo('.pf__head', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 0);
    cards.forEach((c, k) => {
      const at = 0.2 + k * 2;
      starts.push(at);
      const lines = $$('.pfc__l', c);
      const sl = slot(k);
      tl.set(c, { autoAlpha: 1 }, at)
        // i due bottoni tirano gli angoli: la card si apre dal centro
        .to(c, { scale: 1, duration: 0.9, ease: 'power3.inOut' }, at)
        .to(lines, { scale: 1, duration: 0.5, ease: 'power2.out', stagger: 0.05 }, at + 0.45)
        .to($('.pfc__media', c), { autoAlpha: 1, duration: 0.4 }, at + 0.7)
        .fromTo(metas[k], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, at + 0.7)
        .to({}, { duration: 0.6 }, at + 1.1)
        .to(metas[k], { autoAlpha: 0, y: -20, duration: 0.3 }, at + 1.6)
        .to(lines, { scale: 0, duration: 0.3 }, at + 1.6)
        // il lavoro va nella fila in basso
        .to(c, { x: () => sl().x, y: () => sl().y, scale: () => sl().s, duration: 0.8, ease: 'power3.inOut' }, at + 1.65);
    });
    const endAt = 0.2 + n * 2;
    tl.fromTo('.pf__end', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.5 }, endAt)
      .to({}, { duration: 0.8 });
    // categorie del wireframe: si accende quella della card aperta; un click porta alla prima card della categoria
    const cats = $$('.js-cat', pf);
    cats.forEach((b) => b.addEventListener('click', () => {
      const st = tl.scrollTrigger;
      const y = st.start + ((starts[+b.dataset.first] + 1.05) / tl.duration()) * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo(0, y);
    }));
    // quale card stanno aprendo i bottoni (dopo l'ultima tornano sulla prima, poi seguono il footer)
    let lastA = -1;
    tl.eventCallback('onUpdate', () => {
      const t = tl.time();
      let a = 0;
      starts.forEach((st, k) => { if (t >= st - 0.12) a = k; });
      pfState.active = a;
      cards.forEach((c, k) => { c.style.pointerEvents = (k === a && t < endAt) || t >= endAt ? 'auto' : 'none'; });
      cats.forEach((b) => b.classList.toggle('is-on', t < endAt && b.dataset.cat === cards[a].dataset.cat));
      if (a !== lastA) { if (lastA >= 0 && t < endAt) sfx.stretch(a); lastA = a; }
    });
  }

  // 04 TERRITORI — scena pinnata: titoli che ruotano in 3D (031), indice e contatore,
  // e una nuvola di particelle che prende una forma diversa per ogni territorio
  const svx = $('.svx');
  if (svx && !reducedMotion) {
    const titles = $$('.svx__t', svx), texts = $$('.svx__x', svx), items = $$('.svx__index li', svx);
    const cur = $('.svx__cur', svx);
    const dots = serviceDots($('.svx__dots', svx));
    const state = { m: 0 };
    let shown = 0;
    const sync = () => {
      dots.setMorph(state.m);
      const k = Math.round(state.m);
      if (k === shown) return;
      shown = k;
      sfx.whoosh(-0.5, 0.5, 0.06, 0.7); sfx.note(k * 2, 0.04, 0.3, current || 'blue');
      items.forEach((li, i) => li.classList.toggle('is-on', i === k));
      cur.textContent = String(k + 1).padStart(2, '0');
      gsap.fromTo(cur, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out' });
    };
    gsap.set(titles.slice(1), { rotationX: -90, yPercent: 40, autoAlpha: 0 });
    gsap.set(texts.slice(1), { autoAlpha: 0, y: 24 });
    ScrollTrigger.create({ trigger: svx, start: 'top top', end: 'bottom bottom', pin: '.svx__stage', pinSpacing: false,
      onToggle: (self) => dots.run(self.isActive) });
    const tl = gsap.timeline({ scrollTrigger: { trigger: svx, start: 'top top', end: 'bottom bottom', scrub: 0.8 }, onUpdate: sync });
    tl.fromTo('.svx__head, .svx__index, .svx__count', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.05 }, 0)
      .from(titles[0], { rotationX: -90, yPercent: 40, autoAlpha: 0, duration: 0.4 }, 0)
      .from(texts[0], { autoAlpha: 0, y: 24, duration: 0.4 }, 0.1)
      .to({}, { duration: 0.5 });
    titles.forEach((t, i) => {
      if (!titles[i + 1]) return;
      const at = tl.duration();
      tl.to(t, { rotationX: 90, yPercent: -40, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, at)
        .to(texts[i], { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power2.in' }, at)
        .to(state, { m: i + 1, duration: 0.9, ease: 'power2.inOut' }, at)
        .to(titles[i + 1], { rotationX: 0, yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, at + 0.4)
        .to(texts[i + 1], { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, at + 0.55)
        .to({}, { duration: 0.6 });
    });
    const bst = { trigger: svx, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true };
    gsap.to('.svx__bar i', { scaleX: 1, ease: 'none', scrollTrigger: bst });
    // il blu resta all'inizio della barra, il rosso ne segue la punta
    gsap.to('.svx__bar .ob', { x: () => $('.svx__bar').offsetWidth, ease: 'none', scrollTrigger: { ...bst } });
  }

  // 05 METODO — effetto 046 (letter shuffle): sezione pinnata, le lettere di "Due pulsanti. Una direzione."
  // entrano in ordine casuale mentre i due bottoni girano in orbita attorno al titolo
  const cd = $('.cd');
  if (cd) {
    const word = $('.cd__word');
    word.setAttribute('aria-label', word.textContent.trim().replace(/\s+/g, ' '));
    $$('.cd__line', word).forEach((line) => {
      line.setAttribute('aria-hidden', 'true');
      line.innerHTML = line.textContent.trim().split(' ')
        .map((w) => `<span class="cd__w">${[...w].map((ch) => `<span class="cd__l"><span>${ch}</span></span>`).join('')}</span>`).join(' ');
    });
    if (!reducedMotion) {
      const letters = shuffle($$('.cd__l > span', word));
      ScrollTrigger.create({ trigger: cd, start: 'top top', end: 'bottom bottom', pin: '.cd__stage', pinSpacing: false });
      const dist = (cd.offsetHeight - window.innerHeight) * 0.6 / letters.length;
      letters.forEach((l, i) => {
        gsap.from(l, { yPercent: 112, ease: 'power4.inOut', duration: 0.8,
          scrollTrigger: { trigger: cd, start: `top top-=${dist * i}`, end: '+=1', toggleActions: 'play none reverse none', onEnter: sfx.letter } });
      });
      gsap.timeline({ scrollTrigger: { trigger: cd, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
        .from('.cd__kicker', { autoAlpha: 0, y: 20, duration: 0.1 }, 0)
        .fromTo('.cd__ring', { scale: 0.4, rotation: -40 }, { scale: 1.15, rotation: 60, ease: 'none', duration: 1 }, 0)
        .fromTo('.cd__spin', { rotation: -30 }, { rotation: 510, ease: 'none', duration: 1 }, 0)
        .to('.cd__word', { scale: 0.92, ease: 'none', duration: 0.25 }, 0.75);
    }
  }
  // i due pulsanti del metodo: si attivano da soli o insieme; insieme compongono la frase di sintesi
  const pbs = $$('.js-pb'), pbHint = $('.js-pb-hint');
  if (pbs.length && pbHint) {
    const SYN = ['La strategia decide cosa deve accadere.', "L'esecuzione lo rende possibile."];
    const HINT0 = pbHint.textContent;
    pbs.forEach((b, i) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      b.closest('.dpc').classList.toggle('is-on', on);
      const st = pbs.map((x) => x.getAttribute('aria-pressed') === 'true');
      const both = st[0] && st[1];
      $('.dp').classList.toggle('is-both', both);
      pbHint.textContent = both ? SYN.join(' ') : st[0] ? SYN[0] : st[1] ? SYN[1] : HINT0;
      sfx.unlock(); sfx.press(i ? 'red' : 'blue'); sfx.chime(i ? 'red' : 'blue', on);
      if (both) sfx.merge();
      if (!reducedMotion) gsap.fromTo(pbHint, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' });
    }));
  }
  // le due carte salgono sfalsate
  if (!reducedMotion) {
    $$('.dpc').forEach((c, i) => gsap.from(c, { y: 80, autoAlpha: 0, duration: 1.2, ease: 'power3.out', delay: i * 0.12,
      scrollTrigger: { trigger: '.dp__cards', start: 'top 80%' } }));
  }

  // 06 PERCORSO — pinnato: la linea si disegna, il blu corre da una tappa all'altra fino al rosso di "Act"
  const path = $('.path');
  if (path) {
    const steps = $$('.path__step', path), dotsEl = $$('.path__dot', path);
    const track = $('.path__track', path), fill = $('.path__fill', path), runner = $('.path__runner', path);
    const size = { w: 0, h: 0, horiz: true };
    let prog = 0;
    // la traccia va dal centro del primo punto al centro dell'ultimo (in orizzontale o, su mobile, in verticale)
    const fit = () => {
      const row = $('.path__row', path).getBoundingClientRect();
      const a = dotsEl[0].getBoundingClientRect(), b = dotsEl[dotsEl.length - 1].getBoundingClientRect();
      const ax = a.left + a.width / 2 - row.left, ay = a.top + a.height / 2 - row.top;
      size.w = b.left + b.width / 2 - row.left - ax; size.h = b.top + b.height / 2 - row.top - ay;
      size.horiz = size.w > size.h;
      Object.assign(track.style, { left: `${ax - (size.horiz ? 0 : 1)}px`, top: `${ay - (size.horiz ? 1 : 0)}px`, right: 'auto',
        width: `${size.horiz ? size.w : 2}px`, height: `${size.horiz ? 2 : size.h}px` });
      set(prog);
    };
    const set = (p) => {
      prog = p;
      fill.style.transform = size.horiz ? `scale(${p}, 1)` : `scale(1, ${p})`;
      runner.style.transform = size.horiz ? `translate(${p * size.w}px, 0)` : `translate(0, ${p * size.h}px)`;
      let on = 0;
      steps.forEach((li, k) => { const v = p >= k / (steps.length - 1) - 0.02; li.classList.toggle('is-on', v); if (v) on++; });
      if (on > onSteps && scrollReady) sfx.note(on * 2, 0.045, -0.6 + on * 0.3, current || 'blue');
      onSteps = on;
    };
    let onSteps = 0;
    if (reducedMotion) prog = 1;
    fit();
    ScrollTrigger.addEventListener('refresh', fit);
    if (!reducedMotion) {
      ScrollTrigger.create({ trigger: path, start: 'top top', end: 'bottom bottom', pin: '.path__stage', pinSpacing: false,
        onUpdate: (self) => set(clamp01((self.progress - 0.08) / 0.8)) });
    }
  }
  // fondamenta e collaborazioni: le voci entrano una dopo l'altra
  if (!reducedMotion) {
    gsap.from('.base__list li', { x: -24, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07,
      scrollTrigger: { trigger: '.base__list', start: 'top 80%',
        onEnter: () => $$('.base__list li').forEach((li, k) => gsap.delayedCall(k * 0.07, () => sfx.note(k, 0.025, -0.5 + (k % 2), current || 'blue'))) } });
    $$('.coc').forEach((c, i) => gsap.from(c, { y: 70, autoAlpha: 0, duration: 1.1, ease: 'power3.out', delay: i * 0.12,
      scrollTrigger: { trigger: '.co__grid', start: 'top 82%' } }));
  }

  // 08 CHIUSURA — il bottone si abbassa davvero quando lo premi (come quelli dell'inizio) e suona
  $$('.end__btn').forEach((b) => {
    b.addEventListener('pointerdown', () => { sfx.unlock(); sfx.press(current || 'blue'); b.classList.add('is-pressed'); });
    const up = () => b.classList.remove('is-pressed');
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
  });

  // chiusura
  const foot = $('.foot__big');
  if (foot) {
    foot.setAttribute('aria-label', foot.textContent.trim());
    foot.innerHTML = [...foot.textContent.trim()].map((c) => `<span class="fl" aria-hidden="true"><span>${c}</span></span>`).join('');
    gsap.from($$('.fl > span', foot), { yPercent: 105, duration: 1.2, ease: 'expo.out', stagger: 0.04,
      scrollTrigger: { trigger: foot, start: 'top 90%', onEnter: () => [...foot.getAttribute('aria-label')].forEach((_, k) => gsap.delayedCall(k * 0.04, sfx.letter)) } });
  }
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
let introTl;
function intro() {
  const tl = introTl = gsap.timeline();
  const fly = reducedMotion ? 0.01 : 1;
  if (useGL) {
    gsap.set('.intro__choice', { visibility: 'visible' });
    gsap.set(['.pick__label', '.intro__or', '.intro__title .line', '.intro__hint'], { autoAlpha: 0 });
    // le mezze facce restano ai lati; i due bottoni nascono dalle due metà della barra
    const lr = $('.intro__line').getBoundingClientRect();
    const y = lr.top + lr.height / 2, mid = lr.left + lr.width / 2;
    orbs.blue.u.uLineA.value.copy(screenToWorld(lr.left, y)); orbs.blue.u.uLineB.value.copy(screenToWorld(mid, y));
    orbs.red.u.uLineA.value.copy(screenToWorld(mid, y)); orbs.red.u.uLineB.value.copy(screenToWorld(lr.right, y));
    tl.to([orbs.blue.u.uForm, orbs.red.u.uForm], { value: 1, duration: 1.6, ease: 'power2.out', stagger: 0.1 }, 0.35);
  }
  // testi del caricamento via, la barra si chiude, compaiono i due bottoni
  tl.to(['.intro__count', '.intro__tag'], { autoAlpha: 0, y: -12, duration: 0.5, ease: 'power2.in' }, 0)
    .to('.intro__brand', { autoAlpha: 0, y: -16, duration: 0.6, ease: 'power2.in' }, 0.05)
    .to('.intro__half--l', { scaleX: 0, transformOrigin: 'left', duration: 0.6, ease: 'power3.in' }, 0.1)
    .to('.intro__half--r', { scaleX: 0, transformOrigin: 'right', duration: 0.6, ease: 'power3.in' }, 0.1)
    .to('.intro__line', { autoAlpha: 0, duration: 0.2 }, 0.65)
    .set('.intro__choice', { visibility: 'visible' }, 0.6)
    .fromTo('.js-pick', { scale: useGL ? 1 : 0.05 }, { scale: 1, duration: 1.3, ease: 'elastic.out(1, 0.55)', stagger: 0.12 }, 0.7)
    .fromTo('.intro__title .line', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }, 0.5 + fly * 0.7)
    .fromTo(['.pick__label', '.intro__or'], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0.7 + fly * 0.8)
    .fromTo('.intro__hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0.9 + fly * 0.8)
    .add(() => { $('.intro__load')?.remove(); }, 1 + fly);
  if (useGL) tl.to(dustLayers.map((l) => l.material.uniforms.uOpacity), { value: 1, duration: 2, ease: 'power1.out' }, 0.6);

  // il bottone attira la polvere e la tinge quando ci passi sopra; la sfera si gonfia e vortica
  $$('.js-pick').forEach((btn) => {
    const th = THEMES[btn.dataset.theme];
    const orb = useGL ? orbs[btn.dataset.theme] : null;
    if (orb) {
      btn.addEventListener('pointerdown', () => {
        if (busy) return;
        sfx.unlock(); sfx.press(btn.dataset.theme);
        gsap.to(orb.u.uPress, { value: 1, duration: 0.18, ease: 'power2.out' });
      });
      const up = () => { if (!busy) gsap.to(orb.u.uPress, { value: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' }); };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
    }
    const hover = () => {
      if (!busy) sfx.humStart(btn.dataset.theme);
      if (orb) document.body.classList.add('on-orb');
      if (orb && !busy) gsap.to(orb.u.uHover, { value: 1, duration: 0.7, ease: 'power3.out' });
      if (busy || !useGL) return;
      const r = btn.getBoundingClientRect();
      S.attract.copy(screenToWorld(r.left + r.width / 2, r.top + r.height / 2));
      gsap.to(S, { pull: 0.45, duration: 0.8, ease: 'power2.out' });
      S.dustTint = rgb(th.glow);
    };
    const leave = () => {
      sfx.humStop(btn.dataset.theme);
      document.body.classList.remove('on-orb');
      if (orb && !busy) { gsap.to(orb.u.uHover, { value: 0, duration: 0.9, ease: 'power2.out' }); gsap.to(orb.u.uPress, { value: 0, duration: 0.4 }); }
      if (busy || !useGL) return; gsap.to(S, { pull: 0, duration: 1, ease: 'power2.out' }); S.dustTint = rgb('#f3f2ee'); };
    btn.addEventListener('pointerenter', hover);
    btn.addEventListener('focus', hover);
    btn.addEventListener('pointerleave', leave);
    btn.addEventListener('blur', leave);
    btn.addEventListener('click', () => choose(btn.dataset.theme, btn));
  });
}

async function start() {
  html.classList.toggle('rm', reducedMotion);
  lenis = smoothScroll();
  if (lenis) lenis.stop();
  window.scrollTo(0, 0);
  if (!useGL) noWebGLFallback();

  const pa = loadImage('media/persona-a.png');
  const pb = loadImage('media/persona-b.png');
  const la = loadImage('media/loader-a.png');
  const lb = loadImage('media/loader-b.png');
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  // fase 1: avanzamento reale dei file (fino al 50%); fase 2: le mezze facce si compongono (50 → 100%, almeno 2,2 s)
  track([la, lb, pa, pb, fonts]);
  const PH1 = 0.5;
  let built = 0; // istante in cui la scena è pronta

  gsap.to('.intro__half', { scaleX: 0.04, duration: 0.6, ease: 'power2.out' });
  const counter = () => {
    let goal = load.target * PH1;
    if (built) goal = PH1 + (1 - PH1) * (reducedMotion ? 1 : Math.min(1, (performance.now() - built) / 2200));
    load.shown += (goal - load.shown) * 0.1;
    if (goal === 1 && load.shown > 0.996) load.shown = 1;
    count.textContent = String(Math.round(load.shown * 100));
    const rv = clamp01((load.shown - PH1) / (1 - PH1));
    people.forEach((p) => { p.u.uLReveal.value = rv; });
    gsap.set('.intro__half', { scaleX: Math.max(0.04, load.shown) });
  };
  gsap.ticker.add(counter);

  const [a, b, fa, fb] = await Promise.all([pa, pb, la, lb, fonts]);
  if (useGL && a && b && fa && fb) {
    try { buildScene({ a, b, la: fa, lb: fb }); } catch (e) { console.warn(e); useGL = false; noWebGLFallback(); }
  } else if (useGL) { useGL = false; noWebGLFallback(); }
  built = performance.now();
  await new Promise((res) => { const iv = setInterval(() => { if (load.shown >= 1) { clearInterval(iv); res(); } }, 50); });
  // un attimo a 100%: le due facce si vedono intere prima che nascano i bottoni
  if (useGL && !reducedMotion) await new Promise((res) => setTimeout(res, 900));
  gsap.ticker.remove(counter);
  sfx.setupToggle($('.js-sound'));
  intro();
  $('.js-switch').addEventListener('click', reopen);
  let hovered = null;
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('a, button, .pfc, .coc');
    if (el && el !== hovered && e.pointerType !== 'touch') sfx.hover();
    hovered = el;
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('a, button');
    if (el && !el.matches('.js-pick, .js-pb, .end__btn, .js-sound')) sfx.click();
  });
  // ancore morbide con Lenis (freccia, nav, torna su)
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null || !lenis || document.body.classList.contains('is-locked')) return;
    e.preventDefault();
    lenis.scrollTo(target, { duration: 1.6 });
  }));
}

start();

// scorciatoia di test: ?pick=blue|red preme il bottone appena compare
const auto = new URLSearchParams(location.search).get('pick');
if (auto && THEMES[auto]) {
  const iv = setInterval(() => {
    const btn = $(`.js-pick[data-theme="${auto}"]`);
    if (btn && $('.intro__choice')?.style.visibility === 'visible' && gsap.getProperty(btn, 'scale') > 0.9) { clearInterval(iv); btn.click(); }
  }, 100);
}
