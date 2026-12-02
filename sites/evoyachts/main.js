// EVO Yachts — Trenta secondi.
// Lo scroll è il "tap" sul touch screen: nel video dall'alto la barca si allarga, poi la scena 3D
// spiega il meccanismo (murate XTensions incernierate, piattaforma di poppa) con la camera che scende a pelo d'acqua.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion, scrollProgress, loadTexture, dotTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const span = (v, a, b) => clamp((v - a) / (b - a));
const pad2 = (n) => String(n).padStart(2, '0');

// schermo verticale (telefoni): niente <video>, i filmati sono sequenze di fotogrammi disegnate su canvas, con la prua
// verso l'alto; la regia 3D ha inquadrature dedicate
const portrait = window.matchMedia('(max-aspect-ratio: 4/5)').matches;
const SEQ_MODE = portrait;
ScrollTrigger.config({ ignoreMobileResize: true });
const finePointer = window.matchMedia('(pointer: fine)').matches;

smoothScroll();
customCursor();

/* ------------------------------------------------------------------ testo: lettere e parole */
function splitChars(el) {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.textContent = '';
  return [...text].map((ch) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch === ' ' ? ' ' : ch;
    el.appendChild(s);
    return s;
  });
}

/* ------------------------------------------------------------------ 1 · apertura: video legato allo scroll */
const video = $('.open video');
const orbit = $('.bg-video--orbit');
// dove sta la barca nell'ultimo fotogramma del video del drone (vista dall'alto), in frazioni del fotogramma 16:9
// non ruotato: centro e lunghezza piattaforma→prua rispetto alla larghezza. Serve ad allineare il modello 3D al filmato.
// Lo stesso filmato serve desktop (video) e telefoni (fotogrammi): sul telefono la vista dall'alto è ruotata con la
// prua in alto, le riprese oblique del drone stanno dritte in una fascia orizzontale.
const END_FRAME = { cx: 0.3875, cy: 0.4866, len: 0.619 };
// mappa scroll → tempo del video del drone: giro di 360° intorno alla barca, poi l'arco che sale a piombo.
// (La discesa dietro la poppa, dove il drone invertiva il verso, è stata tagliata: si passa dall'apertura al giro con
// una tendina.) Un fotogramma ogni tre del render originale: il giro è più rapido e ogni fotogramma più nitido.
const ORBIT_MAP = [[0, 0], [1, 1]];
const orbitTime = (u) => {
  let i = 0;
  while (i < ORBIT_MAP.length - 2 && u > ORBIT_MAP[i + 1][0]) i++;
  const [a0, b0] = ORBIT_MAP[i], [a1, b1] = ORBIT_MAP[i + 1];
  return b0 + (b1 - b0) * clamp((u - a0) / (a1 - a0));
};
// istanti del video (secondi) in cui cambia lo stato della barca: murate completamente aperte / piattaforma fuori
const WINGS_FRAC = 3.0 / 8.08;   // a che punto dell'apertura le murate sono completamente aperte
const VIDEO_FALLBACK_DUR = 8;
const APERTURA_DUR = 4.2;

/* ------------------------------------------------------------------ sequenze di fotogrammi (telefoni) */
// Caricamento progressivo: prima un fotogramma ogni 16, poi ogni 8, 4, 2, 1. Finché manca un fotogramma si
// mostra il più vicino già pronto, quindi lo scroll risponde subito anche con la rete lenta.
class Seq {
  constructor(dir) { this.dir = dir; this.n = 0; this.ready = this.init(); }
  async init() {
    const meta = await fetch(`${this.dir}/seq.json`).then((r) => r.json());
    Object.assign(this, { n: meta.count, w: meta.w, h: meta.h });
    this.img = new Array(this.n); this.ok = new Uint8Array(this.n);
    const seen = new Uint8Array(this.n); this.order = [];
    [16, 8, 4, 2, 1].forEach((st) => { for (let i = 0; i < this.n; i += st) if (!seen[i]) { seen[i] = 1; this.order.push(i); } });
    return this;
  }
  load() {
    if (this.started) return this.first;
    this.started = true;
    let k = 0, active = 0, resolveFirst;
    this.first = new Promise((r) => { resolveFirst = r; });
    const next = () => {
      while (active < 6 && k < this.order.length) {
        const i = this.order[k++];
        active++;
        const im = new Image();
        im.src = `${this.dir}/${String(i + 1).padStart(4, '0')}.webp`;
        const done = () => { active--; next(); };
        (im.decode ? im.decode() : new Promise((r, j) => { im.onload = r; im.onerror = j; }))
          .then(() => { this.img[i] = im; this.ok[i] = 1; this.dirty = true; if (i === 0) resolveFirst(); })
          .catch(() => {}).finally(done);
      }
    };
    this.ready.then(next);
    return this.first;
  }
  nearest(f) {
    if (!this.n) return null;
    const i = Math.round(clamp(f, 0, this.n - 1));
    if (this.ok[i]) return this.img[i];
    for (let d = 1; d < this.n; d++) {
      if (i - d >= 0 && this.ok[i - d]) return this.img[i - d];
      if (i + d < this.n && this.ok[i + d]) return this.img[i + d];
    }
    return null;
  }
}

// Disegna un fotogramma: k = 0 vista dall'alto ruotata (prua in alto) a tutto schermo, k = 1 ripresa dritta in una
// fascia orizzontale sopra lo stesso fotogramma molto sfocato.
const BAND = 1.3, BAND_FOCUS = 0.43;   // zoom della fascia e posizione orizzontale della barca nel fotogramma
function seqPainter(cv) {
  const ctx = cv.getContext('2d');
  const tiny = document.createElement('canvas'); tiny.width = 32; tiny.height = 18;
  const tctx = tiny.getContext('2d');
  let cw = 0, ch = 0, lastKey = '';
  const fit = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.round(cv.clientWidth * dpr); ch = Math.round(cv.clientHeight * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; lastKey = ''; }
  };
  fit();
  window.addEventListener('resize', fit);
  const one = (img, W, H, k) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#06101d';
    ctx.fillRect(0, 0, cw, ch);
    if (k > 0.001) {
      tctx.drawImage(img, 0, 0, 32, 18);
      const sb = Math.max(cw / 32, ch / 18);
      ctx.globalAlpha = k;
      ctx.drawImage(tiny, (cw - 32 * sb) / 2, (ch - 18 * sb) / 2, 32 * sb, 18 * sb);
      ctx.fillStyle = 'rgba(4, 10, 20, .45)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalAlpha = 1;
    }
    const s = lerp(Math.max(cw / H, ch / W), (cw * BAND) / W, k);
    ctx.translate(cw / 2 + (0.5 - BAND_FOCUS) * W * s * k, ch / 2);
    ctx.rotate(lerp(-Math.PI / 2, 0, k));
    ctx.drawImage(img, (-W * s) / 2, (-H * s) / 2, W * s, H * s);
  };
  // wipe < 1: sotto resta l'ultimo fotogramma dell'apertura, il nuovo fotogramma entra da destra con una linea sabbia
  return (img, W, H, k, wipe = 1, under = null, UW = W, UH = H) => {
    if (!img || !cw) return;
    const key = `${img.src}|${k.toFixed(3)}|${wipe.toFixed(3)}`;
    if (key === lastKey) return;
    lastKey = key;
    if (wipe >= 0.999 || !under) { one(img, W, H, k); return; }
    one(under, UW, UH, 0);
    const x0 = Math.round((1 - wipe) * cw);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath(); ctx.rect(x0, 0, cw - x0, ch); ctx.clip();
    one(img, W, H, k);
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#e3b592';
    ctx.fillRect(x0 - 1, 0, 3, ch);
  };
}

