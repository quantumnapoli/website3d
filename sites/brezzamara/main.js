// Brezzamara: regia della pagina. Lo scroll spruzza piano, il gesto spruzza davvero; le stesse gocce diventano note, profumi e nome.
import { THREE, gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion, isMobile, loadTexture } from './_shared/engine/core.js';
import { FAMIGLIE, PROFUMI, DOMANDE } from './js/dati.js';
import { creaNuvola } from './js/nuvola.js';
import { creaPiatto } from './js/piatto.js';
import { stampa } from './js/disegni.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), tratto = (v, a, b) => lim((v - a) / (b - a)), dolce = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const radice = document.documentElement, minuscola = (s) => s[0].toLowerCase() + s.slice(1);
const ALTO = isMobile || innerWidth / innerHeight < .82; radice.classList.toggle('alto', ALTO); // schermo verticale: serve la ripresa verticale
const conGL = !/nowebgl/.test(location.search) && webglAvailable(), FERMA = reducedMotion || !conGL; if (!conGL) noWebGLFallback(); radice.classList.toggle('ferma', FERMA);

// ---------- contenuti dal catalogo ----------
$('.note__fam').innerHTML = FAMIGLIE.map((f, i) => `<div class="fam" style="--i:${i}"><div class="fam__fig"></div><div class="fam__t"><h3>${f.nome}<small>${['note di testa', 'note di cuore', 'note di fondo'][i]}</small></h3><p>${['Si sentono subito e svaniscono per prime.', 'Arrivano dopo, con le erbe della costa.', 'Restano sulla pelle più a lungo di tutte.'][i]}</p><div class="fam__voci">${f.note.map((n) => `<button type="button" aria-pressed="false" data-f="${i}">${n}</button>`).join('')}</div></div></div>`).join('');
$('.schede').innerHTML = PROFUMI.map((p, i) => `<article class="scheda" id="s-${p.id}" style="--f0:${p.fondo[0]};--f1:${p.fondo[1]};--i:${p.inchiostro}"><div class="scheda__testo">
  <h3>${p.nome}</h3><p class="scheda__frase" style="--k:1">${p.frase}</p>
  <dl class="piramide" style="--k:2">${['Testa', 'Cuore', 'Fondo'].map((t, k) => `<dt>${t}</dt><dd>${p.note[k].map((n, j) => (j ? minuscola(n) : n)).join(', ')}</dd>`).join('')}<dt>Quando</dt><dd>${p.quando}</dd><dt>Dove</dt><dd>${p.dove}</dd></dl>
  <button class="aggiungi" type="button" aria-pressed="false" data-p="${i}" style="--k:3">Aggiungi ai campioni</button></div><div class="scheda__fig"></div></article>`).join('');
$('.indice').innerHTML = PROFUMI.map((p) => `<a href="#${p.id}">${p.nome}</a>`).join('');
PROFUMI.forEach((p) => $('.collezione').insertAdjacentHTML('beforeend', `<i class="ancora" id="${p.id}"></i>`));
$('.domande').innerHTML = DOMANDE.map((d, i) => `<fieldset><legend>${d.testo}</legend><div>${d.voci.map((v, j) => `<label><input type="radio" name="d${i}" value="${j}"><span>${v[0]}</span></label>`).join('')}</div></fieldset>`).join('');
$('.strisce').innerHTML = PROFUMI.map((p, i) => `<button class="striscia" type="button" aria-pressed="false" data-p="${i}" style="--i:${i};--curva:0;--t:${p.tinta}"><span class="striscia__carta"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><b>${p.nome}</b></button>`).join('');

