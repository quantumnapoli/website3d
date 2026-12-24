import { COLTELLI, ACCIAI } from './dati.js';
import { creaTagliere } from './tagliere.js';
import { creaFucina } from './fucina.js';
const { gsap, ScrollTrigger, Lenis } = window, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const rad = document.documentElement, q = new URLSearchParams(location.search);
const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('fermo');
rad.classList.toggle('fermo', fermo); gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
const carica = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = s; });
let lenis = null; if (!fermo) { lenis = new Lenis({ lerp: .12 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }

/* ---------- menu ---------- */
const apri = $('.apri'), menu = $('#menu'); const chiudi = () => { menu.classList.remove('aperto'); apri.setAttribute('aria-expanded', 'false'); apri.textContent = 'Menu'; lenis?.start(); };
apri.onclick = () => { const a = menu.classList.toggle('aperto'); apri.setAttribute('aria-expanded', a); apri.textContent = a ? 'Chiudi' : 'Menu'; a ? lenis?.stop() : lenis?.start(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('aperto')) { chiudi(); apri.focus(); } });
const mete = {}; // gli atti bloccati si raggiungono a sipario già aperto
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id = a.getAttribute('href').slice(1), el = document.getElementById(id); if (!el) return; e.preventDefault(); chiudi(); const y = mete[id] ? mete[id]() : id === 'cima' ? 0 : el.getBoundingClientRect().top + scrollY + (id === 'affilatura' ? 46 : 0); lenis ? lenis.scrollTo(y, { duration: 1.3 }) : scrollTo(0, y); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }));

/* ---------- primo atto ---------- */
const ap = $('.apertura'); const angolo = () => { const st = getComputedStyle(ap), a = parseFloat(st.getPropertyValue('--t1')), b = parseFloat(st.getPropertyValue('--t2')); ap.style.setProperty('--ang', -Math.atan((a - b) / 100 * ap.clientHeight / ap.clientWidth) * 180 / Math.PI + 'deg'); }; angolo(); addEventListener('resize', angolo);
const conto = $('#conto'), tg = creaTagliere($('#tagliere'), { fermo, conta: (n, v) => { conto.textContent = n === 1 ? 'Un taglio' : `${n} tagli`; } });
tg.metti('cetriolo', true);
$$('.verdure button').forEach(b => b.onclick = () => { $$('.verdure button').forEach(x => x.setAttribute('aria-pressed', x === b)); tg.metti(b.dataset.verdura); });
$('#fetta').onclick = () => tg.fettina();
window.__filo = tg;
if (fermo) { tg.attivo = true; gsap.set('.meta.sopra', { y: -9, x: -8 }); gsap.set('.meta.sotto', { y: 9, x: 10 }); }
else {
  const po = innerWidth < 900 ? .4 : 1, col = $('.coltello-eroe'), vh = () => innerHeight, vw = () => innerWidth;
  // apertura: il coltello attraversa lo schermo lungo la linea, poi torna dall'alto e resta sospeso
  const linea = () => { const r = col.offsetTop + col.offsetHeight * .5, st = getComputedStyle(ap); return (parseFloat(st.getPropertyValue('--t1')) + parseFloat(st.getPropertyValue('--t2'))) / 200 * vh() - r - col.offsetHeight * .42; };
  const osc = gsap.to('.fl', { y: i => (i % 2 ? 12 : -14), rotation: i => (i % 2 ? 7 : -6), duration: i => 3 + i * .5, repeat: -1, yoyo: true, ease: 'sine.inOut', paused: true });
  const intro = gsap.timeline({ onComplete: () => osc.play() });
  const lungo = d => Math.tan(-parseFloat(ap.style.getPropertyValue('--ang')) * Math.PI / 180) * d;
  intro.set(col, { visibility: 'visible' }, 0).set('.fl', { visibility: 'visible' }, 0).set(col, { x: () => vw() * 1.25, y: () => linea() - lungo(vw() * 1.25) })
    .to(col, { x: () => -vw() * 1.7, y: () => linea() + lungo(vw() * 1.7), duration: 1.35, ease: 'power1.in' }, .3)
    .to('.meta.sopra', { y: -11 * po, x: -10 * po, rotation: -.35 * po, duration: .5, ease: 'power3.out' }, 1.2).to('.meta.sotto', { y: 11 * po, x: 12 * po, rotation: .35 * po, duration: .5, ease: 'power3.out' }, 1.2)
    .to('.faccia-pep', { opacity: 1, duration: .2 }, 1.25)
    .from('.fl', { y: () => -vh() * .5, rotation: () => gsap.utils.random(-160, 160), scale: .7, opacity: 0, duration: .9, stagger: .06, ease: 'bounce.out' }, 1.15)
    .set(col, { x: 0, y: () => -vh() * .75 }, 1.7).to(col, { y: 0, duration: .8, ease: 'power3.out' }, 1.72);
  if (q.has('pronto') || scrollY > 40) intro.progress(1);
  const s = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#cima', refreshPriority: 2, start: 'top top', end: '+=190%', pin: true, scrub: .4, anticipatePin: 1, onUpdate: t => { if (t.progress > .02) intro.progress() < 1 && intro.progress(1); const on = t.progress > .5; if (on !== tg.attivo) { tg.attivo = on; if (on && !tg.stato().tagli) tg.colpo(.16, .1); } } } });
  const g1 = { v: 0 }; // il coltello scende sulla linea e la percorre tutta, col manico davanti
  s.to(g1, { v: 1, duration: .5, ease: 'power1.in', onUpdate() { const v = g1.v; if (intro.progress() < 1 && v < .01) return; const giu = Math.min(1, v / .16), x = -Math.max(0, v - .1) / .9 * vw() * 1.75; gsap.set(col, { x, y: linea() * giu * (2 - giu) + lungo(-x) }); } }, 0)
    .fromTo('.meta.sopra', { y: -11 * po, x: -10 * po, rotation: -.35 * po }, { y: () => -vh() * .92, x: -40, rotation: -7, duration: .46, ease: 'power2.in', immediateRender: false }, .1)
    .fromTo('.meta.sotto', { y: 11 * po, x: 12 * po, rotation: .35 * po }, { y: () => vh() * .92, x: 50, rotation: 6, duration: .46, ease: 'power2.in', immediateRender: false }, .1)
    .fromTo('#tagliere', { '--v': 0 }, { '--v': 1, duration: .07 }, .19).to('.fluttua', { y: () => vh() * 1.15, duration: .4, ease: 'power2.in' }, .1).to('.frase', { y: () => vh() * .8, duration: .4, ease: 'power2.in' }, .1).to({}, { duration: .44 }, .56);
  mete.taglia = () => s.scrollTrigger.start + (s.scrollTrigger.end - s.scrollTrigger.start) * .62;
  ap.closest('.atto').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || tg.attivo) return; const x = e.clientX / vw() - .5, y = e.clientY / vh() - .5; $$('.fl').forEach(f => { f.style.translate = `${x * f.dataset.p}px ${y * f.dataset.p}px`; }); });
}
$('#tagliere').addEventListener('focus', () => { if (!tg.attivo && mete.taglia && $('#tagliere').matches(':focus-visible')) lenis.scrollTo(mete.taglia(), { duration: .8 }); });
$$('.taglia-comandi button').forEach(b => b.addEventListener('focus', () => { if (!tg.attivo && mete.taglia) lenis.scrollTo(mete.taglia(), { duration: .8 }); }));

