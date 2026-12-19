// TONDO — la poltrona dentro la parola.
// Piani: lettere dietro / ombra piena sul pannello / poltrona che sborda dalla cornice / lettere davanti / scheda.
// La poltrona gira per viste: 5 immagini generate (0°, 45°, 90°, 135°, 180°) + 3 specchiate = 8 fotogrammi.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, tilt, autoReveal, progress, preload, boot, customCursor,
  clamp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ———————————————————————————— fotogrammi della poltrona ————————————————————————————
const VIEWS = [
  { src: 'media/v0.webp', flip: false, label: 'vista frontale' },
  { src: 'media/v45.webp', flip: false, label: 'tre quarti' },
  { src: 'media/v90.webp', flip: false, label: 'fianco' },
  { src: 'media/v135.webp', flip: false, label: 'tre quarti da dietro' },
  { src: 'media/v180.webp', flip: false, label: 'retro' },
  { src: 'media/v135.webp', flip: true, label: 'tre quarti da dietro, altro lato' },
  { src: 'media/v90.webp', flip: true, label: 'altro fianco' },
  { src: 'media/v45.webp', flip: true, label: 'tre quarti, altro lato' },
];
const N = VIEWS.length;
const chair = $('#chair');
const framesEl = $('#chairFrames');
const shadow = $('#chairShadow');
const spots = $('#spots');
const degEl = $('#deg');

const frameEls = VIEWS.map((v) => {
  const d = document.createElement('div');
  d.className = 'cf' + (v.flip ? ' cf--flip' : '');
  d.innerHTML = `<span class="tinted" style="--img:url(${v.src})"><img src="${v.src}" alt="" width="1040" height="900" draggable="false"><i></i></span>`;
  framesEl.appendChild(d);
  return d;
});

let scrollFrame = 0, userFrame = 0, current = -1;
function showFrame(pulse = true) {
  const i = (((scrollFrame + userFrame) % N) + N) % N;
  if (i === current) return;
  const dir = current < 0 ? 0 : 1;
  current = i;
  frameEls.forEach((el, k) => el.classList.toggle('is-on', k === i));
  shadow.style.setProperty('--img', `url(${VIEWS[i].src})`);
  shadow.classList.toggle('is-flip', VIEWS[i].flip);
  spots.classList.toggle('is-off', i !== 0);
  if (i !== 0) closeTips();
  const deg = i * 45;
  if (degEl) degEl.textContent = String(deg).padStart(3, '0');
  chair.setAttribute('aria-valuenow', deg);
  chair.setAttribute('aria-valuetext', VIEWS[i].label);
  // piccolo "respiro" a ogni scatto: lo scambio di vista sembra voluto, non un salto
  if (pulse && dir && !reducedMotion) gsap.fromTo(framesEl, { scaleX: 0.955, scaleY: 1.03 }, { scaleX: 1, scaleY: 1, duration: 0.4, ease: 'back.out(3)', overwrite: true });
}
const turn = (n) => { userFrame += n; showFrame(); };

// trascinamento orizzontale (mouse e dito): ogni ~1/7 della larghezza è una vista
{
  let startX = 0, startFrame = 0, dragging = false;
  chair.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.spot')) return;
    dragging = true; startX = e.clientX; startFrame = userFrame;
    chair.setPointerCapture(e.pointerId);
  });
  chair.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const step = chair.offsetWidth / 7;
    const n = startFrame + Math.round((e.clientX - startX) / step);
    if (n !== userFrame) { userFrame = n; showFrame(); }
  });
  const stop = () => { dragging = false; };
  chair.addEventListener('pointerup', stop);
  chair.addEventListener('pointercancel', stop);
  chair.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); turn(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); turn(-1); }
  });
  $$('[data-turn]').forEach((b) => b.addEventListener('click', () => turn(+b.dataset.turn)));
}

// punti sulla poltrona
function closeTips() { $$('.spot').forEach((s) => s.setAttribute('aria-expanded', 'false')); }
$$('.spot').forEach((s) => s.addEventListener('click', () => {
  const open = s.getAttribute('aria-expanded') === 'true';
  closeTips();
  s.setAttribute('aria-expanded', String(!open));
}));

