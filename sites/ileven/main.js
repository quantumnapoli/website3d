// Ileven — regia della homepage.
// Lo scroll guida un unico stato (`state.s`) che il campo di particelle (js/field.js) legge a ogni frame:
// 0 caos → 1 segno → 2..7 aree di competenza → 8..9 ecosistema → 10 metodo → 11 partner → 12 wordmark.
// Il 3D è caricato in differita: testo, navigazione e form funzionano anche prima, o senza WebGL.

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const root = document.documentElement;
const mqMobile = window.matchMedia('(max-width: 900px)');
const mobile = mqMobile.matches;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const webgl = (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
})();
if (!webgl) root.classList.add('no-webgl');

// stato condiviso con il campo 3D
const T = new Array(11).fill(0); // contributi delle transizioni tra forme
const state = { s: 0, intro: 0, hero: 0, pathP: 0, constY: 0, hi: -1, hiPos: null, visible: 1 };
const updateS = () => { state.s = state.intro + T.reduce((a, b) => a + b, 0); };
window.__ileven = state; // ispezione nei test

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToY = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }));
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id.length > 1 && document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    // le sezioni pinnate sono dentro un pin-spacer: si punta allo spacer
    const target = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
    scrollToY(target.getBoundingClientRect().top + window.scrollY);
    if (id === '#contatti') setTimeout(() => $('#f-nome').focus({ preventScroll: true }), reduced ? 50 : 1300);
  });
});

/* ---------------- split text ---------------- */
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  return $$('.w > span', el);
}
$$('[data-split]').forEach((el) => {
  const inner = splitWords(el);
  if (reduced) return;
  gsap.set(inner, { yPercent: 110 });
  ScrollTrigger.create({
    trigger: el, start: 'top 85%', once: true,
    onEnter: () => gsap.to(inner, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.045 }),
  });
});

