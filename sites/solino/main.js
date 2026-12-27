import { gsap, ScrollTrigger, smoothScroll, boot, isMobile, reducedMotion, scrubVideo } from './_shared/engine/core.js';
import { spezza, sali, titolo, tira, calamite } from './moto.js';
import { creaRicamo, FILI } from './ricamo.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mor = (t) => t * t * (3 - 2 * t), tra = (a, b, v) => lim((v - a) / (b - a));
const stretto = () => innerWidth / innerHeight < 0.8;

/* t/b: testo e fondo della stanza; d: tinta della tela;
   z: punto del video da cui ci si allontana [x, y, ingrandimento], desktop e telefono; da: parte di video da cui si comincia;
   cap: quando compare il testo, in parte di video */
const CAMICIE = {
  bianco: { nome: 'Bianco', la: 'bianca', hex: '#f4f5f7', b: '#1b3cf2', t: '#ffffff', w: 100, d: '#eef0f3', titolo: 'La prima da avere.', testo: 'Sta sotto la giacca, con la cravatta o con il collo aperto.', lente: 'Collo alla francese, con le punte larghe', uomo: 'Va bene con qualsiasi giacca.', ct: '#fff', vel: '#12201f', cap: 0.12, da: 0.05, z: [[0.45, 0.72, 2], [0.45, 0.7, 2.6]] },
  blu: { nome: 'Blu', la: 'blu', hex: '#1b2f66', b: '#ff5c35', t: '#0c0d12', w: 125, d: '#16285c', titolo: 'Scura, ma non nera.', testo: 'Va in ufficio e resta fuori a cena. Bene con il grigio, il beige e il denim.', lente: 'Righe sottili, dello stesso colore della tela', uomo: 'Si porta anche senza giacca.', ct: '#0c0d12', vel: '#0b1a33', cap: 0.06, da: 0, z: [[0.49, 0.85, 3.6], [0.5, 0.86, 4.6]] },
  celeste: { nome: 'Celeste', la: 'celeste', hex: '#96c1e8', b: '#0c0d12', t: '#ffffff', w: 78, d: '#8fbbe2', titolo: 'Quella che metti più spesso.', testo: 'Facile con tutto: giacca blu, maglione, maniche arrotolate.', lente: 'Polso tondo, chiuso da un bottone', uomo: 'Un bottone aperto, senza cravatta.', ct: '#0c0d12', vel: '#8fb0d6', cap: 0.5, da: 0, z: [[0.485, 0.48, 1.7], [0.48, 0.48, 2.4]] },
  nero: { nome: 'Nero', la: 'nera', hex: '#1c1d21', b: '#f4b8c9', t: '#0c0d12', w: 118, d: '#18191d', titolo: 'Per la sera.', testo: 'Senza cravatta. Chiusa fino in cima, oppure con un bottone aperto.', lente: 'Bottoni grigi, cuciti a mano uno per uno', uomo: 'Tutta nera, dal collo ai polsi.', ct: '#fff', vel: '#4d1a17', cap: 0.06, da: 0, z: [[0.455, 0.56, 4.4], [0.46, 0.56, 4]] },
};
const NOMI = Object.keys(CAMICIE);

/* suono della camicia che si apre */
const suono = new Audio('media/sfx-apri.mp3'); suono.preload = 'auto'; suono.volume = 0.55; let ultimo = 0;
const fruscio = () => { const n = performance.now(); if (!window.w3dAudio || !window.w3dAudio.on || n - ultimo < 700) return; ultimo = n; suono.currentTime = 0; suono.play().catch(() => {}); };

/* attesa */
const attesa = $('#attesa'), filo = $('#attesaFilo'); let fatti = 0; const passi = [];
const conta = (p) => { passi.push(p); Promise.resolve(p).catch(() => {}).finally(() => { fatti++; filo.style.strokeDashoffset = 1 - fatti / passi.length; }); return p; };
const immagine = (i) => i.complete ? Promise.resolve() : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); });

/* menu */
const apri = $('#apri'), menu = $('#menu'), chiudi = () => { apri.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-su'); };
apri.addEventListener('click', () => { const su = apri.getAttribute('aria-expanded') !== 'true'; apri.setAttribute('aria-expanded', su); document.body.classList.toggle('menu-su', su); });
menu.addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });
let lenis = null;
const barra = (chiaro) => { const s = $('.barra').style; s.setProperty('--su', chiaro ? '#ffffff' : '#0c0d12'); s.setProperty('--giu', chiaro ? '#0c0d12' : '#ffffff'); };

