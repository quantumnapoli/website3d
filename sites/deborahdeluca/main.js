// Deborah De Luca — UNDER PRESSURE · regia dell'esperienza
// Architettura: content.js (dati verificati) → state.js (stato unico) → director() (scroll → stato) → surface.js (shader)
// + audio.js (Web Audio/FFT) + signature.js (poster generativo). Ogni animazione legge o scrive lo stato centrale.
import { gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback } from './_shared/engine/core.js';
import { state, isMobile, isTouch, reducedMotion } from './js/state.js';
import { createSurface, makeOriginPlate } from './js/surface.js';
import { setAudio, setPressure, releaseThump, updateBands } from './js/audio.js';
import { initSignature } from './js/signature.js';
import * as C from './js/content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const photoOf = (id) => C.photos.find((p) => p.id === id && p.available);

/* ------------------------------------------------------------------ contenuti nel DOM */
function el(tag, attrs = {}, html = '') {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
  if (html) e.innerHTML = html;
  return e;
}
const ext = (href, label, cls = '') => `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${label}</a>`;

function buildContent() {
  $$('[data-platforms]').forEach((ul) => C.platforms.forEach((p) => ul.append(el('li', {}, ext(p.href, `${p.label} ↗`)))));
  C.bio.forEach((b) => $('[data-bio]').append(el('li', {}, `<span class="bio__k mono">${b.k}</span><span class="bio__t">${b.t}</span><p class="bio__d">${b.d}</p>${ext(b.src, 'Fonte ↗', 'src')}`)));
  C.facts.forEach((f) => $('[data-facts]').append(el('li', {}, `<b>${f.v}</b>${ext(f.src, f.l)}`)));
  C.albums.forEach((a, i) => {
    const li = el('li');
    li.innerHTML = `<button type="button" data-i="${i}"><span>0${i + 1}</span><span>${a.title}${a.sub ? ' ' + a.sub : ''}</span><span>${a.year}</span></button>`;
    $('[data-rel-index]').append(li);
  });
  // tour
  const months = { DIC: 'dicembre' };
  C.dates.forEach((d, i) => {
    const li = el('li', { class: 'date', 'data-i': i });
    li.innerHTML = `<div class="date__when mono"><b>${d.day}</b>${d.month} ${d.year} · ${d.weekday}</div>
      <div><p class="date__city">${d.city}</p><span class="date__venue mono">${d.venue} · ${d.city}, ${d.country} — ${d.detail}</span></div>
      <div class="date__go">${ext(d.tickets, 'Biglietti ↗', 'btn')}${ext(d.source, 'Fonte della data ↗', 'src')}</div>`;
    li.setAttribute('aria-label', `${d.day} ${months[d.month] || d.month} ${d.year}, ${d.city}, ${d.venue}`);
    $('[data-dates]').append(li);
  });
  C.TOUR_SOURCES.forEach((s) => $('[data-tour-sources]').append(el('li', {}, ext(s.href, `${s.label} ↗`))));
  // solamente
  C.singles.forEach((s) => $('[data-cat]').append(el('li', {}, `<a href="${s.link}" target="_blank" rel="noopener"><span class="cat__no mono">${s.cat || 'SOLAMENTE'}</span><span class="cat__t">${s.title}${s.feat ? ` <small class="mono">${s.feat}</small>` : ''}</span><span class="cat__d mono">${s.date}</span></a>`)));
  C.albums.slice().reverse().forEach((a) => {
    const d = el('div', { class: 'alb' });
    d.innerHTML = `<canvas width="360" height="360" aria-hidden="true"></canvas><h3>${a.title}${a.sub ? ' ' + a.sub : ''}</h3><p class="mono">${a.kind} · ${a.year} · ${a.label}</p>${ext(a.link, a.linkLabel + ' ↗')}`;
    drawGlyph(d.querySelector('canvas'), a.matter, a.id);
    $('[data-paper-albums]').append(d);
  });
  const words = [...C.singles.map((s) => s.cat || s.title), ...C.albums.map((a) => a.title + (a.sub ? ' ' + a.sub : ''))];
  const tk = $('[data-ticker]');
  for (let k = 0; k < 2; k++) words.concat(C.singles.map((s) => s.title)).forEach((w) => tk.append(el('span', {}, w)));
  // archivio
  C.archive.forEach((r) => $('[data-reels]').append(el('li', { class: 'reel' }, `<a href="${r.href}" target="_blank" rel="noopener"><span class="reel__code mono">${r.code}</span><span class="reel__t">${r.title}</span><span class="reel__m mono">${r.meta} ↗</span></a>`)));
}