/* ---------------- intro hero ---------------- */
const heroLines = $$('.hero__title .ln > span');
if (!reduced) {
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.eyebrow', { y: 16, autoAlpha: 0, duration: 1 }, 0.15)
    .from(heroLines, { yPercent: 115, duration: 1.4, stagger: 0.09 }, 0.2)
    .from('.hero__lede', { y: 24, autoAlpha: 0, duration: 1.2 }, 0.65)
    .from('.hero__cta > *', { y: 20, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.8)
    .from('.hero__foot', { autoAlpha: 0, duration: 1.2 }, 1.1)
    .from('.nav', { y: -20, autoAlpha: 0, duration: 1 }, 0.4);
}

/* ---------------- reveal generici ---------------- */
if (!reduced) {
  const groups = ['.timeline li', '.facts > div', '.about__text > *', '.about__sign', '.partners__head > *', '.contact__intro > *', '.form > *', '.footer__cols > *'];
  groups.forEach((sel) => {
    const els = $$(sel);
    if (!els.length) return;
    gsap.set(els, { y: 36, autoAlpha: 0 });
    ScrollTrigger.batch(els, {
      start: 'top 90%', once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
    });
  });
  // il claim del footer: le righe scorrono in direzioni opposte (parallasse tipografica)
  gsap.fromTo('.footer__claim', { xPercent: -6 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.fromTo('.footer__mark', { rotate: -12, y: 60 }, { rotate: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------------- parallasse multilivello ---------------- */
if (!reduced) {
  $$('[data-parallax]').forEach((el) => {
    const f = parseFloat(el.dataset.parallax);
    gsap.fromTo(el, { y: () => -f * window.innerHeight }, { y: () => f * window.innerHeight, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
  });
}

/* ---------------- 01 hero: la camera entra tra le due barre ---------------- */
const hero = $('#top');
ScrollTrigger.create({
  trigger: hero, start: 'top top', end: '+=100%', pin: true, pinSpacing: false, refreshPriority: 10,
  onUpdate: (self) => { state.hero = self.progress; },
});
if (!reduced) {
  gsap.to('.hero__inner', { yPercent: -18, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '+=70%', scrub: true } });
  gsap.to('.hero__foot', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '+=25%', scrub: true } });
}

/* ---------------- 02 chi siamo: taglio obliquo, carta chiara ---------------- */
const about = $('#chi-siamo');
function slantCut(el) {
  const st = { p: 0 };
  gsap.to(st, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: true },
    onUpdate: () => { el.style.setProperty('--cut', `${(1 - st.p) * Math.min(window.innerHeight * 0.24, window.innerWidth * 0.2)}px`); },
  });
  el.style.setProperty('--cut', `${Math.min(window.innerHeight * 0.24, window.innerWidth * 0.2)}px`);
}
slantCut(about);
ScrollTrigger.create({ trigger: about, start: () => `top ${$('.nav').offsetHeight / 2}`, end: () => `bottom ${$('.nav').offsetHeight / 2}`, toggleClass: { targets: root, className: 'is-light' } });

// il canvas si spegne quando una sezione opaca copre tutto lo schermo
const covered = { about: false, contact: false };
let field = null;
const syncActive = () => { if (field) field.setActive(!(covered.about || covered.contact)); };
ScrollTrigger.create({ trigger: about, start: 'top top', end: 'bottom bottom', onToggle: (self) => { covered.about = self.isActive; syncActive(); } });

/* ---------------- 03 cosa facciamo: sei configurazioni ---------------- */
const services = $('#servizi');
const tabs = $$('[role="tab"]', services);
const areas = $$('.area', services);
const areaNum = $('[data-area-num]');
let activeArea = -1;

function showArea(i, { instant = false } = {}) {
  if (i === activeArea) return;
  const prev = areas[activeArea];
  activeArea = i;
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
  if (areaNum) areaNum.textContent = String(i + 1).padStart(2, '0');
  const next = areas[i];
  if (prev && prev !== next) {
    prev.classList.remove('is-active');
    if (!reduced && !instant) gsap.fromTo(prev, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -18, duration: 0.35, ease: 'power2.in', onComplete: () => gsap.set(prev, { clearProps: 'all' }) });
  }
  next.classList.add('is-active');
  if (!reduced && !instant) {
    gsap.fromTo(next.children, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: prev ? 0.18 : 0, overwrite: true });
  }
}
showArea(0, { instant: true });

const SERVICE_STEPS = 5;
const servicesST = ScrollTrigger.create({
  trigger: services, start: 'top top', end: () => `+=${window.innerHeight * SERVICE_STEPS * (mobile ? 0.85 : 1)}`,
  pin: '.services__pin', pinSpacing: true, refreshPriority: 9, anticipatePin: 1,
  onUpdate: (self) => {
    const a = self.progress * SERVICE_STEPS;
    for (let j = 1; j <= SERVICE_STEPS; j++) T[j] = clamp01((a - (j - 1) - 0.3) / 0.4);
    showArea(Math.min(SERVICE_STEPS, Math.round(a)));
    updateS();
  },
});
// mark → data mentre la sezione entra
ScrollTrigger.create({ trigger: services, start: 'top bottom', end: 'top top', onUpdate: (self) => { T[0] = self.progress; updateS(); } });

tabs.forEach((t, i) => {
  t.addEventListener('click', () => {
    const y = servicesST.start + (servicesST.end - servicesST.start) * (i / SERVICE_STEPS) + 2;
    scrollToY(y);
    showArea(i);
  });
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const k = (i + d + tabs.length) % tabs.length;
    tabs[k].focus();
    tabs[k].click();
  });
});

/* ---------------- 04 ecosistema ---------------- */
const eco = $('#ecosistema');
const hubEls = $$('[data-hubs] li');
const claim = $('[data-eco-claim]');
let ecoP = 0, ecoOn = false;
ScrollTrigger.create({ trigger: eco, start: 'top bottom', end: 'top top', onUpdate: (self) => { T[6] = self.progress; updateS(); } });
if (webgl) {
  ScrollTrigger.create({
    trigger: eco, start: 'top top', end: () => `+=${window.innerHeight * 1.6}`, pin: '.eco__pin', pinSpacing: true, refreshPriority: 8, anticipatePin: 1,
    onUpdate: (self) => { ecoP = self.progress; T[7] = clamp01((ecoP - 0.18) / 0.5); updateS(); },
  });
  ScrollTrigger.create({ trigger: eco, start: 'top 60%', end: 'bottom 20%', onToggle: (self) => { ecoOn = self.isActive; } });
  if (!reduced) gsap.set(claim, { autoAlpha: 0, y: 30 });
}

