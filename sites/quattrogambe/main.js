// Quattrogambe. La sedia sta ferma: un solo canvas, un programma per ogni passaggio, e il mondo che cambia dietro di lei.
import { gsap, ScrollTrigger, ridotto, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, progresso, quandoVicino, Sequenza, Quadro, trascina, avvia, foto } from './_shared/engine/film/index.js';
import { FRAMMENTI, GIRO, COLORI, PILA } from './passaggi.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, palco = $('.palco'), unica = $('#unica'), presa = $('#presa');
const lenis = scorri({ lerp: 0.1 });
const zone = $$('main > section'), testataEl = $('.testa');
const verticale = matchMedia('(max-aspect-ratio:21/20)'); // la stessa soglia del CSS

/* ---------- stanze, tinte, colori ---------- */
const P = 'var(--panna)', N = 'var(--nero)';
// su: colore della testata a sinistra, al centro, a destra · giu: colore dei testi sul pavimento · fondo: segnaposto finché la foto non arriva
const STANZE = [
  { foto: 'kv', parola: 'Sedia', su: [P, P, P], giu: P, fondo: '#c2200f' },
  { foto: 'terrazza', parola: 'Pranzo', su: [N, N, N], giu: P, fondo: '#b98a68' },
  { foto: 'scuola', parola: 'Lezione', su: [N, P, P], giu: P, fondo: '#5a4a33' },
  { foto: 'cucina', parola: 'Fame', su: [P, P, P], giu: P, fondo: '#0b0c10' },
  { foto: 'teatro', parola: 'Prova', su: [P, P, P], giu: P, fondo: '#120b08' },
  { foto: 'lavanderia', parola: 'Attesa', su: [N, N, N], giu: N, fondo: '#93a398' },
  { foto: 'museo', parola: 'Pausa', su: [P, N, N], giu: N, fondo: '#d9c9b6' },
  { foto: 'neve', parola: 'Freddo', su: [N, N, N], giu: N, fondo: '#b9cde4' },
  { foto: 'spiaggia', parola: 'Alba', su: [N, N, N], giu: N, fondo: '#d8a9a0' },
];
const TINTE = [
  { nome: 'Pomodoro', id: 'rosso', foto: 'kv', nota: 'Si vede anche in una stanza piena.', fondo: '#cf2917', tono: 'chiaro' },
  { nome: 'Zafferano', id: 'giallo', foto: 'kv-giallo', nota: 'Per la cucina dove il sole arriva tardi.', fondo: '#f3ae01', tono: 'scuro' },
  { nome: 'Basilico', id: 'verde', foto: 'kv-verde', nota: 'Fra le piante del balcone quasi sparisce.', fondo: '#165338', tono: 'chiaro' },
  { nome: 'Mirtillo', id: 'blu', foto: 'kv-blu', nota: 'Lo sceglie chi voleva il nero.', fondo: '#0042a2', tono: 'chiaro' },
  { nome: 'Panna', id: 'panna', foto: 'kv-panna', nota: 'Sta bene con tutto. E sì, si lava.', fondo: '#d8c5a8', tono: 'scuro' },
];
const stato = { quante: 4, colore: -1 }; // colore -1 = mischiate

/* ---------- la scaletta: quote in centesimi di schermo ---------- */
const scaletta = []; let fineScaletta = 0;
const metti = (tipo, dura, i = 0) => { scaletta.push({ tipo, i, da: fineScaletta, a: (fineScaletta += dura), dura }); };
metti('sosta', 26, 0); metti('cambio', 74, 0);
for (let i = 1; i < 9; i++) { metti('sosta', 40, i); metti('cambio', i === 2 || i === 3 ? 78 : 64, i); }
metti('giro', 210); metti('colori', 210); metti('pila', 320);
const pezzo = (tipo, i = 0) => scaletta.find((x) => x.tipo === tipo && x.i === i);
const centro = (x) => (x.da + x.a) / 2, SOSTE = STANZE.map((_, i) => (i ? centro(pezzo('sosta', i)) : 0));
unica.style.height = `calc(${fineScaletta + 100} * 1svh)`;
for (const [id, su, giu] of [['cima', 0, 100], ['stanze', SOSTE[1], pezzo('giro').da], ['giro', pezzo('giro').da + 24, pezzo('giro').a], ['colori', pezzo('colori').da + 84, pezzo('colori').a], ['pila', pezzo('pila').da + 70, pezzo('pila').a]]) Object.assign($('#' + id).style, { top: su + 'svh', height: giu - su + 100 + 'svh' });

