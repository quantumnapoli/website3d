// Montezucchero. Passi la lama su una torta intera e si apre lì: due pezzi con il loro spessore, gli strati, le briciole.
// La torta dopo arriva con una colata di glassa del suo colore.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, avvia, foto, immagine } from './_shared/engine/film/index.js';
import { N_GOCCE, FRAG_TORTE, FRAG_VERSA, FRAG_FETTA } from './vetro.js';
import { TORTE, PIANI, CREME, SOPRA, DENTRO, figura, sulbordo, fette, calcola, pianiPer } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, N = TORTE.length;
/** Impaginazione da telefono: la stessa condizione del CSS. */
const stretto = () => matchMedia('(max-width:760px),(max-aspect-ratio:21/20)').matches;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
/** Numeri a caso ma sempre gli stessi, da un seme. */
const dado = (s) => () => { s = (s * 16807) % 2147483647; return (s & 0xffffff) / 0xffffff; };
const stato = { ultima: 0, tua: false, persone: 18, piani: 1, crema: 'panna', sopra: 'frutta', dentro: 'ciliegie' };
scorri();

/* ---------- la colata: gocce, fronte, ritaglio dei testi ---------- */
/** Le gocce di una colata: x, lunghezza, raggio. Diverse per ogni passaggio, le stesse a ogni giro. */
function gocceDi(seme, largo) { const d = dado(seme * 7919 + 13), g = []; let x = 0.02 + d() * 0.08; while (x < largo + 0.02 && g.length < N_GOCCE) { const r = d(); g.push([x, 0.05 + 0.36 * d() ** 1.4, 0.017 + 0.028 * r * r]); x += 0.085 + (largo / N_GOCCE) * 0.35 + 0.13 * d(); } return g; }
/** Stato della colata al tempo f (0..1): fronte e punte, in altezze di schermo. */
function colata(g, f) { const y0 = lerp(-0.47, 1.12, f), k = 0.3 + 0.7 * Math.sin(Math.PI * 0.5 * clamp(f * 1.5)); return { y0, g: g.map(([x, l, r]) => [x, y0 + l * k, r]) }; }
const piatte = ({ g }) => { const a = []; for (let i = 0; i < N_GOCCE; i++) a.push(...(g[i] || [0, 0, 0]), 0); return a; };
/** La stessa forma dello shader, per ritagliare i testi: quota del bordo in x. */
function dentroGlassa({ y0, g }, x, y) { let s = y - y0 - 0.013 * Math.sin(x * 4.7 + y0 * 2) - 0.007 * Math.sin(x * 12.3 + 1.7); for (const [gx, gy, r0] of g) { if (Math.abs(x - gx) > 0.2) continue; const t = clamp((y - gy + r0 * 4.5) / (r0 * 4.5)), r = r0 * lerp(0.74, 1, t * t * (3 - 2 * t)), b = Math.hypot(x - gx, Math.max(y - gy, 0)) - r, h = clamp(0.5 + 0.5 * (b - s) / 0.05); s = lerp(b, s, h) - 0.05 * h * (1 - h); } return s; }
function bordo(c, x) { let a = c.y0 - 0.06, b = c.y0 + 0.62; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (dentroGlassa(c, x, m) < 0) a = m; else b = m; } return a; }
function ritaglio(c, largo, sopra) { const p = []; for (let i = 0; i <= 72; i++) { const x = i / 72; p.push(`${(x * 100).toFixed(2)}% ${(bordo(c, x * largo) * 100).toFixed(2)}%`); } return sopra ? `polygon(0% -5%,${p.join()},100% -5%)` : `polygon(0% 105%,${p.join()},100% 105%)`; }

/** Il bordo di glassa che da una sezione cola su quella dopo. */
$$('svg.orlo').forEach((el) => {
  const tinta = el.dataset.tinte, d = dado(+el.dataset.seme); el.innerHTML = `<path fill="${tinta}"/>`; const path = el.firstChild; let g = [], W = 0, H = 0, k = ridotto ? 0.8 : 0;
  const testa = 'base' in el.dataset, corto = +el.dataset.lungo || 1; let b = 10;
  const misura = () => { b = testa && !(el.closest('#mani') && stretto()) ? (innerWidth < 761 ? 62 : 88) : 10; W = el.clientWidth; H = el.clientHeight; if (!W) return; const e = dado(+el.dataset.seme + 1); el.setAttribute('viewBox', `0 0 ${W} ${H}`); g = []; const u = Math.min(1, W / 1100) * 0.45 + 0.55; let x = 20 * u + e() * 40; while (x < W - 14) { const r = (13 + 24 * e() ** 2) * u; g.push([x + r, r, (0.12 + 0.86 * e() ** 1.7) * (H - 2 * r - b - 6) * corto]); x += 2 * r + (26 + 90 * e()) * u; } disegna(); };
  const disegna = () => { let s = `M-2 -2H${W + 2}V${b}`; for (let i = g.length - 1; i >= 0; i--) { const [x, r, l] = g[i], c = Math.min(22, r * 1.1), y = b + c + l * clamp(k * 1.5 - (i % 3) * 0.16); s += `H${(x + r + c).toFixed(1)}Q${x + r} ${b} ${x + r} ${b + c}V${y.toFixed(1)}a${r} ${r} 0 0 1 ${-2 * r} 0V${b + c}Q${x - r} ${b} ${x - r - c} ${b}`; } path.setAttribute("d", s + "H-2Z"); };
  new ResizeObserver(misura).observe(el); misura(); if (!ridotto) progresso(el.parentNode, (p) => { const n = dolce(p); if (Math.abs(n - k) > 0.002) { k = n; disegna(); } }, { inizio: 'top 92%', fine: 'top -15%' });
});

/* ---------- 1. Le torte ---------- */
const cima = $('#cima'), scena = $('#cima .scena'), tela = $('#tela'), scritta = document.createElement('canvas'), strati = $$('.strato');
let W = 1, H = 1, rq = 1, verticale = false; // verticale = si usano le foto 9:16
const STA = 0.55, PASSA = 0.68, GIRO = STA + PASSA, VERSA = 2.1, TUTTO = GIRO * N + VERSA + 0.25; // in schermi
cima.style.height = `calc(${(TUTTO + 1) * 100} * var(--vh))`; $('#torte').style.top = `calc(${GIRO * 100 + 4} * var(--vh))`; $('#glassa').style.top = `calc(${GIRO * N * 100 + 6} * var(--vh))`;

const vuota = Object.assign(document.createElement('canvas'), { width: 2, height: 2 });
const glassa = new Sequenza(M + 'v-glassa', { subito: false, inerzia: 0.09 });
const zero = () => [0, 0, 0, 0];
const q = new Quadro(tela, { texture: { A0: vuota, B0: vuota, M0: vuota, A1: vuota, B1: vuota, M1: vuota, T: scritta, S: vuota }, frag: FRAG_TORTE,
  valori: { cala: 0, fronte: -1, gocce: Array(N_GOCCE * 4).fill(0), goccioline: Array(32).fill(0), tintaTitolo: rgb('#ead9fa'), postaS: [0.5, 0.5, 1, 0],
    ...Object.fromEntries([0, 1].flatMap((k) => [['tipo' + k, 2], ['tinta' + k, rgb(TORTE[0].fondo)], ['titolo' + k, 0], ...['posta', 'taglio', 'mossa', 'giro', 'geo', 'salto', 'bacca'].map((n) => [n + k, zero()])])) } });
q.dpr = telefono ? 1.75 : 1.5;

