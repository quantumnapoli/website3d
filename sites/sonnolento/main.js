// SONNOLENTO — regia.
//  1. caduta:   il video segue lo scroll. All'apertura parte da solo e si ferma a mezz'aria; quando la schiena tocca il letto
//               il titolo e i tre campioni (molla, lattice, memory) sobbalzano come se fossero appoggiati lì
//  2. pressione: dal punto in cui è caduta si apre la ripresa della mano; sotto, il taglio del materasso in 3D cede con lei
//  3. strati:   la stessa macchina da presa sale, il materasso si chiude nella fodera, poi si apre strato per strato
//  4. pagina:   confronto, guida alla scelta con la mappa degli appoggi, misura in scala, cura, prova
import { THREE, gsap, ScrollTrigger, smoothScroll, webglAvailable, reducedMotion, isMobile } from './_shared/engine/core.js';
import { creaMaterasso, creaMateriali, lastra, elica, ambiente, luci, U, L, P, ALTO, TRAPUNTA } from './materasso.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const par = new URLSearchParams(location.search), root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let ferma = reducedMotion || par.has('nowebgl') || !webglAvailable();
if (ferma) root.classList.add('ferma');

/* ───────── il nome: le lettere affondano come su un materasso ───────── */
const nomi = $$('.nome').map((n) => { const t = n.textContent; n.textContent = ''; return [...t].map((c) => { const i = document.createElement('i'); i.textContent = c; n.appendChild(i); return i; }); });
// u = lettera su cui cade il peso; affondo in em
function affonda(lett, u, forza, largo = 2.3) { lett.forEach((i, k) => { const g = Math.exp(-Math.pow((k - u) / largo, 2)); i.style.transform = `translateY(${(g * forza).toFixed(3)}em) rotate(${((k - u) / largo * g * forza * -26).toFixed(1)}deg)`; }); }
$$('.testa .nome, .fine .nome').forEach((n) => {
  const lett = nomi[$$('.nome').indexOf(n)], st = { u: 4.5, f: 0.13 }; affonda(lett, st.u, st.f);
  if (reducedMotion) return;
  const ospite = n.closest('a') || n.parentElement;
  ospite.addEventListener('pointermove', (e) => { const r = n.getBoundingClientRect(); gsap.to(st, { u: (e.clientX - r.left) / r.width * 10 - 0.5, f: 0.2, duration: 0.3, overwrite: true, onUpdate: () => affonda(lett, st.u, st.f) }); });
  ospite.addEventListener('pointerleave', () => gsap.to(st, { u: 4.5, f: 0.13, duration: 1.4, ease: 'elastic.out(1,.35)', overwrite: true, onUpdate: () => affonda(lett, st.u, st.f) }));
});

/* ───────── suono: un tonfo morbido, solo se l'audio è acceso ───────── */
let actx = null, tonfoBuf = null;
function tonfo(vol = 0.5, rate = 1, taglio = 5000) {
  if (!window.w3dAudio || !window.w3dAudio.on || document.hidden) return;
  if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); fetch('media/sfx-tonfo.mp3').then((r) => r.arrayBuffer()).then((b) => actx.decodeAudioData(b)).then((b) => { tonfoBuf = b; tonfo(vol, rate, taglio); }).catch(() => {}); return; }
  if (actx.state === 'suspended') actx.resume().catch(() => {}); if (!tonfoBuf) return;
  const s = actx.createBufferSource(), g = actx.createGain(), f = actx.createBiquadFilter(); s.buffer = tonfoBuf; s.playbackRate.value = rate; g.gain.value = vol; f.type = 'lowpass'; f.frequency.value = taglio; s.connect(f); f.connect(g); g.connect(actx.destination); s.start();
}

/* ───────── scelta: materiale e rigidità, condivisa da tutta la pagina ───────── */
const FIS = { molle: { k: 190, c: 8.5, prof: 0.92, sx: 1.55, sz: 1.5, e: 2, su: 3.4 }, lattice: { k: 120, c: 15, prof: 0.86, sx: 2.5, sz: 2.1, e: 2, su: 2.3 }, memory: { k: 0, c: 0, prof: 1, sx: 1.95, sz: 1.6, e: 3.4, su: 1 } };
const RIG = { morbido: { d: 1, t: 3.3 }, medio: { d: 0.66, t: 2.45 }, rigido: { d: 0.36, t: 1.92 } };
const TESTI = {
  molle: 'Ogni molla è chiusa nel suo sacchetto e lavora da sola: cede il punto dove premi e torna su subito, con un piccolo rimbalzo.',
  lattice: 'È elastico in ogni direzione: accoglie in modo largo e uniforme e torna su in fretta, senza rimbalzare.',
  memory: 'Il calore lo ammorbidisce e prende la tua forma. Quando ti sposti, l’impronta resta qualche secondo e poi sparisce.',
  morbido: 'Morbido: affondi di più.', medio: 'Medio: affondi il giusto.', rigido: 'Rigido: resti più in superficie.',
};
const NOMI = { molle: 'a molle insacchettate', lattice: 'in lattice', memory: 'in memory' };
const scelta = { tipo: 'memory', rig: 'morbido', scelto: false }, misura = { l: 160, p: 190, a: 24, forma: 'retto' };
const ascolta = [];
function scegli(o, voluto = true) { Object.assign(scelta, o); if (voluto) scelta.scelto = true; ascolta.forEach((f) => f(o)); }
// gruppi di pulsanti che si comportano come radio, con le frecce
$$('.scelta').forEach((g) => { const b = $$('button', g); const giro = () => b.forEach((x) => { x.tabIndex = x.getAttribute('aria-checked') === 'true' ? 0 : -1; }); giro(); g.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = b[(b.indexOf(document.activeElement) + d + b.length) % b.length]; n.click(); n.focus(); }); g.addEventListener('scelto', giro); });
const segna = (sel, v, k) => $$(sel).forEach((b) => { b.setAttribute('aria-checked', String(b.dataset[k] === v)); b.parentElement.dispatchEvent(new Event('scelto')); });
$$('[data-tipo]').forEach((b) => b.addEventListener('click', () => scegli({ tipo: b.dataset.tipo })));
$$('[data-rig]').forEach((b) => b.addEventListener('click', () => scegli({ rig: b.dataset.rig })));
const nomeScelta = () => `Materasso ${NOMI[scelta.tipo]}, ${scelta.rig}`;
const nomeMisura = () => `${misura.l} × ${misura.p} cm, alto ${misura.a}${{ retto: '', taglio: ', con un angolo tagliato', tondo: ', con il fondo curvo' }[misura.forma]}`;
function riassumi() { $('#riassunto').textContent = `${nomeScelta()}, ${nomeMisura()}`; $('#daProvare').textContent = `${nomeScelta().toLowerCase()}, ${nomeMisura()}`; }
ascolta.push(() => { segna('[data-tipo]', scelta.tipo, 'tipo'); segna('[data-rig]', scelta.rig, 'rig'); $('.spiega').textContent = `${TESTI[scelta.tipo]} ${TESTI[scelta.rig]}`; riassumi(); etichette(); });

/* ───────── etichette degli strati ───────── */
const STRATI = {
  molle: [['Fodera trapuntata', 'Si sfila con la cerniera'], ['Schiuma traspirante', 'Il primo contatto, morbido'], ['Feltro', 'Separa schiuma e molle'], ['Molle insacchettate', 'Sostegno punto a punto'], ['Feltro di base', 'Protegge il fondo'], ['Metà inferiore', 'Chiude il materasso']],
  lattice: [['Fodera trapuntata', 'Si sfila con la cerniera'], ['Strato di contatto', 'Più morbido, a fori fitti'], ['Cuore in lattice', 'I canali fanno passare l’aria'], ['Metà inferiore', 'Chiude il materasso']],
  memory: [['Fodera trapuntata', 'Si sfila con la cerniera'], ['Memory', 'Prende la forma del corpo'], ['Schiuma a onde', 'Fa passare l’aria sotto'], ['Base portante', 'Sostiene e tiene in piano'], ['Metà inferiore', 'Chiude il materasso']],
};
let voci = [];
function etichette() { const o = $('.etichette'); if (o.dataset.t === scelta.tipo) return; o.dataset.t = scelta.tipo; o.innerHTML = STRATI[scelta.tipo].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join(''); voci = $$('li', o); const im = $('.spaccati img'); im.src = `media/strati-${scelta.tipo}.webp`; }

