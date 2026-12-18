// Two Buttons Lab, 04 Vinile: un giradischi da studio in 3D, tutto procedurale.
// - Disco: uno shader disegna i solchi concentrici (con anti-aliasing analitico), le pause tra le tracce
//   e il riflesso anisotropo a ventaglio. Il riflesso dipende solo dalla posizione nel mondo, quindi resta fermo
//   mentre il disco gira, come succede davvero.
// - Etichetta: canvas con il testo del visitatore al centro e lungo la circonferenza.
// - Piatto: alluminio con i puntini stroboscopici; la lampada arancio li "ferma" solo quando la velocità è giusta.
// - Scratch: il disco segue l'angolo del puntatore, poi il motore lo riporta a 33 giri con inerzia.
// - Suono: un loop di batteria e basso sintetizzato in codice (nessun file audio), letto da un AudioWorklet
//   alla velocità del disco, anche al contrario.
import {
  THREE, gsap, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion,
} from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

const DEBUG = new URLSearchParams(location.search).has('debug'); // prima di initLab, che riscrive l'indirizzo
const lab = initLab({ id: '04', dark: true, hint: 'Trascina il disco per scratchare. Scrivi un nome: finisce sull’etichetta.' });

const OMEGA0 = -(Math.PI * 2 * (100 / 3)) / 60; // 33⅓ giri al minuto, senso orario visto dall'alto
const LABEL_R = 0.335; // raggio dell'etichetta (disco = 1)
const LABEL_RED = '#d8432c';
const LABEL_INK = '#f4ead6';

/* ------------------------------------------------------------------ */
/* Manifesto sullo sfondo (DOM) e fallback                             */
/* ------------------------------------------------------------------ */
const posterEl = document.querySelector('.js-poster');
function layoutPoster() {
  const f = lab.font;
  const raw = f.upper ? lab.text.toUpperCase() : lab.text;
  const w = window.innerWidth, h = window.innerHeight;
  const portrait = h > w * 1.1;
  // in verticale una parola per riga, in orizzontale al massimo due righe
  let lines = raw.split(/\s+/).filter(Boolean);
  if (!portrait && lines.length > 1 && raw.length <= 14) lines = [raw];
  else if (!portrait && lines.length > 2) {
    const half = raw.length / 2; let acc = 0, cut = 1;
    for (let i = 0; i < lines.length; i++) { acc += lines[i].length + 1; if (acc >= half) { cut = i + 1; break; } }
    lines = [lines.slice(0, cut).join(' '), lines.slice(cut).join(' ')].filter(Boolean);
  }
  const c = document.createElement('canvas').getContext('2d');
  c.font = lab.cssFont(100);
  const widest = Math.max(...lines.map((l) => c.measureText(l).width), 1);
  const lh = f.lh * 1.02;
  // in verticale il manifesto gira di 90°: la scritta corre lungo tutta l'altezza, sopra e sotto il giradischi
  const availW = portrait ? h * 0.94 : w * 0.97, availH = portrait ? w * 1.0 : h * 0.96;
  const size = Math.min(availW / widest * 100, availH / (lines.length * lh) * 100);
  posterEl.style.setProperty('--rot', portrait ? '-90deg' : '0deg');
  posterEl.textContent = lines.join('\n');
  Object.assign(posterEl.style, {
    fontFamily: `"${f.family}"`, fontWeight: f.weight, fontStyle: f.style,
    fontSize: `${size}px`, lineHeight: lh,
  });
  const still = document.querySelector('.js-still-label');
  if (still) still.textContent = lab.text;
}