/** Ogni torta ha il suo stato: dove passa il taglio, quanto sono aperti i pezzi. */
const torte = TORTE.map((t, i) => ({ ...t, i, el: strati[i], tex: null, fase: 'intera', x0: 0.5, tilt: 0.12, inc: 0, dl: 0, dr: 0, yl: 0, yr: 0, rl: 0, rr: 0, spinta: 0, tw: null }));
const geo = (t) => (verticale ? t.v : t.o);
/** Dove sta la foto sullo schermo: centro x, centro y, altezza. */
function posta(i) {
  if (verticale) { const g = TORTE[i].v.geo, alto = Math.max(1, rq / 0.5614) * clamp(0.348 / g[1], 0.94, 1.2); return [0.5 - (g[0] - 0.5) * alto * aspetto() / rq, (i === 0 ? 0.585 : 0.57) - ((g[2] + g[3]) / 2 - 0.5) * alto, alto, 0]; }
  if (rq < 1.05) { const alto = rq * 0.6; return [0.5, 0.56, alto, 0]; }
  const alto = (i === 0 ? Math.min(H < 640 ? 0.78 : 0.9, rq * 0.555) : Math.min(1, rq * 0.615) * Math.min(1, 0.284 / TORTE[i].o.geo[1], i === N - 1 ? 0.9 : 1)); return [0.5, 1.005 - alto / 2, alto, 0];
}
const aspetto = () => (verticale ? 1235 / 2200 : 2200 / 1235);
const aFoto = (x, y, P) => [(x / W - P[0]) * (rq / aspetto()) / P[2] + 0.5, (y / H - P[1]) / P[2] + 0.5];
const aSchermo = (u, w, P) => [((u - 0.5) * P[2] / (rq / aspetto()) + P[0]) * W, ((w - 0.5) * P[2] + P[1]) * H];

async function mappa(src) { const b = await fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }); try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { return immagine(src); } }
const attese = new Map(); let glassaPronta = false;
function carica(i) { const t = torte[i], modo = verticale ? 'p' : ''; if (!t || !q.ok) return Promise.resolve(); const chiave = i + modo; if (attese.has(chiave)) return attese.get(chiave);
  const p = Promise.all([foto(M + t.id + modo), foto(M + t.id + modo + '-tagliata'), M + t.id + modo + '-m.webp'].map(mappa)).then((im) => { if (modo !== (verticale ? 'p' : '')) return; const T = im.map(() => ({ id: null, w: 1, h: 1, ver: -1 })); T.forEach((x, k) => { q._su(x, im[k], true); im[k].close?.(); }); t.tex = T; vecchio[0] = vecchio[1] = -9; q.sporco = true; });
  attese.set(chiave, p); return p; }
const vecchio = [-9, -9];
/** Mette la torta i nel posto k (0 a schermo, 1 in arrivo). */
function posto(k, i) {
  if (vecchio[k] !== i) { vecchio[k] = i; const t = torte[i]; if (t) { q.set('tinta' + k, rgb(t.fondo)); ['A', 'B', 'M'].forEach((n, j) => { if (t.tex) q.tex[n + k] = t.tex[j]; }); } q.sporco = true; }
  if (i >= N) { q.set('tinta' + k, rgb('#6f49b8')); q.set('tipo' + k, glassaPronta ? 1 : 2); return; }
  const t = torte[i], g = geo(t); q.set('tipo' + k, t.tex ? 0 : 2); q.set('titolo' + k, i === 0 ? 1 : 0); q.set('posta' + k, posta(i));
  q.set('taglio' + k, [t.x0, t.tilt, t.inc, t.fase === 'tagliata' ? 2 : t.dl + t.dr > 0.0004 ? 1 : 0]); q.set('mossa' + k, [t.dl, t.dr, t.yl, t.yr]); q.set('giro' + k, [t.rl, t.rr, t.spinta, 0]); q.set('geo' + k, [...g.geo]); q.set('salto' + k, [...g.salto, 0.42, g.lato]); q.set('bacca' + k, [...(g.bacca || [0, 0, 0, 0])]);
}

/* scorrimento: ogni torta sta ferma un po', poi la glassa della prossima la copre */
let pronto = false, passo = 0, passa = 0, versata = 0, adesso = null; const semi = Array.from({ length: N }, () => null);
function regia(p) {
  if (!pronto) return; // la pagina può riaprirsi a metà: prima si finisce di preparare tutto
  const y = p * TUTTO, g = Math.min(N, Math.floor(y / GIRO)); let i = g, f = g >= N ? 0 : clamp((y - g * GIRO - STA) / PASSA); if (ridotto) { if (f > 0.5) { i = g + 1; } f = 0; } else if (f >= 0.999) { i = Math.min(N, g + 1); f = 0; }
  passo = i; passa = f; versata = tratto(y, GIRO * N - 0.05, GIRO * N + VERSA); if (glassa._avviata) glassa.vai(versata * 0.93);
  const largo = rq, c = f > 0 ? colata((semi[i] ??= gocceDi(i + 3, largo)), f) : null; adesso = c;
  strati.forEach((s, k) => { const v = k === i || (c && k === i + 1); s.style.visibility = v ? 'visible' : 'hidden'; s.classList.toggle('fuori', !v); s.style.clipPath = !v || !c ? 'none' : ritaglio(c, largo, k !== i); s.classList.toggle('ferma', v && !c); });
  if (q.ok) { posto(0, i); if (c) { posto(1, i + 1); q.set('gocce', piatte(c)); q.set('fronte', c.y0); } q.set('cala', c ? 1 : 0); }
  if (c && lama.su && !lama.cade) nascondiLama(); tono(); cambiaPasso();
}
let ferma = -1, daFermo = 0; function cambiaPasso() { const k = passa === 0 ? passo : -1; if (k !== ferma) { ferma = k; daFermo = performance.now(); if (k < 0) spazza(); } }
const pTorte = progresso(cima, regia);
progresso(cima, (p) => { if (p * TUTTO > GIRO * 2.4 && !glassa._avviata) { glassa.carica(); glassa.pronta.then(() => { if (!q.ok) return; q.texture('S', glassa); glassaPronta = true; vecchio[0] = vecchio[1] = -9; regia(pTorte.progress); }); } });

