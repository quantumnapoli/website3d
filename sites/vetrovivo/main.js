// Vetro Vivo: regia della pagina. Lo scroll sceglie il quadro (0..2), il puntatore inclina il vetro.
import { creaVetro } from './vetro.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const scena = $('.scena'), parole = $('.parole'), tela = $('#gl'), pista = $('.pista');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
// ?fermo=1.5 blocca il tempo e la qualità massima: serve per confrontare un fotogramma
const fermo = new URLSearchParams(location.search).get('fermo');

const vetro = creaVetro(tela);
if (!vetro) document.documentElement.classList.add('no-webgl');

/* ---------- quaternioni [x, y, z, w] ---------- */
const mol = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const asse = (x, y, z, ang) => { const n = Math.hypot(x, y, z), s = Math.sin(ang / 2) / n; return [x * s, y * s, z * s, Math.cos(ang / 2)]; };
const eulero = (x, y, z) => mol(asse(0, 0, 1, z), mol(asse(0, 1, 0, y), asse(1, 0, 0, x)));
const verso = (a, b, t) => { const d = a.reduce((s, v, i) => s + v * b[i], 0) < 0 ? -1 : 1; const q = a.map((v, i) => v * (1 - t) + b[i] * d * t), n = Math.hypot(...q); return q.map((v) => v / n); };
const matrice = ([x, y, z, w]) => new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]);
const misto = (a, b, t) => a + (b - a) * t;
const dolce = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };

/* ---------- i tre quadri: cubo, sfera, lastra ---------- */
const FORME = [
  { b: [1.03, 1.03, 1.03], r: 0.145, lente: 1, rotto: 1.6, sposta: [0.21, 0.04, 0.66], posa: eulero(2.546, 0.908, 1.863) },
  { b: [1.48, 1.48, 1.48], r: 1.48, lente: 0, rotto: 0, sposta: [0.72, 0.30, 0.34], posa: eulero(0.3, 0.4, 0) },
  { b: [1.26, 1.26, 0.34], r: 0.2, lente: 1.6, rotto: 1.6, sposta: [0.42, 0.10, 0.60], posa: eulero(-0.5, 0.62, 0.5) },
];
const D = 11.4;
const frasi = $$('.frase').map((f) => $$('span', f));
const stato = { p: 0, entra: quieto || fermo !== null ? 1 : 0, mx: 0, my: 0, ix: 0, iy: 0, trascina: 0, veloce: 0 };

/* ---------- misure e scritta ---------- */
const foglio = document.createElement('canvas'), pen = foglio.getContext('2d', { willReadFrequently: false });
let M = null, scala = 1, livello = 0, ultimaScritta = '';
const LIVELLI = tocco
  ? [{ s: 2, onde: 9 }, { s: 1.25, onde: 6 }, { s: 1, onde: 5 }, { s: 0.75, onde: 4 }]
  : [{ s: 2, onde: 14 }, { s: 1.5, onde: 10 }, { s: 1.1, onde: 7 }, { s: 0.8, onde: 5 }];

function misura() {
  const W = scena.clientWidth, H = scena.clientHeight, st = getComputedStyle(frasi[0][0]);
  const corpo = parseFloat(st.fontSize), riga = parseFloat(st.lineHeight), u = corpo / 240;
  const cy = parole.offsetTop, S = 253 * u; // .parole è centrata con translate: offsetTop è già il suo centro
  const cx = W / 2 + 40 * u, cyV = cy + 25 * u, mezzo = Math.ceil(2.25 * S);
  M = { W, H, u, corpo, riga, cy, S, cx, cyV, mezzo, font: `700 ${corpo}px Poppins, "Helvetica Neue", Arial, sans-serif` };
  Object.assign(tela.style, { left: `${cx - mezzo}px`, top: `${cyV - mezzo}px`, width: `${mezzo * 2}px`, height: `${mezzo * 2}px` });
  dimensiona(); ultimaScritta = '';
}
function dimensiona() {
  const L = LIVELLI[livello];
  scala = Math.min(L.s, Math.max(1, devicePixelRatio || 1) * (tocco ? 1 : 1.5));
  tela.width = tela.height = Math.round(M.mezzo * 2 * scala);
  const k = Math.min(2048 / M.W, 2048 / M.H, Math.max(1, Math.min(2, devicePixelRatio || 1)));
  foglio.width = Math.round(M.W * k); foglio.height = Math.round(M.H * k); foglio.k = k;
}

