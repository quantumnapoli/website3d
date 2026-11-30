// Artigian — comportamenti comuni: smooth scroll, nav, transizioni, lista richiesta, reveal.
export const gsap = window.gsap;
export const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const doc = document.documentElement;
export const root = doc.dataset.root || '';
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isMobile = window.matchMedia('(max-width: 760px)').matches;
export const finePointer = window.matchMedia('(pointer: fine)').matches;
// dispositivi deboli: pochi core o poca memoria → meno effetti
export const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;

/* ---------- smooth scroll ---------- */
export let lenis = null;
if (window.__artigianCommon) console.warn('[artigian] common.js caricato due volte: controlla l\'import map');
window.__artigianCommon = (window.__artigianCommon || 0) + 1;
if (!reduced && window.Lenis && window.__artigianCommon === 1) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // homepage in caricamento: lo smooth scroll resta fermo finché il loader non finisce (lo riavvia loader.js).
  // Se lo script del loader non arriva, dopo 8 s si riparte comunque, come lo sblocco CSS.
  if (doc.classList.contains('is-loading')) {
    lenis.stop();
    setTimeout(() => { if (doc.classList.contains('is-loading') && !window.__loaderRunning) { doc.classList.remove('is-loading'); lenis.start(); } }, 8000);
  }
}
export function scrollToEl(el) {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -10 }); else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href').length < 2) return;
  const t = document.querySelector(a.getAttribute('href'));
  if (t) { e.preventDefault(); scrollToEl(t); }
});

/* ---------- transizione tra pagine (tendina rossa) ---------- */
// sulla homepage l'ingresso lo fa il loader: niente tendina
if (!reduced && !document.querySelector('[data-loader]')) { doc.classList.add('is-entering'); requestAnimationFrame(() => requestAnimationFrame(() => { doc.classList.remove('is-entering'); doc.classList.add('is-ready'); })); }
window.addEventListener('pageshow', (e) => { if (e.persisted) { doc.classList.remove('is-leaving'); doc.classList.add('is-ready'); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.protocol.indexOf('http') !== 0) return;
  if (url.pathname === location.pathname && url.hash) return;
  if (reduced) return;
  e.preventDefault();
  doc.classList.remove('is-ready');
  doc.classList.add('is-leaving');
  setTimeout(() => { location.href = url.href; }, 520);
});

/* ---------- nav ---------- */
const nav = document.querySelector('[data-nav]');
let lastY = 0;
const onScroll = (y) => {
  nav.classList.toggle('is-solid', y > 40);
  const hide = y > 400 && y > lastY + 2 && !doc.classList.contains('menu-open') && !document.body.classList.contains('page-catalog');
  if (y < lastY - 2 || y < 400) nav.classList.remove('is-hidden'); else if (hide) nav.classList.add('is-hidden');
  lastY = y;
};
if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll)); else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });
onScroll(window.scrollY);

const menu = document.querySelector('[data-menu]');
const burger = document.querySelector('[data-menu-toggle]');
burger?.addEventListener('click', () => {
  const open = burger.getAttribute('aria-expanded') !== 'true';
  burger.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
  doc.classList.toggle('menu-open', open);
  if (open) { lenis?.stop(); gsap.from(menu.querySelectorAll('nav a'), { yPercent: 60, opacity: 0, stagger: 0.05, duration: 0.7, ease: 'expo.out' }); } else lenis?.start();
});

/* ---------- lista richiesta ---------- */
const KEY = 'artigian-richiesta';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* storage non disponibile */ } };
export const quote = {
  list: read(),
  has(s) { return this.list.some((x) => x.s === s); },
  add(item) { if (!this.has(item.s)) { this.list.push(item); this.save(); toast(`${item.n} aggiunto alla richiesta`); } },
  remove(s) { this.list = this.list.filter((x) => x.s !== s); this.save(); },
  clear() { this.list = []; this.save(); },
  save() { write(this.list); sync(); window.dispatchEvent(new CustomEvent('quote:change')); },
};
const toastEl = document.querySelector('[data-toast]');
let toastT;
export function toast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
}
export const thumb = (s) => `${root}media/products/${s}.webp`;
function sync() {
  const n = quote.list.length;
  document.querySelectorAll('[data-quote-count]').forEach((el) => { el.textContent = n; });
  document.querySelectorAll('[data-add]').forEach((b) => {
    const on = quote.has(b.dataset.add);
    b.setAttribute('aria-pressed', String(on));
    const label = b.querySelector('.add__label');
    if (label) label.textContent = on ? 'Nella richiesta' : 'Aggiungi alla richiesta';
    b.setAttribute('aria-label', `${on ? 'Rimuovi dalla' : 'Aggiungi alla'} richiesta: ${b.dataset.name}`);
  });
  const list = document.querySelector('[data-quote-list]');
  if (list) {
    list.innerHTML = quote.list.map((x) => `<li><img src="${thumb(x.s)}" alt="" width="64" height="56" loading="lazy"><a href="${root}prodotti/${x.s}/">${x.n}<small>${x.c}</small></a><button type="button" data-remove="${x.s}" aria-label="Rimuovi ${x.n}">×</button></li>`).join('');
    document.querySelector('[data-quote-empty]').hidden = n > 0;
    document.querySelector('.drawer__foot').hidden = n === 0;
  }
}
document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) {
    e.preventDefault();
    const item = { s: add.dataset.add, n: add.dataset.name, c: add.dataset.cat };
    if (quote.has(item.s)) quote.remove(item.s); else {
      quote.add(item);
      const btn = document.querySelector('.nav__quote');
      btn?.classList.remove('bump'); void btn?.offsetWidth; btn?.classList.add('bump');
    }
    return;
  }
  const rm = e.target.closest('[data-remove]');
  if (rm) { quote.remove(rm.dataset.remove); return; }
  if (e.target.closest('[data-quote-open]')) { openDrawer(); return; }
  if (e.target.closest('[data-quote-close]')) closeDrawer();
});
const drawer = document.querySelector('[data-drawer]');
let lastFocus;
function openDrawer() {
  if (!drawer) return;
  lastFocus = document.activeElement;
  drawer.hidden = false;
  lenis?.stop();
  drawer.querySelector('.drawer__x').focus();
}
function closeDrawer() {
  if (!drawer || drawer.hidden) return;
  drawer.hidden = true;
  lenis?.start();
  lastFocus?.focus?.();
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeDrawer();
    if (burger?.getAttribute('aria-expanded') === 'true') burger.click();
  }
  if (e.key === 'Tab' && drawer && !drawer.hidden) {
    const f = [...drawer.querySelectorAll('a, button, input, select, textarea')].filter((x) => x.offsetParent);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});
