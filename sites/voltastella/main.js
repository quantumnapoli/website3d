// Voltastella. Spegni le luci della sala e la cupola diventa il cielo vero di stasera: lo giri con la mano, unisci le stelle, fai passare la notte.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, trascina, avvia } from './_shared/engine/film/index.js';
import { Volta, POSTO, SCRITTA } from './volta.js';
import * as A from './astro.js';
import { FIGURE, ALTRE } from './dati/costellazioni.js';
import { STORIE, CITTA, SCUOLE } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, RAD = Math.PI / 180, FUSO = 'Europe/Rome', PIENO = /pieno/.test(location.search);
const verticale = () => (volta.W || innerWidth) / (volta.H || innerHeight) < 1.05;
const basso = () => volta.H < 520 && !verticale(); // telefono coricato: la figura va a sinistra, le parole a destra
const giraVerso = (da, a) => da + ((((a - da) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; // la strada più corta fra due angoli
scorri();

/* ================= 1-4. La volta ================= */
const sala = $('#sala'), scena = $('#scena'), tela = $('#gl'), volta = new Volta(tela);
const FASI = { luci: [0.02, 0.15], alza: [0.27, 0.46], notte: [0.75, 1] }; // tratti dello scorrimento
let p = 0, sporco = true, inVista = true;
const cielo = { lat: CITTA[0][1], lon: CITTA[0][2], luogo: 'Roma', fuso: FUSO, ms: 0, d: 0, lst: 0, latV: CITTA[0][1] }; // lst e latV sono quelli a schermo (si muovono verso i nuovi)
const luce = { k: 1, meta: 1 }, girata = { az: 0, vel: 0, preso: false, provata: false, riposo: 0, detto: 1 }, mira = { az: 0, alt: 0.9, foc: 1000, dAz: 0, dAlt: 0, vel: 0 };
const fig = { nome: '', fatte: new Set(), tratti: {}, scelta: -1, punta: null, provata: false, attesa: 2.2, demo: 0, giri: 0 };
const segna = () => { sporco = true; };

/* ---------- il momento e il luogo ---------- */
const lstDi = (ms, lon) => (((280.46061837 + 360.98564736629 * A.giorni(ms) + lon) % 360) + 360) % 360;
const oggi = () => A.orologio(Date.now(), cielo.fuso).data;
/** Se fuori è già buio vale adesso; altrimenti la prima ora di buio di stasera, dalle 21:30 in poi. */
function stasera() {
  const buio = (ms) => A.altSole(ms, cielo.lat, cielo.lon) < -14; if (buio(Date.now())) return Math.floor(Date.now() / 6e4) * 6e4;
  let ms = A.istante(oggi(), '21:30', cielo.fuso); for (let i = 0; i < 12 && !buio(ms); i++) ms += 9e5; return ms;
}
const giornoLungo = (data) => new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(Date.parse(data + 'T00:00:00Z'));
const avviso = $('#avviso'); let viaAvviso;
const avvisa = (t, dura = 5200) => { avviso.textContent = t; avviso.classList.add('si'); clearTimeout(viaAvviso); viaAvviso = setTimeout(() => avviso.classList.remove('si'), dura); };

let versi = {}, dirJ = {}, corpi = [];
const vJ = (s) => A.daRaDec(s[0], s[1]);
for (const [k, f] of Object.entries(FIGURE)) { const v = f.s.map(vJ); versi[k] = v; const c = A.unit(v.reduce((a, x) => a.map((q, i) => q + x[i]), [0, 0, 0])); dirJ[k] = { c, raggio: Math.max(...v.map((x) => Math.acos(clamp(x[0] * c[0] + x[1] * c[1] + x[2] * c[2], -1, 1)))) }; }
/** Altezza e azimut veri (gradi) di un versore J2000 per il momento scelto, senza aspettare l'animazione. */
const vero = (v) => A.altaz(A.per(cielo.HP, v));
const MAG = { Venere: -4.2, Giove: -2.3, Marte: 0.3, Saturno: 0.7, Mercurio: 0 }, BV = { Venere: 0.6, Giove: 0.75, Marte: 1.6, Saturno: 1.0, Mercurio: 0.9 };

function scriviQuando() {
  const { data, ora } = A.orologio(cielo.ms, cielo.fuso), h = +ora.slice(0, 2); $('#data').value = data; $('#ora').value = ora; $('#t-ora').textContent = ora;
  $('#t-data').textContent = data === oggi() ? (h >= 17 ? 'stasera' : h < 6 ? 'stanotte' : 'oggi') : giornoLungo(data); $('#t-luogo').textContent = cielo.luogo;
}
/** Ricalcola il cielo. Con `anima` la volta gira fino al nuovo momento invece di saltare. */
function componi(anima = true) {
  cielo.d = A.giorni(cielo.ms); const H = A.orizzonte(cielo.d, cielo.lat, cielo.lon); cielo.HP = A.mul(H, A.precessione(cielo.d));
  corpi = ['Venere', 'Giove', 'Marte', 'Saturno', 'Mercurio'].map((n) => ({ n, v: A.corpo(n, cielo.d), mag: MAG[n], bv: BV[n] })); if (volta.pronta) volta.pianeti(corpi, cielo.d);
  // la Luna risente di dove la guardi: si riporta la direzione locale nel sistema equatoriale
  const Ht = [H[0], H[3], H[6], H[1], H[4], H[7], H[2], H[5], H[8]]; cielo.luna = A.per(Ht, A.sulCielo('Luna', cielo.d, H)); cielo.sole = A.corpo('Sole', cielo.d);
  scriviQuando(); const meta = lstDi(cielo.ms, cielo.lon); gsap.killTweensOf(cielo, 'lst,latV');
  if (anima && !ridotto && volta.pronta) { let q = meta - (cielo.lst % 360); q = ((q + 540) % 360) - 180; cielo.lst %= 360; gsap.to(cielo, { lst: cielo.lst + q, latV: cielo.lat, duration: 0.9 + Math.abs(q) / 75, ease: 'power2.inOut', onUpdate: segna }); } else { cielo.lst = meta; cielo.latV = cielo.lat; }
  elencoFigure(); segna();
}

/* ---------- le figure da unire ---------- */
const elenco = $('.elenco'), punti = $('#punti'), titolo = $('#figura'), storia = $('#storia'), pannello = $('.unisci'), mostra = $('#mostra');
let visibili = [];
function elencoFigure() {
  visibili = Object.keys(STORIE).filter((k) => { const c = vero(dirJ[k].c); return c.alt > 17 && versi[k].every((v) => vero(v).alt > 3); }); // l'ordine di STORIE è quello di preferenza
  elenco.replaceChildren(...visibili.slice(0, innerWidth < 1180 ? 7 : 9).map((k) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.f = k; b.textContent = STORIE[k][0]; b.addEventListener('click', () => scegli(k)); return b; }));
  if (!visibili.length) return; if (!visibili.includes(fig.nome)) scegli(visibili.find((k) => !fig.fatte.has(k)) || visibili[0], !fig.nome); else punta(fig.nome);
  coloraElenco();
}
const coloraElenco = () => $$('button', elenco).forEach((b) => { b.setAttribute('aria-pressed', b.dataset.f === fig.nome); b.classList.toggle('fatta', fig.fatte.has(b.dataset.f)); });
/** Porta la figura davanti a chi guarda. */
function punta(k, secco = false) {
  const c = vero(dirJ[k].c), W = volta.W || innerWidth, H = volta.H || innerHeight; const spazio = verticale() ? Math.min(W * 0.39, H * 0.2) : basso() ? Math.min(W * 0.21, H * 0.33) : Math.min(W * 0.2, H * 0.335);
  const foc = clamp(spazio / Math.tan(dirJ[k].raggio), H * 0.55, H * 2.1), az = giraVerso(mira.az, c.az * RAD), alt = c.alt * RAD; gsap.killTweensOf(mira);
  if (secco || ridotto) { Object.assign(mira, { az, alt, foc, dAz: 0, dAlt: 0, vel: 0 }); segna(); } else gsap.to(mira, { az, alt, foc, dAz: 0, dAlt: 0, vel: 0, duration: 1.7, ease: 'power3.inOut', onUpdate: segna });
}
function scegli(k, secco = false) {
  fig.nome = k; fig.scelta = -1; fig.punta = null; fig.tratti[k] ??= FIGURE[k].l.map(() => ({ meta: 0, k: 0 })); const fatta = fig.fatte.has(k);
  punti.replaceChildren(...FIGURE[k].s.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-label', s[3] || `Stella ${i + 1}`); return b; }));
  punta(k, secco); racconta(fatta); segna();
}
function racconta(fatta) {
  const k = fig.nome, [nome, come, testo] = STORIE[k]; pannello.classList.toggle('riuscita', fatta); titolo.textContent = fatta ? nome : `Unisci ${come}`;
  storia.textContent = fatta ? testo : dito ? 'Porta il dito da una stella cerchiata all’altra.' : 'Trascina da una stella cerchiata all’altra. Se vuoi guardarti intorno, trascina il cielo.';
  const poi = visibili.find((x) => !fig.fatte.has(x)); mostra.textContent = !fatta ? 'Fammi vedere' : poi ? `Adesso ${STORIE[poi][1]}` : 'Ricomincia'; mostra.dataset.poi = fatta ? poi || '*' : ''; coloraElenco();
}
/** Unisce due stelle: se non sono vicine nella figura si segue la strada fra le due. */
function unisci(a, b) {
  const l = FIGURE[fig.nome].l, da = { [a]: null }, coda = [a]; while (coda.length && !(b in da)) { const x = coda.shift(); l.forEach(([m, n], i) => { const y = m === x ? n : n === x ? m : -1; if (y >= 0 && !(y in da)) { da[y] = [x, i]; coda.push(y); } }); }
  let x = b, passi = []; while (da[x]) { passi.unshift([da[x][1], da[x][0]]); x = da[x][0]; } passi.forEach(([i, chi], n) => { const t = fig.tratti[fig.nome][i]; if (!t.meta) { t.meta = 1; t.da = chi; t.dopo = n * 0.16; } });
  if (navigator.vibrate && dito) navigator.vibrate(8); controlla(); segna();
}
function controlla() {
  const k = fig.nome; FIGURE[k].s.forEach((_, i) => { const mie = FIGURE[k].l.map((e, j) => [e, j]).filter(([e]) => e.includes(i)); punti.children[i]?.classList.toggle('fatta', mie.every(([, j]) => fig.tratti[k][j].meta)); });
  if (!fig.fatte.has(k) && fig.tratti[k].every((t) => t.meta)) { fig.fatte.add(k); fig.scelta = -1; fig.punta = null; setTimeout(() => fig.nome === k && racconta(true), ridotto ? 0 : 620); }
}
function disegnaDaSola(k, passo = 0.24) { let n = 0; FIGURE[k].l.forEach(([a], i) => { const t = (fig.tratti[k] ??= FIGURE[k].l.map(() => ({ meta: 0, k: 0 })))[i]; if (!t.meta) { t.meta = 1; t.da = a; t.dopo = n++ * passo; } }); if (k === fig.nome) controlla(); segna(); }
mostra.addEventListener('click', () => { fig.provata = true; const poi = mostra.dataset.poi; if (!poi) disegnaDaSola(fig.nome); else if (poi === '*') { fig.fatte.clear(); fig.tratti = {}; scegli(visibili[0]); } else scegli(poi); });
{ // trascinare da stella a stella; oppure toccarne una e poi l'altra
  let id = null, mosso = false; const vicina = (x, y, r) => { let m = -1, d = r; [...punti.children].forEach((b, i) => { if (b._x === undefined || !b.classList.contains('si')) return; const q = Math.hypot(b._x - x, b._y - y); if (q < d) { d = q; m = i; } }); return m; };
  const presa = (i) => { [...punti.children].forEach((b, j) => b.classList.toggle('presa', j === i)); fig.scelta = i; };
  punti.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b || e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); fig.provata = true; id = e.pointerId; mosso = false; const i = +b.dataset.i; punti.setPointerCapture(id); if (fig.scelta >= 0 && fig.scelta !== i) { const da = fig.scelta; presa(-1); unisci(da, i); mosso = true; } presa(i); fig.punta = null; segna(); });
  punti.addEventListener('pointermove', (e) => { if (e.pointerId !== id || fig.scelta < 0) return; const r = scena.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; fig.punta = [x, y]; const j = vicina(x, y, dito ? 32 : 24); if (j >= 0 && j !== fig.scelta) { const da = fig.scelta; mosso = true; unisci(da, j); if (!fig.fatte.has(fig.nome)) presa(j); else { presa(-1); id = null; } } segna(); });
  const su = (e) => { if (e.pointerId !== id) return; id = null; fig.punta = null; if (mosso) presa(-1); segna(); }; punti.addEventListener('pointerup', su); punti.addEventListener('pointercancel', su);
  punti.addEventListener('click', (e) => { if (e.detail) return; const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; fig.provata = true; if (fig.scelta >= 0 && fig.scelta !== i) unisci(fig.scelta, i); presa(fig.fatte.has(fig.nome) ? -1 : i); segna(); }); // tastiera
}

