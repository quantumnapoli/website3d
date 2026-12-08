// Interfaccia commerciale e di navigazione: lingua, borsa, ricerca, menu fullscreen, account, suono, toast.
import { en, it } from '../data/i18n.js';
import { products, formatPrice } from '../data/products.js';
import { searchIndex, stores } from '../data/content.js';

const gsap = window.gsap;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------------- lingua ----------------
let current = 'it';
const listeners = [];
export const lang = () => current;
export const t = (k) => (current === 'en' ? en[k] : it[k]) ?? k;
export function onLang(fn) { listeners.push(fn); }
export function initLang() {
  $$('[data-i18n]').forEach((el) => { el.dataset.it = el.innerHTML; });
  $$('[data-i18n-ph]').forEach((el) => { el.dataset.itPh = el.placeholder; });
  $$('[data-i18n-aria]').forEach((el) => { el.dataset.itAria = el.getAttribute('aria-label'); });
  $$('.lang__opt').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
}
function setLang(l) {
  current = l;
  document.documentElement.lang = l;
  $$('.lang__opt').forEach((b) => { b.classList.toggle('is-on', b.dataset.lang === l); b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
  $$('[data-i18n]').forEach((el) => { const k = el.dataset.i18n; el.innerHTML = l === 'en' && en[k] ? en[k] : el.dataset.it; });
  $$('[data-i18n-ph]').forEach((el) => { const k = el.dataset.i18nPh; el.placeholder = l === 'en' && en[k] ? en[k] : el.dataset.itPh; });
  $$('[data-i18n-aria]').forEach((el) => { const k = el.dataset.i18nAria; el.setAttribute('aria-label', l === 'en' && en[k] ? en[k] : el.dataset.itAria); });
  listeners.forEach((fn) => fn(l));
}

// ---------------- toast ----------------
export function toast(msg) {
  const el = $('.toast');
  el.textContent = msg;
  gsap.killTweensOf(el);
  gsap.fromTo(el, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
  gsap.to(el, { autoAlpha: 0, y: 8, delay: 2.4, duration: 0.4 });
}

// ---------------- overlay (dialog) con focus trap leggero ----------------
const scrim = () => $('.scrim');
let openEl = null, lastFocus = null, lenisRef = null;
export function setLenis(l) { lenisRef = l; }
function open(el, from = null) {
  if (openEl) close();
  lastFocus = from || document.activeElement;
  openEl = el; el.hidden = false;
  const modal = el.getAttribute('aria-modal') === 'true';
  if (modal) { scrim().hidden = false; lenisRef && lenisRef.stop(); document.documentElement.classList.add('is-locked'); }
  if (el.id === 'menu') {
    gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'expo.inOut' });
    gsap.fromTo($$('.menu__list li', el), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.06, delay: 0.3, ease: 'expo.out' });
  } else if (el.id === 'bag') {
    gsap.fromTo(el, { xPercent: 100 }, { xPercent: 0, duration: 0.6, ease: 'expo.out' });
  } else {
    gsap.fromTo(el, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
  }
  $$(`[data-open="${el.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
  const f = el.querySelector('input, button, a'); f && setTimeout(() => f.focus(), 60);
}
export function close() {
  if (!openEl) return;
  const el = openEl; openEl = null;
  $$(`[data-open="${el.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'false'));
  const done = () => { el.hidden = true; };
  if (el.id === 'menu') gsap.to(el, { clipPath: 'inset(100% 0 0 0)', duration: 0.6, ease: 'expo.inOut', onComplete: done });
  else if (el.id === 'bag') gsap.to(el, { xPercent: 100, duration: 0.45, ease: 'power3.in', onComplete: done });
  else gsap.to(el, { autoAlpha: 0, duration: 0.2, onComplete: done });
  scrim().hidden = true;
  document.documentElement.classList.remove('is-locked');
  lenisRef && lenisRef.start();
  lastFocus && lastFocus.focus && lastFocus.focus();
}
export function initOverlays() {
  $$('[data-open]').forEach((b) => b.addEventListener('click', (e) => {
    const el = document.getElementById(b.dataset.open);
    if (openEl === el) close(); else open(el, b);
    e.stopPropagation();
  }));
  $$('[data-close]').forEach((b) => b.addEventListener('click', close));
  scrim().addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab' && openEl && openEl.getAttribute('aria-modal') === 'true') {
      const f = $$('a[href], button:not([disabled]), input', openEl).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  document.addEventListener('click', (e) => { if (openEl && openEl.id === 'account' && !openEl.contains(e.target)) close(); });
  // i link interni chiudono l'overlay
  $$('#menu a[href^="#"], #search').forEach((a) => a.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) close(); }));
  // menu: immagine contestuale al passaggio o al focus
  const imgs = $$('.menu__media img');
  $$('.menu__list a').forEach((a) => {
    const on = () => imgs.forEach((im) => im.classList.toggle('is-on', im.dataset.k === a.dataset.k));
    a.addEventListener('mouseenter', on); a.addEventListener('focus', on);
  });
  imgs[0] && imgs[0].classList.add('is-on');
}

