import { gsap, ScrollTrigger, smoothScroll, boot, isMobile, reducedMotion, webglAvailable, scrubVideo } from './_shared/engine/core.js';
import { creaScena, RA } from './scena.js';
import { creaRicamo, FILI } from './ricamo.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mor = (t) => t * t * (3 - 2 * t), tra = (a, b, v) => lim((v - a) / (b - a));
const stretto = () => innerWidth / innerHeight < 0.8;

/* t/b: testo e fondo della stanza; d: tinta della tela;
   m: dove cadono collo (x, top) e spalle (in larghezze) nel primo fotogramma; cap: quando compare il testo, in parte di video */
const CAMICIE = {
  bianco: { nome: 'Bianco', la: 'bianca', hex: '#f4f5f7', b: '#174438', t: '#ffffff', d: '#eef0f3', titolo: 'La prima da avere.', testo: 'Sta sotto la giacca, con la cravatta o con il collo aperto.', lente: 'Collo alla francese, con le punte larghe', uomo: 'Va bene con qualsiasi giacca.', ct: '#fff', vel: '#12201f', cap: 0.12, m: [[0.69, 0.4, 0.42], [0.47, 0.4, 0.9]] },
  blu: { nome: 'Blu', la: 'blu', hex: '#1b2f66', b: '#d98f3e', t: '#1a1005', d: '#16285c', titolo: 'Scura, ma non nera.', testo: 'Va in ufficio e resta fuori a cena. Bene con il grigio, il beige e il denim.', lente: 'Righe sottili, dello stesso colore della tela', uomo: 'Si porta anche senza giacca.', ct: '#14161c', vel: '#0b1a33', cap: 0.06, m: [[0.49, 0.56, 0.52], [0.5, 0.56, 1.1]] },
  celeste: { nome: 'Celeste', la: 'celeste', hex: '#96c1e8', b: '#6d1f2c', t: '#ffffff', d: '#8fbbe2', titolo: 'Quella che metti più spesso.', testo: 'Facile con tutto: giacca blu, maglione, maniche arrotolate.', lente: 'Polso tondo, chiuso da un bottone', uomo: 'Un bottone aperto, senza cravatta.', ct: '#14161c', vel: '#8fb0d6', cap: 0.5, m: [[0.55, 0.05, 1], [0.55, 0.05, 2]] },
  nero: { nome: 'Nero', la: 'nera', hex: '#1c1d21', b: '#c3cbd0', t: '#14161c', d: '#18191d', titolo: 'Per la sera.', testo: 'Senza cravatta. Chiusa fino in cima, oppure con un bottone aperto.', lente: 'Bottoni grigi, cuciti a mano uno per uno', uomo: 'Tutta nera, dal collo ai polsi.', ct: '#fff', vel: '#4d1a17', cap: 0.06, m: [[0.455, 0.25, 0.33], [0.47, 0.26, 0.76]] },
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
const barra = (chiaro) => { const s = $('.barra').style; s.setProperty('--su', chiaro ? '#ffffff' : '#14161c'); s.setProperty('--giu', chiaro ? '#14161c' : '#ffffff'); };

/* stanze, uomini, gettoni */
const dietro = $('#dietro'), davanti = $('#davanti'), uomini = $('#uomini'), gettoni = $('#gettoni'), tinta = $('#tinta'), aprendo = $('#aprendo');
dietro.innerHTML = NOMI.map((n) => { const c = CAMICIE[n]; return `<div class="stanza" style="--b:${c.b};--t:${c.t}"><div class="stanza__fondo"></div><div class="stanza__nome">${[...c.nome].map((l) => `<i>${l}</i>`).join('')}</div></div>`; }).join('');
davanti.innerHTML = NOMI.map((n) => { const c = CAMICIE[n]; return `<article class="stanza" style="--b:${c.b};--t:${c.t};--d:${c.d}"><div class="stanza__testo"><h3><span class="sr-only">Camicia ${c.la}. </span>${c.titolo}</h3><p>${c.testo}</p><button class="bott" type="button" data-c="${n}">Apri la camicia</button></div><figure class="lente"><img src="media/dettaglio-${n}.webp" width="440" height="440" alt="" loading="lazy"><figcaption>${c.lente}</figcaption></figure></article>`; }).join('');
uomini.innerHTML = NOMI.map((n) => { const c = CAMICIE[n]; return `<figure class="uomo" data-c="${n}" style="--ct:${c.ct};--vel:${c.vel}"><video muted playsinline preload="none" disablepictureinpicture tabindex="-1" aria-label="Un uomo indossa la camicia ${c.la}"></video><figcaption><b>${c.nome}</b>${c.uomo}</figcaption></figure>`; }).join('');
gettoni.innerHTML = NOMI.map((n) => `<button type="button" data-c="${n}" aria-pressed="false" style="--c:${CAMICIE[n].hex}"><i></i>${CAMICIE[n].nome}</button>`).join('');
const elenco = document.createElement('div'); elenco.className = 'elenco'; $('#camicie').append(elenco);
elenco.innerHTML = NOMI.map((n) => { const c = CAMICIE[n]; return `<article style="--b:${c.b};--t:${c.t}"><div><h3>${c.nome}</h3><p>${c.titolo} ${c.testo}</p><img src="media/piegata-${n}.webp" alt="Camicia ${c.la} piegata" loading="lazy"></div><img src="media/uomo-${n}-fine.webp" alt="Uomo con camicia ${c.la}" loading="lazy"></article>`; }).join('');

const vivo = webglAvailable() && !reducedMotion; if (!vivo) document.documentElement.classList.add('fermo');

/* cucitura che si cuce scorrendo */
let cuc = null;
function cucitura() {
  if (cuc) cuc.svg.remove(), cuc.ago.remove();
  const W = davanti.scrollWidth, h = innerHeight * (stretto() ? 0.09 : 0.13), n = 16, d = [`M0 ${h * 0.5}`]; for (let i = 0; i < n; i++) { const x = (i + 1) * W / n, xm = (i + 0.5) * W / n; d.push(`Q${xm.toFixed(0)} ${(h * (i % 2 ? 0.86 : 0.14)).toFixed(0)} ${x.toFixed(0)} ${(h * 0.5).toFixed(0)}`); }
  const box = document.createElement('div'); box.innerHTML = `<svg class="cucitura" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="fatto"><rect x="0" y="-20" width="0" height="${h + 40}"/></clipPath></defs><path class="buchi" d="${d.join('')}"/><path clip-path="url(#fatto)" d="${d.join('')}"/></svg>`;
  const svg = box.firstChild; davanti.append(svg);
  const ago = document.createElement('div'); ago.className = 'ago'; ago.setAttribute('aria-hidden', 'true'); ago.innerHTML = '<svg viewBox="0 0 118 12" width="100%" height="100%"><defs><linearGradient id="acc" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#c8ced4"/><stop offset="1" stop-color="#6b737c"/></linearGradient></defs><path d="M118 6L22 2.500C9 2 1 3.500 1 6S9 10 22 9.500Z" fill="url(#acc)"/><path d="M7 6H20" stroke="#2a2e34" stroke-width="2.200" stroke-linecap="round"/></svg>';
  davanti.append(ago); const p = $('path:not(.buchi)', svg.querySelector('clipPath').ownerSVGElement); const tr = $$('path', svg)[1];
  cuc = { svg, ago, tr, rect: $('rect', svg), W, h, len: tr.getTotalLength() };
}
function punto(k) { // k 0..1 lungo il nastro
  const c = cuc, L = c.len * k, a = c.tr.getPointAtLength(L), b = c.tr.getPointAtLength(Math.min(c.len, L + 6)), base = innerHeight - c.h;
  c.rect.setAttribute('width', a.x); gsap.set(c.ago, { x: a.x + c.ago.offsetWidth, y: base + a.y, rotation: Math.atan2(b.y - a.y, b.x - a.x) * 57.3 - 7, transformOrigin: '0% 50%' });
}

/* palco: quattro capitoli in fila, uno per colore. In ognuno la camicia arriva di lato, si ferma, si apre, viene indossata.
   FA: confini delle fasi dentro il capitolo; il primo salta l'arrivo, perché la stanza è già lì */
const FA = { arriva: 0.18, sosta: 0.29, apri: 0.55, veste: 0.63 }, TOT = 4 - FA.arriva, prog = (i, f) => (i + f - FA.arriva) / TOT;
let scena = null, stato = { p: 0, q: 0, vel: 0, px: 0, py: 0, tpx: 0, tpy: 0, on: false }, stPalco = null, sfregato = false;
const lettere = $$('.stanza', dietro).map((s) => $$('.stanza__nome i', s)), lenti = $$('.lente'), figure = Object.fromEntries($$('.uomo').map((u) => [u.dataset.c, u]));
const px = (p) => stPalco.start + (stPalco.end - stPalco.start) * p;
function meta(n) { // dove deve arrivare la camicia aperta per cadere addosso all'uomo della foto
  const c = CAMICIE[n], s = stretto(), R = s ? 0.75 : 16 / 9, V = s ? 0.66 : 1, su = s ? 68 / innerHeight : 0, [mx, top, sp] = c.m[s ? 1 : 0], A = innerWidth / innerHeight; let w = A, h = A / R; if (h < V) { h = V; w = V * R; } // V: parte di schermo occupata dal video
  const ox = (A - w) * 0.5, oy = su + (V - h) * 0.3, H = sp * w / (0.715 * RA); return { x: ox + mx * w - A / 2 - 0.01 * H, y: 0.5 - (oy + top * h) - H / 2, h: H };
}
/* video degli uomini: si caricano quando servono, il primo prima degli altri; un solo salto alla volta per video */
const film = Object.fromEntries(NOMI.map((n) => [n, { v: figure[n].querySelector('video'), t: 0, vivo: false, su: false }]));
const vesti = (n) => { const f = film[n]; f.v.poster = `media/uomo-${n}${stretto() ? '-m' : ''}.webp`; };
const carica = (n) => { const f = film[n]; if (f.su) return; f.su = true; f.v.src = `media/uomo-${n}${stretto() ? '-m' : ''}.mp4`; f.v.preload = 'auto'; f.v.load(); const pr = f.v.play(); if (pr) pr.then(() => f.v.pause()).catch(() => {}); }; // play e pausa: su iPhone serve per avere i fotogrammi
const proietta = () => NOMI.forEach((n) => { const { v, t, vivo } = film[n]; if (!vivo || v.seeking || v.readyState < 2) return; const d = v.duration - 0.05, x = t * d; if (Math.abs(v.currentTime - x) > 0.02) v.currentTime = x; });
const stanzeD = $$('.stanza', dietro), stanzeA = $$('.stanza', davanti);
function palco(p) {
  const A = innerWidth, u = FA.arriva + lim(p) * TOT, i = Math.min(3, Math.floor(u)), f = u - i, n = NOMI[i], C = CAMICIE[n]; stato.p = p;
  const e = i ? tra(0, FA.arriva, f) : 1, entra = e < 1, q = i - 1 + (i ? mor(e) : 1), ap = tra(FA.sosta, FA.apri, f), ve = tra(FA.apri, FA.veste, f); stato.q = q;
  /* arrivo: la stanza nuova scorre da destra e copre chi indossa la camicia precedente, che si sposta più piano nella stessa direzione */
  const margine = (i - q) * A * (stretto() ? 0.17 : 0.1); // il bordo a colletto sporge: all'inizio deve stare fuori campo
  gsap.set([dietro, davanti], { x: -q * A + margine }); dietro.style.zIndex = entra ? 4 : 1;
  stanzeD.forEach((s, j) => { const v = j === i ? 'visible' : 'hidden'; s.style.visibility = v; stanzeA[j].style.visibility = v === 'visible' ? '' : v; });
  lettere[i].forEach((l, j) => { const d = i - q; gsap.set(l, { x: d * A * (0.1 + j * 0.055), y: Math.abs(d) * (j % 2 ? -1 : 1) * innerHeight * 0.16, rotation: d * (j % 2 ? 14 : -10) }); });
  gsap.set(lenti[i], { x: (i - q) * A * 0.35, rotation: (i - q) * 60 });
  if (cuc) { punto(lim((q + 0.26 + 0.5 * q / 3) / 4 + 0.02)); gsap.set([cuc.svg, cuc.ago], { opacity: i ? tra(0, 0.25, e) : 1 }); }
  tinta.style.background = C.b; tinta.style.opacity = tra(0, 0.12, ap);
  gsap.set(davanti, { autoAlpha: 1 - tra(0, 0.12, ap) });
  gsap.set(aprendo, { autoAlpha: i ? 0 : tra(0.3, 0.42, ap) * (1 - tra(0, 0.25, ve)), y: (1 - tra(0.3, 0.42, ap)) * 30 }); aprendo.style.setProperty('--ap', C.t);
  /* uomini: il video si apre dal petto e avanza con lo scorrimento, anche mentre esce */
  if (p > 0) { carica(n); if (f > 0.4 && i < 3) carica(NOMI[i + 1]); }
  NOMI.forEach((m, j) => { const g = figure[m], z = film[m], via = j === i - 1 && entra; z.vivo = (j === i && ve > 0) || via; g.style.visibility = z.vivo ? 'visible' : 'hidden'; if (!z.vivo) return;
    const v = via ? 1 : mor(ve); if (v < 1) { const k = meta(m); g.style.clipPath = `circle(${(v * 135).toFixed(1)}% at ${(50 + k.x / (A / innerHeight) * 100).toFixed(1)}% ${(62 - k.y * 30).toFixed(1)}%)`; } else g.style.clipPath = 'none';
    z.t = tra(FA.apri, j === 3 ? 0.97 : 1.08, via ? 1 + f : f); gsap.set(g, { x: via ? -lim((mor(e) - 0.15) / 0.85) * A * 0.4 : 0 }); gsap.set(z.v, { scale: 1.07 - 0.07 * v });
    const k = CAMICIE[m].cap; gsap.set(g.lastElementChild, { autoAlpha: tra(0.7, 1, v) * tra(k, k + 0.09, z.t) }); });
  $$('button', gettoni).forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === (e < 0.5 ? NOMI[i - 1] : n)));
  stato.ap = ap; stato.ve = ve; stato.c = n;
  if (stato.on) { const via = entra && e < 0.52, video = via || ve > 0.55, chi = via ? NOMI[i - 1] : n, su = video ? (stretto() && chi !== 'celeste' ? '#fff' : CAMICIE[chi].ct) : CAMICIE[chi].t; $('.barra').classList.toggle('su-video', video); barra(su.startsWith('#fff'));
    $('.marchio').style.color = entra && e < 0.88 ? (stretto() ? (NOMI[i - 1] === 'celeste' ? '#14161c' : '#fff') : CAMICIE[NOMI[i - 1]].ct) : ''; } // il logo sta a sinistra: è l'ultimo a essere coperto
  if (ap > 0.42 && !sfregato) { sfregato = true; if (!stato.muto) fruscio(); } if (ap < 0.3) sfregato = false;
}
const vai = (t, o) => { if (lenis) lenis.scrollTo(t, o); else scrollTo(0, t); };
function apriCamicia(n) { vai(px(prog(NOMI.indexOf(n), 0.8)), { duration: 3.4, easing: (t) => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2 }); }
function saltaA(n) { // da un colore all'altro con una dissolvenza breve: niente capitoli attraversati di corsa
  const j = NOMI.indexOf(n), f = stato.ve > 0.5 ? 0.92 : (FA.arriva + FA.sosta) / 2; carica(n);
  gsap.timeline().to('#fisso', { opacity: 0, duration: 0.22, ease: 'power1.in', onComplete: () => vai(px(prog(j, f)), { immediate: true, force: true }) }).to('#fisso', { opacity: 1, duration: 0.45, delay: 0.12, ease: 'power1.out' });
}
davanti.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) apriCamicia(b.dataset.c); });
davanti.addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (b && b.matches(':focus-visible')) { $('#fisso').scrollLeft = 0; vai(px(prog(NOMI.indexOf(b.dataset.c), (FA.arriva + FA.sosta) / 2)), { duration: 0.8 }); } });
gettoni.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.c !== stato.c) saltaA(b.dataset.c); });

