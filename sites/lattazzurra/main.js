import { LATTE, RICETTE } from './dati.js';
import { Scena, clamp, tra } from './scena.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { gsap, ScrollTrigger, Lenis } = window; gsap.registerPlugin(ScrollTrigger);
const html = document.documentElement, calma = matchMedia('(prefers-reduced-motion: reduce)').matches, stretto = () => innerWidth <= 900;
const chiavi = Object.keys(LATTE), lerp = (a, b, t) => a + (b - a) * t;
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
let scena = null, lenis = null, scelta = 'alici', larg = innerWidth, alt = innerHeight;
const ap = { hero: 0, cons: 0 }, moto = { ox: 0, iri: 0, lampo: 0 }; let corsa = 0, inConserve = false, inApertura = true, invitato = false;

/* ---------- contenuti ---------- */
const latta = (k, extra = '') => `<img src="media/lid-${k}.webp" width="720" height="433" alt="" ${extra}>`;
$$('.pila li').forEach((l, i) => l.style.setProperty('--i', i));
$('.scegli').innerHTML = chiavi.map((k) => `<button type="button" data-k="${k}" aria-label="${LATTE[k].nome}" aria-pressed="${k === 'alici'}">${latta(k)}</button>`).join('');
$('.ricetta__sc').innerHTML = chiavi.map((k) => `<button type="button" data-k="${k}" aria-label="Ricetta con ${LATTE[k].nome.toLowerCase()}" aria-pressed="${k === 'alici'}">${latta(k, 'loading="lazy"')}</button>`).join('');
$('.banco').innerHTML = chiavi.map((k) => `<button type="button" data-k="${k}" aria-label="Metti in scatola: ${LATTE[k].nome}">${latta(k, 'loading="lazy"')}</button>`).join('');
$('.muro').innerHTML = [0, 2].map((o) => `<div>${Array.from({ length: 13 }, (_, i) => latta(chiavi[(i * 2 + o) % 5], 'loading="lazy"')).join('')}</div>`).join('');
$('.conserve__ferme').innerHTML = chiavi.map((k) => { const l = LATTE[k]; return `<article style="background:${l.fondo};color:${l.testo}"><div><h3>${l.nome}</h3><p><b>${l.sotto}</b></p><p>${l.dice}</p><p>${l.ing}</p></div><div class="latte">${latta(k)}<img loading="lazy" src="media/aperta-${k}.webp" width="900" height="541" alt="Latta aperta: ${l.nome.toLowerCase()} ${l.sotto}"></div></article>`; }).join('');

function scheda(k) {
  const l = LATTE[k]; $('.scheda__nome').textContent = l.nome; $('.scheda__sotto').textContent = l.sotto; $('.scheda__dice').textContent = l.dice; $('.scheda__ing').textContent = l.ing;
  const f = $('.conserve__fisso'); f.style.setProperty('--ct', l.testo); f.style.setProperty('--cf', l.testo === '#ffffff' ? '#0b1a4a' : '#ffffff');
}
scheda('alici');
function ricetta(k) { const r = RICETTE[k]; $('.ricetta h3').textContent = r[0]; $('.ricetta__t').textContent = `${LATTE[k].nome}, ${r[1]}`; $('.ricetta__p').textContent = r[2]; $('.ricetta__a').textContent = `Sta bene con: ${r[3].toLowerCase()}.`; $$('.ricetta__sc button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); }
ricetta('alici');
$('.ricetta__sc').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; ricetta(b.dataset.k); if (!calma) gsap.from('.ricetta__c>*', { y: 22, opacity: 0, stagger: .05, duration: .4, ease: 'power2.out', overwrite: true, clearProps: 'all' }); });

