// Colatura: regia. Traccia del puntatore, gocce, marea fra le schermate, navigazione.
import { creaInchiostro, NODI, GOCCE } from './inchiostro.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const radice = document.documentElement, tela = $('#gl'), quadri = $$('.quadro');
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), colMouse = matchMedia('(hover: hover) and (pointer: fine)');
const limita = (v, a, b) => Math.min(b, Math.max(a, v)), liscio = (a, b, v) => { v = limita((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const caso = (a, b) => a + Math.random() * (b - a);

/* ---------- colori: per ogni schermata una fila di tinte (ombra, pieno, luce) ---------- */
const FERMI = [0, .14, .27, .44, .58, .72, .86, 1];
const TAVOLOZZE = [
  ['00012e 0a37e6 3f9dff', '07003c 3d2fe0 8a7dff', '2a0040 9a1fc0 d86bf0', '4a0030 f5058c ff6ec0', '4a0010 ff0f55 ff7f90', '3f0600 f53a08 ff8a5a', '4a1200 ff7a00 ffb347', '4a2400 ffa800 ffd65a'],
  ['001a2e 0057b8 4fb4ff', '00222f 0083b5 58d3ff', '002a2c 00a3a3 5cf0e4', '00301e 00b377 6ff5bd', '062f00 2cb52c a0f58a', '1a4000 86cf00 d6fa78', '5a3400 f2c200 ffef80', '5a2600 ffa600 ffdc7a'],
  ['1c0036 6a1fd6 b48aff', '2a0038 a01fd0 e08aff', '3a0030 d61a9a ff86d2', '44001c f2125a ff8aa6', '460008 ff2a2a ff9a86', '441000 ff5a1a ffb086', '3e1c00 ff8c2e ffcb94', '3a2200 ffb867 ffe6c4'],
];
function dipingiTavolozze() {
  const lin = (h) => [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const d = new Uint8Array(64 * 192 * 4);
  TAVOLOZZE.forEach((righe, n) => {
    const voci = righe.map((r) => r.split(' ').map(lin));
    for (let x = 0; x < 64; x++) {
      const h = x / 63; let i = 0; while (i < 6 && h > FERMI[i + 1]) i++;
      const k = (h - FERMI[i]) / (FERMI[i + 1] - FERMI[i]), [ombra, pieno, luce] = [0, 1, 2].map((j) => mix(voci[i][j], voci[i + 1][j], k));
      for (let y = 0; y < 64; y++) {
        const l = y / 63, buio = liscio(0, .22, l); // sotto c'è il nero, poi l'ombra colorata, il colore pieno, la luce
        const c = l < .62 ? mix(ombra, pieno, (l / .62) ** 1.15).map((v) => v * buio) : mix(pieno, luce, ((l - .62) / .38) ** 1.4);
        const o = ((n * 64 + y) * 64 + x) * 4; for (let j = 0; j < 3; j++) d[o + j] = 255 * c[j] ** (1 / 2.2); d[o + 3] = 255;
      }
    }
  });
  return d;
}

/* ---------- misure ---------- */
let motore = null, W = 1920, H = 1080, u = 1, dpr = 1, fascia = 1; // W, H in unità del riferimento; u: pixel CSS per unità
try { motore = creaInchiostro(tela, dipingiTavolozze()); } catch (e) { console.warn('Colatura: niente liquido,', e.message); }
const foglio = document.createElement('canvas'), penna = foglio.getContext('2d');

function misura() {
  const w = tela.clientWidth || innerWidth, h = tela.clientHeight || innerHeight, inPiedi = innerWidth / innerHeight <= .8;
  u = inPiedi ? limita(w / 1100, .46, 1) : Math.max(Math.min(w / 1920, innerHeight / 760), .42);
  W = w / u; H = h / u;
  dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.9e6 / (w * h))) * fascia;
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if (tela.width !== cw || tela.height !== ch) { tela.width = cw; tela.height = ch; }
  scriviParole(); daRifare = true;
}
// le lettere bianche nascono dalle stesse lettere della pagina: una parola per canale di colore
function scriviParole() {
  if (!motore) return;
  foglio.width = tela.width; foglio.height = tela.height;
  const base = $('.scena').getBoundingClientRect(), k = tela.width / tela.clientWidth;
  penna.fillStyle = '#000'; penna.fillRect(0, 0, foglio.width, foglio.height);
  penna.globalCompositeOperation = 'lighter'; penna.textBaseline = 'alphabetic'; penna.fontKerning = 'none';
  quadri.forEach((q, n) => {
    const parola = q.querySelector('.parola'); penna.fillStyle = ['#f00', '#0f0', '#00f'][n];
    penna.font = `900 ${parseFloat(getComputedStyle(parola).fontSize) * k}px Inter, "Helvetica Neue", Arial, sans-serif`;
    const alto = penna.measureText('H').fontBoundingBoxAscent;
    for (const l of parola.querySelectorAll('i')) { const r = l.getBoundingClientRect(); penna.fillText(l.textContent, (r.left - base.left) * k, (r.top - base.top) * k + alto); }
  });
  penna.globalCompositeOperation = 'source-over';
  motore.parole(foglio);
}

/* ---------- traccia: i punti dove è passato il puntatore ---------- */
const VITA = .62, VITA_OMBRA = .84, K = 15;
const storia = []; let forza = 0, ultimo = null, daRifare = true, strada = 0;
const punta = { x: -999, y: -999, vista: 0 }, vel = { x: 0, y: 0 }, lettere = { x: 0, y: 0 };
function segna(x, y, ora, capo = false) {
  const p = storia[storia.length - 1];
  if (!p || capo || ora - p.t > .25) { capo = true; forza = .25; }
  else {
    const d = Math.hypot(x - p.x, y - p.y), dt = Math.max(ora - p.t, .004); if (d < 1.5) return;
    const v = d / dt, a = 1 - Math.exp(-dt / .055); forza += ((.3 + .7 * liscio(0, 520, v)) * (1 + .34 * (1 - liscio(1000, 2900, v))) - forza) * a; // piano si allarga, veloce si stira
    const b = 1 - Math.exp(-dt / .04); vel.x += ((x - p.x) / dt - vel.x) * b; vel.y += ((y - p.y) / dt - vel.y) * b;
    strada += d; if (strada > 520 && v > 800) { strada = caso(-300, 220); stacca(p, v); }
  }
  storia.push({ x, y, t: ora, f: forza, capo }); ultimo = ora;
}
const raggio = (eta) => 112 * (1 - .2 * limita(eta / .5, 0, 1)) * (.86 + .14 * limita(eta / .066, 0, 1)) - 70 * liscio(.46, .7, eta);
const nodi = new Float32Array(NODI * 4), etaNodi = new Float32Array(NODI);
function componi(ora) {
  while (storia.length && ora - storia[0].t > VITA_OMBRA) { storia.shift(); if (storia[0]) storia[0].capo = true; }
  let lunga = 0; for (let i = 1; i < storia.length; i++) if (!storia[i].capo) lunga += Math.hypot(storia[i].x - storia[i - 1].x, storia[i].y - storia[i - 1].y);
  const passo = Math.max(14, lunga / (NODI - 14)), stringi = K * Math.log(Math.max(1, 97 / passo));
  let n = 0, avanzo = 0;
  const metti = (x, y, eta, f, stacco) => {
    if (n >= NODI) return; const o = n * 4; etaNodi[n++] = eta; nodi[o] = x; nodi[o + 1] = y;
    nodi[o + 2] = raggio(eta) * f - stringi - (1 - f) * 20; nodi[o + 3] = raggio(eta * VITA / VITA_OMBRA) * f - stringi - (1 - f) * 20 + (stacco ? 1000 : 0);
  };
  for (let i = storia.length - 1; i >= 0; i--) {
    const b = storia[i], fine = i === storia.length - 1 || storia[i + 1].capo;
    if (fine) { metti(b.x, b.y, ora - b.t, b.f, true); metti(b.x + .5, b.y, ora - b.t, b.f, false); avanzo = 0; }
    if (b.capo || !i) continue;
    const a = storia[i - 1], d = Math.hypot(a.x - b.x, a.y - b.y); let s = passo - avanzo;
    for (; s <= d; s += passo) { const k = s / d; metti(b.x + (a.x - b.x) * k, b.y + (a.y - b.y) * k, ora - b.t + (b.t - a.t) * k, b.f + (a.f - b.f) * k, false); }
    avanzo = d - (s - passo);
  }
  return n;
}

/* ---------- gocce che si staccano dal nastro e scivolano ---------- */
const gocce = [], vGocce = new Float32Array(GOCCE * 4), vGiro = new Float32Array(GOCCE * 4);
function stacca(p, v) {
  if (gocce.length >= 11 || quieto.matches) return;
  const l = Math.hypot(vel.x, vel.y) || 1, lato = Math.random() < .5 ? -1 : 1, via = caso(78, 135) * lato, r = caso(24, 52);
  gocce.push({ x: p.x - vel.y / l * via + caso(-30, 30), y: p.y + vel.x / l * via + caso(-30, 30), vx: vel.x * .035, vy: vel.y * .02 + caso(4, 22), giu: caso(18, 74),
    a: r * caso(1.05, 1.75), b: r * caso(.66, .95), g: Math.atan2(vel.y, vel.x) + caso(-.7, .7), w: caso(-.5, .5), c: caso(-.35, .35), t: 0, vita: caso(3.4, 5) });
}
function muoviGocce(dt) {
  let n = 0;
  for (let i = gocce.length - 1; i >= 0; i--) {
    const g = gocce[i]; g.t += dt; if (g.t > g.vita || g.y > H + 120) { gocce.splice(i, 1); continue; }
    const f = Math.exp(-dt * 1.6); g.vx *= f; g.vy += (g.giu - g.vy) * (1 - f); g.x += g.vx * dt; g.y += g.vy * dt; g.g += g.w * dt;
  }
  for (const g of gocce) {
    const s = liscio(0, .22, g.t) * (1 - (g.t / g.vita) ** 1.7), o = n++ * 4; if (n > GOCCE) break;
    vGocce[o] = g.x; vGocce[o + 1] = g.y; vGocce[o + 2] = Math.max(g.a * s, 1); vGocce[o + 3] = Math.max(g.b * s, 1);
    vGiro[o] = Math.cos(g.g); vGiro[o + 1] = Math.sin(g.g); vGiro[o + 2] = g.c;
  }
  return Math.min(n, GOCCE);
}

/* ---------- puntatore, dito, pilota automatico ---------- */
const adesso = () => performance.now() / 1000; let giocato = 0, dito = null, pilota = null;
const inUnita = (e) => [e.clientX / u, e.clientY / u];
function mano(e) { giocato = adesso(); pilota = null; return inUnita(e); }
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const ora = adesso(), punti = e.getCoalescedEvents?.() || []; const capo = punta.vista < .01 || !!pilota; mano(e);
  if (punti.length > 1) { const t0 = Math.max(ultimo ?? ora - .016, ora - .04); punti.forEach((p, i) => { const [x, y] = inUnita(p); segna(x, y, t0 + (ora - t0) * (i + 1) / punti.length, capo && !i); }); }
  else { const [x, y] = inUnita(e); segna(x, y, ora, capo); }
  [punta.x, punta.y] = inUnita(e); punta.vista = 1; daRifare = true;
}, { passive: true });
document.addEventListener('pointerleave', () => { punta.vista = 0; daRifare = true; });
// mentre la pagina scorre il browser manda pochi punti: tra uno e l'altro il dito si ricava dallo scorrimento
addEventListener('touchstart', (e) => { const [x, y] = mano(e.touches[0]); punta.vista = 0; dito = { x, y, s: scrollY }; segna(x, y, adesso(), true); }, { passive: true });
addEventListener('touchmove', (e) => { const [x, y] = mano(e.touches[0]); dito = { x, y, s: scrollY }; segna(x, y, adesso()); }, { passive: true });
for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { dito = null; giocato = adesso(); }, { passive: true });