/* ---------- coltelli alla barra ---------- */
const barra = $('.barra-mag');
COLTELLI.forEach((c, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pezzo'; b.setAttribute('aria-pressed', i === 0); b.style.setProperty('--l', c.l); b.style.setProperty('--r', c.r);
  b.innerHTML = `<div class="asta">${c.sagoma ? '<svg viewBox="0 0 145 1000" aria-hidden="true"><path d="M40 398 38 180C38 90 62 22 96 4c18 30 38 150 38 394l-30 14c-14 40-4 100-2 170s6 160 12 230-6 100-32 112-46-12-44-60 6-130 4-240-6-170-2-226z" fill="#fff"/><path d="M40 398l64 14M62 470v0M64 660v0M66 860v0" stroke="#10381f" stroke-width="5" stroke-dasharray="11 9" fill="none"/><g fill="none" stroke="#10381f" stroke-width="5"><circle cx="72" cy="480" r="10"/><circle cx="74" cy="670" r="10"/><circle cx="80" cy="860" r="10"/></g></svg>' : `<img src="media/${c.id}.webp" alt="" loading="lazy">`}</div><span>${c.nome}</span>`;
  b.onclick = () => scegli(i); barra.append(b);
});
function scegli(i, svelto) {
  const c = COLTELLI[i]; $$('.pezzo').forEach((b, j) => b.setAttribute('aria-pressed', i === j)); $('#sc-nome').textContent = c.nome; $('#sc-uso').textContent = c.uso + (c.sagoma ? ' Qui vedi la sagoma di carta: lo facciamo su ordinazione.' : ''); $('#sc-lama').textContent = c.lama; $('#sc-no').textContent = c.no;
  const im = $('#sc-img'); im.src = `media/${c.img}.webp`; im.removeAttribute('width'); im.removeAttribute('height');
  if (!svelto && !fermo) { gsap.fromTo(im, { y: -140, rotation: -120, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: .7, ease: 'bounce.out' }); gsap.fromTo($$('.pezzo .asta')[i], { rotation: -5 }, { rotation: 0, duration: 1.1, ease: 'elastic.out(1.1,.3)' }); }
}
scegli(0, true);
if (!fermo) gsap.from('.pezzo .asta', { y: () => innerHeight * 1.1, duration: 1, stagger: .1, ease: 'power4.out', scrollTrigger: { trigger: barra, start: 'top 72%' } });

