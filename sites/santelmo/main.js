// Pirotecnica Santelmo: regia della pagina. Lo scroll brucia la miccia e muove la camera, il tocco lancia, lo spettacolo si compone a mano.
import { THREE, gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion, isMobile, loadTexture } from './_shared/engine/core.js';
import { creaCielo, TIPI, COL, inviluppo } from './fuochi.js';
import { pulisci } from './lettere.js';
import { preparaSuoni, suonoLancio, suonoScoppio, suonoCrepita } from './suono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const parametri = new URLSearchParams(location.search), MANUALE = parametri.get('clock') === 'manual';
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const dolce = (t) => { t = lim(t); return t * t * (3 - 2 * t); }, tratto = (v, a, b) => lim((v - a) / (b - a));
const root = document.documentElement;

// ---------- schede dei sette colpi ----------
const TESTI = [
  'La sfera piena, il fuoco più classico. Mentre si apre cambia colore. Va bene in ogni momento dello spettacolo.',
  'Rami d’oro che scendono piano fino all’acqua. È lento e romantico: adatto ai matrimoni.',
  'Pochi bracci larghi, come la chioma di una palma. Riempie il cielo con un colpo solo.',
  'Ogni stella vola dritta e poi si divide in quattro. Dà ritmo, ideale a tempo di musica.',
  'Cerchi di colori diversi, uno dentro l’altro. Si riconoscono anche da molto lontano.',
  'Una riga di luce che cade come una tenda. Si usa lungo un molo, un ponte o una facciata.',
  'Gira a terra o su un palo e lancia scintille tutto intorno. È il fuoco delle feste di paese.',
];
const LARGO = isMobile ? 350 : 560, X = (s) => ((s + 1.3) / 9.2) * LARGO; // la stessa scala per tutti: le durate si confrontano
const schede = TESTI.map((testo, k) => {
  const T = TIPI[k], el = document.createElement('article'); el.className = 'scheda';
  const pt = []; for (let i = 0; i <= 80; i++) { const a = (i / 80) * T.dur; pt.push(`${X(a).toFixed(1)},${(52 - Math.pow(Math.min(1, inviluppo(k, a, 3) / 1), 0.7) * 44).toFixed(1)}`); }
  const corpo = `M${X(0)},52 L${pt.join(' ')} L${X(T.dur)},52 Z` + (T.sale ? ` M${X(-T.sale)},52 L${X(-0.18)},46 L${X(-0.18)},52 Z` : '');
  el.innerHTML = `<h3 aria-label="${T.nome}">${[...T.nome].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('')}</h3><p>${testo}</p>
    <svg viewBox="0 0 ${LARGO} 74" preserveAspectRatio="xMinYMid meet" role="img" aria-label="Durata: ${T.dur.toFixed(1).replace('.', ',')} secondi"><clipPath id="c${k}"><rect x="0" y="0" width="0" height="60"/></clipPath>
    <line class="asse" x1="0" x2="${LARGO}" y1="52.500" y2="52.500"/><path class="corpo" d="${corpo}"/><path class="fatto" d="${corpo}" clip-path="url(#c${k})"/><line class="ago" y1="2" y2="60" x1="0" x2="0"/></svg>`;
  const svg = $('svg', el);
  svg.insertAdjacentHTML('beforeend', `${T.sale ? `<text x="${X(-T.sale)}" y="71">${isMobile ? '' : 'salita'}</text>` : ''}<text x="${X(0)}" y="71">scoppio</text><text x="${X(T.dur)}" y="71" text-anchor="middle">buio</text><text class="ora" x="0" y="14"></text>`);
  if (!T.sale) svg.querySelectorAll('text')[0].textContent = 'accensione';
  $('.schede').append(el);
  return { el, rect: $('rect', el), ago: $('.ago', el), ora: $('.ora', el) };
});

// ---------- partitura ----------
const PASSI = 12, NOMI = TIPI.slice(0, 7).map((t) => t.nome);
const PREDEFINITA = ['100100100001', '000010000010', '001000010000', '010000101000', '000101000100', '000000010000', '100000000000'];
let spartito = PREDEFINITA.map((r) => [...r].map(Number));
const codifica = () => spartito.map((r) => parseInt(r.join(''), 2).toString(16).padStart(3, '0')).join('');
function decodifica(h) {
  const m = /p=([0-9a-f]{21})/.exec(h || ''); if (!m) return false;
  spartito = Array.from({ length: 7 }, (_, i) => [...parseInt(m[1].slice(i * 3, i * 3 + 3), 16).toString(2).padStart(PASSI, '0')].map(Number)); return true;
}
const daLink = decodifica(location.hash);
const griglia = $('.griglia'), celle = [];
griglia.insertAdjacentHTML('beforeend', '<div class="angolo">secondi</div>' + Array.from({ length: PASSI }, (_, i) => `<div class="ora">${i + 1}</div>`).join(''));
for (let k = 0; k < 7; k++) {
  griglia.insertAdjacentHTML('beforeend', `<div class="tipo"><svg aria-hidden="true"><use href="#k${k}"/></svg>${NOMI[k]}</div>`);
  celle[k] = [];
  for (let i = 0; i < PASSI; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cella'; b.tabIndex = k || i ? -1 : 0;
    b.setAttribute('aria-label', `${NOMI[k]}, secondo ${i + 1}`); b.innerHTML = `<svg aria-hidden="true"><use href="#k${k}"/></svg>`;
    b.addEventListener('click', () => { spartito[k][i] ^= 1; dipingi(true); if (spartito[k][i]) assaggio(k, i); });
    b.addEventListener('keydown', (e) => {
      const v = isMobile, d = { ArrowRight: v ? [1, 0] : [0, 1], ArrowLeft: v ? [-1, 0] : [0, -1], ArrowDown: v ? [0, 1] : [1, 0], ArrowUp: v ? [0, -1] : [-1, 0] }[e.key]; if (!d) return;
      e.preventDefault(); const n = celle[lim(k + d[0], 0, 6)][lim(i + d[1], 0, PASSI - 1)]; b.tabIndex = -1; n.tabIndex = 0; n.focus();
    });
    celle[k][i] = b; griglia.append(b);
  }
}
function dipingi(salva) {
  let n = 0; celle.forEach((r, k) => r.forEach((b, i) => { b.setAttribute('aria-pressed', String(!!spartito[k][i])); n += spartito[k][i]; }));
  $('.foglio__conta').textContent = n === 0 ? 'Nessun fuoco: parte solo il finale' : n === 1 ? '1 fuoco' : `${n} fuochi`;
  if (salva) history.replaceState(null, '', `${location.pathname}${location.search}#p=${codifica()}`);
}
dipingi();
$('#svuota').addEventListener('click', () => { spartito = spartito.map((r) => r.map(() => 0)); dipingi(true); });
$('#mescola').addEventListener('click', () => {
  spartito = spartito.map((r) => r.map(() => 0));
  for (let i = 0; i < PASSI; i++) { spartito[Math.floor(Math.random() * 5)][i] = 1; if (Math.random() < 0.35) spartito[Math.floor(Math.random() * 5)][i] = 1; }
  spartito[5][3 + Math.floor(Math.random() * 6)] = 1; spartito[6][Math.floor(Math.random() * 3)] = 1; dipingi(true);
});
$('#copia').addEventListener('click', async (e) => {
  const b = e.currentTarget; dipingi(true); let ok = true;
  try { await navigator.clipboard.writeText(location.href); } catch { ok = false; }
  b.textContent = ok ? 'Copiato' : 'È nella barra degli indirizzi'; setTimeout(() => { b.textContent = 'Copia il link'; }, 2200);
});

