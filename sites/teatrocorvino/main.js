// TEATRO CORVINO — regia. Lo scroll apre il sipario, cambia le scene a vista, porta in platea e alla fine richiude.
import { gsap, ScrollTrigger, smoothScroll, isMobile, finePointer, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { SPETTACOLI } from './dati.js';
import { FILE } from './posti.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement, params = new URLSearchParams(location.search);
const INSCENA = SPETTACOLI.slice(0, 4), TERRA = ['#ff9ac4', '#ff3f86', '#ffcf2e', '#12784c'], CORDA = ['#ff8a3c', '#17b3b0', '#ffcf2e', '#a78bff'];
let lenis = null, S = null, carnet = new Set(), postoTxt = '';
const vaiA = (y, d = 1.4) => { if (lenis) setTimeout(() => lenis.scrollTo(y, { duration: d, easing: (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2), force: true }), 50); else scrollTo(0, typeof y === 'number' ? y : y.getBoundingClientRect().top + scrollY); };

/* ---------- contenuti ---------- */
INSCENA.forEach((s, i) => {
  const d = document.createElement('article'); d.className = 'cartello' + (i === 3 ? ' chiaro' : ''); d.style.cssText = `--tc:${i === 3 ? '#fff' : '#1a0b2e'};--fc:${TERRA[i]};--foto:url(media/scena-${s.id}.webp)`;
  const p = s.titolo.split(' '), taglio = p.length > 3 ? Math.ceil(p.length / 2) : p.length - 1, righe = [p.slice(0, taglio).join(' '), p.slice(taglio).join(' ')];
  d.innerHTML = `<div><h2 aria-label="${s.titolo}">${righe.map((r) => `<span class="r" aria-hidden="true"><span>${r}</span></span>`).join('')}</h2></div><div class="txt"><p class="gen">${s.genere}, ${s.chi}</p><p>${s.testo}</p><p class="q">${s.quando[0].toUpperCase() + s.quando.slice(1)}</p></div><a class="ovale" href="#posto" data-show="${i}">Scegli il posto</a>`;
  $('#cartelli').append(d);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tiro'; b.style.setProperty('--c', CORDA[i]); b.setAttribute('aria-label', `Tira la corda: ${s.titolo}`); b.innerHTML = `<i></i><span>${s.titolo}</span>`; $('#tiri').append(b);
  const o = document.createElement('button'); o.type = 'button'; o.setAttribute('aria-label', s.titolo); o.setAttribute('aria-pressed', String(i === 2)); o.style.setProperty('--c', CORDA[i]); o.innerHTML = '<i></i>'; $('#inscena').append(o);
  const im = new Image(480, 270); im.alt = ''; im.loading = 'lazy'; im.dataset.id = s.id; im.src = `media/scena-${s.id}.webp`; $('#spia').append(im);
});
SPETTACOLI.forEach((s) => {
  const li = document.createElement('li'); li.className = 'riga'; li.dataset.g = s.genere; li.dataset.id = s.id; li.style.setProperty('--c', s.c);
  li.innerHTML = `<button type="button"><span class="d"><b>${s.g}${s.a ? `–${s.a}` : ''}</b> <small>${s.m}</small></span><span class="n">${s.titolo}</span><span class="g">${s.genere}</span><span class="x">${s.durata}</span><span class="v"><svg viewBox="0 0 26 20" aria-hidden="true"><path d="M2 10h21m-7-7 7 7-7 7"/></svg></span><span class="sr-only">Scegli il posto</span></button>`;
  $('#righe').append(li);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = s.titolo; b.dataset.id = s.id; b.style.setProperty('--c', s.c === '#ff5a2a' ? '#ffb08a' : s.c); b.setAttribute('aria-pressed', 'false'); $('#titoli').append(b);
});

/* ---------- stagione: filtri ---------- */
$$('#filtri button').forEach((b) => b.addEventListener('click', () => {
  $$('#filtri button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); const f = b.dataset.f, righe = $$('.riga');
  righe.forEach((r) => { const su = !f || r.dataset.g === f; if (reducedMotion) { r.hidden = !su; return; } gsap.killTweensOf(r); if (su) { r.hidden = false; gsap.to(r, { height: 'auto', opacity: 1, duration: 0.5, ease: 'power3.out' }); } else gsap.to(r, { height: 0, opacity: 0, duration: 0.45, ease: 'power3.inOut', onComplete: () => { r.hidden = true; } }); });
  setTimeout(() => ScrollTrigger.refresh(), 560);
}));
$$('.riga').forEach((r) => {
  const i = INSCENA.findIndex((s) => s.id === r.dataset.id); r.querySelector('button').addEventListener('click', () => { if (i >= 0) mettiInScena(i); vaiPosto(); });
  if (!finePointer || i < 0 || reducedMotion) return; const spia = $('#spia');
  r.addEventListener('pointerenter', () => { spia.classList.add('su'); [...spia.children].forEach((m) => m.classList.toggle('su', m.dataset.id === r.dataset.id)); }); r.addEventListener('pointerleave', () => spia.classList.remove('su'));
});

/* ---------- pianta ---------- */
const mappa = $('#mappa'), U = 24, VY = 0.66, giù = (z, gal) => (z - 3.6) * U * VY + 44 + (gal ? 46 : 0), SEL = { f: 5, p: 8 }; let mostra = 2, cerchi = [];
{ let h = `<svg viewBox="-246 0 492 354" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="palcoS" d="M-190 6H190V24Q0 44-190 24Z"/><text x="0" y="24">Palco</text>`;
  FILE.forEach((f, a) => { const m = f.posti[f.posti.length - 1]; h += `<text class="i" x="${m[0] * U + 20}" y="${giù(m[2], f.gal) + 5}">${f.lettera}</text>`; f.posti.forEach(([x, , z], b) => { h += `<circle data-a="${a}" data-b="${b}" cx="${(x * U).toFixed(1)}" cy="${giù(z, f.gal).toFixed(1)}" r="6"/>`; }); });
  mappa.innerHTML = `${h}<text class="i" x="0" y="266">Galleria</text></svg>`; cerchi = FILE.map((_, a) => [...mappa.querySelectorAll(`[data-a="${a}"]`)]); }
function scegli(f, p, subito) {
  f = clamp(f, 0, FILE.length - 1); p = clamp(p, 0, FILE[f].posti.length - 1); cerchi[SEL.f][SEL.p]?.classList.remove('scelto'); cerchi[SEL.f][SEL.p]?.setAttribute('r', 6); SEL.f = f; SEL.p = p; const c = cerchi[f][p]; c.classList.add('scelto'); c.setAttribute('r', 11);
  const F = FILE[f], [x, y, z] = F.posti[p], m = Math.round(Math.hypot(x, z - 2)), lato = Math.abs(x) < 2.6 ? 'vista centrale' : `vista da ${x < 0 ? 'sinistra' : 'destra'}`; postoTxt = `${F.gal ? 'Galleria' : 'Platea'}, fila ${F.lettera}, posto ${p + 1}`; $('#dove').textContent = `${postoTxt}. A circa ${m} metri dal palco, ${lato}.`;
  if (S) { S.st.meta = { x, y, z }; if (subito) S.st.posto = { x, y, z }; }
}
{ const punta = (e) => { const s = mappa.firstChild, m = s.getScreenCTM(); if (!m) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); let best = 1e9, bf = 0, bp = 0; FILE.forEach((f, a) => f.posti.forEach(([x, , z], b) => { const d = (x * U - q.x) ** 2 + (giù(z, f.gal) - q.y) ** 2; if (d < best) { best = d; bf = a; bp = b; } })); if (best < 1600 && (bf !== SEL.f || bp !== SEL.p)) scegli(bf, bp); };
  let premuto = false, bloccato = false; mappa.addEventListener('pointerdown', (e) => { premuto = true; bloccato = true; mappa.setPointerCapture(e.pointerId); punta(e); }); mappa.addEventListener('pointermove', (e) => { if (premuto || (e.pointerType === 'mouse' && !bloccato)) punta(e); }); for (const n of ['pointerup', 'pointercancel']) mappa.addEventListener(n, () => { premuto = false; }); mappa.addEventListener('pointerleave', () => { if (!premuto) bloccato = false; });
  mappa.addEventListener('keydown', (e) => { const k = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!k) return; e.preventDefault(); const f = clamp(SEL.f + k[0], 0, FILE.length - 1); scegli(f, k[0] ? Math.round((SEL.p / (FILE[SEL.f].posti.length - 1)) * (FILE[f].posti.length - 1)) : SEL.p + k[1]); }); }