/** Glifo generativo di una release (stampato sulla carta di Solamente): retino di punti dal suo comportamento. */
function drawGlyph(cv, m, seed) {
  const ctx = cv.getContext('2d');
  const W = cv.width;
  ctx.fillStyle = '#080808'; ctx.fillRect(0, 0, W, W);
  let s = 0; for (const ch of seed) s += ch.charCodeAt(0);
  const n = Math.round(14 + m.density * 22);
  const step = W / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step, y = (j + 0.5) * step;
    const u = i / n - 0.5, v = j / n - 0.5;
    let f;
    if (m.mode === 0) f = 0.5 + 0.5 * Math.sin(u * 4 + s) * Math.cos(v * 3 - s * 0.3);
    else if (m.mode === 1) f = Math.exp(-(u * u + v * v) * 6) * (0.6 + 0.4 * Math.sin((u + v) * 20 * m.freq + s));
    else if (m.mode === 2) f = Math.pow(Math.abs(Math.sin(u * (6 + m.freq * 18) + Math.sin(v * 5 + s) * 1.5)), 3);
    else f = (Math.sin(Math.floor((u + 0.5) * 5) * 12.9 + Math.floor((v + 0.5) * 5) * 78.2 + s) * 0.5 + 0.5) * (0.5 + 0.5 * Math.sin(u * 30));
    const r = Math.max(0, f) * step * 0.48;
    ctx.fillStyle = f > 0.93 ? '#ff3028' : '#e8e6e0';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/* ------------------------------------------------------------------ mappa del cap. 04 */
function buildMap() {
  const svg = $('[data-map]');
  const P = (lon, lat) => [((lon + 30) / 52) * 1000, ((62 - lat) / 28) * 620];
  let g = '';
  for (let lon = -25; lon <= 20; lon += 5) { const [x] = P(lon, 0); g += `<line class="grid" x1="${x}" y1="0" x2="${x}" y2="620"/><text class="lab" x="${x + 4}" y="612">${Math.abs(lon)}°${lon < 0 ? 'W' : 'E'}</text>`; }
  for (let lat = 35; lat <= 60; lat += 5) { const [, y] = P(0, lat); g += `<line class="grid" x1="0" y1="${y}" x2="1000" y2="${y}"/><text class="lab" x="6" y="${y - 4}">${lat}°N</text>`; }
  const [ox, oy] = P(C.origin.lon, C.origin.lat);
  let pts = `<rect class="pt pt--origin" x="${ox - 6}" y="${oy - 6}" width="12" height="12"/><text class="city" text-anchor="end" x="${ox - 14}" y="${oy + 30}">${C.origin.city}</text><text class="lab" text-anchor="end" x="${ox - 14}" y="${oy + 48}">${C.origin.lat.toFixed(2)}°N ${C.origin.lon.toFixed(2)}°E — ORIGINE</text>`;
  C.dates.forEach((d) => {
    const [x, y] = P(d.lon, d.lat);
    const mx = (ox + x) / 2, my = Math.min(oy, y) - 120;
    pts += `<path class="arc" d="M${ox},${oy} Q${mx},${my} ${x},${y}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`;
    pts += `<rect class="pt" x="${x - 5}" y="${y - 5}" width="10" height="10"/><text class="city" x="${x + 12}" y="${y - 12}">${d.city}</text><text class="lab" x="${x + 12}" y="${y + 6}">${d.lat.toFixed(2)}°N ${d.lon.toFixed(2)}°E — ${d.day} ${d.month}</text>`;
  });
  svg.innerHTML = g + pts;
  // in verticale si inquadra il lato est della mappa, dove stanno i punti
  if (window.innerWidth / window.innerHeight < 0.9) svg.setAttribute('preserveAspectRatio', 'xMaxYMid slice');
}

/* ------------------------------------------------------------------ avvio */
const hasGL = webglAvailable();
buildContent();
buildMap();

// piatto tipografico dell'origine (sostituisce la foto finché le foto ufficiali non sono autorizzate)
const plateCv = $('.artist__plate');
{
  const { tex } = makeOriginPlate(1600, 1000);
  const src = tex.image;
  plateCv.width = src.width; plateCv.height = src.height;
  plateCv.getContext('2d').drawImage(src, 0, 0);
}

let surface = null;
const canvas = $('#gl');
if (hasGL) {
  try { surface = createSurface(canvas); } catch (e) { surface = null; }
}
if (!surface) noWebGLFallback();

/* ------------------------------------------------------------------ menu fullscreen (prima di Lenis: chiude prima di scorrere) */
const menu = $('#menu');
const menuBtn = $('.bar__menu');
let lenis = null;
function openMenu(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.querySelector('span').textContent = open ? 'Chiudi' : 'Menu';
  document.body.classList.toggle('menu-open', open);
  if (open) {
    menu.hidden = false;
    lenis && lenis.stop();
    // ingresso a pressione: le voci arrivano schiacciate e si distendono
    gsap.fromTo($$('.menu__list a', menu), { scaleY: 0.12, yPercent: 40, opacity: 0 }, { scaleY: 1, yPercent: 0, opacity: 1, duration: reducedMotion ? 0.01 : 0.7, ease: 'expo.out', stagger: 0.045 });
    gsap.fromTo($('.menu__side', menu), { opacity: 0 }, { opacity: 1, duration: 0.5, delay: 0.25 });
    $('.menu__list a', menu).focus();
  } else {
    lenis && lenis.start();
    gsap.to($$('.menu__list a', menu), { scaleY: 0.1, opacity: 0, duration: reducedMotion ? 0.01 : 0.28, ease: 'power3.in', stagger: 0.02, onComplete: () => { menu.hidden = true; } });
  }
}
menuBtn.addEventListener('click', () => openMenu(menu.hidden));
$$('a', menu).forEach((a) => a.addEventListener('click', () => { if (!menu.hidden) { menu.hidden = true; openMenu(false); } }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { openMenu(false); menuBtn.focus(); } });
// focus intrappolato nel menu aperto
menu.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const f = [menuBtn, ...$$('a', menu)];
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
});
// pressione tipografica: la voce sotto il puntatore si espande, le altre cedono
$$('.menu__list a', menu).forEach((a, i, all) => {
  a.addEventListener('pointerenter', () => all.forEach((b, j) => gsap.to(b, { scaleY: j === i ? 1.12 : 1 - 0.1 / (1 + Math.abs(i - j)), duration: 0.45, ease: 'expo.out' })));
  a.addEventListener('pointerleave', () => all.forEach((b) => gsap.to(b, { scaleY: 1, duration: 0.6, ease: 'expo.out' })));
});

