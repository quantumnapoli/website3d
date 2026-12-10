// Two Buttons WOW — copia del sito minimal con un'apertura nuova (richiesta del committente, 9 dicembre 2026, notte):
// caricamento minimale → video psichedelico che parte da solo per due secondi e poi segue lo scroll (opening.js) →
// "Non basta essere belli." / "Bisogna essere indimenticabili." fra i due anelli del logo → la rete 3D in volo → i
// due busti (chi siamo) → il manifesto in tre aree col video sotto → lo Showreel e il resto. Niente scelta dei due
// bottoni e niente presentazione: il codice storico qui sotto (intro, choose, presentation) resta ma non parte.
// Storia del sito originale:
// 2Buttons — intro a due bottoni + presentazione a tempo di musica + hero con le due mezze facce di particelle.
// Flusso: caricamento reale (le mezze facce si compongono ai lati dello schermo) → la linea si spezza nei due bottoni,
// senza scritte → passando su un bottone le facce si tingono del suo colore → al click parte la musica, le facce
// scivolano un poco verso il centro e le frasi nascono a tempo (GSAP agganciato alla partitura di sound.js) →
// carica ed esplosione → le due mezze facce si ricompongono al centro con i nomi: è la hero.
// La pagina che si apre è la stessa coi due bottoni: cambia il colore. Testi in inglese (revisione del committente).
// Suoni: sound.js (Web Audio sintetizzato, nessun file).
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, createStage, smoothScroll, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';
import * as sfx from './sound.js';
import { createWorlds } from './world.js';
import { createMusic } from './music.js';
import { setupMixer } from './mixer.js';
import { createWork } from './work.js';
import { createTunnel } from './tunnel.js';
import { createGlass } from './glass.js';
import { createReel } from './reel.js';
import { setupStudio } from './studio3d.js';
import { createOpening } from './opening.js';

const THEMES = {
  blue: { mode: 0, c1: '#4f7dff', c2: '#1f43c9', glow: '#8fa8ff', other: 'red', switch: 'Reopen in red' },
  red: { mode: 1, c1: '#ff525c', c2: '#bd1726', glow: '#ff9aa1', other: 'blue', switch: 'Reopen in blue' },
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

const html = document.documentElement;
let useGL = webglAvailable() && !new URLSearchParams(location.search).has('nogl');
// particelle per persona: i volti crescono con l'altezza dello schermo, i punti crescono con loro (stessa densità)
const N = isMobile ? 30000 : Math.round(Math.min(150000, Math.max(72000, 72000 * Math.pow(window.innerHeight / 900, 1.7))));
const PT = Math.pow(72000 / N, 0.3); // punti un poco più piccoli quando sono di più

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

const smoothstepJ = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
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
    const yv = y / H;
    // capelli scuri: un minimo di punti anche dove la foto è nera, così la sagoma della testa non si taglia
    const hf = opt.hairFloor ? opt.hairFloor[0] * (1 - smoothstepJ(opt.hairFloor[1], opt.hairFloor[2], yv)) : 0;
    // corpo che sfuma verso il basso: niente bordo netto del ritaglio sul colletto
    const bf = opt.bodyFade ? 1 - smoothstepJ(opt.bodyFade[0], opt.bodyFade[1], yv) * opt.bodyFade[2] : 1;
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      if (alpha[k] < 0.3) continue;
      // inchiostro: dove la foto è scura i punti si addensano (incisione nera su fondo colorato)
      const tt = opt.invert ? 1 - tone[k] : tone[k];
      const fl = Math.max(opt.floor ?? 0.04, hf);
      let v = alpha[k] * (fl + (1 - fl) * Math.pow(tt, opt.gamma ?? 1.45)) * wy * bf;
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

// LE DUE MEZZE FIGURE: le stesse del caricamento, dall'inizio alla hero. Dall'8 dicembre 2026 sono i due busti a
// braccia conserte delle foto del committente (Guglielmo specchiato), non più solo i volti.
// position = mezza faccia normalizzata: altezza 1, y da 0 (in alto) a -1, x = 0 sul taglio del naso
// (verso l'orecchio: positiva per Massimo, negativa per Guglielmo)
const faceVert = /* glsl */`
uniform float uTime, uSize, uScale, uReveal, uDim, uCut, uScatter, uWarp, uExplode, uBoom, uPulse, uCharge, uGlitch;
uniform float uHov, uHovY, uTintAmt, uTintR, uLens, uLensR, uFull, uMove, uScale2, uDirX, uDecomp, uGl, uGlS, uGlT, uHoldK;
uniform float uVox, uGrid, uPx, uFade;
uniform vec3 uOrigin, uOrigin2, uMouse, uCtr; uniform vec2 uTintO, uMVel, uRot;
attribute vec4 aRnd; attribute vec3 aLE; attribute vec3 aDir; attribute vec3 aTo; attribute vec3 aLE2;
varying float vLum; varying float vAlpha; varying float vHov; varying float vTint; varying float vLens; varying float vHot; varying float vMove;
varying float vMC; varying float vMH; varying float vArr; varying float vGl; varying float vHy;
void main(){
  // ricostruzione: ogni punto della mezza faccia raggiunge il suo posto nel volto intero (a ondate casuali)
  float fm = clamp(uFull * 1.5 - aRnd.z * .5, 0., 1.); fm = fm * fm * (3. - 2. * fm);
  vec3 bp = mix(position, aTo, fm);
  vec3 le = mix(aLE, aLE2, fm);
  // revisione minimal: nel volto intero i punti si posano su una griglia 3D (voxel) e il busto ruota verso il puntatore
  // (uRot: imbardata e beccheggio, attorno al centro del volto)
  if (uVox > .001) { vec3 q = floor(bp / uGrid + .5) * uGrid; bp = mix(bp, q, uVox * fm); }
  if (fm > .001) {
    vec3 rc = vec3(0., -.44, 0.), r = bp - rc;
    float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y);
    r.xz = vec2(r.x * cy + r.z * sy, -r.x * sy + r.z * cy);
    r.yz = vec2(r.y * cx + r.z * sx, -r.y * sx + r.z * cx);
    bp = mix(bp, rc + r, fm);
  }
  // traslazione (fine presentazione). Revisione: niente nastro di particelle colorate. Il volto si cancella a linee
  // orizzontali dalla prima posizione e si ricompone, linea per linea, nella seconda: le linee partono in ordine sparso,
  // scattano di lato e sfarfallano come un segnale disturbato, poi si posano al loro posto
  float lnB = floor(-bp.y * 70.);
  float lr1 = fract(sin(lnB * 127.1 + 3.7) * 43758.5453);
  float ord = lr1 * .85 + aRnd.x * .15;
  float mr = (uMove * 1.55 - ord) / .55;
  float mvL = clamp(mr, 0., 1.);
  float jt = fract(sin(lnB * 311.7 + floor(uTime * 24.) * 17.3) * 43758.5453);
  float lsh = (lr1 - .5) * 2. * .32 + (jt - .5) * .1;
  vec3 p;
  if (mvL < .5) { float g = smoothstep(0., .5, mvL); p = bp * uScale + uOrigin; p.x += lsh * g * g * uScale; }
  else { float g = 1. - smoothstep(.5, 1., mvL); p = bp * uScale2 + uOrigin2; p.x -= lsh * g * g * uScale2; }
  float mA = 1.;
  if (uMove > 0.) {
    mA = mvL < .5 ? 1. - smoothstep(.3, .5, mvL) : smoothstep(.5, .7, mvL);
    mA *= mix(1., step(.35, jt), step(.03, mvL) * (1. - step(.97, mvL)));
  }
  vMove = 0.; vMC = 0.; vArr = 0.;
  vMH = aRnd.x;
  p += aDir * .0004 * sin(uTime * 1.1 + aRnd.w * 40.) * uScale;
  // comparsa durante il caricamento
  float rv = smoothstep(aRnd.x * .82, aRnd.x * .82 + .18, uReveal);
  p += aDir * vec3(1.6, 1.2, 1.) * (1. - rv) * (1. + aRnd.y);
  // battito: il volto si gonfia di poco
  p += aDir * uPulse * (.01 + aRnd.y * .04) * uScale;
  // glitch sui battiti: fasce orizzontali che scattano di lato
  float band = floor(-bp.y * 26.);
  float gr = fract(sin(band * 91.7 + floor(uTime * 16.) * 7.3) * 43758.5453);
  p.x += step(.7, gr) * (gr - .85) * uGlitch * .45 * uScale;
  // glitch a riposo (ogni 5-7 s, main.js): il volto si scompone per un attimo e si ricompone. Solo linee orizzontali
  // (revisione: mai blocchi). Tre forme: fasce larghe che scattano di lato, poche linee sottili con scatti lunghi,
  // fasce alterne a destra e a sinistra
  vGl = 0.;
  if (uGl > .001) {
    float gb = floor(-bp.y * (14. + uGlS * 50.));
    float r1 = fract(sin(gb * 78.23 + uGlS * 311.7) * 43758.5453);
    float r3 = fract(sin(gb * 12.97 + uGlS * 57.1) * 43758.5453);
    vec3 g = vec3(0.);
    if (uGlT < .5) g.x = step(.5, r1) * (r1 - .5) * .8 * (r1 > .8 ? -1. : 1.);
    else if (uGlT < 1.5) g.x = step(.72, r1) * (r3 - .5) * .6;
    else g.x = step(.6, r1) * (r1 - .6) * .7 * (r3 > .5 ? 1. : -1.);
    p += g * uGl * uScale;
    vGl = uGl * step(.001, length(g));
  }
  // carica: le particelle tremano sempre più forte
  p += aDir * uCharge * uCharge * .05 * sin(uTime * 70. + aRnd.w * 90.) * uScale;
  // esplosione della presentazione (resta quasi tutta nello schermo, così il rallentatore si vede)
  p += aDir * vec3(1.8, 1.15, 1.5) * uBoom * (.35 + aRnd.y * 2.9) + vec3(-aDir.y, aDir.x, 0.) * uBoom * .9;
  // riapertura col colore opposto, dispersione con lo scroll
  p += aDir * uExplode * (1.5 + aRnd.y * 5.) + vec3(0., uExplode * uExplode * 1.5, 0.);
  p += (aDir * vec3(2.4, 1., 2.4) + vec3(0., 3. + aRnd.z * 4., 0.)) * uScatter * (.3 + aRnd.x);
  // "click and hold" a carica piena: il volto si cancella a linee orizzontali che scattano di lato (nessun tremito,
  // nessuna rotazione) e lascia uscire i ricordi
  float dk = smoothstep(.3, 1., uDecomp);
  float dl1 = fract(sin(floor(-bp.y * 70.) * 57.3 + 1.1) * 43758.5453);
  p.x += (dl1 - .5) * 2.4 * dk * dk * uScale;
  // passaggio sui tasti: una fascia scende sul volto, i punti che tocca si staccano un poco e si accendono
  float hb = exp(-pow((-bp.y - uHovY) / .035, 2.)) * uHov;
  p += (aDir * (.004 + aRnd.y * .016) + vec3(0., 0., .008 + aRnd.z * .014)) * hb * uScale;
  p.x += sin(bp.y * 70. + uTime * 34.) * .0008 * uHov * uScale;
  vHov = hb;
  // hover sui due bottoni dell'ingresso: un'ondata del loro colore parte dal bottone e attraversa le facce
  float td = distance(p.xy, uTintO);
  float tn = uTintAmt * (1. - smoothstep(uTintR - 2.2, uTintR, td));
  p += aDir * tn * (.006 + aRnd.y * .02) * (1. + sin(uTime * 5. + aRnd.w * 30.)) * uScale;
  vTint = tn;
  // morph al passaggio del mouse (o del dito): attorno al puntatore il volto si deforma come un liquido. I punti girano
  // in un piccolo vortice, si increspano in onde che si allargano e sono trascinati nel verso del movimento; quando il
  // puntatore se ne va tornano al loro posto. Al centro resta la lente: i punti si scostano e si accendono.
  vec2 dm = p.xy - uMouse.xy; float dl = length(dm);
  vec2 nd = dm / max(dl, 1e-3);
  float lr = uLensR * 2.2;
  float mf = uLens * pow(1. - smoothstep(0., lr, dl), 1.4);
  float sa = mf * (.16 + .06 * sin(uTime * 1.6 + aRnd.w * 1.5));
  float cs = cos(sa), sn = sin(sa);
  vec2 rd = vec2(dm.x * cs - dm.y * sn, dm.x * sn + dm.y * cs);
  float rip = sin(dl / lr * 15. - uTime * 6.5) * mf;
  p.xy = uMouse.xy + rd + nd * rip * lr * .015 + uMVel * mf * .2;
  p.z += rip * .015 + mf * .04;
  float ln = uLens * (1. - smoothstep(0., uLensR, dl));
  p.xy += nd * ln * uLensR * .035 * (.4 + aRnd.y);
  p.z += ln * .08;
  vLens = max(ln, mf * (.35 + .25 * rip)) * .6;
  // "click and hold": mentre l'anello si carica il volto resta fermo
  // (revisione: niente gorgo né rotazione; la carica è una luce che sale sul volto, nel frammento)
  vHy = -bp.y;
  // salto nell'iperspazio (scroll dalla hero)
  float w = clamp(uWarp * 1.4 - aRnd.y * .4, 0., 1.); w = w * w * w;
  p.xy *= 1. + w * 1.3;
  p.z += w * (11. + aRnd.z * 6.);

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float ps = uSize * .62 * (.62 + aRnd.w * .2) * (1. + vArr * .8) * (1. + le.y * .25) * (1. + uBoom * .6) * (1. + uCharge * .5) * (1. + w * 2.5) * (1. + ln * .25) * (1. + vMove * .4) / -mv.z;
  // voxel: il punto diventa un quadrato grande quanto una cella della griglia
  float cell = uGrid * uScale * uPx / -mv.z;
  ps = mix(ps, cell * .84 * (1. + w * 2.5) * (1. + ln * .25), uVox * fm);
  gl_PointSize = min(ps, 90.);
  vLum = le.x; vHot = uCharge;
  // il taglio sul naso, quando le facce stanno in mezzo allo schermo, sfuma nel buio
  float cut = mix(1., smoothstep(0., .035, abs(position.x)), uCut * (1. - fm));
  vAlpha = .82 * uFade * mA * mix(1., .3, uVox * fm) * rv * uDim * cut * (1. - smoothstep(.55, 1., uDecomp) * .95) * (1. - uExplode) * (1. - uScatter * .8) * (1. - uBoom * .3) * (1. - smoothstep(.8, 1., w)) * step(mv.z, -.4);
}`;

const faceFrag = /* glsl */`
uniform vec3 uHovC, uTint, uMC1, uMC2, uAcc; uniform float uVox, uClipOn, uClipR, uHoldK; uniform vec4 uClip;
varying float vLum; varying float vAlpha; varying float vHov; varying float vTint; varying float vLens; varying float vHot; varying float vMove;
varying float vMC; varying float vMH; varying float vArr; varying float vGl; varying float vHy;
void main(){
  // la maschera della coreografia ritaglia il volto (rettangolo arrotondato, pixel del canvas)
  if (uClipOn > .5) {
    vec2 cc = (uClip.xy + uClip.zw) * .5, hs = (uClip.zw - uClip.xy) * .5;
    vec2 q = abs(gl_FragCoord.xy - cc) - hs + uClipR;
    if (length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uClipR > 0.) discard;
  }
  vec2 pc = gl_PointCoord - .5;
  // cerchi nell'intro, quadrati (voxel) nella hero
  float d = mix(length(pc), max(abs(pc.x), abs(pc.y)), uVox); if (d > .5) discard;
  // bordo netto: il volto resta definito anche fermo
  float a = smoothstep(.5, mix(.36, .44, uVox), d);
  // bianco: il chiaroscuro lo fa la densità dei punti; nei voxel le ombre prendono appena il colore della persona
  vec3 col = mix(vec3(1., .985, .96), mix(uAcc, vec3(1., .985, .96), smoothstep(.12, .7, vLum)), uVox * .5);
  float al = .48 + .42 * smoothstep(.1, .8, vLum);
  float h = smoothstep(.05, .6, vHov);
  col = mix(col, uHovC, h); al = max(al, h);
  float t = smoothstep(0., .8, vTint);
  col = mix(col, uTint * (.55 + .75 * smoothstep(.1, .8, vLum)) + .08, t * .92); al = mix(al, max(al, .8), t);
  // traslazione: luce del bottone scelto (una scintilla su sette dell'altro), più chiara al centro del volo; all'arrivo un
  // lampo bianco
  vec3 mc = mix(uMC1, uMC2, step(.82, vMH));
  vec3 fc = mix(vec3(1., .99, .97), mc * 1.2, .25 + .55 * smoothstep(.2, .5, d) + (vMH > .82 ? .5 : 0.));
  col = mix(col, fc, vMC); al = max(al, vMC * .9);
  col = mix(col, vec3(1.), vArr * .7); al = max(al, vArr);
  // glitch: i punti spostati prendono i colori dei due bottoni, come canali sfasati
  col = mix(col, mix(uMC1, uMC2, step(.5, vMH)) * 1.3, vGl * .2); al = max(al, vGl);
  // "click and hold": il colore della persona sale dal mento alla fronte come una carica, con una linea di luce
  // orizzontale sul fronte; il volto non si deforma
  if (uHoldK > .001) {
    float fr = 1.02 - uHoldK * 1.08;
    float fil = smoothstep(fr - .012, fr + .012, vHy);
    float lnF = exp(-pow((vHy - fr) / .007, 2.)) * smoothstep(0., .08, uHoldK);
    col = mix(col, uAcc * (.35 + 1.05 * smoothstep(.1, .8, vLum)), fil * .62);
    col = mix(col, vec3(1.), lnF); al = max(al, lnF);
  }
  al = min(1., al + vLens * .15 + vHot * .2 + vMove * .35);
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
uniform vec3 uA1, uA2, uB1, uB2; uniform float uBFill, uRad, uAspect, uTime, uRing, uVoid; uniform vec2 uWave, uFocus, uRes, uShockC; uniform vec4 uShock;
varying vec2 vUv;
${NOISE}
vec3 grad(vec3 c1, vec3 c2, vec2 uv){
  vec2 q = (uv - uFocus) * vec2(uAspect * .7, 1.);
  float n = noise(uv * 2.4 + vec2(uTime * .03, -uTime * .02));
  float r = length(q) + (n - .5) * .22;
  // revisione minimal: lo sfondo resta nero; il colore scelto è solo un alone appena percepibile
  vec3 col = vec3(.006);
  col += c2 * smoothstep(1.1, 0., r) * .025;
  col += c1 * smoothstep(.5, 0., r) * .02;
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
  // dopo il tunnel: l'altro mondo è nero
  col *= 1. - uVoid * .985;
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
const people = []; // le due mezze facce: 0 Massimo (sinistra), 1 Guglielmo (destra)
const orbs = {};
// center: 0 = facce sui bordi dello schermo (caricamento), 1 = accostate al centro (hero)
// quanto la pagina è già "nell'altro mondo" (0 sopra il tunnel, 1 dopo): lo sfondo si spegne fino al nero
const VOID = { k: 0 };
const S = { attract: new THREE.Vector3(), pull: 0, dustTint: rgb('#f3f2ee'), scatter: 0, warp: 0, follow: false, orbShow: 0, center: 0, full: 0 };
// full: 0 = mezze facce del caricamento, 1 = volti interi ricostruiti (hero)
// presentazione: stato condiviso dalle due facce
const P = { pulse: 0, charge: 0, boom: 0, glitch: 0, dim: 1 };
// camera della presentazione: avvicinamento lento, colpi brevi, tremolio
const CAM = { push: 0, kick: 0, shake: 0 };
// lente del puntatore sulle facce
const LENS = { f: 0, on: false, pos: new THREE.Vector3(99, 99, 0) };
// la musica di fondo (music.js) e il suo mixer (mixer.js); BEAT: i bassi della base fanno respirare i volti
const bgm = createMusic({ sfx, isMobile });
let mixer = null;
const BEAT = { v: 0, avg: 0 };
const HK = [0, 0]; // carica del "click and hold" per volto (vortice sotto il dito)
let holdRef = null;
const MOVE = { a: 0, b: 0 }; // traslazione punto per punto: Massimo (a), poi Guglielmo (b)
const DEC = [{ v: 0 }, { v: 0 }]; // scomposizione dei volti tenendo premuto
// REVISIONE MINIMAL (branch 2buttons-minimal)
// VOX: voxel quadrati su griglia 3D. Il committente vuole i volti a particelle come prima: resta a 0
const VOX = { v: 0 };
// TURN: quanto il busto ruota verso il puntatore (0 nell'intro, 1 dalla hero in poi)
const TURN = { v: 0 };
// CLIP: la maschera taglia davvero i volti (rettangolo arrotondato in pixel del canvas)
let maskEl = null;
// CH: coreografia allo scroll dopo la hero. 0 hero, 1 maschera piccola al centro, 2 Massimo grande a sinistra con la
// sua scheda a destra, 3 Guglielmo grande a destra con la scheda a sinistra; poi il resto del sito
const CH = { k: 0 };
// dove stanno davvero i volti in questo fotogramma (piano delle facce): per il "tieni premuto" e la rotazione
const FACE = [{ x: 0, y: 0, H: 1, a: 1 }, { x: 0, y: 0, H: 1, a: 1 }];
const ROT = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
// WM: la scritta 2BUTTONS a matrice di punti dietro i volti
const WM = { reveal: 0, alpha: 1, pts: null, u: null };
const layout = { visH: 1, visW: 1, from: [[0, 0], [0, 0]], side: [[0, 0], [0, 0]], to: [[0, 0], [0, 0]], H0: 1, H1: 1, wide: true };

function visibleAt(z) {
  const cam = stage.camera;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (cam.position.z - z);
  return { h, w: h * cam.aspect };
}
// dove sta la faccia i e quanto è alta. full: dalla mezza faccia sul bordo (from) al volto intero ai lati (side);
// center: dai lati alla hero, accostati al centro (to)
function faceOrigin(i, c = S.center, f = S.full) {
  const a = layout.from[i], m = layout.side[i], b = layout.to[i];
  const x = lerp(a[0], m[0], f), y = lerp(a[1], m[1], f);
  return [lerp(x, b[0], c), lerp(y, b[1], c)];
}
const faceH = (c = S.center, f = S.full) => lerp(lerp(layout.H0, layout.H1, f), layout.H1, c);
function computeLayout() {
  const { h, w } = visibleAt(0.4);
  const v0 = visibleAt(0);
  layout.visH = v0.h; layout.visW = v0.w;
  layout.h = h; layout.w = w;
  const wide = !isMobile && window.innerWidth > window.innerHeight * 0.9;
  const la = people.length ? people[0].aspect : 0.5;
  layout.wide = wide;
  const fa = people.length ? people[0].fAspect : 0.72;
  if (wide) {
    // caricamento: mezze facce a tutta altezza, il taglio del naso sul bordo dello schermo.
    // hero: volti interi (l'origine è il centro in alto dell'immagine), affiancati al centro con un varco tra le teste
    layout.H0 = h;
    // busti a braccia conserte (8 dicembre 2026): un po' più bassi, schiena contro schiena con un piccolo varco, e
    // sotto c'è posto per i nomi
    // revisione: "i due busti devono partire dal basso, … si devono agganciare al basso": il taglio dei busti sta sul
    // bordo inferiore dello schermo
    layout.H1 = Math.min(h * 0.86, (w * 0.42) / fa);
    const d = layout.H1 * fa * 0.5;
    const sx = w / 2 - layout.H1 * fa * 0.4; // intro: volti interi ai lati delle scritte
    layout.from = [[-w / 2, h / 2], [w / 2, h / 2]];
    layout.side = [[-sx, h / 2 - h * 0.06], [sx, h / 2 - h * 0.06]];
    const yb = layout.H1 - h / 2 - h * 0.004;
    layout.to = [[-d, yb], [d, yb]];
  } else {
    // mobile: in diagonale; nella hero i volti interi, uno in alto a sinistra e uno in basso a destra
    layout.H0 = Math.min(h * 0.42, (w * 0.5) / la);
    layout.H1 = Math.min(h * 0.44, (w * 0.95) / fa);
    layout.from = [[-w / 2, h / 2 - h * 0.03], [w / 2, -h / 2 + layout.H0]];
    layout.side = [[-w * 0.3, h / 2 - h * 0.02], [w * 0.3, -h / 2 + layout.H1 * 1.02]];
    // hero (revisione minimal): i due volti affiancati al centro dello schermo, la scritta 2BUTTONS dietro
    // busti (8 dicembre 2026): affiancati senza sovrapporsi, i nomi subito sotto
    layout.H1 = Math.min(h * 0.52, (w * 0.58) / fa);
    const top = layout.H1 - h / 2 - h * 0.004;
    layout.to = [[-w * 0.25, top], [w * 0.25, top]];
  }
  // la maschera (tappa 1 della coreografia): un rettangolo di circa il 70% della pagina, in px; la stessa misura la
  // usa il CSS
  const vw = window.innerWidth, vh = window.innerHeight;
  layout.mask = layout.wide ? { w: vw * 0.7, h: Math.min(vh * 0.7, vw * 0.7 * 0.66) } : { w: vw * 0.88, h: Math.min(vh * 0.5, vw * 0.88 * 1.02) };
  html.style.setProperty('--mw', `${Math.round(layout.mask.w)}px`);
  html.style.setProperty('--mh', `${Math.round(layout.mask.h)}px`);
  layout.grid = 1 / (wide ? 112 : 84);
  people.forEach((p) => {
    p.u.uSize.value = (wide ? 32 : 24) * PT * stage.renderer.getPixelRatio() * Math.sqrt(window.innerHeight / 900);
    p.u.uLensR.value = h * 0.045;
  });
  placeNames(w, h);
  if (bg) {
    bg.material.uniforms.uAspect.value = window.innerWidth / window.innerHeight;
    bg.material.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
    bg.material.uniforms.uFocus.value.set(0.5, 0.5);
  }
}
// i nomi seguono i volti nella posizione della hero: sotto il viso (su mobile accanto, nel vuoto)
function placeNames(w, h) {
  const px = (x) => ((x / w + 0.5) * 100).toFixed(2) + '%', py = (y) => ((0.5 - y / h) * 100).toFixed(2) + '%';
  $$('.hero__name').forEach((el, i) => {
    const [ox, oy] = faceOrigin(i, 1, 1);
    // il tastino "About" e la sua scheda stanno sotto il nome: stesse coordinate
    const els = [el, $(`.js-bio[data-who="${i}"]`), $(`#bio-${i}`)].filter(Boolean);
    const nx = px(ox);
    // telefono: i busti poggiano sul fondo e lasciano libera la metà alta, quindi nome e pulsante stanno sopra le teste
    const ny = layout.wide ? '72%' : '31%';
    els.forEach((e) => { e.style.setProperty('--nx', nx); e.style.setProperty('--ny', ny); });
  });
}

