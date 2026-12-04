// Deborah De Luca — She Sleeps
// Il sito è una notte intera, dalle 22:00 all'alba: ogni blocco è un'ora con il suo colore e nella nav scorre l'orologio.
// Apertura tutta guidata dallo scroll: la foto a occhi chiusi (duotono notturno) si apre in un retino di punti, il retino
// si avvolge su sé stesso (x del piano → angolo sul cilindro) e diventa il tamburo di un carillon; le punte accendono un
// pettine di lamelle quando gli passano sotto. Gli stessi punti diventano poi le Vele, la strada, il trattino di Sola_mente,
// la griglia a 16 passi, lo stadio, il muro di LED, le cifre DJ Mag e, all'alba, di nuovo il carillon che rallenta e si ferma.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, scrubVideo,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

// il video dell'alba (MAGI-2) è in media/: se mancasse, false evita richieste 404
const HAS_VIDEO = true;

const lenis = smoothScroll();
customCursor();
autoReveal();

const M = isMobile;
const vh = () => window.innerHeight;
const scrollY = () => (lenis ? lenis.scroll : window.scrollY);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

// colori delle ore: [fondo, testo, nav, punti, luce]
const C = {
  night: '#0D1530', sodium: '#FF7A1A', ink: '#08080A', red: '#E3122D', concrete: '#9A9DA3', violet: '#3B1F7A',
  azzurro: '#3FA2E6', led: '#F4F6FA', dawn: '#F3D2C1', bone: '#F3EDE4', cream: '#FFE6CC', warm: '#FFB070', white: '#FFFFFF',
};
const THEME = {
  night: [C.night, C.bone, C.bone], sodium: [C.sodium, C.ink, C.ink], ink: [C.ink, C.bone, C.bone],
  red: [C.red, C.white, C.white], concrete: [C.concrete, C.ink, C.ink], violet: [C.violet, C.bone, C.bone],
  azzurro: [C.azzurro, C.ink, C.ink], led: [C.led, C.ink, C.ink], queen: [C.ink, C.bone, C.bone], dawn: [C.dawn, C.ink, C.bone],
};
let glOn = false;
let ledCenter = 0;
const nav = document.querySelector('.nav');

/* ------------------------------------------------------------------ */
/* LETTER SHUFFLE (catalogo 046)                                       */
/* ------------------------------------------------------------------ */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_·';
const DIGITS = '0123456789';
function shuffle(el, dur = 0.9, text = null, glyphs = GLYPHS) {
  const final = text ?? el.dataset.final ?? el.textContent;
  el.dataset.final = final;
  if (reducedMotion) { el.textContent = final; return; }
  if (el._shuffle) el._shuffle.kill();
  const o = { p: 0 };
  el._shuffle = gsap.to(o, {
    p: 1, duration: dur, ease: 'power2.out',
    onUpdate: () => {
      const n = Math.floor(o.p * final.length);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) s += final[i] === ' ' ? ' ' : glyphs[(Math.random() * glyphs.length) | 0];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = final; },
  });
}
document.querySelectorAll('[data-shuffle]').forEach((el) => {
  ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => shuffle(el) });
});

/* ------------------------------------------------------------------ */
/* NAV: avanzamento, etichetta del blocco, orologio 22:00 → 06:00      */
/* ------------------------------------------------------------------ */
gsap.to('.nav__progress b', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

const navLabel = document.querySelector('.nav__label');
const labelled = [...document.querySelectorAll('[data-label]')];
const activeLabel = new Set();
function pickLabel() {
  // vince l'elemento attivo più interno (i passi DJ Mag dentro la regina)
  let best = null;
  labelled.forEach((el) => { if (activeLabel.has(el) && (!best || best.contains(el))) best = el; });
  if (!best) return;
  if (navLabel.dataset.final !== best.dataset.label) shuffle(navLabel, 0.5, best.dataset.label);
  if (!glOn) {
    const th = THEME[best.dataset.theme] || THEME.night;
    // senza WebGL l'alba non ha il video dietro: la nav prende il colore del testo
    nav.style.setProperty('--nav-fg', best.dataset.theme === 'dawn' ? th[1] : th[2]);
    nav.style.setProperty('--nav-bg', best.dataset.theme === 'dawn' ? 'transparent' : th[0]);
  }
}
labelled.forEach((el) => {
  ScrollTrigger.create({
    trigger: el, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => { if (self.isActive) activeLabel.add(el); else activeLabel.delete(el); pickLabel(); },
  });
});

// orologio: ogni sezione ha la sua ora; tra una sezione e l'altra i minuti scorrono con lo scroll
const clockH = document.querySelector('.nav__hh');
const clockM = document.querySelector('.nav__mm');
const hourSections = [...document.querySelectorAll('main > section[data-hour]')];
const toMin = (s) => { const [h, m] = s.split(':').map(Number); let v = h * 60 + m; if (v < 12 * 60) v += 1440; return v; };
let clockMarks = [];
function measureClock() {
  clockMarks = hourSections.map((el, i) => ({ y: i === 0 ? 0 : el.offsetTop - vh() * 0.5, m: toMin(el.dataset.hour) }));
}
measureClock();
ScrollTrigger.addEventListener('refresh', measureClock);
let lastHH = '22', lastMM = '00';
function clockTick() {
  const y = scrollY();
  let m = clockMarks[0].m;
  for (let i = 0; i < clockMarks.length; i++) {
    const a = clockMarks[i], b = clockMarks[i + 1];
    if (!b) { m = a.m; break; }
    if (y < b.y) { m = a.m + (b.m - a.m) * clamp01((y - a.y) / Math.max(1, b.y - a.y)); break; }
  }
  const t = Math.floor(m) % 1440;
  const hh = String(Math.floor(t / 60)).padStart(2, '0');
  const mm = String(t % 60).padStart(2, '0');
  if (hh !== lastHH) { lastHH = hh; shuffle(clockH, 0.45, hh, DIGITS); }
  if (mm !== lastMM) { lastMM = mm; clockM.textContent = mm; }
}
gsap.ticker.add(clockTick);

/* ------------------------------------------------------------------ */
/* LARGHEZZA VARIABILE: le parole entrano larghe e si stringono         */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-stretch]').forEach((el) => {
  const to = parseFloat(getComputedStyle(el).getPropertyValue('--wd')) || 100;
  const from = Math.min(150, to + (M ? 35 : 70));
  gsap.fromTo(el, { '--wd': from }, {
    '--wd': to, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 35%', scrub: 0.5 },
  });
});

