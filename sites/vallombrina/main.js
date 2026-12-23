// Vallombrina: versi il vino, scegli la bottiglia, guardi la collina cambiare stagione, prenoti la visita.
import { gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion } from './_shared/engine/core.js';
import { creaCalice, FOTOGRAMMI } from './calice.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.documentElement;
const mobile = matchMedia('(max-width: 760px)').matches;
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const tra = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const lenis = smoothScroll();
const vai = (y) => { if (lenis) lenis.scrollTo(y); else scrollTo({ top: y }); };
const aria = (el, on) => el.setAttribute('aria-pressed', String(on));
let maxVh = innerHeight;

// ---------- caricamento ----------
const attesa = $('.attesa'), filo = $('.attesa b');
let car = { font: 0, video: 0, fondo: 0 };
const avanza = (k, v) => { car[k] = v; filo.style.transform = `scaleY(${0.06 + 0.94 * (car.font * .1 + car.fondo * .15 + car.video * .75)})`; };
function apri() {
  filo.style.transform = 'scaleY(1)'; root.classList.add('is-ready'); attesa.classList.add('via'); setTimeout(() => attesa.remove(), 1500); ScrollTrigger.refresh();
}

// ---------- suono del vino ----------
const suono = (() => {
  let a = null, v = 0;
  return (flusso) => {
    const on = window.w3dAudio && window.w3dAudio.on; const m = on ? lim(flusso) * .5 : 0;
    if (!a) { if (m <= 0) return; a = new Audio('media/sfx-vino.mp3'); a.loop = true; a.volume = 0; }
    v += (m - v) * .12; if (v < .004 && m === 0) { if (!a.paused) a.pause(); v = 0; return; }
    a.volume = lim(v); if (a.paused && m > 0) a.play().catch(() => {});
  };
})();

