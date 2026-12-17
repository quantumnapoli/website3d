// Testi HTML e interfaccia. Le comparse sono timeline GSAP in pausa, guidate dal progress globale:
// avanti e indietro producono lo stesso stato. Gli effetti si alternano (split, scala, maschera, clip-path,
// profondità, tipografia spaziale ancorata al 3D, convergenza), mai lo stesso fade ripetuto.
import * as THREE from 'three';
import { gsap } from '../_shared/engine/core.js';
import { CHAPTERS, chapterAt } from './timeline.js';
import { seg, clamp } from './util.js';
import { HOTSPOT_WINDOW } from './interaction.js';
import { BLOCKS, LAB, TOWER_FLOORS, blockToWorld } from './world.js';

// finestre [inizio, fine, durata ingresso, durata uscita] nel progress globale
const WIN = {
  't-1a': [0.022, 0.073, 0.018, 0.012],
  't-1b': [0.075, 0.119, 0.014, 0.01],
  't-2': [0.13, 0.238, 0.024, 0.016],
  't-2s': [0.142, 0.238, 0.02, 0.014],
  't-3a': [0.256, 0.326, 0.02, 0.014],
  't-3b': [0.37, 0.43, 0.026, 0.012],
  't-4a': [0.434, 0.49, 0.016, 0.01],
  't-4b': [0.49, 0.54, 0.014, 0.01],
  't-5': [0.558, 0.59, 0.01, 0.008],
  't-6a': [0.663, 0.723, 0.018, 0.012],
  't-6b': [0.724, 0.78, 0.02, 0.012],
  't-7a': [0.79, 0.847, 0.018, 0.012],
  't-7b': [0.848, 0.902, 0.016, 0.012],
  't-8': [0.958, 9, 0.022, 0],
  't-8s': [0.97, 9, 0.014, 0],
  't-8c': [0.978, 9, 0.014, 0],
};
const MAT_WIN = [[0.588, 0.61], [0.606, 0.628], [0.624, 0.652]];

/** Divide le righe .ln in parole e caratteri (aria-hidden), mantenendo il testo accessibile sull'intestazione. */
function split(part, mode) {
  const lines = [...part.querySelectorAll('.ln')];
  const out = { lines: [], words: [], chars: [], inner: [] };
  lines.forEach((ln) => {
    const sw = ln.querySelector('.sw');
    const text = (sw || ln).textContent;
    if (sw) return out.lines.push(ln);
    ln.textContent = '';
    ln.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.className = 'mi';
    ln.appendChild(inner);
    out.inner.push(inner);
    out.lines.push(ln);
    text.split(/(\s+)/).forEach((w) => {
      if (/^\s+$/.test(w)) { inner.appendChild(document.createTextNode(' ')); return; }
      const ws = document.createElement('span');
      ws.className = 'mi w';
      if (mode === 'words') { ws.textContent = w; out.words.push(ws); }
      else {
        [...w].forEach((ch) => { const c = document.createElement('span'); c.className = 'mi c'; c.textContent = ch; ws.appendChild(c); out.chars.push(c); });
        out.words.push(ws);
      }
      inner.appendChild(ws);
    });
  });
  return out;
}