// ---------------- borsa dimostrativa ----------------
const KEY = 'jaked-demo-bag';
export const cart = {
  items: [],
  load() { try { this.items = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { this.items = []; } this.render(); },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.items)); } catch (e) { /* privato */ } },
  add(it) {
    const same = this.items.find((x) => x.id === it.id && x.color === it.color && x.size === it.size && x.texture === it.texture);
    if (same) same.qty++; else this.items.push({ ...it, qty: 1 });
    this.save(); this.render();
    toast(`${t('bag.added')} · ${it.name}`);
    const b = $('.bag-btn');
    gsap.fromTo(b, { scale: 0.8 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
  },
  remove(i) { this.items.splice(i, 1); this.save(); this.render(); },
  render() {
    const n = this.items.reduce((a, b) => a + b.qty, 0);
    $('.bag-btn__count').textContent = n;
    $('.bag-btn').classList.toggle('has-items', n > 0);
    $('.bag-btn').setAttribute('aria-label', current === 'en' ? `Bag, ${n} items` : `Borsa, ${n} articoli`);
    const list = $('.bag__list');
    list.innerHTML = '';
    // nome nella lingua corrente; le righe salvate prima dei dati reali non hanno prezzo né link: si riallineano al catalogo
    this.items.forEach((it) => { const p = products.find((x) => x.id === it.id); if (p) { it.name = p.name[current]; it.price = p.price; it.url = p.url; } });
    this.items.forEach((it, i) => {
      const li = document.createElement('li');
      li.className = 'bag__item';
      const meta = [it.color, it.texture, it.size, `×${it.qty}`].filter(Boolean).join(' · ');
      const name = it.url ? `<a href="${it.url}" target="_blank" rel="noopener">${it.name}</a>` : it.name;
      const price = it.price ? ` · ${formatPrice(it.price * it.qty, current)}` : '';
      li.innerHTML = `<span class="bag__sw" style="--c:${it.colorHex};--c2:${it.colorHex2 || it.colorHex}"></span>
        <span class="bag__info"><strong>${name}</strong><span class="mono">${meta}${price}</span></span>
        <button class="bag__rm" type="button">${t('bag.remove')}</button>`;
      li.querySelector('button').addEventListener('click', () => this.remove(i));
      list.appendChild(li);
    });
    $('.bag__empty').hidden = n > 0;
    const tot = this.items.reduce((a, b) => a + (b.price || 0) * b.qty, 0);
    $('.bag__total').hidden = n === 0;
    $('.bag__total-v').textContent = formatPrice(tot, current);
  },
};

// ---------------- ricerca ----------------
export function initSearch(onProduct, onUniverse) {
  const input = $('#search-in'), res = $('.search__res');
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function run() {
    const q = norm(input.value.trim());
    res.innerHTML = '';
    if (q.length < 2) return;
    const items = [
      ...products.map((p) => ({ t: p.name[current], s: p.cat[current], product: p.id, k: `${p.name.it} ${p.name.en} ${p.cat.it} ${p.cat.en} ${p.giant}` })),
      ...searchIndex,
      ...stores.map((s) => ({ t: `Jaked ${s.city}`, s: `${s.type}${s.addr ? ' · ' + s.addr : ''}`, href: '#stores', k: `${s.city} ${s.addr} negozio store ${s.type}` })),
    ].filter((x) => norm(`${x.t} ${x.s} ${x.k}`).includes(q)).slice(0, 8);
    if (!items.length) { res.innerHTML = `<li class="search__none mono">${current === 'en' ? 'No results' : 'Nessun risultato'}</li>`; return; }
    items.forEach((x) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = x.product ? '#showroom' : x.href;
      a.innerHTML = `<span>${x.t}</span><span class="mono">${x.s}</span>`;
      a.addEventListener('click', () => { if (x.product) onProduct(x.product); if (x.universe) onUniverse(x.universe); close(); });
      li.appendChild(a); res.appendChild(li);
    });
  }
  input.addEventListener('input', run);
}

