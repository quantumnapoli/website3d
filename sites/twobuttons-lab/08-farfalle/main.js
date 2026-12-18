// Two Buttons Lab, 08 Farfalle: il testo è fatto di centinaia di farfalle posate sulle lettere.
// Da lontano si legge la parola, da vicino sono farfalle: corpo, antenne e due coppie di ali (piani incernierati sul
// corpo) disegnate nello shader: forma dell'ala, nervature, bordi scuri con puntini chiari, gradienti e scaglie.
// Cinque specie: monarca, morpho blu iridescente, vanessa del cardo, cavolaia, cedronella.
// Tutte le farfalle sono UN solo InstancedBufferGeometry (una chiamata di disegno), più una per le ombre.
// Il comportamento è una piccola macchina a stati per farfalla: posata (battito lento e saltuario), in fuga (volo a
// scatti con rumore), di ritorno, in atterraggio. Il puntatore fa alzare quelle vicine; un clic le fa volare via tutte.
import {
  THREE, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion,
} from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

// ?debug va letto prima di initLab, che riscrive l'indirizzo
const debug = new URLSearchParams(location.search).has('debug');
const lab = initLab({
  id: '08',
  hint: isMobile ? 'Sfiora le lettere: le farfalle si alzano. Tocca per farle volare via tutte.'
    : 'Avvicinati alle lettere: le farfalle si alzano. Clicca per farle volare via tutte.',
});
const still = document.querySelector('.js-still');
const setStill = () => { if (still) still.textContent = lab.text; };
setStill();