/* ---------- inquadratura: gli stessi conti del CSS ---------- */
const V = {};
function misura() {
  const W = palco.clientWidth, H = palco.clientHeight; if (!W || !H) return; const v = verticale.matches; let fw, fh, fy, q;
  if (!v) { fw = Math.min(Math.max(1.056 * innerWidth, 1.7814 * H), 1.949 * H); fh = fw / 1.7814; fy = clamp(H / 2 - 0.5316 * fh, H - fh, 0); }
  else { const ph = Math.max(H, 1.955 * innerWidth), py = clamp(0.87 * H - 0.864 * ph, H - ph, 0), pw = ph * 0.5614; q = [0.5 - (0.4555 * pw) / W, py / H, pw / W, ph / H]; fh = 0.6443 * ph; fw = fh * 1.7814; fy = py + 0.3577 * ph - 0.1385 * fh; V.base = (py + 0.41 * ph) / H; }
  const l = [0.5 - (0.4741 * fw) / W, fy / H, fw / W, fh / H]; if (!v) V.base = 0.665;
  Object.assign(V, { W, H, v, q: q || l, l, R: W / H });
  const alto = v ? (V.base * H - 62) / 0.76 : 1e9; // sul telefono la scritta non sale sulla testata
  V.capo = Math.min(v ? W * 0.496 : Math.min(0.8 * H, 0.52 * W), alto); V.corpo = Math.min(v ? W * 0.64 : 0.8 * H, v ? alto : 0.62 * W);
}
misura();

/* ---------- le scritte: ognuna su una tela sua, poi le muove lo shader ---------- */
function scritta(testo, corpo) {
  const k = Math.min(devicePixelRatio || 1, V.v ? 1.5 : 1.25), g = corpo * k, c = document.createElement('canvas'), x = c.getContext('2d'); x.font = `800 ${g}px "Bricolage stretto"`;
  const w = x.measureText(testo).width, pad = g * 0.03; c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(g * 1.14); x.font = `800 ${g}px "Bricolage stretto"`; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.fillText(testo, pad, g * 0.87);
  return { tela: c, w: c.width / k / V.W, h: c.height / k / V.H, su: (corpo * 0.87) / V.H };
}
const SCRITTE = {}; const CONTA = ['Una', 'Due', 'Tre', 'Quattro', 'Cinque'];
function scrivi() {
  STANZE.forEach((s, i) => { SCRITTE['W' + i] = scritta(s.parola, i ? V.corpo : V.capo); }); SCRITTE.D0 = scritta('Davanti', V.corpo); SCRITTE.D1 = scritta('Dietro', V.corpo); CONTA.forEach((t, i) => { SCRITTE['N' + i] = scritta(t, V.corpo); });
  if (mondo.ok) for (const n in SCRITTE) texture(n, SCRITTE[n].tela); fatto = -1;
}
/** Rettangolo della scritta sullo schermo, con il bordo sinistro in x (0..1). */
const riga = (n, x) => { const s = SCRITTE[n]; return s ? [x, V.base - s.su, s.w, s.h] : [2, 0, 1, 1]; };
/** La parola attraversa lo schermo da destra a sinistra; f = 0..1 lungo il suo passaggio. */
const passa = (n, f) => { const s = SCRITTE[n]; if (!s) return riga(n, 0); const agio = 0.045, a = s.w > 1 - agio * 2 ? agio : 1 - agio - s.w, b = s.w > 1 - agio * 2 ? 1 - agio - s.w : agio; return riga(n, lerp(a + 0.05, b - 0.05, f)); };

/* ---------- il quadro ---------- */
const vuota = (c) => { const t = document.createElement('canvas'); t.width = t.height = 2; const x = t.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 2, 2); return t; };
const fonti = { K: vuota('#000'), KL: vuota('#cf2917'), G: vuota('#cf2917'), P: vuota('#cf2917') };
STANZE.forEach((s, i) => { fonti['R' + i] = vuota(s.fondo); fonti['W' + i] = vuota('rgba(0,0,0,0)'); }); TINTE.forEach((t, i) => { if (i) fonti['C' + i] = vuota(t.fondo); });
['D0', 'D1', 'N0', 'N1', 'N2', 'N3', 'N4'].forEach((n) => { fonti[n] = vuota('rgba(0,0,0,0)'); });
const FUORI = [2, 0, 1, 1];
const mondo = new Quadro($('#mondo'), { texture: fonti, frag: FRAMMENTI[0], dpr: 1.5, valori: { k: 0, largo: 1, q: V.q, l: V.l, wa: FUORI, wb: FUORI, wn: Array(20).fill(0), fasce: [1, 1, 1, 1], mx: 0, pl: [0, 0, 1, 1], cg: [0, 1], cp: [0, 1] } });
const programmi = {};
if (mondo.ok) { programmi.c0 = mondo.main; $('#mondo').addEventListener('webglcontextrestored', () => { for (const k in programmi) delete programmi[k]; adesso = null; fatto = -1; }); }
const sorgente = (n) => ({ giro: GIRO, colori: COLORI, pila: PILA })[n] || FRAMMENTI[+n.slice(1)];
let adesso = 'c0', fatto = -1;
function programma(n) { if (!mondo.ok || adesso === n) return; programmi[n] ??= mondo._prog(sorgente(n)); mondo.main = programmi[n]; adesso = n; mondo.sporco = true; }
function texture(n, f) { mondo.fonti[n] = f; return mondo.texture(n, f); }