/* ───────── video della mano + fisica della pressione ───────── */
const vMano = $('#mano'), vCade = $('#cade');
const press = { giu: false, t: 0, fase: 'su', d: 0, v: 0, x: null, storia: [], campione: 0 };
const carica = (v, u, chi) => fetch(u).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { v.src = URL.createObjectURL(b); }).catch(() => { v.src = u; }).then(() => new Promise((ok) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); setTimeout(ok, 9000); v.load(); })).then(() => { if (chi) chi(); });
const FINE = 10.2;
function premi() { if (press.giu) return; press.giu = true; press.fase = 'giu'; if (press.t > 3.5 || press.t < 0.62) press.t = 0.66; tonfo(0.34, { molle: 1.25, lattice: 1.05, memory: 0.82 }[scelta.tipo], 1800); $('#premi').classList.add('is-giu'); $('.premi').classList.add('is-giu'); }
function lascia() { if (!press.giu) return; press.giu = false; $('#premi').classList.remove('is-giu'); $('.premi').classList.remove('is-giu'); if (scelta.tipo === 'memory' && press.t > 1.5) { press.fase = 'impronta'; press.t = 3.82; } else press.fase = 'indietro'; }
function aggiornaPressione(dt) {
  const f = FIS[scelta.tipo], r = RIG[scelta.rig];
  // il video
  if (press.fase === 'giu') { const m = r.t; press.t = press.t < 1.5 ? press.t + dt * 2.6 : press.t < m ? Math.min(m, press.t + dt * (scelta.tipo === 'memory' ? 1.1 : 2)) : Math.max(m, press.t - dt * 2); }
  else if (press.fase === 'indietro') { press.t -= dt * f.su; if (press.t <= 0.6) { press.t = 0.5; press.fase = 'su'; } }
  else if (press.fase === 'impronta') {
    if (press.t < 4.36) { press.t += dt * 1.5; if (press.t >= 4.36) press.t = { morbido: 4.36, medio: 5.1, rigido: 6.3 }[scelta.rig]; } else { press.t += dt * 1.75; if (press.t >= FINE) { press.t = 0.5; press.fase = 'su'; } }
  }
  // la superficie: molla smorzata per molle e lattice, rilassamento lento per il memory
  const tocca = press.giu && (press.t > 1.35 || p > 4), meta = tocca ? r.d * f.prof : 0;
  if (scelta.tipo === 'memory') { const tau = tocca ? 0.34 : press.fase === 'impronta' && press.t < 4.2 ? 6 : 1.05; press.d += (meta - press.d) * (1 - Math.exp(-dt / tau)); press.v = 0; }
  else { const n = 4; for (let i = 0; i < n; i++) { press.v += (-(press.d - meta) * f.k - press.v * f.c) * dt / n; press.d += press.v * dt / n; } }
  if (Math.abs(press.d) < 1e-4 && Math.abs(press.v) < 1e-3) press.d = press.v = 0;
}
const posa = (v, t) => { if (!v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - t) > 0.03) v.currentTime = clamp(t, 0, (v.duration || 99) - 0.05); };
// il grafico: quanto è sceso negli ultimi secondi
const gc = $('.curva canvas'), gx = gc.getContext('2d');
function grafico(dt) {
  press.campione += dt; if (press.campione < 1 / 30) return; press.campione = 0;
  press.storia.push(press.d); if (press.storia.length > 120) press.storia.shift();
  const w = gc.width, h = gc.height; gx.clearRect(0, 0, w, h); gx.lineWidth = 2; gx.strokeStyle = 'rgba(38,33,29,.28)'; gx.beginPath(); gx.moveTo(0, 14); gx.lineTo(w, 14); gx.stroke();
  gx.lineWidth = 5; gx.lineJoin = gx.lineCap = 'round'; gx.strokeStyle = '#a8661a'; gx.beginPath(); const s = press.storia; s.forEach((d, i) => { const x = w - 12 - (s.length - 1 - i) * (w - 16) / 119, y = 14 + d * (h - 26); i ? gx.lineTo(x, y) : gx.moveTo(x, y); }); gx.stroke();
  gx.fillStyle = '#26211d'; gx.beginPath(); gx.arc(w - 12, 14 + press.d * (h - 26), 8, 0, 7); gx.fill();
}

/* pulsante: mouse, dito e tastiera */
const bP = $('#premi');
bP.addEventListener('pointerdown', (e) => { bP.setPointerCapture(e.pointerId); press.x = null; premi(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => bP.addEventListener(n, lascia));
bP.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) { press.x = null; premi(); } } });
bP.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); lascia(); } }); bP.addEventListener('blur', () => { if (!press.x) lascia(); });
bP.addEventListener('contextmenu', (e) => e.preventDefault()); window.addEventListener('blur', lascia);

/* ───────── palco ───────── */
const palco = $('.palco'), fermo = $('.fermo'), cade = $('.cade'), manoS = $('.mano'), manoV = $('.mano__v'), apre = $('.apre'), sdr = $('.sdraiata'), col = $('.colonna'), tP = $('.testo-prova'), tS = $('.testo-strati'), eti = $('.etichette'), cerchio = $('.premi'), nota = $('.nota-video'), cv = $('#gl');
let W = innerWidth, H = innerHeight, vert = W < H * 0.9, p = 0, dentro = true;
const vista = (el, o, y = 0) => { el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.transform = `translate3d(0,${y}px,0)`; };
$$('.ancora').forEach((a) => { a.style.top = `${a.dataset.p * 100}vh`; });
// nella versione ferma le scene stanno una sotto l'altra: le ancore si spostano dentro le rispettive scene
const fissa = () => { ferma = true; root.classList.add('ferma'); [['#prova', '.mano'], ['#strati', '.spaccati']].forEach(([a, z]) => { $(a).style.top = 0; $(z).prepend($(a)); }); };
if (ferma) fissa();

let G = null, lettere = [];
const T_SOSPESA = 1.0, colpo = { fatto: false, onda: -1 };
const intro = { t: 0 };
const suoiMin = 0.72;

