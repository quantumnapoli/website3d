// Mazzo: nove manifesti, cinquantaquattro carte. Una spirale che nasce dal buio, un ventaglio, una griglia inclinata.
import { creaCarte, CARTE, PER_CARTA } from './carte.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const radice = document.documentElement, tela = $('#gl');
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), grosso = matchMedia('(pointer: coarse)');
const limita = (v, a, b) => Math.min(b, Math.max(a, v)), liscio = (a, b, v) => { v = limita((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2, GRADI = Math.PI / 180;

/* ---------- i manifesti ---------- */
const MANIFESTI = [
  ['tuffo', 'Tuffo', 'Apertura della piscina comunale. Il salvagente è incluso, il coraggio no.'],
  ['pesce', 'Pesce d’aprile', 'Un pallone gonfiato che non abbocca a niente.'],
  ['terre', 'Terre', 'Mostra di vasi al sole delle cinque del pomeriggio.'],
  ['marea', 'Marea', 'Rivista di fari e brutto tempo, numero tre.'],
  ['vetri', 'Vetri', 'Cinque pezzi in equilibrio. Non starnutire.'],
  ['tono', 'Tono', 'Una radio da comodino con una manopola sola che conta.'],
  ['dune', 'Dune', 'Qualcuno ha dimenticato una sfera nel deserto.'],
  ['ombre', 'Ombre corte', 'Tre film in bianco e nero, nessuno a colori.'],
  ['agrumi', 'Agrumi', 'Il mercato del sabato, spremuto in un foglio.'],
];
const N = CARTE, IMMAGINI = MANIFESTI.length;

/* ---------- vettori e quaternioni ---------- */
const qAsse = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const qPer = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qGira = (q, x, y, z) => { const cx = q[1] * z - q[2] * y + q[3] * x, cy = q[2] * x - q[0] * z + q[3] * y, cz = q[0] * y - q[1] * x + q[3] * z; return [x + 2 * (q[1] * cz - q[2] * cy), y + 2 * (q[2] * cx - q[0] * cz), z + 2 * (q[0] * cy - q[1] * cx)]; };
function qBasi(x, y, z) { // da tre assi ortonormali
  const t = x[0] + y[1] + z[2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  return q;
}
function qVerso(a, b, k) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d));
  let u = 1 - k, v = k * s; if (d < .9995) { const t = Math.acos(d), n = Math.sin(t); u = Math.sin((1 - k) * t) / n; v = Math.sin(k * t) / n * s; }
  return [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v, a[3] * u + b[3] * v];
}
// curva morbida che passa per i punti dati, senza rimbalzi
function curva(p) {
  const n = p.length, m = p.map((_, i) => { if (!i || i === n - 1) return i ? (p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0]) : (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]); const a = (p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0]), b = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  return (x) => {
    if (x <= p[0][0]) return p[0][1] + m[0] * (x - p[0][0]); if (x >= p[n - 1][0]) return p[n - 1][1] + m[n - 1] * (x - p[n - 1][0]);
    let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

/* ---------- misure: tutto in unità del riferimento, 1440 x 900 ---------- */
let motore = null, W = 1440, H = 900, u = 1, qualita = 1, inPiedi = false;
try { motore = creaCarte(tela, { leggero: grosso.matches || Math.min(innerWidth, innerHeight) < 600 }); } catch (e) { console.warn('Mazzo: niente 3D,', e.message); radice.classList.add('ferma'); }
const CARTA = [198, 248], FONDO = [11 / 255, 11 / 255, 11 / 255];
let ampia = 1, posto = [0, 0], pannello = [0, 0, .4935, 1]; // dove sta la griglia: x, y, larghezza, altezza (frazioni di schermo)
function misura() {
  const w = tela.clientWidth || innerWidth, h = tela.clientHeight || innerHeight; inPiedi = w / h <= .8;
  u = inPiedi ? Math.min(w / 640, h / 1000) : Math.max(Math.min(w / 1440, h / 900), .36); W = w / u; H = h / u;
  pannello = inPiedi ? [0, 0, 1, .5] : [0, 0, .4935, 1]; ampia = Math.max(pannello[2] * W / 711, pannello[3] * H / 900);
  posto = [(pannello[2] / 2 - .5) * W + 364.7 * ampia, (.5 - pannello[3] / 2) * H];
  const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h))) * qualita, cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if (tela.width !== cw || tela.height !== ch) { tela.width = cw; tela.height = ch; }
}