/* ---------- secondo atto ---------- */
Promise.all(['media/cuoco.webp', 'media/acciaio.webp', 'media/f-pomodoro.webp'].map(carica)).then(([cuoco, acciaio, pomodoro]) => {
  const F = creaFucina($('#forgia'), { cuoco, acciaio, pomodoro }), li = $$('.passi li');
  if (fermo) { F.misura(); F.disegna(.97); return; }
  const v = { p: 0 }; let ora = -1; const segna = () => { F.disegna(v.p); $('.passi').style.setProperty('--tot', v.p); const k = Math.min(5, Math.floor(v.p * 6)); li.forEach((e, i) => e.style.setProperty('--v', Math.max(0, Math.min(1, v.p * 6 - i)))); if (k !== ora) { ora = k; li.forEach((e, i) => e.classList.toggle('ora', i === k)); } }; segna();
  const t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#lama', refreshPriority: 1, start: 'top top', end: '+=560%', pin: true, scrub: .4, anticipatePin: 1 } });
  t.set('.anta .faccia', { opacity: 1 }, .078).set('.rondella', { opacity: 1 }, .082)
    .fromTo('.velo-col img', { x: 0, y: () => -innerHeight * 1.0, rotation: -87 }, { y: () => innerHeight * 1.75, duration: .13, ease: 'power1.in' }, 0)
    .to('.sx', { x: () => -innerWidth * .62, rotation: -4, duration: .11, ease: 'power2.in' }, .078).to('.dx', { x: () => innerWidth * .62, rotation: 4, duration: .11, ease: 'power2.in' }, .078)
    .fromTo('.rondella', { scaleX: .28, y: 0 }, { scaleX: 1, y: () => innerHeight * .95, rotation: 60, duration: .125, ease: 'power2.in' }, .082)
    .set('.velo', { autoAlpha: 0 }, .21).to(v, { p: 1, duration: .82, onUpdate: segna }, .15);
  // questo blocco nasce dopo gli altri (aspetta le foto): va misurato prima di ciò che gli sta sotto
  ScrollTrigger.sort(); ScrollTrigger.refresh(); mete.lama = () => t.scrollTrigger.start + (t.scrollTrigger.end - t.scrollTrigger.start) * .2;
});

/* ---------- acciai ---------- */
const parole = v => v > 80 ? 'molto' : v > 50 ? 'abbastanza' : v > 30 ? 'poco' : 'quasi per niente';
function acciaio(k) { const a = ACCIAI[k]; $$('.scelta button').forEach(b => b.setAttribute('aria-pressed', b.dataset.acciaio === k)); $('#ac-testo').textContent = a.t; ['ruggine', 'affila', 'perdona'].forEach((n, i) => { const e = $('#m-' + n); e.style.transform = `scaleX(${a.m[i] / 100})`; e.nextElementSibling.className = 'sr'; e.nextElementSibling.textContent = parole(a.m[i]); }); }
$$('.scelta button').forEach(b => b.onclick = () => acciaio(b.dataset.acciaio)); acciaio('inox');

/* ---------- riprese legate allo scroll ---------- */
function ripresa(id, area, da, a) {
  const v = $(id); if (fermo) return; let pronta = false, meta = 0, ora = 0;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fetch(v.dataset.src).then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); v.preload = 'auto'; v.load(); }).catch(() => {}); } }, { rootMargin: '120% 0px' }).observe(v);
  v.addEventListener('loadeddata', () => { pronta = true; });
  const st = ScrollTrigger.create({ trigger: area, start: da, end: a, onUpdate: t => { meta = t.progress; } });
  gsap.ticker.add(() => { if (!pronta || !st.isActive && Math.abs(meta - ora) < .001) return; ora += (meta - ora) * .16; const t = ora * (v.duration - .06); if (!v.seeking && Math.abs(v.currentTime - t) > .015) v.currentTime = t; });
}
ripresa('#v-pietra', '.affilatura', 'top 80%', 'bottom 90%'); ripresa('#v-cetriolo', '.cura', 'top 90%', 'bottom 110%');