// ———————————————————————————— colore: ridipinge pannello, lettere e sedute ————————————————————————————
function setColor(name) {
  document.body.dataset.color = name;
  $$('[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === name)));
}
$$('[data-set]').forEach((b) => b.addEventListener('click', () => {
  setColor(b.dataset.set);
  if (!reducedMotion) gsap.fromTo(framesEl, { scaleX: 1.06, scaleY: 0.94 }, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)', overwrite: true });
}));

// ———————————————————————————— puntatore e piani ————————————————————————————
const pointer = createPointer({ smooth: 0.07 });
depthLayers(document, pointer, { strength: 26 });
customCursor();

// la poltrona è il piano che si muove di più; l'ombra va dalla parte opposta (più è staccata, più l'ombra scappa)
const hero = { scale: 1, lift: 0 };
const endChair = $('#endChair'), endShadow = $('#endShadow');
const km = isMobile ? 0.5 : 1;
pointer.onFrame((p) => {
  const x = p.sx * 46 * km, y = p.sy * 30 * km;
  chair.style.transform = `translate3d(${x.toFixed(2)}px, ${(y - hero.lift).toFixed(2)}px, 0) scale(${hero.scale.toFixed(4)})`;
  const o = (26 + hero.lift * 0.5) * (isMobile ? 0.6 : 1);
  shadow.style.transform = `translate3d(${(o - x * 0.55).toFixed(2)}px, ${(o * 0.8 - y * 0.55).toFixed(2)}px, 0) scale(${hero.scale.toFixed(4)})`;
  if (endChair.dataset.in) {
    endChair.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    endShadow.style.transform = `translate3d(${(o - x * 0.55).toFixed(2)}px, ${(o * 0.8 - y * 0.55).toFixed(2)}px, 0)`;
  }
});

// pulsanti magnetici (solo mouse)
if (finePointer && !reducedMotion) {
  $$('[data-magnet]').forEach((b) => {
    const inner = b.firstElementChild;
    const xTo = gsap.quickTo(inner, 'x', { duration: 0.4, ease: 'power3' }), yTo = gsap.quickTo(inner, 'y', { duration: 0.4, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

// ———————————————————————————— scene ————————————————————————————
function scenes() {
  // 1. hero pinned: lo scroll fa un giro completo
  const wBack = $('.hero .word--back'), wFront = $('.hero .word--front');
  progress('#hero', (p) => {
    scrollFrame = Math.min(N, Math.floor(p * (N + 0.6)));
    showFrame();
    const s = Math.sin(Math.PI * clamp(p));
    hero.scale = 1 + 0.07 * s;
    hero.lift = 18 * s;
    gsap.set(wBack, { y: -22 * s });
    gsap.set(wFront, { y: 14 * s });
  }, { pin: '.hero__stage', start: 'top top', end: () => '+=' + innerHeight * 2.4 });

  // 2. idea: il pouf attraversa le righe
  const obj = $('.idea__obj');
  progress('.idea__lines', (p) => {
    const e = p * 2 - 1;
    gsap.set(obj, { xPercent: -e * (isMobile ? 34 : 62), yPercent: 8 + e * 16, rotation: -e * 14 });
    gsap.set(obj.querySelector('.hardshadow'), { x: 30 - e * 16, y: 26 });
  }, { start: 'top bottom', end: 'bottom top' });

  // 3. modelli: i fogli scorrono di lato, le sedute corrono di più e la loro ombra resta sul foglio
  const track = $('#track'), bar = $('#trackBar');
  const models = $$('.model').map((m) => {
    const o = $('.model__obj', m), sheet = $('.model__sheet', m);
    const sh = document.createElement('div');
    sh.className = o.className; sh.setAttribute('aria-hidden', 'true');
    const im = $('img', o); sh.style.aspectRatio = `${im.getAttribute('width')} / ${im.getAttribute('height')}`;
    sh.appendChild($('.hardshadow', o));
    sheet.prepend(sh);
    return { m, o, sh, speed: parseFloat(o.dataset.speed) || 1 };
  });
  progress('#modelli', (p) => {
    const max = Math.max(0, track.scrollWidth - innerWidth);
    const x = -max * p;
    gsap.set(track, { x });
    gsap.set(bar, { scaleX: 0.1 + 0.9 * p });
    for (const it of models) {
      const c = (it.m.offsetLeft + x + it.m.offsetWidth / 2 - innerWidth / 2) / innerWidth; // -1..1 rispetto al centro
      const ox = c * (isMobile ? 46 : 150) * it.speed, rot = c * 7, oy = Math.abs(c) * 20;
      gsap.set(it.o, { x: ox, y: oy, rotation: rot });
      gsap.set(it.sh, { x: ox * 0.72, y: oy, rotation: rot });
    }
  }, { pin: '.models__pin', end: () => '+=' + innerHeight * 2.2 });

  // 4. materiali: il cuscino visto dall'alto si inclina e gli strati si staccano
  const stack = $('#stack'), sheets = $$('.sheet', stack).reverse(); // 1 (sopra) … 4 (sotto)
  const items = $$('#layerList li');
  progress('#materiali', (p) => {
    const a = ease(span(p, 0.02, 0.4)), g = ease(span(p, 0.18, 0.86));
    const gap = (isMobile ? 46 : 92) * g;
    stack.style.transform = `translateY(${(isMobile ? 6 : 10) * g}%) rotateX(${(62 * a).toFixed(2)}deg) rotateZ(${(-34 * a).toFixed(2)}deg)`;
    sheets.forEach((s, i) => { s.style.transform = `translateZ(${((3 - i) * gap).toFixed(1)}px)`; });
    stack.style.setProperty('--shx', (26 * g).toFixed(1) + 'px');
    stack.style.setProperty('--shy', (34 * g).toFixed(1) + 'px');
    const k = Math.min(3, Math.floor(span(p, 0.12, 0.95) * 4));
    items.forEach((li, i) => li.classList.toggle('is-on', p > 0.1 ? i === k : i === 0));
  }, { pin: '.layers__pin', end: () => '+=' + innerHeight * 2 });

  // 5. misure: il foglio si corica, le quote si tracciano, la poltrona si alza in piedi
  const plan = $('#plan'), pc = $('#planChair'), pcImg = $('.tinted', pc), pcSh = $('.hardshadow', pc);
  const dims = $$('.dimline', plan);
  progress('#misure', (p) => {
    const pan = isMobile ? ease(span(p, 0.06, 0.42)) : 0;
    const t = ease(span(p, isMobile ? 0.44 : 0.12, 0.88));
    const rx = 58 * t;
    plan.style.transform = `translateX(${(-pan * 96).toFixed(2)}vw) rotateX(${rx.toFixed(2)}deg) scale(${(1 - 0.06 * t).toFixed(3)})`;
    pcImg.style.transform = `rotateX(${(-rx).toFixed(2)}deg)`;
    pcImg.style.transformOrigin = '50% 98%';
    pcSh.style.transform = `translate3d(${(4 + 30 * t).toFixed(1)}px, ${(2 - 8 * t).toFixed(1)}px, 0) scaleY(${(1 - 0.25 * t).toFixed(3)}) skewX(${(-18 * t).toFixed(1)}deg)`;
    pcSh.style.opacity = t > 0.02 ? 1 : 0;
    const d = span(p, 0, 0.3);
    dims.forEach((el, i) => { el.style.transform = `scale(${ease(span(d, i * 0.12, i * 0.12 + 0.5)).toFixed(3)})`; });
  }, { pin: '.sizes__pin', end: () => '+=' + innerHeight * 1.8 });

  // 6. colori: i tondi si inclinano verso il puntatore
  if (finePointer) $$('.disc').forEach((d) => tilt(d, { max: 14 }));
  if (!reducedMotion) gsap.from('.disc', { y: 120, scale: 0.6, duration: 0.9, ease: 'back.out(1.6)', stagger: 0.12, scrollTrigger: { trigger: '.colors__row', start: 'top 82%' } });

  // 7. finale: la poltrona cade dentro la parola
  const land = () => {
    if (endChair.dataset.in) return;
    if (reducedMotion) { endChair.dataset.in = '1'; return; }
    const tl = gsap.timeline({ onComplete: () => { endChair.dataset.in = '1'; } });
    tl.fromTo(endChair, { y: -innerHeight, rotation: -18, autoAlpha: 1 }, { y: 0, rotation: 0, duration: 0.75, ease: 'power2.in' })
      .fromTo(endShadow, { x: 160, y: 130, autoAlpha: 0 }, { x: 16, y: 12, autoAlpha: 1, duration: 0.75, ease: 'power2.in' }, 0)
      .to(endChair, { scaleY: 0.86, scaleX: 1.08, transformOrigin: '50% 100%', duration: 0.12, ease: 'power1.out' })
      .to(endChair, { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)' })
      .fromTo('.end .word--front .word__in, .end .word--back .word__in', { scale: 1 }, { scale: 1.03, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.out' }, 0.75);
  };
  if (!reducedMotion) gsap.set(endChair, { autoAlpha: 0 });
  ScrollTrigger.create({ trigger: '#finale', start: 'top 45%', onEnter: land, onEnterBack: land });
}

// ———————————————————————————— avvio ————————————————————————————
smoothScroll();
autoReveal();
showFrame(false);
scenes();

function intro() {
  if (reducedMotion) return;
  const tl = gsap.timeline();
  tl.from('.hero .word--back .word__in', { yPercent: 70, duration: 1, ease: 'power4.out' }, 0)
    .from('.hero .word--front .word__in', { yPercent: 70, duration: 1, ease: 'power4.out' }, 0)
    .from('.chairbox--main, .chairbox--shadow', { yPercent: 120, duration: 0.9, ease: 'back.out(1.5)' }, 0.15)
    .from('.hero .pill, .hero__copy > *, .swatches, .card, .turn, .down', { autoAlpha: 0, y: 18, duration: 0.6, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }, 0.7);
  // un giro veloce su se stessa: si capisce subito che gira
  const spin = { f: 0 };
  tl.to(spin, { f: N, duration: 1.15, ease: 'power2.inOut', onUpdate: () => { userFrame = Math.round(spin.f); showFrame(false); }, onComplete: () => { userFrame = 0; showFrame(false); } }, 0.35);
}

boot(VIEWS.slice(0, 5).map((v) => preload(v.src)), { onReady: intro });
