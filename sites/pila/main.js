// PILA — studio di web design (brand di fantasia). Flat Depth Collection Vol. 03.
// Cuore del sito: una pila di schermate in prospettiva CSS che si ribaltano una a una verso chi guarda.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, autoReveal, progress, boot, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rm = reducedMotion;
document.documentElement.classList.toggle('rm', rm);

const lenis = smoothScroll();
const pointer = createPointer({ smooth: 0.09 });
customCursor();

const scrollToY = (y, immediate = false) => {
  if (lenis) lenis.scrollTo(y, { immediate, duration: immediate ? 0 : 1.1 });
  else window.scrollTo({ top: y, behavior: immediate || rm ? 'auto' : 'smooth' });
};
/** Avanzamento "a gradini": resta fermo su ogni intero per una parte del tratto, poi passa al successivo. */
const stepped = (raw, a = 0.25, b = 0.75) => { const f = Math.floor(raw); return f + ease(span(raw - f, a, b)); };
/** Tiene traccia di quando una sezione è a schermo, per non calcolare scene fuori vista. */
const watch = (el) => { const s = { on: false }; new IntersectionObserver((es) => { s.on = es[es.length - 1].isIntersecting; }, { rootMargin: '20% 0px' }).observe(typeof el === 'string' ? $(el) : el); return s; };

/* =========================================================
   1. LA PILA
   ========================================================= */
const hero = $('#pila');
const deck = $('.deck');
const rig = $('.deck__rig');
const sheets = $$('.sheet');
const shadow = $('.deck__shadow');
const N = sheets.length;
const word = $('.hero__word');
const introBox = $('.hero__intro');
const metas = $$('.hero__meta');
const hint = $('.hero__hint');
const elCat = $('.hero__cat'), elName = $('.hero__name'), elNum = $('.hero__count b');

const S = { t: -1, target: -1, intro: rm ? 1 : 0, active: -1 };
let G = null;
let heroST = null;

function measureDeck() {
  const vh = hero.offsetHeight, H = sheets[0].offsetHeight, W = sheets[0].offsetWidth;
  const yA = vh * 0.5 + H * 0.5 + (isMobile ? vh * 0.02 : vh * 0.05);   // bordo inferiore del foglio attivo
  G = {
    vh, H, W, yA,
    yS: yA - H + H * 0.12,                    // base del primo foglio della pila, dietro a quello attivo
    gap: Math.min(Math.max(H * 0.115, vh * 0.04), (isMobile ? 70 : 110) * 0.56),      // passo verticale tra le basi
    zgap: isMobile ? 70 : 110,                // passo in profondità
    tilt: 58, zA: isMobile ? 50 : 90,
    yF: vh + H * 0.3, zF: isMobile ? 150 : 240, rF: -74,
  };
}