/* ---------- 1. la spirale: l'angolo dei semi di girasole, una superficie che ondeggia ---------- */
const AUREO = 137.5077 * GRADI;
const nascita = (n) => (n < 10 ? n * .55 : n - 4.5); // all'inizio ne escono tante insieme
const RAGGIO = curva([[0, 190], [.85, 212], [1.8, 230], [2.8, 243], [3.8, 270], [4.8, 298], [5.8, 340], [6.8, 379], [7.8, 408], [8.8, 436], [9.8, 474], [10.9, 512], [12.55, 578], [13.1, 598], [15.3, 672], [20, 850], [30, 1300]]);
const PENDENZA = curva([[0, 92], [.85, 88], [2, 79], [2.8, 69], [3.6, 40], [4.35, 4], [5.5, -22], [6.6, -33], [7.8, -39], [8.8, -34], [9.3, -27], [10.4, -15], [12.5, 2], [13.1, 10], [15.3, 32], [18, 46], [24, 52], [40, 52]]);
const FONDALE = curva([[0, -80], [.85, -57], [2, 10], [2.8, 24], [3.6, 24], [5, -18], [6.6, -98], [7.8, -112], [8.8, -150], [9.75, -170], [10.4, -150], [12.5, -57], [13.1, 12], [15.3, 172], [18, 270], [24, 380], [40, 500]]);
const DIST = [900, 1200, 1830];
const giro = { g: 0, n: Array.from({ length: N }, (_, i) => i) }; // n: quale seme della spirale occupa la carta i
function posaSpirale(i) {
  const n = giro.n[i], x = giro.g - nascita(n), a = n * AUREO;
  if (x < -.2) return { p: [0, 0, -300], q: [0, 0, 0, 1], luce: 0, k: 0, s: .75 };
  const z = FONDALE(x), r = RAGGIO(x) * (DIST[0] - z) / DIST[0], m = PENDENZA(x) * GRADI, cx = Math.cos(a), cy = -Math.sin(a), c = Math.cos(m), s = Math.sin(m);
  const y = [-cx * c, -cy * c, -s], nz = [-cx * s, -cy * s, c], xx = [y[1] * nz[2] - y[2] * nz[1], y[2] * nz[0] - y[0] * nz[2], y[0] * nz[1] - y[1] * nz[0]];
  const p = [cx * r, cy * r, z];
  return { p, q: qBasi(xx, y, nz), luce: liscio(-.1, 1.7, x), k: -(PENDENZA(x + 1.4) - PENDENZA(x - 1.4)) * GRADI * .32, s: .752 };
}