function mettiInScena(i) { mostra = i; $$('#inscena button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); $('.posto__fissa').src = root.classList.contains('fermo') ? `media/scena-${INSCENA[i].id}.webp` : 'media/sala.webp'; }
$$('#inscena button').forEach((b, i) => b.addEventListener('click', () => mettiInScena(i)));
function vaiPosto() { const p = $('#posto'); vaiA(p.offsetTop + (root.classList.contains('fermo') ? 0 : innerHeight * 1.25), 2); }
document.addEventListener('click', (e) => { const a = e.target.closest('a[href="#posto"]'); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); if (a.dataset.show) mettiInScena(+a.dataset.show); chiudiMenu(); vaiPosto(); }, true);
scegli(5, 8);

/* ---------- abbonamento: i biglietti si aprono a ventaglio ---------- */
function ventaglio(nuovo) {
  const v = $('#ventaglio'), ids = SPETTACOLI.filter((s) => carnet.has(s.id)); [...v.children].forEach((b) => { if (!carnet.has(b.dataset.id) && !b.fuori) { b.fuori = true; if (reducedMotion) b.remove(); else gsap.to(b, { y: 500, rotation: '+=30', opacity: 0, duration: 0.6, ease: 'power2.in', onComplete: () => b.remove() }); } });
  ids.forEach((s, i) => { let b = [...v.children].find((x) => x.dataset.id === s.id && !x.fuori); const n = ids.length, passo = Math.min(22, 84 / Math.max(1, n - 1)), r = (i - (n - 1) / 2) * passo; if (!b) { b = document.createElement('div'); b.className = 'biglietto'; b.dataset.id = s.id; b.style.setProperty('--c', s.c); b.innerHTML = `<span>${s.titolo}</span><small>${s.g}${s.a ? `–${s.a}` : ''} ${s.m}</small>`; v.append(b); if (!reducedMotion) gsap.set(b, { y: -innerHeight * 0.7, rotation: r - 40 }); } b.style.zIndex = i + 1; if (reducedMotion) gsap.set(b, { rotation: r }); else gsap.to(b, { y: s.id === nuovo ? 0 : 0, rotation: r, opacity: 1, duration: 0.9, ease: 'back.out(1.3)', overwrite: true }); });
  const n = ids.length, sera = n === 1 ? 'uno spettacolo' : `${n} spettacoli`; $('#formula').textContent = !n ? 'Il carnet è vuoto: scegli il primo spettacolo.' : n < 3 ? `Hai scelto ${sera}. ${n === 2 ? 'Ne manca uno' : 'Ne mancano due'} per il carnet.` : n < SPETTACOLI.length ? `Carnet da ${n}: ${postoTxt[0].toLowerCase() + postoTxt.slice(1)}, per tutte le sere.` : `Tutta la stagione: ${postoTxt[0].toLowerCase() + postoTxt.slice(1)} è tuo fino a maggio.`;
}
$$('#titoli button').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.id, su = !carnet.has(id); su ? carnet.add(id) : carnet.delete(id); b.setAttribute('aria-pressed', String(su)); ventaglio(su ? id : null); }));
const dentroCarnet = (id) => { if (carnet.has(id)) return; carnet.add(id); $(`#titoli [data-id="${id}"]`).setAttribute('aria-pressed', 'true'); };
$('#tieni').addEventListener('click', () => { dentroCarnet(INSCENA[mostra].id); ventaglio(INSCENA[mostra].id); });

