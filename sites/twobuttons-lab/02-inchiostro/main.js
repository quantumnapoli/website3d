// Two Buttons Lab, 02 Inchiostro: sumi-e vero.
// Sopra un foglio di carta di riso (fibre e grana procedurali) c'è un velo d'acqua simulato sulla GPU con il metodo
// "stable fluids": avvezione semi-lagrangiana, confinamento della vorticità, divergenza, pressione con iterazioni di
// Jacobi, sottrazione del gradiente. Tutto in render target half-float a risoluzione ridotta, in ping-pong.
// L'inchiostro (nero-bluastro) e la pasta del sigillo (vermiglione) sono trasportati dall'acqua; dove la carta è
// bagnata l'inchiostro sanguina lungo le fibre, ai bordi si accumula il pigmento, la grana lo assorbe a chiazze.
// Muovendo il puntatore si mescola l'acqua, toccando cade una goccia che si allarga. Fermi, le lettere riaffiorano.
import { THREE, gsap, createStage, webglAvailable, noWebGLFallback, isMobile, reducedMotion } from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

const debug = new URLSearchParams(location.search).has('debug'); // letto prima che il Lab riscriva l'indirizzo
const lab = initLab({ id: '02', hint: 'Muovi l’acqua per sciogliere l’inchiostro. Tocca la carta: cade una goccia.' });

/* ------------------------------------------------------------------ */
/* Parametri della simulazione                                         */
/* ------------------------------------------------------------------ */
const SIM = {
  res: isMobile ? 112 : 160,       // lato corto della griglia della velocità
  dyeScale: isMobile ? 1.2 : 0.8,  // risoluzione dell'inchiostro rispetto ai px CSS
  dyeMax: 1400,                    // lato lungo massimo dell'inchiostro
  pressureIter: 20,
  pressureClear: 0.8,
  curl: reducedMotion ? 7 : 13,   // vorticità: le volute
  velDissipation: 0.9,             // l'acqua si calma in pochi secondi
  force: reducedMotion ? 9 : 18,    // spinta del puntatore (frazioni di schermo → celle/s)
  radius: isMobile ? 0.0026 : 0.0017,
};
const MAX_DROPS = 4;

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const VERT = /* glsl */`
  varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform vec2 texel;
  void main() {
    vUv = uv;
    vL = uv - vec2(texel.x, 0.0); vR = uv + vec2(texel.x, 0.0);
    vT = uv + vec2(0.0, texel.y); vB = uv - vec2(0.0, texel.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
const NOISE = /* glsl */`
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
`;
const SPLAT = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D uTarget; uniform float aspect; uniform vec2 point; uniform float radius; uniform vec4 color;
  uniform float hard; uniform float seed; // hard: goccia dal bordo netto e irregolare invece della campana
  void main() {
    vec2 p = vUv - point; p.x *= aspect;
    float soft = exp(-dot(p, p) / radius);
    float an = atan(p.y, p.x);
    float rr = sqrt(radius) * (1.0 + 0.1 * sin(an * 3.0 + seed) + 0.06 * sin(an * 7.0 + seed * 1.7) + 0.04 * sin(an * 13.0 + seed * 3.1));
    float disc = 1.0 - smoothstep(rr * 0.82, rr, length(p));
    gl_FragColor = texture2D(uTarget, vUv) + mix(soft, disc, hard) * color;
  }
`;
const ADVECT = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 velTexel; uniform float dt; uniform float dissipation;
  uniform float keepB; // il canale b (la macchia già assorbita dalla carta) non si muove con l'acqua
  void main() {
    vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * velTexel;
    vec4 r = texture2D(uSource, coord) / (1.0 + dissipation * dt);
    if (keepB > 0.5) r.b = texture2D(uSource, vUv).b;
    gl_FragColor = r;
  }