async function creaScena() {
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 1.5)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  const env = ambiente(r), s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.62; const lu = luci(s, { ombre: isMobile ? 1024 : 2048 });
  const m = creaMaterasso({ piccolo: isMobile }); s.add(m.gruppo);
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ color: '#33251a', opacity: 0.42 })); terra.rotation.x = -Math.PI / 2; terra.position.y = -0.2; terra.receiveShadow = true; s.add(terra);
  const cam = new THREE.PerspectiveCamera(28, W / H, 1, 260);
  /* campioni sospesi della prima schermata */
  const s2 = new THREE.Scene(); s2.environment = env; s2.environmentIntensity = 0.42; const l1 = new THREE.DirectionalLight('#ffc77d', 3.2), l2 = new THREE.DirectionalLight('#fff1e0', 1.5); l1.position.set(8, 5, 3); l2.position.set(-6, 9, 8); s2.add(l1, l2, new THREE.HemisphereLight('#fff0dc', '#3a2e24', 0.5));
  const cam2 = new THREE.PerspectiveCamera(30, W / H, 0.5, 80); cam2.position.z = 20;
  const { T, M } = m, N = isMobile ? 14 : 24;
  const cubo = (w, h, d, a, b, r0) => new THREE.Mesh(lastra(w, h, d, r0, N, 10, N), [b, b, a, a, b, b]);
  const fitta = (t, k) => Object.fromEntries(Object.entries(t).map(([n, x]) => { const c = x.clone(); c.repeat.multiplyScalar(k); c.needsUpdate = true; return [n, c]; }));
  const molla = new THREE.Group(), acc = new THREE.MeshStandardMaterial({ color: '#d6d0c6', metalness: 1, roughness: 0.2, envMapIntensity: 2.4 });
  const mo = new THREE.Mesh(elica(0.72, 2.7, 6, 0.062, isMobile ? 180 : 300, 10), acc); mo.position.y = -1.35; molla.add(mo);
  const lat = new THREE.Group(), lc = cubo(2.3, 1.15, 2.3, M(fitta(T.latticeSopra, 2), '#fbf5e8', 0.6), M(fitta(T.latticeTaglio, 2), '#fbf4e6', 0.7), 0.1); lc.position.y = -0.57; lat.add(lc);
  const mem = new THREE.Group(), mc = cubo(2.5, 1, 2.2, M(T.memory, '#f6e8c6', 0.85), M(T.memory, '#f2e0b4', 0.9), 0.16), mb = cubo(2.5, 0.5, 2.2, M(T.base, '#8d8378', 1), M(T.base, '#857a6e', 1), 0.05); mc.position.y = -0.28; mb.position.y = -0.8; mem.add(mc, mb);
  const camp = [
    { g: molla, d: [0.125, 0.285, 0.74], m: [0.12, 0.42, 0.4], r: [0.35, 0.5, 0.42], v: 0 },
    { g: lat, d: [0.885, 0.735, 0.88], m: [0.855, 0.455, 0.46], r: [0.55, 0.62, 0.12], v: 1.7 },
    { g: mem, d: [0.93, 0.385, 0.68], m: [0.86, 0.15, 0.38], r: [0.5, -0.55, -0.16], v: 3.4 },
  ]; camp.forEach((c) => { c.sal = 0; c.vel = 0; s2.add(c.g); });
  // polvere nella luce delle strisce
  const n = isMobile ? 60 : 170, pg = new THREE.BufferGeometry(), pp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pp[i * 3] = (Math.random() - 0.5) * 22; pp[i * 3 + 1] = (Math.random() - 0.5) * 12; pp[i * 3 + 2] = -5 + Math.random() * 14; } pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const [dc, dx] = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; return [c, c.getContext('2d')]; })(); const gr = dx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,226,184,1)'); gr.addColorStop(1, 'rgba(255,226,184,0)'); dx.fillStyle = gr; dx.fillRect(0, 0, 32, 32);
  const polv = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dc), size: 0.075, transparent: true, opacity: 0.65, depthWrite: false })); s2.add(polv);
  G = { r, s, cam, m, lu, terra, s2, cam2, camp, polv, punt: { x: 0, y: 0, tx: 0, ty: 0 }, ray: new THREE.Raycaster(), ultima: '' };
  dimensiona(); r.compile(s, cam); r.compile(s2, cam2);
}
function dimensiona() {
  const prima = W; W = fermo.clientWidth || innerWidth; H = fermo.clientHeight || innerHeight; vert = W < H * 0.9; void prima;
  if (!G) return; G.r.setSize(W, H, false); for (const c of [G.cam, G.cam2]) { c.aspect = W / H; } G.cam2.updateProjectionMatrix(); G.ultima = '';
}

/* inquadrature del materasso */
const A = new THREE.Vector3(), B = new THREE.Vector3(), Ga = new THREE.Vector3(), Gb = new THREE.Vector3(), Q = new THREE.Vector3(), tmp = new THREE.Vector3();
const TAN = Math.tan(14 * Math.PI / 180);
const bordoAlto = () => (vert ? 0.47 : 0.715), larghezzaVista = () => (vert ? 8.4 : 12.4);
let vicino = 0, premutoX = 0;
function inquadra(sal, ap, giro) {
  const c = G.cam, asp = W / H, vw = larghezzaVista(), dist = vw / asp / (2 * TAN) + P / 2, vh = vw / asp;
  A.set(0, ALTO + 0.06, dist); Ga.set(0, ALTO + 0.06, 0);
  const shA = (bordoAlto() - 0.5) * 2 - 0.06 / (vh / 2);
  // vista alta: distanza scelta perché il materasso stia nella colonna libera
  const raggio = vert ? 111 * Math.max(1, 0.46 / asp) : 63 * Math.max(1, 1.8 / asp), a = -0.62 + giro, el = lerp(0.42, 0.29, ap);
  const cy = lerp(1.1, 4.9, ap); B.set(Math.sin(a) * Math.cos(el) * raggio, cy + Math.sin(el) * raggio, Math.cos(a) * Math.cos(el) * raggio); Gb.set(0, cy, 0);
  const t = sal; Q.lerpVectors(A, B, t); // arco: la distanza non deve collassare a metà
  const d = lerp(A.distanceTo(Ga), B.distanceTo(Gb), t); tmp.lerpVectors(Ga, Gb, t); Q.sub(tmp).setLength(d).add(tmp);
  c.position.copy(Q); c.lookAt(tmp); c.updateProjectionMatrix();
  c.projectionMatrix.elements[9] += lerp(shA, vert ? -0.19 : 0.02, t) + vicino; c.projectionMatrix.elements[8] -= vert ? 0 : lerp(0.27, 0.17, ap) * t; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}

function disegnaCampioni(t, dt) {
  const imp = p > suoiMin, via = ss(0.95, 1.75, p), pt = G.punt, a = G.cam2.aspect, hh = 20 * Math.tan(15 * Math.PI / 180), ent = ease(clamp((intro.t - 0.25) / 0.75));
  G.camp.forEach((c, i) => {
    const q = vert ? c.m : c.d, prof = [3, 5, 0][i], k = (20 - prof) / 20;
    // al tonfo i campioni saltano, poi si riassestano
    c.vel += (-c.sal * 34 - c.vel * 3.6) * dt; c.sal += c.vel * dt;
    const y = (1 - 2 * q[1]) * hh * k + Math.sin(t * 0.7 + c.v) * 0.2 + c.sal + via * (9 + i * 2.5) - (1 - ent) * (6 + i * 2) + pt.y * (0.12 + prof * 0.07);
    c.g.position.set((q[0] * 2 - 1) * hh * a * k + pt.x * (0.16 + prof * 0.1) + Math.sin(t * 0.43 + c.v * 2) * 0.12, y, prof);
    c.g.rotation.set(c.r[0] + Math.sin(t * 0.5 + c.v) * 0.1 + c.sal * 0.22, c.r[1] + t * 0.16 * (i === 1 ? -1 : 1) + p * 1.1, c.r[2] + Math.cos(t * 0.37 + c.v) * 0.07); c.g.scale.setScalar(q[2] * (vert ? 1.02 : 1.12));
    // il nome accanto al campione
    tmp.copy(c.g.position); tmp.project(G.cam2); const e = nomiC[i], lato = i === 0 ? -1 : 0; void lato; e.style.transform = `translate3d(${((tmp.x + 1) / 2 * W).toFixed(1)}px,${((1 - tmp.y) / 2 * H + (vert ? 1.42 : 1.6) * q[2] / (hh * k) * H / 2 + 8).toFixed(1)}px,0) translateX(-50%)`; e.style.opacity = ent * (1 - ss(0.6, 1, p));
  });
  G.polv.rotation.y = Math.sin(t * 0.05) * 0.2; G.polv.position.y = (t * 0.06) % 1.2 + (imp ? 0.4 : 0); G.polv.material.opacity = 0.65 * (1 - via);
  G.r.render(G.s2, G.cam2);
}
const nomiC = $$('.nomi li'), ease = (t) => 1 - Math.pow(1 - t, 4);

