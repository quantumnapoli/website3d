// CAPOGIRO, regia della pagina. Il binario è il filo: la salita del caricamento, il video in prima fila, i passaggi tra le sezioni,
// il tracciato che disegni, la giornata a tappe, il biglietto con il tuo giro stampato sopra.
import { gsap, ScrollTrigger, smoothScroll, autoReveal, webglAvailable, noWebGLFallback, reducedMotion, isMobile } from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, NS = 'http://www.w3.org/2000/svg';
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const el = (n, a = {}, p = null) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.appendChild(e); return e; };
const mobile = isMobile, calmo = reducedMotion, senzaGL = new URLSearchParams(location.search).has('nowebgl') || !webglAvailable();
if (calmo) root.classList.add('calmo'); if (senzaGL) noWebGLFallback();
const lenis = smoothScroll(); window.__lenis = lenis; if (!calmo) autoReveal();
const vaiA = (y, o = {}) => { if (lenis) lenis.scrollTo(y, { duration: 1.4, ...o }); else window.scrollTo(0, typeof y === 'number' ? y : y.getBoundingClientRect().top + scrollY); };

/* ───────── menu ───────── */
const menu = $('#menu'), apri = $('#apriMenu'), testa = $('#testa'); const chiudiMenu = (v) => { menu.classList.toggle('is-aperto', v); apri.setAttribute('aria-expanded', String(v)); yMenu = scrollY; testata(); };
apri.addEventListener('click', () => chiudiMenu(!menu.classList.contains('is-aperto'))); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiMenu(false); }); menu.addEventListener('click', () => chiudiMenu(false));
let yPrima = 0, yMenu = 0; const tieneAudio = () => { const b = $('#spettacoli').getBoundingClientRect(); return b.top < 40 && b.bottom > innerHeight * 0.8; }; const hero = $('.hero'), giroSez = $('.giro');
function testata() { const y = scrollY, ap = menu.classList.contains('is-aperto'), fineHero = hero.offsetTop + hero.offsetHeight - innerHeight * 0.12, gb = giroSez.getBoundingClientRect(), nelGiro = gb.top < 40 && gb.bottom > innerHeight * 0.6; if (ap && Math.abs(y - yMenu) > 60) { menu.classList.remove('is-aperto'); apri.setAttribute('aria-expanded', 'false'); } if (Math.abs(y - yPrima) > 4) { root.classList.toggle('scende', y > yPrima && y > hero.offsetHeight && !nelGiro && !tieneAudio() && y < document.body.scrollHeight - innerHeight - 40); testa.classList.toggle('is-su', !ap && y > yPrima && y > 200); yPrima = y; } testa.classList.toggle('is-chiara', ap || y > fineHero && !nelGiro); if (nelGiro && !ap) testa.style.color = 'var(--blu)'; else testa.style.color = ''; }
addEventListener('scroll', testata, { passive: true }); testa.addEventListener('focusin', () => testa.classList.remove('is-su'));

/* ───────── suono del giro ───────── */
let sfx = null; const suona = (vol = 0.5) => { if (window.w3dAudio && !window.w3dAudio.on) return; sfx ||= Object.assign(new Audio('media/sfx-montagne-russe.mp3'), { preload: 'auto' }); gsap.killTweensOf(sfx); sfx.currentTime = 0; sfx.volume = vol; sfx.play().catch(() => {}); };
const smorza = () => { if (sfx && !sfx.paused) gsap.to(sfx, { volume: 0, duration: 0.6, onComplete: () => sfx.pause() }); };

