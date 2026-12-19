// NUVOLA — Flat Depth Collection Vol. 03
// La bottiglia sta tra due parole, gira per viste generate e si rovescia; gocce e chicchi su tre piani.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, tilt, autoReveal, progress, preload, boot, customCursor,
  clamp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SVG = 'http://www.w3.org/2000/svg';
if (reducedMotion) document.documentElement.classList.add('rm');

const lenis = smoothScroll();
const pointer = createPointer({ smooth: 0.07 });
customCursor();

/* ------------------------------------------------------------------ */
/* Nav: chiara sul blu, scura su latte e giallo                        */
/* ------------------------------------------------------------------ */
const nav = $('#nav');
const setNav = (dark) => nav.classList.toggle('nav--dark', dark);
const navSecs = $$('section[data-nav]');
let lastY = 0;
function updateNav() {
  // colore: lo decide la sezione che sta sotto la barra (la colata diventa latte a fine scena)
  for (const sec of navSecs) {
    const r = sec.getBoundingClientRect();
    if (r.top <= 40 && r.bottom > 40) { setNav(sec.id === 'rovescio' ? pour.p > 0.9 : sec.dataset.nav === 'dark'); break; }
  }
  // scende con lo scroll verso l'alto, si ritira scendendo: non copre i titoli
  const y = window.scrollY;
  if (Math.abs(y - lastY) > 6) { nav.classList.toggle('nav--hide', y > lastY && y > window.innerHeight * 0.6); lastY = y; }
}
window.addEventListener('scroll', updateNav, { passive: true });

/* ------------------------------------------------------------------ */
/* Forme piatte sui piani di profondità                                */
/* ------------------------------------------------------------------ */
const C = { blud: 'var(--blu-d)', latte: 'var(--latte)', sole: 'var(--sole)', avena: 'var(--avena)', mandorla: 'var(--mandorla)', fondo: '#17249a' };
const VB = { goccia: '0 0 40 56', tondo: '0 0 40 40', schizzo: '0 0 80 60', chicco: '0 0 30 56', mandorla: '0 0 40 60' };

/** Crea una forma: [tipo, x%, y%, lato in vmin, colore, profondità, rotazione, soloDesktop] */
function fx(parent, [kind, x, y, size, color, depth, rot = 0, desktopOnly = false], i = 0) {
  if (desktopOnly && isMobile) return null;
  const el = document.createElement('span');
  el.className = 'fx';
  el.dataset.depth = depth;
  el.style.cssText = `left:${x}%;top:${y}%;width:${size}vmin;color:${color};--r:${rot}deg;--t:${6 + (i % 4)}s;--d:${-i * 0.8}s`;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', VB[kind]);
  svg.setAttribute('fill', 'currentColor');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', '#s-' + kind);
  svg.appendChild(use);
  el.appendChild(svg);
  parent.appendChild(el);
  return el;
}

const PLANES = {
  hero: {
    back: [
      ['tondo', 3, 56, 34, C.blud, -1.2], ['goccia', 80, 8, 13, C.blud, -1.6, 18], ['schizzo', 78, 60, 26, C.blud, -1, -10],
      ['tondo', 29, 10, 9, C.blud, -1.8], ['goccia', 13, 20, 8, C.blud, -1.4, -20],
    ],
    mid: [
      ['goccia', 40.5, 74, 3.2, C.sole, 1.4, 24], ['goccia', 43, 81, 2.2, C.sole, 1.8, 10], ['goccia', 62, 17, 2.8, C.sole, 1.2, -16, true],
      ['goccia', 22, 72, 3, C.latte, 1.6, -12, true], ['goccia', 73, 73, 3.6, C.latte, 1.3, 14, true], ['tondo', 91, 36, 2.4, C.latte, 1.9],
    ],
    front: [
      ['goccia', 5, 23, 12, C.latte, 3.6, -14], ['goccia', 87, 55, 9.5, C.sole, 4.2, 16], ['schizzo', -7, 58, 17, C.latte, 3, 12, true],
    ],
  },
  rovescio: {
    back: [['tondo', 70, 60, 30, C.blud, -1.4], ['goccia', 8, 10, 14, C.blud, -1.8, -14], ['schizzo', 16, 66, 22, C.blud, -1.1, 8, true]],
    front: [['goccia', 3, 9, 11, C.latte, 3.4, -16], ['goccia', 89, 12, 8.5, C.sole, 4, 14], ['goccia', 60, 84, 8, C.latte, 3.8, 8, true]],
  },
  finale: {
    back: [['tondo', 60, 4, 36, C.blud, -1.3], ['goccia', 6, 52, 16, C.blud, -1.7, -12], ['schizzo', 82, 44, 20, C.blud, -1, 10]],
    front: [['goccia', 5, 33, 10, C.sole, 3.8, -12], ['goccia', 88, 27, 12, C.latte, 3.2, 14]],
  },
};
for (const [id, planes] of Object.entries(PLANES)) {
  const sec = document.getElementById(id);
  for (const [name, items] of Object.entries(planes)) {
    const host = $(`[data-plane="${name}"]`, sec);
    items.forEach((it, i) => fx(host, it, i));
  }
}

