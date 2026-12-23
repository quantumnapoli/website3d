// Concept Coca-Cola (non ufficiale): cinque lattine che si tuffano, si scompongono, si confrontano e si confezionano.
// Un solo canvas a tutto schermo; lo scroll sceglie la scena, il tuffo è a tempo. Tre passate quando c'è acqua:
// riflesso (gruppo "wet" specchiato), sott'acqua (stesso gruppo tagliato sul pelo), scena.
// simT guida anche GSAP: con __coca.fixed(1/30) ogni fotogramma avanza di un passo fisso (test ripetibili).
import { THREE, gsap, smoothScroll, isMobile, reducedMotion, webglAvailable, noWebGLFallback } from './_shared/engine/core.js';
import { VERSIONI as V, RED, WHITE, PY0, PY1, LOGO_W, LOGO_H, caricaLogo, disegnaLogo, etichetta } from './versioni.js';
import * as SC from './scena.js';
const { CAN_R, CM, LY0, LY1, Z_FRONT, bgU, surfU, frontU, wipeU, colaU, surface, front, wipe, colaBack, colaFront, reflRT, uwRT } = SC;

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement;
if (!webglAvailable()) { noWebGLFallback(); root.classList.add('is-loaded'); throw new Error('WebGL non disponibile: mostro la versione statica'); }

let loaded = 0; const tick = (n = 8) => { loaded++; $('#loadbar').style.width = Math.round((loaded / n) * 100) + '%'; };
const pausa = () => new Promise((r) => setTimeout(r, 0));
const clamp = THREE.MathUtils.clamp, c01 = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, t) => a + (b - a) * t;
const lin = (a, b, x) => c01((x - a) / (b - a)), smooth = (a, b, x) => { const t = lin(a, b, x); return t * t * (3 - 2 * t); };

// ---------- renderer ----------
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
renderer.toneMapping = THREE.NeutralToneMapping;           // conserva i rossi pieni
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e3); renderer.clippingPlanes = [clip];
const wet = new THREE.Group(); scene.add(wet);             // tutto ciò che tocca l'acqua e si riflette
scene.add(SC.bg, surface, front, wipe, colaBack, colaFront);
const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 6); key.layers.enableAll(); scene.add(key);
const L_WET = (o) => o.traverse((x) => { x.layers.set(0); x.layers.enable(1); x.layers.enable(2); });
const L_MIR = (o) => o.traverse((x) => { x.layers.set(0); x.layers.enable(2); });

const REST = CM - 0.42;                                     // centro della lattina a riposo sull'acqua
let envs = [], envStudio, envCola, M, stampe = [], labels = [], can, pool = [], box, bursts = [];

// ---------- etichetta che si srotola ----------
// Foglio di SHEET_N colonne ricalcolato a ogni fotogramma: la parte ancora avvolta sta sul cilindro, quella
// staccata prosegue sulla tangente, poi il foglio si appiattisce davanti alla camera.
const SHEET_N = isMobile ? 110 : 160, RS = 0.503, SHEET_L = 2 * Math.PI * RS, LYM = (LY0 + LY1) / 2;
const sheetGeo = new THREE.BufferGeometry();
{
  const uv = new Float32Array((SHEET_N + 1) * 4), idx = [], v0 = (LY0 - PY0) / (PY1 - PY0), v1 = (LY1 - PY0) / (PY1 - PY0);
  for (let i = 0; i <= SHEET_N; i++) { uv.set([i / SHEET_N, v1, i / SHEET_N, v0], i * 4); if (i < SHEET_N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  sheetGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SHEET_N + 1) * 6), 3)); sheetGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); sheetGeo.setIndex(idx);
}
const sheet = new THREE.Mesh(sheetGeo, new THREE.MeshPhysicalMaterial({ metalness: 0.1, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.2, side: THREE.DoubleSide })); sheet.frustumCulled = false; sheet.visible = false; scene.add(sheet);
let flat = [], sheetV = -1;
const sv = new THREE.Vector3();
function updateSheet(p, q, disp, away) {
  if (sheetV !== state.cur) { sheetV = state.cur; sheet.material.map = flat[state.cur]; sheet.material.needsUpdate = true; }
  can.root.updateMatrixWorld(true);
  const m = can.inner.matrixWorld, pos = sheetGeo.attributes.position.array, sp = 1 - p, thp = Math.PI + 2 * Math.PI * sp;
  const px = RS * Math.sin(thp), pz = RS * Math.cos(thp), tx = Math.cos(thp), tz = -Math.sin(thp);
  for (let i = 0; i <= SHEET_N; i++) {
    const s = i / SHEET_N; let x, z;
    if (s <= sp) { const th = Math.PI + 2 * Math.PI * s; x = RS * Math.sin(th); z = RS * Math.cos(th); }
    else { const d = (s - sp) * SHEET_L, lift = Math.min(0.35, d * d * 0.03) * (1 - q); x = px + tx * d + Math.sin(thp) * lift; z = pz + tz * d + Math.cos(thp) * lift; }
    for (let r = 0; r < 2; r++) {
      const y = r ? LY0 : LY1; sv.set(x, y, z).applyMatrix4(m);
      const fx = disp.x + (s - 0.5) * SHEET_L * disp.k, fy = disp.y + (y - LYM) * disp.k, fz = disp.z + Math.sin(s * Math.PI) * 0.16 * disp.k, k = i * 6 + r * 3, arc = Math.sin(q * Math.PI) * 0.35;
      pos[k] = sv.x + (fx - sv.x) * q + away.x; pos[k + 1] = sv.y + (fy - sv.y) * q + away.y; pos[k + 2] = sv.z + (fz - sv.z) * q + arc + away.z;
    }
  }
  sheetGeo.attributes.position.needsUpdate = true; sheetGeo.computeVertexNormals();
}