// finché nessuno tocca niente, una mano invisibile scrive sulla parola e poi si riposa
function guida(ora) {
  if (quieto.matches || document.hidden || !motore?.pronto(0)) return;
  if (!pilota) { if (ora - giocato < (giocato ? 7 : 0)) return; pilota = { t0: ora + (giocato ? 0 : .35), giro: 0, seme: caso(0, 6) }; }
  const t = ora - pilota.t0, DURA = 3.1, POSA = 1.5; if (t < 0) return;
  const giro = Math.floor(t / (DURA + POSA)), k = (t - giro * (DURA + POSA)) / DURA; if (k > 1) { pilota.giro = -1; return; }
  const capo = pilota.giro !== giro; pilota.giro = giro;
  const e = k - Math.sin(k * Math.PI * 2) * .06, verso = giro % 2 ? -1 : 1, inPiedi = H > W * 1.25;
  const onda = Math.sin(e * Math.PI * (inPiedi ? 5 : 4.6) + pilota.seme + giro) , lungo = -.62 + 1.24 * e;
  const [x, y] = inPiedi ? [W * (.5 + onda * .36), H * (.56 + lungo * .62 * verso)] : [W * (.5 + lungo * .84 * verso), H * .5 + onda * Math.min(H * .33, 330)];
  segna(x, y, ora, capo);
}