window.addEventListener('storage', (e) => { if (e.key === KEY) { quote.list = read(); sync(); } });
sync();

/* ---------- reveal ---------- */
// righe: divide il testo in righe reali (per la reveal a maschera)
export function splitLines(el) {
  if (el.dataset.split) return [...el.querySelectorAll('.ln > span')];
  el.dataset.split = '1';
  const html = el.innerHTML;
  const parts = html.split(/<br\s*\/?>/i);
  const plain = el.textContent.replace(/\s+/g, ' ').trim();
  el.innerHTML = parts.map((p) => p.trim().split(/\s+/).map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ')).join('<br>');
  const words = [...el.querySelectorAll('.w')];
  const lines = [];
  let top = null;
  words.forEach((w) => {
    const t = w.offsetTop;
    if (t !== top) { lines.push([]); top = t; }
    lines.at(-1).push(w.textContent);
  });
  el.innerHTML = `<span class="sr-only">${plain}</span>` + lines.map((l) => `<span class="ln" aria-hidden="true"><span>${l.join(' ')}</span></span>`).join('');
  el.classList.add('lines-split');
  return [...el.querySelectorAll('.ln > span')];
}

function initReveals() {
  if (reduced || window.__artigianCommon > 1) return;
  document.querySelectorAll('[data-lines]').forEach((el) => {
    const lines = splitLines(el);
    gsap.from(lines, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  gsap.set('[data-reveal]', { opacity: 0 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%',
    onEnter: (els) => gsap.fromTo(els, { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });
  // testo che si accende parola per parola (effetto 006 della libreria docs/gsap)
  document.querySelectorAll('[data-highlight]').forEach((el) => {
    const plain = el.textContent.trim();
    el.innerHTML = `<span class="sr-only">${plain}</span>` + plain.split(/\s+/).map((w) => `<span class="hw" aria-hidden="true">${w}</span>`).join(' ');
    gsap.to(el.querySelectorAll('.hw'), { color: getComputedStyle(el).getPropertyValue('--hl-on').trim() || '#1d1914', stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });
  // parallasse
  document.querySelectorAll('[data-parallax]').forEach((el) => {
    const amt = parseFloat(el.dataset.parallax) || 10;
    const img = el.querySelector('img') || el;
    gsap.fromTo(img, { yPercent: -Math.abs(amt) / 2 + (amt < 0 ? 0 : -6) }, { yPercent: amt / 2 - 6, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

/* ---------- microinterazioni ---------- */
function initMicro() {
  if (reduced || !finePointer) return;
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  // link a lettere che ruotano a cascata dalla lettera sotto il mouse (effetto 041 della libreria docs/gsap)
  document.querySelectorAll('[data-roll]').forEach((el) => {
    const text = el.textContent.trim();
    const row = (cls) => `<span class="roll__${cls}" aria-hidden="true">${[...text].map((c) => `<span class="rl">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span>`;
    el.innerHTML = `<span class="sr-only">${text}</span><span class="roll">${row('a')}${row('b')}</span>`;
    const a = [...el.querySelectorAll('.roll__a .rl')], b = [...el.querySelectorAll('.roll__b .rl')];
    let busy = false;
    el.addEventListener('mouseover', (e) => {
      const l = e.target.closest('.rl');
      if (!l || busy) return;
      busy = true;
      const from = Math.max(0, (l.parentElement === a[0].parentElement ? a : b).indexOf(l));
      const opts = { yPercent: -100, ease: 'back.out(2)', duration: 0.6, stagger: { each: 0.023, from } };
      gsap.to(a, opts);
      gsap.to(b, { ...opts, onComplete: () => { gsap.set([...a, ...b], { clearProps: 'all' }); busy = false; } });
    });
  });
  document.querySelectorAll('[data-tilt], [data-tilt-soft]').forEach((el) => {
    const k = el.hasAttribute('data-tilt-soft') ? 4 : 7;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(el, { rotateY: x * k, rotateX: -y * k, transformPerspective: 900, duration: 0.6, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'power3.out' }));
  });
}

const ready = () => { initReveals(); initMicro(); ScrollTrigger.refresh(); };
if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(ready); else ready();