/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const WING_VERT = /* glsl */`
  attribute vec2 aPart;   // x: lato (-1 sinistra, 1 destra, 0 corpo); y: 0 ala anteriore, 1 posteriore, 2 corpo
  attribute vec4 iPos;    // x, y, z (px), rotazione sul piano
  attribute vec4 iAnim;   // apertura delle ali (rad), scala (px), specie, seme
  attribute vec2 iTilt;   // beccheggio, rollio
  varying vec2 vLocal;
  varying float vKind;
  varying float vSpecies;
  varying float vSeed;
  varying vec3 vN;
  varying vec3 vView;

  vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
  vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }
  vec3 rotZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }

  void main() {
    float side = aPart.x, kind = aPart.y;
    vec3 lp; vec3 n = vec3(0.0, 0.0, 1.0);
    if (kind < 1.5) {
      // l'ala posteriore segue l'anteriore con un piccolo ritardo; la parte esterna si flette appena
      float a = iAnim.x * (kind > 0.5 ? 0.88 : 1.0) - 0.06 * position.x * sign(iAnim.x - 0.4);
      float x = position.x;
      lp = vec3(side * x * cos(a), position.y, x * sin(a));
      n = vec3(-side * sin(a), 0.0, cos(a));
      lp += n * (kind < 0.5 ? 0.012 : 0.0); // l'anteriore sopra la posteriore
      vLocal = position.xy;
    } else {
      lp = vec3(position.x, position.y, 0.05);
      vLocal = position.xy;
    }
    lp = rotZ(rotY(rotX(lp, iTilt.x), iTilt.y), iPos.w);
    n = rotZ(rotY(rotX(n, iTilt.x), iTilt.y), iPos.w);
    vec3 world = lp * iAnim.y + iPos.xyz;
    vKind = kind; vSpecies = iAnim.z; vSeed = iAnim.w; vN = n;
    vView = normalize(cameraPosition - world);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const WING_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vLocal;
  varying float vKind;
  varying float vSpecies;
  varying float vSeed;
  varying vec3 vN;
  varying vec3 vView;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float aa(float d) { float w = fwidth(d) * 0.75 + 1e-4; return smoothstep(-w, w, d); }
  // distanza da una fila di nervature radiali (in unità locali): f = nervature per radiante
  float veins(float th, float r, float f, float off, float w) {
    float c = th * f + off;
    float d = (0.5 - abs(fract(c) - 0.5)) * r / f;
    float px = fwidth(d) + 1e-4;
    return 1.0 - smoothstep(w, w + px, d);
  }
  // puntini lungo il margine: frequenza angolare f, a distanza dm dal margine, raggio rad
  float spots(float th, float r, float R, float f, float dm, float rad, float off) {
    float c = fract(th * f + off) - 0.5;
    vec2 q = vec2(c / f * r, r - (R - dm));
    float d = length(q) - rad;
    float px = fwidth(d) + 1e-4;
    return 1.0 - smoothstep(-px, px, d);
  }
  float disc(vec2 p, vec2 c, float rad) { float d = length(p - c) - rad; float px = fwidth(d) + 1e-4; return 1.0 - smoothstep(-px, px, d); }

  void main() {
    vec3 n = normalize(vN);
    bool under = !gl_FrontFacing;
    if (under) n = -n;
    vec3 L = normalize(vec3(-0.38, 0.46, 0.8));
    vec3 V = normalize(vView);
    int sp = int(vSpecies + 0.5);
    vec3 col; float alpha;

    if (vKind > 1.5) {
      // corpo: torace, testa, addome e antenne a clava
      vec2 p = vLocal;
      float th = length((p - vec2(0.0, 0.1)) / vec2(0.075, 0.2)) - 1.0;
      float hd = length(p - vec2(0.0, 0.33)) - 0.062;
      float ab = length((p - vec2(0.0, -0.33)) / vec2(0.052, 0.42)) - 1.0;
      vec2 ap = vec2(abs(p.x), p.y);
      vec2 a0 = vec2(0.02, 0.37), a1 = vec2(0.19, 0.96);
      vec2 pa = ap - a0, ba = a1 - a0;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      float an = length(pa - ba * h) - 0.009;
      float club = length(ap - a1) - 0.026;
      float body = min(min(th * 0.075, hd), ab * 0.052);
      float dAll = min(min(body, an), club);
      alpha = 1.0 - aa(dAll);
      if (alpha < 0.01) discard;
      float sh = 0.55 + 0.45 * (1.0 - abs(p.x) / 0.08) - 0.25 * step(0.0, -body) * smoothstep(-0.02, 0.06, p.x);
      col = vec3(0.09, 0.07, 0.06) * sh;
      // peli chiari sul torace
      col += vec3(0.12, 0.1, 0.08) * vnoise(p * 90.0) * step(th, 0.0);
      if (sp == 0) col += vec3(0.5) * disc(vec2(abs(p.x), p.y), vec2(0.03, 0.05), 0.012); // monarca: puntini bianchi
      gl_FragColor = vec4(col, alpha);
      return;
    }

    // ---- forma dell'ala (coordinate polari attorno all'attaccatura) ----
    bool fore = vKind < 0.5;
    vec2 q = vLocal - (fore ? vec2(0.0, 0.04) : vec2(0.0, 0.0));
    float r = length(q), th = atan(q.y, q.x);
    float R;
    if (fore) {
      float apex = 0.78, kF = 1.9, kB = 0.95, rA = 1.0;
      if (sp == 1) { apex = 0.72; kF = 1.75; kB = 0.82; rA = 1.04; }       // morpho: ala larga
      if (sp == 2) { kB = 0.9; rA = 0.96; }                                 // cavolaia
      if (sp == 3) { apex = 0.7; kF = 2.2; kB = 1.0; rA = 1.0; }            // cedronella: apice a punta
      if (sp == 4) { apex = 0.8; kF = 1.95; kB = 1.05; }
      float dth = th - apex;
      R = rA * max(cos(dth * (dth > 0.0 ? kF : kB)), 0.0);
      if (sp == 3) R *= 1.0 + 0.1 * exp(-pow((th - apex) * 9.0, 2.0)); // punta della cedronella
    } else {
      float rH = sp == 1 ? 0.82 : (sp == 2 ? 0.7 : 0.76);
      R = rH * pow(max(cos((th + 0.78) * 0.82), 0.0), 0.55);
      if (sp == 3) R *= 1.0 + 0.12 * exp(-pow((th + 0.95) * 7.0, 2.0)); // cedronella: piccola punta
      R *= 1.0 + (sp == 2 ? 0.0 : 0.03) * sin(th * 24.0); // margine smerlato
    }
    float edge = R - r;
    alpha = aa(edge);
    if (alpha < 0.01) discard;
    float dn = clamp(1.0 - r / max(R, 1e-3), 0.0, 1.0); // 0 al margine, 1 all'attaccatura
    float seed = vSeed * 10.0;
    float sc = 0.9 + 0.1 * vnoise(vLocal * 60.0 + seed) ; // scaglie
    float vf = fore ? 4.6 : 4.2;
    // quando la farfalla è piccola sullo schermo i dettagli fini si attenuano (niente sporco di aliasing)
    float px = fwidth(r);
    float fine = 1.0 - smoothstep(0.035, 0.09, px);

    if (sp == 0) {
      // monarca: arancio con nervature nere spesse, bordo nero a due file di puntini bianchi, apice nero
      col = mix(vec3(1.0, 0.63, 0.17), vec3(0.88, 0.4, 0.08), smoothstep(0.45, 0.98, dn));
      float v = veins(th, r, vf, 0.15, 0.014) * smoothstep(0.03, 0.12, r) * mix(0.15, 1.0, fine);
      float bw = fore ? 0.1 : 0.09;
      float border = 1.0 - smoothstep(bw, bw + 0.01, edge);
      float apexB = fore ? smoothstep(0.5, 0.62, th) * smoothstep(0.55, 0.42, dn) : 0.0;
      float costa = fore ? smoothstep(1.05, 1.2, th) : 0.0;
      float black = max(max(v, border), max(apexB, costa));
      col = mix(col, vec3(0.05, 0.04, 0.035), black);
      float s1 = spots(th, r, R, fore ? 9.0 : 8.0, bw * 0.3, 0.017, 0.0);
      float s2 = spots(th, r, R, fore ? 9.0 : 8.0, bw * 0.72, 0.014, 0.5);
      float s3 = fore ? disc(q, vec2(0.48, 0.74), 0.04) + disc(q, vec2(0.6, 0.66), 0.033) + disc(q, vec2(0.38, 0.8), 0.03) : 0.0;
      col = mix(col, vec3(0.97, 0.94, 0.86), clamp(s1 + s2 * border, 0.0, 1.0) * border);
      col = mix(col, vec3(0.98, 0.78, 0.5), clamp(s3, 0.0, 1.0) * apexB);
      if (under) col = mix(col, vec3(0.82, 0.62, 0.36), 0.35 * (1.0 - black));
    } else if (sp == 1) {
      // morpho: blu strutturale, cambia col punto di vista; bordo bruno scuro con puntini bianchi
      float ndv = clamp(dot(n, V), 0.0, 1.0);
      vec3 deep = vec3(0.04, 0.12, 0.5), bright = vec3(0.16, 0.62, 1.0);
      col = mix(deep, bright, pow(ndv, 2.2));
      col = mix(col, vec3(0.3, 0.2, 0.75), pow(1.0 - ndv, 3.0) * 0.6); // viola radente
      col *= 0.75 + 0.25 * vnoise(vec2(th * 40.0, r * 120.0) + seed); // scaglie in file
      col = mix(col, vec3(0.05, 0.07, 0.2), smoothstep(0.75, 1.0, dn));
      float v = veins(th, r, vf, 0.2, 0.006) * smoothstep(0.05, 0.2, r) * fine;
      col = mix(col, col * 0.45, v);
      float bw = fore ? 0.15 + 0.12 * smoothstep(0.7, 1.25, th) : 0.12;
      float border = 1.0 - smoothstep(bw, bw + 0.012, edge);
      col = mix(col, vec3(0.08, 0.05, 0.035), border);
      float s1 = spots(th, r, R, fore ? 8.0 : 7.0, bw * 0.45, 0.016, 0.3);
      col = mix(col, vec3(0.95, 0.93, 0.88), s1 * border * (fore ? 1.0 : 0.6));
      if (under) col = mix(vec3(0.42, 0.3, 0.2), vec3(0.62, 0.5, 0.36), vnoise(vLocal * 9.0)) * (1.0 - 0.5 * border);
    } else if (sp == 2) {
      // cavolaia: bianco crema, apice nero, due macchie sull'anteriore, base spolverata di grigio
      col = vec3(0.96, 0.95, 0.9);
      col = mix(col, vec3(0.62, 0.62, 0.6), smoothstep(0.72, 1.0, dn) * 0.8);
      float v = veins(th, r, vf, 0.15, 0.004) * smoothstep(0.1, 0.3, r) * fine;
      col = mix(col, vec3(0.78, 0.78, 0.74), v * 0.6);
      if (fore) {
        float apexB = smoothstep(0.28, 0.42, th) * smoothstep(0.3, 0.18, dn) + smoothstep(0.95, 1.15, th) * smoothstep(0.25, 0.12, edge) * 0.6;
        col = mix(col, vec3(0.12, 0.12, 0.13), clamp(apexB, 0.0, 1.0));
        float s = disc(q, vec2(0.5, 0.18), 0.055) + disc(q, vec2(0.46, -0.08), 0.045);
        col = mix(col, vec3(0.14, 0.14, 0.15), clamp(s, 0.0, 1.0));
      } else {
        col = mix(col, vec3(0.2, 0.2, 0.22), disc(q, vec2(0.33, 0.06), 0.04));
      }
      if (under) col = mix(col, vec3(0.9, 0.9, 0.7), 0.4);
    } else if (sp == 3) {
      // cedronella: giallo limone, un puntino arancio al centro di ogni ala
      col = mix(vec3(1.0, 0.9, 0.28), vec3(0.9, 0.84, 0.32), smoothstep(0.75, 1.0, dn));
      float v = veins(th, r, vf, 0.1, 0.005) * smoothstep(0.08, 0.3, r) * fine;
      col = mix(col, vec3(0.78, 0.66, 0.2), v * 0.7);
      col = mix(col, vec3(0.92, 0.46, 0.1), disc(q, fore ? vec2(0.38, 0.32) : vec2(0.34, -0.3), 0.035));
      col = mix(col, vec3(0.6, 0.45, 0.15), (1.0 - smoothstep(0.0, 0.012, edge)) * 0.8);
      if (under) col = mix(col, vec3(0.78, 0.86, 0.5), 0.45);
    } else {
      // vanessa del cardo: rosa aranciato, metà esterna dell'anteriore nera con macchie bianche, occhi sul posteriore
      col = mix(vec3(0.93, 0.55, 0.3), vec3(0.6, 0.34, 0.2), smoothstep(0.6, 1.0, dn));
      float v = veins(th, r, vf, 0.25, 0.008) * smoothstep(0.08, 0.25, r) * fine;
      col = mix(col, vec3(0.2, 0.12, 0.08), v * 0.6);
      if (fore) {
        float blk = smoothstep(0.3, 0.42, th) * smoothstep(0.58, 0.48, dn);
        blk = max(blk, (1.0 - smoothstep(0.035, 0.03, abs(dn - 0.42))) * smoothstep(-0.2, 0.1, th) * 0.0);
        blk = max(blk, smoothstep(0.08, 0.0, abs(dn - 0.5 + 0.12 * sin(th * 6.0))) * step(-0.3, th));
        col = mix(col, vec3(0.06, 0.05, 0.05), clamp(blk, 0.0, 1.0));
        float s = disc(q, vec2(0.42, 0.8), 0.05) + disc(q, vec2(0.62, 0.62), 0.035) + spots(th, r, R, 10.0, 0.06, 0.016, 0.0) * step(0.3, th);
        col = mix(col, vec3(0.97, 0.95, 0.9), clamp(s, 0.0, 1.0));
      } else {
        float row = spots(th, r, R, 6.0, 0.17, 0.03, 0.5);
        col = mix(col, vec3(0.08, 0.06, 0.05), row);
        float border = 1.0 - smoothstep(0.05, 0.06, edge);
        col = mix(col, vec3(0.15, 0.1, 0.08), border);
      }
      if (under) col = mix(col, vec3(0.75, 0.68, 0.6), 0.45);
    }

    // ---- luce ----
    col *= sc;
    float diff = max(dot(n, L), 0.0);
    float trans = max(dot(-n, L), 0.0) * 0.35; // controluce: l'ala è sottile
    vec3 lit = col * (0.6 + 0.5 * diff + trans);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(n, H), 0.0), sp == 1 ? 28.0 : 12.0);
    lit += (sp == 1 ? vec3(0.35, 0.7, 1.0) * 0.55 : vec3(0.06)) * spec;
    // ombra dell'attaccatura, vicino al corpo
    lit *= 0.72 + 0.28 * smoothstep(0.0, 0.16, r);
    gl_FragColor = vec4(lit, alpha);
  }
`;