// ---------- 1. il calice ----------
const TINTE = {
  rosso: { scuro: [.075, .002, .012], chiaro: [.70, .03, .075], velo: 0, mix: 0, perle: 0 },
  bianco: { scuro: [.44, .36, .12], chiaro: [1, .93, .60], velo: .38, mix: 1, perle: 0 },
  spumante: { scuro: [.50, .45, .27], chiaro: [1, .95, .80], velo: .55, mix: 1, perle: 1 },
};
async function calice() {
  const sez = $('#calice'), scena = $('.scena'), canvas = $('.quadro');
  const C = await creaCalice(canvas, { mobile }); avanza('fondo', 1);
  const ok = await C.rosso.carica((p) => avanza('video', p)); if (!ok) throw new Error('video');
  const { V, U } = C;
  const T = { ...structuredClone(TINTE.rosso) };
  const st = { vino: 'rosso', versato: 0, inclina: 0, mira: 0, tiene: false, trascina: null, scroll: 0, p: 0, finito: false, flusso: 0, toccato: false };
  const bott = Object.fromEntries($$('.bottiglie img').map((im) => [im.dataset.v, { im, fuori: im.dataset.v === 'rosso' ? 0 : 1 }]));
  const punt = { x: 0, y: 0, sx: 0, sy: 0, lx: 0, ly: 0 };
  // gocce: x,y in frazioni dello schermo, raggio in vh, sfocatura, profondità
  const GOCCE = mobile
    ? [[.10, .47, .012, .05, .5], [.50, .335, .008, .05, .4], [.93, .80, .030, .35, 1.6], [.05, .72, .008, .1, .5], [.62, .43, .006, .1, .4], [.74, .60, .006, .1, .5], [.20, .39, .007, .06, .4]]
    : [[.475, .165, .022, .04, .8], [.455, .80, .046, .32, 2.0], [.745, .42, .015, .05, .7], [.51, .47, .010, .06, .5], [.965, .86, .070, .42, 2.8], [.775, .73, .021, .05, .9], [.545, .075, .009, .1, .4]];

  function misura() {
    maxVh = mobile ? Math.max(scena.clientHeight, 1) : innerHeight;
    C.misura(scena.clientWidth, maxVh); root.style.setProperty('--cala', `${Math.round((sez.offsetHeight - maxVh) * .125)}px`); ScrollTrigger.refresh();
  }
  misura(); let lw = innerWidth; addEventListener('resize', () => { if (mobile && innerWidth === lw) return; lw = innerWidth; misura(); });

  // --- scelta del vino
  function scegli(v) {
    if (v === st.vino) return; const da = st.vino; st.vino = v;
    const applica = () => {
      if (st.vino !== v) return;
      gsap.to(T, { mix: TINTE[v].mix, velo: TINTE[v].velo, perle: TINTE[v].perle, duration: reducedMotion ? .01 : 1.5, ease: 'power2.inOut', overwrite: true });
      gsap.to(T.scuro, { ...TINTE[v].scuro, duration: 1.1, overwrite: true }); gsap.to(T.chiaro, { ...TINTE[v].chiaro, duration: 1.1, overwrite: true });
    };
    if (TINTE[v].mix) { sez.classList.add('carica'); C.bianco.carica().then((ok2) => { sez.classList.remove('carica'); if (ok2) { C.bianco.vuole = C.rosso.vuole; C.bianco.segui(); setTimeout(applica, 120); } }); } else applica();
    gsap.to(bott[da], { fuori: 1, duration: .7, ease: 'power2.in', overwrite: true });
    gsap.to(bott[v], { fuori: 0, duration: 1.1, delay: .35, ease: 'power3.out', overwrite: true });
    st.finito = false; testo();
  }
  $$('input[name="vino"]').forEach((r) => r.addEventListener('change', () => scegli(r.value)));

  // --- il gesto: trascini la bottiglia, oppure tieni premuto il pulsante
  const presa = $('.presa'), bV = $('.btn--versa'), sV = $('.btn--versa span'), bS = $('.svuota'), voce = $('#voce');
  const pieno = () => st.p >= .995;
  function testo() {
    const pn = pieno(); sV.textContent = pn ? `Il tuo ${st.vino} è servito` : st.p > .02 ? 'Continua a versare' : 'Tieni premuto e versa';
    bV.classList.toggle('pieno', pn); bS.hidden = !(st.versato > .02);
    if (pn && !st.finito) { st.finito = true; voce.textContent = `Il calice di ${st.vino} è pieno.`; }
  }
  const premi = (on) => { if (on && pieno()) return; st.tiene = on; st.toccato = st.toccato || on; bV.classList.toggle('giu', on); };
  bV.addEventListener('pointerdown', (e) => { if (e.button) return; try { bV.setPointerCapture(e.pointerId); } catch { /* puntatore già andato */ } premi(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => bV.addEventListener(n, () => premi(false)));
  bV.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) premi(true); } });
  bV.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); premi(false); } });
  bV.addEventListener('contextmenu', (e) => e.preventDefault());
  presa.addEventListener('pointerdown', (e) => {
    if (e.button || pieno()) return; if (e.pointerType === 'mouse') e.preventDefault();
    try { presa.setPointerCapture(e.pointerId); } catch { /* idem */ }
    st.trascina = { x: e.clientX, y: e.clientY, da: st.p > .004 ? .80 : 0 }; st.mira = st.trascina.da; st.toccato = true; presa.classList.add('giu');
  });
  presa.addEventListener('pointermove', (e) => { if (!st.trascina) return; const d = st.trascina.x - e.clientX + Math.max(0, e.clientY - st.trascina.y) * .35; st.mira = lim(st.trascina.da + d / (V.w * (V.stretto ? .34 : .13))); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => presa.addEventListener(n, () => { st.trascina = null; presa.classList.remove('giu'); }));
  bS.addEventListener('click', () => {
    st.finito = false; const o = { v: st.versato };
    gsap.to(o, { v: 0, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { st.versato = o.v; } });
    if (scrollY > sez.offsetTop + 10) vai(sez.offsetTop); bV.focus({ preventScroll: true });
  });
  addEventListener('pointermove', (e) => { punt.x = e.clientX / V.w * 2 - 1; punt.y = e.clientY / V.h * 2 - 1; punt.lx = e.clientX; punt.ly = e.clientY; }, { passive: true });

  let attivo = true; new IntersectionObserver((e) => { attivo = e[0].isIntersecting; if (!attivo) { st.tiene = false; suono(0); } }).observe(sez);
  const titolo = $('.titolo'), versa = $('.versa'), indizio = $('.indizio');
  let t = 0, ultimo = -1, prima = '';

  function bottiglia(q, g) {
    // q: 0 = in piedi accanto al calice, 1 = inclinata sulla bocca del calice
    const s = U.uScala.value, st0 = V.stretto;
    const Hr = st0 ? .57 * V.h : mix(.90, .955, lim((V.w / V.h - 1.3) / .4)) * V.h, Hp = 2560 * V.s0 * (s / V.s0);
    const rx = st0 ? V.w * .845 : V.w * .875, ry = st0 ? V.h * .375 : V.h * .125;
    const bx = g.x + g.s * 60 + 50, by = -60; const [mx, my] = C.punto(bx, by);
    const k = tra(0, .86, q), arco = Math.sin(k * Math.PI);
    const fl = reducedMotion ? 0 : (1 - k);
    const x = mix(rx, mx, k) + arco * V.w * (st0 ? .02 : .03) + fl * (Math.sin(t * .7) * 5 + punt.sx * -14), y = mix(ry, my, k) - arco * V.h * .10 + fl * (Math.sin(t * .9 + 1) * 7 + punt.sy * -8);
    const ang = mix(4 + fl * Math.sin(t * .6) * 1.1, -112, k) - tra(.86, 1, q) * 10, H = mix(Hr, Hp, tra(.1, .95, k));
    { const a = (ang - 90) * Math.PI / 180; U.uBocca.value.set(bx, by); U.uAsse.value.set(-Math.cos(a), -Math.sin(a)); }
    for (const v in bott) {
      const b = bott[v]; const via = b.fuori > .995; if (via !== b.via) { b.im.style.visibility = via ? 'hidden' : 'visible'; b.via = via; } if (via) continue;
      const boc = v === 'spumante' ? .0977 : .1164, sc = H / 1500 * (v === 'spumante' ? .97 : 1);
      const dx = b.fuori * V.w * .32, dy = -b.fuori * V.h * .55;
      b.im.style.transform = `translate3d(${x + dx}px,${y + dy}px,0) rotate(${ang + b.fuori * 16}deg) scale(${sc}) translate(-225px,${-1500 * boc}px)`;
    }
  }

  gsap.ticker.add((_, dms) => {
    if (!attivo || document.hidden) return; const dt = Math.min(dms, 60) / 1000; t += dt;
    const alt = sez.offsetHeight - V.h, S = lim((scrollY - sez.offsetTop) / alt); st.scroll = S;
    punt.sx += (punt.x - punt.sx) * .05; punt.sy += (punt.y - punt.sy) * .05;
    const pS = lim((S - .075) / .535);
    // quanto e' inclinata la bottiglia
    let meta = st.trascina ? st.mira : st.tiene ? 1 : 0;
    if (st.p > .004) meta = Math.max(meta, st.trascina ? st.mira : .84);
    meta = Math.max(meta, tra(.004, .07, S) * .9);
    st.inclina += (meta - st.inclina) * (1 - Math.exp(-dt * (st.trascina ? 11 : 4.6)));
    const mano = st.tiene || st.trascina; const fl = mano && !pieno() ? tra(.76, 1, st.inclina) : 0;
    st.flusso += (fl - st.flusso) * (1 - Math.exp(-dt * (fl > st.flusso ? 8 : 16)));
    if (mano && st.flusso > .01) { if (st.versato < pS) st.versato = pS; st.versato = lim(st.versato + dt * st.flusso / 8.2); }
    const p = Math.max(st.versato, pS); const corre = Math.abs(p - st.p) > .0004;
    if (p !== st.p) { const a = st.p; st.p = p; if (pieno() !== (a >= .995) || (a > .02) !== (p > .02)) testo(); bV.style.setProperty('--p', p.toFixed(3)); }
    if (st.versato > .02 && bS.hidden) testo();
    suono(mano ? st.flusso : corre && S > .06 && S < .64 ? .5 : 0);

    const f = Math.round(p * (FOTOGRAMMI - 1)); C.rosso.vuole = f; C.bianco.vuole = f;
    if (T.mix < .999) C.rosso.segui(); if (T.mix > .001) C.bianco.segui();
    const g = C.getto(f);

    V.tuffo = reducedMotion ? 0 : tra(.63, .90, S); V.px = punt.sx * -9; V.py = punt.sy * -5; C.inquadra();
    U.uT.value = t; U.uMix.value = T.mix; U.uPerle.value = T.perle; U.uVelo.value = T.velo;
    U.uScuro.value.fromArray([T.scuro[0], T.scuro[1], T.scuro[2]]); U.uChiaro.value.fromArray([T.chiaro[0], T.chiaro[1], T.chiaro[2]]);
    U.uAcceso.value = tra(.003, .02, p); U.uLiq.value = tra(reducedMotion ? .7 : .78, .875, S); U.uCala.value = tra(.875, .995, S);
    U.uLuce.value.set(mix(V.w * .72, punt.lx || V.w * .72, .4), mix(V.h * .35, punt.ly || V.h * .35, .4));
    const zz = 1 + V.tuffo * 2.2;
    GOCCE.forEach(([x, y, r, b, d], i) => {
      const gx = x * V.w + Math.sin(t * .21 * (1 + i * .13) + i * 2) * 7 * d - punt.sx * 13 * d, gy = y * V.h + Math.cos(t * .27 + i * 1.7) * 9 * d - punt.sy * 9 * d - S * V.h * .62 * d;
      U.uGocce.value[i].set((gx - V.w * .6) * zz + V.w * .6, (gy - V.h * .5) * zz + V.h * .5, r * V.h * zz, b);
    });
    bottiglia(st.inclina, g); const fin = S > .997; if (fin !== st.fin) { st.fin = fin; scena.style.visibility = fin ? 'hidden' : 'visible'; } if (!fin) C.disegna();

    scena.classList.toggle('dentro', S > .7); const via = tra(.60, .70, S), op = (1 - via).toFixed(3);
    if (op !== prima) { prima = op; for (const e of [titolo, versa]) { e.style.opacity = op; e.style.transform = `translate3d(0,${-via * 60}px,0)`; e.style.visibility = via > .98 ? 'hidden' : 'visible'; } presa.style.pointerEvents = via > .1 ? 'none' : 'auto'; }
    const ind = !st.toccato && S < .02 ? 1 : 0; if (ind !== ultimo) { ultimo = ind; indizio.classList.toggle('via', !ind); }
  });
  // il bianco si prepara con calma, quando la pagina è già aperta
  const conn = navigator.connection; if (!(conn && conn.saveData)) $$('.versa label').forEach((l) => l.addEventListener('pointerenter', () => C.bianco.carica(), { once: true }));
  C.rosso.vuole = 0; C.rosso.segui(); window.__calice = { st, C, scegli, T };
}