/* titolo dell'apertura: disegnato nella texture, così sta dietro alla torta, e le lettere colano */
let gocceTitolo = [], cola = ridotto ? 1 : 0;
function scrivi() {
  const h1 = $('.apertura h1'), gr = $('.grande'), righe = $$('.grande > span'); const r = scena.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.75); if (!r.width) return;
  // il titolo siede sulla torta: la sua base sta appena sotto la cima dei frutti
  if (rq >= 1.05) { const P = posta(0), cimaFrutti = ((0.125 - 0.5) * P[2] + P[1]) * H, f = parseFloat(getComputedStyle(gr).fontSize); gr.style.top = Math.max(H * 0.062, H < 640 ? 44 : 0, cimaFrutti - f * 0.79) + 'px'; } else gr.style.top = '';
  scritta.width = Math.round(r.width * k); scritta.height = Math.round(r.height * k); const x = scritta.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; gocceTitolo = [];
  righe.forEach((s, n) => { const b = s.getBoundingClientRect(), st = getComputedStyle(s), g = parseFloat(st.fontSize) * k; x.font = `400 ${g}px Tondo`; if ('letterSpacing' in x) x.letterSpacing = parseFloat(st.letterSpacing) * k + 'px'; const testo = s.textContent, m = x.measureText(testo), alto = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent, X = (b.left - r.left + (stretto() ? (b.width - m.width / k) / 2 : 0)) * k, Y = (b.top - r.top) * k + (b.height * k - alto) / 2 + m.fontBoundingBoxAscent; x.fillText(testo, X, Y);
    if (n < righe.length - 1 && righe[n + 1].getBoundingClientRect().top > b.top + 4) return; // solo l'ultima riga cola
    const y = Math.round(Y - g * 0.012), dati = x.getImageData(0, y - 1, scritta.width, 1).data, d = dado(41 + n); let da = -1;
    for (let i = 0; i <= scritta.width; i++) { const si = i < scritta.width && dati[i * 4 + 3] > 128; if (si && da < 0) da = i; if (!si && da >= 0) { const w = i - da; if (w > g * 0.06 && i > X) { const rr = Math.min(w / 2, g * 0.088) * 0.98; gocceTitolo.push({ x: (da + w / 2 + (w > g * 0.2 ? (d() - 0.5) * w * 0.4 : 0)) / k / H, y: (Y - g * 0.06) / k / H, r: rr / k / H * lerp(0.7, 1, d()), l: d() }); } da = -1; } } });
  // non tutte: otto al massimo, lontane fra loro, lunghezze molto diverse
  const d = dado(97); gocceTitolo = gocceTitolo.map((g) => ({ ...g, o: d() })).sort((a, b) => a.o - b.o).slice(0, rq < 1.05 ? 5 : 8).map((g, i) => ({ ...g, l: (rq < 1.05 ? [0.05, 0.024, 0.036, 0.016, 0.03] : [0.13, 0.05, 0.085, 0.028, 0.16, 0.06, 0.04, 0.1])[i] }));
  if (q.ok) q.texture('T', scritta); goccia();
}
function goccia() { const a = []; for (let i = 0; i < 8; i++) { const g = gocceTitolo[i]; a.push(...(g && cola > 0.01 ? [g.x, g.y, g.y + g.r + g.l * clamp(cola * 1.5 - i * 0.06), g.r] : [0, 0, 0, 0])); } q.ok && q.set('goccioline', a); }

/* strati: i nomi stanno all'altezza della loro crema */
torte.forEach((t) => { $('.interno', t.el).innerHTML = t.strati.map(([, n], i) => `<li style="--i:${i}"><i>${n[0]}</i>${n.slice(1)}</li>`).join(''); });
function impagina() {
  const r = scena.getBoundingClientRect(); W = r.width || innerWidth; H = r.height || innerHeight; rq = W / H; const v = rq < 0.8; if (v !== verticale) { verticale = v; torte.forEach((t) => { t.tex = null; }); attese.clear(); } semi.fill(null); vecchio[0] = vecchio[1] = -9;
  torte.forEach((t, i) => { const P = posta(i), li = $$('.interno li', t.el), u = $('.interno', t.el); if (rq >= 1.05) { const lato = aSchermo(geo(t).geo[0] + geo(t).geo[1] + (t.id === 'nozze' ? 0.075 : 0.035), 0, P)[0]; u.style.left = Math.min(lato, W * 0.977 - Math.max(...li.map((l) => l.offsetWidth))) + 'px'; let prima = -99; li.forEach((l, k) => { l.style.top = (prima = Math.max(prima + 30, aSchermo(0, t.strati[k][0], P)[1])) + 'px'; }); } else { u.style.left = ''; li.forEach((l) => { l.style.top = ''; }); } });
  const asp = 16 / 9; const alto = rq >= 1.05 ? Math.max(1, rq / asp) * 1 : rq / asp / 0.74; q.ok && q.set('postaS', [rq >= 1.05 ? 0.66 : 0.5, rq >= 1.05 ? 1 - alto / 2 : 0.56, alto, 0]);
  briciole.width = Math.round(W); briciole.height = Math.round(H);
}

/* ---------- la lama ---------- */
const lama = { el: $('.lama'), su: false, x: 0, y: 0, tx: 0, ty: 0, r: -7, vx: 0, cade: false }, briciole = $('#briciole');
const altaTorta = (t) => (geo(t).geo[3] - geo(t).geo[2]) * posta(t.i)[2] * H;
function mostraLama(x, y) { if (lama.su) return; lama.su = true; lama.x = lama.tx = x; lama.y = y; lama.ty = y; lama.el.style.setProperty('--fondo', TORTE[Math.min(passo, N - 1)].fondo); lama.el.classList.add('viva'); const t = torte[Math.min(passo, N - 1)], R = geo(t).geo[1] * posta(t.i)[2] / (rq / aspetto()) * W * 2; lama.w = clamp(R * 0.098, 30, 86); lama.h = H * 1.12; lama.el.style.width = lama.w + 'px'; lama.el.style.height = lama.h + 'px'; muoviLama(0); }
function nascondiLama() { if (!lama.su) return; lama.su = false; lama.el.classList.remove('viva'); scena.classList.remove('taglio'); }
function muoviLama() { lama.el.style.transform = `translate3d(${lama.x - lama.w}px,${lama.y - lama.h}px,0) rotate(${lama.r}deg)`; }

/** Quota (nella foto) del bordo davanti della torta in x: alla base e in cima. */
const orloGiu = (t, x) => { const { geo: g, salto: s } = geo(t); return g[3] + s[0] * Math.sqrt(Math.max(0, 1 - ((x - g[0]) / g[1]) ** 2)); };
const cimaA = (t) => { const g = geo(t).geo; return g[2] - (g[3] - g[2]) * (t.id === 'nozze' ? 0.22 : 0.6); };
const dentro = (t, u, w) => { const g = geo(t).geo; return u > g[0] - g[1] * 1.02 && u < g[0] + g[1] * 1.02 && w > cimaA(t) - 0.02 && w < g[3] + geo(t).salto[0] + 0.02; };

/** Affonda la lama nella torta t in x (coordinate della foto). */
function incidi(t, x) { const g = geo(t).geo; t.tw?.kill(); t.x0 = clamp(x, g[0] - g[1] * 0.86, g[0] + g[1] * 0.86); t.tilt = Math.tan(-lama.r * Math.PI / 180); t.fase = 'incisa'; t.dl = t.dr = t.yl = t.yr = t.rl = t.rr = t.spinta = 0; t.inc = cimaA(t);
  t.tw = gsap.to(t, { inc: orloGiu(t, t.x0) + 0.01, duration: 0.17, ease: 'power2.in', onComplete: () => sbriciola(t, 9, 0.2) }); }
/** Allarga il taglio: chi spinge segue la lama, l'altro pezzo si scosta appena. */
function apri(t, dx) { if (t.fase === 'incisa') { t.fase = 'aperta'; t.tw?.kill(); t.inc = 9; sbriciola(t, 16, 0.5); } if (t.fase !== 'aperta') return; const a = Math.abs(dx), forte = a * 1.02, piano = a * 0.34; t.mdr = dx > 0 ? forte : piano; t.mdl = dx > 0 ? piano : forte; }
/** I due pezzi se ne vanno ai lati e resta la torta aperta. */
function stacca(t) { const P = posta(t.i), g = geo(t).geo, [ul] = aFoto(0, 0, P), [ur] = aFoto(W, 0, P); t.tw?.kill(); t.fase = 'via'; t.inc = 9; t.mdl = t.mdr = null; t.dl = Math.max(t.dl, 0.004); t.dr = Math.max(t.dr, 0.004); sbriciola(t, 34, 1); segnaTagliata(t, true);
  t.tw = gsap.timeline({ onComplete: () => { t.fase = 'tagliata'; } }).to(t, { dl: t.x0 - ul + 0.09, dr: ur - t.x0 + 0.09, duration: 0.92, ease: 'power2.in' }, 0).to(t, { yl: -0.03, yr: -0.03, duration: 0.92, ease: 'power1.in' }, 0).to(t, { spinta: 0, duration: 0.7, ease: 'back.out(1.6)' }, 0.22).to(t, { rl: -0.1, rr: 0.1, duration: 0.92, ease: 'power2.in' }, 0); }