const VOCI = {
  nome: ['Che cosa c’è dentro', 'La denominazione dice quale pesce è e come è conservato. «In olio d’oliva» e «in olio di semi» sono due prodotti diversi.'],
  ing: ['Ingredienti', 'Sono in ordine di quantità, dal più presente al meno. Il pesce è un allergene, quindi va messo in evidenza.'],
  peso: ['Due pesi', 'Il netto comprende l’olio. Lo sgocciolato è il pesce che resta quando lo scoli: per confrontare i prezzi guarda questo.'],
  zona: ['Specie e mare', 'Quando sono indicati, il nome scientifico toglie ogni dubbio sulla specie e la zona FAO dice in quale mare è stata pescata.'],
  data: ['Il termine', '«Preferibilmente entro» riguarda la qualità. Una latta gonfia, bucata o arrugginita invece non si mangia, qualunque sia la data.'],
  lotto: ['Il lotto', 'È il codice che permette di risalire alla produzione. Se hai un dubbio su una latta, è la prima cosa da comunicarci.'],
};
const voce = (v) => { $('.spiega h3').textContent = VOCI[v][0]; $('.spiega p').textContent = VOCI[v][1]; $$('.retro button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); };
voce('peso'); $('.retro').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) voce(b.dataset.v); });

/* ---------- scatola regalo ---------- */
let formato = 6, dentro = ['sarde', 'tonno'];
function scatola() {
  $('.scatola__c').className = `scatola__c${formato === 3 ? ' tre' : ''}`;
  $('.scatola__c').innerHTML = Array.from({ length: formato }, (_, i) => dentro[i] ? `<button type="button" class="posto" data-i="${i}" aria-label="Togli ${LATTE[dentro[i]].nome}">${latta(dentro[i])}</button>` : '<div class="posto"></div>').join('');
  const m = formato - dentro.length; $('.regali__s').textContent = m ? `${dentro.length} su ${formato}. ${m === 1 ? 'Ne manca una' : `Ne mancano ${m}`}.` : 'Scatola completa. Tocca una latta per toglierla.';
}
scatola();
$('.formati').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; formato = +b.dataset.n; dentro = dentro.slice(0, formato); $$('.formati button').forEach((x) => x.setAttribute('aria-pressed', x === b)); scatola(); });
$('.banco').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; if (dentro.length >= formato) { $('.regali__s').textContent = 'La scatola è piena: tocca una latta per toglierla.'; if (!calma) gsap.fromTo('.scatola', { x: -9 }, { x: 0, duration: .5, ease: 'elastic.out(1.4,.25)' }); return; }
  const k = b.dataset.k, da = b.getBoundingClientRect(); dentro.push(k); scatola(); if (calma) return; const im = $(`.posto[data-i="${dentro.length - 1}"] img`), a = im.getBoundingClientRect(), v = im.cloneNode(); v.className = 'vola'; document.body.append(v); im.style.opacity = 0;
  gsap.fromTo(v, { x: da.left, y: da.top, width: da.width, height: da.height, rotation: 0 }, { x: a.left, y: a.top, width: a.width, height: a.width * 924 / 1536, rotation: 2.5, duration: .62, ease: 'power3.inOut', onComplete() { v.remove(); im.style.opacity = ''; } }); gsap.to(v, { scale: 1.18, duration: .3, yoyo: true, repeat: 1, ease: 'power1.inOut' });
});
$('.scatola').addEventListener('click', (e) => { const b = e.target.closest('button.posto'); if (!b) return; dentro.splice(+b.dataset.i, 1); scatola(); ($('.scatola button.posto') || $('.banco button')).focus({ preventScroll: true }); });

