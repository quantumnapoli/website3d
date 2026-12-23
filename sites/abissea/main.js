// Abissea: la pagina è la discesa. Lo scroll porta giù (video in piano sequenza, parete di gorgonie, abisso al buio),
// poi le sezioni pratiche risalgono verso la luce e il finale fa riemergere lo stesso video, all'indietro.
import { gsap, ScrollTrigger, smoothScroll, splitText, webglAvailable, noWebGLFallback, reducedMotion, isMobile } from './_shared/engine/core.js';
import { mondo } from './mondo.js';
import { ANIMALI, LUCI, RITMI } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const q = new URLSearchParams(location.search);
if (reducedMotion) document.documentElement.classList.add('fermo');
history.scrollRestoration = 'manual';
const lenis = smoothScroll();
const vh = () => innerHeight;

/* ------------------------------------------------------------------ caricamento: la vasca si riempie */
const carico = $('.carico'), livello = { v: 0 }, corpoA = $('.carico__corpo'), acquaA = $('.carico__acqua'), numA = $('.carico b');
const pesi = {}; let chiuso = false;
const segna = (k, v) => { pesi[k] = v; const n = Object.values(pesi), m = n.reduce((a, b) => a + b, 0) / n.length; gsap.to(livello, { v: m, duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: riempi }); };
function riempi() { if (chiuso) return; const y = -livello.v * innerHeight * 1.06; corpoA.style.transform = `translateY(${y}px)`; acquaA.style.transform = `translate(${-((performance.now() / 60) % 50)}%, ${y}px)`; numA.textContent = Math.round(livello.v * 100); carico.classList.toggle('pieno', livello.v > 0.56); }
['video', 'mondo', 'font'].forEach((k) => { pesi[k] = 0; });
document.fonts.ready.then(() => segna('font', 1));

/* ------------------------------------------------------------------ video: scaricato intero, poi solo salti di fotogramma */
const film = $('.film'), video = $('#film'), ritratto = matchMedia('(max-aspect-ratio: 4/5)').matches;
const base = ritratto ? 'media/hero-mobile' : 'media/hero';
film.style.backgroundImage = `url(${base}-poster.jpg)`;
async function scaricaVideo() {
  if (reducedMotion) return segna('video', 1);
  try {
    const r = await fetch(base + '.mp4'); if (!r.ok) throw new Error(r.status);
    const tot = +r.headers.get('content-length') || 5e6, pezzi = []; let n = 0; const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; pezzi.push(value); n += value.length; segna('video', Math.min(0.96, n / tot)); }
    video.src = URL.createObjectURL(new Blob(pezzi, { type: 'video/mp4' }));
  } catch { video.src = base + '.mp4'; }
  video.preload = 'auto'; video.load();
  await new Promise((f) => { if (video.readyState >= 2) f(); video.addEventListener('loadeddata', f, { once: true }); video.addEventListener('error', () => { video.remove(); f(); }, { once: true }); setTimeout(f, 6000); });
  // iOS disegna il primo fotogramma solo dopo un play: lo sblocca il primo tocco
  addEventListener('touchstart', () => { video.play().then(() => video.pause()).catch(() => {}); }, { once: true, passive: true });
  if (video.isConnected && video.readyState >= 2) film.classList.add('pieno');
  segna('video', 1);
}

/* ------------------------------------------------------------------ canvas */
let M = null;
async function avviaMondo() {
  if (q.has('nowebgl') || !webglAvailable()) { noWebGLFallback(); return segna('mondo', 1); }
  let k = 0;
  try { M = await mondo($('#gl'), () => segna('mondo', Math.min(1, ++k / 8))); if (q.has('prova')) window.__mondo = M; } catch (e) { console.warn('WebGL non disponibile', e); noWebGLFallback(); }
  segna('mondo', 1);
}
const pronto = Promise.race([Promise.all([scaricaVideo(), avviaMondo(), document.fonts.ready]), new Promise((r) => setTimeout(r, 14000))]);
pronto.then(() => gsap.to(livello, { v: 1, duration: 0.6, overwrite: true, onUpdate: riempi, onComplete: () => {
  chiuso = true; ScrollTrigger.refresh(); misura();
  // l'acqua sale oltre il bordo e la vasca è già davanti a te
  gsap.to(carico, { yPercent: -108, duration: reducedMotion ? 0 : 1.15, ease: 'power3.inOut', onComplete: () => carico.remove() });
  if (!reducedMotion) gsap.from('.hero__testo > *', { y: 46, opacity: 0, duration: 1.1, stagger: 0.09, delay: 0.45, ease: 'power3.out', clearProps: 'all' });
  document.documentElement.classList.add('is-ready');
} }));

