// VELMARA — regia. Un palco solo: apertura → lavorazione (sequenza renderizzata) → composizione dell'anello.
// g: 0–A apertura, A–B film, B–1 composizione. Tutto va avanti con lo scroll, niente torna indietro.
import { gsap, ScrollTrigger, smoothScroll, createPointer, finePointer, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { PASSI, METALLI, GEMME, LAVORI, PIETRE } from './dati.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, params = new URLSearchParams(location.search);
const fermo = reducedMotion || params.has('fermo'); if (fermo) root.classList.add('fermo');
const NG = 24;
const verticale = () => innerWidth / innerHeight < 0.9, dpr = () => Math.min(devicePixelRatio || 1, innerWidth < 900 ? 2 : 1.5);
const A = 0.115, B = 0.80;                       // apertura | film | composizione
const zero = (n) => String(n).padStart(3, '0');
const opa = (el, v) => { const o = v < 0.004 ? 0 : v > 0.996 ? 1 : v; if (el._o === o) return; el._o = o; el.style.opacity = o; };
const immagine = (src) => new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => ok(null); i.src = src; });
const misura = (cv) => { const k = dpr(), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; } return false; };

/* ---------- pellicola: i fotogrammi restano compressi, se ne decodifica una finestra attorno a quello in mostra ---------- */
function pellicola(dir, n) {
  const blob = new Array(n), bmp = new Map(), corso = new Set(); let avviata = null, qui = 0; const raggio = 9;
  const F = { nuovo: false };
  const decodifica = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > raggio + 4 && k < n - 1) { b.close(); return; } bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  F.carica = () => {
    if (avviata) return avviata;
    const ord = [0]; for (const [a, p] of [[8, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < n; k += p) ord.push(k); if (!ord.includes(n - 1)) ord.push(n - 1);
    let j = 0; const uno = async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`${dir}${zero(k)}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= raggio || k === n - 1) decodifica(k); } } catch { /* lo sostituisce il vicino */ } } };
    return (avviata = Promise.all(Array.from({ length: 6 }, uno)));
  };
  F.punta = (f) => { qui = Math.round(f); for (let e = 0; e <= raggio; e++) { decodifica(qui + e); if (e) decodifica(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > raggio + 4 && k < n - 1) { b.close(); bmp.delete(k); } };
  F.vicino = (f) => { let best = null, d = 99; for (const [k, b] of bmp) { if (k === n - 1 && f < n - 2) continue; const e = Math.abs(k - f); if (e < d) { d = e; best = b; } } return best; };
  F.ha = (k) => bmp.get(k); return F;
}

/* ---------- anello che gira: strato del metallo + strato della pietra, 24 pose su 180° (l'anello è simmetrico) ---------- */
const scelta = { metallo: 'giallo', pietra: 'diamante' }, strati = new Map();
const strato = (tipo, nome) => {
  const k = tipo + nome; if (strati.has(k)) return strati.get(k);
  const s = { img: new Array(NG), pronte: 0 }; strati.set(k, s);
  const ord = [0]; for (const [a, p] of [[4, 8], [8, 8], [2, 4], [1, 2]]) for (let i = a; i < NG; i += p) ord.push(i);
  let j = 0; const uno = async () => { while (j < ord.length) { const i = ord[j++]; const im = await immagine(`media/giro/${nome}/${zero(i)}.webp`); if (im) { s.img[i] = im; s.pronte++; anello.sporco = true; } } };
  s.fine = Promise.all(Array.from({ length: 5 }, uno)); return s;
};
const anello = { gradi: 0, vel: 0, sporco: true, cambio: 1, prima: null };
const posa = (s, i) => { i = ((i % NG) + NG) % NG; for (let d = 0; d < NG; d++) { const a = s.img[(i + d) % NG] || s.img[(i - d + NG) % NG]; if (a) return a; } return null; };
function dipingiAnello(cx, W, gradi, met, gem, alfa = 1) {
  const f = (((gradi / 7.5) % NG) + NG) % NG, i = Math.floor(f), q = f - i, M = strato('m', met), G = strato('g', gem);
  for (const [k, a] of [[i, 1], [i + 1, ease(span(q, 0.15, 0.85))]]) { if (a <= 0.01) continue; cx.globalAlpha = a * alfa; const m = posa(M, k), g = posa(G, k); if (m) cx.drawImage(m, 0, 0, W, W); if (g) cx.drawImage(g, 0, 0, W, W); }
  cx.globalAlpha = 1;
}

/* ---------- contenuti ---------- */
const passiT = $('#passiT'); const passi = PASSI.map(([a, b, t, p]) => { const d = document.createElement('div'); d.className = 'passo'; d.innerHTML = `<h2><span class="r"><span>${t}</span></span></h2><p>${p}</p>`; passiT.append(d); return { d, a, b, t: d.querySelector('.r > span'), p: d.querySelector('p') }; });
const gruppo = (dove, dati, nome, icona) => Object.entries(dati).forEach(([k, v]) => { const l = document.createElement('label'); l.className = 'scelta'; l.innerHTML = `<input type="radio" name="${nome}" value="${k}"${scelta[nome] === k ? ' checked' : ''}><span><i style="${icona(k, v)}"></i>${v.n}</span>`; l.firstChild.addEventListener('change', () => cambia(nome, k)); dove.append(l); });
gruppo($('#metalli'), METALLI, 'metallo', (k, v) => `background-image:linear-gradient(135deg, ${v.g[0]} 8%, ${v.g[1]} 34%, ${v.g[2]} 52%, ${v.g[1]} 68%, ${v.g[0]} 96%)`);
gruppo($('#gemme'), GEMME, 'pietra', (k) => `background-size:128%;background-image:url(media/pietre/${k}.webp)`);
$('#nastro').innerHTML = '<div class="opera opera--v"><img src="media/lavori/-1.webp" width="1280" height="1024" loading="lazy" alt=""></div>' + LAVORI.map(([t, p, alt], i) => `<figure class="opera"><img src="media/lavori/${i}.webp" width="1280" height="1024" loading="lazy" alt="${alt}"><figcaption><h2>${t}</h2><p>${p}</p></figcaption></figure>`).join('');

let mm = 54; const msg = $('#msg'); let toccato = false; msg.addEventListener('input', () => { toccato = true; });
const riassunto = () => `Oro ${METALLI[scelta.metallo].n.toLowerCase()} con ${GEMME[scelta.pietra].n.toLowerCase()}, misura ${mm - 40}`;
function racconta(ultimo) { $('#nota').textContent = ultimo === 'pietra' ? GEMME[scelta.pietra].t : METALLI[scelta.metallo].t; $('#mioT').textContent = riassunto(); if (!toccato) msg.value = `Vorrei parlarvi di un anello in ${riassunto().toLowerCase()}.`; mio(); }
function cambia(nome, k) {
  if (scelta[nome] === k) return; anello.prima = { ...scelta }; scelta[nome] = k; anello.toccato = true;
  const s = strato(nome === 'metallo' ? 'm' : 'g', k), via = () => { anello.cambio = 0; gsap.to(anello, { cambio: 1, duration: 0.7, ease: 'power2.inOut', onUpdate: () => { anello.sporco = true; } }); if (!fermo) anello.vel = Math.max(anello.vel, 150); };
  anello.cambio = 0; (s.pronte > 1 ? Promise.resolve() : Promise.race([s.fine, new Promise((r) => setTimeout(r, 900))])).then(via); racconta(nome);
}
const mioCv = $('#mio'); let mioV = false;
function mio() { if (!mioV) return; misura(mioCv); const c = mioCv.getContext('2d'); c.clearRect(0, 0, mioCv.width, mioCv.width); dipingiAnello(c, mioCv.width, anello.gradi, scelta.metallo, scelta.pietra); }
new IntersectionObserver(([e]) => { if (e.isIntersecting) { mioV = true; Promise.all([strato('m', scelta.metallo).fine, strato('g', scelta.pietra).fine]).then(mio); mio(); } }, { rootMargin: '60% 0px' }).observe(mioCv);

/* misura del dito: la striscia di carta si avvolge e si chiude sulla circonferenza scelta */
const mmI = $('#mm'), arco = (r, a0, a1) => { const p = (a) => `${(260 + r * Math.sin(a)).toFixed(2)} ${(260 - r * Math.cos(a)).toFixed(2)}`; return `M${p(a0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`; };
function dito(avv = 1) {
  mm = +mmI.value; const d = mm / Math.PI, r = d * 9.4; $('#mmO').textContent = `${mm} mm`; mmI.setAttribute('aria-valuetext', `${mm} millimetri, misura italiana ${mm - 40}`); $('#mis').textContent = mm - 40; $('#dia').textContent = `${d.toFixed(1).replace('.', ',')} mm di diametro`;
  $('#cerchio .g').setAttribute('r', r + 9); $('#striscia').setAttribute('d', arco(r + 27, 0, Math.max(0.01, avv * 6.27))); $('#quota').setAttribute('d', `M${260 - r} ${262 + r + 58}h${2 * r}M${260 - r} ${255 + r + 58}v14M${260 + r} ${255 + r + 58}v14`);
}
mmI.addEventListener('input', () => { dito(); racconta(); }); dito(fermo ? 1 : 0);

/* modulo dimostrativo */
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const v = ['#nome', '#mail'].map($).filter((i) => { const ko = !i.value.trim(); i.setAttribute('aria-invalid', ko); return ko; }); if (v.length) { v[0].focus(); $('#esito').textContent = 'Mancano il nome e un modo per risponderti.'; return; } $('#esito').textContent = 'Fatto. È un modulo dimostrativo: non abbiamo inviato né salvato nulla.'; });

/* ---------- gesto: girare l'anello ---------- */
const giro = $('#giro');
const ruota = (g) => { anello.gradi += g; anello.sporco = true; giro.setAttribute('aria-valuenow', Math.round(((anello.gradi % 360) + 360) % 360)); };
let presa = null;
giro.addEventListener('pointerdown', (e) => { presa = { x: e.clientX, t: performance.now() }; anello.vel = 0; anello.toccato = true; giro.setPointerCapture(e.pointerId); $('#trascina').classList.add('via'); });
giro.addEventListener('pointermove', (e) => { if (!presa) return; const n = performance.now(), dx = e.clientX - presa.x, g = dx * (300 / giro.clientWidth); ruota(g); anello.vel = lerp(anello.vel, g / Math.max(0.008, (n - presa.t) / 1000), 0.4); presa = { x: e.clientX, t: n }; });
const molla = () => { if (presa && performance.now() - presa.t > 90) anello.vel = 0; presa = null; }; for (const t of ['pointerup', 'pointercancel']) giro.addEventListener(t, molla);
giro.addEventListener('keydown', (e) => { const d = { ArrowLeft: -7.5, ArrowRight: 7.5, ArrowUp: 7.5, ArrowDown: -7.5, PageUp: 45, PageDown: -45 }[e.key]; if (d === undefined && e.key !== 'Home') return; e.preventDefault(); anello.toccato = true; anello.vel = 0; $('#trascina').classList.add('via'); ruota(e.key === 'Home' ? -anello.gradi : d); });
function dipingiGiro() { if (!anello.sporco) return; anello.sporco = false; misura(giro); const c = giro.getContext('2d'), W = giro.width; c.clearRect(0, 0, W, W); if (anello.cambio < 1 && anello.prima) { dipingiAnello(c, W, anello.gradi, anello.prima.metallo, anello.prima.pietra); dipingiAnello(c, W, anello.gradi, scelta.metallo, scelta.pietra, anello.cambio); } else dipingiAnello(c, W, anello.gradi, scelta.metallo, scelta.pietra); }

/* geometria: dove sta l'anello nell'ultimo fotogramma del film (stessa ripresa del giro) */
const FORMATO = () => (verticale() ? { dir: 'media/p/', nf: 48, w: 608, h: 1080, cx: 0.5, cy: 0.5 - 0.22 * 608 / 1080, l: 3.2 / 3.978, ax: 0.5, ay: 0.3 } : { dir: 'media/g/', nf: 64, w: 1280, h: 720, cx: 0.615, cy: 0.5, l: 3.2 / 6.311, ax: 0.62, ay: 0.5 });
let Fo = FORMATO(); const quadroDi = (W, H, z = 1) => { const s = Math.max(W / Fo.w, H / Fo.h) * z, w = Fo.w * s, h = Fo.h * s; return { x: (W - w) * Fo.ax, y: (H - h) * Fo.ay, w, h }; };
const palco = $('#palco');
function mettiGiro() {
  const base = fermo ? $('#componi') : palco, W = base.clientWidth, H = base.clientHeight, q = quadroDi(W, H); let l = Fo.l * q.w, x = q.x + Fo.cx * q.w, y = q.y + Fo.cy * q.h;
  if (fermo) { l = verticale() ? Math.min(W * 0.95, H * 0.46) : Math.min(H * 0.9, W * 0.5); x = verticale() ? W / 2 : W * 0.68; y = verticale() ? H * 0.25 : H * 0.5; }
  Object.assign(giro.style, { width: `${l}px`, height: `${l}px`, left: `${x - l / 2}px`, top: `${y - l / 2}px` }); giro.style.opacity = fermo ? 1 : giro.style.opacity; anello.sporco = true;
  Object.assign($('#trascina').style, { left: `${x}px`, top: verticale() ? '64px' : `${y + l * 0.47}px`, transform: 'translateX(-50%)' });
}

/* ---------- apertura: anello che oscilla con il puntatore, pietre su più piani ---------- */
const pietre = PIETRE.map(([f, x, y, l, z, sf, r, xv, yv], k) => { if (verticale()) { x = xv; y = yv; } const i = new Image(); i.src = `media/pietre/${f}.webp`; i.alt = ''; if (z > 2.5) i.className = 'fr'; Object.assign(i.style, { left: `${x}%`, top: `${y}%`, width: `${l}vmin`, filter: sf ? `blur(${sf}px)` : '' }); $('#pietre').append(i); return { i, z, r, k, e: fermo ? 1 : 0, x }; });
const ferCv = $('#anello'), eroe = new Array(17); let eroeN = 0;
const primo = immagine(`media/eroe/${zero(8)}.webp`).then((i) => { eroe[8] = i; eroeN++; });
function dipingiEroe(f) { const c = ferCv.getContext('2d'), W = ferCv.width; const k = clamp(Math.floor(f), 0, 16), q = f - k; const v = (n) => { for (let d = 0; d < 17; d++) { if (eroe[n + d]) return eroe[n + d]; if (eroe[n - d]) return eroe[n - d]; } return null; }; c.clearRect(0, 0, W, W); const a = v(k), b = v(Math.min(16, k + 1)); if (a) c.drawImage(a, 0, 0, W, W); if (b && b !== a && q > 0.02) { c.globalAlpha = q; c.drawImage(b, 0, 0, W, W); c.globalAlpha = 1; } }

async function avvia() {
  await Promise.all([document.fonts.ready, primo]); misura(ferCv); dipingiEroe(8); mettiGiro(); racconta();
  root.classList.remove('is-boot'); root.classList.add('is-ready');
  addEventListener('resize', () => { Fo = FORMATO(); mettiGiro(); misura(ferCv); dipingiEroe(8); mio(); });
  if (fermo) {
    $('#fermi').innerHTML = PASSI.map(([, , t, p, k]) => `<figure><img src="media/g/${zero(k)}.webp" width="1280" height="720" loading="lazy" alt=""><h2>${t}</h2><p>${p}</p></figure>`).join('');
    strato('m', scelta.metallo); strato('g', scelta.pietra); document.querySelectorAll('[data-vai]').forEach((a) => a.addEventListener('click', (e) => { const d = { film: '#fermi', componi: '#componi' }[a.dataset.vai]; if (d) { e.preventDefault(); $(d).scrollIntoView(); } }));
    const gira = () => { dipingiGiro(); requestAnimationFrame(gira); }; gira(); return;
  }
  /* il resto dell'apertura e la pellicola arrivano dopo il primo quadro */
  (async () => { const ord = [0, 16, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15]; await Promise.all(ord.map((k) => immagine(`media/eroe/${zero(k)}.webp`).then((i) => { eroe[k] = i; eroeN++; }))); })();
  const film = {}; const pel = () => (film[Fo.dir] ??= pellicola(Fo.dir, Fo.nf + 1)); setTimeout(() => pel().carica(), 350);
  const lenis = smoothScroll(), P = createPointer(), corsa = $('#corsa'), cv = $('#film'), cx = cv.getContext('2d'), apre = $('#apre'), comp = $('#componi'), pan = $('#pannello'), pss = $('#passi');
  const st = { g: 0, gv: 0, t0: 0, passo: -1, notte: null, posa: 0 };
  const yDi = (g) => corsa.offsetTop + g * (corsa.offsetHeight - palco.clientHeight);
  const vai = (g) => { const y = yDi(g); if (lenis) lenis.scrollTo(y, { duration: clamp(Math.abs(g - st.g) * 7, 1.2, 4), force: true }); else scrollTo({ top: y, behavior: 'smooth' }); };
  document.querySelectorAll('[data-vai]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); vai({ film: A + 0.02, componi: 0.93, 0: 0 }[a.dataset.vai]); }, true));

  const hr = [...document.querySelectorAll('.apre h1 .r > span')], tuttiGiu = [$('#aprep'), $('#aprec')]; let entra = 0, entrata = { a: 0, r: 0 };
  function quadro(t, dt) {
    st.gv += (st.g - st.gv) * (1 - Math.exp(-dt * 11)); if (Math.abs(st.g - st.gv) < 1e-5) st.gv = st.g; const g = st.gv, u = clamp(g / A), W = palco.clientWidth, H = palco.clientHeight;
    /* apertura */
    apre.style.visibility = u < 1 ? 'visible' : 'hidden';
    if (u < 1) {
      misura(ferCv); const e = ease(u), osc = 8 + Math.sin(t * 0.42) * (finePointer ? 1.6 : 4.4) + P.sx * 5.2; dipingiEroe(clamp(osc + u * 9, 0, 16));
      ferCv.style.transform = `translate3d(${(P.sx * 14 - e * W * 0.05).toFixed(1)}px, ${(P.sy * 9 + Math.sin(t * 0.7) * 7 - e * e * H * 1.15 + (1 - entrata.a) * H * 0.22).toFixed(1)}px, 0) rotate(${(8 + Math.sin(t * 0.5) * 1.3 - e * 16 - (1 - entrata.a) * 26).toFixed(2)}deg) scale(${(1 + e * 0.5 - (1 - entrata.a) * 0.16).toFixed(4)})`; ferCv.style.opacity = entrata.a;
      for (const p of pietre) { const a = p.e, s = Math.sin(t * (0.5 + p.k * 0.07) + p.k * 2.1); p.i.style.transform = `translate3d(${(P.sx * 20 * p.z + (1 - a) * (p.x > 60 ? 1 : -1) * 90).toFixed(1)}px, ${(P.sy * 15 * p.z + s * 9 * p.z - e * H * (0.5 + p.z * 0.75) + (1 - a) * H * 0.5).toFixed(1)}px, 0) rotate(${(s * 5 * p.r + u * 70 * p.r + (1 - a) * 80).toFixed(2)}deg) scale(${(1 + e * p.z * 0.22).toFixed(3)})`; p.i.style.opacity = a; }
      if (entra) { hr.forEach((s, k) => { s.style.transform = `translateY(${(-118 * ease(span(u, 0.1 + k * 0.07, 0.5 + k * 0.07))).toFixed(1)}%)`; }); tuttiGiu.forEach((d, k) => { d.style.opacity = 1 - span(u, 0.06, 0.32); d.style.visibility = u > 0.32 ? 'hidden' : ''; }); }
    }
    /* film: i primi e gli ultimi istanti restano fermi. Quando lo scorrimento si ferma si posa su un fotogramma intero, senza doppi contorni */
    st.posa = clamp(st.posa + (Math.abs(st.g - st.gv) < 2e-4 ? dt * 3 : -dt * 8));
    const q = span(g, A, B), f = clamp((q - 0.045) / 0.93), n0 = f * (Fo.nf - 1), n = lerp(n0, Math.round(n0), ease(st.posa)), z = 1 + (1 - ease(span(u, 0.25, 1))) * 0.14, en = ease(span(u, 0.3, 0.85)), h = span(g, B, B + 0.05), pl = pel(), NF = Fo.nf;
    pl.punta(n); const ka = Math.round(n), b0 = pl.ha(ka) || pl.vicino(n), vuoto = pl.ha(NF);
    const firma = [n.toFixed(2), en.toFixed(3), h.toFixed(3), W, H].join(); if (misura(cv) || firma !== st.firma || pl.nuovo) {
      st.firma = firma; pl.nuovo = false; cx.globalAlpha = 1; const Q = quadroDi(cv.width, cv.height, 1), D = quadroDi(cv.width, cv.height, z); cx.clearRect(0, 0, cv.width, cv.height);
      if (vuoto) cx.drawImage(vuoto, Q.x, Q.y, Q.w, Q.h); if (b0 && en > 0) { const i = Math.floor(n), v = n - i, x = pl.ha(i), y = pl.ha(i + 1); cx.globalAlpha = en * (1 - h); if (x && y && h === 0) { cx.drawImage(x, D.x, D.y + (1 - en) * cv.height * 0.12, D.w, D.h); if (v > 0.04) { cx.globalAlpha = en * ease(span(v, 0.2, 0.8)); cx.drawImage(y, D.x, D.y + (1 - en) * cv.height * 0.12, D.w, D.h); } } else cx.drawImage(b0, D.x, D.y + (1 - en) * cv.height * 0.12, D.w, D.h); cx.globalAlpha = 1; }
      opa(cv, 1);
    }
    const notte = f > 0.07 && f < 0.93 && g < B; if (notte !== st.notte) { st.notte = notte; root.classList.toggle('notte', notte && st.vista !== false); }
    /* didascalie */
    opa(pss, span(u, 0.8, 1) * (1 - span(q, 0.985, 1))); $('#giroG').style.strokeDasharray = `${f.toFixed(4)} 1`;
    const w = u < 0.85 || f > 0.968 ? -1 : passi.findIndex((p) => f >= p.a && f < p.b);
    if (w !== st.passo) { const v = passi[st.passo], o = passi[w]; st.passo = w; passi.forEach((p) => { if (p !== v && p !== o) { gsap.killTweensOf([p.t, p.p]); p.d.style.visibility = 'hidden'; } });
      if (v) { gsap.killTweensOf([v.t, v.p]); gsap.to(v.t, { yPercent: -120, duration: 0.45, ease: 'power3.in' }); gsap.to(v.p, { opacity: 0, duration: 0.3, onComplete: () => { v.d.style.visibility = 'hidden'; } }); }
      if (o) { gsap.killTweensOf([o.t, o.p]); o.d.style.visibility = 'visible'; gsap.fromTo(o.t, { yPercent: 120 }, { yPercent: 0, duration: 0.8, delay: v ? 0.32 : 0.05, ease: 'expo.out' }); gsap.fromTo(o.p, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, delay: v ? 0.5 : 0.2, ease: 'power2.out' }); } }
    /* composizione */
    const c = g > B - 0.001; if (c !== st.comp) { st.comp = c; comp.style.visibility = c ? 'visible' : 'hidden'; }
    if (g > B - 0.25 && !st.giro) { st.giro = 1; strato('m', scelta.metallo); strato('g', scelta.pietra); }
    if (g > B - 0.05 && !st.altri) { st.altri = 1; const m = strato('m', scelta.metallo).fine; m.then(() => { Object.keys(METALLI).forEach((k) => strato('m', k)); setTimeout(() => Object.keys(GEMME).forEach((k) => strato('g', k)), 600); }); }
    if (c) {
      giro.style.opacity = ease(span(h, 0, 0.9)); giro.style.transform = verticale() ? `translateY(${(-H * 0.035 * ease(span(g, B + 0.03, B + 0.1))).toFixed(1)}px)` : ''; [...pan.children].forEach((d, k) => { const v = ease(span(g, B + 0.03 + k * 0.011, B + 0.08 + k * 0.011)); d.style.opacity = v; d.style.transform = `translate3d(0, ${((1 - v) * 46).toFixed(1)}px, 0)`; });
      const tr = $('#trascina'); if (!anello.toccato) tr.style.opacity = span(g, B + 0.07, B + 0.11); else tr.style.opacity = '';
      if (!presa) { const auto = anello.toccato ? 0 : 16 * span(g, B + 0.05, B + 0.09); anello.vel += (auto - anello.vel) * (1 - Math.exp(-dt * 2.1)); if (Math.abs(anello.vel) > 0.4) ruota(anello.vel * dt); }
      dipingiGiro();
    } else if (g < B - 0.02 && !anello.toccato && anello.gradi) { anello.gradi = 0; anello.sporco = true; }
  }
  ScrollTrigger.create({ trigger: corsa, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { st.g = s.progress; }, onRefresh: (s) => { st.g = s.progress; } });
  new IntersectionObserver(([e]) => { st.vista = e.isIntersecting; if (!st.vista) root.classList.remove('notte'); else st.notte = null; }).observe(corsa);

  /* testata: sparisce scendendo, torna salendo */
  let yp = 0; ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { const y = s.scroll(); if (Math.abs(y - yp) < 6) return; $('#testa').classList.toggle('su', y > yp && y > innerHeight * 0.5); yp = y; } });

  /* lavori: il ripiano scorre di lato, i testi salgono quando il pezzo arriva al centro */
  const mq = gsap.matchMedia();
  mq.add('(min-width: 761px)', () => {
    const n = $('#nastro'), scorri = gsap.to(n, { x: () => -(n.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '#lavori', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
    document.querySelectorAll('figure.opera').forEach((o, i) => { gsap.from(o.querySelectorAll('h2, p'), { y: 60, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: i ? { trigger: o, containerAnimation: scorri, start: 'left 88%' } : { trigger: '#lavori', start: 'top 45%' } }); gsap.fromTo(o.querySelector('figcaption'), { x: 50 }, { x: -50, ease: 'none', scrollTrigger: { trigger: o, containerAnimation: scorri, start: 'left right', end: 'right left', scrub: true } }); });
    gsap.from('#lavori .lavori__p', { clipPath: 'inset(0% 14% 0% 14% round 40vh)', ease: 'none', scrollTrigger: { trigger: '#lavori', start: 'top bottom', end: 'top top', scrub: true } });
  });
  mq.add('(max-width: 760px)', () => { document.querySelectorAll('figure.opera').forEach((o) => gsap.from(o.querySelector('img'), { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '#lavori', start: 'top 70%' } })); });

  /* al banco: si entra attraverso un cerchio che si apre, poi si avvicina alle mani */
  const li = document.querySelectorAll('#tappe li'); gsap.set(li, { opacity: 0.65 });
  const tb = gsap.timeline({ scrollTrigger: { trigger: '#sumisura', start: 'top 75%', end: 'bottom bottom', scrub: 0.5 } });
  tb.fromTo('.sumisura__p', { '--c': '7%' }, { '--c': '125%', duration: 0.34, ease: 'power2.in' }, 0).fromTo('#banco', { scale: 1.45 }, { scale: 1.02, duration: 0.42, ease: 'none' }, 0).to('#banco', { scale: 1.16, duration: 0.58, ease: 'none' }, 0.42).from('#smT', { y: 60, opacity: 0, duration: 0.1 }, 0.3);
  li.forEach((l, k) => tb.to(l, { opacity: 1, duration: 0.06 }, 0.42 + k * 0.125));

  gsap.from('.misura__t > *', { y: 44, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '#misura', start: 'top 62%' } });
  const w = { a: 0 }; gsap.to(w, { a: 1, duration: 1.7, ease: 'power2.inOut', onUpdate: () => dito(w.a), scrollTrigger: { trigger: '.misura__d', start: 'top 72%' } });
  gsap.from('#mio', { yPercent: 24, rotation: -14, ease: 'none', scrollTrigger: { trigger: '#contatti', start: 'top bottom', end: 'center center', scrub: 0.6 } });
  gsap.from('#modulo > *', { y: 36, opacity: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '#contatti', start: 'top 58%' } });

  /* entrata */
  const tl = gsap.timeline(); tl.to(entrata, { a: 1, duration: 1.9, ease: 'expo.out' }, 0.05); pietre.forEach((p, k) => tl.to(p, { e: 1, duration: 1.6, ease: 'expo.out' }, 0.3 + k * 0.09));
  gsap.set('.apre__a', { opacity: 1 }); tl.fromTo(hr, { yPercent: 115, y: 0 }, { yPercent: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out' }, 0.2).fromTo(tuttiGiu, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 0.75).add(() => { entra = 1; });
  ScrollTrigger.refresh(); st.gv = st.g; if (st.g > 0.02 || params.has('subito')) tl.progress(1);
  let vista = true; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(corsa); let t0 = performance.now();
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vista && !document.hidden) quadro(n / 1000, dt); });
  if (location.hostname === '127.0.0.1') window.__V = { st, vai, anello, scelta, strati, A, B };
}
avvia();