/* ------------------------------------------------------------------ */
/* APERTURA: respiro del titolo, citazione parola per parola           */
/* ------------------------------------------------------------------ */
const heroEl = document.querySelector('#hero');
const breath = document.querySelector('.hero__breath');
const heroTitle = document.querySelector('.hero__title');
const kicker = document.querySelector('.hero__kicker');
const quote = document.querySelector('.hero__quote');
const drumNote = document.querySelector('.hero__drum');
const scrollCue = document.querySelector('.hero__scroll');
const credit = document.querySelector('.hero__credit');
const qWords = (() => {
  const bq = quote.querySelector('[data-words]');
  bq.innerHTML = bq.innerHTML.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="hw">${w}</span>`)).join('');
  return [...bq.querySelectorAll('.hw')];
})();
let heroSpan = 1;
const measureHero = () => { heroSpan = Math.max(1, heroEl.offsetHeight - vh()); };
measureHero();
ScrollTrigger.addEventListener('refresh', measureHero);

const uiCache = new Map();
function setUI(el, key, val) {
  const k = el.className + key;
  if (uiCache.get(k) === val) return;
  uiCache.set(k, val);
  if (key === 'o') { el.style.opacity = val; el.style.visibility = val < 0.01 ? 'hidden' : 'visible'; } else el.style[key] = val;
}
let introDone = reducedMotion;
let lastWd = -1, litWords = -1;
function heroUI(time) {
  const hp = clamp01(scrollY() / heroSpan);
  // il titolo respira (larghezza 150 ↔ 50), poi espira e si stringe mentre la foto si apre
  const k = sm(0.04, M ? 0.12 : 0.2, hp);
  const base = 100 - 50 * k;
  const amp = reducedMotion ? 0 : 50 * (1 - k);
  const wd = Math.round((base + amp * Math.sin(time * TAU / 5.4)) * 2) / 2;
  if (wd !== lastWd) { lastWd = wd; breath.style.setProperty('--wd', wd); }
  if (introDone) {
    setUI(heroTitle, 'o', +(1 - sm(M ? 0.08 : 0.13, M ? 0.14 : 0.22, hp)).toFixed(3));
    setUI(kicker, 'o', +(1 - sm(0.06, 0.14, hp)).toFixed(3));
    setUI(credit, 'o', +(0.72 * (1 - sm(0.1, 0.18, hp))).toFixed(3));
  }
  setUI(scrollCue, 'o', +(1 - sm(0, 0.035, hp)).toFixed(3));
  setUI(quote, 'o', +(sm(0.13, 0.18, hp) * (1 - sm(0.4, 0.46, hp))).toFixed(3));
  setUI(drumNote, 'o', +(sm(0.64, 0.72, hp) * (1 - sm(0.94, 0.99, hp))).toFixed(3));
  const lit = reducedMotion ? qWords.length : Math.round(sm(0.15, 0.34, hp) * qWords.length);
  if (lit !== litWords) { litWords = lit; qWords.forEach((w, i) => { w.style.opacity = i < lit ? 1 : ''; }); }
}
gsap.ticker.add(() => heroUI(gsap.ticker.time));

/* ------------------------------------------------------------------ */
/* SOLA_MENTE: il numero di catalogo sale con lo scroll                */
/* ------------------------------------------------------------------ */
const solaNum = document.querySelector('.sola__num');
const solaRel = document.querySelector('.sola__rel');
const REL = [[3, '03.07.2013 · Other Space'], [247, '21.05.2024 · Hard Pop'], [280, '03.04.2026 · Abusadora, with Adonys10']];
let relIdx = 0, lastNum = '';
ScrollTrigger.create({
  trigger: '#sola', start: 'top top', end: 'bottom bottom',
  onUpdate: (self) => {
    const p = self.progress;
    let n;
    if (p < 0.12) n = 3;
    else if (p < 0.5) n = 3 + (247 - 3) * sm(0.12, 0.5, p);
    else if (p < 0.62) n = 247;
    else n = 247 + 33 * sm(0.62, 0.86, p);
    const s = String(Math.round(n)).padStart(3, '0');
    if (s !== lastNum) { lastNum = s; solaNum.textContent = s; }
    const idx = p < 0.31 ? 0 : p < 0.74 ? 1 : 2;
    if (idx !== relIdx) { relIdx = idx; shuffle(solaRel, 0.5, REL[idx][1]); }
  },
});

/* ------------------------------------------------------------------ */
/* 140 BPM: il numero si stringe a tempo, gli album si accendono uno a uno */
/* ------------------------------------------------------------------ */
const bpmNum = document.querySelector('.bpm__num');
const albums = gsap.utils.toArray('.album');
let bpmActive = false;
ScrollTrigger.create({
  trigger: '#bpm', start: 'top bottom', end: 'bottom top',
  onToggle: (self) => { bpmActive = self.isActive; },
});
ScrollTrigger.create({
  trigger: '#bpm', start: 'top 30%', end: 'bottom bottom',
  onUpdate: (self) => {
    const on = Math.min(albums.length - 1, Math.floor(self.progress * albums.length * 1.05));
    albums.forEach((a, i) => a.classList.toggle('is-on', i === on));
  },
  onLeaveBack: () => albums.forEach((a) => a.classList.remove('is-on')),
});
let lastBpm = -1;
if (!reducedMotion) {
  gsap.ticker.add(() => {
    if (!bpmActive) return;
    const ph = (gsap.ticker.time * 140 / 60) % 1;
    const wd = Math.round(62 + 48 * (1 - Math.pow(1 - ph, 3)));
    if (wd !== lastBpm) { lastBpm = wd; bpmNum.style.setProperty('--wd', wd); }
  });
}

/* ------------------------------------------------------------------ */
/* LA REGINA (catalogo 010): testo gigante in orizzontale              */
/* ------------------------------------------------------------------ */
const giant = document.querySelector('.queen__giant span');
gsap.to(giant, {
  x: () => -(giant.offsetWidth + 40), ease: 'none',
  scrollTrigger: { trigger: '.queen__scroll', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
});

/* ------------------------------------------------------------------ */
/* ALBA: il video del golfo, caricato solo quando il blocco si avvicina */
/* ------------------------------------------------------------------ */
const dawnfx = document.querySelector('.dawnfx');
const video = document.querySelector('.dawnfx__video');
if (HAS_VIDEO) {
  ScrollTrigger.create({
    trigger: '#dawn', start: 'top 320%', once: true,
    onEnter: () => {
      video.poster = M ? 'media/gulf-mobile-poster.jpg' : 'media/gulf-poster.jpg';
      video.src = M ? 'media/gulf-mobile.mp4' : 'media/gulf.mp4';
      video.preload = 'auto';
      video.load();
      scrubVideo(video, '#dawn', { start: 'top bottom', end: 'bottom bottom' });
    },
  });
  gsap.fromTo(dawnfx, { autoAlpha: 0 }, {
    autoAlpha: 1, ease: 'none',
    scrollTrigger: { trigger: '#dawn', start: 'top 85%', end: 'top 15%', scrub: true },
  });
}

/* ------------------------------------------------------------------ */
/* PARTICELLE: forme                                                   */
/* ------------------------------------------------------------------ */
// la foto: desktop orizzontale, mobile più verticale; face = centro del viso in uv (per l'arresto all'alba)
const PHOTO = M
  ? { src: 'media/photo/dd-m.jpg', lum: 'media/photo/dd-m-lum.png', cols: 78, focus: [0.4, 0.5], face: 0.4 }
  : { src: 'media/photo/dd.jpg', lum: 'media/photo/dd-lum.png', cols: 176, focus: [0.5, 0.5], face: 0.27 };
const DISPLAY = 'Anybody, "Hanken Grotesk", sans-serif';

// numeri casuali ripetibili
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeShapes(N) {
  const shape = (seed, fill) => {
    const pos = new Float32Array(N * 3), aux = new Float32Array(N);
    const r = rng(seed);
    for (let i = 0; i < N; i++) {
      const p = fill(r, i);
      pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; aux[i] = p[3] || 0;
    }
    return { pos, aux };
  };
  // porta la forma al centro e alla larghezza voluta
  const fit = (s, width, rot = null, zOff = 0) => {
    const P = s.pos;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < N; i++) {
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (rot) { const c = Math.cos(rot), sn = Math.sin(rot); const yy = y * c - z * sn; z = y * sn + z * c; y = yy; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const k = width / (x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < N; i++) { P[i * 3] = (P[i * 3] - cx) * k; P[i * 3 + 1] = (P[i * 3 + 1] - cy) * k; P[i * 3 + 2] = (P[i * 3 + 2] - cz) * k + zOff; }
    return s;
  };

  // LE VELE: edifici a gradoni (sezione a triangolo con il vuoto centrale), disegnati per spigoli, visti quasi di testa
  const vele = (beacon) => {
    const B = [[-1.7, -3.2, 6.0, 14], [1.4, 0, 6.8, 16]]; // x, z, lunghezza, piani
    const fh = 0.17, hb = 1.1, gap = 0.1, rotY = -1.0;
    return fit(shape(beacon ? 2020 : 1980, (r, i) => {
      const b = B[i % 2 === 0 || beacon ? 1 : 0];
      const F = b[3], L = b[2];
      const top = F * fh;
      if (beacon && i % 150 === 0) {
        // una sola luce sul tetto dell'edificio davanti, verso la testata
        const a = r() * TAU, d = Math.sqrt(r()) * 0.05;
        const lx = 0.32 * L + Math.cos(a) * d, lz = Math.sin(a) * d;
        return [lx * Math.cos(rotY) + lz * Math.sin(rotY) + b[0], top + 0.1 + Math.sin(a) * d * 0.5, -lx * Math.sin(rotY) + lz * Math.cos(rotY) + b[1], 1];
      }
      const k = (r() * F) | 0;
      const wk = (kk) => gap + (hb - gap) * (1 - Math.floor(kk / 2) * 2 / F);
      const side = r() < 0.5 ? -1 : 1;
      let x = (r() - 0.5) * L, y = k * fh, z;
      const t = r();
      if (t < 0.5) { z = side * wk(k); if (r() < 0.25) y += fh * 0.45; } // filo dei balconi (e parapetti)
      else if (t < 0.62) { x = Math.round(x / 0.6) * 0.6; z = side * wk(k); y += r() * fh; } // pilastri sul fronte
      else if (t < 0.9) { // testate: il profilo a gradoni, alzate e pedate
        x = (r() < 0.75 ? 0.5 : -0.5) * L;
        if (r() < 0.5) { z = side * wk(k); y += r() * fh; } else { const a = wk(k + 1), c = wk(k); z = side * (a + (c - a) * r()); y = (k + 1) * fh; }
      } else { z = side * gap; y = r() * top; x = Math.round(x / 1.2) * 1.2; } // il vuoto centrale e i suoi ballatoi
      const xr = x * Math.cos(rotY) + z * Math.sin(rotY), zr = -x * Math.sin(rotY) + z * Math.cos(rotY);
      return [xr + b[0], y, zr + b[1], 0];
    }), M ? 2.6 : 4.8, 0.1, M ? -1.6 : -2.6);
  };

  // LA STRADA: Riccione → Verona, una pista vista dall'alto che scorre verso chi guarda (z da -26 a 6)
  const road = shape(2009, (r) => {
    const t = r();
    let x, y = -1.7, z = -26 + r() * 32, aux = 0;
    if (t < 0.16) { x = (r() - 0.5) * 0.05; z = Math.floor(z / 1.4) * 1.4 + r() * 0.6; }
    else if (t < 0.44) x = (r() < 0.5 ? -1 : 1) * (1.55 + (r() - 0.5) * 0.03);
    else if (t < 0.62) {
      const side = r() < 0.5 ? -1 : 1;
      z = Math.floor(z / 3.2) * 3.2 + 0.4;
      if (r() < 0.45) { x = side * (2.05 - r() * 0.32); y = -0.42 + (r() - 0.5) * 0.04; z += (r() - 0.5) * 0.06; aux = 1; }
      else { x = side * 2.1; y = -1.7 + r() * 1.26; }
    } else { x = (r() - 0.5) * 3.0; }
    return [x * (M ? 0.62 : 1), y, z, aux];
  });

  // IL TRATTINO di Sola_mente: un solo segno, pieno
  const under = shape(2013, (r) => [r() - 0.5, (r() - 0.5) * 0.16, (r() - 0.5) * 0.03, 0]);

  // 16 PASSI: quattro tracce (charleston, percussioni, clap, cassa); su mobile due righe da 8 passi
  const PAT = ['..x...x...x...x.', 'x..x..x...x..x..', '....x.......x...', 'x...x...x...x...'];
  const grid16 = (() => {
    const cols = M ? 8 : 16, rows = M ? 8 : 4, pitch = M ? 0.16 : 0.29, cell = pitch * 0.8;
    const W = cols * pitch, H = rows * pitch;
    const per = Math.floor(N / 64), n = Math.max(2, Math.floor(Math.sqrt(per)));
    return shape(140, (r, i) => {
      const idx = Math.min(63, Math.floor(i / per));
      const step = idx % 16, track = Math.floor(idx / 16);
      const act = PAT[track][step] === 'x' ? 1 : 0;
      const col = M ? step % 8 : step, row = M ? track + 4 * Math.floor(step / 8) : track;
      const j = i - idx * per;
      let sx, sy;
      if (j < n * n && i < per * 64) { sx = (j % n) / (n - 1); sy = Math.floor(j / n) / (n - 1); } else { sx = r(); sy = r(); }
      const cx = (col + 0.5) * pitch - W / 2, cy = H / 2 - (row + 0.5) * pitch;
      return [cx + (sx - 0.5) * cell, cy + (sy - 0.5) * cell, (r() - 0.5) * 0.02, step + 16 * act];
    });
  })();

  // LO STADIO: anello di gradinate su due ordini, il campo al centro (inclinato e fatto girare nello shader)
  const stadium = fit(shape(2021, (r) => {
    const t = r();
    const ring = (a, y, jit = 0.02) => { const th = r() * TAU; return [Math.cos(th) * a + (r() - 0.5) * jit, y, Math.sin(th) * a * 0.7 + (r() - 0.5) * jit]; };
    let p;
    if (t < 0.36) { const k = (r() * 10) | 0; p = ring(2.0 + k * 0.1, k * 0.085); }
    else if (t < 0.62) { const k = (r() * 8) | 0; p = ring(3.15 + k * 0.1, 1.05 + k * 0.1); }
    else if (t < 0.7) p = ring(4.05, 2.0, 0.01);
    else if (t < 0.8) { const a = ((r() * 28) | 0) / 28 * TAU, d = r(); const rad = 2.0 + d * 2.05; p = [Math.cos(a) * rad, d < 0.48 ? d / 0.48 * 0.77 : 1.05 + (d - 0.48) / 0.52 * 0.95, Math.sin(a) * rad * 0.7]; }
    else if (t < 0.93) { // il campo: perimetro
      const u = r() * 2 - 1, s = r() < 0.5 ? -1 : 1;
      p = r() < 0.6 ? [u * 1.25, -0.05, s * 0.78] : [s * 1.25, -0.05, u * 0.78];
    } else { // linea di metà campo e cerchio
      if (r() < 0.5) p = [0, -0.05, (r() * 2 - 1) * 0.78];
      else { const a = r() * TAU; p = [Math.cos(a) * 0.26, -0.05, Math.sin(a) * 0.26]; }
    }
    return [p[0], p[1], p[2], 0];
  }), M ? 2.6 : 4.6);

  // POLVERE: campo ampio e lento sotto il testo gigante
  const field = shape(530, (r) => [(r() - 0.5) * 20, (r() - 0.5) * 12, -r() * 8 + 1.5, 0]);

  // CIFRE DJ Mag, campionate dal carattere Anybody
  const digits = (str) => {
    const cw = 900, ch = 420;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 360px ${DISPLAY}`;
    ctx.fillText(str, cw / 2, ch / 2 + 20);
    const data = ctx.getImageData(0, 0, cw, ch).data;
    const pts = [];
    for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (data[(y * cw + x) * 4 + 3] > 128) pts.push(x, y);
    const count = pts.length / 2;
    const H = M ? 1.4 : 2.4;
    const k = H / 300;
    return shape(Number(str), (r) => {
      if (!count) return [0, 0, 0, 0];
      const j = ((r() * count) | 0) * 2;
      return [(pts[j] - cw / 2 + r() * 2) * k, -(pts[j + 1] - ch / 2 + r() * 2) * k, (r() - 0.5) * 0.14, 0];
    });
  };

  return {
    vele: vele(false), roof: vele(true), road, under, grid16, stadium, field,
    d93: digits('93'), d50: digits('50'), d46: digits('46'), d81: digits('81'),
  };
}