/* ------------------------------------------------------------------ mappa della pagina: scroll -> tempo del video, profondità, colori */
const P = {}; const ids = ['riva', 'percorso', 'mare', 'barriera', 'animali', 'abisso', 'benessere', 'visita', 'scuole', 'esperienze', 'prenota', 'superficie'];
let kVideo = [], kProf = [], kSu = [], kGiu = [];
const lungo = (keys, x, f = (a, b, t) => lerp(a, b, t)) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x < keys[i][0]) return f(keys[i - 1][1], keys[i][1], (x - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
function misura() {
  const y0 = scrollY, h = vh(); ids.forEach((id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(); P[id] = { t: r.top + y0, h: r.height }; });
  const T = (id, f = 0) => P[id].t + f * h;
  kVideo = [[0, 0], [T('percorso', -0.35), ritratto ? 0.5 : 0.9], [T('percorso', 0.45), ritratto ? 1.15 : 2.1], [T('mare', -0.25), 4.0], [T('mare', 0.7), 6.1]];
  kProf = [[0, 0], [T('percorso'), 6], [T('percorso', 0.6), 10], [T('mare'), 18], [T('mare', 0.9), 40], [T('barriera'), 55], [T('barriera', 0.95), 90], [T('animali'), 180], [T('abisso', -0.4), 900], [T('abisso'), 1100], [T('benessere', -1), 2400], [T('visita', -0.4), 900], [T('scuole', -0.4), 300], [T('esperienze', -0.4), 90], [T('prenota', -0.3), 30], [T('superficie', -0.4), 14], [T('superficie') + P.superficie.h - h, 0]];
  const C = [['barriera', -0.6, '#041c50', '#000628'], ['barriera', 0.4, '#07306b', '#000a34'], ['animali', -0.5, '#052a60', '#00082c'], ['animali', 0.2, '#02123c', '#00061e'], ['abisso', -0.6, '#010a26', '#010412'], ['abisso', 0, '#010611', '#010207']];
  kSu = C.map(([id, f, a]) => [T(id, f), hex(a)]); kGiu = C.map(([id, f, , b]) => [T(id, f), hex(b)]);
}
const fermata = (id, s, h) => { const a = (s - P[id].t) / h, b = (s - (P[id].t + P[id].h - h)) / h; return a < 0 ? a : b > 0 ? b : 0; };
const kZona = [[0, 0], [Math.log(20), 1 / 3], [Math.log(75), 2 / 3], [Math.log(1200), 1]];

const luce = $('.film__luce'), velo = $('.film__velo');
const prof = $('.prof'), profNum = $('.prof__num'), profB = $('.prof__num b'), punta = $('.prof__asta i'), testata = $('.testata');
let tv = 0, ultimoS = 0, vista = null, sm = -1;
function giro(time) {
  if (!P.riva) return; const s = scrollY, h = vh();
  /* video */
  const inAlto = s < P.barriera.t, inFondo = s + h > P.superficie.t; const vis = inAlto || inFondo;
  if (vis) {
    // risalendo la camera va incontro alla superficie; sul telefono, in mare aperto, le meduse salgono sopra il testo
    const f = inFondo ? clamp((s + h - P.superficie.t) / P.superficie.h) : 0, su = inFondo ? f * f : 0, giu = !inFondo && ritratto ? clamp((s - P.mare.t + h * 0.4) / (h * 0.8)) : 0;
    video.style.transformOrigin = '40% 0%'; video.style.transform = su || giu ? `translate3d(0, ${(-giu * 30).toFixed(2)}%, 0) scale(${(1 + su * 0.42).toFixed(4)})` : ''; luce.style.opacity = (su * 0.62).toFixed(3); velo.style.opacity = '';
    if (reducedMotion) film.style.backgroundImage = `url(${!inFondo && s > P.mare.t - h * 0.5 ? 'media/hero-last.jpg' : base + '-poster.jpg'})`;
  }
  if (vis !== vista) { film.style.visibility = vis ? '' : 'hidden'; vista = vis; }
  if (vis && video.isConnected && !reducedMotion && document.documentElement.classList.contains('is-ready')) {
    let tt; if (inFondo) tt = lerp(2.2, 0, clamp((s + h - P.superficie.t) / (P.superficie.h * 0.85))); else tt = lungo(kVideo, s);
    // finché non si scorre il mare respira: avanti e indietro, piano
    const quiete = 1 - clamp(s / (h * 0.35)); if (quiete > 0) tt += (0.42 - 0.42 * Math.cos(time * 0.75)) * quiete;
    if (inFondo) tt += (0.2 - 0.2 * Math.cos(time * 0.75)) * clamp((s + h - P.superficie.t) / P.superficie.h);
    tv += (tt - tv) * 0.16; if (Math.abs(tt - tv) > 3) tv = tt;
    if (!video.seeking && video.readyState >= 2 && Math.abs(video.currentTime - tv) > 1 / 26) video.currentTime = Math.min(tv, video.duration - 0.05);
  }
  /* canvas */
  if (M) {
    const st = M.stato, coperto = s > P.benessere.t && !inFondo; M.attivo(!coperto);
    if (!coperto) {
      st.fronte = inFondo ? 0 : clamp((s + h - P.barriera.t) / h); st.bolleA = inFondo ? 1 : lerp(1, 0.45, clamp(st.fronte)) * (1 - clamp((s - P.animali.t + h * 0.6) / h)); st.scorri = s / h;
      st.bar = inFondo ? null : fermata('barriera', s, h); st.abi = inFondo ? null : fermata('abisso', s, h);
      const a = lungo(kSu, s, mix3), b = lungo(kGiu, s, mix3); st.su.r = a[0]; st.su.g = a[1]; st.su.b = a[2]; st.giu.r = b[0]; st.giu.g = b[1]; st.giu.b = b[2];
    }
  }
  /* profondimetro */
  const m = lungo(kProf, s); sm = sm < 0 ? m : sm + (m - sm) * 0.18; const passo = sm > 400 ? 10 : 1; const v = Math.round(sm / passo) * passo;
  if (profB.textContent !== String(v)) profB.textContent = v; const y = lungo(kZona, Math.log(Math.max(1, sm))) * (isMobile ? 20 : prof.clientHeight);
  punta.style.transform = profNum.style.transform = `translateY(${y.toFixed(1)}px)`;
  prof.style.visibility = s + h * 0.5 > P.superficie.t + P.superficie.h ? 'hidden' : '';
  document.documentElement.classList.toggle('giu', s > h * 0.4);
  /* testata: via quando si scende, torna quando si risale */
  if (Math.abs(s - ultimoS) > 6) { testata.classList.toggle('su', s > ultimoS && s > h * 0.5 && !testata.classList.contains('aperta')); ultimoS = s; }
}
misura(); gsap.ticker.add(giro); addEventListener('resize', () => { misura(); profilo(true); }); addEventListener('load', misura);
new ResizeObserver(() => misura()).observe(document.querySelector('main'));

/* ------------------------------------------------------------------ menu */
const apri = $('.apri'); const menu = (v) => { testata.classList.toggle('aperta', v); apri.setAttribute('aria-expanded', v); if (lenis) v ? lenis.stop() : lenis.start(); };
apri.addEventListener('click', () => menu(!testata.classList.contains('aperta')));
// in cattura: lo scroll fluido va riacceso prima che il motore gestisca l'ancora
testata.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); }, true);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && testata.classList.contains('aperta')) { menu(false); apri.focus(); } });
const vaiA = (sel) => { const e = $(sel); if (lenis) lenis.scrollTo(e); else e.scrollIntoView(); };