/* ───────── hero: video in scrub, frasi, elementi che fluttuano ───────── */
const video = $('#video'), sorg = mobile ? 'media/hero-mobile.mp4' : 'media/hero.mp4'; let pHero = 0, tV = 0, passato = 0;
const quota = { video: 0, scena: 0, font: 0 };
if (calmo) { video.remove(); quota.video = 1; } else {
  (async () => { const r = await fetch(sorg); if (!r.ok) throw 0; const tot = +r.headers.get('content-length') || 5e6, l = r.body.getReader(), p = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); n += value.length; quota.video = Math.min(0.96, n / tot); } video.src = URL.createObjectURL(new Blob(p, { type: 'video/mp4' })); })().catch(() => { video.src = sorg; });
  video.addEventListener('loadeddata', () => { quota.video = 1; }, { once: true }); video.addEventListener('error', () => { if (video.src.startsWith('blob')) return; video.remove(); quota.video = 1; });
}
const frasi = $$('.giro-frase'), heroTesto = $('#heroTesto'), pass = $('#pass'), palle = $$('.palla').map((e, i) => ({ e, z: [1, 1.35, 0.7, 0.45, 0.5][i], f: i * 1.7 })), punt = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { punt.x = e.clientX / innerWidth * 2 - 1; punt.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
/* coriandoli: tre piani di carta che gira, ognuno alla sua distanza */
const cc = $('#coriandoli'), cx = cc.getContext('2d'); let cW = 1, cH = 1, vel = 0; const misuraC = () => { const d = Math.min(devicePixelRatio || 1, 1.5); cW = cc.clientWidth; cH = cc.clientHeight; cc.width = cW * d; cc.height = cH * d; cx.setTransform(d, 0, 0, d, 0, 0); }; misuraC(); addEventListener('resize', misuraC);
const COL = ['#ff6148', '#ffc933', '#ffffff', '#ffffff', '#bfe4f7', '#ff8a75'], carte = Array.from({ length: mobile ? 26 : 62 }, (_, i) => { const z = i % 7 === 0 ? 1.9 : i % 3 === 0 ? 1.1 : 0.62; return { x: Math.random(), y: Math.random(), z, a: Math.random() * 7, va: (Math.random() - 0.5) * 2.6, r: Math.random() * 7, vr: 1.2 + Math.random() * 2.4, f: Math.random() * 7, w: 6 + Math.random() * 4, h: 9 + Math.random() * 7, c: COL[i % 6], t: i % 5 === 0 }; });
function coriandoli(t, dt, k) {
  cx.clearRect(0, 0, cW, cH); if (k <= 0.01) return; cx.globalAlpha = k;
  for (const p of carte) { p.y += dt * (0.034 + 0.03 * p.z) + vel * 0.00028 * p.z; p.x += Math.sin(t * 0.6 + p.f) * dt * 0.016 * p.z; if (p.y > 1.08) { p.y = -0.08; p.x = Math.random(); } if (p.y < -0.1) p.y = 1.06; p.a += p.va * dt; p.r += p.vr * dt; const c = Math.cos(p.r); const X = p.x * cW - punt.sx * 26 * p.z, Y = p.y * cH - punt.sy * 14 * p.z; const sulTesto = mobile ? Y > 60 && Y < cH * 0.34 : X < cW * 0.44 && Y > cH * 0.2 && Y < cH * 0.76; p.o = lerp(p.o ?? (sulTesto ? 0 : 1), sulTesto ? 0 : 1, 0.12); if (p.o < 0.03) continue; cx.globalAlpha = k * p.o; cx.save(); cx.translate(X, Y); cx.rotate(p.a); cx.scale(p.z, p.z * c); cx.fillStyle = p.c; cx.beginPath(); if (p.t) cx.ellipse(0, 0, p.w * 0.6, p.w * 0.6, 0, 0, 7); else cx.rect(-p.w / 2, -p.h / 2, p.w, p.h); cx.fill(); cx.fillStyle = c > 0 ? `rgba(255,255,255,${0.28 * c})` : `rgba(10,30,60,${-0.24 * c})`; cx.fill(); cx.restore(); }
  cx.globalAlpha = 1;
}
let yV = scrollY;
function passoHero(t, dt) {
  const corsa = hero.offsetHeight - innerHeight * 1.0; pHero = clamp(scrollY / corsa); vel = lerp(vel, clamp(scrollY - yV, -90, 90), 0.2); yV = scrollY; if (scrollY > hero.offsetHeight) return; punt.sx += (punt.x - punt.sx) * 0.05; punt.sy += (punt.y - punt.sy) * 0.05;
  const d = video.duration || 6.1, idle = (0.5 - 0.5 * Math.cos(t * 0.55)) * 0.34 * (1 - ss(0, 0.05, pHero)), des = 0.02 + idle + pHero ** 1.05 * (d - 0.42);
  tV = lerp(tV, des, 1 - Math.exp(-dt * 11)); if (video.isConnected && video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - tV) > 1 / 40) video.currentTime = tV;
  const via = ss(0.015, 0.16, pHero); gsap.set(heroTesto, { autoAlpha: 1 - via, x: -via * 60 });
  frasi.forEach((f) => { const a = +f.dataset.da, b = +f.dataset.a, o = ss(a, a + 0.05, pHero) * (1 - ss(b - 0.05, b, pHero)); gsap.set(f, { autoAlpha: o, x: (1 - ss(a, a + 0.07, pHero)) * 70 - ss(b - 0.05, b, pHero) * 60 }); });
  palle.forEach(({ e, z, f }, i) => { const su = pHero * innerHeight * (1.5 + z * 1.9); e.style.transform = `translate3d(${Math.sin(t * 0.5 + f) * 14 * z - punt.sx * 26 * z}px,${Math.sin(t * 0.72 + f) * 16 * z - su - punt.sy * 14 * z}px,0) rotate(${Math.sin(t * 0.5 + f + 0.9) * 4 + vel * 0.12}deg)`; });
  gsap.set(pass, { y: Math.sin(t * 0.8) * 9 + pHero * innerHeight * 1.9, rotationX: Math.sin(t * 0.7) * 7 - punt.sy * 9 + pHero * 200, rotationY: Math.sin(t * 0.53 + 1) * 13 + punt.sx * 13, rotation: 7 + Math.sin(t * 0.4) * 3 });
  coriandoli(t, dt, 1 - ss(0.8, 0.95, pHero));
}
$('#parti').addEventListener('click', () => { suona(0.55); passato = performance.now(); vaiA(hero.offsetHeight - innerHeight * 1.12, { duration: 7, easing: (t) => t * t * (3 - 2 * t) * 0.6 + t * t * 0.4 }); setTimeout(smorza, 6600); });