/* ------------------------------------------------------------------ */
/* Parole che colano: caratteri + colature SVG agganciate alle lettere */
/* ------------------------------------------------------------------ */
// [indice lettera, posizione orizzontale nella lettera 0..1, lunghezza in em, goccia che cade]
const DRIPS = {
  Bevi: [[0, 0.3, 0.6, true], [1, 0.52, 0.3], [3, 0.5, 0.46]],
  nuvole: [[0, 0.24, 0.44], [2, 0.5, 0.28], [4, 0.5, 0.64, true], [5, 0.56, 0.34]],
  nuvola: [[0, 0.24, 0.48], [1, 0.62, 0.3], [3, 0.5, 0.36, true], [4, 0.5, 0.62], [5, 0.7, 0.4]],
};
function buildWord(el) {
  const text = el.dataset.word;
  const chars = [...text].map((ch) => { const s = document.createElement('span'); s.className = 'hc'; s.textContent = ch; el.appendChild(s); return s; });
  const probe = document.createElement('i');
  probe.className = 'probe';
  el.appendChild(probe);
  const drips = (DRIPS[text] || []).map(([ci, xf, len, falls], i) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'drip');
    svg.setAttribute('viewBox', '0 0 24 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    const use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', '#s-colata');
    svg.appendChild(use);
    el.insertBefore(svg, el.firstChild);
    let drop = null;
    if (falls) { drop = document.createElement('i'); drop.className = 'goccia-cade'; drop.style.setProperty('--d', `${1.2 + i * 1.1}s`); el.appendChild(drop); }
    return { svg, drop, ci, xf, len, i };
  });
  const w = { el, chars, probe, drips, k: reducedMotion ? 1 : 0 };
  w.layout = () => {
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const base = probe.offsetTop;
    for (const d of drips) {
      const c = chars[d.ci];
      const dw = fs * 0.15, dh = fs * d.len;
      const left = c.offsetLeft + c.offsetWidth * d.xf - dw / 2, top = base - fs * 0.17;
      d.svg.style.cssText = `width:${dw.toFixed(1)}px;height:${dh.toFixed(1)}px;left:${left.toFixed(1)}px;top:${top.toFixed(1)}px`;
      if (d.drop) { d.drop.style.left = (left + dw / 2 - fs * 0.045).toFixed(1) + 'px'; d.drop.style.top = (top + dh * 0.96).toFixed(1) + 'px'; }
    }
  };
  w.render = (t) => {
    for (const d of drips) {
      const breath = reducedMotion ? 0 : Math.sin(t * 1.1 + d.i * 1.7) * 0.05;
      d.svg.style.transform = `scaleY(${Math.max(0, w.k * (1 + breath)).toFixed(3)})`;
    }
  };
  return w;
}
const words = Object.fromEntries($$('[data-word]').map((el) => [el.dataset.word, buildWord(el)]));
const layoutWords = () => Object.values(words).forEach((w) => w.layout());