/* ---------- comandi: luci, luogo, giorno, ora ---------- */
const interruttore = $('#luci');
/** L'interruttore dice sempre la verità, anche quando le luci sono calate scorrendo. */
function tacca() { const giu = luce.meta === 0 || p > (FASI.luci[0] + FASI.luci[1]) / 2; if (giu === tacca.giu) return; tacca.giu = giu; interruttore.setAttribute('aria-pressed', giu); $('span', interruttore).textContent = giu ? 'Riaccendi' : 'Spegni le luci'; }
function luci(accese) {
  luce.meta = accese ? 1 : 0; tacca(); gsap.killTweensOf(luce); if (!accese) girata.detto = 1;
  gsap.to(luce, { k: accese ? 1 : 0, duration: ridotto ? 0.01 : accese ? 1.6 : 3.6, ease: accese ? 'power1.out' : 'sine.inOut', onUpdate: segna });
}
interruttore.addEventListener('click', () => { const spente = interruttore.getAttribute('aria-pressed') === 'true'; if (spente && p > FASI.luci[0]) vaiA(sala, { durata: 1 }); luci(spente); });
{ const s = $('#luogo'); s.append(...[['Dove sono io'], ...CITTA].map(([n], i) => new Option(n, i ? i - 1 : 'qui'))); s.value = '0'; let prima = '0';
  const vai = (nome, lat, lon, fuso) => { const { data, ora } = A.orologio(cielo.ms, cielo.fuso), era = cielo.ms, sera = data === oggi(); Object.assign(cielo, { luogo: nome, lat, lon, fuso }); cielo.ms = sera && era === cielo.predefinito ? (cielo.predefinito = stasera()) : A.istante(data, ora, fuso); componi(); };
  s.addEventListener('change', () => {
    if (s.value !== 'qui') { prima = s.value; const [n, a, b] = CITTA[+s.value]; return vai(n, a, b, FUSO); }
    if (!navigator.geolocation) { s.value = prima; return avvisa('Questo browser non dice dove sei. Scegli una città.'); } avvisa('Chiedo al browser dove sei. La posizione resta qui.');
    navigator.geolocation.getCurrentPosition((g) => { vai('dove sei tu', g.coords.latitude, g.coords.longitude, Intl.DateTimeFormat().resolvedOptions().timeZone || FUSO); }, () => { s.value = prima; avvisa('Posizione non disponibile. Scegli una città dall’elenco.'); }, { timeout: 9000 });
  });
  const cambia = () => { const d = $('#data').value, o = $('#ora').value; if (!d || !o || d < '1900-01-01' || d > '2049-12-31') return scriviQuando(); cielo.ms = A.istante(d, o, cielo.fuso); componi(); const anno = +d.slice(0, 4);
    if (A.altSole(cielo.ms, cielo.lat, cielo.lon) > -6) avvisa('A quest’ora fuori c’è luce. Sotto la cupola no.'); else if (anno < new Date().getFullYear() - 3) avvisa(`Il cielo del ${giornoLungo(d)}, alle ${o}, sopra ${cielo.luogo}.`, 8000); };
  $('#data').addEventListener('change', cambia); $('#ora').addEventListener('change', cambia);
  $('#nato').addEventListener('click', () => { const d = $('#data'); d.focus({ preventScroll: true }); try { d.showPicker(); } catch { /* resta il fuoco sul campo */ } });
}