/* ------------------------------------------------------------------ */
/* Etichetta: canvas                                                    */
/* ------------------------------------------------------------------ */
function drawLabel(size = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const R = size / 2;
  g.translate(R, R);
  // carta colorata con una grana leggera
  g.fillStyle = LABEL_RED;
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  const grain = g.createImageData(size, size);
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = Math.random() * 255;
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v; grain.data[i + 3] = 10;
  }
  const gc = document.createElement('canvas'); gc.width = gc.height = size;
  gc.getContext('2d').putImageData(grain, 0, 0);
  g.save(); g.globalCompositeOperation = 'overlay'; g.drawImage(gc, -R, -R); g.restore();
  // leggera vignettatura di stampa verso il bordo
  const vg = g.createRadialGradient(0, 0, R * 0.55, 0, 0, R);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,10,0,.22)');
  g.fillStyle = vg; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();

  g.strokeStyle = LABEL_INK; g.fillStyle = LABEL_INK;
  // filetti
  g.globalAlpha = 0.9; g.lineWidth = size * 0.0022;
  g.beginPath(); g.arc(0, 0, R * 0.955, 0, Math.PI * 2); g.stroke();
  g.lineWidth = size * 0.0012;
  g.beginPath(); g.arc(0, 0, R * 0.77, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = 1;

  // testo lungo la circonferenza, ripetuto fino a chiudere il giro
  const f = lab.font;
  const name = (f.upper ? lab.text.toUpperCase() : lab.text.toUpperCase());
  const ring = `${name}  ·  TWO BUTTONS LAB  ·  LATO A  ·  33⅓ GIRI  ·  `;
  const ringPx = size * 0.034;
  g.font = `700 ${ringPx}px "Gatega", system-ui, sans-serif`;
  const rr = R * 0.865;
  const track = ringPx * 0.16;
  const unitW = [...ring].reduce((s, ch) => s + g.measureText(ch).width + track, 0);
  const circ = Math.PI * 2 * rr;
  const reps = Math.max(1, Math.floor(circ / unitW));
  const stretch = circ / (unitW * reps); // chiude il giro senza buchi
  let a = -Math.PI / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let k = 0; k < reps; k++) {
    for (const ch of ring) {
      const cw = (g.measureText(ch).width + track) * stretch;
      a += cw / rr / 2;
      g.save(); g.rotate(a); g.translate(0, -rr); g.fillText(ch, 0, 0); g.restore();
      a += cw / rr / 2;
    }
  }

  // il nome sopra il foro, nel carattere scelto, il più grande possibile nella metà alta dell'etichetta
  const info = lab.textCanvas({ maxW: R * 1.28, maxH: R * 0.4, color: LABEL_INK, scale: 1, pad: 0.04 });
  const tw = info.canvas.width, th = info.canvas.height;
  g.drawImage(info.canvas, -tw / 2, -R * 0.33 - th / 2);
  // diciture tecniche ai lati del foro e in basso
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${size * 0.026}px "Gatega", system-ui, sans-serif`;
  g.fillText('LATO A', -R * 0.42, 0);
  g.fillText('33⅓', R * 0.42, 0);
  g.font = `400 ${size * 0.019}px "Gatega", system-ui, sans-serif`;
  g.globalAlpha = 0.85;
  g.fillText('GIRI', R * 0.42, size * 0.026);
  g.fillText('STEREO', -R * 0.42, size * 0.026);
  g.globalAlpha = 1;
  g.font = `700 ${size * 0.022}px "Gatega", system-ui, sans-serif`;
  g.fillText('TWO BUTTONS LAB', 0, R * 0.36);
  // marchio del lab: due punti, come il logo
  g.beginPath(); g.arc(-size * 0.014, R * 0.5, size * 0.009, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.55; g.beginPath(); g.arc(size * 0.006, R * 0.5, size * 0.009, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  // foro centrale
  g.fillStyle = '#050505';
  g.beginPath(); g.arc(0, 0, R * 0.072, 0, Math.PI * 2); g.fill();
  return c;
}

/* ------------------------------------------------------------------ */
/* Shader del disco                                                    */
/* ------------------------------------------------------------------ */
const DISC_VERT = /* glsl */`
  varying vec2 vLocal;
  varying vec3 vWorld;
  void main() {
    vLocal = position.xy;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const DISC_FRAG = /* glsl */`
  uniform sampler2D uLabel;
  uniform vec3 uCenter;
  uniform float uLabelR;
  uniform vec3 uL1; uniform vec3 uC1;
  uniform vec3 uL2; uniform vec3 uC2;
  uniform float uSeed;
  varying vec2 vLocal;
  varying vec3 vWorld;

  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float noise1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // righe concentriche a frequenza k (cicli per unità di raggio) con anti-aliasing: oltre il pixel si spengono
  float rings(float r, float k, float dr) {
    float fade = clamp(1.0 - dr * k * 1.4, 0.0, 1.0);
    return 0.5 + 0.5 * sin(r * k * 6.2831853) * fade;
  }

  void main() {
    float r = length(vLocal);
    float dr = max(fwidth(r), 1e-5);
    vec3 N = vec3(0.0, 1.0, 0.0);
    vec3 V = normalize(cameraPosition - vWorld);
    vec2 rel = vWorld.xz - uCenter.xz;
    float rw = max(length(rel), 1e-4);
    vec3 T = vec3(-rel.y, 0.0, rel.x) / rw;   // tangente circolare: la direzione dei solchi
    vec3 col;

    if (r < uLabelR) {
      // etichetta di carta, ruota con il disco
      vec3 lab = texture2D(uLabel, vLocal / (2.0 * uLabelR) + 0.5).rgb;
      float d1 = max(dot(N, uL1), 0.0), d2 = max(dot(N, uL2), 0.0);
      vec3 H = normalize(uL1 + V);
      float sheen = pow(max(dot(N, H), 0.0), 18.0) * 0.06;
      col = lab * (0.16 + d1 * uC1 * 0.75 + d2 * uC2 * 0.4) + sheen * uC1;
      // leggera ombra dove l'etichetta incontra il vinile
      col *= mix(0.82, 1.0, smoothstep(uLabelR, uLabelR - 0.02, r));
    } else {
      // zone: bordo liscio, solchi, pause tra le tracce, solco finale
      float grooved = smoothstep(0.975, 0.965, r) * smoothstep(0.392, 0.402, r);
      float gaps = 0.0;
      for (int i = 0; i < 5; i++) {
        float gr = 0.47 + float(i) * 0.098 + (hash(uSeed + float(i)) - 0.5) * 0.04;
        gaps += 1.0 - smoothstep(0.0018, 0.0018 + dr * 1.5, abs(r - gr));
      }
      grooved *= 1.0 - clamp(gaps, 0.0, 1.0) * 0.92;
      // "volume" del brano: fasce più chiare e più scure lungo il raggio
      float loud = 0.55 + 0.45 * noise1(r * 46.0 + uSeed * 7.0);
      loud *= 0.8 + 0.2 * noise1(r * 180.0 + uSeed);
      // micro-righe dei solchi, spente dove sarebbero più fini del pixel
      float micro = rings(r, 37.0, dr) * 0.15 + rings(r, 97.0, dr) * 0.35 + rings(r, 251.0, dr) * 0.5;
      float groove = grooved * loud * mix(0.7, 1.1, micro);

      col = vec3(0.006);
      // riflesso anisotropo: alto dove la metà (L+V) è perpendicolare ai solchi -> un ventaglio radiale fermo
      for (int k = 0; k < 2; k++) {
        vec3 L = k == 0 ? uL1 : uL2;
        vec3 C = k == 0 ? uC1 : uC2;
        vec3 H = normalize(L + V);
        float th = dot(T, H);
        float s = sqrt(max(1.0 - th * th, 0.0));
        float wide = pow(s, 150.0), core = pow(s, 1600.0);
        float aniso = (wide * 0.3 + core * 1.5) * groove * (k == 0 ? 1.0 : 0.6);
        // parti lisce: specchio scuro, riflesso piccolo e netto
        float mirror = pow(max(dot(N, H), 0.0), 900.0) * 3.0 * (1.0 - grooved);
        float gloss = pow(max(dot(N, H), 0.0), 60.0) * 0.05;
        col += C * (aniso * 0.55 + mirror + gloss);
      }
      // polvere nei solchi: puntini che girano con il disco e brillano nel riflesso
      vec2 pg = vec2(atan(vLocal.y, vLocal.x) * 140.0, r * 260.0);
      float sp = step(0.9985, hash2(floor(pg) + uSeed));
      col += sp * 0.08 * grooved;
      // spigolo esterno arrotondato
      col += smoothstep(0.985, 1.0, r) * 0.05;
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* ------------------------------------------------------------------ */
/* Texture del bordo del piatto: puntini stroboscopici                 */
/* ------------------------------------------------------------------ */
const STROBE_ROWS = [180, 183, 186, 189];
function strobeTexture() {
  const W = 4096, H = 160;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // alluminio spazzolato in orizzontale
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#b9bcc0'); grd.addColorStop(0.5, '#9a9ea3'); grd.addColorStop(1, '#7b7f84');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`;
    g.fillRect(0, Math.random() * H, W, 1);
  }
  // quattro file di puntini in rilievo
  STROBE_ROWS.forEach((n, row) => {
    const y = H * (0.2 + row * 0.2);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (W / n);
      const rg = g.createRadialGradient(x - 2, y - 2, 0, x, y, 9);
      rg.addColorStop(0, '#f2f3f5'); rg.addColorStop(0.55, '#c9cbcf'); rg.addColorStop(1, 'rgba(60,62,66,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/* ------------------------------------------------------------------ */
/* Ambiente da studio (per i riflessi dei metalli)                      */
/* ------------------------------------------------------------------ */
function studioEnvironment(renderer) {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0c0c0e, side: THREE.BackSide }));
  env.add(room);
  const box = (w, h, x, y, z, c, s) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(s), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  box(9, 6, -4, 10, -3, 0xffffff, 5);   // softbox grande in alto a sinistra
  box(2, 12, 9, 4, 2, 0xffe2c0, 2.2);   // striscia calda a destra
  box(14, 1.2, 0, 3, -10, 0xdfe8ff, 1.5); // linea fredda sul fondo
  box(6, 3, 2, 8, 8, 0xffffff, 0.8);    // riempimento frontale
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.02);
  pm.dispose();
  return rt.texture;
}

