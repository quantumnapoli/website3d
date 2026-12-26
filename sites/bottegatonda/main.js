// Bottega Tonda: regia. Lo scroll muove un numero solo, p: la parte intera è il personaggio, i decimali sono
// l'istante dentro il passaggio. Angoli, taglio, giravolta e lettere sono funzioni pure di quell'istante.
import { creaRuota, N } from './ruota.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const scena = $('.scena'), tela = $('#gl'), pista = $('.pista'), radice = document.documentElement;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, tocco = matchMedia('(pointer: coarse)').matches;
// ?fermo=1.1 blocca il passaggio a quel secondo del riferimento; ?da=1 sceglie da quale personaggio
const cerca = new URLSearchParams(location.search), fermo = cerca.get('fermo');

const PERSONAGGI = [
  { nome: 'nonna', riq: [100.3, 32, 1095, 912], fondo: [60, 32, 1368, 912] },
  { nome: 'palombaro', riq: [238.5, 98.8, 1186.3, 806.4], fondo: [215.2, 98.8, 1209.6, 806.4], alta: { riq: [195.4, 131, 1091.4, 742], fondo: [174, 131, 1112.8, 742] } },
  { nome: 'robot', riq: [196.7, 93.2, 1040.4, 825.6], fondo: [172.8, 93.2, 1238.4, 825.6] },
];
const Q = PERSONAGGI.length, PASSI = 4; // la pista ha quattro passaggi: oltre il terzo si ricomincia senza stacco

/* ---------- curve misurate sul riferimento, in secondi ---------- */
const INIZIO = 0.56, FINE = 1.94;
function curva(punti) { // cubica monotona: passa dai punti senza rimbalzi
  const x = punti.map((p) => p[0]), y = punti.map((p) => p[1]), n = x.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
  m[0] = m[n - 1] = 0;
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return (t) => {
    if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1];
    let i = 0; while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s;
    return y[i] * (2 * s3 - 3 * s2 + 1) + h * m[i] * (s3 - 2 * s2 + s) + y[i + 1] * (3 * s2 - 2 * s3) + h * m[i + 1] * (s3 - s2);
  };
}
const esce = curva([[0.6, 0], [0.7, 1.4], [0.78, 4.2], [0.85, 10], [0.9, 17.5], [0.95, 29], [1, 45], [1.033, 58], [1.067, 72], [1.09, 81], [1.133, 97], [1.175, 112], [1.25, 128]]);
const entra = curva([[1, -112], [1.06, -92], [1.1, -76], [1.133, -62], [1.175, -47], [1.217, -34], [1.25, -26.5], [1.3, -19], [1.35, -13], [1.4, -8.8], [1.45, -5.6], [1.5, -3.5], [1.6, -1.2], [1.72, 0]]);
const giroVia = curva([[0.66, 1], [0.78, 0.86], [0.9, 0.51], [1, 0.17], [1.08, 0]]);
const giroVieni = curva([[1.1, 0], [1.17, 0.075], [1.22, 0.23], [1.3, 0.51], [1.4, 0.767], [1.5, 0.89], [1.6, 0.97], [1.7, 1]]);
// il taglio: dove tocca il bordo basso (in larghezze di finestra) e quanto è inclinato rispetto alla verticale
const taglioX = curva([[1.04, 1.5], [1.067, 1.16], [1.088, 0.94], [1.117, 0.47], [1.133, 0.3], [1.15, 0.06], [1.17, -0.3], [1.19, -0.7]]);
const taglioG = curva([[1.04, 20], [1.067, 15.5], [1.088, 11], [1.117, -11], [1.133, -19], [1.15, -24], [1.19, -34]]);
// a metà giro la figura sta un po' più vicina al perno, come se la ruota la portasse indietro
const zoomVia = curva([[0.72, 1], [0.95, 0.95], [1.08, 0.88], [1.2, 0.84]]);
const zoomVieni = curva([[1.08, 0.82], [1.17, 0.87], [1.3, 0.96], [1.5, 1]]);
const liscio = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const istante = (p) => INIZIO + (p - Math.floor(p + 1e-6)) * (FINE - INIZIO);
const RAD = Math.PI / 180;