// ---------- ghiaccio, lime e gocce su più piani ----------
const tex = {}, sprGeo = new THREE.PlaneGeometry(1, 1);
const loadTex = (k, src) => new Promise((ok, no) => new THREE.TextureLoader().load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[k] = t; tick(); ok(); }, undefined, no));
const sprite = (k, order) => { const m = new THREE.Mesh(sprGeo, new THREE.MeshBasicMaterial({ map: tex[k], transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = order; m.userData.k = k; return m; };
// [x, y, z, grandezza, tipo, sfocato]; tipo a = sospeso in aria, w = sul pelo dell'acqua, s = sommerso
const POSTI = isMobile
  ? [[-0.95, 1.25, 0.9, 0.42, 'a'], [0.98, 1.75, 0.3, 0.36, 'a'], [0.75, 2.5, -1.2, 0.34, 'a'], [-1.0, 0.1, 3.9, 0.62, 'a', 1], [-1.15, 0.02, 0.2, 0.42, 'w'], [1.1, 0.02, 0.9, 0.46, 'w'], [0.75, -0.55, 0.6, 0.4, 's'], [-0.8, -0.7, 0.9, 0.36, 's']]
  : [[-2.55, 1.35, 0.9, 0.5, 'a', 0, 2.25, 0.95], [2.75, 1.75, 0.6, 0.52, 'a'], [-1.15, 2.35, -1.3, 0.42, 'a'], [3.3, 2.7, -1.6, 0.46, 'a'], [-1.75, 0.75, 1.3, 0.34, 'a', 0, -0.25, 2.2], [-1.75, 1.75, 4.2, 0.62, 'a', 1, -0.75, 2.05], [1.62, -0.02, 4.4, 0.6, 'a', 1], [-4.2, 2.5, -4, 0.8, 'a', 1],
    [-1.5, 0.02, 0.7, 0.52, 'w'], [2.95, 0.02, 0.8, 0.46, 'w'], [3.75, 0.02, -0.7, 0.55, 'w'], [-3.4, 0.02, -0.6, 0.5, 'w'], [1.25, -0.6, 0.6, 0.46, 's'], [-1.35, -0.75, 0.9, 0.42, 's'], [-2.7, -0.5, 0.2, 0.44, 's']];
let pezzi = [], tuffoFrutta = [], colaIce = [], gocce, fizz;
function creaPezzi() {
  pezzi = POSTI.map(([x, y, z, s, t, f, vx, vy], i) => { const m = sprite(f ? 'sf' : i % 2 ? 'a' : 'b', z > 3 ? 8 : z < 0 ? 1 : 3); wet.add(m); L_WET(m); if (t === 'a') m.layers.disable(1); return { m, x, y, z, s, t, f, vx: vx ?? x, vy: vy ?? y, i, ph: i * 1.9, hit: false }; });
  tuffoFrutta = Array.from({ length: isMobile ? 6 : 10 }, (_, i) => { const m = sprite('a', 21); m.material.depthTest = false; m.visible = false; scene.add(m); return { m, x: (i / (isMobile ? 5 : 9) - 0.5) * (isMobile ? 2.4 : 6.4), y0: 2.9 + Math.random() * 1.6, d: Math.random() * 0.4, r: (Math.random() - 0.5) * 6, z: 1.8 + Math.random(), s: 0.45 + Math.random() * 0.35 }; });
  colaIce = Array.from({ length: isMobile ? 7 : 11 }, (_, i) => { const z = [-2, 1.4, -0.8, 1.9, -3, 0.9, 3.4][i % 7], m = sprite(z > 3 ? 'sf' : i % 2 ? 'a' : 'b', z > 0.6 ? 26 : -50); m.material.color.set(z > 0.6 ? '#ffb877' : '#c26a2c'); m.visible = false; scene.add(m); return { m, z, x: ((i * 0.618) % 1 - 0.5) * (isMobile ? 2.6 : 7.4), y: ((i * 0.37) % 1 - 0.5) * 3.6, s: 0.5 + (i % 3) * 0.16, ph: i * 2.1 }; });
  const n = isMobile ? 14 : 26; gocce = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 20, 14), SC.vetro, n); gocce.frustumCulled = false; gocce.renderOrder = 4; scene.add(gocce);
  gocce.userData.d = Array.from({ length: n }, (_, i) => ({ x: ((i * 0.618) % 1 - 0.5) * (isMobile ? 2.5 : 6.6), y: 0.35 + ((i * 0.377) % 1) * 2.5, z: ((i * 0.23) % 1 - 0.4) * 3.2, s: 0.35 + ((i * 0.71) % 1) ** 2 * 1.5, ph: i }));
}
const mat4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), p3 = new THREE.Vector3();

// ---------- stato ----------
let simT = 0, fixedDt = 0, frameN = 0, ripI = 0, burI = 0, busy = false, lastUser = -99, vh = innerHeight, narrow = false, T = {}, want = 0, salto = -1, tuffoOn = false;
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
const state = { cur: 0, y: 6, rz: 0.5, rx: 0, spin: -2, idle: 0, dunk: 0, px: 0, py: 0, vx: 0, vy: 0, wf: 0, dragging: false };
const ripple = (x, z, a) => { surfU.uRip.value[ripI].set(x, z, simT, a); ripI = (ripI + 1) % surfU.uRip.value.length; };
const splash = (x, z, p, c, big) => { const b = big ? bursts[0] : bursts[1 + (burI++ % (bursts.length - 1))]; b.fire(simT, x, z, p, c); ripple(x, z, 0.085 * Math.min(1, p)); };
let mainX = 0;                                              // x corrente della lattina (per gli schizzi)

// impaginazione per formato dello schermo
let view = {};
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  vh = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; narrow = camera.aspect < 0.9; camera.updateProjectionMatrix();
  const a = camera.aspect;
  view = narrow
    ? { hero: { d: 11, cy: 1.0, ly: 1.5, x: 0 }, ana: { d: 9.3, cy: 0.75, ly: 0.8 }, vx: 0, conf: { d: Math.max(12.2, 5.6 / a), cy: 1.9, ly: 1.2 }, fin: { d: 9.6, cy: 0.8, ly: 0.5 }, pack: { d: Math.max(13, 6.1 / a), cy: 5, ly: 0.45, x: 0 } }
    : { hero: { d: 7.7, cy: 0.55, ly: 0.92, x: -a * 0.29 }, vx: Math.min(1.05, a * 0.55), conf: { d: Math.max(8.3, 14 / a), cy: 1.6, ly: 1.24 }, fin: { d: 8, cy: 0.75, ly: 0.55 }, pack: { d: 8.4, cy: 3.5, ly: 0.82, x: Math.min(1.35, a * 0.75) } };
  const bw = Math.floor(w * dpr), bh = Math.floor(h * dpr), s = isMobile ? 0.5 : 0.6;
  for (const rt of [reflRT, uwRT]) rt.setSize(Math.max(4, bw * s), Math.max(4, bh * s));
  surfU.uRes.value.set(bw, bh); [frontU, wipeU, colaU, bgU].forEach((u) => { u.uAspect.value = a; }); bursts.forEach((b) => { b.mat.uniforms.uScale.value = bh / 900; });
  layout();
}
function layout() {
  const t = (id) => { const r = $(id).getBoundingClientRect(); return r.top + scrollY; };
  T = { v: t('#versioni'), cola: t('#cola'), ana: t('#lattina'), conf: t('#confronto'), pack: t('#confezione'), fin: t('#finale'), foot: t('#note') };
  T.seg = (T.cola - T.v - 0.8 * vh) / 5;
}
addEventListener('resize', resize); addEventListener('load', layout);
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

// ---------- logo gigante alle spalle della lattina ----------
let logoPl;
function creaLogo() {
  const c = document.createElement('canvas'); c.width = isMobile ? 1400 : 2400; c.height = Math.ceil(c.width * LOGO_H / LOGO_W) + 8; const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); disegnaLogo(g, c.width - 8, '#fff');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  logoPl = new THREE.Mesh(new THREE.PlaneGeometry(1, c.height / c.width), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); logoPl.renderOrder = -10; wet.add(logoPl); L_MIR(logoPl);
}

// ---------- interfaccia ----------
const vname = $('#vname'), vtext = $('#vtext'), vnum = $('#vnum');
function applicaTesti(i) {
  const f = V[i]; vname.innerHTML = f.righe.map((r) => `<span>${r}</span>`).join(' '); vname.classList.toggle('is-long', !!f.lungo); vtext.textContent = f.testo; vnum.textContent = `${i + 1} di 5`;
  $('#vcopy').style.setProperty('--t', f.title); $('#vcopy').style.setProperty('--i', f.ink);
  $$('.dock button').forEach((b, j) => { b.classList.toggle('is-on', j === i); b.setAttribute('aria-pressed', j === i); });
}
function mostra(i) {
  const f = V[i]; state.cur = i; can.setStampa(stampe[i]);
  surfU.uCol.value.set(f.water); surfU.uDeep.value.set(f.deep); frontU.uCol.value.set(f.water); frontU.uDeep.value.set(f.deep);
  pezzi.forEach((p) => { const k = f.pieces === 'lime' && (p.i % 3 !== 1) ? (p.f ? 'lf' : 'lime') : p.f ? 'sf' : p.i % 2 ? 'a' : 'b'; p.m.material.map = tex[k]; p.lime = k === 'lime' || k === 'lf'; p.m.material.color.set(p.t === 's' ? new THREE.Color(f.water).lerp(new THREE.Color('#fff'), 0.55) : '#ffffff'); });
  SC.vetro.uniforms.uC.value.set(f.bg).lerp(new THREE.Color(f.water), f.tone === 'dark' ? 0.35 : 0); applicaTesti(i);
}