/* ---------- girare la volta ---------- */
tela.tabIndex = 0;
trascina(tela, { passoTasti: 60,
  inizio: () => { girata.preso = true; girata.vel = mira.vel = 0; gsap.killTweensOf(mira); },
  muovi: (g) => { const f = fase(); if (f === 'luce') return; girata.riposo = 4; if (f === 'buio' || f === 'alza') { girata.az -= g.dx / volta.zero.foc * 1.25; if (!g.tasto) girata.provata = true; } else if (f === 'cielo') { mira.dAz -= g.dx / (mira.foc * Math.max(0.25, Math.cos(mira.alt))); if (g.e.pointerType === 'mouse') mira.dAlt = clamp(mira.dAlt + g.dy / mira.foc, 0.12 - mira.alt, 1.45 - mira.alt); } segna(); },
  fine: (g) => { girata.preso = false; const v = -g.vx * 1000; if (fase() === 'cielo') mira.vel = v / (mira.foc * Math.max(0.25, Math.cos(mira.alt))); else girata.vel = v / volta.zero.foc; } });

/* ---------- nomi in cielo ---------- */
const nomi = $('#nomi'), cartelli = new Map(); const cartello = (k, testo, cl) => { let e = cartelli.get(k); if (!e) { e = document.createElement('span'); e.textContent = testo; if (cl) e.className = cl; nomi.append(e); cartelli.set(k, e); } return e; };
const CARDINI = [['Nord', 0], ['Est', 90], ['Sud', 180], ['Ovest', 270]].map(([n, a]) => ({ n, a: a * RAD }));
const LUCENTI = []; for (const f of Object.values(FIGURE)) for (const s of f.s) if (s[3] && (s[2] < 1.4 || s[3] === 'Polare' || s[3] === 'Algol' || s[3] === 'Albireo') && !LUCENTI.some((x) => x.n === s[3])) LUCENTI.push({ n: s[3], m: s[2], v: vJ(s) });
ALTRE.forEach((s) => LUCENTI.push({ n: s[3], m: s[3] === 'Galassia di Andromeda' ? 1.3 : s[2], v: vJ(s) })); LUCENTI.sort((a, b) => a.m - b.m);
const largo = (e) => (e._w ||= e.offsetWidth); // la larghezza si misura una volta sola: rileggerla a ogni fotogramma costa
function metti(e, x, y, si) { if (si) e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; e.classList.toggle('si', si); }
function scriviNomi(giro, f, L, alza) {
  const W = volta.W, H = volta.H, V = verticale(), z = volta.zero, presi = [], libero = (x, y, w, h) => { if (x < 8 || x + w > W - 8 || y < 76 || y > H * (f === 'cielo' ? (V ? 0.58 : 0.86) : 0.93)) return false; if (presi.some((r) => x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1])) return false; presi.push([x - 6, y - 4, w + 12, h + 8]); return true; };
  const palla = [z.x + 0 * z.s, z.oy + (volta.f.w > 2000 ? 771 : 1664) * z.s, 104 * z.s], dietro = (x, y, w) => volta.cam.sala > 0.5 && alza < 0.4 && Math.abs(x + w / 2 - palla[0]) < palla[2] + w / 2 && y > palla[1] - palla[2]; const acceso = L < 0.25;
  if (f === 'buio' && girata.detto > 0.1) { const q = volta.suSchermo([0, Math.cos(V ? 0.33 : 0.3), Math.sin(V ? 0.33 : 0.3)]), w = z.foc * (V ? 0.62 : 0.46); presi.push([q[0] - w / 2, q[1] - 26, w, 44]); }
  // stelle da unire: hanno la precedenza sui nomi
  if (f === 'cielo' && !V && !basso()) presi.push([0, H * 0.48, W * 0.3, H * 0.52], [W * 0.86, H * 0.3, W * 0.14, H * 0.7]); // le due colonne di testo
  if (f === 'cielo') [...punti.children].forEach((b) => b._x !== undefined && presi.push([b._x - 11, b._y - 11, 22, 22]));
  CARDINI.forEach((c) => { const e = cartello(c.n, c.n, 'punto'), d = [Math.cos(0.036) * Math.sin(c.a - giro), Math.cos(0.036) * Math.cos(c.a - giro), -0.036], q = volta.suSchermo(d), w = largo(e), x = q[0] - w / 2, y = q[1]; metti(e, x, y, acceso && q[2] > 0.15 && x > 8 && x + w < W - 8 && y < H - (f === 'notte' ? (verticale() ? 215 : 20) : 60) && !dietro(x, y, w) && f !== 'cielo' && f !== 'alza'); });
  // il nome di una figura unita sta sotto la sua stella più bassa, e i nomi delle stelle gli girano intorno
  fig.fatte.forEach((k) => { const e = cartello('f-' + k, STORIE[k][0], 'fig'), Q = versi[k].map((v) => volta.suSchermo(volta.dir(v))), w = largo(e); let si = acceso && f === 'buio' && Q.every((q) => q[2] > 0.1), x = 0, y = 0; if (si) { const giu = Q.reduce((m, q) => (q[1] > m[1] ? q : m)); x = giu[0] - w / 2; y = giu[1] + 12; si = !dietro(x, y, w) && libero(x, y, w, 24); } metti(e, x, y, si); });
  const segnaNome = (k, testo, d, cl, scarto = 11) => { const e = cartello(k, testo, cl); let si = acceso && d[2] > 0.03, x = 0, y = 0; if (si) { const q = volta.suSchermo(d), w = largo(e), h = 18; x = q[0] + scarto; y = q[1] - 8; si = q[2] > 0.1 && !dietro(x, y, w) && (libero(x, y, w, h) || libero(x = q[0] - w - scarto, y, w, h)); } metti(e, x, y, si); };
  if (cielo.luna) segnaNome('Luna', 'Luna', volta.dir(cielo.luna, true), '', 24); corpi.forEach((c) => segnaNome(c.n, c.n, volta.dir(c.v, true)));
  LUCENTI.forEach((s) => segnaNome(s.n, s.n, volta.dir(s.v), '', f === 'cielo' ? 18 : 11)); if (f === 'notte') cartelli.forEach((e, k) => { if (!['Polare', 'Nord', 'Est', 'Ovest', 'Sud'].includes(k)) e.classList.remove('si'); });
}