/* ---------- titoli: ogni lettera è un pezzo a sé, con la crenatura rimessa a mano ---------- */
const pen = document.createElement('canvas').getContext('2d');
const titoli = $$('.titolo').map((el) => {
  const linee = $$('.linea', el).map((r) => {
    const testo = r.textContent.trim(), alto = testo.toUpperCase(); r.textContent = '';
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    const letto = document.createElement('span'); letto.className = 'sr-only'; letto.textContent = testo;
    const lettere = [...testo].map((c) => { const i = document.createElement('i'); if (c === ' ') i.innerHTML = '&nbsp;'; else i.textContent = c; vis.append(i); return i; });
    r.append(letto, vis); return { alto, lettere };
  });
  return { el, linee, firma: '' };
});
function crena() {
  pen.font = '900 100px Montserrat';
  titoli.forEach((t) => t.linee.forEach(({ alto, lettere }) => lettere.forEach((el, i) => {
    if (!i) return; const a = alto[i - 1], b = alto[i];
    el.style.marginLeft = `${((pen.measureText(a + b).width - pen.measureText(a).width - pen.measureText(b).width) / 100).toFixed(4)}em`;
  })));
}
function lettera(el, e, segno) { // e: 0 = al suo posto, 1 = sparita. Esce verso l'alto, entra dal basso
  if (e <= 0) { el.style.cssText = `margin-left:${el.style.marginLeft}`; return; }
  const s = el.style; s.opacity = (1 - e) ** 1.25; s.filter = `blur(${(e * 0.045).toFixed(4)}em)`;
  s.transform = `perspective(4em) translate(${(segno * -0.03 * e).toFixed(4)}em, ${(-segno * 0.13 * e).toFixed(4)}em) rotateY(${(-segno * 74 * e).toFixed(2)}deg) rotate(${(-segno * 5 * e).toFixed(2)}deg)`;
}
function scrivi(A, B, t, passa) {
  titoli.forEach((T, i) => {
    const fase = i === A && (!passa || t < 1.2) ? 1 : i === B && passa && t > 1.2 ? 2 : 0;
    const firma = fase === 0 ? '0' : passa ? `${fase}${t.toFixed(4)}` : '1';
    if (firma === T.firma) return; T.firma = firma;
    T.el.style.visibility = fase ? 'visible' : 'hidden'; T.el.setAttribute('aria-hidden', !(fase === 1 && !passa || fase === 2));
    if (!fase) return;
    T.linee.forEach(({ lettere }, r) => lettere.forEach((el, k) => {
      const f = lettere.length > 1 ? k / (lettere.length - 1) : 0;
      if (quieto) return lettera(el, 0, 1);
      if (fase === 1) lettera(el, passa ? liscio(0, 1, (t - (0.57 + r * 0.2 + f * 0.17)) / 0.18) : 0, 1);
      else lettera(el, 1 - (1 - (1 - Math.min(1, Math.max(0, (t - (1.29 + r * 0.21 + f * 0.2)) / 0.22))) ** 2), -1);
    }));
  });
}

/* ---------- caricamento ---------- */
let ruota = null;
try { ruota = creaRuota(tela, PERSONAGGI); } catch (e) { console.warn('Shader non disponibile:', e.message); }
if (!ruota) { radice.classList.add('no-webgl'); PERSONAGGI.slice(1).forEach((P) => { const i = new Image(); i.alt = ''; i.src = `media/${P.nome}.webp`; $('.riserva').append(i); }); }
const piccola = Math.min(screen.width, screen.height) < 700 || innerWidth < 700;
const immagine = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
const respiro = () => new Promise((r) => requestAnimationFrame(r));
const video = PERSONAGGI.map((P) => {
  const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' }); v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  return v;
});
// il video si scarica intero: così il ciclo e il riavvolgimento non toccano più la rete
async function filma(i) {
  if (quieto || video[i].src) return; const v = video[i], url = `media/${PERSONAGGI[i].nome}${piccola && devicePixelRatio < 2 ? '-m' : ''}.mp4`;
  const r = await fetch(url); if (!r.ok) return; const pezzo = URL.createObjectURL(new Blob([await r.blob()], { type: 'video/mp4' }));
  v.addEventListener('error', () => { if (v.src !== new URL(url, location.href).href) v.src = url; }); v.preload = 'auto'; v.src = pezzo; v.load();
}
const foto = async (i, k) => { const b = await immagine(`media/${PERSONAGGI[i].nome}/${piccola ? 'm' : ''}${String(k).padStart(2, '0')}.webp`); ruota.foto(i, k, b); b.close(); };
async function carica(i) { ruota.fondo(i, await immagine(`media/${PERSONAGGI[i].nome}-fondo.png`)); await foto(i, N - 1); sporco = true; }
async function caricaGiro(i) {
  // prima un fotogramma su quattro, poi gli altri: se si scorre subito la giravolta c'è già, solo più rada
  const tutti = Array.from({ length: N - 1 }, (_, k) => k), ordine = [4, 2, 1].flatMap((d) => tutti.filter((k) => k % d === 0 && (d === 4 || k % (d * 2))));
  for (let j = 0; j < ordine.length; j += 3) { await Promise.all(ordine.slice(j, j + 3).map((k) => foto(i, k).catch(() => {}))); await respiro(); }
}
let sporco = true, primo = 0;
async function avvia() {
  primo = ((Math.round(corsa.progress * PASSI) % Q) + Q) % Q; if (cerca.get('da')) primo = Number(cerca.get('da'));
  await carica(primo); radice.classList.add('pronta');
  filma(primo).catch(() => {});
  const altri = [1, 2].map((d) => (primo + d) % Q);
  await Promise.all(altri.map(carica));
  await caricaGiro(primo); await caricaGiro(altri[0]); await caricaGiro(altri[1]);
  altri.forEach((i) => filma(i).catch(() => {}));
  radice.classList.add('completa');
}