/* ---------- 2. il ventaglio: pagine attorno a un asse, viste un po' dall'alto ---------- */
const GIOSTRA = 36, INCLINA = qAsse(1, 0, 0, 22 * GRADI), CANCELLO = 128 * GRADI;
const ventaglio = { giro: 0, v: 0, spinta: 0 }, slot = new Array(N).fill(-1), ritardo = new Array(N).fill(0), arrivaDa = new Array(N).fill(null);
const giroMod = (v, n) => ((v % n) + n) % n;
// angoli: 0 davanti, 90 a destra, 180 dietro
const angolo = (i) => slot[i] / GIOSTRA * TAU + ventaglio.giro;
function posaVentaglio(i, a, b) {
  if (slot[i] < 0) return { p: [0, 0, -400], q: INCLINA, luce: 0, k: 0, kx: 0, s: .01 };
  const o = giroMod(a + Math.PI, TAU) - Math.PI, dx = Math.sin(a), dz = Math.cos(a);
  // passando a destra le carte si staccano dal gruppo; poi tutto viene incontro
  const largo = mix(8, 74, liscio(.02, .42, b)) * GRADI, fuori = b > 0 ? liscio(92 * GRADI - largo - .2, 92 * GRADI - largo + .16, o) * (1 - liscio(150 * GRADI, 172 * GRADI, o)) * liscio(0, .06, b) : 0;
  const via = b > .48 ? limita((b - .48) / .34, 0, 1.2) ** 1.6 : 0, s = 1 + via * .55, r = 352 - CARTA[0] / 2 + fuori * 128;
  const p = qGira(INCLINA, dx * r * s, 0, dz * r * s); p[0] += via * 46; p[1] += -6 - via * 52; p[2] += -265 + via * 190;
  return { p, q: qPer(INCLINA, qAsse(0, 1, 0, a - Math.PI / 2)), luce: 1, k: 0, kx: limita(.16 + ventaglio.v * .14, -.5, .5), s };
}
// ogni carta va al posto del ventaglio più vicino a dove si trova; quelle già uscite rientrano da sotto o dall'alto
const rientro = (a) => -1.25 * (1 - liscio(.1, 1, a)) ** 1.5; // la giostra arriva girando
function assegnaVentaglio() {
  const liberi = new Set(Array.from({ length: GIOSTRA }, (_, i) => i)), chi = new Array(GIOSTRA).fill(-1), altre = [];
  const metti = (i, k) => { slot[i] = k; chi[k] = i; liberi.delete(k); };
  slot.fill(-1); const giroFine = ventaglio.giro;
  for (let i = 0; i < N; i++) {
    const n = giro.n[i], x = giro.g - nascita(n); if (x < .4 || x > 16) { altre.push([x, i]); continue; }
    const c = Math.cos(n * AUREO), quando = .02 + .38 * (1 + c) / 2, k = giroMod(Math.atan2(c, Math.sin(n * AUREO)) - giroFine - rientro(quando + .34), TAU) / TAU * GIOSTRA; let m = -1, d = 99;
    for (const l of liberi) { const e = Math.abs(giroMod(l - k + GIOSTRA / 2, GIOSTRA) - GIOSTRA / 2); if (e < d) { d = e; m = l; } }
    metti(i, m); ritardo[i] = quando; arrivaDa[i] = null;
  }
  altre.sort((a, b) => (a[0] < .4) - (b[0] < .4) || a[0] - b[0]);
  for (const k of [...liberi]) {
    const vicini = [chi[giroMod(k - 1, GIOSTRA)], chi[(k + 1) % GIOSTRA]].filter((v) => v >= 0).map(strato);
    let j = altre.findIndex(([, i]) => !vicini.includes(strato(i))); if (j < 0) j = 0; const [[, i]] = altre.splice(j, 1); metti(i, k);
    ritardo[i] = .07 + .43 * giroMod(170 * GRADI - k / GIOSTRA * TAU - giroFine, TAU) / TAU;
    arrivaDa[i] = k % 4 === 1 ? [-190 + (k * 53) % 260, 760, 60] : [330 + (k * 37) % 210, -620 - (k * 71) % 190, 170];
  }
}

/* ---------- 3. la griglia inclinata, che scorre piano ---------- */
const RIGHE = 7, COLONNE = 8, SFALSA = -.38, PASSO = [CARTA[0] + 22, CARTA[1] + 40];
const Q_GRIGLIA = qPer(qAsse(0, 0, 1, 20.88 * GRADI), qPer(qAsse(0, 1, 0, 39.43 * GRADI), qAsse(1, 0, 0, -40.59 * GRADI))), O_GRIGLIA = [-631.8, 274.2, -436.2];
const griglia = { va: 0 }, cella = Array.from({ length: N }, (_, i) => i), parte = new Array(N).fill(0);
function luogo(c) { // riga e colonna di una casella, con lo scorrimento
  const riga = Math.floor(c / COLONNE), y = giroMod(riga + griglia.va + 3.1, RIGHE) - 3.1, x0 = -2.65 - y * .6;
  return [giroMod(c % COLONNE + riga * SFALSA - x0, COLONNE) + x0, y];
}
function posaGriglia(i, arrivo) {
  const [x, y] = luogo(cella[i]), l = [x * PASSO[0] + CARTA[0] / 2, -y * PASSO[1] - CARTA[1] / 2, 0];
  // da lontano, quasi di taglio, fino alla posa finale
  const d = 1 - arrivo, q = d > 0 ? qPer(qAsse(1, 0, 0, -19 * GRADI * d ** 1.7), Q_GRIGLIA) : Q_GRIGLIA, p = qGira(q, ...l);
  p[0] += O_GRIGLIA[0] - d * 110; p[1] += O_GRIGLIA[1] + d * 340; p[2] += O_GRIGLIA[2] - d * 1450;
  return { p: p.map((v) => v * ampia), q, luce: 1, k: 0, s: ampia };
}
// le carte escono dal ventaglio in fila: le prime riempiono le righe in alto, le ultime quelle in basso
function assegnaGriglia() {
  griglia.va = 0; const file = [], fuori = [];
  for (let i = 0; i < N; i++) if (slot[i] >= 0) { const o = giroMod(CANCELLO - angolo(i) - AVVIO, TAU) / TAU; file.push([o, i]); parte[i] = o; } else fuori.push(i);
  file.sort((a, b) => a[0] - b[0]);
  const caselle = Array.from({ length: N }, (_, c) => [c, ...luogo(c)]).sort((a, b) => a[2] - b[2] || a[1] - b[1]), messa = new Map();
  const orlo = (_, k) => k < COLONNE || k % COLONNE === 0 || k % COLONNE === COLONNE - 1; // riga più alta ed estremi: fuori dallo schermo
  const nascoste = caselle.filter(orlo), viste = caselle.filter((v, k) => !orlo(v, k)), chiave = (r, k) => giroMod(r, RIGHE) * 100 + giroMod(k, COLONNE);
  const metti = (i, [c]) => { cella[i] = c; messa.set(chiave(Math.floor(c / COLONNE), c % COLONNE), strato(i)); };
  const accanto = (c) => { const r = Math.floor(c / COLONNE), k = c % COLONNE; return [[r, k - 1], [r, k + 1], [r - 1, k], [r + 1, k]].map(([a, b]) => messa.get(chiave(a, b))); };
  for (const v of viste) { const w = accanto(v[0]); let j = file.slice(0, 6).findIndex(([, i]) => !w.includes(strato(i))); if (j < 0) j = 0; metti(file.splice(j, 1)[0][1], v); }
  for (const v of nascoste) { const w = accanto(v[0]); let j = fuori.findIndex((i) => !w.includes(strato(i))); if (j < 0) j = 0; const i = fuori.splice(j, 1)[0]; metti(i, v); parte[i] = -1; }
}
const AVVIO = 52 * GRADI, corsaGiostra = (b) => limita((b - .33) / .47, 0, 1) ** 1.55; // la giostra fa un giro intero mentre si svuota