// ---------- il tuffo ----------
const COPY = ['#vnum', '#vname', '#vtext'];
function tuffo(i) {
  if (busy || i === state.cur) return;
  const from = V[state.cur], to = V[i];
  if (reducedMotion) { mostra(i); return; }
  busy = true; wipeU.uCol.value.set(to.water); wipeU.uDeep.value.set(to.deep);
  tuffoFrutta.forEach((p, j) => { p.m.material.map = tex[to.pieces === 'lime' && j % 3 ? 'lime' : j % 2 ? 'a' : 'b']; });
  gsap.killTweensOf(state);
  gsap.timeline({ onComplete: () => { busy = false; wipeU.uTop.value = wipeU.uBot.value = -3; } })
    .to(state, { idle: 0, dunk: 0, px: 0, py: 0, duration: 0.2 }, 0)
    .to(state, { spin: Math.PI * 2, duration: 0.8, ease: 'power2.inOut' }, 0)
    .to(state, { y: REST + 0.9, rz: 0.35, rx: -0.1, duration: 0.32, ease: 'power2.out' }, 0)
    .to(state, { y: -2.2, rz: -0.5, rx: 0.15, duration: 0.4, ease: 'power3.in' }, 0.32)
    .to(COPY, { y: -24, opacity: 0, duration: 0.3, stagger: 0.03, ease: 'power2.in' }, 0.15)
    .call(() => splash(mainX, 0, 1.1, from.water, true), null, 0.5)
    .fromTo(wipeU.uTop, { value: -1.4 }, { value: 1.4, duration: 0.7, ease: 'power2.inOut' }, 0.52)
    .set(wipeU.uBot, { value: -3 }, 0.52)
    .fromTo(state, { wf: 0 }, { wf: 2.0, duration: 1.8, ease: 'none' }, 0.36)
    .call(() => { mostra(i); state.y = -2.2; state.rz = 0.5; state.rx = -0.1; state.spin = -1.6; gsap.set(COPY, { y: 34 }); }, null, 1.24)
    .fromTo(wipeU.uBot, { value: -1.4 }, { value: 1.5, duration: 0.75, ease: 'power2.in' }, 1.26)
    .to(state, { y: REST, duration: 1.15, ease: 'back.out(1.6)' }, 1.5)
    .to(state, { rz: 0, rx: 0, spin: 0, duration: 1.4, ease: 'elastic.out(1,.55)' }, 1.5)
    .call(() => splash(mainX, 0, 0.6, to.water), null, 1.62)
    .to(COPY, { y: 0, opacity: 1, duration: 0.6, stagger: 0.07, ease: 'power3.out' }, 1.6)
    .to(state, { idle: 1, duration: 0.7 }, 2.4);
}
// caduta dall'alto: apertura della pagina e clic sulla lattina
function caduta(da) {
  if (busy) return; busy = true; const f = V[state.cur]; gsap.killTweensOf(state);
  gsap.timeline({ onComplete: () => { busy = false; } })
    .to(state, da ? { y: da, rz: 0.7, spin: -2.6, idle: 0, duration: 0.01 } : { y: REST + 1.5, rz: 0.5, spin: Math.PI * 2, idle: 0, py: 0, px: 0, duration: 0.45, ease: 'power2.out' })
    .to(state, { y: -1.2, rz: -0.25, duration: da ? 0.62 : 0.42, ease: 'power2.in' })
    .call(() => splash(mainX, 0, 1.15, f.water, true), null, da ? 0.42 : 0.72)
    .call(() => splash(mainX, 0, 0.5, f.water), null, da ? 0.62 : 0.88)
    .set(state, da ? {} : { spin: 0 })
    .to(state, { y: REST, duration: 1.3, ease: 'back.out(1.8)' })
    .to(state, { rz: 0, spin: 0, duration: 1.5, ease: 'elastic.out(1,.5)' }, '<')
    .to(state, { idle: 1, duration: 0.8 }, '<0.7');
}
function respira() {
  if (!busy && !state.dragging && !reducedMotion) gsap.timeline().to(state, { dunk: 1, duration: 0.5, ease: 'power2.in' }).call(() => ripple(mainX, 0, 0.05)).to(state, { dunk: 0, duration: 1.1, ease: 'back.out(2.2)' });
  gsap.delayedCall(5 + Math.random() * 3, respira);
}

// ---------- scelta della versione: dalla barra, dallo swipe, dalla tastiera ----------
let lenis = null;
const vai = (y) => { if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' }); };
const inCola = () => scrollY > T.cola - 0.5 * vh && scrollY < T.conf - 0.5 * vh;
function scegli(i) {
  i = (i + 5) % 5; lastUser = simT;
  if (inCola()) { if (i === state.cur) return; gsap.fromTo(state, { spin: 0 }, { spin: Math.PI * 2, duration: 0.9, ease: 'power3.inOut', onComplete: () => { state.spin = 0; } }); gsap.delayedCall(reducedMotion ? 0 : 0.4, () => mostra(i)); want = i; return; }
  salto = i; vai(T.v + i * T.seg + 0.1 * vh); gsap.delayedCall(1.6, () => { salto = -1; });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (document.body.classList.contains('menu-open')) menu(false); fuoco(-1); return; }
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
  if (scrollY > T.conf - 0.4 * vh) { if (scrollY < T.pack - 0.5 * vh) fuoco(foc < 0 ? (d > 0 ? 0 : 4) : (foc + d + 5) % 5); return; }
  if (scrollY > T.v - 0.5 * vh || inCola()) scegli(state.cur + d); else scegli(d > 0 ? 1 : 0);
});
let tx = 0, ty = 0, tOK = false;
addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; tOK = !e.target.closest('button,a,.mix'); }, { passive: true });
addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (!tOK || Math.abs(dx) < 55 || Math.abs(dx) < 1.8 * Math.abs(dy)) return;
  const d = dx < 0 ? 1 : -1;
  if (scrollY > T.conf - 0.4 * vh) return;
  if (scrollY > T.v - 0.5 * vh) scegli(clamp(state.cur + d, 0, 4)); else if (d > 0) scegli(1);
}, { passive: true });

// afferrare la lattina (mouse): si trascina e si lascia cadere; un clic o un tocco la fa tuffare
const grab = $('#grab'), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), nd = new THREE.Vector2();
let off = { x: 0, y: 0 }, target = { x: 0, y: 0 }, down = null;
const pw = (e) => { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(nd, camera); ray.ray.intersectPlane(plane, hit); return hit; };
grab.addEventListener('pointerdown', (e) => {
  if (busy) return; down = { x: e.clientX, y: e.clientY }; lastUser = simT; if (e.pointerType === 'touch') return;
  gsap.killTweensOf(state, 'px,py'); state.dragging = true; document.body.classList.add('is-dragging'); grab.setPointerCapture(e.pointerId);
  const p = pw(e); off = { x: p.x - state.px, y: p.y - state.py }; target = { x: state.px, y: state.py };
});
grab.addEventListener('pointermove', (e) => { if (!state.dragging) return; const p = pw(e); target.x = clamp(p.x - off.x, -3.2, 3.2); target.y = clamp(p.y - off.y, -0.5, 1.6); });
const lascia = (e) => {
  const clic = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && e.type === 'pointerup'; down = null;
  const era = state.dragging; state.dragging = false; document.body.classList.remove('is-dragging'); lastUser = simT;
  if (clic) { state.px = state.py = 0; caduta(0); return; } if (!era) return;
  const h = state.py; gsap.to(state, { px: 0, duration: 1.6, ease: 'elastic.out(1,.55)' });
  if (h > 0.3) { const d = Math.sqrt(h / 4.9) * 0.9 + 0.1; gsap.timeline().to(state, { py: -0.7, duration: d + 0.1, ease: 'power2.in' }).call(() => splash(mainX, 0, Math.min(1, 0.4 + h * 0.4), V[state.cur].water), null, d * 0.75).to(state, { py: 0, duration: 1.1, ease: 'back.out(2)' }); }
  else gsap.to(state, { py: 0, duration: 1.2, ease: 'elastic.out(1,.5)' });
};
grab.addEventListener('pointerup', lascia); grab.addEventListener('pointercancel', lascia);