/* ---------- contatti ---------- */
const nota = (t, tipo) => { const p = $('.modulo__s'); p.hidden = false; p.textContent = t; if (tipo) $('.modulo select').value = tipo; };
$('.scheda .tira').addEventListener('click', () => nota(`Richiesta: ${LATTE[scelta].nome}, ${LATTE[scelta].sotto}.`, 'Compro per casa'));
$('#chiediscatola').addEventListener('click', () => { const c = {}; dentro.forEach((k) => c[k] = (c[k] || 0) + 1); nota(`Scatola da ${formato}: ${Object.entries(c).map(([k, n]) => `${n} ${LATTE[k].nome.toLowerCase()}`).join(', ') || 'da riempire insieme'}.`, 'Compro per casa'); });
$('.negozi .tira').addEventListener('click', () => nota('Richiesta: listino per negozi e ristoranti.', 'Negozio o ristorante'));
$('.modulo').addEventListener('submit', (e) => { e.preventDefault(); let no = null; for (const c of e.target.elements) { if (!c.name) continue; const ok = c.checkValidity(); c.setAttribute('aria-invalid', !ok); if (!ok) no ||= c; } if (no) { $('.modulo__e').textContent = no.type === 'email' && no.value ? 'Controlla l’indirizzo email.' : 'Compila il campo evidenziato.'; no.focus(); return; } $('.modulo__e').textContent = 'Fatto. È un sito dimostrativo: il messaggio non è stato spedito.'; });

/* ---------- menu ---------- */
const pila = $('.pila'), apriMenu = $('.pila__apri'); const menu = (v) => { pila.classList.toggle('aperta', v); apriMenu.setAttribute('aria-expanded', v); };
apriMenu.addEventListener('click', () => menu(!pila.classList.contains('aperta'))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && pila.classList.contains('aperta')) { menu(false); apriMenu.focus(); } }); document.addEventListener('pointerdown', (e) => { if (!pila.contains(e.target)) menu(false); });
const metaY = (id) => { const el = $(id); let y = el.getBoundingClientRect().top + scrollY; if (id === '#lavoro' && scena) y += alt * .15; if (id === '#conserve' && scena) y += alt * .12; if (id === '#tavola' && scena) y += alt * .3; if (id === '#contatti') y += Math.min(alt * .14, 120); return y; };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href') === '#') return; const id = a.getAttribute('href'); if (!$(id)) return; e.preventDefault(); menu(false); const y = id === '#inizio' ? 0 : metaY(id); lenis ? lenis.scrollTo(y, { duration: 1.5 }) : scrollTo({ top: y, behavior: 'auto' }); const t = $(`${id} h2`) || $(id); t.tabIndex = -1; t.focus({ preventScroll: true }); t.style.outline = 'none'; });

/* ---------- coperchio: mouse, dito, tastiera ---------- */
const man = $('#maniglia'), tasto = $('.apri'); let tiene = null;
const quale = () => inConserve ? 'cons' : 'hero';
const dillo = () => { const v = Math.round(ap[quale()] * 100); man.setAttribute('aria-valuenow', v); man.setAttribute('aria-valuetext', v < 4 ? 'chiusa' : v > 96 ? 'aperta' : `aperta al ${v} per cento`); tasto.textContent = ap.cons > .5 ? 'Chiudi il coperchio' : 'Arrotola il coperchio'; };
const muovi = (v, d = .9) => { gsap.killTweensOf(ap); gsap.to(ap, { [quale()]: clamp(v), duration: d, ease: 'power2.inOut', onUpdate: dillo }); };
man.addEventListener('pointerdown', (e) => { if (e.button) return; gsap.killTweensOf(ap); const q = scena.maniglia(); tiene = { x: e.clientX, y: e.clientY, v: ap[quale()], q, mosso: 0, id: e.pointerId }; man.setPointerCapture(e.pointerId); man.classList.add('tiene'); man.classList.remove('richiama'); });
man.addEventListener('pointermove', (e) => { if (!tiene) return; const dx = e.clientX - tiene.x, dy = e.clientY - tiene.y, r = tiene.q.r, d = dx * Math.cos(r) - dy * Math.sin(r); tiene.mosso = Math.max(tiene.mosso, Math.abs(d)); ap[quale()] = clamp(tiene.v + d / tiene.q.l); dillo(); });
const lascia = (e) => { if (!tiene) return; const t = tiene; tiene = null; man.classList.remove('tiene'); if (e.type === 'pointerup' && t.mosso < 6) muovi(ap[quale()] > .5 ? 0 : 1, 1.1); };
man.addEventListener('pointerup', lascia); man.addEventListener('pointercancel', lascia);
man.addEventListener('keydown', (e) => { const v = ap[quale()], m = { ArrowRight: v + .1, ArrowUp: v + .1, ArrowLeft: v - .1, ArrowDown: v - .1, Home: 0, End: 1, Enter: v > .5 ? 0 : 1, ' ': v > .5 ? 0 : 1 }; if (e.key in m) { e.preventDefault(); muovi(m[e.key], e.key.startsWith('A') ? .3 : 1); } });
tasto.addEventListener('click', () => muovi(ap.cons > .5 ? 0 : 1, 1.2));