/* ---------- la carta pescata ---------- */
const pesca = { i: -1, k: 0, ultima: -1 };
function posaPescata() {
  const cx = (pannello[0] + pannello[2] / 2 - .5) * W, cy = (.5 - pannello[1] - pannello[3] / 2) * H, D = DIST[2], z = 420, f = (D - z) / D;
  const alta = Math.min(pannello[3] * H * .74, pannello[2] * W * .84 / .8), o = Math.sin(ora * .9) * .05;
  return { p: [(cx - posto[0]) * f, (cy + (inPiedi ? -10 : 0) - posto[1]) * f, z], q: qPer(qAsse(0, 1, 0, o + mira.x * .16), qAsse(1, 0, 0, -mira.y * .1 - .02)), s: alta * f / CARTA[1] };
}

/* ---------- messa in scena ---------- */
const stato = { q: 0, v: 0, morbida: 0 }, mira = { x: 0, y: 0, tx: 0, ty: 0 }, pose = new Float32Array(N * PER_CARTA), schermo = Array.from({ length: N }, () => [0, 0, 0]);
let ora = 0, inizio = null, ferma = false, serve = true, pronte = false;
const ingresso = (t) => 15.4 * (1 - (1 - limita((t - .22) / 3.2, 0, 1)) ** 2.5);