/* ------------------------------------------------------------------ */
/* SHADER                                                              */
/* ------------------------------------------------------------------ */
// duotono notturno: ombre blu notte, luci calde (gli stessi stop della foto preparata)
const DUO = /* glsl */`
  vec3 duo(float l) {
    vec3 c0 = vec3(0.051, 0.082, 0.188), c1 = vec3(0.157, 0.149, 0.361), c2 = vec3(0.588, 0.376, 0.502);
    vec3 c3 = vec3(0.941, 0.659, 0.471), c4 = vec3(1.0, 0.925, 0.831);
    if (l < 0.30) return mix(c0, c1, l / 0.30);
    if (l < 0.58) return mix(c1, c2, (l - 0.30) / 0.28);
    if (l < 0.82) return mix(c2, c3, (l - 0.58) / 0.24);
    return mix(c3, c4, (l - 0.82) / 0.18);
  }
`;

function makeVert(GC, ledRep) {
  return DUO + /* glsl */`
  attribute vec2 aGrid;
  attribute float aLum;
  attribute float aPin;
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aAuxF;
  attribute float aAuxT;
  attribute vec4 aRnd;
  uniform float uMix, uTime, uProj, uAlpha, uAlphaF, uAlphaT, uKindF, uKindT, uModeF, uModeT, uDotF, uDotT, uBeat;
  uniform vec3 uColor, uGlow, uMouse;
  // griglia: foto, carillon, muro di LED
  uniform vec2 uGS;
  uniform vec2 uGrid;
  uniform float uWrap, uSpin, uPinAmt, uPinLen, uContact, uLed, uLedShift;
  uniform mat3 uDrumM;
  uniform vec3 uGOff;
  uniform sampler2D uLedMap;
  varying vec3 vCol;
  varying float vAlpha;
  varying float vPx;
  const float TAU = 6.2831853;

  // il piano si avvolge: x del piano → angolo sul cilindro (raggio che scende da infinito a W / 2π)
  vec3 gridPos(out float dia, out vec3 col, out float a) {
    float W = uGS.x, H = uGS.y;
    float cell = W / ${GC.toFixed(1)};
    float w = max(uWrap, 0.0005);
    float R = W / (TAU * w);
    float th = (aGrid.x - 0.5) * TAU * w + uSpin;
    float pin = aPin * uPinAmt;
    float r = R + pin * uPinLen;
    vec3 p = vec3(r * sin(th), (0.5 - aGrid.y) * H, r * cos(th) - R);
    vec3 piv = vec3(0.0, 0.0, -R);
    p = uDrumM * (p - piv) + piv + uGOff;
    vec3 n = uDrumM * vec3(sin(th), 0.0, cos(th));
    float facing = mix(1.0, 0.1 + 0.9 * smoothstep(-0.25, 0.45, n.z / max(length(n), 1e-4)), smoothstep(0.25, 0.85, uWrap));
    float l = aLum;
    float ht = cell * 1.08 * sqrt(l);
    // sul tamburo: superficie in ottone brunito con luce dall'alto, bordi chiari, punte calde
    float shade = 0.3 + 0.7 * clamp(dot(normalize(n), normalize(vec3(0.25, 0.55, 1.0))), 0.0, 1.0);
    float rim = step(aGrid.y, 2.2 / uGrid.y) + step(1.0 - 2.2 / uGrid.y, aGrid.y);
    float surf = cell * (0.42 + 0.45 * sqrt(l));
    vec3 d = duo(l);
    vec3 skin = mix(vec3(0.3, 0.36, 0.66), d, 0.6) * (0.55 + 0.8 * shade);
    skin = mix(skin, vec3(0.95, 0.9, 0.84) * shade, rim);
    float sd = mix(surf, cell * 0.95, rim);
    dia = mix(ht, mix(sd, cell * 1.35, aPin), uPinAmt);
    col = mix(d, mix(skin, uGlow * (0.55 + 0.5 * shade), aPin), uPinAmt);
    // la punta che passa sotto il pettine si accende
    float da = mod(th - uContact + 3.14159265, TAU) - 3.14159265;
    float fl = (1.0 - smoothstep(0.0, 0.22, abs(da))) * pin;
    dia *= 1.0 + 0.8 * fl;
    col = mix(col, vec3(1.0, 0.96, 0.88), fl);
    a = facing;
    if (uLed > 0.5) {
      float v = texture2D(uLedMap, vec2(aGrid.x * ${ledRep.toFixed(4)} + uLedShift, 1.0 - aGrid.y)).r;
      dia = cell * (0.14 + 0.9 * v);
      col = uColor;
      a = facing * (0.4 + 0.6 * v);
    }
    return p;
  }

  // movimento proprio delle forme: 1 strada, 2 sedici passi, 3 stadio, 4 cursore, 5 luce sul tetto, 6 polvere
  vec3 attrPos(vec3 p, float mode, float aux, out float g, out float glow) {
    g = 1.0; glow = 0.0;
    if (mode > 0.5 && mode < 1.5) {
      p.z = -26.0 + mod(p.z + 26.0 + uTime * 2.4, 32.0);
      g = smoothstep(-26.0, -15.0, p.z) * (1.0 - smoothstep(2.5, 6.0, p.z));
      glow = step(0.5, aux);
      g *= 1.0 + glow * 0.9;
    } else if (mode > 1.5 && mode < 2.5) {
      float st = mod(aux, 16.0);
      float act = step(15.5, aux);
      float ph = floor(mod(uTime * 9.33333, 16.0));
      float dd = mod(ph - st + 16.0, 16.0);
      float hit = exp(-dd * 0.75);
      g = mix(0.42 + 0.35 * exp(-dd * 1.6), 0.78 + 0.6 * hit, act);
      glow = act * hit;
    } else if (mode > 2.5 && mode < 3.5) {
      float an = uTime * 0.05;
      float c = cos(an), s = sin(an);
      p.xz = mat2(c, s, -s, c) * p.xz;
      float t = 0.95;
      float ct = cos(t), st = sin(t);
      p.yz = mat2(ct, st, -st, ct) * p.yz;
    } else if (mode > 3.5 && mode < 4.5) {
      float b = fract(uTime * 140.0 / 120.0);
      g = 0.35 + 0.65 * (smoothstep(0.0, 0.06, b) * (1.0 - smoothstep(0.5, 0.56, b)));
    } else if (mode > 4.5 && mode < 5.5) {
      glow = step(0.5, aux) * (0.8 + 0.2 * sin(uTime * 2.2));
      g = 1.0 + glow * 0.9;
    } else if (mode > 5.5) {
      p.x += sin(uTime * 0.1 + p.z) * 0.3;
      p.y += sin(uTime * 0.13 + p.x * 0.5) * 0.2;
    }
    return p;
  }

  void main() {
    float d = aRnd.x * 0.35;
    float m = clamp((uMix - d) / 0.65, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    float gd = 0.0, ga = 1.0; vec3 gc = vec3(1.0);
    vec3 gp = vec3(0.0);
    if (uKindF > 0.5 || uKindT > 0.5) gp = gridPos(gd, gc, ga);
    vec3 pF, pT, cF, cT; float dF, dT, aF, aT, g, gl;
    if (uKindF > 0.5) { pF = gp; dF = gd; cF = gc; aF = ga; }
    else { pF = attrPos(aFrom, uModeF, aAuxF, g, gl); dF = uDotF * (0.55 + 0.9 * aRnd.x) * g; cF = mix(uColor, uGlow, gl); aF = min(g, 1.0); }
    if (uKindT > 0.5) { pT = gp; dT = gd; cT = gc; aT = ga; }
    else { pT = attrPos(aTo, uModeT, aAuxT, g, gl); dT = uDotT * (0.55 + 0.9 * aRnd.x) * g; cT = mix(uColor, uGlow, gl); aT = min(g, 1.0); }
    vec3 p = mix(pF, pT, m);
    // a metà passaggio i punti si aprono e si richiudono
    float burst = sin(3.14159 * m);
    vec3 dir = normalize(aRnd.yzw - 0.5 + 1e-4);
    p += dir * burst * (0.5 + aRnd.w * 1.5);
    p += vec3(sin(uTime * 0.6 + aRnd.y * 40.0), cos(uTime * 0.5 + aRnd.z * 40.0), 0.0) * (0.004 + 0.03 * burst);
    // il puntatore (o il dito) li scosta
    vec2 dm = p.xy - uMouse.xy;
    float push = (1.0 - smoothstep(0.0, 0.85, length(dm))) * uMouse.z;
    p.xy += normalize(dm + 1e-4) * push * 0.36;
    p.z += push * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float dia = mix(dF, dT, m);
    // un leggero battito a 140 BPM
    float beat = pow(1.0 - fract(uTime * 140.0 / 60.0), 6.0) * uBeat;
    dia *= 1.0 + 0.16 * beat;
    float px = dia * uProj / max(-mv.z, 0.1);
    vPx = clamp(px, 1.5, 96.0);
    gl_PointSize = vPx;
    vAlpha = uAlpha * mix(aF * uAlphaF, aT * uAlphaT, m) * clamp(px / 1.5, 0.0, 1.0) * (1.0 - 0.3 * burst);
    vCol = mix(cF, cT, m);
  }
`;
}
const FRAG = /* glsl */`
  varying vec3 vCol;
  varying float vAlpha;
  varying float vPx;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float aa = 1.0 / vPx;
    float a = (1.0 - smoothstep(0.5 - aa * 1.2, 0.5, r)) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vCol * a, a);
  }
`;