/* ---------------- 05 metodo: percorso orizzontale ---------------- */
const method = $('#metodo');
const track = $('[data-track]');
const steps = $$('.step', track);
const methodBar = $('[data-method-bar]');
ScrollTrigger.create({ trigger: method, start: 'top bottom', end: 'top top', onUpdate: (self) => { T[8] = self.progress; updateS(); } });
// larghezza di una tappa = distanza tra due nodi del percorso proiettata sullo schermo
const stepPx = () => (4 * (mobile ? 0.62 : 1) * window.innerHeight) / (2 * Math.tan((17.5 * Math.PI) / 180) * 9.5);
function layoutTrack() { track.style.setProperty('--step', `${stepPx()}px`); }
if (webgl) {
  layoutTrack();
  ScrollTrigger.addEventListener('refreshInit', layoutTrack);
  ScrollTrigger.create({
    trigger: method, start: 'top top', end: () => `+=${window.innerHeight * 3.2}`, pin: '.method__pin', pinSpacing: true, refreshPriority: 7, anticipatePin: 1,
    onUpdate: (self) => {
      const p = self.progress;
      state.pathP = p;
      gsap.set(track, { x: -p * 4 * stepPx() });
      if (methodBar) gsap.set(methodBar, { scaleX: p });
      const k = Math.round(p * 4);
      steps.forEach((s, i) => s.classList.toggle('is-on', i === k));
    },
  });
  steps[0].classList.add('is-on');
}

/* ---------------- 06 partner: la costellazione aggancia le card ---------------- */
const partners = $('#partner');
const pPin = $('.partners__pin');
const cards = $$('.partner', partners);
const HH = Math.tan((17.5 * Math.PI) / 180) * 10; // metà altezza visibile sul piano z=0
ScrollTrigger.create({
  trigger: partners, start: 'top bottom', end: 'top top',
  onUpdate: (self) => { T[9] = self.progress; updateS(); },
});
let nodes = null;
function computeNodes() {
  if (!field || mobile) return;
  const top = pPin.getBoundingClientRect().top;
  const core = $('.partners__core').getBoundingClientRect();
  const cx = core.left + core.width / 2, cy = core.top - top + core.height / 2;
  nodes = cards.map((c) => {
    const r = c.getBoundingClientRect();
    const logo = c.querySelector('.partner__logo').getBoundingClientRect();
    const left = r.left + r.width / 2 < cx;
    // il nodo sta sul lato interno della card, all'altezza del logo: il flusso parte dal marchio
    const x = left ? r.right + 26 : r.left - 26;
    const y = logo.top + logo.height / 2 - top;
    return field.screenToWorld(x, y);
  });
  field.setConstellation(nodes, field.screenToWorld(cx, cy));
}
if (webgl && !mobile) {
  ScrollTrigger.create({ trigger: partners, start: 'top top', end: () => `+=${window.innerHeight * 0.9}`, pin: pPin, pinSpacing: true, refreshPriority: 6, anticipatePin: 1 });
}
gsap.ticker.add(() => {
  if (!field) return;
  const top = pPin.getBoundingClientRect().top;
  state.constY = mobile ? 0 : -(top / window.innerHeight) * 2 * HH;
  if (mobile) {
    const r = pPin.getBoundingClientRect();
    state.visible = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4 ? 0.28 : 1;
  }
});
cards.forEach((c, k) => {
  const on = () => { if (nodes) { state.hi = k; state.hiPos = nodes[k]; } };
  const off = () => { if (state.hi === k) state.hi = -1; };
  c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off);
  c.addEventListener('focusin', on); c.addEventListener('focusout', off);
});
if (!reduced) {
  gsap.from(cards, { y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: partners, start: 'top 55%', once: true } });
  gsap.from('.partners__note', { autoAlpha: 0, duration: 1, scrollTrigger: { trigger: partners, start: 'top 40%', once: true } });
}