`;
const DIVERGENCE = /* glsl */`
  varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform sampler2D uVelocity; uniform float aspect; uniform vec4 uDrop[${MAX_DROPS}];
  void main() {
    vec2 C = texture2D(uVelocity, vUv).xy;
    float L = texture2D(uVelocity, vL).x, R = texture2D(uVelocity, vR).x;
    float T = texture2D(uVelocity, vT).y, B = texture2D(uVelocity, vB).y;
    if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x;
    if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
    float div = 0.5 * (R - L + T - B);
    // le gocce appena cadute spingono l'acqua verso l'esterno: una sorgente nella divergenza
    for (int i = 0; i < ${MAX_DROPS}; i++) {
      vec2 p = vUv - uDrop[i].xy; p.x *= aspect;
      div -= uDrop[i].w * exp(-dot(p, p) / uDrop[i].z);
    }
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;
const CURL = /* glsl */`
  varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform sampler2D uVelocity;
  void main() {
    float L = texture2D(uVelocity, vL).y, R = texture2D(uVelocity, vR).y;
    float T = texture2D(uVelocity, vT).x, B = texture2D(uVelocity, vB).x;
    gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
  }
`;
const VORTICITY = /* glsl */`
  varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
  void main() {
    float L = texture2D(uCurl, vL).x, R = texture2D(uCurl, vR).x;
    float T = texture2D(uCurl, vT).x, B = texture2D(uCurl, vB).x;
    float C = texture2D(uCurl, vUv).x;
    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= curl * C; force.y *= -1.0;
    vec2 v = texture2D(uVelocity, vUv).xy + force * dt;
    gl_FragColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
  }
`;
const CLEAR = /* glsl */`
  varying vec2 vUv; uniform sampler2D uTexture; uniform float value;
  void main() { gl_FragColor = value * texture2D(uTexture, vUv); }
`;
const PRESSURE = /* glsl */`
  varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform sampler2D uPressure; uniform sampler2D uDivergence;
  void main() {
    float L = texture2D(uPressure, vL).x, R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x, B = texture2D(uPressure, vB).x;
    float div = texture2D(uDivergence, vUv).x;
    gl_FragColor = vec4((L + R + B + T - div) * 0.25, 0.0, 0.0, 1.0);
  }
`;
const GRADIENT = /* glsl */`
  varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform sampler2D uPressure; uniform sampler2D uVelocity;
  void main() {
    float L = texture2D(uPressure, vL).x, R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x, B = texture2D(uPressure, vB).x;
    vec2 v = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
    gl_FragColor = vec4(v, 0.0, 1.0);
  }
`;
// Inchiostro sulla carta: r inchiostro, g pasta vermiglione, b macchia assorbita (ferma), a acqua (bagnato)
const INK = /* glsl */`
  varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
  uniform sampler2D uDye; uniform sampler2D uMask; uniform sampler2D uAbsorb;
  uniform float dt; uniform float uBleed; uniform vec2 texel;
  uniform vec4 uRect;       // riquadro del testo in uv (x0, y0, x1, y1)
  uniform float uReveal;    // avanzamento della scrittura 0..1
  uniform float uWriting;   // 1 mentre si scrive
  uniform float uSeal;      // 1 quando il sigillo è impresso
  uniform float uRestore;   // velocità con cui le lettere riaffiorano (da fermi)
  uniform float uRestoreP;  // fronte del riaffiorare 0..1.3
  uniform float uWash;      // il testo vecchio si scioglie: moltiplicatore per fotogramma (1 = nulla)
  uniform float uSpread;    // l'alone che si allarga dopo la scrittura 0..1
  ${NOISE}
  void main() {
    vec4 d = texture2D(uDye, vUv);
    vec4 n = 0.25 * (texture2D(uDye, vL) + texture2D(uDye, vR) + texture2D(uDye, vT) + texture2D(uDye, vB));
    vec4 m = texture2D(uMask, vUv);
    float ab = texture2D(uAbsorb, vUv).r;

    // il carico del pennello: l'inchiostro non è mai uguale ovunque
    float load = 0.86 + 0.26 * (fbm(vUv * vec2(4.0, 7.0) + 3.1) - 0.5);
    // bordo della lettera appena sfrangiato dalla grana della carta
    float rough = smoothstep(0.3, 0.7, m.r + 0.45 * (vnoise(vUv * vec2(210.0, 130.0)) - 0.5) * (1.0 - abs(m.r - 0.5) * 1.2));
    float target = rough * load;
    // alone: l'inchiostro diluito esce dal bordo e corre lungo le fibre (più dove la carta beve di più)
    float fb = fbm(vUv * 14.0 + 1.7);
    float fringe = smoothstep(0.34, 0.9, m.b + 0.25 * (fb - 0.5)) * (0.35 + 0.6 * fb);   // bordo bagnato, sottile
    float fingers = smoothstep(0.05, 0.6, m.b * 3.2 * ab * ab * ab * (0.4 + fb));        // fili lungo le fibre
    float halo = clamp(max(fringe, fingers), 0.0, 1.0);
    float haloT = (1.0 - m.r) * halo * 0.42 * uSpread;

    // scrittura: un fronte irregolare attraversa il testo da sinistra a destra
    float front = mix(uRect.x - 0.04, uRect.z + 0.06, uReveal);
    float fx = vUv.x + 0.05 * (fbm(vUv * vec2(2.0, 11.0)) - 0.5) + 0.03 * (vUv.y - uRect.y) / max(uRect.w - uRect.y, 0.01);
    float behind = uWriting * smoothstep(front + 0.005, front - 0.02, fx);
    float fresh = behind * smoothstep(front - 0.16, front - 0.01, fx);
    d.r = max(d.r, mix(d.r, target, behind * clamp(dt * 7.0, 0.0, 1.0)));
    d.r = max(d.r, mix(d.r, haloT, behind * clamp(dt * 2.5, 0.0, 1.0)));
    d.a = max(d.a, max(m.r, m.b) * fresh * 0.95);

    // il sigillo: pasta densa, non sanguina
    d.g = max(d.g, m.g * uSeal);

    // sanguinamento: dove la carta è bagnata l'inchiostro si allarga, diluito, e corre lungo le fibre.
    // Otto campioni su un anello ruotato dal rumore: l'alone cresce irregolare, mai come una sfocatura.
    float rot = fbm(vUv * 23.0) * 6.2831;
    vec4 ring = vec4(0.0);
    for (int i = 0; i < 8; i++) {
      float an = rot + float(i) * 0.785398;
      ring += texture2D(uDye, vUv + vec2(cos(an), sin(an)) * texel * 2.2);
    }
    ring *= 0.125;
    float n2 = ring.r;
    float thirst = (0.05 + 3.0 * ab * ab * ab) * (0.45 + fbm(vUv * 9.0));
    float kb = clamp(max(d.a, ring.a) * thirst * dt * uBleed, 0.0, 0.5); // l'acqua bagna anche il bordo
    d.r += max(0.0, 0.62 * n2 - d.r) * kb;
    // l'acqua si allarga un poco ed evapora
    d.a += (n.a - d.a) * clamp(dt * 2.0 * (0.4 + ab), 0.0, 0.4);
    d.a *= exp(-dt * 0.55);

    // da fermi le lettere riaffiorano dalla carta, con un fronte irregolare
    float gate = smoothstep(0.0, 0.25, uRestoreP - fbm(vUv * 5.0 + 7.0) * 1.0);
    d.r += max(0.0, max(target * 0.97, haloT) - d.r) * clamp(uRestore * dt * gate, 0.0, 1.0);
    d.g += max(0.0, m.g - d.g) * clamp(uRestore * dt * gate, 0.0, 1.0);

    // fuori dalle lettere l'inchiostro mescolato si posa e si schiarisce lentamente
    d.r *= exp(-dt * (0.02 + 0.25 * uRestore) * (1.0 - clamp(m.r + m.b * 2.0, 0.0, 1.0)));
    d.g *= exp(-dt * 0.03 * (1.0 - m.g));
    // la carta trattiene una macchia di quello che è passato
    d.b += max(0.0, d.r * 0.22 - d.b) * clamp(dt * 0.5, 0.0, 1.0);
    d.b *= exp(-dt * 0.012);

    // al nuovo testo il vecchio si scioglie
    // (fattore per fotogramma calcolato sul tempo reale: la transizione dura uguale anche se i fotogrammi sono pochi)
    d.rgb *= uWash;

    gl_FragColor = clamp(d, 0.0, 3.0);
  }
`;
const DISPLAY = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D uDye; uniform sampler2D uPaper; uniform sampler2D uAbsorb;
  uniform vec2 dyeTexel; uniform vec2 uRes; uniform float uTime;
  ${NOISE}
  vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
  void main() {
    vec4 d = texture2D(uDye, vUv);
    // pigmento che migra verso i bordi mentre l'acqua evapora: il bordo è più scuro
    float blur = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      blur += texture2D(uDye, vUv + vec2(cos(a), sin(a)) * dyeTexel * 2.6).r;
    }
    blur *= 0.125;
    float edge = max(0.0, d.r - blur);
    float ab = texture2D(uAbsorb, vUv).r;
    vec3 paper = toLin(texture2D(uPaper, vUv).rgb);

    // grana: la carta assorbe in modo irregolare
    vec2 fc = gl_FragCoord.xy;
    float grain = hash(floor(fc * 0.75)) * 0.6 + vnoise(fc * 0.18) * 0.4;
    float dens = d.r * (0.86 + 0.22 * ab) + edge * (0.6 + 1.4 * vnoise(vUv * vec2(40.0, 26.0))) + d.b * 0.55;
    dens *= 0.9 + 0.22 * grain;
    // nei toni pieni l'inchiostro satura; nei velati resta acquoso
    vec3 col = paper * exp(-dens * vec3(5.2, 4.9, 4.2));

    // pasta vermiglione del sigillo: impressione irregolare, come un timbro vero
    float stamp = 0.62 + 0.55 * smoothstep(0.25, 0.85, vnoise(fc * 0.09) * 0.6 + grain * 0.4);
    float g = d.g * stamp;
    col *= exp(-min(g, 1.6) * vec3(0.06, 2.0, 2.5));

    // carta bagnata: un poco più scura, con un riflesso sottile sul velo d'acqua
    float wet = clamp(d.a, 0.0, 1.0);
    float ax = texture2D(uDye, vUv + vec2(dyeTexel.x * 3.0, 0.0)).a - texture2D(uDye, vUv - vec2(dyeTexel.x * 3.0, 0.0)).a;
    float ay = texture2D(uDye, vUv + vec2(0.0, dyeTexel.y * 3.0)).a - texture2D(uDye, vUv - vec2(0.0, dyeTexel.y * 3.0)).a;
    vec3 nrm = normalize(vec3(-ax * 2.0, -ay * 2.0, 1.0));
    float spec = pow(max(dot(reflect(-normalize(vec3(-0.4, 0.6, 1.0)), nrm), vec3(0.0, 0.0, 1.0)), 0.0), 40.0);
    col *= 1.0 - 0.09 * wet;
    col += spec * wet * 0.05;

    // luce morbida sul foglio
    vec2 q = vUv - vec2(0.48, 0.56);
    col *= 1.0 - 0.13 * dot(q, q);

    col = pow(max(col, 0.0), vec3(1.0 / 2.2));
    col += (hash(fc + fract(uTime)) - 0.5) / 255.0; // niente bande
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ------------------------------------------------------------------ */
/* Carta di riso: colore e fibre (canvas), assorbenza (canvas)         */
/* ------------------------------------------------------------------ */
function makePaper(w, h) {
  const rnd = mulberry(7);
  const paper = document.createElement('canvas');
  const absorb = document.createElement('canvas');
  paper.width = absorb.width = w; paper.height = absorb.height = h;
  const p = paper.getContext('2d');
  const a = absorb.getContext('2d');
  const k = Math.max(w, h) / 1600;

  // avorio caldo, con chiazze larghe e morbide di tono
  p.fillStyle = '#f3ecde'; p.fillRect(0, 0, w, h);
  a.fillStyle = 'rgb(70,70,70)'; a.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w, y = rnd() * h, r = (0.08 + rnd() * 0.3) * Math.max(w, h);
    const light = rnd() < 0.6;
    const gp = p.createRadialGradient(x, y, 0, x, y, r);
    // il secondo stop ha lo stesso colore a opacità zero: verso il nero il gradiente sporcherebbe la carta
    gp.addColorStop(0, light ? 'rgba(255,252,244,0.16)' : 'rgba(205,178,132,0.05)');
    gp.addColorStop(1, light ? 'rgba(255,252,244,0)' : 'rgba(205,178,132,0)');
    p.fillStyle = gp; p.fillRect(x - r, y - r, r * 2, r * 2);
    const ga = a.createRadialGradient(x, y, 0, x, y, r);
    ga.addColorStop(0, light ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)');
    ga.addColorStop(1, light ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)');
    a.fillStyle = ga; a.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // la "pelle" della carta: una nube fitta di fibre corte e sfocate
  const cloud = document.createElement('canvas');
  cloud.width = w; cloud.height = h;
  const cg = cloud.getContext('2d');
  const nCloud = Math.round((w * h) / (260 * k * k));
  for (let i = 0; i < nCloud; i++) {
    const f = fiber(rnd, w, h, (5 + rnd() * 18) * k, 1, 3);
    cg.strokeStyle = rnd() < 0.75 ? `rgba(255,254,250,${0.08 + rnd() * 0.16})` : `rgba(170,145,110,${0.03 + rnd() * 0.05})`;
    cg.lineWidth = (0.8 + rnd() * 1.8) * k;
    strokeFiber(cg, f);
  }
  if ('filter' in p) { p.filter = `blur(${(0.9 * k).toFixed(2)}px)`; a.filter = `blur(${(1.2 * k).toFixed(2)}px)`; }
  p.drawImage(cloud, 0, 0);
  a.globalAlpha = 0.9; a.drawImage(cloud, 0, 0); a.globalAlpha = 1; // anche la nube di fibre beve l'inchiostro
  p.filter = 'none'; a.filter = 'none';
  // le fibre lunghe del kozo: traslucide, ondulate, appena più chiare della carta
  const fibers = [];
  const nShort = Math.round((w * h) / (1500 * k * k));
  for (let i = 0; i < nShort; i++) fibers.push(fiber(rnd, w, h, (10 + rnd() * 34) * k, 0.4 + rnd() * 0.6, 3));
  const nLong = Math.round((w * h) / (9000 * k * k));
  for (let i = 0; i < nLong; i++) fibers.push(fiber(rnd, w, h, (60 + rnd() * 200) * k, 0.5 + rnd() * 0.8, 7));
  for (const f of fibers) {
    const light = rnd() < 0.78;
    p.strokeStyle = light ? `rgba(255,254,249,${0.1 + rnd() * 0.22})` : `rgba(150,124,90,${0.035 + rnd() * 0.06})`;
    p.lineWidth = f.lw * k * (light ? 1.2 : 0.7);
    strokeFiber(p, f);
    a.strokeStyle = `rgba(255,255,255,${0.25 + rnd() * 0.45})`;
    a.lineWidth = f.lw * k * 1.8;
    strokeFiber(a, f);
  }
  // inclusioni: qualche frammento di fibra più scura, raro
  for (let i = 0; i < 160 * k * k; i++) {
    const f = fiber(rnd, w, h, (3 + rnd() * 9) * k, 0.8, 2);
    p.strokeStyle = `rgba(120,96,66,${0.1 + rnd() * 0.16})`;
    p.lineWidth = (0.5 + rnd() * 0.8) * k;
    strokeFiber(p, f);
  }
  return { paper, absorb };
}
function fiber(rnd, w, h, len, lw, segs = 3) {
  let x = rnd() * w, y = rnd() * h;
  let ang = rnd() * Math.PI * 2;
  const pts = [[x, y]];
  for (let j = 0; j < segs; j++) {
    ang += (rnd() - 0.5) * 0.9;
    x += Math.cos(ang) * len / segs; y += Math.sin(ang) * len / segs;
    pts.push([x, y]);
  }
  return { pts, lw };
}
function strokeFiber(g, f) {
  const p = f.pts;
  g.beginPath(); g.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  g.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
  g.stroke();
}
function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// testo su più righe (una parola o due per riga), stesso formato di lab.textCanvas()
function stackedText(maxW, maxH, cx, cy) {
  const f = lab.font;
  const raw = f.upper ? lab.text.toUpperCase() : lab.text;
  const words = raw.split(/\s+/).filter(Boolean);
  const n = Math.min(words.length, raw.length > 16 ? 3 : 2);
  const target = raw.length / n;
  const lines = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cur && cand.length > target * 1.1 && lines.length < n - 1) { lines.push(cur); cur = w; } else cur = cand;
  }
  lines.push(cur);
  const scale = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
  const c = document.createElement('canvas');
  const g0 = c.getContext('2d');
  g0.font = lab.cssFont(100);
  const m = lines.map((l) => g0.measureText(l));
  const widest = Math.max(...m.map((x) => x.width), 1);
  const asc = Math.max(...m.map((x) => x.actualBoundingBoxAscent || 72));
  const desc = Math.max(...m.map((x) => x.actualBoundingBoxDescent || 20));
  const lh = 100 * f.lh;
  const h100 = asc + desc + lh * (lines.length - 1);
  const size = Math.min(maxW / widest * 100, maxH / h100 * 100);
  const k = size / 100, padPx = size * 0.14;
  const w = widest * k + padPx * 2, h = h100 * k + padPx * 2;
  c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  g.font = lab.cssFont(size);
  g.fillStyle = '#ff0000';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  lines.forEach((l, j) => g.fillText(l, w / 2, padPx + asc * k + j * lh * k));
  return { canvas: c, rect: { left: cx - w / 2, top: cy - h / 2, width: w, height: h }, scale, size, lines };
}

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
function build() {
  const stage = createStage({ toneMapping: THREE.NoToneMapping, dprMax: 1.5 });
  const { renderer } = stage;
  stage.setActive(false); // disegno io, passaggio per passaggio
  renderer.autoClear = false;

  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  quadScene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const mat = (frag, uniforms = {}) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false,
    uniforms: { texel: { value: new THREE.Vector2() }, ...uniforms },
  });
  const M = {
    splat: mat(SPLAT, { uTarget: { value: null }, aspect: { value: 1 }, point: { value: new THREE.Vector2() }, radius: { value: 0.001 }, color: { value: new THREE.Vector4() }, hard: { value: 0 }, seed: { value: 0 } }),
    advect: mat(ADVECT, { uVelocity: { value: null }, uSource: { value: null }, velTexel: { value: new THREE.Vector2() }, dt: { value: 0 }, dissipation: { value: 0 }, keepB: { value: 0 } }),
    divergence: mat(DIVERGENCE, { uVelocity: { value: null }, aspect: { value: 1 }, uDrop: { value: Array.from({ length: MAX_DROPS }, () => new THREE.Vector4(0, 0, 1, 0)) } }),
    curl: mat(CURL, { uVelocity: { value: null } }),
    vorticity: mat(VORTICITY, { uVelocity: { value: null }, uCurl: { value: null }, curl: { value: SIM.curl }, dt: { value: 0 } }),
    clear: mat(CLEAR, { uTexture: { value: null }, value: { value: SIM.pressureClear } }),
    pressure: mat(PRESSURE, { uPressure: { value: null }, uDivergence: { value: null } }),
    gradient: mat(GRADIENT, { uPressure: { value: null }, uVelocity: { value: null } }),
    ink: mat(INK, {
      uDye: { value: null }, uMask: { value: null }, uAbsorb: { value: null }, dt: { value: 0 }, uBleed: { value: 22.0 },
      uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uReveal: { value: 1 }, uWriting: { value: 0 }, uSeal: { value: 0 },
      uRestore: { value: 0 }, uRestoreP: { value: 0 }, uWash: { value: 1 }, uSpread: { value: 1 },
    }),
    display: mat(DISPLAY, {
      uDye: { value: null }, uPaper: { value: null }, uAbsorb: { value: null }, dyeTexel: { value: new THREE.Vector2() },
      uRes: { value: new THREE.Vector2() }, uTime: { value: 0 },
    }),
  };

  const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
  });
  const double = (w, h) => {
    const o = { a: rt(w, h), b: rt(w, h), w, h, texel: new THREE.Vector2(1 / w, 1 / h) };
    o.read = () => o.a.texture; o.write = () => o.b;
    o.swap = () => { const t = o.a; o.a = o.b; o.b = t; };
    o.dispose = () => { o.a.dispose(); o.b.dispose(); };
    return o;
  };
  const pass = (m, target, texel) => {
    quad.material = m;
    if (texel) m.uniforms.texel.value.copy(texel);
    renderer.setRenderTarget(target);
    renderer.render(quadScene, cam);
  };

  const S = { W: 1, H: 1, vel: null, dye: null, pres: null, div: null, curl: null, mask: null, paper: null, absorb: null, rect: null, aspect: 1 };

  function allocate() {
    S.W = window.innerWidth; S.H = window.innerHeight; S.aspect = S.W / S.H;
    const ar = S.W / S.H;
    const sw = ar >= 1 ? Math.round(SIM.res * ar) : SIM.res, sh = ar >= 1 ? SIM.res : Math.round(SIM.res / ar);
    let dw = Math.round(S.W * SIM.dyeScale), dh = Math.round(S.H * SIM.dyeScale);
    const over = Math.max(dw, dh) / SIM.dyeMax;
    if (over > 1) { dw = Math.round(dw / over); dh = Math.round(dh / over); }
    [S.vel, S.dye, S.pres].forEach((o) => o && o.dispose());
    [S.div, S.curl].forEach((o) => o && o.dispose());
    S.vel = double(sw, sh); S.pres = double(sw, sh);
    S.div = rt(sw, sh); S.curl = rt(sw, sh);
    S.dye = double(dw, dh);
    for (const o of [S.vel, S.pres, S.dye]) { renderer.setRenderTarget(o.a); renderer.clear(); renderer.setRenderTarget(o.b); renderer.clear(); }

    // carta alla densità dello schermo (fibre sottili e nitide)
    const pr = Math.min(window.devicePixelRatio || 1, 1.5);
    let pw = Math.round(S.W * pr), ph = Math.round(S.H * pr);
    const po = Math.max(pw, ph) / 2048;
    if (po > 1) { pw = Math.round(pw / po); ph = Math.round(ph / po); }
    const { paper, absorb } = makePaper(pw, ph);
    if (S.paper) { S.paper.dispose(); S.absorb.dispose(); }
    S.paper = new THREE.CanvasTexture(paper);
    S.absorb = new THREE.CanvasTexture(absorb);
    for (const t of [S.paper, S.absorb]) { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
    M.display.uniforms.uPaper.value = S.paper;
    M.display.uniforms.uAbsorb.value = S.absorb;
    M.ink.uniforms.uAbsorb.value = S.absorb;
    M.display.uniforms.dyeTexel.value.copy(S.dye.texel);
    M.display.uniforms.uRes.value.set(S.W, S.H);
    M.divergence.uniforms.aspect.value = S.aspect;
    M.splat.uniforms.aspect.value = S.aspect;
  }

  /* ---- il testo (e il sigillo) in una maschera grande quanto l'inchiostro ---- */
  function makeMask() {
    const W = S.W, H = S.H;
    const narrow = W < 760;
    // su telefono le parole vanno a capo (il Lab tiene su una riga i testi fino a 12 caratteri): così restano grandi
    const tc = narrow && lab.text.trim().includes(' ')
      ? stackedText(W * 0.88, H * 0.4, W / 2, H * 0.42)
      : lab.textCanvas({
        maxW: W * (narrow ? 0.9 : 0.78), maxH: H * (narrow ? 0.34 : 0.44),
        cx: W / 2, cy: H * (narrow ? 0.43 : 0.45), color: '#ff0000', pad: 0.14,
      });
    const c = document.createElement('canvas');
    c.width = S.dye.w; c.height = S.dye.h;
    const g = c.getContext('2d');
    const sx = c.width / W, sy = c.height / H;
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter';
    const dl = tc.rect.left * sx, dt = tc.rect.top * sy, dw = tc.rect.width * sx, dh = tc.rect.height * sy;
    g.drawImage(tc.canvas, dl, dt, dw, dh);
    // canale blu: il testo sfocato, da cui nasce l'alone acquoso (sfocatura a mano: due anelli di copie)
    const blue = document.createElement('canvas');
    blue.width = tc.canvas.width; blue.height = tc.canvas.height;
    const bg = blue.getContext('2d');
    bg.drawImage(tc.canvas, 0, 0);
    bg.globalCompositeOperation = 'source-in';
    bg.fillStyle = '#0000ff'; bg.fillRect(0, 0, blue.width, blue.height);
    const br = tc.size * 0.05 * sx;
    if ('filter' in g) {
      g.filter = `blur(${(br * 0.5).toFixed(1)}px)`;
      g.drawImage(blue, dl, dt, dw, dh);
      g.filter = 'none';
    } else {
      g.globalAlpha = 1 / 30;
      for (const rr of [br * 0.3, br * 0.65, br]) {
        for (let i = 0; i < 10; i++) {
          const an = i / 10 * Math.PI * 2 + rr;
          g.drawImage(blue, dl + Math.cos(an) * rr, dt + Math.sin(an) * rr, dw, dh);
        }
      }
      g.globalAlpha = 1;
    }

    // sigillo vermiglione (a lettere bianche, scolpite): l'iniziale del testo, in basso a destra
    const s = Math.max(30, Math.min(78, tc.size * 0.24)) * sx;
    const pad = tc.size * 0.14;
    const right = Math.min(W - 18, tc.rect.left + tc.rect.width - pad * 0.6);
    const top = tc.rect.top + tc.rect.height - pad * 0.15;
    const seal = document.createElement('canvas');
    seal.width = seal.height = Math.ceil(s);
    const q = seal.getContext('2d');
    q.fillStyle = '#00ff00';
    const r = s * 0.06;
    q.beginPath(); q.roundRect ? q.roundRect(0, 0, s, s, r) : q.rect(0, 0, s, s); q.fill();
    q.globalCompositeOperation = 'destination-out';
    q.lineWidth = s * 0.035;
    q.strokeStyle = '#000';
    q.strokeRect(s * 0.09, s * 0.09, s * 0.82, s * 0.82);
    const ch = (lab.text.trim()[0] || 'T');
    q.font = lab.cssFont(s * 0.62);
    q.textAlign = 'center'; q.textBaseline = 'middle';
    q.fillStyle = '#000';
    q.fillText(lab.font.upper ? ch.toUpperCase() : ch.toUpperCase(), s / 2, s * 0.54);
    g.save();
    g.translate(right * sx - s / 2, top * sy + s / 2);
    g.rotate(-0.025);
    g.drawImage(seal, -s / 2, -s / 2, s, s);
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    if (S.mask) S.mask.dispose();
    S.mask = tex;
    S.rect = tc.rect;
    M.ink.uniforms.uMask.value = tex;
    M.ink.uniforms.uRect.value.set(tc.rect.left / W, 1 - (tc.rect.top + tc.rect.height) / H, (tc.rect.left + tc.rect.width) / W, 1 - tc.rect.top / H);
    return tc;
  }

  /* ---- spruzzi: velocità, inchiostro, acqua ---- */
  const splat = (target, x, y, radius, r, g, b, a, hard = 0) => {
    M.splat.uniforms.hard.value = hard;
    M.splat.uniforms.seed.value = Math.random() * 100;
    M.splat.uniforms.uTarget.value = target.read();
    M.splat.uniforms.point.value.set(x, y);
    M.splat.uniforms.radius.value = radius;
    M.splat.uniforms.color.value.set(r, g, b, a);
    pass(M.splat, target.write(), target.texel);
    target.swap();
  };
  const queue = [];
  const drops = Array.from({ length: MAX_DROPS }, () => ({ x: 0, y: 0, r: 1, s: 0, t: -99 }));
  let dropI = 0;
  let now = 0;

  // una goccia: inchiostro denso al centro, una spinta che lo allarga, qualche schizzo attorno
  function drop(px, py, k = 1) {
    const x = px / S.W, y = 1 - py / S.H;
    const rpx = (isMobile ? 15 : 17) * (0.8 + Math.random() * 0.45) * k;
    const rad = (rpx / S.H) ** 2;
    queue.push(['drop', x, y, rad, 1.8 * k, 0, 0, 0.9]);
    queue.push(['dye', x, y, rad * 5, 0, 0, 0, 0.7]); // acqua attorno: il bordo sanguina
    const d = drops[dropI]; dropI = (dropI + 1) % MAX_DROPS;
    Object.assign(d, { x, y, r: rad * 1.6, s: (reducedMotion ? 14 : 26) * k, t: now });
    const n = 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, dist = rpx * (1.8 + Math.random() * 2.6);
      const sr = rpx * (0.08 + Math.random() * 0.16);
      queue.push(['drop', x + Math.cos(a) * dist / S.W, y + Math.sin(a) * dist / S.H, (sr / S.H) ** 2, 1.4, 0, 0, 0.3]);
    }
  }
  // mescolare: velocità lungo il movimento e un velo d'acqua
  function stir(px, py, dx, dy, k = 1) {
    const x = px / S.W, y = 1 - py / S.H;
    // velocità in celle della griglia al secondo: stessa sensazione su ogni schermo
    const f = SIM.force * k;
    queue.push(['vel', x, y, SIM.radius, (dx / S.W) * S.vel.w * f, (-dy / S.H) * S.vel.h * f, 0, 0]);
    queue.push(['dye', x, y, SIM.radius * 1.4, 0, 0, 0, Math.min(0.12, Math.hypot(dx, dy) * 0.004) * k]);
  }

  /* ---- scrittura del testo con una nuova colata d'inchiostro ---- */
  const ink = M.ink.uniforms;
  const wash = { v: 0 }; // quanto si scioglie il testo vecchio (0..1)
  let lastReal = performance.now();
  let writeTl = null;
  function write({ animate = true } = {}) {
    if (writeTl) writeTl.kill();
    const tc = makeMask();
    idleSince = now + 3; // mentre si scrive le lettere non riaffiorano da sole
    if (!animate || reducedMotion) {
      ink.uWriting.value = 1; ink.uReveal.value = 1; ink.uSeal.value = 1; wash.v = 0; ink.uSpread.value = 1;
      writeTl = gsap.timeline().to(ink.uWriting, { value: 0, duration: 0.01, delay: 0.6 });
      return;
    }
    const dur = Math.min(2.4, 1.1 + lab.text.length * 0.07);
    ink.uSeal.value = 0;
    queue.push(['calm']); // l'acqua vecchia si ferma: il testo nuovo si scrive su carta quieta
    writeTl = gsap.timeline()
      .set(ink.uReveal, { value: 0 })
      .set(ink.uWriting, { value: 1 })
      .to(ink.uReveal, { value: 1, duration: dur, ease: 'power1.inOut' })
      .set(ink.uSpread, { value: 0.25 }, 0)
      .to(ink.uSpread, { value: 1, duration: dur + 1.4, ease: 'sine.out' }, 0.15)
      .set(ink.uWriting, { value: 0 }, dur + 1.6)
      // il sigillo arriva per ultimo, impresso con un colpo secco
      .to(ink.uSeal, { value: 1, duration: 0.12, ease: 'power2.in' }, dur + 0.25);
  }

  function rewrite() {
    // il testo vecchio si scioglie in una corrente lenta, poi il nuovo si scrive
    if (writeTl) writeTl.kill();
    const r = S.rect;
    if (r && !reducedMotion) {
      for (let i = 0; i < 9; i++) {
        const px = r.left + Math.random() * r.width, py = r.top + Math.random() * r.height;
        const a = Math.random() * Math.PI * 2;
        queue.push(['vel', px / S.W, 1 - py / S.H, SIM.radius * 3, Math.cos(a) * 0.5 * S.vel.w, Math.sin(a) * 0.5 * S.vel.h, 0, 0]);
      }
    }
    gsap.timeline()
      .to(wash, { v: 1, duration: 0.35, ease: 'power1.in' })
      .call(() => { ink.uRestore.value = 0; idleSince = now + 99; }, null, 0)
      .add(() => write({ animate: true }), reducedMotion ? 0.4 : 0.95)
      .to(wash, { v: 0, duration: 0.5 }, reducedMotion ? 0.4 : 0.95)
      .call(() => { idleSince = now; });
  }

  /* ---- passo della simulazione ---- */
  let idleSince = 0;
  function step(dt) {
    // spruzzi in coda (puntatore, gocce, colata)
    for (const [kind, x, y, rad, r, g, b, a] of queue.splice(0)) {
      if (kind === 'calm') {
        M.clear.uniforms.uTexture.value = S.vel.read(); M.clear.uniforms.value.value = 0;
        pass(M.clear, S.vel.write(), S.vel.texel); S.vel.swap();
        M.clear.uniforms.value.value = SIM.pressureClear;
      } else splat(kind === 'vel' ? S.vel : S.dye, x, y, rad, r, g, b, a, kind === 'drop' ? 1 : 0);
    }

    M.curl.uniforms.uVelocity.value = S.vel.read();
    pass(M.curl, S.curl, S.vel.texel);

    M.vorticity.uniforms.uVelocity.value = S.vel.read();
    M.vorticity.uniforms.uCurl.value = S.curl.texture;
    M.vorticity.uniforms.dt.value = dt;
    pass(M.vorticity, S.vel.write(), S.vel.texel); S.vel.swap();

    // gocce attive: la spinta si spegne in poco meno di un secondo
    const ud = M.divergence.uniforms.uDrop.value;
    drops.forEach((d, i) => {
      const age = now - d.t;
      const s = age < 0.9 ? d.s * (1 - age / 0.9) ** 2 : 0;
      ud[i].set(d.x, d.y, d.r * (1 + age * 1.5), s);
    });
    M.divergence.uniforms.uVelocity.value = S.vel.read();
    pass(M.divergence, S.div, S.vel.texel);

    M.clear.uniforms.uTexture.value = S.pres.read();
    pass(M.clear, S.pres.write(), S.pres.texel); S.pres.swap();
    M.pressure.uniforms.uDivergence.value = S.div.texture;
    for (let i = 0; i < SIM.pressureIter; i++) {
      M.pressure.uniforms.uPressure.value = S.pres.read();
      pass(M.pressure, S.pres.write(), S.pres.texel); S.pres.swap();
    }
    M.gradient.uniforms.uPressure.value = S.pres.read();
    M.gradient.uniforms.uVelocity.value = S.vel.read();
    pass(M.gradient, S.vel.write(), S.vel.texel); S.vel.swap();

    const ad = M.advect.uniforms;
    ad.velTexel.value.copy(S.vel.texel); ad.dt.value = dt;
    ad.uVelocity.value = S.vel.read(); ad.uSource.value = S.vel.read(); ad.dissipation.value = SIM.velDissipation; ad.keepB.value = 0;
    pass(M.advect, S.vel.write(), S.vel.texel); S.vel.swap();
    ad.uVelocity.value = S.vel.read(); ad.uSource.value = S.dye.read(); ad.dissipation.value = 0; ad.keepB.value = 1;
    pass(M.advect, S.dye.write(), S.dye.texel); S.dye.swap();

    // inchiostro sulla carta: scrittura, sanguinamento, riaffiorare, macchie
    const idle = now - idleSince;
    ink.uRestore.value = idle > 2.2 ? Math.min(0.5, (idle - 2.2) * 0.12) : 0;
    ink.uRestoreP.value = idle > 2.2 ? Math.min(1.3, (idle - 2.2) * 0.16) : 0;
    ink.dt.value = dt;
    const realNow = performance.now(), realDt = Math.min(0.25, (realNow - lastReal) / 1000);
    lastReal = realNow;
    ink.uWash.value = Math.exp(-realDt * 9 * wash.v);
    ink.uDye.value = S.dye.read();
    pass(M.ink, S.dye.write(), S.dye.texel); S.dye.swap();
  }

  function display(t) {
    M.display.uniforms.uDye.value = S.dye.read();
    M.display.uniforms.uTime.value = t;
    pass(M.display, null);
  }

  allocate();

  /* ---- puntatore ---- */
  const ptr = { x: 0, y: 0, has: false, down: false, downAt: 0, moved: 0 };
  window.addEventListener('pointerdown', (e) => {
    ptr.down = true; ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true; ptr.moved = 0;
    drop(e.clientX, e.clientY);
    idleSince = now;
  });
  window.addEventListener('pointermove', (e) => {
    if (!ptr.has) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true; return; }
    // salti grandi (il puntatore che rientra nella finestra) non devono diventare uragani
    const cl = Math.min(1, 70 / Math.max(1, Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y)));
    const dx = (e.clientX - ptr.x) * cl, dy = (e.clientY - ptr.y) * cl;
    ptr.x = e.clientX; ptr.y = e.clientY;
    const v = Math.hypot(dx, dy);
    if (v < 0.5) return;
    // col mouse senza premere si mescola più piano; premendo o col dito, di più
    const k = e.pointerType === 'mouse' && !ptr.down ? 0.55 : 1;
    stir(e.clientX, e.clientY, dx, dy, k);
    if (v > 2) idleSince = now;
  }, { passive: true });
  const up = () => { ptr.down = false; if (ptr.has && (window.matchMedia('(pointer: coarse)').matches)) ptr.has = false; };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  /* ---- ciclo ---- */
  stage.onFrame((t, dt) => {
    now = t;
    step(Math.max(0.001, dt));
    display(t);
    renderer.setRenderTarget(null);
  });

  let lastW = window.innerWidth, lastH = window.innerHeight;
  let rto = 0;
  stage.onResize(() => {
    clearTimeout(rto);
    rto = setTimeout(() => {
      const w = window.innerWidth, h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < h * 0.15) return; // la barra del browser su telefono: non si rifà nulla
      lastW = w; lastH = h;
      allocate();
      write({ animate: false });
    }, 220);
  });

  lab.onChange(() => rewrite());

  return { write, drop, stir, S, uniforms: M, get queue() { return queue; } };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  const still = document.querySelector('.js-still');
  if (still) still.textContent = lab.text;
  lab.onChange(() => { if (still) still.textContent = lab.text; });
  let exp = null;
  if (webglAvailable()) {
    try { exp = build(); } catch (e) { console.warn(e); exp = null; }
  }
  if (!exp) { noWebGLFallback(); return; }
  await lab.ready();
  exp.write({ animate: true });
  if (debug) window.__exp = exp;
}

start();
