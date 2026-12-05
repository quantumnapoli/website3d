// The Pressure Surface — materia nera (ferrofluido) renderizzata da uno shader a tutto schermo.
// Pipeline: 1) simulazione d'onda ping-pong (RG = altezza, altezza precedente) a bassa risoluzione;
// 2) shader di visualizzazione che lancia un raggio dalla camera sul piano della materia, somma i campi di altezza
// (moto lento, onde simulate, rilievo del nome, punte di ferrofluido, creste, celle, frattura), calcola le normali
// e riflette uno "studio" procedurale. Le maschere organiche aprono la materia sul ritratto (cap. 02).
import * as THREE from 'three';
import { state, isMobile, reducedMotion } from './state.js';

const gsap = window.gsap;

const NOISE = /* glsl */`
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i), b = hash12(i + vec2(1, 0)), c = hash12(i + vec2(0, 1)), d = hash12(i + vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < OCT; i++) { v += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
// Voronoi: x = distanza dal seme, y = distanza dal bordo, z = id della cella
vec3 voronoi(vec2 x){
  vec2 n = floor(x), f = fract(x), mg, mr; float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 o = hash22(n + g);
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  float ed = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = mg + vec2(float(i), float(j)); vec2 o = hash22(n + g);
    vec2 r = g + o - f;
    if (dot(mr - r, mr - r) > 0.00001) ed = min(ed, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return vec3(sqrt(md), ed, hash12(n + mg));
}
`;

const VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const SIM_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec3 uF1; // xy uv, z forza
uniform float uR1;
uniform vec3 uF2;
uniform float uR2;
uniform float uDamp;
void main(){
  vec4 c = texture2D(uPrev, vUv);
  float h = c.r, hp = c.g;
  float s = texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).r + texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).r
          + texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).r + texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).r;
  float hn = (2.0 * h - hp + 0.42 * (s - 4.0 * h)) * uDamp;
  vec2 d1 = vUv - uF1.xy; hn += uF1.z * exp(-dot(d1, d1) / (uR1 * uR1));
  vec2 d2 = vUv - uF2.xy; hn += uF2.z * exp(-dot(d2, d2) / (uR2 * uR2));
  // bordo assorbente: niente riflessioni dai lati della simulazione
  float e = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x) * smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
  gl_FragColor = vec4(hn * mix(0.9, 1.0, e), h, 0.0, 1.0);
}
`;

const VIEW_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uCamPos, uCamTarget;
uniform float uFov;
uniform sampler2D uSim;
uniform float uSimHalf;
uniform float uSimTexel;
uniform sampler2D uText;
uniform vec4 uTextRect;
uniform float uTextAmp, uSquash, uTension;
uniform vec3 uPress;
uniform float uSpikes, uDensity, uFreq, uMode, uSwell;
uniform float uFracture, uReveal, uDark, uRed;
uniform float uLow, uMid, uHigh;
uniform vec3 uLight;
uniform sampler2D uPhoto;
uniform vec4 uPhotoMap; // scala xy, offset zw (copertura "cover")
uniform float uPhotoZoom;
uniform vec2 uPointer;  // schermo 0..1
uniform vec2 uCursor;   // piano xz
${NOISE}

const vec3 BONE = vec3(0.910, 0.902, 0.878);
const vec3 RED = vec3(1.0, 0.188, 0.157);
const vec3 CARBON = vec3(0.031);

float spikeCell(vec2 p){
  vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
  vec2 a = mod(p, r) - h, b = mod(p - h, r) - h;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  return pow(max(0.0, 1.0 - length(g) * 2.05), 1.35);
}

float textField(vec2 s){
  vec2 tu = (s - uTextRect.xy) / uTextRect.zw + 0.5;
  tu = (tu - 0.5) * vec2(1.0 - uSquash * 0.08, 1.0 + uSquash * 0.85) + 0.5;
  if (tu.x < 0.0 || tu.x > 1.0 || tu.y < 0.0 || tu.y > 1.0) return 0.0;
  vec2 st = vec2(tu.x, 1.0 - tu.y);
  return texture2D(uText, st, 1.2).r * 0.55 + texture2D(uText, st, 3.2).r * 0.45;
}

float heightAt(vec2 s, out float txt){
  float t = uTime;
  vec2 q = s * (0.38 + uFreq * 0.25);
  vec2 w = vec2(vnoise(q * 1.3 + vec2(t * 0.05, 1.7)), vnoise(q * 1.3 + vec2(3.1, -t * 0.04)));
  float sw = fbm(q + w * 0.9 + vec2(t * 0.035, -t * 0.025));
  float h = (sw - 0.5) * 0.5 * uSwell * (0.75 + uMid * 0.7);

  txt = textField(s);
  h += txt * uTextAmp * (0.42 + uLow * 0.08);

  // pressione: la materia cede sotto il dito, attorno le punte crescono
  vec2 dp = s - uPress.xy;
  float pr = dot(dp, dp);
  h -= uPress.z * 0.32 * exp(-pr / (0.18 + uPress.z * 0.25));
  float ring = exp(-pr / (0.5 + uPress.z * 1.6)) * uPress.z;

  // punte di ferrofluido: campo = base della release + bassi + pressione + tensione sul nome
  float field = uSpikes * (0.55 + uLow * 0.6) + ring * 1.4 + smoothstep(0.15, 0.6, txt) * uTension * 1.3;
  float dens = 4.5 + uDensity * 7.0;
  if (field > 0.001) h += spikeCell(s * dens) * field * 0.26 / (0.7 + uDensity);

  // creste (release a "solchi")
  float wRid = clamp(1.0 - abs(uMode - 2.0), 0.0, 1.0);
  if (wRid > 0.0) h += wRid * 0.09 * pow(abs(sin(s.x * (3.0 + uFreq * 9.0) + fbm(s * 0.9 + t * 0.1) * 4.0 - t * 0.6)), 3.0);
  // celle (release a "tessere") e frattura del cap. 04
  float wCell = clamp(1.0 - abs(uMode - 3.0), 0.0, 1.0);
  float fr = max(wCell * 0.55, uFracture);
  if (fr > 0.001) {
    vec3 v = voronoi(s * (1.6 + uDensity * 1.2));
    h += fr * ((v.z - 0.5) * 0.28 - smoothstep(0.06, 0.0, v.y) * 0.18);
  }
  return h;
}

vec3 env(vec3 r, vec3 L){
  float sky = smoothstep(-0.1, 1.0, r.y);
  vec3 c = CARBON * 0.6 + vec3(0.016) * sky;
  // key: softbox rettangolare che segue la luce
  float k = max(dot(r, L), 0.0);
  c += BONE * (pow(k, 60.0) * 2.2 + pow(k, 8.0) * 0.12);
  // strisce verticali dello studio (riflessi lunghi sul liquido)
  float a = atan(r.x, -r.z);
  float strips = smoothstep(0.035, 0.0, abs(fract(a * 0.95 + 0.1) - 0.5) - 0.03) * smoothstep(0.05, 0.5, r.y) * smoothstep(1.0, 0.7, r.y);
  c += BONE * strips * 0.16;
  // orizzonte rosso: solo quando c'è energia
  c += RED * smoothstep(0.14, 0.0, abs(r.y - 0.03)) * uRed * 0.55;
  return c;
}

void main(){
  float aspect = uRes.x / uRes.y;
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 fw = normalize(uCamTarget - uCamPos);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(rt, fw);
  float tf = tan(radians(uFov) * 0.5);
  vec3 dir = normalize(fw + ndc.x * aspect * tf * rt + ndc.y * tf * up);

  vec3 col = CARBON;
  float txt = 0.0;
  vec3 n = vec3(0.0, 1.0, 0.0);
  float tHit = 1e4;
  if (dir.y < -0.0001) {
    tHit = -uCamPos.y / dir.y;
    vec3 p = uCamPos + dir * tHit;
    vec2 s = p.xz;
    float eps = 0.008 + tHit * 0.0012;
    float t0, t1, t2;
    float h0 = heightAt(s, t0);
    float hx = heightAt(s + vec2(eps, 0.0), t1);
    float hz = heightAt(s + vec2(0.0, eps), t2);
    txt = t0;
    vec2 su = s / (2.0 * uSimHalf) + 0.5;
    float edge = smoothstep(0.0, 0.1, su.x) * smoothstep(1.0, 0.9, su.x) * smoothstep(0.0, 0.1, su.y) * smoothstep(1.0, 0.9, su.y);
    float tx = uSimTexel * 1.5;
    float hs = texture2D(uSim, su).r * edge;
    vec2 gs = vec2(texture2D(uSim, su + vec2(tx, 0.0)).r - texture2D(uSim, su - vec2(tx, 0.0)).r,
                   texture2D(uSim, su + vec2(0.0, tx)).r - texture2D(uSim, su - vec2(0.0, tx)).r) * edge / (2.0 * tx * 2.0 * uSimHalf);
    h0 += hs;
    n = normalize(vec3((h0 - hs - hx) / eps - gs.x, 1.0, (h0 - hs - hz) / eps - gs.y));
    vec3 v = normalize(uCamPos - p);
    vec3 L = normalize(uLight);
    vec3 r = reflect(-v, n);
    float ndv = max(dot(n, v), 0.0);
    float fres = 0.07 + 0.93 * pow(1.0 - ndv, 5.0);
    // luce radente per leggere il rilievo + riflessione dello studio
    float rake = max(dot(n, normalize(vec3(-0.75, 0.42, -0.35))), 0.0);
    col = CARBON + BONE * pow(rake, 3.0) * 0.05;
    col += env(r, L) * (0.35 + fres * 1.6);
    col += BONE * (1.0 - smoothstep(0.0, 0.1, abs(t0 - 0.42))) * 0.065 * uTextAmp;
    // dettagli luminosi: alte frequenze → scintille sulle creste
    float spark = pow(max(dot(r, L), 0.0), 380.0) * (0.6 + uHigh * 3.0);
    col += BONE * spark * (0.4 + h0 * 1.2);
    // cursore: un alone di luce che sfiora la materia
    vec2 dc = s - uCursor;
    col += BONE * pow(max(dot(r, normalize(vec3(-dc.x, 0.9, -dc.y))), 0.0), 90.0) * exp(-dot(dc, dc) * 1.5) * 0.5;
    // pressione: il segnale rosso nasce solo nel punto premuto
    vec2 dp = s - uPress.xy;
    col += RED * uPress.z * exp(-dot(dp, dp) * 3.0) * pow(1.0 - ndv, 2.0) * 0.6;

    // frattura → coordinate: crepe che si accendono, poi la materia si riduce a un campo di punti
    if (uFracture > 0.001) {
      vec3 vr = voronoi(s * 2.2);
      col += RED * smoothstep(0.025, 0.0, vr.y) * smoothstep(0.0, 0.4, uFracture) * smoothstep(1.0, 0.6, uFracture) * 0.8;
      vec2 g = fract(s * 7.0) - 0.5;
      float dotm = smoothstep(0.09 + h0 * 0.12, 0.05 + h0 * 0.12, length(g));
      float k = smoothstep(0.55, 0.95, uFracture);
      col = mix(col, CARBON + BONE * dotm * (0.18 + max(h0, 0.0) * 1.2), k);
    }
    // nebbia: la materia si perde nel nero
    col = mix(col, CARBON, smoothstep(6.0, 15.0, tHit));
  }

  // apertura organica sul ritratto (cap. 02): soglia di noise + spinta del puntatore, con il menisco luminoso sul bordo
  if (uReveal > 0.001) {
    vec2 sp = vec2(vUv.x * aspect, vUv.y);
    vec2 pd = (vUv - uPointer) * vec2(aspect, 1.0);
    float m = fbm(sp * 2.1 + vec2(uTime * 0.04, -uTime * 0.03)) * 0.9 + exp(-dot(pd, pd) * 6.0) * 0.35;
    float th = mix(1.25, -0.35, uReveal);
    float e = m - th;
    float mask = smoothstep(0.0, 0.035, e);
    vec2 puv = (vUv - 0.5) / uPhotoZoom + 0.5;
    puv = puv * uPhotoMap.xy + uPhotoMap.zw + n.xz * 0.012 * (1.0 - mask);
    vec3 ph = texture2D(uPhoto, puv).rgb;
    float lum = dot(ph, vec3(0.299, 0.587, 0.114));
    ph = mix(vec3(lum), ph, 0.18) * vec3(1.0, 0.985, 0.96);
    col = mix(col, ph, mask);
    col += BONE * exp(-e * e * 2200.0) * 0.55 * (1.0 - smoothstep(0.9, 1.0, uReveal));
  }

  // grana e vignettatura editoriali
  float gr = hash12(vUv * uRes + fract(uTime * 7.0) * 100.0) - 0.5;
  col += gr * 0.022;
  vec2 vg = vUv - 0.5;
  col *= 1.0 - dot(vg, vg) * 0.55;
  col *= 1.0 - uDark;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

/** Testo del nome come mappa d'altezza (bianco su nero, con mipmap per il profilo morbido della membrana). */
function makeTextTexture(lines) {
  const W = 2048, H = 1024;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  const lh = H / lines.length;
  lines.forEach((line, i) => {
    let size = lh * 1.02;
    ctx.font = `400 ${size}px Anton, Impact, sans-serif`;
    const w = ctx.measureText(line).width;
    // ogni riga occupa tutta la larghezza: giustificata, come una lastra
    const sx = (W * 0.98) / w;
    ctx.save();
    ctx.translate(W * 0.01, lh * (i + 1) - lh * 0.06);
    ctx.scale(sx, 1);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Composizione tipografica usata finché non arrivano le foto ufficiali: le coordinate dell'origine. */
export function makeOriginPlate(w = 1600, h = 1000) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e8e6e0'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#080808';
  const big = Math.min(w * 0.24, h * 0.42);
  ctx.font = `400 ${big}px Anton, Impact, sans-serif`;
  ctx.textBaseline = 'top';
  const word = 'SCAMPIA';
  const ww = ctx.measureText(word).width;
  ctx.save(); ctx.translate(w * 0.14, h * 0.16); ctx.scale((w * 0.72) / ww, 1); ctx.fillText(word, 0, 0); ctx.restore();
  ctx.font = `500 ${Math.round(h * 0.045)}px "JetBrains Mono", monospace`;
  ctx.fillText('40°53′59″N   14°14′19″E', w * 0.14, h * 0.66);
  ctx.fillText('NAPOLI — ORIGINE', w * 0.14, h * 0.72);
  ctx.fillStyle = '#ff3028';
  ctx.fillRect(w * 0.14 + h * 0.62, h * 0.665, h * 0.045, h * 0.045);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, w, h };
}

export function createSurface(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  // shader a tutto schermo: risoluzione interna ridotta (la grana e la morbidezza del liquido la nascondono)
  const devDpr = window.devicePixelRatio || 1;
  let dpr = isMobile ? Math.min(1, Math.max(0.75, devDpr * 0.5)) : Math.min(1.2, Math.max(0.8, devDpr * 0.65));
  if (state.quality < 2) dpr = Math.min(dpr, 0.8);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x080808, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const quad = new THREE.PlaneGeometry(2, 2);
  const ortho = new THREE.Camera();

  // --- simulazione ---
  const SIM = isMobile ? 192 : 256;
  const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
  let rtA = new THREE.WebGLRenderTarget(SIM, SIM, rtOpts);
  let rtB = new THREE.WebGLRenderTarget(SIM, SIM, rtOpts);
  const simMat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: SIM_FRAG,
    uniforms: {
      uPrev: { value: null }, uTexel: { value: new THREE.Vector2(1 / SIM, 1 / SIM) },
      uF1: { value: new THREE.Vector3(0.5, 0.5, 0) }, uR1: { value: 0.03 },
      uF2: { value: new THREE.Vector3(0.5, 0.5, 0) }, uR2: { value: 0.05 },
      uDamp: { value: 0.988 },
    },
  });
  const simScene = new THREE.Scene();
  const simMesh = new THREE.Mesh(quad, simMat); simMesh.frustumCulled = false; simScene.add(simMesh);

  // --- visualizzazione ---
  const SIM_HALF = 4.2;
  const octaves = state.quality >= 2 ? 4 : 3;
  const viewMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: VIEW_FRAG.replace(/OCT/g, String(octaves)),
    uniforms: {
      uRes: { value: new THREE.Vector2() }, uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() }, uCamTarget: { value: new THREE.Vector3() }, uFov: { value: 38 },
      uSim: { value: rtA.texture }, uSimHalf: { value: SIM_HALF }, uSimTexel: { value: 1 / SIM },
      uText: { value: null }, uTextRect: { value: new THREE.Vector4(0, 0, 6, 3) },
      uTextAmp: { value: 1 }, uSquash: { value: 0 }, uTension: { value: 0 },
      uPress: { value: new THREE.Vector3(0, 0, 0) },
      uSpikes: { value: 0 }, uDensity: { value: 0.4 }, uFreq: { value: 0.4 }, uMode: { value: 0 }, uSwell: { value: 1 },
      uFracture: { value: 0 }, uReveal: { value: 0 }, uDark: { value: 0 }, uRed: { value: 0 },
      uLow: { value: 0 }, uMid: { value: 0 }, uHigh: { value: 0 },
      uLight: { value: new THREE.Vector3(-0.3, 0.8, -0.5) },
      uPhoto: { value: null }, uPhotoMap: { value: new THREE.Vector4(1, 1, 0, 0) }, uPhotoZoom: { value: 1 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) }, uCursor: { value: new THREE.Vector2(99, 99) },
    },
    depthTest: false, depthWrite: false,
  });
  const viewScene = new THREE.Scene();
  const viewMesh = new THREE.Mesh(quad, viewMat); viewMesh.frustumCulled = false; viewScene.add(viewMesh);
  const U = viewMat.uniforms;

  // --- testo e foto ---
  let textLines = null;
  function setText(lines) {
    if (U.uText.value) U.uText.value.dispose();
    textLines = lines;
    U.uText.value = makeTextTexture(lines);
    layout();
  }

  let photoAspect = 1.6;
  function setPhoto(tex, aspect) { U.uPhoto.value = tex; photoAspect = aspect; coverMap(); }
  function coverMap() {
    const sa = window.innerWidth / window.innerHeight;
    // uv schermo → uv immagine in modalità "cover"
    if (sa > photoAspect) U.uPhotoMap.value.set(1, photoAspect / sa, 0, (1 - photoAspect / sa) * 0.62);
    else U.uPhotoMap.value.set(sa / photoAspect, 1, (1 - sa / photoAspect) * 0.5, 0);
  }

  // --- layout: il nome occupa la larghezza visibile, con taglio asimmetrico su desktop ---
  const tmp = { fw: new THREE.Vector3(), rt: new THREE.Vector3(), up: new THREE.Vector3(), d: new THREE.Vector3() };
  function visibleWidthAtTarget() {
    const c = state.cam;
    const dist = Math.hypot(c.x - c.tx, c.y - c.ty, c.z - c.tz);
    return 2 * Math.tan((c.fov * Math.PI) / 360) * dist * (window.innerWidth / window.innerHeight);
  }
  let textBase = { cx: 0, cz: 0, w: 6, h: 3 };
  function layout() {
    const aspect = window.innerWidth / window.innerHeight;
    const vw = 2 * Math.tan((38 * Math.PI) / 360) * Math.hypot(0, 5.2, 2.25) * aspect; // larghezza all'inquadratura della hero
    const portrait = aspect < 0.9;
    const w = portrait ? vw * 0.9 : Math.min(vw * 0.86, 7.2);
    const h = w * 0.5 * (portrait ? 1.7 : 0.92);
    const cx = portrait ? 0 : -vw * 0.04;
    const cz = portrait ? -0.1 : 0.05;
    textBase = { cx, cz, w, h };
    U.uTextRect.value.set(cx, cz, w, h);
    coverMap();
  }

  // --- proiezione schermo → piano (stessa matematica dello shader) ---
  function screenToPlane(px, py) {
    const c = state.cam;
    const aspect = window.innerWidth / window.innerHeight;
    const nx = (px / window.innerWidth) * 2 - 1;
    const ny = -((py / window.innerHeight) * 2 - 1);
    tmp.fw.set(c.tx - c.x, c.ty - c.y, c.tz - c.z).normalize();
    tmp.rt.crossVectors(tmp.fw, new THREE.Vector3(0, 1, 0)).normalize();
    tmp.up.crossVectors(tmp.rt, tmp.fw);
    const tf = Math.tan((c.fov * Math.PI) / 360);
    tmp.d.copy(tmp.fw).addScaledVector(tmp.rt, nx * aspect * tf).addScaledVector(tmp.up, ny * tf).normalize();
    if (tmp.d.y > -1e-4) return null;
    const t = -c.y / tmp.d.y;
    return { x: c.x + tmp.d.x * t, z: c.z + tmp.d.z * t };
  }

  // --- puntatore ---
  const ptr = { x: window.innerWidth / 2, y: window.innerHeight / 2, px: 0, pz: 0, lastPx: null, lastPz: null, speed: 0, active: false };
  window.addEventListener('pointermove', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true;
  }, { passive: true });
  window.addEventListener('pointerleave', () => { ptr.active = false; });

  // --- impulsi esterni (rilascio della pressione, colpi di cassa) ---
  const pendingImpulses = [];
  function impulse(x, z, strength, radius = 0.05) {
    pendingImpulses.push({ u: x / (2 * SIM_HALF) + 0.5, v: z / (2 * SIM_HALF) + 0.5, f: strength, r: radius });
  }

  function step() {
    // forza 1: il puntatore che scorre sulla materia (la spinge in basso, in proporzione alla velocità)
    let f1 = 0, u1 = 0.5, v1 = 0.5;
    const hit = ptr.active ? screenToPlane(ptr.x, ptr.y) : null;
    if (hit) {
      U.uCursor.value.set(hit.x, hit.z);
      if (ptr.lastPx !== null) {
        const sp = Math.hypot(hit.x - ptr.lastPx, hit.z - ptr.lastPz);
        ptr.speed += (sp - ptr.speed) * 0.35;
      }
      ptr.lastPx = hit.x; ptr.lastPz = hit.z;
      f1 = -Math.min(ptr.speed * 0.5, 0.045);
      u1 = hit.x / (2 * SIM_HALF) + 0.5; v1 = hit.z / (2 * SIM_HALF) + 0.5;
    } else {
      U.uCursor.value.set(99, 99);
    }
    // pressione mantenuta: respiro continuo del punto premuto
    if (state.pressActive && state.press > 0.02) {
      f1 += 0; // la depressione è analitica nello shader; qui solo un tremito che irradia
      const wob = Math.sin(performance.now() * 0.018) * 0.004 * state.press;
      pendingImpulses.push({ u: state.pressAt.x / (2 * SIM_HALF) + 0.5, v: state.pressAt.z / (2 * SIM_HALF) + 0.5, f: wob, r: 0.04 + state.press * 0.03 });
    }
    simMat.uniforms.uF1.value.set(u1, v1, f1);
    simMat.uniforms.uR1.value = 0.022;
    const imp = pendingImpulses.shift();
    if (imp) { simMat.uniforms.uF2.value.set(imp.u, imp.v, imp.f); simMat.uniforms.uR2.value = imp.r; }
    else simMat.uniforms.uF2.value.z = 0;

    simMat.uniforms.uPrev.value = rtA.texture;
    renderer.setRenderTarget(rtB);
    renderer.render(simScene, ortho);
    renderer.setRenderTarget(null);
    const t = rtA; rtA = rtB; rtB = t;
  }

  // --- qualità adattiva ---
  let acc = 0, frames = 0, slowWindows = 0;
  function adapt(dt) {
    acc += dt; frames++;
    if (acc < 1.5) return;
    const avg = acc / frames;
    acc = 0; frames = 0;
    if (avg > 1 / 40) slowWindows++; else slowWindows = 0;
    if (slowWindows >= 2 && dpr > 0.5) {
      dpr = Math.max(0.5, dpr - 0.15);
      renderer.setPixelRatio(dpr);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      U.uRes.value.set(window.innerWidth * dpr, window.innerHeight * dpr);
      slowWindows = 0;
    }
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    U.uRes.value.set(window.innerWidth * dpr, window.innerHeight * dpr);
    layout();
  }
  window.addEventListener('resize', resize);
  resize();

  let time = 0;
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; });

  function frame(dt) {
    if (!running) return;
    const visible = state.surfaceOpacity > 0.01;
    canvas.style.opacity = String(state.surfaceOpacity);
    canvas.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;
    time += dt * (reducedMotion ? 0.25 : 1);
    adapt(dt);

    if (!reducedMotion) { step(); if (state.quality >= 2) step(); }
    const c = state.cam;
    U.uTime.value = time;
    U.uCamPos.value.set(c.x, c.y, c.z);
    U.uCamTarget.value.set(c.tx, c.ty, c.tz);
    U.uFov.value = c.fov;
    U.uTextAmp.value = state.textAmp * (1 + state.low * 0.12);
    U.uSquash.value = state.textSquash;
    U.uTension.value = state.tension;
    U.uPress.value.set(state.pressAt.x, state.pressAt.z, state.press);
    U.uSpikes.value = state.spikesBase;
    U.uDensity.value = state.density;
    U.uFreq.value = state.freq;
    U.uMode.value = state.mode;
    U.uSwell.value = state.swell;
    U.uFracture.value = state.fracture;
    U.uReveal.value = state.reveal;
    U.uDark.value = state.dark;
    U.uLow.value = state.low; U.uMid.value = state.mid; U.uHigh.value = state.high;
    U.uRed.value = Math.min(1, state.press * 0.9 + state.beat * 0.12 * state.pulse);
    U.uPointer.value.set(ptr.x / window.innerWidth, 1 - ptr.y / window.innerHeight);
    // la luce segue il puntatore: illuminazione dinamica
    const lx = (ptr.x / window.innerWidth - 0.5) * 1.4;
    const lz = (ptr.y / window.innerHeight - 0.5) * 1.2 - 0.4;
    U.uLight.value.lerp(new THREE.Vector3(lx, 0.85, lz), 0.05);
    renderer.render(viewScene, ortho);
  }

  return { renderer, frame, setText, setPhoto, impulse, screenToPlane, layout, textBase: () => textBase, uniforms: U, simHalf: SIM_HALF, visibleWidthAtTarget };
}