async function cambia(k) {
  if (k === scelta || cambia.via) return; cambia.via = cambia.usato = true; const prima = LATTE[scelta].fondo, dopo = LATTE[k].fondo; scelta = k; $$('.scegli button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); gsap.killTweensOf(ap);
  const pronta = scena.prodotto.bind(scena, k); if (k !== 'alici') await Promise.all([scena.immagine(`stampa-${k}`), scena.immagine(`dentro-${k}`)]);
  gsap.to('.scheda__v>*', { x: -40, opacity: 0, duration: .3, stagger: .025, ease: 'power2.in' }); await gsap.to(moto, { ox: -1.3, duration: .5, ease: 'power2.in' });
  await pronta(); scena.dentro = k; ap.cons = 0; scena.colori(prima, dopo); moto.ox = 1.3; moto.iri = 0; scheda(k); gsap.fromTo('.scheda__v>*', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: .5, stagger: .05, delay: .15, ease: 'power3.out', clearProps: 'all' });
  gsap.to(moto, { iri: 1.9, duration: .75, ease: 'power2.inOut' }); await gsap.to(moto, { ox: 0, duration: .75, ease: 'back.out(1.1)' }); cambia.via = false; dillo(); muovi(.42, 1.1);
}
$('.scegli').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && scena) cambia(b.dataset.k); });