// coreografia: posizione [x, y (testa), altezza, opacità] del volto i alla tappa n, nel piano delle facce
function chorKey(n, i) {
  const w = layout.w, h = layout.h, fa = people[i]?.fAspect || 0.72, sgn = i ? 1 : -1;
  if (n <= 0) { const [x, y] = faceOrigin(i, 1, 1); return [x, y, layout.H1, 1]; }
  if (n === 1) {
    // dentro la maschera: i due volti affiancati a filo, ognuno occupa metà del rettangolo; la testa parte poco sotto
    // il bordo in alto e il busto lo taglia il bordo in basso (CLIP)
    const k = h / window.innerHeight, cw = layout.mask.w * k, ch = layout.mask.h * k;
    const H = Math.max(ch * 1.02, (cw * 0.5) / fa);
    return [sgn * cw * (layout.wide ? 0.17 : 0.25), ch / 2 - ch * 0.035, H, 1];
  }
  const me = n - 2 === i; // tappa 2: Massimo; tappa 3: Guglielmo
  if (layout.wide) {
    const H = Math.min(h * 0.92, (w * 0.5) / fa), y = H - h / 2 - h * 0.004;
    return me ? [sgn * w * 0.25, y, H, 1] : [sgn * w * 0.78, y, H * 0.85, 0];
  }
  // telefono: il volto in alto, la scheda sotto
  const H = Math.min(h * 0.46, (w * 0.92) / fa), y = h / 2 - h * 0.085; // telefono: la scheda sta sotto, il busto resta in alto
  return me ? [0, y, H, 1] : [sgn * w * 0.95, y, H * 0.85, 0];
}
function facePlace(i) {
  if (CH.k <= 0.0001) { const [x, y] = faceOrigin(i); return { x, y, H: faceH(), a: 1 }; }
  // la tappa 1 (la maschera) non c'è più: tra 0 e 2 si va dritti dalla hero a Massimo
  const k = Math.min(3, CH.k);
  const [A, B, u] = k < 2 ? [chorKey(0, i), chorKey(2, i), k / 2] : [chorKey(2, i), chorKey(3, i), k - 2];
  return { x: lerp(A[0], B[0], u), y: lerp(A[1], B[1], u), H: lerp(A[2], B[2], u), a: lerp(A[3], B[3], u) };
}