const prand = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Costruisce la timeline (in unità di progress) per un elemento in base al suo effetto. */
function buildFx(el, fx, [a, b, tin, tout]) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const total = b - a;
  const outAt = total - tout;
  const E = (e) => ({ ease: e });
  gsap.set(el, { opacity: 1 });
  let s;
  switch (fx) {
    case 'split': {
      s = split(el, 'chars');
      s.lines.forEach((l) => l.classList.add('is-mask'));
      tl.fromTo(s.chars, { yPercent: 118, rotate: 7 }, { yPercent: 0, rotate: 0, duration: tin * 0.6, stagger: { amount: tin * 0.4 }, ...E('expo.out') }, 0);
      if (tout) tl.to(s.chars, { yPercent: -118, duration: tout * 0.6, stagger: { amount: tout * 0.4 }, ...E('power2.in') }, outAt);
      break;
    }
    case 'scale': {
      s = split(el, 'words');
      gsap.set(el, { transformOrigin: '100% 50%' });
      tl.fromTo(el, { scale: 2.1, opacity: 0 }, { scale: 1, opacity: 1, duration: tin, ...E('expo.out') }, 0);
      tl.fromTo(s.words, { xPercent: (i) => 40 + i * 25 }, { xPercent: 0, duration: tin, ...E('expo.out') }, 0);
      if (tout) tl.to(el, { scale: 0.82, yPercent: -30, opacity: 0, duration: tout, ...E('power2.in') }, outAt);
      break;
    }
    case 'mask': {
      s = split(el, 'words');
      s.lines.forEach((l) => l.classList.add('is-mask'));
      tl.fromTo(s.inner, { yPercent: 108 }, { yPercent: 0, duration: tin * 0.75, stagger: tin * 0.25, ...E('power4.out') }, 0);
      if (tout) tl.to(s.inner, { yPercent: -108, duration: tout * 0.75, stagger: tout * 0.25, ...E('power3.in') }, outAt);
      break;
    }
    case 'clip': {
      tl.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: tin, ...E('power3.inOut') }, 0);
      if (tout) tl.to(el, { clipPath: 'inset(0% 0% 0% 100%)', duration: tout, ...E('power3.in') }, outAt);
      break;
    }
    case 'depth': {
      s = split(el, 'chars');
      gsap.set(s.inner, { transformPerspective: 900, transformOrigin: '50% 50% -200px' });
      tl.fromTo(s.inner, { z: -1400, rotateX: 24, opacity: 0 }, { z: 0, rotateX: 0, opacity: 1, duration: tin, ...E('expo.out') }, 0);
      if (tout) tl.to(s.inner, { z: 520, opacity: 0, duration: tout, ...E('power2.in') }, outAt);
      break;
    }
    case 'rise': {
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 24 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: tin, ...E('power3.out') }, 0);
      if (tout) tl.to(el, { clipPath: 'inset(0% 0% 100% 0%)', yPercent: -18, duration: tout, ...E('power3.in') }, outAt);
      break;
    }
    case 'flip': {
      s = split(el, 'words');
      gsap.set(s.words, { transformPerspective: 700, transformOrigin: '50% 100% -20px' });
      tl.fromTo(s.words, { rotateX: -96, opacity: 0 }, { rotateX: 0, opacity: 1, duration: tin * 0.6, stagger: { amount: tin * 0.4 }, ...E('power3.out') }, 0);
      if (tout) tl.to(s.words, { rotateX: 90, opacity: 0, duration: tout * 0.7, stagger: { amount: tout * 0.3 }, ...E('power2.in') }, outAt);
      break;
    }
    case 'maskx': {
      s = split(el, 'words');
      s.lines.forEach((l) => l.classList.add('is-mask'));
      tl.fromTo(s.inner, { xPercent: -104 }, { xPercent: 0, duration: tin, ...E('expo.out') }, 0);
      if (tout) tl.to(s.inner, { xPercent: 104, duration: tout, ...E('power3.in') }, outAt);
      break;
    }
    case 'scatter': {
      s = split(el, 'chars');
      tl.fromTo(s.chars, {
        x: (i) => (prand(i) - 0.5) * 420, y: (i) => (prand(i, 2) - 0.5) * 260, rotate: (i) => (prand(i, 3) - 0.5) * 80, opacity: 0,
      }, { x: 0, y: 0, rotate: 0, opacity: 1, duration: tin * 0.7, stagger: { amount: tin * 0.3, from: 'random' }, ...E('power4.out') }, 0);
      if (tout) tl.to(s.chars, { y: -60, opacity: 0, duration: tout * 0.6, stagger: { amount: tout * 0.4, from: 'end' }, ...E('power2.in') }, outAt);
      break;
    }
    case 'zoom': {
      s = split(el, 'words');
      gsap.set(s.inner, { transformOrigin: '0% 50%' });
      tl.fromTo(s.inner, { scaleX: 0.02, opacity: 0 }, { scaleX: 1, opacity: 1, duration: tin, ...E('expo.inOut') }, 0);
      if (tout) tl.to(s.inner, { scaleY: 0.02, opacity: 0, duration: tout, ...E('power3.in') }, outAt);
      break;
    }
    case 'slide': {
      s = split(el, 'words');
      tl.fromTo(s.words, { x: (i) => (i % 2 ? 1 : -1) * (260 + i * 70), opacity: 0 }, { x: 0, opacity: 1, duration: tin, stagger: { amount: tin * 0.2 }, ...E('expo.out') }, 0);
      if (tout) tl.to(s.words, { x: (i) => (i % 2 ? -1 : 1) * 200, opacity: 0, duration: tout, ...E('power2.in') }, outAt);
      break;
    }
    case 'clipv': {
      tl.fromTo(el, { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: tin, ...E('expo.inOut') }, 0);
      if (tout) tl.to(el, { clipPath: 'inset(50% 0% 50% 0%)', duration: tout, ...E('power3.in') }, outAt);
      break;
    }
    case 'converge': {
      s = split(el, 'chars');
      gsap.set(s.chars, { transformPerspective: 800 });
      tl.fromTo(s.chars, {
        x: (i) => (prand(i, 5) - 0.5) * 900, y: (i) => (prand(i, 6) - 0.5) * 500, z: (i) => -600 - prand(i, 7) * 900, opacity: 0,
      }, { x: 0, y: 0, z: 0, opacity: 1, duration: tin, stagger: { amount: tin * 0.25, from: 'center' }, ...E('expo.out') }, 0);
      break;
    }
    case 'cta': {
      gsap.set(el, { transformPerspective: 800 });
      tl.fromTo(el, { yPercent: 60, rotateX: -70, opacity: 0 }, { yPercent: 0, rotateX: 0, opacity: 1, duration: tin, ...E('expo.out') }, 0);
      break;
    }
    default: {
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: tin }, 0);
      if (tout) tl.to(el, { opacity: 0, duration: tout }, outAt);
    }
  }
  tl.to({}, { duration: Math.max(0.0001, total - tl.duration()) });
  return { tl, a, b, total, el, last: -1 };
}

