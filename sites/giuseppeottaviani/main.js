// Giuseppe Ottaviani — Eight
// Una tastiera procedurale (corpo scuro satinato, tasti veri, bordo luminoso) istanziata otto volte attraversa
// tutto il sito. Apertura scrubbata: buio, un tasto (il piano a quattro anni), un'ottava, una tastiera, le altre
// sette che chiudono l'ottagono attorno alla camera, la camera che sale e vede l'anello dall'alto mentre compare
// il nome. Poi: una tastiera che suona una melodia di luce, due tastiere (NU NRG), un tunnel di anelli ottagonali
// (uno per album, ognuno è una finestra sul colore dell'album), il setup live che cambia, le otto tastiere che
// diventano un display per i numeri della DJ Mag, l'anello che ruota, l'anello da suonare.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

// video dell'arena (MAGI-2): se si toglie il file, mettere il flag a false (nessuna richiesta 404)
const HAS_VIDEO = true;

// i colori si scrivono così come sono (sRGB) negli shader: niente conversioni
THREE.ColorManagement.enabled = false;

const lenis = smoothScroll();
customCursor();
autoReveal();

const M = isMobile;
const vh = () => window.innerHeight;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/* ------------------------------------------------------------------ */
/* COLORI DEI BLOCCHI: fondo, testo, luce (bordi, tasti accesi, polvere) */
/* ------------------------------------------------------------------ */
const COL = { midnight: '#07080f', bone: '#eef0f7', magenta: '#ff2d95', azzurro: '#2e8bff', acid: '#c8ff2e', ember: '#ff6a2b', violet: '#5b3cff' };
const THEME = {
  midnight: { bg: COL.midnight, fg: COL.bone, glow: '#a596ff', dark: 1 },
  nunrg: { bg: COL.midnight, fg: COL.bone, glow: '#56a8ff', dark: 1 },
  alma: { bg: COL.midnight, fg: COL.bone, glow: COL.magenta, dark: 1 },
  bone: { bg: COL.bone, fg: COL.midnight, glow: COL.violet, dark: 0 },
  magenta: { bg: COL.magenta, fg: COL.midnight, glow: '#ffffff', dark: 0 },
  azzurro: { bg: COL.azzurro, fg: COL.midnight, glow: '#ffffff', dark: 0 },
  acid: { bg: COL.acid, fg: COL.midnight, glow: COL.violet, dark: 0 },
  ember: { bg: COL.ember, fg: COL.midnight, glow: '#fff4d6', dark: 0 },
  violet: { bg: COL.violet, fg: COL.bone, glow: COL.acid, dark: 1 },
};
Object.values(THEME).forEach((th) => { th.cBg = new THREE.Color(th.bg); th.cGlow = new THREE.Color(th.glow); });

/* ------------------------------------------------------------------ */
/* NAV: avanzamento ed etichetta che cambia con letter shuffle          */
/* ------------------------------------------------------------------ */
const nav = document.querySelector('.nav');
const navLabel = document.querySelector('.nav__label');
gsap.to('.nav__progress b', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·—';
function shuffle(el, dur = 0.9, text = null) {
  const final = text || el.dataset.final || el.textContent;
  el.dataset.final = final;
  if (reducedMotion) { el.textContent = final; return; }
  const o = { p: 0 };
  gsap.killTweensOf(el.__o || {});
  el.__o = o;
  gsap.to(o, {
    p: 1, duration: dur, ease: 'power2.out',
    onUpdate: () => {
      const n = Math.floor(o.p * final.length);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) s += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = final; },
  });
}
document.querySelectorAll('[data-shuffle]').forEach((el) => {
  ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => shuffle(el) });
});
let labelNow = navLabel.textContent;
function setLabel(txt) {
  if (!txt || txt === labelNow) return;
  labelNow = txt;
  shuffle(navLabel, 0.5, txt);
}

/* ------------------------------------------------------------------ */
/* VITERBO (catalogo 006): le parole si accendono come tasti            */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-highlight]').forEach((el) => {
  el.innerHTML = el.innerHTML.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="hw">${w}</span>`)).join('');
  if (reducedMotion) return;
  gsap.to(el.querySelectorAll('.hw'), {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '#viterbo', start: 'top 45%', end: 'bottom bottom', scrub: 0.4 },
  });
});

/* ------------------------------------------------------------------ */
/* OTTAGON (catalogo 010): la parola gigante attraversa lo schermo      */
/* ------------------------------------------------------------------ */
const giant = document.querySelector('.ottagon__giant span');
if (giant) {
  gsap.to(giant, {
    x: () => -(giant.offsetWidth + 40), ease: 'none',
    scrollTrigger: { trigger: '.step--ottagon', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
  });
}

/* ------------------------------------------------------------------ */
/* BOTTONE MAGNETICO                                                   */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-magnetic]').forEach((el) => {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    xTo((e.clientX - r.left - r.width / 2) * 0.3);
    yTo((e.clientY - r.top - r.height / 2) * 0.4);
  });
  el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
});

/* ------------------------------------------------------------------ */
/* SUONO: spento di default; l'AudioContext nasce solo al primo click    */
/* piccolo synth: due dente di sega + sub, filtro con inviluppo,        */
/* delay leggero e un riverbero corto generato. Scala minore (la).      */
/* ------------------------------------------------------------------ */
const Sound = (() => {
  let ctx = null, bus = null, master = null, on = false, voices = 0;
  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }
  function init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    // delay in levare, con un passa-basso nel ritorno
    const delay = ctx.createDelay(1); delay.delayTime.value = 0.345;
    const fb = ctx.createGain(); fb.gain.value = 0.3;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    const wet = ctx.createGain(); wet.gain.value = 0.26;
    bus.connect(delay); delay.connect(dlp); dlp.connect(fb); fb.connect(delay); dlp.connect(wet); wet.connect(master);
    // riverbero leggero
    const conv = ctx.createConvolver(); conv.buffer = impulse(2.2, 2.6);
    const rv = ctx.createGain(); rv.gain.value = 0.2;
    bus.connect(conv); conv.connect(rv); rv.connect(master);
    return true;
  }
  function note(midi, vel = 0.8) {
    if (!on || !ctx || voices > 14) return;
    const t = ctx.currentTime, f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.13 * vel, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.05 * vel, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 5;
    lp.frequency.setValueAtTime(320, t);
    lp.frequency.exponentialRampToValueAtTime(600 + 3600 * vel, t + 0.04);
    lp.frequency.exponentialRampToValueAtTime(800, t + 0.7);
    lp.connect(g); g.connect(bus);
    const osc = [['sawtooth', 1, -8], ['sawtooth', 1, 8], ['triangle', 0.5, 0]].map(([type, k, det]) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * k; o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + 1.6);
      return o;
    });
    voices++;
    osc[0].onended = () => { voices--; g.disconnect(); };
  }
  function set(v) {
    if (v && !ctx && !init()) return;
    on = v;
    if (ctx) {
      if (on && ctx.state === 'suspended') ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(on ? 0.75 : 0, ctx.currentTime, 0.05);
    }
    document.querySelectorAll('[data-sound]').forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      const s = b.querySelector('.sound__txt'); if (s) s.textContent = on ? 'Sound off' : 'Sound on';
    });
  }
  return { note, set, get on() { return on; } };
})();
let onSoundOn = () => {};
document.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => {
  Sound.set(!Sound.on);
  if (Sound.on) onSoundOn();
}));

/* ------------------------------------------------------------------ */
/* MODELLO DELLA TASTIERA: 37 tasti (do–do, tre ottave), proporzioni vere */
/* x lungo la tastiera, y in alto, z verso chi suona                     */
/* ------------------------------------------------------------------ */
const KB = 8, NK = 37, NW = 22, U = 0.1;
const WPC = [0, -1, 1, -1, 2, 3, -1, 4, -1, 5, -1, 6];
const KEYS = [];
for (let j = 0; j < NK; j++) {
  const pc = j % 12, oc = (j / 12) | 0, black = WPC[pc] < 0;
  const wi = oc * 7 + (black ? WPC[pc - 1] : WPC[pc]);
  KEYS.push({ j, black, wi, x: (wi - (NW - 1) / 2) * U + (black ? U / 2 : 0) });
}
const KW = { w: 0.092, h: 0.05, d: 0.62, y: 0, z: 0 };       // tasto bianco
const KBL = { w: 0.054, h: 0.06, d: 0.38, y: 0.03, z: -0.12 }; // tasto nero, più alto e più corto
const BODY_HW = 1.26;
const xAt = (f) => {
  const a = Math.max(0, Math.min(NK - 1, Math.floor(f))), b = Math.min(NK - 1, a + 1);
  return lerp(KEYS[a].x, KEYS[b].x, Math.max(0, f - a));
};
// ogni tastiera in un registro diverso; i tasti neri cadono sul bianco sotto: sempre la minore
const OCT = [0, 12, -12, 0, 12, -12, 0, 12];
const midiFor = (k, j) => 48 + (KEYS[j].black ? j - 1 : j) + OCT[k];

// melodie (originali): arpeggio la–fa–do–sol e una voce alta
const MEL = [9, 12, 16, 21, 16, 12, 9, 12, 5, 9, 12, 17, 12, 9, 5, 9, 0, 4, 7, 12, 16, 12, 7, 4, 7, 11, 14, 19, 14, 11, 7, 11];
const TOP = [28, 29, 31, 26];
const OCTAVE = [12, 16, 19, 21, 19, 16, 12, 16, 14, 17, 21, 23, 21, 17, 14, 17];
const CHORD = [9, 12, 16, 21, 28];
const BASS = [9, 5, 0, 7];

// cifre 3×5 per il display della Top 100
const DIG = {
  7: ['111', '001', '001', '001', '001'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
};

/* ------------------------------------------------------------------ */
/* SHADER                                                              */
/* ------------------------------------------------------------------ */
const FOG = /* glsl */`
  uniform vec3 uFog;
  uniform float uFogN, uFogF;
  vec3 fogIt(vec3 c, vec3 w) { return mix(c, uFog, smoothstep(uFogN, uFogF, distance(w, cameraPosition))); }