/* ------------------------------------------------------------------ titoli che emergono */
if (!reducedMotion) $$('.animali h2, .nota h2, .visita h2, .scuole h2, .esperienze h2, .prenota h2, .superficie h2').forEach((el) => {
  gsap.from(splitText(el, 'words'), { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.045, scrollTrigger: { trigger: el, start: 'top 88%' } });
});
if (!reducedMotion) $$('.vasca .vasca__testo').forEach((el) => {
  gsap.from([...el.children], { y: 70, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 45%', toggleActions: 'play none none reverse' } });
});
if (!reducedMotion) $$('.esp img').forEach((im) => gsap.fromTo(im, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: im.closest('li'), start: 'top bottom', end: 'bottom top', scrub: true } }));

/* ------------------------------------------------------------------ schede degli animali */
const elenco = $('.schede__elenco'), foto = $('.schede__foto'), dati = $('.schede__dati');
ANIMALI.forEach((a, i) => { const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.id = 't-' + a.id; b.setAttribute('aria-controls', 'scheda'); b.innerHTML = `<span>${a.nome}</span><i>${a.vasca}</i>`; b.addEventListener('click', () => scheda(i)); elenco.append(b); });
let attuale = -1;
function scheda(i, fuoco) {
  if (i === attuale) return; const primo = attuale < 0; attuale = i; const a = ANIMALI[i];
  [...elenco.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; if (k === i) { if (fuoco) b.focus(); if (isMobile && !primo) elenco.scrollTo({ left: b.offsetLeft - 24, behavior: 'smooth' }); } });
  foto.setAttribute('aria-labelledby', 't-' + a.id);
  const vecchia = $('img', foto), nuova = primo ? vecchia : vecchia.cloneNode(); nuova.src = `media/a-${a.id}.webp`; nuova.alt = a.alt;
  if (!primo) { vecchia.after(nuova); $$('img', foto).slice(0, -2).forEach((x) => x.remove());
    // la nuova immagine sale come una bolla che si apre
    gsap.fromTo(nuova, { clipPath: 'circle(0% at 50% 108%)' }, { clipPath: 'circle(150% at 50% 108%)', duration: reducedMotion ? 0 : 1, ease: 'power3.inOut', onComplete: () => { if (nuova.isConnected) $$('img', foto).filter((x) => x !== nuova && x.compareDocumentPosition(nuova) & 4).forEach((x) => x.remove()); } });
    if (!reducedMotion) gsap.from([...dati.children], { y: 22, opacity: 0, duration: 0.6, stagger: 0.05, delay: 0.15, ease: 'power3.out', overwrite: true, clearProps: 'all' }); }
  $('figcaption', foto).textContent = a.nota || '';
  $('h3', dati).textContent = a.nome; $('.schede__lat', dati).textContent = a.latino; $('.schede__txt', dati).textContent = a.testo;
  $('dl', dati).innerHTML = a.dati.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}