function richiudi(t, piano) { t.tw?.kill(); t.mdl = t.mdr = null; if (t.fase === 'tagliata' && !t.dl) stacca(t); t.tw?.kill(); t.fase = 'via'; segnaTagliata(t, false); t.tw = gsap.to(t, { dl: 0, dr: 0, yl: 0, yr: 0, rl: 0, rr: 0, spinta: 0, duration: piano ? 0.42 : 0.8, ease: piano ? 'power2.inOut' : 'power3.out', onComplete: () => { t.fase = 'intera'; t.inc = 0; } }); }
function segnaTagliata(t, si) { t.el.classList.toggle('tagliata', si); const b = $('.taglia', t.el); b.setAttribute('aria-pressed', si); b.textContent = si ? 'Rimettila intera' : 'Tagliala'; if (!q.ok) $('.riserva', t.el).src = M + t.id + (si ? '-tagliata' : '') + '.webp'; if (si) { stato.ultima = t.i; if (!stato.tua) segnaScelta(); } }
torte.forEach((t) => $('.taglia', t.el).addEventListener('click', () => { provato = true; if (t.fase === 'tagliata' || t.fase === 'via') { if (ridotto || !q.ok) { t.fase = 'intera'; t.dl = t.dr = 0; t.inc = 0; segnaTagliata(t, false); regia(pTorte.progress); } else richiudi(t); return; } daSola(t, geo(t).geo[0] + geo(t).geo[1] * 0.12, true); }));

// con Tab si passa da una torta all'altra: il pulsante di una torta lontana la porta sullo schermo
torte.forEach((t) => $('.taglia', t.el).addEventListener('focus', () => { if (t.el.classList.contains('fuori')) vaiA(cima.getBoundingClientRect().top + scrollY + (GIRO * t.i + STA * 0.4) * H, { durata: 1 }); }));

/** Il gesto fatto dal sito: la lama scende, taglia, apre. tutto = va fino in fondo, altrimenti sbircia e richiude. */
let mostra = null, provato = false;
function daSola(t, x, tutto) {
  if (ridotto || !q.ok) { t.x0 = x; t.fase = 'tagliata'; segnaTagliata(t, true); if (q.ok) regia(pTorte.progress); return; }
  mostra?.kill(); const P = posta(t.i), [X, Y0] = aSchermo(x, cimaA(t) - 0.05, P), Y1 = aSchermo(0, orloGiu(t, x), P)[1], scarto = Math.tan(7 * Math.PI / 180) * 0; lama.r = -7; lama.cade = true; mostraLama(X + scarto, -20);
  const c = { y: -20, k: 0 }; const quale = passo;
  mostra = gsap.timeline({ onUpdate: () => { if (passo !== quale || passa > 0) { mostra.kill(); lama.cade = false; nascondiLama(); if (t.fase !== 'tagliata' && t.fase !== 'via') { t.fase = 'intera'; t.inc = 0; t.dl = t.dr = 0; } } }, onComplete: () => { lama.cade = false; } })
    .to(c, { y: Y0, duration: 0.5, ease: 'power3.out', onUpdate: () => { lama.y = lama.ty = c.y; muoviLama(); } })
    .add(() => incidi(t, x)).to(c, { y: Y1, duration: 0.2, ease: 'power2.in', onUpdate: () => { lama.y = lama.ty = c.y; muoviLama(); } })
    .to(c, { k: 1, duration: tutto ? 0.34 : 0.85, ease: tutto ? 'power2.in' : 'power2.inOut', onUpdate: () => { apri(t, geo(t).geo[1] * (tutto ? 0.3 : 0.52) * c.k); if (t.mdr != null) { t.dr = t.mdr; t.dl = t.mdl; } lama.x = lama.tx = X + t.dr * P[2] / (rq / aspetto()) * W; muoviLama(); } }, '+=.05');
  if (tutto) mostra.add(() => { stacca(t); lama.cade = false; nascondiLama(); }); else mostra.add(() => { lama.cade = false; nascondiLama(); }, '+=.55').add(() => { if (t.fase === 'aperta') richiudi(t, true); }, '+=.35');
}

{ let id = null, x0 = 0, y0 = 0, u0 = 0, quando = 0, preso = false, mosso = 0, vx = 0, xp = 0; const r = () => scena.getBoundingClientRect(); const attuale = () => (passa === 0 && passo < N ? torte[passo] : null);
  const fermaMostra = () => { if (mostra?.isActive()) { mostra.kill(); lama.cade = false; const t = attuale(); if (t && t.fase !== 'tagliata' && t.fase !== 'via') { t.fase = 'intera'; t.inc = 0; t.dl = t.dr = 0; } } };
  scena.style.touchAction = 'pan-y';
  const prendi = (t, x, y) => { preso = true; provato = true; const [u] = aFoto(x, y, posta(t.i)); mostraLama(x, y); lama.x = lama.tx = x; incidi(t, u); u0 = t.x0; };
  scena.addEventListener('pointerdown', (e) => { if (id !== null || e.button || e.target.closest('button,a') || ridotto || !q.ok) return; const t = attuale(); if (!t?.tex) return; const b = r(), x = e.clientX - b.left, y = e.clientY - b.top, [u, w] = aFoto(x, y, posta(t.i)); if (!dentro(t, u, w)) return; fermaMostra(); if (t.fase !== 'intera') { if (t.el.classList.contains('tagliata')) return; t.tw?.kill(); t.fase = 'intera'; t.inc = t.dl = t.dr = t.yl = t.yr = t.rl = t.rr = 0; t.mdl = t.mdr = null; }
    id = e.pointerId; x0 = xp = x; y0 = y; quando = e.timeStamp; mosso = 0; vx = 0; preso = false; scena.setPointerCapture?.(id); if (e.pointerType === 'mouse') prendi(t, x, y); });
  scena.addEventListener('pointermove', (e) => { const b = r(), x = e.clientX - b.left, y = e.clientY - b.top, t = attuale();
    if (e.pointerId === id) { mosso = Math.max(mosso, Math.abs(x - x0)); vx = lerp(vx, x - xp, 0.4); xp = x; if (!t) return; if (!preso && Math.abs(x - x0) > 7) { prendi(t, x0, y0); } if (preso) { const du = aFoto(x, y, posta(t.i))[0] - u0; if (Math.abs(x - x0) > 5) apri(t, du); lama.tx = x; } return; }
    if (e.pointerType !== 'mouse' || dito) return; const sopra = t?.tex && t.fase === 'intera' && !lama.cade && !e.target.closest('button,a') && dentro(t, ...aFoto(x, y, posta(t.i))); if (sopra) { if (!lama.su) { mostraLama(x, y); lama.y = y - 60; } lama.tx = x; lama.ty = y; scena.classList.add('taglio'); } else if (!lama.cade && lama.su && t?.fase !== 'incisa' && t?.fase !== 'aperta') nascondiLama(); });
  const fine = (e, annulla) => { if (e.pointerId !== id) return; id = null; const t = attuale() || torte[stato.ultima]; if (!preso && !annulla && mosso < 7 && e.timeStamp - quando < 450) { const [u] = aFoto(x0, y0, posta(t.i)); provato = true; daSola(t, u, true); return; }
    if (!preso) return; preso = false; if (t.fase === 'incisa' || t.fase === 'aperta') { const largo = (t.mdl || 0) + (t.mdr || 0); if (annulla && largo < 0.12) { richiudi(t, true); } else setTimeout(() => stacca(t), t.fase === 'incisa' ? 130 : 0); } nascondiLama(); };
  scena.addEventListener('pointerup', (e) => fine(e)); scena.addEventListener('pointercancel', (e) => fine(e, true)); scena.addEventListener('pointerleave', () => { if (id === null && !lama.cade) nascondiLama(); }); scena.addEventListener('dragstart', (e) => e.preventDefault());
}