// ---------- scroll ----------
const lenis = MANUALE ? null : smoothScroll();
const vaiA = (el, o = {}) => { const y = typeof el === 'number' ? el : el.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y, { duration: 1.6, ...o }); else scrollTo(0, y); };
const NOMI_SEZ = ['inizio', 'servizi', 'fuochi', 'cielo', 'scritta', 'laboratorio', 'componi', 'spettacolo', 'come-funziona', 'contatti'];
const SEZ = NOMI_SEZ.map((id) => $('#' + id)); const [INI, SER, FUO, CIE, SCR, LAB, COM, SPE, COME, CON] = NOMI_SEZ.keys();
let box = [], carte = [], VH = innerHeight;
const pesa = () => { VH = innerHeight; const m = (e) => { const r = e.getBoundingClientRect(); return { a: r.top + scrollY, h: r.height }; }; box = SEZ.map(m); carte = [$('.foglio'), $('.come')].map(m); };
const avanza = (i, y) => lim((y - box[i].a) / Math.max(1, box[i].h - VH)); // 0..1 sulla parte ferma di una sezione
const punto = (i, p) => { pesa(); return box[i].a + (box[i].h - VH) * p; };
gsap.to('.mani img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.mani', start: 'top top', end: 'bottom top', scrub: true } });

// ---------- come funziona: la miccia unisce i quattro passi e brucia con lo scroll ----------
{
  const via = $('.come__via'), svg = $('svg', via), p = $('path', svg), i = $('i', via), W = 1200, H = 60, onda = (u) => 30 + Math.sin(u * 19) * 13 * (0.6 + 0.4 * Math.sin(u * 5));
  const pt = Array.from({ length: 121 }, (_, k) => [(k / 120) * W, onda(k / 120)]); const v = isMobile;
  svg.setAttribute('viewBox', v ? `0 0 ${H} ${W}` : `0 0 ${W} ${H}`); p.setAttribute('d', 'M' + pt.map(([a, b]) => (v ? `${b.toFixed(1)},${a.toFixed(1)}` : `${a.toFixed(1)},${b.toFixed(1)}`)).join('L'));
  const passi = $$('.come li'), cose = $$('.come__cose img'), agg = (q) => { const c = `${(q * 100).toFixed(2)}%`; svg.style.clipPath = v ? `inset(${c} -20px 0 -20px)` : `inset(-20px 0 -20px ${c})`; i.style[v ? 'top' : 'left'] = c; i.style[v ? 'left' : 'top'] = `${(onda(q) / H) * 100}%`; i.style.opacity = q > 0.001 && q < 0.995 ? 1 : 0; passi.forEach((l, k) => { const on = q > (k + (v ? 0.1 : 0.12)) / 4; l.classList.toggle('on', on); cose[k].classList.toggle('on', on); }); };
  agg(0); if (reducedMotion) { agg(0); [...passi, ...cose].forEach((l) => l.classList.add('on')); } else ScrollTrigger.create({ trigger: '.come', start: 'top 60%', end: 'bottom 85%', scrub: true, onUpdate: (s) => agg(s.progress) });
}

// ---------- modulo dimostrativo ----------
let festa = () => {};
$('#richiesta').addEventListener('submit', (e) => {
  e.preventDefault(); const t = new FormData(e.target).get('tipo'), ok = $('.modulo__ok'); ok.hidden = false;
  ok.textContent = `${t}: la richiesta è pronta. Questo è un sito dimostrativo, quindi non è stato inviato nulla.`; festa(t);
});

let C = null; // il cielo, quando c'è
let assaggio = () => {};

// ---------- avvio ----------
const miccia = $('.miccia'), filo = $('.miccia__filo span');
let fatti = 0; const passi = [];
const conta = (p) => { passi.push(p); p.then(() => { fatti++; filo.style.transform = `translateX(${(fatti / passi.length - 1) * 100}%)`; }); return p; };
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
function apri() { root.classList.add('is-ready'); miccia.classList.add('via'); setTimeout(() => miccia.remove(), 1300); pesa(); ScrollTrigger.refresh(); }

async function avvia() {
  if (!webglAvailable()) { senza(); return; }
  const tex = conta(loadTexture('media/golfo.webp', { srgb: false })), tp = conta(loadTexture('media/platea.webp', { srgb: false }));
  const caratteri = conta(Promise.race([document.fonts ? Promise.all([document.fonts.load('400 40px Ultra'), document.fonts.load('600 18px "Sofia Sans Condensed"')]).catch(() => {}) : Promise.resolve(), attesa(3500)]));
  conta(attesa(500));
  const golfo = await tex, platea = await tp; await caratteri; // le etichette dei fuochi sono stampate con il carattere del marchio
  if (!golfo) { senza(); return; }
  try { C = creaCielo($('#gl'), { mobile: isMobile, golfo, platea }); } catch (e) { console.warn(e); senza(); return; }
  await Promise.all(passi);
  root.classList.add('col-gl'); regia(); apri();
  { const f = $('.mani img'); f.loading = 'eager'; if (f.decode) f.decode().catch(() => {}); }
  if (!MANUALE) preparaSuoni();
}
function senza() {
  noWebGLFallback(); miccia.remove(); $$('.mani img, .cornice img').forEach((i) => { i.loading = 'eager'; });
  // niente promesse che questo browser non può mantenere
  $('.colpi__t p').textContent = 'Ecco come si comportano, uno per uno.'; $('#prepara').setAttribute('href', '#contatti');
  schede.forEach((s) => s.el.classList.add('on')); $$('.servizio').forEach((s) => s.classList.add('on')); pesa(); ScrollTrigger.refresh();
}