/* ---------- vista e disegno ---------- */
const LIVELLI = [{ punti: tocco ? 2.4e6 : 3.6e6, passi: 14 }, { punti: 1.8e6, passi: 10 }, { punti: 1e6, passi: 7 }, { punti: 5e5, passi: 5 }];
let livello = 0, V = null;
function misura() {
  const W = scena.clientWidth, H = scena.clientHeight, alta = W <= H, dpr = Math.min(3, devicePixelRatio || 1);
  const s = Math.min(dpr, Math.sqrt(LIVELLI[livello].punti / (W * H)));
  tela.width = Math.round(W * s); tela.height = Math.round(H * s);
  const k = (alta ? W / 930 : Math.min(W / 1440, H / 960)) * s, ox = W * s / 2 - 720 * k, oy = (alta ? 0.45 : 0.5) * H * s - 480 * k;
  V = { W, H, s, k, alta, vista: [ox, oy, k], x: (f) => (f * W * s - ox) / k, basso: (H * s - oy) / k }; sporco = true;
}
function taglio(t) { // retta nelle unità del quadro: positiva dalla parte del pannello che entra
  const g = taglioG(t) * RAD, n = [Math.cos(g), Math.sin(g)], x = V.x(taglioX(t));
  return [n[0], n[1], -(n[0] * x + n[1] * V.basso)];
}
const NIENTE = [0, 0, -1e6];
let ultimoP = 0;
function disegna(p) {
  const base = Math.floor(p + 1e-6), passa = p - base > 5e-4, A = ((base % Q) + Q) % Q, B = (A + 1) % Q, t = istante(p);
  scrivi(A, B, t, passa);
  const q = passa && t > 1.11 ? B : A;
  if (q !== mostrato) mostra(q);
  if (!ruota || !ruota.pronto(A) || passa && !ruota.pronto(B)) return;
  const B2 = ruota.pronto(B) ? B : A, meta = passa && !quieto;
  // la scia è lo spazio percorso davvero dall'ultimo fotogramma; a tempo fermo vale un sessantesimo di secondo
  let prima = t; if (meta) prima = fermo !== null ? t - 0.016 : Math.floor(ultimoP + 1e-6) === base ? istante(ultimoP) : t;
  const fretta = (c) => (meta ? Math.abs(c(t) - c(prima)) : 0), corsaA = fretta(giroVia), corsaB = fretta(giroVieni);
  prima = t + Math.max(-0.02, Math.min(0.02, (prima - t) * 0.3));
  const ang = meta ? [esce(prima), esce(t), entra(prima), entra(t)].map((v) => v * RAD) : [0, 0, 0, 0];
  const arco = Math.max(Math.abs(ang[1] - ang[0]), Math.abs(ang[3] - ang[2])) * 620 * V.k;
  ruota.disegna({
    vista: V.vista, alta: V.alta, ang, taglio: meta ? taglio(t) : NIENTE, zoom: meta ? [zoomVia(t), zoomVieni(t)] : [1, 1],
    misto: quieto && passa ? liscio(1, 1.3, t) : undefined,
    passi: arco < 1.5 ? 1 : Math.min(LIVELLI[livello].passi, Math.max(3, Math.ceil(arco / 6))),
    quadri: [
      { i: A, giro: meta ? giroVia(t) : 1, fretta: corsaA, vivo: passa ? 1 - liscio(0.58, 0.74, t) : 1 },
      { i: B2, giro: meta ? giroVieni(t) : 1, fretta: corsaB, vivo: 0 },
    ],
  });
}