// la foto che si apre in retino: stesse celle, stesse dimensioni dei punti che la sostituiscono
const PLANE_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const PLANE_FRAG = DUO + /* glsl */`
  uniform sampler2D uMap, uLumMap;
  uniform float uHalf, uLight;
  uniform vec2 uGrid;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  void main() {
    vec3 photo = texture2D(uMap, vUv).rgb;
    vec2 g = vUv * uGrid;
    vec2 ci = floor(g);
    float l = texture2D(uLumMap, (ci + 0.5) / uGrid).r;
    float nz = vnoise(ci * 0.055) * 0.75 + hash(ci) * 0.25;
    float h = clamp(uHalf * 1.7 - nz * 0.7, 0.0, 1.0);
    h = h * h * (3.0 - 2.0 * h);
    float rr = length(fract(g) - 0.5);
    float rad = mix(0.75, 0.54 * sqrt(l), h);
    float inDot = 1.0 - smoothstep(rad - 0.07, rad + 0.01, rr);
    vec3 c = mix(photo, duo(l), h);
    // sul bordo che si apre, una scintilla calda
    float edge = (1.0 - smoothstep(0.0, 0.12, abs(h - 0.5))) * step(0.001, uHalf) * step(uHalf, 0.999);
    c += vec3(0.35, 0.2, 0.08) * edge * inDot;
    float a = inDot * uLight;
    gl_FragColor = vec4(c * a, a);
  }
`;

