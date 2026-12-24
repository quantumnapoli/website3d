// Regia della pagina: Liuteria Cordalunga.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, span } from './_shared/engine/flat/index.js';
import { Palco, TEMPI } from './palco.js';
import { Tesa, suono, NOTE } from './corde.js';
import { VERNICI, SINTOMI, MISURE, CORDE } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo');
html.classList.toggle('fermo', fermo);
const COL = { blu: '#2b3fd6', bianco: '#ffffff', limone: '#f5ec52', rosa: '#ffb8cf', turchese: '#17b9ae' };
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const lenis = fermo ? null : smoothScroll();

// ───────── palco
const palco = new Palco($('#palco'), { fermo });
palco.colori = { a: COL.turchese, b: COL.rosa, c: COL.blu };
const punta = createPointer({ smooth: .06, idle: false });
const nome = $('.nome'); const lettere = [...nome.textContent].map((c) => { const s = document.createElement('span'); s.textContent = c; return s; });
nome.replaceChildren(...lettere); let centri = [];
const misuraNome = () => { centri = lettere.map((l) => { const r = l.getBoundingClientRect(); return r.left + r.width / 2; }); };
const passi = $$('.didascalia'), apre = $('.apre'), palcoEl = $('.palco');
const TESTA = $('.testa');
let inScena = true, sporco = true, vel = 0;
function quadro(t) {
  if (!inScena) return;
  palco.mx = fermo ? 0 : punta.sx; palco.my = fermo ? 0 : punta.sy;
  const viva = palco.corde.some((c) => c.v.viva(t)) || palco.orlo.some((v) => v.viva(t));
  if (fermo && !sporco && !viva) return;
  palco.disegna(t); sporco = false;
  if (palco.T < .12) lettere.forEach((l, i) => { const y = clamp(palco.onda(centri[i]) * 1.1, -26, 26); l.style.transform = Math.abs(y) > .1 ? `translateY(${y.toFixed(1)}px)` : ''; });
}
function testi(T) {
  const via = span(T, .03, .10); apre.style.opacity = 1 - via; apre.style.transform = `translateY(${-via * 46}px)`; apre.style.visibility = via >= 1 ? 'hidden' : '';
  for (const p of passi) {
    const [a, b] = TEMPI[p.dataset.passo]; const u = span(T, a - .015, a + .025) * (b > 1 ? 1 : 1 - span(T, b, b + .03));
    p.style.opacity = u; p.style.visibility = u < .02 ? 'hidden' : 'visible'; p.style.transform = `translateY(${(1 - u) * (T < (a + b) / 2 ? 30 : -30)}px)`;
  }
}
await palco.carica();
if (!fermo) {
  ScrollTrigger.create({
    trigger: '#scena', start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => {
      palco.T = s.progress; testi(s.progress); tono();
      // lo scorrimento muove l'aria: le corde tremano, senza suono
      const v = Math.min(1, Math.abs(s.getVelocity()) / 2600); vel += v;
      if (vel > 1.6 && s.progress < TEMPI.tavola[1]) { vel = 0; const i = Math.floor(Math.random() * 4); if (!palco.corde[i].v.tiro) palco.pizzica(i, .25 + Math.random() * .5, (Math.random() < .5 ? -1 : 1) * (3 + v * 7), false); }
    },
    onToggle: (s) => { inScena = s.isActive || scrollY < innerHeight; },
  });
} else {
  // senza movimento: la scena è ferma e i pezzi si leggono uno sotto l'altro
  const f = document.createElement('div'); f.className = 'pezzi';
  const im = { suona: ['violino-corde', 'Le corde del violino viste da vicino'], tavola: ['violino-corde', 'La tavola del violino con le due effe'], riccio: ['riccio', 'Manico, piroli e riccio di profilo'], fondo: ['fondo', 'Il fondo in acero marezzato'] };
  passi.forEach((p) => { const [src, alt] = im[p.dataset.passo]; const d = document.createElement('div'); d.className = 'pezzo pezzo--' + p.dataset.passo; const i = new Image(); i.src = `media/${src}.webp`; i.alt = alt; i.loading = 'lazy'; d.append(i, p); f.append(d); });
  $('#scena').append(f);
}
new IntersectionObserver((e) => { inScena = e[0].isIntersecting; sporco = true; }).observe($('#scena'));
palco.eventi(palcoEl);
const tasti = $$('.piroli button');
palco.onPizzica = (i) => { const b = tasti.find((x) => +x.dataset.corda === i); if (b && !fermo) gsap.fromTo(b, { rotation: 0 }, { keyframes: { rotation: [0, -14, 6, 0] }, duration: .5, overwrite: true }); sporco = true; };
const daTasto = (i) => { suono.sblocca(); palco.pizzica(i, .62, palco.max() * .85); };
tasti.forEach((b) => b.addEventListener('click', () => daTasto(+b.dataset.corda)));
const rimisura = () => { palco.misura(); misuraNome(); sporco = true; };
addEventListener('resize', rimisura); document.fonts.ready.then(rimisura); rimisura(); if (!fermo) testi(0);
gsap.ticker.add(() => quadro(performance.now() / 1000));