let prec = -1;
function componi() {
  const q = stato.q, a = limita(q, 0, 1), b = limita(q - 1, 0, 1), vel = Math.abs(stato.morbida);
  if (q > 0 && prec <= 0) assegnaVentaglio(); if (q > 1 && prec <= 1) assegnaGriglia(); prec = q;
  const D = b > 0 ? mix(DIST[1], DIST[2], liscio(.2, .95, b)) : mix(DIST[0], DIST[1], liscio(0, 1, a));
  const giraDentro = rientro(a), gira = AVVIO * liscio(0, .36, b) + TAU * corsaGiostra(b), arrivo = liscio(.5, .88, b), centro = [posto[0] * liscio(.3, .9, b), posto[1] * liscio(.3, .9, b)], G = pesca.k > 0 ? posaPescata() : null;
  for (let i = 0; i < N; i++) {
    let P;
    if (q <= 0) P = posaSpirale(i);
    else if (q < 1) {
      const V = posaVentaglio(i, angolo(i) + giraDentro, 0), S = posaSpirale(i), k = limita((a - ritardo[i]) / .4, 0, 1), e = k * k * (3 - 2 * k), ar = Math.sin(e * Math.PI);
      if (slot[i] < 0) { P = S; P.luce *= 1 - liscio(0, .25, a); if (P.luce < .01) P.s = .01; }
      else {
        if (arrivaDa[i]) { S.p = arrivaDa[i]; S.q = qPer(qAsse(0, 0, 1, (i % 5 - 2) * .16), qAsse(1, 0, 0, -.35)); S.luce = 1; S.k = .5; S.s = .85; }
        P = { p: [mix(S.p[0], V.p[0], e) + ar * (arrivaDa[i] ? 30 : 0), mix(S.p[1], V.p[1], e), mix(S.p[2], V.p[2], e) + ar * 130], q: qVerso(S.q, V.q, e), luce: mix(S.luce, 1, e), k: mix(S.k, 0, e) - ar * .5, kx: V.kx * e, s: mix(S.s, V.s, e), om: e };
      }
    } else {
      const g = b > 0 ? gira : 0, passata = parte[i] < 0 ? 1 : corsaGiostra(b) - parte[i], V = posaVentaglio(i, slot[i] < 0 ? 0 : angolo(i) + Math.min(g, AVVIO + (parte[i] + .1) * TAU), b);
      // superato il cancello la carta sale e va a prendere il suo posto sul piano lontano
      const k = b <= 0 ? 0 : parte[i] < 0 ? 1 : limita(passata / .2, 0, 1), chiusa = Math.max(k, liscio(.8, .93, b)), e = chiusa * chiusa * (3 - 2 * chiusa);
      if (e <= 0) { P = V; P.om = 1; }
      else {
        const C = posaGriglia(i, arrivo), ar = Math.sin(e * Math.PI), l = parte[i] < 0 ? liscio(.74, .79, b) : 1;
        P = { p: [mix(V.p[0], C.p[0], e) + ar * 70, mix(V.p[1], C.p[1], e) + ar * 60, mix(V.p[2], C.p[2], e)], q: qVerso(V.q, C.q, e), luce: l, k: ar * .3 + e * .4 * (1 - liscio(.86, 1, b)), kx: V.kx * (1 - e) + e * (1.15 * (1 - liscio(.86, 1, b)) + limita(vel * .2, 0, .3)), s: mix(V.s, C.s, e), om: 1 - e };
        if (l < .02) P.s = .01;
      }
    }
    let velo = 1;
    if (pesca.k > 0 && q > 1.5) {
      if (i === pesca.i) { const k = pesca.k, ar = Math.sin(k * Math.PI); P.p = [0, 1, 2].map((j) => mix(P.p[j], G.p[j], k) + (j === 2 ? ar * 200 : 0)); P.q = qVerso(P.q, G.q, k); P.s = mix(P.s, G.s, k); P.k = ar * .7; }
      else velo = 1 - pesca.k * .78;
    }
    const o = i * PER_CARTA, c = inPiedi && q > 0 && q < 2 ? mix(1, .9, Math.sin(limita(q, 0, 2) * Math.PI / 2)) : 1;
    pose[o] = P.p[0] * c; pose[o + 1] = P.p[1] * c; pose[o + 2] = P.p[2]; pose[o + 3] = P.luce;
    pose[o + 4] = P.q[0]; pose[o + 5] = P.q[1]; pose[o + 6] = P.q[2]; pose[o + 7] = P.q[3];
    pose[o + 8] = P.k || 0; pose[o + 9] = P.kx || 0; pose[o + 10] = strato(i); pose[o + 11] = mix(.012, .055, q < 1 ? P.om || 0 : 1);
    pose[o + 12] = (P.s || 1) * c; pose[o + 13] = (P.om || 0) * (q > 0 ? 1 : 0); pose[o + 14] = velo; pose[o + 15] = 0;
    const f = u * D / Math.max(D - P.p[2], 1); schermo[i][0] = P.p[0] * f + centro[0] * u; schermo[i][1] = -P.p[1] * f - centro[1] * u; schermo[i][2] = P.p[2];
  }
  const fine = liscio(.5, .9, b), taglio = 1 - liscio(.74, .91, b);
  motore.disegna(pose, {
    mezzaW: W / 2, mezzaH: H / 2, distanza: D, centro, carta: CARTA, u: u * tela.width / tela.clientWidth, perno: [0, 0],
    dentro: [mix(215, 165, a), mix(345, 325, a), mix(mix(54, 30, a), 0, fine) * (1 - pesca.k)],
    bordi: [mix(mix(50, 20, a), 40, fine) * (1 - pesca.k * .8), mix(96, 90, fine), 1 - liscio(.5, .9, b)],
    taglio: inPiedi ? [1, mix(pannello[3], 0, taglio)] : [mix(pannello[2], 1.001, taglio), 0], fondo: FONDO,
  });
}
const mischiate = Array.from({ length: IMMAGINI }, (_, i) => i);
const strato = (i) => mischiate[giro.n[i] % IMMAGINI];

