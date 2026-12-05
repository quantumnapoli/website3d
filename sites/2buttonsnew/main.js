// 2Buttons PLAY — il sito va a tempo.
// Un sequencer (audio.js) fa da orologio: ogni colpo muove la scena nello stesso fotogramma in cui si sente.
// Lo scroll costruisce: cambia il colore della pagina a campiture, monta gli oggetti 3D pezzo per pezzo sul tempo,
// trasforma la griglia di punti nei ritratti a mezzatinta e fa nascere piccole forme che suonano una nota.
import * as THREE from 'three';
import * as A from './audio.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);

const Q = new URLSearchParams(location.search);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('rm');
const MOBILE = matchMedia('(max-width: 900px)').matches;
const root = document.documentElement, body = document.body;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
if (RM) root.classList.add('rm');

/* ---------- colori: gli stessi di style.css ---------- */
const PAL = { paper: '#f1ede2', ink: '#121217', blue: '#2443e8', red: '#ff3b47', yellow: '#ffc93c', sky: '#5a76ff' };
const TONES = {
  paper: { bg: 'paper', fg: 'ink', a: 'blue', b: 'red', c: 'yellow' },
  blue: { bg: 'blue', fg: 'paper', a: 'red', b: 'yellow', c: 'ink' },
  red: { bg: 'red', fg: 'ink', a: 'paper', b: 'ink', c: 'yellow' },
  ink: { bg: 'ink', fg: 'paper', a: 'sky', b: 'red', c: 'yellow' },
  yellow: { bg: 'yellow', fg: 'ink', a: 'blue', b: 'red', c: 'paper' },
};
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const tok = (t, tone) => rgb(PAL[TONES[tone][t] || t]);

/* ---------- musica per zona: quali tracce suonano dove ---------- */
const FULL = { kick: 1, hat: 0.8, clap: 0.8, bass: 1, chord: 1, lead: 1 };
const ZONES = {
  hero: { mix: { kick: 1, hat: 0.7, clap: 0, bass: 0, chord: 0, lead: 0 }, dots: 0 },
  mf1: { mix: { kick: 1, hat: 0.8, clap: 0, bass: 1, chord: 0, lead: 0 }, dots: 0 },
  mf2: { mix: { kick: 1, hat: 0.8, clap: 0.8, bass: 1, chord: 0, lead: 0 }, dots: 0 },
  mf3: { mix: { kick: 1, hat: 0.8, clap: 0.8, bass: 1, chord: 1, lead: 0 }, dots: 1 },
  mf4: { mix: { kick: 1, hat: 0.8, clap: 0.8, bass: 1, chord: 1, lead: 0.7 }, dots: 0 },
  pf: { mix: FULL, dots: 0 },
  tr: { mix: { kick: 0, hat: 0.8, clap: 0, bass: 0.7, chord: 1, lead: 1 }, dots: 2 },
  me: { mix: null, dots: 0 }, // qui decidono i due pulsanti
  va: { mix: FULL, dots: 0 },
  co: { mix: { ...FULL, lead: 0 }, dots: 0 },
  end: { mix: { kick: 0, hat: 0.5, clap: 0, bass: 0.6, chord: 1, lead: 0 }, dots: 3 },
  foot: { mix: { kick: 0, hat: 0.5, clap: 0, bass: 0.6, chord: 1, lead: 0 }, dots: 3 },
};

/* ---------- stato del tempo, letto dalla scena ---------- */
const K = { beat: 0, a: 0, b: 0, kick: 0, hat: 0, clap: 0, lead: 0, hatN: 0, beatN: 0 };
const pads = { a: false, b: false };
const endP = { v: 0 };
const both = { v: 0 };
let entered = false, zone = '', tone = 'paper', scrollDir = 1, autoOn = false, lenis = null;
let W = innerWidth, H = innerHeight, PPU = H / 10;

// fa partire `fn` sul prossimo ottavo (o subito, con movimento ridotto)
const onTime = (fn, n = 2) => { const d = RM ? 0 : A.untilNext(n) * 1000; return d < 12 ? fn() : setTimeout(fn, d); };