// ---------------- store locator ----------------
export function initStores() {
  const list = $('.stores__list'), input = $('.stores__search input');
  let filter = 'all';
  const label = { diretto: 'Diretto', affiliato: 'Affiliato', outlet: 'Outlet', corner: 'Corner' };
  const labelEn = { diretto: 'Direct', affiliato: 'Affiliated', outlet: 'Outlet', corner: 'Corner' };
  function render() {
    const q = input.value.trim().toLowerCase();
    list.innerHTML = '';
    stores.filter((s) => (filter === 'all' || s.type === filter) && (!q || `${s.city} ${s.addr}`.toLowerCase().includes(q))).forEach((s, i) => {
      const li = document.createElement('li');
      li.className = 'store';
      const query = encodeURIComponent(`Jaked ${s.city} ${s.addr}`.trim());
      li.innerHTML = `<span class="store__n mono">${String(i + 1).padStart(2, '0')}</span>
        <span class="store__city">${s.city}</span>
        <span class="store__addr">${s.addr || '&nbsp;'}</span>
        <span class="store__type mono">${(current === 'en' ? labelEn : label)[s.type]}</span>
        <a class="store__go" href="https://www.google.com/maps/search/?api=1&query=${query}" target="_blank" rel="noopener">${t('stores.dir1')}</a>`;
      list.appendChild(li);
    });
  }
  $$('.stores__filters .chip').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.f;
    $$('.stores__filters .chip').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    render();
  }));
  input.addEventListener('input', render);
  render();
  onLang(render);
}

// ---------------- suono ambientale (solo su richiesta) ----------------
export function initSound() {
  const btn = $('.sound');
  let ctx = null, gain = null;
  btn.addEventListener('click', () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.sound__txt').textContent = t(on ? 'sound.on' : 'sound.off');
    btn.setAttribute('aria-label', on ? 'Disattiva il suono ambientale' : 'Attiva il suono ambientale');
    if (on && !ctx) {
      // rumore "subacqueo" sintetizzato: nessun file audio, nessun autoplay
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.7;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      gain = ctx.createGain(); gain.gain.value = 0;
      src.connect(lp); lp.connect(gain); gain.connect(ctx.destination); src.start();
    }
    if (ctx) { ctx.resume(); gain.gain.setTargetAtTime(on ? 0.22 : 0, ctx.currentTime, 0.4); }
  });
  onLang(() => { btn.querySelector('.sound__txt').textContent = t(btn.getAttribute('aria-pressed') === 'true' ? 'sound.on' : 'sound.off'); });
}