let openingReady = Promise.resolve();
function setupOpening() {
  let seqA = null, seqO = null, paintSeq = null;
  if (SEQ_MODE) {
    // telefoni: i <video> non si caricano affatto
    video.removeAttribute('src'); orbit.removeAttribute('src');
    video.style.display = orbit.style.display = 'none';
    $('.open__media').style.backgroundImage = 'none';
    seqA = new Seq('media/seq/apertura');
    seqO = new Seq('media/seq/orbita');
    paintSeq = seqPainter($('.open__seq'));
    openingReady = seqA.load();
  } else {
    $('.open__media').style.backgroundImage = `url(${video.dataset.poster})`;
    video.poster = video.dataset.poster;
    video.src = video.dataset.src;
    video.load();
    video.pause();
    orbit.src = orbit.dataset.src;
    orbit.pause();
    openingReady = mediaReady(video);
  }
  const scan = $('.open__scan');
  const wipe = scan.cloneNode();
  wipe.className = 'open__scan open__wipe';
  scan.after(wipe);

  const titleChars = $$('.open__title [data-chars]').map(splitChars);
  const words = $$('.open__words .word').map((w) => { const c = splitChars(w); gsap.set(c, { yPercent: 115 }); w.style.overflow = 'hidden'; w.style.visibility = 'visible'; return c; });
  const facts = $$('.open__facts li');
  const counters = facts.map((li) => {
    const node = li.querySelector('b').firstChild;
    const m = node.nodeValue.match(/^(\D*)(\d+)/);
    return { node, pre: m[1], to: +m[2], v: { n: 0 } };
  });
  const states = $$('.hud__states li');
  const sec = $('.hud__sec');
  const bar = $('.hud__bar i');
  const media = $('.open__media');

  // ingresso: la pagina si apre sulla barca chiusa, il titolo sale lettera per lettera
  gsap.set(titleChars.flat(), { yPercent: 115 });
  gsap.set(['.open__lead', '.hud', '.open__hint'], { autoAlpha: 0 });
  const intro = gsap.timeline({ paused: true })
    .fromTo(media, { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0)
    .to(titleChars.flat(), { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.022 }, 0.15)
    .to('.open__lead', { autoAlpha: 1, duration: 1, ease: 'power2.out' }, 0.7)
    .to(['.hud', '.open__hint'], { autoAlpha: 1, duration: 1, ease: 'power2.out' }, 1.0);

  // stato del video: vp 0→1 lungo la corsa di apertura
  const vs = { vp: 0 };
  const os = { op: 0 };          // avanzamento del giro del drone
  const ws = { w: 0 };           // tendina dall'ultimo fotogramma dell'apertura al primo del giro
  let lastSec = -1, lastState = -1, orbitAsked = false;
  const paint = () => {
    // il secondo video si scarica quando la barca ha cominciato ad aprirsi
    if (!orbitAsked && vs.vp > 0.12) { orbitAsked = true; if (SEQ_MODE) seqO.load(); else { orbit.preload = 'auto'; orbit.load(); } }
    const s = Math.round(vs.vp * 30);
    if (s !== lastSec) { lastSec = s; sec.textContent = pad2(s); }
    const st = vs.vp >= 0.9 ? 2 : vs.vp >= WINGS_FRAC ? 1 : 0;
    if (st !== lastState) { lastState = st; states.forEach((li, i) => li.classList.toggle('is-on', i === st)); }
    bar.style.transform = `scaleX(${vs.vp.toFixed(4)})`;
  };

  const tWings = 10 + 60 * WINGS_FRAC;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#apertura', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });
  // il titolo esce verso l'alto, entra "Largo"
  tl.to(titleChars.flat(), { yPercent: -115, duration: 6, stagger: 0.12, ease: 'power2.in' }, 4)
    .to(['.open__lead', '.open__hint'], { autoAlpha: 0, duration: 4 }, 4)
    .to(words[0], { yPercent: 0, duration: 4, stagger: 0.25, ease: 'power3.out' }, 11)
    // la barca si apre
    .to(vs, { vp: 1, duration: 60, onUpdate: paint }, 10)
    .to(words[0], { yPercent: -115, duration: 3, stagger: 0.2, ease: 'power2.in' }, tWings - 4)
    .to(words[1], { yPercent: 0, duration: 4, stagger: 0.2, ease: 'power3.out' }, tWings - 1)
    .to(words[1], { yPercent: -115, duration: 3, stagger: 0.15, ease: 'power2.in' }, 63)
    .to(words[2], { yPercent: 0, duration: 4, stagger: 0.15, ease: 'power3.out' }, 66)
    .to(words[2], { yPercent: -115, duration: 3, stagger: 0.1, ease: 'power2.in' }, 73)
    // i tre numeri verificati
    .fromTo(facts, { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 4, stagger: 1.2, ease: 'power3.out' }, 76);
  counters.forEach((c, i) => {
    tl.to(c.v, { n: c.to, duration: 5, ease: 'power2.out', onUpdate: () => { c.node.nodeValue = c.pre + Math.round(c.v.n); } }, 76 + i * 1.2);
  });
  tl.to(facts, { autoAlpha: 0, y: -30, duration: 3, stagger: 0.4, ease: 'power2.in' }, 88)
    .to('.hud', { autoAlpha: 0, duration: 3 }, 88)
    // il drone gira intorno alla barca e sale a piombo: seconda clip, in catena con la prima
    .to(ws, { w: 1, duration: 7, ease: 'power2.inOut' }, 92)
    .to(os, { op: 1, duration: 99 }, 99)
    .to(words[3], { yPercent: 0, duration: 4, stagger: 0.12, ease: 'power3.out' }, 102)
    .to(words[3], { yPercent: -115, duration: 3, stagger: 0.08, ease: 'power2.in' }, 122)
    .to('.open__shade', { autoAlpha: 0, duration: 5 }, 196)
    // la linea di scansione attraversa lo schermo da poppa a prua: dietro resta il modello 3D
    .set(scan, { opacity: 1 }, 202)
    .fromTo(media, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: portrait ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 0% 100%)', duration: 13, ease: 'power1.inOut', immediateRender: false }, 202)
    .fromTo(scan, portrait ? { y: 0 } : { x: 0 }, { ...(portrait ? { y: () => window.innerHeight } : { x: () => window.innerWidth }), duration: 13, ease: 'power1.inOut', immediateRender: false }, 202)
    .set(scan, { opacity: 0 }, 215.5)
    .set({}, {}, 216);

  // un solo video decodificato alla volta: un seek per fotogramma, mai mentre sta già cercando, e solo se la sezione è a schermo
  let inView = true, orbitOn = false;
  ScrollTrigger.create({ trigger: '#apertura', start: 'top bottom', end: 'bottom top', onToggle: (s) => { inView = s.isActive; } });
  if (SEQ_MODE) {
    // telefoni: un disegno su canvas per fotogramma, solo se cambia qualcosa
    gsap.ticker.add(() => {
      if (!inView) return;
      const useO = ws.w > 0.0005 && seqO.n && seqO.nearest(0);
      if (useO) {
        const u = orbitTime(os.op);
        const k = 1 - smooth(span(os.op, 0.94, 0.995));
        const under = ws.w < 0.999 && seqA.n ? seqA.nearest(seqA.n - 1) : null;
        paintSeq(seqO.nearest(u * (seqO.n - 1)), seqO.w, seqO.h, k, ws.w, under, seqA.w, seqA.h);
      } else if (seqA.n) {
        paintSeq(seqA.nearest(vs.vp * (seqA.n - 1)), seqA.w, seqA.h, 0);
      }
    });
    if (!seqA.started) seqA.load();
  } else if (!reducedMotion) {
    gsap.ticker.add(() => {
      if (!inView) return;
      const useOrbit = ws.w > 0.0005 && orbit.readyState >= 2;
      if (useOrbit !== orbitOn) { orbitOn = useOrbit; orbit.style.visibility = useOrbit ? 'visible' : 'hidden'; }
      if (useOrbit) {
        const cut = ((1 - ws.w) * 100).toFixed(2);
        if (orbit.dataset.cut !== cut) {
          orbit.dataset.cut = cut;
          orbit.style.clipPath = `inset(0 0 0 ${cut}%)`;
          wipe.style.opacity = ws.w < 0.999 ? '1' : '0';
          wipe.style.transform = `translate3d(${((1 - ws.w) * window.innerWidth).toFixed(1)}px, 0, 0)`;
        }
      } else if (wipe.style.opacity !== '0') wipe.style.opacity = '0';
      const v = useOrbit ? orbit : video;
      if (v.seeking || v.readyState < 2) return;
      const target = (useOrbit ? orbitTime(os.op) : vs.vp) * ((v.duration || VIDEO_FALLBACK_DUR) - 0.05);
      if (Math.abs(v.currentTime - target) > 1 / 30) v.currentTime = target;
    });
  }

  // parallasse col puntatore: video, titoli e strumenti si muovono a profondità diverse
  if (finePointer && !reducedMotion) {
    const layers = $$('.open [data-depth]').map((el) => ({
      d: parseFloat(el.dataset.depth),
      x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }),
    }));
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach((l) => { l.x(-nx * 26 * l.d); l.y(-ny * 18 * l.d); });
    }, { passive: true });
  }
  return intro;
}