elenco.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); scheda((attuale + d + ANIMALI.length) % ANIMALI.length, true); } });
scheda(0);

/* ------------------------------------------------------------------ abisso: torcia e impulso */
const scena = $('.abisso__scena'), lista = $('.abisso__lista'), nome = $('.abisso__nome'), visti = new Set();
LUCI.forEach((l) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = l.id; b.textContent = l.breve; b.addEventListener('click', (e) => { e.stopPropagation(); if (M) { M.vai(l.id); M.impulsoDa = l.id; setTimeout(() => M.impulso(l.id), reducedMotion ? 0 : 900); } }); lista.append(b); });
const bolleSfx = new Audio('media/sfx-bolle.mp3'); bolleSfx.preload = 'none'; bolleSfx.volume = 0.32;
const suona = () => { if (!$('.w3d-snd.is-on')) return; bolleSfx.currentTime = 0; bolleSfx.play().catch(() => {}); };
const lampo = (k) => { if (!M) return; M.impulso(k); suona(); };
if (M || true) {
  let giu = null;
  scena.addEventListener('pointermove', (e) => { if (M && !e.target.closest('button')) M.punta(e.clientX, e.clientY); }, { passive: true });
  scena.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || !M) return; giu = [e.clientX, e.clientY, scrollY]; M.punta(e.clientX, e.clientY); if (e.pointerType === 'mouse') lampo(); });
  // col dito: tocco fermo = impulso; il trascinamento muove la torcia anche mentre la pagina scorre
  scena.addEventListener('pointerup', (e) => { if (giu && e.pointerType !== 'mouse' && Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) < 12) lampo(); giu = null; });
  scena.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (M && t) M.punta(t.clientX, t.clientY); }, { passive: true });
  scena.addEventListener('pointerleave', () => { if (M) M.lascia(); });
  $('#barriera').addEventListener('pointermove', (e) => { if (M) M.punta(e.clientX, e.clientY); }, { passive: true });
  $('#barriera').addEventListener('touchmove', (e) => { const t = e.touches[0]; if (M && t) M.punta(t.clientX, t.clientY); }, { passive: true });
}
$('#impulso').addEventListener('click', (e) => { e.stopPropagation(); lampo(); });
let mostrato = null;
pronto.then(() => { if (M) M.alVicino = (k) => {
  if (k === mostrato) return; mostrato = k; const l = LUCI.find((x) => x.id === k); visti.add(k);
  $$('button', lista).forEach((b) => { b.classList.toggle('ora', b.dataset.k === k); b.classList.toggle('visto', visti.has(b.dataset.k)); });
  nome.innerHTML = `<b>${l.nome}</b><span>${l.testo}</span>`; if (!reducedMotion) gsap.fromTo(nome.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.07, ease: 'power3.out' });
}; });