/* ------------------------------------------------------------------ */
/* Audio: loop sintetizzato + lettore a velocità variabile             */
/* ------------------------------------------------------------------ */
function synthLoop(sr) {
  const BPM = 94, step = 60 / BPM / 4, steps = 32;
  const len = Math.round(step * steps * sr);
  const out = new Float32Array(len);
  const add = (t0, dur, fn) => {
    const s0 = Math.round(t0 * sr), n = Math.round(dur * sr);
    for (let i = 0; i < n; i++) out[(s0 + i) % len] += fn(i / sr);
  };
  const swing = (s) => s * step + (s % 2 ? step * 0.16 : 0);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const noise = new Float32Array(sr); for (let i = 0; i < sr; i++) noise[i] = rnd() * 2 - 1;
  // cassa: sinusoide che scende di tono + click
  [0, 7, 10, 16, 22, 26, 29].forEach((s) => {
    const v = s === 0 || s === 16 ? 1 : 0.8;
    let ph = 0;
    add(swing(s), 0.5, (t) => {
      const f = 46 + 105 * Math.exp(-t * 30);
      ph += (2 * Math.PI * f) / sr;
      return v * (Math.sin(ph) * Math.exp(-t * 6.5) * 0.95 + noise[(t * sr) | 0] * Math.exp(-t * 900) * 0.25);
    });
  });
  // rullante sul 2 e sul 4: rumore filtrato + corpo
  [4, 12, 20, 28].forEach((s) => {
    let lp = 0, prev = 0;
    add(swing(s), 0.35, (t) => {
      const n = noise[((t * sr) | 0) + 3000];
      lp += (n - lp) * 0.35; const hp = lp - prev; prev = lp;
      return (hp * 1.6 * Math.exp(-t * 16) + Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t * 28) * 0.35) * 0.55;
    });
  });
  // charleston: ottavi con swing, uno aperto alla fine della battuta
  for (let s = 0; s < steps; s += 1) {
    const open = s === 14 || s === 30;
    if (s % 2 && !open && rnd() > 0.45) continue;
    const v = (s % 4 === 2 ? 0.34 : 0.22) * (s % 2 ? 0.6 : 1);
    let a = 0, b = 0;
    add(swing(s), open ? 0.4 : 0.07, (t) => {
      const n = noise[((t * sr) | 0) + 9000];
      const d1 = n - a; a = n; const d2 = d1 - b; b = d1;
      return d2 * v * Math.exp(-t * (open ? 9 : 75)) * 0.5;
    });
  }
  // basso: la minore, giro semplice
  const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
  [[0, 33, 5], [6, 33, 1], [7, 36, 2.5], [10, 31, 4], [16, 29, 5], [22, 29, 1], [23, 31, 2.5], [26, 28, 5]].forEach(([s, m, d]) => {
    const f = mtof(m), dur = d * step;
    add(swing(s), dur + 0.08, (t) => {
      const env = Math.min(1, t / 0.006) * (t < dur ? Math.exp(-t * 1.2) : Math.exp(-dur * 1.2) * Math.exp(-(t - dur) * 40));
      const x = Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t);
      return Math.tanh(x * 1.4) * env * 0.42;
    });
  });
  // accordi morbidi tipo piano elettrico (Am9, Fmaj7)
  [[0, [57, 60, 64, 67, 71]], [16, [53, 57, 60, 64, 67]]].forEach(([s, notes]) => {
    notes.forEach((m, j) => {
      const f = mtof(m);
      add(swing(s) + j * 0.012, 2.3, (t) => {
        const mod = Math.sin(2 * Math.PI * f * 2 * t) * 1.2 * Math.exp(-t * 3);
        return Math.sin(2 * Math.PI * f * t + mod) * Math.exp(-t * 1.4) * Math.min(1, t / 0.01) * 0.045;
      });
    });
  });
  // normalizza con una saturazione dolce
  let peak = 0;
  for (let i = 0; i < len; i++) { out[i] = Math.tanh(out[i] * 1.1); peak = Math.max(peak, Math.abs(out[i])); }
  const k = 0.85 / (peak || 1);
  for (let i = 0; i < len; i++) out[i] *= k;
  return out;
}