NOMI.forEach(vesti);

/* apertura: ventaglio di camicie */
const vola = $$('.vola'), sciolti = $$('.sciolti img');
const POSA = () => stretto() ? [[21, 3, 13], [7, -1.500, 5], [-7, 1, -4], [-20, 4, -12]] : [[18.5, 5, 15], [7, 0, 6], [-4, 1, -3], [-15, 5, -11]]; // x% y% rot, da dietro (nero) a davanti (bianco)
function apertura() {
  const posa = POSA(); vola.forEach((v, i) => { const [x, y, r] = posa[i]; gsap.set(v, { xPercent: -50, yPercent: -50, x: 0, y: innerHeight * 0.9, rotation: 0, z: i * 30, scale: 0.86 }); gsap.to(v, { x: x / 100 * (stretto() ? innerWidth * 1.05 : innerWidth * 0.98), y: y / 100 * innerHeight, rotation: r, duration: 1.5, delay: 0.12 + (3 - i) * 0.1, ease: 'expo.out' }); });
  gsap.from('.apre__testo > *', { y: 46, autoAlpha: 0, duration: 1.1, stagger: 0.09, delay: 0.35, ease: 'expo.out' }); gsap.from(sciolti, { scale: 0, duration: 1, stagger: 0.08, delay: 0.8, ease: 'back.out(2)' });
  const im = vola.map((v) => v.firstElementChild); let vis = true; new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe($('.apre'));
  gsap.ticker.add((t) => { if (!vis) return; const s = scrollY / innerHeight; im.forEach((m, i) => { const p = +vola[i].dataset.p; gsap.set(m, { x: -stato.px * 46 * p - s * innerWidth * 0.32 * (0.4 + p), y: Math.sin(t * 0.8 + i * 1.7) * 11 - stato.py * 30 * p, rotationY: stato.px * 11 + Math.sin(t * 0.5 + i) * 3, rotationX: -stato.py * 9, rotation: Math.sin(t * 0.6 + i * 2.1) * 0.9 - s * 16 * p }); });
    sciolti.forEach((b, i) => { const p = +b.dataset.p; gsap.set(b, { x: -stato.px * 60 * p - s * 260 * p, y: Math.sin(t * 0.9 + i * 2) * 16 * p - stato.py * 40 * p, rotation: t * 9 * (i % 2 ? 1 : -1) + s * 220, rotationX: Math.sin(t * 0.7 + i) * 34 }); }); });
}
if (!isMobile) addEventListener('pointermove', (e) => { stato.tpx = e.clientX / innerWidth * 2 - 1; stato.tpy = e.clientY / innerHeight * 2 - 1; }, { passive: true });