/* ---------- animazione di riposo: un video in ciclo per personaggio, vivo solo quando serve ---------- */
function anima(p) {
  if (quieto || !ruota) return;
  const base = Math.floor(p + 1e-6), passa = p - base > 5e-4, A = ((base % Q) + Q) % Q, t = istante(p);
  video.forEach((v, i) => {
    const qui = i === A && (!passa || t < 0.7) && !document.hidden && fermo === null;
    if (qui && v.paused && v.readyState > 1) v.play().catch(() => {});
    else if (!qui && !v.paused) v.pause();
    if (!qui && !(i === A && passa) && v.currentTime > 0 && !v.seeking) v.currentTime = 0; // fuori scena si riavvolge
    if (!v.seeking && (qui || i !== A) && ruota.pronto(i) && (qui || t < 0.6 || t > 1.8 || !ruota.haVideo(i))) { const g = v.currentTime; if (g !== v._g || !ruota.haVideo(i)) { ruota.video(i, v); v._g = g; if (qui) sporco = true; } }
  });
}

let mostrato = -1;
const colori = [0, 1, 2].map((i) => getComputedStyle(radice).getPropertyValue(`--c${i}`).trim());
function mostra(q) {
  mostrato = q; scena.dataset.quadro = q; $('#quale').textContent = `0${q + 1}`;
  radice.style.setProperty('--c', colori[q]); radice.style.background = colori[q]; $('meta[name=theme-color]').content = colori[q];
}

// se i fotogrammi arrivano tardi la risoluzione scende di un gradino, e lì resta
let lenti = 0, visti = 0;
function sorveglia(dt) {
  if (fermo !== null || ++visti < 20 || dt > 0.5) return;
  lenti = dt > 0.024 ? lenti + 1 : Math.max(0, lenti - 0.5);
  if (lenti > (dt > 0.08 ? 4 : 16) && livello < LIVELLI.length - 1) { livello++; lenti = 0; visti = 0; misura(); }
}

const filo = { p: 0 };
let ora0 = 0;
function passo(ora) {
  const dt = (ora - ora0) / 1000 || 0; ora0 = ora;
  if (!document.hidden && V) {
    const p = filo.p, mosso = Math.abs(p - ultimoP) > 1e-5;
    if (!ruota?.gl.isContextLost()) { anima(p); if (mosso || sporco) { sporco = false; disegna(p); } }
    if (mosso) sorveglia(dt);
    ultimoP = p; ricuci(ora);
  }
  requestAnimationFrame(passo);
}