if (!fermo) {
  $$('.manici img').forEach((im, i) => gsap.fromTo(im, { x: () => innerWidth * (.4 + i * .12) }, { x: 0, ease: 'none', scrollTrigger: { trigger: '.materiali', start: 'top 85%', end: 'center 55%', scrub: .5 } }));
  gsap.fromTo('.bordo-pane img', { x: () => -innerWidth * .85 }, { x: () => innerWidth * 1.02, ease: 'none', scrollTrigger: { trigger: '.affilatura', start: 'top 96%', end: 'top 8%', scrub: .4 } });
  gsap.set('.bordo-pane img', { yPercent: -88 });
  $$('.lavori li,.cura-testo li').forEach(l => gsap.from(l, { x: 70, opacity: 0, duration: .6, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 88%' } }));
  gsap.fromTo('.bot-col', { x: () => innerWidth * 1.1 }, { x: 0, ease: 'power1.out', scrollTrigger: { trigger: '.bottega', start: 'top 60%', end: 'bottom bottom', scrub: .5 } });
}

/* ---------- serie per ristoranti ---------- */
carica('media/cuoco.webp').then(im => {
  const cv = $('#misura'), g = cv.getContext('2d'), L = $('#lung'), P = $('#pezzi'), st = { cm: 21, n: 6 }; let W, H, d;
  const dis = () => {
    const cm = st.cm, u = W * (W < 700 ? .9 : .8) / 46, wm = 14.4 * u, wl = cm * u, h = 21 * u * im.height / im.width / .58, x0 = W < 700 ? W * .03 : W * .07, y0 = Math.max(48, H * .22); const t = .418, n = Math.round(st.n), k = Math.min(W < 700 ? 5 : 9, Math.max(1.5, (H - y0 - h - 14) / Math.max(1, n)));
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = n - 1; i >= 0; i--) { const x = x0 + i * k * .9, y = y0 + i * k; g.save(); g.shadowColor = 'rgba(20,0,12,.5)'; g.shadowBlur = 10 * d; g.shadowOffsetY = -3 * d; if (i !== n - 1 && i !== 0) g.shadowBlur = 5 * d; g.translate(0, 0); g.drawImage(im, 0, 0, im.width * t, im.height, x, y, wm + .6, h); g.shadowColor = 'transparent'; g.drawImage(im, im.width * t, 0, im.width * (1 - t), im.height, x + wm, y, wl, h); g.restore(); }
    const qt = $('.quota'); qt.style.left = x0 + wm * .99 + 'px'; qt.style.width = wl + 'px'; qt.style.top = y0 - 44 + 'px';
  };
  const mis = () => { const r = cv.getBoundingClientRect(); d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; dis(); };
  const agg = () => { $('#o-lung').textContent = $('#q-testo').textContent = L.value + ' cm'; $('#o-pezzi').textContent = P.value; gsap.to(st, { cm: +L.value, n: +P.value, duration: fermo ? 0 : .35, onUpdate: dis, overwrite: true }); if (fermo) { st.cm = +L.value; st.n = +P.value; dis(); } };
  L.oninput = P.oninput = agg; addEventListener('resize', mis); mis();
  if (!fermo) gsap.from(st, { cm: 15, n: 1, duration: 1.4, ease: 'power2.out', onUpdate: dis, scrollTrigger: { trigger: '.banco-misura', start: 'top 70%' } });
  $('#f-misura').onsubmit = e => { e.preventDefault(); $('#c-serve').selectedIndex = 3; $('#c-msg').value = `Vorrei una serie di ${P.value} ${P.value === '1' ? 'coltello' : 'coltelli'} da cuoco con lama da ${L.value} cm.`; const y = $('#f-contatti').getBoundingClientRect().top + scrollY - 90; lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo(0, y); $('#c-nome').focus({ preventScroll: true }); };
});

/* ---------- modulo dimostrativo ---------- */
$('#f-contatti').onsubmit = e => { e.preventDefault(); let ko = null; for (const c of [$('#c-nome'), $('#c-mail')]) { const ok = c.checkValidity(); c.setAttribute('aria-invalid', !ok); if (!ok && !ko) ko = c; } const es = $('.esito'); if (ko) { es.textContent = ko.id === 'c-nome' ? 'Manca il tuo nome.' : 'Controlla l’e-mail: serve per risponderti.'; ko.focus(); return; } es.textContent = 'Fatto. È una prova: il messaggio non è stato inviato a nessuno.'; };

/* il marchio prende la sua lama scura appena si lascia la prima schermata */
const testa = $('.testa'), guarda = () => testa.classList.toggle('attaccata', scrollY > 60); addEventListener('scroll', guarda, { passive: true }); guarda();
document.fonts?.ready.then(() => ScrollTrigger.refresh());

rad.classList.add('vivo');
