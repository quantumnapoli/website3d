// Joseph Capriati — ricostruzione fluida del sito originale.
// Correzioni rispetto all'originale (vedi README):
//  - un solo loop (ticker GSAP) che guida Lenis, ScrollTrigger, sequenze e WebGL;
//  - fotogrammi WebP decodificati fuori dal thread principale (createImageBitmap) in una finestra mobile;
//  - avanzamento continuo con dissolvenza tra fotogrammi adiacenti (niente salti di 4-7 fotogrammi);
//  - si ridisegna solo se il fotogramma cambia e solo la sequenza a schermo;
//  - nessun setState/re-render durante lo scroll, nessun backdrop-filter, barre con transform.
import {
  THREE, gsap, ScrollTrigger, smoothScroll, createStage, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();
autoReveal();

const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ------------------------------------------------------------------ */
/* Sequenza di fotogrammi su canvas                                    */
/* ------------------------------------------------------------------ */
class FrameSequence {
  constructor(section, { dir, count, ahead = 10, behind = 5, map = (p) => p }) {
    this.map = map;           // avanzamento scroll -> avanzamento sequenza (0..1)
    this.section = section;
    this.stage = section.querySelector('.seq__stage');
    this.canvas = section.querySelector('.seq__canvas');
    this.bar = section.querySelector('.seq__bar i');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.count = count;
    this.urls = Array.from({ length: count }, (_, i) => `${dir}/${String(i + 1).padStart(3, '0')}.webp`);
    this.blobs = new Array(count);
    this.bitmaps = new Map();
    this.pending = new Set();
    this.ahead = ahead;
    this.behind = behind;
    this.frame = 0;          // fotogramma decimale richiesto dallo scroll
    this.drawn = -1;         // ultimo fotogramma disegnato
    this.dirty = true;
    this.visible = false;
    this.progress = 0;
    this.listeners = [];
    this.loading = null;

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);

    ScrollTrigger.create({
      trigger: section, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => this.setProgress(self.progress),
      onRefresh: (self) => this.setProgress(self.progress),
    });
    // visibile anche durante l'ingresso e l'uscita dello stage sticky
    ScrollTrigger.create({
      trigger: section, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => { this.visible = self.isActive; if (self.isActive) { this.dirty = true; this.load(); } },
    });
  }

  onProgress(fn) { this.listeners.push(fn); }

  setProgress(p) {
    this.progress = p;
    this.frame = this.map(p) * (this.count - 1);
    if (this.bar) this.bar.style.transform = `scaleX(${p})`;
    this.listeners.forEach((fn) => fn(p));
  }

  // scarica tutti i blob (compressi, leggeri) con 6 richieste in parallelo: prima un fotogramma ogni 4
  load() {
    if (this.loading) return this.loading;
    const first = [], rest = [];
    for (let i = 0; i < this.count; i++) (i % 4 === 0 ? first : rest).push(i);
    const queue = [...first, ...rest];
    const ready = new Promise((r) => { this.firstDone = r; });
    const worker = async () => {
      while (queue.length) {
        const i = queue.shift();
        try {
          const res = await fetch(this.urls[i]);
          if (res.ok) this.blobs[i] = await res.blob();
        } catch (e) { /* fotogramma mancante: si usa il più vicino */ }
        if (!this.blobs[i] && i === 0) this.firstDone(); // il loader non resta appeso
        if (i === 0 || Math.abs(i - this.frame) <= this.ahead) this.decode(i);
      }
    };
    Promise.all(Array.from({ length: 6 }, worker));
    this.loading = ready;
    return ready;
  }

  decode(i) {
    if (i < 0 || i >= this.count || this.bitmaps.has(i) || this.pending.has(i) || !this.blobs[i]) return;
    this.pending.add(i);
    const done = (bmp) => {
      this.pending.delete(i);
      if (!bmp) return;
      // se nel frattempo lo scroll è andato lontano, non serve tenerlo
      if (Math.abs(i - this.frame) > this.ahead + this.behind + 6) { bmp.close && bmp.close(); return; }
      const firstOne = this.bitmaps.size === 0;
      this.bitmaps.set(i, bmp);
      this.dirty = true;
      if (firstOne) this.resize();       // densità del canvas calcolata sul fotogramma reale
      if (i === 0) this.firstDone();
    };
    if (window.createImageBitmap) createImageBitmap(this.blobs[i]).then(done, () => done(null));
    else {
      const im = new Image();
      im.src = URL.createObjectURL(this.blobs[i]);
      im.decode().then(() => done(im), () => done(null));
    }
  }

  // tiene decodificati solo i fotogrammi vicini a quello corrente (memoria contenuta)
  keepWindow() {
    const c = Math.round(this.frame);
    for (let i = c - this.behind; i <= c + this.ahead; i++) this.decode(i);
    for (const [i, bmp] of this.bitmaps) {
      if (i < c - this.behind - 2 || i > c + this.ahead + 2) { bmp.close && bmp.close(); this.bitmaps.delete(i); }
    }
  }

  nearest(i) {
    if (this.bitmaps.has(i)) return i;
    for (let d = 1; d < this.count; d++) {
      if (this.bitmaps.has(i - d)) return i - d;
      if (this.bitmaps.has(i + d)) return i + d;
    }
    return -1;
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const bmp = this.bitmaps.values().next().value;
    // densità: mai oltre la risoluzione reale del fotogramma né oltre 1.5×
    const iw = bmp ? bmp.width : 1280, ih = bmp ? bmp.height : 720;
    const s = Math.max(w / iw, h / ih);
    const k = Math.min(Math.min(window.devicePixelRatio || 1, 1.5), Math.max(1, 1 / s));
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.dirty = true;
  }

  cover(bmp, alpha) {
    const { width: cw, height: ch } = this.canvas;
    const s = Math.max(cw / bmp.width, ch / bmp.height);
    const w = bmp.width * s, h = bmp.height * s;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(bmp, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  tick() {
    if (!this.visible || !this.loading) return;
    this.keepWindow();
    if (!this.dirty && Math.abs(this.frame - this.drawn) < 0.004) return;
    const i = Math.floor(this.frame);
    const a = this.frame - i;
    const base = this.nearest(i);
    if (base < 0) return;
    this.cover(this.bitmaps.get(base), 1);
    // dissolvenza sul fotogramma successivo: lo scroll lento non "scatta" più tra un fotogramma e l'altro
    if (base === i && a > 0.02 && this.bitmaps.has(i + 1)) this.cover(this.bitmaps.get(i + 1), a);
    this.ctx.globalAlpha = 1;
    this.drawn = this.frame;
    this.dirty = false;
    if (!this.section.classList.contains('is-live')) this.section.classList.add('is-live');
  }
}

/* ------------------------------------------------------------------ */
/* Sequenze: hero e live                                               */
/* ------------------------------------------------------------------ */
const set = isMobile ? 'm' : 'd';
const heroEl = document.querySelector('#hero');
const liveEl = document.querySelector('#live');
let heroSeq = null, liveSeq = null;

if (!reducedMotion) {
  heroSeq = new FrameSequence(heroEl, { dir: `media/hero/${set}`, count: +heroEl.dataset.frames });
  // live: i primi ~40 fotogrammi sono un ritratto quasi fermo, il movimento vero arriva dopo.
  // 0-10%: foto ferma a tutto schermo; 10-30%: ritratto (fotogrammi 1-41) veloce;
  // 30-95%: palco e pubblico (41-121) con più scroll; ultimo 5%: chiusura.
  const lin = (p, a, b, x, y) => x + (y - x) * Math.min(1, Math.max(0, (p - a) / (b - a)));
  const liveMap = (p) => (p < 0.1 ? 0 : p < 0.3 ? lin(p, 0.1, 0.3, 0, 40 / 120) : lin(p, 0.3, 0.95, 40 / 120, 1));
  liveSeq = new FrameSequence(liveEl, { dir: `media/live/${set}`, count: +liveEl.dataset.frames, map: liveMap });
  heroSeq.visible = true;
  heroSeq.load();
  // la seconda sequenza si scarica quando la pagina è pronta, senza competere con l'hero
  window.addEventListener('load', () => setTimeout(() => liveSeq.load(), 1200), { once: true });
  gsap.ticker.add(() => { heroSeq.tick(); liveSeq.tick(); });

  // sottotitolo dell'hero: cambia a metà sequenza (solo quando cambia davvero)
  const subs = [...heroEl.querySelectorAll('.hero__sub')];
  let subIdx = 0;
  heroSeq.onProgress((p) => {
    const n = p < 0.5 ? 0 : 1;
    if (n === subIdx) return;
    subIdx = n;
    subs.forEach((s, k) => s.classList.toggle('is-on', k === n));
  });
}

// uscita dell'hero: il testo sale e sfuma nell'ultimo tratto, lo stage si richiude a maschera
gsap.timeline({ scrollTrigger: { trigger: heroEl, start: 'bottom 160%', end: 'bottom bottom', scrub: true } })
  .to('.hero__bottom', { yPercent: -18, autoAlpha: 0, ease: 'none' }, 0)
  .to('.hero .pill', { autoAlpha: 0, ease: 'none' }, 0);
gsap.fromTo(heroEl.querySelector('.seq__stage'), { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, {
  clipPath: 'inset(6% 4% 6% 4% round 28px)', ease: 'none',
  scrollTrigger: { trigger: heroEl, start: 'bottom bottom', end: 'bottom top', scrub: true },
});

// live: il cerchio si apre del tutto mentre la sezione arriva; la sequenza parte solo a foto piena (liveMap)
gsap.fromTo(liveEl.querySelector('.seq__stage'), { '--reveal': '8%' }, {
  '--reveal': '150%', ease: 'power1.in',
  scrollTrigger: { trigger: liveEl, start: 'top bottom', end: 'top top', scrub: true },
});
// regia sull'avanzamento della sezione (0-1, come liveMap): parole che salgono, spinta in avanti, uscita
gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: liveEl, start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
  .from('[data-live-word]', { yPercent: 120, autoAlpha: 0, stagger: 0.03, duration: 0.12, ease: 'power2.out' }, 0.08)
  .fromTo(liveEl.querySelector('.seq__canvas'), { scale: 1 }, { scale: 1.14, duration: 0.6, ease: 'sine.in' }, 0.4)
  .to('.live__title', { yPercent: -60, scale: 0.92, autoAlpha: 0, duration: 0.1 }, 0.9);

/* ------------------------------------------------------------------ */
/* Marquee: due righe opposte, velocità legata allo scroll             */
/* ------------------------------------------------------------------ */
const rows = [...document.querySelectorAll('.marquee__row')].map((row) => {
  const track = row.querySelector('.marquee__track');
  track.innerHTML += track.innerHTML; // duplicato per il loop continuo
  return { track, dir: +row.dataset.dir, x: 0, w: 0 };
});
let marqueeOn = false;
ScrollTrigger.create({ trigger: '.marquee', start: 'top bottom', end: 'bottom top', onToggle: (s) => { marqueeOn = s.isActive; } });
const measure = () => rows.forEach((r) => { r.w = r.track.scrollWidth / 2; });
measure();
window.addEventListener('resize', measure);
gsap.ticker.add((t, dt) => {
  if (!marqueeOn || reducedMotion) return;
  const v = lenis ? gsap.utils.clamp(-40, 40, lenis.velocity) : 0;
  rows.forEach((r) => {
    // verso di base invertito quando si scorre verso l'alto, spinta proporzionale alla velocità
    r.x -= r.dir * (0.06 * dt * (v < 0 ? -1 : 1) + v * 0.35);
    if (r.x <= -r.w) r.x += r.w;
    if (r.x > 0) r.x -= r.w;
    r.track.style.transform = `translate3d(${r.x}px,0,0)`;
  });
});

/* ------------------------------------------------------------------ */
/* About: capitoli in una sezione pinnata                              */
/* ------------------------------------------------------------------ */
const chapters = gsap.utils.toArray('.chapter');
const ticks = [...document.querySelectorAll('.chapters__ticks i')];
if (!reducedMotion) {
  gsap.set(chapters.slice(1), { autoAlpha: 0, yPercent: 30 });
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '.about__pin', start: 'top top', end: '+=220%', pin: true, scrub: 0.6,
      // il pin aggiunge spazio alla pagina: va calcolato prima dei trigger che stanno sotto
      // (live, gallery), creati prima nel codice; senza questo la sequenza live partiva ~220vh in anticipo
      refreshPriority: 1,
      onUpdate: (s) => {
        const k = Math.min(2, Math.floor(s.progress * 3));
        ticks.forEach((t, i) => t.classList.toggle('is-on', i <= k));
      },
    },
  });
  tl.to('.about__ghost', { xPercent: -16, ease: 'none', duration: 3 }, 0);
  chapters.forEach((ch, i) => {
    if (i === 0) return;
    tl.to(chapters[i - 1], { autoAlpha: 0, yPercent: -30, duration: 0.4 }, i)
      .to(ch, { autoAlpha: 1, yPercent: 0, duration: 0.4 }, i + 0.1);
  });
  tl.to({}, { duration: 0.6 });
} else {
  ticks.forEach((t) => t.classList.add('is-on'));
}
gsap.from('.about__head > *', {
  y: 50, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'power3.out',
  scrollTrigger: { trigger: '.about', start: 'top 70%' },
});