// entrata: il violino arriva da destra e le corde si assestano
html.classList.replace('is-boot', 'is-ready');
if (!fermo && scrollY < 40 && !new URLSearchParams(location.search).has('pronto')) {
  gsap.to(palco, { ingresso: 1, duration: 1.7, ease: 'none', onComplete: () => [3, 2, 1, 0].forEach((i, k) => gsap.delayedCall(k * .11, () => palco.pizzica(i, .3 + k * .1, 9 - k, false))) });
  gsap.from(lettere, { yPercent: 60, opacity: 0, duration: .9, stagger: .045, ease: 'power3.out', delay: .25, clearProps: 'opacity', onComplete: misuraNome });
  gsap.from('.apre__testo > *', { y: 26, opacity: 0, duration: .9, stagger: .12, delay: .8, ease: 'power3.out', clearProps: 'all' });
} else palco.ingresso = 1;
palco.resto.then(() => { sporco = true; });
setTimeout(() => suono.prepara(), 2500);

// ───────── testata
const cordaTesta = new Tesa($('.testa__corda'), { n: 1, bordo: false, spess: [1.5] });
$$('.testa__voci a').forEach((a) => a.addEventListener('pointerenter', () => { if (!mouse || fermo) return; const r = a.getBoundingClientRect(); cordaTesta.pizzica(0, (r.left + r.width / 2) / innerWidth, 5); }));
const bs = $('.testa__suono'); const dici = () => { bs.setAttribute('aria-pressed', suono.acceso); $('span', bs).textContent = suono.acceso ? 'Suono acceso' : 'Suono spento'; bs.setAttribute('aria-label', suono.acceso ? 'Suono delle corde acceso. Spegni' : 'Suono delle corde spento. Accendi'); };
suono.ascolta.push(dici); dici(); bs.addEventListener('click', () => suono.imposta(!suono.acceso));
const bm = $('.testa__menu'); const apri = (v) => { bm.setAttribute('aria-expanded', v); bm.textContent = v ? 'Chiudi' : 'Menu'; TESTA.classList.toggle('aperta', v); v ? lenis?.stop() : lenis?.start(); document.body.style.overflow = v ? 'hidden' : ''; };
bm.addEventListener('click', () => { const v = bm.getAttribute('aria-expanded') !== 'true'; apri(v); if (v) $('.testa__voci a').focus({ preventScroll: true }); });
$$('.testa__voci a').forEach((a) => a.addEventListener('click', () => apri(false)));
const zone = [['.strumenti', 'ink', '#ffffff'], ['.nascita', 'ink', COL.limone], ['.misura', 'misura', ''], ['.riparazioni', 'ink', COL.rosa], ['.noleggio', 'ink', '#ffffff'], ['.corde', 'chiaro', COL.blu], ['.prova', 'ink', COL.limone], ['.fondo', 'chiaro', '#1d1233']];
let PIANO = COL.turchese;
let tonoMisura = 'ink';
function tono() {
  let k = 'ink', f = COL.turchese; const y = 34;
  if ($('#scena').getBoundingClientRect().bottom > y) { const T = fermo ? 0 : palco.T; f = fermo && scrollY > 40 ? '#ffffff' : T < .05 ? 'transparent' : T < .688 ? COL.turchese : T < .888 ? COL.rosa : COL.blu; if (T >= .888) k = 'chiaro'; }
  else for (const [s, t, c] of zone) if ($(s).getBoundingClientRect().top <= y) { k = t; f = c || PIANO; }
  TESTA.style.setProperty('--fascia', f);
  if (k === 'misura') k = tonoMisura; if (TESTA.dataset.tono !== k) TESTA.dataset.tono = k;
}
addEventListener('scroll', tono, { passive: true }); tono();
$('.testa__menu').addEventListener('keydown', (e) => { if (e.key === 'Escape') apri(false); }); $('.testa__voci').addEventListener('keydown', (e) => { if (e.key === 'Escape') { apri(false); bm.focus(); } });