/* pressione sul palco: ovunque sulla schiuma, senza bloccare lo scorrimento */
const zona = (e) => p > 2.2 && p < 7.3 && !e.target.closest('.comandi, a, button');
fermo.addEventListener('pointerdown', (e) => {
  if (ferma || !zona(e) || (e.button && e.button !== 0)) return; const r = fermo.getBoundingClientRect(); press.x = [(e.clientX - r.left) / W, (e.clientY - r.top) / H]; premi();
});
window.addEventListener('pointermove', (e) => { if (G) { G.punt.tx = e.clientX / innerWidth * 2 - 1; G.punt.ty = 1 - e.clientY / innerHeight * 2; } if (press.giu && press.x && e.pointerType === 'mouse') { const r = fermo.getBoundingClientRect(); press.x = [(e.clientX - r.left) / W, (e.clientY - r.top) / H]; } }, { passive: true });
['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => { if (press.giu && document.activeElement !== bP) lascia(); else if (press.x) lascia(); }));
fermo.addEventListener('contextmenu', (e) => { if (p > 2.2) e.preventDefault(); });
if (ferma) manoS.addEventListener('pointerdown', premi);

// se il computer fatica si abbassa la densità dei pixel, una volta sola
let lenti = 0, visti = 0, ridotto = false;
function alleggerisci(ms) { if (ridotto || !dentro || p < 1.8 || p > 7.6) return; visti++; if (ms > 30) lenti++; if (visti < 90) return; if (lenti > 50) { ridotto = true; G.r.setPixelRatio(Math.min(1, devicePixelRatio || 1) * 0.85); G.lu.chiave.shadow.mapSize.set(1024, 1024); if (G.lu.chiave.shadow.map) { G.lu.chiave.shadow.map.dispose(); G.lu.chiave.shadow.map = null; } dimensiona(); } visti = lenti = 0; }
let dimostrato = false, mostraPremi = 0, apriCorr = 0, tipoVisto = 'memory', cambio = 1, tempo = 0;
function fotogramma(dt) {
  tempo += dt; const alto = H, top = palco.getBoundingClientRect().top; p = clamp(-top / alto, 0, 9); dentro = palco.getBoundingClientRect().bottom > 0;
  if (!dentro) { if (press.giu) lascia(); return; }
  aggiornaPressione(dt);
  G.punt.x += (G.punt.tx - G.punt.x) * Math.min(1, dt * 4); G.punt.y += (G.punt.ty - G.punt.y) * Math.min(1, dt * 4);

  /* 1. caduta */
  const nelVideo = p < 2.5; cade.style.visibility = nelVideo ? 'visible' : 'hidden';
  if (nelVideo) {
    // a mezz'aria: il tempo quasi si ferma, ma non del tutto
    const sosp = intro.t < 1 ? intro.t * T_SOSPESA : T_SOSPESA + 0.05 * Math.sin(tempo * 0.55) * (1 - ss(0, 0.1, p));
    const tv = p <= 0 ? sosp : p < 0.75 ? lerp(sosp, 2.05, ss(0, 1, p / 0.75) * 0.5 + p / 0.75 * 0.5) : lerp(2.05, 4.9, clamp((p - 0.75) / 0.85)); posa(vCade, tv);
    const z = ss(1.5, 2.45, p), im = colpo.onda >= 0 ? Math.sin(colpo.onda * 26) * Math.exp(-colpo.onda * 6) * 0.007 : 0;
    cade.style.transform = `translate3d(${vert ? 0 : -G.punt.x * 7}px,${G.punt.y * 5}px,0) scale(${(1.02 + z * 0.55 + im).toFixed(4)})`; cade.style.transformOrigin = '42% 62%'; cade.style.setProperty('--velo', vert ? 1 : lerp(1, 0.62, ss(0.5, 0.9, p)));
    if (p > 0.72 && !colpo.fatto) { colpo.fatto = true; colpo.onda = 0; tonfo(0.75, 1, 6000); G.camp.forEach((c, i) => { c.vel += 11 + i * 2.6; }); }
    if (p < 0.5) colpo.fatto = false;
    if (colpo.onda >= 0) { colpo.onda += dt; if (colpo.onda > 1.6) colpo.onda = -1; }
    vista(apre, 1 - ss(0.62, 0.98, p), -ss(0.5, 1, p) * 60);
    if (p < 1) { // il titolo poggia sullo stesso letto: affonda dove cade lei
      const o = colpo.onda, pre = ss(0.3, 0.72, p) * 6; lettere.forEach((l) => { const u = o < 0 ? 0 : Math.sin(clamp(o * 7 - l.d * 2.2, 0, 9) * 2.4) * Math.exp(-Math.max(0, o * 4 - l.d)) * 34; l.e.style.transform = `translate3d(0,${(u + pre * l.g).toFixed(1)}px,0)`; });
    }
    const v2 = ss(1, 1.25, p) * (1 - ss(1.6, 1.85, p)); vista(sdr, v2, (1 - ss(1, 1.25, p)) * 26 - ss(1.6, 1.85, p) * 30);
  } else { vista(apre, 0); vista(sdr, 0); }

  /* 2. la mano */
  const ap = ss(1.75, 2.35, p), sale = ss(3.55, 4.45, p), via = ss(3.55, 4.05, p);
  manoS.style.visibility = ap > 0 && via < 1 ? 'visible' : 'hidden'; fermo.style.setProperty('--giorno', ap >= 1 ? 1 : 0);
  if (ap > 0 && ap < 1) manoS.style.clipPath = `circle(${(ap * ap * 125).toFixed(2)}% at ${vert ? 50 : 56}% ${vert ? 38 : 60}%)`; else manoS.style.clipPath = 'none';
  manoS.style.background = ap > 0 && ap < 1 ? '#e6dfd3' : 'none';
  const mira = press.x && press.giu ? press.x[0] : vert ? 0.56 : 0.76; premutoX += (mira - premutoX) * Math.min(1, dt * 7);
  const sposta = clamp(premutoX - (vert ? 0.56 : 0.76), vert ? -0.1 : -0.13, vert ? 0.12 : 0.1);  // la mano segue un poco il punto premuto
  manoV.style.opacity = 1 - via; manoV.style.transform = `translate3d(${(sposta * W).toFixed(1)}px,${(-via * H * 0.24).toFixed(1)}px,0) scale(${(1.03 + Math.max(vert ? Math.abs(sposta) : 0, sposta, 0) * (vert ? 1.9 : 1.6)).toFixed(3)})`; manoV.style.transformOrigin = `${sposta > 0 ? 100 : 0}% 100%`;
  if (ap > 0 && via < 1) posa(vMano, press.t);

  /* colonna dei comandi e testi */
  const cO = ss(2.2, 2.55, p) * (1 - ss(7.35, 7.7, p)); vista(col, cO, (1 - ss(2.2, 2.55, p)) * 30); vista(tP, 1 - ss(3.6, 3.95, p), -ss(3.6, 3.95, p) * 24); vista(tS, ss(4.0, 4.4, p), (1 - ss(4.0, 4.4, p)) * 24);
  vista(nota, ss(2.4, 2.6, p) * (1 - ss(3.5, 3.7, p)));
  if (cO > 0) grafico(dt);
  // chi scorre e basta vede comunque la mano affondare una volta
  if (!dimostrato && p > 2.45 && p < 3.4) { dimostrato = true; if (!press.giu) { premi(); setTimeout(() => { if (!press.x || !press.giu) lascia(); }, 1500); } }

  /* 3. materasso */
  $('.nomi').style.visibility = p < 1 ? 'visible' : 'hidden';
  if (p < 1.72) { if (intro.t > 0) disegnaCampioni(tempo, dt); G.ultima = ''; return; }
  // si chiude mentre la camera sale, poi si apre; alla fine si richiude
  const chiuso = ss(3.95, 4.65, p), apri = ss(4.85, 5.75, p) * (1 - ss(6.85, 7.45, p)); apriCorr = apri;
  if (tipoVisto !== scelta.tipo) { cambio -= dt * 5; if (cambio <= 0) { tipoVisto = scelta.tipo; cambio = 0; } } else if (cambio < 1) cambio = Math.min(1, cambio + dt * 2.6);
  const k = cambio < 1 && tipoVisto === scelta.tipo ? 1 - Math.pow(1 - cambio, 3) : cambio;
  vicino = (1 - ss(1.95, 2.5, p)) * 0.95; G.lu.fronte.intensity = 1.7 * (1 - sale); G.terra.visible = sale > 0.35; G.terra.material.opacity = 0.42 * ss(0.35, 1, sale);
  const giro = (p - 4.6) * 0.09 + G.punt.x * 0.05 * sale; inquadra(sale, apri, giro);
  const tt = G.m.tipi[tipoVisto], n = tt.el.length, pas = lerp(2.2, 1.55, (n - 2) / 2);
  for (const q in G.m.tipi) G.m.tipi[q].g.visible = q === tipoVisto;
  // ogni strato parte un attimo dopo quello sopra
  const s0 = (i) => ss(i / (n + 2) * 0.45, 0.55 + i / (n + 2) * 0.45, apri), scambio = (1 - k) * (sale > 0.5 ? 0 : 1);
  tt.el.forEach((e, i) => { e.g.position.y = e.q + s0(n - 1 - i) * (i + 1) * pas - scambio * (0.5 + e.q * 0.55); e.g.position.x = (sale > 0.5 ? (1 - k) * (i % 2 ? 1.6 : -1.6) : 0); e.g.scale.setScalar(sale > 0.5 ? 0.6 + 0.4 * k : 1); });
  G.m.su.position.y = s0(-0.2) * (n + 1) * pas + (1 - chiuso) * 11; G.m.giu.position.y = -(1 - chiuso) * 7; G.m.su.visible = chiuso > 0.02; G.m.giu.visible = chiuso > 0.02 && sale > 0.3;
  const alzato = s0(-0.2) * (n + 1) * pas; U.uAperto.value = apri;
  // dove premo
  const f = FIS[tipoVisto], fr = 1 - ss(0.2, 0.7, sale); let ok = true;
  if (fr > 0.5) { const sx = (vert ? 0.56 : 0.76) + sposta; U.uPeso.value.x = (sx * 2 - 1) * larghezzaVista() / 2; U.uPeso.value.y = P / 2 - 0.75; }
  else if (press.giu) { const q = press.x || [lerp(0.5, 0.6, vert ? 0 : 1), 0.4]; G.ray.setFromCamera({ x: q[0] * 2 - 1, y: 1 - q[1] * 2 }, G.cam); const o = G.ray.ray, h = ALTO + TRAPUNTA + alzato, d = (h - o.origin.y) / o.direction.y, x = o.origin.x + o.direction.x * d, z = o.origin.z + o.direction.z * d; ok = press.x ? Math.abs(x) < L / 2 + 2.5 && Math.abs(z) < P / 2 + 2.5 : true; if (!press.x) { U.uPeso.value.x = 1; U.uPeso.value.y = 3.5; } else if (ok) { const kk = Math.min(1, dt * 12); if (press.d < 0.05) { U.uPeso.value.x = clamp(x, -L / 2 + 1.2, L / 2 - 1.2); U.uPeso.value.y = clamp(z, -P / 2 + 1.2, P / 2 - 1.2); } else { U.uPeso.value.x += (clamp(x, -L / 2 + 1.2, L / 2 - 1.2) - U.uPeso.value.x) * kk; U.uPeso.value.y += (clamp(z, -P / 2 + 1.2, P / 2 - 1.2) - U.uPeso.value.y) * kk; } } }
  U.uPeso.value.z = press.d * lerp(1.45, 1.05, fr); U.uForma.value.set(f.sx * lerp(1.35, 1, fr), f.sz * lerp(1.35, 1, fr), f.e, ALTO + TRAPUNTA * sale);
  // render solo se qualcosa è cambiato
  const firma = [p.toFixed(4), press.d.toFixed(4), U.uPeso.value.x.toFixed(2), U.uPeso.value.y.toFixed(2), cambio.toFixed(3), tipoVisto, W, H, G.punt.x.toFixed(3)].join();
  if (firma !== G.ultima) { G.ultima = firma; G.giri = (G.giri || 0) + 1; G.m.sacchi.im.count = sale > 0.02 ? G.m.sacchi.tutte : G.m.sacchi.davanti;
    // ombre: di fronte cambiano solo con il materiale, dall'alto si ricalcolano un fotogramma sì e uno no
    const fermi = [tipoVisto, cambio === 1, sale > 0.02, G.lu.chiave.shadow.mapSize.x].join(); if (sale > 0.02 ? G.giri % 2 === 0 || press.d === 0 : fermi !== G.fermi || cambio < 1) G.r.shadowMap.needsUpdate = true; G.fermi = fermi;
    G.r.render(G.s, G.cam); etichettePosa(tt, n, alzato, apri); }
  // invito a premere
  const quando = (p > 2.5 && p < 3.5 && press.fase === 'su') || (p > 5.8 && p < 6.8 && !press.d); mostraPremi += ((quando || press.giu && !!press.x ? 1 : 0) - mostraPremi) * Math.min(1, dt * 6);
  let cx = (vert ? 0.56 : 0.76) * W, cy = (vert ? 0.36 : 0.42) * H; if (press.giu && press.x) { cx = press.x[0] * W; cy = press.x[1] * H; } else if (fr < 0.5) { tmp.set(0.5, ALTO + TRAPUNTA + alzato, 2).project(G.cam); cx = (tmp.x + 1) / 2 * W; cy = (1 - tmp.y) / 2 * H; }
  cerchio.style.opacity = mostraPremi.toFixed(3); cerchio.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
}
// etichette ancorate allo spigolo destro di ogni strato, distribuite senza sovrapporsi
function etichettePosa(tt, n, alzato, apri) {
  eti.style.visibility = apri > 0.02 ? 'visible' : 'hidden'; if (apri <= 0.02) return;
  const quote = [ALTO + alzato - 0.4, ...tt.el.map((e) => e.g.position.y + e.h / 2).reverse(), 0.45];
  if (vert) { const f = clamp((p - 5.35) / 1.4) * voci.length, i = Math.min(voci.length - 1, Math.floor(f)); tmp.set(-L / 2, quote[i], P / 2).project(G.cam); voci.forEach((v, j) => { v.style.opacity = j === i ? ss(0.6, 0.9, apri) : 0; v.style.top = `${(H * 0.215).toFixed(0)}px`; }); return; }
  const alt = clamp(H * 0.082, 54, 74), pun = voci.map((v, i) => { tmp.set(L / 2, quote[i], P / 2 - 0.2).project(G.cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }), ys = []; let ult = -1e4;
  pun.forEach(([, y], i) => { ult = ys[i] = Math.max(y - 11, ult + alt); }); const su = Math.max(0, ys[ys.length - 1] - pun[pun.length - 1][1] + 11) * 0.55;
  voci.forEach((v, i) => { const [x, y] = pun[i], lx = Math.min(W - v.offsetWidth - 16, x + 56), ly = ys[i] - su, dx = lx - 10 - (x + 6), dy = ly + 11 - y; v.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0)`; v.style.setProperty('--filo', `${Math.hypot(dx, dy).toFixed(1)}px`); v.style.setProperty('--piega', `${Math.atan2(dy, dx).toFixed(4)}rad`); v.style.opacity = ss(0.35 + i * 0.07, 0.6 + i * 0.07, apri); });
}

/* ───────── avvio ───────── */
function avviaTitolo() {
  // il titolo si divide in lettere solo per il sobbalzo: chi legge con lo screen reader sente la frase intera
  const h = $('#titolo'), t = h.textContent; h.setAttribute('aria-label', t); h.textContent = '';
  t.split(' ').forEach((w, i) => { if (i) h.append(' '); const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); [...w].forEach((c) => { const e = document.createElement('span'); e.className = 'c'; e.textContent = c; s.appendChild(e); lettere.push({ e, d: 0, g: 0 }); }); h.appendChild(s); });
  const b = h.getBoundingClientRect(); lettere.forEach((l) => { const r = l.e.getBoundingClientRect(); l.d = Math.hypot((r.left - b.right) / b.width, (r.top - b.top) / b.height * 0.4); l.g = Math.exp(-l.d * 2.2); });
}
const lettAtt = nomi[0], av = { v: 0, s: 0 }, tot = 5; let fatti = 0;
const linea = () => { if (!$('.attesa')) return; const k = av.v * av.s, y = 20 + k * 46; $('.attesa__su').setAttribute('d', `M0 20H60C170 20 200 ${y} 300 ${y}S430 20 540 20H600`); const r = $('.attesa__su'); r.style.strokeDasharray = 'none'; r.style.clipPath = `inset(-60px ${(100 - av.v * 100).toFixed(1)}% -90px 0)`; affonda(lettAtt, 4.5, k * 0.46, 2.6); };
av.s = 1; linea();
const passo = () => { fatti++; gsap.to(av, { v: fatti / tot, duration: 0.5, ease: 'power2.out', onUpdate: linea }); };
const cede = (ms = 0) => new Promise((r) => setTimeout(r, ms));

async function avvia() {
  scegli({}, false);
  const pic = isMobile ? '-mobile' : '';
  const c1 = carica(vCade, `media/hero${pic}.mp4`).then(passo);
  await Promise.race([document.fonts.load('500 40px "Wix Madefor Display"').then(() => document.fonts.ready), cede(3500)]); passo(); await cede(30);
  if (ferma) { passo(); vCade.addEventListener('loadeddata', () => { vCade.currentTime = T_SOSPESA; }, { once: true }); $('.etichette').style.visibility = ''; }
  else { avviaTitolo(); try { await creaScena(); } catch (e) { fissa(); console.warn('WebGL non disponibile', e.message); } passo(); await cede(30); }
  const c2 = carica(vMano, `media/mano${pic}.mp4`); await Promise.race([c1, cede(12000)]); passo(); void c2;
  await cede(120); passo(); await cede(420);
  // il peso si toglie: la linea scatta su, il nome rimbalza e lo schermo si apre
  const at = $('.attesa'); root.classList.add('is-ready');
  if (reducedMotion) at.remove(); else { gsap.to(av, { s: 0, duration: 0.9, ease: 'elastic.out(1,.32)', onUpdate: linea }); gsap.to(at, { yPercent: -100, duration: 0.95, delay: 0.42, ease: 'expo.inOut', onComplete: () => at.remove() }); }
  if (G && !root.classList.contains('ferma')) { gsap.to(intro, { t: 1, duration: 2.6, delay: 0.75, ease: 'power2.out' }); gsap.from('.apre h1 .w, .apre p, .pulsanti', { y: 44, opacity: 0, duration: 1.1, stagger: 0.045, delay: 0.95, ease: 'power3.out' }); gsap.ticker.add((_, ms) => { alleggerisci(ms); fotogramma(Math.min(ms / 1000, 0.05)); }); }
  else gsap.ticker.add((_, ms) => { const dt = Math.min(ms / 1000, 0.05); const r = manoS.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; aggiornaPressione(dt); posa(vMano, press.t); grafico(dt); });
  ScrollTrigger.refresh();
}
addEventListener('resize', () => { if (isMobile && Math.abs(fermo.clientWidth - W) < 2 && Math.abs(fermo.clientHeight - H) < 2) return; dimensiona(); });

const lenis = smoothScroll();
/* menu, colori della testata */
const testa = $('.testa'), bM = $('.testa__menu'), menu = (v) => { testa.classList.toggle('is-aperta', v); bM.setAttribute('aria-expanded', String(v)); };
bM.addEventListener('click', () => menu(!testa.classList.contains('is-aperta'))); $$('.testa a').forEach((a) => a.addEventListener('click', () => menu(false))); addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });
const zone = $$('main > section, .fine');
function tintaTesta() { const z = zone.find((s) => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; }) || zone[0], id = z.id, inP = id === 'inizio'; const chiara = inP ? (ferma ? manoS.getBoundingClientRect().top <= 40 : -z.getBoundingClientRect().top / H > 2.2) : ['materassi', 'misure', 'cura'].includes(id); testa.classList.toggle('is-chiara', chiara); testa.classList.toggle('is-piena', inP ? ferma && chiara : id !== 'prenota' || z.getBoundingClientRect().top < -50); testa.classList.toggle('is-scura', !chiara); if (id === 'cura' || id === 'materassi') testa.style.background = '#f4efe6'; else testa.style.background = ''; }
addEventListener('scroll', tintaTesta, { passive: true }); tintaTesta();

/* ───────── apparizioni ───────── */
if (!reducedMotion) {
  $$('.fascia-t h2,.trova h2,.misure h2,.prenota h2').forEach((h) => gsap.from(h, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));
  $$('.tipo').forEach((t, i) => gsap.from($('img', t), { y: 90, rotation: [-3, 0, 3][i], opacity: 0, duration: 1.3, delay: i * 0.1, ease: 'back.out(1.5)', clearProps: 'transform', scrollTrigger: { trigger: t, start: 'top 82%' } }));
  // le fotografie della cura si schiacciano e tornano su, come un cuscino
  $$('.cura article').forEach((a, i) => gsap.from($('img', a), { scaleY: 0.72, transformOrigin: '50% 100%', duration: 1.5, delay: (i % 4) * 0.09, ease: 'elastic.out(1,.42)', scrollTrigger: { trigger: a, start: 'top 86%' } }));
  gsap.fromTo('.prenota__f img', { yPercent: -7 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.prenota', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}
$$('[data-apri]').forEach((b) => b.addEventListener('click', () => { scegli({ tipo: b.dataset.apri }); const y = ferma ? $('.spaccati').getBoundingClientRect().top + scrollY - 80 : palco.offsetTop + 5.9 * H; lenis ? lenis.scrollTo(y, { duration: 1.6, force: true }) : scrollTo(0, y); }));

/* ───────── trova il tuo: mappa degli appoggi ───────── */
// ogni posa è fatta di 14 appoggi: x, y (0..1 sul corpo), raggio x, raggio y, angolo, peso
const POSE = {
  schiena: [[0, .085, .05, .045, 0, .75], [-.085, .2, .06, .05, .2, .8], [.085, .2, .06, .05, -.2, .8], [0, .27, .1, .08, 0, .62], [0, .37, .065, .06, 0, .3], [-.05, .46, .06, .058, 0, 1], [.05, .46, .06, .058, 0, 1], [-.06, .6, .036, .1, .04, .42], [.06, .6, .036, .1, -.04, .42], [-.075, .78, .028, .09, .04, .4], [.075, .78, .028, .09, -.04, .4], [-.085, .915, .024, .024, 0, .85], [.085, .915, .024, .024, 0, .85], [-.17, .38, .022, .13, .16, .3]],
  fianco: [[.03, .085, .045, .052, 0, .7], [-.03, .205, .052, .062, 0, 1.12], [-.02, .24, .05, .05, 0, .8], [-.012, .3, .04, .07, 0, .45], [-.005, .37, .034, .05, 0, .28], [-.02, .455, .056, .066, 0, 1.15], [-.005, .49, .052, .05, 0, .8], [.05, .575, .04, .085, -.62, .55], [.1, .64, .038, .045, -.3, .7], [.07, .73, .028, .085, .5, .42], [.03, .82, .024, .06, .4, .4], [.005, .895, .024, .03, 0, .62], [.03, .915, .022, .024, 0, .5], [.12, .22, .06, .022, .3, .35]],
  pancia: [[.03, .085, .045, .05, 0, .65], [-.07, .21, .055, .05, 0, .75], [.07, .21, .055, .05, 0, .75], [0, .28, .105, .07, 0, .95], [0, .36, .085, .06, 0, .85], [-.04, .45, .06, .05, 0, .95], [.04, .45, .06, .05, 0, .95], [-.055, .58, .042, .1, .03, .62], [.055, .58, .042, .1, -.03, .62], [-.062, .74, .03, .06, 0, .6], [.062, .74, .03, .06, 0, .6], [-.065, .905, .022, .034, 0, .45], [.065, .905, .022, .034, 0, .45], [.15, .14, .024, .085, -.55, .35]],
};
const dom = $('#domande'), tela = $('.mappa canvas'), tx = tela.getContext('2d'); let rispo = {};
const corpi = [{ x: 0, a: 0, q: POSE.fianco.map((v) => [...v]), sp: 1 }, { x: 0.3, a: 0, q: POSE.schiena.map((v) => [...v]), sp: -1 }];
function consiglia() {
  rispo = Object.fromEntries(new FormData(dom)); const { pos, corpo, temp, chi } = rispo, v = { molle: 0, lattice: 0, memory: 0 };
  v.memory += pos === 'fianco' ? 3 : pos === 'schiena' ? 1 : 0; v.lattice += pos === 'fianco' ? 2 : pos === 'cambio' ? 2 : pos === 'schiena' ? 2 : 1; v.molle += pos === 'cambio' ? 3 : pos === 'pancia' ? 3 : pos === 'schiena' ? 2 : 0;
  v.molle += { caldo: 3, giusto: 0, freddo: -1 }[temp]; v.lattice += { caldo: 1, giusto: 0.5, freddo: 0 }[temp]; v.memory += { caldo: -3, giusto: 0, freddo: 2 }[temp];
  if (chi === 'due') { v.memory += 1.5; v.molle += 1; } if (corpo === 'robusta') v.molle += 1.5; if (corpo === 'leggera') { v.lattice += 0.5; v.memory += 0.5; }
  const tipo = Object.keys(v).sort((a, b) => v[b] - v[a])[0]; let g = { fianco: 0, schiena: 1, cambio: 1, pancia: 2 }[pos] + { leggera: -1, media: 0, robusta: 1 }[corpo]; const rig = ['morbido', 'medio', 'rigido'][clamp(g, 0, 2)];
  const perche = [{ fianco: 'Sul fianco spalle e bacino spingono in pochi punti: serve qualcosa che li accolga.', schiena: 'Sulla schiena il peso è distribuito: serve un appoggio uniforme.', pancia: 'A pancia in giù il bacino tende ad affondare: meglio restare in superficie.', cambio: 'Se cambi spesso posizione serve un materasso che ti segua subito.' }[pos],
    { molle: temp === 'caldo' ? 'Tra le molle circola aria, quindi scalda meno.' : 'Le molle lavorano una per una e rispondono subito.', lattice: 'Il lattice cede in modo largo ed elastico, senza trattenerti.', memory: temp === 'freddo' ? 'Il memory prende la tua forma e trattiene un po’ di calore.' : 'Il memory prende la tua forma e appoggia su una superficie più ampia.' }[tipo], chi === 'due' ? { molle: 'In due, le molle separate attutiscono i movimenti dell’altro.', lattice: 'In due, qualche movimento dell’altro si avverte.', memory: 'In due, i movimenti dell’altro si sentono poco.' }[tipo] : ''].filter(Boolean).join(' ');
  const nuovo = `${{ molle: 'Molle insacchettate', lattice: 'Lattice', memory: 'Memory' }[tipo]}, ${rig}`, en = $('.esito__n');
  if (en.textContent !== nuovo) { en.textContent = nuovo; if (!reducedMotion) gsap.fromTo(en, { scaleY: 0.7, y: 10, transformOrigin: '0% 100%' }, { scaleY: 1, y: 0, duration: 1, ease: 'elastic.out(1,.4)' }); } $('.esito__p').textContent = perche;
  return { tipo, rig };
}
dom.addEventListener('change', () => { scegli(consiglia()); mapT = 0; if (reducedMotion) mappa(1, 9); }); consiglia();
let mapT = 0, mapVis = false, mapTempo = 0; const giri = ['fianco', 'schiena', 'pancia'];
function mappa(k) {
  const w = tela.clientWidth, dpr = Math.min(devicePixelRatio || 1, 1.5), cw = Math.round(w * dpr), ch = Math.round(w * 1.25 * dpr); if (tela.width !== cw) { tela.width = cw; tela.height = ch; }
  const due = rispo.chi === 'due', pos = (i) => { const b = rispo.pos === 'cambio' ? giri[Math.floor(mapTempo / 2.6 + i * 1.3) % 3] : rispo.pos; return i ? (b === 'fianco' ? 'schiena' : 'fianco') : b; };
  corpi.forEach((c, i) => { const m = POSE[pos(i)], sp = rispo.pos === 'cambio' && Math.floor(mapTempo / 7.8) % 2 ? -1 : 1; c.sp += ((i ? -1 : sp) - c.sp) * k; c.q.forEach((v, j) => { for (let z = 0; z < 6; z++) v[z] += (m[j][z] - v[z]) * k; }); c.a += ((i && !due ? 0 : 1) - c.a) * k; c.x += ((due ? (i ? 0.25 : -0.25) : i ? 0.7 : 0) - c.x) * k; });
  const forte = { leggera: 0.72, media: 0.92, robusta: 1.18 }[rispo.corpo], largo = { morbido: 1.18, medio: 1.04, rigido: 0.9 }[scelta.rig], rob = { leggera: 0.9, media: 1, robusta: 1.13 }[rispo.corpo];
  const nx = 38, ny = 48, sx = cw / nx, sy = ch / ny, asp = 0.8; tx.clearRect(0, 0, cw, ch); tx.strokeStyle = '#6b6056'; tx.lineWidth = 1.5 * dpr; tx.beginPath(); tx.roundRect(dpr, dpr, cw - 2 * dpr, ch - 2 * dpr, 16 * dpr); const cus = (x, l) => tx.roundRect(cw * x, ch * 0.035, cw * l, ch * 0.13, 14 * dpr); if (due) { cus(0.05, 0.41); cus(0.54, 0.41); } else cus(0.27, 0.46); tx.stroke(); const resp = 1 + 0.035 * Math.sin(mapTempo * 1.5);
  const caldo = { caldo: [255, 116, 58], giusto: [240, 166, 74], freddo: [226, 184, 132] }[rispo.temp];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) / nx - 0.5, v = (j + 0.5) / ny; let f = 0;
    for (const c of corpi) { if (c.a < 0.02) continue; const X = (u - c.x) / rob * (c.sp >= 0 ? 1 : -1) / Math.max(0.25, Math.abs(c.sp)); for (const [bx, by, rx, ry, an, w0] of c.q) { const dx = (X - bx) / largo, dy = (v - 0.015 - by * 0.97) * 1, ca = Math.cos(an), sa = Math.sin(an), a = (dx * ca + dy * sa) / (rx * 1.12), b = (-dx * sa + dy * ca) / (ry * 1.12), q = a * a + b * b; if (q < 6) f += Math.exp(-q) * w0 * c.a; } }
    f = Math.min(1.25, Math.pow(f, 0.8) * forte * resp / Math.sqrt(largo)); const r = Math.min(sx, sy) * (0.1 + 0.4 * Math.min(1, f)), t = clamp(f * 1.15), h = clamp((f - 0.72) * 2.4);
    const C = (a, b) => Math.round(lerp(lerp(a, b, t), 255 - (b === caldo[2] ? 40 : b === caldo[1] ? 14 : 0), h * 0.8)); tx.fillStyle = `rgb(${C(86, caldo[0])},${C(77, caldo[1])},${C(69, caldo[2])})`; tx.beginPath(); tx.arc((i + 0.5) * sx, (j + 0.5) * sy, r, 0, 7); tx.fill();
  }
}
new IntersectionObserver(([e]) => { mapVis = e.isIntersecting; if (mapVis && reducedMotion) mappa(1); }, { rootMargin: '80px' }).observe(tela);
if (!reducedMotion) { let sal = 0; gsap.ticker.add((_, ms) => { if (!mapVis || document.hidden) return; mapTempo += ms / 1000; if (sal++ % 2) return; mappa(1 - Math.exp(-(ms * 2) / 1000 * 5)); }); }

/* ───────── misure: disegno in scala ───────── */
const dis = $('#dis'), rL = $('#rL'), rP = $('#rP'), rA = $('#rA'); let trasc = false;
function disegna() {
  const { l, p: d, a, forma } = misura, gr = []; for (let i = 0; i <= 20; i++) gr.push(`M${i * 10} 0V220`); for (let i = 0; i <= 22; i++) gr.push(`M0 ${i * 10}H200`);
  const r = 7, forme = { retto: `M${r} 0H${l - r}Q${l} 0 ${l} ${r}V${d - r}Q${l} ${d} ${l - r} ${d}H${r}Q0 ${d} 0 ${d - r}V${r}Q0 0 ${r} 0Z`, taglio: `M${r} 0H${l - r}Q${l} 0 ${l} ${r}V${d - 52}Q${l} ${d - 48} ${l - 3} ${d - 45}L${l - 42} ${d - 3}Q${l - 45} ${d} ${l - 50} ${d}H${r}Q0 ${d} 0 ${d - r}V${r}Q0 0 ${r} 0Z`, tondo: `M${r} 0H${l - r}Q${l} 0 ${l} ${r}V${d - l * 0.32}C${l} ${d - 4} ${l * 0.76} ${d} ${l / 2} ${d}S0 ${d - 4} 0 ${d - l * 0.32}V${r}Q0 0 ${r} 0Z` };
  let trap = ''; for (let i = -d; i < l + d; i += 19) trap += `M${i} 0L${i + d} ${d}M${i} ${d}L${i + d} 0`;
  const due = l >= 140, cu = (x) => `<rect x="${x}" y="9" width="${due ? Math.min(74, l / 2 - 9) : Math.min(78, l - 12)}" height="46" rx="12" fill="#f8f4ec" stroke="#8b7e70" stroke-width=".8"/>`;
  const cuscini = due ? cu(6) + cu(l - 6 - Math.min(74, l / 2 - 9)) : cu((l - Math.min(78, l - 12)) / 2);
  dis.innerHTML = `<path d="${gr.join('')}" stroke="#cbbfae" stroke-width=".5"/><clipPath id="cl"><path d="${forme[forma]}"/></clipPath><path d="${forme[forma]}" transform="translate(3 4)" fill="#a99a87" opacity=".45"/><path d="${forme[forma]}" fill="#f3ecdf"/><g clip-path="url(#cl)"><path d="${trap}" stroke="#d8cbb8" stroke-width=".9" fill="none"/></g><path d="${forme[forma]}" fill="none" stroke="#c58a43" stroke-width="2.4"/>${cuscini}
  <g stroke="#26211d" stroke-width=".9" fill="none"><path d="M0 -12H${l}M0 -17v10M${l} -17v10M-12 0V${d}M-17 0h10M-17 ${d}h10"/></g><text x="${l / 2}" y="-19" text-anchor="middle" font-size="11" font-weight="500">${l} cm</text><text transform="translate(-19 ${d / 2}) rotate(-90)" text-anchor="middle" font-size="11" font-weight="500">${d} cm</text>
  <g transform="translate(0 ${232})"><rect width="${l}" height="${a}" rx="4" fill="#6d6864"/><rect width="${l}" height="${a * 0.3}" rx="4" fill="#f3ecdf"/><path d="M0 ${a * 0.32}H${l}" stroke="#c58a43" stroke-width="1.6"/><path d="M${l + 9} 0V${a}M${l + 5} 0h8M${l + 5} ${a}h8" stroke="#26211d" stroke-width=".9"/><text x="${l + 17}" y="${a / 2 + 4}" font-size="11" font-weight="500">${a} cm</text></g>
  <g class="maniglia" transform="translate(${forma === 'retto' ? l : l + (forma === 'taglio' ? -20 : -l * 0.11)} ${forma === 'retto' ? d : d + (forma === 'taglio' ? -20 : -l * 0.09)})"><circle r="20" fill="transparent"/><circle r="8.5" fill="#26211d"/><path d="M-3.2 -3.2L3.2 3.2M3.2 -.4V3.2H-.4M-3.2 .4V-3.2H.4" stroke="#f3ebdf" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  $('#oL').textContent = `${l} cm`; $('#oP').textContent = `${d} cm`; $('#oA').textContent = `${a} cm`; rL.value = l; rP.value = d; rA.value = a;
  $$('.formati button').forEach((b) => { const su = b.dataset.m === `${l},${d}`; b.classList.toggle('is-su', su); b.setAttribute('aria-pressed', String(su)); }); segna('[data-forma]', forma, 'forma'); riassumi();
}
const versoMisura = (l, d) => { if (reducedMotion) { misura.l = l; misura.p = d; disegna(); return; } const o = { l: misura.l, p: misura.p }; gsap.to(o, { l, p: d, duration: 0.9, ease: 'elastic.out(1,.6)', onUpdate: () => { misura.l = Math.round(o.l); misura.p = Math.round(o.p); disegna(); } }); };
$$('.formati button').forEach((b) => b.addEventListener('click', () => versoMisura(...b.dataset.m.split(',').map(Number)))); $$('[data-forma]').forEach((b) => b.addEventListener('click', () => { misura.forma = b.dataset.forma; disegna(); }));
[[rL, 'l'], [rP, 'p'], [rA, 'a']].forEach(([r, k]) => r.addEventListener('input', () => { misura[k] = +r.value; disegna(); }));
const svg = $('.disegno svg'), daPuntatore = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
svg.addEventListener('pointerdown', (e) => { if (!e.target.closest('.maniglia')) return; e.preventDefault(); const q = daPuntatore(e); trasc = [q.x - misura.l, q.y - misura.p]; svg.setPointerCapture(e.pointerId); });
svg.addEventListener('touchstart', (e) => { if (e.target.closest('.maniglia')) e.preventDefault(); }, { passive: false }); // il disegno si ricrea a ogni passo: il tocco resta sull'angolo
svg.addEventListener('pointermove', (e) => { if (!trasc) return; const q = daPuntatore(e); misura.l = clamp(Math.round(q.x - trasc[0]), 70, 200); misura.p = clamp(Math.round(q.y - trasc[1]), 170, 220); disegna(); });
['pointerup', 'pointercancel'].forEach((n) => svg.addEventListener(n, () => { trasc = false; })); disegna();

/* ───────── prova dimostrativa ───────── */
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); $('.prenota__e').textContent = `Ecco come sarebbe: prova ${d.dove}, ${d.quando === 'sabato' ? 'di sabato' : `di ${d.quando}`}. Non abbiamo inviato né salvato nulla, il modulo è dimostrativo.`; tonfo(0.5, 0.95, 4000); });

// appiglio per le verifiche automatiche: fa avanzare la fisica senza aspettare i fotogrammi
window.__son = { get p() { return p; }, press, scelta, premi, lascia, simula(s) { tipoVisto = scelta.tipo; cambio = 1; for (let i = 0; i < s * 60; i++) aggiornaPressione(1 / 60); } };
// l'etichetta dell'audio resta solo sulla prima schermata, per non coprire i testi
addEventListener('scroll', () => document.documentElement.classList.toggle('is-sceso', scrollY > 120), { passive: true });
avvia();