/* ------------------------------------------------------------------ */
/* Gallery: equalizzatori (animazione CSS sul compositor)              */
/* ------------------------------------------------------------------ */
const eqStyle = document.createElement('style');
eqStyle.textContent = '@keyframes eq{0%,100%{transform:scaleY(var(--a))}50%{transform:scaleY(var(--b))}}';
document.head.appendChild(eqStyle);
document.querySelectorAll('.eq').forEach((eq, t) => {
  const bars = isMobile ? 14 : 22;
  for (let i = 0; i < bars; i++) {
    const b = document.createElement('i');
    const r = Math.sin(i * 1.7 + t * 2.3) * 0.5 + 0.5;
    b.style.cssText = `--a:${(0.12 + r * 0.25).toFixed(2)};--b:${(0.45 + r * 0.55).toFixed(2)};` +
      (reducedMotion ? 'transform:scaleY(var(--b))' : `animation:eq ${(0.7 + r * 0.9).toFixed(2)}s ${(-i * 0.13).toFixed(2)}s ease-in-out infinite`);
    eq.appendChild(b);
  }
});
// le animazioni CSS girano solo quando la gallery è a schermo
ScrollTrigger.create({
  trigger: '.gallery', start: 'top bottom', end: 'bottom top',
  onToggle: (s) => document.querySelectorAll('.eq i').forEach((b) => { b.style.animationPlayState = s.isActive ? 'running' : 'paused'; }),
});

