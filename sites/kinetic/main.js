// KINETIC — landing tipografica. Vocabolario di movimento unico e ripetuto:
// righe che salgono dalla maschera con un rimbalzo, pillole che spuntano, tratti che si disegnano,
// lettere che si accendono e si assestano, molle al rilascio. Nessun WebGL.
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(pointer: fine)').matches;
const narrow = window.matchMedia('(max-width: 860px)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rnd = gsap.utils.random;

/* ---------- modulo dimostrativo ---------- */
const form = $('[data-demo-form]');
form.addEventListener('submit', (e) => { e.preventDefault(); $('.form__ok', form).hidden = false; });

/* ---------- scroll fluido ---------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(t, { offset: 0, duration: 1.4 }); else t.scrollIntoView();
}));

/* ---------- utilità: divide in lettere tenendo unite le parole ---------- */
function splitChars(el) {
  const text = el.textContent;
  el.setAttribute('aria-label', text.trim());
  el.textContent = '';
  const chars = [];
  text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
    const w = document.createElement('span');
    w.className = 'wd'; w.setAttribute('aria-hidden', 'true');
    [...part].forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); chars.push(s); });
    el.appendChild(w);
  });
  return chars;
}

/* ---------- titoli: copia arancio dietro, che segue il puntatore ---------- */
$$('.hd').forEach((hd) => {
  const t = $('.hd__t', hd);
  const s = document.createElement('p');
  s.className = 'hd__t hd__s';
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = t.innerHTML;
  hd.appendChild(s);
  if (reduced) return;
  const zone = hd.closest('section') || hd;
  const MAX = narrow ? 5 : 9;
  const REST = narrow ? 3 : 5; // a riposo la copia arancio sporge appena: si vede che c'è
  gsap.set(s, { x: REST, y: REST });
  const xTo = gsap.quickTo(s, 'x', { duration: 0.25, ease: 'power2.out' });
  const yTo = gsap.quickTo(s, 'y', { duration: 0.25, ease: 'power2.out' });
  if (fine) {
    zone.addEventListener('pointermove', (e) => {
      const r = hd.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const k = Math.min(1, Math.max(0.3, Math.hypot(dx, dy) / (Math.max(r.width, r.height) / 2)));
      const a = Math.atan2(dy, dx);
      xTo(Math.cos(a) * k * MAX); yTo(Math.sin(a) * k * MAX);
    }, { passive: true });
    zone.addEventListener('pointerleave', () => gsap.to(s, { x: REST, y: REST, duration: 0.9, ease: 'elastic.out(1.1, 0.4)', overwrite: true }));
  } else {
    // su touch: la copia oscilla da sola, piano
    gsap.to(s, { x: MAX * 0.6, y: MAX * 0.6, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
});

/* ---------- link con lettere che saltano ---------- */
$$('.hop').forEach((a) => {
  const chars = splitChars(a);
  if (reduced || !fine) return;
  a.addEventListener('mouseenter', () => {
    gsap.timeline()
      .to(chars, { y: -7, rotation: () => rnd(-14, 14), scale: 1.2, color: '#ff5a1f', duration: 0.22, ease: 'power2.out', stagger: 0.03 })
      .to(chars, { y: 0, rotation: 0, scale: 1, color: 'inherit', duration: 0.6, ease: 'elastic.out(1, 0.45)', stagger: 0.03 }, 0.18);
  });
});

/* ---------- bottoni magnetici ---------- */
if (fine && !reduced) {
  $$('[data-magnetic]').forEach((b) => {
    const label = $('span', b);
    const arrow = $('i', b);
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      gsap.to(b, { x: dx * 0.28, y: dy * 0.4, duration: 0.4, ease: 'power3.out' });
      gsap.to(label, { x: dx * 0.08, y: dy * 0.1, duration: 0.4, ease: 'power3.out' });
      gsap.to(arrow, { x: dx * 0.14, y: dy * 0.16, duration: 0.4, ease: 'power3.out' });
    });
    b.addEventListener('pointerleave', () => gsap.to([b, label, arrow], { x: 0, y: 0, duration: 1, ease: 'elastic.out(1.2, 0.35)' }));
  });
}

/* ---------- reveal standard delle righe (tutti i titoli tranne la hero) ---------- */
const lines = (hd) => $$('.ln > span', hd);
function revealLines(hd, opts = {}) {
  return gsap.fromTo(lines(hd), { yPercent: 118 }, { yPercent: 0, duration: 0.95, ease: 'back.out(1.5)', stagger: 0.12, ...opts });
}

/* ---------- pennellata: disegna un path con pathLength=1 ---------- */
const draw = (els, opts = {}) => gsap.fromTo(els, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out', ...opts });

/* ================= HERO ================= */
const heroHd = $('.hd--hero');
const pillsHero = $$('.hero .pill');
function heroIn() {
  const tl = gsap.timeline();
  tl.add(revealLines(heroHd, { duration: 1.05, stagger: 0.14 }), 0)
    .fromTo(pillsHero, { scale: 0, opacity: 0, y: 30 }, { scale: 1, opacity: 1, y: 0, duration: 0.6, ease: 'back.out(2.6)', stagger: 0.16 }, 0.45)
    .add(draw('.doodle--under path', { duration: 1.1 }), 0.7)
    .add(draw('.doodle--star path', { duration: 0.8 }), 0.9)
    .fromTo('.doodle--star', { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.9, ease: 'back.out(2.2)', transformOrigin: '50% 50%' }, 0.85)
    .fromTo('.badge', { scale: 0, rotation: -120, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.1, ease: 'back.out(1.8)' }, 0.6)
    .fromTo('.hero__foot > *', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.1 }, 0.8);
}
if (!reduced) {
  gsap.set(lines(heroHd), { yPercent: 118 });
  gsap.set(pillsHero, { scale: 0, opacity: 0 });
  gsap.set(['.badge', '.hero__foot > *'], { opacity: 0 });
  gsap.to('.badge__txt', { rotation: 360, svgOrigin: '100 100', duration: 16, ease: 'none', repeat: -1 });
  // con lo scroll le pillole galleggiano a velocità diverse, il badge gira
  pillsHero.forEach((p, i) => gsap.to(p, { yPercent: -120 - i * 80, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }));
  gsap.to('.badge svg', { rotation: 160, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hd--hero', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* ================= NASTRO ================= */
function ribbon() {
  const bg = $('.ribbon__bg');
  const tp = $('.ribbon textPath');
  const unit = $('.ribbon__unit').getComputedTextLength() || 1400;
  const loop = gsap.fromTo(tp, { attr: { startOffset: 0 } }, { attr: { startOffset: -unit }, duration: unit / 80, ease: 'none', repeat: -1 });
  gsap.timeline({ scrollTrigger: { trigger: '.ribbon', start: 'top 85%', once: true } })
    .to(bg, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.out' })
    .to('.ribbon__txt', { opacity: 1, duration: 0.6 }, 0.4);
  ScrollTrigger.create({
    trigger: '.ribbon', start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => { const v = Math.abs(self.getVelocity()); gsap.to(loop, { timeScale: 1 + Math.min(5, v / 400), duration: 0.3, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1.2 }) }); },
  });
}

/* ================= MANIFESTO ================= */
function manifesto() {
  const chars = splitChars($('.manifesto'));
  const pills = $$('.club .pill');
  gsap.set(chars, { color: 'rgba(255, 90, 31, .32)' });
  gsap.set(pills, { scale: 0, opacity: 0 });
  const span = 85;
  const each = span / chars.length;
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.club', start: 'top top', end: () => '+=' + Math.round(innerHeight * (narrow ? 1.6 : 2.2)), pin: true, scrub: 0.7, invalidateOnRefresh: true } });
  tl.to(chars, { color: '#ff5a1f', scale: 1.16, rotation: () => rnd(-6, 6), duration: 3.5, ease: 'power1.out', stagger: each }, 0)
    .to(chars, { color: '#111111', scale: 1, rotation: 0, duration: 3.5, ease: 'power1.inOut', stagger: each }, 3.5);
  [30, 62, 88].forEach((at, i) => pills[i] && tl.to(pills[i], { scale: 1, opacity: 1, duration: 6, ease: 'back.out(2.4)' }, at));
  tl.to({}, { duration: 4 }); // piccola pausa finale prima di sbloccare
}

/* ================= TITOLI DI SEZIONE ================= */
function sectionHeads() {
  $$('.hd').forEach((hd) => {
    if (hd === heroHd) return;
    gsap.set(lines(hd), { yPercent: 118 });
    ScrollTrigger.create({ trigger: hd, start: 'top 85%', once: true, onEnter: () => revealLines(hd) });
  });
  $$('.kicker').forEach((k) => gsap.from(k, { scale: 0.4, opacity: 0, duration: 0.7, ease: 'back.out(2.5)', transformOrigin: '0 50%', scrollTrigger: { trigger: k, start: 'top 90%' } }));
}

/* ================= ZONE: card che si aprono dal piccolo ================= */
function cards() {
  $$('.card').forEach((card, i) => {
    const inner = $('.card__in', card);
    const ico = $('.card__ico path', card);
    gsap.set(card, { clipPath: 'inset(40% 40% 40% 40% round 40px)' });
    gsap.set(inner, { scale: 1.45, rotationX: 25, rotationY: i % 2 ? 16 : -16, rotation: i % 2 ? 4 : -4, transformPerspective: 900 });
    gsap.set(ico, { strokeDashoffset: 1 });
    gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 88%', toggleActions: 'play none none reverse' } })
      .to(card, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.25, ease: 'power3.out' }, 0)
      .to(inner, { scale: 1, rotationX: 0, rotationY: 0, rotation: 0, duration: 1.25, ease: 'power3.out' }, 0)
      .to(ico, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, 0.45);
    if (fine) card.addEventListener('mouseenter', () => {
      gsap.fromTo(ico, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', overwrite: true });
      gsap.fromTo($('.card__n', card), { rotation: -18, scale: 1.25 }, { rotation: 0, scale: 1, duration: 0.9, ease: 'elastic.out(1.2, 0.4)' });
    });
  });
}

/* ================= METODO: mazzo di carte ================= */
function deck() {
  const box = $('.deck');
  let order = $$('.dcard', box); // la prima carta del markup sta in cima (z-index esplicito)
  const ticks = $$('.ticks i');
  const slot = (k) => ({ rotation: [-3, 6, -8][k], x: [0, 16, -12][k], y: [0, 14, 26][k], scale: 1 - k * 0.04 });
  const layout = (instant) => order.forEach((c, k) => {
    c.style.zIndex = String(10 - k);
    gsap.to(c, { ...slot(k), duration: instant || reduced ? 0 : 0.8, ease: 'back.out(1.8)', overwrite: 'auto' });
  });
  const mark = () => { const idx = $$('.dcard', box).indexOf(order[0]); ticks.forEach((t, i) => t.classList.toggle('on', i === idx)); };
  layout(true); mark();
  let busy = false;
  const next = (dir = 1) => {
    if (busy) return; busy = true;
    if (dir > 0) {
      const top = order.shift(); order.push(top);
      if (reduced) { layout(true); mark(); busy = false; return; }
      gsap.timeline({ onComplete: () => { busy = false; } })
        .to(top, { yPercent: -75, rotation: rnd(-16, 16), duration: 0.4, ease: 'power2.in' })
        .add(() => { top.style.zIndex = '1'; layout(); mark(); })
        .to(top, { yPercent: 0, duration: 0.7, ease: 'back.out(1.6)' });
    } else {
      const last = order.pop(); order.unshift(last);
      if (reduced) { layout(true); mark(); busy = false; return; }
      gsap.timeline({ onComplete: () => { busy = false; } })
        .to(last, { yPercent: 75, rotation: rnd(-16, 16), duration: 0.4, ease: 'power2.in' })
        .add(() => { layout(); mark(); })
        .to(last, { yPercent: 0, duration: 0.7, ease: 'back.out(1.6)' });
    }
  };
  $('[data-next]').addEventListener('click', () => next(1));
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); next(1); } if (e.key === 'ArrowLeft') next(-1); });
  let sy = null, sx = null, swiped = false;
  box.addEventListener('pointerdown', (e) => { sy = e.clientY; sx = e.clientX; swiped = false; });
  box.addEventListener('pointerup', (e) => {
    if (sy === null) return;
    const dy = e.clientY - sy, dx = e.clientX - sx;
    if (Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx)) { swiped = true; next(dy < 0 ? 1 : -1); }
    sy = null;
  });
  box.addEventListener('click', () => { if (!swiped) next(1); });
}