`;
const LIGHT = /* glsl */`
  uniform vec3 uGlow, uKeyDir;
  uniform float uLight, uDim;
`;
const KEY_VERT = /* glsl */`
  attribute float aGlow;
  attribute float aKind;
  varying vec3 vN; varying vec3 vW; varying float vGlow; varying float vKind; varying float vTop;
  void main() {
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    vGlow = aGlow; vKind = aKind; vTop = step(0.45, position.y);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const KEY_FRAG = FOG + LIGHT + /* glsl */`
  varying vec3 vN; varying vec3 vW; varying float vGlow; varying float vKind; varying float vTop;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(uKeyDir), H = normalize(L + V);
    vec3 base = mix(vec3(0.86, 0.87, 0.9) * uDim, vec3(0.028, 0.03, 0.036), vKind);
    float wrap = pow(max(dot(N, L) * 0.5 + 0.5, 0.0), 2.0);
    float sp = pow(max(dot(N, H), 0.0), mix(34.0, 70.0, vKind)) * mix(0.22, 0.55, vKind);
    float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 col = (base * (0.1 + 0.95 * wrap) + sp) * uLight + uGlow * fr * 0.3 * uLight;
    float g = clamp(vGlow, 0.0, 1.0);
    col = mix(col, uGlow * (0.72 + 0.5 * vTop), g * 0.92) + uGlow * g * 0.2 * vTop;
    gl_FragColor = vec4(fogIt(col, vW), 1.0);
  }
`;
const BODY_VERT = /* glsl */`
  attribute vec2 aBody; // x: allargamento del corpo (per i 25 tasti), y: accensione del bordo
  varying vec3 vN; varying vec3 vNL; varying vec3 vW; varying vec3 vL; varying float vPw; varying float vDW;
  void main() {
    vec3 p = position;
    p.x += sign(p.x) * aBody.x;
    vL = p; vPw = aBody.y; vDW = aBody.x; vNL = normal;
    vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const BODY_FRAG = FOG + LIGHT + /* glsl */`
  varying vec3 vN; varying vec3 vNL; varying vec3 vW; varying vec3 vL; varying float vPw; varying float vDW;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(uKeyDir), H = normalize(L + V);
    vec3 base = vec3(0.07, 0.072, 0.085);
    float wrap = pow(max(dot(N, L) * 0.5 + 0.5, 0.0), 2.0);
    float nh = max(dot(N, H), 0.0);
    float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    // satinato: un lobo largo e morbido più un filo di luce sugli spigoli
    vec3 col = (base * (0.14 + 0.9 * wrap) + vec3(0.06) * pow(nh, 10.0) + vec3(0.22) * pow(nh, 90.0)) * uLight;
    col += uGlow * fr * 0.25 * uLight;
    float top = step(0.7, vNL.y);
    float hw = 1.26 + vDW;
    // pannello comandi dietro ai tasti: otto manopole e un display sottile
    float panel = top * step(vL.z, -0.36);
    float ki = clamp(floor(vL.x / 0.13 + 4.0), 0.0, 7.0);
    float kr = length(vec2(vL.x - (ki - 3.5) * 0.13, vL.z + 0.55));
    col = mix(col, col * 0.45, panel * (1.0 - smoothstep(0.034, 0.04, kr)));
    col += vec3(0.16) * uLight * panel * (1.0 - smoothstep(0.002, 0.006, abs(kr - 0.037)));
    float disp = panel * step(-hw + 0.1, vL.x) * step(vL.x, -hw + 0.3) * (1.0 - smoothstep(0.012, 0.02, abs(vL.z + 0.55)));
    // bordo luminoso: un filo sul perimetro del piano e una fascia sui fianchi
    float ed = min(hw - abs(vL.x), min(vL.z + 0.72, 0.36 - vL.z));
    float rim = top * (1.0 - smoothstep(0.01, 0.022, ed));
    float side = 1.0 - step(0.5, abs(vNL.y));
    float band = side * (1.0 - smoothstep(0.005, 0.012, abs(vL.y + 0.034)));
    col += uGlow * vPw * (rim * 1.1 + band * 1.5 + disp * 0.8);
    gl_FragColor = vec4(fogIt(col, vW), 1.0);
  }
`;
// bagliore finto (niente postprocessing): sprite morbidi, additivi sul buio, velatura colorata sul chiaro
const GLOW_VERT = /* glsl */`
  attribute float aSize; attribute float aAlpha; attribute vec3 aCol;
  uniform float uScale;
  varying float vA; varying vec3 vC;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aAlpha < 0.003 ? 0.0 : min(aSize * uScale / max(-mv.z, 0.05), 300.0);
    vA = aAlpha * (0.35 + 0.65 * smoothstep(0.3, 1.4, -mv.z)); vC = aCol;
  }
`;
const GLOW_FRAG = /* glsl */`
  uniform float uOcc;
  varying float vA; varying vec3 vC;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r2 = dot(d, d) * 4.0;
    if (r2 > 1.0) discard;
    float a = (exp(-r2 * 4.5) - 0.011) * vA;
    gl_FragColor = vec4(vC * a, a * uOcc);
  }
`;
// polvere luminosa: un campo che si ripete attorno alla camera (anche nel tunnel)
const DUST_VERT = /* glsl */`
  attribute vec4 aR;
  uniform vec3 uCam; uniform float uTime, uBox, uScale, uSize;
  varying float vA;
  void main() {
    vec3 p = aR.xyz * uBox + vec3(sin(uTime * 0.11 + aR.w * 6.28), cos(uTime * 0.13 + aR.w * 9.0), sin(uTime * 0.07 + aR.w * 4.0)) * 0.6;
    p = uCam + mod(p - uCam + 0.5 * uBox, uBox) - 0.5 * uBox;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float z = -mv.z;
    gl_PointSize = uSize * uScale / max(z, 0.2) * (0.6 + aR.w * 0.8);
    vA = smoothstep(0.4, 1.8, z) * (1.0 - smoothstep(uBox * 0.28, uBox * 0.5, z)) * (0.3 + 0.7 * aR.w);
  }
`;
const DUST_FRAG = /* glsl */`
  uniform vec3 uColor; uniform float uAlpha, uOcc;
  varying float vA;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d) * 2.0;
    if (r > 1.0) discard;
    float a = (1.0 - r) * (1.0 - r) * vA * uAlpha;
    gl_FragColor = vec4(uColor * a, a * uOcc);
  }