/* ---------- schermate e marea ---------- */
const scena = { q: 0 }; let viva = 0, corsa = null;
const bagnabili = $$('.testo, .marchio, .menu, .sfoglia, .aiuto');
function accendi(n) {
  if (n === viva) return; viva = n;
  quadri.forEach((q, i) => q.classList.toggle('viva', i === n));
  $$('.menu a').forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
function marea() {
  const da = Math.min(Math.floor(scena.q), quadri.length - 2), f = scena.q - da, salto = quieto.matches || !motore?.pronto(da) || !motore.pronto(da + 1);
  accendi(f < .5 ? da : da + 1);
  let m = [0, 1, 0], passa = f < .5 ? 0 : 1, sopra = () => false;
  if (!salto && f > .1 && f < .9) {
    const L = 190, sale = f < .5, k = sale ? liscio(.1, .42, f) : liscio(.58, .9, f), livello = (H + L) - (H + 2 * L) * k;
    m = [livello, sale ? 1 : -1, 1]; passa = liscio(.4, .6, f); sopra = (y) => (sale ? y > livello : y < livello);
  }
  for (const b of bagnabili) b.classList.toggle('bagnato', m[2] > 0 && sopra(b.centro));
  return { da, a: da + 1, passa, marea: m };
}
const traguardo = (n) => (document.documentElement.scrollHeight - innerHeight) * n / (quadri.length - 1);
function vai(n) {
  n = limita(n, 0, quadri.length - 1); corsa?.kill(); if (quieto.matches) return scrollTo(0, traguardo(n));
  const s = { y: scrollY }, passi = Math.max(1, Math.abs(n - s.y / traguardo(1)));
  corsa = gsap.to(s, { y: traguardo(n), duration: 1.25 + .75 * passi, ease: 'sine.inOut', onUpdate: () => scrollTo(0, s.y), onComplete: () => { corsa = null; } });
}
for (const n of ['wheel', 'touchstart']) addEventListener(n, () => { corsa?.kill(); corsa = null; }, { passive: true });
$$('[data-vai]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); vai(+a.dataset.vai); }));
$('.sfoglia').addEventListener('click', () => vai((viva + 1) % quadri.length));
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (d) { e.preventDefault(); if (!corsa) vai(viva + d); }
});
gsap.timeline({ scrollTrigger: { trigger: '.pista', start: 'top top', end: 'bottom bottom', scrub: quieto.matches ? true : .45,
  snap: { snapTo: 1 / (quadri.length - 1), inertia: false, duration: { min: 1.4, max: 2 }, delay: .1, ease: 'sine.inOut' } } })
  .to(scena, { q: quadri.length - 1, ease: 'none', duration: 1, onUpdate: () => { daRifare = true; } });