// ---------- 2. i vini ----------
function vini() {
  const sez = $('.vini'), fila = $('.fila'), bott = $$('.bott'), schede = $$('.scheda'), luce = $('.vini__luce');
  let att = -1;
  function accendi(i, forza) {
    if (i === att && !forza) return; att = i;
    bott.forEach((b, j) => { b.classList.toggle('on', j === i); aria(b, j === i); }); schede.forEach((s, j) => s.classList.toggle('on', j === i));
    if (!mobile) { const b = bott[i]; luce.style.transform = `translate3d(${fila.offsetLeft + b.offsetLeft + b.offsetWidth / 2}px,0,0)`; }
    sez.dataset.tipo = bott[i].dataset.tipo;
  }
  if (mobile) {
    let r = 0; const quale = () => { const c = fila.scrollLeft + fila.clientWidth / 2; let m = 0, d = 1e9; bott.forEach((b, i) => { const q = Math.abs(b.offsetLeft + b.offsetWidth / 2 - c); if (q < d) { d = q; m = i; } }); accendi(m); };
    fila.addEventListener('scroll', () => { cancelAnimationFrame(r); r = requestAnimationFrame(quale); }, { passive: true });
    bott.forEach((b) => b.addEventListener('click', () => fila.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - fila.clientWidth / 2, behavior: reducedMotion ? 'auto' : 'smooth' })));
    accendi(0);
  } else {
    const tr = ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (s) => accendi(Math.min(5, Math.floor(s.progress * 5.999))), onRefresh: () => accendi(Math.max(0, att), true) });
    bott.forEach((b, i) => b.addEventListener('click', () => vai(tr.start + (tr.end - tr.start) * (i + .5) / 6)));
    accendi(0, true);
  }
}