/* ---------- testi: parole e ordine d'entrata ---------- */
$$('.js-words').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  words.forEach((w, i) => {
    const o = document.createElement('span'); o.className = 'wd'; o.style.setProperty('--i', i);
    const s = document.createElement('span'); s.textContent = w; o.append(s);
    el.append(o, i < words.length - 1 ? ' ' : '');
  });
});
$$('.b').forEach((el) => {
  const sib = [...el.parentElement.children].filter((c) => c.classList.contains('b'));
  el.style.setProperty('--i', Math.min(12, sib.indexOf(el) * 2));
});
function reveal(el) {
  if (el.classList.contains('is-in')) return;
  onTime(() => {
    el.classList.add('is-in');
    if (el.classList.contains('js-words')) $$('.wd', el).forEach((_, i) => { if (i < 8) setTimeout(() => A.sfx.stamp(), i * A.STEP * 2000); });
  });
}
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && entered) { reveal(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
const flowItems = $$('.b, .js-words').filter((el) => !el.closest('.mf__pin'));

/* ---------- colore della pagina a campiture ---------- */
const bgEl = $('.bg'), wipeEl = $('.bg__wipe'), themeMeta = $('meta[name="theme-color"]');
let wipeTween = null;
function setTone(name, origin) {
  if (name === tone) return;
  tone = name;
  const col = PAL[TONES[name].bg];
  const apply = () => { if (tone !== name) return; body.dataset.tone = name; themeMeta.content = col; scene?.recolor(); };
  if (wipeTween) wipeTween.progress(1);
  if (RM || !entered) { bgEl.style.background = col; apply(); return; }
  const o = origin || [W / 2, scrollDir > 0 ? H : 0];
  gsap.set(wipeEl, { x: o[0], y: o[1], scale: 0, background: col });
  A.sfx.wipe();
  wipeTween = gsap.to(wipeEl, { scale: 1, duration: 0.62, ease: 'power3.out', onComplete() { bgEl.style.background = col; gsap.set(wipeEl, { scale: 0 }); wipeTween = null; } });
  gsap.delayedCall(0.16, apply);
}

function setZone(z, origin) {
  if (z === zone || !ZONES[z]) return;
  zone = z;
  const el = $(`[data-zone="${z}"]`);
  setTone(el.dataset.tone, origin);
  if (z === 'me') applyPads(); else A.setMix(ZONES[z].mix);
  A.setOpen(z === 'foot' ? 0.35 : 1);
  scene?.setDots(ZONES[z].dots);
}

/* ---------- metodo: i due pulsanti accendono metà della musica ciascuno ---------- */
function applyPads() {
  A.setMix({ kick: pads.a ? 1 : 0, bass: pads.a ? 1 : 0, clap: pads.a ? 0.8 : 0, hat: 0.6, chord: pads.b ? 1 : 0, lead: pads.b ? 1 : 0 });
  $('.js-sum-a').classList.toggle('is-on', pads.a);
  $('.js-sum-b').classList.toggle('is-on', pads.b);
  const all = pads.a && pads.b;
  $('.me').classList.toggle('is-both', all);
  gsap.to(both, { v: all ? 1 : 0, duration: RM ? 0 : 0.4, ease: 'back.out(2)' });
}
$$('.js-pad').forEach((btn) => btn.addEventListener('click', () => {
  const k = btn.dataset.pad;
  pads[k] = !pads[k];
  btn.setAttribute('aria-pressed', pads[k]);
  A.sfx.press(k === 'a');
  if (zone === 'me') applyPads();
  if (pads.a && pads.b) scene?.burst(8);
}));

/* ---------- scena ---------- */
function webgl() { if (Q.has('nogl')) return false; try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch { return false; } }

// costruzioni: ogni riga è un pezzo. g = forma, c = colore (a, b, c, fg dipendono dal fondo), p = posizione, s = scala, r = rotazione
const HP = Math.PI / 2;
const button = (x, cap, press, glyph) => [
  { g: 'cyl', c: 'fg', p: [x, -0.2, 0], s: [1.95, 0.34, 1.95] },
  { g: 'cyl', c: cap, p: [x, 0.2, 0], s: [1.55, 0.46, 1.55], press },
  ...(glyph === '+'
    ? [{ g: 'box', c: 'paper', p: [x, 0.47, 0], s: [0.74, 0.08, 0.2], press }, { g: 'box', c: 'paper', p: [x, 0.47, 0], s: [0.2, 0.082, 0.74], press }]
    : [{ g: 'prism', c: 'paper', p: [x + 0.05, 0.47, 0], s: [0.66, 0.6, 0.08], r: [HP, 0, -HP], press }]),
];
const BUILDS = {
  none: { items: [] },
  hero: { oy: -0.1, items: [...button(-1.14, 'a', 'a', '+'), ...button(1.14, 'b', 'b', '>'), { g: 'ball', c: 'c', p: [0, 1.5, -0.4], s: [0.46, 0.46, 0.46], bob: 0.32 }] },
  product: { oy: -0.35, items: [
    { g: 'box', c: 'fg', p: [0, -1.02, 0], s: [1.7, 0.26, 1.7], r: [0, Math.PI / 4, 0] },
    { g: 'cyl', c: 'a', p: [0, -0.15, 0], s: [1.1, 1.5, 1.1] },
    { g: 'cyl', c: 'fg', p: [0, -0.1, 0], s: [1.13, 0.56, 1.13] },
    { g: 'frus', c: 'a', p: [0, 0.9, 0], s: [1.1, 0.6, 1.1] },
    { g: 'cyl', c: 'fg', p: [0, 1.34, 0], s: [0.44, 0.3, 0.44] },
    { g: 'cyl', c: 'b', p: [0, 1.62, 0], s: [0.56, 0.28, 0.56], bob: 0.2 },
    { g: 'ball', c: 'b', p: [0, 0.3, 0], s: [0.36, 0.36, 0.36], orbit: [1.25, 1.1, 0] },
    { g: 'ball', c: 'c', p: [0, 1.1, 0], s: [0.22, 0.22, 0.22], orbit: [0.95, -1.6, 2] },
  ] },
  brand: { oy: -0.2, items: [
    { g: 'box', c: 'fg', p: [0, -1.12, 0], s: [1.2, 0.26, 1.2], r: [0, Math.PI / 4, 0] },
    { g: 'octa', c: 'a', p: [0, 0.36, 0], s: [1.9, 1.9, 1.9], spin: [0, 0.9, 0], pulse: 0.08 },
    { g: 'torus', c: 'b', p: [0, 0.36, 0], s: [2.9, 2.9, 2.9], r: [0.35, 0, 0.3], spin: [0, 0, 0.5] },
    { g: 'ball', c: 'fg', p: [0, 0.36, 0], s: [0.3, 0.3, 0.3], orbit: [1.5, 1.4, 0] },
    { g: 'ball', c: 'c', p: [0, 1.5, 0], s: [0.22, 0.22, 0.22], orbit: [0.8, -2, 1] },
  ] },
  cultural: { oy: -0.25, items: [
    { g: 'box', c: 'fg', p: [0, -1.0, 0], s: [3.0, 0.22, 1.5] },
    { g: 'box', c: 'c', p: [0, -0.79, 0], s: [2.6, 0.2, 1.2] },
    { g: 'cyl', c: 'fg', p: [-0.9, -0.05, 0], s: [0.34, 1.3, 0.34], bob: 0.1 },
    { g: 'cyl', c: 'fg', p: [0, -0.05, 0], s: [0.34, 1.3, 0.34], bob: 0.16 },
    { g: 'cyl', c: 'fg', p: [0.9, -0.05, 0], s: [0.34, 1.3, 0.34], bob: 0.1 },
    { g: 'box', c: 'c', p: [0, 0.7, 0], s: [2.6, 0.2, 1.2] },
    { g: 'prism', c: 'a', p: [0, 1.12, 0], s: [2.7, 0.64, 1.1] },
    { g: 'ball', c: 'b', p: [1.5, 1.7, -0.5], s: [0.5, 0.5, 0.5], pulse: 0.18 },
  ] },
  activation: { oy: 0.05, items: [
    { g: 'torus', c: 'fg', p: [0, 0, 0], s: [3.3, 3.3, 3.3], r: [HP, 0, 0], pulse: 0.1 },
    { g: 'ball', c: 'a', p: [0, 0, 0], s: [1.0, 1.0, 1.0], pulse: 0.22 },
    ...[90, 210, 330].map((d) => ({ g: 'cone', c: 'b', p: [Math.cos(d * Math.PI / 180) * 1.12, Math.sin(d * Math.PI / 180) * 1.12, 0], s: [0.5, 0.8, 0.5], r: [0, 0, (d - 90) * Math.PI / 180], burst: 0.3 })),
    ...[30, 150, 270].map((d) => ({ g: 'box', c: 'fg', p: [Math.cos(d * Math.PI / 180) * 1.25, Math.sin(d * Math.PI / 180) * 1.25, 0], s: [0.32, 0.32, 0.32], spin: [1.2, 1.6, 0], burst: 0.45 })),
  ] },
  method: { oy: 0.05, k: 0.94, items: [
    { g: 'box', c: 'fg', p: [0, -0.46, 0], s: [4.7, 0.16, 2.4] },
    ...button(-1.14, 'a', 'pa', '+'), ...button(1.14, 'b', 'pb', '>'),
    { g: 'ball', c: 'c', p: [0, 0.9, 0], s: [0.5, 0.5, 0.5], both: true, pulse: 0.3 },
  ] },
  final: { oy: 0, k: 1.05, items: [
    { g: 'torus', c: 'b', p: [0, -0.4, 0], s: [4.4, 4.4, 4.4], pulse: 0.06 },
    { g: 'cyl', c: 'fg', p: [0, -0.25, 0], s: [3.1, 0.4, 3.1] },
    { g: 'cyl', c: 'a', p: [0, 0.25, 0], s: [2.5, 0.6, 2.5], press: 'end' },
    { g: 'box', c: 'paper', p: [0, 0.6, 0], s: [1.2, 0.1, 0.32], press: 'end' },
    { g: 'box', c: 'paper', p: [0, 0.6, 0], s: [0.32, 0.102, 1.2], press: 'end' },
  ] },
};

function createScene() {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  cam.position.z = 30;

  /* --- pezzi 3D: tinte piatte a tre toni, niente luci vere --- */
  const celVert = 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const celFrag = 'uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; varying vec3 vN; void main(){ float l = dot(normalize(vN), normalize(vec3(-.42, .72, .55))); gl_FragColor = vec4(l > .55 ? uC0 : (l > .02 ? uC1 : uC2), 1.); }';
  const tri = new THREE.Shape(); tri.moveTo(-0.5, -0.5); tri.lineTo(0.5, -0.5); tri.lineTo(0, 0.5); tri.closePath();
  const GEO = {
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 56),
    frus: new THREE.CylinderGeometry(0.2, 0.5, 1, 56),
    box: new THREE.BoxGeometry(1, 1, 1),
    cone: new THREE.ConeGeometry(0.5, 1, 40),
    ball: new THREE.SphereGeometry(0.5, 36, 24),
    torus: new THREE.TorusGeometry(0.5, 0.045, 12, 72).rotateX(HP),
    octa: new THREE.OctahedronGeometry(0.6),
    prism: new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
  };
  const rig = new THREE.Group(), iso = new THREE.Group();
  rig.add(iso); sc.add(rig);
  const mkPiece = (g) => {
    const mat = new THREE.ShaderMaterial({ vertexShader: celVert, fragmentShader: celFrag, uniforms: { uC0: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() } } });
    const mesh = new THREE.Mesh(GEO[g], mat);
    mesh.visible = false;
    return { g, mesh, mat, item: null, col: { r: 1, g: 1, b: 1 }, cur: { x: 0, y: 0, z: 0, sx: 0.001, sy: 0.001, sz: 0.001, rx: 0, ry: 0, rz: 0 } };
  };
  const need = {};
  Object.values(BUILDS).forEach((b) => { const n = {}; b.items.forEach((it) => { n[it.g] = (n[it.g] || 0) + 1; }); for (const g in n) need[g] = Math.max(need[g] || 0, n[g]); });
  const pool = {}; const pieces = [];
  for (const g in need) { pool[g] = []; for (let i = 0; i < need[g]; i++) { const p = mkPiece(g); pool[g].push(p); pieces.push(p); iso.add(p.mesh); } }
  // i tre toni: i colori scuri si schiariscono sulle facce in luce, gli altri si scuriscono su quelle in ombra
  function tones(p) {
    const { r, g, b } = p.col, lum = 0.3 * r + 0.59 * g + 0.11 * b, u = p.mat.uniforms;
    if (lum < 0.2) { u.uC0.value.set(r + 0.2, g + 0.2, b + 0.21); u.uC1.value.set(r + 0.09, g + 0.09, b + 0.1); u.uC2.value.set(r, g, b); }
    else { u.uC0.value.set(r, g, b); u.uC1.value.set(r * 0.84, g * 0.84, b * 0.86); u.uC2.value.set(r * 0.68, g * 0.68, b * 0.72); }
  }

  let buildName = 'none';
  function build(name) {
    if (name === buildName) return;
    buildName = name;
    const items = BUILDS[name].items, count = {}, used = new Set();
    const base = RM ? 0 : A.untilNext(2);
    items.forEach((it, n) => {
      const i = count[it.g] = (count[it.g] ?? -1) + 1, p = pool[it.g][i];
      used.add(p); p.item = it;
      const r = it.r || [0, 0, 0], [cr, cg, cb] = tok(it.c, tone);
      const to = { x: it.p[0], y: it.p[1], z: it.p[2], sx: it.s[0], sy: it.s[1], sz: it.s[2], rx: r[0], ry: r[1], rz: r[2] };
      gsap.killTweensOf(p.cur); gsap.killTweensOf(p.col);
      if (RM) { Object.assign(p.cur, to); Object.assign(p.col, { r: cr, g: cg, b: cb }); p.mesh.visible = true; return; }
      const delay = base + n * A.STEP;
      if (p.cur.sx < 0.01) { // pezzo nuovo: cade al suo posto
        Object.assign(p.cur, { x: to.x, y: to.y + 1.6, z: to.z, rx: to.rx, ry: to.ry + 1.2, rz: to.rz });
        Object.assign(p.col, { r: cr, g: cg, b: cb });
      } else gsap.to(p.col, { r: cr, g: cg, b: cb, duration: 0.3, delay });
      p.mesh.visible = true;
      gsap.to(p.cur, { ...to, duration: 0.52, ease: 'back.out(1.5)', delay, onStart: () => A.sfx.build(n) });
    });
    pieces.forEach((p, n) => {
      if (used.has(p)) return;
      gsap.killTweensOf(p.cur);
      if (RM) { p.cur.sx = p.cur.sy = p.cur.sz = 0.001; p.mesh.visible = false; return; }
      gsap.to(p.cur, { sx: 0.001, sy: 0.001, sz: 0.001, duration: 0.22, ease: 'power2.in', delay: (n % 6) * 0.03, onComplete: () => { p.mesh.visible = false; } });
    });
  }
  function recolor() {
    pieces.forEach((p) => { if (!p.item || !p.mesh.visible) return; const [r, g, b] = tok(p.item.c, tone); gsap.to(p.col, { r, g, b, duration: RM ? 0 : 0.25 }); });
    const t = TONES[tone], fg = rgb(PAL[t.fg]), bg = rgb(PAL[t.bg]);
    const U = dots.material.uniforms;
    U.uPal.value[0].set(bg[0] + (fg[0] - bg[0]) * 0.3, bg[1] + (fg[1] - bg[1]) * 0.3, bg[2] + (fg[2] - bg[2]) * 0.3);
    U.uPal.value[1].set(...rgb(PAL[t.a])); U.uPal.value[2].set(...rgb(PAL[t.b])); U.uPal.value[3].set(...rgb(PAL[t.c]));
    U.uFg.value.set(...fg);
  }

  /* --- palco: il gruppo dei pezzi segue il riquadro .stage attivo --- */
  const stages = $$('[data-stage]').map((el) => ({ el, name: el.dataset.stage }));
  let stage = null; const jump = { k: 0, x: 0, y: 0, s: 0 };
  const rigNow = { x: 0, y: 0, s: 1 };
  const place = (st) => { const r = st.el.getBoundingClientRect(), b = BUILDS[st.name]; const s = Math.min(r.width / 4.7, r.height / 3.9) / PPU * (b.k || 1); return { x: (r.left + r.width / 2 - W / 2) / PPU, y: (H / 2 - r.top - r.height / 2) / PPU + (b.oy || 0) * s, s, r }; };
  function pickStage() {
    let best = null, bd = 1e9;
    for (const st of stages) {
      const r = st.el.getBoundingClientRect();
      if (r.bottom < H * 0.12 || r.top > H * 0.88 || r.width < 4) continue;
      const d = Math.abs(r.top + r.height / 2 - H / 2);
      if (d < bd) { bd = d; best = st; }
    }
    if (best === stage) return;
    if (best && stage) { const t = place(best); jump.x = rigNow.x - t.x; jump.y = rigNow.y - t.y; jump.s = rigNow.s - t.s; jump.k = 1; gsap.to(jump, { k: 0, duration: RM ? 0 : 0.6, ease: 'power3.inOut', overwrite: true }); }
    else jump.k = 0;
    stage = best;
    build(best ? best.name : 'none');
  }

  /* --- punti: una sola nuvola che passa da una forma all'altra --- */
  const N = MOBILE ? 5200 : 9600;
  const geo = new THREE.BufferGeometry();
  const P = [0, 1, 2, 3].map(() => new Float32Array(N * 4));
  const col = new Float32Array(N * 4), rnd = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { rnd[i * 3] = Math.random(); rnd[i * 3 + 1] = Math.random(); rnd[i * 3 + 2] = i < N / 2 ? 0 : 1; }
  // 2: globo di punti (spirale di Fibonacci)
  { const M = MOBILE ? 620 : 1300; for (let i = 0; i < N; i++) { const j = i % M, y = 1 - (j + 0.5) / M * 2, rr = Math.sqrt(1 - y * y), a = j * 2.39996; P[2].set([Math.cos(a) * rr, y, Math.sin(a) * rr, i < M ? (j % 9 === 0 ? 2.2 : 1) : 0], i * 4); col[i * 4 + 2] = j % 9 === 0 ? 3 : 4; } }
  // 3: bersaglio ad anelli attorno al pulsante finale
  { let i = 0; for (let k = 0; k < 6 && i < N; k++) { const r = 0.5 + k * 0.17, n = Math.round(r * (MOBILE ? 54 : 84)); for (let j = 0; j < n && i < N; j++, i++) { const a = j / n * Math.PI * 2; P[3].set([Math.cos(a) * r, Math.sin(a) * r, k % 2 ? 1 : -1, k % 2 ? 1 : 1.7], i * 4); col[i * 4 + 3] = k % 3 === 0 ? 1 : k % 3 === 1 ? 4 : 2; } }
    for (; i < N; i++) { const a = Math.random() * 6.283; P[3].set([Math.cos(a) * 1.4, Math.sin(a) * 1.4, 1, 0], i * 4); } }
  // 0: griglia sullo schermo, ricalcolata a ogni resize
  const order = [...Array(N).keys()].sort(() => Math.random() - 0.5);
  function gridShape() {
    const gap = MOBILE ? 34 : 46, cols = Math.ceil(W / gap) + 1, rows = Math.ceil(H / gap) + 1, tot = cols * rows;
    for (let n = 0; n < N; n++) {
      const i = order[n], c = n < tot ? n : Math.floor(Math.random() * tot);
      P[0].set([((c % cols) * gap - (cols - 1) * gap / 2) / (W / 2), ((Math.floor(c / cols)) * gap - (rows - 1) * gap / 2) / (H / 2), 0, n < tot ? 3.2 : 0], i * 4);
    }
    geo.attributes.p0 && (geo.attributes.p0.needsUpdate = true);
  }
  gridShape();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  P.forEach((arr, k) => geo.setAttribute('p' + k, new THREE.BufferAttribute(arr, 4)));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3));
  const v4 = () => [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 1));
  const dots = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uAncA: { value: v4() }, uAncB: { value: v4() }, uUnit: { value: [1, 1, 1, 1] }, uFrom: { value: 0 }, uTo: { value: 0 }, uMix: { value: 1 }, uTime: { value: 0 }, uPPU: { value: PPU * DPR },
      uBeat: { value: 0 }, uHat: { value: 0 }, uRip: { value: [new THREE.Vector4(0, 0, 9, 0), new THREE.Vector4(0, 0, 9, 0)] }, uPal: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uFg: { value: new THREE.Vector3() } },
    vertexShader: `
      attribute vec4 p0; attribute vec4 p1; attribute vec4 p2; attribute vec4 p3; attribute vec4 aCol; attribute vec3 aRnd;
      uniform vec4 uAncA[4]; uniform vec4 uAncB[4]; uniform float uUnit[4]; uniform int uFrom; uniform int uTo;
      uniform float uMix; uniform float uTime; uniform float uPPU; uniform float uBeat; uniform float uHat; uniform vec4 uRip[2]; uniform vec3 uPal[4]; uniform vec3 uFg;
      varying vec3 vCol;
      mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
      void shape(int k, out vec2 pos, out float size, out float ci){
        vec4 p = k == 0 ? p0 : k == 1 ? p1 : k == 2 ? p2 : p3;
        vec4 anc = aRnd.z < .5 ? uAncA[k] : uAncB[k];
        vec3 q = p.xyz; float s = p.w;
        if (k == 2) { q.xz = rot(uTime * .32) * q.xz; q.yz = rot(.42) * q.yz; s *= .5 + .75 * smoothstep(-1., 1., q.z); }
        if (k == 3) { q.xy = rot(uTime * .16 * q.z) * q.xy; }
        pos = anc.xy + q.xy * anc.zw; size = s * uUnit[k]; ci = aCol[k];
      }
      void main(){
        vec2 a; vec2 b; float sa; float sb; float ca; float cb;
        shape(uFrom, a, sa, ca); shape(uTo, b, sb, cb);
        float m = clamp((uMix - aRnd.x * .45) / .55, 0., 1.); m = m * m * (3. - 2. * m);
        vec2 pos = mix(a, b, m);
        pos += vec2(sin(aRnd.y * 6.283), cos(aRnd.y * 6.283)) * sin(m * 3.1416) * .7;
        float size = mix(sa, sb, m); float ci = m < .5 ? ca : cb;
        vec3 c = ci < .5 ? uPal[0] : ci < 1.5 ? uPal[1] : ci < 2.5 ? uPal[2] : ci < 3.5 ? uPal[3] : uFg;
        float px = size * uPPU;
        float gain = clamp(7. / max(px, .5), .25, 2.6);
        for (int i = 0; i < 2; i++) {
          float w = exp(-pow((distance(pos, uRip[i].xy) - uRip[i].z * 8.5) / .5, 2.)) * uRip[i].w * exp(-uRip[i].z * 1.5);
          px *= 1. + w * gain;
          if (w > .28 && ci < .5) c = i == 0 ? uPal[1] : uPal[2];
        }
        if (ci > .5 && fract(aRnd.y * 7.13 + uHat) > .93) c = uFg;
        px *= 1. + uBeat * .14 * step(.5, ci);
        vCol = c;
        gl_Position = px < .3 ? vec4(2., 2., 2., 1.) : projectionMatrix * modelViewMatrix * vec4(pos, -20., 1.);
        gl_PointSize = px;
      }`,
    fragmentShader: 'varying vec3 vCol; void main(){ float d = length(gl_PointCoord - .5); float a = 1. - smoothstep(.5 - fwidth(d) * 1.5, .5, d); if (a < .02) discard; gl_FragColor = vec4(vCol, a); }',
  }));
  dots.frustumCulled = false; dots.renderOrder = -1;
  sc.add(dots);
  const DU = dots.material.uniforms;

  // 1: ritratti a mezzatinta. Ogni cella dell'immagine diventa un punto, tanto più grande quanto più è chiara
  const faces = $$('.js-face');
  const faceFit = [1, 1];
  function loadFace(h, src, gamma) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const cols = MOBILE ? 44 : 58, rows = Math.round(cols * img.height / img.width);
        const cv = document.createElement('canvas'); cv.width = cols; cv.height = rows;
        const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, cols, rows);
        const d = cx.getImageData(0, 0, cols, rows).data, cells = [], lums = [];
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const o = (y * cols + x) * 4; if (d[o + 3] < 110) continue; const l = (0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2]) / 255; cells.push([x, y, l]); lums.push(l); }
        lums.sort((p, q) => p - q);
        const lo = lums[Math.floor(lums.length * 0.04)], hi = lums[Math.floor(lums.length * 0.97)];
        faceFit[h] = Math.min(1, (img.width / img.height) / (477 / 680));
        const half = N / 2, start = h * half, ar = rows / cols;
        for (let n = 0; n < half; n++) {
          const i = start + n, c = cells[n < cells.length ? n : Math.floor(Math.random() * cells.length)];
          const l = Math.pow(clamp((c[2] - lo) / (hi - lo)), gamma);
          P[1].set([((c[0] + 0.5) / cols - 0.5) * faceFit[h], (0.5 - (c[1] + 0.5) / rows) * ar * faceFit[h], 0, n < cells.length ? (0.36 + 0.76 * l) * faceFit[h] : 0], i * 4);
          col[i * 4 + 1] = h + 1;
        }
        DU.uUnit.value[1] = 1; faces[h].dataset.cols = cols;
        geo.attributes.p1.needsUpdate = true; geo.attributes.aCol.needsUpdate = true;
        res();
      };
      img.onerror = () => res();
      img.src = src;
    });
  }
  loadFace(0, 'media/persona-a.png', 1.05); loadFace(1, 'media/persona-b.png', 0.8);

  let dotShape = 0;
  function setDots(k) {
    if (RM && k === 1) k = 0; // con movimento ridotto i ritratti restano le foto
    if (k === dotShape) return;
    DU.uFrom.value = dotShape; DU.uTo.value = k; dotShape = k;
    gsap.killTweensOf(DU.uMix);
    if (RM) { DU.uMix.value = 1; return; }
    DU.uMix.value = 0;
    gsap.to(DU.uMix, { value: 1, duration: 1.15, ease: 'power2.inOut', delay: A.untilNext(2) });
  }

  /* --- forme create dallo scroll: nascono sul tempo, suonano una nota e se ne vanno --- */
  const SP = MOBILE ? 10 : 18, sparks = [];
  const spGeo = ['box', 'ball', 'cone', 'prism', 'cyl', 'octa'];
  for (let i = 0; i < SP; i++) { const p = mkPiece(spGeo[i % spGeo.length]); sc.add(p.mesh); sparks.push({ ...p, life: 0, vx: 0, vy: 0, s: 0, k: { v: 0 }, sp: [0, 0, 0] }); }
  let sparkI = 0, note = 0;
  function spark(x, y, vx, vy) {
    if (RM) return;
    const s = sparks[sparkI++ % SP];
    const c = tok(['a', 'b', 'c', 'fg'][Math.floor(Math.random() * 4)], tone);
    Object.assign(s.col, { r: c[0], g: c[1], b: c[2] }); tones(s);
    s.mesh.position.set(x, y, 6); s.vx = vx; s.vy = vy; s.life = 1.9; s.s = 0.3 + Math.random() * 0.34;
    s.sp = [Math.random() * 3 - 1.5, Math.random() * 3 - 1.5, Math.random() * 2 - 1];
    s.mesh.rotation.set(0.6, Math.random() * 3, 0);
    gsap.killTweensOf(s.k); s.k.v = 0; s.mesh.visible = true;
    const d = A.untilNext(1);
    gsap.to(s.k, { v: 1, duration: 0.26, ease: 'back.out(2.6)', delay: d });
    gsap.to(s.k, { v: 0, duration: 0.3, ease: 'power2.in', delay: d + 1.45, onComplete: () => { s.mesh.visible = false; } });
    A.sfx.blip(note++ % 7 + (scrollDir > 0 ? 0 : 3));
  }
  function burst(n, x = rigNow.x, y = rigNow.y) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 2.5 + Math.random() * 3.5; spark(x, y, Math.cos(a) * v, Math.sin(a) * v + 1.5); }
  }
  let acc = 0;
  function onScrollDelta(dy) {
    acc += Math.abs(dy);
    const every = MOBILE ? 320 : 240;
    if (acc < every) return;
    acc = 0;
    const hw = W / 2 / PPU;
    spark((Math.random() < 0.5 ? -1 : 1) * hw * (0.5 + Math.random() * 0.46), (Math.random() - 0.5) * 7.4 - Math.sign(dy) * 1.2, (Math.random() - 0.5) * 0.6, Math.sign(dy) * (0.9 + Math.random()));
  }

  /* --- misure e fotogramma --- */
  function resize() {
    W = innerWidth; H = innerHeight; PPU = H / 10;
    renderer.setSize(W, H, false);
    const hw = W / 2 / PPU;
    cam.left = -hw; cam.right = hw; cam.top = 5; cam.bottom = -5; cam.updateProjectionMatrix();
    DU.uPPU.value = PPU * DPR;
    DU.uAncA.value[0].set(0, 0, hw, 5); DU.uAncB.value[0].copy(DU.uAncA.value[0]);
    DU.uUnit.value[0] = 1 / PPU;
    gridShape();
  }
  addEventListener('resize', resize); resize();

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.tx = e.clientX / W * 2 - 1; ptr.ty = e.clientY / H * 2 - 1; }, { passive: true });

  let time = 0, beatSlot = 0;
  function ripple(amp) {
    const r = DU.uRip.value[beatSlot % 2], second = beatSlot % 2;
    let x = (second ? 1 : -1) * W / PPU * 0.24, y = 0;
    if (dotShape === 1) { const f = faces[second].getBoundingClientRect(); x = (f.left + f.width / 2 - W / 2) / PPU; y = (H / 2 - f.top - f.height / 2) / PPU; }
    else if (stage && ['hero', 'method'].includes(stage.name)) { x = rigNow.x + (second ? 1.14 : -1.14) * rigNow.s; y = rigNow.y; }
    else if (stage) { x = rigNow.x; y = rigNow.y; }
    r.set(x, y, 0, amp); beatSlot++;
  }
  function frame(dt) {
    if (!RM) time += dt;
    if (entered) pickStage();
    // palco
    if (stage) { const t = place(stage); rigNow.x = t.x + jump.x * jump.k; rigNow.y = t.y + jump.y * jump.k; rigNow.s = t.s + jump.s * jump.k; }
    rig.position.set(rigNow.x, rigNow.y, 0); rig.scale.setScalar(rigNow.s);
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    iso.rotation.set(0.62 - ptr.y * 0.1, ptr.x * 0.28 + Math.sin(time * 0.5) * 0.08, 0);
    for (const p of pieces) {
      if (!p.mesh.visible) continue;
      const it = p.item, c = p.cur;
      let x = c.x, y = c.y, z = c.z, k = 1;
      if (it) {
        const pr = it.press === 'a' ? K.a : it.press === 'b' ? K.b : it.press === 'pa' ? (pads.a ? 0.55 + K.a * 0.45 : K.a * 0.12) : it.press === 'pb' ? (pads.b ? 0.55 + K.b * 0.45 : K.b * 0.12) : it.press === 'end' ? Math.max(endP.v, K.a * 0.3) : 0;
        y -= pr * 0.22;
        if (it.bob) y += it.bob * (K.hat * 0.6 + K.beat * 0.4);
        if (it.pulse) k *= 1 + it.pulse * K.beat;
        if (it.burst) { const f = 1 + it.burst * K.beat; x *= f; y *= f; }
        if (it.orbit) { const a = time * it.orbit[1] + it.orbit[2]; x += Math.cos(a) * it.orbit[0]; z += Math.sin(a) * it.orbit[0]; }
        if (it.both) k *= both.v;
        if (it.spin) p.mesh.rotation.set(c.rx + time * it.spin[0], c.ry + time * it.spin[1], c.rz + time * it.spin[2]);
        else p.mesh.rotation.set(c.rx, c.ry, c.rz);
      }
      p.mesh.position.set(x, y, z);
      p.mesh.scale.set(Math.max(0.001, c.sx * k), Math.max(0.001, c.sy * k), Math.max(0.001, c.sz * k));
      tones(p);
    }
    for (const s of sparks) {
      if (!s.mesh.visible) continue;
      s.life -= dt;
      s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.vy -= dt * 0.6;
      s.mesh.rotation.x += s.sp[0] * dt; s.mesh.rotation.y += s.sp[1] * dt; s.mesh.rotation.z += s.sp[2] * dt;
      s.mesh.scale.setScalar(Math.max(0.001, s.s * s.k.v * (1 + K.beat * 0.25)));
    }
    // ancore dei punti: ritratti sulle due figure, globo e bersaglio sul palco attivo
    faces.forEach((f, h) => {
      const r = f.getBoundingClientRect(), w = r.width / PPU;
      (h ? DU.uAncB : DU.uAncA).value[1].set((r.left + r.width / 2 - W / 2) / PPU, (H / 2 - r.top - r.height / 2) / PPU, w, w);
      if (!h && f.dataset.cols) DU.uUnit.value[1] = w / f.dataset.cols * 1.04;
    });
    const R = rigNow.s * 2.15;
    DU.uAncA.value[2].set(rigNow.x, rigNow.y + 0.2 * rigNow.s, R, R);
    DU.uAncA.value[3].set(rigNow.x, rigNow.y - 0.3 * rigNow.s, R * 1.08, R * 0.63); // anelli schiacciati: stanno sul piano del pulsante
    for (const k of [2, 3]) DU.uAncB.value[k].copy(DU.uAncA.value[k]);
    DU.uUnit.value[2] = R * 0.028; DU.uUnit.value[3] = R * 0.032;
    DU.uTime.value = time; DU.uBeat.value = K.beat; DU.uHat.value = K.hatN * 0.37;
    DU.uRip.value[0].z += dt; DU.uRip.value[1].z += dt;
    renderer.render(sc, cam);
  }
  recolor();
  return { frame, setDots, recolor, burst, ripple, onScrollDelta, spark, press: () => { gsap.fromTo(endP, { v: 0 }, { v: 1, duration: 0.12, ease: 'power2.out', yoyo: true, repeat: 1, repeatDelay: 0.1 }); } };
}