// posizione di ogni riga come funzione pura di p: la usano sia l'HTML sia la scritta dentro il vetro
function rigaA(q, i) {
  const e = stato.p - q - (q === 0 ? (1 - stato.entra) * -1 : 0);
  const t = Math.max(-1, Math.min(1, e * 1.9 - Math.sign(e) * (e < 0 ? 2 - i : i) * 0.16));
  const a = q === 0 && stato.entra < 1 ? 1 - dolce(1.25 - stato.entra * 1.25 - (2 - i) * -0.06) : 1 - dolce(Math.abs(t) * 1.25);
  const dy = q === 0 && stato.entra < 1 ? (1 - dolce(stato.entra * 1.2 - i * 0.1)) * 0.55 : -t * Math.abs(t) * 0.75;
  return { a: Math.max(0, a), dy };
}
function scrivi() {
  const righe = frasi.map((r, q) => r.map((_, i) => rigaA(q, i)));
  const firma = righe.flat().map((o) => `${o.a.toFixed(3)},${o.dy.toFixed(4)}`).join();
  if (firma === ultimaScritta) return;
  ultimaScritta = firma;
  frasi.forEach((r, q) => r.forEach((el, i) => { const o = righe[q][i]; el.style.opacity = o.a; el.style.transform = `translate3d(0, ${(o.dy * 100).toFixed(2)}%, 0)`; }));
  if (!vetro) return;
  const k = foglio.k;
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.fillStyle = '#000'; pen.fillRect(0, 0, foglio.width, foglio.height);
  pen.setTransform(k, 0, 0, k, 0, 0); pen.font = M.font; pen.textAlign = 'center'; pen.fillStyle = '#e8e8e8';
  const m = pen.measureText('Hg'), base = (M.riga - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
  righe.forEach((r, q) => r.forEach((o, i) => {
    if (o.a < 0.004) return;
    pen.globalAlpha = o.a;
    pen.fillText(frasi[q][i].textContent, M.W / 2, M.cy + (i - 1.5) * M.riga + base + o.dy * M.riga);
  }));
  vetro.scritta(foglio);
}

/* ---------- un fotogramma ---------- */
function disegna(t) {
  const i = Math.min(1, Math.floor(stato.p)), k = dolce(stato.p - i), A = FORME[i], B = FORME[i + 1];
  const gira = mol(asse(0.35, 1, 0.12, t * 0.2), asse(1, 0.2, 0, Math.sin(t * 0.23) * 0.18));
  const dondola = mol(asse(0, 1, 0, Math.sin(t * 0.45) * 0.55), asse(1, 0, 0, Math.sin(t * 0.33) * 0.3));
  const libera = i === 1 ? verso(gira, dondola, k) : gira;
  const salto = asse(0.6, 1, -0.3, dolce(stato.p - i) * Math.PI * 2); // un giro intero a ogni passaggio di quadro
  const punta = mol(asse(0, 1, 0, stato.ix), asse(1, 0, 0, stato.iy));
  const posa = mol(mol(mol(punta, salto), libera), verso(A.posa, B.posa, k));
  const cresce = misto(0.55, 1, dolce(stato.entra));
  const largo = M.S * cresce;
  vetro.disegna({
    ...LIVELLI[livello], S: largo * scala, D, gira: matrice(mol(posa, asse(1, 1, 0, (1 - dolce(stato.entra)) * 2.2))),
    b: A.b.map((v, j) => misto(v, B.b[j], k)), r: misto(A.r, B.r, k), lente: i === 0 ? A.lente * Math.max(0, 1 - k * 2.5) : B.lente * Math.max(0, k * 2.5 - 1.5),
    rotto: misto(A.rotto, B.rotto, k), sposta: A.sposta.map((v, j) => misto(v, B.sposta[j], k)),
    centroUV: [M.cx / M.W, 1 - M.cyV / M.H], scalaUV: [largo / M.W, largo / M.H],
    sfoca: Math.log2(Math.max(1, M.u * foglio.k * 5.5)),
  });
  tela.style.opacity = Math.min(1, stato.entra * 3);
}

// qualità: se i fotogrammi arrivano tardi scende di un livello, e lì resta
let lenti = 0, visti = 0;
function sorveglia(dt) {
  if (fermo !== null || dt > 0.5 && visti < 3) { visti++; return; }
  visti++;
  lenti = dt > 0.0225 ? lenti + 1 : Math.max(0, lenti - 0.5);
  if (lenti > (dt > 0.08 ? 4 : 22) && livello < LIVELLI.length - 1) { livello++; lenti = 0; dimensiona(); ultimaScritta = ''; }
}

let tempo = 0, prima = 0;
function passo(ora) {
  const dt = Math.min(1, (ora - prima) / 1000 || 0); prima = ora;
  if (!document.hidden && M) {
    const d = Math.min(dt, 0.05);
    if (!quieto && fermo === null) tempo += d;
    const m = 1 - Math.exp(-d * 5);
    stato.trascina += stato.veloce * d; stato.veloce *= Math.exp(-d * 2.2);
    stato.ix += (stato.mx + stato.trascina - stato.ix) * m; stato.iy += (stato.my - stato.iy) * m;
    scrivi();
    if (vetro && !vetro.gl.isContextLost()) { disegna(fermo !== null ? parseFloat(fermo) || 0 : tempo); sorveglia(dt); }
  }
  requestAnimationFrame(passo);
}

/* ---------- comandi ---------- */
scena.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { stato.mx = (e.clientX / innerWidth - 0.5) * 2.6; stato.my = (e.clientY / innerHeight - 0.5) * 1.7; }
  else if (tira) { const dx = e.clientX - tira.x; stato.veloce = dx * 0.55; tira.x = e.clientX; stato.trascina += dx * 0.008; }
});
let tira = null;
scena.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') tira = { x: e.clientX }; });
['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { tira = null; }));
document.documentElement.addEventListener('mouseleave', () => { stato.mx = stato.my = 0; });

const punti = $('.punti'), pallini = FORME.map(() => punti.appendChild(document.createElement('i')));
let quadro = -1;
function mostra(p) {
  stato.p = p;
  // i pallini girano su una rotella: quello del quadro corrente sta al centro ed è vuoto
  pallini.forEach((el, i) => {
    let d = ((i - p + 1.5) % 3 + 3) % 3 - 1.5;
    el.style.transform = `translateY(${d * 92 * (M ? Math.max(M.u, 0.3) : 0.5)}px)`;
    el.style.opacity = Math.min(1, (1.5 - Math.abs(d)) * 4);
    el.style.background = `rgb(255 255 255 / ${dolce(Math.abs(d) * 1.4 - 0.2)})`;
  });
  $('.rullo > span').style.transform = `translateY(${-p * 33.3333}%)`;
  const q = Math.round(p);
  if (q !== quadro) { quadro = q; $('#quale').textContent = q + 7; $$('.menu a').forEach((a, i) => (i === q ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); frasi.forEach((r, i) => r[0].parentElement.setAttribute('aria-hidden', i !== q)); }
}
const corsa = ScrollTrigger.create({
  trigger: pista, start: 'top top', end: 'bottom bottom', invalidateOnRefresh: true,
  snap: quieto ? undefined : { snapTo: 1 / 2, duration: { min: 0.25, max: 0.9 }, delay: 0.08, ease: 'power2.inOut' },
  onUpdate: (s) => gsap.to(filo, { p: s.progress * 2, duration: quieto || fermo !== null ? 0 : 0.7, ease: 'power3.out', overwrite: true, onUpdate: () => mostra(filo.p) }),
});
const filo = { p: 0 };
function vai(q) {
  const n = FORME.length, y = corsa.start + ((q % n + n) % n) / (n - 1) * (corsa.end - corsa.start);
  if (quieto) return scrollTo(0, y);
  const da = { y: scrollY };
  gsap.to(da, { y, duration: 1.25, ease: 'power2.inOut', onUpdate: () => scrollTo(0, da.y) });
}
$$('[data-passo]').forEach((b) => b.addEventListener('click', () => vai(Math.round(corsa.progress * 2) + Number(b.dataset.passo))));
$$('[data-vai]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); vai(Number(a.dataset.vai)); }));
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') vai(Math.round(corsa.progress * 2) + (e.key === 'ArrowRight' ? 1 : -1)); });

if (vetro) {
  tela.addEventListener('webglcontextlost', (e) => e.preventDefault());
  tela.addEventListener('webglcontextrestored', () => { vetro.ripristina(); ultimaScritta = ''; });
}

/* ---------- avvio ---------- */
Promise.race([Promise.all([document.fonts.load('700 100px Poppins', 'Esplora'), document.fonts.load('400 100px "Open Sans"', '0789')]), new Promise((r) => setTimeout(r, 2500))]).then(() => {
  misura(); mostra(corsa.progress * 2);
  addEventListener('resize', () => { misura(); mostra(stato.p); });
  if (document.fonts.ready) document.fonts.ready.then(() => { ultimaScritta = ''; });
  if (stato.entra < 1) {
    gsap.to(stato, { entra: 1, duration: 1.9, ease: 'power2.out' });
    gsap.from('.testata > *, .frecce > *, .motto, .avanti, .numero', { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.07, delay: 0.25, ease: 'power3.out' });
    gsap.from('.riga > i', { scaleX: 0, transformOrigin: 'left', duration: 1.2, delay: 0.7, ease: 'power3.inOut' });
  }
  requestAnimationFrame((o) => { prima = o; passo(o); });
});