const WORKLET = `
class Deck extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'rate', defaultValue: 0, automationRate: 'a-rate' }, { name: 'needle', defaultValue: 0, automationRate: 'a-rate' }];
  }
  constructor() {
    super();
    this.buf = null; this.ratio = 1; this.pos = 0; this.lp = 0; this.crk = 0;
    this.port.onmessage = (e) => { if (e.data.buf) { this.buf = e.data.buf; this.ratio = e.data.ratio || 1; this.pos = 0; } if (e.data.seek !== undefined) this.pos = e.data.seek; };
  }
  process(_, outputs, p) {
    const out = outputs[0], L = out[0], R = out[1] || out[0];
    const b = this.buf;
    if (!b) return true;
    const n = b.length;
    for (let i = 0; i < L.length; i++) {
      const rate = (p.rate.length > 1 ? p.rate[i] : p.rate[0]) * this.ratio;
      const nd = p.needle.length > 1 ? p.needle[i] : p.needle[0];
      this.pos += rate;
      if (this.pos >= n) this.pos -= n; else if (this.pos < 0) this.pos += n;
      const i0 = this.pos | 0, fr = this.pos - i0;
      let s = b[i0] * (1 - fr) + b[(i0 + 1) % n] * fr;
      // più lento = più cupo, come una puntina trascinata a mano
      const ar = Math.min(1, Math.abs(rate));
      this.lp += (s - this.lp) * (0.08 + 0.92 * ar);
      s = this.lp;
      // fruscio e crepitii del vinile, legati al movimento del disco
      let c = (Math.random() * 2 - 1) * 0.004 * Math.min(1, Math.abs(rate) * 2);
      if (Math.random() < 0.00012 * Math.abs(rate)) this.crk = 0.25 * (Math.random() * 0.8 + 0.2);
      c += this.crk * (Math.random() * 2 - 1); this.crk *= 0.6;
      const v = (s + c) * nd;
      L[i] = v; if (R !== L) R[i] = v;
    }
    return true;
  }
}
registerProcessor('deck', Deck);
`;