lenis = smoothScroll();

/* ------------------------------------------------------------------ audio */
const soundBtn = $('.bar__sound');
const soundBars = $$('.bar__sound-ico i');
soundBtn.addEventListener('click', async () => {
  const on = !state.audioOn;
  await setAudio(on);
  soundBtn.setAttribute('aria-pressed', String(on));
  $('.bar__sound-label').textContent = on ? 'Sound on' : 'Sound off';
});

/* ------------------------------------------------------------------ cursore */
let cursor = null;
if (!isTouch && !reducedMotion) {
  cursor = el('div', { class: 'cursor', 'aria-hidden': 'true' });
  document.body.append(cursor);
  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.25, ease: 'power3' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.25, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => { cursor.classList.toggle('is-hover', !!e.target.closest('a, button, [data-hover]')); });
}

/* ------------------------------------------------------------------ PRESS TO FEEL */
const pressBtn = $('.press');
const pressMeter = $('.press__meter i');
const pressLabel = $('.press__label');
let touchTimer = 0, touchStart = null;

function pressStart(x, y) {
  if (!surface || state.pressActive) return;
  const hit = x != null ? surface.screenToPlane(x, y) : null;
  const tb = surface.textBase();
  state.pressAt = hit || { x: tb.cx, z: tb.cz };
  state.pressActive = true;
  gsap.killTweensOf(state, 'press');
  pressBtn.classList.add('is-down');
  cursor && cursor.classList.add('is-press');
}
function pressEnd() {
  if (!state.pressActive) return;
  state.pressActive = false;
  const energy = state.press;
  // l'energia accumulata torna indietro: un'onda controllata che parte dal punto premuto
  surface.impulse(state.pressAt.x, state.pressAt.z, 0.16 + energy * 0.5, 0.05 + energy * 0.05);
  surface.impulse(state.pressAt.x, state.pressAt.z, -0.06 * energy, 0.12);
  releaseThump(energy);
  gsap.to(state, { press: 0, duration: 0.28, ease: 'power2.out' });
  pressBtn.classList.remove('is-down');
  cursor && cursor.classList.remove('is-press');
}
pressBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); pressBtn.setPointerCapture(e.pointerId); pressStart(null); });
pressBtn.addEventListener('pointerup', pressEnd);
pressBtn.addEventListener('pointercancel', pressEnd);
pressBtn.addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); pressStart(null); } });
pressBtn.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.key === 'Enter') pressEnd(); });
pressBtn.addEventListener('click', (e) => e.preventDefault());