const SHADOW_VERT = /* glsl */`
  attribute vec4 iPos;
  attribute vec4 iAnim;
  varying vec2 vQ;
  varying float vSoft;
  varying float vOp;
  varying float vOpen;
  void main() {
    float z = iPos.z;
    float h = z + 4.0;
    float c = cos(iPos.w), s = sin(iPos.w);
    vec2 p = position.xy * 1.7;                // margine per la sfumatura
    vec2 lp = vec2(p.x * c - p.y * s, p.x * s + p.y * c) * iAnim.y * (1.0 + z * 0.004);
    vec2 off = vec2(0.24, -0.3) * h;           // luce dall'alto a sinistra
    vec3 world = vec3(iPos.xy + off + lp, 0.0);
    vQ = p;
    vSoft = min(0.45, 0.06 + z * 0.0025);
    vOp = 0.24 / (1.0 + z * 0.025);
    vOpen = max(0.12, cos(iAnim.x));
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;
const SHADOW_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vQ;
  varying float vSoft;
  varying float vOp;
  varying float vOpen;
  void main() {
    // due ali (aperte quanto il battito) e il corpo
    vec2 q = vQ;
    float wing = length(vec2(abs(q.x) - 0.45 * vOpen, q.y - 0.05) / vec2(0.55 * vOpen + 0.06, 0.85));
    float body = length(q / vec2(0.08, 0.7));
    float d = min(wing, body);
    float a = 1.0 - smoothstep(1.0 - vSoft, 1.0 + vSoft * 1.6, d);
    a *= 1.0 - smoothstep(1.3, 1.7, max(abs(q.x), abs(q.y))); // niente bordi del quadrato
    gl_FragColor = vec4(0.23, 0.17, 0.1, a * vOp);
  }
`;