/* ------------------------------------------------------------------ */
/* Microinterazioni: pulsanti magnetici e tilt delle copertine         */
/* ------------------------------------------------------------------ */
if (finePointer && !reducedMotion) {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    gsap.set(el, { transformPerspective: 900 });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}
// ingresso delle copertine a cascata (anche su touch)
gsap.from('.record', {
  y: 80, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.08,
  scrollTrigger: { trigger: '.records', start: 'top 85%' },
});

/* ------------------------------------------------------------------ */
/* WebGL: i frammenti del volto diventano un vinile, poi un'onda       */
/* ------------------------------------------------------------------ */
function buildScene() {
  const stage = createStage({ fov: 40, cameraPosition: [0, 0, 14] });
  const { scene, camera, renderer } = stage;
  // particelle morbide: la risoluzione interna ridotta non si vede e dimezza il costo di riempimento
  const pr = isMobile ? 0.75 : 0.7;
  renderer.setPixelRatio(pr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  const N = isMobile ? 1500 : 4200;

  const shards = new Float32Array(N * 3);
  const vinyl = new Float32Array(N * 3);
  const wave = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const s = Math.random();
    seed[i] = s;
    // A: nuvola di frammenti, più densa verso l'esterno (continua l'esplosione dell'hero)
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, rr = 3 + Math.pow(Math.random(), 0.6) * 7;
    const q = Math.sqrt(1 - u * u);
    shards.set([q * Math.cos(th) * rr * 1.4, u * rr * 0.8, q * Math.sin(th) * rr - 2], i * 3);
    // B: vinile, solchi concentrici con etichetta vuota al centro
    const ring = 1.15 + Math.floor(Math.random() * 46) * 0.06 + Math.random() * 0.012;
    const a = Math.random() * Math.PI * 2;
    vinyl.set([Math.cos(a) * ring, Math.sin(a) * ring, (Math.random() - 0.5) * 0.04], i * 3);
    // C: onda sonora, nastro lungo l'asse x (l'altezza la calcola lo shader)
    const x = (i / N) * 2 - 1;
    wave.set([x * 9, (Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 1.4], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(shards, 3));
  g.setAttribute('aVinyl', new THREE.BufferAttribute(vinyl, 3));
  g.setAttribute('aWave', new THREE.BufferAttribute(wave, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

  const uniforms = {
    uTime: { value: 0 }, uAB: { value: 0 }, uBC: { value: 0 }, uLight: { value: 0.6 },
    uSize: { value: (isMobile ? 46 : 62) * pr },
    uCrimson: { value: new THREE.Color('#dc2626') }, uGold: { value: new THREE.Color('#c9a84c') },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aVinyl; attribute vec3 aWave; attribute float aSeed;
      uniform float uTime, uAB, uBC, uSize;
      varying float vSeed; varying float vGlow;
      mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
      void main(){
        vec3 a = position;
        a.xy *= rot(uTime * 0.03 * (aSeed - 0.5));
        vec3 b = aVinyl;
        b.xy *= rot(-uTime * 0.6);                       // il disco gira (33 giri, più o meno)
        b.yz *= rot(-0.95); b.xz *= rot(0.35);           // inclinato verso chi guarda
        vec3 c = aWave;
        float x = c.x;
        c.y += sin(x * 0.9 + uTime * 2.2) * 1.1 * exp(-x * x * 0.02)
             + sin(x * 2.7 - uTime * 3.1) * 0.35
             + sin(x * 6.1 + uTime * 5.0 + aSeed * 6.28) * 0.12;
        float e1 = smoothstep(0.0, 1.0, clamp(uAB * 1.25 - aSeed * 0.25, 0.0, 1.0));
        float e2 = smoothstep(0.0, 1.0, clamp(uBC * 1.25 - aSeed * 0.25, 0.0, 1.0));
        vec3 p = mix(mix(a, b, e1), c, e2);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.35 + aSeed * 0.65) / -mv.z;
        vSeed = aSeed; vGlow = 1.0 - abs(e1 - 0.5) * 2.0 * (1.0 - e2);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uCrimson, uGold; uniform float uLight;
      varying float vSeed; varying float vGlow;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float m = smoothstep(0.5, 0.0, d);
        vec3 col = mix(uCrimson, uGold, step(0.86, vSeed));
        col = mix(col, vec3(1.0), step(0.97, vSeed) * 0.8);
        gl_FragColor = vec4(col * (0.7 + uLight * 1.1 + vGlow * 0.3), m * (0.45 + uLight * 0.55));
      }`,
  });
  const points = new THREE.Points(g, mat);
  const rig = new THREE.Group();
  rig.add(points);
  scene.add(rig);

  // regia legata allo scroll, un passaggio per trigger:
  // 1) ingresso discografia: i frammenti si ricompongono in un vinile accanto al titolo
  // 2) ingresso about: il vinile si srotola in un'onda sonora sotto i capitoli
  // 3) ingresso gallery: la scena si spegne (a opacity 0 il motore salta il render)
  const canvas = document.querySelector('#gl');
  gsap.set(canvas, { autoAlpha: 0 });
  const seg = (trigger, start, end) => ({ trigger, start, end, scrub: 0.8 });
  gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: seg('.discography', 'top bottom', 'top 15%') })
    .to(canvas, { autoAlpha: 1, duration: 0.3, ease: 'none' }, 0)
    .to(uniforms.uAB, { value: 1, duration: 1 }, 0)
    .to(camera.position, { z: 10, duration: 1 }, 0)
    .to(rig.position, { x: isMobile ? 0 : 3.4, y: isMobile ? 2.2 : 0.6, duration: 1 }, 0)
    .to(uniforms.uLight, { value: 1, duration: 1 }, 0);
  gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: seg('.discography', '30% top', 'bottom top') })
    .to(rig.rotation, { x: -0.5, y: 0.6, duration: 1 }, 0)
    .to(rig.position, { x: 0, y: isMobile ? 0 : 0.2, duration: 1 }, 0)
    .to(camera.position, { z: isMobile ? 12 : 9, duration: 1 }, 0);
  gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: seg('.about', 'top 90%', 'top top') })
    .to(uniforms.uBC, { value: 1, duration: 1 }, 0)
    .to(rig.rotation, { x: 0, y: 0, duration: 1 }, 0)
    .to(rig.position, { x: 0, y: isMobile ? -2.6 : -2.4, duration: 1 }, 0)
    .to(camera.position, { z: 12, duration: 1 }, 0);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: seg('.gallery', 'top bottom', 'top 20%') })
    .to(uniforms.uLight, { value: 0.4, duration: 1 }, 0)
    .to(canvas, { autoAlpha: 0, duration: 0.6 }, 0.4);

  stage.onFrame((t, dt, p) => {
    uniforms.uTime.value = t;
    camera.position.x = p.sx * 0.8;
    camera.position.y = p.sy * 0.5;
    camera.lookAt(0, 0, 0);
  });
}

if (reducedMotion) {
  document.querySelector('#gl').style.display = 'none';
} else if (webglAvailable()) buildScene();
else noWebGLFallback();

/* ------------------------------------------------------------------ */
/* Avvio: loader fino al primo fotogramma dell'hero, poi ingresso      */
/* ------------------------------------------------------------------ */
const heroLines = document.querySelectorAll('[data-hero-line]');
gsap.set(heroLines, { yPercent: 105, autoAlpha: 0 });
boot([heroSeq ? heroSeq.loading : null], {
  onReady: () => {
    heroSeq && heroSeq.resize();
    liveSeq && liveSeq.resize();
    gsap.to(heroLines, { yPercent: 0, autoAlpha: 1, duration: 1.2, ease: 'expo.out', stagger: 0.12, delay: 0.3 });
    gsap.from('.hero__subs, .hero__ctas, .hero .eyebrow, .hero .pill', { y: 24, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.08, delay: 0.6 });
  },
});