/* ------------------------------------------------------------------ */
/* Bottiglia a viste: 4 immagini generate (0, 60, 120, 180 gradi) più   */
/* due specchiate (240, 300) fanno un giro completo                    */
/* ------------------------------------------------------------------ */
const VIEWS = [['b0', false], ['b60', false], ['b120', false], ['b180', false], ['b120', true], ['b60', true]];
function makeBottle(host) {
  const split = host.dataset.bottle === 'split';
  let cap = null;
  const frames = VIEWS.map(([name, flip], k) => {
    const fr = document.createElement('span');
    fr.className = 'fr' + (flip ? ' flip' : '');
    const add = (src, cls) => { const im = new Image(); im.src = `media/${src}.webp`; im.alt = ''; im.draggable = false; if (cls) im.className = cls; fr.appendChild(im); return im; };
    if (k === 0 && split) { add('b0-body'); cap = add('b0-cap', 'cap'); } else add(name);
    host.appendChild(fr);
    return { fr, o: -1, z: -1 };
  });
  const b = { host, cap, angle: 0 };
  b.set = (deg) => {
    b.angle = deg;
    const a = ((deg % 360) + 360) % 360, s = a / 60, i = Math.floor(s) % 6, f = s - Math.floor(s), j = (i + 1) % 6;
    const t = ease(span(f, 0.22, 0.78));
    frames.forEach((fm, k) => {
      const o = k === i ? 1 : k === j ? +t.toFixed(3) : 0, z = k === j ? 2 : 1;
      if (fm.o !== o) { fm.fr.style.opacity = o; fm.o = o; }
      if (fm.z !== z) { fm.fr.style.zIndex = z; fm.z = z; }
    });
    host.style.transform = `scaleX(${(1 - 0.07 * Math.sin(Math.PI * f)).toFixed(4)})`; // si stringe a metà del passo: sembra girare
  };
  b.set(0);
  return b;
}

/* ------------------------------------------------------------------ */
/* Visibilità delle sezioni (si aggiorna solo ciò che si vede)         */
/* ------------------------------------------------------------------ */
const visible = new Set();
const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id))), { rootMargin: '10% 0px' });
$$('main section[id]').forEach((s) => io.observe(s));
const depthEls = $$('main section[id]').map((sec) => ({ id: sec.id, els: $$('[data-depth]', sec).filter((el) => !el.closest('.rain')).map((el) => ({ el, d: parseFloat(el.dataset.depth) || 0 })) }));
const K = isMobile ? 0.55 : 1;

/* ------------------------------------------------------------------ */
/* 1. HERO                                                             */
/* ------------------------------------------------------------------ */
const heroBottle = makeBottle($('#heroBottle [data-bottle]'));
const hero = { p: 0, spin: 0, drag: 0, intro: reducedMotion ? 1 : 0 };
progress('#hero', (p) => { hero.p = p; }, { start: 'top top', end: 'bottom top' });
{
  const btn = $('.hero__bottle-btn');
  let down = null, moved = false;
  btn.style.touchAction = 'pan-y';
  btn.addEventListener('pointerdown', (e) => { down = { x: e.clientX, a: hero.drag }; moved = false; });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 6) moved = true;
    if (moved) hero.drag = down.a + dx * 0.9;
  }, { passive: true });
  const up = () => { down = null; };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  btn.addEventListener('click', () => {
    if (moved) { moved = false; return; }
    gsap.to(hero, { spin: hero.spin + 360, duration: reducedMotion ? 0.01 : 1.5, ease: 'power3.inOut', overwrite: true });
  });
}