/* stanze, uomini, gettoni */
const stanze = $('#stanze'), uomini = $('#uomini'), gettoni = $('#gettoni');
stanze.innerHTML = NOMI.map((n) => { const c = CAMICIE[n]; return `<article class="stanza" data-c="${n}" style="--b:${c.b};--t:${c.t};--d:${c.d}"><div class="stanza__nome" aria-hidden="true">${c.nome}</div><div class="capo"><img src="media/piegata-${n}.webp" width="898" height="1500" alt="Camicia ${c.la} piegata"></div><img class="tela" src="media/tela-${n}.webp" width="1240" height="1000" alt=""><div class="stanza__testo"><h3><span class="sr-only">Camicia ${c.la}. </span>${c.titolo}</h3><p>${c.testo}</p><button class="bott" type="button" data-c="${n}">Guardala addosso</button></div><figure class="lente"><img src="media/dettaglio-${n}.webp" width="440" height="440" alt="" loading="lazy"><figcaption>${c.lente}</figcaption></figure></article>`; }).join('');
uomini.innerHTML = NOMI.map((n) => { const c = CAMICIE[n]; return `<figure class="uomo" data-c="${n}" style="--ct:${c.ct};--vel:${c.vel}"><video muted playsinline preload="none" disablepictureinpicture tabindex="-1" aria-label="Un uomo indossa la camicia ${c.la}"></video><figcaption><b>${c.nome}</b>${c.uomo}</figcaption></figure>`; }).join('');
gettoni.innerHTML = NOMI.map((n) => `<button type="button" data-c="${n}" aria-pressed="false" style="--c:${CAMICIE[n].hex}"><i></i>${CAMICIE[n].nome}</button>`).join('');
const elenco = document.createElement('div'); elenco.className = 'elenco'; $('#camicie').append(elenco);
elenco.innerHTML = NOMI.map((n) => { const c = CAMICIE[n]; return `<article style="--b:${c.b};--t:${c.t}"><div><h3>${c.nome}</h3><p>${c.titolo} ${c.testo}</p><img src="media/piegata-${n}.webp" alt="Camicia ${c.la} piegata" loading="lazy"></div><img src="media/uomo-${n}-fine.webp" alt="Uomo con camicia ${c.la}" loading="lazy"></article>`; }).join('');

const vivo = !reducedMotion; if (!vivo) document.documentElement.classList.add('fermo');

/* palco: quattro capitoli in fila, uno per colore. In ognuno la camicia arriva, si ferma, l'inquadratura entra nella tela
   fino al bottone e poi si allontana: la stessa tela è addosso a un uomo. FA: confini delle fasi dentro il capitolo;
   il primo salta l'arrivo, perché la stanza è già lì */