function setActive(i) {
  if (i === S.active) return;
  S.active = i;
  if (i < 0) return;
  const el = sheets[i];
  elCat.textContent = el.dataset.cat;
  elName.textContent = el.dataset.name;
  elNum.textContent = String(i + 1).padStart(2, '0');
  gsap.fromTo([elName, elNum], { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', overwrite: true });
}

function renderDeck(p) {
  if (!G) return;
  S.t += (S.target - S.t) * 0.16;
  if (Math.abs(S.target - S.t) < 0.0005) S.t = S.target;
  const t = S.t, { vh, H, yA, yS, tilt, zA, yF, zF, rF } = G;
  const u = clamp(-t);                         // 1 = pila chiusa (inizio), 0 = primo foglio in piedi
  // il passo in profondità cresce insieme a quello verticale: così i fogli dietro restano dietro
  const gap = G.gap * (1 + u * 0.4), zgap = G.zgap * (1 + u * 0.4);
  const maxD = (isMobile ? 4.6 : 5.2) + u * (isMobile ? 4.5 : 2.6);

  for (let i = 0; i < N; i++) {
    const d = i - t;
    let y, z, r, o = 1, shade = 0;
    const cast = clamp(1 - Math.abs(d - 1) * 1.4) * clamp(1 - u * 1.5);   // ombra del foglio in piedi su quello subito dietro
    if (d >= 1) {
      y = yS - (d - 1) * gap; z = -40 - (d - 1) * zgap; r = tilt;
      o = clamp(maxD + 1 - d); shade = clamp((d - 1) * 0.05, 0, 0.34);
    } else if (d >= 0) {
      const e = ease(1 - d);
      y = lerp(yS, yA, e); z = lerp(-40, zA, e); r = lerp(tilt, 0, e);
    } else if (d >= -1) {
      const e = -d * -d * (0.6 + 0.4 * -d);    // parte piano, poi cade
      y = lerp(yA, yF, e); z = lerp(zA, zF, e); r = lerp(0, rF, ease(-d));
    } else {
      y = yF + (-d - 1) * vh * 0.5; z = zF; r = rF; o = clamp(2 + d);
    }
    // ingresso al caricamento: i fogli salgono dal basso uno dopo l'altro
    const k = 1 - Math.pow(1 - clamp(S.intro * 1.9 - i * 0.09), 3);
    y += (1 - k) * vh * 1.05;
    const el = sheets[i];
    if (o <= 0.01) { if (el._vis !== 0) { el.style.visibility = 'hidden'; el._vis = 0; } continue; }
    if (el._vis !== 1) { el.style.visibility = 'visible'; el._vis = 1; }
    el.style.transform = `translate3d(0,${(y - H).toFixed(1)}px,${z.toFixed(1)}px) rotateX(${r.toFixed(2)}deg)`;
    el.style.opacity = o.toFixed(3);
    el.style.setProperty('--shade', shade.toFixed(3));
    el.style.setProperty('--cast', (cast * 0.3).toFixed(3));
  }

  // ombra piena del foglio in piedi sulla pila e sulla pagina: si sposta al contrario del puntatore
  const near = Math.round(t), dn = Math.abs(t - near);
  const lift = near >= 0 && near < N ? ease(clamp(1 - dn * 2.4)) : 0;
  const ox = (isMobile ? 12 : 26) - p.sx * 16, oy = (isMobile ? 12 : 26) - p.sy * 12;
  shadow.style.transform = `translate3d(${(ox * lift).toFixed(1)}px,${(yA - H + oy * lift).toFixed(1)}px,${(zA - 60).toFixed(1)}px)`;
  shadow.style.opacity = (lift * 0.2).toFixed(3);

  // tutta la pila si inclina verso il puntatore
  const s = 1 + u * (isMobile ? 0.06 : 0.12);
  rig.style.transform = `translate3d(0,${(u * vh * (isMobile ? 0.1 : 0.2)).toFixed(1)}px,0) rotateX(${(-p.sy * 4).toFixed(2)}deg) rotateY(${(p.sx * 9).toFixed(2)}deg) scale(${s.toFixed(3)})`;

  // piano dietro: la parola gigante si muove al contrario e sparisce quando si comincia a sfogliare
  const wo = clamp(u * 1.5 - 0.15) * clamp(S.intro * 2);
  word.style.opacity = wo.toFixed(3);
  word.style.transform = `translate3d(${(-p.sx * 22).toFixed(1)}px,${(-p.sy * 12 - (1 - u) * vh * 0.1).toFixed(1)}px,0) scale(${(0.9 + u * 0.1).toFixed(3)})`;
  word.style.visibility = wo < 0.01 ? 'hidden' : 'visible';
  introBox.style.opacity = clamp(u * 2.4 - 1.2).toFixed(3);
  introBox.style.visibility = u < 0.52 ? 'hidden' : 'visible';
  const mo = clamp(1.6 - u * 3).toFixed(3);
  metas[0].style.opacity = mo; metas[1].style.opacity = mo; hint.style.opacity = mo;

  setActive(t > -0.55 ? clamp(Math.round(t), 0, N - 1) : -1);
}

function goTo(i) {
  if (!heroST) return;
  i = clamp(i, 0, N - 1);
  scrollToY(heroST.start + ((i + 1) / N) * (heroST.end - heroST.start));
}

if (!rm) {
  measureDeck();
  const heroOn = { on: true };
  heroST = ScrollTrigger.create({
    trigger: hero, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * (isMobile ? 0.5 : 0.56) * N),
    pin: true, scrub: true, anticipatePin: 1,
    onUpdate: (st) => { S.target = stepped(-1 + st.progress * N); },
    onRefresh: (st) => { measureDeck(); S.target = stepped(-1 + st.progress * N); },
    onToggle: (st) => { heroOn.on = st.isActive || st.progress === 0; },
  });
  pointer.onFrame((p) => { if (heroOn.on || window.scrollY < window.innerHeight) renderDeck(p); });

  // clic su un foglio: va a quel progetto
  let moved = 0;
  sheets.forEach((el, i) => el.addEventListener('click', () => { if (moved < 6) goTo(i); }));
  $$('.ctrl').forEach((b) => b.addEventListener('click', () => goTo((S.active < 0 ? -1 : S.active) + Number(b.dataset.dir))));

  // trascinamento col mouse: la pila si sfoglia tirandola in su o in giù (su touch basta lo scorrimento del dito)
  let drag = null;
  deck.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { y: e.clientY, s: window.scrollY }; moved = 0;
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dy));
    if (moved > 6) { deck.classList.add('is-drag'); scrollToY(clamp(drag.s - dy * 3, heroST.start, heroST.end), true); }
  });
  window.addEventListener('pointerup', () => { drag = null; deck.classList.remove('is-drag'); });
}