// tutta la superficie della hero e del cap. 01 è un'area di pressione
['#experience', '#pressure'].forEach((sel) => {
  const area = $(sel);
  area.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    if (e.pointerType === 'mouse') { if (e.button === 0) pressStart(e.clientX, e.clientY); return; }
    // tocco: si preme solo tenendo fermo il dito, così lo scroll non si blocca mai
    touchStart = { x: e.clientX, y: e.clientY };
    clearTimeout(touchTimer);
    touchTimer = setTimeout(() => pressStart(touchStart.x, touchStart.y), 240);
  });
  area.addEventListener('pointermove', (e) => {
    if (touchStart && Math.hypot(e.clientX - touchStart.x, e.clientY - touchStart.y) > 10) { clearTimeout(touchTimer); touchStart = null; }
    if (state.pressActive && e.pointerType === 'mouse' && surface) {
      const hit = surface.screenToPlane(e.clientX, e.clientY);
      if (hit) { state.pressAt.x += (hit.x - state.pressAt.x) * 0.2; state.pressAt.z += (hit.z - state.pressAt.z) * 0.2; }
    }
  });
});
const endTouch = () => { clearTimeout(touchTimer); touchStart = null; pressEnd(); };
window.addEventListener('pointerup', endTouch);
window.addEventListener('pointercancel', endTouch);
window.addEventListener('blur', endTouch);
// nessun menu contestuale mentre si tiene premuto sul telefono
$('#experience').addEventListener('contextmenu', (e) => { if (state.pressActive) e.preventDefault(); });

/* ------------------------------------------------------------------ ScrollTrigger: segmenti della regia */
const pinOpts = (id, len) => ScrollTrigger.create({ trigger: id, start: 'top top', end: `+=${len}%`, pin: true, anticipatePin: 1 });
const stP = pinOpts('#pressure', isMobile ? 120 : 150);
const stA = pinOpts('#artist', isMobile ? 180 : 220);
const stM = pinOpts('#music', isMobile ? 260 : 320);
const stR = pinOpts('#archive', isMobile ? 160 : 200);
const stT = ScrollTrigger.create({ trigger: '#tour', start: 'top bottom', end: 'top top' });
const stS = ScrollTrigger.create({ trigger: '#solamente', start: 'top bottom', end: 'top 30%' });
const stI = ScrollTrigger.create({ trigger: '#info', start: 'top bottom', end: 'top 15%' });

/* camere sul piano della materia */
const K = {
  hero: { x: 0, y: 5.2, z: 2.25, tx: 0, ty: 0, tz: 0.1, fov: 38 },
  graze: isMobile ? { x: 0.3, y: 1.6, z: 4.4, tx: -0.1, ty: 0, tz: -0.5, fov: 50 } : { x: 0.7, y: 1.3, z: 4.2, tx: -0.3, ty: 0, tz: -0.45, fov: 44 },
  top: { x: 0, y: 6.4, z: 0.9, tx: 0, ty: 0, tz: 0, fov: 36 },
  map: { x: 0, y: 7.2, z: 0.7, tx: 0, ty: 0, tz: 0, fov: 40 },
};
const ALB_CAMS = [
  { x: -1.6, y: 2.3, z: 3.4, tx: 0.3, ty: 0, tz: -0.7, fov: 44 },
  { x: 1.8, y: 3.0, z: 2.8, tx: -0.4, ty: 0, tz: -0.3, fov: 42 },
  { x: 0, y: 5.6, z: 1.3, tx: 0, ty: 0, tz: 0, fov: 34 },
  { x: -0.7, y: 1.5, z: 4.6, tx: 0.6, ty: 0, tz: -1.0, fov: 46 },
];
const DEF = { density: 0.4, pulse: 0.55, freq: 0.35, mode: 0, spikes: 0 };
const CAM_KEYS = ['x', 'y', 'z', 'tx', 'ty', 'tz', 'fov'];
function mixCam(c, k, t) { if (t <= 0) return; CAM_KEYS.forEach((key) => { c[key] = lerp(c[key], k[key], t); }); }
function mixMatter(m, k, t) { if (t <= 0) return; ['density', 'pulse', 'freq', 'mode', 'spikes'].forEach((key) => { m[key] = lerp(m[key], k[key], t); }); }