/* ------------------------------------------------------------------ 2 · scena 3D */
// fotogrammi chiave della regia lungo la sezione "meccanismo" (p 0→1). I valori mancanti restano quelli precedenti.
// t: punto guardato · r: distanza · th: azimut (0 = dritta, 90 = da poppa, −90 = da prua) · ph: elevazione
// ox/oy: spostamento del soggetto nell'inquadratura · sun: 0 mezzogiorno → 1 tramonto
const BOAT_LEN_M = 15.05, BOAT_CX_M = -0.975;      // piattaforma estesa → prua; centro lungo x
function alignShot(fovDeg) {
  const W = window.innerWidth, H = window.innerHeight;
  const vw = portrait ? 720 : 1280, vh = portrait ? 1280 : 720;
  const sc = Math.max(W / vw, H / vh);
  const px = portrait ? 0.5 : 0, py = 0.5;                 // allineamento del fotogramma (video a sinistra, canvas al centro)
  const offX = (W - vw * sc) * px, offY = (H - vh * sc) * py;
  // posizione della barca nel fotogramma (verticale: ruotato di 90° in senso antiorario, prua in alto)
  const u = portrait ? END_FRAME.cy : END_FRAME.cx, v = portrait ? 1 - END_FRAME.cx : END_FRAME.cy;
  const lenPx = END_FRAME.len * (portrait ? vh : vw) * sc;
  const mpp = BOAT_LEN_M / lenPx;
  const r = (H * mpp) / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg / 2)));
  const X = offX + u * vw * sc, Y = offY + v * vh * sc;
  return { r, ox: (X - W / 2) / W, oy: -(Y - H / 2) / H };
}

function keyframes() {
  const al = alignShot(portrait ? 44 : 35);
  const k = portrait ? [
    [0.00, { t: [BOAT_CX_M, 0, 0], r: al.r, th: 90, ph: 89.7, ox: al.ox, oy: al.oy, sun: 0, open: 1, plat: 1, gather: 0, scan: 1, ghost: 0 }],
    [0.05, {}],
    [0.13, { gather: 1, th: 90, ph: 86, r: al.r * 1.04, ox: al.ox * 0.5, oy: al.oy * 0.5 }],
    [0.22, { open: 0, plat: 0, ghost: 1, ox: 0, oy: 0.03, t: [0, 0, 0], r: 41 }],
    [0.25, {}],
    [0.30, { t: [-1.2, 0.6, 0], r: 54, th: 3, ph: 56, ox: 0, oy: 0.08 }],
    [0.36, { t: [-2.4, 0.8, 0], r: 30, th: 96, ph: 40, oy: 0.12 }],
    [0.40, {}],
    [0.52, { open: 1, th: 104, ph: 34, r: 29 }],
    [0.56, {}],
    [0.64, { t: [-5.6, 0.5, 0], r: 24, th: 78, ph: 17, oy: 0.12, sun: 0.35 }],
    [0.75, { plat: 1, th: 84, ph: 19, r: 23, sun: 0.5 }],
    [0.79, {}],
    [0.845, { t: [-1.8, 0.5, 0], r: 46, th: 6, ph: 27, oy: 0.14, sun: 0.7 }],
    [0.90, { t: [0, 0.6, 0], r: 38, th: -74, ph: 36, oy: 0.15, sun: 0.9 }],
    [0.93, {}],
    [1.00, { th: -78, ph: 38, r: 39, oy: 0.25, sun: 1, open: 0, plat: 0, ghost: 0 }],
  ] : [
    [0.00, { t: [BOAT_CX_M, 0, 0], r: al.r, th: 0, ph: 89.7, ox: al.ox, oy: al.oy, sun: 0, open: 1, plat: 1, gather: 0, scan: 1, ghost: 0 }],
    [0.05, {}],
    [0.13, { gather: 1, th: 0, ph: 86, r: al.r * 1.04, ox: al.ox * 0.5, oy: al.oy * 0.5 }],
    [0.22, { open: 0, plat: 0, ghost: 1, ox: 0, oy: 0.02, t: [0, 0, 0], r: 26 }],
    [0.25, {}],
    [0.36, { t: [-2.6, 0.8, 0], r: 16, th: 100, ph: 36, ox: -0.09, oy: 0.05 }],
    [0.40, {}],
    [0.52, { open: 1, th: 112, ph: 30, r: 15 }],
    [0.56, {}],
    [0.64, { t: [-5.6, 0.5, 0], r: 11, th: 58, ph: 13, ox: 0.12, oy: 0.04, sun: 0.35 }],
    [0.75, { plat: 1, th: 66, ph: 15, r: 10.5, sun: 0.5 }],
    [0.79, {}],
    [0.90, { t: [0, 0.6, 0], r: 21, th: -38, ph: 30, ox: -0.07, oy: 0.07, sun: 0.9 }],
    [0.93, {}],
    [1.00, { th: -46, ph: 33, r: 22, ox: 0.13, oy: 0.02, sun: 1, open: 0, plat: 0, ghost: 0 }],
  ];
  let prev = {};
  return k.map(([p, o]) => {
    const f = { ...prev, ...o, p };
    f.tx = f.t[0]; f.ty = f.t[1]; f.tz = f.t[2];
    prev = f;
    return f;
  });
}
const SHOT_KEYS = ['tx', 'ty', 'tz', 'r', 'th', 'ph', 'ox', 'oy', 'sun', 'open', 'plat', 'gather', 'scan', 'ghost'];
function sampleShot(kfs, p, out) {
  let i = 0;
  while (i < kfs.length - 2 && p > kfs[i + 1].p) i++;
  const a = kfs[i], b = kfs[i + 1];
  const u = smooth((p - a.p) / (b.p - a.p));
  SHOT_KEYS.forEach((key) => { out[key] = lerp(a[key], b[key], u); });
  return out;
}

