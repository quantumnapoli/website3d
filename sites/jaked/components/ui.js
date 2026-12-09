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
const typeLabel = () => (current === 'en'
  ? { diretto: 'Direct', affiliato: 'Affiliated', outlet: 'Outlet', corner: 'Corner' }
  : { diretto: 'Diretto', affiliato: 'Affiliato', outlet: 'Outlet', corner: 'Corner' });
const n2 = (i) => String(i + 1).padStart(2, '0');
/** etichetta accessibile di un punto vendita (pin della mappa) */
export const storeLabel = (i) => n2(i) + ' ' + stores[i].city + ', ' + typeLabel()[stores[i].type];

// Lista, filtri, ricerca e scheda del punto attivo. Con la mappa (components/storemap.js) i pin seguono
// filtri e ricerca, e lista e pin si accendono a vicenda. Il numero di ogni negozio è fisso: pin = riga.
export function initStores(map) {
  const list = $('.stores__list'), input = $('.stores__search input'), card = $('.map__card');
  let filter = 'all', active = -1;
  const go = (s) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(('Jaked ' + s.city + ' ' + s.addr).trim());
  function renderCard() {
    if (!card) return;
    if (active < 0) {
      card.innerHTML = '<span class="map__card-n">' + stores.length + '</span><span class="map__card-k mono">' + t('stores.count') + '</span><span class="map__card-h">' + t('stores.hint') + '</span>';
      return;
    }
    const s = stores[active];
    card.innerHTML = '<span class="map__card-k mono">' + n2(active) + ' · ' + typeLabel()[s.type] + '</span>'
      + '<strong class="map__card-c">' + s.city + '</strong>'
      + (s.addr ? '<span class="map__card-a">' + s.addr + '</span>' : '')
      + '<a class="store__go" href="' + go(s) + '" target="_blank" rel="noopener">' + t('stores.dir1') + '</a>';
  }
  function activate(i) {
    if (i === active) return;
    active = i;
    $$('.store', list).forEach((li) => li.classList.toggle('is-active', +li.dataset.i === i));
    if (map) map.setActive(i);
    renderCard();
  }
  function render() {
    const q = input.value.trim().toLowerCase();
    list.innerHTML = '';
    const shown = new Set();
    stores.forEach((s, i) => {
      if (!((filter === 'all' || s.type === filter) && (!q || (s.city + ' ' + s.addr).toLowerCase().includes(q)))) return;
      shown.add(i);
      const li = document.createElement('li');
      li.className = 'store' + (i === active ? ' is-active' : '');
      li.dataset.i = i;
      li.innerHTML = '<span class="store__n mono">' + n2(i) + '</span>'
        + '<span class="store__city">' + s.city + '</span>'
        + '<span class="store__addr">' + (s.addr || '&nbsp;') + '</span>'
        + '<span class="store__type mono">' + typeLabel()[s.type] + '</span>'
        + '<a class="store__go" href="' + go(s) + '" target="_blank" rel="noopener">' + t('stores.dir1') + '</a>';
      li.addEventListener('mouseenter', () => activate(i));
      li.addEventListener('focusin', () => activate(i));
      list.appendChild(li);
    });
    if (map) { map.setFilter(shown); map.relabel(); }
    if (active >= 0 && !shown.has(active)) activate(-1); else renderCard();
  }
  $$('.stores__filters .chip').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.f;
    $$('.stores__filters .chip').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    render();
  }));
  input.addEventListener('input', render);
  if (map) map.onPick = (i) => activate(i);
  render();
  onLang(render);
}

// ---------------- musica e suoni ----------------
// Loop strumentale (media/music.mp3, 20 s, gapless). Mai in autoplay: parte dalla scelta del loader
// o dal pulsante dell'header, che resta l'interruttore. Con la scheda nascosta va in pausa.
export const sound = {
  on: false, ctx: null, gain: null, sfxGain: null, src: null, buf: null, data: null, noise: null,
  /** dati già scaricati dal loader (ArrayBuffer o promessa) */
  prime(data) { this.data = data; },
  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = this.ctx = new AC();
    this.gain = ctx.createGain(); this.gain.gain.value = 0; this.gain.connect(ctx.destination);
    this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = 0.8; this.sfxGain.connect(ctx.destination);
    const n = ctx.sampleRate; this.noise = ctx.createBuffer(1, n, n);
    const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend().catch(() => {}); else if (this.on) ctx.resume().catch(() => {}); });
    return ctx;
  },
  async load() {
    if (this.buf) return this.buf;
    let ab = await Promise.resolve(this.data);
    if (!ab) ab = await fetch('media/music.mp3').then((r) => r.arrayBuffer()).catch(() => null);
    if (!ab) return null;
    this.buf = await new Promise((res) => this.ctx.decodeAudioData(ab.slice(0), res, () => res(null)));
    return this.buf;
  },
  /** da chiamare dentro un gesto dell'utente */
  async set(on) {
    this.on = on; paintSound();
    const ctx = this.ensure(); if (!ctx) return;
    if (on) await ctx.resume().catch(() => {});
    if (on && !this.src) {
      const b = await this.load(); if (!b || !this.on) return;
      const s = this.src = ctx.createBufferSource(); s.buffer = b; s.loop = true;
      // loop senza buchi: salta il silenzio dell'encoder MP3 in testa e chiude a 20 s esatti
      const d = b.getChannelData(0); let i = 0; const max = Math.min(d.length, b.sampleRate * 0.1);
      while (i < max && Math.abs(d[i]) < 1e-4) i++;
      const off = i / b.sampleRate;
      if (b.duration > 20.005) { s.loopStart = off; s.loopEnd = Math.min(b.duration, off + 20); }
      s.connect(this.gain); s.start(0, off);
    }
    const t = ctx.currentTime, g = this.gain.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(on ? 0.42 : 0, t + (on ? 2.4 : 0.6));
  },
  /** tuffo: soffio che scende e colpo sordo nell'acqua */
  splash() {
    const ctx = this.ctx; if (!ctx || !this.on || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(260, t + 1.3);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    s.connect(f); f.connect(g); g.connect(this.sfxGain); s.start(t); s.stop(t + 1.5);
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t + 0.05); o.frequency.exponentialRampToValueAtTime(34, t + 1.1);
    const go = ctx.createGain(); go.gain.setValueAtTime(0.0001, t); go.gain.exponentialRampToValueAtTime(0.35, t + 0.1); go.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(go); go.connect(this.sfxGain); o.start(t); o.stop(t + 1.25);
  },
};

function paintSound() {
  const btn = $('.sound'); if (!btn) return;
  const on = sound.on;
  btn.setAttribute('aria-pressed', String(on));
  btn.querySelector('.sound__txt').textContent = t(on ? 'sound.on' : 'sound.off');
  btn.setAttribute('aria-label', current === 'en' ? (on ? 'Turn music off' : 'Turn music on') : (on ? 'Disattiva la musica' : 'Attiva la musica'));
}

export function initSound() {
  const btn = $('.sound');
  btn.addEventListener('click', () => sound.set(!sound.on));
  onLang(paintSound);
  paintSound();
}