// ───────── corde che dividono le sezioni: vibrano quando le attraversi
const tese = $$('.tesa').map((el) => {
  const n = +el.dataset.n || 1; const T = new Tesa(el, { n, passoY: 24, y0: el.classList.contains('rotaia') ? 60 : 44, sonora: false });
  if (!fermo) ScrollTrigger.create({ trigger: el, start: 'top 82%', end: 'bottom 8%', onUpdate: (t) => { const v = Math.abs(t.getVelocity()); if (v > 260 && Math.random() < .10) T.pizzica(Math.floor(Math.random() * n), .2 + Math.random() * .6, Math.sign(t.getVelocity()) * -Math.min(22, 7 + v / 160)); }, onToggle: (t) => { if (t.isActive) for (let i = 0; i < n; i++) gsap.delayedCall(i * .07, () => T.pizzica(i, .35 + i * .1, 20 - i * 3)); } });
  return T;
});

// ───────── strumenti appesi
if (!fermo) $$('.appeso').forEach((a, i) => {
  const f = $('.appeso__foto', a); gsap.set(f, { transformOrigin: '50% 0%' });
  const dondola = (g) => gsap.fromTo(f, { rotation: gsap.getProperty(f, 'rotation') }, { keyframes: { rotation: [g, -g * .62, g * .36, -g * .18, 0] }, duration: 4.2, ease: 'sine.inOut', overwrite: true });
  ScrollTrigger.create({ trigger: f, start: 'top 85%', end: 'bottom top', onEnter: () => dondola(i ? -4 : 4), onUpdate: (() => { let u = 0; return (t) => { const v = t.getVelocity(); if (Math.abs(v) > 900 && performance.now() - u > 2600) { u = performance.now(); dondola(Math.sign(v) * 2.4); } }; })() });
  f.addEventListener('pointerenter', () => dondola(3));
  gsap.from($('.appeso__testo', a), { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: $('.appeso__testo', a), start: 'top 88%' } });
});
if (!fermo) {
  gsap.fromTo('.violoncello__foto', { clipPath: 'inset(0% 0% 0% 46%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.violoncello', start: 'top 90%', end: 'top 12%', scrub: true } });
  gsap.fromTo('.violoncello__foto img', { scale: 1.18, xPercent: 5 }, { scale: 1, xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.violoncello', start: 'top bottom', end: 'bottom top', scrub: true } });
}

// ───────── riprese: partono quando si vedono e si fermano sull'ultimo fotogramma
$$('video[data-una-volta]').forEach((v) => {
  if (fermo) { v.removeAttribute('src'); return; }
  new IntersectionObserver((e) => { if (e[0].isIntersecting) { if (v.ended || v.paused) { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); } } else if (!v.paused) v.pause(); }, { threshold: .35 }).observe(v);
});