/* ---- 2BUTTONS a matrice di punti, dietro i volti ---- */
// La scritta si campiona da un canvas (Gatega Bold: è il logo) su una griglia: ogni cella accesa è un quadratino grigio, le
// spente un velo appena visibile (pannello a LED). Vicino al puntatore i punti si accendono del colore scelto.
const WM_Z = -1.6;
const wmVert = /* glsl */`
uniform float uTime, uReveal, uAlpha, uPx, uCellW; uniform vec3 uMouse;
attribute vec4 aRnd; attribute float aOn;
varying float vA; varying float vM; varying float vOn;
void main(){
  vec3 p = position;
  float rv = smoothstep(aRnd.x * .75, aRnd.x * .75 + .25, uReveal);
  p.z += (1. - rv) * (1.5 + aRnd.y * 5.);
  p.y += (1. - rv) * (aRnd.z - .5) * .6;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uCellW * uPx / -mv.z * .64;
  float md = distance(p.xy, uMouse.xy);
  vM = 1. - smoothstep(0., 16., md); // in celle
  // qualche punto acceso brilla per un attimo, a caso
  float tw = step(.992, fract(sin(floor(uTime * 2.5 + aRnd.z * 50.) * 12.9898 + aRnd.w * 78.233) * 43758.5453));
  vOn = aOn;
  vA = rv * uAlpha * (aOn > .5 ? .4 + .45 * tw + .5 * vM : .022 + .05 * vM);
}`;
const wmFrag = /* glsl */`
uniform vec3 uAcc; varying float vA; varying float vM; varying float vOn;
void main(){
  vec2 c = abs(gl_PointCoord - .5); if (max(c.x, c.y) > .5) discard;
  vec3 col = mix(vec3(.9, .89, .87), uAcc * 1.15, smoothstep(.15, .9, vM) * vOn);
  gl_FragColor = vec4(col, vA);
}`;
async function buildWordmark(scene) {
  try { await document.fonts.load('700 200px Gatega'); } catch { /* font di riserva */ }
  const C = isMobile || window.innerWidth < 700 ? 66 : 150, S4 = 4;
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  const txt = '2BUTTONS';
  g.font = '700 200px Gatega';
  if ('letterSpacing' in g) g.letterSpacing = '6px';
  const fs = 200 * (C * S4 * 0.985) / g.measureText(txt).width;
  const R = Math.ceil((fs * 0.74) / S4) + 2;
  cv.width = C * S4; cv.height = R * S4;
  g.font = `700 ${fs}px Gatega`;
  if ('letterSpacing' in g) g.letterSpacing = `${(6 * fs) / 200}px`;
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
  g.fillText(txt, cv.width / 2, S4 + fs * 0.715);
  const data = g.getImageData(0, 0, cv.width, cv.height).data;
  const pos = [], on = [], rnd = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    let a = 0;
    for (let y = 0; y < S4; y++) for (let x = 0; x < S4; x++) a += data[((r * S4 + y) * cv.width + c * S4 + x) * 4 + 3];
    a /= S4 * S4 * 255;
    pos.push(c - (C - 1) / 2, -(r - (R - 1) / 2), 0);
    on.push(a > 0.42 ? 1 : 0);
    rnd.push(Math.random(), Math.random(), Math.random(), Math.random());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aOn', new THREE.Float32BufferAttribute(on, 1));
  geo.setAttribute('aRnd', new THREE.Float32BufferAttribute(rnd, 4));
  const u = { uTime: { value: 0 }, uReveal: { value: 0 }, uAlpha: { value: 1 }, uPx: { value: 800 }, uCellW: { value: 0.05 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) }, uAcc: { value: new THREE.Vector3(...rgb(THEMES.blue.c1)) } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: wmVert, fragmentShader: wmFrag, uniforms: u,
    transparent: true, depthWrite: false, depthTest: false }));
  pts.frustumCulled = false; pts.renderOrder = -5;
  scene.add(pts);
  WM.pts = pts; WM.u = u; WM.C = C;
  layoutWordmark();
}
function layoutWordmark() {
  if (!WM.pts) return;
  const v = visibleAt(WM_Z), cell = (v.w * 0.94) / WM.C;
  WM.u.uCellW.value = cell;
  WM.pts.scale.set(cell, cell, 1);
  // telefono: la scritta sopra le teste (i due volti affiancati coprirebbero quasi tutta la larghezza)
  WM.pts.position.set(0, layout.wide ? -v.h * 0.03 : v.h * 0.245, WM_Z);
}
function frameWordmark(t, pxu) {
  const u = WM.u, k = visibleAt(WM_Z).h / (layout.h || 1);
  u.uTime.value = t; u.uPx.value = pxu; u.uReveal.value = WM.reveal; u.uAlpha.value = WM.alpha;
  WM.pts.visible = WM.alpha > 0.002 && WM.reveal > 0.002;
  // il puntatore sul piano della scritta (in unità di cella, come le posizioni dei punti)
  const sc = WM.pts.scale.x, tx = LENS.on ? (LENS.pos.x * k - WM.pts.position.x) / sc : 9999, ty = LENS.on ? (LENS.pos.y * k - WM.pts.position.y) / sc : 9999;
  u.uMouse.value.x += (tx - u.uMouse.value.x) * 0.15; u.uMouse.value.y += (ty - u.uMouse.value.y) * 0.15;
  if (!LENS.on) u.uMouse.value.set(9999, 9999, 0);
  u.uAcc.value.set(...rgb(THEMES[current || 'blue'].c1));
}
// la scritta nasce dietro i volti e i punti si posano sulla griglia
let wmShown = false;
function wordmarkIn(delay = 0) {
  if (wmShown) return;
  wmShown = true;
  gsap.to(TURN, { v: 1, duration: reducedMotion ? 0.01 : 1.6, ease: 'power2.inOut', delay });
  gsap.to(WM, { reveal: 1, duration: reducedMotion ? 0.01 : 2.4, ease: 'power2.out', delay: delay + 0.2 });
  const mk = $('.hero__mark');
  if (mk) gsap.fromTo(mk, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, delay });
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
      uBFill: { value: 0 }, uRad: { value: 0 }, uRing: { value: 0 }, uAspect: { value: 1 }, uTime: { value: 0 }, uVoid: { value: 0 },
      uWave: { value: new THREE.Vector2(0.5, 0.5) }, uFocus: { value: new THREE.Vector2(0.5, 0.5) }, uRes: { value: new THREE.Vector2(1, 1) },
      uShock: { value: new THREE.Vector4(0, 0, 0, 0) }, uShockC: { value: new THREE.Vector2(0.5, 0.5) },
    },
  }));
  bg.frustumCulled = false; bg.renderOrder = -10;
  scene.add(bg);

  // polvere su tre piani di profondità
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
    pts.frustumCulled = false;
    scene.add(pts);
    dustLayers.push(pts);
  });

  // le due mezze figure (punteggiato a diffusione d'errore delle immagini del caricamento).
  // Revisione del committente (8 dicembre 2026): "Utilizza le due foto per l'inizio, per il loading … Sono queste, non
  // solo il volto". Caricamento e hero usano i due busti a braccia conserte (Guglielmo specchiato): la testa occupa il
  // terzo alto dell'immagine (headV 0.38). Le metà del caricamento hanno il canale alfa (la giacca nera non sparisce).
  [[imgs.la, imgs.fa], [imgs.lb, imgs.fb]].forEach(([limg, fimg], idx) => {
    const ld = samplePersona(limg, N, { up: 1, headV: 0.38, gamma: 1.9, detail: 1.1, floor: 0.05, edge: false }); // niente bordo, come i busti della hero
    // volto intero (foto vera, stessa inquadratura): stesso numero di punti, abbinati per altezza
    // così nella ricostruzione ogni punto si muove soprattutto di lato
    // Guglielmo ha capelli e barba scuri: la soglia minima sulla testa ne tiene la sagoma, e il colletto bianco sfuma
    const fd = samplePersona(fimg, N, idx
      // revisione del committente: "devi togliere il bordo" → niente contorno né punti grossi sulla sagoma; la giacca
      // nera resta leggibile con un minimo di punti (floor)
      ? { up: 1, headV: 0.38, gamma: 2.1, detail: 1.4, floor: 0.05, edge: false, hairFloor: [0.16, 0.16, 0.3] }
      : { up: 1, headV: 0.38, gamma: 2.3, detail: 1.4, floor: 0.05, edge: false });
    const byY = (arr) => Array.from({ length: N }, (_, i) => i).sort((a, b) => arr[b * 3 + 1] - arr[a * 3 + 1]);
    const oL = byY(ld.pos), oF = byY(fd.pos);
    const to = new Float32Array(N * 3), le2 = new Float32Array(N * 3);
    for (let j = 0; j < N; j++) {
      const a = oL[j], b = oF[j];
      to[a * 3] = fd.pos[b * 3]; to[a * 3 + 1] = fd.pos[b * 3 + 1]; to[a * 3 + 2] = fd.pos[b * 3 + 2] * 0.5;
      le2[a * 3] = fd.le[b * 3]; le2[a * 3 + 1] = fd.le[b * 3 + 1]; le2[a * 3 + 2] = fd.le[b * 3 + 2];
    }
    const pos = new Float32Array(N * 3);
    const lx0 = idx === 0 ? 0 : -ld.aspect; // dal taglio del naso verso l'orecchio
    for (let i = 0; i < N; i++) {
      pos[i * 3] = ld.pos[i * 3] + ld.aspect / 2 + lx0;
      pos[i * 3 + 1] = ld.pos[i * 3 + 1];
      pos[i * 3 + 2] = ld.pos[i * 3 + 2] * 0.5;
    }
    // centro del volto (per la rotazione della traslazione)
    const ctr = [0, 0, 0];
    for (let i = 0; i < N; i++) { ctr[0] += pos[i * 3]; ctr[1] += pos[i * 3 + 1]; }
    ctr[0] /= N; ctr[1] /= N;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aLE', new THREE.BufferAttribute(ld.le, 3));
    g.setAttribute('aRnd', new THREE.BufferAttribute(ld.rnd, 4));
    g.setAttribute('aDir', new THREE.BufferAttribute(ld.dir, 3));
    g.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
    g.setAttribute('aLE2', new THREE.BufferAttribute(le2, 3));
    const f = (v) => ({ value: v });
    const u = {
      uTime: f(0), uSize: f(30), uScale: f(1), uReveal: f(0), uDim: f(1), uCut: f(0), uScatter: f(0), uWarp: f(0), uExplode: f(0),
      uBoom: f(0), uPulse: f(0), uCharge: f(0), uGlitch: f(0), uHov: f(0), uHovY: f(-1), uTintAmt: f(0), uTintR: f(0), uLens: f(0), uLensR: f(1), uFull: f(0), uMove: f(0), uScale2: f(1), uDirX: f(1), uDecomp: f(0), uGl: f(0), uGlS: f(0), uGlT: f(0), uHoldK: f(0), uCtr: f(new THREE.Vector3(...ctr)), uOrigin2: f(new THREE.Vector3()),
      uOrigin: f(new THREE.Vector3()), uMouse: f(new THREE.Vector3(99, 99, 0)), uMVel: f(new THREE.Vector2()), uTintO: f(new THREE.Vector2()),
      uHovC: f(new THREE.Vector3(...rgb('#3461ff'))), uTint: f(new THREE.Vector3(...rgb(THEMES.blue.c1))),
      uMC1: f(new THREE.Vector3(...rgb('#6f93ff'))), uMC2: f(new THREE.Vector3(...rgb('#ff5a66'))),
      // revisione minimal: voxel, rotazione verso il puntatore, dissolvenza per volto, colore della persona nelle ombre
      uVox: f(0), uGrid: f(1 / 110), uPx: f(800), uFade: f(1), uRot: f(new THREE.Vector2()),
      uClipOn: f(0), uClipR: f(0), uClip: f(new THREE.Vector4(0, 0, 1e5, 1e5)),
      uAcc: f(new THREE.Vector3(...rgb(idx ? '#ff4d58' : '#4f7dff'))),
    };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: faceVert, fragmentShader: faceFrag, uniforms: u, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    }));
    pts.frustumCulled = false;
    scene.add(pts);
    people.push({ pts, u, aspect: ld.aspect, fAspect: fd.aspect });
  });

  // due sfere-bottone (punti distribuiti su una sfera)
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
  stage.onResize(() => { computeLayout(); layoutWordmark(); });
  // revisione del committente: "questo logo grande 2 buttons non va bene; toglilo per un momento". Il codice resta:
  // basta rimettere la chiamata
  // buildWordmark(scene);

  // puntatore in coordinate di scena (sul piano delle facce)
  const setPtr = (e) => {
    const v = visibleAt(0.4);
    LENS.pos.set((e.clientX / window.innerWidth - 0.5) * v.w, -(e.clientY / window.innerHeight - 0.5) * v.h, 0);
    LENS.on = true;
  };
  window.addEventListener('pointermove', setPtr, { passive: true });
  window.addEventListener('pointerdown', setPtr, { passive: true });
  const off = () => { LENS.on = false; };
  document.addEventListener('pointerleave', off);
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') off(); }, { passive: true });
  window.addEventListener('pointercancel', off, { passive: true });
  // col dito il browser può prendersi il gesto (pointercancel): il morph segue comunque il tocco finché il dito è giù
  window.addEventListener('touchmove', (e) => { if (e.touches[0]) setPtr(e.touches[0]); }, { passive: true });
  window.addEventListener('touchend', off, { passive: true });

  stage.onFrame((t, dt) => {
    bg.material.uniforms.uTime.value = t;
    bg.material.uniforms.uVoid.value = VOID.k;
    dustLayers.forEach((l) => {
      const m = l.material.uniforms;
      m.uTime.value = t; m.uPull.value = S.pull; m.uAttract.value.copy(S.attract);
      m.uTint.value.set(...S.dustTint);
    });
    if (S.follow) followOrbs(t, dt);
    for (const o of Object.values(orbs)) {
      if (S.follow || !o.pts.visible || !o.btn || !o.btn.isConnected) continue;
      const r = o.btn.getBoundingClientRect();
      o.u.uTime.value = t;
      o.u.uCenter.value.copy(screenToWorld(r.left + r.width / 2, r.top + r.height / 2));
      o.u.uRadius.value = (r.width / 2 / window.innerWidth) * layout.visW * 0.9;
      o.u.uSize.value = (isMobile ? 26 : 30) * stage.renderer.getPixelRatio();
    }
    // i volti respirano sui bassi della base (solo dopo l'intro e senza riduzione del movimento)
    // solo il colpo (l'energia dei bassi sopra la sua media lenta), mai un livello costante: i volti restano nitidi
    const en = presDone && !reducedMotion ? bgm.energy() : 0;
    BEAT.avg += (en - BEAT.avg) * 0.05;
    const beatGoal = Math.min(0.16, Math.max(0, en - BEAT.avg - 0.025) * 2.2);
    BEAT.v += (beatGoal - BEAT.v) * (beatGoal > BEAT.v ? 0.6 : 0.15);
    // camera: avvicinamento + colpo + tremolio (a riposo torna esattamente in 0, 0, 10)
    const sh = CAM.shake * 0.08;
    stage.camera.position.set(sh * (Math.sin(t * 53.1) + Math.sin(t * 31.7)) * 0.5, sh * (Math.sin(t * 47.3 + 1) + Math.sin(t * 29.1)) * 0.5, 10 - CAM.push - CAM.kick);
    // lente: viva sul caricamento, sui bottoni e nella hero; spenta durante la presentazione e oltre la hero
    const lensGoal = LENS.on && !reducedMotion && !(presTl && !presDone) && S.scatter < 0.15 && HOLD.i < 0 ? 1 : 0;
    LENS.f += (lensGoal - LENS.f) * (1 - Math.exp(-dt * 5));
    const pxu = stage.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)));
    if (WM.u) frameWordmark(t, pxu);
    const clipW = 0; // niente più maschera (revisione dell'8 dicembre 2026)
    let clipR = null;
    if (clipW > 0 && html.classList.contains('is-chor') && (maskEl ||= $('.hero__mask'))) {
      const r = maskEl.getBoundingClientRect(), cvs = stage.renderer.domElement, s = cvs.height / (cvs.clientHeight || 1);
      const pad = (1 - clipW) * (1 - clipW) * cvs.height * 1.5;
      clipR = [r.left * s - pad, cvs.height - r.bottom * s - pad, r.right * s + pad, cvs.height - r.top * s + pad, 26 * s];
    }
    people.forEach((p, i) => {
      p.u.uClipOn.value = clipR ? 1 : 0;
      if (clipR) { p.u.uClip.value.set(clipR[0], clipR[1], clipR[2], clipR[3]); p.u.uClipR.value = clipR[4]; }
      p.u.uTime.value = t;
      const fp = facePlace(i);
      FACE[i] = fp;
      const ox = fp.x, oy = fp.y;
      p.u.uOrigin.value.set(ox, oy, 0.4);
      p.u.uFade.value = fp.a;
      p.u.uVox.value = VOX.v; p.u.uGrid.value = layout.grid || 1 / 110; p.u.uPx.value = pxu;
      // il busto guarda il puntatore (o il dito); senza puntatore ondeggia piano da solo
      const fcx = ox, fcy = oy - fp.H * 0.44;
      const yawT = reducedMotion ? 0 : LENS.on ? clamp01((LENS.pos.x - fcx) / (layout.w || 1) + 0.5) * 0.76 - 0.38 : Math.sin(t * 0.35 + i * 1.7) * 0.16;
      const pitT = reducedMotion ? 0 : LENS.on ? clamp01((LENS.pos.y - fcy) / (layout.h || 1) + 0.5) * 0.36 - 0.18 : Math.sin(t * 0.27 + i) * 0.05;
      const rk = 1 - Math.exp(-dt * 3.2);
      // tenendo premuto il busto resta fermo dov'è (nessuna rotazione durante la carica né nei ricordi)
      if (HOLD.i < 0) { ROT[i].x += (yawT * TURN.v - ROT[i].x) * rk; ROT[i].y += (pitT * TURN.v - ROT[i].y) * rk; }
      p.u.uRot.value.set(ROT[i].x, ROT[i].y);
      const [tx, ty] = faceOrigin(i, 1, 1);
      p.u.uOrigin2.value.set(tx, ty, 0.4); p.u.uScale2.value = faceH(1, 1);
      p.u.uMove.value = i ? MOVE.b : MOVE.a; p.u.uDirX.value = tx >= ox ? 1 : -1;
      p.u.uDecomp.value = DEC[i].v;
      HK[i] += ((holdRef && holdRef.i === i && !holdRef.open ? holdRef.p : 0) - HK[i]) * (1 - Math.exp(-dt * 8));
      p.u.uHoldK.value = reducedMotion ? 0 : HK[i];
      p.u.uScale.value = fp.H;
      p.u.uCut.value = S.center; p.u.uFull.value = S.full;
      p.u.uScatter.value = S.scatter; p.u.uWarp.value = S.warp;
      p.u.uPulse.value = P.pulse + BEAT.v; p.u.uCharge.value = P.charge; p.u.uBoom.value = P.boom; p.u.uGlitch.value = P.glitch; p.u.uDim.value = P.dim;
      p.u.uLens.value = LENS.f;
      const th = THEMES[current || 'blue'];
      p.u.uMC1.value.set(...rgb(th.glow === '#8fa8ff' ? '#6f93ff' : '#ff6f78'));
      p.u.uMC2.value.set(...rgb(THEMES[th.other].c1));
      // scia del morph: il ritardo tra il puntatore e la lente segue il verso del movimento
      const mvx = LENS.pos.x - p.u.uMouse.value.x, mvy = LENS.pos.y - p.u.uMouse.value.y;
      const ml = Math.hypot(mvx, mvy), mm = p.u.uLensR.value * 1.5, mk = ml > mm ? mm / ml : 1;
      p.u.uMVel.value.set(mvx * mk, mvy * mk);
      p.u.uMouse.value.lerp(LENS.pos, 1 - Math.exp(-dt * 8));
    });
  });
}
/* ------------------------------------------------------------------ */
/* I due bottoni che ci seguono in tutto il sito                       */
/* ------------------------------------------------------------------ */
// ogni zona con [data-orbs] ha due punti di ancoraggio (.oa per il blu, .ob per il rosso):
// le sfere raggiungono quelli della zona più vicina al centro dello schermo, con un leggero ritardo
let anchors = [];
function anchorPair(el) {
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

function updateCopy(theme) {
  const th = THEMES[theme];
  html.dataset.theme = theme;
  $('.js-switch-label').textContent = T(th.switch);
  $('.js-switch').setAttribute('aria-label', `${T(th.switch)}${T(': the background changes colour')}`);
}

/* ---- testo che nasce: lettere in <span>, effetti GSAP ---- */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&+=/<>';
function setText(el, text) {
  el.textContent = '';
  const words = [], chars = [];
  text.split(' ').forEach((wd, wi) => {
    if (wi) el.append(' ');
    const w = document.createElement('span'); w.className = 'pw';
    const wc = [...wd].map((c) => { const s = document.createElement('span'); s.className = 'pc'; s.textContent = c; s.dataset.c = c; w.append(s); return s; });
    el.append(w); words.push({ el: w, chars: wc }); chars.push(...wc);
  });
  return { words, chars };
}
// decodifica: ogni lettera passa per simboli a caso e si fissa sulla sua, da sinistra a destra
function decode(chars, dur) {
  const o = { p: 0 }; let last = -1;
  return gsap.to(o, { p: 1, duration: dur, ease: 'none',
    onUpdate() {
      const f = Math.floor(o.p * dur * 22); // circa 22 cambi al secondo
      if (f === last) return; last = f;
      chars.forEach((c, k) => { c.textContent = o.p >= (k + 1) / (chars.length + 1) ? c.dataset.c : GLYPHS[(Math.random() * GLYPHS.length) | 0]; });
    },
    onComplete() { chars.forEach((c) => { c.textContent = c.dataset.c; }); } });
}
// una parola sale dal basso, sfocata, e si mette a fuoco lettera per lettera
const riseIn = (chars, stagger = 0.03) => gsap.fromTo(chars, { yPercent: 120, autoAlpha: 0, filter: 'blur(10px)' },
  { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 0.7, ease: 'expo.out', stagger });
const riseOut = (chars) => gsap.to(chars, { yPercent: -120, autoAlpha: 0, filter: 'blur(10px)', duration: 0.35, ease: 'power2.in', stagger: 0.02 });

// i nomi sotto le facce: lettere che salgono a tempo (k-esima lettera a t0 + k * step)
function nameIn(el, step = 0.17) {
  if (el.dataset.shown) return gsap.timeline();
  el.dataset.shown = '1';
  const span = $('.js-name', el);
  const { chars } = setText(span, span.textContent);
  const bio = $(`.js-bio[data-who="${el.dataset.world}"]`);
  return gsap.timeline()
    .set(el, { visibility: 'visible', autoAlpha: 1 })
    .fromTo(bio, { autoAlpha: 0, y: 8, scale: 0.6, xPercent: -50 }, { autoAlpha: 1, y: 0, scale: 1, xPercent: -50, duration: 0.9, ease: 'back.out(2)' }, chars.length * step + 0.2)
    .fromTo([...el.querySelectorAll('b, small')], { autoAlpha: 0, y: 8 }, { autoAlpha: 0.6, y: 0, duration: 0.8, ease: 'power3.out' }, 0)
    .fromTo(chars, { yPercent: 110, autoAlpha: 0, filter: 'blur(8px)' }, { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out', stagger: step }, 0)
    .add(decode(chars, chars.length * step + 0.3), 0);
}
function showNames(step = 0.06) {
  const tl = gsap.timeline();
  $$('.hero__name').forEach((el, i) => tl.add(nameIn(el, step), i * 0.15));
  return tl;
}

// la hero resta pulita: le due mezze facce, i nomi e "Scroll"
function revealHero(delay = 0) {
  return gsap.timeline({ delay })
    .add(showNames(), 0.2)
    .add(() => wordmarkIn(), 0.1)
    .set('.hero__cue', { visibility: 'visible', autoAlpha: 1 }, 0)
    .to('.nav', { autoAlpha: 1, duration: 1, ease: 'power2.out' }, 0)
    .fromTo('.hero__cue p', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 0.9);
}

function unlock() {
  document.body.classList.remove('is-locked');
  if (useGL) {
    // le sfere tornano in vita: restano esplose (invisibili) finché la scena 2 non le fa rinascere
    for (const o of Object.values(orbs)) { o.pts.visible = true; o.u.uForm.value = 1; o.u.uPress.value = 0; o.u.uHover.value = 0.35; o.u.uBurst.value = 1; }
    S.follow = true;
  }
  $('.intro')?.remove();
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
  setupScroll();
  // finita l'intro (che resta senza musica) parte piano la base scelta l'ultima volta
  bgm.autostart();
}

/* ---- hover sui due bottoni: le facce si tingono del loro colore ---- */
function tintFaces(theme, x, y) {
  if (!useGL) return;
  const c = rgb(THEMES[theme].c1), o = screenToWorld(x, y);
  people.forEach((p) => { p.u.uTint.value.set(...c); p.u.uTintO.value.set(o.x, o.y); });
  gsap.fromTo(people.map((p) => p.u.uTintR), { value: 0 }, { value: layout.visW * 1.2, duration: 1.5, ease: 'power2.out', overwrite: true });
  gsap.to(people.map((p) => p.u.uTintAmt), { value: 1, duration: 0.4, ease: 'power2.out', overwrite: true });
}
function untintFaces(dur = 0.9) {
  if (useGL) gsap.to(people.map((p) => p.u.uTintAmt), { value: 0, duration: dur, ease: 'power2.inOut', overwrite: true });
}

// al click: la sfera premuta esplode, l'altra si disperde, l'onda di colore parte dal bottone, comincia la lettura
function choose(theme, btn) {
  if (busy) return;
  busy = true;
  if (introTl) introTl.progress(1).kill();
  document.body.classList.remove('on-orb');
  sfx.unlock();
  sfx.humStop('blue'); sfx.humStop('red');
  const th = THEMES[theme];
  const r = btn.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  current = theme;
  updateCopy(theme);
  btn.classList.add('is-pressed');
  $$('.js-pick').forEach((b) => { b.disabled = true; });

  const otherBtn = $$('.js-pick').find((b) => b !== btn);
  const tl = gsap.timeline();
  if (useGL) {
    const mine = orbs[theme], other = orbs[th.other];
    tl.to(mine.u.uPress, { value: 1, duration: 0.25, ease: 'power3.in' }, 0)
      .to(mine.u.uHover, { value: 1, duration: 0.25 }, 0)
      .to(mine.u.uBurst, { value: 1, duration: 1.1, ease: 'power2.out' }, 0.28)
      .to(other.u.uBurst, { value: 1, duration: 1.4, ease: 'power2.in' }, 0.05)
      .add(() => { mine.pts.visible = false; other.pts.visible = false; }, 1.6);
  } else {
    tl.to(otherBtn, { scale: 0.6, autoAlpha: 0, filter: 'blur(8px)', duration: 0.6, ease: 'power3.in' }, 0.05)
      .to(btn, { scale: 0.2, autoAlpha: 0, duration: 0.55, ease: 'back.in(2)' }, 0.25);
  }
  if (!useGL) {
    tl.add(() => { unlock(); revealHero(); busy = false; }, 0.9);
    return;
  }
  // la tinta dell'hover si spegne: le facce tornano bianche, cambia solo lo sfondo
  untintFaces(1.6);
  S.attract.copy(screenToWorld(cx, cy));
  tl.to(S, { pull: 1.2, duration: 0.5, ease: 'power2.in' }, 0)
    .add(() => { S.dustTint = rgb(th.glow); }, 0.3)
    .to(S, { pull: 0, duration: 2.2, ease: 'power2.out' }, 0.7)
    .add(wave(th, cx, cy, null), 0.3);
  if (reducedMotion) {
    // movimento ridotto: niente presentazione, le facce sono già al centro
    tl.set(S, { center: 1, full: 1 }, 0.3)
      .add(() => { html.classList.add('pres-skipped'); heroShown = true; revealHero(); busy = false; unlock(); }, 0.45);
    return;
  }
  // con questa qualità, le due facce scivolano un poco verso il centro
  tl.to(S, { full: 1, duration: 2.4, ease: 'power2.inOut' }, 0.1)
    .to(S, { center: 0.3, duration: 2.6, ease: 'power3.inOut' }, 0.15);
  tl.add(() => presentation(theme), 0.45);
}

/* ------------------------------------------------------------------ */
/* Presentazione: le frasi vengono lette da una macchina               */
/* ------------------------------------------------------------------ */
// Lettera per lettera, con un cursore sottile: ogni lettera passa per due simboli e si fissa, con un tic digitale;
// ogni parola completa ha la sua nota. Le parole si cancellano e si riscrivono, niente esplosioni.
// I tempi si calcolano qui e arrivano a sound.js come elenco di eventi, così testo e suono restano allineati.
const READ = { key: 0.055, big: 0.075, gap: 0.12, del: 0.035, wipe: 0.018, hold: 1.3, name: 0.11 };
// lingue (i18n.js): traduce una frase inglese se la pagina è in italiano
const T = (s) => (window.I18N ? window.I18N.t(s) : s);
// i testi della presentazione (dal brief, in inglese): riga piccola in Regular, riga grande in Light
const COPY = {
  a: [T('It’s not enough'), T('to be online.')],
  b: T('beautiful.'),
  c: [T('You have to be'), T('unforgettable.')],
};
let presTl = null, music = null, presDone = false, heroShown = false;
const say = (txt) => { const el = $('.js-pres-live'); if (el) el.textContent = txt; };
function showHero() { if (heroShown) return; heroShown = true; revealHero(); }

// una fascia di luce scende su una faccia (o su tutte e due)
function scan(which, color, amp = 0.7, dur = 1.3) {
  if (!useGL) return;
  which.forEach((i, k) => {
    const p = people[i];
    p.u.uHovC.value.set(...color);
    gsap.fromTo(p.u.uHovY, { value: -0.15 }, { value: 1.15, duration: dur, ease: 'power1.inOut', delay: k * 0.1, overwrite: true });
    gsap.timeline({ delay: k * 0.1, overwrite: true }).to(p.u.uHov, { value: amp, duration: 0.15, ease: 'power2.out' }).to(p.u.uHov, { value: 0, duration: dur * 0.8, ease: 'power2.in' }, dur * 0.35);
  });
}

const glyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

// la parola impazzisce: simboli a caso, canali di colore sfasati, scatti di lato
function glitchWord(line, chars, dur) {
  line.classList.add('is-glitch');
  const o = { p: 0 }; let last = -1;
  gsap.to(o, { p: 1, duration: dur, ease: 'none',
    onUpdate() {
      const f = Math.floor(o.p * dur * 28); if (f === last) return; last = f;
      chars.forEach((c) => { c.textContent = Math.random() < 0.3 + o.p * 0.55 ? glyph() : c.dataset.c; });
      gsap.set(line, { x: (Math.random() - 0.5) * 16 * o.p, skewX: (Math.random() - 0.5) * 12 * o.p });
    },
    onComplete() { chars.forEach((c) => { c.textContent = c.dataset.c; }); gsap.set(line, { x: 0, skewX: 0 }); } });
}

// la parola si frantuma: i pixel delle lettere diventano particelle (nello stesso punto dello schermo) che esplodono
// appena e poi volano, ognuna su un punto del volto più vicino (sinistra → Massimo, destra → Guglielmo)
let shard = null;
const shardVert = /* glsl */`
uniform float uT, uSize;
attribute vec3 aA; attribute vec3 aB; attribute vec4 aR; attribute float aSide;
varying float vA; varying float vHot;
void main(){
  float b = smoothstep(0., .12, uT);
  vec3 dir = normalize(vec3(aR.z - .5, aR.w - .5, .35 + aR.y));
  float tv = clamp((uT - .12 - aSide * .09 - aR.x * .3) / .48, 0., 1.);
  float e = tv * tv * (3. - 2. * tv);
  vec3 p = mix(aA + dir * b * (.06 + aR.y * .4), aB, e);
  float arc = sin(3.14159 * tv);
  p.z += arc * (.8 + aR.z * 2.2);
  p.xy += vec2(sin(tv * 7. + aR.x * 30.), cos(tv * 6. + aR.y * 30.)) * arc * .22;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (1. + (1. - b) * .8 + arc * 1.6) / -mv.z;
  vA = smoothstep(0., .015, uT) * (1. - smoothstep(.82, 1., tv));
  vHot = arc;
}`;
const shardFrag = /* glsl */`
uniform vec3 uGlow; varying float vA; varying float vHot;
void main(){
  float d = length(gl_PointCoord - .5); if (d > .5) discard;
  gl_FragColor = vec4(mix(vec3(1., .985, .96), uGlow, vHot * .55), smoothstep(.5, .15, d) * vA);
}`;
function shatterWord(chars, dur) {
  gsap.set(chars, { autoAlpha: 0 });
  const line = chars[0] && chars[0].closest('.pres__l');
  if (line) { line.classList.remove('is-glitch'); gsap.set(line, { x: 0, skewX: 0 }); }
  if (!useGL || !people.length) return;
  const W = window.innerWidth, H = window.innerHeight;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.textBaseline = 'middle';
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  chars.forEach((c) => {
    const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
    x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    x.fillText(c.dataset.c, r.left, r.top + r.height / 2);
    x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
  });
  x0 = Math.max(0, Math.floor(x0 - 10)); y0 = Math.max(0, Math.floor(y0 - 10));
  const bw = Math.min(W - x0, Math.ceil(x1 - x0 + 20)), bh = Math.min(H - y0, Math.ceil(y1 - y0 + 20));
  if (bw < 2 || bh < 2) return;
  const d = x.getImageData(x0, y0, bw, bh).data;
  let src = [];
  for (let yy = 0; yy < bh; yy += 2) for (let xx = 0; xx < bw; xx += 2) if (d[(yy * bw + xx) * 4 + 3] > 120) src.push(x0 + xx, y0 + yy);
  const max = isMobile ? 2600 : 6000, n0 = src.length / 2;
  const n = Math.min(max, n0);
  const v = visibleAt(0.4);
  const aA = new Float32Array(n * 3), aB = new Float32Array(n * 3), aR = new Float32Array(n * 4), aS = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const j = n0 > max ? (Math.random() * n0) | 0 : k;
    const sx = src[j * 2], sy = src[j * 2 + 1];
    const wx = (sx / W - 0.5) * v.w, wy = -(sy / H - 0.5) * v.h;
    const side = wx < 0 ? 0 : 1;
    const to = people[side].pts.geometry.attributes.aTo.array;
    const q = ((Math.random() * (to.length / 3)) | 0) * 3;
    const [ox, oy] = faceOrigin(side, 0, 1), hs = faceH(0, 1);
    aA.set([wx, wy, 0.4], k * 3);
    aB.set([to[q] * hs + ox, to[q + 1] * hs + oy, to[q + 2] * hs + 0.4], k * 3);
    aR.set([Math.random(), Math.random(), Math.random(), Math.random()], k * 4);
    aS[k] = side;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(aA.slice(), 3));
  g.setAttribute('aA', new THREE.BufferAttribute(aA, 3));
  g.setAttribute('aB', new THREE.BufferAttribute(aB, 3));
  g.setAttribute('aR', new THREE.BufferAttribute(aR, 4));
  g.setAttribute('aSide', new THREE.BufferAttribute(aS, 1));
  const u = { uT: { value: 0 }, uSize: { value: 26 * stage.renderer.getPixelRatio() * Math.sqrt(H / 900) }, uGlow: { value: new THREE.Vector3(...rgb(THEMES[current || 'blue'].glow)) } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: shardVert, fragmentShader: shardFrag, uniforms: u, transparent: true, depthWrite: false }));
  pts.frustumCulled = false;
  stage.scene.add(pts);
  const done = () => { stage.scene.remove(pts); g.dispose(); pts.material.dispose(); shard = null; };
  shard = gsap.to(u.uT, { value: 1, duration: dur, ease: 'none', onComplete: done });
  shard.eventCallback('onInterrupt', done);
}

// "Welcome / Design strategy agency": nasce grande al centro, poi scivola al suo posto nella hero, tra i due nomi
let welcomeShown = false;
function welcomeIn(big) {
  const tl = gsap.timeline();
  const box = $('.hero__hi');
  if (welcomeShown || !box) return tl;
  welcomeShown = true;
  const hi = $('.js-welcome', box), what = $('.js-what', box);
  const a = setText(hi, hi.textContent), b = setText(what, what.textContent);
  tl.set(box, { visibility: 'visible', autoAlpha: 1 });
  if (big && !reducedMotion) {
    const r = box.getBoundingClientRect();
    tl.set(box, { y: window.innerHeight / 2 - (r.top + r.height / 2), scale: isMobile ? 1.3 : 2.3 })
      .add(riseIn(a.chars, 0.05), 0).add(decode(a.chars, 0.7), 0)
      .fromTo(b.chars, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.02 }, 0.55)
      .add(decode(b.chars, 0.9), 0.55)
      .to(box, { y: 0, scale: 1, duration: 1.1, ease: 'expo.inOut' }, 1.9);
  } else {
    tl.add(riseIn(a.chars, 0.04), 0).fromTo(b.chars, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, stagger: 0.015 }, 0.25);
  }
  return tl;
}