const WATER_VERT = /* glsl */`
  varying vec3 vW;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const WATER_FRAG = /* glsl */`
  precision highp float;
  uniform float uTime, uDetail, uOpen;
  uniform vec3 uSun, uSunCol, uDeep, uTint, uSkyH, uSkyZ, uCam;
  uniform sampler2D uNoise;   // r = altezza, gb = pendenza: un campione per ottava, niente differenze finite
  varying vec3 vW;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float glint(vec2 g) {
    vec2 id = floor(g), f = fract(g) - 0.5;
    float r = hash(id);
    vec2 o = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.7;
    float tw = pow(max(0.0, sin(uTime * (1.5 + r * 5.0) + r * 40.0)), 5.0);
    return smoothstep(0.16, 0.0, length(f - o)) * tw * step(0.45, r);
  }
  void main() {
    vec2 p = vW.xz;
    float t = uTime;
    vec3 V = uCam - vW;
    float dist = length(V);
    V /= dist;
    vec3 a = texture2D(uNoise, p * 0.037 + vec2(t * 0.008, -t * 0.006)).rgb;
    vec3 b = texture2D(uNoise, p * 0.101 - vec2(t * 0.013, t * 0.01)).rgb;
    vec2 g = (a.gb - 0.5) * 0.3 + (b.gb - 0.5) * 0.26;
    float h0 = a.r * 0.9 + b.r * 0.55;
    if (uDetail > 0.5) {
      vec3 c = texture2D(uNoise, p * 0.29 + vec2(-t * 0.03, t * 0.024)).rgb;
      g += (c.gb - 0.5) * 0.34;
      h0 += c.r * 0.2;
    }
    float w1 = dot(p, vec2(0.33, 0.11)) + t * 0.7, w2 = dot(p, vec2(-0.17, 0.41)) + t * 0.9;
    g += vec2(0.33, 0.11) * cos(w1) * 0.1 + vec2(-0.17, 0.41) * cos(w2) * 0.08;
    float calm = 0.2 + 0.8 * clamp(1.0 - dist / 240.0, 0.0, 1.0);
    vec3 n = normalize(vec3(-g.x * calm, 1.0, -g.y * calm));
    float fres = pow(1.0 - max(dot(n, V), 0.0), 5.0);
    vec3 R = reflect(-V, n);
    vec3 sky = mix(uSkyH, uSkyZ, pow(max(R.y, 0.0), 0.55));
    vec3 col = mix(uDeep, uTint, smoothstep(0.6, 1.4, h0) * 0.32);
    col = mix(col, sky, 0.06 + 0.8 * fres);
    float rs = max(dot(R, uSun), 0.0);
    float spec = pow(rs, 520.0) * 5.0 + pow(rs, 14.0) * 0.07;
    if (rs > 0.86) {
      float sf = clamp(170.0 / dist, 1.6, 14.0);
      spec += pow(rs, 34.0) * (glint(p * sf) + glint(p * sf * 0.53 + 17.0) * 1.4) * 7.0;
    }
    col += uSunCol * spec;
    // ombra morbida sotto lo scafo, più larga a murate aperte
    vec2 q = vec2(p.x + 0.5, p.y) / vec2(7.6, 2.9 + uOpen * 1.0);
    col *= 1.0 - 0.5 * smoothstep(1.4, 0.55, length(q));
    col = mix(col, uSkyH, smoothstep(70.0, 520.0, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
// rumore periodico 256×256 con pendenze: una sola texture per tutte le ottave dell'acqua
function noiseTexture() {
  const N = 256, h = new Float32Array(N * N);
  [[8, 1], [16, 0.5], [32, 0.25], [64, 0.12]].forEach(([G, amp]) => {
    const lat = new Float32Array(G * G).map(() => Math.random());
    const cell = N / G;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy);
        const u = smooth(fx - x0), v = smooth(fy - y0);
        const at = (i, j) => lat[((j % G) * G) + (i % G)];
        h[y * N + x] += amp * lerp(lerp(at(x0, y0), at(x0 + 1, y0), u), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), u), v);
      }
    }
  });
  let mn = Infinity, mx = -Infinity;
  h.forEach((v) => { mn = Math.min(mn, v); mx = Math.max(mx, v); });
  const data = new Uint8Array(N * N * 4), w = (v) => (v + N) % N;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const k = (v) => (v - mn) / (mx - mn);
      const gx = k(h[y * N + w(x + 1)]) - k(h[y * N + w(x - 1)]), gy = k(h[w(y + 1) * N + x]) - k(h[w(y - 1) * N + x]);
      const o = (y * N + x) * 4;
      data[o] = k(h[y * N + x]) * 255;
      data[o + 1] = clamp(0.5 + gx * 7) * 255;
      data[o + 2] = clamp(0.5 + gy * 7) * 255;
      data[o + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}
const SKY_FRAG = /* glsl */`
  precision highp float;
  uniform vec3 uSun, uSunCol, uSkyH, uSkyZ;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = mix(uSkyH, uSkyZ, pow(max(d.y, 0.0), 0.55));
    float s = max(dot(d, uSun), 0.0);
    col += uSunCol * (pow(s, 420.0) * 3.0 + pow(s, 22.0) * 0.28 + pow(s, 5.0) * 0.1);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const RING_VERT = /* glsl */`
  attribute vec2 aClosed; attribute vec2 aEnjoy; attribute vec2 aDare; attribute float aSeed;
  uniform float uGather, uOpen, uPlat, uTime, uSize, uPx, uY, uMax;
  varying float vAlpha;
  void main() {
    vec2 ring = mix(mix(aClosed, aEnjoy, uOpen), aDare, uPlat);
    float g = smoothstep(0.0, 1.0, clamp(uGather * 1.6 - aSeed * 0.6, 0.0, 1.0));
    vec3 a = position + vec3(sin(uTime * 0.4 + aSeed * 40.0), 0.0, cos(uTime * 0.3 + aSeed * 31.0)) * 0.5;
    vec3 b = vec3(ring.x, uY, ring.y);
    vec3 p = mix(a, b, g);
    p.y += sin(g * 3.14159) * (0.8 + aSeed * 2.6);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.55 + 0.45 * sin(uTime * (2.0 + aSeed * 5.0) + aSeed * 90.0);
    vAlpha = mix(tw * (0.3 + 0.7 * aSeed), 0.95, g);
    gl_PointSize = min(uSize * uPx * mix(0.6 + 1.7 * aSeed, 1.0, g) / -mv.z, uMax);
  }
`;
const RING_FRAG = /* glsl */`
  precision highp float;
  uniform vec3 uColor; uniform float uOpacity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * a * vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

const DECK_Y = 1.05;