// ───────── come nasce: il dito scorre sulla corda insieme alla lettura
const fasi = $$('.nascita li');
if (!fermo) {
  ScrollTrigger.create({ trigger: '.nascita ol', start: 'top 62%', end: 'bottom 50%', onUpdate: (s) => $('.filo').style.setProperty('--p', s.progress) });
  fasi.forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 62%', end: 'bottom 46%', toggleClass: 'viva' }));
} else fasi.forEach((l) => l.classList.add('viva'));

// ───────── vernice
const mis = $('.misura'), imgV = $('.misura__foto img');
Object.entries(VERNICI).forEach(([k, v]) => {
  const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="vernice" value="${k}"${k === 'arancio' ? ' checked' : ''}><span class="pennellata pennellata--${k}" aria-hidden="true"></span><span>${v.nome}</span>`; $('.vernici').append(l);
  $('input', l).addEventListener('change', () => vernicia(k));
});
function vernicia(k, subito) {
  const v = VERNICI[k]; mis.style.setProperty('--piano-misura', v.piano); document.body.style.setProperty('--piano-misura', v.piano); PIANO = v.piano; mis.style.color = v.testo; tonoMisura = v.testo === '#ffffff' ? 'chiaro' : 'ink'; tono();
  $('.misura__frase').textContent = v.frase; imgV.style.filter = v.filtro === 'none' ? 'hue-rotate(0deg) saturate(1) brightness(1)' : v.filtro;
  if (!subito && !fermo) gsap.fromTo('.misura__foto', { x: 0 }, { keyframes: { x: [0, -10, 6, -3, 0] }, duration: .7, ease: 'sine.inOut' });
}
vernicia('arancio', true);
if (!fermo) gsap.fromTo('.misura__foto', { xPercent: 26 }, { xPercent: -4, ease: 'none', scrollTrigger: { trigger: '.misura', start: 'top bottom', end: 'bottom top', scrub: true } });

// ───────── sceglie un problema
const cap = $('.risposta');
const scegli = (lista, box, dato, su) => {
  lista.forEach(([k, testo], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = testo; b.dataset.k = k; box.append(b); b.addEventListener('click', () => vai(i, true)); });
  const bb = $$('button', box);
  const vai = (i, utente) => { bb.forEach((b, j) => { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }); su(lista[i][0], utente); };
  box.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (bb.indexOf(document.activeElement) + d + bb.length) % bb.length; bb[i].focus(); vai(i, true); });
  vai(dato, false);
};
scegli(SINTOMI.map((s, i) => [i, s.q]), $('.sintomi'), 3, (i, u) => {
  // sul telefono la risposta si apre sotto la riga toccata, senza dover scorrere
  if (innerWidth <= 760) $$('.sintomi button')[i].after(cap); else if (cap.parentNode.className === 'sintomi') $('.riparazioni__video').append(cap);
  cap.textContent = SINTOMI[i].r; if (u && !fermo) gsap.fromTo(cap, { x: 28, opacity: 0 }, { x: 0, opacity: 1, duration: .5, ease: 'power3.out' }); });

// ───────── misura per chi studia
const cur = $('#braccio'), viol = $('.noleggio__violino'), riga = $('.riga');
for (let c = 0; c <= 60; c += 1) { const i = document.createElement('i'); i.style.left = `${c / 60 * 100}%`; if (c % 10 === 0) { i.className = 'dieci'; i.dataset.c = c; } else if (c % 5 === 0) i.className = 'cinque'; riga.append(i); }
let vecchia = '';
const misuraB = () => {
  const v = +cur.value, m = MISURE.find((x) => v >= x.da); $('.noleggio output').textContent = `${String(v).replace('.', ',')} cm`;
  cur.style.setProperty('--q', (v - 34) / 32); viol.style.setProperty('--l', m.tot / 60);
  if (m.n !== vecchia) { vecchia = m.n; $('.noleggio__esito strong').textContent = m.n; $('.noleggio__esito span').textContent = `Violino ${m.n === '4/4' ? 'intero' : m.n}: cassa di circa ${String(m.cassa).replace('.', ',')} cm, lungo ${String(m.tot).replace('.', ',')} cm.`; if (!fermo) gsap.fromTo('.noleggio__esito strong', { yPercent: 24 }, { yPercent: 0, duration: .5, ease: 'back.out(2.4)' }); }
};
cur.addEventListener('input', misuraB); misuraB();

// ───────── quattro corde a tutta larghezza
const q4 = $('.corde__quattro'); const spazio = () => (innerWidth < 760 ? 74 : 92);
const quattro = new Tesa(q4, { n: 4, passoY: spazio(), bordo: false, sonora: true, note: ['sol', 're', 'la', 'mi'], spess: [6.2, 5, 4, 2.8] });
addEventListener('resize', () => { quattro.passoY = spazio(); quattro.misura(); });
[['Sol', 'La più grave'], ['Re', ''], ['La', 'Quella che dà il tono all’orchestra'], ['Mi', 'La più acuta']].forEach(([n, d], i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pirolo'; b.innerHTML = `<span>${n}</span>`; b.setAttribute('aria-label', `Pizzica la corda di ${n}`); b.style.setProperty('--i', i); q4.append(b);
  b.addEventListener('click', (e) => { suono.sblocca(); quattro.pizzica(i, .3, 24, true); });
});
if (fermo) quattro.pizzica = (i) => suono.suona(['sol', 're', 'la', 'mi'][i], .8);
scegli([['sintetiche', 'Sintetiche'], ['acciaio', 'Acciaio'], ['budello', 'Budello']], $('.scelta'), 0, (k, u) => {
  const c = CORDE[k]; $('.corde__frase').textContent = c.t; q4.style.setProperty('--corda', c.colore); quattro.corde.forEach((x) => { x.v.smorza = c.smorza; });
  if (u && !fermo) [0, 1, 2, 3].forEach((i) => gsap.delayedCall(i * .06, () => quattro.pizzica(i, .4, 20, false)));
});
if (!fermo) ScrollTrigger.create({ trigger: q4, start: 'top 75%', onEnter: () => [0, 1, 2, 3].forEach((i) => gsap.delayedCall(i * .12, () => quattro.pizzica(i, .3 + i * .1, 24, false))) });
// tasti 1-4: suonano le corde in vista
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type === 'text') return; const k = '1234'.indexOf(e.key); if (k < 0 || !e.key.trim()) return;
  const r = q4.getBoundingClientRect(); if (r.top < innerHeight * .9 && r.bottom > 0) { suono.sblocca(); quattro.pizzica(k, .3, 24, true); } else if (inScena && palco.T < TEMPI.tavola[1]) daTasto(3 - k);
});

// ───────── entrate dei titoli
if (!fermo) $$('.strumenti h2, .nascita h2, .misura h2, .riparazioni h2, .noleggio h2, .corde h2, .prova h2').forEach((h) => {
  const par = h.textContent.split(' '); h.setAttribute('aria-label', h.textContent); h.innerHTML = par.map((p) => `<span class="pz" aria-hidden="true"><i>${p}</i></span>`).join(' ');
  gsap.from($$('i', h), { yPercent: 115, duration: .95, stagger: .05, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 86%' } });
});

// ───────── modulo dimostrativo
$('.modulo').addEventListener('submit', (e) => {
  e.preventDefault(); const d = new FormData(e.target), n = (d.get('nome') || '').trim(), er = $('.modulo__errore'), es = $('.modulo__esito');
  if (!n) { er.textContent = 'Scrivi il tuo nome per comporre la richiesta.'; es.textContent = ''; $('#nome').setAttribute('aria-invalid', 'true'); $('#nome').focus(); return; }
  er.textContent = ''; $('#nome').removeAttribute('aria-invalid'); es.textContent = `«Sono ${n} e vorrei provare ${d.get('cosa')}, meglio ${d.get('quando')}.» È un esempio: nessun messaggio è partito.`;
});
addEventListener('load', () => ScrollTrigger.refresh());
window.__cl = { palco, suono, quattro };