/* ================= FAQ: una sempre aperta ================= */
function faq() {
  const items = $$('.q');
  items.forEach((q) => {
    const btn = $('.q__btn', q);
    btn.addEventListener('click', () => {
      if (q.classList.contains('is-open')) return;
      const cur = items.find((x) => x.classList.contains('is-open'));
      if (cur) {
        cur.classList.remove('is-open'); $('.q__btn', cur).setAttribute('aria-expanded', 'false');
        gsap.fromTo($('.q__a', cur), { height: $('.q__a', cur).offsetHeight }, { height: 0, duration: reduced ? 0 : 0.5, ease: 'power3.inOut' });
      }
      q.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
      const a = $('.q__a', q);
      gsap.fromTo(a, { height: 0 }, { height: 'auto', duration: reduced ? 0 : 0.7, ease: 'back.out(1.3)' });
      if (!reduced) gsap.fromTo($('p', a), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.8)', delay: 0.15 });
    });
  });
  if (!reduced) gsap.from('.q', { y: 50, opacity: 0, scale: 0.96, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.08, scrollTrigger: { trigger: '.faq__list', start: 'top 85%' } });
}

/* ================= ENTRA + FOOTER elastico ================= */
function joinAndFooter() {
  gsap.from('.join__grid > *', { y: 50, opacity: 0, duration: 0.9, ease: 'back.out(1.5)', stagger: 0.12, scrollTrigger: { trigger: '.join__grid', start: 'top 85%' } });
  const big = $('.foot__big');
  gsap.set(big, { scaleY: 0.25 });
  let settled = false;
  ScrollTrigger.create({
    trigger: '.foot', start: 'top bottom', end: 'bottom bottom',
    onUpdate: (self) => {
      const p = self.progress;
      if (p > 0.985) {
        if (!settled) { settled = true; gsap.to(big, { scaleY: 1, duration: 1.6, ease: 'elastic.out(1.1, 0.3)', overwrite: true }); }
        return;
      }
      if (p < 0.9) settled = false;
      if (!settled) gsap.to(big, { scaleY: 0.25 + p * 1.15, duration: 0.25, ease: 'power2.out', overwrite: true });
    },
  });
}