const FA = { arriva: 0.2, sosta: 0.31, tela: 0.62 }, TOT = 4 - FA.arriva, prog = (i, f) => (i + f - FA.arriva) / TOT;
const stato = { p: 0, i: 0, a: 0, e: 1, z: 0, s: 0, px: 0, py: 0, tpx: 0, tpy: 0, on: false }; let stPalco = null, sfregato = false;
const stanza = $$('.stanza').map((el) => ({ el, let: spezza($('.stanza__nome', el), false), nb: 0, capo: $('.capo', el), tela: $('.tela', el), nome: $('.stanza__nome', el), testo: $('.stanza__testo', el), lente: $('.lente', el) })), figure = Object.fromEntries($$('.uomo').map((u) => [u.dataset.c, u])), nomiU = Object.fromEntries($$('.uomo').map((u) => { const b = $('b', u); b.style.fontStretch = `${CAMICIE[u.dataset.c].w}%`; return [u.dataset.c, spezza(b)]; }));
const px = (p) => stPalco.start + (stPalco.end - stPalco.start) * p;
const BOT = [829 / 1718, 1654 / 2870]; // bottone del petto nella foto: è il perno dell'avvicinamento
let mis = null;
function misura() { // hc: altezza della camicia ferma; x,y: bottone rispetto al centro dello schermo; zoom: quanto ci si avvicina
  const A = innerWidth, H = innerHeight, t = stretto(), hc = t ? Math.min(0.49 * H, 0.76 * A * 2870 / 1718) : Math.min(0.87 * H, 0.4 * A * 2870 / 1718), wc = hc * 1718 / 2870, piena = Math.max(A / 1000, H / (t ? 900 : 560));
  mis = { A, H, t, hc, zoom: piena * 2870 / hc, wc, x: (t ? 0.03 : 0.165) * A + (BOT[0] - 0.5) * wc, y: (t ? -0.05 : 0.035) * H + (BOT[1] - 0.5) * hc };
  /* il nome riempie lo spazio libero: il carattere si allarga o si stringe, così 'Blu' e 'Celeste' pesano uguale */
  stanza.forEach((s, j) => { const w = CAMICIE[NOMI[j]].w; s.nome.style.cssText += `;font-stretch:${w}%;font-size:100px`; s.nome.style.fontSize = `${Math.min((t ? A - 34 : 0.45 * A) / s.nome.offsetWidth * 100, t ? 0.15 * H : 0.4 * H)}px`; });
  document.documentElement.style.setProperty('--asp', A / H);
  stanze.style.setProperty('--hc', `${hc}px`); stanze.style.setProperty('--wt', `${1240 * piena}px`);
}
function posaCamicia(t) { // la camicia ferma galleggia e segue il puntatore; avvicinandosi si raddrizza e va al centro
  const { a, e, i } = stato, m = mis, c = stanza[i], s = Math.exp(Math.log(m.zoom) * a), k = 1 - a, x = m.x * k + (1 - e) * m.A * 0.34, y = m.y * k + Math.sin(t * 0.9) * 6 * k;
  const giro = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${((m.t ? 2 : 3.2) * k + (1 - e) * 9 + Math.sin(t * 0.7) * 0.5 * k).toFixed(3)}deg)`, incl = k > 0.02 ? ` perspective(1400px) rotateY(${(stato.px * 12 * k).toFixed(2)}deg) rotateX(${(-stato.py * 8 * k).toFixed(2)}deg)` : '';
  c.capo.style.transform = `${giro}${incl} scale(${s.toFixed(4)})`; c.tela.style.transform = `translate(-50%,-50%) ${giro} scale(${(s / m.zoom).toFixed(4)})`; c.tela.style.opacity = tra(0.12, 0.3, a);
}
/* video degli uomini: si caricano quando servono, il primo prima degli altri; un solo salto alla volta per video */
const film = Object.fromEntries(NOMI.map((n) => [n, { v: figure[n].querySelector('video'), t: 0, vivo: false, su: false }]));
const vesti = (n) => { const f = film[n]; f.v.poster = `media/uomo-${n}${stretto() ? '-m' : ''}.webp`; };
const carica = (n) => { const f = film[n]; if (f.su) return; f.su = true; f.v.src = `media/uomo-${n}${stretto() ? '-m' : ''}.mp4`; f.v.preload = 'auto'; f.v.load(); const pr = f.v.play(); if (pr) pr.then(() => f.v.pause()).catch(() => {}); }; // play e pausa: su iPhone serve per avere i fotogrammi
const proietta = () => NOMI.forEach((n) => { const { v, t, vivo } = film[n]; if (!vivo || v.seeking || v.readyState < 2) return; const d = v.duration - 0.05, x = t * d; if (Math.abs(v.currentTime - x) > 0.02) v.currentTime = x; });
const largo = (e) => 1 - 0.24 * (mor(tra(0, 0.32, e)) - mor(tra(0.68, 1, e))); // la scheda si stringe, scorre, torna piena
function palco(p) {
  const { A, H, t } = mis, u = FA.arriva + lim(p) * TOT, i = Math.min(3, Math.floor(u)), f = u - i, n = NOMI[i], C = CAMICIE[n];
  const e = i ? tra(0, FA.arriva, f) : 1, entra = e < 1, z = tra(FA.sosta, FA.tela, f), a = mor(tra(0, 0.5, z)), b = mor(tra(0.46, 1, z)), copre = mor(tra(0.46, 0.6, z));
  Object.assign(stato, { p, i, a, e: mor(e), z, c: n });
  /* passaggio: l'inquadratura si allarga, scorre in avanti come una pellicola e rientra sulla camicia dopo */
  const L = largo(e), m = mor(tra(0.14, 0.86, e)), passo = A * L + A * 0.035;
  stanza.forEach((s, j) => { s.el.style.visibility = j === i && copre < 1 ? 'visible' : 'hidden'; });
  const S = stanza[i]; S.el.style.transform = entra ? `translate3d(${((1 - m) * passo).toFixed(1)}px,0,0) scale(${L.toFixed(4)})` : 'none';
  const via = 1 - tra(0, 0.22, z); gsap.set([S.testo, S.lente], { opacity: via }); sali(S.let, i ? tra(0.3, 1, e) : stato.s, tra(0, 0.3, z)); S.testo.style.pointerEvents = via > 0.5 ? '' : 'none';
  if (p > 0) { carica(n); if (f > 0.4 && i < 3) carica(NOMI[i + 1]); }
  NOMI.forEach((k, j) => { const g = figure[k], F = film[k], esce = j === i - 1 && entra, K = CAMICIE[k]; F.vivo = (j === i && copre > 0) || esce; g.style.visibility = F.vivo ? 'visible' : 'hidden'; if (!F.vivo) return;
    g.style.opacity = esce ? 1 : copre; g.style.transform = esce ? `translate3d(${(-m * passo).toFixed(1)}px,0,0) scale(${L.toFixed(4)})` : 'none';
    /* dal bottone all'uomo intero: il punto scelto parte al centro dello schermo e torna al suo posto, senza mai scoprire i bordi */
    const [fx, fy, Z] = K.z[t ? 1 : 0], q = esce ? 0 : 1 - b, s = Math.exp(Math.log(Z) * q), bx = A, by = t ? H * 0.66 : H, oy = t ? 68 : 0;
    const x = lim((0.5 - fx) * q * bx, (1 - fx) * (1 - s) * bx, fx * (s - 1) * bx); let y = (H / 2 - oy - fy * by) * q; if (!t) y = lim(y, (1 - fy) * (1 - s) * by, fy * (s - 1) * by);
    F.v.style.transformOrigin = `${fx * 100}% ${fy * 100}%`; F.v.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`; g.style.setProperty('--velo', tra(0.02, 0.3, 1 - q).toFixed(3));
    F.t = K.da + (1 - K.da) * tra(FA.sosta + (FA.tela - FA.sosta) * 0.6, j === 3 ? 0.97 : 1.12, esce ? 1 + f : f);
    gsap.set(g.lastElementChild, { autoAlpha: tra(0.75, 1, 1 - q) * tra(K.cap, K.cap + 0.05, F.t) }); sali(nomiU[k], tra(K.cap, K.cap + 0.2, F.t)); });
  $$('button', gettoni).forEach((x) => x.setAttribute('aria-pressed', x.dataset.c === (e < 0.5 ? NOMI[i - 1] : n)));
  if (stato.on) { const prima = e < 0.12, largo_ = entra && e >= 0.12 && e < 0.9, video = prima || copre > 0.5, chi = CAMICIE[prima ? NOMI[i - 1] : n], sc = n === 'blu' || n === 'nero';
    const su = largo_ ? '#0c0d12' : video ? (t && chi !== CAMICIE.celeste ? '#fff' : chi.ct) : a > 0.45 ? (sc ? '#fff' : '#0c0d12') : chi.t; $('.barra').classList.toggle('su-video', video && (prima || b > 0.4)); barra(su.startsWith('#fff')); }
  if (a > 0.4 && !sfregato) { sfregato = true; fruscio(); } if (a < 0.15) sfregato = false;
}
const vai = (t, o) => { if (lenis) lenis.scrollTo(t, o); else scrollTo(0, t); };
function apriCamicia(n) { vai(px(prog(NOMI.indexOf(n), 0.86)), { duration: 3.6, easing: (t) => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2 }); }
function saltaA(n) { // da un colore all'altro con una dissolvenza breve: niente capitoli attraversati di corsa
  const j = NOMI.indexOf(n), f = stato.z > 0.5 ? 0.92 : (FA.arriva + FA.sosta) / 2; carica(n);
  gsap.timeline().to('#fisso', { opacity: 0, duration: 0.22, ease: 'power1.in', onComplete: () => vai(px(prog(j, f)), { immediate: true, force: true }) }).to('#fisso', { opacity: 1, duration: 0.45, delay: 0.12, ease: 'power1.out' });
}
stanze.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) apriCamicia(b.dataset.c); });
stanze.addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (b && b.matches(':focus-visible')) { $('#fisso').scrollLeft = 0; vai(px(prog(NOMI.indexOf(b.dataset.c), (FA.arriva + FA.sosta) / 2)), { duration: 0.8 }); } });
gettoni.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.c !== stato.c) saltaA(b.dataset.c); });