let scene = null;
if (webgl()) { try { scene = createScene(); root.classList.add('gl'); } catch (e) { console.warn('WebGL non disponibile', e); scene = null; } }
if (!scene) { root.classList.add('no-webgl'); body.setAttribute('data-no-webgl', ''); }

/* ---------- scroll ---------- */
if (!RM && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault(); stopAuto();
  if (lenis) lenis.scrollTo(t, { duration: 1.2 }); else t.scrollIntoView();
  if (a.classList.contains('skip')) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
}));

// manifesto: scena bloccata, un quadro alla volta. Ogni quadro entra a timbro sul tempo
const mf = $('.mf'), frames = $$('.mf__f');
let mfFrame = -1, mfST = null;
function setFrame(i) {
  if (i === mfFrame) return;
  mfFrame = i;
  frames.forEach((f, n) => {
    f.classList.toggle('is-on', n === i);
    const els = $$('.js-words, .b', f);
    els.forEach((el) => el.classList.remove('is-in'));
    if (n === i) { void f.offsetWidth; els.forEach((el) => reveal(el)); }
  });
}
// portfolio: binario orizzontale
const track = $('.js-track'), cards = $$('.card', track);
if (!RM) {
  mfST = ScrollTrigger.create({ trigger: mf, start: 'top top', end: '+=340%', pin: '.mf__pin', anticipatePin: 1 });
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.pf', start: 'top top', end: () => '+=' + dist(), pin: '.pf__pin', scrub: 0.5, invalidateOnRefresh: true, anticipatePin: 1 } });
} else {
  frames.forEach((f) => f.classList.add('is-on'));
  ScrollTrigger.create({ trigger: mf, start: 'top bottom' }); // un trigger resta registrato anche senza scene bloccate
}