/* ------------------------------------------------------------------ */
/* 2. ROVESCIAMENTO (pinned, scrub)                                    */
/* ------------------------------------------------------------------ */
const pour = {
  p: 0, sec: $('#rovescio'), box: $('#pourBottle'), bottle: makeBottle($('#pourBottle [data-bottle]')), stream: $('#stream'), pool: $('#pool'),
  end: $('#poolText'), go: $('.rovescio__go'), deg: $('#deg'), back: $('.rovescio__back span'), claims: $$('.claim'),
  planeB: $('#rovescio [data-plane="back"]'), planeF: $('#rovescio [data-plane="front"]'), geo: null, lastDeg: -1,
};
function measurePour() {
  const vw = pour.sec.clientWidth, vh = $('.rovescio__stage').clientHeight, H = pour.box.offsetHeight;
  const D = Math.hypot(vw / 2, vh) * 2.1;
  pour.pool.style.cssText = `width:${D}px;height:${D}px;margin:${-D / 2}px 0 0 ${-D / 2}px`;
  pour.geo = { vw, vh, H, cx: pour.box.offsetLeft + pour.box.offsetWidth / 2, cy: pour.box.offsetTop + H / 2 };
}
const CLAIM_WIN = [[0.03, 0.19], [0.21, 0.37], [0.39, 0.55]];
function renderPour() {
  const g = pour.geo; if (!g) return;
  const P = pour.p;
  const t = ease(span(P, 0.6, 0.8));                       // rovesciamento
  const angle = 360 * span(P, 0, 0.57) + pointer.sx * 24 * (1 - span(P, 0.5, 0.57)); // a fine giro resta la vista frontale (quella col tappo separato)
  pour.bottle.set(angle);
  const shown = Math.round(clamp(360 * span(P, 0, 0.57), 0, 360));
  if (shown !== pour.lastDeg) { pour.deg.textContent = shown; pour.lastDeg = shown; }

  const rot = t * 150 + pointer.sx * 3 * (1 - t);
  const x = -t * g.H * 0.26 + pointer.sx * 16 * (1 - t), y = -t * g.vh * (isMobile ? 0.07 : 0.2) + pointer.sy * 8 * (1 - t);
  pour.box.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;

  // il tappo salta lungo l'asse della bottiglia
  const c = ease(span(P, 0.6, 0.71));
  pour.bottle.cap.style.transform = `translate3d(${(c * g.H * 0.3).toFixed(1)}px, ${(-c * g.H * 0.55).toFixed(1)}px, 0) rotate(${(c * 260).toFixed(1)}deg)`;
  pour.bottle.cap.style.opacity = (1 - span(P, 0.69, 0.74)).toFixed(3);

  // getto: parte dalla bocca (in cima alla bottiglia, ruotata intorno al centro) e cade dritto
  const th = (rot * Math.PI) / 180, r = g.H * 0.44;
  const mx = g.cx + x + r * Math.sin(th), my = g.cy + y - r * Math.cos(th);
  const s = Math.pow(span(P, 0.73, 0.85), 1.6);
  pour.stream.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) scaleY(${(s * (g.vh - my + 30) / g.vh).toFixed(4)})`;

  // la pozza sale dal bordo basso come un cerchio pieno e diventa il fondo della scena dopo
  const q = ease(span(P, 0.8, 0.965));
  pour.pool.style.transform = `scale(${q.toFixed(4)})`;
  const e = span(P, 0.9, 0.975);
  pour.end.style.opacity = e.toFixed(3);
  pour.end.style.transform = `translate3d(0, ${((1 - ease(e)) * 40).toFixed(1)}px, 0)`;

  pour.claims.forEach((el, k) => {
    const [a, b] = CLAIM_WIN[k];
    const inn = ease(span(P, a, a + 0.04)), out = ease(span(P, b - 0.04, b));
    el.style.opacity = (inn * (1 - out)).toFixed(3);
    el.style.transform = `translate3d(0, ${((1 - inn) * 44 - out * 44).toFixed(1)}px, 0)`;
  });
  const gi = ease(span(P, 0.57, 0.61)), gout = ease(span(P, 0.68, 0.73));
  pour.go.style.opacity = (gi * (1 - gout)).toFixed(3);
  pour.go.style.transform = `translate3d(0, ${((1 - gi) * 30).toFixed(1)}px, 0)`;

  pour.back.style.transform = `translate3d(${(-P * g.vw * 0.7).toFixed(1)}px, 0, 0)`;
  pour.planeB.style.transform = `translate3d(0, ${(P * 50).toFixed(1)}px, 0)`;
  pour.planeF.style.transform = `translate3d(0, ${((0.4 - P) * g.vh * 0.5).toFixed(1)}px, 0)`;
}
let pourST = null;
if (!reducedMotion) {
  pourST = progress('#rovescio', (p) => { pour.p = p; }, { start: 'top top', end: '+=360%', pin: true, anticipatePin: 1 });
}

/* ------------------------------------------------------------------ */
/* 3. GAMMA: il prodotto sborda dalla card e si alza                   */
/* ------------------------------------------------------------------ */
const cards = $$('.card');
cards.forEach((card) => {
  if (finePointer) tilt(card, { max: 7 });
  card.addEventListener('click', () => {
    const on = !card.classList.contains('is-up');
    cards.forEach((c) => { c.classList.remove('is-up'); c.setAttribute('aria-pressed', 'false'); });
    card.classList.toggle('is-up', on);
    card.setAttribute('aria-pressed', String(on));
  });
});
if (!reducedMotion) {
  gsap.from(cards, { y: 90, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.4)', stagger: 0.09, scrollTrigger: { trigger: '.cards', start: 'top 82%' } });
  gsap.from('.card__obj', { yPercent: 40, duration: 1.1, ease: 'back.out(1.8)', stagger: 0.09, scrollTrigger: { trigger: '.cards', start: 'top 82%' } });
}

/* ------------------------------------------------------------------ */
/* 4. INGREDIENTI: pioggia di chicchi e mandorle su tre piani          */
/* ------------------------------------------------------------------ */
const rain = { p: 0.5, items: [] };
{
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const layers = [
    { name: 'back', n: isMobile ? 9 : 16, size: [3, 6], speed: 0.28, depth: -1.2, kinds: [['chicco', C.fondo], ['mandorla', C.fondo], ['goccia', C.fondo]], xs: () => rnd() * 96 },
    { name: 'mid', n: isMobile ? 7 : 12, size: [5, 8.5], speed: 0.75, depth: 1.4, kinds: [['chicco', C.avena], ['mandorla', C.mandorla], ['chicco', C.avena], ['goccia', C.sole]], xs: () => rnd() * 94 },
    { name: 'front', n: isMobile ? 4 : 7, size: [11, 17], speed: 1.55, depth: 3.6, kinds: [['chicco', C.avena], ['mandorla', C.mandorla], ['goccia', C.latte]], xs: (i) => (i % 2 ? 78 + rnd() * 16 : -3 + rnd() * 16) },
  ];
  for (const L of layers) {
    const host = $(`[data-rain="${L.name}"]`);
    for (let i = 0; i < L.n; i++) {
      const [kind, color] = pick(L.kinds);
      const size = L.size[0] + rnd() * (L.size[1] - L.size[0]);
      const rot = Math.round(rnd() * 360);
      const el = fx(host, [kind, L.xs(i), ((i + rnd() * 0.8) / L.n) * 100, size * (kind === 'goccia' ? 0.6 : 1), color, L.depth, rot]);
      if (L.name === 'back') el.style.setProperty('--riga', 'var(--notte)');
      rain.items.push({ el, svg: el.firstChild, speed: L.speed * (0.8 + rnd() * 0.4), depth: L.depth, rot, spin: (rnd() - 0.5) * 240 });
    }
  }
  progress('#ingredienti', (p) => { rain.p = p; }, { start: 'top bottom', end: 'bottom top' });
}
function renderRain() {
  const vh = window.innerHeight, p = reducedMotion ? 0.5 : rain.p;
  for (const it of rain.items) {
    const y = (p - 0.5) * it.speed * vh * 1.5 + pointer.sy * it.depth * 26 * K;
    const x = pointer.sx * it.depth * 26 * K;
    it.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    it.svg.style.transform = `rotate(${(it.rot + (p - 0.5) * it.spin * it.speed).toFixed(1)}deg)`;
  }
}

/* ------------------------------------------------------------------ */
/* 5. COME SI USA: agita, versa, monta                                 */
/* ------------------------------------------------------------------ */
const uso = { p: 0, bottle: $('#usoBottle'), stream: $('#usoStream'), foam: $('#usoFoam'), cup: $('.uso__cup'), geo: null };
function measureUso() {
  const b = uso.bottle, H = b.offsetHeight;
  uso.geo = { H, cx: b.offsetLeft + b.offsetWidth / 2, cy: b.offsetTop + H / 2, cupTop: uso.cup.getBoundingClientRect().top - $('.uso__scene').getBoundingClientRect().top };
}
progress('#uso', (p) => { uso.p = p; }, { start: 'top top', end: 'bottom bottom' });
function renderUso(time) {
  const g = uso.geo; if (!g) return;
  const p = reducedMotion ? 0 : uso.p;
  const shakeAmt = span(p, 0.02, 0.08) * (1 - span(p, 0.26, 0.34));
  const shake = Math.sin(p * 190) * 15 * shakeAmt;
  const tip = ease(span(p, 0.36, 0.5)) - ease(span(p, 0.68, 0.8));
  const rot = shake - 112 * tip;
  const lift = shakeAmt * Math.abs(Math.sin(p * 190)) * -g.H * 0.04;
  uso.bottle.style.transform = `translate3d(${(pointer.sx * 10).toFixed(1)}px, ${lift.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
  const th = (rot * Math.PI) / 180, r = g.H * 0.45;
  const mx = g.cx + r * Math.sin(th) + pointer.sx * 10, my = g.cy - r * Math.cos(th);
  const len = Math.max(10, g.cupTop + g.H * 0.06 - my);
  const s = span(p, 0.47, 0.54) * (1 - span(p, 0.64, 0.7));
  uso.stream.style.height = len.toFixed(0) + 'px';
  uso.stream.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) scaleY(${s.toFixed(3)})`;
  uso.stream.style.opacity = s > 0.01 ? 1 : 0;
  const f = span(p, 0.72, 0.9);
  const pop = f <= 0 ? 0 : 1 + Math.sin(f * Math.PI) * 0.22 * (1 - f) - (1 - f) * (1 - f);
  const wob = reducedMotion ? 0 : Math.sin(time * 2) * 0.02 * f;
  uso.foam.style.transform = `scale(${Math.max(0, pop + wob).toFixed(3)})`;
}

/* ------------------------------------------------------------------ */
/* 6. FINALE: i prodotti salgono dal bordo                             */
/* ------------------------------------------------------------------ */
const fin = { p: reducedMotion ? 1 : 0, shelf: $$('.shelf') };
if (!reducedMotion) {
  progress('#finale', (p) => { fin.p = p; }, { start: 'top 75%', end: 'bottom bottom' });
  gsap.from(words.nuvola.chars, { yPercent: 90, rotation: () => gsap.utils.random(-14, 14), autoAlpha: 0, duration: 0.9, ease: 'back.out(1.6)', stagger: 0.06, scrollTrigger: { trigger: '.finale__word', start: 'top 85%' } });
}
function renderFinale() {
  const vh = window.innerHeight;
  fin.shelf.forEach((el, i) => {
    const k = 1 - ease(span(fin.p, 0.25 + i * 0.08, 0.72 + i * 0.08));
    el.style.setProperty('--rise', (k * vh * 0.7).toFixed(1) + 'px');
  });
  words.nuvola.k = reducedMotion ? 1 : span(fin.p, 0.3, 0.95) * 1.25;
}

/* ------------------------------------------------------------------ */
/* Ciclo di disegno                                                    */
/* ------------------------------------------------------------------ */
pointer.onFrame((p, t) => {
  for (const g of depthEls) {
    if (!visible.has(g.id)) continue;
    for (const { el, d } of g.els) {
      el.style.setProperty('--dx', (p.sx * d * 26 * K).toFixed(1) + 'px');
      el.style.setProperty('--dy', (p.sy * d * 26 * K).toFixed(1) + 'px');
    }
  }
  if (visible.has('hero')) {
    const sway = p.sx * (finePointer ? 58 : 105);
    heroBottle.set(sway - 48 + hero.spin + hero.drag + hero.p * 168);
    words.Bevi.k = words.nuvole.k = hero.intro * (1 + hero.p * 0.9);
    words.Bevi.render(t); words.nuvole.render(t);
  }
  if (visible.has('rovescio') && !reducedMotion) renderPour();
  if (visible.has('ingredienti')) renderRain();
  if (visible.has('uso')) renderUso(t);
  if (visible.has('finale')) { renderFinale(); words.nuvola.render(t); }
});

/* ------------------------------------------------------------------ */
/* Microinterazioni: pulsanti magnetici                                */
/* ------------------------------------------------------------------ */
if (finePointer && !reducedMotion) {
  $$('[data-magnet]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.45); }, { passive: true });
    el.addEventListener('pointerleave', () => { gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)', overwrite: true }); });
  });
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
function measure() { layoutWords(); measurePour(); measureUso(); }
ScrollTrigger.addEventListener('refresh', measure);
window.addEventListener('resize', measure);
autoReveal();

function intro() {
  measure();
  if (reducedMotion) return;
  const tl = gsap.timeline({ defaults: { ease: 'back.out(1.7)' } });
  tl.from([...words.Bevi.chars, ...words.nuvole.chars], { yPercent: 120, rotation: () => gsap.utils.random(-18, 18), autoAlpha: 0, duration: 0.85, stagger: 0.045 }, 0.1)
    .from('#heroBottle', { y: () => -window.innerHeight, rotation: -50, duration: 1.1, ease: 'back.out(1.2)' }, 0.2)
    .fromTo(hero, { spin: -360 }, { spin: 0, duration: 1.5, ease: 'power3.out' }, 0.2)
    .from('.bollino', { scale: 0, duration: 0.6, clearProps: 'transform' }, 1.05)
    .to(hero, { intro: 1, duration: 1.4, ease: 'elastic.out(1, 0.55)' }, 0.75)
    .from('#hero .fx', { autoAlpha: 0, duration: 0.5, stagger: 0.04, ease: 'power2.out' }, 0.5)
    .from('.hero__lead', { autoAlpha: 0, y: 24, duration: 0.7, ease: 'power3.out' }, 1.0)
    .from('.hero__cta', { autoAlpha: 0, scale: 0.6, duration: 0.6 }, 1.1)
    .from('.hero__hint', { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 1.3);
}

updateNav();
boot(['b0', 'b60', 'b120', 'b180', 'b0-body', 'b0-cap'].map((n) => preload(`media/${n}.webp`)), { onReady: intro });
if (lenis && location.hash) lenis.scrollTo(location.hash, { immediate: true });