export function createOverlays({ camera, timeline, tower, lab, mode }) {
  const root = document.documentElement;
  const items = [];
  const v = new THREE.Vector3();
  const W = () => window.innerWidth, H = () => window.innerHeight;

  // accessibilità: il testo completo resta sull'intestazione
  document.querySelectorAll('.hl').forEach((h) => h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim()));

  if (mode === '3d') {
    root.classList.add('is-3d');
    for (const [cls, w] of Object.entries(WIN)) {
      const el = document.querySelector(`.${cls}`);
      if (!el) continue;
      const fx = cls === 't-8c' ? 'cta' : el.dataset.fx;
      if (fx === 'spatial') continue;
      items.push(buildFx(el, fx, w));
    }
    // numerazione dei capitoli: clip da sinistra, uscita in alto
    document.querySelectorAll('.chapter').forEach((sec, i) => {
      const n = sec.querySelector('.num');
      const c = CHAPTERS[i];
      if (!n) return;
      items.push(buildFx(n, 'clip', [c.a + (i ? 0.004 : 0.012), i === 7 ? 9 : c.b - 0.002, 0.008, 0.006]));
    });
  }

  // ---------- tipografia spaziale (cap. 05): parole collocate nello spazio 3D ----------
  const spatialWords = [...document.querySelectorAll('.t-5 .ln')];
  const spatialAnchors = [[LAB[0] + 10, LAB[1] + 1.6, LAB[2] - 5], [LAB[0] + 14, LAB[1] + 0.4, LAB[2] + 5.5], [LAB[0] + 19, LAB[1] - 3, LAB[2] - 2.5]].map((a) => new THREE.Vector3(...a));
  const spatialPart = document.querySelector('.t-5');
  const mats = [...document.querySelectorAll('.mat')];
  const matsWrap = document.querySelector('.mats');
  const matAnchors = [lab.anchors.steel, lab.anchors.concrete, lab.anchors.glass];
  const hotspotsWrap = document.querySelector('.hotspots');
  const hotspots = [...document.querySelectorAll('.hotspot')];
  const leaderSvg = document.querySelector('.leaders');
  const leaders = [];
  if (leaderSvg) {
    leaderSvg.innerHTML = '';
    hotspots.forEach(() => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'leader');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('class', 'leader__end'); dot.setAttribute('r', '3');
      leaderSvg.append(path, dot);
      leaders.push({ path, dot });
    });
  }
  const level = document.querySelector('.level');
  const levelV = level && level.querySelector('.level__v');

  const project = (vec) => {
    v.copy(vec).project(camera);
    // coordinate arrotondate al pixel: testo nitido e identico a parità di progress
    return { x: Math.round((v.x * 0.5 + 0.5) * W()), y: Math.round((-v.y * 0.5 + 0.5) * H()), ok: v.z < 1 && v.z > -1 };
  };

  // ---------- interfaccia: indicatore, progress, menu ----------
  const railBtns = [...document.querySelectorAll('.rail__list button')];
  const railNum = document.querySelector('.rail__num');
  const railName = document.querySelector('.rail__name');
  const fill = document.querySelector('.progress__fill');
  const val = document.querySelector('.progress__val');
  const hint = document.querySelector('.progress__hint');
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  const menuLinks = [...menu.querySelectorAll('a')];
  const sections = CHAPTERS.map((c) => document.getElementById(c.id));

  const openMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    menuBtn.querySelector('.menu-btn__label').textContent = open ? 'Chiudi' : 'Capitoli';
    if (open) {
      gsap.fromTo(menuLinks, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, stagger: 0.04, ease: 'expo.out' });
      (menuLinks.find((a) => a.getAttribute('aria-current') === 'true') || menuLinks[0]).focus();
    } else menuBtn.focus();
  };
  menuBtn.addEventListener('click', () => openMenu(menu.hidden));
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); openMenu(false); }
    if (e.key === 'Tab') {
      // focus confinato tra pulsante e voci del menu
      const f = [menuBtn, ...menuLinks];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  menuBtn.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) openMenu(false); });
  menuLinks.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); openMenu(false); timeline.goTo(i); }));
  railBtns.forEach((b) => b.addEventListener('click', () => timeline.goTo(Number(b.dataset.go))));
  document.querySelector('.brand').addEventListener('click', (e) => { e.preventDefault(); timeline.goTo(0); });
  document.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); sections[0].setAttribute('tabindex', '-1'); sections[0].focus({ preventScroll: true }); });
  // tastiera: pagina su/giù tra i capitoli quando nessun controllo ha il focus
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !menu.hidden || document.querySelector('dialog[open]')) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (e.key === 'PageDown' || (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A')) { e.preventDefault(); timeline.goTo(Math.min(7, timeline.state.chapter + 1)); }
    if (e.key === 'PageUp') { e.preventDefault(); timeline.goTo(Math.max(0, timeline.state.chapter - 1)); }
  });

  // ---------- dialog della CTA ----------
  const dlg = document.getElementById('project-dialog');
  const cta = document.querySelector('.cta');
  cta.addEventListener('click', () => { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); dlg.querySelector('.dialog__close').focus(); });
  dlg.querySelector('.dialog__close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => cta.focus());

  let lastCh = -1;
  function setChapter(ch) {
    if (ch === lastCh) return;
    lastCh = ch;
    railBtns.forEach((b, i) => b.setAttribute('aria-current', String(i === ch)));
    menuLinks.forEach((a, i) => a.setAttribute('aria-current', String(i === ch)));
    railNum.textContent = CHAPTERS[ch].n;
    railName.textContent = CHAPTERS[ch].name;
    sections.forEach((s, i) => s.classList.toggle('is-live', i === ch));
  }

  let lastP = -1;
  function update(p) {
    const ch = chapterAt(p);
    setChapter(ch);
    if (p !== lastP) {
      fill.style.transform = `scaleX(${p.toFixed(4)})`;
      val.textContent = String(Math.round(p * 100)).padStart(3, '0');
      hint.style.opacity = String(1 - seg(p, 0.004, 0.02));
    }
    if (mode !== '3d') { lastP = p; return; }

    if (p !== lastP) {
      for (const it of items) {
        const t = clamp(p - it.a, 0, it.total);
        if (t === it.last) continue;
        it.last = t;
        it.tl.time(t, false);
      }
    }

    // parole spaziali
    const sOn = seg(p, WIN['t-5'][0], WIN['t-5'][0] + WIN['t-5'][2]) * (1 - seg(p, WIN['t-5'][1] - WIN['t-5'][3], WIN['t-5'][1]));
    spatialPart.style.opacity = sOn > 0 ? '1' : '0';
    if (sOn > 0) {
      spatialWords.forEach((w, i) => {
        const pr = project(spatialAnchors[i]);
        const local = clamp(sOn * 1.4 - i * 0.2);
        const d = camera.position.distanceTo(spatialAnchors[i]);
        const sc = clamp(14 / d, 0.55, 1.35);
        w.style.opacity = pr.ok ? local.toFixed(3) : '0';
        const hw = (w.offsetWidth * sc) / 2 + 12;
        const hh = (w.offsetHeight * sc) / 2;
        const sx = Math.round(clamp(pr.x, hw, W() - hw - (W() < 760 ? 40 : 70))), sy = Math.round(clamp(pr.y, 140 + hh, H() - 70 - hh));
        w.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(sc * (0.85 + 0.15 * local)).toFixed(3)})`;
      });
    }

    // etichette dei materiali ancorate agli oggetti
    let anyMat = false;
    mats.forEach((m, i) => {
      const [a, b] = MAT_WIN[i];
      const o = seg(p, a, a + 0.008) * (1 - seg(p, b - 0.008, b));
      if (o <= 0) { if (m.style.opacity !== '0') m.style.opacity = '0'; return; }
      anyMat = true;
      const pr = project(matAnchors[i]);
      m.style.opacity = pr.ok ? o.toFixed(3) : '0';
      const half = Math.min(m.offsetWidth / 2 + 16, W() / 2);
      const mx = clamp(pr.x, half, W() - half - (W() < 760 ? 40 : 70));
      const my = clamp(pr.y, 90, H() - 110);
      m.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) translate(-50%, 0) translateY(${((1 - o) * 18).toFixed(1)}px)`;
    });
    matsWrap.style.opacity = anyMat ? '1' : '0';

    // hotspot dell'esploso: pulsanti HTML ancorati ai componenti, linee tecniche dal componente all'etichetta
    const hOn = seg(p, HOTSPOT_WINDOW[0], HOTSPOT_WINDOW[0] + 0.008) * (1 - seg(p, HOTSPOT_WINDOW[1] - 0.006, HOTSPOT_WINDOW[1]));
    hotspotsWrap.style.opacity = hOn > 0 ? '1' : '0';
    hotspotsWrap.style.visibility = hOn > 0.05 ? 'visible' : 'hidden';
    hotspotsWrap.style.pointerEvents = hOn > 0.5 ? 'auto' : 'none';
    leaderSvg.style.opacity = hOn.toFixed(3);
    if (hOn > 0) {
      hotspots.forEach((h, i) => {
        const g = Number(h.dataset.group);
        const a = tower.anchors[g] && tower.anchors[g][0];
        if (!a) return;
        const pr = project(v.set(a[0], a[1], a[2]));
        const off = W() < 760 ? [12, -54 - i * 6] : [34, -66 + (i % 2) * 22];
        const lx = clamp(pr.x + off[0], 8, W() - 190), ly = clamp(pr.y + off[1], W() < 760 ? 104 : 90, H() - 120);
        const k = clamp(hOn * 1.6 - i * 0.15);
        h.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translateY(${((1 - k) * 14).toFixed(1)}px)`;
        h.style.opacity = k.toFixed(3);
        const L = leaders[i];
        if (L) {
          const ex = lx + 15, ey = ly + 22;
          L.path.setAttribute('d', `M${pr.x.toFixed(1)} ${pr.y.toFixed(1)} L${(pr.x + (ex - pr.x) * 0.55).toFixed(1)} ${ey.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`);
          L.dot.setAttribute('cx', pr.x.toFixed(1)); L.dot.setAttribute('cy', pr.y.toFixed(1));
          L.path.style.opacity = pr.ok ? String(k) : '0';
        }
      });
    }

    // quota di costruzione (cap. 03): etichetta che sale con il fronte del cantiere
    if (level) {
      const lo = seg(p, 0.262, 0.272) * (1 - seg(p, 0.39, 0.402));
      level.style.opacity = lo.toFixed(3);
      if (lo > 0) {
        const f = clamp(Math.floor((p - 0.252) / 0.0036), 0, TOWER_FLOORS - 1);
        const b = BLOCKS.find((bb) => f >= bb.f0 && f < bb.f0 + bb.floors) || BLOCKS[0];
        const yy = b.y0 + (f - b.f0) * b.fh;
        const pt = blockToWorld(b, b.w / 2 + 3.5, yy, b.d / 2 + 3.5);
        const pr = project(v.set(pt[0], pt[1], pt[2]));
        levelV.textContent = String(f + 1).padStart(2, '0');
        level.style.transform = `translate3d(${clamp(pr.x, 20, W() - 160).toFixed(1)}px, ${clamp(pr.y, 80, H() - 80).toFixed(1)}px, 0)`;
      }
    }
    lastP = p;
  }

  return { update, setChapter };
}
