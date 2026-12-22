// BOTTO: regia della pagina. Lo scroll muove la camera, il tocco lancia, la partitura suona.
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
  'Una sfera che si apre piena e cambia colore a metà strada.',
  'Rami d’oro che scendono piano, fino a toccare l’acqua.',
  'Pochi bracci, spessi. Restano in aria come una chioma.',
  'Ogni stella vola dritta, poi si spezza in quattro.',
  'Cerchi inclinati, uno dentro l’altro. Muovi il mouse: cambiano forma.',
  'Una riga lunga sospesa sul mare. Cade tutta insieme.',
  'Non sale. Gira sul posto e lancia scintille di lato.',
];
if (isMobile) TESTI[4] = 'Cerchi inclinati, uno dentro l’altro. Da ogni lato, una forma diversa.';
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
  $('.foglio__conta').textContent = n === 0 ? 'Vuota: parte solo il finale' : n === 1 ? '1 colpo' : `${n} colpi`;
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
const vaiA = (el) => { const y = typeof el === 'number' ? el : el.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y, { duration: 1.5 }); else scrollTo(0, y); };
const SEZ = ['cielo', 'colpi', 'mani', 'scritta', 'partitura', 'platea'].map((id) => $('#' + id));
let box = [], carta = [0, 0], VH = innerHeight;
const pesa = () => { VH = innerHeight; box = SEZ.map((s) => { const r = s.getBoundingClientRect(); return { a: r.top + scrollY, h: r.height }; }); const f = $('.foglio').getBoundingClientRect(); carta = [f.top + scrollY, f.bottom + scrollY]; };
// avanzamento 0..1 della parte ferma di una sezione
const avanza = (i, y) => lim((y - box[i].a) / Math.max(1, box[i].h - VH));
gsap.to('.mani img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.mani', start: 'top top', end: 'bottom top', scrub: true } });

let C = null; // il cielo, quando c'è
let assaggio = () => {};

// ---------- avvio ----------
const miccia = $('.miccia'), filo = $('.miccia__filo span');
let tocco = null; // chi tocca mentre la miccia brucia non perde il colpo: parte appena si apre il cielo
miccia.addEventListener('click', (e) => { tocco = [e.clientX / innerWidth, e.clientY / innerHeight]; });
let fatti = 0; const passi = [];
const conta = (p) => { passi.push(p); p.then(() => { fatti++; filo.style.transform = `translateX(${(fatti / passi.length - 1) * 100}%)`; }); return p; };
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

function apri() { root.classList.add('is-ready'); miccia.classList.add('via'); setTimeout(() => miccia.remove(), 1300); pesa(); ScrollTrigger.refresh(); }

async function avvia() {
  if (!webglAvailable()) { senza(); return; }
  const tex = conta(loadTexture('media/golfo.webp', { srgb: false })), tp = conta(loadTexture('media/platea.webp', { srgb: false }));
  conta(Promise.race([document.fonts ? Promise.all([document.fonts.load('400 40px Ultra'), document.fonts.load('600 18px "Sofia Sans Condensed"')]).catch(() => {}) : Promise.resolve(), attesa(3500)]));
  conta(attesa(500));
  const golfo = await tex, platea = await tp;
  if (!golfo) { senza(); return; }
  try { C = creaCielo($('#gl'), { mobile: isMobile, golfo, platea }); } catch (e) { senza(); return; }
  await Promise.all(passi);
  regia(); apri();
  { const f = $('.mani img'); f.loading = 'eager'; if (f.decode) f.decode().catch(() => {}); } // la foto arriva subito dopo il cielo, prima che il cerchio si apra
  if (!MANUALE) preparaSuoni();
}
function senza() {
  noWebGLFallback(); miccia.remove(); $('.mani img').loading = 'eager';
  // niente promesse che questo browser non può mantenere
  $('.invito').textContent = 'Fuochi sul mare'; $('.colpi__t').textContent = 'Sette colpi. Questo browser non riesce a disegnarli: ecco come si comportano.';
  $$('.testa nav a').slice(1).forEach((a) => a.remove()); if (schede[4]) $('p', schede[4].el).textContent = 'Cerchi inclinati, uno dentro l’altro. Da ogni lato, una forma diversa.';
  schede.forEach((s) => s.el.classList.add('on')); pesa(); ScrollTrigger.refresh();
}