function col3(hex) { const c = new THREE.Color(); c.setStyle(hex, THREE.LinearSRGBColorSpace); return c; }

/* ------------------------------------------------------------------ */
/* SCENA                                                               */
/* ------------------------------------------------------------------ */
function buildScene(photoImg, lumImg) {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping, dprMax: 1.5 });
  const { scene, camera, renderer } = stage;
  const visSize = () => {
    const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return [h * camera.aspect, h];
  };
  const projScale = () => renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));

  // mappa di luminanza (L = luce della foto duotono, A = sagoma), letta una volta sola
  const lcv = document.createElement('canvas'); lcv.width = lumImg.naturalWidth; lcv.height = lumImg.naturalHeight;
  const lctx = lcv.getContext('2d', { willReadFrequently: true });
  lctx.drawImage(lumImg, 0, 0);
  const lum = lctx.getImageData(0, 0, lcv.width, lcv.height).data;
  const lw = lcv.width, lh = lcv.height;
  const lumAt = (u, v) => {
    const x = Math.min(lw - 1.001, Math.max(0, u * lw - 0.5)), y = Math.min(lh - 1.001, Math.max(0, v * lh - 0.5));
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
    const L = (xx, yy) => lum[(yy * lw + xx) * 4] / 255;
    return (L(x0, y0) * (1 - fx) + L(x0 + 1, y0) * fx) * (1 - fy) + (L(x0, y0 + 1) * (1 - fx) + L(x0 + 1, y0 + 1) * fx) * fy;
  };

  // griglia del retino: una cella = un punto
  const PA = photoImg.naturalWidth / photoImg.naturalHeight;
  const GC = PHOTO.cols, GR = Math.round(GC / PA);
  const N = GC * GR;
  const grid = new Float32Array(N * 2), lumA = new Float32Array(N), pinA = new Float32Array(N);
  for (let r = 0; r < GR; r++) {
    for (let c = 0; c < GC; c++) {
      const i = r * GC + c, u = (c + 0.5) / GC, v = (r + 0.5) / GR;
      grid[i * 2] = u; grid[i * 2 + 1] = v;
      lumA[i] = lumAt(u, v);
    }
  }
  // le punte: su alcune righe (le tracce del pettine), dove la foto è chiara, una cella ogni quattro
  const T = M ? 16 : 26;
  const tracks = [];
  for (let k = 0; k < T; k++) {
    const row = Math.min(GR - 1, Math.round((k + 0.5) * GR / T - 0.5));
    const angles = [];
    for (let c = 0; c < GC; c++) {
      const i = row * GC + c;
      if (lumA[i] > 0.42 && (c + k * 3) % 4 === 0) { pinA[i] = 1; angles.push(((c + 0.5) / GC - 0.5) * TAU); }
    }
    for (let j = 0; angles.length < 4 && j < 6; j++) {
      const c = (k * 37 + j * 53) % GC, i = row * GC + c;
      if (!pinA[i]) { pinA[i] = 1; angles.push(((c + 0.5) / GC - 0.5) * TAU); }
    }
    tracks.push({ row, angles, light: 0 });
  }

  const shapes = makeShapes(N);

  // geometria
  const geo = new THREE.BufferGeometry();
  const from = new Float32Array(N * 3), to = new Float32Array(N * 3);
  const auxF = new Float32Array(N), auxT = new Float32Array(N);
  const rnd = new Float32Array(N * 4);
  const rr = rng(7);
  for (let i = 0; i < N * 4; i++) rnd[i] = rr();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const mkDyn = (arr, n) => { const a = new THREE.BufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const aFrom = mkDyn(from, 3), aTo = mkDyn(to, 3), aAuxF = mkDyn(auxF, 1), aAuxT = mkDyn(auxT, 1);
  geo.setAttribute('aFrom', aFrom); geo.setAttribute('aTo', aTo); geo.setAttribute('aAuxF', aAuxF); geo.setAttribute('aAuxT', aAuxT);
  geo.setAttribute('aGrid', new THREE.BufferAttribute(grid, 2));
  geo.setAttribute('aLum', new THREE.BufferAttribute(lumA, 1));
  geo.setAttribute('aPin', new THREE.BufferAttribute(pinA, 1));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));

  // muro di LED: HARD POP che scorre
  // il testo occupa il muro intero su due righe e scorre con uno spazio vuoto in coda
  const ledCv = document.createElement('canvas');
  ledCv.height = 512; ledCv.width = Math.round(512 * (GC / GR) * 1.3);
  {
    const x = ledCv.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, ledCv.width, ledCv.height);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
    // il corpo si adatta perché HARD occupi tre quarti della larghezza del muro
    x.font = `900 200px ${DISPLAY}`;
    const fs = Math.min(220, 200 * (512 * (GC / GR) * 0.78) / Math.max(1, x.measureText('HARD').width));
    x.font = `900 ${fs}px ${DISPLAY}`;
    x.fillText('HARD', ledCv.width / 2, 512 * 0.3); x.fillText('POP', ledCv.width / 2, 512 * 0.74);
  }
  const ledTex = new THREE.CanvasTexture(ledCv);
  ledTex.wrapS = THREE.RepeatWrapping; ledTex.colorSpace = THREE.NoColorSpace;
  const ledRep = (GC / GR) / (ledCv.width / ledCv.height);
  // finestra centrata sul testo: la scritta oscilla appena, senza mai uscire dal muro
  ledCenter = (1 - ledRep) / 2;

  const uniforms = {
    uMix: { value: 0 }, uTime: { value: 0 }, uProj: { value: projScale() }, uAlpha: { value: 0 },
    uAlphaF: { value: 1 }, uAlphaT: { value: 1 }, uKindF: { value: 1 }, uKindT: { value: 1 }, uModeF: { value: 0 }, uModeT: { value: 0 },
    uDotF: { value: 0.04 }, uDotT: { value: 0.04 }, uBeat: { value: 0 },
    uColor: { value: col3(C.cream) }, uGlow: { value: col3(C.warm) }, uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uGS: { value: new THREE.Vector2(1, 1) }, uWrap: { value: 0 }, uSpin: { value: 0 }, uPinAmt: { value: 0 }, uPinLen: { value: M ? 0.07 : 0.1 },
    uContact: { value: 1.15 }, uLed: { value: 0 }, uLedShift: { value: 0 }, uDrumM: { value: new THREE.Matrix3() }, uGOff: { value: new THREE.Vector3() },
    uLedMap: { value: ledTex }, uGrid: { value: new THREE.Vector2(GC, GR) },
  };
  const blend = { transparent: true, depthWrite: false, depthTest: false, premultipliedAlpha: true };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: makeVert(GC, ledRep), fragmentShader: FRAG, uniforms, ...blend }));
  points.frustumCulled = false;
  points.renderOrder = 2;
  const group = new THREE.Group();
  scene.add(group);

  // la foto (piano) che si apre nel retino
  const mkTex = (im) => {
    const t = new THREE.Texture(im);
    t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  };
  const pu = { uMap: { value: mkTex(photoImg) }, uLumMap: { value: mkTex(lumImg) }, uHalf: { value: 0 }, uLight: { value: 0 }, uGrid: { value: new THREE.Vector2(GC, GR) } };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: PLANE_VERT, fragmentShader: PLANE_FRAG, uniforms: pu, ...blend }));
  plane.renderOrder = 1; plane.frustumCulled = false;
  group.add(plane, points);

  // inquadratura della foto: copre lo schermo, il viso resta dentro
  function photoFit() {
    const [visW, visH] = visSize();
    let w, h;
    if (visW / visH > PA) { w = visW * 1.04; h = w / PA; } else { h = visH * 1.04; w = h * PA; }
    const [fx, fy] = PHOTO.focus;
    const mx = Math.max(0, (w - visW) / 2), my = Math.max(0, (h - visH) / 2);
    const ox = THREE.MathUtils.clamp((0.5 - fx) * w, -mx, mx);
    const oy = THREE.MathUtils.clamp((fy - 0.5) * h, -my, my);
    return { w, h, ox, oy };
  }
  let fit = photoFit();
  const placePlane = () => { plane.scale.set(fit.w, fit.h, 1); plane.position.set(fit.ox, fit.oy, 0); };
  placePlane();

  // IL PETTINE del carillon: una lamella per traccia, nel sistema del tamburo (asse = y locale)
  const drumFrame = new THREE.Object3D();
  group.add(drumFrame);
  const comb = new THREE.Group();
  drumFrame.add(comb);
  const toothGeo = new THREE.BoxGeometry(1, 1, 1);
  const toothMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
  const teeth = new THREE.InstancedMesh(toothGeo, toothMat, T);
  teeth.renderOrder = 3; teeth.frustumCulled = false;
  const plateMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5D6CA6'), transparent: true, opacity: 0, depthWrite: false, depthTest: false });
  const plate = new THREE.Mesh(toothGeo, plateMat);
  plate.renderOrder = 3; plate.frustumCulled = false;
  comb.add(teeth, plate);
  const idleC = new THREE.Color('#8794C6'), litC = new THREE.Color('#FFC48A'), tmpC = new THREE.Color();
  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), ts = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < T; k++) teeth.setColorAt(k, idleC);
  let combGS = null;
  function layoutComb(GS, R1) {
    combGS = GS;
    const H = GS.y, L0 = M ? 0.55 : 0.85, r0 = R1 + uniforms.uPinLen.value + 0.035;
    const th = uniforms.uContact.value, dx = Math.sin(th), dz = Math.cos(th);
    tq.setFromAxisAngle(yAxis, th - Math.PI / 2);
    tracks.forEach((tr, k) => {
      tr.y = (0.5 - (tr.row + 0.5) / GR) * H;
      tr.base = { x: dx * (r0 + L0 / 2), z: dz * (r0 + L0 / 2), L: L0, w: (H / T) * 0.4 };
    });
    plate.position.set(dx * (r0 + L0 + 0.06), 0, dz * (r0 + L0 + 0.06));
    plate.quaternion.copy(tq);
    plate.scale.set(0.1, H * 0.99, 0.03);
  }
  function updateComb(dt, light) {
    tracks.forEach((tr, k) => {
      const b = tr.base;
      const pluck = 1 + 0.06 * tr.light;
      tv.set(b.x, tr.y, b.z); ts.set(b.L * pluck, b.w * (1 + 0.35 * tr.light), 0.012);
      tm.compose(tv, tq, ts);
      teeth.setMatrixAt(k, tm);
      tmpC.copy(idleC).lerp(litC, Math.min(1, tr.light * light));
      teeth.setColorAt(k, tmpC);
    });
    teeth.instanceMatrix.needsUpdate = true;
    if (teeth.instanceColor) teeth.instanceColor.needsUpdate = true;
  }
  // una punta che attraversa il punto di contatto accende la sua lamella
  let prevSpin = null;
  function pluck(spin, dt) {
    const decay = Math.exp(-dt * 4.5);
    const th = uniforms.uContact.value;
    const ds = prevSpin === null ? 0 : spin - prevSpin;
    const ok = Math.abs(ds) < Math.PI;
    tracks.forEach((tr) => {
      let hit = 0;
      if (ok && ds !== 0) {
        for (let j = 0; j < tr.angles.length; j++) {
          const d0 = ((tr.angles[j] + prevSpin - th) % TAU + TAU * 1.5) % TAU - Math.PI;
          const d1 = d0 + ds;
          if ((d0 <= 0 && d1 > 0) || (d0 >= 0 && d1 < 0)) { hit = 1; break; }
        }
      }
      tr.light = Math.max(tr.light * decay, hit);
    });
    prevSpin = spin;
  }

  // forme e impaginazione (desktop / mobile): x, y, scala, opacità, parallasse
  const LAY = {
    hero: { x: 0, y: 0, s: 1, a: 1, par: 0.25 },
    vele: M ? { x: 0, y: -1.5, s: 1, a: 0.7 } : { x: 2.35, y: -0.35, s: 1, a: 1 },
    road: M ? { x: 0, y: -0.6, s: 1, a: 0.55 } : { x: 2.7, y: 0.35, s: 1, a: 1 },
    under: { x: 0, y: 0, s: 1, a: 1, par: 0.05, anchor: '.sola__bar' },
    roof: M ? { x: 0, y: 0.45, s: 0.85, a: 0.85 } : { x: 2.35, y: -0.7, s: 1, a: 1 },
    grid16: M ? { x: 0, y: 0.42, s: 1, a: 0.95 } : { x: 2.55, y: 0.55, s: 1, a: 1 },
    stadium: M ? { x: 0, y: 1.75, s: 1, a: 1 } : { x: 2.5, y: -0.1, s: 1, a: 1 },
    led: M ? { x: 0, y: 1.2, s: 1, a: 1 } : { x: 2.5, y: 0.7, s: 1, a: 1 },
    field: { x: 0, y: 0, s: 1, a: 0.32 },
    digit: M ? { x: 0, y: 1.55, s: 1, a: 1 } : { x: 2.55, y: 0, s: 1, a: 1 },
    dawn: M ? { x: 0, y: 0, s: 1, a: 1, par: 0.3 } : { x: 2.7, y: 0, s: 1, a: 1, par: 0.3 },
  };
  // tipo: 1 griglia (foto / carillon / LED), 0 forma; modo del movimento; diametro dei punti
  const KIND = {
    hero: { grid: 1, lay: 'hero' }, led: { grid: 1, lay: 'led' }, dawn: { grid: 1, lay: 'dawn' },
    vele: { shape: 'vele', mode: 0, dot: M ? 0.026 : 0.03, lay: 'vele' },
    road: { shape: 'road', mode: 1, dot: M ? 0.04 : 0.05, lay: 'road' },
    under: { shape: 'under', mode: 4, dot: 0.03, lay: 'under' },
    roof: { shape: 'roof', mode: 5, dot: M ? 0.026 : 0.03, lay: 'roof' },
    grid16: { shape: 'grid16', mode: 2, dot: M ? 0.028 : 0.03, lay: 'grid16' },
    stadium: { shape: 'stadium', mode: 3, dot: M ? 0.03 : 0.036, lay: 'stadium' },
    field: { shape: 'field', mode: 6, dot: 0.035, lay: 'field' },
    d93: { shape: 'd93', mode: 0, dot: M ? 0.03 : 0.04, lay: 'digit' },
    d50: { shape: 'd50', mode: 0, dot: M ? 0.03 : 0.04, lay: 'digit' },
    d46: { shape: 'd46', mode: 0, dot: M ? 0.03 : 0.04, lay: 'digit' },
    d81: { shape: 'd81', mode: 0, dot: M ? 0.03 : 0.04, lay: 'digit' },
  };
  // sezione → forma, colore dei punti, colore della luce
  const plan = [
    ['#hero', 'hero', C.cream, C.warm], ['#scampia', 'vele', C.night, C.night], ['#riccione', 'road', C.sodium, C.cream],
    ['#sola', 'under', C.ink, C.ink], ['#roof', 'roof', C.ink, C.sodium], ['#bpm', 'grid16', C.bone, C.sodium],
    ['#stadium', 'stadium', C.night, C.white], ['#times', 'led', C.ink, C.red], ['.queen__scroll', 'field', C.bone, C.bone],
    ['#r93', 'd93', C.red, C.red], ['#r50', 'd50', C.sodium, C.sodium], ['#r46', 'd46', C.azzurro, C.azzurro], ['#r81', 'd81', C.bone, C.bone],
    ['#dawn', 'dawn', C.cream, C.warm],
  ].map(([sel, key, dots, glow]) => {
    const el = document.querySelector(sel);
    const themeEl = el.closest('[data-theme]');
    const th = THEME[themeEl.dataset.theme] || THEME.night;
    return { el, key, kind: KIND[key], dots: col3(dots), glow: col3(glow), bgCss: th[0], navCss: th[2] };
  });

  let marks = [];
  const markOf = {};
  function measure() {
    const y0 = window.scrollY;
    marks = plan.map((p) => {
      const r = p.el.getBoundingClientRect();
      const top = r.top + y0, bottom = r.bottom + y0;
      let a = top - vh() * 0.35, b = bottom - vh() * 0.75;
      if (b < a) { a = b = (top + bottom) / 2 - vh() * 0.55; }
      return { a, b, p };
    });
    marks[0].a = -1e9;
    marks.forEach((m) => { markOf[m.p.key] = m; });
    // il trattino si appoggia allo spazio lasciato nella parola Sola_mente
    const bar = document.querySelector(LAY.under.anchor);
    if (bar) {
      const pin = bar.closest('.sola__pin');
      const rb = bar.getBoundingClientRect(), rp = pin.getBoundingClientRect();
      const [visW, visH] = visSize();
      const cx = rb.left + rb.width / 2, cy = rb.top - rp.top + rb.height / 2;
      LAY.under.x = (cx / window.innerWidth - 0.5) * visW;
      LAY.under.y = (0.5 - cy / window.innerHeight) * visH;
      LAY.under.s = Math.max(0.2, (rb.width / window.innerWidth) * visW);
    }
  }
  measure();
  ScrollTrigger.addEventListener('refresh', measure);

  function stateAt(y) {
    for (let i = 0; i < marks.length - 1; i++) {
      const m = marks[i], n = marks[i + 1];
      if (y <= m.b) return [m.p, m.p, 0];
      if (y < n.a) return [m.p, n.p, (y - m.b) / Math.max(1, n.a - m.b)];
    }
    const l = marks[marks.length - 1];
    return [l.p, l.p, 0];
  }

  // il puntatore: punto sul piano z = 0, nello spazio del gruppo
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3(), mouseLocal = new THREE.Vector3(99, 99, 0);
  let lastMove = -10, strength = 0, clock = 0;
  const onPoint = (x, y) => { ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1); lastMove = clock; };
  window.addEventListener('pointermove', (e) => onPoint(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) onPoint(t.clientX, t.clientY); }, { passive: true });

  // fondo e nav
  const bgBase = document.querySelector('.bg__base');
  const bgWipe = document.querySelector('.bg__wipe');
  let lastBase = '', lastWipe = '', lastClip = '', lastNav = '', lastNavBg = '';
  const proj = new THREE.Vector3();
  const load = { v: reducedMotion ? 1 : 0 };
  let pair = '';
  const gPos = new THREE.Vector3();
  const m3 = new THREE.Matrix3();

  // stati della griglia
  const TURNS = M ? 2.0 : 2.6;
  function setDrum(GS, wrap, spin, pin, rx, rz, s, off) {
    uniforms.uGS.value.copy(GS);
    uniforms.uWrap.value = wrap; uniforms.uSpin.value = spin; uniforms.uPinAmt.value = pin;
    const R1 = GS.x / TAU;
    drumFrame.rotation.set(rx, 0, rz);
    drumFrame.scale.setScalar(s);
    drumFrame.position.set(off.x, off.y, off.z - R1);
    drumFrame.updateMatrix();
    m3.setFromMatrix4(drumFrame.matrix);
    uniforms.uDrumM.value.copy(m3);
    uniforms.uGOff.value.copy(off);
    if (combGS !== GS) layoutComb(GS, R1);
  }
  const heroGS = new THREE.Vector2(), ledGS = new THREE.Vector2(), dawnGS = new THREE.Vector2();
  const vOff = new THREE.Vector3(), vA = new THREE.Vector3(), vB = new THREE.Vector3();
  const sizeGS = () => {
    heroGS.set(fit.w, fit.h);
    const lw0 = M ? 2.2 : 4.4;
    ledGS.set(lw0, lw0 * GR / GC);
    dawnGS.set(fit.w, fit.h);
    combGS = null;
  };
  sizeGS();

  stage.onFrame((t, dt, ptr) => {
    clock = t;
    const tt = reducedMotion ? 0 : t;
    const y = scrollY();
    const [pa, pb, f] = stateAt(y);
    const e = f * f * (3 - 2 * f);
    const ka = pa.kind, kb = pb.kind;

    const key = `${pa.key}-${pb.key}`;
    if (key !== pair) {
      pair = key;
      if (!ka.grid) { from.set(shapes[ka.shape].pos); auxF.set(shapes[ka.shape].aux); aFrom.needsUpdate = true; aAuxF.needsUpdate = true; }
      if (!kb.grid) { to.set(shapes[kb.shape].pos); auxT.set(shapes[kb.shape].aux); aTo.needsUpdate = true; aAuxT.needsUpdate = true; }
      uniforms.uKindF.value = ka.grid ? 1 : 0; uniforms.uKindT.value = kb.grid ? 1 : 0;
      uniforms.uModeF.value = ka.mode || 0; uniforms.uModeT.value = kb.mode || 0;
      uniforms.uDotF.value = ka.dot || 0.04; uniforms.uDotT.value = kb.dot || 0.04;
      uniforms.uLed.value = (pa.key === 'led' || pb.key === 'led') ? 1 : 0;
      prevSpin = null;
    }
    const la = LAY[ka.lay], lb = LAY[kb.lay];
    uniforms.uMix.value = f;
    uniforms.uTime.value = tt;
    uniforms.uAlphaF.value = la.a; uniforms.uAlphaT.value = lb.a;
    uniforms.uColor.value.copy(pa.dots).lerp(pb.dots, e);
    uniforms.uGlow.value.copy(pa.glow).lerp(pb.glow, e);
    uniforms.uLedShift.value = ledCenter + Math.sin(tt * 0.5) * 0.03;

    // APERTURA: foto → retino → cilindro → carillon
    const hp = clamp01(y / heroSpan);
    const onHero = pa.key === 'hero';
    const halfDone = hp >= 0.34;
    const gk = ka.grid ? pa.key : (kb.grid ? pb.key : null);
    let combA = 0, spin = 0;
    if (gk === 'hero') {
      const wrap = sm(0.36, 0.58, hp);
      spin = sm(0.56, 1.0, hp) * TURNS * TAU;
      const pin = sm(0.54, 0.68, hp);
      const tw = sm(0.56, 0.76, hp);
      const rz = M ? 0 : -Math.PI / 2 * tw;
      const rx = (M ? 0.12 : 0.34) * tw;
      const s = 1 + ((M ? 0.72 : 0.9) - 1) * tw;
      vA.set(fit.ox, fit.oy, 0); vB.set(0, M ? 0.55 : 0.55, 0);
      vOff.copy(vA).lerp(vB, sm(0.4, 0.66, hp));
      setDrum(heroGS, wrap, spin, pin, rx, rz, s, vOff);
      combA = sm(0.62, 0.72, hp) * (pb.key === 'hero' ? 1 : 1 - e);
      uniforms.uBeat.value = 0;
    } else if (gk === 'led') {
      const m = markOf.led;
      const unroll = pa.key === 'led' || f >= 1 ? sm(0, 0.55, (y - m.a) / Math.max(1, m.b - m.a)) : 0;
      vOff.set(0, 0, 0);
      setDrum(ledGS, 1 - unroll, 0, 0, 0, 0, 1, vOff);
    } else if (gk === 'dawn') {
      const m = markOf.dawn;
      const end = document.documentElement.scrollHeight - vh();
      const dp = clamp01((y - m.a) / Math.max(1, end - m.a));
      const ease = 1 - Math.pow(1 - dp, 2.4);
      spin = -(PHOTO.face - 0.5) * TAU - TURNS * TAU * (1 - ease);
      const pin = 1 - 0.72 * sm(0.78, 1, dp);
      vOff.set(0, (M ? 1.35 : 1.05) + sm(0.82, 1, dp) * (M ? 0.5 : 0.6), 0);
      setDrum(dawnGS, 1, spin, pin, M ? 0.08 : 0.14, 0, M ? 0.42 : 0.48, vOff);
      combA = pb.key === 'dawn' && pa.key !== 'dawn' ? e : 1;
      combA *= 1 - 0.6 * sm(0.85, 1, dp);
    }
    if (gk !== 'hero') uniforms.uBeat.value = reducedMotion ? 0 : 1;
    if (combA > 0.001) { pluck(spin, dt); updateComb(dt, 1); }
    teeth.visible = plate.visible = combA > 0.001;
    toothMat.opacity = combA; plateMat.opacity = combA * 0.7;

    // la foto resta finché il retino non è completo, poi passano i punti
    const half = sm(0.13, 0.34, hp);
    pu.uHalf.value = half;
    pu.uLight.value = load.v;
    plane.visible = onHero && !halfDone;
    uniforms.uAlpha.value = onHero && !halfDone ? 0 : load.v;

    // gruppo: posizione interpolata + parallasse del puntatore; in apertura un lento dolly indietro
    gPos.set(la.x + (lb.x - la.x) * e, la.y + (lb.y - la.y) * e, 0);
    group.position.lerp(gPos, onHero && pb.key === 'hero' ? 1 : 0.1);
    let s = la.s + (lb.s - la.s) * e;
    if (onHero && pb.key === 'hero') s *= 1 + 0.07 * (1 - sm(0, 0.32, hp));
    group.scale.setScalar(onHero && pb.key === 'hero' ? s : group.scale.x + (s - group.scale.x) * 0.1);
    const par = (la.par ?? 1) + ((lb.par ?? 1) - (la.par ?? 1)) * e;
    const parK = onHero && !halfDone ? 0.15 : par;
    group.rotation.y += (ptr.sx * 0.2 * parK - group.rotation.y) * 0.06;
    group.rotation.x += (-ptr.sy * 0.1 * parK - group.rotation.x) * 0.06;

    // il puntatore si spegne da solo dopo un secondo e mezzo fermo
    strength += ((t - lastMove < 1.5 ? 1 : 0) - strength) * 0.08;
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(zPlane, hit)) {
      mouseLocal.copy(hit); group.worldToLocal(mouseLocal);
      uniforms.uMouse.value.set(mouseLocal.x, mouseLocal.y, reducedMotion || (onHero && !halfDone) ? 0 : strength);
    }

    // fondo: colore dell'ora + cerchio dell'ora successiva che si apre dai punti
    if (lastBase !== pa.bgCss) { bgBase.style.background = pa.bgCss; lastBase = pa.bgCss; }
    let clip = 'circle(0px at 50% 50%)';
    if (pa.bgCss !== pb.bgCss && f > 0) {
      proj.copy(group.position).project(camera);
      const W = window.innerWidth, H = window.innerHeight;
      const cx = (proj.x * 0.5 + 0.5) * W, cy = (-proj.y * 0.5 + 0.5) * H;
      const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
      if (lastWipe !== pb.bgCss) { bgWipe.style.background = pb.bgCss; lastWipe = pb.bgCss; }
      clip = `circle(${(e * R).toFixed(1)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px)`;
    }
    if (clip !== lastClip) { bgWipe.style.clipPath = clip; lastClip = clip; }
    const navFg = e < 0.5 ? pa.navCss : pb.navCss;
    if (navFg !== lastNav) { nav.style.setProperty('--nav-fg', navFg); lastNav = navFg; }
    const nb = e < 0.5 ? pa : pb, navBg = nb.key === 'dawn' ? 'transparent' : nb.bgCss;
    if (navBg !== lastNavBg) { nav.style.setProperty('--nav-bg', navBg); lastNavBg = navBg; }
  });

  let lastW = window.innerWidth, lastH = window.innerHeight;
  stage.onResize(() => {
    uniforms.uProj.value = projScale();
    const W = window.innerWidth, H = window.innerHeight;
    if (W === lastW && Math.abs(H - lastH) < H * 0.18) return;
    lastW = W; lastH = H;
    fit = photoFit(); placePlane(); sizeGS();
  });

  glOn = true;
  return {
    // all'arrivo la foto si accende dal buio; tutto il resto lo guida lo scroll
    intro() {
      if (reducedMotion) return;
      gsap.to(load, { v: 1, duration: 1.8, ease: 'power2.out', delay: 0.1 });
    },
  };
}