/* ---------- la scritta proiettata ---------- */
function scriviCupola() {
  if (!volta.ok || !volta.W) return; const V = verticale(); SCRITTA.az = V ? 1.5 : 1.3; const k = 840, c = scriviCupola.c ??= document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(SCRITTA.az * 2 * k); c.height = Math.round((SCRITTA.a1 - SCRITTA.a0) * k); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const largo = V ? Math.min(1, volta.W / volta.zero.s / 1017) : Math.min(1.06, volta.W / volta.zero.s / 1976);
  const riga = (t, alt, em, peso, colore, stretta = 0) => { x.save(); x.translate(c.width / 2, (SCRITTA.a1 - alt) * k); x.scale(1 / Math.cos(alt), 1); x.font = `${peso} ${em * k * largo}px Jost`; if ('letterSpacing' in x) x.letterSpacing = `${stretta * em * k * largo}px`; x.fillStyle = colore; x.fillText(t, 0, 0); x.restore(); };
  if (V) { riga('Planetario', 0.925, 0.318, 500, '#f00', -0.035); riga('Spettacoli sotto la cupola,', 0.69, 0.096, 400, '#f00'); riga('scuole e serate', 0.575, 0.096, 400, '#f00'); riga('al telescopio', 0.46, 0.096, 400, '#f00'); riga('Gira la volta con la mano', 0.33, 0.078, 500, '#0f0'); }
  else { // più lo schermo è largo e basso, meno soffitto si vede: il titolo si abbassa e si stringe finché la P non esce da sotto il menu
    const z = volta.zero; volta.camera({ ...POSTO, foc: z.foc, x: z.x, y: z.y, sala: 1 }); let q = 1, alt; const sotto = () => 0.42 - (1 - q) * 0.13;
    for (; q > 0.5; q -= 0.02) { alt = sotto() + 0.28 * q; const A = alt + 0.125 * q, az = 0.8 * q * largo / Math.cos(alt); if (volta.suSchermo([Math.cos(A) * Math.sin(az), Math.cos(A) * Math.cos(az), Math.sin(A)])[1] > (volta.H < 520 ? 62 : 92)) break; }
    riga('Planetario', alt, 0.35 * q, 500, '#f00', -0.035); riga('Spettacoli sotto la cupola, scuole e serate al telescopio', sotto(), 0.073 * Math.max(0.86, q), 400, '#f00'); riga('Gira la volta con la mano', 0.3, 0.062, 500, '#0f0'); }
  volta.scrivi(c); segna();
}