/* ---------- briciole ---------- */
const grani = []; const bx = briciole.getContext('2d'); let sporche = false;
function sbriciola(t, n, forza) { if (ridotto) return; const P = posta(t.i), g = geo(t).geo, R = g[1]; for (let i = 0; i < n * (telefono ? 0.7 : 1); i++) { const w = lerp(g[2], g[3], Math.random() ** 0.7), lato = Math.random() < 0.5 ? -t.dl : t.dr, [x, y] = aSchermo(t.x0 + lato + (Math.random() - 0.5) * 0.012, w, P), px = t.x0 + (Math.random() - 0.5) * 0.5 * R * (1 + forza * 1.5), giu = aSchermo(0, lerp(g[3], orloGiu(t, px), Math.random() * 1.1) + 0.012, P)[1]; const s = (0.6 + Math.random() ** 3 * 3.2) * altaTorta(t) / 330; const lati = 5 + (Math.random() * 3 | 0);
  grani.push({ x, y, vx: ((Math.random() - 0.5) * 210 + (lato > 0 ? 40 : -40)) * forza, vy: (-40 - Math.random() * 190) * forza, s, a: Math.random() * 6, va: (Math.random() - 0.5) * 14, giu, c: t.briciole[(Math.random() * t.briciole.length) | 0], f: Array.from({ length: lati }, () => 0.62 + Math.random() * 0.6), vita: 7 + Math.random() * 5, ferma: false }); } if (grani.length > 260) grani.splice(0, grani.length - 260); }
function spazza() { grani.forEach((g) => { g.vita = Math.min(g.vita, 0.16); }); }
function disegnaBriciole(dt) { if (!grani.length) { if (sporche) { bx.clearRect(0, 0, briciole.width, briciole.height); sporche = false; } return; } sporche = true; bx.clearRect(0, 0, briciole.width, briciole.height);
  for (let i = grani.length - 1; i >= 0; i--) { const g = grani[i]; g.vita -= dt; if (g.vita <= 0) { grani.splice(i, 1); continue; } if (!g.ferma) { g.vy += 1500 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.a += g.va * dt; if (g.y > g.giu && g.vy > 0) { g.y = g.giu; if (g.vy > 130) { g.vy *= -0.24; g.vx *= 0.45; g.va *= 0.4; } else g.ferma = true; } }
    bx.globalAlpha = clamp(g.vita * 5); if (g.y >= g.giu - 1) { bx.fillStyle = 'rgba(10,0,20,.28)'; bx.beginPath(); bx.ellipse(g.x + g.s * 0.5, g.y + g.s * 0.75, g.s * 1.15, g.s * 0.42, 0, 0, 7); bx.fill(); } bx.fillStyle = g.c; bx.beginPath(); g.f.forEach((k, j) => { const a = g.a + (j / g.f.length) * 6.283; bx.lineTo(g.x + Math.cos(a) * g.s * k, g.y + Math.sin(a) * g.s * k * 0.85); }); bx.fill(); } bx.globalAlpha = 1; }

let vista = true, attesaMostra = 1.1, volte = 0; mentreVisibile(scena, { entra: () => { vista = true; }, esce: () => { vista = false; nascondiLama(); } });
ciclo((dt) => { if (!vista) return;
  const t = torte[Math.min(passo, N - 1)]; let mosse = false;
  if (t.mdr != null && t.fase === 'aperta' && !lama.cade) { t.dr = segui(t.dr, t.mdr, 26, dt); t.dl = segui(t.dl, t.mdl, 20, dt); }
  t.el.classList.toggle('mossa', t.fase === 'aperta' || (t.fase === 'via' && t.dl > 0.02)); if (t.fase === 'aperta') t.spinta = Math.min(t.dl, 0.16);
  if (t.fase !== 'intera' || t._f !== t.fase) { if (!(t.fase === 'tagliata' && t._f === 'tagliata')) mosse = true; t._f = t.fase; }
  if (mosse && passa === 0 && q.ok && passo < N) posto(0, passo);
  if (lama.su && !lama.cade) { const presa = t.fase === 'incisa' || t.fase === 'aperta'; const vx = lama.tx - lama.x; if (presa) { const P = posta(t.i), destra = (t.mdr || 0) >= (t.mdl || 0), u = t.x0 + (t.fase === 'aperta' ? (destra ? t.dr : -t.dl) : 0); const [X, Y] = aSchermo(u + (orloGiu(t, t.x0) - 0.6) * t.tilt / aspetto(), orloGiu(t, t.x0), P); lama.x = segui(lama.x, X, 40, dt); lama.y = segui(lama.y, Y + 4, 24, dt); } else { lama.x = segui(lama.x, lama.tx, 22, dt); lama.y = segui(lama.y, lama.ty, 18, dt); lama.r = segui(lama.r, clamp(-7 + vx * 0.10, -16, 5), 9, dt); } muoviLama(); }
  // il gesto si mostra da solo finché nessuno prova
  if (!provato && !ridotto && q.ok && html.classList.contains('pronta') && passa === 0 && passo < N && t.fase === 'intera' && t.tex && !lama.su) { attesaMostra -= dt; if (attesaMostra < 0 && volte < 4 && !(passo > 0 && t.vistaUna)) { volte++; t.vistaUna = true; attesaMostra = 4.2; daSola(t, geo(t).geo[0] - geo(t).geo[1] * 0.16, false); } }
  if (cola < 1 && html.classList.contains('pronta')) { cola = Math.min(1, cola + dt / 5.5 * (1.4 - cola)); goccia(); }
  disegnaBriciole(dt);
});

/* ---------- 3. Laboratorio: il centrino gira piano, la foto resta dritta ---------- */
{ const c = $('.centrino'), g = $('.gira'), n = 22, p = []; for (let i = 0; i <= 360; i++) { const a = (i / 360) * Math.PI * 2, r = 47.2 + 2.6 * Math.abs(Math.sin(a * n / 2)) ** 0.62; p.push(`${(50 + Math.cos(a) * r).toFixed(2)}% ${(50 + Math.sin(a) * r).toFixed(2)}%`); } c.style.clipPath = `polygon(${p.join()})`;
  if (!ridotto) gsap.fromTo(c, { rotate: -26 }, { rotate: 26, ease: 'none', scrollTrigger: { trigger: '#laboratorio', start: 'top bottom', end: 'bottom top', scrub: true, onUpdate: () => {} }, onUpdate() { gsap.set(g, { rotate: -gsap.getProperty(c, 'rotate') }); } }); }