/* I media arrivano in ordine: prima la sedia, poi le stanze una dopo l'altra, poi colori, giro e pila. */
const nomeStanza = (i) => (V.v ? (i ? STANZE[i].foto + '-v' : 'kvp') : STANZE[i].foto);
const giro = new Sequenza(M + 'giro-m', { ciclica: true, subito: false }), pila = new Sequenza(M + 'pila-m', { subito: false });
const chieste = new Set();
/** Carica una texture una volta sola. La chiama la coda qui sotto, e la scena stessa quando ci si arriva saltando dal menu. */
function chiedi(n) {
  if (!mondo.ok || chieste.has(n)) return null; chieste.add(n); const i = +n.slice(1);
  if (n === 'G' || n === 'P') { const f = n === 'G' ? giro : pila; f.carica(); return texture(n, f); }
  return texture(n, foto(M + (n === 'K' ? (V.v ? 'kvp-m' : 'kv-m') : n === 'KL' ? 'kv' : n[0] === 'R' ? nomeStanza(i) : TINTE[i].foto)));
}
const prime = () => Promise.all(['R0', 'K', 'KL'].map(chiedi));
async function altre() { await chiedi('R1'); for (let i = 2; i < 9; i++) await chiedi('R' + i); chiedi('G'); chiedi('P'); for (let i = 1; i < 5; i++) await chiedi('C' + i); }
for (const [s, n] of [[giro, 'cg'], [pila, 'cp']]) s.pronta.then(() => fetch(`${s.base}/dati.json`)).then((r) => r.json()).then((d) => { mondo.set(n, d.ritaglio[s.w === d.g[0] ? 'g' : 'p']); });

/* ---------- i colori: cinque fasce ---------- */
const fasce = $('.fasce'); let scelta = -1, sopra = -1; const bordi = [1, 1, 1, 1];
const tasti = TINTE.map((t, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.tabIndex = i ? -1 : 0; b.className = t.tono; b.innerHTML = `<b>${t.nome}</b><span>${t.nota}</span>`; if (!mondo.ok) b.style.background = `${t.fondo} url(${M}${t.foto}.webp) no-repeat`; fasce.append(b);
  b.addEventListener('click', () => { scelta = scelta === i && !matchMedia('(hover:hover)').matches ? -1 : i; stato.colore = i; aggiorna(); });
  b.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) sopra = i; }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) sopra = i; }); b.addEventListener('blur', () => { sopra = -1; });
  b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + 5) % 5; tasti[k].focus({ preventScroll: true }); tasti[k].click(); } });
  return b;
});
fasce.addEventListener('pointerleave', () => { sopra = -1; });
function muoviFasce(p, dt) {
  const s = sopra >= 0 ? sopra : scelta, testaAlta = V.H < 560 ? 0.21 : 0.155, larga = V.v ? 0.52 : 0.56, alte = TINTE.map((_, i) => (s < 0 ? 0.2 : i === s ? larga : !i ? testaAlta : (1 - larga - (s ? testaAlta : 0)) / (s ? 3 : 4))); // la prima fascia lascia posto alla testata
  let y = 0; const e = tratto(p, 0, 0.36), u = tratto(p, 0.86, 1);
  const limiti = [0, 0, 0, 0, 0, 1];
  for (let i = 0; i < 4; i++) { y += alte[i]; const sale = 1 - (1 - tratto(e, i * 0.17, 0.49 + i * 0.17)) ** 3; const meta = lerp(lerp(1, y, sale), 1, dolce(tratto(u, (3 - i) * 0.12, 0.62 + (3 - i) * 0.12))); bordi[i] = ridotto ? meta : segui(bordi[i], meta, 13, dt); limiti[i + 1] = bordi[i]; }
  mondo.set('fasce', bordi); fasce.classList.toggle('scelta', s >= 0);
  tasti.forEach((b, i) => { const da = limiti[i] * V.H, a = limiti[i + 1] * V.H; b.style.top = da + 'px'; if (!mondo.ok) b.style.backgroundPosition = `${V.l[0] * V.W}px ${V.l[1] * V.H - da}px`; b.style.height = Math.max(0, a - da) + 'px'; b.style.visibility = a - da < 2 ? 'hidden' : ''; b.setAttribute('aria-checked', i === s); });
}

/* ---------- regia ---------- */
const note = $$('[data-nota]'), lati = $$('[data-lato]'), notaPila = $('[data-pila]'), elenco = $('.elenco'), voci = $$('.elenco button'), fai = $('.fai');
const mostra = (chi) => { [...note, ...lati, notaPila].forEach((x) => x.classList.toggle('vivo', x === chi)); };
let s = 0, spinta = 0, velocita = 0, presoGiro = false, angolo = 0, entrata = ridotto ? 1 : 0, mossa = false, cenno = 0, attesaCenno = 2.6, ink = '';
const quota = () => clamp((scrollY / V.H) * 100, 0, fineScaletta);
function tinge(su, giu) { const k = su.join() + giu; if (k === ink) return; ink = k; const st = html.style; st.setProperty('--su-sx', su[0]); st.setProperty('--su-ce', su[1]); st.setProperty('--su-dx', su[2]); if (giu) st.setProperty('--giu', giu); }
/** Quanto manca alla fine del passaggio della parola i: dall'inizio del cambio che la porta alla fine di quello che la toglie. */
const lungo = (i) => { const f = pezzo('sosta', i), da = i ? pezzo('cambio', i - 1).da + 20 : -60, a = pezzo('cambio', i).a - 14; return i ? clamp(tratto(s, lerp(da, f.da, 0.5), lerp(a, f.a, 0.5))) : 0; };