/* ---------- regia ---------- */
const nLuce = () => Math.min(luce.k, 1 - dolce(tratto(p, ...FASI.luci)));
function fase() { return p > FASI.notte[0] ? 'notte' : p > FASI.alza[1] - 0.025 ? 'cielo' : p > FASI.alza[0] ? 'alza' : nLuce() < 0.35 ? 'buio' : 'luce'; }
let ultima = '', lenti = 0;
const ORE = 8;
function scenaVolta(dt) {
  if (!volta.pronta || !inVista) return; const f = fase(), L = nLuce(), W = volta.W, H = volta.H, z = volta.zero;
  if (f !== ultima) { scena.dataset.fase = f; punti.classList.toggle('vivo', f === 'cielo'); pannello.inert = f !== 'cielo'; if (f === 'cielo') fig.attesa = 1.6; ultima = f; tonoTesta(); segna(); }
  // la volta gira da sola, piano, finché nessuno la tocca
  girata.riposo -= dt; if (!girata.preso) { const base = f === 'buio' && !ridotto && girata.riposo < 0 ? 0.022 * (1 - L) : 0; girata.vel = segui(girata.vel, base, 2.4, dt); if (Math.abs(girata.vel) > 1e-4 && f !== 'cielo' && f !== 'notte') { girata.az += girata.vel * dt; segna(); } mira.vel = segui(mira.vel, 0, 3, dt); if (Math.abs(mira.vel) > 1e-3) { mira.dAz += mira.vel * dt; segna(); } }
  const d0 = girata.detto; girata.detto = segui(girata.detto, girata.provata ? 0 : 1, 4, dt); if (girata.provata && girata.detto < 0.02) girata.detto = 0; if (Math.abs(d0 - girata.detto) > 1e-3) segna();
  // tratti che crescono
  for (const k in fig.tratti) for (const t of fig.tratti[k]) if (t.meta && t.k < 1) { if (t.dopo > 0) { t.dopo -= dt; segna(); continue; } t.k = Math.min(1, t.k + dt / (ridotto ? 0.01 : 0.38)); segna(); }
  // finché nessuno prova, il primo tratto si mostra da solo (due volte)
  if (f === 'cielo' && !fig.provata && !ridotto && fig.giri < 2 && !fig.fatte.has(fig.nome)) { fig.attesa -= dt; if (fig.attesa < 0) { fig.demo += dt / 1.5; if (fig.demo > 1.35) { fig.demo = 0; fig.attesa = 2.6; fig.giri++; } segna(); } } else fig.demo = 0;
  if (!sporco) return; sporco = false; tacca();

  const a = tratto(p, ...FASI.alza), a1 = dolce(tratto(a, 0, 0.66)), a2 = dolce(tratto(a, 0.42, 1)), n = tratto(p, ...FASI.notte), n1 = dolce(tratto(n, 0, 0.26)), n2 = tratto(n, 0.24, 0.96), V = verticale();
  const altM = clamp(mira.alt + mira.dAlt, 0.1, 1.5), polo = cielo.latV * RAD, focN = H / (V ? 1.72 : 1.62);
  let pitch = lerp(POSTO.pitch + a1 * 0.78, altM, a2), foc = Math.exp(lerp(Math.log(z.foc), Math.log(mira.foc), a2)), B = basso(), y = lerp(z.y, H * (V ? 0.33 : 0.44), a2);
  pitch = lerp(pitch, polo, n1); foc = Math.exp(lerp(Math.log(foc), Math.log(focN), n1)); y = lerp(y, H * (V ? 0.46 : 0.44), n1);
  let giro = lerp(girata.az, giraVerso(girata.az, mira.az + mira.dAz), a2); giro = lerp(giro, giraVerso(giro, 0), n1);
  const ore = n2 * ORE, buio = 1 - L;
  volta.camera({ b: POSTO.b * (1 - a2), h: POSTO.h * (1 - a2), pitch, foc, x: lerp(lerp(z.x, B ? W * 0.27 : W / 2, a2), W / 2, n1), y, sala: 1 - tratto(a2, 0.02, 0.3) });
  volta.cielo({ d: cielo.d, lst: cielo.lst + ore * 15.041, lat: cielo.latV, giro });

  // linee: figure unite, figura in corso, filo sotto il dito
  const linee = [], tutte = f === 'notte' ? 1 - n1 : f === 'alza' ? 1 - a1 * (1 - a2) : 1;
  if (buio > 0.7 && tutte > 0.01) for (const k in fig.tratti) { const mia = k === fig.nome, D = versi[k].map((v) => volta.dir(v)), o = tutte * (mia ? 1 : 0.62); if (D.every((x) => x[2] < 0)) continue; fig.tratti[k].forEach((t, i) => { if (!t.k) return; const [m, q] = FIGURE[k].l[i], da = t.da === q ? q : m, al = da === m ? q : m; volta.arco(linee, D[da], D[al], 0, dolce(t.k), a2 > 0.5 ? 1.5 : 1.1, [0.85, 0.66, 0.36, o]); }); }
  if (f === 'cielo') {
    const S = versi[fig.nome].map((v) => volta.suSchermo(volta.dir(v))); [...punti.children].forEach((b, i) => { const q = S[i], si = q[2] > 0.1 && q[0] > 4 && q[0] < W - 4 && q[1] > 60 && q[1] < H * (V ? 0.6 : 0.86) && a2 > 0.96 && !fig.fatte.has(fig.nome); b._x = q[0]; b._y = q[1]; b.style.transform = `translate3d(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px,0)`; b.classList.toggle('si', si); });
    if (fig.scelta >= 0 && fig.punta) volta.segmento(linee, S[fig.scelta], fig.punta, 1.4, [0.96, 0.9, 0.78, 0.9]);
    if (fig.demo > 0) { const [m, q] = FIGURE[fig.nome].l[0], t = dolce(clamp(fig.demo)), o = 1 - tratto(fig.demo, 1.05, 1.35), B = [lerp(S[m][0], S[q][0], t), lerp(S[m][1], S[q][1], t)]; volta.segmento(linee, S[m], B, 1.4, [0.96, 0.9, 0.78, 0.8 * o]); for (let i = 0; i < 20; i++) { const g0 = i / 20 * 6.2832, g1 = (i + 1) / 20 * 6.2832; volta.segmento(linee, [B[0] + Math.cos(g0) * 9, B[1] + Math.sin(g0) * 9], [B[0] + Math.cos(g1) * 9, B[1] + Math.sin(g1) * 9], 1.6, [0.96, 0.9, 0.78, 0.9 * o]); } }
  }
  // la Luna con la sua fase, un po' più grande del vero
  let luna = null; if (cielo.luna) { const m = volta.dir(cielo.luna, true), s = volta.dir(cielo.sole, true), k = volta.cam, in3 = (q) => [q[0], q[2] * k.c - q[1] * k.s, q[1] * k.c + q[2] * k.s], mc = in3(m), sc = in3(s), e = mc[0] * sc[0] + mc[1] * sc[1] + mc[2] * sc[2], u = sc.map((q, i) => q - mc[i] * e), un = Math.hypot(u[0], u[1]) || 1, sen = Math.sqrt(Math.max(0, 1 - e * e)); luna = { d: m, px: clamp(foc * 0.036, 15, 46), sole: [u[0] / un * sen, u[1] / un * sen, -e], forza: tratto(buio, 0.35, 0.8) * tratto(m[2], -0.01, 0.05) * (1 - n1) }; }
  volta.disegna({ luce: L, lim: lerp(-2.4, lerp(7.9, 7.7, a2), Math.pow(buio, 1.25)), piu: lerp(clamp(H / 900, 0.72, 1.3) * 1.06, clamp(H / 600, 1.3, 1.9), a2) * lerp(1, 0.86, n1), via: lerp(1.35, 0.8, a2) * lerp(1, 0.55, n2 > 0 ? Math.min(1, n2 * 6) : 0), detto: girata.detto * tratto(buio, 0.72, 1) * (1 - tratto(a, 0, 0.14)), scia: ore * 15.041 * RAD, forzaScia: tratto(n2, 0.004, 0.06), linee, luna, notte: n1 });
  scriviNomi(giro, f, L, a); $('.orario').textContent = A.orologio(cielo.ms + ore * 36e5, cielo.fuso).ora;
}
function fluida(dt) { if (PIENO || !volta.pronta || !inVista) return; lenti = dt > 0.03 ? lenti + 1 : Math.max(0, lenti - 0.5); if (lenti > 50 && volta.tetto > 1) { volta.tetto = Math.max(1, volta.tetto - 0.35); lenti = 0; volta.misura(); segna(); } }