/* =========================================================
   2. STUDIO — blocchi pastello che si sollevano dal foglio
   ========================================================= */
if (!rm) {
  const strati = $$('.strato').map((el) => ({ el, body: $('.strato__body', el), chip: $('.strato__chip', el), l: 0 }));
  strati.forEach((s, i) => progress(s.el, (p) => { s.l = ease(p); }, { start: `top ${92 - i * 3}%`, end: `top ${50 - i * 3}%` }));
  const on = watch('.strati');
  pointer.onFrame((p) => {
    if (!on.on) return;
    const L = isMobile ? 10 : 18;
    // la luce segue il puntatore: i blocchi si staccano dalla parte opposta all'ombra
    const dx = -(0.85 + p.sx * 0.75), dy = -(0.85 + p.sy * 0.75);
    for (const s of strati) {
      const x = dx * L * s.l, y = dy * L * s.l;
      s.body.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      s.chip.style.transform = `translate3d(${(x * 0.75).toFixed(1)}px,${(y * 0.75).toFixed(1)}px,0)`;
    }
  });
}

/* =========================================================
   3. FORMATI — schede in fila, quella al centro si alza
   ========================================================= */
if (!rm) {
  const track = $('.formati__track');
  const cards = $$('.card').map((el) => ({ el, body: $('.card__body', el), thumb: $('.card__thumb', el), sh: $('.card__sh', el) }));
  let x0 = 0, x1 = 0;
  const measure = () => {
    const vw = window.innerWidth, tw = track.scrollWidth, cw = cards[0].el.offsetWidth;
    x0 = isMobile ? vw * 0.13 - cards[0].el.offsetLeft : vw * 0.5 - cw * 0.5 - cards[0].el.offsetLeft;
    x1 = Math.min(vw - tw, vw * 0.5 - cw * 0.5 - cards[cards.length - 1].el.offsetLeft);
    cards.forEach((c) => { c.cx = c.el.offsetLeft + cw / 2; });
  };
  const draw = (p) => {
    const vw = window.innerWidth, x = lerp(x0, x1, p);
    track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    for (const c of cards) {
      const k = ease(1 - clamp(Math.abs(c.cx + x - vw / 2) / (vw * (isMobile ? 0.5 : 0.3))));
      c.body.style.transform = `translate3d(${(-k * 12).toFixed(1)}px,${(-k * 22).toFixed(1)}px,0)`;
      c.thumb.style.transform = `translate3d(${(-k * 14).toFixed(1)}px,${(-k * 54).toFixed(1)}px,0) rotate(${(-k * 5).toFixed(2)}deg) scale(${(1 + k * 0.1).toFixed(3)})`;
      c.sh.style.opacity = (k > 0.02 ? 1 : 0);
    }
  };
  measure();
  ScrollTrigger.create({
    trigger: '.formati', start: 'top top', end: () => '+=' + Math.round(Math.abs(x1 - x0) * 1.15), pin: '.formati__pin', scrub: true,
    onUpdate: (st) => draw(st.progress), onRefresh: (st) => { measure(); draw(st.progress); },
  });
}