/* ---------- menu e modulo ---------- */
const bMenu = $('#apriMenu'); function chiudiMenu() { root.classList.remove('menu-aperto'); bMenu.setAttribute('aria-expanded', 'false'); bMenu.textContent = 'Menu'; }
bMenu.addEventListener('click', () => { const su = root.classList.toggle('menu-aperto'); bMenu.setAttribute('aria-expanded', String(su)); bMenu.textContent = su ? 'Chiudi' : 'Menu'; }); $$('#menu a').forEach((a) => a.addEventListener('click', chiudiMenu)); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiMenu(); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; let primo = null; [...f.elements].forEach((c) => { if (!c.name) return; const ok = c.checkValidity(); c.setAttribute('aria-invalid', String(!ok)); if (!ok && !primo) primo = c; }); $('#esito').textContent = primo ? 'Manca qualcosa: controlla i campi segnati in giallo.' : 'Fatto. È una prova: il messaggio non è stato spedito.'; primo?.focus(); });
addEventListener('pointermove', (e) => { const o = e.target.closest?.('.ovale'); if (o) { const r = o.getBoundingClientRect(); o.style.setProperty('--ox', `${((e.clientX - r.left) / r.width) * 100}%`); o.style.setProperty('--oy', `${((e.clientY - r.top) / r.height) * 100}%`); } }, { passive: true });