if (volta.ok) {
  new ResizeObserver(() => { if (volta.misura()) { cartelli.forEach((e) => { e._w = 0; }); scriviCupola(); if (fig.nome) punta(fig.nome, true); segna(); if (volta.pronta) { if (montata !== verticale()) montaSala(); else scenaVolta(0); } } }).observe(tela); volta.misura();
  volta.quandoTorna = () => { volta.pianeti(corpi, cielo.d); tela.classList.add('vivo'); segna(); };
  mentreVisibile(scena, { entra: () => { inVista = true; segna(); }, esce: () => { inVista = false; }, margine: '5% 0px' }); progresso(sala, (v) => { p = v; segna(); });
  ciclo((dt) => { scenaVolta(dt); fluida(dt); });
}
/** Senza WebGL, o se i dati del cielo non arrivano: la sala resta una foto e l'interruttore scambia luce e buio. */
function senzaCielo() { html.classList.add('no-webgl'); scena.dataset.fase = luce.meta ? 'luce' : 'buio'; interruttore.addEventListener('click', () => { scena.dataset.fase = luce.meta ? 'luce' : 'buio'; tonoTesta(); }); ScrollTrigger.refresh(); }
scena.dataset.fase = 'luce';
cielo.ms = cielo.predefinito = stasera(); componi(false); if (fig.nome) girata.az = mira.az;
const sfx = telefono && devicePixelRatio < 2 ? '-p' : ''; let montata = null;
/** Carica la sala giusta (larga o alta). Se il telefono si gira, si rimonta con l'altra foto. */
async function montaSala() {
  const V = montata = verticale(); volta.pronta = false; tela.classList.remove('vivo'); await volta.carica({ luci: `${M}${V ? 'kvp' : 'sala-luci'}${sfx}.webp`, buio: `${M}${V ? 'kvp-buio' : 'sala-buio'}${sfx}.webp`, maschera: `${M}maschera-${V ? 'kvp' : 'sala'}.webp`, via: `${M}vialattea.webp`, stelle: 'dati/stelle.bin' });
  await Promise.all([document.fonts.load('500 40px Jost'), document.fonts.load('400 40px Jost')]); if (V !== verticale()) return montaSala(); volta.misura(); scriviCupola(); volta.pianeti(corpi, cielo.d); if (fig.nome) punta(fig.nome, true); sporco = true; scenaVolta(0); tela.classList.add('vivo');
}
const prontaVolta = volta.ok ? montaSala().then(() => { girata.az = mira.az; sporco = true; }).catch(senzaCielo) : Promise.resolve().then(senzaCielo);

/* ================= testata ================= */
const testa = $('.testa'), sezioni = $$('main>section, footer');
function tonoTesta() {
  const s = sezioni.find((x) => { const r = x.getBoundingClientRect(); return r.top <= 42 && r.bottom > 42; }) || sezioni[0]; const tono = s.id === 'sala' ? (scena.dataset.fase === 'luce' && nLuce() > 0.5 ? 'scuro' : 'chiaro') : s.dataset.tono || 'chiaro';
  testa.dataset.tono = tono; testa.style.setProperty('--sotto', s.dataset.fondo || 'transparent'); const qui = s.id === 'sala' && p > 0.4 ? 'cielo' : s.id === 'anelli' ? 'spettacoli' : s.id; $$('.testa nav a').forEach((a) => { if (a.hash === '#' + qui) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}
{ let y0 = scrollY; addEventListener('scroll', () => { const y = scrollY, d = y - y0; if (Math.abs(d) > 6) { testa.classList.toggle('via', d > 0 && y > innerHeight * 0.3); y0 = y; } tonoTesta(); }, { passive: true }); testa.addEventListener('focusin', () => testa.classList.remove('via')); setTimeout(tonoTesta, 60); ciclo(() => { if (luce.k !== tonoTesta.k) { tonoTesta.k = luce.k; tonoTesta(); } }); }
{ const b = $('.apri'); const apri = (si) => { b.setAttribute('aria-expanded', si); b.textContent = si ? 'Chiudi' : 'Menu'; document.body.classList.toggle('aperto', si); document.documentElement.classList.toggle('fermo', si); }; b.addEventListener('click', () => apri(b.getAttribute('aria-expanded') !== 'true')); $$('.testa nav a').forEach((a) => a.addEventListener('click', () => apri(false))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && b.getAttribute('aria-expanded') === 'true') { apri(false); b.focus(); } }); }