/* ------------------------------------------------------------------ */
/* AVVIO                                                               */
/* ------------------------------------------------------------------ */
const heroIns = document.querySelectorAll('[data-hero-in]');
if (!reducedMotion) gsap.set(heroIns, { opacity: 0, y: 16 });

const img = (src) => { const i = new Image(); i.src = src; return i; };
const photoImg = img(PHOTO.src);
const lumImg = img(PHOTO.lum);
const decoded = Promise.all([photoImg, lumImg].map((i) => i.decode())).catch(() => {});
const fontReady = document.fonts
  ? Promise.all([document.fonts.load(`900 300px ${DISPLAY}`), document.fonts.load('500 18px "Hanken Grotesk"')]).catch(() => {})
  : Promise.resolve();

let scene3d = null;
const sceneReady = Promise.all([decoded, fontReady]).then(() => {
  const ok = [photoImg, lumImg].every((i) => i.naturalWidth);
  if (!webglAvailable() || !ok) { noWebGLFallback(); return; }
  try { scene3d = buildScene(photoImg, lumImg); } catch (err) { console.warn('WebGL non disponibile', err); glOn = false; noWebGLFallback(); }
});

boot([sceneReady], {
  onReady: () => {
    if (scene3d) scene3d.intro();
    pickLabel();
    if (!reducedMotion) {
      gsap.to(heroIns, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.7,
        onComplete: () => { introDone = true; heroIns.forEach((el) => { el.style.transform = ''; }); },
      });
    }
  },
});