/* ---------- 4. La fetta ---------- */
const esce = new Sequenza(M + 'v-fetta', { subito: false, inerzia: 0.08 }); let qF, pF = 0;
quandoVicino($('#fetta'), async () => { esce.carica(); const c = $('#esce'); await esce.pronta; qF = new Quadro(c, { texture: { S: esce }, valori: { posta: [0.5, 0.5, 1, 0], taglia: 0.03, mano: 0, cielo: 0 }, frag: FRAG_FETTA }); if (!qF.ok) return; qF.dpr = telefono ? 1.75 : 1.5;
  const mis = () => { const r = c.clientWidth / c.clientHeight, a = 16 / 9; if (r >= 1.05) { const alto = Math.max(1, r / a) * 1.09; qF.set('posta', [0.655, 1 - alto / 2, alto, 0]); qF.set('taglia', 0.004); } else { const alto = r / a / 0.74; qF.set('posta', [0.485, 0.58, alto, 0]); qF.set('taglia', 0.055); } }; new ResizeObserver(mis).observe(c); mis();
  qF.prima = () => { const i = esce.p * 119; qF.set('mano', tratto(i, 24, 27) * (1 - tratto(i, 48, 51))); qF.set('cielo', tratto(i, 84, 98)); }; await qF.pronta; c.classList.add('viva'); esce.vai(pF, true); });
progresso($('#fetta'), (p) => { pF = tratto(p, 0.02, 0.9) * (114 / 119); if (esce._avviata) esce.vai(pF); });

/* ---------- 5. Quanti siete ---------- */
const sotto = $('#dallalto'), mano = $('#persone'), PAROLE = ['', 'Una torta', 'Due piani', 'Tre piani'];
const elenco = (v) => (v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' e ' + v.at(-1));
const anelli = [0, 1, 2].map(() => ({ d: 0, n: 1, md: 0, mn: 1 })); let gira = -0.5, veloce = 0, occupate = 18, vistaQ = false, sporcoQ = true;
function conta(n, daRuota) {
  stato.persone = n; const p = pianiPer(n), c = calcola(p, n); mano.value = n; mano.style.setProperty('--k', (n - 4) / 76); mano.setAttribute('aria-valuetext', `${n} persone`); $('.numero b').textContent = n; $('#quante').value = n;
  const avanza = c.n - n; $('.misura').innerHTML = `<b>${PAROLE[p]} da ${elenco(c.d)}&nbsp;cm.</b> ${avanza > 1 ? `Vengono ${c.n} fette, ${avanza} sono per&nbsp;domani.` : avanza === 1 ? `Vengono ${c.n} fette, una è per&nbsp;domani.` : `Una fetta a testa, giuste&nbsp;giuste.`}`;
  anelli.forEach((a, i) => { a.md = c.d[i] || 0; a.mn = c.d[i] ? fette(c.d[i]) : a.mn; if (a.d < 1) a.n = a.mn; }); sporcoQ = true; if (stato.piani !== p) { stato.piani = p; stato.sopra = SOPRA[p][0].id; } componi();
}
mano.addEventListener('input', () => conta(+mano.value));
const FRAGOLA = new Path2D('M.62 -.62C1.02 -.5 1.02 .5 .62 .62C.2 .74 -.95 .3 -.95 0C-.95 -.3 .2 -.74 .62 -.62Z'), SEMI = new Path2D('M.3-.28a.06.05 0 1 0 .01 0zM.32.3a.06.05 0 1 0 .01 0zM.05-.02a.06.05 0 1 0 .01 0zM-.25-.2a.06.05 0 1 0 .01 0zM-.22.2a.06.05 0 1 0 .01 0zM-.55 0a.06.05 0 1 0 .01 0z'), FOGLIE = new Path2D('M.5 0C.6-.2.62-.42.6-.66C.78-.6.86-.4.9-.2C1-.24 1.1-.3 1.22-.3C1.2-.16 1.14-.08 1.06 0C1.14.08 1.2.16 1.22.3C1.1.3 1 .24.9.2C.86.4.78.6.6.66C.62.42.6.2.5 0Z');
function ruota() {
  const r = sotto.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), w = r.width, h = r.height, x = sotto.getContext('2d'); if (!w) return; if (sotto.width !== Math.round(w * k) || sotto.height !== Math.round(h * k)) { sotto.width = Math.round(w * k); sotto.height = Math.round(h * k); }
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); x.translate(w / 2, h / 2); const lato = Math.min(w, h) / 2 - 12, raggio = (d) => lato * (d / 40) ** 0.8; let prima = 0;
  anelli.forEach((a, i) => { const R = a.d > 1 ? raggio(a.d) : 0; if (R < 6) return; const n = Math.max(1, a.n), g = gira * (i % 2 ? -1 : 1), passoA = Math.PI * 2 / n, luce = Math.min(5, R * 0.05) * 0.5, intere = Math.ceil(n - 1e-3), su = anelli[i + 1], dentroR = su && su.d > 1 ? raggio(su.d) : 0, rm = dentroR > 6 ? (R + dentroR) / 2 : R * 0.8, rf = Math.min(R * 0.15, (R - dentroR) * 0.34, rm * Math.sin(Math.min(passoA, 1.4) / 2) * 0.86, 34);
    x.fillStyle = i ? '#eba0aa' : '#f3929e'; x.beginPath(); x.arc(R * 0.018 + 4, R * 0.03 + 7, R, 0, 7); x.fill();
    for (let j = 0; j < intere; j++) { const a0 = g + j * passoA, a1 = g + Math.min(n, j + 1) * passoA, dA = a1 - a0; if (dA < 0.01) continue; const m = (a0 + a1) / 2, libera = prima + j >= stato.persone; const s = Math.min(R * 0.3, luce / Math.sin(Math.min(dA, 2) / 2)); // fessura costante fra le fette
      x.fillStyle = libera ? '#ffdcd6' : '#fffaf2'; x.beginPath(); const b = Math.asin(clamp(luce / R, 0, 0.5)); x.moveTo(Math.cos(m) * s, Math.sin(m) * s); x.arc(0, 0, R, a0 + b, a1 - b); x.closePath(); x.fill();
      if (!libera && dA > passoA * 0.6) { x.save(); x.rotate(m); x.translate(rm, 0); x.scale(rf, rf); x.fillStyle = '#cf1a22'; x.fill(FRAGOLA); if (rf > 7) { x.fillStyle = '#ff9aa2'; x.fill(SEMI); } x.fillStyle = '#4f7a1f'; x.fill(FOGLIE); x.restore(); } }
    prima += a.md ? a.mn : 0; });
}
{ mentreVisibile(sotto, { entra: () => { vistaQ = true; sporcoQ = true; }, esce: () => { vistaQ = false; }, margine: '10% 0px' }); let id = null, A = 0, resto = 0; sotto.style.touchAction = 'pan-y'; const ang = (e) => { const r = sotto.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  sotto.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; A = ang(e); resto = 0; sotto.setPointerCapture?.(id); sotto.classList.add('preso'); });
  sotto.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const a = ang(e); let d = a - A; d = Math.atan2(Math.sin(d), Math.cos(d)); A = a; gira += d; resto += d / 0.16; const n = Math.trunc(resto); if (n) { resto -= n; const v = clamp(stato.persone + n, 4, 80); if (v !== stato.persone) conta(v); } sporcoQ = true; });
  ['pointerup', 'pointercancel'].forEach((k) => sotto.addEventListener(k, (e) => { if (e.pointerId === id) { id = null; sotto.classList.remove('preso'); } }));
  new ResizeObserver(() => { sporcoQ = true; }).observe(sotto);
  ciclo((dt) => { if (!vistaQ) return; let mossa = sporcoQ; anelli.forEach((a) => { const d = ridotto ? a.md : segui(a.d, a.md, 9, dt), n = ridotto ? a.mn : segui(a.n, a.mn, 9, dt); if (Math.abs(d - a.d) > 0.002 || Math.abs(n - a.n) > 0.0005) mossa = true; a.d = d; a.n = Math.abs(n - a.mn) < 0.004 ? a.mn : n; }); if (mossa) { sporcoQ = false; ruota(); } }); }