/* ───────── passaggi: colline, binario, trenino ───────── */
const CURVE = {
  a: { v: [[-40, 150], [120, 170], [330, 60], [560, 196], [800, 250], [1040, 140], [1240, 90], [1480, 190]], t: [[-40, 262], [240, 214], [520, 268], [820, 316], [1100, 250], [1480, 268]] },
  b: { v: [[-40, 60], [180, 90], [400, 230], [660, 236], [900, 96], [1080, 62], [1290, 190], [1480, 226]], t: [[-40, 214], [260, 262], [560, 306], [880, 244], [1180, 268], [1480, 300]] },
  c: { v: [[-40, 226], [160, 196], [360, 74], [540, 120], [720, 232], [930, 210], [1120, 110], [1300, 96], [1480, 176]], t: [[-40, 304], [300, 236], [660, 300], [1010, 262], [1480, 258]] },
  d: { v: [[-40, 120], [200, 200], [420, 230], [640, 110], [820, 70], [1040, 206], [1240, 240], [1480, 160]], t: [[-40, 236], [300, 298], [700, 232], [1080, 302], [1480, 252]] },
  e: { v: [[-40, 190], [150, 110], [340, 90], [560, 220], [760, 236], [1000, 120], [1180, 128], [1480, 230]], t: [[-40, 270], [320, 226], [680, 306], [1080, 240], [1480, 306]] },
  f: { v: [[-40, 70], [170, 100], [400, 236], [620, 246], [700, 160], [640, 74], [560, 150], [650, 246], [900, 236], [1130, 120], [1300, 120], [1480, 216]], t: [[-40, 220], [300, 270], [640, 312], [1000, 276], [1240, 236], [1480, 296]] },
};
const liscia = (p) => { let d = `M${p[0]}`; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`; } return d; };
function vagone(g, i, k = 1, giallo = '#ffc933') { const e = el('g', {}, g), c = el('g', { transform: `translate(0 ${11 * k})` }, e); for (const x of [-13, 13]) el('circle', { cx: x * k, cy: -12.5 * k, r: 4 * k, fill: '#0f2b42' }, c); el('rect', { x: -23 * k, y: -30 * k, width: 46 * k, height: 17 * k, rx: 7 * k, fill: i % 2 ? '#17384f' : giallo }, c); el('rect', { x: -23 * k, y: -19 * k, width: 46 * k, height: 6 * k, rx: 3 * k, fill: i % 2 ? giallo : '#ff6148' }, c); for (const x of [-10, 8]) { el('rect', { x: (x - 4) * k, y: -40 * k, width: 8 * k, height: 12 * k, rx: 4 * k, fill: ['#ff6148', '#17384f', '#8fcdea'][(i + (x > 0)) % 3] }, c); el('circle', { cx: x * k, cy: -44 * k, r: 4.4 * k, fill: '#fff', stroke: '#17384f', 'stroke-width': 1.2 * k }, c); } return e; }
const passaggi = $$('.passaggio').map((box, n) => {
  const q = CURVE[box.dataset.curva], svg = el('svg', { viewBox: mobile ? '330 0 780 400' : '0 0 1440 400', preserveAspectRatio: 'none' }, box), dopo = getComputedStyle(box).getPropertyValue('--a').trim(), da = getComputedStyle(box).getPropertyValue('--da').trim();
  if (mobile) svg.setAttribute('viewBox', '200 0 1040 400'); const via = el('path', { d: liscia(q.v), fill: 'none' }); const L0 = (svg.appendChild(via), via.getTotalLength());
  const pil = ['#ffffff', '#cdeaf8'].includes(da) || n === 2 ? '#a9c6d8' : '#fff', colPil = da === '#ffffff' || da === '#ffc933' || da === '#eef8fd' || da === '#cdeaf8' ? (da === '#ffc933' ? '#fff' : '#a9c6d8') : pil;
  const g0 = el('g', { stroke: colPil, 'stroke-width': 7, 'stroke-linecap': 'round' }, svg); for (let s = 26; s < L0; s += 104) { const a = via.getPointAtLength(s), b = via.getPointAtLength(s + 2); if (b.x <= a.x + 1) continue; if (q.v.length > 9 && a.x > 530 && a.x < 730 && a.y < 200) continue; el('path', { d: `M${a.x} ${a.y + 16}V340` }, g0); }
  el('path', { d: `${liscia(q.t)}V402H-40Z`, fill: dopo }, svg);
  const coral = n === 5 ? '#ff6148' : '#ff6148'; el('path', { d: via.getAttribute('d'), fill: 'none', stroke: coral, 'stroke-width': 15, 'stroke-dasharray': '4 15', transform: 'translate(0 8)' }, svg); el('path', { d: via.getAttribute('d'), fill: 'none', stroke: coral, 'stroke-width': 6, transform: 'translate(0 16)' }, svg); via.setAttribute('stroke', coral); via.setAttribute('stroke-width', '5'); svg.appendChild(via);
  const tr = el('g', {}, svg), v = [0, 1, 2, 3].map((i) => vagone(tr, i, 1.12, da === '#ffc933' ? '#fff' : '#ffc933')); return { box, via, L: L0, v, u: -1, svg };
});
function passoPassaggi() { for (const p of passaggi) { const b = p.box.getBoundingClientRect(); if (b.bottom < -40 || b.top > innerHeight + 40) continue; const u = calmo ? 0.5 : clamp((innerHeight * 1.0 - b.top) / (innerHeight * 0.86 + b.height)); if (Math.abs(u - p.u) < 0.0004) continue; p.u = u; const sx = b.width / (mobile ? 1040 : 1440), sy = b.height / 400, k = sy / sx; p.v.forEach((g, i) => { const s = clamp(u * (p.L + 260) - i * 56 - 30, 0.1, p.L - 0.1), a = p.via.getPointAtLength(Math.max(0, s - 4)), c = p.via.getPointAtLength(Math.min(p.L, s + 4)), m = p.via.getPointAtLength(s); g.setAttribute('transform', `translate(${m.x} ${m.y}) rotate(${Math.atan2(c.y - a.y, c.x - a.x) * 57.296}) scale(1 ${1})`); }); } }

/* ───────── disegna il tuo giro ───────── */
let giro = null, sagoma = null; const palco = $('#palco'), voce = $('#giroVoce'), nf = new Intl.NumberFormat('it-IT'), NOMI = { dolce: 'Dolce', forte: 'Forte', capogiro: 'Capogiro', mano: 'disegnato da te' };
function circuito(c, nome) {
  $$('[data-pronto]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.pronto === nome)));
  const g = c.anelli, sp = c.spinte.length; $('#dTot').textContent = `${nome === 'mano' ? 'Il tuo tracciato' : `Tracciato ${NOMI[nome]}`}: fino a ${Math.round(c.hMax)}\u00a0m e ${Math.round(c.vMax)}\u00a0km/h, ${g ? `${g} ${g === 1 ? 'giro' : 'giri'} della\u00a0morte` : 'nessun giro della morte'}, ${Math.round(c.durata)}\u00a0secondi.${sp ? ` ${sp === 1 ? 'Una spinta' : `${sp} spinte`} (in giallo) dove serviva più velocità.` : ''}`;
  const d = []; for (let i = 0; i <= 120; i++) { const p = c.P[Math.min(c.n - 1, Math.round(i / 120 * c.n))]; d.push(`${(i * 2).toFixed(1)} ${(61 - p[1] / 52 * 58).toFixed(1)}`); } const dd = `M${d.join('L')}`; $('#profiloL').setAttribute('d', dd); const pa = $('#profiloA'); pa.setAttribute('d', dd); pa.setAttribute('pathLength', '1'); pa.style.strokeDasharray = '0 1';
  // sagoma per il biglietto: il giro visto di lato
  const x0 = c.x0, w = c.x1 - c.x0, f = Math.min(290 / w, 66 / c.hMax); sagoma = `M${c.P.filter((_, i) => i % 3 === 0).map((p) => `${(150 + (p[0] - x0 - w / 2) * f).toFixed(1)} ${(76 - p[1] * f).toFixed(1)}`).join('L')}Z`; $('#tGiro path').setAttribute('d', sagoma); $('#tGiroN').textContent = nome === 'mano' ? 'Il giro che hai disegnato tu' : `Il tuo giro: ${NOMI[nome]}`;
  if (nome === 'mano') voce.textContent = `Pronto. ${$('#dTot').textContent}`;
}
const dH = $('#dH'), dV = $('#dV'), dS = $('#dStato'), pA = $('#profiloA'); let mossa = 0, suonato = false;
function dati(d) { if (d.arrivo) { suonato = false; return; } dH.textContent = Math.round(d.h); dV.textContent = Math.round(d.v); dS.textContent = d.v < 0.5 ? 'In stazione' : d.m === 1 ? 'La catena porta su il treno' : d.m === 2 ? 'Spinta: il treno prende velocità' : d.m === 3 ? 'Frena, si torna in stazione' : 'Corre con la sua energia'; pA.style.strokeDasharray = `${d.u.toFixed(3)} 1`; if (mossa && !suonato && d.v > 34 && d.m !== 1) { suonato = true; mossa = 0; suona(0.5); } }
const guida = $('#guida'), guidaT = $('#guidaT'); const BASE = guidaT.textContent;
function stato(m, extra) {
  palco.classList.toggle('is-disegno', m === 'disegno'); palco.classList.toggle('is-prima', m === 'prima'); guida.hidden = m !== 'disegno'; if (m === 'disegno') { guidaT.textContent = extra === 'corta' ? 'La linea è troppo corta: falla più lunga, da un lato all’altro.' : BASE; if (extra === 'corta') voce.textContent = guidaT.textContent; } const b = $('#bPrima'); b.setAttribute('aria-pressed', String(m === 'prima')); b.textContent = m === 'prima' ? 'Vista esterna' : 'Prima fila';
}
async function avviaGiro() {
  const { creaGiro } = await import('./giro.js'); quota.scena = 0.5; await new Promise((r) => setTimeout(r, 30));
  giro = creaGiro({ canvas: $('#gl'), foglio: $('#foglio'), palco, mobile, ridotto: calmo, suStato: stato, suDati: dati, suCircuito: circuito }); window.__giro = giro;
  const usato = () => { mossa = 1; suonato = false; }, pausa = $('#bPausa'), mostraP = () => { pausa.classList.toggle('is-fermo', !giro.corre); pausa.setAttribute('aria-label', giro.corre ? 'Ferma il trenino' : 'Fai partire il trenino'); }; mostraP();
  $('#bDisegna').addEventListener('click', () => { usato(); centra(); giro.disegna(); $('#bAnnulla').focus({ preventScroll: true }); }); $('#bAnnulla').addEventListener('click', () => { giro.annulla(); $('#bDisegna').focus({ preventScroll: true }); });
  $$('[data-pronto]').forEach((b, i, l) => { b.addEventListener('click', () => { usato(); giro.pronto(b.dataset.pronto); }); b.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); const q = l[(i + k + l.length) % l.length]; q.focus(); q.click(); } }); });
  $('#bPrima').addEventListener('click', () => { const v = giro.modo !== 'prima'; if (v) { usato(); if (!giro.corre) { giro.corri(true); mostraP(); } } giro.prima(v); }); pausa.addEventListener('click', () => { giro.corri(!giro.corre); mostraP(); if (!giro.corre) smorza(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && giro.modo === 'disegno') { giro.annulla(); $('#bDisegna').focus({ preventScroll: true }); } });
  new IntersectionObserver(([e]) => { giro.visibile(e.isIntersecting); if (!e.isIntersecting) { smorza(); if (giro.modo === 'disegno') giro.annulla(); } }, { rootMargin: '60px' }).observe(palco);
  if (!calmo) ScrollTrigger.create({ trigger: giroSez, start: 'top 95%', end: () => `top+=${innerHeight * 0.45} top`, scrub: true, onUpdate: (s) => giro.intro(ss(0, 1, s.progress)) });
}
function centra() { const b = giroSez.getBoundingClientRect(); if (b.top > 1 || b.bottom < innerHeight) vaiA(b.top + scrollY + (b.top > 0 ? 2 : giroSez.offsetHeight - innerHeight - 2), { duration: 0.6 }); }

/* ───────── attrazioni: filtro per intensità e altezza ───────── */
const voci = $$('.att'), alt = $('#altezza'), altV = $('#altV'), omino = $('#omino'), conta = $('#conta'); let int = 'tutte';
function filtra(anima = true) {
  const h = +alt.value, pos = anima && !calmo ? new Map(voci.filter((v) => !v.hidden).map((v) => [v, v.getBoundingClientRect()])) : null; let n = 0, cambia = false;
  voci.forEach((v) => { const ok = (int === 'tutte' || v.dataset.int === int) && h >= +v.dataset.min; if (ok) n++; if (v.hidden === ok) { v.hidden = !ok; cambia = true; } });
  altV.textContent = `${h} cm`; alt.setAttribute('aria-valuetext', `${h} centimetri`); omino.setAttribute('transform', `translate(${20 - 20 * h / 200} ${100 - 100 * h / 200}) scale(${h / 200})`); conta.textContent = `${n} ${n === 1 ? 'attrazione' : 'attrazioni'} su ${voci.length}`; $('#vuoto').hidden = n > 0;
  if (!cambia) return; if (pos) voci.forEach((v) => { if (v.hidden) return; const a = pos.get(v), b = v.getBoundingClientRect(); gsap.killTweensOf(v); if (a) { if (a.left !== b.left || a.top !== b.top) gsap.fromTo(v, { x: a.left - b.left, y: a.top - b.top }, { x: 0, y: 0, duration: 0.7, ease: 'expo.out', clearProps: 'transform' }); } else gsap.fromTo(v, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', clearProps: 'all' }); });
  clearTimeout(filtra.t); filtra.t = setTimeout(() => ScrollTrigger.refresh(), 260);
}
const scegliInt = (f) => { int = f; $$('[data-f]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f))); }; $$('[data-f]').forEach((b) => b.addEventListener('click', () => { scegliInt(b.dataset.f); filtra(); })); alt.addEventListener('input', () => filtra()); filtra(false);
$('#soloPiccoli').addEventListener('click', () => { scegliInt('tutte'); alt.value = 99; filtra(false); vaiA($('.filtri').getBoundingClientRect().top + scrollY - 110); });

/* ───────── mappa ───────── */
const LUOGHI = { capogiro: [899, 238], torre: [1760, 267], nave: [303, 391], giostra: [958, 691], catene: [736, 608], dolcevento: [1092, 517], ruota: [1247, 494], tazze: [780, 821], autoscontro: [1141, 850], tronchi: [1641, 640], trenino: [334, 655], mongolfiere: [428, 820], scivoli: [225, 755], arena: [1527, 918], ingresso: [881, 1002] }, NOME = Object.fromEntries(voci.map((v) => [v.dataset.k, [$('.att__nome', v).textContent, +v.dataset.min]]));
const AREE = [['tutto', 'Tutto il parco', 'Dall’ingresso alla Piazza delle Giostre si arriva dritti. Da lì partono i sentieri per tutte le altre aree.', []], ['quota', 'Alta Quota', 'Le attrazioni più alte e veloci, lungo tutto il lato del bosco.', ['capogiro', 'torre', 'nave']], ['piazza', 'Piazza delle Giostre', 'Il centro del parco: giostre per tutti, chioschi e panchine.', ['giostra', 'ruota', 'catene', 'tazze', 'autoscontro', 'dolcevento']], ['bosco', 'Bosco Piccolo', 'L’area per i bimbi, con il trenino che gira tra gli alberi.', ['trenino', 'mongolfiere', 'scivoli']], ['riva', 'Riva', 'Il laghetto con lo scivolo d’acqua. Ci si bagna un po’.', ['tronchi']], ['arena', 'Arena', 'Tre spettacoli al giorno, con posti a sedere all’aperto.', ['arena']]];
NOME.arena = ['Arena degli spettacoli', 0]; const mSvg = $('#mappaSvg'), zone = $('#zone'), segni = $('#segni'), scheda = $('#scheda'), aree = $('#aree'), vista = { x: 0, y: 0, w: 2000, h: 1334 }; const base = mobile ? { x: 0, y: 20, w: 2000, h: 1300 } : { x: 0, y: 0, w: 2000, h: 1334 }; let areaOra = '';
const ZONE = {
  quota: [[200, 380], [440, 240], [560, 110], [760, 90], [900, 200], [1300, 230], [1700, 230], [1810, 300], [1800, 480], [1640, 480], [1480, 500], [1000, 462], [500, 480], [260, 510]],
  piazza: [[650, 590], [760, 545], [940, 484], [1260, 470], [1390, 600], [1330, 740], [1260, 930], [980, 910], [700, 900], [650, 740]],
  bosco: [[130, 740], [220, 620], [420, 610], [490, 700], [530, 800], [480, 900], [300, 880], [150, 890]],
  riva: [[1430, 650], [1500, 575], [1650, 556], [1820, 610], [1865, 720], [1790, 812], [1640, 832], [1490, 775]],
  arena: [[1345, 970], [1400, 885], [1530, 860], [1690, 940], [1695, 1040], [1560, 1118], [1400, 1085]],
};
function segno(k, testo, cls, off) { const p = LUOGHI[k]; if (!p) return; const area = cls.includes('area'), f = mobile ? (area ? 54 : 62) : 36, w = testo.length * f * 0.56 + f * 1.4, h = f * 1.75, g = el('g', { class: `segno ${cls}`, 'data-k': k }, segni), x = clamp(p[0], w / 2 + 10, 1990 - w / 2), y = p[1] - off; el('path', { d: `M${x} ${y}V${p[1]}` }, g); el('rect', { x: x - w / 2, y: y - h, width: w, height: h, rx: h / 2 }, g); el('text', { x, y: y - h * 0.31 }, g).textContent = testo; g.dataset.x = p[0]; g.dataset.y = p[1]; return g; }
for (const [id, n, , l] of AREE) {
  if (id !== 'tutto') { const z = el('path', { class: 'zona', d: liscia([...ZONE[id], ZONE[id][0]]) + 'Z', 'data-area': id }, zone); z.addEventListener('click', () => area(id)); z.addEventListener('pointerenter', () => $(`[data-area="${id}"]`, aree).classList.add('is-su')); }
  const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.area = id; b.addEventListener('click', () => area(id)); b.addEventListener('pointerenter', () => $(`.zona[data-area="${id}"]`)?.classList.add('is-su')); b.addEventListener('pointerleave', () => $(`.zona[data-area="${id}"]`)?.classList.remove('is-su')); aree.appendChild(b);
}
for (const k of Object.keys(NOME)) segno(k, NOME[k][0], 'segno--att', 34);
for (const [id, n, , l] of AREE) if (l.length) segno(l[0], n, 'segno--area', { quota: 60, piazza: 40, bosco: 60, riva: 70, arena: 44 }[id] * (mobile ? 0.8 : 1)); 
function area(id, scelta = null, anima = true) {
  areaOra = id; const [, n, d, l] = AREE.find((a) => a[0] === id); $$('button', aree).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.area === id))); $$('.zona').forEach((z) => { z.classList.toggle('is-qui', z.dataset.area === id); z.classList.remove('is-su'); });
  $$('.segno--att', segni).forEach((g) => { g.classList.toggle('is-su', l.includes(g.dataset.k)); g.classList.toggle('is-scelta', g.dataset.k === scelta); if (g.dataset.k === scelta) segni.appendChild(g); }); mSvg.classList.toggle('is-vicino', id !== 'tutto');
  scheda.innerHTML = `<p>${d}</p>${l.length ? `<ul>${l.map((k) => `<li>${NOME[k][0]} <small>${k === 'arena' ? 'mattina, pomeriggio e sera' : NOME[k][1] ? `da ${NOME[k][1]} cm` : 'per tutti'}</small></li>`).join('')}</ul>` : ''}`;
  let v = base; if (id !== 'tutto') { const p = ZONE[id], xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), m = 70, r = base.w / base.h; let x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m, w = x1 - x0, h = y1 - y0; if (w / h > r) h = w / r; else w = h * r; const cx2 = (x0 + x1) / 2, cy = (y0 + y1) / 2; v = { x: cx2 - w / 2, y: cy - h / 2, w, h }; }
  const f = () => { const k = vista.w / base.w; $$('.segno--att', segni).forEach((g) => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k}) translate(${-g.dataset.x} ${-g.dataset.y})`)); mSvg.setAttribute('viewBox', `${vista.x.toFixed(1)} ${vista.y.toFixed(1)} ${vista.w.toFixed(1)} ${vista.h.toFixed(1)}`); }; gsap.killTweensOf(vista); if (anima && !calmo) gsap.to(vista, { ...v, duration: 1.3, ease: 'power3.inOut', onUpdate: f }); else { Object.assign(vista, v); f(); }
}
area('tutto', null, false);
$$('[data-mappa]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.mappa, a = AREE.find((q) => q[3].includes(k)); vaiA($('.mappa__corpo').getBoundingClientRect().top + scrollY - (mobile ? 80 : innerHeight * 0.05)); setTimeout(() => area(a[0], k), calmo ? 0 : 700); }));

/* ───────── spettacoli: tre luci sulla stessa scena ───────── */
const spe = $$('#spe li'), speF = $('#speFisso'), ari = $$('.arena img'), speS = $('#spettacoli'); let ora = -1;
const mostraSpe = (i) => { if (i === ora) return; ora = i; spe.forEach((l, k) => { l.classList.toggle('is-ora', k === i); $('button', l).setAttribute('aria-expanded', String(k === i)); }); };
ScrollTrigger.create({ trigger: speS, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: ({ progress: p }) => { const a = ss(0.24, 0.42, p), b = ss(0.6, 0.8, p); $('.cielo--2').style.opacity = ari[1].style.opacity = a; $('.cielo--3').style.opacity = ari[2].style.opacity = b; speF.style.color = b > 0.42 ? '#fff' : ''; mostraSpe(p < 0.33 ? 0 : p < 0.7 ? 1 : 2); if (!calmo) gsap.set('.arena', { scale: 0.96 + p * 0.1, transformOrigin: '50% 80%' }); } }); mostraSpe(0);
spe.forEach((l, i) => $('button', l).addEventListener('click', () => vaiA(speS.offsetTop + (speS.offsetHeight - innerHeight) * [0.08, 0.5, 0.92][i], { duration: 1.1 })));

/* ───────── prepara la visita: tappe lungo il binario ───────── */
const GIORNATE = {
  piccoli: [['Mattina', 'Trenino del Bosco', 'Si comincia piano, con un giro tra gli alberi.'], ['Mattina', 'Piccolo Circo', 'All’Arena, prima che faccia caldo.'], ['Pranzo', 'Tavoli all’ombra', 'Nel Bosco Piccolo, anche con il pranzo da casa.'], ['Pomeriggio', 'Mongolfiere e scivoli', 'Dopo il riposo, a pochi passi dai tavoli.'], ['Prima di uscire', 'Cavalli in Piazza', 'L’ultima giostra è sulla strada dell’uscita.']],
  famiglia: [['Mattina', 'Ventolino', 'Le montagne russe da fare insieme, da 100 cm.'], ['Mattina', 'Capogiro, a turno', 'Un genitore sale con i grandi, l’altro va al trenino con i piccoli.'], ['Pranzo', 'Piazza delle Giostre', 'Chioschi e panchine, a metà strada da tutto.'], ['Pomeriggio', 'Tuffo dei Tronchi', 'Nelle ore più calde, con la maglietta di ricambio.'], ['Sera', 'Luci e musica', 'Lo spettacolo della sera all’Arena, tutti insieme.']],
  grandi: [['Mattina', 'Capogiro', 'Subito, appena si apre l’Alta Quota.'], ['Mattina', 'Strapiombo', 'È dall’altro lato della stessa area.'], ['Pranzo', 'Chioschi in piazza', 'Prima si mangia, poi si aspetta un po’.'], ['Pomeriggio', 'Barcaccia e Autoscontro', 'E il Tuffo dei Tronchi per rinfrescarsi.'], ['Sera', 'Ruota Grande', 'Tutto il parco illuminato, visto dall’alto.']],
};
const via = $('#giornataVia'), tappe = $('#tappe'); let viaP, viaT, viaV = 0;
{ const oriz = mobile ? [[34, 0], [34, 40], [18, 120], [44, 220], [16, 330], [44, 430], [20, 520]] : [[-20, 92], [60, 84], [200, 26], [330, 88], [440, 92], [560, 30], [700, 86], [820, 94], [930, 40], [1060, 88], [1220, 90]]; via.setAttribute('viewBox', mobile ? '0 0 60 520' : '0 0 1200 130'); const d = liscia(oriz); el('path', { d, fill: 'none', stroke: '#ff6148', 'stroke-width': mobile ? 13 : 15, 'stroke-dasharray': '3 11', opacity: 0.55, 'vector-effect': 'non-scaling-stroke' }, via); viaP = el('path', { d, fill: 'none', stroke: '#ff6148', 'stroke-width': 5, 'vector-effect': 'non-scaling-stroke' }, via); viaT = el('g', {}, via); for (let i = 0; i < 3; i++) vagone(viaT, i, mobile ? 0.62 : 1); }
function posaTappa() { const L = viaP.getTotalLength(); [...viaT.children].forEach((g, i) => { const s = clamp(viaV * L - i * (mobile ? 32 : 50), 0.1, L - 0.1), a = viaP.getPointAtLength(Math.max(0, s - 3)), b = viaP.getPointAtLength(Math.min(L, s + 3)), m = viaP.getPointAtLength(s); const r = via.getBoundingClientRect(), k = mobile ? r.height / 520 : r.width / 1200 || 1; g.setAttribute('transform', mobile ? `translate(${m.x} ${m.y}) scale(1 ${1 / k}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 57.296})` : `translate(${m.x} ${m.y}) scale(${1 / k} 1) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 57.296})`); }); }
function chi(k) { $$('[data-chi]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.chi === k))); tappe.innerHTML = GIORNATE[k].map(([q, t, d]) => `<li><small>${q}</small><b>${t}</b><span>${d}</span></li>`).join(''); const o = { v: 0 }; if (calmo) { viaV = 0.5; posaTappa(); return; } gsap.killTweensOf(chi); gsap.to(o, { v: 1, duration: 2.6, ease: 'power1.inOut', onUpdate: () => { viaV = 0.1 + o.v * 0.86; posaTappa(); } }); gsap.from(tappe.children, { y: 26, opacity: 0, duration: 0.6, stagger: 0.4, ease: 'power3.out', clearProps: 'all' }); }
$$('[data-chi]').forEach((b, i, l) => { b.addEventListener('click', () => chi(b.dataset.chi)); b.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); const q = l[(i + k + l.length) % l.length]; q.focus(); q.click(); } }); });
chi('famiglia'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { chi($('[data-chi][aria-checked=true]').dataset.chi); o.disconnect(); } }, { threshold: 0.4 }).observe($('.giornata'));