/* iniziali e ordine: stessa scelta in due punti */
const scelto = { lettere: 'AS', stile: 'corsivo', filo: 'bordeaux', tela: 'celeste', ordine: 'blu' };
const ricamo = creaRicamo($('#ricamo'));
const radio = (dove, nome, voci, sel, cambia) => { dove.innerHTML = Object.entries(voci).map(([k, v]) => `<label title="${v.nome}"><input type="radio" name="${nome}" value="${k}"${k === sel ? ' checked' : ''} aria-label="${v.nome}"><span style="--c:${v.hex}"></span></label>`).join(''); dove.addEventListener('change', (e) => cambia(e.target.value)); };
const ricama = (veloce) => { ricamo.disegna(scelto.lettere, scelto, veloce || reducedMotion); $('#ordIniz').textContent = scelto.lettere || 'nessuna'; $('#polso').alt = `Polso della camicia ${CAMICIE[scelto.tela].la} con le iniziali ${scelto.lettere}`; };
radio($('#fili'), 'filo', FILI, scelto.filo, (k) => { scelto.filo = k; ricama(); });
radio($('#tele'), 'tela', CAMICIE, scelto.tela, (k) => { scelto.tela = k; $('#polso').src = `media/polso-${k}.webp`; ricama(true); });
$('#stile').addEventListener('change', (e) => { scelto.stile = e.target.value; ricama(); });
$('#lettere').addEventListener('input', (e) => { scelto.lettere = e.target.value.toUpperCase().replace(/[^\p{L}]/gu, '').slice(0, 3); e.target.value = scelto.lettere; ricama(); });
$('#formIniziali').addEventListener('submit', (e) => e.preventDefault());
radio($('#ordColori'), 'colore', CAMICIE, scelto.ordine, (k) => { scelto.ordine = k; const v = $('#ordVista'); $('#esito').textContent = ''; const cambia = () => { v.src = `media/piegata-${k}.webp`; v.alt = `Camicia ${CAMICIE[k].la} piegata`; }; if (reducedMotion) return cambia(); gsap.timeline().to(v, { x: -innerWidth * 0.5, rotation: -14, duration: 0.32, ease: 'power2.in', onComplete: cambia }).fromTo(v, { x: innerWidth * 0.5, rotation: 16 }, { x: 0, rotation: -3, duration: 0.8, ease: 'expo.out' }); fruscio(); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#conIniziali').checked && scelto.lettere ? `, iniziali ${scelto.lettere}` : ', senza iniziali'; $('#esito').textContent = `Camicia ${CAMICIE[scelto.ordine].la}${i}, con ${$('input[name=come]:checked').value}. È una dimostrazione: nessun ordine è partito.`; });

/* misure */
const linee = $('#linee'), ll = $$('path', linee);
$('#listaMisure').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const era = b.getAttribute('aria-pressed') === 'true'; $$('#listaMisure button').forEach((x) => x.setAttribute('aria-pressed', x === b && !era)); linee.classList.toggle('uno', !era); ll.forEach((l) => l.classList.toggle('si', l.dataset.m === b.dataset.m && !era)); if (!era && !reducedMotion) gsap.fromTo(ll[+b.dataset.m], { '--v': 1 }, { '--v': 0, duration: 0.9, ease: 'power2.inOut' }); });