const zoneEls = $$('[data-zone]').filter((el) => RM || !el.classList.contains('mf__f'));
function readZone() {
  const mid = H * 0.56;
  if (!RM) {
    const r = mf.getBoundingClientRect();
    if (r.top < mid && r.bottom > mid) { const i = Math.min(3, Math.floor((mfST ? mfST.progress : 0) * 4)); setFrame(i); return 'mf' + (i + 1); }
    if (r.top < H && mfFrame < 0) setFrame(0);
  }
  for (const el of zoneEls) { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) return el.dataset.zone; }
  return zone || 'hero';
}

/* ---------- tempo sugli elementi della pagina ---------- */
const meter = $$('.js-meter i'), dotA = $('.js-dot-a'), dotB = $('.js-dot-b');
const seq = $$('.js-seq .seq__s'), acts = $$('.js-acts span'), verbs = $$('.js-verbs span');
const mark = (list, i) => list.forEach((el, n) => el.classList.toggle('is-now', n === i));
function onEvent(e) {
  if (e.type === 'step') {
    meter.forEach((m, i) => m.classList.toggle('is-on', i === e.step));
    if (e.step % 4 === 0) {
      const n = e.step / 4;
      K.beat = 1; K.beatN++;
      if (n % 2) K.b = 1; else K.a = 1;
      scene?.ripple(K.kick > 0.3 || zone === 'hero' ? 1 : 0.5);
      if (zone === 'va') { mark(seq, n); mark(acts, K.beatN % acts.length); }
      if (zone === 'mf4') mark(verbs, K.beatN % verbs.length);
    }
  } else if (e.type === 'hat') { K.hat = 1; K.hatN++; } else if (e.type in K) K[e.type] = 1;
}