/* ================= 5. Proiettore ================= */
if (!ridotto) progresso($('#proiettore'), (v) => $('.acceso').style.setProperty('--r', `${lerp(4, 150, dolce(tratto(v, 0.12, 0.86)))}%`), { inizio: 'top 85%', fine: 'top top' });

/* ================= 6. Luna e Giove nella stessa scala ================= */
{ const luna = $('#luna'), giove = $('#giove'), uno = $('.uno'), due = $('.due'), scala = $('.scala'), L0 = 971, G0 = 1164, RAPPORTO = 142984 / 3474.8; // diametri: pixel nella foto, chilometri dal vero
  const fai = (v) => {
    const W = innerWidth, H = innerHeight, V = W / H < 1.05, q = dolce(tratto(v, 0.2, 0.72)); const dG = V ? Math.min(W * 0.82, H * 0.5) : Math.min(H * 0.72, W * 0.44), k1 = dG / RAPPORTO, k0 = V ? Math.min(W * 1.08, H * 0.62) : H * 0.98, k = Math.exp(lerp(Math.log(k0 * lerp(1, 1.06, tratto(v, 0, 0.2))), Math.log(k1), q)); // pixel per un diametro di Luna
    const B = H < 520 && !V, lontano = RAPPORTO * (V ? 0.62 : 0.79); // distanza fra i due dischi, in diametri di Luna (non è quella vera)
    const xL = lerp(V ? W * 0.5 : W * 0.6, V ? W * 0.5 : W * 0.4 + lontano * k1, q), yL = lerp(V ? H * 0.34 : H * 0.5, V ? H * 0.32 + lontano * k1 : H * 0.5 - dG * (B ? 0.4 : 0.2), q); const xG = V ? W * 0.5 : xL - lontano * k, yG = V ? yL - lontano * k : yL + dG * (B ? 0.4 : 0.2) * (k / k1);
    luna.style.transform = `translate3d(${(xL - W / 2).toFixed(2)}px,${(yL - H / 2).toFixed(2)}px,0) scale(${(k / L0).toFixed(5)})`; const dg = k * RAPPORTO, vede = dg < H * 4.2 && q > 0.2; giove.style.visibility = vede ? 'visible' : 'hidden'; if (vede) giove.style.transform = `translate3d(${(xG - W / 2).toFixed(2)}px,${(yG - H / 2).toFixed(2)}px,0) scale(${(dg / G0).toFixed(5)})`;
    uno.classList.toggle('vivo', v < 0.24); due.classList.toggle('vivo', v > 0.7); scala.classList.toggle('vivo', v > 0.72); scala.style.transform = `translate(${xL.toFixed(1)}px,${(yL + k / 2 + (V ? 34 : Math.min(60, H * 0.06)) + 14).toFixed(1)}px)`;
  };
  let ora = 0; progresso($('#spettacoli'), (v) => fai(ora = v)); addEventListener('resize', () => fai(ora)); fai(0); }

/* ================= 7. Dentro gli anelli ================= */
{ const volo = new Sequenza(M + 'saturno', { canvas: $('#volo'), subito: false, inerzia: 0.1, fondo: '#000', fuoco: [verticale() ? 0.5 : 0.5, 0.5] }), art = $$('#anelli article'); quandoVicino($('#anelli'), () => volo.carica().catch(() => { $('#anelli .riserva').hidden = false; }), '200% 0px');
  const TEMPI = [[0, 0], [0.1, 5], [0.27, 17], [0.4, 19], [0.96, 143]]; // a 18 gli anelli sono di taglio: lì il volo rallenta e si legge quanto sono sottili
  progresso($('#anelli'), (v) => { let i = 0; while (i < TEMPI.length - 2 && v > TEMPI[i + 1][0]) i++; const [a, x] = TEMPI[i], [b, y] = TEMPI[i + 1]; volo.vai(lerp(x, y, tratto(v, a, b)) / 143); }); progresso($('#anelli'), (v) => { art.forEach((a) => a.classList.toggle('vivo', v >= +(a.dataset.da || -1) && v < +(a.dataset.a || 2))); $('#anelli .scena').classList.toggle('ombra', v > 0.74); }); art[0].classList.add('vivo'); }

/* ================= 8. Scuole ================= */
{ const g = $('.grado'), pr = $('#programma'); const mostraScuola = (i) => { const [, arg, ore] = SCUOLE[i]; pr.innerHTML = `<p>${arg}</p><ol>${ore.map(([o, t]) => `<li><time>${o}</time><span>${t}</span></li>`).join('')}</ol>`; [...g.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); pr.setAttribute('aria-label', SCUOLE[i][0]); if (!ridotto && mostraScuola.via) gsap.fromTo($$('p,li', pr), { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out' }); mostraScuola.via = true; };
  SCUOLE.forEach(([n], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'programma'); b.textContent = n; b.addEventListener('click', () => mostraScuola(i)); b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + SCUOLE.length) % SCUOLE.length; mostraScuola(k); g.children[k].focus(); } }); g.append(b); }); mostraScuola(0); }