/* ───────── biglietto di prova ───────── */
const SING = { Adulti: 'adulto', Ragazzi: 'ragazzo', Bimbi: 'bimbo' }; let quando = 'Giornata intera';
function biglietto() { $('#tQ').textContent = quando; let tot = 0; const r = $$('#persone li').map((l) => { const n = +l.dataset.n; tot += n; $('output', l).textContent = n; const [m, p] = $$('button', l); m.disabled = n === 0; p.disabled = n >= 9; return n ? `<li>${n} ${n === 1 ? SING[l.dataset.p] : l.dataset.p.toLowerCase()}</li>` : ''; }).join(''); $('#tP').innerHTML = r || '<li>Aggiungi chi entra</li>'; $('#stampa').disabled = !tot; }
$$('#quando button').forEach((b) => b.addEventListener('click', () => { quando = b.dataset.v; $$('#quando button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); biglietto(); })); $$('#persone li').forEach((l) => $$('button', l).forEach((b, i) => b.addEventListener('click', () => { l.dataset.n = clamp(+l.dataset.n + (i ? 1 : -1), 0, 9); biglietto(); }))); biglietto();
$('#stampa').addEventListener('click', () => { const t = $('#ticket'); if (!calmo) { gsap.killTweensOf(t); gsap.timeline().fromTo(t, { yPercent: -103, rotation: 0, y: 0 }, { yPercent: 0, duration: 1.7, ease: 'steps(24)' }).to(t, { y: 10, rotation: 1.6, transformOrigin: '20% 0%', duration: 0.5, ease: 'back.out(3)' }).to(t, { y: 0, rotation: 0, duration: 0.7, ease: 'elastic.out(1,.5)' }, '+=0.5'); if (mobile) vaiA($('.macchina').getBoundingClientRect().top + scrollY - 90, { duration: 1 }); } $('#bigVoce').textContent = 'Biglietto di prova stampato. Non è valido per l’ingresso e nessun dato è stato inviato.'; });

/* ───────── ciclo e caricamento ───────── */
let tP = 0; const giroT = () => { const t = performance.now() / 1000, dt = Math.min(0.05, t - tP || 0.016); tP = t; if (!calmo) passoHero(t, dt); passoPassaggi(); }; gsap.ticker.add(giroT); if (calmo) coriandoli(0, 0, 1);
const carica = $('#carica'), cv = $('#caricaVia'), ct = $('#caricaTreno'), cl = cv.getTotalLength(); cv.style.strokeDasharray = `${cl}`; let cu = 0, finito = false; const inizio = performance.now();
const posaC = (u) => { const s = u * cl, a = cv.getPointAtLength(Math.max(0, s - 3)), b = cv.getPointAtLength(Math.min(cl, s + 3)), m = cv.getPointAtLength(s); cv.style.strokeDashoffset = cl - s; ct.setAttribute('transform', `translate(${m.x} ${m.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 57.3})`); }; posaC(0);
document.fonts.load('500 40px "Red Hat Display"').finally(() => { quota.font = 1; }); if (senzaGL) { quota.scena = 1; $('#giroTesta h2').textContent = 'Il tracciato Capogiro'; $('#giroP').textContent = 'Tre giri della morte dopo la prima discesa. Per disegnare il tuo serve un browser con la grafica 3D attiva.'; } else avviaGiro().catch((e) => { console.warn('CAPOGIRO: scena 3D non disponibile', e); noWebGLFallback(); }).finally(() => { quota.scena = 1; });
const attesa = () => { if (finito) return; const q = quota.video * 0.6 + quota.scena * 0.3 + quota.font * 0.1; cu += (q * 0.63 - cu) * 0.14; posaC(cu); if (q > 0.995 && cu > 0.615 || performance.now() - inizio > 9000) { finito = true; gsap.ticker.remove(attesa); $('#caricaNota').textContent = 'Tieniti forte'; const o = { u: cu }; const apriP = () => { root.classList.add('is-ready'); ScrollTrigger.refresh(); if (location.hash && $(location.hash)) setTimeout(() => window.scrollTo(0, $(location.hash).offsetTop), 50); }; if (calmo) { carica.remove(); apriP(); return; } apriP(); gsap.timeline({ onComplete: () => carica.remove() }).to(o, { u: 1, duration: 0.75, ease: 'power2.in', onUpdate: () => posaC(o.u) }).to(carica, { clipPath: 'inset(0 0 0 100%)', duration: 0.6, ease: 'power3.inOut' }, 0.5).from('.hero h1', { x: 60, opacity: 0, duration: 0.9, ease: 'expo.out' }, 0.75).from('.hero__tasti > *', { y: 30, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'expo.out', clearProps: 'all' }, 0.95); } }; carica.style.clipPath = 'inset(0 0 0 0%)'; gsap.ticker.add(attesa);
testata();