/* ---------- scroll automatico ---------- */
const autoBtn = $('.js-auto');
function stopAuto() { if (!autoOn) return; autoOn = false; autoBtn.setAttribute('aria-pressed', 'false'); }
autoBtn.addEventListener('click', () => { autoOn = !autoOn; autoBtn.setAttribute('aria-pressed', autoOn); A.sfx.tick(); });
['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, (e) => { if (ev === 'keydown' && (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ')) return; stopAuto(); }, { passive: true }));

/* ---------- suono ---------- */
const soundBtn = $('.js-sound'), soundL = $('.js-sound-l');
function showSound() { const on = !A.isMuted(); soundBtn.setAttribute('aria-pressed', on); soundL.textContent = on ? 'on' : 'off'; }
soundBtn.addEventListener('click', () => { A.setMuted(!A.isMuted()); showSound(); });
$$('a, button').forEach((el) => el.addEventListener('pointerenter', () => A.sfx.tick(), { passive: true }));

/* ---------- pulsante finale ---------- */
$('.js-end').addEventListener('click', () => {
  A.sfx.press(true); A.sfx.hit();
  scene?.press(); scene?.burst(MOBILE ? 9 : 16);
  if (zone === 'end' || zone === 'foot') { A.setMix(FULL); gsap.delayedCall(A.STEP * 32, () => { if (zone === 'end' || zone === 'foot') A.setMix(ZONES.end.mix); }); }
});