const LOOP_SR = 48000;
function createAudio() {
  const st = { ctx: null, node: null, gain: null, want: true, started: false, rate: 0, needle: 0, buf: null };
  // il loop si calcola quando il browser è libero, così il primo gesto non si inceppa
  const prepare = () => { if (!st.buf) st.buf = synthLoop(LOOP_SR); };
  (window.requestIdleCallback || ((fn) => setTimeout(fn, 1500)))(prepare);
  async function start() {
    if (st.started) return;
    st.started = true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    st.ctx = ctx;
    prepare();
    const buf = st.buf;
    const gain = ctx.createGain(); gain.gain.value = st.want ? 0.9 : 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 3;
    gain.connect(comp).connect(ctx.destination);
    st.gain = gain;
    try {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
      await ctx.audioWorklet.addModule(url);
      const node = new AudioWorkletNode(ctx, 'deck', { outputChannelCount: [2] });
      node.port.postMessage({ buf, ratio: LOOP_SR / ctx.sampleRate });
      node.connect(gain);
      st.node = node;
    } catch (e) {
      // ripiego: lettura normale con playbackRate (senza il contrario)
      const ab = ctx.createBuffer(1, buf.length, LOOP_SR); ab.copyToChannel(buf, 0);
      const src = ctx.createBufferSource(); src.buffer = ab; src.loop = true;
      const ng = ctx.createGain(); ng.gain.value = 0;
      src.connect(ng).connect(gain); src.start();
      st.fallback = { src, ng };
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function update(rate, needle) {
    st.rate = rate; st.needle = needle;
    const ctx = st.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (st.node) {
      st.node.parameters.get('rate').setTargetAtTime(rate, t, 0.012);
      st.node.parameters.get('needle').setTargetAtTime(needle, t, 0.03);
    } else if (st.fallback) {
      st.fallback.src.playbackRate.setTargetAtTime(Math.max(0.001, Math.abs(rate)), t, 0.012);
      st.fallback.ng.gain.setTargetAtTime(needle * Math.min(1, Math.abs(rate) * 3), t, 0.03);
    }
  }
  function setWant(v) {
    st.want = v;
    if (st.gain) st.gain.gain.setTargetAtTime(v ? 0.9 : 0, st.ctx.currentTime, 0.05);
    if (v && st.ctx && st.ctx.state === 'suspended') st.ctx.resume();
  }
  function restart() { if (st.node) st.node.port.postMessage({ seek: 0 }); }
  return { st, start, update, setWant, restart };
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
async function build() {
  await lab.ready();
  const stage = createStage({ fov: 26, cameraPosition: [0, 9, 5], exposure: 1.0, dprMax: 1.5 });
  const { renderer, scene, camera } = stage;
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.9;

  // luci: softbox in alto a sinistra (la chiave), riempimento caldo da destra
  const L1 = new THREE.Vector3(-0.55, 1.0, -0.42).normalize();
  const L2 = new THREE.Vector3(0.85, 0.55, 0.35).normalize();
  const C1 = new THREE.Color(1.0, 0.98, 0.95).multiplyScalar(1.5);
  const C2 = new THREE.Color(1.0, 0.82, 0.62).multiplyScalar(0.45);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.copy(L1).multiplyScalar(10); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffd2a0, 0.6); fill.position.copy(L2).multiplyScalar(10); scene.add(fill);

  // tutto il giradischi sta in un gruppo, ruotato appena per dare vita alla composizione
  const deck = new THREE.Group();
  deck.rotation.y = isMobile ? 0.0 : 0.12;
  scene.add(deck);

  /* ---- base ---- */
  const PW = 3.0, PD = 2.36, PH = 0.26, TOP = PH + 0.02;
  const rr = (w, d, r) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); s.lineTo(-w / 2 + r, d / 2);
    s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    return s;
  };
  const plinthGeo = new THREE.ExtrudeGeometry(rr(PW - 0.04, PD - 0.04, 0.09), { depth: PH, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4, curveSegments: 10 });
  plinthGeo.rotateX(-Math.PI / 2);
  const plinthMat = new THREE.MeshPhysicalMaterial({ color: 0x161618, metalness: 0.35, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  deck.add(plinth);

  // ombra morbida sul tavolo
  const shCanvas = document.createElement('canvas'); shCanvas.width = 256; shCanvas.height = 220;
  {
    const g = shCanvas.getContext('2d');
    g.filter = 'blur(18px)'; g.fillStyle = 'rgba(0,0,0,0.85)';
    g.fillRect(40, 38, 176, 144);
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.45, PD * 1.45), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.12, -0.01, 0.12);
  deck.add(shadow);

  const metal = new THREE.MeshStandardMaterial({ color: 0xd4d6da, metalness: 1, roughness: 0.22 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.85, roughness: 0.35 });
  const blackSoft = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, metalness: 0.1, roughness: 0.75 });

  /* ---- piatto ---- */
  const PC = new THREE.Vector3(-0.32, 0, 0.06); // centro del piatto sulla base
  const platterR = 1.1, platterH = 0.13;
  const strobeTex = strobeTexture();
  const lampLocal = new THREE.Vector3(-1.36, TOP, 0.56);
  const lampWorld = new THREE.Vector3();
  const strobeU = { uLamp: { value: lampWorld }, uDrift: { value: 0 } };
  const sideMat = new THREE.MeshStandardMaterial({ map: strobeTex, metalness: 0.9, roughness: 0.3, emissive: new THREE.Color(1.0, 0.36, 0.08) });
  // la lampada arancio illumina i puntini vicini; visti con la sua luce sembrano fermi solo a 33 giri esatti
  sideMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, strobeU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec2 vSU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz; vSU = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec2 vSU; uniform vec3 uLamp; uniform float uDrift;')
      .replace('#include <emissivemap_fragment>', `
        {
          float d = distance(vWP.xz, uLamp.xz);
          float fall = exp(-d * d * 9.0);
          float row = floor((1.0 - vSU.y) * 5.0 - 0.5);
          float lit = 0.0;
          if (row >= 0.0 && row < 4.0) {
            float n = 180.0 + row * 3.0;
            float u = fract(vSU.x * n + uDrift * n);
            float vy = fract((1.0 - vSU.y) * 5.0 - 0.5);
            vec2 q = vec2((u - 0.5) * 1.0, (vy - 0.5) * 0.9);
            lit = smoothstep(0.32, 0.12, length(q));
          }
          totalEmissiveRadiance = emissive * (lit * 2.4 + 0.12) * fall;
        }`);
  };
  const topMat = new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.28 });
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(platterR, platterR, platterH, 160, 1), [sideMat, topMat, darkMetal]);
  platter.position.set(PC.x, TOP + platterH / 2, PC.z);
  deck.add(platter);
  // tappetino in gomma
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(1.045, 1.045, 0.012, 128), blackSoft);
  mat.position.set(PC.x, TOP + platterH + 0.006, PC.z);
  deck.add(mat);
  const recY = TOP + platterH + 0.012;

  // lampada stroboscopica
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.09, 32), darkMetal);
  lampBase.position.set(lampLocal.x, TOP + 0.045, lampLocal.z);
  deck.add(lampBase);
  const lampGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.38, 0.09).multiplyScalar(0.95), toneMapped: false }));
  lampGlow.position.set(lampBase.position.x, TOP + 0.095, lampBase.position.z);
  deck.add(lampGlow);

  /* ---- disco ---- */
  const labelTex = new THREE.CanvasTexture(drawLabel(isMobile ? 768 : 1024));
  labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 8;
  const discU = {
    uLabel: { value: labelTex }, uCenter: { value: new THREE.Vector3() }, uLabelR: { value: LABEL_R },
    uL1: { value: L1 }, uC1: { value: C1 }, uL2: { value: L2 }, uC2: { value: C2 }, uSeed: { value: 3.0 },
  };
  const discMat = new THREE.ShaderMaterial({ vertexShader: DISC_VERT, fragmentShader: DISC_FRAG, uniforms: discU });
  const record = new THREE.Group();
  const recordTop = new THREE.Mesh(new THREE.CircleGeometry(1, 256), discMat);
  recordTop.rotation.x = -Math.PI / 2; recordTop.position.y = 0.012;
  record.add(recordTop);
  const recordEdge = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.012, 256, 1, true), new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.2, roughness: 0.3 }));
  recordEdge.position.y = 0.006;
  record.add(recordEdge);
  const recordHolder = new THREE.Group(); // per far uscire ed entrare il disco
  recordHolder.position.set(PC.x, recY, PC.z);
  recordHolder.add(record);
  deck.add(recordHolder);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.075, 24), metal);
  spindle.position.set(PC.x, recY + 0.03, PC.z);
  deck.add(spindle);

  /* ---- braccio ---- */
  const pivot = new THREE.Vector3(1.06, TOP, -0.66);
  const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.05, 48), darkMetal);
  armBase.position.set(pivot.x, TOP + 0.025, pivot.z); deck.add(armBase);
  const armRing = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 48), metal);
  armRing.position.set(pivot.x, TOP + 0.095, pivot.z); deck.add(armRing);
  // manopola antiskating
  const anti = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 32), metal);
  anti.position.set(pivot.x + 0.27, TOP + 0.025, pivot.z - 0.02); deck.add(anti);
  // leva alzabraccio
  const cue = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.16), darkMetal);
  cue.position.set(pivot.x + 0.26, TOP + 0.03, pivot.z + 0.32); deck.add(cue);
  // poggiabraccio
  const restPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 16), darkMetal);
  deck.add(restPost);

  const ARM_H = 0.27; // altezza del tubo sopra la base
  const armYaw = new THREE.Group(); armYaw.position.set(pivot.x, TOP, pivot.z); deck.add(armYaw);
  const armPitch = new THREE.Group(); armPitch.position.y = ARM_H; armYaw.add(armPitch);
  const gimbal = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 32), metal);
  gimbal.position.y = -0.06; armYaw.add(gimbal); gimbal.position.y = ARM_H - 0.06;
  const ARM_END = 1.36;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, ARM_END + 0.34, 20), metal);
  tube.rotation.x = Math.PI / 2; tube.position.z = (ARM_END - 0.34) / 2; armPitch.add(tube);
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.17, 40), darkMetal);
  cw.rotation.x = Math.PI / 2; cw.position.z = -0.3; armPitch.add(cw);
  const cwRing = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.087, 0.03, 40), metal);
  cwRing.rotation.x = Math.PI / 2; cwRing.position.z = -0.22; armPitch.add(cwRing);
  // conchiglia (headshell) inclinata verso il centro del disco, con la testina sotto
  const OFFSET = 0.36, HS = 0.24;
  const head = new THREE.Group(); head.position.z = ARM_END; head.rotation.y = -OFFSET; armPitch.add(head);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 20), metal);
  collar.rotation.x = Math.PI / 2; collar.position.z = 0.01; head.add(collar);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, HS), darkMetal);
  shell.position.set(0, -0.01, HS / 2 + 0.03); head.add(shell);
  const finger = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.008, 0.02), metal);
  finger.position.set(0.1, -0.006, HS * 0.75); finger.rotation.y = 0.15; head.add(finger);
  const CART_H = ARM_H - 0.012 - (recY + 0.012 - TOP) - 0.004;
  const cart = new THREE.Mesh(new THREE.BoxGeometry(0.075, CART_H, 0.12), new THREE.MeshStandardMaterial({ color: 0x111113, metalness: 0.3, roughness: 0.4 }));
  cart.position.set(0, -0.017 - CART_H / 2, HS * 0.62); head.add(cart);
  const cartStripe = new THREE.Mesh(new THREE.BoxGeometry(0.077, 0.012, 0.1), new THREE.MeshStandardMaterial({ color: 0xc8a14a, metalness: 1, roughness: 0.3 }));
  cartStripe.position.set(0, -0.03, HS * 0.62); head.add(cartStripe);
  // punta dello stilo, in coordinate del braccio (sul piano)
  const tipLocal = new THREE.Vector2(-Math.sin(OFFSET) * HS * 0.62 * 1.0, ARM_END + Math.cos(OFFSET) * HS * 0.62);
  const tipLen = tipLocal.length(), tipAng = Math.atan2(tipLocal.x, tipLocal.y);

  // angolo del braccio perché lo stilo cada al raggio r del disco
  const dPC = Math.hypot(PC.x - pivot.x, PC.z - pivot.z), angPC = Math.atan2(PC.x - pivot.x, PC.z - pivot.z);
  const yawFor = (r) => {
    const ca = THREE.MathUtils.clamp((tipLen * tipLen + dPC * dPC - r * r) / (2 * tipLen * dPC), -1, 1);
    return angPC + Math.acos(ca) - tipAng;
  };
  const YAW_REST = Math.atan2(0.0, 1.0) - tipAng + 0.05;
  {
    const a = YAW_REST + tipAng;
    restPost.position.set(pivot.x + Math.sin(a) * tipLen * 0.86, TOP + 0.1, pivot.z + Math.cos(a) * tipLen * 0.86);
  }

  /* ---- comandi sulla base ---- */
  const btn = (w, d, x, z, m = darkMetal, h = 0.03) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, TOP + h / 2, z); deck.add(b); return b;
  };
  btn(0.3, 0.2, -PW / 2 + 0.28, PD / 2 - 0.2, darkMetal, 0.035);         // start/stop
  btn(0.17, 0.1, -PW / 2 + 0.6, PD / 2 - 0.16, darkMetal);              // 33
  btn(0.17, 0.1, -PW / 2 + 0.8, PD / 2 - 0.16, darkMetal);              // 45
  const slot = btn(0.06, 0.9, PW / 2 - 0.24, PD / 2 - 0.65, new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 }), 0.004);
  btn(0.12, 0.08, PW / 2 - 0.24, PD / 2 - 0.65, metal, 0.05);           // cursore del pitch
  slot.position.y = TOP + 0.002;
  // cerniere del coperchio
  btn(0.24, 0.08, -PW / 2 + 0.45, -PD / 2 + 0.02, darkMetal, 0.06);
  btn(0.24, 0.08, PW / 2 - 0.45, -PD / 2 + 0.02, darkMetal, 0.06);
  // spia di accensione
  const led = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.2, 0.1).multiplyScalar(2), toneMapped: false }));
  led.position.set(-PW / 2 + 0.12, TOP + 0.04, PD / 2 - 0.4); deck.add(led);

  /* ---- inquadratura ---- */
  const target = new THREE.Vector3();
  const corners = [];
  for (const x of [-PW / 2, PW / 2]) for (const z of [-PD / 2, PD / 2]) for (const y of [0, TOP + 0.4]) corners.push(new THREE.Vector3(x, y, z));
  const tmp = new THREE.Vector3();
  const frame = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const portrait = h > w;
    camera.aspect = w / h;
    camera.clearViewOffset();
    // inclinazione: quasi dall'alto, un poco di prospettiva
    const elev = portrait ? 1.12 : 0.98, azim = portrait ? 0 : -0.06;
    const dir = new THREE.Vector3(Math.sin(azim) * Math.cos(elev), Math.sin(elev), Math.cos(azim) * Math.cos(elev));
    const fitW = portrait ? 0.98 : 0.66, fitH = portrait ? 0.62 : 0.8;
    deck.updateMatrixWorld(true);
    let lo = 2, hi = 60;
    let box = null;
    for (let it = 0; it < 26; it++) {
      const D = (lo + hi) / 2;
      camera.position.copy(target).addScaledVector(dir, D);
      camera.lookAt(target); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const c of corners) {
        tmp.copy(c).applyMatrix4(deck.matrixWorld).project(camera);
        x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
      }
      box = { x0, x1, y0, y1 };
      if ((x1 - x0) / 2 > fitW || (y1 - y0) / 2 > fitH) lo = D; else hi = D;
    }
    // centra il giradischi (in orizzontale un poco a destra, lontano dai comandi in basso a sinistra)
    const cxN = (box.x0 + box.x1) / 2, cyN = (box.y0 + box.y1) / 2;
    const wantX = portrait ? 0 : 0.14, wantY = portrait ? 0.02 : 0.03;
    camera.setViewOffset(w, h, (cxN - wantX) * w / 2, -(cyN - wantY) * h / 2, w, h);
    camera.updateProjectionMatrix();
    base.pos.copy(camera.position);
  };
  const base = { pos: new THREE.Vector3() };
  frame();
  stage.onResize(() => { frame(); layoutPoster(); });

  /* ---- stato del disco ---- */
  const S = {
    angle: 0, omega: 0, motor: true, scratch: false, armR: 0.94, armRest: 1, lift: 1, strobeDrift: 0,
    grabOff: 0, omegaA: 0, lastPtrA: 0, lastPtrT: 0, ptrOmega: 0, busy: false,
  };
  const audio = createAudio();
  const audioBtn = document.querySelector('.js-audio');
  const setBtn = () => {
    audioBtn.setAttribute('aria-pressed', String(audio.st.want));
    audioBtn.setAttribute('aria-label', audio.st.want ? 'Disattiva l’audio' : 'Attiva l’audio');
  };
  audioBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  audioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!audio.st.started) { audio.setWant(true); audio.start(); } else audio.setWant(!audio.st.want);
    setBtn();
  // scheda nascosta: anche il suono si ferma
  document.addEventListener('visibilitychange', () => {
    const ctx = audio.st.ctx;
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (audio.st.want) ctx.resume();
  });
  });
  setBtn();

  // il braccio va sul disco all'avvio
  const dropArm = (delay = 0.4) => gsap.timeline({ delay })
    .to(S, { armRest: 0, duration: reducedMotion ? 0.6 : 1.4, ease: 'power2.inOut' })
    .to(S, { lift: 0, duration: 0.5, ease: 'power2.in' });
  dropArm(0.8);

  /* ---- puntatore: scratch ---- */
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const recWorld = new THREE.Vector3();
  const ptrOnDisc = (e) => {
    const w = window.innerWidth, h = window.innerHeight;
    ndc.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    recordHolder.getWorldPosition(recWorld);
    plane.set(new THREE.Vector3(0, 1, 0), -(recWorld.y + 0.012));
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    // coordinate nel sistema del giradischi
    const local = deck.worldToLocal(hit.clone());
    const dx = local.x - PC.x, dz = local.z - PC.z;
    return { r: Math.hypot(dx, dz), a: Math.atan2(dx, dz) };
  };
  const unwrap = (a, ref) => a + Math.round((ref - a) / (Math.PI * 2)) * Math.PI * 2;
  window.addEventListener('pointerdown', (e) => {
    audio.start();
    const p = ptrOnDisc(e);
    if (!p || p.r > 1.04 || S.busy) return;
    S.scratch = true;
    S.grabOff = S.angle - p.a;
    S.lastPtrA = p.a; S.lastPtrT = performance.now(); S.ptrOmega = S.omega;
    S.ptrTarget = S.angle;
    document.body.classList.add('is-scratching');
  });
  window.addEventListener('pointermove', (e) => {
    const p = ptrOnDisc(e);
    if (!S.scratch) {
      if (e.pointerType === 'mouse') document.body.classList.toggle('on-disc', !!p && p.r < 1.04 && !S.busy);
      return;
    }
    if (!p) return;
    const a = unwrap(p.a, S.lastPtrA);
    const now = performance.now();
    const dt = Math.max(0.004, (now - S.lastPtrT) / 1000);
    S.ptrOmega += ((a - S.lastPtrA) / dt - S.ptrOmega) * 0.5;
    S.lastPtrA = a; S.lastPtrT = now;
    S.ptrTarget = a + S.grabOff;
  });
  const release = () => {
    if (!S.scratch) return;
    S.scratch = false;
    // se il dito è fermo da un po', il disco riparte da fermo
    if (performance.now() - S.lastPtrT > 120) S.ptrOmega = 0;
    S.omega = THREE.MathUtils.clamp(S.ptrOmega, -40, 40);
    document.body.classList.remove('is-scratching');
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  /* ---- nuovo testo: freno, braccio a riposo, cambio disco, ripartenza ---- */
  let seed = 3;
  const swap = () => {
    if (S.busy) { S.pending = true; return; } // un altro cambio è in corso: si rifà alla fine con il testo più recente
    S.busy = true; S.scratch = false;
    document.body.classList.remove('is-scratching', 'on-disc');
    const poster = document.querySelector('.poster');
    const out = isMobile ? new THREE.Vector3(-3.2, 0.5, -1.2) : new THREE.Vector3(-4.6, 0.6, -0.6);
    const tl = gsap.timeline({ onComplete: () => { S.busy = false; if (S.pending) { S.pending = false; swap(); } } });
    tl.add(() => { S.motor = false; }, 0)                                    // stop: il disco frena (e il suono cala di tono)
      .to(S, { lift: 1, duration: 0.35, ease: 'power2.out' }, 1.0)
      .to(S, { armRest: 1, duration: 0.9, ease: 'power2.inOut' }, 1.3)
      .add(() => poster.classList.add('is-out'), 0.6)
      .to(recordHolder.position, { y: recY + 0.5, duration: 0.45, ease: 'power2.out' }, 1.9)
      .to(recordHolder.position, { x: PC.x + out.x, z: PC.z + out.z, duration: 0.7, ease: 'power3.in' }, 2.1)
      .add(() => {
        // nuova etichetta e nuovi solchi, mentre il disco è fuori scena
        const c = drawLabel(isMobile ? 768 : 1024);
        labelTex.image = c; labelTex.needsUpdate = true;
        discU.uSeed.value = ++seed * 1.37;
        S.angle = 0.8; S.omega = 0; S.armR = 0.94;
        layoutPoster(); poster.classList.remove('is-out');
        recordHolder.position.set(PC.x - out.x * 0.9, recY + 0.5, PC.z - out.z * 0.4 - 1.5);
      }, 2.85)
      .to(recordHolder.position, { x: PC.x, z: PC.z, duration: 0.8, ease: 'power3.out' }, 2.9)
      .to(recordHolder.position, { y: recY, duration: 0.35, ease: 'power2.in' }, 3.6)
      .add(() => { S.motor = true; audio.restart(); }, 3.95)
      .to(S, { armRest: 0, duration: 1.1, ease: 'power2.inOut' }, 4.1)
      .to(S, { lift: 0, duration: 0.45, ease: 'power2.in' }, 5.2);
    if (reducedMotion) tl.timeScale(1.6);
  };
  lab.onChange(swap);

  /* ---- ciclo ---- */
  const pivotV = new THREE.Vector3();
  stage.onFrame((t, dt) => {
    // motore: a 33 giri, con inerzia; il freno ferma il disco in poco meno di un secondo
    if (S.scratch) {
      // il disco segue l'angolo del dito, con una frizione minima sul tappetino
      const prev = S.angle;
      S.angle += (S.ptrTarget - S.angle) * Math.min(1, dt * 18);
      S.omega = (S.angle - prev) / Math.max(dt, 1e-3);
      if (performance.now() - S.lastPtrT > 80) S.ptrOmega *= Math.exp(-dt * 20);
    } else {
      const want = S.motor ? OMEGA0 : 0;
      const k = S.motor ? 2.6 : 1.9;
      S.omega += (want - S.omega) * (1 - Math.exp(-dt * k));
      S.angle += S.omega * dt;
    }
    record.rotation.y = S.angle;
    platter.rotation.y = S.angle;

    // strobo: la fase dei puntini illuminati scorre solo se la velocità non è quella giusta
    S.strobeDrift += (S.omega - OMEGA0) * dt / (Math.PI * 2);
    strobeU.uDrift.value = S.strobeDrift;
    deck.localToWorld(lampWorld.copy(lampLocal));

    // braccio: avanza verso il centro mentre suona; a fine facciata torna all'inizio
    const playing = S.armRest < 0.01 && S.lift < 0.01;
    if (playing) {
      S.armR += (S.omega * dt) * 0.00028;
      if (S.armR < 0.45) S.armR = 0.94;
      S.armR = Math.min(S.armR, 0.95);
    }
    const yPlay = yawFor(S.armR);
    armYaw.rotation.y = yPlay + (YAW_REST - yPlay) * S.armRest;
    armPitch.rotation.x = -0.055 * S.lift - (S.armRest > 0.5 ? 0.02 : 0);
    // sul disco la testina segue appena le ondulazioni
    if (playing) armPitch.rotation.x += Math.sin(t * 3.49) * 0.0006;

    recordHolder.getWorldPosition(pivotV);
    discU.uCenter.value.copy(pivotV);

    // suono: velocità e intonazione seguono il disco; la puntina deve toccare il disco
    const onDisc = S.lift < 0.3 && S.armRest < 0.05 ? 1 : 0;
    S.omegaA += (S.omega - S.omegaA) * Math.min(1, dt * 22); // niente scatti tra un evento del dito e l'altro
    audio.update(S.omegaA / OMEGA0, onDisc);

    // la camera respira appena (niente con movimento ridotto)
    if (!reducedMotion) {
      camera.position.x = base.pos.x + Math.sin(t * 0.11) * 0.05 + stage.pointer.sx * 0.08;
      camera.position.z = base.pos.z + stage.pointer.sy * -0.06;
      camera.lookAt(target);
    }
  });

  if (DEBUG) window.__exp = { S, audio, camera, deck, swap, yawFor };
  return true;
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  await lab.ready();
  layoutPoster();
  let ok = false;
  if (webglAvailable()) {
    try { ok = await build(); } catch (e) { console.warn(e); ok = false; }
  }
  if (!ok) {
    noWebGLFallback();
    lab.onChange(() => layoutPoster());
  }
}
start();