// ---------- confronto: clic su una lattina, si avvicina e si gira ----------
let foc = -1, focMix = 0; const focA = [0, 0, 0, 0, 0], focYaw = { v: 0, t: 0 };
const cfBtns = $$('#cfnames button'), cfCard = $('#cfcard');
function fuoco(i) {
  if (i === foc) return; foc = i; focYaw.t = 0; focYaw.v = -2.4;
  cfBtns.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('#confronto').classList.toggle('has-focus', i >= 0);
  if (i >= 0) { cfCard.querySelector('h3').textContent = V[i].nome; cfCard.querySelector('p').textContent = V[i].testo; }
}
cfBtns.forEach((b, i) => b.addEventListener('click', () => fuoco(foc === i ? -1 : i))); $('#cfclose').addEventListener('click', () => fuoco(-1));
const stage = $('#cfstage'); let cd = null;
const prendi = (e) => { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(nd, camera); ray.layers.enableAll(); const h = ray.intersectObjects(pool.slice(0, 5).map((c) => c.root), true)[0]; if (!h) return -1; let o = h.object; while (o && o.userData.pi === undefined) o = o.parent; return o ? o.userData.pi : -1; };
stage.addEventListener('pointerdown', (e) => { cd = { x: e.clientX, y: e.clientY, lx: e.clientX, m: 0 }; if (e.pointerType === 'mouse') stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', (e) => { if (cd) { const dx = e.clientX - cd.lx; cd.lx = e.clientX; cd.m += Math.abs(dx); if (foc >= 0) focYaw.t += dx * 0.012; } else if (e.pointerType === 'mouse') stage.style.cursor = foc >= 0 ? 'grab' : prendi(e) >= 0 ? 'pointer' : ''; });
stage.addEventListener('pointerup', (e) => { if (cd && cd.m < 8 && Math.abs(e.clientY - cd.y) < 10) { const i = prendi(e); fuoco(i === foc ? -1 : i); } cd = null; }); stage.addEventListener('pointercancel', () => { cd = null; });

// ---------- confezione da 12 ----------
const slots = Array.from({ length: 12 }, () => ({ v: -1, t: -99, dir: 1, old: -1 })); let chiusa = 0, packIn = false;
const conta = (i) => slots.filter((s) => s.v === i).length, piene = () => slots.filter((s) => s.v >= 0).length;
const mixEl = $('#mix'), msg = $('#msg'), btnChiudi = $('#chiudi');
function uiMix(testo) {
  const n = piene(); V.forEach((f, i) => { $('#n-' + f.key).textContent = conta(i); mixEl.querySelector(`[data-v="${i}"][data-d="-1"]`).disabled = !conta(i) || !!chiusa; mixEl.querySelector(`[data-v="${i}"][data-d="1"]`).disabled = n >= 12 || !!chiusa; });
  $('#quante').textContent = n; btnChiudi.disabled = n < 12 && !chiusa; btnChiudi.textContent = chiusa ? 'Riapri la confezione' : 'Chiudi la confezione'; $('#misto').disabled = $('#svuota').disabled = !!chiusa;
  msg.textContent = testo || (n < 12 ? `Mancano ${12 - n} lattine.` : 'La confezione è piena: puoi chiuderla o cambiare le lattine.');
}
function metti(i, ritardo = 0) { const s = slots.find((x) => x.v < 0); if (!s) return; s.v = i; s.t = simT + ritardo; s.dir = 1; }
function togli(i) { for (let j = 11; j >= 0; j--) if (slots[j].v === i) { slots[j].old = i; slots[j].v = -1; slots[j].t = simT; slots[j].dir = -1; return; } }
function misto() { slots.forEach((s) => { s.v = -1; s.t = -99; s.dir = 1; }); [0, 1, 2, 3, 4, 0, 1, 4, 3, 0, 2, 1].forEach((i, k) => metti(i, k * 0.09)); uiMix(); }
V.forEach((f, i) => mixEl.insertAdjacentHTML('beforeend', `<li><img src="media/lattina-${f.key}.webp" alt="" width="60" height="150"><b>${f.nome}</b><div class="step"><button type="button" data-v="${i}" data-d="-1" aria-label="Togli una ${f.nome}">&minus;</button><output id="n-${f.key}">0</output><button type="button" data-v="${i}" data-d="1" aria-label="Aggiungi una ${f.nome}">+</button></div></li>`));
mixEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.d > 0) metti(+b.dataset.v); else togli(+b.dataset.v); uiMix(); });
$('#misto').addEventListener('click', misto); $('#svuota').addEventListener('click', () => { slots.forEach((s, k) => { if (s.v >= 0) { s.old = s.v; s.v = -1; s.t = simT + k * 0.03; s.dir = -1; } }); uiMix(); });
const chiu = { a: 0 };
btnChiudi.addEventListener('click', () => {
  chiusa = chiusa ? 0 : 1; gsap.to(chiu, { a: chiusa, duration: 1.1, ease: chiusa ? 'bounce.out' : 'power2.inOut' });
  uiMix(chiusa ? 'Confezione chiusa. È un gioco: qui non si ordina e non si acquista nulla.' : '');
});
$('#ancora').addEventListener('click', () => vai(0));

// menu su schermi piccoli
const mbtn = $('#mbtn'), menu = (o) => { document.body.classList.toggle('menu-open', o); mbtn.setAttribute('aria-expanded', o); };
mbtn.addEventListener('click', () => menu(!document.body.classList.contains('menu-open'))); $$('.top nav a').forEach((a) => a.addEventListener('click', () => menu(false)));

// ---------- anatomia ----------
const caps = $$('.cap'), partEls = $$('.part'), EXP = { lid: 0.42, tab: 0.82, foot: 0.42 };
const PARTS = [{ y: 2.63, r: 0.2, m: () => EXP.tab }, { y: 2.63, r: 0.46, m: () => EXP.lid }, { y: 1.3, r: CAN_R, m: () => 0 }, { y: 0.1, r: 0.44, m: () => -EXP.foot }];
function setExplode(x) {
  can.foot.position.y = -EXP.foot * x; can.foot.rotation.x = -0.8 * x; can.lid.position.y = EXP.lid * x + 2.6 * (1 - Math.cos(0.25 * x)); can.lid.rotation.x = 0.16 * x;
  can.tab.position.set(0.18 * x, 2.634 + EXP.tab * x, 0); can.tab.rotation.set(-1.05 * x, Math.PI / 2 + 0.5 * x, 0);
}
function fasi(e) {
  const back = (a, b) => 1 - smooth(a, b, e);
  return { turn: smooth(0.02, 0.1, e), peel: smooth(0.1, 0.32, e) * back(0.86, 0.95), flat: smooth(0.31, 0.4, e) * back(0.81, 0.87), away: smooth(0.5, 0.57, e) * back(0.76, 0.82), exp: smooth(0.53, 0.61, e) * back(0.76, 0.83), move: smooth(0.46, 0.55, e) * back(0.78, 0.85) };
}