/* ---------- regia ---------- */
const passi = $$('.passo').map((e) => ({ e, da: +e.dataset.da, a: +e.dataset.a })); let pos = {}, puliti = false;
const misura = () => { larg = innerWidth; alt = innerHeight; const y = (s) => $(s).getBoundingClientRect().top + scrollY; pos = { lav: y('#lavoro'), con: y('#conserve'), eti: y('#etichetta'), tav: y('#tavola'), neg: y('#negozi'), cont: y('#contatti') }; pos.fineLav = pos.con - alt; scena?.misura(larg, alt); };
const POSA = () => { const s = stretto(), t = larg <= 900 && larg > 620; return s ? { hero: { x: 0, y: alt * (t ? .07 : .10), l: Math.min(larg * (t ? 1.0 : 1.14), alt * .84), r: t ? .12 : .20 }, lav: { x: 0, y: alt * (t ? .12 : .15), l: Math.min(larg * .96, alt * .84), r: -.04 }, cons: { x: 0, y: alt * .2, l: Math.min(larg * .92, alt * .62), r: -.05 } } : { hero: { x: -larg * .012, y: alt * .055, l: Math.min(larg * .655, alt * 1.2), r: .10 }, lav: { x: larg * .155, y: 0, l: Math.min(larg * .585, alt * 1.12), r: -.055 }, cons: { x: larg * .165, y: alt * .055, l: Math.min(larg * .575, alt * 1.06), r: -.055 } }; };
function stato() {
  const y = scrollY, h = clamp(y / alt), m = clamp((y - pos.lav) / (pos.fineLav - pos.lav)), c = clamp((y - pos.fineLav) / alt), fin = y + alt > pos.cont - 40 && y > pos.neg - alt, P = POSA(); inConserve = c > .55; inApertura = h < .6;
  const S = { m, mare: 0, stringe: 0, attivi: stretto() ? 16 : 32, sy: 0, testo: 0, libero: 1, acqua: 0, ombra: 1, alto: -.25, basso: -.25, iride: 0, lampo: moto.lampo, video: scena.vok ? .9 : 0, latta: true, coperchio: true, cala: 0, apre: 0, olio: 1, sale: 0, dentro: 'alici', corsa: Math.min(4, Math.abs(corsa) * .05), x: 0, y: 0, rot: 0, largo: 1 };
  if (fin) { Object.assign(S, { m: 0, mare: 1, acqua: 1, ombra: 0, alto: 1.3, latta: false }); return S; }
  S.mare = tra(h, .12, .95); S.libero = 1 - tra(h, .2, .6); S.testo = tra(h, .6, 1) * (1 - tra(m, .52, .58)); S.alto = lerp(-.12, 1.2, clamp((h - .02) / .93)); if (h < .02) S.alto = -.25; S.stringe = tra(m, .10, .30); S.basso = m > .27 ? lerp(-.1, 1.2, tra(m, .27, .42)) : -.25; const via = tra(m, .29, .41); S.acqua = S.mare * (1 - via); S.ombra = clamp(1 - S.mare * 1.4 + via);
  if (m < .3) { const q = P.hero; S.x = q.x; S.y = q.y + h * alt * 1.2; S.rot = q.r + h * .25; S.largo = q.l; S.apre = ap.hero; S.latta = h < .99; S.sy = h * alt * .12; } else {
    const e = tra(m, .30, .45), k = tra(c, .0, 1), a = P.lav, b = P.cons; S.x = lerp(a.x, b.x, k) + moto.ox * larg; S.y = lerp(lerp(-alt * 1.05, a.y, 1 - (1 - e) ** 1.6), b.y, k); S.rot = lerp(lerp(.35, a.r, e), b.r, k) + moto.ox * -.18; S.largo = lerp(a.l, b.l, k); S.olio = clamp((m - .725) / .10); S.sale = clamp((m - .60) / .105); S.coperchio = m > .845; S.cala = 1 - tra(m, .845, .915); S.apre = ap.cons * tra(c, .02, .55); if (c > 0) S.dentro = scena.dentro || 'alici';
    if (m < .995 && scelta !== 'alici' && !cambia.via) { invitato = false; scelta = 'alici'; cambia.usato = false; scena.dentro = 'alici'; scena.prodotto('alici'); scheda('alici'); ap.cons = 0; $$('.scegli button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === 'alici')); } S.iride = moto.iri;
    if (m < .42) scena.colori('#ff5b3a', '#ff5b3a'); else if (c < .02 && scelta === 'alici' && !cambia.via) { scena.colori('#ffd02e', LATTE.alici.fondo); moto.iri = tra(m, .90, .995) * 1.9; S.basso = -.25; S.alto = -.25; } else { S.alto = S.basso = -.25; if (scelta === 'alici' && !cambia.via && !cambia.usato) { scena.colori('#ffd02e', LATTE.alici.fondo); moto.iri = 1.9; } }
  }
  return S;
}
let ult = 0, yPrima = 0, sospesa = false;
function gira(ms) {
  requestAnimationFrame(gira); const dt = Math.min(.05, (ms - ult) / 1000 || .016); ult = ms; if (document.hidden) return; const y = scrollY; corsa = lerp(corsa, (y - yPrima) / Math.max(dt, .008) / 60, .15); yPrima = y;
  const coperto = y > pos.eti + 2 && y + alt < pos.cont - 60; pila.classList.toggle('chiusa', y > alt * .3 || larg < 1000 || alt < 560);
  const chi = $('.marchio'), targa = y > pos.eti - 60 && y < pos.cont - 60, sopra = y + 44; let col = '#0b1a4a'; if (y > alt * .55 && y < pos.lav + (pos.fineLav - pos.lav) * .40) col = '#fff'; else if (sopra > pos.con - alt * .2 && sopra < pos.eti) col = LATTE[scelta].testo; else if (sopra > pos.cont + alt * .1) col = '#fff'; chi.classList.toggle('targa', targa); if (targa) col = '#0b1a4a'; if (chi.dataset.c !== col) { chi.dataset.c = col; chi.style.setProperty('--sc', col); }
  const v = scena.vel; if (coperto) { if (!sospesa) { sospesa = true; man.classList.remove('si'); v?.pause(); } return; } sospesa = false;
  const S = stato(); scena.pt.x = lerp(scena.pt.x, mouse.x, .06); scena.pt.y = lerp(scena.pt.y, mouse.y, .06); scena.pt.px = mouse.px; scena.pt.py = mouse.py; scena.disegna(S, dt);
  const mare = S.alto > -.1 && S.basso < 1.1; if (v) { if (mare && v.paused) v.play().catch(() => {}); if (!mare && !v.paused) v.pause(); if (mare && v.duration) { const r = v.duration - v.currentTime; moto.lampo = r < .22 ? 1 - r / .22 : Math.max(0, moto.lampo - dt * 2.4); } }
  const ht = $('.hero__testo'), oh = 1 - tra(y / alt, .12, .42); if (ht.dataset.o !== `${oh}` && html.classList.contains('viva') && (oh < 1 || ht.dataset.o)) { ht.dataset.o = oh; ht.style.opacity = oh; }
  for (const p of passi) { const o = Math.min(tra(S.m, p.da, p.da + .02), 1 - tra(S.m, p.a - .02, p.a + .015), p.a > 1 ? 1 - tra((y - pos.fineLav) / alt, .02, .16) : 1), q = p.da === 0 ? Math.min(tra(y / alt, .72, 1), 1 - tra(S.m, p.a - .02, p.a + .015)) : o; p.e.style.opacity = q; p.e.style.visibility = q > .01 ? 'visible' : 'hidden'; p.e.style.transform = stretto() ? `translateY(${(1 - q) * (S.m > (p.da + p.a) / 2 ? -34 : 34)}px)` : `translateY(calc(-50% + ${(1 - q) * (S.m > (p.da + p.a) / 2 ? -70 : 70)}px))`; }
  // comando del coperchio
  const c = clamp((y - pos.fineLav) / alt), si = (y < alt * .45 || (c > .8 && y < pos.eti - alt * .55)) && !cambia.via && html.classList.contains('viva'); man.classList.toggle('si', si);
  if (si) { const q = scena.maniglia(), chiuso = scena.apre < .06, w = Math.max(76, q.s * (chiuso ? .3 : .17)), hh = q.s * (chiuso ? .32 : .5); man.style.setProperty('--mw', `${w}px`); man.style.setProperty('--mh', `${hh}px`); man.style.transform = `translate(${q.x}px,${q.y}px) rotate(${-q.r}rad)`; const i = man.firstElementChild, k = clamp(q.s / 760, .6, 1); i.style.zoom = k; }
  if (inConserve && !invitato && c > .97 && scelta === 'alici') { invitato = true; muovi(.42, 1.3); man.classList.add('richiama'); }
}
const mouse = { x: 0, y: 0, px: -9e3, py: -9e3 };

async function avvia() {
  const ferma = () => { html.classList.add('ferma'); $('.hero source').remove(); pila.classList.add('chiusa'); $('.marchio').classList.add('targa'); html.classList.remove('attesa'); $('#olio').preload = 'none'; };
  if (calma || !webgl()) return ferma();
  scena = new Scena($('#gl'), { stretto: larg <= 900, calma });
  try { await scena.prepara((p) => $('.carica').style.setProperty('--p', p)); } catch (e) { scena = null; return ferma(); }
  const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: `media/${larg <= 900 ? 'banco-p' : 'banco'}.mp4` }); v.playbackRate = .75; scena.video(v);
  lenis = new Lenis({ lerp: .11 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  misura(); addEventListener('resize', () => { const w0 = larg; if (matchMedia('(pointer:coarse)').matches && innerWidth === w0 && Math.abs(innerHeight - alt) < 140) return; misura(); }); document.fonts.ready.then(misura); new ResizeObserver(() => { const a = innerHeight; if (Math.abs(a - alt) < 2) misura(); }).observe($('#inizio'));
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / larg * 2 - 1; mouse.y = 1 - e.clientY / alt * 2; mouse.px = e.clientX - larg / 2; mouse.py = alt / 2 - e.clientY; }, { passive: true }); addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') mouse.px = mouse.py = -9e3; }); document.addEventListener('pointerleave', () => { mouse.px = mouse.py = -9e3; });
  requestAnimationFrame(gira); requestAnimationFrame(() => { html.classList.remove('attesa'); setTimeout(() => html.classList.add('viva'), 60); });
  gsap.fromTo(ap, { hero: 0 }, { hero: .43, duration: 2, delay: .5, ease: 'power2.inOut', onUpdate: dillo, onComplete: () => man.classList.add('richiama') }); gsap.from('.hero__testo>*', { y: 50, opacity: 0, duration: .9, delay: .35, stagger: .12, ease: 'power3.out', clearProps: 'all' });
  // passaggi fra le sezioni
  const st = (t, vars) => ({ trigger: t, scrub: true, ...vars });
  gsap.fromTo('.rullo', { '--ru': `${Math.min(150, alt * .19)}px` }, { '--ru': '34px', ease: 'none', scrollTrigger: st('#etichetta', { start: 'top bottom', end: 'top top' }) });
  gsap.fromTo('.retro', { rotation: 9, y: 120 }, { rotation: -3, y: 0, ease: 'none', scrollTrigger: st('#etichetta', { start: 'top 70%', end: 'top top' }) });
  gsap.fromTo('.oliosu path', { attr: { d: 'M0 120V20C140 60 260 90 400 70S700 10 860 40 1180 110 1440 60V120Z' } }, { attr: { d: 'M0 120V90C140 30 260 10 400 40S700 118 860 100 1180 20 1440 84V120Z' }, ease: 'none', scrollTrigger: st('#tavola', { start: 'top bottom', end: 'top top' }) });
  gsap.fromTo('.oliogiu', { scaleY: 1.7 }, { scaleY: 0, ease: 'power1.in', scrollTrigger: st('#tavola', { start: 'top 80%', end: '+=130%' }) });
  gsap.fromTo('.fila__i', { x: 0 }, { x: () => -Math.min(larg * 1.5, 1800), ease: 'none', scrollTrigger: st('.fila', { start: 'top bottom', end: 'bottom top', invalidateOnRefresh: true }) });
  gsap.fromTo('.scatola', { rotation: 9, y: 90 }, { rotation: 2.5, y: 0, ease: 'none', scrollTrigger: st('#regali', { start: 'top 80%', end: 'top 5%' }) });
  $$('.muro div').forEach((d, i) => gsap.fromTo(d, { x: i ? '-42%' : '-4%' }, { x: i ? '-8%' : '-38%', ease: 'none', scrollTrigger: st('#negozi', { start: 'top bottom', end: 'bottom top' }) }));
  const olio = $('#olio'); let meta = 0, ora = 0; olio.load(); ScrollTrigger.create({ trigger: '#tavola', start: 'top 60%', end: 'bottom bottom', onUpdate: (s) => { meta = s.progress; } }); gsap.ticker.add(() => { if (!olio.duration || olio.readyState < 2 || olio.seeking) return; ora = lerp(ora, meta * (olio.duration - .06), .22); if (Math.abs(olio.currentTime - ora) > .02) olio.currentTime = ora; });
  window.__latta = { scena, ap, cambia, stato, pos: () => pos };
}
avvia();