/* ---- DOM per capitolo, aggiornato solo quando cambia ---- */
const lines = $$('.pl');
let lineOn = -1;
function setLine(i) {
  if (i === lineOn) return;
  lines.forEach((l, j) => {
    if (j === i) gsap.fromTo(l, { opacity: 0, y: 30, scaleY: 0.45 }, { opacity: 1, y: 0, scaleY: 1, duration: 0.8, ease: 'expo.out', overwrite: true });
    else if (j === lineOn) gsap.to(l, { opacity: 0, scaleY: 1.5, y: -40, duration: 0.45, ease: 'power3.in', overwrite: true });
  });
  lineOn = i;
}
const bios = $$('.bio li');
let bioOn = -1;
function setBio(i) {
  if (i === bioOn) return;
  bios.forEach((b, j) => {
    if (j === i) gsap.fromTo(b, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', overwrite: true });
    else if (j === bioOn) gsap.to(b, { opacity: 0, y: -20, duration: 0.35, ease: 'power2.in', overwrite: true });
  });
  bioOn = i;
}
let factsOn = false;
function setFacts(on) { if (on === factsOn) return; factsOn = on; gsap.to('.facts', { opacity: on ? 1 : 0, y: on ? 0 : 20, duration: 0.6, ease: 'expo.out', overwrite: true }); }

const MODE_NAMES = ['liscia', 'punte', 'creste', 'celle'];
let albOn = -1;
function setAlbum(i) {
  if (i === albOn) return;
  const a = C.albums[i];
  const title = $('[data-rel-title]');
  const swap = () => {
    title.textContent = a.title;
    $('[data-rel-sub]').textContent = a.sub;
    $('[data-rel-kind]').textContent = a.kind;
    $('[data-rel-year]').textContent = a.year;
    $('[data-rel-label]').textContent = a.label;
    $('[data-rel-note]').textContent = a.note;
    const lk = $('[data-rel-link]'); lk.href = a.link; lk.textContent = a.linkLabel + ' ↗';
    $$('[data-par]').forEach((d) => { d.style.transform = `scaleX(${a.matter[d.dataset.par]})`; });
    $('[data-par-mode]').textContent = MODE_NAMES[a.matter.mode];
    $$('[data-rel-index] button').forEach((b, j) => { b.classList.toggle('is-on', j === i); b.setAttribute('aria-current', j === i ? 'true' : 'false'); });
  };
  if (albOn === -1 || reducedMotion) { swap(); }
  else {
    // il titolo viene schiacciato fuori e il nuovo si distende: la pressione come transizione tipografica
    gsap.timeline()
      .to(title, { yPercent: 105, scaleY: 0.3, duration: 0.3, ease: 'power3.in' })
      .add(swap)
      .fromTo(title, { yPercent: -105, scaleY: 1.8 }, { yPercent: 0, scaleY: 1, duration: 0.7, ease: 'expo.out' });
    gsap.fromTo(['.rel__note', '.rel__link', '.rel__kind'], { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.3 });
  }
  albOn = i;
}
$$('[data-rel-index] button').forEach((b) => b.addEventListener('click', () => {
  const i = +b.dataset.i;
  const y = stM.start + (i / (C.albums.length - 1)) * (stM.end - stM.start) * 0.98 + 2;
  if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}));

const reels = $$('.reel');
let reelsOn = -1;
function setReels(n) {
  if (n === reelsOn) return;
  reels.forEach((r, j) => gsap.to(r, { opacity: j < n ? 1 : 0, y: j < n ? 0 : 30, duration: 0.6, ease: 'expo.out', overwrite: true }));
  reelsOn = n;
}

/* ---- video del cap. 06 (scrub, caricato quando si avvicina) ---- */
const vid = $('.archive__video');
let vidReady = false;
ScrollTrigger.create({
  trigger: '#archive', start: 'top 250%', once: true,
  onEnter: () => { vid.src = isMobile ? 'media/matter-mobile.mp4' : 'media/matter.mp4'; vid.preload = 'auto'; vid.load(); vid.addEventListener('loadedmetadata', () => { vidReady = true; }, { once: true }); },
});
const archMedia = $('.archive__media');
const archEnd = $('.archive__end');

/* ---- HUD ---- */
const coordX = $('[data-coord-x]'), coordZ = $('[data-coord-z]'), pVal = $('[data-pressure-val]');
const gaugeI = $('.gauge__track i'), gaugeV = $('.gauge__val');
const mapEl = $('.tour__map'), arcs = $$('.map .arc');

/* ------------------------------------------------------------------ REGIA: progressi di scroll → stato */
function director(dt) {
  const p1 = stP.progress, p2 = stA.progress, p3 = stM.progress, pt = stT.progress, ps = stS.progress, pr = stR.progress, pi = stI.progress;

  // camera
  const cam = { ...K.hero };
  mixCam(cam, K.graze, ease(p1));
  mixCam(cam, K.top, ease(clamp01(p2 / 0.35)));
  const N = C.albums.length;
  const af = clamp01((p3 - 0.06) / 0.88) * (N - 1);
  const i0 = Math.min(N - 2, Math.floor(af));
  const sMix = smooth(0.3, 0.7, af - i0);
  const albCam = { ...ALB_CAMS[i0] };
  mixCam(albCam, ALB_CAMS[i0 + 1], sMix);
  const enterM = ease(clamp01(p3 / 0.1));
  mixCam(cam, albCam, enterM);
  mixCam(cam, K.map, ease(pt));
  mixCam(cam, K.hero, ease(pi));
  // micro-parallasse del puntatore sulla camera (profondità)
  const px = (ptr.x / window.innerWidth - 0.5), py = (ptr.y / window.innerHeight - 0.5);
  cam.x += px * 0.25; cam.z += py * 0.18;
  Object.assign(state.cam, cam);

  // materia
  const m = { ...DEF };
  const am = { ...C.albums[i0].matter };
  mixMatter(am, C.albums[i0 + 1].matter, sMix);
  mixMatter(m, am, enterM * (1 - ease(pt)));
  mixMatter(m, DEF, ease(pi));
  state.density = m.density; state.pulse = m.pulse; state.freq = m.freq; state.mode = m.mode;
  state.tension = ease(clamp01(p1 / 0.8)) * (1 - ease(clamp01(p2 / 0.3)));
  state.spikesBase = m.spikes;
  state.textAmp = Math.max(1 - ease(clamp01(p3 / 0.14)), ease(pi));
  state.textSquash = state.press * 0.9 + state.tension * 0.12;
  state.reveal = ease(clamp01((p2 - 0.1) / 0.3)) * (1 - ease(clamp01((p2 - 0.86) / 0.14)));
  state.fracture = ease(pt) * (1 - ease(pi));
  state.surfaceOpacity = pi > 0 ? ease(pi) : 1 - ease(ps);
  if (surface) surface.uniforms.uPhotoZoom.value = 1.32 - p2 * 0.3;

  // DOM: capitolo 01
  setLine(p1 < 0.08 ? -1 : p1 < 0.38 ? 0 : p1 < 0.68 ? 1 : 2);
  gaugeI.style.transform = `scaleX(${state.tension.toFixed(3)})`;
  gaugeV.textContent = String(Math.round(state.tension * 100)).padStart(3, '0');
  // capitolo 02
  setBio(p2 < 0.36 ? -1 : p2 < 0.56 ? 0 : p2 < 0.74 ? 1 : 2);
  setFacts(p2 > 0.62 && p2 < 0.99);
  // capitolo 03
  setAlbum(sMix < 0.5 ? i0 : i0 + 1);
  // capitolo 04
  const mo = clamp01((pt - 0.55) / 0.4);
  mapEl.style.opacity = String(mo);
  arcs.forEach((a) => a.setAttribute('stroke-dashoffset', String(1 - clamp01((pt - 0.6) / 0.4))));
  // capitolo 06
  const open = ease(clamp01(pr / 0.3));
  const close = ease(clamp01((pr - 0.72) / 0.25));
  const ins = 30 * (1 - open) + 12 * close;
  archMedia.style.clipPath = `inset(${ins}% ${ins}% ${ins}% ${ins}%)`;
  archMedia.style.opacity = String(1 - close * 0.85);
  setReels(pr < 0.3 ? 0 : pr < 0.42 ? 1 : pr < 0.54 ? 2 : pr < 0.74 ? 3 : 0);
  archEnd.style.opacity = String(clamp01((pr - 0.76) / 0.12));
  archEnd.style.transform = `scaleY(${lerp(0.5, 1, clamp01((pr - 0.76) / 0.16))})`;
  if (vidReady && !vid.seeking && pr > 0 && pr < 1) {
    const t = clamp01(pr / 0.9) * (vid.duration - 0.05);
    if (Math.abs(vid.currentTime - t) > 1 / 30) vid.currentTime = t;
  }
}

const ptr = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
window.addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });

/* ------------------------------------------------------------------ loop unico */
let last = performance.now();
gsap.ticker.add(() => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // pressione: cresce in ~2,4 s con una curva che resiste verso la fine
  if (state.pressActive) state.press = Math.min(1, state.press + dt * (1 - state.press * 0.55) / 1.6);
  setPressure(state.press);
  pressMeter.style.transform = `scaleX(${state.press.toFixed(3)})`;
  pressLabel.style.transform = `scaleY(${(1 - state.press * 0.45).toFixed(3)}) scaleX(${(1 + state.press * 0.06).toFixed(3)})`;

  const hit = updateBands();
  soundBars.forEach((b, i) => { b.style.height = `${3 + (state.audioOn ? [state.low, state.mid, state.high][i] * 9 : 0)}px`; });

  director(dt);

  if (surface) {
    // i colpi di cassa (reali o simulati) increspano la materia vicino al nome
    if (hit && state.surfaceOpacity > 0.05 && !reducedMotion) {
      const tb = surface.textBase();
      const k = 0.035 + state.pulse * 0.05;
      surface.impulse(tb.cx + (Math.random() - 0.5) * tb.w * 0.9, tb.cz + (Math.random() - 0.5) * tb.h * 0.8, -k, 0.025 + state.density * 0.015);
    }
    surface.frame(dt);
    const h = surface.screenToPlane(ptr.x, ptr.y);
    if (h && coordX) { coordX.textContent = h.x.toFixed(2); coordZ.textContent = h.z.toFixed(2); }
    if (pVal) pVal.textContent = 'P ' + String(Math.round(state.press * 100)).padStart(3, '0');
  }
});