/* avvio */
const ago = $('#ago'), taglio = $('#taglio');
conta(document.fonts.ready); vola.forEach((v) => conta(immagine(v.firstElementChild)));
const prontaScena = vivo ? conta(creaScena($('#gl'), NOMI, { leggera: isMobile }).then((s) => { scena = s; })) : Promise.resolve();
boot(passi, { onReady() {
  gsap.to(attesa, { autoAlpha: 0, duration: 0.6, delay: 0.15, onComplete: () => attesa.remove() });
  document.fonts.load('60px "Pinyon Script"').then(() => ricama(true)); ricama(true);
  if (reducedMotion) { const posa = POSA(); vola.forEach((v, i) => gsap.set(v, { xPercent: -50, yPercent: -50, x: posa[i][0] / 100 * innerWidth, y: posa[i][1] / 100 * innerHeight, rotation: posa[i][2] })); taglio.controls = true; return; }
  lenis = smoothScroll(); apertura();
  if (vivo) {
    cucitura(); stPalco = ScrollTrigger.create({ trigger: '#camicie', start: 'top top', end: 'bottom bottom', onUpdate: (s) => palco(s.progress), onRefresh: (s) => palco(s.progress) });
    let vis = false, qv = 0; new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe($('#fisso'));
    let lg = innerWidth; addEventListener('resize', () => { if (innerWidth === lg) return; lg = innerWidth; cucitura(); NOMI.forEach((n) => { if (!film[n].su) vesti(n); }); palco(stato.p); });
    gsap.ticker.add((t) => { stato.px += (stato.tpx - stato.px) * 0.06; stato.py += (stato.tpy - stato.py) * 0.06; if (vis) proietta(); if (!vis || !scena) return; const v = lim((stato.q - qv) * 26, -1.5, 1.5); qv = stato.q; stato.vel += (v - stato.vel) * 0.12;
      const op = 1 - tra(0.4, 0.8, stato.ve || 0); if (stato.ve >= 1 && stato.fermo) return; stato.fermo = stato.ve >= 1;
      scena.disegna({ q: stato.q, vel: stato.vel, apri: stato.ap || 0, uomo: tra(0, 0.5, stato.ve || 0), colore: stato.c || 'bianco', meta: meta(stato.c || 'bianco'), op, t, px: stato.px, py: stato.py }); });
    ScrollTrigger.create({ trigger: '#camicie', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => { stato.on = s.isActive; if (s.isActive) palco(stPalco.progress); else { barra(false); $('.barra').classList.remove('su-video'); $('.marchio').style.color = ''; } } });
  } else gsap.ticker.add(() => { stato.px += (stato.tpx - stato.px) * 0.06; stato.py += (stato.tpy - stato.py) * 0.06; });
  ['.cuci', '.inizi', '.piede'].forEach((q) => ScrollTrigger.create({ trigger: q, start: 'top 60px', end: 'bottom 60px', onToggle: (s) => barra(s.isActive) }));
  /* bottone: il video segue lo scorrimento */
  ScrollTrigger.create({ trigger: '.cuci', start: 'top 250%', once: true, onEnter: () => { ago.src = stretto() ? 'media/bottone-m.mp4' : 'media/bottone.mp4'; scrubVideo(ago, '.cuci'); } });
  const punti = $$('#punti li'); ScrollTrigger.create({ trigger: '.cuci', start: 'top 30%', end: 'bottom bottom', onUpdate: (s) => punti.forEach((l, i) => l.classList.toggle('si', s.progress > [0.12, 0.42, 0.72][i])) });
  new IntersectionObserver((e) => { if (e[0].isIntersecting) taglio.play().catch(() => {}); else taglio.pause(); }, { threshold: 0.2 }).observe(taglio);
  gsap.fromTo(taglio, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: taglio, start: 'top 95%', end: 'top 45%', scrub: true } });
  gsap.from('.fasi li', { backgroundSize: '0% 2px', stagger: 0.18, duration: 1.1, ease: 'power2.inOut', scrollTrigger: { trigger: '.fasi', start: 'top 82%' } });
  gsap.from('#scenaPolso > *', { scale: 1.5, transformOrigin: '30% 40%', ease: 'none', scrollTrigger: { trigger: '.inizi', start: 'top 90%', end: 'top 15%', scrub: true } });
  let gia = false; ScrollTrigger.create({ trigger: '.inizi', start: 'top 45%', onEnter: () => { if (!gia) { gia = true; ricama(); } } });
  ll.forEach((l, i) => gsap.fromTo(l, { '--v': 1 }, { '--v': 0, ease: 'none', scrollTrigger: { trigger: '.misure__fig', start: `top ${70 - i * 8}%`, end: `top ${46 - i * 8}%`, scrub: true } }));
  gsap.fromTo('.ordina__vista', { x: -innerWidth * 0.5, rotation: -30 }, { x: 0, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.ordina', start: 'top 95%', end: 'top 20%', scrub: true } });
  gsap.set('#ordVista', { rotation: -3 });
  addEventListener('scroll', () => document.documentElement.classList.toggle('is-sceso', scrollY > 120), { passive: true });
  if (scena) scena.pronte.then(() => palco(stPalco.progress));
} });