/* ---------- tempo ---------- */
let prima = null, lente = 0, contati = 0;
function passo(t) {
  if (prima === null) prima = t; const dt = Math.min(t - prima, .05), grezzo = t - prima; prima = t; if (!pronte || document.hidden) return;
  if (inizio === null) inizio = t; const q = stato.q, v = (q - (stato.qPrima ?? q)) / Math.max(dt, .004); stato.qPrima = q; stato.morbida += (v - stato.morbida) * (1 - Math.exp(-dt * 9));
  const vivo = !ferma && !quieto.matches;
  if (vivo) {
    ora += dt;
    if (q < .02) { const t0 = t - inizio, base = quieto.matches ? 15.4 : ingresso(t0); giro.base = base; giro.deriva = (giro.deriva || 0) + dt * .16 * liscio(2.4, 4.2, t0); }
    const inPosa = 1 - liscio(1, 1.02, q); // mentre si svuota comanda solo lo scorrimento
    ventaglio.v += ((.32 * liscio(.4, .95, q) + ventaglio.spinta) * inPosa - ventaglio.v) * (1 - Math.exp(-dt * 7)); ventaglio.spinta *= Math.exp(-dt * 1.6);
    ventaglio.giro += ventaglio.v * dt * inPosa; if (q > 1.2 && pesca.k === 0) griglia.va += dt * .035;
  }
  giro.g = (giro.base ?? (quieto.matches ? 15.4 : 0)) + (giro.deriva || 0) + limita(q, 0, .3) * 2.2;
  // chi è uscito dallo schermo rinasce al centro, ma solo mentre si guarda la spirale
  if (q < .001) { const limite = Math.max(26, 14 + Math.hypot(W, H) / 64); for (let i = 0; i < N; i++) if (giro.g - nascita(giro.n[i]) > limite) giro.n[i] += N; }
  const s = 1 - Math.exp(-dt * 5); mira.x += (mira.tx - mira.x) * s; mira.y += (mira.ty - mira.y) * s;
  if (!vivo && !serve) return; serve = false; componi();
  // se la macchina arranca si abbassa la definizione, un gradino alla volta
  if (vivo && grezzo < .2 && t - inizio > 2) { lente += grezzo; if (++contati === 50) { if (lente / 50 > .027 && qualita > .55) { qualita *= .84; misura(); } lente = contati = 0; } }
}

/* ---------- testi: lettere che salgono in fila ---------- */
for (const r of $$('.riga')) {
  if (r.closest('[data-gira]')) continue;
  r.innerHTML = [...r.childNodes].map((n) => (n.nodeType === 3 ? [...n.textContent].map((c) => (c === ' ' ? ' ' : `<i>${c}</i>`)).join('') : n.outerHTML)).join('');
}
const gruppi = $$('.gruppo'); let accesi = new Set(), usciti = null;
function testo(g, su, attesa = 0) {
  if (accesi.has(g) === su) return; su ? accesi.add(g) : accesi.delete(g);
  const l = [...g.querySelectorAll('.riga i, .riga .giostrina')], p = [...g.querySelectorAll('.onda')], b = [...g.querySelectorAll('.pillola')]; gsap.killTweensOf([g, ...l, ...p, ...b]);
  g.inert = !su;
  if (quieto.matches) { gsap.set(g, { autoAlpha: su ? 1 : 0 }); gsap.set([...l, ...p, ...b], { opacity: 1, y: 0, yPercent: 0 }); return; }
  if (su) {
    gsap.set(g, { autoAlpha: 1 });
    gsap.fromTo(l, { opacity: 0, y: '.2em' }, { opacity: 1, y: 0, duration: .42, ease: 'power2.out', stagger: .021, delay: attesa });
    gsap.fromTo(p, { yPercent: 110, opacity: .2 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'power3.out', stagger: .06, delay: attesa + .44 });
    if (b.length) gsap.fromTo(b, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, ease: 'power3.out', delay: attesa + .75, clearProps: 'transform' });
  } else {
    gsap.to([...l].reverse(), { opacity: 0, y: '.12em', duration: .16, ease: 'power1.in', stagger: .007 });
    gsap.to(p, { yPercent: 105, opacity: 0, duration: .2, ease: 'power2.in', stagger: .012 }); if (b.length) gsap.to(b, { opacity: 0, duration: .15 });
    gsap.set(g, { autoAlpha: 0, delay: .36 });
  }
}