/* ---------- immagini dell'inchiostro ---------- */
async function carica(n) {
  await Promise.all([['luce', 'luce'], ['col', 'tinta'], ['moto', 'moto']].map(async ([tipo, nome]) => {
    const r = await fetch(`media/${nome}-${n + 1}.webp`); if (!r.ok) throw new Error(r.url);
    const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); motore.immagine(n, tipo, b); b.close();
  }));
  daRifare = true;
}

/* ---------- ciclo ---------- */
let prima = adesso(), lenti = 0, contati = 0, tempo = 0;
function giro() {
  const ora = adesso(), dt = Math.min(ora - prima, .1); prima = ora;
  if (!motore || motore.gl.isContextLost() || !motore.pronto(0) || document.hidden) return;
  if (dito && Math.abs(scrollY - dito.s) > 1) { giocato = ora; segna(dito.x, dito.y - (scrollY - dito.s) / u, ora); }
  if (!dito) guida(ora);
  if (!quieto.matches) tempo += dt;
  const freno = Math.exp(-dt / .09); if (ora - (ultimo ?? 0) > .05) { vel.x *= freno; vel.y *= freno; }
  const segue = 1 - Math.exp(-dt * 6.5), fx = quieto.matches ? 0 : 17 * Math.tanh(vel.x / 1900), fy = quieto.matches ? 0 : 6 * Math.tanh(vel.y / 1900) - 3 * liscio(0, 900, Math.hypot(vel.x, vel.y));
  lettere.x += (fx - lettere.x) * segue; lettere.y += (fy - lettere.y) * segue;
  const n = componi(ora), g = muoviGocce(dt), m = marea();
  const attivo = n > 0 || g > 0 || m.marea[2] > 0;
  if (!attivo && !daRifare) return; // niente di bagnato: la scheda grafica riposa
  daRifare = attivo;
  // l'immagine copre sempre la finestra; in piedi è girata, così i colori vanno dall'alto in basso
  const girata = H > W, lato = 1920 / 1418, [lw, lh] = girata ? [H, W] : [W, H], iw = Math.max(lw, lh * lato) * 1.04;
  motore.disegna({ u: 1 / (u * tela.width / tela.clientWidth), W, H, t: tempo, nodi, eta: etaNodi, n, gocce: vGocce, giro: vGiro, g, riduci: Math.max(2, Math.round(Math.sqrt(tela.width * tela.height / 15e4))),
    ...m, lettere: [lettere.x, lettere.y], punta: [punta.x, punta.y], raggio: punta.vista && colMouse.matches ? 9.5 : -99, formato: [iw, iw / lato], girata });
  // se i fotogrammi arrivano tardi si scende di una fascia di risoluzione
  if (dt < .09) { lenti += dt > .024 ? 1 : 0; if (++contati >= 50) { if (lenti > 28 && fascia > .5) { fascia = Math.max(.5, fascia * .8); misura(); } contati = lenti = 0; } }
}