/* ------------------------------------------------------------------ capitolo corrente nella barra, carta chiara */
const barChapter = $('.bar__chapter');
$$('main section[data-chapter]').forEach((s) => ScrollTrigger.create({
  // le sezioni pinnate si misurano sul loro pin-spacer, che comprende tutta la durata del pin
  trigger: s.parentElement.classList.contains('pin-spacer') ? s.parentElement : s, start: 'top 50%', end: 'bottom 50%',
  onToggle: (self) => {
    if (!self.isActive) return;
    barChapter.innerHTML = `<b>${s.dataset.chapter}</b> ${s.dataset.title}`;
    state.chapter = s.id;
    // barra piena solo nelle sezioni a flusso libero, dove il testo le scorre sotto
    document.body.classList.toggle('bar-solid', ['tour', 'signature', 'info'].includes(s.id));
  },
}));
ScrollTrigger.create({ trigger: '#solamente', start: `top ${isMobile ? 56 : 64}px`, end: `bottom ${isMobile ? 56 : 64}px`, toggleClass: { targets: document.body, className: 'on-paper' } });

/* ------------------------------------------------------------------ 05 Solamente: cambio di registro */
gsap.fromTo('.paper__wipe', { scaleY: 1 }, { scaleY: 0, ease: 'none', transformOrigin: '50% 0%', scrollTrigger: { trigger: '#solamente', start: 'top 85%', end: 'top 15%', scrub: true } });
gsap.fromTo('.mast__title span', { scaleY: 0.25 }, { scaleY: 1, ease: 'none', stagger: 0.15, scrollTrigger: { trigger: '.mast', start: 'top 85%', end: 'top 25%', scrub: true } });
gsap.fromTo('[data-ticker]', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.ticker', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.from('.cat li', { y: 30, opacity: 0, stagger: 0.06, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: '.cat', start: 'top 85%' } });
gsap.from('.alb', { y: 40, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.paper__albums', start: 'top 88%' } });

/* ------------------------------------------------------------------ 04 date: anteprima al passaggio + elenco compatto */
const peek = $('.peek'), peekCv = $('.peek canvas'), peekTxt = $('.peek__txt');
function drawPeek(d) {
  const W = 560, H = 360;
  peekCv.width = W; peekCv.height = H;
  const ctx = peekCv.getContext('2d');
  const ph = photoOf(d.photo);
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(0, 0, W, H);
  if (ph) { const img = new Image(); img.onload = () => { const s = Math.max(W / img.width, H / img.height); ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); }; img.src = ph.src; return; }
  ctx.fillStyle = '#e8e6e0'; ctx.font = '400 150px Anton, Impact, sans-serif'; ctx.textBaseline = 'top';
  const w = ctx.measureText(d.city.toUpperCase()).width;
  ctx.save(); ctx.translate(24, 30); ctx.scale((W - 48) / w, 1); ctx.fillText(d.city.toUpperCase(), 0, 0); ctx.restore();
  ctx.font = '500 20px "JetBrains Mono", monospace'; ctx.fillStyle = '#8f8f8f';
  ctx.fillText(`${d.lat.toFixed(4)}°N  ${d.lon.toFixed(4)}°E`, 24, H - 70);
  ctx.fillStyle = '#ff3028'; ctx.fillRect(W - 44, H - 72, 20, 20);
  ctx.fillStyle = '#e8e6e0'; ctx.fillText(d.venue.toUpperCase(), 24, H - 40);
}
if (!isTouch) {
  const pxTo = gsap.quickTo(peek, 'x', { duration: 0.4, ease: 'power3' });
  const pyTo = gsap.quickTo(peek, 'y', { duration: 0.4, ease: 'power3' });
  $$('.date').forEach((row) => {
    row.addEventListener('pointerenter', () => {
      const d = C.dates[+row.dataset.i];
      drawPeek(d);
      peekTxt.textContent = `${d.weekday} ${d.day} ${d.month} ${d.year} — ${d.venue}, ${d.city}. ${d.detail}`;
      gsap.to(peek, { opacity: 1, scale: 1, duration: 0.3 });
    });
    row.addEventListener('pointermove', (e) => { pxTo(Math.min(e.clientX + 24, window.innerWidth - 300)); pyTo(e.clientY - 200); });
    row.addEventListener('pointerleave', () => gsap.to(peek, { opacity: 0, duration: 0.2 }));
  });
}
$('[data-compact]').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', String(on));
  $('[data-dates]').classList.toggle('is-compact', on);
  ScrollTrigger.refresh();
});
gsap.utils.toArray('.date__city').forEach((c) => gsap.from(c, { scaleY: 0.3, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 90%' } }));
gsap.from('.tour__title', { yPercent: 30, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.tour__title', start: 'top 85%' } });

/* ------------------------------------------------------------------ chiusura */
gsap.from('.info__claim', { scaleY: 0.3, transformOrigin: '0 100%', opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.info__claim', start: 'top 80%' } });
gsap.from('.sig__title', { scaleY: 0.3, transformOrigin: '0 100%', opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.sig__title', start: 'top 85%' } });

/* ------------------------------------------------------------------ Pressure Signature */
initSignature($('#signature'), { onPressure: (p) => setPressure(p) });

/* ------------------------------------------------------------------ caricamento progressivo */
const loaderWord = $('.loader__word'), loaderPct = $('.loader__pct'), loaderBar = $('.loader__bar i');
const progress = { v: 0 };
gsap.to(progress, { v: 0.7, duration: 1.2, ease: 'power2.out', onUpdate: () => { loaderPct.textContent = String(Math.round(progress.v * 100)).padStart(3, '0'); loaderBar.style.transform = `scaleX(${progress.v})`; loaderWord.style.transform = `scaleY(${1 - progress.v * 0.4})`; } });

async function boot() {
  await Promise.race([
    Promise.all([document.fonts.load('400 200px Anton'), document.fonts.load('500 20px "JetBrains Mono"'), document.fonts.ready]),
    new Promise((r) => setTimeout(r, 3500)),
  ]);
  if (surface) {
    surface.setText(['DEBORAH', 'DE LUCA']);
    const portrait = window.innerWidth / window.innerHeight < 0.9;
    const ph = photoOf(portrait ? 'portrait-mobile' : 'portrait') || photoOf('portrait');
    if (ph) {
      const img = new Image();
      img.decoding = 'async';
      img.src = ph.src;
      await img.decode().catch(() => {});
      const THREE = await import('three');
      const tex = new THREE.Texture(img); tex.needsUpdate = true; tex.colorSpace = THREE.SRGBColorSpace;
      surface.setPhoto(tex, img.width / img.height);
    } else {
      const plate = makeOriginPlate(portrait ? 1000 : 1600, portrait ? 1500 : 1000);
      surface.setPhoto(plate.tex, plate.w / plate.h);
    }
    if (!C.photos.some((p) => p.available)) $('[data-photo-credit]').textContent = 'Scampia, Napoli — 40°53′59″N 14°14′19″E · foto ufficiali in attesa di autorizzazione';
  }
  gsap.killTweensOf(progress);
  gsap.to(progress, {
    v: 1, duration: 0.4, ease: 'power2.out',
    onUpdate: () => { loaderPct.textContent = String(Math.round(progress.v * 100)).padStart(3, '0'); loaderBar.style.transform = `scaleX(${progress.v})`; loaderWord.style.transform = `scaleY(${1 - progress.v * 0.4})`; },
    onComplete: () => {
      document.documentElement.classList.add('is-ready');
      const loader = $('.loader');
      // la parola si schiaccia e la materia appare: primo impulso entro due secondi
      gsap.timeline()
        .to(loaderWord, { scaleY: 0.04, duration: 0.45, ease: 'power4.in' })
        .to(loader, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut', onComplete: () => loader.remove() }, '-=0.1')
        .add(() => { if (surface) { const tb = surface.textBase(); surface.impulse(tb.cx, tb.cz, 0.5, 0.09); } }, '-=0.5')
        .from(['.hero__kicker', '.hero__claim', '.press', '.hero__scroll', '.hero__coords'], { opacity: 0, y: 16, duration: 0.8, ease: 'expo.out', stagger: 0.06 }, '-=0.2');
      ScrollTrigger.refresh();
    },
  });
}
boot();