function presentation(theme) {
  const skip = $('.js-skip');
  if (skip) {
    gsap.fromTo(skip, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.8 });
    skip.hidden = false;
    skip.addEventListener('click', skipPresentation, { once: true });
    skip.focus({ preventScroll: true });
  }
  const l1 = $('.js-l1'), l2 = $('.js-l2');
  const glow = THEMES[theme].glow;
  const tl = presTl = gsap.timeline({ paused: true });
  const ev = []; // eventi per il suono: { t, kind, pan, r, k, big }
  let wordK = 0;
  const caret = document.createElement('i');
  caret.className = 'pres__caret'; caret.setAttribute('aria-hidden', 'true');

  // testo preparato fuori dalla pagina (le lettere esistono già, così la timeline le conosce tutte)
  const prep = (text) => { const holder = document.createElement('span'); const r = setText(holder, text); r.holder = holder; gsap.set(r.chars, { autoAlpha: 0 }); return r; };
  const put = (line, r) => { line.replaceChildren(...r.holder.childNodes); };
  // posizione nello stereo: la riga grande è larga, la piccola stretta
  const panAt = (k, n, big) => ((k + 0.5) / n * 2 - 1) * (big ? 0.55 : 0.25);

  // scrive una riga: restituisce l'istante in cui ha finito
  const type = (r, t, big) => {
    const rate = big ? READ.big : READ.key, n = r.chars.length;
    let k = 0;
    r.words.forEach((w, wi) => {
      if (wi) t += READ.gap;
      w.chars.forEach((c, ci) => {
        const pan = panAt(k, n, big);
        tl.add(() => {
          gsap.set(c, { autoAlpha: 1 }); c.textContent = glyph(); c.after(caret);
          gsap.delayedCall(0.035, () => { if (c.textContent !== c.dataset.c) c.textContent = glyph(); });
          gsap.delayedCall(0.07, () => { c.textContent = c.dataset.c; });
        }, t);
        ev.push({ t, kind: 'key', pan, r: Math.random(), big });
        ev.push({ t: t + 0.035, kind: 'glyph', pan, r: Math.random() });
        if (ci === w.chars.length - 1) ev.push({ t: t + 0.08, kind: 'word', k: wordK++, pan });
        t += rate; k++;
      });
    });
    return t;
  };
  // cancella lettere da destra a sinistra (il cursore torna indietro)
  const erase = (chars, t, rate = READ.del) => {
    [...chars].reverse().forEach((c, k) => {
      tl.add(() => { gsap.set(c, { autoAlpha: 0 }); c.before(caret); }, t);
      ev.push({ t, kind: 'del', pan: 0, r: k / chars.length });
      t += rate;
    });
    return t;
  };

  const A1 = prep(COPY.a[0]), A2 = prep(COPY.a[1]), Bw = prep(COPY.b), C1 = prep(COPY.c[0]), C2 = prep(COPY.c[1]);
  put(l1, A1); put(l2, A2);
  gsap.set(l2, { clearProps: 'letterSpacing' });
  l1.append(caret);
  gsap.set(caret, { autoAlpha: 0 });

  // le facce si abbassano di luce mentre si legge
  tl.to(P, { dim: 0.32, duration: 1.4, ease: 'power2.inOut' }, 0.2)
    .to(caret, { autoAlpha: 1, duration: 0.2 }, 0.35);

  // 1) "It’s not enough / to be online."
  let t = 0.7;
  const L0 = t;
  tl.add(() => say(`${COPY.a[0]} ${COPY.a[1]}`), t);
  t = type(A1, t, false) + 0.25;
  tl.add(() => l2.append(caret), t - 0.05);
  t = type(A2, t, true) + READ.hold;

  // 2) "online." si cancella e diventa "beautiful."
  const oldW = A2.words[A2.words.length - 1];
  t = erase(oldW.chars, t) + 0.25;
  const L1 = t;
  tl.add(() => { oldW.el.replaceWith(Bw.words[0].el); say(`${COPY.a[0]} ${COPY.a[1].replace(/\S+$/, COPY.b)}`); }, t - 0.01);
  t = type(Bw, t, true) + READ.hold;

  // 3) via tutto, veloce; poi "You have to be / unforgettable."
  t = erase([...A2.chars.slice(0, -oldW.chars.length), ...Bw.chars], t, READ.wipe);
  t = erase(A1.chars, t, READ.wipe) + 0.35;
  const L2 = t;
  tl.add(() => { put(l1, C1); put(l2, C2); l1.append(caret); say(`${COPY.c[0]} ${COPY.c[1]}`); }, t - 0.01);
  t = type(C1, t, false) + 0.25;
  tl.add(() => l2.append(caret), t - 0.05);
  t = type(C2, t, true) + READ.hold + 0.3;

  // 4) "unforgettable." impazzisce (simboli, canali di colore sfasati, scatti), poi si frantuma in particelle che volano
  //    nei due volti: la metà sinistra in Massimo, la destra in Guglielmo. I volti si accendono e traslano punto per
  //    punto, avvitandosi e cambiando colore: prima Massimo, poi Guglielmo; posati, tornano bianchi. Al centro nasce
  //    "Welcome to 2Buttons", che poi si posa nella hero.
  const out = t;
  tl.to(caret, { autoAlpha: 0, duration: 0.2 }, out)
    .to(C1.chars, { yPercent: -30, autoAlpha: 0, filter: 'blur(8px)', duration: 0.45, ease: 'power2.in', stagger: { each: 0.02, from: 'center' } }, out)
    .add(() => glitchWord(l2, C2.chars, 0.5), out + 0.05)
    .add(() => shatterWord(C2.chars, 2.3), out + 0.6)
    .to(P, { dim: 1, duration: 1.2, ease: 'power2.inOut' }, out + 1.1)
    .to(MOVE, { a: 1.6, duration: 3.3, ease: 'sine.inOut' }, out + 2.1)
    .to(MOVE, { b: 1.6, duration: 3.3, ease: 'sine.inOut' }, out + 3.35)
    .add(() => { S.center = 1; MOVE.a = 0; MOVE.b = 0; }, out + 6.7)
    .add(() => { wordmarkIn(); say(T('Two Buttons. Design strategy agency.')); }, out + 5.6);
  for (let k = 0; k < 10; k++) ev.push({ t: out + 0.05 + k * 0.05, kind: 'glitch', pan: (Math.random() - 0.5) * 0.6, r: Math.random() });
  ev.push({ t: out + 0.6, kind: 'shatter', pan: 0 });
  ev.push({ t: out + 0.85, kind: 'stream', pan: -0.6, dur: 1.1 });
  ev.push({ t: out + 1.05, kind: 'stream', pan: 0.6, dur: 1.1 });
  ev.push({ t: out + 2.25, kind: 'move', pan: -0.7, to: -0.15, dur: 2.0, k: 0 });
  ev.push({ t: out + 3.5, kind: 'move', pan: 0.7, to: 0.15, dur: 2.0, k: 1 });
  ev.push({ t: out + 5.6, kind: 'welcome', pan: 0 });

  // 5) i nomi, lettera per lettera, ognuno con una fascia di luce sulla sua faccia
  const nA = $('.hero__name--l .js-name').textContent.length, nB = $('.hero__name--r .js-name').textContent.length;
  const tA = out + 8.2, tB = tA + nA * READ.name + 0.5;
  tl.add(() => { nameIn($('.hero__name--l'), READ.name); scan([0], rgb(glow), 0.3, 1.6); say('Massimo'); }, tA)
    .add(() => { nameIn($('.hero__name--r'), READ.name); scan([1], rgb(glow), 0.3, 1.6); say('Guglielmo'); }, tB);
  for (let k = 0; k < nA; k++) ev.push({ t: tA + k * READ.name + 0.05, kind: 'name', k: k, pan: -0.5 });
  for (let k = 0; k < nB; k++) ev.push({ t: tB + k * READ.name + 0.05, kind: 'name', k: k + 2, pan: 0.5 });

  // 6) la hero
  const final = tB + nB * READ.name + 0.6;
  tl.add(showHero, final + 0.2)
    .add(() => finishPresentation(false), final + 1.6);

  const score = { events: ev, layers: [[L0, final], [L1, out + 1.5], [L2, out]], final };
  music = sfx.presentation(theme, score);
  if (music.idle) sfx.onReady(() => {
    if (presDone || !presTl || !music.idle) return;
    music = sfx.presentation(theme, { ...score, from: presTl.time() });
  });
  tl.play();
}

// "Salta": le facce vanno subito al centro, la musica sfuma, le tre frasi restano leggibili più in basso
function skipPresentation() {
  if (presDone) return;
  html.classList.add('pres-skipped');
  if (music) music.stop();
  if (presTl) presTl.kill();
  gsap.to('.pres', { autoAlpha: 0, duration: 0.5 });
  gsap.killTweensOf(MOVE); MOVE.a = 0; MOVE.b = 0;
  if (shard) shard.kill();
  gsap.to(P, { dim: 1, duration: 1.1, ease: 'power2.inOut', overwrite: true });
  gsap.to(S, { center: 1, full: 1, duration: 1.2, ease: 'power2.inOut', overwrite: 'auto' });
  gsap.to(CAM, { push: 0, kick: 0, shake: 0, duration: 0.8, ease: 'power2.out', overwrite: true });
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

// "Reopen in red/blue": le facce restano bianche, cambia il colore dello sfondo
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
    .add(() => tintFaces(next, r.left + r.width / 2, r.top + r.height / 2), 0.1)
    .add(() => untintFaces(1.2), 1.3)
    .to(people.map((p) => p.u.uExplode), { value: 0.05, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.25);
}

/* ------------------------------------------------------------------ */
/* Scroll a blocchi                                                    */
/* ------------------------------------------------------------------ */
// Dopo la hero la pagina è una serie di blocchi, ognuno con il suo testo. Basta un piccolo scroll (rotella, dito,
// frecce) per andare da solo al blocco successivo; nel verso opposto torna al precedente. La pagina non si ferma
// mai su uno spazio vuoto: se lo scroll si ferma tra due blocchi (barra laterale, ancore), va a quello più vicino
// nel verso del movimento appena superato il 3% del tratto.
// Le fermate le dichiarano le sezioni (snapAdd): funzioni che restituiscono posizioni in px, ricalcolate a ogni
// refresh di ScrollTrigger.
const SNAP = { getters: [], zones: [], zlist: [], list: [], on: false, busy: false, target: 0, last: 0, acc: 0, lastWheel: 0, lastMag: 0, tail: 0, calm: 0, ty: null, tx: 0, fired: false, idle: 0 };
const snapAdd = (fn) => SNAP.getters.push(fn);
// zona di scroll libero (la galleria dei lavori): le sue due estremità sono fermate, in mezzo si scorre di continuo
const snapZone = (fn) => { SNAP.zones.push(fn); snapAdd(() => { const z = fn(); return [z.a, z.b]; }); };
// vero se, partendo da y nella direzione dir, si resta dentro una zona libera
const inZone = (y, dir) => SNAP.zlist.some((z) => (dir > 0 ? y >= z.a - 3 && y < z.b - 3 : y > z.a + 3 && y <= z.b + 3));
const zoneAt = (y) => SNAP.zlist.find((z) => y >= z.a - 3 && y <= z.b + 3);
const absTop = (el) => el.getBoundingClientRect().top + window.scrollY;
// blocco statico: fermata sul suo inizio (con un po' d'aria sopra); se è più alto dello schermo, altre fermate
// finché non se ne vede la fine
// con off = 'c' il blocco, se ci sta, si ferma al centro dello schermo: così i testi dei blocchi vicini restano fuori
// o entrano interi, mai tagliati dal bordo
const snapEl = (el, off = 0) => el && snapAdd(() => {
  const vh = window.innerHeight;
  if (off === 'c' && el.offsetHeight < vh * 0.92) return [absTop(el) + el.offsetHeight / 2 - vh / 2];
  if (off === 'c') off = 0.06;
  const t = absTop(el) - off * vh, h = el.offsetHeight + off * vh;
  const r = [t];
  if (h > vh * 1.08) {
    for (let y = t + vh * 0.85; y < t + h - vh; y += vh * 0.85) r.push(y);
    if (t + h - vh - r[r.length - 1] > vh * 0.3) r.push(t + h - vh); // la fine, se non è quasi già in vista
  }
  return r;
});
// scena pinnata con timeline in scrub: fermate sui tempi in cui il testo è fermo e leggibile
const snapTl = (tl, times) => snapAdd(() => {
  const st = tl.scrollTrigger, d = tl.duration();
  return st ? times().map((t) => st.start + (t / d) * (st.end - st.start)) : [];
});
function snapBuild() {
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const all = [0, max];
  SNAP.getters.forEach((g) => { try { all.push(...g()); } catch { /* sezione non pronta */ } });
  const s = all.map((y) => Math.round(Math.min(max, Math.max(0, y)))).sort((a, b) => a - b);
  SNAP.list = s.filter((y, k) => !k || y - s[k - 1] > 12);
  SNAP.zlist = [];
  SNAP.zones.forEach((g) => { try { const z = g(); if (z.b > z.a) SNAP.zlist.push({ a: Math.round(z.a), b: Math.round(z.b), keys: (z.keys || []).map(Math.round) }); } catch { /* sezione non pronta */ } });
}
const snapFree = () => SNAP.on && lenis && !lenis.isStopped && !document.body.classList.contains('is-locked')
  && !document.body.classList.contains('world-open') && !document.body.classList.contains('pv-open') && !(mixer && mixer.isOpen());
const snapActive = () => snapFree() && HOLD.i < 0;
function snapTo(y) {
  // se la pagina sta già andando (scatti in fila) si riparte senza accelerazione, così il moto resta continuo
  const chained = SNAP.busy;
  SNAP.busy = true; SNAP.target = y;
  const dist = Math.abs(y - window.scrollY) / window.innerHeight;
  // tratti lunghi (il salto dalla hero) più lenti, i blocchi vicini rapidi
  const duration = Math.min(2.4, 0.8 + dist * 0.3);
  const easing = chained ? (t) => 1 - Math.pow(1 - t, 3) : (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  lenis.scrollTo(y, { duration, easing, lerp: 0, lock: true, force: true,
    onComplete: () => { clearTimeout(SNAP.dog); SNAP.busy = false; SNAP.last = y; SNAP.tail = performance.now() + 1500; SNAP.calm = performance.now() + 300; } });
  // sicurezza: se l'animazione non si chiude (uno scroll nativo del browser che la contrasta), si arriva comunque
  clearTimeout(SNAP.dog);
  SNAP.dog = setTimeout(() => {
    if (!SNAP.busy || SNAP.target !== y) return;
    lenis.scrollTo(y, { immediate: true, force: true });
    SNAP.busy = false; SNAP.last = y;
  }, duration * 1000 + 600);
}
function snapGo(dir) {
  if (!SNAP.list.length) snapBuild();
  if (SNAP.busy) return; // mai due blocchi in fila: uno alla volta
  const from = window.scrollY;
  const y = dir > 0 ? SNAP.list.find((v) => v > from + 4) : [...SNAP.list].reverse().find((v) => v < from - 4);
  if (y !== undefined) snapTo(y);
}
// salto lungo (menu, ancore, Inizio/Fine): se la meta è a più di un blocco, lo schermo si copre col velo, si arriva
// di colpo e si scopre; così non si attraversano i blocchi di mezzo (nessuna parola o scena vista di passaggio)
function jumpTo(y) {
  if (!SNAP.list.length) snapBuild();
  if (SNAP.busy || !lenis) return;
  const L = SNAP.list, i0 = L.findIndex((v) => Math.abs(v - window.scrollY) <= 4), i1 = L.findIndex((v) => Math.abs(v - y) <= 4);
  if (reducedMotion || (i0 >= 0 && i1 >= 0 && Math.abs(i1 - i0) <= 1) || Math.abs(y - window.scrollY) < 4) { snapTo(y); return; }
  SNAP.busy = true; SNAP.target = y;
  const veil = $('.veil');
  gsap.timeline()
    .to(veil, { autoAlpha: 1, duration: 0.3, ease: 'power2.in' })
    .add(() => { lenis.scrollTo(y, { immediate: true, force: true }); ScrollTrigger.update(); })
    .to(veil, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' }, '+=0.35')
    .add(() => { SNAP.busy = false; SNAP.last = y; SNAP.tail = performance.now() + 900; SNAP.calm = performance.now() + 300; }, '-=0.2');
}
// la prima fermata da quel punto in giù (ancore del menu: si arriva sempre su un testo)
const snapAt = (top) => { if (!SNAP.list.length) snapBuild(); return SNAP.list.find((v) => v >= top - 4) ?? SNAP.list[SNAP.list.length - 1]; };
// rete di sicurezza: a scroll fermo, mai tra due blocchi (e mai con le scritte a metà)
function snapSettle() {
  if (!snapActive() || SNAP.busy || !SNAP.list.length) return;
  const y = window.scrollY, L = SNAP.list;
  if (zoneAt(y)) { SNAP.last = y; return; }
  if (L.some((v) => Math.abs(v - y) <= 3)) { SNAP.last = L.find((v) => Math.abs(v - y) <= 3); return; }
  const b = L.find((v) => v > y), a = [...L].reverse().find((v) => v < y);
  if (a === undefined || b === undefined) { snapTo(a ?? b); return; }
  // fermo su uno spazio vuoto (rilascio della barra, ancora, inerzia): si torna al blocco precedente, quello già
  // letto; se si stava risalendo, al blocco da cui si è partiti (richiesta del committente)
  snapTo(SNAP.last === b && y < b ? b : a);
}
function setupSnap() {
  if (SNAP.on || !lenis) return;
  SNAP.on = true;
  snapBuild();
  ScrollTrigger.addEventListener('refresh', snapBuild);
  // se l'altezza della pagina cambia senza un refresh (font, immagini, testi divisi), le fermate si ricalcolano:
  // altrimenti una fermata vecchia può tagliare un testo sul bordo
  let rb = 0;
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(rb); rb = setTimeout(() => ScrollTrigger.refresh(), 250); }).observe($('main'));
  const inUi = (t) => t && t.closest && t.closest('.mixer, [data-lenis-prevent], .world, input, textarea, select');
  // rotella e trackpad: un gesto, un blocco. Revisione del committente: anche con uno scroll velocissimo si vede un
  // solo blocco alla volta. Mentre la pagina va, ogni altro scroll è ignorato (niente code); arrivati, l'inerzia del
  // trackpad non conta, serve un gesto nuovo (pausa di 300 ms o una spinta molto più forte)
  window.addEventListener('wheel', (e) => {
    if (!snapActive() || inUi(e.target) || e.ctrlKey) return;
    const now = performance.now(), gap = now - SNAP.lastWheel;
    SNAP.lastWheel = now;
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
    const mag = Math.abs(d), fresh = gap > 300 || mag > SNAP.lastMag * 2 + 8;
    SNAP.lastMag = mag;
    const stale = SNAP.busy || now < SNAP.calm || (!fresh && now < SNAP.tail);
    // nella galleria si scorre libero (ci pensa Lenis); l'inerzia di uno scatto appena fatto resta però ferma
    if (!stale && !SNAP.busy && d && inZone(window.scrollY, Math.sign(d))) { SNAP.acc = 0; SNAP.last = window.scrollY; return; }
    e.preventDefault(); e.stopImmediatePropagation();
    if (stale) { SNAP.acc = 0; return; }
    if (gap > 300) SNAP.acc = 0;
    SNAP.acc += d;
    if (Math.abs(SNAP.acc) >= 24) { snapGo(Math.sign(SNAP.acc)); SNAP.acc = 0; SNAP.tail = performance.now() + 1500; SNAP.lastMag = Infinity; }
  }, { passive: false, capture: true });
  // dito: basta trascinare il 3% dello schermo; il blocco parte subito, senza aspettare che il dito si alzi
  window.addEventListener('touchstart', (e) => {
    // sul volto il dito può essere l'inizio di un "tieni premuto": se si sposta, il tieni premuto si annulla e scorre
    SNAP.ty = !snapFree() || inUi(e.target) || e.touches.length > 1 ? null : e.touches[0].clientY;
    if (SNAP.ty !== null) { SNAP.tx = e.touches[0].clientX; SNAP.fired = false; }
  }, { passive: true, capture: true });
  window.addEventListener('touchmove', (e) => {
    if (SNAP.ty === null || !snapActive()) return;
    const dy = SNAP.ty - e.touches[0].clientY, dx = SNAP.tx - e.touches[0].clientX;
    if (Math.abs(dy) < Math.abs(dx) * 0.8) return;
    // nella galleria scorre il browser; appena si esce dalla zona riparte il blocco (contando da lì il 3%)
    if (!SNAP.busy && dy && inZone(window.scrollY, Math.sign(dy))) { SNAP.ty = e.touches[0].clientY; SNAP.last = window.scrollY; return; }
    if (e.cancelable) e.preventDefault();
    if (!SNAP.fired && !SNAP.busy && Math.abs(dy) > window.innerHeight * 0.03) { SNAP.fired = true; snapGo(Math.sign(dy)); }
  }, { passive: false, capture: true });
  // tastiera: frecce, Pagina su/giù, spazio, Inizio/Fine
  window.addEventListener('keydown', (e) => {
    if (!snapActive() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (inUi(t) || (t.closest && t.closest('[role="slider"], [contenteditable]'))) return;
    const k = e.key;
    if (k === ' ' && t.closest && t.closest('a, button')) return;
    let dir = 0;
    if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) dir = 1;
    else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) dir = -1;
    else if (k === 'Home' || k === 'End') { e.preventDefault(); jumpTo(k === 'Home' ? 0 : SNAP.list[SNAP.list.length - 1]); return; }
    if (!dir) return;
    e.preventDefault();
    if (SNAP.busy) return; // un tasto alla volta
    // nella galleria: un lavoro alla volta, poi le estremità della zona
    const z = !SNAP.busy && inZone(window.scrollY, dir) && zoneAt(window.scrollY);
    if (z) {
      const y = window.scrollY, pts = [z.a, ...z.keys, z.b].sort((p, q) => p - q);
      const to = dir > 0 ? pts.find((v) => v > y + 4) : [...pts].reverse().find((v) => v < y - 4);
      if (to !== undefined) { lenis.scrollTo(to, { duration: 1.1 }); return; }
    }
    snapGo(dir);
  });
  lenis.on('scroll', () => { clearTimeout(SNAP.idle); SNAP.idle = setTimeout(snapSettle, 220); });
}

/* ---- barra del menu: le sezioni a portata di un tasto (revisione del committente) ----
   Desktop: una barra verticale a destra, un tasto per sezione (il numero; il nome compare accanto a quello attivo e al
   passaggio) e le frecce per il blocco prima e dopo. Telefono: una pillola in basso a destra con le frecce e il nome
   della sezione; toccando il nome si apre l'elenco. */