async function parti() {
  if (!motore) { radice.classList.add('asciutto'); gsap.ticker.add(marea); return; }
  await Promise.all([document.fonts.load('900 100px Inter', 'COLATURBSIV'), document.fonts.load('400 16px Inter')]).catch(() => {});
  misura(); posa(); prime = forma();
  const meta = quadri.findIndex((q) => q.id && '#' + q.id === location.hash); if (meta > 0) scrollTo(0, traguardo(meta)); // link diretto a una schermata
  try { await carica(0); } catch (e) { console.warn('Colatura: inchiostro non caricato,', e.message); radice.classList.add('asciutto'); return; }
  radice.classList.add('liquido'); gsap.ticker.add(giro); gsap.ticker.lagSmoothing(0);
  carica(1).then(() => carica(2)).catch((e) => console.warn('Colatura: schermata senza colori,', e.message));
}
const posa = () => { for (const b of bagnabili) { const r = b.getBoundingClientRect(); b.centro = (r.top + r.height / 2) / u; } };
// sul telefono la barra del browser cambia solo l'altezza visibile: la tela resta com'è e non si tocca niente
let attesa = 0, prime = '';
const forma = () => [tela.clientWidth, tela.clientHeight, $('.scena').clientHeight, devicePixelRatio].join();
addEventListener('resize', () => { clearTimeout(attesa); attesa = setTimeout(() => { const f = forma(); if (f === prime) return; prime = f; if (motore) misura(); posa(); }, 120); });
tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); radice.classList.remove('liquido'); });
tela.addEventListener('webglcontextrestored', async () => { motore.ripristina(); misura(); await carica(0); radice.classList.add('liquido'); await carica(1); await carica(2); });
parti();