/* ---------------- 07 finale e contatti ---------------- */
const finale = $('#prossimo');
const contact = $('#contatti');
ScrollTrigger.create({ trigger: finale, start: 'top bottom', end: 'top 15%', onUpdate: (self) => { T[10] = self.progress; updateS(); } });
ScrollTrigger.create({ trigger: finale, start: 'top top', end: '+=100%', pin: true, pinSpacing: false, refreshPriority: 5 });
slantCut(contact);
ScrollTrigger.create({ trigger: contact, start: 'top top', end: 'max', onToggle: (self) => { covered.contact = self.isActive; syncActive(); } });
if (!reduced) {
  gsap.from(['.finale__text', '.finale .btn'], { y: 24, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: finale, start: 'top 40%', once: true } });
}

/* ---------------- capitoli, navigazione ---------------- */
const chNum = $('[data-ch-num]'), chName = $('[data-ch-name]'), chBar = $('[data-ch-progress]');
const navLinks = $$('.nav__links a');
$$('[data-chapter]').forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => {
      if (!self.isActive) return;
      chNum.textContent = sec.dataset.chapter;
      chName.textContent = sec.dataset.name;
      navLinks.forEach((a) => a.setAttribute('aria-current', a.getAttribute('href') === `#${sec.id}` ? 'true' : 'false'));
    },
  });
});
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => gsap.set(chBar, { scaleX: self.progress }) });
const nav = $('[data-nav]');
ScrollTrigger.create({ start: 40, end: 'max', toggleClass: { targets: nav, className: 'is-solid' } });

/* ---------------- menu mobile ---------------- */
const menu = $('[data-menu]'), toggle = $('[data-menu-toggle]');
function openMenu() {
  menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); root.classList.add('menu-open');
  if (lenis) lenis.stop();
  if (!reduced) gsap.from($$('li', menu), { y: 30, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05 });
  $('a', menu).focus();
}
function closeMenu() {
  if (!menu || menu.hidden) return;
  menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open');
  if (lenis) lenis.start();
}
toggle.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); toggle.focus(); } });

/* ---------------- microinterazioni: pulsanti magnetici, cursore ---------------- */
if (finePointer && !reduced) {
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.28);
      yTo((e.clientY - r.top - r.height / 2) * 0.38);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  const cur = document.createElement('div');
  cur.className = 'cursor';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<i></i>';
  document.body.appendChild(cur);
  const cx = gsap.quickTo(cur, 'x', { duration: 0.28, ease: 'power3' });
  const cy = gsap.quickTo(cur, 'y', { duration: 0.28, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); root.classList.add('has-cursor'); }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('has-cursor'));
  document.addEventListener('pointerover', (e) => { cur.classList.toggle('is-hover', !!e.target.closest('a, button, [role="tab"], input, select, textarea, label')); });
}

/* ---------------- form di contatto (Netlify Forms) ---------------- */
const form = $('[data-form]');
const status = $('[data-form-status]');
const rules = {
  nome: (v) => (v.trim().length >= 2 ? '' : 'Inserisci nome e cognome.'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Inserisci un indirizzo email valido.'),
  messaggio: (v) => (v.trim().length >= 20 ? '' : 'Raccontaci qualcosa in più (almeno 20 caratteri).'),
  privacy: (_, el) => (el.checked ? '' : 'Serve il consenso per poterti rispondere.'),
};
function check(el) {
  const rule = rules[el.name];
  if (!rule) return true;
  const msg = rule(el.value, el);
  const err = $(`#${el.getAttribute('aria-describedby')}`);
  el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (err) err.textContent = msg;
  return !msg;
}
Object.keys(rules).forEach((n) => {
  const el = form.elements[n];
  el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') check(el); });
  el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); });
  el.addEventListener('change', () => { if (el.type === 'checkbox') check(el); });
});
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const invalid = Object.keys(rules).map((n) => form.elements[n]).filter((el) => !check(el));
  if (invalid.length) { invalid[0].focus(); status.textContent = 'Controlla i campi evidenziati.'; return; }
  form.classList.add('is-sending');
  status.textContent = 'Invio in corso…';
  try {
    const body = new URLSearchParams(new FormData(form)).toString();
    const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    if (!res.ok) throw new Error(String(res.status));
    form.reset();
    status.textContent = 'Grazie, richiesta inviata. Ti ricontatteremo all\'indirizzo che hai indicato.';
  } catch (err) {
    const d = new FormData(form);
    const mail = `mailto:info@ileven.net?subject=${encodeURIComponent('Richiesta dal sito — ' + (d.get('area') || 'contatto'))}&body=${encodeURIComponent(`${d.get('messaggio')}\n\n${d.get('nome')}${d.get('azienda') ? ' — ' + d.get('azienda') : ''}\n${d.get('email')}`)}`;
    status.innerHTML = `Invio non riuscito. Puoi scriverci direttamente a <a href="${mail}">info@ileven.net</a>.`;
  } finally {
    form.classList.remove('is-sending');
  }
});