function setupDock() {
  if ($('.dock')) return;
  const S2 = [['#top', 'Home'], ['#manifesto', 'Manifesto'], ['#reel', 'Showreel'], ['#categorie', 'What we make'], ['#loft', 'The loft in 3D'], ['#esperienze', 'Work'],
    ['#territori', 'Worlds'], ['#metodo', 'Method'], ['#percorso', 'Journey'], ['#contatti', 'Contact']]
    .map(([id, name]) => ({ id, name: T(name), el: id === '#top' ? null : $(id) })).filter((s) => s.id === '#top' || (s.el && !s.el.hidden));
  const dock = document.createElement('nav');
  dock.className = 'dock';
  dock.setAttribute('aria-label', T('Page sections'));
  const arrow = (dir) => `<button type="button" class="dock__arr" data-dir="${dir}" aria-label="${T(dir > 0 ? 'Next' : 'Previous')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${dir > 0 ? 'M8 2v12M3 9l5 5 5-5' : 'M8 14V2M3 7l5-5 5 5'}"/></svg></button>`;
  dock.innerHTML = `${arrow(-1)}
    <button type="button" class="dock__now" aria-expanded="false"><b class="js-dock-n">01</b><span class="js-dock-t">${S2[0].name}</span></button>
    <ol class="dock__list">${S2.map((s, k) => `<li><a class="dock__a" href="${s.id}" data-k="${k}"><b>${String(k + 1).padStart(2, '0')}</b><span>${s.name}</span></a></li>`).join('')}</ol>
    ${arrow(1)}`;
  // desktop: barra a destra; telefono: dentro l'intestazione, al posto dei link
  const nav = $('.nav'), mqDock = window.matchMedia('(max-width: 760px)');
  const placeDock = () => {
    if (mqDock.matches && nav) { nav.insertBefore(dock, $('.nav__links', nav)); nav.classList.add('has-dock'); }
    else { document.body.append(dock); if (nav) nav.classList.remove('has-dock'); }
  };
  placeDock();
  mqDock.addEventListener('change', placeDock);
  const links = $$('.dock__a', dock), nowB = $('.dock__now', dock);
  links.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const s = S2[Number(a.dataset.k)];
    dock.classList.remove('is-open'); nowB.setAttribute('aria-expanded', 'false');
    if (!lenis || document.body.classList.contains('is-locked')) return;
    if (SNAP.on) jumpTo(s.el ? snapAt(absTop(s.el)) : 0); else lenis.scrollTo(s.el || 0, { duration: 1.4 });
  }));
  $$('.dock__arr', dock).forEach((b) => b.addEventListener('click', () => {
    if (!SNAP.on || !snapActive()) return;
    snapGo(Number(b.dataset.dir));
  }));
  nowB.addEventListener('click', () => {
    const on = !dock.classList.contains('is-open');
    dock.classList.toggle('is-open', on); nowB.setAttribute('aria-expanded', String(on));
  });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.dock')) { dock.classList.remove('is-open'); nowB.setAttribute('aria-expanded', 'false'); } });
  let active = -1;
  const update = () => {
    const y = window.scrollY + window.innerHeight * 0.5;
    let k = 0;
    S2.forEach((s, j) => { if (s.el && absTop(s.el) <= y) k = j; });
    if (k === active) return;
    active = k;
    links.forEach((a, j) => { if (j === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    $('.js-dock-n', dock).textContent = String(k + 1).padStart(2, '0');
    $('.js-dock-t', dock).textContent = S2[k].name;
  };
  if (lenis) lenis.on('scroll', update); else window.addEventListener('scroll', update, { passive: true });
  update();
  gsap.fromTo(dock, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'power3.out', delay: 0.4 });
}

let scrollReady = false;
let work = null; // galleria dei lavori (work.js)
function setupScroll() {
  if (scrollReady) return;
  scrollReady = true;
  if (reducedMotion || !useGL) {
    // movimento ridotto o niente WebGL: nessuna scena pinnata, le frasi del manifesto sono testo in pagina
    gsap.fromTo(['.hero__cue', '.hero__name', '.hero__bio'], { autoAlpha: 1 }, { autoAlpha: 0.15, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  } else {
    // hero pinnata (revisione minimal), a tappe:
    //  0 → 2  Massimo grande a sinistra, la sua scheda a destra (Guglielmo esce a destra). La tappa 1, la maschera
    //         piccola con le schede attorno, è stata tolta (revisione del committente, 8 dicembre 2026)
    //  2 → 3  Guglielmo grande a destra, la scheda a sinistra (Massimo esce a sinistra)
    //  3 → …  le facce si disintegrano, la polvere vola contro lo schermo, lampo, nascono i due bottoni del sito
    // Nelle tappe 0, 2 e 3 il tasto della memoria resta attivo (volto e bottone nella scheda).
    html.classList.add('is-chor');
    let warpSnd = false, flashSnd = false, lastStage = 0;
    const pM = $('.hp--m'), pG = $('.hp--g');
    gsap.set([pM, pG], { autoAlpha: 0 });
    const lines = (el) => [...el.querySelectorAll('.hp__k, .hp__t, .hp__p, .hp__tags, .hp__hold')];
    // WOW: davanti alla hero c'è l'apertura (0 → O), poi la hero storica spostata di O
    const O = op ? 3.6 : 0;
    const OPS = { vid: 0, kal: 0, dive: 0, fly: 0 };
    const tl = gsap.timeline({
      onUpdate: () => {
        if (!op) return;
        const tm = tl.time();
        if (tm > 0.015 && opIntroTl) { opIntroTl.progress(1).kill(); opIntroTl = null; }
        op.set(OPS);
        opOn = tm < 3.46;
      },
      scrollTrigger: { trigger: '.hero', start: 'top top', end: () => `+=${(isMobile ? 520 : 590) + (op ? (isMobile ? 330 : 360) : 0)}%`, scrub: 0.8, pin: true,
      onUpdate: (self) => {
        const p = self.progress, tt = p * tl.duration() - O;
        if (tt > 3.85 && !warpSnd && self.direction > 0) { warpSnd = true; sfx.warp(); }
        if (tt > 5.2 && !flashSnd && self.direction > 0) { flashSnd = true; sfx.flash(current || 'blue'); }
        if (tt < 3.6) { warpSnd = false; flashSnd = false; }
        // a ogni tappa raggiunta, una nota (nel verso dello scroll)
        const st = Math.round(CH.k);
        if (Math.abs(CH.k - st) < 0.06 && st !== lastStage) { sfx.change(st, st > lastStage ? 1 : -1, current || 'blue'); lastStage = st; }
        if (p > 0.01) bioClose();
      } } });
    const E = 'power2.inOut';
    if (op) {
      const w1 = $$('.op__t--1 .owi'), w2 = $$('.op__t--2 .owi');
      const rb = $('.op__ring--b'), rr = $('.op__ring--r'), studio = $('.op__studio');
      const names = ['.hero__cue', '.hero__name', '.hero__bio'];
      gsap.set([...w2, rb, rr, studio], { autoAlpha: 0 });
      // 0 → 1.2: il video corre e si apre a caleidoscopio; "Non basta essere belli." esce, "Bisogna essere
      // indimenticabili." entra fra l'anello blu e quello rosso
      tl.to(OPS, { vid: 0.42, ease: 'none', duration: 1.2 }, 0)
        .to(OPS, { kal: 0.6, ease: 'power1.inOut', duration: 1 }, 0.1)
        .fromTo(w1, { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)' }, { yPercent: -115, autoAlpha: 0, filter: 'blur(8px)', ease: 'power2.in', duration: 0.35, stagger: 0.03, immediateRender: false }, 0.02)
        .fromTo('.op__cue', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.2, immediateRender: false }, 0.02)
        .fromTo(rb, { xPercent: -320, rotate: -120, scale: 0.6, autoAlpha: 0 }, { xPercent: 0, rotate: 0, scale: 1, autoAlpha: 1, ease: 'power3.out', duration: 0.65, immediateRender: false }, 0.4)
        .fromTo(rr, { xPercent: 320, rotate: 120, scale: 0.6, autoAlpha: 0 }, { xPercent: 0, rotate: 0, scale: 1, autoAlpha: 1, ease: 'power3.out', duration: 0.65, immediateRender: false }, 0.4)
        .fromTo(w2, { yPercent: 115, autoAlpha: 0, filter: 'blur(8px)' }, { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', ease: 'power3.out', duration: 0.5, stagger: 0.05, immediateRender: false }, 0.5)
      // 1.2 → 2.4: le scritte escono, il video si allontana in fondo a una rete che nasce attorno
        .to(w2, { yPercent: -90, autoAlpha: 0, filter: 'blur(8px)', ease: 'power2.in', duration: 0.3, stagger: 0.02 }, 1.3)
        .to([rb, rr], { scale: 0.15, autoAlpha: 0, ease: 'power2.in', duration: 0.35 }, 1.3)
        .to(OPS, { kal: 0, ease: 'power1.inOut', duration: 0.6 }, 1.3)
        .to(OPS, { vid: 0.72, ease: 'none', duration: 1.2 }, 1.2)
        .to(OPS, { dive: 1, ease: 'power2.inOut', duration: 1 }, 1.3)
        .fromTo(studio, { autoAlpha: 0, letterSpacing: '0.7em' }, { autoAlpha: 1, letterSpacing: '0.16em', ease: 'power3.out', duration: 0.5, immediateRender: false }, 1.85)
      // 2.4 → 3.6: il volo nella rete fino al video; dietro, la polvere si ricompone nei due busti
        .to(studio, { autoAlpha: 0, ease: 'power1.in', duration: 0.2 }, 2.45)
        .to(OPS, { fly: 1, ease: 'power2.in', duration: 0.9 }, 2.45)
        .to(OPS, { vid: 1, ease: 'none', duration: 0.9 }, 2.45)
        .fromTo(S, { scatter: 1 }, { scatter: 0, ease: 'power2.out', duration: 0.8, immediateRender: false }, 2.95)
        .fromTo('.op', { autoAlpha: 1 }, { autoAlpha: 0, ease: 'power1.in', duration: 0.35, immediateRender: false }, 3.1)
        .fromTo(names, { autoAlpha: 0 }, { autoAlpha: 1, ease: 'power2.out', duration: 0.3 }, 3.3);
    }
    const th = gsap.timeline();
    // 0 → 2: dalla hero direttamente a Massimo
    th.fromTo(['.hero__cue', '.hero__name', '.hero__bio'], { autoAlpha: 1 }, { autoAlpha: 0, ease: 'none', duration: 0.25, immediateRender: false }, 0)
      .to(WM, { alpha: 0, ease: 'power1.in', duration: 0.6 }, 0)
      .to(CH, { k: 2, ease: E, duration: 1.2 }, 0.1)
      .fromTo(pM, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, immediateRender: false }, 0.9)
      .fromTo(lines(pM), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.45, stagger: 0.05, immediateRender: false }, 0.9)
    // 2 → 3: Guglielmo
      .to(lines(pM), { autoAlpha: 0, y: -24, ease: 'power2.in', duration: 0.3, stagger: 0.03 }, 2.0)
      .set(pM, { autoAlpha: 0 }, 2.45)
      .to(CH, { k: 3, ease: E, duration: 1 }, 2.0)
      .fromTo(pG, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, immediateRender: false }, 2.5)
      .fromTo(lines(pG), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.45, stagger: 0.05, immediateRender: false }, 2.5)
    // 3 → il sito
      .to(lines(pG), { autoAlpha: 0, y: -24, ease: 'power2.in', duration: 0.3, stagger: 0.03 }, 3.6)
      .set(pG, { autoAlpha: 0 }, 4.0)
      .to(S, { scatter: 1, ease: 'power1.in', duration: 1 }, 3.7)
      .to(S, { warp: 1, ease: 'power1.in', duration: 1 }, 4.45)
      .fromTo('.hero__flash', { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 0.95, scale: 1.4, ease: 'power2.in', duration: 0.3 }, 5.2)
      .to('.hero__flash', { autoAlpha: 0, scale: 2.4, ease: 'power2.out', duration: 0.4 }, 5.5)
      .to(S, { orbShow: 1, ease: 'power2.out', duration: 0.35 }, 5.5);
    tl.add(th, O);
    // fermate: (apertura: le due frasi, la rete, i due busti insieme) Massimo, Guglielmo (poi il salto al manifesto)
    snapTl(tl, () => (op ? [1.2, 2.3, O] : []).concat([O + 1.7, O + 3.3]));
  }
  setupSections();
  ScrollTrigger.refresh();
  setupSnap();
  setupDock();
}
/* ------------------------------------------------------------------ */
/* Sezioni 02–08 del brief                                             */
/* ------------------------------------------------------------------ */
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// testo che si rimescola prima di comporsi (046 letter_shuffle_reveal): ogni foglia mostra caratteri a caso che si
// fermano uno dopo l'altro, da sinistra, sul testo vero
const SCR = '#%&*+=?!/<>0123456789ABCDEFGHKMNPRSTUVXYZ';
function scramble(leaves, dur = 0.7, delay = 0) {
  leaves = leaves.filter(Boolean);
  leaves.forEach((el) => { if (el.dataset.t === undefined) el.dataset.t = el.textContent; if (el._scr) el._scr.kill(); });
  if (reducedMotion) { leaves.forEach((el) => { el.textContent = el.dataset.t; }); return null; }
  const total = leaves.reduce((n, el) => n + el.dataset.t.length, 0) || 1;
  const o = { p: 0 };
  const tw = gsap.to(o, { p: 1, duration: dur, delay, ease: 'power1.inOut', onUpdate: () => {
    let at = 0;
    leaves.forEach((el) => {
      const t = el.dataset.t;
      let out = '';
      for (let i = 0; i < t.length; i++, at++) {
        const done = o.p * 1.15 > (at + 1) / total;
        out += done || t[i] === ' ' ? t[i] : SCR[(Math.random() * SCR.length) | 0];
      }
      el.textContent = out;
    });
  }, onComplete: () => leaves.forEach((el) => { el.textContent = el.dataset.t; }) });
  leaves.forEach((el) => { el._scr = tw; });
  return tw;
}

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
// fondo delle aree (manifesto, Strategy/Execution). Revisione del committente: "uno sfondo animato ma leggero: un blu
// con particelle in movimento, con cui si possa anche interagire, senza esagerare". Un gradiente pieno ma morbido del
// colore dell'area e poche particelle luminose che vagano su una corrente lenta; il puntatore le scosta, le collega con
// fili sottili e porta con sé un alone di luce. Al cambio d'area il colore nuovo sale come una tenda (scende,
// risalendo) e le particelle prendono una spinta nel verso dello scroll.
function fieldDots(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  // centro e bordo del gradiente di ogni tinta
  const TONE = { blue: ['#2c58ea', '#0a1862'], red: ['#d92b3c', '#4a0710'], deep: ['#16285f', '#04081f'] };
  const bandsOf = opts.bands || ((a, W) => {
    const th = current || 'blue', ot = THEMES[th].other;
    return [[0, W, [th, ot, 'deep', th][a]]];
  });
  let W = 0, H = 0, dpr = 1, P = [], run = false, raf = 0, last = 0;
  const tr = { from: null, to: null, t0: 0, dir: 1, a: -1 };
  // le due sfere-bottone del sito, fatte di punti che girano, disegnate qui sopra il fondo (il fondo pieno coprirebbe
  // quelle della scena 3D, che sta dietro): seguono i loro segnaposto (.oa blu, .ob rosso) dentro la scena
  const ORBC = { blue: ['#e4eaff', '#7d9bff', 'rgba(79,125,255,'], red: ['#ffe3e5', '#ff7480', 'rgba(255,82,92,'] };
  const orbPts = Array.from({ length: 150 }, () => ({ r: Math.sqrt(Math.random()), a: Math.random() * 6.283, s: (Math.random() - 0.5) * 1.6,
    z: 0.6 + Math.random() * 1.4, w: Math.random() < 0.55 }));
  const orbState = new Map();
  const drawOrbs = (t, dt) => {
    if (!opts.orbs) return;
    const cr = canvas.getBoundingClientRect();
    opts.orbs().forEach(([el, key]) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const tx = r.left + r.width / 2 - cr.left, ty = r.top + r.height / 2 - cr.top, tr0 = r.width / 2;
      let o = orbState.get(el);
      if (!o) { o = { x: tx, y: ty, r: tr0 }; orbState.set(el, o); }
      const kf = 1 - Math.exp(-dt * 9);
      o.x += (tx - o.x) * kf; o.y += (ty - o.y) * kf; o.r += (tr0 - o.r) * kf;
      const [c0, c1, glow] = ORBC[key];
      const g = ctx.createRadialGradient(o.x, o.y, o.r * 0.2, o.x, o.y, o.r * 2.4);
      g.addColorStop(0, `${glow}.55)`); g.addColorStop(1, `${glow}0)`);
      ctx.fillStyle = g; ctx.fillRect(o.x - o.r * 2.4, o.y - o.r * 2.4, o.r * 4.8, o.r * 4.8);
      const ds = Math.max(1, o.r / 22);
      orbPts.forEach((q) => {
        const a = q.a + t * q.s, rr = q.r * o.r * (1 + 0.04 * Math.sin(t * 2 + q.a * 3));
        ctx.fillStyle = q.w ? c0 : c1;
        ctx.globalAlpha = 0.55 + 0.45 * q.r;
        const sz = ds * q.z;
        ctx.fillRect(o.x + Math.cos(a) * rr - sz / 2, o.y + Math.sin(a) * rr * 0.98 - sz / 2, sz, sz);
      });
      ctx.globalAlpha = 1;
    });
  };
  const mouse = { x: -1e4, y: -1e4, sx: 0.5, sy: 0.5, on: false };
  const build = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const n = Math.round(Math.min(230, Math.max(70, (W * H) / 6500)));
    P = Array.from({ length: n }, () => {
      const big = Math.random() < 0.12;
      return { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, r: big ? 2 + Math.random() * 1.6 : 0.7 + Math.random() * 1.3,
        a: 0.3 + Math.random() * 0.6, ph: Math.random() * 6.283, sp: 0.6 + Math.random() * 0.8 };
    });
    if (tr.a >= 0) { tr.to = bandsOf(tr.a, W); tr.from = tr.to; }
  };
  const fillBands = (bands) => bands.forEach(([x, w, key]) => {
    const [c0, c1] = TONE[key];
    // il centro del gradiente segue appena il puntatore: la luce si sposta con la mano
    const gx = x + w * (0.5 + (mouse.sx - 0.5) * 0.18), gy = H * (0.42 + (mouse.sy - 0.5) * 0.12);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.hypot(w, H) * 0.7);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.fillRect(x, 0, w, H);
  });
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const frame = (now) => {
    raf = run ? requestAnimationFrame(frame) : 0;
    if (!P.length) build();
    if (!P.length || !tr.to) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const t = now * 0.001;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // fondo: l'area vecchia, poi la nuova che sale come una tenda
    fillBands(tr.from || tr.to);
    const k = ease(Math.min(1, Math.max(0, (now - tr.t0) / 950)));
    if (k > 0 && tr.from !== tr.to) {
      ctx.save(); ctx.beginPath();
      if (tr.dir > 0) ctx.rect(0, H * (1 - k), W, H * k); else ctx.rect(0, 0, W, H * k);
      ctx.clip(); fillBands(tr.to); ctx.restore();
      if (k >= 1) tr.from = tr.to;
    }
    // alone del puntatore
    if (mouse.on) {
      const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 280);
      g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(mouse.x - 280, mouse.y - 280, 560, 560);
    }
    // particelle su una corrente lenta (sale piano), scostate dal puntatore
    const R = 170;
    ctx.lineWidth = 0.6;
    for (const p of P) {
      const ang = Math.sin(p.x * 0.0023 + t * 0.12) * 1.4 + Math.cos(p.y * 0.0029 - t * 0.09) * 1.4 - 1.5708;
      const sp = (9 + p.r * 5) * p.sp;
      p.vx += (Math.cos(ang) * sp - p.vx) * dt * 0.9;
      p.vy += (Math.sin(ang) * sp - p.vy) * dt * 0.9;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < R * R) {
        const d = Math.sqrt(d2) || 1, f = (1 - d / R) ** 2;
        p.vx += (dx / d * 420 - dy / d * 120) * f * dt;
        p.vy += (dy / d * 420 + dx / d * 120) * f * dt;
        // fili sottili verso il puntatore
        ctx.strokeStyle = `rgba(255,255,255,${(f * 0.5).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -20) p.x += W + 40; else if (p.x > W + 20) p.x -= W + 40;
      if (p.y < -20) p.y += H + 40; else if (p.y > H + 20) p.y -= H + 40;
      const tw = 0.7 + 0.3 * Math.sin(t * 1.6 + p.ph);
      ctx.fillStyle = '#fff';
      if (p.r > 1.9) { ctx.globalAlpha = p.a * tw * 0.12; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill(); }
      ctx.globalAlpha = p.a * tw;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawOrbs(t, dt);
  };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
    mouse.sx = e.clientX / window.innerWidth; mouse.sy = e.clientY / window.innerHeight;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; mouse.on = false; });
  window.addEventListener('resize', () => { P = []; });
  return {
    paint(a, dir = 1) {
      if (!P.length) build();
      const now = performance.now(), first = tr.a < 0;
      tr.a = a; tr.dir = dir;
      const nb = bandsOf(a, W);
      tr.from = first ? nb : tr.to; tr.to = nb; tr.t0 = first ? now - 2000 : now;
      if (!first) P.forEach((p) => { p.vy -= dir * (60 + Math.random() * 90); });
    },
    run(on) {
      run = on;
      if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    },
  };
}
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
      const verbs = $$('.mf__v', mf);
      const F = (k) => $(`.mf__f--${k}`, mf);
      const wide = window.innerWidth > 760;
      gsap.set($$('.mf__f', mf), { autoAlpha: 0 });
      gsap.set(verbs, { yPercent: 105, autoAlpha: 0 });
      ScrollTrigger.create({ trigger: mf, start: 'top top', end: 'bottom bottom', pin: '.mf__stage', pinSpacing: false });
      ScrollTrigger.create({ trigger: mf, start: 'top bottom', end: 'bottom top', onToggle: (self) => dots.run(self.isActive) });
      // A SCATTI, non in scrub. Revisione del committente: quattro aree, ognuna col suo colore a tutto schermo
      // (tema, l'altro colore, nero, i due colori dei bottoni affiancati); il colore nuovo sale come una tenda
      // nel verso dello scroll. Uno scroll = un blocco (il blocco degli scatti è in setupSnap).
      const fields = $('.mf__fields', mf);
      // ultima area: "Scopri cosa possiamo fare" (porta alle categorie, subito dopo)
      const goLink = $('.mf__go', mf), goT = $('.mf__go-t', mf), goArrow = $('.mf__go-a', mf);
      goLink.setAttribute('aria-label', goT.textContent.trim());
      const goChars = setText(goT, goT.textContent.trim()).chars;
      goT.setAttribute('aria-hidden', 'true');
      // al passaggio del mouse le lettere fanno un'onda e la freccia rimbalza
      goLink.addEventListener('pointerenter', () => {
        gsap.fromTo(goChars, { y: 0 }, { y: -14, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 1, stagger: 0.018, overwrite: 'auto' });
        gsap.fromTo(goArrow, { y: 0 }, { y: 12, duration: 0.25, ease: 'power2.out', yoyo: true, repeat: 3 });
      });
      // WOW: sotto le tre aree il video del vortice (il seguito dell'apertura), in bianco e nero e fuso col colore
      // dell'area; il suo tempo segue lo scroll del manifesto, così cambia da un'area all'altra (richiesta del
      // committente: "lì sotto immagina un video dove, scorrendo, cambiano")
      const mv = $('.mf__vid', mf);
      if (mv) {
        let mvT = 0, mvGoal = 0, mvOn = false;
        ScrollTrigger.create({ trigger: mf, start: 'top 250%', once: true, onEnter: () => { mv.src = (isMobile ? mv.dataset.srcM : mv.dataset.src) || mv.dataset.src; mv.load(); } });
        ScrollTrigger.create({ trigger: mf, start: 'top bottom', end: 'bottom top', onToggle: (self) => { mvOn = self.isActive; },
          onUpdate: (self) => { mvGoal = self.progress; } });
        gsap.ticker.add((tt, dtm) => {
          if (!mvOn || !(mv.readyState >= 2) || !mv.duration) return;
          // l'ultimo mezzo secondo è quasi bianco (si entra nella luce): resta fuori
          const goal = mvGoal * Math.max(0, mv.duration - 0.6);
          mvT += (goal - mvT) * Math.min(1, (dtm / 1000) * 6);
          if (!mv.seeking && Math.abs(mv.currentTime - mvT) > 1 / 30) mv.currentTime = mvT;
        });
      }
      const dotsCv = document.createElement('canvas');
      dotsCv.className = 'mf__dots';
      fields.append(dotsCv);
      const dots = fieldDots(dotsCv, { orbs: () => [[$('.mf__prog .oa', mf), 'blue'], [$('.mf__prog .ob', mf), 'red']] });
      // la barra con i due bottoni (spostata qui dai Mondi): il blu resta all'inizio, il rosso segue la punta
      const bar = $('.mf__prog', mf), barOb = $('.ob', bar);
      const steps = [];
      steps.push({ f: 'promise', area: 0,
        in: () => {
          gsap.fromTo(shuffle([...letters]), { yPercent: -130, rotation: () => (Math.random() - 0.5) * 40, rotationX: -80, autoAlpha: 0 },
            { yPercent: 0, rotation: 0, rotationX: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: 0.014, overwrite: true });
          scramble(letters.filter((l) => l.closest('em')), 0.8, 0.35);
        } });
      // revisione del committente (9 dicembre 2026, notte): "devono diventare 3 e non 7". Il posizionamento e i quattro
      // verbi stanno nella stessa area; i verbi si alternano da soli (uno alla volta, mai due insieme) finché l'area è
      // a schermo, senza fermate di scroll
      let verbK = -1, verbCall = null;
      const verbShow = (k) => {
        const out = verbs.filter((x, j) => j !== k && gsap.getProperty(x, 'autoAlpha') > 0);
        out.forEach((x) => gsap.to(x, { yPercent: -105, duration: 0.3, ease: 'power3.in', overwrite: true, onComplete: () => gsap.set(x, { autoAlpha: 0 }) }));
        gsap.fromTo(verbs[k], { yPercent: 105, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out', delay: out.length ? 0.32 : 0, overwrite: true,
          onStart: () => gsap.set(verbs[k], { autoAlpha: 1 }) });
        verbK = k;
        verbCall = gsap.delayedCall(1.7, () => verbShow((verbK + 1) % verbs.length));
      };
      const verbStop = () => { if (verbCall) verbCall.kill(); verbCall = null; };
      steps.push({ f: 'lead', area: 1,
        in: () => {
          gsap.fromTo(leadW, { opacity: 0, yPercent: 90, rotationX: -75, filter: 'blur(8px)' },
            { opacity: 1, yPercent: 0, rotationX: 0, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out', stagger: 0.03, overwrite: true,
              onComplete: () => gsap.set(leadW, { clearProps: 'filter' }) });
          verbStop(); gsap.set(verbs, { yPercent: 105, autoAlpha: 0 });
          verbCall = gsap.delayedCall(0.6, () => verbShow(0));
        } });
      steps.push({ f: 'cta', area: 3,
        in: (dir = 1) => {
          // le lettere salgono girando su sé stesse una dopo l'altra; poi la freccia entra e continua a indicare giù
          gsap.fromTo(goChars, { yPercent: dir > 0 ? 120 : -120, rotationX: dir > 0 ? -95 : 95, autoAlpha: 0 },
            { yPercent: 0, rotationX: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.028, overwrite: true });
          gsap.fromTo(goArrow, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.8, ease: 'back.out(2)', delay: 0.35, overwrite: true });
        } });
      // i colori delle quattro aree (tema, l'altro colore, quasi spento, blu e rosso affiancati), fatti di particelle
      let areaNow = -1;
      const paintArea = (a, dir) => {
        if (a === areaNow) return;
        areaNow = a;
        mf.dataset.area = a;
        dots.paint(a, dir);
      };
      const N = steps.length;
      const STEP = isMobile ? 70 : 85; // vh di scroll per blocco (tre blocchi in tutto)
      mf.style.height = `calc(${N * STEP}vh + 100svh)`;
      snapAdd(() => { const t = absTop(mf), sp = window.innerHeight * STEP / 100; return steps.map((_, k) => t + k * sp + sp * 0.05); });
      const eye = $('.js-mf-eye', mf), eyeTxt = eye.textContent;
      let cur = -1;
      const go = (k) => {
        if (k === cur) return;
        const dir = k > cur ? 1 : -1, prev = cur >= 0 ? steps[cur] : null, st = k >= 0 ? steps[k] : null;
        cur = k;
        if (!st || st.f !== 'lead') verbStop();
        if (prev && (!st || prev.f !== st.f)) gsap.to(F(prev.f), { autoAlpha: 0, y: dir > 0 ? -40 : 40, filter: 'blur(6px)', duration: 0.35, ease: 'power2.in', overwrite: true });
        const eyeNew = k <= 1 ? eyeTxt : 'Manifesto';
        if (eye.dataset.t !== eyeNew) { eye.dataset.t = eyeNew; scramble([eye], 0.5); }
        gsap.to($('.mf__fill', bar), { scaleX: (k + 1) / N, duration: 0.7, ease: 'power3.inOut', overwrite: true });
        gsap.to(barOb, { x: () => bar.offsetWidth * (k + 1) / N, duration: 0.7, ease: 'power3.inOut', overwrite: true });
        if (!st) { gsap.to(fields, { autoAlpha: 0, duration: 0.4, overwrite: true }); areaNow = -1; return; }
        if (!prev || prev.f !== st.f) {
          gsap.fromTo(F(st.f), { autoAlpha: 0, y: dir > 0 ? 40 : -40, filter: 'blur(6px)' },
            { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.55, ease: 'power3.out', delay: prev ? 0.15 : 0, overwrite: true });
          gsap.delayedCall(prev ? 0.15 : 0, st.in, [dir]);
        } else st.in(dir);
        gsap.to(fields, { autoAlpha: 1, duration: 0.3, overwrite: true });
        paintArea(st.area, dir);
        sfx.change(k, dir, current || 'blue');
      };
      ScrollTrigger.create({ trigger: mf, start: 'top 55%', end: 'bottom bottom', invalidateOnRefresh: true,
        onUpdate: (self) => {
          // prima che la sezione arrivi in cima si vede già il primo blocco; poi un blocco ogni STEP vh
          const into = -mf.getBoundingClientRect().top;
          const k = into < 0 ? 0 : Math.min(N - 1, Math.floor(into / (window.innerHeight * STEP / 100)));
          go(k);
        },
        onLeaveBack: () => go(-1),
      });
    }
  }

  // IL LOFT — "Vivi il nostro studio in 3D", prima del Portfolio (studio3d.js)
  setupStudio({ gsap, ScrollTrigger, snapAdd, absTop, isMobile, reducedMotion: reducedMotion || !useGL });

  // SHOWREEL — dopo il manifesto (prima era subito dopo la presentazione di Massimo e Guglielmo) (richiesta del committente, 9 dicembre 2026: "l'effetto
  // wow… immagini che si cambiano con lo scroll… qualcosa in 3D che scorre… senza generare video"). I lavori sono quelli
  // del Portfolio (stesse copertine, nomi, tipo, link e registrazioni dello scroll): niente dati nuovi. La sezione è alta
  // un tratto per lavoro; il palco è fermo e la camera di reel.js vola da un lavoro al successivo, una fermata per lavoro.
  const rl = $('.rl');
  if (rl) {
    const works = $$('.pfc').map((a) => {
      const img = $('img', a), li = a.closest('li');
      return { src: img.getAttribute('src'), video: img.dataset.video || null, name: $('.pfm__name', li)?.textContent.trim() || '',
        cat: $('.pfm__cat', li)?.textContent.trim() || '', href: a.getAttribute('href'), live: a.dataset.cat === 'portfolio', alt: img.getAttribute('alt') || '' };
    });
    const pad = (k) => String(k + 1).padStart(2, '0');
    $('.js-rl-tot', rl).textContent = pad(works.length - 1);
    // l'elenco (senza WebGL, movimento ridotto, lettori di schermo)
    $('.rl__list', rl).innerHTML = works.map((w) => `<li><a href="${w.href}" target="_blank" rel="noopener"><img src="${w.src}" alt="${w.alt}" width="1200" height="750" loading="lazy" decoding="async"><b>${w.name}</b><span>${w.cat}</span></a></li>`).join('');
    if (useGL && !reducedMotion && works.length > 1) {
      rl.classList.add('is-gl');
      rl.style.height = `${100 + (works.length - 1) * (isMobile ? 46 : 52)}vh`;
      const nameEl = $('.js-rl-name', rl), catEl = $('.js-rl-cat', rl), go = $('.js-rl-go', rl), goT = $('.js-rl-go-t', rl), nEl = $('.js-rl-n', rl);
      let shown = -1, rollTl = null;
      // il nome cambia lettera per lettera: il vecchio sale e sparisce, il nuovo arriva da sotto
      const show = (k) => {
        if (k === shown || !works[k]) return;
        const dir = k > shown ? 1 : -1, w = works[k];
        shown = k;
        nEl.textContent = pad(k);
        rl.classList.toggle('is-r', k % 2 === 1);
        catEl.textContent = w.cat;
        go.href = w.href;
        goT.textContent = T(w.live ? 'Open the site' : 'Open the project');
        if (rollTl) rollTl.kill();
        const old = $$('.rc', nameEl);
        rollTl = gsap.timeline();
        if (old.length) rollTl.to(old, { yPercent: -110 * dir, duration: 0.28, ease: 'power2.in', stagger: 0.008 });
        rollTl.add(() => {
          nameEl.innerHTML = w.name.split(' ').map((word) => `<span class="rw">${[...word].map((c) => `<span class="rc">${c}</span>`).join('')}</span>`).join(' ');
          gsap.fromTo($$('.rc', nameEl), { yPercent: 110 * dir }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.018 });
        });
        gsap.fromTo([catEl, go], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, delay: 0.25, ease: 'power2.out', stagger: 0.06, overwrite: true });
        sfx.letter && sfx.letter();
      };
      const reel = createReel({ cv: $('.rl__cv', rl), items: works, isMobile,
        getColors: () => { const th = THEMES[current || 'blue']; return [th.c1, THEMES[th.other].c1]; }, onChange: show });
      // in volo il nome si allarga (asse della larghezza di Neue Helvena) e torna stretto quando si ferma
      const stretch = gsap.quickSetter(nameEl, 'fontStretch');
      gsap.ticker.add(() => { reel.frame(); if (rl.classList.contains('is-on')) stretch(`${100 + Math.min(25, Math.abs(reel.vel()) * 22)}%`); });
      ScrollTrigger.create({ trigger: rl, start: 'top bottom', end: 'bottom top', onToggle: (s) => { reel.active(s.isActive); rl.classList.toggle('is-on', s.isActive); } });
      ScrollTrigger.create({ trigger: rl, start: 'top top', end: 'bottom bottom', pin: '.rl__stage', pinSpacing: false,
        onUpdate: (s) => reel.set(s.progress) });
      // entrata: il palco si apre come una finestra che cresce dal lampo della hero
      gsap.fromTo($('.rl__stage', rl), { clipPath: 'inset(18% 22% 18% 22% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: rl, start: 'top bottom', end: 'top top', scrub: true } });
      snapAdd(() => { const t = absTop(rl), H = rl.offsetHeight - window.innerHeight; return works.map((_, k) => t + (H * k) / (works.length - 1)); });
    } else snapEl(rl, 0.04);
  }

  // marquee legati allo scroll (024): le righe scorrono in versi opposti
  if (!reducedMotion) {
    $$('.mq__row').filter((row) => !row.closest('[hidden]')).forEach((row) => {
      const rev = row.classList.contains('mq__row--r');
      gsap.fromTo(row, { xPercent: rev ? -30 : 0 }, { xPercent: rev ? 0 : -30, ease: 'none',
        scrollTrigger: { trigger: row.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  // 03 CATEGORIE — vetro liquido (glass.js; richiesta del committente: "qualcosa di completamente fuori di testa, non
  // card stupide"). Pinnato, a scatti come il manifesto: un blocco di scroll per categoria. Al centro un oggetto di
  // vetro in 3D che cambia forma per ogni categoria (bottiglia, anello con gemma, arco, cubo di pixel) sciogliendosi
  // nella successiva; dietro, il nome gigante che si vede piegato e scomposto nei colori attraverso il vetro e che si
  // dissolve a rumore nel nome nuovo. Il puntatore ruota il vetro; tenendo premuto (mouse o dito) si gonfia e ribolle;
  // lo scroll veloce lo fa ondeggiare e cola il testo. In HTML: numero rimescolato (046) e frase che si accende parola
  // per parola (006). Senza WebGL o con movimento ridotto le categorie sono un elenco di nomi grandi.
  const cx = $('.cx');
  if (cx) {
    const items = $$('.cx__item', cx), stage = $('.cx__stage', cx), n = items.length;
    const glass = !reducedMotion && useGL ? createGlass({ cv: $('.cx__gl', cx), isMobile,
      names: items.map((it) => { const w = $('.cx__name', it).textContent.trim().split(/\s+/); return [w[0], w.slice(1).join(' ')]; }),
      getColors: () => { const th = THEMES[current || 'blue']; return [th.c1, THEMES[th.other].c1]; } }) : null;
    if (glass) {
      cx.classList.add('is-gl');
      const words = items.map((it) => splitWords($('.cx__txt', it)));
      const nums = items.map((it) => $('.cx__num', it));
      const STEPC = isMobile ? 55 : 70;
      cx.style.height = `calc(${n * STEPC}vh + 100svh)`;
      ScrollTrigger.create({ trigger: cx, start: 'top top', end: 'bottom bottom', pin: stage, pinSpacing: false });
      snapAdd(() => { const t = absTop(cx), sp = window.innerHeight * STEPC / 100; return items.map((_, k) => t + k * sp + sp * 0.05); });
      gsap.ticker.add(glass.frame);
      ScrollTrigger.create({ trigger: cx, start: 'top bottom', end: 'bottom top', onToggle: (s) => glass.active(s.isActive),
        onUpdate: (s) => glass.velocity((lenis ? lenis.velocity : s.getVelocity() / 60) / 40) });
      // entrando, il vetro cresce dal nulla mentre la sezione sale
      gsap.fromTo(glass.u.uGrow, { value: 0 }, { value: 1, ease: 'power2.out', immediateRender: true,
        scrollTrigger: { trigger: cx, start: 'top 85%', end: 'top 5%', scrub: 0.8 } });
      const oa = $('.cx__orbs .oa', cx), ob = $('.cx__orbs .ob', cx);
      const orbPos = window.innerWidth > 760
        ? [[[-0.44, -0.3], [0.44, 0.32]], [[-0.46, 0.3], [0.45, -0.3]], [[-0.45, 0.04], [0.46, -0.06]], [[-0.4, -0.34], [0.42, 0.34]]]
        // sul telefono le due sfere stanno ferme in alto a destra, accanto all'occhiello: con gli spostamenti di prima
        // finivano fuori schermo e lo attraversavano solo durante il cambio di categoria
        : Array.from({ length: 4 }, () => [[0, -0.05], [0, -0.05]]);
      // il nome gigante ora è HTML sopra lo sfondo (stessa misura e posizione del testo che il vetro rifrange): così
      // cambia lettera per lettera. Revisione del committente: "quasi non si nota il passaggio … cambio lettera per
      // lettera". La lettera vecchia si ribalta via in alto, la nuova arriva ribaltandosi dal basso, passa per simboli
      // a caso e per il blu o il rosso dei bottoni, poi si fissa bianca.
      glass.u.uTextOut.value = 0;
      const big = document.createElement('div');
      big.className = 'cx__big';
      big.setAttribute('aria-hidden', 'true');
      stage.insertBefore(big, $('.cx__gl', cx));
      const bigNames = glass.names.map((lines) => {
        const el = document.createElement('div');
        el.className = 'cx__bn';
        const chars = [];
        lines.forEach((l) => { const ln = document.createElement('span'); ln.className = 'cx__bl'; chars.push(...setText(ln, l).chars); el.append(ln); });
        big.append(el);
        gsap.set(chars, { autoAlpha: 0 });
        return { el, chars };
      });
      const fitBig = () => {
        const L = glass.layout();
        bigNames.forEach((b, k) => {
          const l = L[k];
          Object.assign(b.el.style, { left: `${l.cx}px`, top: `${l.cy}px`, fontSize: `${l.fs}px`, lineHeight: `${l.lh}px`,
            transform: `translate(-50%, -50%)${l.vertical ? ' rotate(-90deg)' : ''}` });
        });
      };
      fitBig();
      glass.onLayout(fitBig);
      const TINT = ['#8fa8ff', '#ff9aa1'];
      const nameOut = (k, dir) => gsap.to(bigNames[k].chars, { yPercent: dir > 0 ? -70 : 70, rotationX: dir > 0 ? 100 : -100, autoAlpha: 0,
        duration: 0.42, ease: 'power3.in', stagger: { each: 0.022, from: dir > 0 ? 'start' : 'end' }, overwrite: true });
      const nameIn = (k, dir, delay) => {
        const ch = bigNames[k].chars;
        gsap.fromTo(ch, { yPercent: dir > 0 ? 80 : -80, rotationX: dir > 0 ? -110 : 110, autoAlpha: 0, color: (i) => TINT[i % 2] },
          { yPercent: 0, rotationX: 0, autoAlpha: 1, color: '#f3f2ee', duration: 1, ease: 'expo.out',
            stagger: { each: 0.035, from: dir > 0 ? 'start' : 'end' }, delay, overwrite: true });
        gsap.delayedCall(delay, () => decode(ch, 0.9));
      };
      let cur = -1;
      const go = (k) => {
        if (k === cur || k < 0) return;
        const prev = cur, first = prev < 0, dir = k > prev ? 1 : -1;
        cur = k;
        items.forEach((it, i) => it.classList.toggle('is-on', i === k));
        if (!first) { glass.go(k, gsap, dir); nameOut(prev, dir); }
        nameIn(k, dir, first ? 0.1 : 0.28);
        scramble([nums[k]], 0.7, first ? 0 : 0.2);
        gsap.fromTo(words[k], { autoAlpha: 0, yPercent: 80, rotationX: -70, filter: 'blur(6px)' },
          { autoAlpha: 1, yPercent: 0, rotationX: 0, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out', stagger: 0.025, delay: first ? 0.2 : 0.5, overwrite: true,
            onComplete: () => gsap.set(words[k], { clearProps: 'filter' }) });
        gsap.to($('.cx__prog i', cx), { scaleX: (k + 1) / n, duration: 0.6, ease: 'power3.out', overwrite: true });
        gsap.to(oa, { x: () => orbPos[k][0][0] * window.innerWidth, y: () => orbPos[k][0][1] * window.innerHeight, duration: 1, ease: 'power3.inOut', overwrite: 'auto' });
        gsap.to(ob, { x: () => orbPos[k][1][0] * window.innerWidth, y: () => orbPos[k][1][1] * window.innerHeight, duration: 1, ease: 'power3.inOut', overwrite: 'auto' });
        if (!first) sfx.change(k, k > prev ? 1 : -1, current || 'blue');
      };
      ScrollTrigger.create({ trigger: cx, start: 'top 55%', end: 'bottom bottom', invalidateOnRefresh: true,
        onUpdate: () => {
          const into = -cx.getBoundingClientRect().top;
          go(into < 0 ? 0 : Math.min(n - 1, Math.floor(into / (window.innerHeight * STEPC / 100))));
        } });
      // puntatore: il vetro lo segue un poco e ruota verso di lui. Revisione del committente: "l'elemento in 3D … si
      // deve poter muovere". Trascinandolo (mouse o dito in orizzontale) gira su sé stesso con l'inerzia e, lasciato,
      // torna di fronte con una molla; tenendolo premuto fermo si gonfia e ribolle.
      const cv = $('.cx__gl', cx);
      cx.addEventListener('pointermove', (e) => glass.pointer((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2));
      cx.addEventListener('pointerleave', () => glass.pointer(0, 0));
      const drag = { on: false, moved: false, x: 0, y: 0, id: -1 };
      cv.addEventListener('pointerdown', (e) => {
        drag.on = true; drag.moved = false; drag.x = e.clientX; drag.y = e.clientY; drag.id = e.pointerId;
        glass.grab(true);
      });
      window.addEventListener('pointermove', (e) => {
        if (!drag.on || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 2) { drag.moved = true; press(false); cx.classList.add('is-drag'); }
        if (drag.moved) glass.spin(dx / window.innerWidth * 9, dy / window.innerHeight * 6);
      });
      ['pointerup', 'pointercancel'].forEach((ev) => window.addEventListener(ev, () => {
        if (!drag.on) return;
        drag.on = false; cx.classList.remove('is-drag'); glass.grab(false);
      }));
      let pressed = false;
      const press = (v) => {
        if (v === pressed) return;
        pressed = v;
        cx.classList.toggle('is-press', v);
        gsap.to(glass.u.uPress, { value: v ? 1 : 0, duration: v ? 0.9 : 1.6, ease: v ? 'power2.out' : 'elastic.out(1, 0.35)', overwrite: true });
        if (v) { if (sfx.press) sfx.press(current || 'blue'); } else if (sfx.release) sfx.release(current || 'blue');
      };
      cv.addEventListener('pointerdown', () => { clearTimeout(drag.hold); drag.hold = setTimeout(() => { if (drag.on && !drag.moved) press(true); }, 160); });
      ['pointerup', 'pointercancel', 'blur'].forEach((ev) => window.addEventListener(ev, () => press(false)));
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
    } else snapEl(cx, 0.06);
  }

  // 03 ESPERIENZE — galleria a scroll continuo (richiesta del committente: niente più un lavoro alla volta).
  // Qui lo scroll a blocchi si sospende: si scorre libero dal titolo della sezione alla sua CTA. Le immagini sono piani
  // WebGL (work.js) che si aprono dai due angoli e, al click, diventano la scheda del progetto a tutto schermo.
  const pf = $('.pf');
  if (pf) {
    const cards = $$('.pfc', pf), cats = $$('.js-cat', pf);
    snapZone(() => {
      const vh = window.innerHeight, a = absTop(pf);
      // l'uscita: l'ultimo lavoro e la CTA insieme, al centro (se ci stanno); mai un'immagine tagliata dal bordo
      const lm = $('.pfc__media', cards[cards.length - 1]), ec = $('.pf__end .cta', pf);
      let b = a + pf.offsetHeight - vh;
      if (lm && ec) {
        // il lavoro prima non deve restare tagliato in alto: la fermata parte almeno sotto la sua fine
        const top = absTop(lm), bot = absTop(ec) + ec.offsetHeight, pi = lm.closest('.pfi').previousElementSibling;
        const prev = pi ? absTop(pi) + pi.offsetHeight + 8 : -Infinity;
        b = bot - top < vh * 0.88 ? Math.max((top + bot) / 2 - vh / 2, prev) : bot - vh + vh * 0.12;
      }
      // da tastiera, anche qui una freccia porta al lavoro dopo (centrato nello schermo)
      const keys = cards.map((c) => { const m = $('.pfc__media', c); return absTop(m) + m.offsetHeight / 2 - window.innerHeight / 2; });
      return { a, b, keys };
    });
    if (!reducedMotion) {
      // testata di ogni area: marquee gigante su due righe che scorrono in versi opposti con lo scroll (024) e titolo
      // che cade lettera per lettera in ordine casuale (027)
      $$('.pf__head', pf).forEach((h) => {
        const [r1, r2] = $$('.pf__mqr', h);
        const st = { trigger: h, start: 'top bottom', end: 'bottom top', scrub: 0.6 };
        if (r1) gsap.fromTo(r1, { xPercent: 4 }, { xPercent: -34, ease: 'none', scrollTrigger: st });
        if (r2) gsap.fromTo(r2, { xPercent: -38 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...st } });
        const t = $('.pf__title', h);
        t.setAttribute('aria-label', t.textContent);
        const { chars, words } = setText(t, t.textContent);
        words.forEach((w) => w.el.setAttribute('aria-hidden', 'true'));
        gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 70%', toggleActions: 'play none none reverse' } })
          .fromTo(chars, { yPercent: -130, rotation: () => gsap.utils.random(-40, 40), autoAlpha: 0 },
            { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 1, ease: 'back.out(1.7)', stagger: { each: 0.05, from: 'random' } }, 0)
          .fromTo([$('.eyebrow', h), $('.pf__note', h)], { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }, 0.3);
      });
      $$('.pfm', pf).forEach((m) => {
        const name = $('.pfm__name', m);
        const { chars } = setText(name, name.textContent);
        gsap.timeline({ scrollTrigger: { trigger: m, start: 'top 88%', toggleActions: 'play none none reverse' } })
          .fromTo(chars, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.025 }, 0)
          .fromTo([...m.children].filter((x) => x !== name), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06 }, 0.1);
      });
    }
    if (useGL && !reducedMotion) {
      work = createWork({ gsap, sfx, isMobile, getLenis: () => lenis,
        onActive: (k, prev) => {
          cats.forEach((b) => b.classList.toggle('is-on', k >= 0 && b.dataset.cat === cards[k].dataset.cat));
          if (k >= 0 && prev >= 0) sfx.stretch(k);
        } });
    }
    // categorie del wireframe: un click porta al primo lavoro della categoria, al centro dello schermo
    cats.forEach((b) => b.addEventListener('click', () => {
      const m = $('.pfc__media', cards[+b.dataset.first]);
      const y = absTop(m) + m.offsetHeight / 2 - window.innerHeight / 2;
      if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo(0, y);
    }));
  }

  // PASSAGGIO NELL'ALTRO MONDO — dopo i lavori (richiesta del committente: "come se entrassi in un altro mondo… nero…
  // un tunnel in 3D con le particelle"). La sezione si apre come un portale rotondo che cresce dalla fine della galleria;
  // pinnata, lo scroll fa volare la camera dentro il tunnel (tunnel.js). Due frasi: "Step through." si rimescola (046)
  // e si dissolve, "Another world." piove lettera per lettera (049); in fondo le pareti esplodono, lampo bianco, nero.
  // Da qui lo sfondo della pagina resta nero (VOID). Fermate a scatti: imbocco e metà; l'uscita è la sezione dopo.
  const tn = $('.tn');
  if (tn) {
    ScrollTrigger.create({ trigger: tn, start: 'top 30%', end: 'top -40%', scrub: true, onUpdate: (s) => { VOID.k = s.progress; } });
    if (useGL && !reducedMotion) {
      tn.classList.add('is-on');
      const tunnel = createTunnel({ cv: $('.tn__cv', tn), isMobile,
        getColors: () => { const th = THEMES[current || 'blue']; return [th.c1, THEMES[th.other].c1]; } });
      gsap.ticker.add(tunnel.frame);
      ScrollTrigger.create({ trigger: tn, start: 'top bottom', end: 'bottom top', onToggle: (s) => tunnel.active(s.isActive) });
      ScrollTrigger.create({ trigger: tn, start: 'top top', end: 'bottom bottom', pin: '.tn__stage', pinSpacing: false,
        onUpdate: (s) => tunnel.set(s.progress, lenis ? lenis.velocity : s.getVelocity() / 60) });
      gsap.fromTo($('.tn__stage', tn), { clipPath: 'circle(6% at 50% 50%)' }, { clipPath: 'circle(76% at 50% 50%)', ease: 'power1.in',
        scrollTrigger: { trigger: tn, start: 'top bottom', end: 'top top', scrub: true } });
      const ta = $('.tn__t--a', tn), tb = $('.tn__t--b', tn);
      [ta, tb].forEach((t) => t.setAttribute('aria-label', t.textContent));
      const A = setText(ta, ta.textContent), B = setText(tb, tb.textContent);
      [...A.words, ...B.words].forEach((w) => w.el.setAttribute('aria-hidden', 'true'));
      A.chars.forEach((c) => { c.dataset.t = c.textContent; });
      gsap.set([...A.chars, ...B.chars], { autoAlpha: 0 });
      // la prima frase: entra rimescolata quando il portale è aperto, si allontana sfocandosi col volo
      ScrollTrigger.create({ trigger: tn, start: 'top 20%', end: 'bottom top',
        onEnter: () => { gsap.to(A.chars, { autoAlpha: 1, duration: 0.3, stagger: 0.03, overwrite: true }); scramble(A.chars, 0.9, 0); },
        onLeaveBack: () => gsap.to(A.chars, { autoAlpha: 0, duration: 0.3, overwrite: true }) });
      const tl = gsap.timeline({ scrollTrigger: { trigger: tn, start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
      tl.to(ta, { scale: 2.4, filter: 'blur(14px)', autoAlpha: 0, ease: 'power2.in', duration: 0.16 }, 0.06)
        // la seconda frase piove lettera per lettera dall'alto (049) a metà del volo, poi si apre verso lo schermo
        .fromTo(B.chars, { autoAlpha: 0, yPercent: () => gsap.utils.random(-420, -160), rotation: () => gsap.utils.random(-30, 30) },
          { autoAlpha: 1, yPercent: 0, rotation: 0, ease: 'power3.out', duration: 0.12, stagger: { each: 0.008, from: 'random' } }, 0.25)
        .to(tb, { scale: 3, autoAlpha: 0, filter: 'blur(18px)', ease: 'power2.in', duration: 0.16 }, 0.7)
        .fromTo($('.tn__flash', tn), { opacity: 0 }, { opacity: 1, ease: 'power2.in', duration: 0.08 }, 0.86)
        .to($('.tn__flash', tn), { opacity: 0, ease: 'power2.out', duration: 0.06 }, 0.94)
        .fromTo($('.tn__hint', tn), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.05 }, 0.05);
      snapAdd(() => { const t = absTop(tn), H = tn.offsetHeight - window.innerHeight; return [t, t + H * 0.52]; });
    } else snapEl(tn, 0.1);
  }

  // 04 TERRITORI — scena pinnata: titoli che ruotano in 3D (031), indice e contatore,
  // e una nuvola di particelle che prende una forma diversa per ogni territorio
  // la sezione è nascosta (revisione del committente): niente scena né fermate finché resta nascosta
  const wdOn = !!$('#territori') && !$('#territori').hidden;
  if (wdOn) snapEl($('.wd__intro'), 0.08);
  const svx = wdOn ? $('.svx') : null;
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
    const svxStops = [0.75];
    titles.forEach((t, i) => {
      if (!titles[i + 1]) return;
      const at = tl.duration();
      svxStops.push(at + 1.2);
      tl.to(t, { rotationX: 90, yPercent: -40, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, at)
        .to(texts[i], { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power2.in' }, at)
        .to(state, { m: i + 1, duration: 0.9, ease: 'power2.inOut' }, at)
        .to(titles[i + 1], { rotationX: 0, yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, at + 0.4)
        .to(texts[i + 1], { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, at + 0.55)
        .to({}, { duration: 0.6 });
    });
    snapTl(tl, () => svxStops);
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
      const cdPin = ScrollTrigger.create({ trigger: cd, start: 'top top', end: 'bottom bottom', pin: '.cd__stage', pinSpacing: false });
      snapAdd(() => [cdPin.start + (cdPin.end - cdPin.start) * 0.72]);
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
  // le due card: affiancate, una fermata; su telefono sono una sotto l'altra e ognuna ha la sua fermata, al centro
  // STRATEGY / EXECUTION — revisione del committente ("questa roba fa cagare": card e bottoni lucidi). Pinnata, a
  // scatti come il manifesto, sul campo di particelle: 1) Button 01 Strategy, metà sinistra blu e la sfera blu grande;
  // 2) Button 02 Execution, metà destra rossa e la sfera rossa grande; 3) i due insieme: il campo è blu e rosso, le
  // sfere si toccano al centro e arriva la frase di sintesi. Una parola sola alla volta: il blocco vecchio esce prima.
  const dpx = $('.dpx');
  if (dpx && !reducedMotion) {
    dpx.classList.add('is-pinned');
    const wideD = () => window.innerWidth > 760;
    const dCv = Object.assign(document.createElement('canvas'), { className: 'mf__dots' });
    $('.dpx__field', dpx).append(dCv);
    const dDots = fieldDots(dCv, {
      orbs: () => [[$('.dpx__o.oa', dpx), 'blue'], [$('.dpx__o.ob', dpx), 'red']],
      // Strategy: metà sinistra blu; Execution: metà destra rossa; insieme: blu e rosso. Su telefono tutto lo schermo
      bands: (a, W) => (a === 2 ? [[0, W / 2, 'blue'], [W / 2, W / 2, 'red']]
        : W <= 760 ? [[0, W, a ? 'red' : 'blue']]
          : a === 0 ? [[0, W / 2, 'blue'], [W / 2, W / 2, 'deep']] : [[0, W / 2, 'deep'], [W / 2, W / 2, 'red']]),
    });
    const blocks = [$('.dpx__b--a', dpx), $('.dpx__b--b', dpx), $('.dpx__syn', dpx)];
    const parts = (el) => [...el.children];
    const oa = $('.dpx__o.oa', dpx), ob = $('.dpx__o.ob', dpx), num = $('.js-dpx-n', dpx);
    // posizione (frazioni dello schermo) e diametro delle due sfere a ogni passo
    const ORB = () => (wideD()
      ? [[[0.17, 0.3, 170], [0.75, 0.5, 30]], [[0.25, 0.5, 30], [0.67, 0.3, 170]], [[0.455, 0.27, 110], [0.545, 0.27, 110]]]
      : [[[0.5, 0.27, 130], [0.88, 0.14, 26]], [[0.12, 0.14, 26], [0.5, 0.27, 130]], [[0.36, 0.25, 96], [0.64, 0.25, 96]]]);
    const orbTo = (el, [fx, fy, d]) => gsap.to(el, { left: `${fx * 100}%`, top: `${fy * 100}%`, width: d, marginLeft: -d / 2, marginTop: -d / 2,
      duration: 0.9, ease: 'power3.inOut', overwrite: true });
    gsap.set(blocks, { autoAlpha: 0 });
    ScrollTrigger.create({ trigger: dpx, start: 'top top', end: 'bottom bottom', pin: '.dpx__stage', pinSpacing: false });
    ScrollTrigger.create({ trigger: dpx, start: 'top bottom', end: 'bottom top', onToggle: (self) => dDots.run(self.isActive) });
    const N = 3, STEP = isMobile ? 55 : 70;
    dpx.style.height = `calc(${N * STEP}vh + 100svh)`;
    snapAdd(() => { const t = absTop(dpx), sp = window.innerHeight * STEP / 100; return [0, 1, 2].map((k) => t + k * sp + sp * 0.05); });
    let cur = -1;
    const go = (k) => {
      if (k === cur) return;
      const dir = k > cur ? 1 : -1, prev = cur;
      cur = k;
      if (prev >= 0) {
        gsap.to(parts(blocks[prev]), { autoAlpha: 0, y: dir > 0 ? -30 : 30, duration: 0.3, ease: 'power2.in', stagger: 0.03, overwrite: true });
        gsap.to(blocks[prev], { autoAlpha: 0, duration: 0.01, delay: 0.42, overwrite: true });
      }
      if (k < 0) return;
      const el = blocks[k], d = prev >= 0 ? 0.36 : 0;
      gsap.set(el, { autoAlpha: 1, delay: d });
      gsap.fromTo(parts(el), { autoAlpha: 0, y: dir > 0 ? 50 : -50, rotationX: dir > 0 ? -60 : 60, filter: 'blur(8px)' },
        { autoAlpha: 1, y: 0, rotationX: 0, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out', stagger: 0.07, delay: d, overwrite: true,
          onComplete: () => gsap.set(parts(el), { clearProps: 'filter' }) });
      num.textContent = String(k + 1).padStart(2, '0');
      dDots.paint(k, dir);
      const pos = ORB()[k];
      orbTo(oa, pos[0]); orbTo(ob, pos[1]);
      sfx.change(k + 3, dir, k === 1 ? 'red' : 'blue');
    };
    ScrollTrigger.create({ trigger: dpx, start: 'top 55%', end: 'bottom bottom', invalidateOnRefresh: true,
      onUpdate: () => {
        const into = -dpx.getBoundingClientRect().top;
        go(into < 0 ? 0 : Math.min(N - 1, Math.floor(into / (window.innerHeight * STEP / 100))));
      },
      onLeaveBack: () => go(-1),
    });
    window.addEventListener('resize', () => { if (cur >= 0) { const pos = ORB()[cur]; orbTo(oa, pos[0]); orbTo(ob, pos[1]); } });
  }
  snapEl($('.dp__join'));

  // 06 PERCORSO — pinnato: la linea si disegna, il blu corre da una tappa all'altra fino al rosso di "Act"
  snapEl($('.fx__intro'), 0.06);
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
      const pathPin = ScrollTrigger.create({ trigger: path, start: 'top top', end: 'bottom bottom', pin: '.path__stage', pinSpacing: false,
        onUpdate: (self) => set(clamp01((self.progress - 0.08) / 0.8)) });
      snapAdd(() => steps.map((_, k) => pathPin.start + (pathPin.end - pathPin.start) * (0.1 + 0.8 * k / Math.max(1, steps.length - 1))));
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

  // 07 COLLABORAZIONI — nell'altro mondo: le due card si aprono a ventaglio entrando in vista (043, a scrub) e, col
  // mouse, s'inclinano in 3D verso il puntatore con un riflesso che lo segue (039); su touch restano dritte.
  const co = $('.co');
  if (co && !reducedMotion) {
    const cc = $$('.coc', co);
    gsap.fromTo(cc, { rotation: (i) => (i ? 14 : -14), xPercent: (i) => (i ? -38 : 38), yPercent: 34, transformOrigin: '50% 120%' },
      { rotation: 0, xPercent: 0, yPercent: 0, ease: 'power2.out', scrollTrigger: { trigger: $('.co__grid', co), start: 'top 95%', end: 'top 45%', scrub: 0.8 } });
    if (window.matchMedia('(pointer: fine)').matches) {
      cc.forEach((c) => {
        const rx = gsap.quickTo(c, 'rotationX', { duration: 0.6, ease: 'power3.out' }), ry = gsap.quickTo(c, 'rotationY', { duration: 0.6, ease: 'power3.out' });
        gsap.set(c, { transformPerspective: 900 });
        c.addEventListener('pointermove', (e) => {
          const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          ry((x - 0.5) * 12); rx((0.5 - y) * 10);
          c.style.setProperty('--gx', `${x * 100}%`); c.style.setProperty('--gy', `${y * 100}%`);
        });
        c.addEventListener('pointerleave', () => { rx(0); ry(0); });
      });
    }
  }

  // 08 CHIUSURA — il bottone si abbassa davvero quando lo premi (come quelli dell'inizio) e suona
  // la promessa con la fascia di azioni che scorre sopra: insieme, al centro dello schermo (il blocco sotto resta fuori)
  snapAdd(() => {
    const m = $('.fx .mq--acts'), pr = $('.fx__promise');
    if (!m || !pr) return [];
    const a = absTop(m), b = absTop(pr) + pr.offsetHeight - parseFloat(getComputedStyle(pr).paddingBottom);
    const y = (a + b) / 2 - window.innerHeight / 2;
    // su telefono l'ultimo passo del percorso, sopra, resterebbe tagliato in cima: la fascia sale vicino al bordo
    return [window.innerWidth > 760 ? y : Math.max(y, a - window.innerHeight * 0.1)];
  });
  snapEl($('.fx .base'), 'c');
  snapEl($('.co'));
  snapEl($('.end'));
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
    // logo definitivo in SVG: sale da sotto il suo bordo, e le lettere suonano una dopo l'altra come prima
    const lg = $('.foot__logo .tb-logo', foot);
    gsap.from(lg, { yPercent: 105, duration: 1.4, ease: 'expo.out',
      scrollTrigger: { trigger: foot, start: 'top 90%', onEnter: () => [...'TwoButtons'].forEach((_, k) => gsap.delayedCall(k * 0.04, sfx.letter)) } });
  }
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
let introTl;
function intro() {
  const tl = introTl = gsap.timeline();
  if (useGL) {
    gsap.set('.intro__choice', { visibility: 'visible' });
    // le mezze facce restano ai lati; i due bottoni nascono dalle due metà della barra
    const lr = $('.intro__line').getBoundingClientRect();
    const y = lr.top + lr.height / 2, mid = lr.left + lr.width / 2;
    orbs.blue.u.uLineA.value.copy(screenToWorld(lr.left, y)); orbs.blue.u.uLineB.value.copy(screenToWorld(mid, y));
    orbs.red.u.uLineA.value.copy(screenToWorld(mid, y)); orbs.red.u.uLineB.value.copy(screenToWorld(lr.right, y));
    tl.to([orbs.blue.u.uForm, orbs.red.u.uForm], { value: 1, duration: 1.6, ease: 'power2.out', stagger: 0.1 }, 0.35);
  }
  // testi del caricamento via, la barra si spezza: restano solo i due bottoni (nessuna scritta)
  tl.to(['.intro__count', '.intro__tag'], { autoAlpha: 0, y: -12, duration: 0.5, ease: 'power2.in' }, 0)
    .to('.intro__brand', { autoAlpha: 0, y: -16, duration: 0.6, ease: 'power2.in' }, 0.05)
    .to('.intro__half--l', { scaleX: 0, transformOrigin: 'left', duration: 0.6, ease: 'power3.in' }, 0.1)
    .to('.intro__half--r', { scaleX: 0, transformOrigin: 'right', duration: 0.6, ease: 'power3.in' }, 0.1)
    .to('.intro__line', { autoAlpha: 0, duration: 0.2 }, 0.65)
    .set('.intro__choice', { visibility: 'visible' }, 0.6)
    .fromTo('.js-pick', { scale: useGL ? 1 : 0.05 }, { scale: 1, duration: 1.3, ease: 'elastic.out(1, 0.55)', stagger: 0.12 }, 0.7)
    .add(() => { $('.intro__load')?.remove(); }, 1.6);
  if (useGL) tl.to(dustLayers.map((l) => l.material.uniforms.uOpacity), { value: 0.45, duration: 2, ease: 'power1.out' }, 0.6);

  // passando su un bottone: la sfera si gonfia e vortica, ronza, la polvere corre verso di lui
  // e un'ondata del suo colore attraversa le due facce (blu col blu, rosso col rosso)
  $$('.js-pick').forEach((btn) => {
    const key = btn.dataset.theme, th = THEMES[key];
    const orb = useGL ? orbs[key] : null;
    if (orb) {
      btn.addEventListener('pointerdown', () => {
        if (busy) return;
        sfx.unlock(); sfx.press(key);
        gsap.to(orb.u.uPress, { value: 1, duration: 0.18, ease: 'power2.out' });
      });
      const up = () => { if (!busy) gsap.to(orb.u.uPress, { value: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' }); };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
    }
    const hover = () => {
      if (busy) return;
      sfx.humStart(key);
      if (!orb) return;
      document.body.classList.add('on-orb');
      gsap.to(orb.u.uHover, { value: 1, duration: 0.7, ease: 'power3.out' });
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      S.attract.copy(screenToWorld(cx, cy));
      gsap.to(S, { pull: 0.45, duration: 0.8, ease: 'power2.out' });
      S.dustTint = rgb(th.glow);
      tintFaces(key, cx, cy);
    };
    const leave = () => {
      sfx.humStop(key);
      document.body.classList.remove('on-orb');
      if (busy || !orb) return;
      gsap.to(orb.u.uHover, { value: 0, duration: 0.9, ease: 'power2.out' }); gsap.to(orb.u.uPress, { value: 0, duration: 0.4 });
      gsap.to(S, { pull: 0, duration: 1, ease: 'power2.out' }); S.dustTint = rgb('#f3f2ee');
      untintFaces();
    };
    btn.addEventListener('pointerenter', hover);
    btn.addEventListener('focus', hover);
    btn.addEventListener('pointerleave', leave);
    btn.addEventListener('blur', leave);
    btn.addEventListener('click', () => choose(key, btn));
  });
}

/* ------------------------------------------------------------------ */
/* Passando sui tasti del sito: le facce (e le due sfere) reagiscono   */
/* ------------------------------------------------------------------ */
let hovAt = 0;
function hoverFx(el) {
  if (!useGL || reducedMotion || !el || el.matches('.js-pick')) return;
  const now = performance.now();
  if (now - hovAt < 120) return; // passaggi rapidi su più tasti: una fascia alla volta
  hovAt = now;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, fx = cx / window.innerWidth;
  const glow = rgb(THEMES[current || 'blue'].glow);
  const pop = rgb(THEMES[THEMES[current || 'blue'].other].c1);
  // facce: solo quando si vedono (hero); la più vicina al tasto reagisce di più
  if (heroShown && S.scatter < 0.35) {
    people.forEach((p, i) => {
      const amp = 0.22 + 0.22 * (i === 0 ? 1 - fx : fx);
      p.u.uHovC.value.set(...pop);
      gsap.fromTo(p.u.uHovY, { value: -0.15 }, { value: 1.15, duration: 1.25, ease: 'power1.inOut', delay: i === (fx < 0.5 ? 1 : 0) ? 0.08 : 0, overwrite: true });
      gsap.timeline().to(p.u.uHov, { value: amp, duration: 0.14, ease: 'power2.out', overwrite: true }).to(p.u.uHov, { value: 0, duration: 1, ease: 'power2.in' }, 0.45);
    });
  }
  // polvere di sfondo: corre verso il tasto e si tinge, poi torna
  S.attract.copy(screenToWorld(cx, cy));
  S.dustTint = glow;
  gsap.timeline().to(S, { pull: 0.32, duration: 0.35, ease: 'power2.out', overwrite: 'auto' }).to(S, { pull: 0, duration: 1.3, ease: 'power2.inOut' });
  gsap.delayedCall(1.2, () => { if (performance.now() - hovAt > 1100) S.dustTint = rgb('#f3f2ee'); });
  // le due sfere che seguono il sito si gonfiano e vorticano un attimo
  if (S.follow) Object.values(orbs).forEach((o) => {
    gsap.timeline().to(o.u.uHover, { value: 1, duration: 0.25, ease: 'power3.out', overwrite: true }).to(o.u.uHover, { value: 0, duration: 1, ease: 'power2.out' }, 0.4);
  });
}

// nella hero, ogni tanto, una fascia di luce scende sulle due facce (se nessuno sta toccando i tasti)
// a riposo, ogni 5-7 secondi, un glitch casuale scompone i volti per mezzo secondo (richiesta del committente)
function faceGlitch() {
  const who = Math.random() < 0.55 ? [0, 1] : [Math.random() < 0.5 ? 0 : 1];
  const type = Math.floor(Math.random() * 3);
  const G = { v: 0 };
  const apply = () => who.forEach((i) => { const u = people[i].u; u.uGl.value = G.v; u.uGlT.value = type; });
  const seed = () => who.forEach((i) => { people[i].u.uGlS.value = Math.random(); });
  const tl = gsap.timeline({ onUpdate: apply, onComplete: () => { G.v = 0; apply(); } });
  // scatti: pieno, quasi niente, pieno con un'altra forma, metà, pieno, poi si ricompone
  [[0, 1], [0.07, 0.15], [0.12, 0.95], [0.2, 0.5], [0.27, 1], [0.36, 0.3]].forEach(([t, v]) => tl.add(() => { seed(); G.v = v; apply(); }, t));
  tl.to(G, { v: 0, duration: 0.22, ease: 'power2.in' }, 0.42);
  sfx.glitch(who.length > 1 ? 0 : who[0] ? 0.5 : -0.5);
}
function idleScan() {
  if (!useGL || reducedMotion) return;
  const next = () => setTimeout(() => {
    const calm = heroShown && presDone && S.scatter < 0.05 && HOLD.i < 0 && !document.hidden && window.scrollY < window.innerHeight * 0.2
      && !document.body.classList.contains('world-open') && !(mixer && mixer.isOpen());
    if (calm) faceGlitch();
    next();
  }, 5000 + Math.random() * 2000);
  next();
}

/* ------------------------------------------------------------------ */
/* I due mondi paralleli: "click and hold" su un volto (o sul nome)  */
/* ------------------------------------------------------------------ */
// Passando su un volto esce un cerchio "Click and hold". Tenendo premuto l'anello si carica (1,1 s) e il volto trema;
// a carica piena il volto si scompone e dal punto premuto escono i ricordi (world.js). Durano finché si tiene premuto:
// lasciando rientrano nel volto, che si ricompone. Su touch: "Touch and hold" (se il dito scorre, è uno scroll).
// Da tastiera: tenere premuto Spazio o Invio sul nome.
let faceImgs = [], worlds = null;
// il tasto della memoria resta vivo nella hero e nelle due tappe con la scheda (Massimo, poi Guglielmo)
const chorStill = () => CH.k < 0.12 || Math.abs(CH.k - 2) < 0.12 || Math.abs(CH.k - 3) < 0.12;
// (e mai quando il manifesto è già sullo schermo: lì il cerchio "Tieni premuto" non deve comparire)
const mfEl = document.querySelector('.mf');
const heroLive = () => presDone && heroShown && !document.body.classList.contains('world-open') && S.scatter < 0.08
  && (!mfEl || mfEl.getBoundingClientRect().top > window.innerHeight * 0.5)
  && (useGL ? chorStill() : window.scrollY < window.innerHeight * 0.25);
// rettangolo a schermo di un volto (dove stanno davvero le particelle in questo momento)
function faceRect(i) {
  const { w, h } = visibleAt(0.4), F = FACE[i], ox = F.x, oy = F.y, H = F.H, fw = H * (people[i]?.fAspect || 0.72);
  const sx = (x) => (x / w + 0.5) * window.innerWidth, sy = (y) => (0.5 - y / h) * window.innerHeight;
  return { l: sx(ox - fw * 0.36), r: sx(ox + fw * 0.36), t: sy(oy - H * 0.04), b: sy(oy - H * 0.8), cx: sx(ox), cy: sy(oy - H * 0.42) };
}
function faceAt(x, y) {
  if (!useGL || !heroLive()) return -1;
  let best = -1, bd = Infinity;
  [0, 1].forEach((i) => {
    if (FACE[i].a < 0.6) return;
    const r = faceRect(i);
    if (x < r.l || x > r.r || y < r.t || y > r.b) return;
    const d = Math.hypot(x - r.cx, y - r.cy);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}
const HOLD = { i: -1, p: 0, open: false, tw: null, snd: null, sx: 0, sy: 0, touch: false };
holdRef = HOLD;
function setupWorlds() {
  const ring = $('.hold'), arc = $('.hold__arc', ring), label = $('.js-hold-t', ring);
  if (!ring) return;
  const touchUI = window.matchMedia('(hover: none)').matches;
  label.textContent = T(touchUI ? 'Touch and hold' : 'Click and hold');
  worlds = createWorlds({
    THREE, gsap, sfx, isMobile, reducedMotion, webgl: useGL, music: bgm,
    getTheme: () => ({ key: current || 'blue', ...THEMES[current || 'blue'] }),
    // quando i ricordi coprono tutto lo schermo la scena dei volti smette di disegnare (si riaccende alla chiusura)
    onCover: (on) => { if (stage) stage.setActive(!on); },
    onClose: () => { if (lenis) lenis.start(); },
  });
  // le immagini si caricano in anticipo, appena la hero è pronta e il browser è libero
  const iv = setInterval(() => {
    if (!presDone || !heroShown) return;
    clearInterval(iv);
    const go = () => { worlds.preload(0); worlds.preload(1); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 1200);
  }, 400);

  const qx = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3' }), qy = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3' });
  let shown = false;
  const lastPt = { x: -1, y: -1 };
  const show = (on) => {
    if (on === shown) return;
    shown = on;
    gsap.to(ring, { scale: on ? 1 : 0.4, autoAlpha: on ? 1 : 0, duration: on ? 0.45 : 0.25, ease: on ? 'back.out(1.8)' : 'power2.in', overwrite: 'auto' });
  };
  const setArc = () => { arc.style.strokeDashoffset = String(1 - HOLD.p); };

  function press(i, x, y, touch) {
    if (HOLD.i >= 0 || !worlds) return;
    HOLD.i = i; HOLD.open = false; HOLD.sx = x; HOLD.sy = y; HOLD.touch = touch;
    gsap.set(ring, { x, y }); show(true);
    ring.classList.add('is-hold');
    worlds.preload(i);
    HOLD.snd = sfx.holdStart ? sfx.holdStart(current || 'blue') : null;
    gsap.killTweensOf(HOLD); gsap.killTweensOf(DEC[i]);
    const dur = reducedMotion ? 0.5 : 1.1;
    HOLD.tw = gsap.timeline()
      .to(HOLD, { p: 1, duration: dur * (1 - HOLD.p), ease: 'none', onUpdate: setArc }, 0)
      .to(DEC[i], { v: 0.3, duration: dur, ease: 'power1.in' }, 0)
      .add(() => enter(i, x, y));
  }
  function enter(i, x, y) {
    HOLD.open = true;
    LENS.on = false; // il ricordo si apre: il morph sotto il puntatore si spegne
    if (HOLD.snd) { HOLD.snd.stop(true); HOLD.snd = null; }
    show(false); ring.classList.remove('is-hold');
    document.body.classList.remove('on-face');
    if (lenis) lenis.stop();
    gsap.to(DEC[i], { v: 1, duration: reducedMotion ? 0.2 : 0.75, ease: 'power2.in' });
    worlds.open(i, x, y);
  }
  function release() {
    if (HOLD.i < 0) return;
    const i = HOLD.i;
    HOLD.i = -1;
    if (HOLD.tw) HOLD.tw.kill();
    if (HOLD.snd) { HOLD.snd.stop(); HOLD.snd = null; }
    ring.classList.remove('is-hold');
    gsap.to(HOLD, { p: 0, duration: 0.35, ease: 'power2.out', onUpdate: setArc });
    if (HOLD.open) {
      HOLD.open = false;
      worlds.close();
      gsap.to(DEC[i], { v: 0, duration: reducedMotion ? 0.2 : 1.2, ease: 'power3.out', delay: reducedMotion ? 0 : 0.3 });
    } else {
      gsap.to(DEC[i], { v: 0, duration: 0.5, ease: 'power2.out' });
      if (HOLD.touch) show(false);
    }
  }

  window.addEventListener('pointermove', (e) => {
    if (HOLD.i >= 0) {
      // col dito: se si sposta prima che il mondo si apra, sta scorrendo la pagina
      if (HOLD.touch && !HOLD.open && Math.hypot(e.clientX - HOLD.sx, e.clientY - HOLD.sy) > 12) release();
      else if (!HOLD.touch && !HOLD.open) { qx(e.clientX); qy(e.clientY); }
      return;
    }
    if (e.pointerType === 'touch') return;
    lastPt.x = e.clientX; lastPt.y = e.clientY;
    const i = (mixer && mixer.isOpen()) || e.target.closest('.hero__bio, .bio, .hp') ? -1 : faceAt(e.clientX, e.clientY);
    qx(e.clientX); qy(e.clientY);
    show(i >= 0);
    document.body.classList.toggle('on-face', i >= 0);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { if (HOLD.i < 0) show(false); });
  // col mouse fermo il cerchio resterebbe dov'era mentre la pagina scorre o i busti si spostano (tappe di Massimo e
  // Guglielmo): ogni 150 ms si controlla che sotto il puntatore ci sia ancora un volto, altrimenti si spegne
  setInterval(() => {
    if (!shown || HOLD.i >= 0 || (heroLive() && faceAt(lastPt.x, lastPt.y) >= 0)) return;
    show(false); document.body.classList.remove('on-face');
  }, 150);
  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || HOLD.i >= 0) return;
    const btn = e.target.closest('.js-world');
    if (!btn && e.target.closest('a, button, input, .nav, .sound, .mixer')) return;
    let i = btn ? Number(btn.dataset.world) : faceAt(e.clientX, e.clientY);
    if (i < 0 || !heroLive()) return;
    press(i, e.clientX, e.clientY, e.pointerType === 'touch');
  });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  // tenendo premuto non deve partire il menu del tasto destro né la selezione; a mondo aperto il dito non scorre
  window.addEventListener('contextmenu', (e) => { if (HOLD.i >= 0 || faceAt(e.clientX, e.clientY) >= 0) e.preventDefault(); });
  window.addEventListener('touchmove', (e) => { if (HOLD.open) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') release(); });
  // da tastiera, sul nome: Spazio o Invio tenuti premuti
  $$('.js-world').forEach((btn) => {
    btn.addEventListener('keydown', (e) => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); return; }
      e.preventDefault();
      if (!heroLive()) return;
      const i = Number(btn.dataset.world);
      let x, y;
      if (useGL) { const r = faceRect(i); x = r.cx; y = r.cy; } else { const b = btn.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top - 40; }
      press(i, x, y, false);
    });
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
    btn.addEventListener('click', (e) => e.preventDefault());
  });
  // scorciatoia di test: ?world=0|1 tiene premuto da solo per 4 secondi, appena la hero è pronta
  const q = new URLSearchParams(location.search).get('world');
  if (q === '0' || q === '1') {
    const iw = setInterval(() => {
      if (!presDone || !heroShown) return;
      clearInterval(iw);
      setTimeout(() => { const i = Number(q), r = useGL ? faceRect(i) : { cx: innerWidth / 2, cy: innerHeight / 2 }; press(i, r.cx, r.cy, false); setTimeout(release, 4500); }, 800);
    }, 200);
  }
}

/* ------------------------------------------------------------------ */
/* Chi siamo: il tastino sotto ogni nome apre la sua scheda             */
/* ------------------------------------------------------------------ */
let bioOpen = -1;
function bioClose(focusBack = false) {
  if (bioOpen < 0) return;
  const i = bioOpen, card = $(`#bio-${i}`), btn = $(`.js-bio[data-who="${i}"]`);
  bioOpen = -1;
  btn.setAttribute('aria-expanded', 'false');
  btn.classList.remove('is-on');
  sfx.chime(i ? 'red' : 'blue', false);
  gsap.to($$('.bw > span', card), { yPercent: -110, duration: 0.4, ease: 'power2.in', stagger: 0.008, overwrite: true });
  gsap.to(card, { autoAlpha: 0, duration: 0.45, delay: 0.15, ease: 'power2.in', overwrite: true,
    onComplete: () => { card.hidden = true; } });
  if (lenis && presDone && !document.body.classList.contains('world-open')) lenis.start();
  if (focusBack) btn.focus({ preventScroll: true });
}
function bioToggle(i) {
  if (bioOpen === i) { bioClose(); return; }
  bioClose();
  const card = $(`#bio-${i}`), btn = $(`.js-bio[data-who="${i}"]`);
  bioOpen = i;
  card.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  btn.classList.add('is-on');
  sfx.chime(i ? 'red' : 'blue', true);
  // revisione: niente scheda. Un testo grande in sovrimpressione su tutto lo schermo: il velo scuro sfuma, le parole
  // salgono da sotto una riga invisibile una dopo l'altra, i dettagli arrivano per ultimi
  if (lenis) lenis.stop();
  const words = $$('.bw > span', card), small = $$('.bio__k, .bio__hint, .bio__x', card);
  const q = reducedMotion ? 0.01 : 1;
  gsap.timeline()
    .fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 * q, ease: 'power2.out', overwrite: true }, 0)
    .fromTo(words, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 0.9 * q, ease: 'expo.out', stagger: 0.028 * q }, 0.12 * q)
    .fromTo(small, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6 * q, ease: 'power3.out', stagger: 0.08 * q }, 0.5 * q);
  // una piccola onda di luce sul volto della persona
  if (useGL && heroShown) scan([i], rgb(THEMES[i ? 'red' : 'blue'].glow), 0.25, 1.2);
  gsap.delayedCall(0.05, () => $('.js-bio-x', card).focus({ preventScroll: true }));
}
function setupBios() {
  gsap.set('.hero__bio', { xPercent: -50 });
  // il testo in sovrimpressione sta fuori dalla hero pinnata (position: fixed su tutto lo schermo); ogni parola in una
  // maschera per farla salire da sotto la riga
  $$('.bio').forEach((card) => {
    document.body.append(card);
    $$('.bio__t, .bio__p', card).forEach((el) => {
      el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="bw"><span>${w}</span></span>`).join(' ');
    });
  });
  $$('.js-bio').forEach((b) => b.addEventListener('click', () => bioToggle(Number(b.dataset.who))));
  $$('.js-bio-x').forEach((x) => x.addEventListener('click', () => bioClose(true)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bioOpen >= 0) bioClose(true); });
  // tocco o click fuori dalla scheda: si chiude
  document.addEventListener('pointerdown', (e) => {
    if (bioOpen >= 0 && !e.target.closest('.js-bio')) bioClose();
  }, { capture: true });
}

/* ------------------------------------------------------------------ */
/* WOW: l'apertura                                                     */
/* ------------------------------------------------------------------ */
let op = null, opOn = false, opIntroTl = null;
// parole in due span (maschera e parola) per le entrate dal basso
function opSplit(el) {
  if (!el || el.dataset.split) return [];
  el.dataset.split = '1';
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  words.forEach((w, i) => {
    const o = document.createElement('span'); o.className = 'ow';
    const n = document.createElement('span'); n.className = 'owi'; n.textContent = w;
    o.appendChild(n); el.appendChild(o);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return $$('.owi', el);
}
// finito il caricamento: niente bottoni né presentazione. I busti sono già al centro, dietro l'apertura; il
// caricamento sfuma sul video che parte da solo
function enterWow() {
  current = 'blue';
  updateCopy('blue');
  presDone = true; heroShown = true;
  html.classList.add('pres-skipped', 'is-wow');
  if (useGL) { S.center = 1; S.full = 1; }
  // i nomi sotto i busti sono già composti: la timeline dello scroll li mostra dopo la rete
  showNames().progress(1);
  gsap.set('.hero__cue', { visibility: 'visible', autoAlpha: 1 });
  opSplit($('.op__t--1')); opSplit($('.op__t--2'));
  const anim = useGL && !reducedMotion;
  const opEl = $('.op');
  if (anim && opEl) {
    try { op = createOpening({ cv: $('.op__cv'), video: $('.op__vid'), isMobile }); } catch (e) { console.warn(e); op = null; }
  }
  if (!op && opEl) {
    // movimento ridotto o niente WebGL: l'apertura è un blocco fermo prima dei busti, col video (o il fotogramma)
    opEl.classList.add('is-static');
    $('.hero').before(opEl);
    const v = $('.op__vid');
    if (v && !reducedMotion) { v.loop = true; v.play().catch(() => {}); }
  }
  if (op) {
    opOn = true;
    gsap.ticker.add((tt) => { if (opOn) op.frame(tt); });
    window.addEventListener('resize', () => op.resize());
  }
  $('.js-op-next')?.addEventListener('click', () => { if (SNAP.on) snapGo(1); else window.scrollBy({ top: window.innerHeight, behavior: 'smooth' }); });
  gsap.to('.nav', { autoAlpha: 1, duration: 1, delay: 0.8, ease: 'power2.out' });
  gsap.to('.intro', { autoAlpha: 0, duration: 0.8, ease: 'power2.inOut', onComplete: unlock });
  if (op) op.play();
  opIntro();
}
// i primi due secondi: il video gira da solo, "Non basta essere belli." sale parola per parola, poi la freccia
function opIntro() {
  const w1 = $$('.op__t--1 .owi');
  if (reducedMotion || !op) { gsap.set(['.op__cue', ...w1], { autoAlpha: 1 }); return; }
  opIntroTl = gsap.timeline({ delay: 0.55 })
    .fromTo(w1, { yPercent: 115, autoAlpha: 0, filter: 'blur(10px)' }, { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 1.2, ease: 'expo.out', stagger: 0.1 })
    .fromTo('.op__cue', { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 1.2);
}

async function start() {
  html.classList.toggle('rm', reducedMotion);
  lenis = smoothScroll();
  if (lenis) lenis.stop();
  window.scrollTo(0, 0);
  if (!useGL) noWebGLFallback();

  mixer = setupMixer({ gsap, sfx, music: bgm, btn: $('.js-sound'), reducedMotion, isMobile });
  sfx.setupToggle($('.js-sound'), { onOpen: () => mixer && mixer.toggle() });
  sfx.tryAutoplay();
  const la = loadImage('media/loader-a.png');
  const lb = loadImage('media/loader-b.png');
  const fa = loadImage('media/face-a.png');
  const fb = loadImage('media/face-b.png');
  const fonts = document.fonts ? Promise.all(["300 1em 'Neue Helvena'", "400 1em 'Neue Helvena'", "700 1em 'Neue Helvena'"].map((f) => document.fonts.load(f))).then(() => document.fonts.ready) : Promise.resolve();
  // fase 1: avanzamento reale dei file (fino al 50%); fase 2: le mezze facce si compongono (50 → 100%, almeno 2,2 s)
  // il video dell'apertura entra nel caricamento (basta che possa partire; al massimo 8 s di attesa)
  const opv = $('.op__vid');
  if (opv) opv.src = (isMobile ? opv.dataset.srcM : opv.dataset.src) || opv.dataset.src;
  const vready = new Promise((res) => {
    if (!opv) { res(); return; }
    const ok = () => res();
    opv.addEventListener('canplaythrough', ok, { once: true });
    opv.addEventListener('error', ok, { once: true });
    setTimeout(ok, 8000);
    opv.load();
  });
  track([la, lb, fa, fb, fonts, vready]);
  const PH1 = 0.5;
  let built = 0; // istante in cui la scena è pronta

  gsap.to('.intro__half', { scaleX: 0.04, duration: 0.6, ease: 'power2.out' });
  const counter = () => {
    let goal = load.target * PH1;
    if (built) goal = PH1 + (1 - PH1) * (reducedMotion ? 1 : Math.min(1, (performance.now() - built) / 700));
    load.shown += (goal - load.shown) * 0.1;
    if (goal === 1 && load.shown > 0.996) load.shown = 1;
    count.textContent = String(Math.round(load.shown * 100));
    const rv = clamp01((load.shown - PH1) / (1 - PH1));
    people.forEach((p) => { p.u.uReveal.value = rv; });
    gsap.set('.intro__half', { scaleX: Math.max(0.04, load.shown) });
  };
  gsap.ticker.add(counter);

  const [ia, ib, ifa, ifb] = await Promise.all([la, lb, fa, fb, fonts, vready]);
  faceImgs = [ifa, ifb];
  if (useGL && ia && ib && ifa && ifb) {
    try { buildScene({ la: ia, lb: ib, fa: ifa, fb: ifb }); } catch (e) { console.warn(e); useGL = false; noWebGLFallback(); }
  } else if (useGL) { useGL = false; noWebGLFallback(); }
  built = performance.now();
  await new Promise((res) => { const iv = setInterval(() => { if (load.shown >= 1) { clearInterval(iv); res(); } }, 50); });
  // un attimo a 100%: le due facce si vedono intere prima che nascano i bottoni
  gsap.ticker.remove(counter);
  enterWow();
  idleScan();
  setupWorlds();
  setupBios();
  $('.js-switch').addEventListener('click', reopen);
  let hovered = null;
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('a, button, .pfc, .coc');
    if (el && el !== hovered && e.pointerType !== 'touch' && !el.matches('.js-pick')) { sfx.hover(); hoverFx(el); }
    hovered = el;
  });
  // su touch non c'è il passaggio: l'effetto parte al tocco; da tastiera, al focus
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') hoverFx(e.target.closest('a, button')); }, { passive: true });
  document.addEventListener('focusin', (e) => { if (e.target.matches('a, button') && e.target.matches(':focus-visible')) hoverFx(e.target); });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('a, button');
    if (el && !el.matches('.js-pick, .js-pb, .end__btn, .js-sound, .js-world, .mixer__opt')) sfx.click();
  });
  // ancore morbide con Lenis (freccia, nav, torna su)
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null || !lenis || document.body.classList.contains('is-locked')) return;
    e.preventDefault();
    if (SNAP.on) jumpTo(target === 0 ? 0 : snapAt(absTop(target)));
    else lenis.scrollTo(target, { duration: 1.6 });
  }));
}

start();

// scorciatoie di test: ?pick=blue|red preme il bottone appena compare; ?debug espone le facce e lo stato
const auto = new URLSearchParams(location.search).get('pick');
if (auto && THEMES[auto]) {
  const iv = setInterval(() => {
    const btn = $(`.js-pick[data-theme="${auto}"]`);
    if (btn && $('.intro__choice')?.style.visibility === 'visible' && gsap.getProperty(btn, 'scale') > 0.9) { clearInterval(iv); btn.click(); }
  }, 100);
}
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __glitch: faceGlitch, __people: people, __S: S, __P: P, __worlds: () => worlds, __faceRect: faceRect, __DEC: DEC, __HOLD: HOLD, __MOVE: MOVE, __bgm: bgm, __mixer: () => mixer, __SNAP: SNAP, __snapGo: snapGo, __lenis: lenis, __work: () => work });