// ---------- campioni: la stessa scelta vale nelle schede, nelle strisce e in testata ----------
const scelti = []; let avviso = '';
function cambia(i) {
  const k = scelti.indexOf(i); avviso = '';
  if (k >= 0) scelti.splice(k, 1); else if (scelti.length < 3) scelti.push(i); else avviso = `Il set è già completo: togli un campione per aggiungere ${PROFUMI[i].nome}.`;
  dipingi();
}
function dipingi() {
  $$('[data-p]').forEach((b) => { const si = scelti.includes(+b.dataset.p); b.setAttribute('aria-pressed', String(si)); if (b.classList.contains('aggiungi')) b.textContent = si ? 'Nel set di campioni' : scelti.length === 3 ? 'Set completo, vai ai campioni' : 'Aggiungi ai campioni'; });
  $('.posti').innerHTML = [0, 1, 2].map((k) => { const p = PROFUMI[scelti[k]]; return p ? `<li><i style="--t:${p.tinta}"></i>${p.nome}<button type="button" data-via="${scelti[k]}" aria-label="Togli ${p.nome}">Togli</button></li>` : `<li><i></i>Campione ${k + 1}</li>`; }).join('');
  $('.conta').textContent = scelti.length; const m = 3 - scelti.length, b = $('#chiedi'); b.disabled = m > 0; b.textContent = m === 3 ? 'Scegline tre' : m === 2 ? 'Ancora due' : m === 1 ? 'Ancora uno' : 'Conferma il set'; $('.esito').textContent = avviso;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]'), v = e.target.closest('[data-via]');
  if (b) { const i = +b.dataset.p; if (b.classList.contains('aggiungi') && scelti.length === 3 && !scelti.includes(i)) vai('#campioni'); else cambia(i); }
  if (v) { cambia(+v.dataset.via); $('.striscia').focus({ preventScroll: true }); }
});
$('#chiedi').addEventListener('click', () => { $('.esito').textContent = `Il tuo set: ${scelti.map((i) => PROFUMI[i].nome).join(', ')}. In un sito vero, da qui partirebbe la richiesta.`; });
dipingi();