NOMI.forEach(vesti);

/* apertura: quattro camicie in fila. Quella sotto il puntatore si alza e dà il colore al fondo; se nessuno tocca, si alzano a turno.
   Scorrendo, tre volano via e la bianca atterra nel punto esatto della prima stanza */
const vola = $$('.vola'), sciolti = $$('.sciolti img'), apre = $('.apre');
const FILA = () => stretto() ? { x: [-31, -10, 11, 32], y: 0.275 } : { x: [-35.500, -12, 11.500, 35], y: 0.3 }, GIRI = [-4, 2.5, -2, 4];
const mano_ = { su: -1, vista: -1, scelto: false };
const colora = (n) => { const c = CAMICIE[n]; apre.style.setProperty('--b', c.b); apre.style.setProperty('--t', c.t); if (scrollY < innerHeight * 0.92 && !stato.on) barra(c.t === '#ffffff'); };
function atterra(t) { // centro e rotazione della camicia ferma nella stanza, rispetto al centro dello schermo
  const g = (mis.t ? 2 : 3.2) + Math.sin(t * 0.7) * 0.5, a = g * Math.PI / 180, dx = (0.5 - BOT[0]) * mis.wc, dy = (0.5 - BOT[1]) * mis.hc;
  return { x: mis.x + dx * Math.cos(a) - dy * Math.sin(a), y: mis.y + Math.sin(t * 0.9) * 6 + dx * Math.sin(a) + dy * Math.cos(a), g };
}
function apertura() {
  const h = [0, 0, 0, 0], su = { v: 0 }; let vis = true, hv = 1, hh = 1, alto = 0; const prendi = () => { hv = vola[0].offsetHeight; hh = apre.offsetHeight; if (stretto()) alto = ($('.apre__lato').getBoundingClientRect().bottom + scrollY + 44 + hv / 2 - hh / 2) / innerHeight; }; prendi(); addEventListener('resize', prendi);
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; }, { rootMargin: '60% 0px' }).observe(apre);
  const lt = spezza($('#titolo')); gsap.fromTo(lt, { yPercent: 118, rotation: 12 }, { yPercent: 0, rotation: 0, duration: 1.25, stagger: 0.028, delay: 0.1, ease: 'expo.out' }); tira(lt, { dentro: apre, larga: [100, 113] });
  gsap.from('.apre__lato > *', { y: 34, autoAlpha: 0, duration: 1.1, stagger: 0.09, delay: 0.75, ease: 'expo.out' }); gsap.from(sciolti, { scale: 0, duration: 1, stagger: 0.08, delay: 0.9, ease: 'back.out(2)' });
  gsap.to(su, { v: 1, duration: 1.9, delay: 0.2, ease: 'none' });
  gsap.to(lt, { y: (i) => -innerHeight * (0.06 + (i * 7 % 5) * 0.05), ease: 'none', scrollTrigger: { trigger: apre, start: 'top top', end: 'bottom 30%', scrub: true } });
  vola.forEach((v, i) => { v.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { mano_.su = i; mano_.scelto = true; } }); v.addEventListener('pointerleave', () => { mano_.su = -1; }); v.addEventListener('focus', () => { if (v.matches(':focus-visible')) { mano_.su = i; mano_.scelto = true; } }); v.addEventListener('blur', () => { mano_.su = -1; });
    v.addEventListener('click', () => { mano_.su = -1; if (i) saltaA(v.dataset.c); else vai(px(0.012), { duration: 1.5 }); }); });
  const t0 = gsap.ticker.time;
  gsap.ticker.add((t) => {
    const s = lim(scrollY / hh), giu = s >= 1; if (vivo) { stanza[0].capo.style.visibility = giu ? '' : 'hidden'; vola[0].style.visibility = giu ? 'hidden' : ''; } if (!vis) return;
    let su_ = mano_.su; if (su_ < 0 && !mano_.scelto && s < 0.03 && t - t0 > 3.4) su_ = Math.floor((t - t0 - 3.4) / 2.3) % 4; if (s > 0.05) su_ = -1;
    if (su_ !== mano_.vista) { mano_.vista = su_; colora(NOMI[Math.max(0, su_)]); }
    if (vivo && stato.i === 0 && s !== stato.s) { stato.s = s; sali(stanza[0].let, tra(0.45, 1, s), 0); }
    const F = FILA(), A = innerWidth, H = innerHeight, S = mor(s), T = vivo ? atterra(t) : null;
    vola.forEach((v, i) => {
      h[i] += ((su_ === i ? 1 : 0) - h[i]) * 0.1; const e = gsap.parseEase('expo.out')(tra(i * 0.09, 0.7 + i * 0.09, su.v)), via = su_ < 0 || su_ === i ? 0 : Math.sign(i - su_), k = 1 - h[i];
      h['x' + i] = (h['x' + i] || 0) + (via * A * 0.018 - (h['x' + i] || 0)) * 0.08;
      let x = F.x[i] / 100 * A + h['x' + i] + stato.px * -10 * (i % 2 ? 1 : 1.8), y = (stretto() ? Math.max(F.y, alto) : F.y) * H + Math.sin(t * 0.8 + i * 1.7) * 9 - h[i] * H * 0.045 + (1 - e) * H * 1.1, g = GIRI[i] * k + Math.sin(t * 0.6 + i * 2.1) * 0.8 + (1 - e) * (i % 2 ? 24 : -24), z = 1 + h[i] * 0.05, ry = stato.px * 12, rx = -stato.py * 8;
      if (i === 0 && T) { x += (T.x - x) * S; y += (hh / 2 + H / 2 + T.y - y) * S; g += (T.g - g) * S + Math.sin(S * Math.PI) * -13; z += (mis.hc / hv - z) * S; }
      else if (i) { x += s * A * (0.12 + i * 0.3); y -= s * H * (0.1 + (i % 2) * 0.35); g += s * (i % 2 ? 42 : -30); }
      v.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${g.toFixed(2)}deg) perspective(1400px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) scale(${z.toFixed(4)})`; v.style.pointerEvents = s < 0.3 ? '' : 'none';
    });
    sciolti.forEach((b, i) => { const p = 0.7 + (i * 7 % 5) * 0.35; gsap.set(b, { x: -stato.px * 40 * p, y: Math.sin(t * 0.9 + i * 2) * 14 * p - stato.py * 30 * p - s * H * 0.5 * p, rotation: t * 9 * (i % 2 ? 1 : -1) + s * 260, rotationX: Math.sin(t * 0.7 + i) * 34 }); });
  });
}
if (!isMobile) addEventListener('pointermove', (e) => { stato.tpx = e.clientX / innerWidth * 2 - 1; stato.tpy = e.clientY / innerHeight * 2 - 1; }, { passive: true });

/* iniziali e ordine: stessa scelta in due punti */
const scelto = { lettere: 'AS', stile: 'corsivo', filo: 'bordeaux', tela: 'celeste', ordine: 'blu' };
let nellOrdine = false, nelPolso = false; const suTela = () => barra(scelto.tela === 'blu' || scelto.tela === 'nero');
const ricamo = creaRicamo($('#ricamo'));
const radio = (dove, nome, voci, sel, cambia) => { dove.innerHTML = Object.entries(voci).map(([k, v]) => `<label title="${v.nome}"><input type="radio" name="${nome}" value="${k}"${k === sel ? ' checked' : ''} aria-label="${v.nome}"><span style="--c:${v.hex}"></span></label>`).join(''); dove.addEventListener('change', (e) => cambia(e.target.value)); };
const ricama = (veloce) => { ricamo.disegna(scelto.lettere, scelto, veloce || reducedMotion); $('#ordIniz').textContent = scelto.lettere || 'nessuna'; $('#polso').alt = `Polso della camicia ${CAMICIE[scelto.tela].la} con le iniziali ${scelto.lettere}`; };
radio($('#fili'), 'filo', FILI, scelto.filo, (k) => { scelto.filo = k; ricama(); });
radio($('#tele'), 'tela', CAMICIE, scelto.tela, (k) => { scelto.tela = k; $('#polso').src = `media/polso-${k}.webp`; if (nelPolso) suTela(); ricama(true); });
$('#stile').addEventListener('change', (e) => { scelto.stile = e.target.value; ricama(); });
$('#lettere').addEventListener('input', (e) => { scelto.lettere = e.target.value.toUpperCase().replace(/[^\p{L}]/gu, '').slice(0, 3); e.target.value = scelto.lettere; ricama(); });
$('#formIniziali').addEventListener('submit', (e) => e.preventDefault());
radio($('#ordColori'), 'colore', CAMICIE, scelto.ordine, (k) => { scelto.ordine = k; const o = $('.ordina').style; o.setProperty('--b', CAMICIE[k].b); o.setProperty('--t', CAMICIE[k].t); if (nellOrdine) barra(CAMICIE[k].t === '#ffffff'); const v = $('#ordVista'); $('#esito').textContent = ''; const cambia = () => { v.src = `media/piegata-${k}.webp`; v.alt = `Camicia ${CAMICIE[k].la} piegata`; }; if (reducedMotion) return cambia(); gsap.timeline().to(v, { x: -innerWidth * 0.5, rotation: -14, duration: 0.32, ease: 'power2.in', onComplete: cambia }).fromTo(v, { x: innerWidth * 0.5, rotation: 16 }, { x: 0, rotation: -3, duration: 0.8, ease: 'expo.out' }); fruscio(); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#conIniziali').checked && scelto.lettere ? `, iniziali ${scelto.lettere}` : ', senza iniziali'; $('#esito').textContent = `Camicia ${CAMICIE[scelto.ordine].la}${i}, con ${$('input[name=come]:checked').value}. È una dimostrazione: nessun ordine è partito.`; });

/* misure */
const linee = $('#linee'), ll = $$('path', linee);
$('#listaMisure').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const era = b.getAttribute('aria-pressed') === 'true'; $$('#listaMisure button').forEach((x) => x.setAttribute('aria-pressed', x === b && !era)); linee.classList.toggle('uno', !era); ll.forEach((l) => l.classList.toggle('si', l.dataset.m === b.dataset.m && !era)); if (!era && !reducedMotion) gsap.fromTo(ll[+b.dataset.m], { '--v': 1 }, { '--v': 0, duration: 0.9, ease: 'power2.inOut' }); });

/* avvio */
const ago = $('#ago'), taglio = $('#taglio');
conta(document.fonts.ready); vola.forEach((v) => conta(immagine(v.firstElementChild)));
barra(true);
boot(passi, { onReady() {
  gsap.to(attesa, { autoAlpha: 0, duration: 0.6, delay: 0.15, onComplete: () => attesa.remove() });
  document.fonts.load('60px "Pinyon Script"').then(() => ricama(true)); ricama(true);
  if (reducedMotion) { const F = FILA(); vola.forEach((v, i) => { v.style.transform = `translate(-50%,-50%) translate(${F.x[i]}vw,${F.y * innerHeight}px) rotate(${GIRI[i]}deg)`; v.addEventListener('click', () => $$('.elenco article')[i].scrollIntoView()); }); taglio.controls = true; ScrollTrigger.create({ trigger: apre, start: 'top top', end: 'bottom top' }); return; }
  lenis = smoothScroll(); calamite(); if (vivo) misura(); apertura();
  if (vivo) {
    $$('.tela').forEach((i) => i.decode && i.decode().catch(() => {})); stPalco = ScrollTrigger.create({ trigger: '#camicie', start: 'top top', end: 'bottom bottom', onUpdate: (s) => palco(s.progress), onRefresh: (s) => palco(s.progress) });
    let vis = false; new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe($('#fisso'));
    let lg = innerWidth; addEventListener('resize', () => { if (innerWidth === lg) return; lg = innerWidth; misura(); NOMI.forEach((n) => { if (!film[n].su) vesti(n); }); palco(stato.p); });
    gsap.ticker.add((t) => { stato.px += (stato.tpx - stato.px) * 0.06; stato.py += (stato.tpy - stato.py) * 0.06; if (vis) { proietta(); if (stato.a < 1) posaCamicia(t); } });
    ScrollTrigger.create({ trigger: '#camicie', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => { stato.on = s.isActive; if (s.isActive) palco(stPalco.progress); else { barra(scrollY < innerHeight); $('.barra').classList.remove('su-video'); } } });
  } else gsap.ticker.add(() => { stato.px += (stato.tpx - stato.px) * 0.06; stato.py += (stato.tpy - stato.py) * 0.06; });
  ['.cuci', '.piede'].forEach((q) => ScrollTrigger.create({ trigger: q, start: 'top 60px', end: 'bottom 60px', onToggle: (s) => barra(s.isActive) }));
  ScrollTrigger.create({ trigger: '.inizi', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => { nelPolso = s.isActive; if (nelPolso) suTela(); else barra(false); } });
  ScrollTrigger.create({ trigger: '.ordina', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => { nellOrdine = s.isActive; barra(nellOrdine && CAMICIE[scelto.ordine].t === '#ffffff'); } });
  /* a mano: le parole si accendono una alla volta, poi il video cresce dalla fessura fino a tutto schermo */
  const fess = $('#fessura'), fisso = $('.mano__fisso'), acc = spezza($('#t-mano')), slot = {}; const leggi = () => { let x = 0, y = 0, e = fess; while (e && e !== fisso) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } Object.assign(slot, { x, y, k: fess.offsetWidth / innerWidth }); };
  const manoVa = (p) => { acc.forEach((l, j) => { const v = tra(j / acc.length * 0.34, j / acc.length * 0.34 + 0.05, p); l.style.opacity = 0.13 + 0.87 * v; }); const g = mor(tra(0.42, 0.84, p)), k = slot.k + (1 - slot.k) * g; taglio.style.transform = `translate3d(${(slot.x * (1 - g)).toFixed(1)}px,${(slot.y * (1 - g)).toFixed(1)}px,0) scale(${k.toFixed(4)})`; if (manoVa.on) $('.barra').classList.toggle('su-video', g > 0.86); };
  leggi(); ScrollTrigger.create({ trigger: '.mano', start: 'top top', end: 'bottom bottom', onRefresh: (s) => { leggi(); manoVa(s.progress); }, onUpdate: (s) => manoVa(s.progress) });
  ScrollTrigger.create({ trigger: '.mano', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => { manoVa.on = s.isActive; if (s.isActive) barra(false); else $('.barra').classList.remove('su-video'); } });
  ['.fasi', '.misure'].forEach((q) => ScrollTrigger.create({ trigger: q, start: 'top 60px', end: 'bottom 60px', onToggle: () => barra(false) }));
  /* fasi: la parola si allarga quando la riga passa al centro */
  $$('.fasi li').forEach((l) => { const t = $('h3', l), q = $('p', l), max = stretto() ? 100 : 125; ScrollTrigger.create({ trigger: l, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { const v = mor(lim(1 - Math.abs(s.progress - 0.5) * 3.4)); t.style.fontVariationSettings = `"wdth" ${(75 + (max - 75) * v).toFixed(1)}, "wght" ${Math.round(300 + 420 * v)}`; q.style.opacity = 0.72 + 0.28 * v; } }); });
  titolo($('#t-cuci'), 'top 40%', 'top -30%', '.cuci'); ['#t-inizi', '#t-misure', '#t-ordina'].forEach((q) => titolo($(q)));
  const pm = spezza($('.piede__marchio i'), false); pm.push($('.piede__marchio svg')); gsap.fromTo(pm, { yPercent: 120 }, { yPercent: 0, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '.piede', start: 'top 85%', end: 'bottom bottom', scrub: 0.6 } }); tira(pm.slice(0, -1), { dentro: $('.piede'), larga: [100, 84], peso: [600, 300], raggio: 0.2 });
  const fig = $('.misure__fig'); gsap.ticker.add((t) => { fig.style.transform = `perspective(1400px) rotateY(${(stato.px * 14 + Math.sin(t * 0.6) * 2).toFixed(2)}deg) rotateX(${(-stato.py * 7).toFixed(2)}deg)`; });
  /* bottone: il video segue lo scorrimento */
  ScrollTrigger.create({ trigger: '.cuci', start: 'top 250%', once: true, onEnter: () => { ago.src = stretto() ? 'media/bottone-m.mp4' : 'media/bottone.mp4'; scrubVideo(ago, '.cuci'); } });
  const punti = $$('#punti li'); ScrollTrigger.create({ trigger: '.cuci', start: 'top 30%', end: 'bottom bottom', onUpdate: (s) => punti.forEach((l, i) => l.classList.toggle('si', s.progress > [0.12, 0.42, 0.72][i])) });
  new IntersectionObserver((e) => { if (e[0].isIntersecting) taglio.play().catch(() => {}); else taglio.pause(); }, { threshold: 0.2 }).observe(taglio);
  gsap.from('#scenaPolso > *', { scale: 1.5, transformOrigin: '30% 40%', ease: 'none', scrollTrigger: { trigger: '.inizi', start: 'top 100%', end: 'top 0%', scrub: true } });
  let gia = false; ScrollTrigger.create({ trigger: '.inizi', start: 'top 45%', onEnter: () => { if (!gia) { gia = true; ricama(); } } });
  ll.forEach((l, i) => gsap.fromTo(l, { '--v': 1 }, { '--v': 0, ease: 'none', scrollTrigger: { trigger: '.misure__fig', start: `top ${70 - i * 8}%`, end: `top ${46 - i * 8}%`, scrub: true } }));
  gsap.fromTo('.ordina__vista', { x: -innerWidth * 0.5, rotation: -30 }, { x: 0, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.ordina', start: 'top 95%', end: 'top 20%', scrub: true } });
  gsap.set('#ordVista', { rotation: -3 });
  /* la barra si ritira scendendo e torna appena si risale; resta ferma dove la pagina è bloccata */
  let yv = scrollY; addEventListener('scroll', () => { const y = scrollY, giu = y > yv + 2, su = y < yv - 2; if (!giu && !su) return; yv = y; $('.barra').classList.toggle('via', giu && y > innerHeight && !stato.on && !manoVa.on && !document.body.classList.contains('menu-su')); }, { passive: true });
  addEventListener('scroll', () => document.documentElement.classList.toggle('is-sceso', scrollY > 120), { passive: true });
  if (stPalco) { palco(stPalco.progress); posaCamicia(0); }
} });