/* ------------------------------------------------------------------ profilo della visita */
const svg = $('.profilo svg'), tappe = $('.profilo__tappe'), NOMI = ['Riva', 'Mare aperto', 'Barriera', 'Abisso', 'Risalita'];
const prv = { v: [...RITMI.classica.min], w: RITMI.classica.w, p: 0 };
$('.profilo__righe').innerHTML = [60, 150, 245, 360].map((y) => `<line x1="0" x2="1200" y1="${y}" y2="${y}"/>`).join('');
$('.profilo__punti').innerHTML = '<circle class="profilo__sub" r="9"/>';
tappe.innerHTML = NOMI.map((n) => `<li>${n}<span></span></li>`).join('');
function profilo() {
  const Y = [60, 150, 245, 360], W = 1200 * prv.w, tot = prv.v.reduce((a, b) => a + b, 0), larg = svg.clientWidth || 1200, stretto = innerWidth <= 760; let x = 0, d = 'M0 14'; const cx = [];
  svg.setAttribute('preserveAspectRatio', stretto ? 'none' : 'xMidYMid meet');
  prv.v.forEach((m, i) => { const w = m / tot * W, y = Y[i], y0 = i ? Y[i - 1] : 14; if (i < 4) { const k = Math.min(w * 0.42, 70); d += ` C${x + k * 0.5} ${y0} ${x + k * 0.5} ${y} ${x + k} ${y} L${x + w} ${y}`; cx.push([x + k * 0.6 + (w - k * 0.6) / 2, y]); } else { d += ` C${x + w * 0.35} ${Y[3]} ${x + w * 0.45} 14 ${x + w} 14`; cx.push([Math.min(x + w * 0.6, 1140), -66]); } x += w; });
  $('.profilo__linea').setAttribute('d', d); $('.profilo__area').setAttribute('d', d + ` L0 14 Z`);
  const li = $('.profilo__linea'), pt = li.getPointAtLength(li.getTotalLength() * prv.p), sub = $('.profilo__sub'); sub.setAttribute('cx', pt.x); sub.setAttribute('cy', pt.y); if (stretto) sub.setAttribute('r', 0); else sub.setAttribute('r', 9);
  [...tappe.children].forEach((e, i) => { const k = larg / 1200; if (!stretto) { e.style.left = cx[i][0] * k + 'px'; e.style.top = cx[i][1] * k + 'px'; } $('span', e).textContent = Math.round(prv.v[i]) + ' min'; });
}
function ritmo(k) { const r = RITMI[k]; $('.profilo figcaption b').textContent = r.titolo + ' '; $('.profilo figcaption span').textContent = r.testo;
  gsap.to(prv, { w: r.w, duration: reducedMotion ? 0 : 0.9, ease: 'power3.inOut' }); gsap.to(prv.v, { ...Object.fromEntries(r.min.map((v, i) => [i, v])), duration: reducedMotion ? 0 : 0.9, ease: 'power3.inOut', onUpdate: profilo, onComplete: profilo }); }
$$('.ritmo input').forEach((i) => i.addEventListener('change', () => ritmo(i.value)));
profilo(); ritmo('classica');
ScrollTrigger.create({ trigger: '.profilo', start: 'top 78%', end: 'bottom 35%', scrub: 0.5, onUpdate: (s) => { prv.p = s.progress; profilo(); } });

/* ------------------------------------------------------------------ prenotazione dimostrativa */
const f = $('.modulo'), rie = $('.riepilogo'), giorno = f.elements.giorno; const oggi = new Date(); giorno.min = new Date(oggi - oggi.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
$$('[data-scegli]').forEach((b) => b.addEventListener('click', () => { modifica(false); f.elements.cosa.value = b.dataset.scegli; if (b.tagName === 'BUTTON') vaiA('#prenota'); }));
$$('.conta').forEach((c) => { const o = $('output', c); c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) o.value = clamp(+o.value + +b.dataset.d, o.name === 'adulti' ? 1 : 0, 30); }); });
function modifica(fuoco = true) { rie.hidden = true; f.hidden = false; if (fuoco) f.elements.cosa.focus(); }
f.addEventListener('submit', (e) => {
  e.preventDefault(); const err = $('.modulo__err'); const manca = !giorno.value || giorno.value < giorno.min;
  err.textContent = manca ? 'Scegli un giorno, da oggi in poi.' : ''; giorno.setAttribute('aria-invalid', manca); if (manca) return giorno.focus();
  const d = new Date(giorno.value + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), a = +f.elements.adulti.value, b = +f.elements.bambini.value;
  $('.riepilogo__a').textContent = f.elements.cosa.value + ', ' + d; $('.riepilogo__b').textContent = `${f.elements.ora.value}, ${a} ${a === 1 ? 'adulto' : 'adulti'}${b ? ` e ${b} ${b === 1 ? 'bambino o ragazzo' : 'bambini e ragazzi'}` : ''}`;
  f.hidden = true; rie.hidden = false; rie.focus(); if (!reducedMotion) gsap.from(rie, { y: 40, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'all' });
});
$('button', rie).addEventListener('click', () => modifica());