// ---------- 3. la vigna ----------
async function vigna() {
  const sez = $('#vigna'), art = $$('.stagione'), but = $$('.mesi button'); let att = -1;
  const accendi = (i) => { if (i === att) return; att = i; art.forEach((a, j) => a.classList.toggle('on', j === i)); but.forEach((b, j) => aria(b, j === i)); sez.dataset.s = i; };
  let mondo = null; const p = { v: 0 };
  const tr = ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { p.v = s.progress; accendi(Math.min(3, Math.floor(s.progress * 3.999))); } });
  accendi(0); but.forEach((b, i) => b.addEventListener('click', () => vai(tr.start + (tr.end - tr.start) * [.10, .37, .62, .90][i])));
  if (!webglAvailable()) return;
  // la collina si costruisce solo quando ci si avvicina
  const io = new IntersectionObserver(async (e) => {
    if (!e[0].isIntersecting) return; io.disconnect();
    const { creaVigna } = await import('./vigna.js'); mondo = creaVigna($('.collina'), { mobile, fermo: reducedMotion }); root.classList.add('vigna-ok');
    let vis = false; new IntersectionObserver((x) => { vis = x[0].isIntersecting; }).observe(sez);
    let s = 0; gsap.ticker.add((_, d) => { if (!vis || document.hidden) return; s += (p.v - s) * (reducedMotion ? 1 : 1 - Math.exp(-Math.min(d, 400) / 190)); mondo.disegna(s, Math.min(d, 60) / 1000); });
  }, { rootMargin: '120% 0px' }); io.observe(sez);
}