/* =========================================================
   4. METODO — il quadrato nero gira come una moneta
   ========================================================= */
const STEPS = [
  ['Ascolto', 'Una settimana di domande: a chi parli, cosa vendi, cosa non ha funzionato finora.'],
  ['Struttura', 'Mappa delle pagine e testi veri, prima di qualsiasi colore.'],
  ['Disegno', 'Prototipo navigabile: lo provi sul tuo telefono e ci dici dove inciampi.'],
  ['Codice', 'Costruzione, prove, messa online. Poi le chiavi sono tue.'],
];
if (!rm) {
  const coin = $('.coin'), floor = $('.coin__floor');
  const fa = $('.coin__face--a'), fb = $('.coin__face--b');
  const title = $('.metodo__title'), desc = $('.metodo__desc'), num = $('.metodo__num b'), ticks = $$('.metodo__ticks i');
  const C = { p: 0, step: -1, fa: -1, fb: -1 };
  const setFace = (el, i) => { el.firstElementChild.textContent = String(i + 1).padStart(2, '0'); el.lastElementChild.textContent = STEPS[i][0]; };
  const on = watch('.metodo');
  ScrollTrigger.create({ trigger: '.metodo', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 2.6), pin: '.metodo__pin', scrub: true, onUpdate: (st) => { C.p = st.progress; }, onRefresh: (st) => { C.p = st.progress; } });
  let ang = 0;
  pointer.onFrame((p) => {
    if (!on.on) return;
    const target = stepped(C.p * 3, 0.2, 0.8) * 180;
    ang += (target - ang) * 0.14;
    // la faccia nascosta cambia testo mentre non si vede
    const a = ang < 180 ? 0 : 2, b = ang < 360 ? 1 : 3;
    if (a !== C.fa) { C.fa = a; setFace(fa, a); }
    if (b !== C.fb) { C.fb = b; setFace(fb, b); }
    coin.style.transform = `rotateX(${(-p.sy * 12).toFixed(2)}deg) rotateY(${(ang + p.sx * 14).toFixed(2)}deg)`;
    floor.style.transform = `scaleX(${(Math.abs(Math.cos((ang + p.sx * 14) * Math.PI / 180)) * 0.9 + 0.1).toFixed(3)})`;
    title.style.transform = `translate3d(${(-C.p * 1.2 - p.sx * 0.8 + 1).toFixed(2)}vw,0,0)`;
    const step = clamp(Math.round(ang / 180), 0, 3);
    if (step !== C.step) {
      C.step = step;
      title.textContent = STEPS[step][0]; desc.textContent = STEPS[step][1]; num.textContent = String(step + 1).padStart(2, '0');
      ticks.forEach((t, i) => t.classList.toggle('is-on', i <= step));
      gsap.fromTo(desc, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', overwrite: true });
    }
  });
}

/* =========================================================
   5. PAROLE — pillole che seguono il puntatore (o il dito; a riposo girano da sole)
   ========================================================= */