const yearEl = $('[data-year]');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* ---------------- campo 3D, caricato dopo il primo paint ---------------- */
function startIntro() {
  if (reduced) { state.intro = 1; updateS(); return; }
  gsap.to(state, { intro: 1, duration: 2.6, ease: 'power3.inOut', delay: 0.15, onUpdate: updateS });
  // se l'utente scorre prima della fine, l'intro si chiude subito
  const hurry = () => { if (state.intro < 1) gsap.to(state, { intro: 1, duration: 0.5, ease: 'power2.out', overwrite: true, onUpdate: updateS }); };
  window.addEventListener('wheel', hurry, { once: true, passive: true });
  window.addEventListener('touchmove', hurry, { once: true, passive: true });
}

async function loadField() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  const tier = mobile ? 'low' : cores <= 4 || mem <= 4 ? 'mid' : 'high';
  try {
    const { createField } = await import('./js/field.js');
    field = await createField({ canvas: $('#gl'), state, mobile, reduced, logoUrl: 'media/brand/ileven-logo.png', tier });
    root.classList.add('is-field');
    syncActive();
    computeNodes();
    ScrollTrigger.addEventListener('refresh', computeNodes);
    ScrollTrigger.addEventListener('refresh', measureHubs);
    startIntro();
    gsap.ticker.add(placeHubs);
  } catch (err) {
    console.warn('WebGL non disponibile, versione statica', err);
    root.classList.add('no-webgl');
    state.intro = 1;
  }
}

// etichette dei poli dell'ecosistema, agganciate alla proiezione 3D
let hubSize = [], edge = 16, headBottom = 0;
function measureHubs() {
  hubSize = hubEls.map((el) => [el.offsetWidth, el.offsetHeight]);
  edge = Math.max(20, Math.min(72, window.innerWidth * 0.042));
  const head = $('.eco__head');
  headBottom = mobile ? head.offsetTop + head.offsetHeight + 8 : 0;
}
function placeHubs() {
  if (!ecoOn || !field) return;
  if (!hubSize.length) measureHubs();
  const f = T[7];
  const appear = clamp01((ecoP - 0.02) / 0.15);
  field.hubs.forEach((h, i) => {
    const len = Math.hypot(h[0], h[1]);
    const ux = h[0] / len, uy = h[1] / len;
    const sc = 1.18 + (1 - 1.18) * f;
    const off = mobile ? 0.78 : 0.7;
    const p = field.project([h[0] * sc + ux * off, h[1] * sc + uy * off, 0]);
    const el = hubEls[i];
    const w = hubSize[i][0], hgt = hubSize[i][1];
    // le etichette restano dentro lo schermo e sotto il titolo della sezione
    const x = Math.max(edge + w / 2, Math.min(window.innerWidth - edge - w / 2, p.x));
    const y = Math.max(headBottom, p.y - hgt / 2);
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.style.opacity = String(appear);
  });
  if (!reduced) {
    const c = clamp01((ecoP - 0.62) / 0.2);
    claim.style.opacity = String(c);
    claim.style.transform = `translateY(${(1 - c) * 30}px)`;
  }
}

if (webgl) {
  const go = () => loadField();
  if (document.readyState === 'complete') requestAnimationFrame(go);
  else window.addEventListener('load', () => requestAnimationFrame(go), { once: true });
} else {
  state.intro = 1;
}

window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