/* ------------------------------------------------------------------ */
/* Geometria di una farfalla: quattro ali suddivise e il corpo          */
/* ------------------------------------------------------------------ */
function butterflyGeometry() {
  const pos = [], part = [], idx = [];
  const plane = (x0, x1, y0, y1, nx, ny, side, kind) => {
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      pos.push(x0 + (x1 - x0) * (i / nx), y0 + (y1 - y0) * (j / ny), 0);
      part.push(side, kind);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (side < 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  };
  for (const side of [-1, 1]) {
    plane(0, 0.8, -0.8, 0.12, 3, 3, side, 1); // posteriore
    plane(0, 1.06, -0.25, 0.96, 4, 4, side, 0); // anteriore
  }
  plane(-0.22, 0.22, -0.78, 1.0, 1, 1, 0, 2); // corpo e antenne
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 2));
  g.setIndex(idx);
  return g;
}

/* ------------------------------------------------------------------ */
/* Scena e comportamento                                               */
/* ------------------------------------------------------------------ */
function start() {
  const stage = createStage({ fov: 30, cameraPosition: [0, 0, 1000], toneMapping: THREE.NoToneMapping, near: 10, far: 6000 });
  const { scene, camera } = stage;

  const MAX = isMobile ? 560 : 1300;
  const WANDER = isMobile ? 3 : 7; // farfalle che volano libere attorno al testo
  const POOL = MAX + WANDER;

  // specie: 0 monarca, 1 morpho, 2 cavolaia, 3 cedronella, 4 vanessa. Più scure e sature: il testo si legge meglio
  const MIX = [[0, 0.36], [1, 0.26], [4, 0.18], [2, 0.11], [3, 0.09]];
  const SIZE = [1.0, 1.15, 0.88, 0.92, 0.95];
  const pickSpecies = () => { let u = Math.random(); for (const [s, w] of MIX) { if ((u -= w) < 0) return s; } return 0; };

  const geo = butterflyGeometry();
  const iPos = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const iAnim = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const iTilt = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 2), 2).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iPos', iPos); geo.setAttribute('iAnim', iAnim); geo.setAttribute('iTilt', iTilt);
  geo.instanceCount = POOL;
  const mat = new THREE.ShaderMaterial({
    vertexShader: WING_VERT, fragmentShader: WING_FRAG, side: THREE.DoubleSide, transparent: false,
  });
  mat.alphaToCoverage = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const sgeo = new THREE.InstancedBufferGeometry();
  sgeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  sgeo.setIndex([0, 1, 2, 2, 1, 3]);
  sgeo.setAttribute('iPos', iPos); sgeo.setAttribute('iAnim', iAnim);
  sgeo.instanceCount = POOL;
  const smat = new THREE.ShaderMaterial({
    vertexShader: SHADOW_VERT, fragmentShader: SHADOW_FRAG, transparent: true, depthWrite: false, depthTest: false,
  });
  const shadows = new THREE.Mesh(sgeo, smat);
  shadows.frustumCulled = false;
  shadows.renderOrder = -1;
  scene.add(shadows);

  // camera: 1 unità = 1 px CSS sul piano del foglio (z = 0)
  let VW = window.innerWidth, VH = window.innerHeight;
  function fitCamera() {
    VW = window.innerWidth; VH = window.innerHeight;
    camera.position.set(0, 0, (VH / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.lookAt(0, 0, 0);
  }
  fitCamera();

  /* ---- stato delle farfalle ---- */
  const REST = 0, FLEE = 1, RETURN = 2, LAND = 3, WANDERING = 4, LEAVE = 5, OFF = 6;
  const F = (n) => new Float32Array(n);
  const B = {
    x: F(POOL), y: F(POOL), z: F(POOL), vx: F(POOL), vy: F(POOL), vz: F(POOL), yaw: F(POOL), pitch: F(POOL), roll: F(POOL),
    hx: F(POOL), hy: F(POOL), hyaw: F(POOL), tx: F(POOL), ty: F(POOL), tz: F(POOL),
    flap: F(POOL), phase: F(POOL), freq: F(POOL), open: F(POOL), clapAt: F(POOL), clapDur: F(POOL), clapT0: F(POOL),
    t: F(POOL), dur: F(POOL), wait: F(POOL), jit: F(POOL), sc: F(POOL), sp: F(POOL), seed: F(POOL),
    state: new Uint8Array(POOL).fill(OFF), yawRate: F(POOL),
  };
  let simT = 0;
  let active = 0; // farfalle sul testo: indici 0..active-1; dopo MAX le vagabonde
  let unit = 14; // passo tra le farfalle (px), dipende dalla grandezza del testo

  const rand = (a, b) => a + Math.random() * (b - a);
  const offscreen = () => {
    const a = Math.random() * Math.PI * 2, r = Math.hypot(VW, VH) * rand(0.5, 0.62);
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  function initButterfly(i, species = pickSpecies()) {
    B.sp[i] = species;
    B.seed[i] = Math.random();
    B.freq[i] = rand(8.5, 12.5);
    B.open[i] = rand(0.05, 0.55);
    B.clapAt[i] = simT + rand(0.5, 7);
    B.clapDur[i] = rand(0.7, 1.5);
    B.phase[i] = Math.random() * 6.28;
  }

  // punti del testo -> case delle farfalle
  // su telefono (schermo verticale) il testo va su più righe, così le lettere restano grandi:
  // una parola per riga; una parola lunga si spezza a metà, dopo una vocale, con il trattino
  function portraitLines(t) {
    const words = t.split(/\s+/).filter(Boolean);
    if (words.length > 1) {
      if (words.length <= 3) return words;
      const half = Math.ceil(words.length / 2);
      return [words.slice(0, half).join(' '), words.slice(half).join(' ')];
    }
    const w = words[0] || t;
    if (w.length <= 6) return [w];
    const V = /[aeiouàèéìòùAEIOUÀÈÉÌÒÙ]/;
    let best = Math.ceil(w.length / 2), bd = 99;
    for (let k = 2; k < w.length - 2; k++) {
      if (V.test(w[k - 1]) && !V.test(w[k]) && Math.abs(k - w.length / 2) < bd) { bd = Math.abs(k - w.length / 2); best = k; }
    }
    return [w.slice(0, best) + '-', w.slice(best)];
  }
  function portraitCanvas({ maxW, maxH, cx, cy, scale }) {
    const f = lab.font;
    const lines = portraitLines(f.upper ? lab.text.toUpperCase() : lab.text);
    const c = document.createElement('canvas');
    const g0 = c.getContext('2d');
    g0.font = lab.cssFont(100);
    const m = lines.map((l) => g0.measureText(l));
    const widest = Math.max(...m.map((x) => x.width), 1);
    const asc = Math.max(...m.map((x) => x.actualBoundingBoxAscent || 72));
    const desc = Math.max(...m.map((x) => x.actualBoundingBoxDescent || 20));
    const lh = 100 * Math.max(f.lh, 0.98);
    const h100 = asc + desc + lh * (lines.length - 1);
    const size = Math.min(maxW / widest * 100, maxH / h100 * 100);
    const k = size / 100, pad = size * 0.1;
    const w = widest * k + pad * 2, h = h100 * k + pad * 2;
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    g.font = lab.cssFont(size);
    g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    lines.forEach((l, j) => g.fillText(l, w / 2, pad + asc * k + j * lh * k));
    return { canvas: c, rect: { left: cx - w / 2, top: cy - h / 2, width: w, height: h }, scale, size, lines };
  }

  // punti del testo -> case delle farfalle
  function computeHomes() {
    const portrait = VW / VH < 0.8;
    const info = portrait
      ? portraitCanvas({ maxW: VW * 0.9, maxH: VH * 0.5, cx: VW / 2, cy: VH * 0.42, scale: 2 })
      : lab.textCanvas({ maxW: VW * 0.84, maxH: VH * 0.5, cy: VH * 0.48, color: '#000', scale: 1.5 });
    unit = Math.max(isMobile ? 6 : 8, Math.min(20, info.size * (portrait ? 0.062 : 0.044)));
    let pts = lab.textPoints(info, { step: unit, threshold: 140, jitter: 0.55 });
    let n = pts.length / 2;
    const homes = [];
    for (let k = 0; k < n; k++) homes.push([pts[k * 2] - VW / 2, VH / 2 - pts[k * 2 + 1]]);
    // troppe: se ne tengono MAX a caso
    for (let k = homes.length - 1; k > 0; k--) { const j = (Math.random() * (k + 1)) | 0; [homes[k], homes[j]] = [homes[j], homes[k]]; }
    homes.length = Math.min(homes.length, MAX);
    homes.sort((a, b) => a[0] - b[0]);
    return homes;
  }

  function setHome(i, h) {
    B.hx[i] = h[0]; B.hy[i] = h[1];
    // posate con la testa più o meno verso l'alto, ognuna a modo suo
    B.hyaw[i] = rand(-0.4, 0.4) + (Math.random() < 0.06 ? Math.PI : 0);
    B.sc[i] = unit * 0.8 * SIZE[B.sp[i]] * rand(0.85, 1.15);
  }

  function takeOff(i, ax, ay, { dist = 1, wait = 0, high = 1 } = {}) {
    // via dal punto (ax, ay)
    let dx = B.x[i] - ax, dy = B.y[i] - ay;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    const a = Math.atan2(dy, dx) + rand(-0.6, 0.6);
    const d = rand(110, 240) * dist;
    B.tx[i] = B.x[i] + Math.cos(a) * d; B.ty[i] = B.y[i] + Math.sin(a) * d; B.tz[i] = rand(70, 220) * high;
    B.state[i] = FLEE; B.t[i] = 0; B.dur[i] = rand(0.9, 2.2) * Math.sqrt(dist); B.wait[i] = wait;
    B.vz[i] = rand(120, 260);
    B.vx[i] += Math.cos(a) * 120; B.vy[i] += Math.sin(a) * 120;
  }

  function layoutText({ intro = false } = {}) {
    const homes = computeHomes();
    const n = homes.length;
    // farfalle già sul testo, ordinate da sinistra a destra, verso le nuove case ordinate allo stesso modo
    const cur = [];
    for (let i = 0; i < active; i++) if (B.state[i] !== OFF) cur.push(i);
    cur.sort((a, b) => B.x[a] - B.x[b]);
    const order = new Array(n);
    // si ricompone l'ordine degli indici: le prime n diventano quelle attive
    const used = new Set();
    for (let k = 0; k < n; k++) {
      if (cur.length) {
        const pick = cur[Math.min(cur.length - 1, Math.floor(k * cur.length / n))];
        if (!used.has(pick)) { order[k] = pick; used.add(pick); continue; }
      }
      order[k] = -1;
    }
    const free = [];
    for (let i = 0; i < MAX; i++) if (!used.has(i)) free.push(i);
    // le farfalle che restano senza casa volano via fuori dallo schermo
    for (const i of free) {
      if (B.state[i] !== OFF && i < active) {
        const [ox, oy] = offscreen();
        B.tx[i] = ox; B.ty[i] = oy; B.tz[i] = rand(150, 320);
        B.state[i] = LEAVE; B.t[i] = 0; B.wait[i] = rand(0, 0.5);
      }
    }
    // i dati sono indicizzati: per semplicità le case vanno a "order[k]", le mancanti da farfalle nuove
    let f = 0;
    const leaving = free.filter((i) => B.state[i] === LEAVE);
    const spare = free.filter((i) => B.state[i] === OFF);
    for (let k = 0; k < n; k++) {
      let i = order[k];
      const fresh = i < 0;
      if (fresh) i = spare[f++] ?? leaving.pop();
      if (i === undefined) break;
      if (fresh || B.state[i] === OFF) {
        initButterfly(i);
        const [ox, oy] = offscreen();
        B.x[i] = ox; B.y[i] = oy; B.z[i] = rand(160, 380);
        B.vx[i] = B.vy[i] = B.vz[i] = 0; B.yaw[i] = Math.random() * 6.28;
      }
      setHome(i, homes[k]);
      if (fresh || intro) {
        B.state[i] = RETURN; B.t[i] = 0;
        B.wait[i] = intro ? rand(0, 0.7) + (homes[k][0] + VW / 2) / VW * 0.4 : rand(0, 0.6);
      } else {
        // si alzano tutte e si posano sulle nuove lettere, partendo da sinistra
        takeOff(i, B.x[i] + rand(-20, 20), B.y[i] - 40, { dist: 0.6, wait: rand(0, 0.35) + (B.x[i] + VW / 2) / VW * 0.45, high: 1.1 });
        B.dur[i] = rand(0.35, 0.8);
      }
    }
    active = MAX;
    for (let w = 0; w < WANDER; w++) B.sc[MAX + w] = unit * 0.74 * 1.25 * SIZE[B.sp[MAX + w]];
    if (debug && window.__exp) window.__exp.count = n;
  }

  // vagabonde: volano sempre, non si posano
  for (let w = 0; w < WANDER; w++) {
    const i = MAX + w;
    initButterfly(i, [0, 1, 4, 2, 3, 0, 1][w % 7]);
    B.sc[i] = 22 * SIZE[B.sp[i]] * (isMobile ? 0.8 : 1);
    const [ox, oy] = offscreen();
    B.x[i] = ox; B.y[i] = oy; B.z[i] = rand(120, 300);
    B.state[i] = WANDERING; B.t[i] = 0; B.dur[i] = 0;
  }

  /* ---- puntatore ---- */
  const ptr = { x: 0, y: 0, on: false, down: false, dx: 0, dy: 0, t0: 0, moved: 0 };
  const toWorld = (e) => [e.clientX - VW / 2, VH / 2 - e.clientY];
  window.addEventListener('pointermove', (e) => {
    const [x, y] = toWorld(e);
    if (ptr.down) ptr.moved += Math.hypot(x - ptr.x, y - ptr.y);
    ptr.x = x; ptr.y = y;
    // su touch conta solo il dito appoggiato
    ptr.on = e.pointerType !== 'touch' || ptr.down;
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    [ptr.x, ptr.y] = toWorld(e);
    ptr.down = true; ptr.on = true; ptr.t0 = performance.now(); ptr.moved = 0;
  });
  const up = (e) => {
    if (ptr.down && e && e.type === 'pointerup' && performance.now() - ptr.t0 < 350 && ptr.moved < 14) scatterAll(ptr.x, ptr.y);
    ptr.down = false;
    if (!e || e.pointerType === 'touch') ptr.on = false;
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', () => up());
  document.addEventListener('pointerleave', () => { ptr.on = false; });

  function scatterAll(ax, ay) {
    for (let i = 0; i < MAX; i++) {
      const s = B.state[i];
      if (s === OFF || s === LEAVE) continue;
      const d = Math.hypot(B.x[i] - ax, B.y[i] - ay);
      takeOff(i, ax, ay, { dist: reducedMotion ? 0.7 : 2.4, wait: d / 1600 + rand(0, 0.12), high: 1.4 });
    }
  }

  /* ---- passo ---- */
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  const R_NEAR = isMobile ? 62 : 84;
  const VMAX = reducedMotion ? 200 : 360;

  function fly(i, dt, tx, ty, tz, speed, arrive, calm = 1) {
    let dx = tx - B.x[i], dy = ty - B.y[i], dz = tz - B.z[i];
    const d = Math.hypot(dx, dy, dz) || 1;
    const k = Math.min(1, d / arrive);
    const vmax = speed * (0.3 + 0.7 * k);
    let ax = (dx / d * vmax - B.vx[i]) * 2.6;
    let ay = (dy / d * vmax - B.vy[i]) * 2.6;
    let az = (dz / d * vmax - B.vz[i]) * 2.2;
    // volo a scatti: spinte casuali
    B.jit[i] -= dt;
    if (B.jit[i] <= 0) {
      B.jit[i] = rand(0.07, 0.26);
      const a = Math.random() * 6.28, m = rand(60, 240) * (reducedMotion ? 0.4 : 1) * Math.max(0.12, Math.min(1, d / arrive)) * calm;
      B.vx[i] += Math.cos(a) * m; B.vy[i] += Math.sin(a) * m; B.vz[i] += rand(-90, 90) * Math.min(1, d / arrive);
    }
    // ogni colpo d'ala solleva un poco
    az += Math.cos(B.phase[i]) * 260;
    B.vx[i] += ax * dt; B.vy[i] += ay * dt; B.vz[i] += az * dt;
    B.x[i] += B.vx[i] * dt; B.y[i] += B.vy[i] * dt; B.z[i] += B.vz[i] * dt;
    if (B.z[i] < 6) { B.z[i] = 6; B.vz[i] = Math.abs(B.vz[i]) * 0.5; }
    // direzione del corpo verso il moto (la testa è +y locale)
    const sp = Math.hypot(B.vx[i], B.vy[i]);
    if (sp > 30) {
      const want = Math.atan2(B.vy[i], B.vx[i]) - Math.PI / 2;
      const dd = angDiff(B.yaw[i], want);
      const rate = dd * Math.min(1, dt * 7);
      B.yaw[i] += rate;
      B.yawRate[i] = rate / dt;
    }
    B.pitch[i] += (Math.max(-0.35, Math.min(0.5, B.vz[i] / 500)) - B.pitch[i]) * Math.min(1, dt * 6);
    B.roll[i] += (Math.max(-0.5, Math.min(0.5, -B.yawRate[i] * 0.08)) - B.roll[i]) * Math.min(1, dt * 6);
    // battito veloce in volo
    B.phase[i] += dt * B.freq[i] * Math.PI * 2;
    B.flap[i] = 0.42 + 0.82 * Math.sin(B.phase[i]);
    return d;
  }

  function update(dt) {
    simT += dt;
    const near2 = R_NEAR * R_NEAR;
    for (let i = 0; i < POOL; i++) {
      const s = B.state[i];
      if (s === OFF) continue;
      // in attesa del suo turno: resta dov'è
      if (B.wait[i] > 0) { B.wait[i] -= dt; continue; }
      if (s === REST) {
        // il puntatore vicino la fa alzare
        if (ptr.on) {
          const dx = B.x[i] - ptr.x, dy = B.y[i] - ptr.y;
          if (dx * dx + dy * dy < near2) { takeOff(i, ptr.x, ptr.y, { wait: rand(0, 0.12) }); continue; }
        }
        // battito lento e saltuario
        let f = B.open[i];
        if (simT > B.clapAt[i]) {
          const u = (simT - B.clapAt[i]) / B.clapDur[i];
          if (u >= 1) { B.clapAt[i] = simT + rand(1.5, 8); B.clapDur[i] = rand(0.7, 1.6); }
          else f = B.open[i] + (1.25 - B.open[i]) * Math.sin(Math.PI * u) ** 2;
        }
        // un fremito leggero
        f += Math.sin(simT * 3.1 + B.seed[i] * 40) * 0.025;
        B.flap[i] += (f - B.flap[i]) * Math.min(1, dt * 10);
        B.z[i] = 0; B.pitch[i] *= 0.9; B.roll[i] *= 0.9;
      } else if (s === FLEE) {
        B.t[i] += dt;
        fly(i, dt, B.tx[i], B.ty[i], B.tz[i], VMAX, 90);
        if (B.t[i] > B.dur[i]) { B.state[i] = RETURN; B.t[i] = 0; }
      } else if (s === RETURN) {
        B.t[i] += dt;
        let tx = B.hx[i], ty = B.hy[i], tz = 26;
        // se il puntatore è ancora sulla sua casa, gira lì attorno
        if (ptr.on) {
          const dx = B.hx[i] - ptr.x, dy = B.hy[i] - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < near2 * 1.6) {
            const d = Math.sqrt(d2) || 1;
            tx = ptr.x + dx / d * R_NEAR * 1.3; ty = ptr.y + dy / d * R_NEAR * 1.3; tz = 90;
          }
        }
        fly(i, dt, tx, ty, tz, VMAX * 1.3, 160);
        const hd = Math.hypot(B.hx[i] - B.x[i], B.hy[i] - B.y[i]);
        if (hd < Math.max(26, unit * 2.5) && B.z[i] < 90 && tz < 50) { B.state[i] = LAND; B.t[i] = 0; }
      } else if (s === LAND) {
        // planata finale: ali che rallentano, si gira come vuole lei
        B.t[i] += dt;
        const k = Math.min(1, dt * 6);
        B.vx[i] = (B.hx[i] - B.x[i]) * 6; B.vy[i] = (B.hy[i] - B.y[i]) * 6;
        B.x[i] += (B.hx[i] - B.x[i]) * k; B.y[i] += (B.hy[i] - B.y[i]) * k; B.z[i] += (0 - B.z[i]) * Math.min(1, dt * 5);
        B.yaw[i] += angDiff(B.yaw[i], B.hyaw[i]) * Math.min(1, dt * 5);
        B.pitch[i] *= 0.9; B.roll[i] *= 0.9;
        const slow = Math.max(0.15, 1 - B.t[i] * 1.6);
        B.phase[i] += dt * B.freq[i] * 6.28 * slow;
        B.flap[i] += (B.open[i] + 0.5 * slow * Math.sin(B.phase[i]) - B.flap[i]) * Math.min(1, dt * 12);
        if (B.z[i] < 0.6 && Math.abs(B.hx[i] - B.x[i]) < 0.6 && Math.abs(B.hy[i] - B.y[i]) < 0.6) {
          B.state[i] = REST; B.x[i] = B.hx[i]; B.y[i] = B.hy[i]; B.z[i] = 0;
          B.clapAt[i] = simT + rand(0.3, 2.5);
        }
      } else if (s === WANDERING) {
        B.t[i] -= dt;
        if (B.t[i] <= 0) {
          B.t[i] = rand(1.6, 3.6);
          B.tx[i] = rand(-0.45, 0.45) * VW; B.ty[i] = rand(-0.42, 0.42) * VH; B.tz[i] = rand(90, 280);
        }
        fly(i, dt, B.tx[i], B.ty[i], B.tz[i], VMAX * 0.6, 200);
      } else if (s === LEAVE) {
        fly(i, dt, B.tx[i], B.ty[i], B.tz[i], VMAX, 50);
        if (Math.abs(B.x[i]) > VW * 0.75 || Math.abs(B.y[i]) > VH * 0.75) B.state[i] = OFF;
      }
    }
  }

  function upload() {
    const P = iPos.array, A = iAnim.array, T = iTilt.array;
    for (let i = 0; i < POOL; i++) {
      const off = B.state[i] === OFF;
      P[i * 4] = B.x[i]; P[i * 4 + 1] = B.y[i]; P[i * 4 + 2] = B.z[i]; P[i * 4 + 3] = B.yaw[i];
      A[i * 4] = B.flap[i]; A[i * 4 + 1] = off ? 0 : B.sc[i]; A[i * 4 + 2] = B.sp[i]; A[i * 4 + 3] = B.seed[i];
      T[i * 2] = B.pitch[i]; T[i * 2 + 1] = B.roll[i];
    }
    iPos.needsUpdate = iAnim.needsUpdate = iTilt.needsUpdate = true;
  }

  // orologio proprio: il motore limita il passo a 0,05 s, qui si recupera il tempo vero (fino a 0,2 s)
  let last = performance.now();
  stage.onFrame(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    // passi brevi: il volo resta stabile anche quando un fotogramma tarda
    let left = Math.min(dt, 0.2);
    while (left > 1e-4) { const h = Math.min(left, 1 / 50); update(h); left -= h; }
    upload();
  });

  stage.onResize(() => { fitCamera(); layoutText(); });
  lab.ready().then(() => { layoutText({ intro: true }); });
  lab.onChange(() => { setStill(); layoutText(); });

  if (debug) window.__exp = { B, stage, scatterAll, ptr, get active() { return active; }, states: () => { const c = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < POOL; i++) c[B.state[i]]++; return c; } };
}

// avvio (in fondo: le costanti degli shader devono essere già definite)
if (!webglAvailable()) {
  noWebGLFallback();
  lab.onChange(setStill);
} else {
  start();
}