if (!rm) {
  const sec = $('#parole');
  const pills = $$('.pill').reverse().map((el) => ({ el, x: 0, y: 0, w: 0 }));   // la prima è la testa ("tuo")
  let rect = null, init = false;
  const on = watch(sec);
  const size = () => { pills.forEach((q) => { q.w = q.el.offsetWidth; }); };
  size(); window.addEventListener('resize', size);
  pointer.onFrame((p, t) => {
    if (!on.on) return;
    rect = sec.getBoundingClientRect();
    const cx = (p.x + 1) / 2 * window.innerWidth, cy = (p.y + 1) / 2 * window.innerHeight;
    const inside = p.active && cy > rect.top && cy < rect.bottom;
    let tx, ty;
    if (inside) { tx = cx - rect.left + 16; ty = cy - rect.top + 20; }
    else { tx = rect.width * (0.5 + Math.sin(t * 0.55) * (isMobile ? 0.2 : 0.3)) - pills[0].w / 2; ty = rect.height * (0.5 + Math.cos(t * 0.8) * 0.3); }
    tx = clamp(tx, 8, rect.width - pills[0].w - 12);
    if (!init) { pills.forEach((q) => { q.x = tx; q.y = ty; }); init = true; }
    pills.forEach((q, i) => {
      const lead = pills[i - 1];
      const gx = i ? lead.x - q.w * 0.42 : tx, gy = i ? lead.y - 26 : ty;
      const k = i ? 0.17 : 0.2;
      q.x += (gx - q.x) * k; q.y += (gy - q.y) * k;
      q.el.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) rotate(${((q.x - gx) * 0.06).toFixed(2)}deg)`;
    });
  });
}

/* =========================================================
   6. ORA — il disco nero segna l'ora vera (fuso di Roma)
   ========================================================= */
{
  const ticks = $('.disc__ticks');
  for (let i = 0; i < 60; i++) {
    const el = document.createElement('i');
    el.style.transform = `rotate(${i * 6}deg)`;
    if (i % 5 === 0) el.className = 'is-q';
    ticks.appendChild(el);
  }
  const hh = $('.hand--h'), hm = $('.hand--m'), hs = $('.hand--s'), out = $('.ora__time'), state = $('.ora__state');
  const fmt = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false });
  const tick = () => {
    const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    const h = Number(parts.hour) % 24, m = Number(parts.minute), s = Number(parts.second);
    out.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    hh.style.transform = `rotate(${(h % 12) * 30 + m * 0.5}deg)`;
    hm.style.transform = `rotate(${m * 6 + s * 0.1}deg)`;
    hs.style.transform = `rotate(${s * 6}deg)`;
    const open = !/sab|dom/i.test(parts.weekday) && h >= 9 && h < 18;
    state.textContent = open ? 'Studio aperto' : 'Studio chiuso';
    state.classList.toggle('is-closed', !open);
  };
  tick(); setInterval(tick, 1000);
  if (!rm) {
    depthLayers($('.disc-wrap'), pointer, { strength: isMobile ? 9 : 12 });
    progress('#ora', (p) => { ticks.style.transform = `rotate(${(p * 90 - 45).toFixed(2)}deg)`; }, { start: 'top bottom', end: 'bottom top' });
  }
}

/* =========================================================
   7. CHIUSURA — le fasce arrivano come fogli sovrapposti
   ========================================================= */
if (!rm) {
  const pin = $('.chiusura__pin');
  const bands = $$('.fascia').slice(1).map((el) => ({ el, sh: $('.fascia__sh', el) }));
  const letters = $$('.fascia__word span');
  const starts = [0.0, 0.17, 0.34, 0.51];
  const Z = { p: 0 };
  const on = watch('.chiusura');
  ScrollTrigger.create({ trigger: '.chiusura', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 2.4), pin, scrub: true, onUpdate: (st) => { Z.p = st.progress; }, onRefresh: (st) => { Z.p = st.progress; } });
  pointer.onFrame((p) => {
    if (!on.on) return;
    const h = pin.offsetHeight;
    bands.forEach((b, i) => {
      const q = ease(span(Z.p, starts[i], starts[i] + 0.3));
      const dist = h - b.el.offsetTop + 30;
      b.el.style.transform = `translate3d(0,${((1 - q) * dist).toFixed(1)}px,0) rotateX(${((1 - q) * -32).toFixed(2)}deg)`;
      b.sh.style.transform = `scaleY(${Math.min(4, (1 - q) * 9).toFixed(3)})`;
    });
    letters.forEach((l, i) => {
      const q = 1 - Math.pow(1 - span(Z.p, 0.66 + i * 0.05, 0.86 + i * 0.05), 3);
      l.style.transform = `translate3d(${(p.sx * (6 + i * 5) * q).toFixed(1)}px,${((1 - q) * 105).toFixed(1)}%,0)`;
    });
  });
}

/* =========================================================
   Microinterazioni e avvio
   ========================================================= */
if (finePointer && !rm) {
  $$('[data-magnet]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4); });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

autoReveal();

boot([], {
  onReady: () => {
    if (rm) return;
    gsap.to(S, { intro: 1, duration: 1.5, ease: 'power2.out', delay: 0.1 });
    gsap.from('.hero__word span', { yPercent: 40, autoAlpha: 0, duration: 0.9, ease: 'power4.out', stagger: 0.07, delay: 0.1 });
    gsap.from('.hero__intro > *', { y: 24, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.7 });
  },
});