/* ---------- 6 e 9. Una torta per volta, che cambia con la colata ---------- */
class Versatoio {
  constructor(canvas, collocaFoto, collocaFigura) {
    Object.assign(this, { canvas, collocaFoto, collocaFigura }); this.q = new Quadro(canvas, { texture: { C0: vuota, C1: vuota }, frag: FRAG_VERSA, valori: { cala: 0, fronte: -1, gocce: Array(N_GOCCE * 4).fill(0), posta0: zero(), posta1: zero(), fondo0: [0, 0, 0, -1], fondo1: [0, 0, 0, -1] } }); this.q.dpr = telefono ? 1.75 : 1.5; this.seme = 50; this.ora = null; if (this.q.ok) new ResizeObserver(() => this.misura()).observe(canvas);
  }
  posto(k, s) { if (!s) return; const r = this.canvas.clientWidth / this.canvas.clientHeight; this.q.tex['C' + k] = s.tex; this.q.set('posta' + k, (s.foto ? this.collocaFoto : this.collocaFigura)(r, s)); this.q.set('fondo' + k, [...s.fondo, s.foto ? 1 : 0]); this.q.sporco = true; }
  misura() { this.posto(0, this.ora); }
  mostra(im, s) { if (!this.q.ok) return; const T = { id: null, w: 1, h: 1, ver: -1 }; this.q._su(T, im, true); const nuova = { ...s, tex: T, asp: im.width / im.height }; this.tw?.progress(1); if (!this.ora || ridotto) { this.libera(this.ora); this.ora = nuova; this.posto(0, nuova); this.canvas.classList.add('viva'); return; }
    this.posto(1, nuova); const g = gocceDi(this.seme++, this.canvas.clientWidth / this.canvas.clientHeight), c = { f: 0.12 }; this.q.set('cala', 1); const passo = () => { const k = colata(g, c.f); this.q.set('gocce', piatte(k)); this.q.set('fronte', k.y0); }; passo();
    this.tw = gsap.to(c, { f: 1, duration: 1.25, ease: 'power1.inOut', onUpdate: passo, onComplete: () => { this.libera(this.ora); this.ora = nuova; this.posto(0, nuova); this.q.set('cala', 0); } }); }
  libera(s) { if (s?.tex.id) this.q.gl.deleteTexture(s.tex.id); }
}
/** La torta composta, posata su un piatto dello stesso colore del fondo. */
const crema = () => CREME.find((c) => c.id === stato.crema), sopra = () => SOPRA[stato.piani].find((s) => s.id === stato.sopra) || SOPRA[stato.piani][0];
async function prepara() {
  const c = crema(), s = sopra(), im = await immagine(figura(s.foto, c.id)), L = 1400, t = document.createElement('canvas'); t.width = t.height = L; const x = t.getContext('2d'); x.fillStyle = c.f; x.fillRect(0, 0, L, L);
  const k = Math.min(L * [0, .82, .60, .70][stato.piani] / im.width, L * [0, .72, .9, .9][stato.piani] / im.height), w = im.width * k, h = im.height * k, giu = L * 0.955, largo = w * (stato.piani === 1 ? 0.62 : stato.piani === 2 ? 0.86 : 0.74), piatto = s.foto === 'cara' ? 0.055 : s.foto === 'frutti' ? 0.075 : 0.045;
  const chiaro = stato.crema === 'cacao'; x.save(); x.translate(L / 2, giu - h * piatto); x.scale(1, 0.24); x.fillStyle = chiaro ? '#e7b98c' : 'rgba(255,255,255,.13)'; x.beginPath(); x.arc(0, 0, Math.min(largo, L * .495), 0, 7); x.fill(); x.filter = 'blur(34px)'; x.fillStyle = chiaro ? 'rgba(90,35,10,.5)' : 'rgba(8,0,14,.5)'; x.beginPath(); x.arc(w * 0.03, 0, w * 0.47, 0, 7); x.fill(); x.restore();
  x.imageSmoothingQuality = 'high'; x.drawImage(im, (L - w) / 2 + (s.foto === 'nozze' ? w * 0.005 : 0), giu - h, w, h); return { im: t, fondo: rgb(c.f), hex: c.f, ink: c.i };
}
const voci = { piani: PIANI, crema: CREME, sopra: () => SOPRA[stato.piani], dentro: DENTRO };
/** Le scelte sono parole: quella presa diventa grassa. */
function gruppo(nome) { const el = $(`fieldset[data-voce="${nome}"] > div`), v = typeof voci[nome] === 'function' ? voci[nome]() : voci[nome]; const firma = v.map((x) => x.id).join(); if (el.dataset.firma !== firma) { el.dataset.firma = firma; el.innerHTML = v.map((x) => `<label data-nome="${x.nome}"><input type="radio" name="${nome}" value="${x.id}"><span>${x.nome}</span></label>`).join(''); } $$('input', el).forEach((i) => { i.checked = i.value === String(stato[nome]); }); }
$('.scelte').addEventListener('change', (e) => { const n = e.target.name; if (!n) return; stato[n] = n === 'piani' ? +e.target.value : e.target.value; if (n === 'piani' && !SOPRA[stato.piani].some((s) => s.id === stato.sopra)) stato.sopra = SOPRA[stato.piani][0].id; if (stato.tua) segnaScelta(); componi(); });
$('.scelte').addEventListener('submit', (e) => e.preventDefault());
let versoComponi, firmaTorta = '', prontoC = false;
function componi() {
  Object.keys(voci).forEach(gruppo); const c = crema(), s = sopra(), d = DENTRO.find((x) => x.id === stato.dentro), k = calcola(stato.piani, stato.persone); const sez = $('#componi');
  $('.riassunto').innerHTML = `Fuori ${c.testo}, ${sulbordo(s.foto, c.id)}, ${s.testo}. Dentro ${d.testo}. ${k.basta ? `Per ${stato.persone} persone` : `Con ${['', 'un piano', 'due piani', 'tre piani'][stato.piani]} arriviamo a ${k.n} fette`}: ${elenco(k.d)}&nbsp;cm.`; $('.allergeni').textContent = `Contiene ${d.all}.`;
  const firma = [stato.piani, stato.crema, s.id].join(); if (!prontoC || firma === firmaTorta) return; firmaTorta = firma;
  prepara().then((p) => { if (firma !== firmaTorta) return; versoComponi.mostra(p.im, { foto: false, fondo: p.fondo }); sez.style.setProperty('--fondo', p.hex); sez.style.setProperty('--inchiostro-qui', p.ink); setTimeout(tono, 700); if (!versoComponi.q.ok) $('.riserva', sez).src = figura(s.foto, c.id); if (stato.tua) segnaScelta(); });
}
quandoVicino($('#componi'), () => { versoComponi = new Versatoio($('#torta'), null, (r) => (r >= 1.05 ? [r < 1.5 ? 0.5 : 0.52, 0.53 + Math.max(0, 0.94 - r * 0.56) * 0.5, Math.min(0.94, r * 0.56), 0] : [0.5, r * 0.43 + 0.05, r * 0.86, 0])); prontoC = true; componi(); });