// ---------- 4, 5. cantina e visite ----------
function racconto() {
  $$('.strada').forEach((s) => {
    const f = $('.filo', s), li = $$('li', s);
    gsap.fromTo(f, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: $('ol', s), start: 'top 78%', end: 'bottom 55%', scrub: true, onUpdate: (q) => li.forEach((l, i) => l.classList.toggle('on', q.progress > (i + .02) / li.length)) } });
    if (reducedMotion) return;
    gsap.fromTo($('img', s), { yPercent: -9, scale: 1.2 }, { yPercent: 9, scale: 1.2, ease: 'none', scrollTrigger: { trigger: $('figure', s), start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo($('figure', s), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power3.inOut', scrollTrigger: { trigger: s, start: 'top 80%' } });
  });
  if (reducedMotion) return;
  $$('.visita').forEach((v, i) => gsap.fromTo($('img', v), { scale: 1.28, yPercent: 5 }, { scale: 1.04, yPercent: 0, ease: 'none', scrollTrigger: { trigger: v, start: 'top bottom', end: 'top 10%', scrub: true } }));
  $$('main > section:not(.apertura) > header, .vini header, .prenota__t').forEach((h) => gsap.from(h.children, { y: 34, opacity: 0, duration: 1, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 86%' } }));
}

// ---------- 6. prenotazione dimostrativa ----------
function prenota() {
  const f = $('.prenota form'), g = $('#giorno'), pe = $('#persone'), es = $('.esito');
  const oggi = new Date(); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; g.min = iso(oggi);
  $$('[data-scegli]').forEach((a) => a.addEventListener('click', () => { $(`input[name="visita"][value="${a.dataset.scegli}"]`).checked = true; }));
  $$('.conta button').forEach((b) => b.addEventListener('click', () => { pe.value = lim((+pe.value || 1) + +b.dataset.d, 1, 12); }));
  pe.addEventListener('change', () => { pe.value = lim(Math.round(+pe.value) || 1, 1, 12); });
  const err = (el, id, m) => { $(id).textContent = m; el.toggleAttribute('aria-invalid', !!m); if (m) el.setAttribute('aria-invalid', 'true'); return m ? el : null; };
  f.addEventListener('submit', (e) => {
    e.preventDefault(); es.textContent = '';
    const primo = [err(g, '#e-giorno', !g.value ? 'Scegli un giorno.' : g.value < g.min ? 'Scegli un giorno da oggi in poi.' : ''), err(f.nome, '#e-nome', f.nome.value.trim() ? '' : 'Scrivi il tuo nome.'), err(f.eta, '#e-eta', f.eta.checked ? '' : 'Serve la conferma della maggiore età di chi assaggia.')].find(Boolean);
    if (primo) { primo.focus(); return; }
    const v = $('input[name="visita"]:checked + span', f).textContent, d = new Date(g.value + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), n = +pe.value;
    es.textContent = `${f.nome.value.trim()}, ecco la tua richiesta: ${v.toLowerCase()}, ${d}, ${n === 1 ? 'una persona' : n + ' persone'}. È una prova: non abbiamo inviato nulla.`; es.classList.add('on'); es.focus();
  });
}

// ---------- avvio ----------
vini(); vigna(); racconto(); prenota();
$$('.testa').forEach((h) => { const agg = () => { const y = scrollY + 40; let chiaro = false; $$('.vigna, .cantina, .prenota').forEach((s) => { if (y > s.offsetTop && y < s.offsetTop + s.offsetHeight) chiaro = true; }); h.classList.toggle('chiara', chiaro); h.classList.toggle('scesa', scrollY > $('.vini').offsetTop + 200); root.classList.toggle('oltre', scrollY > innerHeight * (root.classList.contains('no-webgl') ? .5 : 1.5)); if (Math.abs(scrollY - (h._y || 0)) > 6) { root.classList.toggle('giu', scrollY > (h._y || 0)); h._y = scrollY; } }; addEventListener('scroll', agg, { passive: true }); addEventListener('resize', agg); agg(); });
const caratteri = Promise.race([document.fonts ? document.fonts.load('300 40px "Alegreya Sans"').catch(() => {}) : 0, new Promise((r) => setTimeout(r, 3500))]).then(() => avanza('font', 1));
(async () => {
  try { if (!webglAvailable()) throw new Error('niente WebGL'); await calice(); await caratteri; }
  catch (e) { noWebGLFallback(); }
  apri();
})();