/* ---------- corde: fotogrammi della ripresa ---------- */
function corde() {
  const cv = $('#corde'), cx = cv.getContext('2d'), N = 56, dir = `media/corde/${isMobile ? 'p' : 'g'}/`, im = new Array(N); let att = -1, partita = false, W = 0, H = 0;
  const carica = () => { if (partita) return; partita = true; const ord = [0]; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < N; k += p) if (k) ord.push(k); let j = 0; const uno = () => { if (j >= ord.length) return; const k = ord[j++], m = new Image(); m.onload = () => { im[k] = m; att = -1; F.disegna(F.p); uno(); }; m.onerror = uno; m.src = `${dir}${String(k).padStart(3, '0')}.webp`; }; for (let i = 0; i < 5; i++) uno(); };
  const F = { p: 0, carica, misura() { W = cv.clientWidth; H = cv.clientHeight; const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * d; cv.height = H * d; att = -1; }, disegna(p) { F.p = p; const f = p * (N - 1); if (Math.abs(f - att) < 0.02) return; let a = Math.floor(f); const cerca = (k) => { for (let e = 0; e < N; e++) { if (im[k - e]) return im[k - e]; if (im[k + e]) return im[k + e]; } }; const A = cerca(a); if (!A) return; att = f; const s = Math.max(cv.width / A.width, cv.height / A.height), w = A.width * s, h = A.height * s, x = (cv.width - w) / 2, y = (cv.height - h) / 2; cx.globalAlpha = 1; cx.drawImage(A, x, y, w, h); const B = im[a + 1]; if (B && im[a]) { cx.globalAlpha = f - a; cx.drawImage(B, x, y, w, h); } } };
  F.misura(); return F;
}

/* ---------- avvio ---------- */
let fermo = reducedMotion || params.has('fermo');
if (!fermo) { try { const { creaScena } = await import('./scena.js'); await document.fonts.load('600 60px Funnel'); S = await creaScena($('#gl'), { mobile: isMobile, font: 'Funnel', foto: 'media/' }); } catch (err) { console.info('Palco in 3D non disponibile, uso le fotografie.', err?.message); fermo = true; } }
const C = corde();
if (fermo) { root.classList.add('fermo', 'is-ready'); root.classList.remove('is-boot'); mettiInScena(2); C.carica(); C.disegna(0.35); dentroCarnet('salotto'); dentroCarnet('giallo'); dentroCarnet('mare'); ventaglio(); $('#su').addEventListener('click', () => scrollTo(0, 0)); $('#testa').style.setProperty('--tono', '#fff'); addEventListener('resize', () => { C.misura(); C.disegna(0.35); }); } else regia();