/* ---------- 9. Ordina ---------- */
const quale = $('#quale'); quale.innerHTML = TORTE.map((t, i) => `<option value="${i}">${t.voce}</option>`).join('') + '<option value="tua">la torta che ho composto</option>';
quale.addEventListener('change', () => { stato.tua = quale.value === 'tua'; if (!stato.tua) stato.ultima = +quale.value; segnaScelta(); }); $('#questa').addEventListener('click', () => { stato.tua = true; segnaScelta(); });
$('#quante').addEventListener('change', (e) => { const n = clamp(Math.round(+e.target.value) || 18, 4, 80); conta(n); });
let versoOrdina, prontoO = false, firmaO = '';
function segnaScelta() {
  quale.value = stato.tua ? 'tua' : stato.ultima; const sez = $('#ordina'), t = TORTE[stato.ultima], firma = stato.tua ? 'tua' + [stato.piani, stato.crema, sopra().id] : t.id; const veste = (f, i) => { sez.style.setProperty('--fondo', f); sez.style.setProperty('--inchiostro-qui', i); setTimeout(tono, 700); };
  if (!prontoO || firma === firmaO) { if (!prontoO) veste(stato.tua ? crema().f : t.fondo, stato.tua ? crema().i : t.ink); return; } firmaO = firma;
  if (stato.tua) prepara().then((p) => { if (firma !== firmaO) return; versoOrdina.mostra(p.im, { foto: false, fondo: p.fondo }); veste(p.hex, p.ink); const r = $('.riserva', sez); if (!versoOrdina.q.ok) { r.src = figura(sopra().foto, stato.crema); r.classList.add('figura'); } });
  else immagine(foto(M + t.id)).then((im) => { if (firma !== firmaO) return; versoOrdina.mostra(im, { foto: true, fondo: rgb(t.fondo) }); veste(t.fondo, t.ink); if (!versoOrdina.q.ok) { $('.riserva', sez).src = M + t.id + '.webp'; $('.riserva', sez).classList.remove('figura'); } });
}
quandoVicino($('#ordina'), () => { versoOrdina = new Versatoio($('#scelta'), (r, s) => { if (r >= 1.05) { const alto = Math.min(0.96, r * 0.5); return [0.735, 1.01 - alto / 2, alto, 0]; } const alto = r / (16 / 9) / 0.62; return [0.5, 1.005 - alto / 2, alto, 0]; }, (r) => (r >= 1.05 ? [0.76, 0.56, 0.9, 0] : [0.5, 1 - r * 0.46, r * 0.92, 0])); prontoO = true; segnaScelta(); });
{ const d = new Date(Date.now() + 8 * 864e5), iso = (x) => new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), g = $('#giorno'); g.min = iso(new Date(Date.now() + 7 * 864e5)); while (d.getDay() !== 6) d.setDate(d.getDate() + 1); g.value = iso(d); }
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), g = $('#giorno'), ok = m.value.trim() && m.checkValidity(), ok2 = g.value && g.checkValidity(); m.setAttribute('aria-invalid', !ok); g.setAttribute('aria-invalid', !ok2); $('#esito').textContent = !ok2 ? 'Scegli un giorno fra almeno una settimana.' : !ok ? 'Controlla l’indirizzo email.' : 'È una prova: non abbiamo inviato né salvato niente.'; if (!ok2) g.focus(); else if (!ok) m.focus(); });

/* ---------- testata: la tinta segue quello che ha sotto ---------- */
/* Scendendo si toglie di mezzo, salendo torna. Nelle scene ferme resta, tranne sul computer davanti alla fetta: lì le fragole arrivano in cima. */
const testata = $('.testa'), auto = $('.auto'); let yPrima = scrollY;
function mostraTestata() { const y = scrollY, d = y - yPrima; if (Math.abs(d) < 6) return; yPrima = y; const piena = [cima, stretto() && $('#fetta')].some((s) => { if (!s) return false; const r = s.getBoundingClientRect(); return r.top <= 4 && r.bottom >= innerHeight - 4; }); testata.classList.toggle('via', d > 0 && !piena && !html.classList.contains('aperto')); }
testata.addEventListener('focusin', () => testata.classList.remove('via'));
const zone = $$('main > section:not(#cima)').concat($('footer'));
function tono() {
  const y = Math.min(44, innerHeight * 0.05); let t = '#fbf4ff', b = cima.getBoundingClientRect();
  if (b.bottom > y) { const sotto = (i) => (i >= N ? '#fbf4ff' : TORTE[i].ink); t = sotto(passo); if (adesso && bordo(adesso, rq * 0.5) * H > y) t = sotto(passo + 1); }
  else for (const z of zone) { const r = z.getBoundingClientRect(); if (r.top <= y && r.bottom > y) t = z.querySelector(':scope > .orlo[data-base]') && y - r.top < (innerWidth < 761 ? 44 : 70) ? '#fff3ee' : z.id === 'scatola' && auto.getBoundingClientRect().top < y ? '#fbf4ff' : getComputedStyle(z).color; }
  html.style.setProperty('--inchiostro', t); const v = $$('.testa nav a'), qui = b.bottom > innerHeight * 0.5 ? (passo >= N ? '#glassa' : passo > 0 ? '#torte' : '') : '#' + (zone.find((z) => { const r = z.getBoundingClientRect(); return r.top <= innerHeight * 0.5 && r.bottom > innerHeight * 0.5; })?.id || ''); v.forEach((a) => a.toggleAttribute('aria-current', a.hash === qui));
}
addEventListener('scroll', () => { mostraTestata(); tono(); }, { passive: true });
const apriMenu = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apriMenu.setAttribute('aria-expanded', false); apriMenu.textContent = 'Menu'; };
apriMenu.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apriMenu.setAttribute('aria-expanded', si); apriMenu.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });

/* ---------- avvio ---------- */
let largoPrima = innerWidth; addEventListener('resize', () => { if (telefono && innerWidth === largoPrima) return; largoPrima = innerWidth; impagina(); scrivi(); carica(Math.min(passo, N - 1)).then(() => { regia(pTorte.progress); tutte(); }); });
tela.addEventListener('webglcontextrestored', () => { attese.clear(); torte.forEach((t) => { t.tex = null; }); setTimeout(() => { q.texture('T', scritta); if (glassa.attuale) q.texture('S', glassa); carica(0).then(() => { regia(pTorte.progress); tutte(); }); }, 50); });
/** Carica le torte una alla volta, sempre prima quella che si sta guardando e la successiva. */
let inCorso = false; async function tutte() { if (inCorso || !q.ok) return; inCorso = true; for (;;) { const i = [0, 1, -1, 2, -2, 3, 4, 5, -3, -4, -5].map((d) => Math.min(passo, N - 1) + d).find((k) => torte[k] && !torte[k].tex && !torte[k].manca); if (i === undefined) break; try { await carica(i); if (!torte[i].tex) { await new Promise((ok) => setTimeout(ok, 120)); } } catch { torte[i].manca = true; console.error('foto mancante', TORTE[i].id); } if (i === passo || i === passo + 1) regia(pTorte.progress); } inCorso = false; }
impagina(); conta(18); segnaScelta(); pronto = true; regia(pTorte.progress);
await avvia([carica(Math.min(passo, N - 1)), document.fonts.load('400 100px Tondo').then(scrivi), document.fonts.load('500 20px Afacad')], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
regia(pTorte.progress); tela.classList.add('viva'); tutte(); tono();