function buildScene(shape, tex) {
  const stage = createStage({
    fov: portrait ? 44 : 35, near: 0.3, far: 1500, cameraPosition: [0, 27, 2],
    clearColor: 0x06101d, clearAlpha: 1, exposure: 1.05, dprMax: 1.25,
  });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  renderer.localClippingEnabled = true;

  /* ---- luce, cielo, acqua ---- */
  const sunDir = new THREE.Vector3(0.42, 0.78, 0.46).normalize();
  const U = {
    uTime: { value: 0 }, uDetail: { value: isMobile ? 0 : 1 }, uOpen: { value: 0 },
    uSun: { value: sunDir }, uSunCol: { value: new THREE.Color(1, 0.97, 0.92) },
    uDeep: { value: new THREE.Color(0x07263a) }, uTint: { value: new THREE.Color(0x0e3c55) },
    uSkyH: { value: new THREE.Color(0x9cc3e6) }, uSkyZ: { value: new THREE.Color(0x17406e) },
    uCam: { value: camera.position }, uNoise: { value: noiseTexture() },
  };
  const PAL = {
    noon: { sun: new THREE.Color(1, 0.97, 0.92), deep: new THREE.Color(0x07263a), tint: new THREE.Color(0x0e3c55), skyH: new THREE.Color(0x8fb6da), skyZ: new THREE.Color(0x184660), dir: new THREE.Vector3(0.42, 0.78, 0.46).normalize() },
    gold: { sun: new THREE.Color(1, 0.66, 0.36), deep: new THREE.Color(0x050b1a), tint: new THREE.Color(0x3a2a44), skyH: new THREE.Color(0xf2a468), skyZ: new THREE.Color(0x232a52), dir: new THREE.Vector3(-0.72, 0.2, -0.62).normalize() },
  };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG }),
  );
  scene.add(water);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 24, 12),
    new THREE.ShaderMaterial({
      uniforms: U, side: THREE.BackSide, depthWrite: false, fragmentShader: SKY_FRAG,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = (projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0)).xyww; }',
    }),
  );
  sky.frustumCulled = false; sky.renderOrder = 100; water.renderOrder = 50;
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x10243f, 1.0);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  scene.add(hemi, sun);

  // riflessi sullo scafo: ambiente ricavato dallo stesso cielo
  {
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, fragmentShader: 'precision highp float; uniform vec3 uSun, uSunCol, uSkyH, uSkyZ; varying vec3 vDir; void main(){ vec3 d = normalize(vDir); vec3 col = mix(uSkyH, uSkyZ, pow(max(d.y, 0.0), 0.55)); col += uSunCol * pow(max(dot(d, uSun), 0.0), 24.0); col = mix(vec3(0.012, 0.03, 0.07), col, smoothstep(-0.06, 0.04, d.y)); gl_FragColor = vec4(col, 1.0); }',
      uniforms: { uSun: { value: PAL.noon.dir }, uSunCol: { value: new THREE.Color(0.3, 0.29, 0.27) }, uSkyH: { value: new THREE.Color(0xbcd6ee) }, uSkyZ: { value: new THREE.Color(0x2a5a92) } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    })));
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(envScene, 0.03).texture;
    pm.dispose();
  }

  /* ---- barca: modello ricavato dalla vista zenitale della barca del video (media/r4/model.json + top.webp) ---- */
  // Ogni pezzo è un solido estruso: sopra la texture vista dall'alto (proiezione planare, coordinate della barca aperta),
  // fianchi nel colore del pezzo. I pezzi mobili si costruiscono in posizione aperta e si spostano con i gruppi.
  const scanPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -10);
  const clip = [scanPlane];
  const NAVY = new THREE.Color(0x0b1830), RAIL = new THREE.Color(0xe9e6e0);
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.16, metalness: 0.25, envMapIntensity: 1.25, clippingPlanes: clip });
  const navyMat = new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.2, metalness: 0.25, envMapIntensity: 1.1, clippingPlanes: clip });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xe8e6e1, clippingPlanes: clip });
  const teakMat = new THREE.MeshLambertMaterial({ color: 0x9a6a3e, clippingPlanes: clip });
  const topMat = new THREE.MeshLambertMaterial({ map: tex.top, alphaTest: 0.35, clippingPlanes: clip });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x06090d, roughness: 0.06, metalness: 0.5, transparent: true, opacity: 0.85, envMapIntensity: 1.6, clippingPlanes: clip });
  const carbonMat = new THREE.MeshLambertMaterial({ color: 0x17191d, clippingPlanes: clip });

  const M = shape;
  const [TX0, TY0, TX1, TY1] = M.texRect, [OX, OY] = M.origin, PXM = M.pxPerMeter;
  const planarUV = (geo) => {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) * PXM + OX - TX0) / (TX1 - TX0), 1 - (pos.getZ(i) * PXM + OY - TY0) / (TY1 - TY0));
    uv.needsUpdate = true;
    return geo;
  };
  // forma piana (x, −z) → dopo rotateX(−90°) torna (x, y, z) con la faccia verso l'alto
  const flat = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const mirrorZ = (poly) => poly.map(([x, z]) => [x, -z]).reverse();
  // solido: faccia superiore a quota yTop, spessore h; texture sopra, fianchi e fondo nei materiali dati
  const slab = (poly, yTop, h, sideMat, bottomMat = sideMat, dz = 0) => {
    const g = new THREE.Group();
    const body = new THREE.ExtrudeGeometry(flat(poly), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
    body.translate(0, yTop - h, -dz);
    g.add(new THREE.Mesh(body, [bottomMat, sideMat]));
    const top = planarUV(new THREE.ShapeGeometry(flat(poly)).rotateX(-Math.PI / 2));
    top.translate(0, yTop + 0.004, -dz);
    g.add(new THREE.Mesh(top, topMat));
    return g;
  };

  const boat = new THREE.Group();
  scene.add(boat);

  // coperta e fiancate dello scafo: anelli della sagoma che si stringono verso la chiglia
  boat.add(slab(M.hull, DECK_Y, 0.02, whiteMat));
  {
    const O = M.hull, n = O.length;
    const BOOT = new THREE.Color(0xcfc6b8), KEEL = new THREE.Color(0x05080f);
    const rings = [[0.06, RAIL], [0, RAIL], [-0.02, NAVY], [-0.3, NAVY], [-0.6, NAVY], [-0.84, NAVY], [-0.84, BOOT], [-0.9, BOOT], [-0.9, KEEL], [-1.4, KEEL], [-1.9, KEEL]];
    const pos = [], col = [], idx = [];
    rings.forEach(([y, c]) => {
      const f = clamp(-y / 1.9);
      const zs = 1 - 0.5 * Math.pow(f, 1.5);
      O.forEach(([x, z]) => {
        let X = x;
        if (X > 3) X -= (X - 3) * 0.28 * f;      // slancio di prua
        if (X < -4.6) X += 0.25 * f;              // specchio di poppa inclinato
        pos.push(X, DECK_Y + y, z * zs);
        col.push(c.r, c.g, c.b);
      });
    });
    for (let r = 0; r < rings.length - 1; r++) {
      for (let j = 0; j < n; j++) {
        const a = r * n + j, b = r * n + (j + 1) % n, c = (r + 1) * n + j, d = (r + 1) * n + (j + 1) % n;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    boat.add(new THREE.Mesh(g, hullMat));
  }

  // volumi sopra coperta: prendisole, divani, prendisole di prua; parabrezza; plancia e T-top con le cupole radar
  M.blocks.forEach((b) => boat.add(slab(b.poly, DECK_Y + b.h, b.h, whiteMat)));
  boat.add(slab(M.glass, DECK_Y + 1.05, 1.05, glassMat));
  boat.add(slab(M.ttop.map(([x, z]) => [x + 0.12, z * 0.62]), DECK_Y + 1.0, 1.0, carbonMat));
  boat.add(slab(M.ttop, DECK_Y + 2.15, 0.08, carbonMat));
  {
    const [x0] = M.ttop[0], z0 = M.ttop[0][1], z1 = M.ttop[2][1];
    [z0 + 0.15, z1 - 0.15].forEach((z) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), carbonMat);
      leg.position.set(x0 + 0.35, DECK_Y + 1.05, z);
      boat.add(leg);
    });
  }

  // murate XTensions: la murata è la fiancata di poppa; incernierata sul bordo della coperta, si ribalta in fuori
  const hingeZ = M.wingHingeZ;
  const wings = [[M.wingTop, -1], [mirrorZ(M.wingTop), 1]].map(([poly, side]) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, DECK_Y, side * Math.abs(hingeZ));
    pivot.add(slab(poly, 0, 0.16, whiteMat, navyMat, side * Math.abs(hingeZ)));
    boat.add(pivot);
    return { pivot, side };
  });

  // base di poppa: due lobi che a barca chiusa stanno verso il centro e si allargano; sotto, il pozzetto della scaletta
  const BASE_Y = DECK_Y - 0.22;
  // bordo bianco sotto il teak, poi lo scafo blu (come nella foto della poppa aperta)
  const body = (poly, yTop, h, mat) => new THREE.Mesh(new THREE.ExtrudeGeometry(flat(poly), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, yTop - h, 0), mat);
  const lobes = [[M.lobeTop, -1], [mirrorZ(M.lobeTop), 1]].map(([poly, side]) => {
    const g = slab(poly, BASE_Y, 0.12, whiteMat);
    g.add(body(poly, BASE_Y - 0.12, 0.62, navyMat));
    boat.add(g);
    return { g, side };
  });
  boat.add(slab(M.well, DECK_Y - 0.42, 0.1, whiteMat));
  boat.add(body(M.well, DECK_Y - 0.52, 0.4, navyMat));

  // pedana: a barca chiusa sta sopra il pozzetto; esce verso poppa, poi scende verso l'acqua e scopre la scaletta
  const pedana = slab(M.platform, 0, 0.12, whiteMat, navyMat);
  boat.add(pedana);
  const sx0 = M.stairs[0][0], sx1 = M.stairs[1][0];          // poppa / prua della scaletta
  const stairLen = sx1 - sx0;
  const stairs = new THREE.Group();
  {
    const geo = planarUV(new THREE.ShapeGeometry(flat(M.stairs)).rotateX(-Math.PI / 2));
    geo.translate(-sx1, 0, 0);                                // cerniera sul bordo del pozzetto
    stairs.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex.top, alphaTest: 0.35, side: THREE.DoubleSide, clippingPlanes: clip })));
    const zs = [M.stairs[0][1], M.stairs[2][1]];
    zs.forEach((z) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(stairLen, 0.06, 0.06), carbonMat);
      rail.position.set(-stairLen / 2, -0.04, z);
      stairs.add(rail);
    });
  }
  const HINGE_Y = DECK_Y - 0.41;
  stairs.position.set(sx1, HINGE_Y, 0);
  boat.add(stairs);
  const PLAT_UP = DECK_Y - 0.15, PLAT_DOWN = DECK_Y - 0.8;

  // quota della larghezza a murate aperte
  const dimMat = new THREE.LineBasicMaterial({ color: 0xe3b592, transparent: true, opacity: 0, depthTest: false });
  const dimGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(18), 3));
  const dim = new THREE.LineSegments(dimGeo, dimMat);
  dim.renderOrder = 5; dim.frustumCulled = false;
  scene.add(dim);
  const DIM_X = -4.0, DIM_Y = DECK_Y + 0.5;
  const setDim = (b) => {
    const a = dimGeo.attributes.position.array;
    a.set([DIM_X, DIM_Y, -b, DIM_X, DIM_Y, b, DIM_X, DIM_Y - 0.4, -b, DIM_X, DIM_Y + 0.25, -b, DIM_X, DIM_Y - 0.4, b, DIM_X, DIM_Y + 0.25, b]);
    dimGeo.attributes.position.needsUpdate = true;
  };

  /* ---- sagoma di punti luce: dal luccichio sparso al profilo chiuso, poi a quello aperto ---- */
  const N = shape.ringClosed.length / 2;
  const step = isMobile ? 3 : 2;
  const count = Math.floor(N / step);
  const scatter = new Float32Array(count * 3), seed = new Float32Array(count);
  const aC = new Float32Array(count * 2), aE = new Float32Array(count * 2), aD = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const j = i * step;
    const a = Math.random() * Math.PI * 2, rr = 5 + Math.pow(Math.random(), 0.7) * 34;
    scatter.set([Math.cos(a) * rr * 1.25, 0.08, Math.sin(a) * rr], i * 3);
    seed[i] = Math.random();
    aC.set([shape.ringClosed[j * 2], shape.ringClosed[j * 2 + 1]], i * 2);
    aE.set([shape.ringEnjoy[j * 2], shape.ringEnjoy[j * 2 + 1]], i * 2);
    aD.set([shape.ringOpen[j * 2], shape.ringOpen[j * 2 + 1]], i * 2);
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.BufferAttribute(scatter, 3));
  ringGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  ringGeo.setAttribute('aClosed', new THREE.BufferAttribute(aC, 2));
  ringGeo.setAttribute('aEnjoy', new THREE.BufferAttribute(aE, 2));
  ringGeo.setAttribute('aDare', new THREE.BufferAttribute(aD, 2));
  const ringMat = (color, size) => new THREE.ShaderMaterial({
    vertexShader: RING_VERT, fragmentShader: RING_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uGather: { value: 0 }, uOpen: { value: 0 }, uPlat: { value: 0 }, uTime: U.uTime, uSize: { value: size }, uPx: { value: 1 }, uY: { value: DECK_Y + 0.1 }, uMax: { value: 5.5 * renderer.getPixelRatio() }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 } },
  });
  const ring = new THREE.Points(ringGeo, ringMat(0xffd2a6, 0.12));
  const ghost = new THREE.Points(ringGeo, ringMat(0x8fc0ff, 0.09));
  ghost.material.uniforms.uGather.value = 1; ghost.material.uniforms.uOpen.value = 1; ghost.material.uniforms.uPlat.value = 1;
  ring.frustumCulled = ghost.frustumCulled = false;
  scene.add(ring, ghost);
  const setPx = () => {
    const h = renderer.domElement.height;
    const px = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    ring.material.uniforms.uPx.value = ghost.material.uniforms.uPx.value = px;
  };
  setPx(); stage.onResize(setPx);

  /* ---- regia ---- */
  let kfs = keyframes();
  stage.onResize(() => { kfs = keyframes(); });
  const shot = sampleShot(kfs, 0, {});
  const FIN = portrait
    ? { tx: 0, ty: 0, tz: 0, r: 60, th: 0, ph: 86, ox: 0.04, oy: 0.33, sun: 0.6, open: 1, plat: 1, gather: 1, scan: 1, ghost: 0 }
    : { tx: 0, ty: 0, tz: 0, r: 36, th: 0, ph: 86, ox: 0.2, oy: 0.26, sun: 0.6, open: 1, plat: 1, gather: 1, scan: 1, ghost: 0 };
  const mech = scrollProgress('#meccanismo', { start: 'top top', end: 'bottom bottom', scrub: 0.9 });
  const fin = scrollProgress('#finale', { start: 'top bottom', end: 'bottom bottom', scrub: 0.9 });
  const hold = { v: 0, down: false, dir: 1, active: false };
  const tags = Object.fromEntries($$('.tag').map((el) => [el.dataset.tag, el]));
  const rail = $('.mech__rail i');
  const v3 = new THREE.Vector3(), target = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const mix3 = (out, a, b, t) => out.copy(a).lerp(b, t);

  const place = (el, x, y, z, alpha) => {
    if (alpha < 0.01) { if (el.style.opacity !== '0') el.style.opacity = '0'; return; }
    v3.set(x, y, z).project(camera);
    el.style.opacity = alpha.toFixed(3);
    el.style.transform = `translate3d(${((v3.x * 0.5 + 0.5) * window.innerWidth).toFixed(1)}px, ${((-v3.y * 0.5 + 0.5) * window.innerHeight).toFixed(1)}px, 0)${portrait ? ' translate(-50%, -110%)' : ''}`;
  };

  let lastOx = null, lastOy = null;
  stage.onFrame((t, dt, ptr) => {
    U.uTime.value = t;
    const p = mech.p;
    sampleShot(kfs, p, shot);
    // nel finale la camera torna allo zenit sulla barca aperta
    const fb = smooth(fin.p / 0.3);
    if (fb > 0) {
      SHOT_KEYS.forEach((k) => { shot[k] = lerp(shot[k], FIN[k], fb); });
      shot.r -= smooth(span(fin.p, 0.4, 1)) * (portrait ? 2 : 5);
      shot.th += Math.sin(t * 0.12) * 3 * fb;
    }

    // comando "tieni premuto": avanza finché il dito resta giù, si ferma al rilascio
    if (hold.down) hold.v = clamp(hold.v + hold.dir * dt / 3.4);
    const open = Math.max(shot.open, hold.active ? smooth(span(hold.v, 0, 0.72)) : 0);
    const plat = Math.max(shot.plat, hold.active ? smooth(span(hold.v, 0.6, 1)) : 0);

    // murate, poi la base che si allarga, poi la pedana che esce e scende (come nel video)
    const eo = smooth(open);
    wings.forEach((w) => { w.pivot.rotation.x = -w.side * (1 - eo) * Math.PI / 2; });
    const base = smooth(span(plat, 0, 0.35)), slide = smooth(span(plat, 0.3, 0.75)), drop = smooth(span(plat, 0.68, 1));
    lobes.forEach((l) => { l.g.position.z = -l.side * (1 - base) * M.lobeIn; });
    const back = (1 - slide) * M.platIn;
    const yP = lerp(PLAT_UP, PLAT_DOWN, drop);
    pedana.position.set(back, yP, 0);
    const foreX = sx0 + back, dx = sx1 - foreX, dy = HINGE_Y - yP;
    const L = Math.hypot(Math.max(dx, 0), dy);
    stairs.visible = slide > 0.35 && dx > 0.05;
    stairs.scale.x = Math.max(dx, 0.001) / stairLen * (L / Math.max(dx, 0.001));
    stairs.rotation.z = Math.atan2(dy, Math.max(dx, 0.001));
    U.uOpen.value = eo;

    // il modello compare sotto la linea di scansione
    const sc = shot.scan;
    boat.visible = sc > 0.001;
    scanPlane.constant = lerp(-9.6, 12, sc);

    // beccheggio lieve all'ancora
    boat.position.y = Math.sin(t * 0.8) * 0.035;
    boat.rotation.x = Math.sin(t * 0.6) * 0.006;
    boat.rotation.z = Math.sin(t * 0.5 + 1) * 0.005;

    // sagoma di punti
    const ru = ring.material.uniforms;
    ru.uGather.value = shot.gather; ru.uOpen.value = eo; ru.uPlat.value = smooth(plat);
    const ringA = 1 - smooth(span(p, 0.56, 0.63));
    ru.uOpacity.value = ringA;
    ring.visible = ringA > 0.01;
    ghost.visible = shot.ghost * ringA > 0.01;
    ghost.material.uniforms.uOpacity.value = shot.ghost * 0.8 * (1 - eo) * ringA;

    // quota e etichette
    const beamA = eo * smooth(span(p, 0.44, 0.5)) * (1 - smooth(span(p, 0.57, 0.62)));
    dimMat.opacity = beamA;
    if (beamA > 0.01) setDim(lerp(M.beamClosed / 2, M.beamOpen / 2, eo));
    place(tags.beam, DIM_X, DIM_Y + 0.45, 0, beamA);
    place(tags.plus, -4.6, DECK_Y + 0.1, -3.3, portrait ? 0 : beamA);
    place(tags.plat, M.platform[0][0] + 0.4, 0.6, 0, smooth(span(plat, 0.7, 1)) * smooth(span(p, 0.66, 0.72)) * (1 - smooth(span(p, 0.8, 0.86))));
    if (rail) rail.style.transform = `scaleY(${p.toFixed(4)})`;

    // luce: da mezzogiorno al tramonto
    const s = shot.sun;
    mix3(U.uSunCol.value, PAL.noon.sun, PAL.gold.sun, s);
    mix3(U.uDeep.value, PAL.noon.deep, PAL.gold.deep, s);
    mix3(U.uTint.value, PAL.noon.tint, PAL.gold.tint, s);
    mix3(U.uSkyH.value, PAL.noon.skyH, PAL.gold.skyH, s);
    mix3(U.uSkyZ.value, PAL.noon.skyZ, PAL.gold.skyZ, s);
    sunDir.copy(PAL.noon.dir).lerp(PAL.gold.dir, s).normalize();
    sun.position.copy(sunDir).multiplyScalar(40);
    sun.color.copy(U.uSunCol.value); sun.intensity = lerp(2.2, 2.0, s);
    hemi.color.copy(mix3(tmpC, PAL.noon.skyH, PAL.gold.skyH, s)); hemi.intensity = lerp(1.0, 0.95, s);

    // camera: coordinate sferiche attorno al punto guardato, con una lieve risposta al puntatore
    const th = THREE.MathUtils.degToRad(shot.th + ptr.sx * 2.2), ph = THREE.MathUtils.degToRad(clamp(shot.ph + ptr.sy * 1.6, 6, 88));
    target.set(shot.tx, shot.ty, shot.tz);
    camera.position.set(target.x - Math.sin(th) * Math.cos(ph) * shot.r, target.y + Math.sin(ph) * shot.r, target.z + Math.cos(th) * Math.cos(ph) * shot.r);
    camera.lookAt(target);
    const ox = Math.round(shot.ox * window.innerWidth), oy = Math.round(shot.oy * window.innerHeight);
    if (ox !== lastOx || oy !== lastOy) {
      lastOx = ox; lastOy = oy;
      camera.setViewOffset(window.innerWidth, window.innerHeight, -ox, oy, window.innerWidth, window.innerHeight);
    }
  });
  stage.onResize(() => { lastOx = null; });

  /* ---- il canvas lavora solo quando è in scena ---- */
  const on = { a: false, b: false };
  const sync = () => {
    const v = on.a || on.b;
    stage.setActive(v);
    canvas.style.visibility = v ? 'visible' : 'hidden';
  };
  ScrollTrigger.create({ trigger: '#apertura', start: 'bottom 230%', endTrigger: '.curtain', end: 'bottom top', onToggle: (s) => { on.a = s.isActive; sync(); } });
  ScrollTrigger.create({ trigger: '#finale', start: 'top bottom', end: 'bottom top', onToggle: (s) => { on.b = s.isActive; sync(); } });
  sync();

  return { hold };
}