// ---------- scroll ----------
const lenis = smoothScroll();
const vai = (q) => { const el = $(q); if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView(); };
document.addEventListener('click', (e) => { const a = e.target.closest('.note__esito a, .consiglio a'); if (a && lenis) { e.preventDefault(); vai(a.getAttribute('href')); } });
$('.testa__apri').addEventListener('click', () => menu(!radice.classList.contains('menu-su'))); $$('.menu a').forEach((a) => a.addEventListener('click', () => menu(false)));
function menu(su) { radice.classList.toggle('menu-su', su); $('.testa__apri').setAttribute('aria-expanded', String(su)); if (lenis) su ? lenis.stop() : lenis.start(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && radice.classList.contains('menu-su')) { menu(false); $('.testa__apri').focus(); } });
gsap.fromTo('.uso__foto img', { yPercent: -7 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.uso__foto', start: 'top bottom', end: 'bottom top', scrub: true } });
if (!reducedMotion) {
  gsap.from('.metro i', { scaleX: 0, duration: 1.5, ease: 'power3.inOut', scrollTrigger: { trigger: '.metro', start: 'top 82%' } });
  gsap.from('.striscia__carta, .striscia b', { yPercent: 40, opacity: 0, duration: 1, ease: 'power3.out', stagger: .05, scrollTrigger: { trigger: '.strisce', start: 'top 82%' } });
  $$('.trova h2, .nasce h2, .campioni h2, .uso__foto h2').forEach((h) => gsap.from(h, { y: 44, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 92%' } }));
}

// ---------- note: tocca e scopri dove si trova ----------
const sel = new THREE.Vector3(), selV = new THREE.Vector3(); let nota = null;
$('.note__fam').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const era = nota === b; $$('.fam__voci button').forEach((x) => x.setAttribute('aria-pressed', 'false')); nota = era ? null : b; selV.set(0, 0, 0);
  if (era) { $('.note__esito').textContent = 'Tocca una nota per vedere in quali profumi si trova.'; return; }
  b.setAttribute('aria-pressed', 'true'); const f = +b.dataset.f; selV.setComponent(f, 1); const n = b.textContent, dove = PROFUMI.filter((p) => p.note[f].includes(n)).map((p) => `<a href="#${p.id}">${p.nome}</a>`);
  $('.note__esito').innerHTML = `${n}, ${FAMIGLIE[f].ruolo}. Si trova in ${dove.length > 1 ? `${dove.slice(0, -1).join(', ')} e ${dove.at(-1)}` : dove[0]}.`;
});

// ---------- tre domande ----------
const vetro = creaPiatto($('#miscela'), { sfondo: '#edf5f2' }), lavoro = creaPiatto($('#lavorazione'), { sfondo: '#1d5560' });
if (vetro) Object.assign(vetro.stato, { q: .12, pesi: [.3, .3, .3] });
$('.domande').addEventListener('change', () => {
  const r = DOMANDE.map((_, i) => $(`input[name=d${i}]:checked`)?.value), fatte = r.filter((v) => v !== undefined).length, punti = [0, 0, 0, 0, 0];
  r.forEach((v, i) => { if (v !== undefined) DOMANDE[i].voci[v][1].forEach((x, k) => { punti[k] += x; }); });
  const tot = punti.reduce((a, b) => a + b, 0) || 1, pesi = [0, 1, 2].map((f) => punti.reduce((a, x, k) => a + (x * x) * PROFUMI[k].mix[f], 0) / punti.reduce((a, x) => a + x * x, 0));
  if (vetro) { const s = vetro.stato, o = { a: pesi[0], b: pesi[1], c: pesi[2] }, da = { a: s.pesi[0], b: s.pesi[1], c: s.pesi[2] }; gsap.to(s, { q: .12 + fatte * .3, sciolto: fatte === 3 ? .34 : 0, duration: 1.8, ease: 'power2.inOut', overwrite: true }); gsap.to(da, { ...o, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { s.pesi = [da.a, da.b, da.c]; } }); }
  const box = $('.consiglio'); if (fatte < 3) { box.innerHTML = `<p class="consiglio__vuoto">${fatte === 1 ? 'Ancora due risposte.' : 'Ancora una risposta.'}</p>`; return; }
  const i = punti.indexOf(Math.max(...punti)), p = PROFUMI[i];
  box.innerHTML = `<p>Per te c’è</p><h3>${p.nome}</h3><p>${p.frase}</p><div><a class="tasto" href="#${p.id}">Guarda la scheda</a><button class="filo" type="button" data-p="${i}">Aggiungi ai campioni</button></div>`; const f = $('.filo', box), t = () => { f.textContent = scelti.includes(i) ? 'Nel set di campioni' : 'Aggiungi ai campioni'; }; t(); f.addEventListener('click', () => setTimeout(t));
  if (!reducedMotion) gsap.from(box.children, { y: 20, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out' });
});

// ---------- lavorazione: il liquido segue i cinque passi ----------
const passi = $$('.nasce li'), TAPPE = [{ q: .05, sciolto: 0, scuro: 0, torbido: 0 }, { q: 1, sciolto: .12, scuro: 0, torbido: .5 }, { q: 1.5, sciolto: .8, scuro: .95, torbido: .85 }, { q: 1.7, sciolto: .96, scuro: .1, torbido: .1 }, { q: 1.8, sciolto: 1, scuro: 0, torbido: 0 }];
let passo = -1; if (lavoro) { lavoro.stato.pesi = [.36, .32, .34]; Object.assign(lavoro.stato, TAPPE[0]); }
const alPasso = (i) => { if (i === passo) return; passo = i; passi.forEach((l, k) => l.classList.toggle('qui', k === i)); if (lavoro) gsap.to(lavoro.stato, { ...TAPPE[i], duration: reducedMotion ? 0 : 2.2, ease: 'power2.inOut', overwrite: true }); };
passi.forEach((l, i) => ScrollTrigger.create({ trigger: l, start: isMobile ? 'top 74%' : 'top 62%', end: 'bottom 62%', onEnter: () => alPasso(i), onEnterBack: () => alPasso(i) })); alPasso(0);

// ---------- suono dello spruzzo ----------
const soffio = new Audio('media/sfx-spruzzo.mp3'); soffio.preload = 'auto'; soffio.volume = .5;
const suona = () => { let no = false; try { no = localStorage.getItem('w3d-audio') === 'off'; } catch { /* niente */ } if (no) return; soffio.currentTime = 0; soffio.play().catch(() => {}); };

// ---------- video ----------
const video = $('.fondale video'); video.poster = ALTO ? 'media/hero-mobile-poster.jpg' : 'media/hero-poster.jpg'; video.src = ALTO ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const VID = ALTO ? { w: 720, h: 1280, ug: [.553, .291] } : { w: 1600, h: 900, ug: [.721, .290] }; // ug: dove sta l'ugello nel fotogramma
const PRONTO = .8, PARTE = .9; // secondi del video: dito in posizione, inizio dello spruzzo
const attendi = (el, ev) => new Promise((r) => { el.addEventListener(ev, r, { once: true }); el.addEventListener('error', r, { once: true }); setTimeout(r, 7000); });
video.pause(); const videoOk = video.readyState >= 2 ? Promise.resolve() : attendi(video, 'loadeddata');

const pieno = $('.attesa__pieno'); let quota = 0; const passa = (p, v) => p.then((x) => { quota += v; pieno.style.clipPath = `inset(${100 - quota * 100}% 0 0 0)`; return x; });
const caricati = Promise.all([passa(loadTexture(video.poster), .3), passa(Promise.all([document.fonts.load('500 40px Urbanist'), document.fonts.load('300 40px Urbanist')]).catch(() => {}), .2), passa(videoOk, .5)]);
const apri = () => { radice.classList.add('pronta'); ScrollTrigger.refresh(); gsap.to('.attesa', { autoAlpha: 0, duration: .9, delay: .35, ease: 'power2.inOut', onComplete: () => $('.attesa').remove() }); if (!reducedMotion) gsap.from('.apertura > *', { y: 50, opacity: 0, duration: 1.3, delay: .55, stagger: .12, ease: 'power3.out', clearProps: 'all' }); };

// colore della testata: segue quello che ha sotto
const PIENI = { trova: ['#edf5f2', '#0b3c47'], 'come-nasce': ['#082c35', '#e4f3f0'], 'come-si-usa': ['transparent', '#fff1d6'], consigli: ['#3a2416', '#fff1d6'], uscita: ['#472a18', '#fff1d6'], campioni: ['#f6eaa0', '#38340a'] };
let ultimo = ''; function tinta(id, solido, ink) {
  const p = PIENI[id], k = `${id}${solido}${ink}${FERMA && scrollY > innerHeight * .9}`; if (k === ultimo) return; ultimo = k; const t = $('.testa'); t.classList.toggle('pieno', !!p || (FERMA && scrollY > innerHeight * .9)); t.style.setProperty('--pieno', p ? p[0] : '#edf5f2'); radice.style.setProperty('--ink', p ? p[1] : ink || (FERMA && scrollY > innerHeight * .9 ? '#0b3c47' : '#fff1d6'));
  $$('.menu a').forEach((a) => a.classList.toggle('qui', a.hash === '#' + (id === 'consigli' ? 'come-si-usa' : id === 'uscita' ? 'collezione' : id)));
}

if (FERMA) {
  // pagina ferma: figure stampate, nessuno scrub
  FAMIGLIE.forEach((_, i) => { const c = document.createElement('canvas'); $$('.fam__fig')[i].append(c); stampa(c, ['fetta', 'onda', 'anelli'][i], 14000); });
  PROFUMI.forEach((p, i) => { const c = document.createElement('canvas'); $$('.scheda__fig')[i].append(c); stampa(c, p.figura, 26000); }); $('.fine__parola').textContent = 'Brezzamara';
  caricati.then(() => { video.currentTime = PRONTO; apri(); }); $('#spruzza').textContent = 'Spruzza e scopri le note'; $('#spruzza').addEventListener('click', () => { suona(); vai('#note'); });
  const testa = () => { tinta(document.elementsFromPoint(innerWidth / 2, 40).map((e) => e.closest('section')?.id).find(Boolean), true); }; addEventListener('scroll', testa, { passive: true }); testa();
  $$('.ancora').forEach((a) => { if (a.id !== 'note') { a.remove(); $('#s-' + a.id).id = a.id; } }); gsap.ticker.add((t) => { vetro?.disegna(reducedMotion ? 3 : t); lavoro?.disegna(reducedMotion ? 3 : t); });
} else caricati.then(([tex]) => { regia(tex); apri(); });

// telefono: il pulsante dell'audio si fa da parte mentre si legge e torna quando si risale
if (isMobile) { let prima = 0; addEventListener('scroll', () => { const y = scrollY, r = document.elementsFromPoint(innerWidth / 2, innerHeight - 30).map((e) => e.closest('section')?.id).find(Boolean); if (Math.abs(y - prima) < 6) return; radice.classList.toggle('giu-suono', y > prima && ['trova', 'come-nasce', 'come-si-usa', 'campioni'].includes(r)); prima = y; }, { passive: true }); }

function regia(tex) {
  const { stage, U, UF, UG, vesti, punti, grandi, fondo } = creaNuvola({ poster: tex, famiglia: 'Urbanist' });
  let W, H, box = {}, cop, ug = [0, 0], posti = []; const cartelle = $$('.scheda'), voci = $$('.indice a'), mira = $('.mira'), fineTesto = $('.fine__testo'), notaBox = $('.note'), apertura = $('.apertura');
  const sez = ['spruzzo', 'collezione', 'trova', 'come-nasce', 'come-si-usa', 'campioni', 'fine'];
  const centro = (el, tieni = .5) => { const r = el.getBoundingClientRect(), s = el.closest('.scena').getBoundingClientRect(); return [r.left - s.left + r.width / 2 - W / 2, H / 2 - (r.top - s.top + r.height / 2), Math.min(r.width, r.height) * tieni]; };
  const misura = () => {
    W = innerWidth; H = innerHeight; sez.forEach((id) => { const r = $('#' + id).getBoundingClientRect(); box[id] = { a: r.top + scrollY, h: r.height }; });
    const lh = $('.fondale').offsetHeight, s = Math.max(W / VID.w, lh / VID.h); cop = { w: VID.w * s, h: VID.h * s }; UG.uCov.value.set(W / cop.w, H / cop.h, .5, .5 + (lh - H) / 2 / cop.h);
    ug = [(W - cop.w) / 2 + VID.ug[0] * cop.w, (lh - cop.h) / 2 + VID.ug[1] * cop.h]; U.uUg.value.set(ug[0] - W / 2, H / 2 - ug[1]); U.uAlt.value = H / 800; mira.style.transform = `translate(${ug[0]}px,${ug[1]}px)`;
    UF.uC.value.set(W * (isMobile ? .3 : .34), H * .66);
    const trio = $$('.fam__fig').map((e) => centro(e, .56)), parola = centro($('.fine__parola')); parola[2] = $('.fine__parola').offsetWidth / 2;
    posti = [trio, ...$$('.scheda__fig').map((e) => { const c = centro(e, isMobile ? .56 : .54); return [c, c, c]; }), [parola, parola, parola]];
    const c = box.collezione, passoC = (c.h - H) / 5; $('#note').style.top = `${(box.spruzzo.h - H) * .8}px`; PROFUMI.forEach((p, i) => { $('#' + p.id).style.top = `${passoC * (i + (i ? .3 : .06))}px`; });
  };
  misura(); stage.onResize(misura); ScrollTrigger.addEventListener('refresh', misura); new ResizeObserver(() => { const h = document.body.offsetHeight; if (h !== misura.h) { misura.h = h; misura(); } }).observe(document.body);
  const mettiL = (u, st) => posti[st].forEach((p, k) => u[k].set(p[0], p[1], p[2]));

  // --- il gesto
  const G = { vivo: false, t0: 0, fine: .45, giu: false, S: 0, R: 0, partita: false }; let copia = 1;
  function premi() {
    const y = scrollY, lontano = y > box.spruzzo.h * .04; if (lontano) { if (lenis) { G.S = G.R = 0; lenis.scrollTo(0, { duration: 1.1, onComplete: () => { spara(); molla(); } }); } return; }
    if (G.S > .02 || G.R > .02) { gsap.killTweensOf(G); G.partita = true; gsap.to(G, { S: 0, R: 0, duration: .75, ease: 'power2.inOut', onComplete: () => { spara(); molla(); } }); return; }
    spara();
  }
  function spara() { gsap.killTweensOf(G); Object.assign(G, { vivo: true, t0: performance.now(), fine: .9, giu: true, partita: false, S: 0, R: 0 }); suona(); navigator.vibrate?.(18); $$('#spruzza').forEach((b) => b.classList.add('giu')); video.currentTime = PARTE; video.play().catch(() => {}); gsap.fromTo(UG.uSoffio, { value: 0 }, { value: 1, duration: 3.2, ease: 'power2.out' }); }
  function molla() { if (!G.giu) return; G.giu = false; G.fine = lim((performance.now() - G.t0) / 1000, .5, .9); $('#spruzza').classList.remove('giu'); }
  const bott = $('#spruzza');
  bott.addEventListener('pointerdown', (e) => { if (e.button) return; premi(); }); addEventListener('pointerup', molla); addEventListener('pointercancel', molla);
  bott.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); premi(); } }); bott.addEventListener('keyup', molla); bott.addEventListener('click', (e) => { if (e.detail === 0 && !G.vivo) { premi(); molla(); } });
  $('#ancora').addEventListener('click', () => { premi(); });
  // si può premere ovunque sulla scena: con il dito solo se non sta scorrendo
  let attesa = 0, da = null; const scena = $('.spruzzo .scena');
  scena.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a, button:not(.mira), h2') || vista.S > .1) return; if (e.pointerType === 'mouse') { premi(); return; } da = [e.clientX, e.clientY]; attesa = setTimeout(() => { attesa = 0; premi(); }, 130); });
  scena.addEventListener('pointermove', (e) => { if (attesa && da && Math.hypot(e.clientX - da[0], e.clientY - da[1]) > 9) { clearTimeout(attesa); attesa = 0; } });
  scena.addEventListener('pointerup', () => { if (attesa) { clearTimeout(attesa); attesa = 0; premi(); molla(); } }); scena.addEventListener('pointercancel', () => { clearTimeout(attesa); attesa = 0; });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') U.uPt.value.set(e.clientX - W / 2, H / 2 - e.clientY); }, { passive: true });

  // --- la vista è il massimo tra quello che ha fatto lo scroll e quello che ha fatto il gesto
  const vista = { S: 0, R: 0 }, c0 = new THREE.Color(), c1 = new THREE.Color(), FONDI = PROFUMI.map((p) => p.fondo.map((h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace)));
  let qui = -1;
  const cerca = (t) => { if (video.seeking || video.readyState < 2 || Math.abs(video.currentTime - t) < 1 / 30) return; video.currentTime = t; };
  stage.onFrame((tempo, dt, pt) => {
    vetro?.disegna(tempo); lavoro?.disegna(tempo);
    const y = scrollY, S0 = box.spruzzo, C = box.collezione, FI = box.fine, dentro = y < box.trova.a, inFine = y > FI.a - H;
    // testata
    const riga = y + 38; let id = sez.findLast((k) => riga >= box[k].a) || 'spruzzo'; if (id === 'come-si-usa' && y > box[id].a + H * .6) id = 'consigli'; if (id === 'collezione' && y > C.a + C.h - H + 4) id = 'uscita'; const v = tratto(y, C.a, C.a + C.h - H) * 5, i = Math.min(4, Math.floor(v)), f = v - i, attivo = f > .84 && i < 4 ? i + 1 : i;
    radice.classList.toggle('in-cima', y < H * .25 && vista.S < .3); tinta(id, false, id === 'collezione' ? PROFUMI[attivo].inchiostro : id === 'spruzzo' && vista.R > .2 ? '#0b3c47' : '#fff1d6');
    const vede = dentro || inFine; stage.setActive(vede); radice.classList.toggle('passaggio', (dentro && y > C.a + C.h - H) || (inFine && y < FI.a)); radice.style.setProperty('--via', `${dentro ? -Math.max(0, y - (C.a + C.h - H)) : 0}px`); // Chromium ritaglia male il canvas coperto a metà: una rotazione impercettibile lo evita if (!vede) { if (!video.paused) video.pause(); return; }

    U.uTime.value = tempo; let T, S, R, tri = 1;
    if (dentro) {
      const p = tratto(y, S0.a, S0.a + S0.h - H), vt = PRONTO + tratto(p, .03, .36) * 1.75;
      const sS = tratto(p, .30, .62), sR = tratto(p, .33, .60); let gT = -1;
      if (G.vivo) {
        const e = G.fermo ?? (performance.now() - G.t0) / 1000; gT = e; if (G.giu && e > .9) molla();
        if (!G.partita && e > G.fine + 1.15) { G.partita = true; gsap.to(G, { R: 1, duration: 2.3, delay: .25, ease: 'power1.inOut' }); gsap.to(G, { S: 1, duration: 2.9, ease: 'power1.inOut' }); }
        if (sS >= 1 || p > .7) { G.vivo = false; G.S = G.R = 0; gsap.killTweensOf(G); }
        if (video.currentTime > 2.5 && !video.paused) video.pause();
      } else if (!video.paused) video.pause();
      const daS = vt - PARTE; T = G.vivo ? Math.max(gT, daS) : daS; S = Math.max(sS, G.S); R = Math.max(sR, G.R); U.uFine.value = G.vivo ? G.fine : .9;
      if (!G.vivo) cerca(vt);
      const g = G.vivo ? tratto(gT, .1, .8) : 0; copia = 1 - Math.max(tratto(p, .02, .10), g); if (G.partita && G.S < .02 && !G.vivo) copia = 1;
      const via = copia < .01; apertura.style.opacity = copia; apertura.style.visibility = via ? 'hidden' : ''; apertura.style.transform = `translateX(${(copia - 1) * (isMobile ? 14 : 46)}px)`; mira.style.opacity = copia; mira.style.visibility = via ? 'hidden' : '';
      const vive = S > .74 && y < C.a - H * .35; if (vive !== notaBox.classList.contains('vive')) notaBox.classList.toggle('vive', vive);

      // figure: 0 le tre famiglie, 1-5 i profumi
      let m = dolce(tratto(y, C.a - H * .8, C.a - H * .04)), st = 0; if (y >= C.a) { st = 1 + i; m = i < 4 ? tratto(f, .68, 1) : 0; if (i === 4 && f >= 1) m = 0; }
      const su = Math.min(5, st + 1); vesti(st, su); mettiL(U.uLA.value, st); mettiL(U.uLB.value, su); U.uM.value = m; U.uTriA.value = st ? 0 : 1; U.uTriB.value = 0; tri = st ? 0 : 1 - dolce(m); U.uAlA.value = U.uAlB.value = 1;
      const A = FONDI[Math.max(0, st - 1)], B = FONDI[su - 1], k = dolce(tratto(m, .15, .85)); UF.uC0.value.copy(A[0]).lerp(B[0], k); UF.uC1.value.copy(A[1]).lerp(B[1], k); UF.uF.value.set(W / 2 + posti[su][0][0], H / 2 + posti[su][0][1]);
      const n = y > C.a - H * .3 ? attivo : -1; if (n !== qui) { qui = n; cartelle.forEach((c, j) => { c.classList.toggle('qui', j === n); c.inert = j !== n; }); voci.forEach((a, j) => a.setAttribute('aria-current', String(j === n))); $('.collezione .scena').style.color = n < 0 ? PROFUMI[0].inchiostro : PROFUMI[n].inchiostro; }
      UG.uVia.value = 1 - tratto(R, .05, .5); UG.uScr.value = p * 3; if (!G.vivo) UG.uSoffio.value += (0 - UG.uSoffio.value) * .04; radice.style.setProperty('--cala', 0);
      if (qui >= 0) S = R = 1;
    } else {
      const p = tratto(y, FI.a - H * .1, FI.a + FI.h - H), vt = 2.62 + tratto(p, .04, .5) * 1.7; cerca(vt); T = vt - 2.7; S = tratto(p, .36, .84); R = 0; tri = 0; U.uFine.value = .9;
      vesti(5, 6); mettiL(U.uLA.value, 6); mettiL(U.uLB.value, 6); U.uM.value = 1; U.uTriA.value = U.uTriB.value = 0; U.uAlA.value = U.uAlB.value = 0; UG.uVia.value = 1 - tratto(p, .5, .8) * .5; UG.uSoffio.value = 0; UG.uScr.value = .5 - p; radice.style.setProperty('--cala', tratto(p, .1, .5) * (ALTO ? 1.5 : 1)); const te = tratto(p, .3, .5); fineTesto.style.opacity = te; fineTesto.style.transform = `translateY(${(1 - te) * 30}px)`; G.vivo = false;
    }
    vista.S = S; vista.R = R; U.uT.value = T; U.uS.value = S; UF.uRiv.value = R; UF.uTri.value = tri; fondo.visible = R > .001; grandi.visible = UG.uVia.value > .01;
    sel.lerp(selV, .08); U.uSel.value.copy(sel); video.style.visibility = R > .995 ? 'hidden' : '';
    const z = H / 2 / Math.tan((34 * Math.PI) / 360); stage.camera.position.set(pt.sx * 26, pt.sy * 16, z); stage.camera.lookAt(0, 0, 0);
  });
  window.__b = { G, vista, U };
}