/* ---------- navigazione ---------- */
const QUADRI = 3; let viva = -1, corsa = null, ultimaY = 0;
const barra = $('.barra'), righello = $('.righello');
function segui() {
  const q = stato.q, n = Math.round(q); serve = true; righello.style.setProperty('--p', limita(q / 2, 0, 1).toFixed(4));
  if (n !== viva) { viva = n; $$('.menu a').forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }
  if (inizio !== null) { const y = scrollY / (traguardo(1) || 1); testo($('.apertura'), Math.max(y, q < .3 ? 0 : 1) < .02); testo($('.chiusura'), q > 1.82); }
  if (q < 1.6 && pesca.i >= 0) riponi();
  if (Math.abs(scrollY - ultimaY) > 3) { const giu = scrollY > ultimaY && scrollY > 30; barra.classList.toggle('su', giu); ultimaY = scrollY; }
}
const traguardo = (n) => (radice.scrollHeight - innerHeight) * n / (QUADRI - 1);
function vai(n) {
  n = limita(n, 0, QUADRI - 1); corsa?.kill(); if (quieto.matches) return scrollTo(0, traguardo(n));
  const s = { y: scrollY }, passi = Math.max(1, Math.abs(n - s.y / traguardo(1)));
  corsa = gsap.to(s, { y: traguardo(n), duration: 1.1 + .7 * passi, ease: 'sine.inOut', onUpdate: () => scrollTo(0, s.y), onComplete: () => { corsa = null; } });
}
for (const n of ['wheel', 'touchstart']) addEventListener(n, () => { corsa?.kill(); corsa = null; }, { passive: true });
$$('[data-vai]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); vai(+a.dataset.vai); }));
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape' && pesca.i >= 0) return riponi();
  const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (d) { e.preventDefault(); if (!corsa) vai(Math.round(stato.q) + d); }
});
gsap.timeline({ scrollTrigger: { trigger: '.pista', start: 'top top', end: 'bottom bottom', scrub: quieto.matches ? true : .4,
  snap: { snapTo: 1 / (QUADRI - 1), inertia: false, duration: { min: 1, max: 1.7 }, delay: .08, ease: 'sine.inOut' } } })
  .to(stato, { q: QUADRI - 1, ease: 'none', duration: 1, onUpdate: segui });