/* ------------------------------------------------------------------ 2b · didascalie del meccanismo */
function setupMechCopy() {
  const steps = $$('.step');
  const win = [[0.1, 0.33], [0.39, 0.57], [0.63, 0.79], [0.83, 0.985]];
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#meccanismo', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
  steps.forEach((el, i) => {
    const [a, b] = win[i];
    tl.fromTo(el, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.035, ease: 'power2.out' }, a)
      .to(el, { autoAlpha: 0, y: -40, duration: 0.03, ease: 'power2.in' }, b);
  });
  tl.set({}, {}, 1);
}

/* ------------------------------------------------------------------ 3 · tap, hold, release */
function setupHold(hold) {
  const btn = $('.hold__btn');
  if (!btn || !hold) return;
  const arc = $('.arc', btn), label = $('.hold__label'), read = $('.hold__read b'), state = $('.hold__read span');
  const press = (v) => {
    if (v && !hold.down) { if (hold.v >= 1) hold.dir = -1; else if (hold.v <= 0) hold.dir = 1; }
    hold.down = v;
    btn.classList.toggle('is-down', v);
  };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); press(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, () => press(false)));
  btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(true); } });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') press(false); });
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  ScrollTrigger.create({
    trigger: '#comando', start: 'top 60%', end: 'bottom 60%',
    onToggle: (s) => { hold.active = s.isActive; if (!s.isActive) { hold.down = false; hold.v = 0; hold.dir = 1; btn.classList.remove('is-down'); } },
  });
  let last = -1;
  gsap.ticker.add(() => {
    const k = Math.round(hold.v * 300) * 2 + (hold.down ? 1 : 0);
    if (k === last) return;
    last = k;
    arc.style.strokeDashoffset = (100 - hold.v * 100).toFixed(2);
    read.textContent = `${pad2(Math.round(hold.v * 30))}″`;
    state.textContent = hold.v <= 0 ? 'Murate chiuse' : hold.v >= 1 ? 'Aperta: 25 m² di spiaggetta' : hold.down ? (hold.dir > 0 ? 'In apertura' : 'In chiusura') : 'Comando interrotto';
    label.innerHTML = hold.v >= 1 ? 'Tieni<br>per chiudere' : 'Tieni<br>premuto';
  });
}