/* ---------- scroll: un passaggio alla volta, e il giro non finisce mai ---------- */
let salto = false, dito = false, ultimoScroll = 0, partito = false;
const corsa = ScrollTrigger.create({
  trigger: pista, start: 'top top', end: 'bottom bottom', invalidateOnRefresh: true,
  snap: quieto ? undefined : { snapTo: 1 / PASSI, duration: { min: 1.1, max: 1.25 }, delay: 0.04, ease: 'none', inertia: false },
  onUpdate: (s) => {
    ultimoScroll = performance.now(); const p = s.progress * PASSI;
    if (salto || fermo !== null) return;
    if (p > 0.02) partito = true;
    if (quieto) { gsap.to(filo, { p: Math.round(p), duration: 0.45, ease: 'none', overwrite: true }); return; }
    gsap.to(filo, { p, duration: 0.32, ease: 'power2.out', overwrite: true });
  },
});
const quota = (n) => corsa.start + (n / PASSI) * (corsa.end - corsa.start);
function porta(n) { // spostamento invisibile: stesso personaggio, altro punto della pista
  salto = true; gsap.killTweensOf(filo); scrollTo({ top: quota(n), behavior: 'instant' }); ScrollTrigger.update(); filo.p = ultimoP = n; salto = false; sporco = true;
}
function ricuci(ora) {
  if (!partito || dito || corre || ora - ultimoScroll < 260) return;
  const n = Math.round(filo.p); if (Math.abs(filo.p - n) > 1e-3 || Math.abs(scrollY - quota(n)) > 2) return;
  if (n === 0) porta(3); else if (n === PASSI) porta(1);
}
let corre = null;
function vai(d) {
  if (corre) return;
  let n = Math.round(corsa.progress * PASSI);
  if (n + d < 0) { porta(n + Q); n += Q; } else if (n + d > PASSI) { porta(n - Q); n -= Q; }
  partito = true;
  if (quieto) return scrollTo({ top: quota(n + d), behavior: 'instant' });
  const da = { y: scrollY }; soffio();
  corre = gsap.to(da, { y: quota(n + d), duration: 1.2 * Math.abs(d), ease: 'none', onUpdate: () => scrollTo({ top: da.y, behavior: 'instant' }), onComplete: () => { corre = null; } });
}
addEventListener('wheel', (e) => { if (corre) { corre.kill(); corre = null; } if (e.deltaY < 0 && scrollY < 2 && !$('dialog[open]')) { partito = true; porta(3); vai(-1); } }, { passive: true });
addEventListener('touchstart', () => { dito = true; if (corre) { corre.kill(); corre = null; } }, { passive: true });
['touchend', 'touchcancel'].forEach((n) => addEventListener(n, () => { dito = false; ultimoScroll = performance.now(); }, { passive: true }));
$$('[data-passo]').forEach((b) => b.addEventListener('click', () => vai(Number(b.dataset.passo))));
$('.marchio').addEventListener('click', (e) => { e.preventDefault(); const q = Math.round(filo.p) % Q; if (q) vai(q === 1 ? -1 : 1); });
addEventListener('keydown', (e) => {
  if ($('dialog[open]') || e.target.closest('button, a') && (e.key === ' ' || e.key === 'Enter')) return;
  const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (d) { e.preventDefault(); vai(d); }
});

/* ---------- suono dei passaggi, spento finché non lo si chiede ---------- */
let aria = null, suona = false;
function soffio() {
  if (!suona || !aria) return;
  const t = aria.currentTime + 0.12, r = aria.createBufferSource(), f = aria.createBiquadFilter(), g = aria.createGain(), b = aria.createBuffer(1, aria.sampleRate * 1.1, aria.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  r.buffer = b; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.42); f.frequency.exponentialRampToValueAtTime(240, t + 1);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.42); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05); r.connect(f).connect(g).connect(aria.destination); r.start(t);
}
$('.suono').addEventListener('click', (e) => { suona = !suona; e.currentTarget.setAttribute('aria-pressed', suona); if (suona) { aria ??= new AudioContext(); aria.resume(); soffio(); } });
let passato = 0; ScrollTrigger.addEventListener('scrollStart', () => { const o = performance.now(); if (!corre && !salto && o - passato > 1200) { passato = o; soffio(); } });

/* ---------- schede ---------- */
$$('[data-scheda]').forEach((b) => b.addEventListener('click', () => $(`#${b.dataset.scheda}`).showModal()));
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-chiudi]')) d.close(); }));

if (ruota) {
  tela.addEventListener('webglcontextlost', (e) => e.preventDefault());
  tela.addEventListener('webglcontextrestored', () => { ruota.ripristina(); video.forEach((v) => { v._g = -1; }); avvia(); });
}

/* ---------- avvio ---------- */
if (fermo !== null) { const da = Number(cerca.get('da') || 0); filo.p = da + Math.min(0.9999, Math.max(0, (parseFloat(fermo) - INIZIO) / (FINE - INIZIO))); }
misura(); mostra(0); addEventListener('resize', misura);
document.fonts.load('900 100px Montserrat', 'NONNA').catch(() => {}).then(() => { crena(); titoli.forEach((t) => { t.firma = ''; }); sporco = true; });
if (ruota) avvia().catch((e) => console.warn('Materiali non caricati:', e.message));
if (fermo === null && !quieto) gsap.from('.testata > *, .nota, .freccia, .piccolo, .bollo', { opacity: 0, duration: 0.7, stagger: 0.04, delay: 0.1, ease: 'power2.out', clearProps: 'opacity' });
requestAnimationFrame((o) => { ora0 = o; passo(o); });