/** Di che colore va la testata durante il passaggio i: cambia quando la cosa che passa arriva fin lassù. */
const X3 = [0.09, 0.5, 0.91], SOGLIA = [0.93, 0, 0.6, 0.5, 0.63, 0.78, 0.3, 0.5, 0.25];
function testa(i, k) { const a = STANZE[i].su, b = STANZE[(i + 1) % 9].su; if (i === 1) { const E = lerp(1.14, -0.14, ((x) => x * x * (3 - 2 * x))(tratto(k, 0.46, 1))); return X3.map((x, j) => (E < x ? b[j] : N)); } if (i === 2 && k > 0.03) return b; return k > SOGLIA[i] ? b : a; }

function regia(dt) {
  const x = scaletta.find((z) => s < z.a) || scaletta.at(-1), p = tratto(s, x.da, x.a), H = V.H; let muove = false, viva = null, sup = STANZE[0].su, inf = P, stanza = 0;
  mondo.set('largo', V.v ? 0 : 1); mondo.set('q', V.q); mondo.set('l', V.l);
  if (x.tipo === 'sosta' || x.tipo === 'cambio') {
    const i = x.i; chiedi('R' + i); if (x.tipo === 'cambio' && i < 8) chiedi('R' + (i + 1)); let k = x.tipo === 'cambio' ? p : 0; if (ridotto) k = Math.round(k);
    if (i === 0 && x.tipo === 'sosta' && !mossa) k = cenno;
    programma('c' + i); mondo.set('k', k); muove = k > 0 && k < 1;
    const capo = SCRITTE.W0; const wa = i ? passa('W' + i, lungo(i)) : riga('W0', capo ? lerp(1.04, (1 - capo.w) / 2 - tratto(s, 0, 100) * 0.09, 1 - (1 - entrata) ** 4) : 2);
    mondo.set('wa', wa); mondo.set('wb', i < 8 ? passa('W' + (i + 1), lungo(i + 1)) : FUORI);
    const qui = k < 0.5 ? i : (i + 1) % 9; stanza = k < 0.5 ? i : i + 1; sup = testa(i, k); inf = STANZE[qui].giu; if (k < 0.07 || x.tipo === 'sosta') viva = note[i]; else if (k > 0.93 && i < 8) viva = note[i + 1];
    if (i === 8 && k > 0.5) stanza = 9;
  } else if (x.tipo === 'giro') {
    programma('giro'); chiedi('G'); if (!presoGiro) { velocita = segui(velocita, 0, 2.4, dt); spinta += velocita * dt; }
    const torna = dolce(tratto(p, 0.84, 0.97)), intero = Math.round(spinta); if (torna > 0 && !presoGiro) { velocita = 0; } const extra = lerp(spinta, intero, torna);
    const arrivato = !mondo.ok || mondo.tex.G?.w > 8, meta = arrivato ? dolce(tratto(p, 0.14, 0.9)) + extra : 0; angolo = ridotto ? meta : segui(angolo, meta, 16, dt); if (Math.abs(meta - angolo) > 0.0004) muove = true; if (torna === 1 && !presoGiro) spinta = angolo - 1 > -1 ? intero : intero;
    giro.vai(angolo); mondo.set('mx', tratto(p, 0, 0.05));
    const a = SCRITTE.D0, b = SCRITTE.D1; if (a) { const gap = 0.42, L = a.w + b.w + gap * 2, dentro = 1 - (1 - tratto(p, 0.03, 0.15)) ** 3, via = tratto(p, 0.9, 1) ** 2; const giri = (n) => ((n % L) + L) % L, o = angolo * L + (1 - dentro) * 1.5 + via * 1.6 ;
      const x0 = giri(0.5 - a.w / 2 + 0.16 + o + a.w) - a.w, x1 = giri(0.5 - a.w / 2 + 0.16 + a.w + gap + o + b.w) - b.w; mondo.set('wa', riga('D0', x0)); mondo.set('wb', riga('D1', x1)); if (dentro <= 0 || via >= 1) { mondo.set('wa', FUORI); mondo.set('wb', FUORI); } }
    const g = ((angolo % 1) + 1) % 1, l = g < 0.13 || g > 0.87 ? 0 : g > 0.35 && g < 0.65 ? 2 : 1; if (p > 0.08 && p < 0.95) viva = lati[l]; stanza = 9;
  } else if (x.tipo === 'colori') { programma('colori'); for (let i = 1; i < 5; i++) chiedi('C' + i); muoviFasce(p, dt); mondo.set('mx', 1 - tratto(p, 0, 0.03)); muove = true; }
  else {
    programma('pila'); chiedi('P'); const f = tratto(p, 0.1, 0.9) * 104; pila.vai(f / 119); mondo.set('mx', tratto(p, 0, 0.05)); const l = V.l, fondo = V.v ? Math.min(1.346, (l[1] + 0.9235 * l[3] - 84 / H) / (0.812 * l[3])) : 1.02, z = lerp(1.346, fondo, dolce(tratto(p, 0.02, 0.24))); // la pila intera deve stare sotto la testata
   
    mondo.set('pl', [l[0] + 0.46875 * l[2] - 0.4921 * z * l[2], l[1] + 0.9235 * l[3] - 0.9316 * z * l[3], z * l[2], z * l[3]]);
    // le parole contano: ognuna passa mentre la sua sedia scende
    const POSATE = [30, 56, 80, 100]; let v = 0; POSATE.forEach((c) => { v += dolce(tratto(f, c - 17, c + 3)); }); v += -1 + tratto(p, 0.02, 0.12) + 0; const wn = []; let xx = 0; const pos = CONTA.map((_, j) => { const w = SCRITTE['N' + j]?.w || 1; const c = xx + w / 2; xx += w + 0.5; return c; }); const vi = clamp(v, 0, 3.999), at = lerp(pos[Math.floor(vi)], pos[Math.floor(vi) + 1], vi % 1) + (v < 0 ? v * 1.6 : 0);
    CONTA.forEach((_, j) => { wn.push(...riga('N' + j, 0.5 + pos[j] - at - (SCRITTE['N' + j]?.w || 1) / 2 + (V.v ? 0 : 0.05))); }); mondo.set('wn', wn); if (p > 0.08) viva = notaPila;
  }
  mondo.continuo = muove && !ridotto; mostra(html.classList.contains('attesa') ? null : viva);
  const inStanze = stanza > 0 && stanza < 9 && !!viva; elenco.classList.toggle('vivo', inStanze); voci.forEach((b, i) => { if (i + 1 === stanza) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  fai.classList.toggle('vivo', x.tipo === 'giro' && p > 0.1 && p < 0.8); fasce.classList.toggle('vivo', x.tipo === 'colori'); presa.style.cursor = x.tipo === 'colori' || x.tipo === 'pila' ? 'default' : '';
  if (!oltre) tinge(sup, inf); if (!mondo.ok) riserva(x, p);
}
/** Senza WebGL: la foto, la parola e la sedia ritagliata a strati, cambiate di netto; il giro e la pila mostrano un fotogramma alla volta. */
const VERNICE = [P, '#ffd63c', '#faf4e2', '#d6ecff', '#ffe2be', '#fff', '#262cd4', '#0e3c8c', '#461a3c'];
let ultima = '';
function riserva(x, p) {
  const r = $('.riserva'), b = $('b', r), f = $('.foto', r), film = x.tipo === 'giro' || x.tipo === 'pila'; let src, posto = V.q, i = 0;
  if (film) { const n = x.tipo === 'giro' ? Math.round(((angolo % 1) + 1) % 1 * 8) * 20 % 160 : [0, 30, 56, 80, 104][Math.round(tratto(p, 0.1, 0.9) * 4)]; src = `${M}${x.tipo}/g/${String(n).padStart(3, '0')}.webp`; posto = x.tipo === 'giro' ? V.l : mondo.valori.pl; }
  else { i = x.tipo === 'sosta' ? x.i : x.tipo === 'cambio' ? (p < 0.5 ? x.i : (x.i + 1) % 9) : 0; src = foto(M + nomeStanza(i)); }
  if (x.tipo === 'colori') muoviFasce(p, 1);
  const chiave = src + posto; if (ultima === chiave) return; ultima = chiave;
  f.src = src; f.style.cssText = `left:${posto[0] * 100}%;top:${posto[1] * 100}%;width:${posto[2] * 100}%;height:${posto[3] * 100}%`; r.classList.toggle('film', film || x.tipo === 'colori'); r.classList.toggle('chiara', STANZE[i].giu === N); b.textContent = STANZE[i].parola; b.style.color = VERNICE[i];
}

let oltre = false;
ciclo((dt) => {
  if (!V.H) return; const vera = quota(); if (vera > 3) mossa = true;
  if (html.classList.contains('pronta')) { if (entrata < 1) { entrata = Math.min(1, entrata + dt / 1.5); fatto = -1; }
    else if (!mossa && !ridotto) { attesaCenno -= dt; if (attesaCenno < 0) { const t = -attesaCenno / 1.9; cenno = t < 1 ? Math.sin(t * Math.PI) ** 2 * 0.13 : 0; if (t >= 1) attesaCenno = 4.5; fatto = -1; } } }
  if (scrollY > (fineScaletta / 100) * V.H + V.H + 40) { if (!oltre) { oltre = true; mondo.continuo = false; } return; }
  s = ridotto || Math.abs(vera - s) > 400 ? vera : segui(s, vera, lenis ? 30 : 16, dt); if (Math.abs(vera - s) < 0.02) s = vera;
  const caldo = s >= pezzo('giro').da; if (s === fatto && !caldo && !mondo.continuo) return; fatto = s; regia(dt);
});

/* trascinare di lato: nelle stanze cambia il mondo, nel giro gira la sedia */
const vaiQuota = (c, durata) => vaiA((c / 100) * V.H, { durata: durata ?? clamp(0.6 + Math.abs(c - s) / 260, 0.8, 3.2) });
const salta = (y) => (lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo({ top: y, behavior: 'instant' }));
const nelGiro = () => s >= pezzo('giro').da && s < pezzo('giro').a; let da0 = 0, y0 = 0;
trascina(presa, {
  inizio: () => { da0 = s; y0 = scrollY; presoGiro = nelGiro(); velocita = 0; },
  muovi: (g) => {
    if (nelGiro()) { spinta -= g.dx / (g.tasto ? 640 : Math.min(1000, V.W * 1.6)); if (g.tasto) velocita = 0; return; }
    if (s > pezzo('giro').da) return;
    if (g.tasto) { const i = SOSTE.findIndex((c) => c > s + 2), prossima = g.dx > 0 ? (i < 0 ? pezzo('giro').da + 30 : SOSTE[i]) : SOSTE[Math.max(0, (i < 0 ? 9 : i) - 1 - (SOSTE[(i < 0 ? 9 : i) - 1] > s - 2 ? 1 : 0))]; vaiQuota(prossima); return; }
    salta(clamp(y0 - (g.tx / V.W) * V.H * 1.35, 0, (pezzo('giro').da / 100) * V.H));
  },
  fine: (g) => { if (presoGiro) { presoGiro = false; velocita = clamp((-g.vx * 1000) / Math.min(1000, V.W * 1.6), -2.2, 2.2); return; } if (nelGiro() || s > pezzo('giro').da || Math.abs(g.tx) < 24) return;
    const v = g.tx < 0 ? 1 : -1, l = v > 0 ? SOSTE.find((c) => c > da0 + 6) ?? pezzo('giro').da + 30 : [...SOSTE].reverse().find((c) => c < da0 - 6) ?? 0; vaiQuota(l, 0.9); },
});
voci.forEach((b) => b.addEventListener('click', () => vaiQuota(SOSTE[+b.dataset.vai])));

/* ---------- mensa: le due ante ---------- */
let apertura = 0;
{ const m = $('#mensa'), sx = $('.anta.sx'), dx = $('.anta.dx'), sala = $('.sala');
  progresso(m, (p) => { const k = ridotto ? Math.round(tratto(p, 0, 0.6)) : dolce(tratto(p, 0.12, 0.82)); [sx, dx].forEach((a) => { a.style.setProperty('--k', k); a.style.setProperty('--buio', k * 0.62); a.style.visibility = k >= 0.99 ? 'hidden' : ''; }); sala.style.setProperty('--z', lerp(1.2, 1, dolce(tratto(p, 0.05, 1)))); apertura = k; testata(); }); }

/* ---------- da vicino: ogni dettaglio si apre dal punto della sedia dove sta ---------- */
{ const v = $('#vicino'), n = $('.nota', v), macro = [['.bordo', 0.612, 0.2, 0.5, 0.45, 0.5, 0.5], ['.piedino', 0.511, 0.905, 0.36, 0.82, 0.42, 0.72], ['.sotto', 0.47, 0.5, 0.48, 0.6, 0.48, 0.55]].map(([c, x, y, a, b, va, vb]) => ({ el: $(c, v), x, y, a, b, va, vb }));
  const T = [[0.05, 0.17, 0.27, 0.36], [0.4, 0.52, 0.62, 0.71], [0.74, 0.87, 2, 3]];
  progresso(v, (p) => { let aperto = 0; macro.forEach((m, i) => { const [a, b, c, d] = T[i], k = ridotto ? +(p > (a + b) / 2 && p < (c + d) / 2) : tratto(p, a, b) - tratto(p, c, d); aperto = Math.max(aperto, k); const X = (V.l[0] + m.x * V.l[2]) * V.W, Y = (V.l[1] + m.y * V.l[3]) * V.H, R = Math.hypot(Math.max(X, V.W - X), Math.max(Y, V.H - Y)); const st = m.el.style; st.visibility = k > 0 ? 'visible' : 'hidden'; st.setProperty('--x', X + 'px'); st.setProperty('--y', Y + 'px'); st.setProperty('--a', k * k * R + 'px'); // il particolare parte dal suo punto sulla sedia e va a mettersi al suo posto
      const e = 1 - (1 - k) ** 2, sx = (V.v ? m.va : m.a) * V.W, sy = (V.v ? m.vb : m.b) * V.H; st.setProperty('--o', `${sx}px ${sy}px`); st.setProperty('--dx', (X - sx) * (1 - e) + 'px'); st.setProperty('--dy', (Y - sy) * (1 - e) + 'px'); st.setProperty('--z', lerp(1.7, 1.02, e)); m.el.classList.toggle('letto', k > 0.86); }); n.classList.toggle('vivo', aperto < 0.02); }); }

/* ---------- quante ---------- */
const NUMERI = ['', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici'], posti = $('.posti'), fila = $('.fila'), sedie = [];
const coloreDi = (i) => (stato.colore < 0 ? [0, 3, 1, 2, 4][i % 5] : stato.colore), S = foto('').startsWith('-p') ? '-p' : '';
function disponi(nuove = []) {
  const W = fila.clientWidth, H = fila.clientHeight, n = stato.quante, v = verticale.matches, perRiga = v ? (n <= 3 ? n : n <= 8 ? Math.ceil(n / 2) : 4) : n <= 6 ? n : Math.ceil(n / 2), righe = Math.ceil(n / perRiga);
  const spazio = 0.8, alto = H * (v ? 0.6 : 0.63), larga = Math.min((W * 0.96) / (1 + (perRiga - 1) * spazio), (alto / (1 + (righe - 1) * 0.62)) / 1.279, v ? W * 0.86 : W * 0.4), h = larga * 1.279;
  sedie.forEach((e, i) => { const r = righe - 1 - Math.floor(i / perRiga), inRiga = Math.min(perRiga, n - Math.floor(i / perRiga) * perRiga), c = i % perRiga, o = (c % 2 ? 1 : -1) * Math.ceil(c / 2), x = (o + (inRiga % 2 ? 0 : -0.5)) * larga * spazio * 1, y = H - h * 1.0 - (righe - 1 - r) * h * 0.62 + (v ? -6 : -H * 0.012);
    e.style.zIndex = 100 + r * 20 - Math.round(o); const t = `translate(${x - larga / 2}px,${y}px) scale(${larga / 100})`; e.style.transform = t;
    e.ombra.style.transform = t; if (!nuove.includes(e) || ridotto) return; const dopo = nuove.indexOf(e) * 0.07; // cade dall'alto e si assesta
    gsap.fromTo(e.firstElementChild, { y: -((y + h) / (larga / 100)) }, { y: 0, duration: 0.5, ease: 'power2.in', delay: dopo, onComplete: () => gsap.fromTo(e.firstElementChild, { scaleY: 0.93, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.5, ease: 'elastic.out(1.1,.4)' }) }); gsap.fromTo(e.ombra.firstElementChild, { opacity: 0 }, { opacity: 0.9, duration: 0.45, delay: dopo + 0.1 });
  });
}
function conta(n) {
  n = clamp(Math.round(n), 1, 12); const nuove = []; while (sedie.length < n) { const e = document.createElement('div'); e.className = 'posto'; const i = sedie.length; e.ombra = document.createElement('div'); e.ombra.className = 'posto'; e.ombra.innerHTML = '<i></i>'; e.innerHTML = `<div style="position:absolute;inset:0"><img src="${M}s-${TINTE[coloreDi(i)].id}${S}.webp" alt="" draggable="false"></div>`; posti.append(e.ombra, e); sedie.push(e); nuove.push(e); }
  while (sedie.length > n) { const e = sedie.pop(), via = () => { e.remove(); e.ombra.remove(); }; if (ridotto) via(); else gsap.to([e, e.ombra], { opacity: 0, duration: 0.16, onComplete: via }); }
  stato.quante = n; $('.siamo span').textContent = n === 1 ? 'Una per' : 'Siamo in'; $('#conta').textContent = n === 1 ? 'me' : n; $('#meno').disabled = n === 1; $('#piu').disabled = n === 12; fila.setAttribute('aria-valuenow', n); aggiorna(); disponi(nuove);
}
const pastelli = [...TINTE.map((t, i) => [t.nome, i]), ['Mischiate', -1]].map(([nome, i]) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = nome; b.dataset.c = i; b.addEventListener('click', () => { stato.colore = i; aggiorna(); }); $('.tinte').append(b); return b; });
pastelli.forEach((b, k) => b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const z = pastelli[(k + d + 6) % 6]; z.click(); z.focus(); } }));
$('#meno').addEventListener('click', () => conta(stato.quante - 1)); $('#piu').addEventListener('click', () => conta(stato.quante + 1));
{ let base = 4; trascina(fila, { inizio: () => { base = stato.quante; }, muovi: (g) => { if (g.tasto) return conta(stato.quante + Math.sign(g.dx)); const n = base + Math.round(g.tx / Math.max(46, fila.clientWidth / 16)); if (clamp(n, 1, 12) !== stato.quante) conta(n); } });
  fila.addEventListener('keydown', (e) => { if (e.key === 'Home') { e.preventDefault(); conta(1); } if (e.key === 'End') { e.preventDefault(); conta(12); } }); }