/* ================= 9-10. Telescopio e oculare ================= */
{ const sez = $('#telescopio'), foto = $('.terrazza img'), oc = $('.oculare'), testo = $('#telescopio .testo'), ghiera = $('#ghiera'), GIUSTO = 0.66; let q = null, f = 0.06, vista = false, toccata = false, aperto = false, attesa = 1.4, t0 = 0, dentro = 0;
  const OCCHIO = [0.2915, 0.711]; // l'oculare nella foto
  progresso(sez, (v) => { const W = innerWidth, H = innerHeight, s = Math.max(W / 2200, H / 1235), [ox, oy] = getComputedStyle(foto).objectPosition.split(' ').map((x) => parseFloat(x) / 100), x = (W - 2200 * s) * ox + OCCHIO[0] * 2200 * s, y = (H - 1235 * s) * oy + OCCHIO[1] * 1235 * s, k = tratto(v, 0.26, 0.56), z = 1 + dolce(k) * 1.4;
    foto.style.transformOrigin = `${x}px ${y}px`; foto.style.transform = `scale(${z})`; oc.style.clipPath = `circle(${(Math.pow(k, 2.2) * Math.hypot(W, H) * 1.02).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; testo.style.opacity = 1 - tratto(v, 0.24, 0.36); aperto = v > 0.52; oc.inert = !aperto; });
  quandoVicino(sez, () => { q = new Quadro($('#vetro'), { texture: { O: `${M}oculare.webp` }, valori: { sfoca: 1, r: 200, cy: 0.47, vivo: ridotto ? 0 : 1 }, continuo: !ridotto,
    frag: `void main(){ vec2 px=(v-vec2(.5,cy))*ris; float d=length(px)/r; if(d>1.06){ o=vec4(0.,0.,0.,1.); return; } vec2 k=px/r*vec2(Od.y/Od.x,1.)*.2;
      vec2 aria=(vec2(nuvola(px/r*2.6+vec2(t*.9,3.)),nuvola(px/r*2.6+vec2(7.,t*.8)))-.5)*.0085*vivo+(vec2(rumore(vec2(t*2.3,1.)),rumore(vec2(4.,t*2.1)))-.5)*.004*vivo;
      vec2 u=vec2(.4985,.4995)+k+aria*vec2(Od.y/Od.x,1.); float R=.0009+abs(sfoca)*.062; vec3 c=vec3(0.); float w=0.; float g=caso(gl_FragCoord.xy)*6.283*min(abs(sfoca)*6.,1.);
      for(int i=0;i<44;i++){ float a=float(i)*2.39996+g, s=sqrt((float(i)+.5)/44.); vec3 x=lin(textureLod(O,u+vec2(cos(a)*Od.y/Od.x,sin(a))*R*s, 0.).rgb); float e=mix(1.,.55+.75*s,min(abs(sfoca)*5.,1.)); c+=x*e; w+=e; }
      c/=w; c=c*1.5; vec3 h=srgb(c); float bordo=smoothstep(1.0,.955,d); h*=bordo*mix(1.,.8,smoothstep(.5,1.,d)); h+=(caso(gl_FragCoord.xy+t)-.5)*.012*bordo; o=vec4(h,1.); }` });
    const misura = () => { const g = ghiera.getBoundingClientRect(), c = $('#vetro').getBoundingClientRect(); if (!g.width || !c.width) return; q.set('r', (g.width / 2 - 21) * ($('#vetro').width / c.width)); q.set('cy', (g.top + g.height / 2 - c.top) / c.height); }; new ResizeObserver(() => requestAnimationFrame(misura)).observe(ghiera); q.pronta.then(() => { misura(); setTimeout(misura, 200); }); }, '150% 0px');
  mentreVisibile(oc, { entra: () => { vista = true; }, esce: () => { vista = false; } });
  const dice = () => { const e = Math.abs(f - GIUSTO), a = e < 0.028; ghiera.setAttribute('aria-valuenow', Math.round(f * 100)); ghiera.setAttribute('aria-valuetext', a ? 'A fuoco: si vede Saturno con gli anelli' : e < 0.15 ? 'Quasi a fuoco' : 'Sfocato'); oc.classList.toggle('a-fuoco', a); };
  const gira = (d) => { f = clamp(f + d); toccata = true; dice(); };
  trascina(ghiera, { passoTasti: 0, inizio: ({ y }) => { const r = ghiera.getBoundingClientRect(); dentro = y > r.top + r.height / 2 ? -1 : 1; }, muovi: (g) => { if (g.tasto) return; gira(g.dx * dentro / (ghiera.offsetWidth * 1.5)); }, fine: () => { if (Math.abs(f - GIUSTO) < 0.045) gsap.to({ v: f }, { v: GIUSTO, duration: 0.5, onUpdate() { f = this.targets()[0].v; dice(); } }); } });
  ghiera.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.03, ArrowDown: -0.03, ArrowRight: 0.03, ArrowUp: 0.03, PageUp: 0.1, PageDown: -0.1 }[e.key]; if (d) { e.preventDefault(); gira(Math.abs(f + d - GIUSTO) < 0.016 ? GIUSTO - f : d); } });
  let fv = f; ciclo((dt) => { if (!vista || !q?.ok) return; if (aperto && !toccata && !ridotto) { attesa -= dt; if (attesa < 0) { t0 += dt; f = 0.06 + 0.2 * (0.5 - 0.5 * Math.cos(t0 * 1.3)); } } fv = segui(fv, f, 9, dt); q.set('sfoca', fv - GIUSTO); ghiera.style.setProperty('--gira', `${(fv * 250).toFixed(2)}deg`); }); dice(); }

/* ================= 11. Prima di venire: parola e frase arrivano dai due lati e si fermano sull'asse ================= */
if (!ridotto) $$('#visita dl div').forEach((d) => { const [a, b] = d.children; progresso(d, (v) => { const x = verticale() ? 0 : Math.pow(1 - v, 3) * innerWidth * 0.2; a.style.transform = x ? `translate3d(${-x}px,0,0)` : ''; b.style.transform = x ? `translate3d(${x}px,0,0)` : ''; }, { inizio: 'top 104%', fine: 'top 62%' }); });

/* ================= 12. Prenota ================= */
{ const m = $('#modulo'), esito = $('#esito'); m.addEventListener('submit', (e) => { e.preventDefault(); const mail = $('#mail'), ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim()); mail.setAttribute('aria-invalid', !ok); if (!ok) { esito.textContent = 'Controlla l’indirizzo, manca qualcosa.'; return mail.focus(); } esito.textContent = `Fatto. Ti scriviamo le date per ${new FormData(m).get('cosa')}. È una prova: non è partito nulla.`; }); }

avvia([prontaVolta], { avanza: (k) => $('#attesa').style.setProperty('--k', k), tetto: 4000 }); // con la rete lenta si entra comunque: foto della sala e titolo ci sono già, il cielo arriva quando è pronto