/* ---------- ciclo ---------- */
let lastY = scrollY, lastT = performance.now();
gsap.ticker.add(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const y = scrollY, dy = y - lastY; lastY = y;
  if (dy) scrollDir = dy > 0 ? 1 : -1;
  if (entered) {
    A.drain(RM ? () => {} : onEvent);
    const d = Math.exp(-dt * 7);
    K.beat *= d; K.a *= d; K.b *= d; K.kick *= d; K.clap *= d; K.lead *= d; K.hat *= Math.exp(-dt * 14);
    setZone(readZone());
    if (dy && scene && Math.abs(dy) < H) scene.onScrollDelta(dy);
    if (!RM) {
      dotA.style.transform = `scale(${1 + K.a * 0.6})`; dotB.style.transform = `scale(${1 + K.b * 0.6})`;
      const pr = $('.pf').getBoundingClientRect();
      if (pr.top < H * 0.8 && pr.bottom > 0) cards.forEach((c, i) => { if (!c.classList.contains('is-in') && c.getBoundingClientRect().left < W * 0.96) { c.classList.add('is-in'); A.sfx.build(i); } });
    }
    if (autoOn) {
      const max = document.documentElement.scrollHeight - H, ny = Math.min(max, y + H / (A.STEP * 32) * dt);
      if (ny >= max - 1) stopAuto();
      if (lenis) lenis.scrollTo(ny, { immediate: true, force: true }); else scrollTo(0, ny);
    }
  }
  scene?.frame(dt);
});

/* ---------- ingresso ---------- */
function enter(sound, origin) {
  if (entered) return;
  entered = true;
  A.start(sound); showSound();
  body.classList.remove('is-gate');
  lenis?.start();
  flowItems.forEach((el) => io.observe(el));
  if (origin && scene) scene.burst(MOBILE ? 6 : 10, (origin[0] - W / 2) / PPU, (H / 2 - origin[1]) / PPU);
  $('#top').focus?.({ preventScroll: true });
  ScrollTrigger.refresh();
}
$$('.js-enter').forEach((btn) => btn.addEventListener('click', () => {
  const r = btn.getBoundingClientRect();
  enter(btn.dataset.sound === '1', [r.left + r.width / 2, r.top + r.height / 2]);
}));
if (Q.has('debug')) window.__A = A;
if (Q.has('pick')) enter(Q.get('pick') === 'play');
