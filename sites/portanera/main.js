// Caffè Portanera: regia della pagina. Il video si apre come una porta, il visitatore tosta, poi si scelgono e si preparano i caffè.
import { gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion, isMobile, mediaReady } from './_shared/engine/core.js';
import { CURVA, gradi, orologio, livello, LIVELLI, PRIMO, SECONDO } from './tostatura.js';
import { preparaSuoni, suonaVersa, suonaCrack, suonaTamburo } from './suono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), tratto = (v, a, b) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const root = document.documentElement; if (reducedMotion) root.classList.add('calmo');

// ---------- i cinque caffè (marchio di fantasia: nomi, provenienze e note sono esempi) ----------
const CAFFE = [
  { id: 'davanzale', nome: 'Davanzale', tipo: 'Monorigine, 100% Arabica', gusto: 'Gelsomino, agrumi, miele', da: 'Etiopia', tosta: 'Chiara', forza: 4, per: ['filtro'], v: 'Filtro' },
  { id: 'ballatoio', nome: 'Ballatoio', tipo: 'Monorigine, 100% Arabica', gusto: 'Caramello, mela rossa, mandorla', da: 'Colombia', tosta: 'Medio-chiara', forza: 5, per: ['filtro', 'moka'], v: 'Filtro, moka' },
  { id: 'cortile', nome: 'Cortile', tipo: 'Miscela, 100% Arabica', gusto: 'Nocciola tostata, cioccolato al latte', da: 'Brasile, Guatemala', tosta: 'Media', forza: 6, per: ['moka', 'espresso'], v: 'Moka, espresso' },
  { id: 'portone', nome: 'Portone', tipo: 'Miscela, 80% Arabica e 20% Robusta', gusto: 'Cacao, pane tostato, crema densa', da: 'Brasile, India', tosta: 'Medio-scura', forza: 8, per: ['espresso', 'moka'], v: 'Espresso, moka' },
  { id: 'lanterna', nome: 'Lanterna', tipo: 'Miscela, 60% Arabica e 40% Robusta', gusto: 'Cacao amaro, liquirizia, spezie', da: 'Brasile, Uganda', tosta: 'Scura', forza: 9, per: ['espresso'], v: 'Espresso' },
];
$('.strisce').innerHTML = CAFFE.map((c) => `<article class="striscia" id="c-${c.id}" data-per="${c.per.join(' ')}"><figure><img src="media/${c.id}.webp" width="800" height="1000" loading="lazy" decoding="async" alt="Chicchi di ${c.nome}, tostatura ${c.tosta.toLowerCase()}"></figure><div><h3>${c.nome}</h3><p>${c.tipo}</p><p class="gusto">${c.gusto}</p><dl><div><dt>Tostatura</dt><dd>${c.tosta}</dd></div><div><dt>Intensità</dt><dd>${c.forza} su 10</dd></div><div><dt>Ideale per</dt><dd>${c.v}</dd></div><div><dt>Provenienza</dt><dd>${c.da}</dd></div></dl><button class="testuale" type="button" data-prova="${c.id}" aria-label="Aggiungi ${c.nome} all’assaggio">Aggiungi all’assaggio</button></div></article>`).join('');
$$('.filtri button').forEach((b) => b.addEventListener('click', () => {
  $$('.filtri button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $$('.striscia').forEach((s) => s.classList.toggle('is-spenta', !!b.dataset.f && !s.dataset.per.includes(b.dataset.f))); ScrollTrigger.refresh();
}));

// ---------- assaggio dimostrativo ----------
$('.tondi').innerHTML = CAFFE.map((c, i) => `<label class="tondo"><input type="checkbox" name="caffe" value="${c.id}"${i === 2 ? ' checked' : ''}><i style="background-image:url(media/${c.id}.webp)"></i><b>${c.nome}</b><small>${c.gusto}</small></label>`).join('');
const caselle = $$('.tondo input'), riassunto = $('#riassunto');
const elenco = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a.at(-1)}`);
function racconta() {
  const s = caselle.filter((c) => c.checked).map((c) => CAFFE.find((k) => k.id === c.value).nome); caselle.forEach((c) => { c.disabled = s.length >= 3 && !c.checked; });
  const f = $('#ordine'); riassunto.textContent = s.length ? `Il tuo assaggio ${f.elements.chi.value}: ${elenco(s)}, ${f.elements.come.value}.` : 'Scegli almeno un caffè da assaggiare.'; return s;
}
$('#ordine').addEventListener('change', racconta); racconta();
$('#ordine').addEventListener('submit', (e) => { e.preventDefault(); const s = racconta(); if (s.length) riassunto.textContent = `Ecco fatto: ${elenco(s)}. In un negozio vero la richiesta partirebbe ora, qui non è stato inviato nulla.`; });
function aggiungi(id) { const c = caselle.find((x) => x.value === id); if (!c.checked) { const pieni = caselle.filter((x) => x.checked); if (pieni.length >= 3) pieni[0].checked = false; c.checked = true; } racconta(); }

// ---------- scroll e navigazione ----------
history.scrollRestoration = 'manual';
const lenis = smoothScroll();
const vaiA = (el) => { if (lenis) lenis.scrollTo(el, { duration: 1.4 }); else el.scrollIntoView(); };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-prova]'); if (b) { aggiungi(b.dataset.prova); vaiA($('#assaggio')); } });
$('#per-lavoro').addEventListener('click', () => { $('input[value="per il bar"]').checked = true; racconta(); });
const menu = $('.testa__menu'), apriMenu = (si) => { root.classList.toggle('is-menu', si); menu.setAttribute('aria-expanded', String(si)); menu.textContent = si ? 'Chiudi' : 'Menu'; if (lenis) si ? lenis.stop() : lenis.start(); };
menu.addEventListener('click', () => apriMenu(!root.classList.contains('is-menu')));
$$('.testa nav a').forEach((a) => a.addEventListener('click', () => { if (root.classList.contains('is-menu')) { apriMenu(false); vaiA($(a.getAttribute('href'))); } }));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-menu')) { apriMenu(false); menu.focus(); } });
// il collegamento alla tostatura porta alla scena già aperta, non sotto le ante
$$('a[href="#tosta"]').forEach((a) => a.addEventListener('click', (e) => { if (reducedMotion) return; e.preventDefault(); e.stopImmediatePropagation(); if (root.classList.contains('is-menu')) apriMenu(false); const y = $('#inizio').offsetHeight - innerHeight + 2; if (lenis) lenis.scrollTo(y, { duration: 1.8 }); else scrollTo(0, y); }, true));

// ---------- 1. inizio: video, chicchi in volo, ante ----------
const video = $('.palco__video video'), testa = $('.testa');
video.poster = isMobile ? 'media/hero-mobile-poster.jpg' : 'media/hero-poster.jpg'; if (!reducedMotion) video.src = isMobile ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
// [immagine, x%, y%, larghezza vw, sfocatura px, profondità, giro]
const VOLO = isMobile
  ? [[0, 6, 14, 17, 0, 0.55, -14], [1, 72, 45, 16, 0, 0.4, 20], [2, -9, 38, 34, 5, 1.3, 30], [5, 80, 8, 32, 7, 1.7, -20], [4, 40, 9, 8, 1, 0.25, 12]]
  : [[0, 46, 18, 7.2, 0, 0.6, -10], [3, 39, 70, 5, 0, 0.45, 24], [1, 30, 9, 3.2, 1, 0.25, -30], [5, 50, 82, 11, 5, 1.2, 14], [2, -4, 74, 17, 8, 1.8, 26], [4, 88, 66, 13, 5, 1.4, -18], [6, 8, 12, 2.4, 1.5, 0.2, 40]];
const volo = VOLO.map(([k, x, y, w, sf, z, r]) => { const im = new Image(); im.src = `media/chicco-${k}.webp`; im.alt = ''; im.style.cssText = `left:${x}%;top:${y}%;width:${w}vw;${sf ? `filter:blur(${sf}px)` : ''}`; $('.volo').append(im); return { im, z, r, f: Math.random() * 6 }; });
let qI = 0, tVideo = 0, mx = 0, my = 0, smx = 0, smy = 0;
addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
const testo = $('.palco__testo'), seconda = $('.palco__seconda'), scuro = $('.palco__video'), velo = $('.palco__velo'), ante = $('.ante'), sx = $('.anta--sx'), dx = $('.anta--dx');
const INI = $('#inizio'), TOS = $('#tosta');
function inizio(t) {
  if (reducedMotion) return; const H = INI.offsetHeight - innerHeight, y = scrollY; qI = lim(y / H); if (y > H + 4) { if (INI.style.visibility !== 'hidden') { INI.style.visibility = ante.style.visibility = 'hidden'; testa.classList.remove('is-via'); } return; } INI.style.visibility = '';
  const V = tratto(qI, 0.44, 0.56), P = lim((qI - 0.58) / 0.34);
  // video: avanti e indietro piano finché non si scorre, poi lo guida lo scroll
  if (V < 1 && video.readyState >= 2 && !video.seeking) { const d = video.duration - 0.06, mira = lim(qI / 0.56) * d * 0.86 + (0.5 - 0.5 * Math.cos(t * 0.42)) * d * 0.14; tVideo += (mira - tVideo) * 0.16; if (Math.abs(video.currentTime - tVideo) > 1 / 26) video.currentTime = tVideo; }
  smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
  volo.forEach((o) => { const g = t * (0.16 + 0.1 * o.z) + o.f; o.im.style.transform = `translate3d(${(Math.sin(g) * 10 - smx * 46) * o.z}px,${(Math.cos(g * 0.8) * 16 - smy * 34 - qI * innerHeight * 0.9) * o.z}px,0) rotate(${o.r + Math.sin(g * 0.7) * 9 + qI * 80 * o.z}deg)`; o.im.style.opacity = 1 - V; });
  const a = 1 - tratto(qI, 0.07, 0.19); testo.style.opacity = a; testo.style.visibility = a < 0.02 ? 'hidden' : ''; testo.style.transform = `translateY(${-(1 - a) * 40}px)`;
  const b = tratto(qI, 0.21, 0.3) * (1 - tratto(qI, 0.41, 0.49)); seconda.style.opacity = b; seconda.style.transform = `translateY(${(1 - tratto(qI, 0.21, 0.3)) * 34}px)`;
  scuro.style.opacity = 1 - V; scuro.style.visibility = V >= 1 ? 'hidden' : ''; velo.style.visibility = V >= 1 ? 'hidden' : '';
  ante.style.visibility = V > 0 ? 'visible' : 'hidden'; ante.style.opacity = V; const s = P * P * (3 - 2 * P) * 72; testa.classList.toggle('is-via', V > 0.6 && P < 0.97); sx.setAttribute('transform', `translate(${-s} 0)`); dx.setAttribute('transform', `translate(${s} 0)`);
  if (P > 0.02 && gioco.T && !gioco.T.versato) versa();
}

// ---------- 2. tosta il tuo caffè ----------
const gioco = { T: null, p: 0, premuto: false, inVista: false, bruciato: false };
const bPremi = $('#premi'), bRifai = $('#rifai'), scala = $('#grado'), oblo = $('.oblo'), esito = $('.esito'), stato = $('#d-stato'), dG = $('#d-gradi'), dT = $('#d-tempo'), piatto = $('.oblo__piatto i');
const COL = [0, 0.2, 0.38, 0.58, 0.72, 0.82, 0.92, 1], colonna = (p) => COL.reduce((m, v, i) => (Math.abs(v - p) < Math.abs(COL[m] - p) ? i : m), 0);
const fase = (p) => (p < 0.02 ? 'Chicchi verdi, appena versati' : p < 0.24 ? 'Il chicco si asciuga' : p < 0.42 ? 'Ingiallisce e profuma di pane' : p < PRIMO ? 'Prende colore, manca poco al crack' : p < 0.68 ? 'Primo crack: i chicchi si gonfiano e saltano' : p < SECONDO ? 'Gli zuccheri diventano caramello' : p < 0.95 ? 'Secondo crack: esce l’olio, sale il fumo' : 'Troppo tardi: è bruciato');
// il cursore ha cinque zone uguali, una per nome; la tostatura no: qui si passa dall'uno all'altra
const ZONE = [0, 0.3, 0.56, 0.69, 0.87, 1], daScala = (v) => { const z = Math.min(4, Math.floor(v / 20)); return ZONE[z] + (ZONE[z + 1] - ZONE[z]) * (v / 20 - z); }, aScala = (p) => { let z = 0; while (z < 4 && p > ZONE[z + 1]) z++; return (z + (p - ZONE[z]) / (ZONE[z + 1] - ZONE[z])) * 20; };
let fOra = '';
function scrivi() {
  const { p } = gioco; dG.textContent = Math.round(gradi(p)); dT.textContent = orologio(p); const f = fase(p); if (f !== fOra) stato.textContent = fOra = f;
  if (document.activeElement !== scala || gioco.premuto) scala.value = Math.round(aScala(p)); scala.setAttribute('aria-valuetext', `${livello(p).nome}, ${Math.round(gradi(p))} gradi`);
  bPremi.style.setProperty('--p', p.toFixed(3)); piatto.style.backgroundPosition = `${(colonna(p) / 7) * 100}% 0`;
}
function mostra() {
  const l = livello(gioco.p), c = l.caffe && CAFFE.find((k) => k.id === l.caffe);
  esito.innerHTML = `<h3>${l.nome}</h3><p>${l.gusto}</p>${c ? `<dl><dt>Per</dt><dd>${l.metodo}</dd><dt>Il nostro</dt><dd>${c.nome}<small>, ${c.tipo.split(',')[0].toLowerCase()}</small></dd></dl><button class="testuale" type="button" data-prova="${c.id}">Aggiungi ${c.nome} all’assaggio</button>` : ''}`;
  root.classList.add('is-pronto'); gioco.bruciato = l === LIVELLI.at(-1); bRifai.hidden = gioco.bruciato; $('span', bPremi).textContent = gioco.bruciato ? 'Riprova con chicchi nuovi' : 'Tieni premuto per continuare';
}
let invito = 0; function versa() { gioco.p = 0; oblo.classList.remove('is-fermo'); clearTimeout(invito); invito = setTimeout(() => oblo.classList.add('is-fermo'), 2100); gioco.bruciato = false; if (gioco.T) { gioco.T.subito(0); gioco.T.versa(); suonaVersa(); } root.classList.remove('is-pronto'); bRifai.hidden = true; $('span', bPremi).textContent = 'Tieni premuto per tostare'; scala.value = 0; scrivi(); }
function premi() { if (gioco.premuto) return; if (gioco.bruciato) { versa(); return; } gioco.premuto = true; root.classList.add('is-fuoco', 'is-toccato'); root.classList.remove('is-pronto'); if (gioco.T) gioco.T.premi(true); suonaTamburo(true); }
function lascia() { clearTimeout(dito); if (!gioco.premuto) return; gioco.premuto = false; root.classList.remove('is-fuoco'); if (gioco.T) gioco.T.premi(false); suonaTamburo(false); if (gioco.p > 0.02) mostra(); }
let tocco = 0, dito = 0; // col dito si aspetta un attimo: chi vuole solo scorrere non accende il fuoco
[bPremi, oblo].forEach((el) => {
  el.addEventListener('pointerdown', (e) => { if (e.button) return; if (el === oblo) { const r = oblo.getBoundingClientRect(); if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width / 2) return; } tocco = performance.now(); if (e.pointerType === 'touch') { clearTimeout(dito); dito = setTimeout(premi, 130); } else premi(); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
});
['pointerup', 'pointercancel', 'blur'].forEach((n) => addEventListener(n, lascia)); document.addEventListener('visibilitychange', lascia);
bPremi.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tocco = performance.now(); if (!e.repeat) premi(); } });
bPremi.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); lascia(); } }); bPremi.addEventListener('blur', lascia);
// lettori di schermo: un clic senza pressione avvia e ferma
bPremi.addEventListener('click', (e) => { if (e.detail === 0 && performance.now() - tocco > 900) gioco.premuto ? lascia() : premi(); });
bRifai.addEventListener('click', () => { versa(); bPremi.focus({ preventScroll: true }); });
let att = 0; scala.addEventListener('input', () => { gioco.p = daScala(+scala.value); root.classList.add('is-toccato'); if (gioco.T) gioco.T.imposta(gioco.p); scrivi(); clearTimeout(att); att = setTimeout(mostra, 160); });

async function accendiTamburo() {
  if (!webglAvailable()) { noWebGLFallback(); return; }
  try { const { creaTamburo } = await import('./tamburo.js'); gioco.T = creaTamburo($('#gl'), { mobile: isMobile, suCrack: suonaCrack, calmo: reducedMotion }); gioco.T.passo(0.016, 0); gioco.T.disegna(); if (reducedMotion) versa(); } catch (e) { noWebGLFallback(); }
}
function giocoPasso(t, dt, vero) {
  if (gioco.inVista && gioco.T && !gioco.T.versato) versa();
  const r = oblo.getBoundingClientRect(); gioco.inVista = r.bottom > 0 && r.top < innerHeight && (reducedMotion || qI > 0.55);
  if (gioco.premuto) { if (!gioco.inVista) { lascia(); return; } gioco.p = Math.min(1, gioco.p + vero * (gioco.p < 0.5 ? 0.125 : 0.082)); if (gioco.T) gioco.T.imposta(gioco.p); scrivi(); if (gioco.p >= 1) lascia(); }
  // canvas che esce dall'alto: con un filtro neutro il browser non ne taglia il fondo (difetto visto in Chromium)
  oblo.classList.toggle('is-alto', gioco.inVista && r.top < 60);
  if (gioco.T && gioco.inVista) { gioco.T.passo(dt, t); gioco.T.disegna(); }
}

// ---------- 4. come tostiamo: la curva si disegna con lo scroll ----------
const TAPPE = [
  ['0:00, 25 °C', 'Chicco crudo', 'È verde, duro e sa di fieno. Togliamo quelli rotti e versiamo il resto nel tamburo.', 0, 0], ['4:24, 138 °C', 'Asciugatura', 'Il chicco perde acqua. Il fuoco resta basso: con troppa fretta fuori scurisce e dentro resta crudo.', 4.4, 1],
  ['6:24, 165 °C', 'Biondo', 'Diventa giallo e profuma di pane. Da qui cominciano a formarsi gli aromi.', 6.4, 2], ['9:24, 196 °C', 'Primo crack', 'Il vapore spacca il chicco con uno schiocco, come il popcorn. Si gonfia, e da ora si può bere.', 9.4, 3],
  ['11:24, 215 °C', 'Sviluppo', 'Qui si decide il gusto: prima fiori e frutta, poi caramello, poi cacao.', 11.4, 4], ['Meno di 5 minuti', 'Raffreddamento', 'Aria fredda, subito, per fermare la cottura. Poi il caffè riposa qualche giorno prima di partire.', 15.2, 4],
];
const TFIN = 15.2, gC = (m) => { if (m > 11.4) return 34 + 181 * Math.exp(-(m - 11.4) * 1.05); for (let i = 1; i < CURVA.length; i++) if (m <= CURVA[i][2]) { const a = CURVA[i - 1], b = CURVA[i], c = CURVA[Math.max(0, i - 2)], d = CURVA[i + 1] || b, u = (m - a[2]) / (b[2] - a[2]), h = b[2] - a[2], m0 = i > 1 ? (b[1] - c[1]) / (b[2] - c[2]) : 34, m1 = (d[1] - a[1]) / (d[2] - a[2]); return (2 * u ** 3 - 3 * u * u + 1) * a[1] + (u ** 3 - 2 * u * u + u) * h * m0 + (-2 * u ** 3 + 3 * u * u) * b[1] + (u ** 3 - u * u) * h * m1; } return 215; };
$('.tappe').innerHTML = TAPPE.map((t) => `<li class="tappa"><span>${t[0]}</span><h3>${t[1]}</h3><p>${t[2]}</p></li>`).join('');
const graf = $('.grafico'), gsvg = $('.grafico svg'), tappe = $$('.tappa'), CUR = $('#come-tostiamo');
const grani = TAPPE.map((t, i) => { const d = document.createElement('i'); d.className = 'grano'; d.style.backgroundPosition = `${(t[4] / 7) * 100}% ${i % 2 ? 100 : 0}%`; graf.append(d); return d; });
let linea, lungo = 1;
function disegnaCurva() {
  const W = graf.clientWidth, H = graf.clientHeight, g = isMobile ? 60 : Math.min(118, W * 0.082), L = isMobile ? 46 : W * 0.075 + 20, R = isMobile ? 44 : W * 0.075 + 40;
  const su = isMobile ? H * 0.32 : H * 0.2, giu = isMobile ? H - 296 : H * 0.86, X = (m) => L + (W - L - R) * (m / TFIN), Y = (c) => giu - (giu - su) * ((c - 25) / 200);
  graf.style.setProperty('--g', `${g}px`); let d = ''; for (let i = 0; i <= 160; i++) { const m = (i / 160) * TFIN; d += `${i ? 'L' : 'M'}${X(m).toFixed(1)} ${Y(gC(m)).toFixed(1)}`; }
  gsvg.setAttribute('viewBox', `0 0 ${W} ${H}`); const yc = Y(196);
  gsvg.innerHTML = `<path class="guida" d="M${isMobile ? L : X(6.9)} ${yc}H${W - (isMobile ? 20 : R * 0.5)}"/><text x="${isMobile ? L : W - R * 0.5}" y="${yc - 10}" text-anchor="${isMobile ? 'start' : 'end'}">196 °C, primo crack</text><path d="${d}"/>`;
  linea = $$('path', gsvg)[1]; lungo = linea.getTotalLength(); linea.style.strokeDasharray = `${lungo}`; grani.forEach((e, i) => { const m = TAPPE[i][3]; e.style.left = `${X(m)}px`; e.style.top = `${Y(gC(m))}px`; });
}
let tappaOra = -1;
function curva(t) {
  const r = CUR.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const q = reducedMotion ? 1 : lim((-r.top / (r.height - innerHeight)) * 1.08), m = q * TFIN;
  // la lunghezza del tratto a un certo minuto: cerco il punto sulla linea
  let a = 0, b = lungo; const x = m / TFIN, x0 = linea.getPointAtLength(0).x, x1 = linea.getPointAtLength(lungo).x; for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if ((linea.getPointAtLength(c).x - x0) / (x1 - x0) < x) a = c; else b = c; } linea.style.strokeDashoffset = `${lungo - a}`;
  let k = 0; grani.forEach((e, i) => { const s = tratto(m, TAPPE[i][3] - (i ? 0.7 : 1), TAPPE[i][3] + (i ? 0.05 : 0)); if (m >= TAPPE[i][3] - 0.35) k = i; e.style.transform = `translateY(${(1 - s) * -60}px) rotate(${(1 - s) * -70 + Math.sin(t * 0.7 + i) * 3}deg) scale(${(0.5 + 0.5 * s) * (i === 3 || i > 3 ? 1.06 : 0.94)})`; e.style.opacity = s; });
  if (k !== tappaOra && !reducedMotion) { tappe.forEach((e, i) => { gsap.killTweensOf(e); if (i === k) gsap.fromTo(e, { autoAlpha: 0, y: k > tappaOra ? 26 : -26 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' }); else gsap.set(e, { autoAlpha: 0 }); }); tappaOra = k; }
}

// ---------- 5. preparazione: la dose, chicco per chicco ----------
const METODI = [
  { nome: 'Moka', g: 6, righe: [['Macinatura', 'Media, un po’ fine'], ['Acqua', 'Fino a sotto la valvola'], ['Fuoco', 'Basso']], passi: ['Riempi il filtro senza pressare il caffè.', 'Metti la moka sul fuoco basso, con il coperchio aperto.', 'Quando comincia a borbottare, togli dal fuoco e mescola.'] },
  { nome: 'Espresso', g: 7, righe: [['Macinatura', 'Fine'], ['In tazza', (n) => (n === 1 ? '25 ml circa' : `${25 * n} ml, 25 a testa`)], ['Estrazione', '25 secondi circa, a 9 bar']], passi: ['Macina al momento e livella bene il caffè.', 'Pressa in piano, poi aggancia subito il portafiltro.', 'Se scende troppo in fretta macina più fine, se va a gocce più grosso.'] },
  { nome: 'Filtro', g: 15, righe: [['Macinatura', 'Media'], ['Acqua', (n) => `${250 * n} ml, a 92-96 °C`], ['Tempo', (n) => (n < 3 ? '3 minuti circa' : '4-5 minuti')]], passi: ['Sciacqua il filtro di carta con acqua calda.', 'Bagna il caffè con poca acqua e aspetta 30 secondi.', 'Versa il resto piano, in cerchio, in due o tre volte.'] },
];
$('.metodi').innerHTML = METODI.map((m) => `<article class="metodo"><canvas role="img"></canvas><h3>${m.nome}</h3><p class="dose"></p><dl></dl><ol>${m.passi.map((p) => `<li>${p}</li>`).join('')}</ol></article>`).join('');
// un mucchio rovesciato sul tavolo: reticolo fitto, ogni chicco spostato a caso, dal centro verso fuori
function sparsi(seme) {
  let v = 41 + seme * 977; const R = () => (v = (v * 16807) % 2147483647) / 2147483647, a = [];
  for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) { const X = (x + (y & 1) * 0.5) * 1.86 + (R() - 0.5) * 1.25, Y = y * 1.62 + (R() - 0.5) * 1.15; a.push({ x: X, y: Y, s: Math.floor(R() * 16), d: R(), r: Math.hypot(X, Y) + (R() - 0.5) * 1.8 }); }
  return a.sort((p, q) => p.r - q.r);
}
const mucchi = $$('.metodo').map((el, i) => ({ el, cv: $('canvas', el), M: METODI[i], pos: sparsi(i), nato: -1 }));
const foglio = new Image(); foglio.src = 'media/dose.webp'; let tazze = 1;
const ombra = document.createElement('canvas'); ombra.width = ombra.height = 64; { const c = ombra.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(40,28,18,.55)'); g.addColorStop(1, 'rgba(40,28,18,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
function dosi() {
  $('#tazze').textContent = tazze; $('#meno').disabled = tazze === 1; $('#piu').disabled = tazze === 6;
  mucchi.forEach((o) => { const g = o.M.g * tazze, n = Math.round(g * 7.1); o.n = n; $('.dose', o.el).textContent = `${g} g di caffè, circa ${Math.round(n / (n < 60 ? 5 : 10)) * (n < 60 ? 5 : 10)} chicchi`; $('dl', o.el).innerHTML = o.M.righe.map(([a, b]) => `<div><dt>${a}</dt><dd>${typeof b === 'function' ? b(tazze) : b}</dd></div>`).join(''); o.cv.setAttribute('aria-label', `${o.M.nome}, ${tazze === 1 ? 'una tazza' : tazze + ' tazze'}: circa ${n} chicchi`); o.nato = -1; });
}
$('#meno').addEventListener('click', () => { tazze = Math.max(1, tazze - 1); dosi(); }); $('#piu').addEventListener('click', () => { tazze = Math.min(6, tazze + 1); dosi(); }); dosi();
function dosaPasso(t) {
  if (!foglio.naturalWidth) return;
  for (const o of mucchi) {
    if (o.nato > 0 && t - o.nato > 1.3 && o.finito) continue; const r = o.cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight * 0.92) continue; if (o.nato < 0) { o.nato = t; o.finito = false; }
    const D = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(r.width * D), h = Math.round(r.height * D); if (o.cv.width !== w || o.cv.height !== h) { o.cv.width = w; o.cv.height = h; }
    const c = o.cv.getContext('2d'); c.clearRect(0, 0, w, h); const e = reducedMotion ? 9 : t - o.nato, raggio = h * 0.4, s = Math.min(40 * D, raggio / Math.sqrt(o.n) * 1.95), passo = s * 0.5;
    for (let k = 0; k < o.n; k++) { const p = o.pos[k], f = lim((e - p.d * 0.65) / 0.45); if (f <= 0) continue; const cade = (1 - f * f) * -h * 0.75, x = w / 2 + p.x * passo * 1.12, y = h / 2 + p.y * passo * 0.94; c.drawImage(ombra, x - s * 0.42, y - s * 0.36, s * 1.1, s * 1.1); c.drawImage(foglio, (p.s % 4) * 160, (p.s >> 2) * 160, 160, 160, x - s * 0.6, y - s * 0.6 + cade, s * 1.2, s * 1.2); }
    if (e > 1.2) o.finito = true;
  }
}

// ---------- piccoli movimenti legati allo scroll ----------
if (!reducedMotion) {
  $$('.striscia img').forEach((im) => gsap.fromTo(im, { yPercent: -13 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.striscia').forEach((s, i) => gsap.from($('figure', s), { yPercent: isMobile ? 0 : 14 + i * 9, ease: 'none', scrollTrigger: { trigger: '.strisce', start: 'top bottom', end: 'top 30%', scrub: 0.6 } }));
  gsap.fromTo('.lavoro__foto', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.lavoro', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('.caffe h2, .prepara h2, .lavoro h2, .assaggio h2').forEach((h) => gsap.from(h, { y: 46, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 92%' } }));
}
const temi = $$('[data-tema]').filter((e) => e !== testa); let temaOra = '';
function tema() { root.classList.toggle('is-sceso', scrollY > 120); let v = 'scuro'; for (const s of temi) { const r = s.getBoundingClientRect(); if (r.top <= 36 && r.bottom > 36) { v = s.dataset.tema; if (s !== INI || qI < 0.93 || reducedMotion) break; } } if (v !== temaOra) testa.dataset.tema = temaOra = v; }

// ---------- avvio ----------
let ultimo = 0;
gsap.ticker.add((t) => { if (document.hidden) return; const vero = Math.min(0.25, t - ultimo), dt = Math.min(0.05, vero); ultimo = t; inizio(t); giocoPasso(t, dt, vero); curva(t); dosaPasso(t); tema(); });
addEventListener('resize', () => { disegnaCurva(); if (gioco.T) gioco.T.misura(); mucchi.forEach((o) => { o.finito = false; if (o.nato > 0) o.nato -= 0.1; }); });
disegnaCurva(); scrivi(); preparaSuoni();

const filo = $('.soglia path'); let fatti = 0; const cose = [document.fonts.ready, reducedMotion ? 0 : mediaReady(video), ...volo.map((o) => o.im.decode().catch(() => {})), accendiTamburo()];
cose.forEach((c) => Promise.resolve(c).finally(() => { gsap.to(filo, { strokeDashoffset: 1 - ++fatti / cose.length, duration: 0.4 }); }));
Promise.race([Promise.allSettled(cose), new Promise((r) => setTimeout(r, 7000))]).then(() => {
  root.classList.add('is-ready'); $$('.striscia img').forEach((i) => { i.loading = 'eager'; i.decode().catch(() => {}); });ScrollTrigger.refresh(); disegnaCurva(); if (location.hash && $(location.hash)) $(location.hash).scrollIntoView();
  const tl = gsap.timeline({ delay: 0.45, onComplete: () => $('.soglia').remove() }); const d = reducedMotion ? 0.01 : 1.1;
  tl.to('.soglia svg', { scaleX: 3, opacity: 0, duration: d * 0.5, ease: 'power2.in' }).to('.soglia__su', { xPercent: -100, duration: d, ease: 'power3.inOut' }, d * 0.25).to('.soglia__giu', { xPercent: 100, duration: d, ease: 'power3.inOut' }, d * 0.25);
  if (!reducedMotion) tl.from('.insegna, .inizio h1, .pulsanti', { y: 40, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }, d * 0.6);
});