// ---------- aggiornamento ----------
const clock = new THREE.Clock(), tmp = new THREE.Vector3(), t2 = new THREE.Vector3(), cA = new THREE.Color(), cB = new THREE.Color();
const cam = { d: 7.7, cy: 0.5, ly: 0.9 }; let waterVis = true, disegna = true, tono = '', envNow = null;
const waveH = (x, z, t) => 0.022 * Math.sin(0.9 * x + 1.1 * t) + 0.016 * Math.sin(1.3 * z - 0.9 * t + 0.4 * x) + 0.009 * Math.sin(2.7 * x + 2.1 * z + 1.7 * t);
const setEnv = (e) => { if (e !== envNow) { envNow = e; scene.environment = e; } };
const css = {}; const setVar = (k, v) => { v = v.toFixed(3); if (css[k] !== v) { css[k] = v; root.style.setProperty(k, v); } };
const RAIN = Array.from({ length: 12 }, (_, i) => ({ x: ((i * 0.618) % 1 - 0.5), z: [0.3, -1.4, -0.4, -2.8, 0.6, -2][i % 6], per: 7.4 + (i % 4) * 0.7, off: i * 0.62, s: i % 2 ? 1 : -1, last: 9 }));

function update(dt) {
  simT += dt; gsap.updateRoot(simT);
  const t = simT, S = scrollY, f = V[state.cur];
  mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 4)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 4));

  // dove siamo
  const s0 = lin(0.3 * vh, T.v - 0.12 * vh, S), cT = lin(T.cola - 1.0 * vh, T.cola - 0.05 * vh, S), cB_ = lin(T.ana - 1.05 * vh, T.ana - 0.08 * vh, S);
  const e = lin(T.ana, T.conf - vh, S), s1 = lin(T.conf - 0.95 * vh, T.conf - 0.08 * vh, S), s2 = lin(T.pack - 0.95 * vh, T.pack - 0.08 * vh, S), s3 = lin(T.fin - 0.95 * vh, T.fin - 0.08 * vh, S);
  const colaFull = cT >= 1, inHero = s0 < 0.5;

  // versione richiesta dallo scroll
  if (S < T.cola - 0.9 * vh) { want = salto >= 0 ? salto : inHero ? 0 : clamp(Math.floor((S - T.v + 0.35 * vh) / T.seg), 0, 4); if (tuffoOn && want !== state.cur && !busy) tuffo(want); }

  focMix += ((foc >= 0 ? 1 : 0) - focMix) * (1 - Math.exp(-dt * 7));
  // fondo e onda
  const u = bgU; let tone;
  if (!colaFull) {
    u.uA.value.set(RED); u.uB.value.set(f.bg); u.uS.value = s0; if (s0 >= 1) { u.uA.value.set(f.bg); u.uS.value = 0; }
    u.uRs.value.set(s0 < 1 ? RED : f.rib); u.uRa.value.set(s0 < 1 ? WHITE : f.rib); u.uRo.value = s0 < 1 ? 0 : 1; u.uTail.value = narrow ? 0 : 1; u.uRy.value = (narrow ? -0.1 : 0.1); u.uPh.value = 0.4 + S / vh * 0.35;
    tone = s0 < 0.74 ? 'light' : f.tone;
    if (cT > 0.86) tone = 'light';
  } else if (s1 <= 0) { u.uA.value.set(WHITE); u.uS.value = 0; u.uRa.value.set(RED); u.uRo.value = 1; u.uRy.value = narrow ? 0.1 : -0.1; u.uPh.value = 1.2 + e * 2.6; tone = cB_ > 0.9 ? 'dark' : 'light'; }
  else if (s2 <= 0) { u.uTail.value = 0; u.uA.value.set(WHITE); u.uB.value.set(RED); u.uRa.value.set(RED); u.uRs.value.set(WHITE); u.uS.value = s1; u.uRo.value = 1 - s1; tone = s1 > 0.74 ? 'light' : 'dark'; if (s1 >= 1) { u.uA.value.set(RED); u.uS.value = 0; u.uRa.value.set(WHITE); u.uRo.value = 1 - focMix; u.uRy.value = 0.12; u.uPh.value = 2.4 + S / vh * 0.25; } }
  else if (s3 <= 0) { u.uA.value.set(RED); u.uB.value.set(WHITE); u.uRa.value.set(WHITE); u.uRs.value.set(RED); u.uS.value = s2; u.uRo.value = 1; tone = s2 > 0.74 ? 'dark' : 'light'; if (s2 >= 1) { u.uA.value.set(WHITE); u.uS.value = 0; u.uRa.value.set(RED); u.uRy.value = 0.3; u.uPh.value = 0.6 + S / vh * 0.2; } }
  else { u.uA.value.set(WHITE); u.uB.value.set(RED); u.uRa.value.set(RED); u.uRs.value.set(WHITE); u.uS.value = s3; u.uRo.value = 1 - s3; tone = s3 > 0.74 ? 'light' : 'dark'; if (s3 >= 1) { u.uA.value.set(RED); u.uS.value = 0; u.uRa.value.set(WHITE); u.uRo.value = 0; } }
  u.uTime.value = t; u.uG.value.set((s0 >= 1 && !colaFull && !narrow ? 0.45 : 0), 0.15);
  if (tone !== tono) { tono = tone; document.body.dataset.tone = tone; }

  // testi fissi
  setVar('--hero', 1 - lin(0.12 * vh, 0.6 * vh, S)); setVar('--ver', smooth(0.62, 0.95, s0) * (1 - smooth(0.05, 0.4, cT))); setVar('--dock', smooth(0.0, 0.06, lin(0, vh, S) + 0.06) * (1 - smooth(0.0, 0.35, s1)));
  document.body.classList.toggle('no-hero', S > 0.4 * vh); document.body.classList.toggle('no-dock', s1 > 0.3); document.body.classList.toggle('in-ver', S > 0.5 * vh);

  // cola
  colaU.uTop.value = cT <= 0 ? -3 : lerp(-1.25, 1.35, cT); colaU.uBot.value = cB_ <= 0 ? -3 : lerp(-1.3, 1.45, cB_); colaU.uTime.value = t; const colaP = lin(T.cola - vh, T.ana, S); colaU.uP.value = colaP;
  const inC = cT > 0 && cB_ < 1; colaBack.visible = colaFront.visible = inC;
  setVar('--cola', smooth(0.8, 1, cT) * (1 - smooth(0.12, 0.42, cB_)));
  colaIce.forEach((p) => {
    p.m.visible = inC; if (!inC) return; let y = p.y + Math.sin(t * 0.5 + p.ph) * 0.12 + (colaP - 0.5) * (1.6 + p.z * 0.45) + cam.ly; tmp.set(p.x, y, p.z).project(camera);
    p.m.visible = tmp.y < colaU.uTop.value - 0.06 && tmp.y > colaU.uBot.value + 0.08; p.m.position.set(p.x + Math.sin(t * 0.3 + p.ph) * 0.1, y, p.z); p.m.rotation.set(0, 0, p.ph + Math.sin(t * 0.25 + p.ph) * 0.4); p.m.scale.setScalar(p.s);
  });

  // ambiente
  setEnv(cT > 0.72 && cB_ < 0.55 ? envCola : colaFull ? (s3 > 0.5 || (s1 > 0.5 && s2 < 0.5) ? envs[0] : envStudio) : envs[state.cur]);

  // trascinamento
  if (state.dragging) { const k = 1 - Math.exp(-dt * 16), nx = lerp(state.px, target.x, k), ny = lerp(state.py, target.y, k); state.vx = (nx - state.px) / Math.max(dt, 1e-3); state.vy = (ny - state.py) / Math.max(dt, 1e-3); state.px = nx; state.py = ny; } else { state.vx *= 0.9; state.vy *= 0.9; }

  // ---- lattina protagonista ----
  const A = fasi(e), I = state.idle * (state.dragging || reducedMotion ? 0 : 1), hs = smooth(0.25, 1, s0), cS = smooth(0.1, 0.9, cT);
  const bob = (0.06 * Math.sin(t * 1.15) + 0.025 * Math.sin(t * 2.3 + 1)) * I - state.dunk * 0.36;
  const rzI = (0.13 * Math.sin(t * 0.72) + 0.04 * Math.sin(t * 1.9 + 0.5)) * I + state.dunk * 0.1, rxI = (0.08 * Math.sin(t * 0.55 + 0.8) + 0.02 * Math.sin(t * 1.7)) * I;
  const yaw0 = state.cur <= 2 ? 0.2 : -0.02, yawI = yaw0 + 0.24 * Math.sin(t * 0.33) * (0.3 + 0.7 * I);
  const vx = lerp(view.hero.x, view.vx, hs), colaX = narrow ? 0.1 : 1.2;
  let x = lerp(vx, colaX, cS) + state.px, y = state.y + bob + state.py, sc = 1, rz = state.rz + rzI + clamp(-state.vx * 0.09, -0.7, 0.7), rx = state.rx + rxI, yaw = yawI + state.spin;
  mainX = x;
  if (cS > 0) { y = lerp(y, (narrow ? 0.75 : 0.95) + 0.07 * Math.sin(t * 0.8), cS); rz = lerp(rz, 0.32 - 0.5 * colaP + 0.04 * Math.sin(t * 0.6), cS); yaw += (colaP - 0.2) * Math.PI * 2 * cS; }
  const inA = smooth(0.35, 1, cB_);
  if (inA > 0) {
    // colonna di testo a sinistra, etichetta che si svolge a destra, poi i pezzi al centro
    const sA = narrow ? lerp(lerp(0.74, 0.68, A.peel), 0.6, A.exp) : lerp(lerp(0.92, 0.82, A.peel), 0.72, A.exp); sc = lerp(sc, sA, inA);
    const ax = narrow ? lerp(lerp(0, -0.55, A.peel), -0.35, A.move) : lerp(lerp(0.9, -0.72, A.peel), 0.7, A.move), ay = narrow ? lerp(1.5, 1.22, A.exp) : 0.92 - 0.06 * A.exp;
    x = lerp(x, ax, inA); y = lerp(y, ay, inA); rz = lerp(rz, 0, inA); rx = lerp(rx, 0.02, inA); yaw = lerp(yaw, yaw0 - Math.PI * A.turn + 2 * Math.PI * A.peel + (0.3 * Math.sin(t * 0.4) - 0.4) * A.exp + state.spin + 2 * Math.PI, inA);
  }
  can.root.position.set(x, y, 0); can.root.rotation.set(rx, yaw, rz, 'YXZ'); can.root.scale.setScalar(sc); setExplode(A.exp);
  const anat = inA >= 1 && e > 0.03 && e < 0.985 && s1 <= 0; can.cyl.visible = !anat; can.bare.visible = sheet.visible = anat;
  if (anat) {
    const disp = narrow ? { x: 0, y: y - 0.42, z: 0.75, k: 0.6 } : { x: camera.aspect * 0.76, y: y + 0.02, z: 0.3, k: Math.min(0.76, camera.aspect * 0.4) };
    updateSheet(A.peel, A.flat, disp, { x: (narrow ? 3 : 4.6) * A.away, y: 1.2 * A.away, z: -0.8 * A.away });
  }
  can.root.visible = s1 <= 0;
  setVar('--kick', smooth(0.7, 1, cB_) * (1 - smooth(0, 0.25, s1))); setVar('--conf', smooth(0.62, 0.95, s1) * (1 - smooth(0, 0.25, s2))); setVar('--pack', smooth(0.5, 0.9, s2) * (1 - smooth(0, 0.25, s3))); setVar('--fin', smooth(0.6, 0.95, s3)); setVar('--fint', 1 - lin(T.foot - vh, T.foot - 0.88 * vh, S));
  caps.forEach((c) => { const a = +c.dataset.a, b = +c.dataset.b; c.style.opacity = (smooth(a, a + 0.05, e) * (1 - smooth(b - 0.05, b, e)) * (1 - smooth(0, 0.22, s1))).toFixed(3); });

  // ---- pezzi di ghiaccio e lime ----
  const wetOn = s0 >= 0 && cT < 0.98 && !colaFull, piovono = state.cur === 4 && !inHero && !reducedMotion;
  pezzi.forEach((p) => {
    p.m.visible = wetOn || s3 > 0.35 && p.t !== 's'; if (!p.m.visible) return;
    const spread = narrow ? 1 : 1 + 0.12 * hs; const x0 = lerp(p.x, p.vx, hs), y0 = lerp(p.y, p.vy, hs); let px = x0 * spread + (narrow ? 0 : 0.35 * hs * (x0 > 0 ? 1 : 0.2)), py, r = p.ph + Math.sin(t * 0.35 + p.ph) * 0.5;
    if (p.t === 'a') {
      py = y0 + 0.1 * Math.sin(t * 0.7 + p.ph);
      if (piovono && p.lime && !p.f) { const per = 3.4, q = ((t + p.i * 0.73) % per) / per * per, tf = 1.05; if (q < tf) { py = 4.2 - 3.81 * q * q; p.hit = false; r += q * 4; } else { if (!p.hit) { p.hit = true; splash(px, p.z, 0.5, f.water); } const k = q - tf; py = -0.05 - 0.85 * Math.exp(-2.2 * k) * Math.sin(3.4 * k) + 0.0; if (k > 1.6) py -= (k - 1.6) ** 2 * 3; } }
    } else if (p.t === 'w') { py = waveH(px, p.z, t) + 0.04 + p.s * 0.08; r = Math.sin(t * 0.8 + p.ph) * 0.16 + (p.i % 3 - 1) * 0.3; }
    else { py = p.y + 0.06 * Math.sin(t * 0.5 + p.ph); }
    p.m.position.set(px, py, p.z); p.m.rotation.set(0, 0, r); p.m.scale.setScalar(p.s * (p.lime ? 1.12 : 1));
  });
  gocce.visible = wetOn; if (wetOn) { gocce.userData.d.forEach((d, i) => { p3.set(d.x + 0.05 * Math.sin(t * 0.6 + d.ph), d.y + 0.12 * Math.sin(t * 0.45 + d.ph * 2), d.z); v3.set(d.s, d.s * (1 + 0.12 * Math.sin(t * 2 + d.ph)), d.s); gocce.setMatrixAt(i, mat4.compose(p3, q0, v3)); }); gocce.instanceMatrix.needsUpdate = true; }
  tuffoFrutta.forEach((p) => { const tt = state.wf - p.d; p.m.visible = busy && tt > 0 && state.wf > 0 && state.wf < 1.95 && wipeU.uTop.value > -1.3; if (!p.m.visible) return; p.m.position.set(p.x, p.y0 - 2.9 * tt * tt + Math.max(0, tt - 0.8) * 2.2, p.z); p.m.rotation.z = p.r * tt; p.m.scale.setScalar(p.s); tmp.copy(p.m.position).project(camera); if (tmp.y > wipeU.uTop.value + 0.05 || tmp.y < wipeU.uBot.value) p.m.visible = false; });

  // ---- logo gigante ----
  const lf = s3 > 0.4 ? smooth(0.55, 1, s3) : 1 - smooth(0.0, 0.55, s0); logoPl.visible = lf > 0.01 && (s0 < 1 || s3 > 0.4);
  if (logoPl.visible) { const halfW = Math.tan(Math.PI / 12) * (cam.d + 1.6) * camera.aspect, w = halfW * 2 * (narrow ? 0.94 : s3 > 0.4 ? 0.78 : 0.82); logoPl.material.opacity = lf; logoPl.scale.setScalar(w); const ny = narrow ? (s3 > 0.4 ? 0.52 : 0.73) : s3 > 0.4 ? 0.4 : 0.38; logoPl.position.set(0, cam.ly + ((cam.ly - cam.cy) / cam.d) * 1.6 + ny * Math.tan(Math.PI / 12) * (cam.d + 1.6) + (1 - lf) * (s3 > 0.4 ? 1 : 1.4), -1.6); }

  // ---- file di lattine: confronto, confezione, pioggia ----
  const modo = s3 > 0.5 ? 'pioggia' : s2 > 0.6 ? 'pacco' : s1 > 0 ? 'fila' : '';
  focYaw.v += (focYaw.t - focYaw.v) * (1 - Math.exp(-dt * 5));
  if ((modo !== 'fila' || s2 > 0.1) && foc >= 0) fuoco(-1);
  pool.forEach((c, i) => {
    const r = c.root; let vis = false, v = i % 5;
    if (modo === 'fila' && i < 5) {
      vis = true; focA[i] += ((foc === i ? 1 : 0) - focA[i]) * (1 - Math.exp(-dt * 6)); const fa = focA[i], altro = foc >= 0 && foc !== i ? 1 : 0; c.alt = (c.alt || 0) + (altro - (c.alt || 0)) * (1 - Math.exp(-dt * 5));
      const s = narrow ? 0.7 : 0.82, dietro = narrow && i % 2, sx = narrow ? (i - 2) * 0.55 : (i - 2) * 1.2;
      const en = i === state.cur ? smooth(0.05, 0.75, s1) : smooth(0.2 + i * 0.07, 0.72 + i * 0.07, s1), out = smooth(0.26 + i * 0.03, 0.5 + i * 0.03, s2);
      let bx = sx, by = CM * s + (dietro ? 1.05 : 0) + (dietro ? 0.05 * Math.sin(t + i) : 0), bz = dietro ? -1.4 : 0;
      if (i === state.cur && s1 < 1) { const from = narrow ? [0, 1.5, 0.74] : [0.9, 0.92, 0.92]; bx = lerp(from[0], bx, en); by = lerp(from[1], by, en) + Math.sin(en * Math.PI) * 0.4; r.scale.setScalar(lerp(from[2], s, en)); } else { by += (1 - en) * (1 - en) * 6; r.scale.setScalar(s); }
      by += out * out * 6; if (narrow) { bz -= c.alt * 1.3; if (dietro) by -= c.alt * 1.05; } else { if (foc >= 0) c.posto = 1.5 + (i - (i > foc ? 1 : 0)) * 0.72; bz -= c.alt * 1.2; bx = lerp(bx, c.posto || bx, c.alt); }
      const fz = narrow ? 2.2 : 2.7, fx = narrow ? 0 : 0.2; bx = lerp(bx, fx, fa); by = lerp(by, narrow ? 1.12 : 1.3, fa) + Math.sin(fa * Math.PI) * 0.25; bz = lerp(bz, fz, fa);
      const yb = (v <= 2 ? 0.2 : -0.02) + 0.14 * Math.sin(t * 0.5 + i) + (1 - en) * 3 * (i === state.cur ? 0 : 1);
      r.position.set(bx, by, bz); r.rotation.set(0.05 * fa, lerp(yb, (v <= 2 ? 0.2 : 0) + focYaw.v, fa), -0.06 * fa, 'YXZ');
    } else if (modo === 'pacco') {
      const sl = slots[i], k = 0.5, p = box.slot(i), tt = t - sl.t; let h = 0; v = sl.v >= 0 ? sl.v : sl.old; vis = sl.v >= 0;
      if (sl.dir > 0) { const tf = 0.62; vis = vis && tt > 0; h = tt < tf ? 6 * (1 - (tt / tf) ** 2) : 0.42 * Math.abs(Math.sin((tt - tf) * 7)) * Math.exp(-(tt - tf) * 5.5); } else { vis = tt >= 0 && tt < 0.6 && sl.old >= 0; h = tt * tt * 18; if (tt < 0) { vis = true; h = 0; } }
      r.position.set(box.g.position.x + (p.x) * k, box.g.position.y + (p.y + h) * k, box.g.position.z + p.z * k); r.position.sub(box.g.position).applyAxisAngle(tmp.set(0, 1, 0), box.g.rotation.y).add(box.g.position);
      r.scale.setScalar(k); r.rotation.set(0, (v <= 2 ? 0.2 : 0) + box.g.rotation.y + h * 0.5, 0, 'YXZ'); if (vis && v < 0) vis = false;
    } else if (modo === 'pioggia') {
      const n = narrow ? 8 : 12; vis = i < n; const R = RAIN[i], q = (t + R.off) % R.per, tf = 0.95, X = R.x * (narrow ? 2.7 : 6.4) * (1 - R.z * 0.12), s = narrow ? 0.5 : 0.62; let yy, a;
      if (reducedMotion) { yy = 0; a = 1.35; } else if (q < tf) { yy = 5.2 - 5.4 * (q / tf) ** 2; a = 0.3 + q * 3.2; } else { const k = q - tf; if (R.last < tf) splash(X, R.z, 0.75, RED); yy = 0.02 - 1.25 * Math.exp(-1.9 * k) * Math.sin(2.7 * k + 0.15) + waveH(X, R.z, t); a = lerp(3.3, 1.35, 1 - Math.exp(-2.2 * k)) + 0.08 * Math.sin(t * 1.3 + i); const g = k - (R.per - tf - 1.3); if (g > 0) yy -= g * g * 1.6; }
      R.last = reducedMotion ? 9 : q; r.position.set(X, yy, R.z); r.rotation.set(0.25 * Math.sin(i), t * 0.25 * R.s + i, a * R.s, 'ZXY'); r.scale.setScalar(s);
    }
    r.visible = vis; if (vis && c.v !== v && v >= 0) { c.v = v; c.setStampa(stampe[v]); }
  });
  // scatola
  const packOn = s2 > 0.1 && s3 < 0.6; box.g.visible = packOn;
  if (packOn) {
    const en = 1 - (1 - lin(0.1, 0.85, s2)) ** 2.4, out = smooth(0, 0.5, s3), w = Math.tan(Math.PI / 12) * view.pack.d * camera.aspect * 2 + 4;
    box.g.position.set(view.pack.x + (1 - en) * w - out * w, 0, narrow ? -0.4 : 0); box.g.scale.setScalar(0.5); box.g.rotation.y = -0.2 + 0.05 * Math.sin(t * 0.4) + mouse.sx * 0.12 + chiu.a * 0.12; box.lid.rotation.x = -(1 - chiu.a) * 2.25;
    if (!packIn && s2 > 0.7) { packIn = true; if (piene() === 0) misto(); else slots.forEach((s, k) => { if (s.v >= 0) { s.t = simT + k * 0.07; s.dir = 1; } }); }
  }
  if (s2 < 0.4) packIn = false;

  // ---- camera ----
  const cv = (k) => { const h = view.hero; let v = lerp(h[k], (view.ana || h)[k], smooth(0.3, 1, cB_)); v = lerp(v, view.conf[k], smooth(0.0, 0.8, s1)); v = lerp(v, view.pack[k], smooth(0.2, 1, s2)); return lerp(v, view.fin[k], smooth(0.15, 0.9, s3)); };
  cam.d = cv('d'); cam.cy = cv('cy'); cam.ly = cv('ly'); const pm = narrow ? 0 : 1;
  camera.position.set(mouse.sx * 0.3 * pm + Math.sin(t * 0.13) * 0.06, cam.cy - mouse.sy * 0.12 * pm + Math.sin(t * 0.17) * 0.025, cam.d); camera.lookAt(mouse.sx * 0.05 * pm, cam.ly, 0); camera.updateMatrixWorld();

  // etichette dei pezzi
  const pv = A.exp * (inA >= 1 ? 1 : 0) * (s1 > 0 ? 0 : 1); PARTS.forEach((q, i) => { const el = partEls[i]; el.style.opacity = smooth(0.6, 0.95, pv).toFixed(3); if (pv < 0.5) return; tmp.set(x + q.r * sc, y + (q.y - CM + q.m() * A.exp) * sc, 0).project(camera); el.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - tmp.y) / 2 * vh).toFixed(1)}px)`; });

  // ---- acqua ----
  waterVis = !colaFull || s1 > 0;
  surfU.uTime.value = frontU.uTime.value = wipeU.uTime.value = t;
  if (waterVis) {
    if (colaFull) {   // pavimento lucido (confronto, confezione) e acqua del finale
      const calm = s3 > 0.5 ? 1 : 0.1; surfU.uCalm.value = calm; frontU.uCol.value.set(RED); frontU.uDeep.value.set('#7a0008');
      if (s2 < 0.5) { surfU.uCol.value.set('#c4000c'); surfU.uDeep.value.set('#8d0009'); surfU.uSky.value.set(RED); } else if (s3 < 0.5) { surfU.uCol.value.set('#f4eeee'); surfU.uDeep.value.set('#dfd3d3'); surfU.uSky.value.set(WHITE); } else { surfU.uCol.value.set(RED); surfU.uDeep.value.set('#7a0008'); surfU.uSky.value.set(RED); }
      surfU.uOp.value = s3 > 0.5 ? smooth(0.6, 0.95, s3) : s2 > 0.5 ? smooth(0.6, 0.95, s2) * (1 - smooth(0.05, 0.4, s3)) : smooth(0.55, 0.9, s1) * (1 - smooth(0.05, 0.4, s2)); frontU.uOp.value = s3 > 0.5 ? surfU.uOp.value : 0; surfU.uCut.value = frontU.uCut.value = -2;
      surfU.uCan.value.set(0, 0, 0, 0);
    } else {
      surfU.uCalm.value = 1; surfU.uOp.value = frontU.uOp.value = 1; cA.set(s0 < 1 ? RED : f.bg); if (s0 < 1) cA.lerp(cB.set(f.bg), smooth(0.25, 0.55, s0)); surfU.uSky.value.copy(cA);
      surfU.uCut.value = frontU.uCut.value = colaU.uTop.value; surfU.uCan.value.set(x, 0, 0.012 + Math.abs(state.vy) * 0.01 + state.dunk * 0.02, 0);
    }
    tmp.set(x, 0, 0).project(camera); frontU.uL1.value = tmp.y; tmp.set(0, 0, Z_FRONT).project(camera); frontU.uL2.value = tmp.y;
  }
  surface.position.z = Z_FRONT - 20 + (colaFull && s3 < 0.5 ? 3.6 : 0);
  surface.visible = waterVis && surfU.uOp.value > 0.01; front.visible = waterVis && frontU.uOp.value > 0.01; wipe.visible = busy && wipeU.uTop.value > -1.5;
  bursts.forEach((b) => b.update(t));

  // zona di presa
  if (S < T.cola - 0.7 * vh && !busy) { tmp.set(x, y + CM, 0).project(camera); t2.set(x, y - CM, 0).project(camera); const top = (1 - tmp.y) / 2 * vh, h = Math.max(40, (tmp.y - t2.y) / 2 * vh), w = h * 0.42; grab.style.display = 'block'; grab.style.transform = `translate(${(tmp.x + 1) / 2 * innerWidth - w / 2}px, ${top}px)`; grab.style.width = w + 'px'; grab.style.height = h + 'px'; } else if (!state.dragging) grab.style.display = 'none';
  disegna = S < T.foot - 2 && !document.hidden;
}

function render() {
  if (!disegna) return;
  if (surface.visible) {
    renderer.setClearColor(0x000000, 0); const pass = (l, rt) => { camera.layers.set(l); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); };
    clip.constant = 0; wet.scale.y = -1; pass(2, reflRT); wet.scale.y = 1; if (front.visible) pass(1, uwRT); clip.constant = 1e3;
  }
  camera.layers.set(0); renderer.setRenderTarget(null); renderer.render(scene, camera);
}
let fermo = false;
function frame() { requestAnimationFrame(frame); const d = Math.min(clock.getDelta(), 0.05); if (fermo) return; frameN++; update(fixedDt || d); render(); }

// ---------- avvio ----------
(async () => {
  history.scrollRestoration = 'manual';
  try { await Promise.all([document.fonts.load('400 120px Gloock', 'zero'), document.fonts.load('600 30px Figtree', 'ORIGINAL'), document.fonts.load('700 30px Figtree', 'R')]); } catch (_) { /* font di riserva */ }
  await Promise.all([caricaLogo().then(() => tick()), loadTex('a', 'media/cubo-a.webp'), loadTex('b', 'media/cubo-b.webp'), loadTex('sf', 'media/cubo-sfocato.webp'), loadTex('lime', 'media/lime.webp'), loadTex('lf', 'media/lime-sfocato.webp')]);
  M = SC.materiali(SC.dropletNormalMap()); await pausa();
  for (let i = 0; i < 5; i++) { labels.push(etichetta(i)); stampe.push(M.stampa(labels[i])); await pausa(); }
  flat = labels.map((t) => { const c = t.clone(); c.offset.x = 0; return c; }); tick();
  envs = V.map((f) => SC.makeEnv(renderer, f.water, f.bg)); envStudio = SC.makeEnv(renderer, '#b9b9bd', '#8d8d92'); envCola = SC.makeEnv(renderer, '#6a1a02', '#7a2a08');
  can = SC.makeCan(M, stampe[0], true); wet.add(can.root); L_WET(can.root);
  pool = Array.from({ length: 12 }, (_, i) => { const c = SC.makeCan(M, stampe[i % 5], false); c.v = i % 5; c.root.userData.pi = i; c.root.visible = false; wet.add(c.root); L_WET(c.root); return c; });
  box = SC.makeBox(); box.g.visible = false; wet.add(box.g); L_MIR(box.g);
  bursts = [new SC.Burst(isMobile ? 220 : 420, scene), ...Array.from({ length: 5 }, () => new SC.Burst(isMobile ? 60 : 110, scene))];
  creaLogo(); creaPezzi(); tick();
  $$('.dock button').forEach((b, i) => b.addEventListener('click', () => scegli(i)));
  lenis = isMobile ? null : smoothScroll(); if (!lenis) $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const n = $(a.getAttribute('href')); if (n) { e.preventDefault(); vai(n.getBoundingClientRect().top + scrollY); } }));
  gsap.ticker.remove(gsap.updateRoot);
  resize(); uiMix(); mostra(0); gsap.set('#gl', { opacity: 1 });
  window.__coca = { state, V, slots, T: () => T, THREE, SC, M, stampe, renderer, scegli, fuoco, tuffo, caduta, fixed(d) { fixedDt = d; }, stop(x) { fermo = x; }, avanti(s, dt = 1 / 30) { for (let i = 0; i < s / dt; i++) update(dt); render(); }, info: () => renderer.info.render, get frame() { return frameN; }, get busy() { return busy; } };
  requestAnimationFrame(frame);
  requestAnimationFrame(() => { root.classList.add('is-loaded'); tuffoOn = true; if (reducedMotion) { state.y = REST; state.rz = state.spin = 0; } else if (scrollY < 0.4 * vh) caduta(6.2); else { state.y = REST; state.rz = state.spin = 0; state.idle = 1; } gsap.delayedCall(6, respira); });
})();