/* ---------- mano: inclina, trascina il ventaglio, tocca una carta ---------- */
let presa = null;
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch') { mira.tx = e.clientX / innerWidth * 2 - 1; mira.ty = e.clientY / innerHeight * 2 - 1; }
  if (presa && stato.q > .6 && stato.q < 1.4) { const d = e.clientX - presa.x; ventaglio.spinta = limita(ventaglio.spinta + d * .012, -5, 5); presa.x = e.clientX; }
  if (presa) presa.via += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
  tela.classList.toggle('mano', e.pointerType === 'mouse' && stato.q > 1.9 && sotto(e.clientX, e.clientY) >= 0);
}, { passive: true });
tela.addEventListener('pointerdown', (e) => { presa = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, via: 0 }; });
addEventListener('pointerup', (e) => { if (presa && Math.hypot(e.clientX - presa.x0, e.clientY - presa.y0) < 8 && stato.q > 1.9) { const i = sotto(e.clientX, e.clientY); if (pesca.i >= 0) riponi(); else if (i >= 0) prendi(i); } presa = null; });
addEventListener('pointercancel', () => { presa = null; });
function sotto(x, y) { // quale carta della griglia sta sotto al punto
  const w = tela.clientWidth, h = tela.clientHeight; if (x > pannello[2] * w || y > (inPiedi ? pannello[3] : 1) * h) return -1;
  let m = -1, d = 1e9; for (let i = 0; i < N; i++) { const a = Math.hypot(schermo[i][0] + w / 2 - x, schermo[i][1] + h / 2 - y); if (a < d) { d = a; m = i; } }
  return d < 130 * u ? m : -1;
}
const didascalia = $('.didascalia'), bottone = $('.pesca');
function scrivi(titolo, nota) {
  const righe = $$('.didascalia .onda'); if (quieto.matches) { didascalia.classList.toggle('scelta', !!titolo); $('.scelto').textContent = titolo || ''; $('.nota').textContent = nota || ''; return; }
  gsap.killTweensOf(righe); gsap.to(righe, { yPercent: 105, opacity: 0, duration: .18, ease: 'power2.in', onComplete: () => {
    didascalia.classList.toggle('scelta', !!titolo); $('.scelto').textContent = titolo || ''; $('.nota').textContent = nota || '';
    gsap.fromTo(righe, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'power3.out', stagger: .05 });
  } });
}
function prendi(i) {
  pesca.i = pesca.ultima = i; const [, titolo, nota] = MANIFESTI[strato(i)]; scrivi(titolo, nota); bottone.firstChild.textContent = 'Rimettila nel mazzo ';
  gsap.killTweensOf(pesca); quieto.matches ? (pesca.k = 1, serve = true) : gsap.to(pesca, { k: 1, duration: 1.05, ease: 'power3.inOut', onUpdate: () => { serve = true; } });
}
function riponi() {
  const chiudi = () => { pesca.i = -1; pesca.k = 0; serve = true; }; scrivi(); bottone.firstChild.textContent = 'Pesca una carta ';
  gsap.killTweensOf(pesca); quieto.matches ? chiudi() : gsap.to(pesca, { k: 0, duration: .8, ease: 'power3.inOut', onUpdate: () => { serve = true; }, onComplete: chiudi });
}
bottone.addEventListener('click', () => {
  if (pesca.i >= 0) return riponi();
  const w = tela.clientWidth, h = tela.clientHeight, vicine = schermo.map((s, i) => [i, s[0] + w / 2, s[1] + h / 2]).filter(([i, x, y]) => x > w * pannello[2] * .1 && x < w * pannello[2] * .9 && y > h * pannello[3] * .1 && y < h * pannello[3] * .9 && strato(i) !== (pesca.ultima >= 0 ? strato(pesca.ultima) : -1));
  if (vicine.length) prendi(vicine[Math.floor(Math.random() * vicine.length)][0]);
});
$('.mescola').addEventListener('click', () => { // cambia l'ordine delle immagini e dà un colpo alla giostra
  for (let i = IMMAGINI - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mischiate[i], mischiate[j]] = [mischiate[j], mischiate[i]]; }
  if (pesca.i >= 0) riponi(); serve = true; ventaglio.spinta += 5;
  if (!quieto.matches) gsap.fromTo(tela, { filter: 'brightness(2.2) blur(5px)' }, { filter: 'brightness(1) blur(0px)', duration: .55, ease: 'power2.out', clearProps: 'filter' });
});
$('.pausa').addEventListener('click', (e) => { ferma = !ferma; e.currentTarget.textContent = ferma ? 'Riparti' : 'Ferma'; radice.classList.toggle('in-pausa', ferma); serve = true; });

/* ---------- avvio ---------- */
let attesa = 0, prime = '', eraQui = -1;
const forma = () => [tela.clientWidth, tela.clientHeight, $('.scena').clientHeight, devicePixelRatio].join();
// cambiando formato si resta sulla schermata in cui si era
addEventListener('resize', () => {
  if (eraQui < 0) eraQui = viva; clearTimeout(attesa);
  attesa = setTimeout(() => { const f = forma(), n = eraQui; eraQui = -1; if (f === prime) return; prime = f; if (motore) misura(); ScrollTrigger.refresh(); corsa?.kill(); corsa = null; scrollTo(0, traguardo(Math.max(n, 0))); serve = true; }, 260);
});
async function carica() {
  const l = Math.min(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) < 900 ? 576 : 720, a = l * 1.25;
  const tele = await Promise.all(MANIFESTI.map(async ([n]) => {
    const i = new Image(); i.src = `media/${n}.webp`; await i.decode(); const c = document.createElement('canvas'); c.width = l; c.height = a; const p = c.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(i, 0, 0, l, a); return c;
  }));
  const monta = () => motore.immagini(tele); monta(); motore.alRitorno(() => { monta(); serve = true; });
}
if (motore) {
  misura(); prime = forma(); if (quieto.matches) giro.base = 15.4;
  const meta = { '#ventaglio': 1, '#tavolo': 2 }[location.hash]; if (meta) requestAnimationFrame(() => scrollTo(0, traguardo(meta)));
  carica().then(() => { pronte = true; radice.classList.add('pronta'); gsap.ticker.add(passo); passo(gsap.ticker.time); inizio ??= gsap.ticker.time; if (stato.q < .06) { testo($('.apertura'), true, .16); } segui(); })
    .catch((e) => { console.warn('Mazzo: immagini non caricate,', e.message); radice.classList.add('ferma'); });
}
if (radice.classList.contains('ferma')) { gruppi.forEach((g) => { g.inert = false; }); }