`;
// anello di luce sul pavimento sotto l'ottagono (distanza da un ottagono, iq)
const FLOOR_VERT = /* glsl */`
  varying vec2 vP; varying vec3 vW;
  uniform float uSize;
  void main() { vP = position.xz * uSize; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const FLOOR_FRAG = /* glsl */`
  uniform vec3 uGlow; uniform float uK, uR, uOcc, uSize;
  varying vec2 vP; varying vec3 vW;
  float sdOct(vec2 p, float r) {
    const vec3 k = vec3(-0.9238795325, 0.3826834323, 0.4142135623);
    p = abs(p);
    p -= 2.0 * min(dot(vec2(k.x, k.y), p), 0.0) * vec2(k.x, k.y);
    p -= 2.0 * min(dot(vec2(-k.x, k.y), p), 0.0) * vec2(-k.x, k.y);
    p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
    return length(p) * sign(p.y);
  }
  void main() {
    float d = sdOct(vP, uR);
    float g = exp(-abs(d) * 1.6) * 0.32 + exp(-abs(d) * 9.0) * 0.5 + (1.0 - smoothstep(-uR, 0.0, d)) * 0.06;
    g *= 1.0 - smoothstep(uSize * 0.32, uSize * 0.5, length(vP));
    float a = g * uK;
    gl_FragColor = vec4(uGlow * a, a * uOcc);
  }
`;
const RING_VERT = /* glsl */`
  attribute vec3 aCol;
  varying vec3 vC; varying vec3 vW;
  void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vC = aCol; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const RING_FRAG = FOG + /* glsl */`
  uniform float uTunnel;
  varying vec3 vC; varying vec3 vW;
  void main() { gl_FragColor = vec4(fogIt(vC, vW) * uTunnel, uTunnel); }
`;

/* ------------------------------------------------------------------ */
/* POSE: per ogni blocco, camera + otto tastiere; tra un blocco e      */
/* l'altro si interpolano (posizioni, rotazioni, tasti visibili)        */
/* ------------------------------------------------------------------ */
const A = 3.3;                       // apotema dell'anello
const ORIGIN = new THREE.Vector3(0, 0, 0);
const TS = M ? 0.5 : 1;              // scala del tunnel (su mobile anelli più piccoli)
const ZR = [-16, -28, -40, -52, -64].map((z) => z * (M ? 0.8 : 1)); // anelli degli album
const ZP = (M ? -76 * 0.8 : -76);    // portale di tastiere: Eight
const PORTAL_C = new THREE.Vector3(0, 0, ZP);
const LIVE = new THREE.Vector3(0, 0, ZP - 16);
const RING_C = new THREE.Vector3(0, 0, ZP - 16 + A); // anello del live, della Top 100 e del finale (kb0 sta in LIVE)
const Y = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _e = new THREE.Euler();

function newPose() {
  return {
    cam: new THREE.Vector3(), tgt: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 40, shift: new THREE.Vector2(),
    focus: new THREE.Vector3(), light: 1, dim: 1, keyA: 0, tunnel: 0, fogN: 9, fogF: 40, floorK: 0, floorC: new THREE.Vector3(), floorYaw: 0,
    kb: Array.from({ length: KB }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, lo: 0, hi: NK - 1, pw: 1 })),
  };
}
function lerpPose(o, a, b, e) {
  o.cam.lerpVectors(a.cam, b.cam, e); o.tgt.lerpVectors(a.tgt, b.tgt, e);
  o.up.lerpVectors(a.up, b.up, e).normalize(); o.fov = lerp(a.fov, b.fov, e); o.shift.lerpVectors(a.shift, b.shift, e);
  o.focus.lerpVectors(a.focus, b.focus, e);
  ['light', 'dim', 'keyA', 'tunnel', 'fogN', 'fogF', 'floorK', 'floorYaw'].forEach((k) => { o[k] = lerp(a[k], b[k], e); });
  o.floorC.lerpVectors(a.floorC, b.floorC, e);
  for (let i = 0; i < KB; i++) {
    const k = o.kb[i], ka = a.kb[i], kb = b.kb[i];
    k.p.lerpVectors(ka.p, kb.p, e); k.q.slerpQuaternions(ka.q, kb.q, e);
    k.s = lerp(ka.s, kb.s, e); k.lo = lerp(ka.lo, kb.lo, e); k.hi = lerp(ka.hi, kb.hi, e); k.pw = lerp(ka.pw, kb.pw, e);
  }
}
function qYaw(q, a) { return q.setFromAxisAngle(Y, a); }
// posizione i-esima dell'anello orizzontale: la tastiera guarda il centro (il davanti verso chi sta in mezzo)
function slot(k, i, c, yaw = 0, r = A, dy = 0) {
  const th = yaw + i * Math.PI / 4;
  k.p.set(c.x - Math.sin(th) * r, c.y + dy, c.z - Math.cos(th) * r);
  qYaw(k.q, th);
}
// tastiere non usate: lontane, sotto e dietro, girate (entrano e escono dal buio)
function park(k, i, c) {
  const th = i * Math.PI / 4 + 0.3;
  k.p.set(c.x - Math.sin(th) * 12, c.y - 42, c.z - Math.cos(th) * 12);
  _e.set(0.9, th, 0.4); k.q.setFromEuler(_e);
  k.pw = 0; k.s = 1; k.lo = 0; k.hi = NK - 1;
}
function basePose(o, c) {
  o.up.set(0, 1, 0); o.shift.set(0, 0); o.light = 1; o.dim = 1; o.keyA = 0; o.tunnel = 0; o.fogN = 9; o.fogF = 40;
  o.floorK = 0; o.floorC.copy(c); o.floorYaw = 0;
  for (let i = 0; i < KB; i++) park(o.kb[i], i, c);
}
// inquadra un oggetto (w×h nel mondo) lungo una direzione; shift = spostamento dell'ottica (frazione dello schermo)
let camAspect = window.innerWidth / window.innerHeight;
function frame(o, T, dir, w, h, fov, sx, sy) {
  const tn = Math.tan(fov * Math.PI / 360);
  const d = Math.max(h / (2 * tn), w / (2 * tn * camAspect));
  o.tgt.copy(T); o.focus.copy(T); o.fov = fov; o.shift.set(sx, sy);
  o.cam.copy(dir).normalize().multiplyScalar(d).add(T);
}
const rotY = (v, a) => v.applyAxisAngle(Y, a);

// --- 1. APERTURA ---
const K12 = new THREE.Vector3(KEYS[12].x, 0.02, -A);
const OCT_C = new THREE.Vector3((KEYS[12].x + KEYS[23].x) / 2, 0, -A);
const tmpK = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
const tumble = Array.from({ length: KB }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(1.2 + i * 0.3, i * 0.7, -0.8 + i * 0.2)));
function heroYaw(hp) { return 2 * Math.PI * (0.5 - 0.5 * Math.cos(Math.PI * clamp01((hp - 0.44) / 0.26))); }
function heroLandU(i, hp) {
  // angolo "virtuale": prima dell'inizio della rotazione continua a scorrere, così la seconda tastiera arriva in tempo
  const V = hp < 0.44 ? 2 * Math.PI * (hp - 0.44) / 0.26 : heroYaw(hp);
  const th = i * Math.PI / 4;
  return clamp01((V - th + 1.25) / 1.05);
}
function topDist(fov) {
  const tn = Math.tan(fov * Math.PI / 360), D = 8.6;
  return Math.max(D / 0.9 / (2 * tn), D / (M ? 0.94 : 0.9) / (2 * tn * camAspect));
}
function poseHero(o, hp) {
  basePose(o, ORIGIN);
  o.fogN = 7; o.fogF = 34; o.focus.set(0, 0, 0);
  const k0 = o.kb[0];
  slot(k0, 0, ORIGIN); k0.pw = sm(0.25, 0.34, hp);
  for (let i = 1; i < KB; i++) {
    const k = o.kb[i], u = heroLandU(i, hp), e = easeOut(u);
    slot(tmpK, i, ORIGIN);
    const th = i * Math.PI / 4;
    _v.set(2.2, 2.6, -13); rotY(_v, th);
    k.p.lerpVectors(_v, tmpK.p, e); k.p.y += Math.sin(Math.PI * e) * 0.5;
    _q.copy(tmpK.q).multiply(tumble[i]);
    k.q.slerpQuaternions(_q, tmpK.q, e);
    k.pw = sm(0.8, 1, u);
  }
  // camera: macro sul tasto → ottava → tastiera → centro dell'anello → giro completo → gru verso l'alto
  const top = topDist(36);
  if (hp < 0.07) {
    const u = hp / 0.07;
    o.cam.set(K12.x + 0.04 + 0.02 * u, 0.42 + 0.05 * u, -A + 0.7 + 0.08 * u); o.tgt.copy(K12); o.fov = 30;
  } else if (hp < 0.2) {
    const u = easeIO((hp - 0.07) / 0.13);
    _v.set(K12.x + 0.06, 0.47, -A + 0.78); _v2.set(OCT_C.x, 0.56, -A + 0.98);
    o.cam.lerpVectors(_v, _v2, u);
    _v.copy(K12); _v2.set(OCT_C.x, -0.02, -A - 0.02);
    o.tgt.lerpVectors(_v, _v2, u); o.fov = lerp(30, 34, u);
  } else if (hp < 0.34) {
    const u = easeIO((hp - 0.2) / 0.14);
    _v.set(OCT_C.x, 0.56, -A + 0.98); _v2.set(0.15, 1.15, -A + 2.3);
    o.cam.lerpVectors(_v, _v2, u);
    _v.set(OCT_C.x, -0.02, -A - 0.02); _v2.set(0, -0.06, -A - 0.12);
    o.tgt.lerpVectors(_v, _v2, u); o.fov = lerp(34, 40, u);
  } else if (hp < 0.44) {
    const u = easeIO((hp - 0.34) / 0.1);
    _v.set(0.15, 1.15, -A + 2.3); _v2.set(0, 1.05, 0);
    o.cam.lerpVectors(_v, _v2, u);
    _v.set(0, -0.06, -A - 0.12); _v2.set(0, 0.05, -A);
    o.tgt.lerpVectors(_v, _v2, u); o.fov = lerp(40, 56, u);
  } else if (hp < 0.7) {
    o.cam.set(0, 1.05, 0);
    o.tgt.set(0, 0.05, -A); rotY(o.tgt, heroYaw(hp)); o.fov = 56;
  } else {
    const u = easeIO(clamp01((hp - 0.7) / 0.22));
    o.cam.set(0, lerp(1.05, top, u) + (hp > 0.92 ? -(hp - 0.92) * top * 0.4 : 0), 0.001);
    o.tgt.set(0, lerp(0.05, 0, u), lerp(-A, 0, u));
    o.up.set(0, 1 - u, -u).normalize(); o.fov = lerp(56, 36, u);
  }
  // su mobile (schermo stretto) la camera sta più indietro nei primi piani
  if (M && hp < 0.44) { _v.subVectors(o.cam, o.tgt).multiplyScalar(lerp(1.8, 1, sm(0.34, 0.44, hp))); o.cam.copy(o.tgt).add(_v); }
  o.light = 0.05 + 0.17 * sm(0.03, 0.2, hp) + 0.45 * sm(0.2, 0.36, hp) + 0.34 * sm(0.4, 0.6, hp);
  o.floorK = sm(0.6, 0.86, hp);
  o.keyA = hp * 1.4;
}
// --- 2. VITERBO: una tastiera ---
function poseViterbo(o, lp) {
  basePose(o, ORIGIN);
  slot(o.kb[0], 0, ORIGIN);
  _v.set(0.62, 0.66, 0.95); rotY(_v, (lp - 0.5) * 0.35);
  _v2.set(0, -0.03, -A - 0.18);
  if (M) frame(o, _v2, _v, 2.6 / 0.92, 1.3 / 0.42, 36, 0, 0.42);
  else frame(o, _v2, _v, 2.6 / 0.46, 1.3 / 0.5, 34, 0.42, -0.02);
  o.keyA = 0.6 + lp;
}
// --- 3. NU NRG: due tastiere ---
function poseNunrg(o, lp) {
  basePose(o, ORIGIN);
  const a = o.kb[0], b = o.kb[1];
  if (M) {
    a.p.set(0, 0, -A + 0.3); qYaw(a.q, 0);
    b.p.set(0, 0.42, -A - 0.75); _e.set(0.3, 0, 0); b.q.setFromEuler(_e); b.pw = 1;
    _v.set(0.5, 0.75, 1); rotY(_v, (lp - 0.5) * 0.3); _v2.set(0, 0.1, -A - 0.2);
    frame(o, _v2, _v, 2.6 / 0.9, 2.0 / 0.36, 36, 0, 0.5 + scrollAway.nunrg);
  } else {
    a.p.set(-1.42, 0, -A + 0.05); qYaw(a.q, 0.2);
    b.p.set(1.42, 0, -A + 0.05); qYaw(b.q, -0.2); b.pw = 1;
    _v.set(-0.12, 0.78, 1); rotY(_v, (lp - 0.5) * 0.3); _v2.set(0, -0.05, -A - 0.25);
    frame(o, _v2, _v, 5.6 / 0.42, 1.6 / 0.5, 34, -0.42, -0.02);
  }
  o.keyA = 1.4 + lp;
}
// --- 4. ALBUM: tunnel ---
const ALBUMS = [...document.querySelectorAll('.album')].map((el) => ({ el, theme: THEME[el.dataset.theme], year: el.dataset.year }));
const tunnelFov = M ? 64 : 50;
const tanT = Math.tan(tunnelFov * Math.PI / 360);
function readDist(portal) {
  const r = (portal ? A + 0.9 : A) * TS * (portal ? 1.06 : 1.16);
  return r / (tanT * Math.min(1, camAspect));
}
function tunnelZ(ap) {
  const R = ZR.map((z) => z + readDist(false));
  const keys = [ZR[0] + 22 * TS + 6, R[0], R[1], R[2], R[3], R[4], ZP + readDist(true), ZP + 0.35];
  const ts = [0, 0.07, 0.24, 0.41, 0.58, 0.75, 0.92, 1];
  for (let i = 0; i < ts.length - 1; i++) {
    if (ap <= ts[i + 1]) return lerp(keys[i], keys[i + 1], smoother(clamp01((ap - ts[i]) / (ts[i + 1] - ts[i]))));
  }
  return keys[keys.length - 1];
}
// iride: l'anello i (e il portale, i = 5) si apre dal centro appena il precedente riempie lo schermo
// distanza a cui un anello copre già tutto lo schermo: l'iride del successivo parte da lì, così non resta mai un tratto di solo colore
const dFill = () => { const W2 = window.innerWidth / 2, H2 = window.innerHeight / 2; return (A * TS) / tanT * H2 / (Math.hypot(W2, H2) * 1.04); };
const iris = (i, camZ) => (i === 0 ? 1 : smoother(clamp01((ZR[i - 1] + dFill() - camZ) / 3.2)));
const ringRot = (i, ap) => i * 0.18 + (i % 2 ? -1 : 1) * ap * 0.5;
const portalRot = (ap) => ap * 0.4;
const _X = new THREE.Vector3(), _Yb = new THREE.Vector3(), _Zb = new THREE.Vector3();
function poseAlbums(o, ap) {
  basePose(o, PORTAL_C);
  o.tunnel = 1; o.fogN = 10 * TS + 4; o.fogF = 48; o.light = 0.95;
  const z = tunnelZ(ap), ir = iris(ZR.length, z);
  o.cam.set(0, 0, z); o.tgt.set(0, 0, z - 10); o.fov = tunnelFov; o.focus.set(0, 0, ZP);
  // il portale: otto tastiere in piedi attorno all'asse, tasti verso chi arriva
  for (let i = 0; i < KB; i++) {
    const k = o.kb[i], th = portalRot(ap) + i * Math.PI / 4;
    k.p.set(A * TS * ir * Math.sin(th), A * TS * ir * Math.cos(th), ZP);
    _X.set(Math.cos(th), -Math.sin(th), 0); _Yb.set(0, 0, 1); _Zb.set(-Math.sin(th), -Math.cos(th), 0);
    _m.makeBasis(_X, _Yb, _Zb); k.q.setFromRotationMatrix(_m);
    k.s = TS * Math.max(ir, 0.001); k.pw = 1;
  }
  o.keyA = 2.4 + ap * 2;
}
// --- 5. LIVE ---
function poseLive1(o, lp) {
  basePose(o, LIVE);
  const a = o.kb[0], b = o.kb[1];
  a.p.copy(LIVE); qYaw(a.q, 0);
  b.p.set(LIVE.x, LIVE.y + 0.36, LIVE.z - 0.84); _e.set(0.3, 0, 0); b.q.setFromEuler(_e); b.lo = 0; b.hi = 24; b.pw = 1;
  _v.set(0.75, 0.8, 1); rotY(_v, (lp - 0.5) * 0.35); _v2.set(0, 0.12, LIVE.z - 0.4);
  if (M) frame(o, _v2, _v, 2.7 / 0.92, 1.7 / 0.42, 36, 0, 0.42);
  else frame(o, _v2, _v, 2.7 / 0.44, 1.7 / 0.55, 34, 0.4, -0.02);
  o.keyA = 3.2 + lp;
}
function poseLive2(o, lp) {
  basePose(o, LIVE);
  const a = o.kb[0];
  a.p.copy(LIVE); qYaw(a.q, 0); a.lo = 0; a.hi = 24;
  _v.set(0.6, 0.72, 1); rotY(_v, (lp - 0.5) * 0.4); _v2.set(0, 0, LIVE.z - 0.15);
  if (M) frame(o, _v2, _v, 1.9 / 0.9, 1.1 / 0.4, 36, 0, 0.42);
  else frame(o, _v2, _v, 1.9 / 0.4, 1.1 / 0.5, 32, 0.4, -0.02);
  o.keyA = 3.8 + lp;
}
function poseLive3(o, lp) {
  basePose(o, LIVE);
  // tre lati dell'ottagono: l'anello comincia a formarsi
  slot(o.kb[0], 0, RING_C); slot(o.kb[1], 1, RING_C); slot(o.kb[7], 7, RING_C);
  o.kb[1].pw = o.kb[7].pw = 0.5;
  _v.set(0.25, 0.62, 1); rotY(_v, (lp - 0.5) * 0.35); _v2.set(0, 0, LIVE.z + 0.9);
  if (M) frame(o, _v2, _v, 5.6 / 0.95, 2.6 / 0.42, 40, 0, 0.4);
  else frame(o, _v2, _v, 5.6 / 0.44, 2.6 / 0.6, 38, 0.33, 0);
  o.keyA = 4.4 + lp;
}
function poseOttagon(o, lp) {
  basePose(o, RING_C);
  for (let i = 0; i < KB; i++) slot(o.kb[i], i, RING_C);
  const u = easeIO(lp), top = topDist(40);
  o.cam.set(RING_C.x, lerp(0.75, top * 0.96, u), RING_C.z + lerp(A + (M ? 6.5 : 4.2), 1.2, u));
  o.tgt.set(RING_C.x, lerp(0.5, 0, u), RING_C.z + lerp(-A * 0.4, 0, u));
  o.fov = M ? 52 : 44; o.focus.copy(RING_C);
  o.floorK = 1; o.floorC.copy(RING_C);
  o.keyA = 5 + lp;
}
// --- 6. TOP 100: le otto tastiere in piedi, a lamelle, diventano un display ---
const WALL_C = new THREE.Vector3(RING_C.x, 1.25, RING_C.z - 0.5);
const WALL_PITCH = 0.62, LOUVRE = 0.55;
function poseWall(o, lp) {
  basePose(o, RING_C);
  for (let c = 0; c < KB; c++) {
    const k = o.kb[c];
    _X.set(0, 1, 0); _Yb.set(-Math.sin(LOUVRE), 0, Math.cos(LOUVRE)); _Zb.crossVectors(_X, _Yb);
    _m.makeBasis(_X, _Yb, _Zb); k.q.setFromRotationMatrix(_m);
    k.p.set(WALL_C.x + (c - 3.5) * WALL_PITCH, WALL_C.y, WALL_C.z);
    k.pw = 0.55;
  }
  _v.set(0, 0.06, 1); rotY(_v, (lp - 0.5) * 0.5);
  if (M) frame(o, WALL_C, _v, 5.4 / 0.88, 2.6 / 0.34, 36, 0, 0.44);
  else frame(o, WALL_C, _v, 5.0 / 0.46, 2.6 / 0.62, 32, 0.36, 0);
  o.dim = 0.12; o.keyA = 6 + lp;
}
// --- 7. ORA: l'anello che ruota piano ---
let tNow = 0;
// su mobile il testo scorre sotto il 3D: l'oggetto sale con la pagina invece di restarci sotto
const scrollAway = { now: 0, nunrg: 0 };
function poseNow(o, lp) {
  basePose(o, RING_C);
  const yaw = lp * 0.9 + (reducedMotion ? 0 : tNow * 0.04);
  for (let i = 0; i < KB; i++) slot(o.kb[i], i, RING_C, yaw);
  _v.set(0, 0.56, 1); _v2.set(RING_C.x, -0.3, RING_C.z);
  if (M) frame(o, _v2, _v, 8.8 / 0.95, 5.2 / 0.42, 38, 0, 0.42 + scrollAway.now);
  else frame(o, _v2, _v, 8.8 / 0.5, 5.2 / 0.8, 36, 0.36, 0);
  o.floorK = 1; o.floorC.copy(RING_C); o.floorYaw = yaw; o.keyA = 7 + lp;
}
// --- 8. FINALE: l'anello da suonare ---
function poseFinale(o, lp) {
  basePose(o, RING_C);
  const yaw = reducedMotion ? 0 : tNow * 0.015;
  for (let i = 0; i < KB; i++) slot(o.kb[i], i, RING_C, yaw);
  _v.set(0, 1.3, 0.95); _v2.set(RING_C.x, 0, RING_C.z);
  if (M) frame(o, _v2, _v, 8.8 / 0.98, 7.4 / 0.55, 40, 0, 0.02);
  else frame(o, _v2, _v, 8.8 / 0.7, 7.4 / 0.74, 38, 0, -0.07);
  o.floorK = 1; o.floorC.copy(RING_C); o.floorYaw = yaw; o.keyA = 8 + lp * 0.5;
}

/* ------------------------------------------------------------------ */
/* SCENA                                                               */
/* ------------------------------------------------------------------ */
function buildScene() {
  const stage = createStage({ fov: 40, near: 0.03, far: 220, cameraPosition: [0, 1, 0], toneMapping: THREE.NoToneMapping });
  const { scene, camera, renderer } = stage;
  camAspect = camera.aspect;

  const shared = {
    uGlow: { value: new THREE.Color(THEME.midnight.glow) }, uKeyDir: { value: new THREE.Vector3(-0.4, 0.85, 0.35) },
    uLight: { value: 0 }, uDim: { value: 1 }, uFog: { value: new THREE.Color(COL.midnight) }, uFogN: { value: 9 }, uFogF: { value: 40 },
  };

  // TASTI: un solo InstancedMesh per i 296 tasti delle otto tastiere
  const NI = KB * NK;
  const keyGeo = new THREE.BoxGeometry(1, 1, 1);
  const aGlow = new THREE.InstancedBufferAttribute(new Float32Array(NI), 1); aGlow.setUsage(THREE.DynamicDrawUsage);
  const kinds = new Float32Array(NI);
  for (let i = 0; i < NI; i++) kinds[i] = KEYS[i % NK].black ? 1 : 0;
  keyGeo.setAttribute('aGlow', aGlow);
  keyGeo.setAttribute('aKind', new THREE.InstancedBufferAttribute(kinds, 1));
  const keys = new THREE.InstancedMesh(keyGeo, new THREE.ShaderMaterial({ vertexShader: KEY_VERT, fragmentShader: KEY_FRAG, uniforms: { ...shared } }), NI);
  keys.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  keys.frustumCulled = false;
  scene.add(keys);

  // CORPI
  const bodyGeo = (() => {
    const x0 = -BODY_HW, x1 = BODY_HW, y0 = -0.36, y1 = 0.72, r = 0.07;
    const s = new THREE.Shape();
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r);
    s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r);
    s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 5 });
    g.rotateX(-Math.PI / 2);
    g.computeBoundingBox();
    g.translate(0, -g.boundingBox.max.y, 0);
    return g;
  })();
  const aBody = new THREE.InstancedBufferAttribute(new Float32Array(KB * 2), 2); aBody.setUsage(THREE.DynamicDrawUsage);
  bodyGeo.setAttribute('aBody', aBody);
  const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.ShaderMaterial({ vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, uniforms: { ...shared } }), KB);
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bodies.frustumCulled = false;
  scene.add(bodies);

  // ANELLI DEL TUNNEL: 5 ottagoni di luce (il sesto è fatto di tastiere)
  const NR = ZR.length;
  const ringGeo = new THREE.BoxGeometry(1, 1, 1);
  const ringCol = new Float32Array(NR * 8 * 3);
  ALBUMS.slice(0, NR).forEach((al, i) => { for (let b = 0; b < 8; b++) al.theme.cGlow.toArray(ringCol, (i * 8 + b) * 3); });
  ringGeo.setAttribute('aCol', new THREE.InstancedBufferAttribute(ringCol, 3));
  const ringU = { uTunnel: { value: 0 }, uFog: shared.uFog, uFogN: shared.uFogN, uFogF: shared.uFogF };
  const premul = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const rings = new THREE.InstancedMesh(ringGeo, new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: ringU, ...premul }), NR * 8);
  rings.frustumCulled = false;
  scene.add(rings);
  const side = 2 * A * TS * Math.tan(Math.PI / 8);
  function placeRings(ap) {
    const cz = tunnelZ(ap);
    for (let i = 0; i < NR; i++) {
      const rot = ringRot(i, ap), ir = Math.max(iris(i, cz), 0.001);
      for (let b = 0; b < 8; b++) {
        const th = rot + b * Math.PI / 4;
        _v.set(A * TS * ir * Math.sin(th), A * TS * ir * Math.cos(th), ZR[i]);
        _q.setFromAxisAngle(_Zb.set(0, 0, 1), -th);
        _v2.set((side + 0.06 * TS) * ir, 0.05 * TS, 0.05 * TS);
        _m.compose(_v, _q, _v2);
        rings.setMatrixAt(i * 8 + b, _m);
      }
    }
    rings.instanceMatrix.needsUpdate = true;
  }
  placeRings(0);

  // BAGLIORE: un punto per tasto, punti lungo il bordo di ogni tastiera e lungo gli anelli
  const EP = 12, RP = 5;
  const NG = NI + KB * EP + NR * 8 * RP;
  const gGeo = new THREE.BufferGeometry();
  const gPos = new Float32Array(NG * 3), gSize = new Float32Array(NG), gA = new Float32Array(NG), gCol = new Float32Array(NG * 3);
  const mk = (arr, n) => { const a = new THREE.BufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const gPosA = mk(gPos, 3), gSizeA = mk(gSize, 1), gAA = mk(gA, 1), gColA = mk(gCol, 3);
  gGeo.setAttribute('position', gPosA); gGeo.setAttribute('aSize', gSizeA); gGeo.setAttribute('aAlpha', gAA); gGeo.setAttribute('aCol', gColA);
  const glowU = { uScale: { value: 800 }, uOcc: { value: 0 } };
  const glow = new THREE.Points(gGeo, new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: glowU, ...premul }));
  glow.frustumCulled = false; glow.renderOrder = 3;
  scene.add(glow);
  // i punti degli anelli non si muovono: posizioni e colori una volta sola (la rotazione la aggiorna placeRingGlow)
  const ringIris = new Float32Array(NR);
  function placeRingGlow(ap) {
    let n = NI + KB * EP;
    const cz = tunnelZ(ap);
    for (let i = 0; i < NR; i++) {
      const rot = ringRot(i, ap), c = ALBUMS[i].theme.cGlow, ir = iris(i, cz);
      ringIris[i] = ir;
      for (let b = 0; b < 8; b++) {
        const th = rot + b * Math.PI / 4;
        for (let s = 0; s < RP; s++, n++) {
          const off = ((s + 0.5) / RP - 0.5) * side * ir;
          gPos[n * 3] = A * TS * ir * Math.sin(th) + Math.cos(th) * off;
          gPos[n * 3 + 1] = A * TS * ir * Math.cos(th) - Math.sin(th) * off;
          gPos[n * 3 + 2] = ZR[i];
          gSize[n] = 0.6 * TS;
          c.toArray(gCol, n * 3);
        }
      }
    }
  }
  placeRingGlow(0);

  // POLVERE
  const ND = M ? 420 : 1100;
  const dGeo = new THREE.BufferGeometry();
  const dR = new Float32Array(ND * 4);
  for (let i = 0; i < ND * 4; i++) dR[i] = Math.random();
  dGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3));
  dGeo.setAttribute('aR', new THREE.BufferAttribute(dR, 4));
  const dustU = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uBox: { value: 18 }, uScale: { value: 800 }, uSize: { value: M ? 0.03 : 0.024 },
    uColor: { value: new THREE.Color() }, uAlpha: { value: 0.8 }, uOcc: { value: 0 } };
  const dust = new THREE.Points(dGeo, new THREE.ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, uniforms: dustU, ...premul }));
  dust.frustumCulled = false; dust.renderOrder = 2;
  scene.add(dust);

  // PAVIMENTO: l'anello di luce sotto l'ottagono
  const FS = 16;
  const floorU = { uGlow: shared.uGlow, uK: { value: 0 }, uR: { value: A + 0.15 }, uOcc: { value: 0 }, uSize: { value: FS } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG, uniforms: floorU, ...premul }));
  floor.scale.set(FS, 1, FS); floor.renderOrder = 1; floor.frustumCulled = false;
  scene.add(floor);

  /* ---------------- PIANO DELLE SEZIONI ---------------- */
  const POSES = { hero: poseHero, viterbo: poseViterbo, nunrg: poseNunrg, albums: poseAlbums, live1: poseLive1, live2: poseLive2, live3: poseLive3, ottagon: poseOttagon, r98: poseWall, r89: poseWall, r78: poseWall, now: poseNow, outro: poseFinale };
  const PINNED = { hero: 1, viterbo: 1, albums: 1, ottagon: 1, outro: 1 };
  const plan = Object.keys(POSES).map((id) => {
    const el = document.getElementById(id);
    const th = THEME[el.dataset.theme] || THEME.midnight;
    return { id, el, th, pose: POSES[id], label: el.dataset.label, num: el.querySelector('[data-count]') ? +el.querySelector('[data-count]').dataset.count : 0, top: 0, h: 1 };
  });
  const byId = Object.fromEntries(plan.map((p) => [p.id, p]));
  let marks = [];
  function measure() {
    const y0 = lenis ? lenis.scroll : window.scrollY;
    plan.forEach((p) => { const r = p.el.getBoundingClientRect(); p.top = r.top + y0; p.h = r.height; });
    marks = plan.map((p) => {
      let a = p.top - vh() * 0.3, b = p.top + p.h - vh() * 0.8;
      if (b < a) { a = b = p.top + p.h / 2 - vh() * 0.55; }
      return { a, b, p };
    });
    marks[0].a = -1e9;
    ALBUMS.forEach((al) => { al.w = Math.max(al.el.querySelector('.album__name').offsetWidth, al.el.querySelector('em').offsetWidth); });
  }
  measure();
  ScrollTrigger.addEventListener('refresh', measure);
  // i font e il video cambiano l'altezza dei blocchi dopo il primo calcolo: si rimisura
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  if ('ResizeObserver' in window) {
    let roT = 0;
    new ResizeObserver(() => { clearTimeout(roT); roT = setTimeout(measure, 120); }).observe(document.querySelector('main'));
  }
  function stateAt(y) {
    for (let i = 0; i < marks.length - 1; i++) {
      const m = marks[i], n = marks[i + 1];
      if (y <= m.b) return [m.p, m.p, 0];
      if (y < n.a) return [m.p, n.p, (y - m.b) / Math.max(1, n.a - m.b)];
    }
    const l = marks[marks.length - 1];
    return [l.p, l.p, 0];
  }
  const lpOf = (p, y) => (PINNED[p.id] ? clamp01((y - p.top) / Math.max(1, p.h - vh())) : clamp01((y - p.top + vh()) / (p.h + vh())));

  /* ---------------- LUCE DEI TASTI: melodie, colpi, cifre ---------------- */
  const hit = new Float32Array(NI), press = new Float32Array(NI), target = new Float32Array(NI), glowV = new Float32Array(NI), hover = new Float32Array(NI);
  const STEP = M ? 30 : 34; // pixel di scroll per nota
  let lastStep = null, lastHp = 0, lastNoteT = 0, clock = 0;
  function strike(k, j, amt = 1, sound = false, vel = 0.5) {
    const i = k * NK + j;
    hit[i] = Math.max(hit[i], amt); press[i] = 1;
    if (sound && Sound.on && clock - lastNoteT > 0.05) { Sound.note(midiFor(k, j), vel); lastNoteT = clock; }
  }
  const landed = (hp) => { let n = 1; for (let i = 1; i < KB; i++) if (heroLandU(i, hp) >= 1) n++; return n; };
  // una nota per passo di scroll, secondo il blocco
  function onStep(p, s, lp) {
    const fwd = true;
    switch (p.id) {
      case 'hero': {
        if (lp < 0.065) return;
        if (lp < 0.2) { strike(0, OCTAVE[s % OCTAVE.length], 1, fwd); return; }
        if (lp < 0.42) { strike(0, MEL[s % 32], 1, fwd); if (s % 8 === 0) strike(0, TOP[(s >> 3) % 4], 1); return; }
        if (lp < 0.72) { const n = landed(lp); strike(s % n, MEL[(s + 5 * (s % n)) % 32], 1, fwd); return; }
        return;
      }
      case 'viterbo': strike(0, MEL[s % 32], 1, fwd); if (s % 8 === 0) strike(0, TOP[(s >> 3) % 4], 1, fwd, 0.35); return;
      case 'nunrg': if ((s >> 2) % 2) strike(1, MEL[(s + 16) % 32], 1, fwd); else strike(0, MEL[s % 32], 1, fwd); return;
      case 'live1': strike(1, MEL[s % 32], 1, fwd); if (s % 4 === 0) strike(0, BASS[(s >> 2) % 4], 1, false); return;
      case 'live2': strike(0, MEL[(s * 3) % 32], 1, fwd); return;
      case 'live3': strike(0, MEL[s % 32], 1, fwd); return;
      case 'ottagon': case 'now': strike(s % 8, MEL[(s + 3 * (s % 8)) % 32], 1, fwd); return;
      default:
    }
  }
  // cometa di luce che gira attorno all'anello
  function comet(head, w, width = 0.06, base = 0) {
    for (let k = 0; k < KB; k++) {
      for (let j = 0; j < NK; j++) {
        const u = (k + j / NK) / KB;
        let d = head - u; d -= Math.floor(d);
        const v = (Math.exp(-d / width) + base) * w;
        const i = k * NK + j;
        if (v > target[i]) target[i] = v;
      }
    }
  }
  function digits(num, w, colDelay = 0, mix = 1) {
    const s = String(num).padStart(2, '0');
    for (let c = 0; c < KB; c++) {
      const di = c < 3 ? 0 : c > 4 ? 1 : -1;
      if (di < 0) continue;
      const col = c < 3 ? c : c - 5;
      const g = DIG[s[di]];
      for (let j = 0; j < NK; j++) {
        const kk = KEYS[j];
        if (kk.black) continue;
        const row = 4 - Math.floor((kk.wi - 1) / 4);
        if (kk.wi < 1 || row < 0 || row > 4) continue;
        if (g[row][col] === '1') { const i = c * NK + j; target[i] = Math.max(target[i], w * mix); }
      }
    }
  }
  function program(p, lp, w, t, other, e) {
    if (w <= 0.001) return;
    switch (p.id) {
      case 'hero': {
        target[12] = Math.max(target[12], w * load.v * (lp < 0.19 ? 1 : 0.3));
        if (lp > 0.68) comet(lp * 2.6 + t * 0.06, w * sm(0.68, 0.76, lp), 0.08, 0.04);
        return;
      }
      case 'albums': comet(lp * 3 + t * 0.05, w * 0.9, 0.1, 0.06); return;
      case 'ottagon': comet(lp * 2 + t * 0.07, w, 0.07, 0.03); return;
      case 'now': comet(lp * 1.5 + t * 0.05, w * 0.85, 0.05, 0.02); return;
      case 'outro': comet(t * 0.03, w * 0.5, 0.04, 0.04); return;
      case 'r98': case 'r89': case 'r78': {
        if (other && other.num) {
          // tra due numeri: le colonne cambiano una dopo l'altra
          for (let c = 0; c < KB; c++) {
            const ec = clamp01(e * 1.7 - c * 0.1);
            const sel = ec > 0.5 ? other.num : p.num;
            digitsCol(sel, c, w);
          }
          return;
        }
        digits(p.num, w);
        return;
      }
      default:
    }
  }
  function digitsCol(num, c, w) {
    const s = String(num).padStart(2, '0');
    const di = c < 3 ? 0 : c > 4 ? 1 : -1;
    if (di < 0) return;
    const col = c < 3 ? c : c - 5, g = DIG[s[di]];
    for (let j = 0; j < NK; j++) {
      const kk = KEYS[j];
      if (kk.black || kk.wi < 1) continue;
      const row = 4 - Math.floor((kk.wi - 1) / 4);
      if (row < 0 || row > 4) continue;
      if (g[row][col] === '1') { const i = c * NK + j; target[i] = Math.max(target[i], w); }
    }
  }

  /* ---------------- PUNTATORE: i tasti si suonano ---------------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  let rayDirty = false, hoverI = -1, downId = null, downX = 0, downY = 0, downT = 0, dragging = false, lastPlayed = -1;
  const cursorEl = () => document.querySelector('.cursor');
  const isUI = (el) => el && el.closest && el.closest('a, button, input, label');
  function pick(x, y) {
    ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    keys.boundingSphere = null;
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObject(keys, false)[0];
    return h ? h.instanceId : -1;
  }
  function play(i) {
    const k = (i / NK) | 0, j = i % NK;
    hit[i] = 1; press[i] = 1;
    Sound.note(midiFor(k, j), 0.85);
  }
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); rayDirty = true; }
    if (dragging && e.pointerType === 'mouse') {
      const i = pick(e.clientX, e.clientY);
      if (i >= 0 && i !== lastPlayed) { play(i); lastPlayed = i; }
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (isUI(e.target) || e.button > 0) return;
    downId = e.pointerId; downX = e.clientX; downY = e.clientY; downT = performance.now();
    if (e.pointerType === 'mouse') {
      const i = pick(e.clientX, e.clientY);
      if (i >= 0) { play(i); lastPlayed = i; dragging = true; }
    }
  }, { passive: true });
  window.addEventListener('pointerup', (e) => {
    dragging = false; lastPlayed = -1;
    // al tocco: suona solo se è un tap (non uno scroll)
    if (e.pointerType !== 'mouse' && e.pointerId === downId && !isUI(e.target)
      && Math.hypot(e.clientX - downX, e.clientY - downY) < 12 && performance.now() - downT < 450) {
      const i = pick(e.clientX, e.clientY);
      if (i >= 0) play(i);
    }
    downId = null;
  }, { passive: true });
  window.addEventListener('pointercancel', () => { dragging = false; downId = null; }, { passive: true });
  onSoundOn = () => { [9, 12, 16, 21].forEach((j, n) => setTimeout(() => { hit[j] = 1; press[j] = 1; Sound.note(midiFor(0, j), 0.6); }, n * 110)); };

  /* ---------------- AGGIORNAMENTO DELLE ISTANZE ---------------- */
  const KM = Array.from({ length: KB }, () => new THREE.Matrix4());
  const one = new THREE.Vector3();
  const kM = keys.instanceMatrix.array, bM = bodies.instanceMatrix.array;
  const bodyArr = aBody.array, glowArr = aGlow.array;
  function writeKeys(P, glowC) {
    for (let k = 0; k < KB; k++) {
      const kb = P.kb[k];
      one.setScalar(kb.s);
      KM[k].compose(kb.p, kb.q, one);
      const e = KM[k].elements;
      const lo = kb.lo, hi = kb.hi;
      const x0 = xAt(lo), x1 = xAt(hi), cx = (x0 + x1) / 2;
      bodyArr[k * 2] = (x1 - x0) / 2 + U / 2 + 0.16 - BODY_HW;
      bodyArr[k * 2 + 1] = kb.pw;
      // corpo: la parte visibile resta centrata
      for (let n = 0; n < 16; n++) bM[k * 16 + n] = e[n];
      for (let j = 0; j < NK; j++) {
        const K = KEYS[j], d = K.black ? KBL : KW, i = k * NK + j;
        const v = clamp01(j - lo + 1) * clamp01(hi - j + 1);
        const tx = K.x - cx, ty = d.y - press[i] * 0.022 - (1 - v) * 0.05, tz = d.z;
        const sx = d.w * v, sy = d.h * Math.max(v, 0.001), sz = d.d * v;
        const o = i * 16;
        kM[o] = e[0] * sx; kM[o + 1] = e[1] * sx; kM[o + 2] = e[2] * sx; kM[o + 3] = 0;
        kM[o + 4] = e[4] * sy; kM[o + 5] = e[5] * sy; kM[o + 6] = e[6] * sy; kM[o + 7] = 0;
        kM[o + 8] = e[8] * sz; kM[o + 9] = e[9] * sz; kM[o + 10] = e[10] * sz; kM[o + 11] = 0;
        kM[o + 12] = e[0] * tx + e[4] * ty + e[8] * tz + e[12];
        kM[o + 13] = e[1] * tx + e[5] * ty + e[9] * tz + e[13];
        kM[o + 14] = e[2] * tx + e[6] * ty + e[10] * tz + e[14];
        kM[o + 15] = 1;
        // bagliore del tasto: sopra il tasto, un po' verso chi suona
        const g = glowV[i] * v;
        glowArr[i] = g;
        const lx = tx, ly = d.y + d.h * 0.5 + 0.03, lz = d.z + d.d * 0.15;
        gPos[i * 3] = e[0] * lx + e[4] * ly + e[8] * lz + e[12];
        gPos[i * 3 + 1] = e[1] * lx + e[5] * ly + e[9] * lz + e[13];
        gPos[i * 3 + 2] = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
        gA[i] = g * 0.75; gSize[i] = (K.black ? 0.24 : 0.3) * kb.s;
        glowC.toArray(gCol, i * 3);
      }
      // bordo: punti lungo il filo luminoso davanti
      const hw = (x1 - x0) / 2 + U / 2 + 0.16;
      for (let s = 0; s < EP; s++) {
        const n = NI + k * EP + s;
        const lx = ((s + 0.5) / EP - 0.5) * 2 * hw, ly = -0.02, lz = 0.37;
        gPos[n * 3] = e[0] * lx + e[4] * ly + e[8] * lz + e[12];
        gPos[n * 3 + 1] = e[1] * lx + e[5] * ly + e[9] * lz + e[13];
        gPos[n * 3 + 2] = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
        gA[n] = kb.pw * 0.28; gSize[n] = 0.55 * kb.s;
        glowC.toArray(gCol, n * 3);
      }
    }
    keys.instanceMatrix.needsUpdate = true; bodies.instanceMatrix.needsUpdate = true;
    aGlow.needsUpdate = true; aBody.needsUpdate = true;
  }

  /* ---------------- FONDO, NAV, TESTI SOPRA IL 3D ---------------- */
  const bgBase = document.querySelector('.bg__base');
  const bgWipe = document.querySelector('.bg__wipe');
  const css = { base: '', wipe: '', clip: '', nav: '', veil: '' };
  const proj = new THREE.Vector3();
  function paint(base, wipe, clip, navFg, veil = base) {
    // velo dietro la nav nel colore del blocco: il testo che sale non passa sotto il logo
    if (css.veil !== veil) { nav.style.setProperty('--nav-bg', veil); css.veil = veil; }
    if (css.base !== base) { bgBase.style.background = base; css.base = base; }
    if (wipe && css.wipe !== wipe) { bgWipe.style.background = wipe; css.wipe = wipe; }
    if (css.clip !== clip) { bgWipe.style.clipPath = clip; css.clip = clip; }
    if (css.nav !== navFg) { nav.style.setProperty('--nav-fg', navFg); css.nav = navFg; }
  }
  const toPx = (v) => { const W = window.innerWidth, H = window.innerHeight; return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  // ottagono proiettato di un anello del tunnel: è la finestra sul colore dell'album
  function octagonClip(z, rot, apo, k = 1) {
    const R = apo / Math.cos(Math.PI / 8);
    const pts = [];
    proj.set(0, 0, z).project(camera);
    const [ox, oy] = toPx(proj);
    for (let v = 0; v < 8; v++) {
      const th = rot + Math.PI / 8 + v * Math.PI / 4;
      proj.set(R * Math.sin(th), R * Math.cos(th), z).project(camera);
      const [x, y] = toPx(proj);
      pts.push(`${(ox + (x - ox) * k).toFixed(1)}px ${(oy + (y - oy) * k).toFixed(1)}px`);
    }
    return `polygon(${pts.join(',')})`;
  }
  const apoPx = (dist) => (A * TS) / (Math.max(dist, 0.001) * Math.tan(camera.fov * Math.PI / 360)) * (window.innerHeight / 2);

  const steps = [...document.querySelectorAll('.hstep')].map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to, a: -1 }));
  const stepN = document.querySelector('.hstep__n');
  const nameEl = document.querySelector('.hero__name'), tagEl = document.querySelector('.hero__tag');
  const introEl = document.querySelector('.albums__intro');
  const arena = document.querySelector('.arena'), vid = document.querySelector('.arena__video');
  let lastN = '', lastG = -1, lastTag = -1, vidOn = false, vidOp = -1;
  ALBUMS.forEach((al) => { al.s = -1; al.o = -1; });

  function heroText(hp, inHero) {
    steps.forEach((s) => {
      let a = inHero ? sm(s.from, s.from + 0.022, hp) * (1 - sm(s.to - 0.022, s.to, hp)) : 0;
      if (reducedMotion) a = a > 0.5 ? 1 : 0;
      a = Math.round(a * 100) / 100;
      if (a === s.a) return;
      s.a = a;
      s.el.style.opacity = a; s.el.style.visibility = a > 0 ? 'visible' : 'hidden';
      s.el.style.transform = `translateY(${((1 - a) * 18).toFixed(1)}px)`;
    });
    const n = String(Math.max(2, landed(hp)));
    if (n !== lastN) { stepN.textContent = n; lastN = n; }
    const g = Math.round(sm(0.8, 0.97, hp) * 100) / 100;
    if (g !== lastG) {
      lastG = g;
      nameEl.style.opacity = sm(0.79, 0.86, hp);
      nameEl.style.setProperty('--g', Math.round(200 + 700 * g));
      nameEl.style.setProperty('--t', `${(0.06 - 0.085 * g).toFixed(3)}em`);
    }
    const ta = Math.round(sm(0.9, 0.96, hp) * 100) / 100;
    if (ta !== lastTag) { lastTag = ta; tagEl.style.opacity = ta; tagEl.style.transform = `translateY(${((1 - ta) * 12).toFixed(1)}px)`; }
  }

  // titoli degli album: crescono con l'anello (sono dentro il suo ottagono) e svaniscono attraversandolo
  function albumText(camZ, active) {
    const H = window.innerHeight;
    ALBUMS.forEach((al, i) => {
      const portal = i === NR;
      const z = portal ? ZP : ZR[i];
      const dist = camZ - z;
      let s = 0, o = 0;
      if (active && dist > 0.05) {
        const ref = apoPx(readDist(portal)) * (portal ? 1.25 : 1);
        s = apoPx(dist) / ref;
        o = sm(0.5, 0.8, s) * (1 - sm(1.3, 1.85, s)) * sm(0.2, 0.9, iris(i, camZ));
      }
      s = Math.min(s, 2.6);
      o = Math.round(o * 100) / 100;
      if (o === al.o && (o === 0 || Math.abs(s - al.s) < 0.002)) return;
      al.o = o; al.s = s;
      al.el.style.opacity = o; al.el.style.visibility = o > 0 ? 'visible' : 'hidden';
      // il titolo resta dentro l'ottagono (su mobile l'anello è più stretto del testo)
      const fit = (1.5 * apoPx(Math.max(dist, 0.05)) * (portal ? 0.82 : 1)) / (al.w || 1);
      if (o > 0) al.el.style.transform = `scale(${Math.min(fit, 0.35 + 0.65 * s).toFixed(3)})`;
    });
    void H;
  }

  /* ---------------- CICLO ---------------- */
  const P = newPose(), PA = newPose(), PB = newPose();
  const gA2 = new THREE.Color(), gB2 = new THREE.Color(), glowC = new THREE.Color(), fogC = new THREE.Color();
  const camRight = new THREE.Vector3(), camUp = new THREE.Vector3();
  let ringAp = -1, lastDom = null, introOp = -1;
  const load = { v: reducedMotion ? 1 : 0 };

  stage.onFrame((t, dt, ptr) => {
    clock = t; tNow = t;
    const tt = reducedMotion ? 0 : t;
    const y = lenis ? lenis.scroll : window.scrollY;
    const [pa, pb, f] = stateAt(y);
    const e = easeIO(f);
    camAspect = camera.aspect;
    if (M) {
      scrollAway.now = Math.max(0, (y - byId.now.top) / vh() - 0.05) * 2;
      scrollAway.nunrg = Math.max(0, (y - byId.nunrg.top) / vh() - 0.1) * 2;
    }

    // pose del blocco (o interpolazione tra due blocchi)
    pa.pose(PA, lpOf(pa, y), tt);
    if (pb !== pa) { pb.pose(PB, lpOf(pb, y), tt); lerpPose(P, PA, PB, e); } else lerpPose(P, PA, PA, 0);
    const hp = lpOf(byId.hero, y);
    const albumsOn = pa.id === 'albums' || pb.id === 'albums';
    const ap = lpOf(byId.albums, y);

    // camera: posizione, mira, ottica spostata (lens shift) e un filo di parallasse col puntatore
    const D = P.cam.distanceTo(P.tgt);
    camera.position.copy(P.cam);
    camera.up.copy(P.up);
    camera.lookAt(P.tgt);
    camRight.set(1, 0, 0).applyQuaternion(camera.quaternion); camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const par = reducedMotion ? 0 : Math.min(0.5, D * 0.035) * (1 - 0.8 * P.tunnel);
    const idle = M ? Math.sin(tt * 0.3) * 0.25 : 0;
    camera.position.addScaledVector(camRight, (ptr.sx + idle) * par).addScaledVector(camUp, ptr.sy * par * 0.6);
    camera.lookAt(P.tgt);
    camera.fov = P.fov; camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -P.shift.x; camera.projectionMatrix.elements[9] = -P.shift.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();

    // colori: luce del blocco e nebbia del colore di fondo
    let thA = pa.th, thB = pb.th;
    let tunnelIdx = 0;
    if (albumsOn) {
      // nel tunnel: quanti anelli abbiamo già attraversato (o che coprono tutto lo schermo)
      const W2 = window.innerWidth / 2, H2 = window.innerHeight / 2, diag = Math.hypot(W2, H2) * 1.04;
      for (let i = 0; i <= NR; i++) {
        const z = i < NR ? ZR[i] : ZP, d = camera.position.z - z;
        const ap2 = i < NR ? A * TS : (A - 0.38) * TS;
        const px = ap2 / Math.max(d, 0.001) / Math.tan(camera.fov * Math.PI / 360) * H2;
        if (d < 0.05 || px > diag) tunnelIdx = i + 1; else break;
      }
    }
    const thBase = albumsOn ? (tunnelIdx === 0 ? THEME.nunrg : ALBUMS[Math.min(tunnelIdx, NR + 1) - 1].theme) : null;
    if (albumsOn && pa.id === 'albums' && pb === pa) {
      const inner = ALBUMS[Math.min(tunnelIdx, NR)].theme;
      thA = thBase; thB = inner;
      const camZ = camera.position.z, zNext = tunnelIdx < NR ? ZR[tunnelIdx] : ZP;
      const k = tunnelIdx <= NR ? sm(30, 6, camZ - zNext) : 0;
      gA2.copy(thBase.cGlow).lerp(inner.cGlow, k); glowC.copy(gA2);
      fogC.copy(thBase.cBg);
    } else {
      gA2.copy((pa.id === 'albums' && thBase) ? thBase.cGlow : thA.cGlow);
      gB2.copy((pb.id === 'albums' && thBase) ? thBase.cGlow : thB.cGlow);
      glowC.copy(gA2).lerp(gB2, e);
      fogC.copy((pa.id === 'albums' && thBase) ? thBase.cBg : thA.cBg).lerp(pb.id === 'albums' && thBase ? thBase.cBg : thB.cBg, e);
    }
    shared.uGlow.value.copy(glowC);
    shared.uFog.value.copy(fogC);
    shared.uFogN.value = P.fogN; shared.uFogF.value = P.fogF;
    shared.uLight.value = P.light * (pa.id === 'hero' && pb === pa ? load.v : 1);
    shared.uDim.value = P.dim;
    shared.uKeyDir.value.set(-0.45 + 0.35 * Math.sin(P.keyA), 0.85, 0.3 + 0.25 * Math.cos(P.keyA * 0.8));
    const darkA = (pa.id === 'albums' && thBase ? thBase : pa.th).dark, darkB = (pb.id === 'albums' && thBase ? thBase : pb.th).dark;
    const occ = lerp(darkA ? 0 : 0.7, darkB ? 0 : 0.7, e);
    glowU.uOcc.value = occ; dustU.uOcc.value = occ; floorU.uOcc.value = occ;

    // tunnel
    ringU.uTunnel.value = P.tunnel;
    rings.visible = P.tunnel > 0.01;
    if (rings.visible && Math.abs(ap - ringAp) > 1e-4) { ringAp = ap; placeRings(ap); placeRingGlow(ap); }

    // luce dei tasti
    target.fill(0);
    const dom = e < 0.5 ? pa : pb;
    program(pa, lpOf(pa, y), 1 - e, tt, pb !== pa ? pb : null, e);
    if (pb !== pa && !(pa.num && pb.num)) program(pb, lpOf(pb, y), e, tt, null, 0);
    // un passo di melodia ogni STEP pixel di scroll
    const s = Math.floor(y / STEP);
    if (lastStep === null) lastStep = s;
    if (s !== lastStep) {
      const lo = Math.min(s, lastStep), hi = Math.max(s, lastStep);
      for (let q = Math.max(lo + 1, hi - 5); q <= hi; q++) onStep(dom, q, lpOf(dom, y));
      lastStep = s;
    }
    // l'apertura: ogni tastiera che arriva accende un accordo
    if (pa.id === 'hero') {
      for (let i = 1; i < KB; i++) if (heroLandU(i, lastHp) < 1 && heroLandU(i, hp) >= 1) CHORD.forEach((j) => strike(i, j, 1, false));
    }
    lastHp = hp;
    // puntatore
    if (rayDirty) {
      rayDirty = false;
      keys.boundingSphere = null;
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObject(keys, false)[0];
      const ni = h ? h.instanceId : -1;
      if (ni !== hoverI) { hoverI = ni; const c = cursorEl(); if (c) c.classList.toggle('is-hover', ni >= 0); }
    }
    const kdec = Math.exp(-dt * 2.6), pdec = Math.exp(-dt * 7);
    for (let i = 0; i < NI; i++) {
      hit[i] *= kdec; press[i] *= pdec;
      hover[i] += ((i === hoverI ? 0.55 : 0) - hover[i]) * Math.min(1, dt * 14);
      glowV[i] = Math.min(1, Math.max(hit[i], target[i], hover[i]));
    }
    writeKeys(P, glowC);
    if (rings.visible) for (let n = NI + KB * EP; n < NG; n++) gA[n] = P.tunnel * (0.45 - 0.25 * occ) * ringIris[((n - NI - KB * EP) / (8 * RP)) | 0];
    else for (let n = NI + KB * EP; n < NG; n++) gA[n] = 0;
    gPosA.needsUpdate = true; gSizeA.needsUpdate = true; gAA.needsUpdate = true; gColA.needsUpdate = true;
    const scale = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    glowU.uScale.value = scale; dustU.uScale.value = scale;

    // polvere e pavimento
    dustU.uCam.value.copy(camera.position); dustU.uTime.value = tt;
    dustU.uColor.value.copy(glowC);
    dustU.uAlpha.value = (pa.id === 'hero' && pb === pa ? sm(0.3, 0.6, hp) : 1) * 0.9;
    floorU.uK.value = P.floorK; floor.visible = P.floorK > 0.005;
    floor.position.set(P.floorC.x, P.floorC.y - 0.17, P.floorC.z); floor.rotation.y = P.floorYaw;

    // FONDO: colore del blocco; il successivo entra a cerchio dal punto 3D, o dall'ottagono dell'anello nel tunnel
    const W = window.innerWidth, H = window.innerHeight;
    if (albumsOn && (pb === pa || pb.id === 'albums')) {
      const i = tunnelIdx, kk = pb === pa ? 1 : e;
      let clip = 'circle(0px at 50% 50%)', wipe = null;
      if (i <= NR) {
        const z = i < NR ? ZR[i] : ZP;
        if (camera.position.z - z > 0.05) {
          wipe = ALBUMS[i].theme.bg;
          const ir = iris(i, tunnelZ(ap));
          clip = i < NR ? octagonClip(z, ringRot(i, ap), A * TS, kk * ir) : octagonClip(z, portalRot(ap), (A - 0.38) * TS, kk * ir);
        }
      }
      paint(thBase.bg, wipe, clip, thBase.fg);
    } else {
      const baseTh = (pa.id === 'albums' && thBase) ? thBase : pa.th;
      const nextTh = (pb.id === 'albums' && thBase) ? thBase : pb.th;
      let clip = 'circle(0px at 50% 50%)';
      if (baseTh.bg !== nextTh.bg && f > 0) {
        proj.copy(P.focus).project(camera);
        let [cx, cy] = toPx(proj);
        if (proj.z > 1 || !Number.isFinite(cx)) { cx = W / 2; cy = H / 2; }
        cx = Math.min(W, Math.max(0, cx)); cy = Math.min(H, Math.max(0, cy));
        const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
        clip = `circle(${(e * R).toFixed(1)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px)`;
      }
      paint(baseTh.bg, nextTh.bg, clip, e < 0.5 ? baseTh.fg : nextTh.fg, e < 0.5 ? baseTh.bg : nextTh.bg);
    }

    // testi agganciati al 3D
    heroText(hp, pa.id === 'hero');
    albumText(camera.position.z, albumsOn);
    const io = Math.round((albumsOn ? 1 - sm(0.035, 0.075, ap) : 0) * 100) / 100;
    if (introEl && io !== introOp) { introOp = io; introEl.style.opacity = io; }

    // etichetta della nav
    let label = dom.label;
    if (dom.id === 'albums') { const al = ALBUMS[Math.min(Math.max(tunnelIdx, 0), NR)]; if (al && al.o > 0.3) label = al.year; }
    if (dom !== lastDom || label !== labelNow) { lastDom = dom; setLabel(label); }

    // video dell'arena: Live 3.0 → OTTAGON, scrubbato e fuso col viola
    if (HAS_VIDEO) {
      const l3 = byId.live3, ot = byId.ottagon;
      if (!vidOn && y > byId.live1.top - vh() * 1.5) {
        vidOn = true; vid.preload = 'auto';
        vid.poster = 'media/arena-poster.jpg';
        vid.src = M ? 'media/arena-mobile.mp4' : 'media/arena.mp4';
        vid.load();
      }
      const wv = (pa.id === 'live3' || pa.id === 'ottagon' ? 1 - e : 0) + (pb !== pa && (pb.id === 'live3' || pb.id === 'ottagon') ? e : 0);
      const op = Math.round(wv * 0.6 * (1 - 0.45 * sm(0.4, 0.9, lpOf(ot, y))) * 100) / 100;
      // a opacità zero il livello esce dal compositing (il blend screen costa anche invisibile)
      if (op !== vidOp) { vidOp = op; arena.style.opacity = op; arena.style.visibility = op > 0 ? 'visible' : 'hidden'; }
      if (vidOn && op > 0 && vid.readyState >= 2 && !vid.seeking) {
        const p = clamp01((y - (l3.top - vh())) / Math.max(1, ot.top + ot.h - vh() - (l3.top - vh())));
        const tv = p * Math.max(0, (vid.duration || 5) - 0.05);
        if (Math.abs(vid.currentTime - tv) > 1 / 30) vid.currentTime = tv;
      }
    }
  });

  stage.onResize(() => { camAspect = camera.aspect; });

  return {
    intro() {
      if (reducedMotion) return;
      gsap.to(load, { v: 1, duration: 1.4, ease: 'power2.out', delay: 0.2 });
    },
  };
}

/* ------------------------------------------------------------------ */
/* AVVIO                                                               */
/* ------------------------------------------------------------------ */
const heroIns = document.querySelectorAll('[data-hero-in]');
gsap.to('.hero__scroll', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=240', scrub: true } });
gsap.fromTo('.hero__kicker', { autoAlpha: 1 }, {
  autoAlpha: 0, ease: 'none', immediateRender: false,
  scrollTrigger: { trigger: '#hero', start: () => `top+=${vh() * 0.25} top`, end: () => `top+=${vh() * 0.7} top`, scrub: true, invalidateOnRefresh: true },
});
if (!reducedMotion) gsap.set(heroIns, { opacity: 0, y: 16 });

const fontReady = document.fonts
  ? Promise.all([document.fonts.load('700 80px Unbounded'), document.fonts.load('500 18px "Instrument Sans"')]).catch(() => {})
  : Promise.resolve();

let scene3d = null;
const sceneReady = fontReady.then(() => {
  if (!webglAvailable()) { noWebGLFallback(); return; }
  try { scene3d = buildScene(); } catch (err) { console.warn('WebGL non disponibile', err); noWebGLFallback(); }
});

boot([sceneReady], {
  onReady: () => {
    if (scene3d) scene3d.intro();
    if (!reducedMotion) gsap.to(heroIns, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.6 });
  },
});