/* ================= LOADER ================= */
function intro(done) {
  const el = $('.intro');
  if (lenis) lenis.stop();
  const letters = $$('.intro__word span');
  const tl = gsap.timeline({ onComplete: () => { el.remove(); if (lenis) lenis.start(); ScrollTrigger.refresh(); } });
  tl.to('.kstroke', { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' })
    .fromTo(letters, { opacity: 0, y: 40, scale: 0, rotation: () => rnd(-25, 25) }, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(2.8)', stagger: 0.06 }, 0.45)
    .to('.intro__logo', { scale: 0.92, opacity: 0, duration: 0.35, ease: 'power2.in' }, '+=0.35')
    .set(el, { background: 'transparent' })
    .to('.wipe--orange', { strokeDashoffset: -1, duration: 0.9, ease: 'power2.inOut' })
    .add(done, '-=0.55')
    .to('.wipe--acid', { strokeDashoffset: -1, duration: 0.9, ease: 'power2.inOut' }, '-=0.65');
}

/* ================= AVVIO ================= */
if (reduced) {
  document.documentElement.classList.add('no-intro');
  // stati finali già visibili; restano solo FAQ e mazzo (istantanei)
  deck(); faq();
} else {
  ribbon(); manifesto(); sectionHeads(); cards(); deck(); faq(); joinAndFooter();
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fonts, new Promise((r) => setTimeout(r, 3000))]).then(() => {
    ScrollTrigger.refresh();
    intro(heroIn);
  });
}