function regia() {
  const { vista, S } = C;
  const stretto = () => S.asp < 0.8;
  // ---------- misura e qualità ----------
  const LIVELLI = [[1, 1], [0.85, 0.85], [0.7, 0.7], [0.56, 0.5]]; let liv = 0;
  const dpr0 = () => Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  let lw = 0, lh = 0;
  function misura(forza) {
    const w = innerWidth, h = isMobile ? Math.max(innerHeight, $('#gl').clientHeight) : innerHeight;
    // la tastiera e la barra del browser cambiano solo l'altezza: il cielo non si ricostruisce
    if (!forza && isMobile && w === lw && Math.abs(h - lh) < 260) { pesa(); return; }
    lw = w; lh = h; C.misura(w, h, dpr0() * LIVELLI[liv][0]); S.qualita = LIVELLI[liv][1]; pesa();
  }
  misura(true); addEventListener('resize', () => misura(false));

  // ---------- suoni ----------
  const pan = (p) => (p.un.uO.value.x / S.larghezza) * 1.6, lont = (p) => lim(0.35 - p.un.uO.value.z / 160);
  C.eventi.lancio = (p) => suonoLancio(pan(p), lont(p));
  C.eventi.scoppio = (p) => { if (p.k === 5 || p.k === 6) suonoCrepita(pan(p), lont(p)); else suonoScoppio(pan(p), lont(p), p.forza); };

  // ---------- colpi del visitatore ----------
  const GIRO = [0, 1, 4, 2, 3, 6, 0, 2, 1, 4, 5, 3]; let giro = 0, titolo = false;
  const ritmo = reducedMotion ? 0.6 : 1;
  const centroCielo = (f = 0.5) => { const hy = 0.5 - vista.sy / 2; return C.daSchermo(0.5 + vista.sx / 2, hy * f, 0); };
  function scrivi(testo, o = {}) {
    C.applicaVista();
    const c = o.centro || centroCielo(o.f || 0.5), hy = 0.5 - vista.sy / 2;
    const alto = C.daSchermo(0.5, hy * 0.12).y - C.daSchermo(0.5, hy * 0.78).y;
    return C.lancia({ k: 7, pos: o.pos || c, centro: c, testo, forma: o.forma, largo: S.larghezza * (stretto() ? 0.84 : o.largo || 0.7), alto: alto * (o.forma ? 0.95 : 0.62), tenuta: o.tenuta || 3, pal: o.pal, ritmo, solo: true });
  }
  function lancio(px, py) {
    C.applicaVista();
    root.classList.add('partito');
    const hy = 0.5 - vista.sy / 2, y = Math.min(py, hy * 0.86);
    if (!titolo) { titolo = true; scrivi('BOTTO', { pos: C.daSchermo(px, y), tenuta: 3.4, pal: [COL.oro, COL.ambra, COL.oro], largo: 0.62, f: 0.5 }); prossimo(); return; }
    const k = GIRO[giro++ % GIRO.length], z = (Math.random() - 0.5) * 40, pos = C.daSchermo(px, y, z);
    if (k === 5) { pos.x = vista.x; pos.y = Math.max(34, Math.min(pos.y, 52)); }
    C.lancia({ k, pos, largo: S.larghezza * 0.84, R: TIPI[k].R * (0.85 + Math.random() * 0.25), ritmo });
    prossimo();
  }
  const etichetta = $('.mira span'), prossimo = () => { etichetta.textContent = titolo ? TIPI[GIRO[giro % GIRO.length]].nome.toLowerCase() : 'il primo'; };
  prossimo();

  // tocco sì, scroll no: il dito deve restare fermo e alzarsi in fretta (lo scroll genera pointercancel)
  let giu = null;
  const suCielo = (e) => !e.target.closest('button, a, input, label, .foglio, .mani__foglio, .bolla__riga, .w3d-snd');
  document.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary || !suCielo(e)) { giu = null; return; }
    giu = { x: e.clientX, y: e.clientY, t: e.timeStamp, s: scrollY, tipo: e.pointerType };
    if (e.pointerType === 'mouse') { lancio(e.clientX / innerWidth, e.clientY / S.H); giu.u = giu; $('.mira').classList.add('giu'); }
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
  setTimeout(() => { if (tocco && !titolo) lancio(...tocco); }, 700);

  // mira
  const mira = $('.mira'), punta = { x: 0, y: 0, sx: 0, sy: 0 };
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => {
    punta.x = (e.clientX / innerWidth) * 2 - 1; punta.y = (e.clientY / innerHeight) * 2 - 1;
    mira.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; mira.classList.toggle('si', e.pointerType === 'mouse' && suCielo(e));
  }, { passive: true });

  // ---------- scritta ----------
  const parola = $('#parola');
  parola.addEventListener('input', () => { const a = parola.selectionStart, v = pulisci(parola.value); if (v !== parola.value) { parola.value = v; try { parola.setSelectionRange(a, a); } catch { /* selezione non disponibile */ } } });
  const PALP = [[COL.oro, COL.ambra, COL.oro], [COL.bianco, COL.blu, COL.bianco], [COL.rosso, COL.oro, COL.rosso], [COL.verde, COL.bianco, COL.verde]]; let ip = 0;
  const accendiParola = (t, forma) => { root.classList.add('partito'); titolo = true; prossimo(); S.parola = S.now; scrivi(t, { forma, pal: forma === 'cuore' ? PALP[2] : forma === 'luna' ? PALP[1] : PALP[ip++ % 4], f: stretto() ? 0.44 : 0.5 }); };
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
  function parti() { C.sfuma(); C.guida(null); root.classList.add('partito'); titolo = true; componi(); Object.assign(spett, { attivo: true, t: 0, i: 0, visto: true }); nastro.classList.add('on'); fine.hidden = true; }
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
  const inPlatea = () => { pesa(); return box[5].a + (box[5].h - VH) * 0.4; };
  $('#accendi').addEventListener('click', () => { parti(); vaiA(inPlatea()); });
  $('#rifai').addEventListener('click', parti);
  let ultimoAssaggio = 0;
  assaggio = (k, i) => { // posare un segno accende subito quel colpo, in piccolo, sopra il foglio
    const t = performance.now(); if (t - ultimoAssaggio < 160) return; ultimoAssaggio = t; root.classList.add('partito'); titolo = true;
    C.lancia({ k, pos: C.daSchermo(0.12 + 0.76 * ((i + 0.5) / PASSI), 0.13, -30), R: 15, sale: k > 4 ? 0 : 0.5, largo: 70, forza: 0.6, ritmo });
  };

  // ---------- colpi guidati dallo scroll ----------
  const GUIDA = [
    { k: 0, y: 60, pal: TIPI[0].pal[0], seme: 3.1 }, { k: 1, y: 74, pal: TIPI[1].pal[0], seme: 1.2 }, { k: 2, y: 62, pal: TIPI[2].pal[0], seme: 8.4 },
    { k: 3, y: 60, pal: TIPI[3].pal[0], seme: 5.5 }, { k: 4, y: 60, pal: TIPI[4].pal[0], seme: 2.6 }, { k: 5, y: 50, pal: TIPI[5].pal[0], seme: 4 }, { k: 6, y: 56, pal: TIPI[6].pal[0], seme: 0.4 },
  ].map((g) => ({ ...g, pos: new THREE.Vector3(0, g.y, 0), dx: 0 }));
  const eta = (k, p) => { // sale in fretta, si attarda nel momento pieno, poi si spegne
    const T = TIPI[k], s = T.sale || 0.25; if (p < 0.16) return mix(-s, 0, p / 0.16);
    const m = [0.42, 0.55, 0.46, 0.66, 0.46, 0.62, 0.7][k] * T.dur;
    return p < 0.72 ? mix(0, m, 1 - Math.pow(1 - (p - 0.16) / 0.56, 1.5)) : mix(m, T.dur, Math.pow((p - 0.72) / 0.28, 1.25));
  };

  // ---------- camera ----------
  const V = { ...vista };
  function inquadra(y) {
    const st = stretto(), v = { x: 0, D: 200, y: 6, yaw: 0, sx: 0, sy: -0.5, notte: 0, zoomFoto: st ? 0.86 : 1, platea: 0, fotoX: st ? 0.56 : 0.52 };
    const p0 = avanza(0, y), dopo = (i) => tratto(y, box[i].a - VH, box[i].a);
    v.yaw = mix(0.05, -0.05, p0) * (st ? 0.8 : 1); v.sy = mix(-0.5, -0.6, dolce(p0)); v.notte = 0.34 * p0;
    let scheda = -1, q = 0;
    const e1 = dopo(1);
    if (e1 > 0) {
      const pc = tratto(y, box[1].a, box[1].a + box[1].h - VH) * 7; scheda = Math.min(6, Math.floor(pc)); q = pc - scheda;
      const g = GUIDA[scheda], a = dolce(e1), T = 0.42;
      v.sx = mix(0, st ? 0 : 0.3, a); v.sy = mix(-0.6, st ? -0.44 : -0.54, a); v.notte = mix(0.34, 0.72, a);
      v.yaw = mix(v.yaw, (q - 0.5) * -T * (scheda % 2 ? -1 : 1) * (scheda === 5 ? 0.4 : 1), a);
      if (st) { v.y = 6; }
      if (scheda === 0) { // dentro la peonia: la camera ci entra mentre il tempo quasi si ferma
        const z = dolce(tratto(q, 0.3, 0.68)) * (1 - dolce(tratto(q, 0.82, 1))); v.D = mix(200, st ? 58 : 46, z); v.y = mix(6, g.y - 6, z); v.sy = mix(v.sy, st ? -0.7 : -0.86, z); if (st) v.sy += 0.62 * z; else v.sy += 0.6 * z;
      }
      if (scheda === 1 || scheda === 5) v.D = mix(200, scheda === 5 ? 170 : 185, Math.sin(q * Math.PI));
      if (scheda === 6 || scheda === 4) v.D = mix(200, 140, Math.sin(Math.min(1, q * 1.15) * Math.PI * 0.86));
      if (scheda === 4 || scheda === 6) { const z = (200 - v.D) / 60; v.y = mix(6, 30, z); }
    }
    const e3 = dopo(3); if (e3 > 0) { Object.assign(v, { sx: 0, sy: st ? -0.2 : -0.28, notte: 0.8, D: 200, y: 6, yaw: mix(0.06, -0.06, avanza(3, y)) }); scheda = -1; }
    const e4 = dopo(4); if (e4 > 0) { v.sy = mix(v.sy, -0.62, dolce(e4)); v.yaw = mix(-0.06, 0, e4); v.notte = 0.9; }
    const e5 = tratto(y, box[5].a - VH * 0.75, box[5].a + VH * 0.1); if (e5 > 0) { v.sy = mix(-0.62, st ? -0.3 : -0.34, dolce(e5)); v.platea = dolce(e5); v.D = mix(200, st ? 215 : 235, dolce(e5)); v.notte = mix(0.9, 1, e5); v.yaw = mix(0, 0.03, e5); }
    return { v, scheda, q };
  }

  // ---------- mani: il cerchio si apre ----------
  const foglio = $('.mani__foglio'); let coperto = false;
  function mani(y) {
    const a = tratto(y, box[2].a - VH * 0.02, box[2].a + (box[2].h - VH) * 0.62), r = Math.pow(a, 1.7) * 125;
    const cx = stretto() ? 50 : 65, cy = stretto() ? 34 : 38;
    foglio.style.clipPath = r <= 0 ? 'circle(0 at 50% 40%)' : r >= 124 ? 'none' : `circle(${r.toFixed(2)}% at ${mix(cx, stretto() ? 50 : 73, Math.min(1, a * 3))}% ${mix(cy, stretto() ? 50 : 62, Math.min(1, a * 3))}%)`;
    foglio.style.opacity = r > 0 && r < 124 ? '0.999' : ''; // finché è un cerchio resta un gruppo a parte: alcuni browser credevano coperto il cielo dietro
    coperto = r >= 124 && y >= box[2].a && y <= box[2].a + box[2].h - VH + 2;
    return a;
  }

  // ---------- un fotogramma ----------
  const SOGLIE = reducedMotion ? [0.03, 0.55] : [0.03, 0.3, 0.42, 0.52, 0.62, 0.7, 0.79, 0.88]; const passate = SOGLIE.map(() => false);
  let py = -1, fermo = 0, attiva = -1, ultimaOra = '', scrittaFatta = 0, etaPrima = null, primaScheda = -1, saltati = 0;
  const nav = $$('.testa nav a'), testa = $('.testa');
  function fotogramma(dt, secco) {
    const y = scrollY; if (y !== py) fermo = 0; else fermo += dt;
    const p0 = avanza(0, y);
    if (py >= 0 && y < box[1].a) SOGLIE.forEach((s, i) => { if (p0 >= s && !passate[i]) { passate[i] = true; if (i === 0 ? !titolo : true) auto(); } else if (p0 < s - 0.08) passate[i] = false; });
    py = y;
    const { v, scheda, q } = inquadra(y);
    punta.sx += (punta.x - punta.sx) * Math.min(1, dt * 4); punta.sy += (punta.y - punta.sy) * Math.min(1, dt * 4);
    const k = secco ? 1 : 1 - Math.exp(-dt * 7); for (const n in v) V[n] += (v[n] - V[n]) * k;
    Object.assign(vista, V); vista.yaw += punta.sx * (scheda >= 0 ? 0.2 : 0.02); vista.x += punta.sx * 3; vista.y = Math.max(3, vista.y - punta.sy * 2);
    const am = mani(y);
    // schede
    const mostra = scheda >= 0 && y > box[1].a - VH * 0.35 && am < 0.1 ? scheda : -1;
    if (mostra !== attiva) { if (attiva < 0 && mostra >= 0) C.sfuma(); attiva = mostra; schede.forEach((s, i) => s.el.classList.toggle('on', i === attiva)); }
    if (scheda >= 0 && am < 0.6) {
      const g = GUIDA[scheda], e = y < box[1].a ? -9 : eta(scheda, q); g.largo = S.larghezza * (stretto() ? 0.86 : 0.54);
      if (e > -9) C.guida(g, e); else C.guida(null);
      if (primaScheda === scheda && etaPrima !== null && etaPrima < 0 && e >= 0 && !secco) { if (scheda > 4) suonoCrepita(0.2, 0.3); else suonoScoppio(0.2, 0.2); }
      if (primaScheda === scheda && etaPrima !== null && etaPrima < -0.9 * TIPI[scheda].sale && e > etaPrima && scheda < 5 && e > -0.95 * TIPI[scheda].sale) suonoLancio(0.2, 0.3);
      primaScheda = scheda; etaPrima = e;
      const s = schede[scheda], x = X(Math.max(e, -1.3)), ora = `${Math.max(0, e).toFixed(1).replace('.', ',')} s`;
      s.rect.setAttribute('width', x.toFixed(1)); s.ago.setAttribute('transform', `translate(${x.toFixed(1)} 0)`); s.ora.setAttribute('transform', `translate(${(x + 9).toFixed(1)} 0)`); if (ora !== ultimaOra) { s.ora.textContent = ora; ultimaOra = ora; }
    } else { C.guida(null); etaPrima = null; }
    // chi scorre vede accendersi la scritta da sola
    const p3 = avanza(3, y); if (y < box[3].a - VH) scrittaFatta = 0;
    if (y > box[3].a - VH * 0.25 && y < box[4].a - VH * 0.5) { if (scrittaFatta < 1) { scrittaFatta = 1; accendiParola(pulisci(parola.value).trim() || 'EVVIVA'); } else if (scrittaFatta < 2 && p3 > 0.55 && S.now - S.parola > 5.4 && !reducedMotion) { scrittaFatta = 2; accendiParola('', 'cuore'); } }
    // e trova lo spettacolo già in scena quando arriva in spiaggia
    if (y > box[5].a - VH * 0.12 && !spett.attivo && !spett.visto) parti();
    if (y < box[4].a - VH * 0.4 && !spett.attivo) { spett.visto = false; fine.hidden = true; }
    suonaSpettacolo(dt);
    const qui = y > box[4].a - VH * 0.5 ? 2 : y > box[3].a - VH * 0.5 ? 1 : y > box[1].a - VH * 0.5 && y < box[2].a ? 0 : -1; nav.forEach((a, i) => a.classList.toggle('qui', i === qui));
    testa.classList.toggle('su-carta', y + 34 > carta[0] && y + 34 < carta[1]); // la testata diventa inchiostro quando passa sul foglio
    if (!coperto) C.passo(dt);
  }

  let accT = 0, accN = 0;
  function qualita(ms) { // scende di livello se i fotogrammi arrivano tardi per un secondo buono
    accT += ms; if (++accN < 50) return; const m = accT / accN; accT = accN = 0;
    if (m > 23 && liv < LIVELLI.length - 1) { liv++; misura(true); }
  }
  if (MANUALE) {
    window.__botto = {
      C, S, spett, passo(s, f = 30) { for (let i = 0; i < Math.round(s * f); i++) fotogramma(1 / f, true); C.render(); }, disegna: () => C.render(), lancio, scrivi, parti, get liv() { return liv; },
    };
    fotogramma(1 / 60, true); C.render();
  } else {
    fotogramma(1 / 60, true); C.render();
    gsap.ticker.add((t, ms) => {
      if (document.hidden) return;
      const dt = Math.min(ms / 1000, 0.05); fotogramma(dt, false);
      if (coperto) return;
      // cielo vuoto e pagina ferma: bastano trenta fotogrammi al secondo per il mare
      if (!C.vivi && fermo > 0.6 && saltati++ % 2) return;
      C.render(); if (C.vivi && ms < 200) qualita(ms);
    });
    window.__botto = { C, S, spett, get liv() { return liv; }, get coperto() { return coperto; } };
  }
  if (daLink) requestAnimationFrame(() => vaiA($('#partitura')));
}

avvia();