/* ------------------------------------------------------------------ sipario, gamma, mare, finale */
function setupSections() {
  // sipario: prima la sabbia, poi l'avorio della gamma
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.curtain', start: 'top bottom', end: 'bottom top', scrub: true } })
    .to('.curtain i:first-child', { scaleY: 1, duration: 0.55, ease: 'power2.inOut' }, 0.12)
    .to('.curtain i:last-child', { scaleY: 1, duration: 0.5, ease: 'power2.inOut' }, 0.4);

  // gamma: scorrimento orizzontale dentro una sezione bloccata, barche e sigle a profondità diverse
  const range = $('.range'), track = $('.range__track'), count = $('.range__count b');
  const boats = $$('.boat:not(.boat--cta)');
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const size = () => { range.style.height = `${window.innerHeight + dist()}px`; };
  size();
  ScrollTrigger.addEventListener('refreshInit', size);
  const move = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: range, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (s) => { count.textContent = pad2(Math.min(boats.length, 1 + Math.round(s.progress * (track.scrollWidth - window.innerWidth) / boats[0].offsetWidth))); },
    },
  });
  boats.forEach((b) => {
    const st = { trigger: b, containerAnimation: move, start: 'left right', end: 'right left', scrub: true };
    gsap.fromTo($('.boat__ghost', b), { xPercent: -28 }, { xPercent: -72, ease: 'none', scrollTrigger: st });
    gsap.fromTo($('.boat__img', b), { xPercent: -34, rotate: -3, scale: 0.9 }, { xPercent: -66, rotate: 3, scale: 1.04, ease: 'none', scrollTrigger: st });
    if (!isMobile) gsap.fromTo($('.boat__info', b), { x: 36 }, { x: -36, ease: 'none', scrollTrigger: st });
  });
  ScrollTrigger.create({ trigger: range, start: 'top 60px', end: 'bottom 60px', toggleClass: { targets: '.nav', className: 'nav--ink' } });

  // manifesto: le parole si accendono una dopo l'altra
  const lit = $('[data-lit]');
  if (lit && !reducedMotion) {
    const text = lit.textContent.trim();
    lit.setAttribute('aria-label', text);
    lit.textContent = '';
    const ws = text.split(/\s+/).map((w) => {
      const s = document.createElement('span');
      s.className = 'lw'; s.setAttribute('aria-hidden', 'true'); s.textContent = w;
      lit.append(s, ' ');
      return s;
    });
    gsap.to(ws, { opacity: 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: lit, start: 'top 78%', end: 'bottom 45%', scrub: true } });
  }

  // film: la maschera si allarga fino a tutto schermo, le tre parole si separano
  const film = $('.film'), fv = $('.film video');
  if (!reducedMotion) {
    const [w1, , w3] = $$('.film__title span');
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: film, start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
      .to('.film__mask', { clipPath: 'inset(0% 0% round 0px)', duration: 0.6, ease: 'power2.inOut' }, 0)
      .fromTo('.film__mask video', { scale: 1.25 }, { scale: 1, duration: 0.6, ease: 'power2.inOut' }, 0)
      .to(w1, { x: () => -window.innerWidth * 0.12, duration: 0.6, ease: 'power2.inOut' }, 0)
      .to(w3, { x: () => window.innerWidth * 0.12, duration: 0.6, ease: 'power2.inOut' }, 0)
      .to('.film__title', { autoAlpha: 0, yPercent: -40, duration: 0.2 }, 0.78);
  }
  ScrollTrigger.create({
    trigger: film, start: 'top 90%', end: 'bottom top',
    onToggle: (s) => { if (s.isActive && !reducedMotion) { fv.preload = 'auto'; fv.play().catch(() => {}); } else fv.pause(); },
  });

  // pilastri: le righe entrano in sequenza; col mouse un fotogramma del video segue il puntatore
  gsap.from('.pillars__list li', { opacity: 0, y: 70, duration: 1.1, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.pillars__list', start: 'top 82%' } });
  const peek = $('.pillars__peek');
  if (peek && finePointer) {
    const img = $('img', peek);
    const x = gsap.quickTo(peek, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(peek, 'y', { duration: 0.5, ease: 'power3' });
    $$('.pillars__list li').forEach((li) => {
      li.addEventListener('pointerenter', () => { img.src = li.dataset.shot; gsap.to(peek, { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out' }); });
      li.addEventListener('pointerleave', () => gsap.to(peek, { opacity: 0, scale: 0.8, duration: 0.35, ease: 'power2.in' }));
      li.addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); });
    });
  }

  // finale: le due porte scorrono ai lati (come le murate) e scoprono il mare; poi entra il testo
  const endBits = $$('.end__inner > *');
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#finale', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
    .to('.end__doors i:first-child', { scaleX: 0, duration: 0.5, ease: 'power2.inOut' }, 0)
    .to('.end__doors i:last-child', { scaleX: 0, duration: 0.5, ease: 'power2.inOut' }, 0)
    .fromTo(endBits, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.05, ease: 'power3.out' }, 0.34)
    .set({}, {}, 1);

  // pulsanti magnetici
  if (finePointer && !reducedMotion) {
    $$('[data-magnet]').forEach((el) => {
      const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.28); y((e.clientY - r.top - r.height / 2) * 0.36); });
      el.addEventListener('pointerleave', () => { x(0); y(0); });
    });
  }
}

/* ------------------------------------------------------------------ avvio */
const intro = setupOpening();
autoReveal();
setupMechCopy();
setupSections();

const waits = [openingReady];
if (webglAvailable()) {
  const assets = Promise.all([
    fetch('media/r4/model.json').then((r) => r.json()),
    loadTexture('media/r4/top.webp'),
  ]).then(([model, top]) => {
    if (top) top.anisotropy = 8;
    const api = buildScene(model, { top });
    setupHold(api.hold);
    ScrollTrigger.refresh();
  }).catch((err) => { console.warn('scena 3D non disponibile', err); noWebGLFallback(); });
  waits.push(assets);
} else {
  noWebGLFallback();
}
boot(waits, { onReady: () => intro.play() });