function regia() {
  lenis = smoothScroll(); const st = S.st, palco = $('#palco'), scena = $('#scena'), telo = $('#telo'), posto = $('#posto'), quinte = $('#quinte'), fine = $('#fine'), testa = $('#testa');
  let W, H, dpr = Math.min(devicePixelRatio || 1, isMobile ? 1.6 : 1.75), P = {}; const vh = () => innerHeight;
  st.posto = null; scegli(SEL.f, SEL.p, true);
  function misura() { W = root.clientWidth; const r = $('#gl').getBoundingClientRect(); H = r.height; S.misura(W, H, dpr); C.misura(); const v = vh(); P = { v, palco: palco.offsetTop, stag: $('#stagione').offsetTop, stagH: $('#stagione').offsetHeight, posto: posto.offsetTop, postoH: posto.offsetHeight, quinte: quinte.offsetTop, quinteH: quinte.offsetHeight, abbo: $('#abbonamenti').offsetTop, bigl: $('#biglietteria').offsetTop, fine: fine.offsetTop, fineH: fine.offsetHeight }; st.spX = isMobile ? 0 : 0.2; st.spY = isMobile ? -0.27 : 0; }
  misura(); let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (isMobile && root.clientWidth === W) { const v = vh(); if (Math.abs(v - P.v) < 130) return; } misura(); ScrollTrigger.refresh(); }, 120); }); ScrollTrigger.addEventListener('refresh', misura);

  /* tratti del palco, in altezze di schermo */
  const K = isMobile ? [0.9, 0.42, 0.78, 0.62] : [1, 0.55, 0.9, 0.7]; // apertura, sosta, cambio, sosta
  const inizio = (i) => K[0] + (i ? K[1] + (i - 1) * (K[2] + K[3]) + K[2] : 0), yShow = (i) => P.palco + (inizio(i) + (i ? K[3] : K[1]) * 0.45) * P.v;
  const daScroll = (u) => { u -= K[0] + K[1]; if (u <= 0) return 0; for (let i = 0; i < 3; i++) { if (u <= K[2]) return i + u / K[2]; u -= K[2]; if (u <= K[3]) return i + 1; u -= K[3]; } return 3; };

  /* gesto 1: il sipario si prende e si tira */
  const man = { v: 0, su: false, id: null, x0: 0, base: 0, lato: 1 }, ptr = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, vivo: false };
  const apertoOra = () => st.apri;
  scena.addEventListener('pointerdown', (e) => { if (e.target.closest('a, button') || (e.pointerType === 'mouse' && e.button)) return; man.id = e.pointerId; man.x0 = e.clientX; man.y0 = e.clientY; man.base = apertoOra(); man.lato = e.clientX < W / 2 ? -1 : 1; man.su = true; man.preso = e.pointerType === 'mouse'; man.sipario = man.base < 0.6; });
  addEventListener('pointermove', (e) => { const nx = (e.clientX / W) * 2 - 1, ny = -((e.clientY / H) * 2 - 1); ptr.x = nx; ptr.y = ny; ptr.vivo = true;
    if (!man.su || e.pointerId !== man.id) return; const dx = e.clientX - man.x0; if (!man.preso) { if (Math.abs(dx) > 8) { man.preso = true; try { scena.setPointerCapture(e.pointerId); } catch { /* il puntatore è già andato */ } } else return; }
    if (Math.abs(dx) > 3) scena.classList.add('tira');
    if (man.sipario) { const k = S.sip.aperto * (W / st.Wv); man.v = clamp(man.base + (dx * man.lato) / k); const q = S.daSchermo(nx, ny); S.sip.presa = { lato: man.lato, x: q.x, y: q.y }; } else { st.tira = true; st.quinta = clamp((dx / W) * 7, -2.6, 2.6); } }, { passive: true });
  const lascia = () => { if (!man.su) return; man.su = false; S.sip.presa = null; st.tira = false; scena.classList.remove('tira'); if (!man.sipario) return; if (man.v > 0.3 && scrollY < yShow(0)) { vaiA(yShow(0), 1.5); gsap.to(man, { v: 1, duration: 0.9, ease: 'power2.out', overwrite: true, onComplete: () => { man.v = 0; } }); } else gsap.to(man, { v: 0, duration: 0.8, ease: 'power2.inOut', overwrite: true }); };
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, lascia);
  $('#alza').addEventListener('click', () => vaiA(yShow(0), 2.1)); $('#su').addEventListener('click', () => vaiA(0, 2.4));

  /* gesto 2: i tiri. Si tira la corda (o si preme) e la scena cambia a vista */
  const tiri = $$('.tiro').map((el, i) => ({ el, i, tira: 0, y: 0, on: false, y0: 0 }));
  const salta = (i) => { const ora = clamp(Math.round(st.scena), 0, 3), d = Math.abs(i - ora); st.strappo = 1; vaiA(yShow(i), 1.1 + d * 0.75); $('#stato').textContent = `In scena: ${INSCENA[i].titolo}`; };
  tiri.forEach((t) => { let mosso = false; t.el.addEventListener('pointerdown', (e) => { t.on = true; mosso = false; t.y0 = e.clientY; t.el.setPointerCapture(e.pointerId); e.stopPropagation(); }); t.el.addEventListener('pointermove', (e) => { if (!t.on) return; const d = e.clientY - t.y0; if (Math.abs(d) > 5) mosso = true; t.tira = d < 0 ? d * 0.2 : 170 * (1 - Math.exp(-d / 150)); }); const giu = () => { if (!t.on) return; t.on = false; if (mosso) { if (t.tira > 46) salta(t.i); t.salta = true; setTimeout(() => { t.salta = false; }, 60); } gsap.to(t, { tira: 0, duration: 0.9, ease: 'elastic.out(1, .45)', overwrite: true }); }; t.el.addEventListener('pointerup', giu); t.el.addEventListener('pointercancel', giu); t.el.addEventListener('click', () => { if (t.salta) return; gsap.timeline().to(t, { tira: 70, duration: 0.22, ease: 'power2.out' }).to(t, { tira: 0, duration: 0.9, ease: 'elastic.out(1, .45)' }); salta(t.i); }); });

  /* cartelli sul pavimento del palco */
  const cart = $$('.cartello').map((el) => ({ el, r: [...el.querySelectorAll('.r > span')], altri: [el.querySelector('.txt'), el.querySelector('.ovale')], v: -1 }));
  const metti = (c, k) => { if (Math.abs(c.v - k) < 0.002) return; c.v = k; const v = Math.abs(k) < 0.999; c.el.style.visibility = v ? 'visible' : 'hidden'; if (!v) return; const a = ease(clamp(Math.abs(k))); c.r.forEach((r, i) => { const q = ease(clamp(Math.abs(k) * 1.25 - i * 0.12)); r.style.transform = `translateY(${(k > 0 ? -112 : 112) * q}%)`; }); c.altri.forEach((e, i) => { e.style.opacity = 1 - clamp(a * 1.7); e.style.transform = `translateY(${-Math.sign(k) * a * 24 * (1 + i * 0.3)}px)`; }); };
  const apre = $('#apre'), prendi = $('#prendi'), tiriEl = $('#tiri'), spalle = $$('.spalle i'), pianta = $('#pianta'), piede = $('.piede'), corsaS = $('.salita'), salita = $('#salita'), tappe = $$('#tappe li'), giro = $('.giro'), menuA = $$('#menu a');
  const stile = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; k.startsWith('--') ? el.style.setProperty(k, v) : (el.style[k] = v); } };
  let carnetPronto = false, sp = { x: 0, y: 0, tx: 0, ty: 0 }; const spia = $('#spia'); if (finePointer) $('#righe').addEventListener('pointermove', (e) => { sp.tx = e.clientX; sp.ty = e.clientY; }, { passive: true });

  let t0 = performance.now(), lento = 0, veloce = 0, entrata = 0; const TEST = params.has('prova'); if (scrollY < 40) gsap.fromTo(man, { v: 0 }, { v: 0, duration: 0.1 }); st.corvo = 0; gsap.to(st, { corvoE: 1, duration: 1.5, delay: 0.25, ease: 'power3.out' }); st.corvoE = 0; void entrata;
  function giro3(dt, t) {
    const y = scrollY, v = P.v, u = (y - P.palco) / v, inPosto = (y - P.posto) / v, qF = (y - P.fine) / v, tF = P.fineH / v;
    const inPalco = y < P.stag + v * 0.02, daPosto = y > P.posto - v * 1.02 && y < P.abbo, daFine = y > P.fine - v * 1.05, visibile = inPalco || daPosto || daFine;
    ptr.sx += ((ptr.vivo ? ptr.x : 0) - ptr.sx) * Math.min(1, dt * 5); ptr.sy += ((ptr.vivo ? ptr.y : 0) - ptr.sy) * Math.min(1, dt * 5);

    /* testi e corde del palco */
    const apS = ease(span(u, 0.02, K[0])), ap = Math.max(apS, man.v); if (y < P.stag) {
      const via = Math.max(span(u, 0.02, 0.3), clamp(man.v * 2.2)); stile(apre, 'opacity', (1 - via).toFixed(3)); stile(apre, 'visibility', via > 0.99 ? 'hidden' : 'visible'); stile(prendi, 'opacity', (st.corvoE * (1 - clamp(via * 1.6)) * (0.8 + 0.2 * Math.sin(t * 2.4))).toFixed(2));
      const s = daScroll(u); cart.forEach((c, i) => { let k = i === 0 && s < 0.001 ? -(1 - span(ap, 0.62, 1)) : clamp((s - i) * 2.6, -1, 1); if (i && s < i) k = -clamp((i - s) * 2.6); metti(c, k); });
      const tv = span(ap, 0.7, 1); stile(tiriEl, 'visibility', tv > 0.02 ? 'visible' : 'hidden'); const chi = Math.round(s); tiri.forEach((q) => { const meta = (chi === q.i ? 74 : [16, 34, 6, 26][q.i]) * (isMobile ? 0.55 : 1) + q.tira - (1 - tv) * 260; q.y += (meta - q.y) * Math.min(1, dt * (q.on ? 30 : 9)); stile(q.el, '--y', `${q.y.toFixed(1)}px`); q.el.setAttribute('aria-current', String(chi === q.i)); if (q.on) st.strappo = Math.min(1, q.tira / 160) * 0.5; });
    }
    /* stagione: il fondale scende dall'alto */
    const pS = clamp((y - (P.stag - v)) / v); if (y > P.stag - v * 1.05 && y < P.stag + v * 0.2) { const giu = pS < 1; stile(telo, 'transform', giu ? `translate3d(0, ${(-2 * (1 - pS) * v).toFixed(1)}px, 0)` : 'none'); stile(telo, 'clipPath', giu ? `inset(0 0 calc(100% - ${v}px) 0)` : 'none'); stile(telo, '--asta', giu ? '1' : '0'); stile(telo, 'visibility', pS > 0.001 ? 'visible' : 'hidden'); } else if (y <= P.stag - v * 1.05) stile(telo, 'visibility', 'hidden'); else { stile(telo, 'transform', 'none'); stile(telo, 'clipPath', 'none'); stile(telo, '--asta', '0'); stile(telo, 'visibility', 'visible'); }
    sp.x += (sp.tx - sp.x) * Math.min(1, dt * 9); sp.y += (sp.ty - sp.y) * Math.min(1, dt * 9); if (spia.classList.contains('su')) spia.style.transform = `translate3d(${(sp.x + 26).toFixed(1)}px, ${(sp.y - 210).toFixed(1)}px, 0) rotate(${((sp.tx - sp.x) * 0.06).toFixed(2)}deg)`;

    /* posto: la pianta entra, poi le quinte si chiudono */
    if (daPosto) { const e = ease(span(inPosto, 0.35, 0.95)); stile(pianta, 'transform', isMobile ? `translate3d(0, ${((1 - e) * 104).toFixed(2)}%, 0)` : `translate3d(${(-(1 - e) * 104).toFixed(2)}%, 0, 0)`); const f = P.postoH / v - 2.05, q = ease(span(inPosto, f, f + 0.95)); stile(spalle[0], '--x', `${(-101 * (1 - q)).toFixed(2)}%`); stile(spalle[1], '--x', `${(101 * (1 - q)).toFixed(2)}%`); }
    if (!carnetPronto && y > P.abbo - v * 0.75) { carnetPronto = true; ['salotto', 'giallo'].forEach(dentroCarnet); dentroCarnet(INSCENA[mostra].id); ventaglio(); }

    /* corde */
    if (y > P.quinte - v * 2.5) C.carica(); const qp = clamp((y - P.quinte) / (P.quinteH - v)); if (y > P.quinte - v && y < P.quinte + P.quinteH) { const sc = clamp((y - P.quinte + v) / v); C.disegna(qp); const k = ease(span(sc, 0.15, 1)); stile(corsaS, 'opacity', k.toFixed(2)); stile(salita, 'transform', `translateY(${(-qp * (corsaS.clientHeight - 74)).toFixed(1)}px)`); const f = qp * 4; tappe.forEach((l, i) => { const d = f - i; let o = i === 3 ? span(d, 0, 0.18) : i === 0 ? 1 - span(d, 0.82, 1) : Math.min(span(d, 0, 0.18), 1 - span(d, 0.82, 1)); stile(l, 'opacity', o.toFixed(3)); stile(l, 'transform', `translateY(${((d < 0.5 ? (1 - o) * 46 : -(1 - o) * 46) * (i === 0 && d < 0.5 ? 0 : 1)).toFixed(1)}px)`); stile(l, 'visibility', o < 0.01 ? 'hidden' : 'visible'); }); void giro; }

    /* testata */
    testa.classList.toggle('inizio', y < v * 0.3 && man.v < 0.3); testa.classList.toggle('sulpalco', y > P.stag || ap > 0.1); const dove = y >= P.fine - v * 0.5 ? -1 : y >= P.bigl - v * 0.5 ? 4 : y >= P.quinte - v * 0.5 ? 3 : y >= P.abbo - v * 0.5 ? 2 : y >= P.posto - v * 0.3 ? 1 : y >= P.stag - v * 0.3 ? 0 : -1; if (st.dove !== dove) { st.dove = dove; menuA.forEach((a, i) => a.classList.toggle('qui', i === dove)); }

    if (!visibile) return false;
    /* palcoscenico */
    st.mira.x = ptr.sx; st.mira.y = ptr.sy; const autoX = Math.sin(t * 0.55) * (st.vert ? 1.6 : 3), autoY = 3.2 + Math.sin(t * 0.8) * 0.8;
    if (ptr.vivo && finePointer) { const q = S.daSchermo(ptr.x, ptr.y); st.faroX = q.x; st.faroY = q.y; const dx = ptr.x - ptr.px, dy = ptr.y - ptr.py, vel = Math.hypot(dx, dy) / Math.max(dt, 0.008); if (vel > 0.15 && st.apri < 0.98) S.sip.vento.push({ x: q.x, y: q.y, vx: clamp((dx / dt) * 1.6, -9, 9), f: Math.min(2.6, vel) }); ptr.px = ptr.x; ptr.py = ptr.y; } else { st.faroX = autoX + (man.su ? 0 : 0); st.faroY = autoY; if (Math.random() < dt * 0.5) S.sip.vento.push({ x: autoX, y: 2, vx: 3, f: 2.5 }); }
    if (daFine) { st.sala = 0; st.scena = 3; const c = ease(span(qF, 0.05, tF - 1.25)); st.apri = 1 - c; st.corvo = ease(span(c, 0.72, 1)); const o = span(c, 0.9, 1); stile(piede, 'opacity', o.toFixed(3)); }
    else if (daPosto) { st.apri = 1; st.corvo = 0; st.sala = span(inPosto, -0.85, 0.75); st.scena += (mostra - st.scena) * Math.min(1, dt * 1.9); if (Math.abs(mostra - st.scena) < 0.004) st.scena = mostra; for (const k of ['x', 'y', 'z']) st.posto[k] += (st.meta[k] - st.posto[k]) * Math.min(1, dt * 4.2); }
    else { st.sala = 0; st.apri = ap; st.scena = daScroll(u); st.corvo = st.corvoE * (1 - ease(span(ap, 0.08, 0.72))); }
    S.quadro(t, dt); return true;
  }
  let tempo = 0, ferma = false; const passo = () => { if (document.hidden || ferma) { t0 = performance.now(); return; } const n = performance.now(), vero = (n - t0) / 1000, dt = Math.min(0.05, Math.max(0.001, vero)); t0 = n; tempo += dt; const reso = giro3(dt, tempo);
    // qualità: se i fotogrammi arrivano tardi si abbassa la risoluzione, mai il movimento
    if (reso && tempo > 2 && !TEST) { if (vero > 0.026) { if (++lento > 40 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.82); S.R.setPixelRatio(dpr); S.R.setSize(W, H, false); giro3(0.001, tempo); lento = 0; } } else lento = Math.max(0, lento - 0.5); } void veloce; };
  giro3(0.016, 0); gsap.ticker.add(passo); requestAnimationFrame(() => { root.classList.remove('is-boot'); root.classList.add('is-ready'); });
  gsap.from('.apre__f, .apre__b', { y: 34, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.35 });
  gsap.utils.toArray('.abbo h2, .bigl h2, .giro h2').forEach((h) => gsap.from(h, { y: 60, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 92%' } }));
  window.__teatro = { S, P: () => P, yShow, passo: (dt) => giro3(dt, (tempo += dt)), ferma: (v) => { ferma = v; }, misura };
}