function regia() {
  const { vista, S, ogg } = C;
  const stretto = () => S.asp < 0.9;
  // ---------- misura e qualità ----------
  const LIVELLI = [[1, 1], [0.85, 0.85], [0.7, 0.7], [0.56, 0.5]]; let liv = 0;
  const dpr0 = () => Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  const VISTA0 = { x: 0, z: 0, D: 200, y: 6, yaw: 0, sx: 0, sy: -0.16, platea: 0 };
  let lw = 0, lh = 0;
  function misura(forza) {
    const w = innerWidth, h = isMobile ? Math.max(innerHeight, $('#gl').clientHeight) : innerHeight;
    // la tastiera e la barra del browser cambiano solo l'altezza: il cielo non si ricostruisce
    if (!forza && isMobile && w === lw && Math.abs(h - lh) < 260) { pesa(); return; }
    const nuova = w !== lw || h !== lh; lw = w; lh = h; C.misura(w, h, dpr0() * LIVELLI[liv][0]); S.qualita = LIVELLI[liv][1]; pesa();
    if (nuova) {
      const salva = { ...vista }, metti = (sy) => () => { Object.assign(vista, VISTA0, { sy }); C.applicaVista(); };
      ogg.disponi({ daSchermo: C.daSchermo, vistaA: metti(stretto() ? 0 : -0.16), vistaB: metti(-0.6), asp: S.asp, TAN: C.TAN }); Object.assign(vista, salva); C.applicaVista();
      const PAL = (k, i) => TIPI[k].pal[i || 0];
      volo = ogg.cose.filter((c) => c.fuoco).map((c, i) => { const f = c.fuoco, k = f[0], gira = k === 6; return { k, t: f[3], c, i, pos: gira ? c.a : c.b, da: c.a, sale: gira ? 0 : 1.1, pal: k === 0 && f[4] ? TIPI[0].pal[1] : k === 6 && f[4] ? PAL(6, 2) : PAL(k), seme: 2.3 + i * 3.7, R: gira ? (c.R * 2.4) / S.scala : TIPI[k].R * f[5], dx: 0 }; });
    }
  }
  let volo = [];
  misura(true); addEventListener('resize', () => misura(false));

  // ---------- suoni ----------
  const pan = (p) => (p.un.uO.value.x / S.larghezza) * 1.6, lont = (p) => lim(0.35 - p.un.uO.value.z / 160);
  C.eventi.lancio = (p) => { if (!p.zitto) suonoLancio(pan(p), lont(p)); };
  C.eventi.scoppio = (p) => { if (p.k === 5 || p.k === 6 || p.k === 8) suonoCrepita(pan(p), lont(p)); else suonoScoppio(pan(p), lont(p), p.forza); };

  // ---------- fuochi del visitatore ----------
  const GIRO = [0, 1, 4, 2, 3, 6, 0, 2, 1, 4, 5, 3]; let giro = 0;
  const ritmo = reducedMotion ? 0.6 : 1;
  const centroCielo = (f = 0.5) => { const hy = 0.5 - vista.sy / 2; return C.daSchermo(0.5 + vista.sx / 2, hy * f, 0); };
  function scrivi(testo, o = {}) {
    C.sfuma(); // il cielo si libera, così i nomi si leggono
    C.applicaVista();
    const c = o.centro || centroCielo(o.f || 0.5), hy = 0.5 - vista.sy / 2;
    const alto = C.daSchermo(0.5, hy * 0.12).y - C.daSchermo(0.5, hy * 0.78).y;
    return C.lancia({ k: 7, pos: o.pos || c, centro: c, testo, forma: o.forma, largo: S.larghezza * (stretto() ? 0.84 : o.largo || 0.7), alto: alto * (o.forma ? 0.95 : 0.62), tenuta: o.tenuta || 3, pal: o.pal, ritmo, solo: true });
  }
  function lancio(px, py) {
    C.applicaVista();
    const hy = 0.5 - vista.sy / 2, y = Math.min(py, hy * 0.86);
    const k = GIRO[giro++ % GIRO.length], z = (Math.random() - 0.5) * 40, pos = C.daSchermo(px, y, z);
    if (k === 5) { pos.x = vista.x; pos.y = Math.max(34, Math.min(pos.y, 52)); }
    C.lancia({ k, pos, largo: S.larghezza * 0.84, R: TIPI[k].R * (0.85 + Math.random() * 0.25), ritmo });
    prossimo();
  }
  const etichetta = $('.mira span'), prossimo = () => { etichetta.textContent = TIPI[GIRO[giro % GIRO.length]].nome.toLowerCase(); };
  prossimo();

  // tocco sì, scroll no: il dito deve restare fermo e alzarsi in fretta (lo scroll genera pointercancel)
  let giu = null; const zona = { ora: -1 };
  const suCielo = (e) => [INI, CIE, SCR].includes(zona.ora) && !e.target.closest('button, a, input, label, h1, .foglio, .mani__foglio, .bolla__riga, .w3d-snd, .come');
  document.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary || !suCielo(e)) { giu = null; return; }
    giu = { x: e.clientX, y: e.clientY, t: e.timeStamp, s: scrollY, tipo: e.pointerType };
    if (e.pointerType === 'mouse') { lancio(e.clientX / innerWidth, e.clientY / S.H); $('.mira').classList.add('giu'); }
  });
  document.addEventListener('pointermove', (e) => { // col mouse premuto si dipinge una fila di colpi
    if (!giu || giu.tipo !== 'mouse' || !(e.buttons & 1)) return;
    if (Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 130 && e.timeStamp - giu.t > 170) { giu.x = e.clientX; giu.y = e.clientY; giu.t = e.timeStamp; lancio(e.clientX / innerWidth, e.clientY / S.H); }
  }, { passive: true });
  document.addEventListener('pointerup', (e) => {
    $('.mira').classList.remove('giu'); const g = giu; giu = null;
    if (!g || g.tipo === 'mouse') return;
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 12 && e.timeStamp - g.t < 450 && Math.abs(scrollY - g.s) < 4) lancio(e.clientX / innerWidth, e.clientY / S.H);
  });
  document.addEventListener('pointercancel', () => { giu = null; });
  document.addEventListener('dragstart', (e) => e.preventDefault());
  const POSTI = [[0.5, 0.36], [0.3, 0.3], [0.7, 0.26], [0.5, 0.2], [0.2, 0.36], [0.8, 0.34], [0.42, 0.24], [0.62, 0.4]]; let posto = 0;
  const auto = () => { const [x, y] = POSTI[posto++ % POSTI.length]; lancio(x, y); };
  $('#lancia').addEventListener('click', auto);

  // mira: solo dove si tocca il cielo
  const mira = $('.mira'), punta = { x: 0, y: 0, sx: 0, sy: 0 };
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => {
    punta.x = (e.clientX / innerWidth) * 2 - 1; punta.y = (e.clientY / innerHeight) * 2 - 1;
    mira.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; mira.classList.toggle('si', e.pointerType === 'mouse' && zona.ora === CIE && suCielo(e));
  }, { passive: true });

  // «Guarda i fuochi» percorre da solo la miccia, lo scoppio e la scritta in cielo
  $('#guarda').addEventListener('click', (e) => { if (reducedMotion) return; e.preventDefault(); e.stopImmediatePropagation(); vaiA(punto(INI, 0.74), { duration: 8.5, easing: (t) => t, lock: false }); }, true);

  // ---------- scritta ----------
  const parola = $('#parola');
  parola.addEventListener('input', () => { const a = parola.selectionStart, v = pulisci(parola.value); if (v !== parola.value) { parola.value = v; try { parola.setSelectionRange(a, a); } catch { /* selezione non disponibile */ } } });
  const PALP = [[COL.oro, COL.ambra, COL.oro], [COL.bianco, COL.blu, COL.bianco], [COL.rosso, COL.oro, COL.rosso], [COL.verde, COL.bianco, COL.verde]]; let ip = 0;
  const accendiParola = (t, forma) => { S.parola = S.now; scrivi(t, { forma, pal: forma === 'cuore' ? PALP[2] : forma === 'luna' ? PALP[1] : PALP[ip++ % 4], f: stretto() ? 0.44 : 0.5 }); };
  $('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const t = pulisci(parola.value).trim(); if (!t) { parola.focus(); return; } if (isMobile) parola.blur(); accendiParola(t); });
  $$('[data-forma]').forEach((b) => b.addEventListener('click', () => accendiParola('', b.dataset.forma)));

  // ---------- spettacolo ----------
  const PASSO = 1.05, INIZIO = 1.6, FINALE = 7.2, spett = { attivo: false, t: 0, coda: [], i: 0, visto: false };
  const segni = $('.nastro__segni'), ago = $('.nastro__ago'), nastro = $('.nastro'), fine = $('.fine'); let colonne = [];
  const pseudo = (a, b) => { const v = Math.sin(a * 41.3 + b * 17.7 + 2.1) * 9341.17; return v - Math.floor(v); };
  function componi() {
    const L = S.larghezza, q = []; // t = istante dello scoppio
    const metti = (t, k, x, y, o = {}) => q.push({ t: t - (o.sale ?? TIPI[k].sale) / ritmo, k, x: x * L, y, ...o });
    let ultimo = 0;
    spartito.forEach((r, k) => r.forEach((v, i) => {
      if (!v) return; ultimo = Math.max(ultimo, i);
      const x = (pseudo(k, i) - 0.5) * (stretto() ? 0.55 : 0.66), y = k === 5 ? 44 : k === 6 ? 46 : 56 + pseudo(i, k + 3) * 20;
      metti(INIZIO + i * PASSO, k, k === 5 ? 0 : x, y, { z: (pseudo(k + 9, i) - 0.5) * 40 });
    }));
    const n = spartito.flat().some(Boolean) ? ultimo + 1 : 0, f = INIZIO + n * PASSO + 0.9;
    // gran finale: ventaglio, crescendo di colore, tre salici d'oro sopra la cascata
    const G = reducedMotion ? 2 : 1;
    for (let i = 0; i < 5; i += G) metti(f + i * 0.2 * G, 2, (i - 2) * 0.17, 46 + (2 - Math.abs(i - 2)) * 8, { sale: 0.9, pal: TIPI[2].pal[i % 2] });
    if (!reducedMotion) {
      const P = TIPI[0].pal; for (let i = 0; i < (isMobile ? 6 : 10); i++) metti(f + 1.6 + i * 0.27, [0, 4, 0, 3][i % 4], ((i * 0.382) % 1 - 0.5) * 0.76, 52 + pseudo(i, 5) * 26, { sale: 1, pal: i % 4 === 0 ? P[(i / 4) % 2 ? 2 : 3] : i % 4 === 2 ? P[1] : undefined, z: (pseudo(i, 8) - 0.5) * 50 });
      metti(f + 3.2, 5, 0, 36, {});
    }
    for (let i = 0; i < 3; i++) metti(f + 4.5 + i * 0.32, 1, [0, -0.27, 0.27][i], i ? 68 : 80, { R: i ? 36 : 46, sale: 1.5, pal: TIPI[1].pal[0], tardi: true });
    q.sort((a, b) => a.t - b.t);
    spett.coda = q; spett.fin = f; spett.n = n; spett.durata = f + 4.5 + 6.4;
    segni.innerHTML = Array.from({ length: PASSI }, (_, i) => `<div>${spartito.map((r, k) => (r[i] ? `<svg><use href="#k${k}"/></svg>` : '')).join('')}</div>`).join('') + '<div><b>finale</b></div>';
    colonne = [...segni.children];
  }
  function parti() { C.sfuma(); C.spegni(); componi(); Object.assign(spett, { attivo: true, t: 0, i: 0, visto: true }); nastro.classList.add('on'); fine.hidden = true; }
  function suonaSpettacolo(dt) {
    if (!spett.attivo) return;
    spett.t += dt;
    while (spett.i < spett.coda.length && spett.coda[spett.i].t <= spett.t) {
      const c = spett.coda[spett.i++], b = 0.94 + 0.12 * Math.random();
      C.lancia({ k: c.k, pos: new THREE.Vector3(vista.x + c.x, c.y * (stretto() && c.k < 5 ? b * 0.88 : b), c.z || 0), pal: c.pal, sale: c.sale, R: c.R, largo: S.larghezza * 0.9, ritmo, forza: 0.85 });
    }
    // sul nastro ogni colonna vale un secondo; l'ultimo tratto è il finale
    const fr = 12 / 17, x = spett.t < spett.fin - 0.9 ? lim(((spett.t - INIZIO) / PASSO) / 12) * fr : mix(Math.max(fr, 0), 1, lim((spett.t - spett.fin + 0.9) / FINALE));
    ago.style.transform = `translateX(${(x * 100).toFixed(2)}%)`;
    colonne.forEach((c, i) => c.classList.toggle('via', i < 12 ? spett.t > INIZIO + i * PASSO - 0.1 && i < spett.n : spett.t > spett.fin - 0.4));
    if (spett.t > spett.durata) { spett.attivo = false; nastro.classList.remove('on'); fine.hidden = false; }
  }
  const inPlatea = () => punto(SPE, 0.4);
  $('#accendi').addEventListener('click', () => { parti(); vaiA(inPlatea()); });
  $('#rifai').addEventListener('click', parti);
  let ultimoAssaggio = 0;
  assaggio = (k, i) => { // posare un segno accende subito quel colpo, in piccolo, sopra il foglio
    const t = performance.now(); if (t - ultimoAssaggio < 160) return; ultimoAssaggio = t;
    C.lancia({ k, pos: C.daSchermo(0.12 + 0.76 * ((i + 0.5) / PASSI), 0.13, -30), R: 15, sale: k > 4 ? 0 : 0.5, largo: 70, forza: 0.6, ritmo });
  };
  festa = (t) => { C.applicaVista(); const f = t === 'Matrimonio' ? 'cuore' : 'stella', X0 = stretto() ? 0.5 : 0.27; C.lancia({ k: 7, pos: C.daSchermo(X0, 0.3), centro: C.daSchermo(X0, stretto() ? 0.2 : 0.3), forma: f, testo: '', largo: 60, alto: stretto() ? 34 : 46, tenuta: 3, pal: PALP[f === 'cuore' ? 2 : 0], ritmo, solo: true }); };

  // ---------- servizi: foto sul canvas, e il loro fuoco che esce dalla cornice ----------
  const cornice = $('.cornice'), artS = $$('.servizio'), voci = $$('.servizi__voci button'), uF = C.uFoto, texS = []; let serv = -1, prossimoF = 0, contaF = 0, fine0 = 0;
  Promise.all($$('img', cornice).map((im) => loadTexture(im.getAttribute('src'), { srgb: false }))).then((v) => v.forEach((t, i) => { if (t) { t.colorSpace = THREE.NoColorSpace; texS[i] = t; } }));
  voci.forEach((b, i) => b.addEventListener('click', () => vaiA(punto(SER, (i + 0.5) / 3), { duration: 1.1 })));
  const CEN = [[0.5, 0.78], [0.42, 0.86], [0.5, 0.5]];
  function servizio(i) { // cambio di servizio: la foto nuova si apre dal punto dello scoppio
    if (i === serv) return; const prima = serv; serv = i; artS.forEach((a, k) => { a.classList.toggle('on', k === i); a.inert = k !== i; }); voci.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    if (texS[i]) { uF.tA.value = texS[prima] || texS[i]; uF.tB.value = texS[i]; uF.uM.value = prima < 0 ? 1 : 0; uF.uCen.value.set(...CEN[i]); }
    C.sfuma(); prossimoF = S.now + 0.25; contaF = 0;
  }
  function fuocoServizio(r) { // coordinate nella foto (0..1, y verso il basso) → mondo
    const P = (x, y) => C.daSchermo((r.left + r.width * x) / innerWidth, (r.top + r.height * y) / S.H, 0), n = contaF++, u = Math.abs(P(1, 0).x - P(0, 0).x) / S.scala, L = reducedMotion ? 1.8 : 1, o = (x) => ({ ...x, ritmo });
    if (serv === 0) { const q = [[0.4, 0.17], [0.78, 0.24], [0.16, 0.26]][n % 3]; C.lancia(o({ k: 1, pos: P(...q), da: P(0.55, 0.5), sale: 0.8, R: u * [0.72, 0.6, 0.56][n % 3], pal: TIPI[1].pal[0], forza: 0.75 })); return (n % 3 === 2 ? 3.1 : 1.25) * L; }
    if (serv === 1) { const q = [[0.3, 0.13], [0.74, 0.17], [0.1, 0.24], [0.94, 0.1], [0.52, 0.05]][n % 5]; C.lancia(o({ k: n % 5 === 4 ? 4 : 0, pos: P(...q), da: P(0.62, 0.42), sale: 0.7, R: u * 0.6, pal: [[COL.rosso, COL.oro, COL.bianco], [COL.verde, COL.bianco, COL.oro], [COL.oro, COL.rosso, COL.bianco]][n % 3], forza: 0.75 })); return [0.55, 1.5, 0.5, 1.5, 1.9][n % 5] * L; }
    C.lancia(o({ k: 8, pos: P(0.5, 0.54), largo: (Math.abs(P(0.8, 0).x - P(0.2, 0).x)) / 2, R: u * 1.05, forza: 0.8 })); return 5 * L;
  }
  function servizi(y, dt) {
    const dentro = y > box[SER].a - VH && y < box[SER].a + box[SER].h; C.foto.visible = dentro && !!texS[Math.max(0, serv)] && !!uF.tB.value;
    if (!dentro) { if (serv >= 0 && y < box[SER].a - VH) { serv = -1; C.sfuma(); } return; }
    const p = avanza(SER, y), r = cornice.getBoundingClientRect(); servizio(Math.min(2, Math.floor(p * 3))); if (!uF.tB.value && texS[serv]) uF.tA.value = uF.tB.value = texS[serv];
    if (uF.tB.value !== texS[serv] && texS[serv]) { uF.tA.value = uF.tB.value; uF.tB.value = texS[serv]; uF.uM.value = 0; }
    uF.uM.value = Math.min(1, uF.uM.value + dt / (reducedMotion ? 0.3 : 1.15));
    uF.uBox.value.set((r.left / innerWidth) * 2 - 1, 1 - (r.bottom / S.H) * 2, (r.right / innerWidth) * 2 - 1, 1 - (r.top / S.H) * 2); uF.uAspF.value = r.width / r.height; uF.uPar.value.set(punta.sx * 0.012, -punta.sy * 0.012);
    if (S.now > prossimoF && y > box[SER].a - VH * 0.25 && y < box[SER].a + box[SER].h - VH * 0.9) { C.applicaVista(); prossimoF = S.now + fuocoServizio(r); }
  }

  // ---------- fuochi guidati dallo scroll ----------
  const GUIDA = [
    { k: 0, y: 60, pal: TIPI[0].pal[0], seme: 3.1 }, { k: 1, y: 74, pal: TIPI[1].pal[0], seme: 1.2 }, { k: 2, y: 62, pal: TIPI[2].pal[0], seme: 8.4 },
    { k: 3, y: 60, pal: TIPI[3].pal[0], seme: 5.5 }, { k: 4, y: 60, pal: TIPI[4].pal[0], seme: 2.6 }, { k: 5, y: 50, pal: TIPI[5].pal[0], seme: 4 }, { k: 6, y: 56, pal: TIPI[6].pal[0], seme: 0.4 },
  ].map((g) => ({ ...g, pos: new THREE.Vector3(0, g.y, 0), dx: 0 }));
  const eta = (k, p) => { // sale in fretta, si attarda nel momento pieno, poi si spegne
    const T = TIPI[k], s = T.sale || 0.25; if (p < 0.16) return mix(-s, 0, p / 0.16);
    const m = [0.42, 0.55, 0.46, 0.66, 0.46, 0.62, 0.7][k] * T.dur;
    return p < 0.72 ? mix(0, m, 1 - Math.pow(1 - (p - 0.16) / 0.56, 1.5)) : mix(m, T.dur, Math.pow((p - 0.72) / 0.28, 1.25));
  };

  // ---------- apertura: miccia, lanci, scoppio del marchio, scritta in cielo ----------
  const M0 = 0.03, M1 = 0.25, BOOM = 0.35, testoH = $('.inizio__testo'), scorri = $('.scorri'), firma = $('.firma'), testa = $('.testa'); let tauPrima = -1, lontano = 2.2, iL = 0, lanciPrima = 0;
  let calato = false;
  function apertura(y, dt) {
    const p = avanza(INI, y), via = tratto(y, box[SER].a - VH, box[SER].a), fuori = y > box[SER].a - VH * 0.1;
    const th = p < M1 ? -1 + tratto(p, M1 - 0.04, M1) : p < 0.62 ? mix(0, 5.3, (p - M1) / (0.62 - M1)) : mix(5.3, 6.1, (p - 0.62) / 0.38), tau = fuori ? -1 : th - BOOM, cad = via > 0 && !fuori ? via * 3.4 : -1;
    const m = tratto(p, M0, M1 + 0.02); if (p > 0.05 !== calato) { calato = p > 0.05; if (calato && !fuori) C.sfuma(); }
    const a = 1 - dolce(tratto(p, 0.02, 0.11)); testoH.style.opacity = a.toFixed(3); testoH.style.transform = `translateY(${((1 - a) * -26).toFixed(1)}px)`; testoH.style.visibility = a < 0.01 ? 'hidden' : ''; scorri.style.opacity = p > 0.012 ? 0 : 1;
    firma.classList.toggle('on', p > 0.6 && via < 0.12); root.classList.toggle('in-volo', p > 0.05 && p < 0.99);
    C.altreLuci.length = 0;
    if (!fuori) {
      ogg.aggiorna({ t: S.now, dt, miccia: m, th, tau, cad, mx: punta.sx, my: punta.sy, luci: C.luci, calmo: reducedMotion });
      if (ogg.acceso > 0.01) C.altreLuci.push({ a: 0.13 * ogg.acceso * (0.8 + 0.2 * Math.sin(S.now * 37)), x: ogg.punta.x, y: ogg.punta.y, z: ogg.punta.z, R: 9, c: COL.oro, b: 0.2 });
      if (tau > 0) {
        const L = ogg.L, sc = 1.5 * dolce(tau / 0.22) * Math.exp(-Math.max(0, tau - 0.25) / 0.8), te = 0.85 * dolce((tau - 2.7) / 1.6) * (cad > 0 ? Math.max(0, 1 - cad / 1.8) : 1);
        if (sc > 0.01) C.altreLuci.push({ a: sc, x: L.centro.x, y: L.centro.y + 6, z: L.centro.z, R: 60, c: tau < 0.6 ? COL.oro : COL.rosso, b: Math.exp(-tau * 5) * 0.5 });
        if (te > 0.01) for (const f of [-0.33, 0, 0.33]) C.altreLuci.push({ a: te * 0.5, x: L.cielo.x + f * L.largo, y: L.cielo.y, z: 0, R: L.largo * 0.2, c: COL.oro, b: 0.1 });
      }
      // il fumo resta dopo lo scoppio
      if (tauPrima <= 0 && tau > 0 && dt > 0) { C.fumata(ogg.L.centro, stretto() ? 26 : 44); suonoScoppio(0, 0, 1); suonoCrepita(0, 0.1); }
      const nL = th > 0 ? volo.filter((g) => th > g.t).length : 0; if (nL > lanciPrima) suonoLancio((nL % 3 - 1) * 0.5, 0.2); lanciPrima = nL; tauPrima = tau;
      const coda = 1 - dolce(tratto(th, 3.3, 4.6));
      volo.forEach((g, i) => { const e = th - g.t - g.sale; C.guida(th > g.t && th < 4.7 ? g : null, e, i, coda); });
      // un fuoco lontano ogni tanto, dietro al marchio
      if (p < 0.04) { lontano -= dt; if (lontano <= 0) { lontano = reducedMotion ? 9 : 3.4 + Math.random() * 1.6; fuocoLontano(iL++); } }
    } else { ogg.attivo = false; ogg.scintille.visible = ogg.stelline.visible = false; }
    return { p, m, th, fuori, via };
  }
  const LONT = [[0.36, 0.24, 1], [0.655, 0.27, 0], [0.31, 0.33, 0], [0.88, 0.2, 2], [0.68, 0.17, 4], [0.17, 0.2, 0]], LONTM = [[0.24, 0.24, 1], [0.76, 0.3, 0], [0.5, 0.09, 4], [0.2, 0.32, 0]];
  function fuocoLontano(i) { C.applicaVista(); const L = stretto() ? LONTM : LONT, [x, y, k] = L[i % L.length], pos = C.daSchermo(x, y, -70), p = C.lancia({ k, pos, R: TIPI[k].R * (stretto() ? 0.7 : 0.62), forza: 0.7, ritmo: ritmo * 0.8, pal: TIPI[k].pal[i % TIPI[k].pal.length] }); return p; }

  // ---------- camera ----------
  const V = { ...vista };
  function inquadra(y, A) {
    const st = stretto(), v = { x: 0, D: 200, y: 6, yaw: 0, sx: 0, sy: st ? 0 : -0.16, notte: 0.22, zoomFoto: st ? 1.05 : 1.3, platea: 0, fotoX: st ? 0.56 : 0.52 };
    const dopo = (i) => tratto(y, box[i].a - VH, box[i].a);
    const su = dolce(tratto(A.p, 0.14, 0.42)); v.sy = mix(v.sy, -0.6, su); v.zoomFoto = mix(v.zoomFoto, st ? 0.86 : 1, su); v.notte = mix(0.22, 0.6, su);
    let scheda = -1, q = 0;
    const e1 = dolce(dopo(SER)); if (e1 > 0) { v.sy = mix(-0.6, st ? -0.5 : -0.66, e1); v.notte = mix(0.6, 0.85, e1); v.yaw = mix(0, mix(0.05, -0.05, avanza(SER, y)), e1); }
    const e2 = dopo(FUO);
    if (e2 > 0) {
      const pc = tratto(y, box[FUO].a, box[FUO].a + box[FUO].h - VH) * 7; scheda = Math.min(6, Math.floor(pc)); q = pc - scheda;
      const g = GUIDA[scheda], a = dolce(e2), T = 0.42;
      v.sx = mix(0, st ? 0 : 0.3, a); v.sy = mix(v.sy, st ? -0.44 : -0.54, a); v.notte = mix(0.85, 0.72, a);
      v.yaw = mix(v.yaw, (q - 0.5) * -T * (scheda % 2 ? -1 : 1) * (scheda === 5 ? 0.4 : 1), a);
      if (scheda === 0) { // dentro la peonia: la camera ci entra mentre il tempo quasi si ferma
        const z = dolce(tratto(q, 0.3, 0.68)) * (1 - dolce(tratto(q, 0.82, 1))); v.D = mix(200, st ? 58 : 46, z); v.y = mix(6, g.y - 6, z); v.sy = mix(v.sy, st ? -0.7 : -0.86, z); if (st) v.sy += 0.62 * z; else v.sy += 0.6 * z;
      }
      if (scheda === 1 || scheda === 5) v.D = mix(200, scheda === 5 ? 170 : 185, Math.sin(q * Math.PI));
      if (scheda === 6 || scheda === 4) v.D = mix(200, 140, Math.sin(Math.min(1, q * 1.15) * Math.PI * 0.86));
      if (scheda === 4 || scheda === 6) { const z = (200 - v.D) / 60; v.y = mix(6, 30, z); }
    }
    const e3 = dolce(dopo(CIE)); if (e3 > 0) { Object.assign(v, { sx: mix(v.sx, 0, e3), sy: mix(v.sy, -0.38, e3), notte: 0.75, D: mix(v.D, 200, e3), y: mix(v.y, 6, e3), yaw: mix(v.yaw, 0, e3) }); if (e3 > 0.5) scheda = -1; }
    const e4 = dolce(dopo(SCR)); if (e4 > 0) { Object.assign(v, { sy: mix(-0.38, st ? -0.2 : -0.28, e4), notte: 0.8, yaw: mix(0.06, -0.06, avanza(SCR, y)) * e4 }); }
    const e6 = dopo(COM); if (e6 > 0) { v.sy = mix(v.sy, -0.62, dolce(e6)); v.yaw = mix(-0.06, 0, e6); v.notte = 0.9; }
    const e7 = tratto(y, box[SPE].a - VH * 0.75, box[SPE].a + VH * 0.1); if (e7 > 0) { v.sy = mix(-0.62, st ? -0.3 : -0.34, dolce(e7)); v.platea = dolce(e7); v.D = mix(200, st ? 215 : 235, dolce(e7)); v.notte = mix(0.9, 1, e7); v.yaw = mix(0, 0.03, e7); }
    if (y > box[COME].a) Object.assign(v, { sy: st ? -0.7 : -0.62, platea: 0, D: 200, notte: 0.7, yaw: 0 });
    return { v, scheda, q };
  }

  // ---------- laboratorio: il cerchio si apre sulla sfera di carta ----------
  const foglio = $('.mani__foglio'); let coperto = false;
  function mani(y) {
    const b = box[LAB], a = tratto(y, b.a - VH * 0.02, b.a + (b.h - VH) * 0.62), r = Math.pow(a, 1.7) * 125;
    const cx = 50, cy = 34;
    foglio.style.clipPath = r <= 0 ? 'circle(0 at 50% 40%)' : r >= 124 ? 'none' : `circle(${r.toFixed(2)}% at ${mix(cx, stretto() ? 50 : 73, Math.min(1, a * 3))}% ${mix(cy, stretto() ? 50 : 62, Math.min(1, a * 3))}%)`;
    foglio.style.opacity = r > 0 && r < 124 ? '0.999' : ''; // finché è un cerchio resta un gruppo a parte: alcuni browser credevano coperto il cielo dietro
    coperto = (r >= 124 && y >= b.a && y <= b.a + b.h - VH + 2) || (y >= carte[1].a && y + VH <= carte[1].a + carte[1].h);
    return a;
  }

  // ---------- un fotogramma ----------
  let py = -1, fermo = 0, attiva = -1, ultimaOra = '', scrittaFatta = 0, cieloFatto = 0, etaPrima = null, primaScheda = -1, saltati = 0;
  const nav = $$('.testa nav a'), NAV = [[SER], [FUO, CIE, SCR], [COM, SPE], [COME], [CON]];
  function fotogramma(dt, secco) {
    const y = scrollY; if (y !== py) fermo = 0; else fermo += dt; py = y;
    zona.ora = box.findIndex((b) => y + VH * 0.5 >= b.a && y + VH * 0.5 < b.a + b.h);
    punta.sx += (punta.x - punta.sx) * Math.min(1, dt * 4); punta.sy += (punta.y - punta.sy) * Math.min(1, dt * 4);
    const A = apertura(y, dt), { v, scheda, q } = inquadra(y, A);
    const k = secco ? 1 : 1 - Math.exp(-dt * 7); for (const n in v) V[n] += (v[n] - V[n]) * k;
    Object.assign(vista, V); vista.yaw += punta.sx * (scheda >= 0 && A.fuori ? 0.2 : 0.02); vista.x += punta.sx * (A.fuori ? 3 : 6 * (1 - A.m)); vista.y = Math.max(3, vista.y - punta.sy * 2);
    servizi(y, dt);
    const am = mani(y);
    // schede dei sette fuochi
    const mostra = scheda >= 0 && y > box[FUO].a - VH * 0.35 && y < box[CIE].a - VH * 0.7 ? scheda : -1;
    if (mostra !== attiva) { if (attiva < 0 && mostra >= 0) C.sfuma(); attiva = mostra; schede.forEach((s, i) => s.el.classList.toggle('on', i === attiva)); }
    if (scheda >= 0 && A.fuori) {
      const g = GUIDA[scheda], e = y < box[FUO].a ? -9 : eta(scheda, q); g.largo = S.larghezza * (stretto() ? 0.86 : 0.54);
      if (e > -9) C.guida(g, e); else C.guida(null); C.spegni(1);
      if (primaScheda === scheda && etaPrima !== null && etaPrima < 0 && e >= 0 && !secco) { if (scheda > 4) suonoCrepita(0.2, 0.3); else suonoScoppio(0.2, 0.2); }
      if (primaScheda === scheda && etaPrima !== null && etaPrima < -0.9 * TIPI[scheda].sale && e > etaPrima && scheda < 5 && e > -0.95 * TIPI[scheda].sale) suonoLancio(0.2, 0.3);
      primaScheda = scheda; etaPrima = e;
      const s = schede[scheda], x = X(Math.max(e, -1.3)), ora = `${Math.max(0, e).toFixed(1).replace('.', ',')} s`;
      s.rect.setAttribute('width', x.toFixed(1)); s.ago.setAttribute('transform', `translate(${x.toFixed(1)} 0)`); s.ora.setAttribute('transform', `translate(${(x + 9).toFixed(1)} 0)`); if (ora !== ultimaOra) { s.ora.textContent = ora; ultimaOra = ora; }
    } else if (A.fuori) { C.spegni(); etaPrima = null; }
    // chi scorre e basta trova il cielo già acceso
    if (y < box[CIE].a - VH * 0.6 || y > box[SCR].a) cieloFatto = 0; else if (y > box[CIE].a - VH * 0.3 && y < box[SCR].a - VH * 0.6) { const n = reducedMotion ? 1 : 3; if (cieloFatto < n && S.now > (S.auto || 0)) { cieloFatto++; S.auto = S.now + 0.9; auto(); } }
    const p4 = avanza(SCR, y); if (y < box[SCR].a - VH) scrittaFatta = 0;
    if (y > box[SCR].a - VH * 0.25 && y < box[LAB].a - VH * 0.5) { if (scrittaFatta < 1) { scrittaFatta = 1; accendiParola(pulisci(parola.value).trim() || 'ANNA & LUCA'); } else if (scrittaFatta < 2 && p4 > 0.55 && S.now - S.parola > 5.4 && !reducedMotion) { scrittaFatta = 2; accendiParola('', 'cuore'); } }
    // e trova lo spettacolo già in scena quando arriva in spiaggia
    if (y > box[SPE].a - VH * 0.12 && y < box[COME].a - VH * 0.6 && !spett.attivo && !spett.visto) parti();
    if ((y < box[COM].a - VH * 0.4 || y > box[COME].a) && spett.visto) { if (y > box[COME].a && spett.attivo) { spett.attivo = false; nastro.classList.remove('on'); C.sfuma(); } spett.visto = spett.attivo; fine.hidden = true; }
    suonaSpettacolo(dt);
    // in fondo, dietro al modulo, qualche fuoco lontano
    if (zona.ora === CON && !stretto() && y > box[CON].a - VH * 0.4) { fine0 -= dt; if (fine0 <= 0) { fine0 = reducedMotion ? 8 : 2.6; C.applicaVista(); const i = iL++, K = [0, 2, 1, 4][i % 4]; C.lancia({ k: K, pos: C.daSchermo(stretto() ? [0.3, 0.7, 0.5][i % 3] : [0.14, 0.34, 0.24, 0.42][i % 4], stretto() ? 0.12 : [0.24, 0.16, 0.3][i % 3], -40), R: TIPI[K].R * 0.62, forza: 0.6, ritmo }); } }
    nav.forEach((a, i) => a.classList.toggle('qui', NAV[i].includes(zona.ora)));
    testa.classList.toggle('su-carta', carte.some((c) => y + 34 > c.a && y + 34 < c.a + c.h)); // la testata diventa inchiostro quando passa sulla carta
    testa.classList.toggle('apre', y < box[SER].a * 0.12); // in apertura il marchio grande basta
    if (!coperto) C.passo(dt);
  }

  let accT = 0, accN = 0;
  function qualita(ms) { // scende di livello se i fotogrammi arrivano tardi per un secondo buono
    accT += ms; if (++accN < 50) return; const m = accT / accN; accT = accN = 0;
    if (m > 23 && liv < LIVELLI.length - 1) { liv++; misura(true); }
  }
  const spia = { C, S, spett, ogg, lancio, scrivi, parti, box: () => box, lontano: fuocoLontano, SEZ: NOMI_SEZ, get liv() { return liv; }, get coperto() { return coperto; } };
  fotogramma(1 / 60, true); C.render();
  if (MANUALE) {
    spia.passo = (s, f = 30) => { for (let i = 0; i < Math.max(1, Math.round(s * f)); i++) fotogramma(s ? 1 / f : 0, true); C.render(); };
  } else {
    gsap.ticker.add((t, ms) => {
      if (document.hidden) return;
      const dt = Math.min(ms / 1000, 0.05); fotogramma(dt, false);
      if (coperto) return;
      // cielo vuoto e pagina ferma: bastano trenta fotogrammi al secondo per il mare
      if (!C.vivi && !ogg.attivo && fermo > 0.6 && saltati++ % 2) return;
      C.render(); if ((C.vivi || ogg.attivo) && ms < 200) qualita(ms);
    });
  }
  window.__santelmo = spia;
  if (daLink) requestAnimationFrame(() => vaiA($('#componi')));
}

avvia();