new ResizeObserver(() => disponi()).observe(fila);
{ const p = $('#avviso .posa'); p.dataset.colore = ''; }
function aggiorna() {
  const n = stato.quante, c = stato.colore, una = n === 1, tinta = TINTE[c < 0 ? 0 : c], come = c < 0 ? (una ? 'color pomodoro' : n <= 5 ? '§' : 'di tutti i colori') : `color ${tinta.nome.toLowerCase()}`, quante = `${NUMERI[n]} ${una ? 'sedia' : 'sedie'} ${come}`.replace(' §', ', ognuna di un colore'), pile = Math.ceil(n / 5);
  $('#riassunto').textContent = `${quante[0].toUpperCase()}${quante.slice(1)}. ${una ? 'Occupa il posto di una sedia.' : `Quando non servono, ${pile === 1 ? 'una pila sola' : NUMERI[pile] + ' pile'}.`}`; $('#riepilogo').textContent = `Per te: ${quante}.`;
  pastelli.forEach((b) => { const si = +b.dataset.c === c; b.setAttribute('aria-checked', si); b.tabIndex = si ? 0 : -1; }); sedie.forEach((e, i) => { const src = `${M}s-${TINTE[coloreDi(i)].id}${S}.webp`, im = $('img', e); if (im.getAttribute('src') !== src) im.src = src; });
  const a = $('#avviso'), posa = $('.posa', a); if (posa.dataset.colore !== tinta.id) { posa.dataset.colore = tinta.id; $('.foto', posa).src = `${M}${tinta.foto}.webp`; $('.taglio', posa).src = `${M}s-${tinta.id}.webp`; a.style.setProperty('--fondo', tinta.fondo); a.style.setProperty('--scritta', tinta.tono === 'scuro' ? N : P); a.dataset.tono = tinta.tono; testata(); }
}
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });

/* ---------- testata e menu ---------- */
let primaY = scrollY;
/** Fuori dal palco i testi scorrono sotto la testata: scendendo si ritira, risalendo o su una sezione ferma torna. */
function ritira() {
  const giu = scrollY > primaY + 0.5, su = scrollY < primaY - 0.5; primaY = scrollY; if (html.classList.contains('aperto')) return;
  const fine = (fineScaletta / 100) * V.H, H = innerHeight; let copre = scrollY > fine + 4 && scrollY < fine + H - 60;
  if (scrollY >= fine + H - 60) { const z = zone.find((e) => { const r = e.getBoundingClientRect(); return r.top <= 60 && r.bottom > 60; }), r = z?.getBoundingClientRect(); copre = !!r && r.top < -12 && (z.id === 'quante' || z.id === 'domande' || z.id === 'avviso' || r.bottom < H - 4); }
  if (!copre || su) testataEl.classList.remove('via'); else if (giu && !testataEl.querySelector(':focus-visible')) testataEl.classList.add('via');
}
function testata() { const y = 34; const z = zone.find((e) => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; }); if (!z) { if (oltre) { oltre = false; ink = ''; fatto = -1; } return; } oltre = true; const c = z.dataset.tono === 'scuro' ? N : P; if (z.id === 'mensa') return tinge([apertura > 0.5 ? P : N, apertura > 0.12 ? P : N, apertura > 0.5 ? P : N]); tinge([c, c, c]); }
addEventListener('scroll', () => { ritira(); testata(); }, { passive: true });
{ const v = $$('.testa nav a'), dove = [...$$('.segno'), ...zone]; const segna = () => { const y = innerHeight * 0.5; let id = ''; for (const e of dove) { const r = e.getBoundingClientRect(); if (r.top <= y && r.bottom > y) id = e.id; } v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + id)); }; addEventListener('scroll', segna, { passive: true }); }
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });

/* ---------- avvio ---------- */
let W0 = innerWidth, eraV = verticale.matches;
new ResizeObserver(() => { const H0 = V.H; misura(); fatto = -1; if (innerWidth !== W0 || Math.abs((H0 || 0) - V.H) > 4) { W0 = innerWidth; scrivi(); } if (verticale.matches !== eraV) { eraV = verticale.matches; for (const n of [...chieste]) if (n === 'K' || n[0] === 'R') chieste.delete(n); prime(); altre(); } ScrollTrigger.refresh(); }).observe(palco);
conta(4); stato.colore = -1; aggiorna();
await avvia([prime(), document.fonts.load('800 100px "Bricolage stretto"').then(scrivi)], { tetto: 7000 });
s = quota(); if (s > 3) { entrata = 1; mossa = true; } fatto = -1; testata();
altre().catch(() => {});
// i programmi dei passaggi si preparano a pagina ferma, uno alla volta, così il primo scroll non inciampa
if (mondo.ok) { const lista = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'giro', 'colori', 'pila']; const uno = () => { const n = lista.shift(); if (!n) return; programmi[n] ??= mondo._prog(sorgente(n)); setTimeout(uno, 160); }; setTimeout(uno, 1800); }
