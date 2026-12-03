// VOLT X — regia della pagina.
// Hero con video in scrub (4 fasi), impulso orizzontale su onda d'oscilloscopio, campo di particelle Three.js
// che si assembla nella moto, scheda concept con frase a lettere mescolate e contatori, modalità di guida che
// cambiano la scena, finale a maschera circolare. La nav è una batteria che si carica con lo scroll.
import {
  gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll, createStage, noWebGLFallback, splitText,
} from './_shared/engine/core.js';
import { fetchBlob, soundtrack, soundButton, enterGate, exitLoader, upgradeVideo } from './_shared/engine/experience.js';
import { ArcCanvas, Scope } from './arcs.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const root = document.documentElement;
const finePointer = matchMedia('(pointer: fine)').matches;
const portrait = innerWidth / innerHeight < 1;

root.classList.toggle('is-reduced', reducedMotion);
root.classList.toggle('is-touch', !finePointer);
ScrollTrigger.config({ ignoreMobileResize: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const video = $('.hero__video');
let lenis = null;
let bike = null;
let stage = null;
// colonna sonora originale (parte solo dopo il gesto "Entra con musica")
const track = soundtrack('media/music.mp3', { volume: 0.45, key: 'voltx-sound' });

/* ------------------------------------------------------------------ loader v2: carica reale in byte */
// Il video hero (scrub) e il poster si scaricano con fetch + stream: l'avanzamento è in byte veri e il video
// finisce in memoria come URL blob, quindi lo scrub avanti e indietro non aspetta la rete.
const mb = (n) => (n / 1048576).toFixed(1).replace('.', ',');
function createLoader() {
  const loader = $('.loader');
  const pctEl = $('.loader__pct b');
  const segs = $$('.loader__cell i');
  const spark = $('.loader__spark');
  const log = Object.fromEntries($$('.loader__log li').map((li) => [li.dataset.asset, li]));
  const useVideo = !reducedMotion && !!video.dataset.src;
  const weights = { video: useVideo ? 0.7 : 0, poster: useVideo ? 0.12 : 0.6, fonts: 0.06, scene: useVideo ? 0.12 : 0.34 };
  const prog = { video: useVideo ? 0 : 1, poster: 0, fonts: 0, scene: 0 };
  const shown = { v: 0 };
  const total = () => Object.keys(prog).reduce((sum, k) => sum + prog[k] * weights[k], 0);
  const mark = (k, txt) => {
    const li = log[k];
    if (!li) return;
    li.classList.add('is-done');
    $('b', li).textContent = txt;
  };
  if (!useVideo) mark('video', 'immagine fissa');

  // micro-animazione di marca: wordmark e riga di stato si compongono a glifi casuali, la cella si stende
  if (!reducedMotion) {
    gsap.timeline()
      .from('.loader__kicker', { autoAlpha: 0, y: 10, duration: 0.5, ease: 'power3.out' })
      .add(scramble($('.loader__kicker-txt'), { duration: 0.9 }), 0)
      .add(scramble($('.loader__brand-a'), { duration: 0.8 }), 0.1)
      .add(scramble($('.loader__brand-b'), { duration: 0.5 }), 0.45)
      .from('.loader__brand > span', { yPercent: 40, skewX: -14, autoAlpha: 0, duration: 0.8, stagger: 0.12, ease: 'expo.out' }, 0.1)
      .from('.loader__cell', { scaleX: 0, duration: 0.9, ease: 'expo.out' }, 0.25)
      .from('.loader__pct', { y: 14, autoAlpha: 0, duration: 0.6, ease: 'power3.out' }, 0.4)
      .from('.loader__log li', { x: -12, autoAlpha: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' }, 0.5);
  }

  // oscilloscopio a tutta larghezza: l'ampiezza cresce con la carica, con un tremolio elettrico
  const cv = $('.loader__scope');
  const ctx = cv.getContext('2d');
  const fit = () => { cv.width = innerWidth; cv.height = Math.round(innerHeight * 0.5); };
  fit();
  window.addEventListener('resize', fit);
  const drawScope = (time) => {
    const w = cv.width, h = cv.height, mid = h / 2, v = shown.v;
    ctx.clearRect(0, 0, w, h);
    const amp = h * (0.04 + v * 0.3);
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const u = x / w;
        // inviluppo: nullo ai bordi e smorzato al centro, sotto wordmark e pulsanti
        const env = Math.sin(Math.PI * u) ** 1.5 * (1 - 0.7 * Math.exp(-(((u - 0.5) / 0.16) ** 2)));
        const y = mid + (Math.sin(u * 22 - time * 5.2) * 0.6 + Math.sin(u * 61 + time * 9) * 0.25 * v + (Math.random() - 0.5) * 0.2 * v) * amp * env;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = pass ? 'rgba(244,244,246,.5)' : 'rgba(139,44,255,.5)';
      ctx.lineWidth = pass ? 1 : 5;
      ctx.stroke();
    }
  };

  let lastSeg = -1;
  const render = (time, dt) => {
    // avanzamento mostrato = avanzamento reale, solo ammorbidito (mai davanti ai byte scaricati)
    const target = total();
    shown.v = Math.min(target, shown.v + Math.max((target - shown.v) * 0.14, Math.min(dt, 50) / 9000));
    const v = shown.v;
    pctEl.textContent = String(Math.round(v * 100)).padStart(3, '0');
    const n = Math.floor(v * segs.length + 1e-6);
    if (n !== lastSeg) {
      lastSeg = n;
      segs.forEach((sg, i) => { sg.classList.toggle('is-on', i < n); sg.classList.toggle('is-live', i === n); });
    }
    spark.style.left = `${(v * 100).toFixed(2)}%`;
    if (!reducedMotion) drawScope(time);
  };
  gsap.ticker.add(render);

  const assets = [];
  if (useVideo) assets.push(['video', video.dataset.src]);
  assets.push(['poster', reducedMotion ? 'media/hd/hero-end.jpg' : video.dataset.poster]);
  const urls = {};
  let videoMB = '';
  const jobs = assets.map(([k, url]) => fetchBlob(url, (got, tot) => {
    prog[k] = tot ? Math.min(got / tot, 1) : 0.5;
    if (k === 'video' && tot) { videoMB = mb(tot); $('b', log.video).textContent = `${mb(got)} / ${videoMB} MB`; }
  }).then((u) => {
    urls[k] = u;
    prog[k] = 1;
    mark(k, k === 'video' ? `${videoMB} MB · OK` : 'HD · OK');
  }));
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { prog.fonts = 1; mark('fonts', 'Tomorrow · Martian · OK'); });

  return {
    sceneReady(label) { prog.scene = 1; mark('scene', label); },
    /** risolve quando tutto è carico (o dopo 12 s: si entra comunque e il video arriva in streaming) */
    async done() {
      const timedOut = await Promise.race([
        Promise.all(jobs).then(() => false),
        new Promise((r) => setTimeout(() => r(true), 12000)),
      ]);
      if (useVideo) {
        video.src = urls.video || video.dataset.src;
        video.load();
        // primo fotogramma decodificato prima di aprire la porta (con un tetto)
        await Promise.race([
          new Promise((r) => video.addEventListener('loadeddata', r, { once: true })),
          new Promise((r) => setTimeout(r, 2500)),
        ]);
      }
      if (urls.poster) {
        if (useVideo) video.poster = urls.poster;
        else $('.hero__still').src = urls.poster;
      }
      if (timedOut) Object.keys(prog).forEach((k) => { prog[k] = 1; });
      prog.scene = 1;
      await new Promise((r) => { const w = () => (shown.v >= 0.999 ? r() : requestAnimationFrame(w)); w(); });
      loader.classList.add('is-charged');
      if (!reducedMotion) {
        gsap.fromTo(segs, { opacity: 0.35 }, { opacity: 1, duration: 0.3, stagger: 0.025, ease: 'steps(2)' });
        await gsap.to('.loader__readout', { autoAlpha: 0, y: -12, duration: 0.35, ease: 'power2.in' });
      } else {
        gsap.set('.loader__readout', { autoAlpha: 0 });
      }
    },
    stop() { gsap.ticker.remove(render); window.removeEventListener('resize', fit); },
  };
}

/** Uscita coreografata: la cella si scarica in una linea e lo schermo si apre come un CRT, dentro c'è l'hero. */
function loaderExit(ld) {
  const tl = gsap.timeline({ paused: true, onComplete: () => ld.stop() });
  if (reducedMotion) {
    tl.to('.loader', { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }).add(intro, 0);
    return tl;
  }
  tl.to('.loader__enter > *', { y: -14, autoAlpha: 0, duration: 0.3, stagger: 0.04, ease: 'power2.in' }, 0)
    .to('.loader__kicker, .loader__brand', { y: -20, autoAlpha: 0, duration: 0.35, stagger: 0.05, ease: 'power2.in' }, 0.05)
    .to('.loader__grid', { autoAlpha: 0, duration: 0.4 }, 0)
    .to('.loader__cell', { scaleY: 0.06, duration: 0.3, ease: 'power3.in' }, 0.15)
    .to('.loader__cell', { autoAlpha: 0, duration: 0.12 }, 0.42)
    .to('.loader__scope', { scaleY: 0, autoAlpha: 0, duration: 0.4, ease: 'power3.in' }, 0.2)
    .fromTo('.loader__line', { scaleX: 0.08, autoAlpha: 0 }, { scaleX: 1, autoAlpha: 1, duration: 0.5, ease: 'expo.inOut' }, 0.38)
    .addLabel('open', 0.9)
    .to('.loader__half--a', { yPercent: -101, duration: 1.15, ease: 'expo.inOut' }, 'open')
    .to('.loader__half--b', { yPercent: 101, duration: 1.15, ease: 'expo.inOut' }, 'open')
    .to('.loader__line', { scaleY: 6, autoAlpha: 0, duration: 0.7, ease: 'power2.out' }, 'open+=0.1')
    .add(intro, 'open+=0.05');
  return tl;
}

/* ------------------------------------------------------------------ testo che si "carica" (glifi casuali) */
const GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789#%/<>=+';
function scramble(el, { duration = 0.9, delay = 0 } = {}) {
  const final = el.textContent;
  const st = { p: 0 };
  return gsap.to(st, {
    p: 1, duration, delay, ease: 'power2.out',
    onUpdate() {
      const n = Math.floor(st.p * final.length);
      let out = final.slice(0, n);
      for (let i = n; i < final.length; i++) out += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = out;
    },
    onComplete() { el.textContent = final; },
  });
}

/* ------------------------------------------------------------------ nav batteria */
function setupNav() {
  const fill = $('.battery__fill');
  const pct = $('.battery__pct b');
  const bat = $('.battery');
  const menuPct = $('.menu__pct');
  const links = $$('.nav__chapters a');
  let last = -1;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const p = self.progress;
      fill.style.transform = `scaleX(${p})`;
      const v = Math.round(p * 100);
      if (v !== last) {
        last = v;
        pct.textContent = String(v).padStart(3, '0');
        menuPct.textContent = v;
        bat.setAttribute('aria-valuenow', v);
        root.classList.toggle('is-full', v >= 99);
        links.forEach((a) => a.classList.toggle('is-passed', p * 100 >= parseFloat(a.dataset.at || 101) - 0.5));
      }
    },
  });
  // le tacche stanno dove inizia ogni capitolo; le etichette si scostano per non sovrapporsi
  const place = () => {
    const max = ScrollTrigger.maxScroll(window) || 1;
    const bw = $('.nav__chapters').getBoundingClientRect().width || 600;
    const at = links.map((a) => clamp(((($(a.getAttribute('href')).getBoundingClientRect().top + scrollY) / max) * 100), 0, 100));
    const pos = at.slice();
    const gap = (links.map((a) => a.offsetWidth).reduce((m, w) => Math.max(m, w), 60) + 14) / bw * 100;
    for (let i = 1; i < pos.length; i++) pos[i] = Math.max(pos[i], pos[i - 1] + gap);
    const lim = 100 - (links[links.length - 1].offsetWidth / 2) / bw * 100;
    for (let i = pos.length - 1; i >= 0; i--) pos[i] = Math.min(pos[i], i === pos.length - 1 ? lim : pos[i + 1] - gap);
    links.forEach((a, i) => {
      a.dataset.at = at[i].toFixed(2);
      a.style.left = `${pos[i]}%`;
      a.style.setProperty('--tick', `${((at[i] - pos[i]) / 100) * bw}px`);
    });
  };
  ScrollTrigger.addEventListener('refresh', place);

  // menu mobile
  const btn = $('.nav__menu');
  const menu = $('#menu');
  const close = () => { btn.setAttribute('aria-expanded', 'false'); menu.hidden = true; lenis && lenis.start(); };
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    if (open) {
      lenis && lenis.stop();
      gsap.from($$('a', menu), { x: -30, opacity: 0, stagger: 0.05, duration: 0.5, ease: 'power3.out' });
      $('a', menu).focus();
    } else lenis && lenis.start();
  });
  $$('a', menu).forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    close();
    goTo($(a.getAttribute('href')));
  }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });
}

function goTo(target) {
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.6 });
  else target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
}

/* ------------------------------------------------------------------ 1 · hero: video in scrub + fasi */
function setupHero() {
  const hero = $('#hero');
  const phases = $$('.hero__phase');
  const steps = $$('.hud__steps li');
  const tc = $('.hud__tc');
  const scope = new Scope($('.scope'));
  const arcs = new ArcCanvas($('.hero__arcs'), { scale: isMobile ? 0.45 : 0.36 });
  const st = { target: 0, cur: 0, vp: 0, vel: 0 };
  let active = true;
  let lastStep = -1;

  if (reducedMotion) return;

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: hero, pin: '.hero__pin', start: 'top top', end: () => `+=${innerHeight * 4.5}`, scrub: true,
      onUpdate(self) { st.target = clamp(self.progress / 0.9, 0, 1); st.vel = self.getVelocity(); },
      onToggle(self) { active = self.isActive || self.progress < 1; },
      onLeave() { active = false; },
      onEnterBack() { active = true; },
    },
  });
  // le fasi seguono le 4 parti del video (0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1), scalate sul 90% del pin
  const P = (v) => v * 0.9;
  // v2: nelle fasi 2-4 il titolo sale a caratteri e la tacca dell'indice si allunga, sempre legati allo scroll
  phases.slice(1).forEach((ph, i) => {
    const at = P([0.17, 0.42, 0.75][i]);
    const chars = splitText($('.phase__title', ph), 'chars');
    tl.fromTo(chars, { yPercent: 115, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 0.03, stagger: 0.0011, ease: 'power3.out' }, at + 0.004)
      .fromTo($('.phase__index i', ph), { scaleX: 0 }, { scaleX: 1, duration: 0.04, ease: 'power2.out' }, at)
      .fromTo($('.phase__text', ph), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.03, ease: 'power2.out' }, at + 0.018);
  });
  tl.to(phases[0], { autoAlpha: 0, y: -70, duration: 0.035 }, P(0.12))
    .fromTo(phases[1], { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.04 }, P(0.17))
    .to(phases[1], { autoAlpha: 0, y: -70, duration: 0.035 }, P(0.37))
    .fromTo(phases[2], { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.04 }, P(0.42))
    .to(phases[2], { autoAlpha: 0, y: -70, duration: 0.035 }, P(0.7))
    .fromTo(phases[3], { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.04 }, P(0.75))
    .to('.hero__cue', { autoAlpha: 0, duration: 0.03 }, 0.01)
    // scarica: il video collassa in una linea d'oscilloscopio che passa all'impulso
    .to([phases[3], '.hud'], { autoAlpha: 0, duration: 0.03 }, 0.9)
    .to('.hero__media', { clipPath: 'inset(49.6% 0% 49.6% 0%)', duration: 0.07, ease: 'power3.in' }, 0.9)
    .to('.hero__line', { opacity: 1, scaleX: 1, duration: 0.05, ease: 'power2.out' }, 0.93)
    .to({}, { duration: 0.02 });

  // un solo seek per frame, mai durante un seek, solo quando l'hero è in scena
  gsap.ticker.add((time) => {
    if (!active) return;
    st.cur += (st.target - st.cur) * 0.3;
    if (Math.abs(st.target - st.cur) < 0.0005) st.cur = st.target;
    const vp = st.cur;
    if (video.duration && !video.seeking && video.readyState >= 1) {
      const t = vp * (video.duration - 0.05);
      if (Math.abs(video.currentTime - t) > 1 / 48) video.currentTime = t;
    }
    // HUD
    const secs = vp * 12.24;
    tc.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
    const step = vp < 0.17 ? 0 : vp < 0.42 ? 1 : vp < 0.75 ? 2 : 3;
    if (step !== lastStep) { lastStep = step; steps.forEach((li, i) => li.classList.toggle('is-on', i === step)); }
    const amp = clamp(0.15 + Math.abs(st.vel) / 4000, 0.15, 1);
    if (!isMobile) scope.draw(time, amp, step === 0 ? 1 - vp / 0.17 : step === 3 ? 0.4 : 0.1);
    // archi elettrici vivi sopra il fulmine del video (solo nella prima fase)
    const ai = clamp(1 - vp / 0.16, 0, 1);
    arcs.draw(time, ai * 0.9, { mode: 'span', cy: portrait ? 0.4 : 0.42, rate: 90 });
  });

  // parallasse col puntatore sul testo (piano anteriore) rispetto al video (piano di fondo)
  if (finePointer) {
    const xTo = gsap.quickTo('.hero__phase--1', 'x', { duration: 1, ease: 'power3' });
    const hudX = gsap.quickTo('.hud', 'x', { duration: 1.2, ease: 'power3' });
    const vX = gsap.quickTo('.hero__media', 'x', { duration: 1.4, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      if (!active) return;
      const nx = e.clientX / innerWidth - 0.5;
      xTo(nx * -24); hudX(nx * 14); vX(nx * 10);
    }, { passive: true });
    gsap.set('.hero__media', { scale: 1.03 });
  }
}

/* ------------------------------------------------------------------ ingresso (wow entro 2 s) */
function intro() {
  const wm = $('.wordmark');
  const a = $('.wordmark__a'), b = $('.wordmark__b');
  if (reducedMotion) {
    gsap.from('.hero__phase--1', { opacity: 0, duration: 0.5 });
    return;
  }
  const tl = gsap.timeline({ delay: 0.05 });
  tl.set(wm, { opacity: 1 })
    .fromTo('.uv-flash', { opacity: 0 }, { opacity: 0.85, duration: 0.08, ease: 'none' })
    .to('.uv-flash', { opacity: 0, duration: 0.6, ease: 'power2.out' })
    .from('.hero__media', { scale: 1.18, duration: 1.6, ease: 'expo.out' }, 0)
    .from('.hero__media', { clipPath: 'inset(49.6% 0% 49.6% 0%)', duration: 1.05, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
    .add(scramble(a, { duration: 0.8 }), 0.1)
    .add(scramble(b, { duration: 0.5 }), 0.45)
    .from([a, b], { yPercent: 30, skewX: -12, opacity: 0, duration: 0.7, stagger: 0.12, ease: 'expo.out' }, 0.1)
    .from('.hero__phase--1 .kicker, .payoff, .hero__lead', { y: 24, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 0.5)
    .from('.hud', { opacity: 0, x: 30, duration: 0.8, ease: 'power3.out' }, 0.7)
    .from('.nav', { yPercent: -100, duration: 0.8, ease: 'power3.out' }, 0.3)
    .from('.hero__cue', { opacity: 0, y: 12, duration: 0.6 }, 1.1);
}

/* ------------------------------------------------------------------ testi e nav: niente sovrapposizioni */
// i testi in alto in una sezione pinnata si spengono nell'ultimo tratto del pin: quando la sezione si sblocca
// e sale verso la nav non c'è più niente da farci passare sotto
function fadeBeforeUnpin(st, targets, span = 0.3) {
  gsap.fromTo(targets, { autoAlpha: 1, y: 0 }, {
    autoAlpha: 0, y: -18, ease: 'power1.in', immediateRender: false,
    scrollTrigger: { start: () => st.end - innerHeight * span, end: () => st.end, scrub: true, invalidateOnRefresh: true },
  });
}

/* ------------------------------------------------------------------ 2 · impulso: testo orizzontale su onda */
function setupImpulse() {
  const text = $('.impulse__text');
  if (reducedMotion) return;
  const raw = text.textContent;
  text.setAttribute('aria-label', raw);
  text.innerHTML = [...raw].map((ch, i) => (ch === ' ' ? '<span class="letter" aria-hidden="true">&nbsp;</span>' : `<span class="letter${/[O]/i.test(ch) && i > 14 ? ' is-uv' : ''}" aria-hidden="true">${ch}</span>`)).join('');

  const letters = $$('.letter', text);
  const volt = $('.impulse__volt');
  const arcs = new ArcCanvas($('.impulse__arcs'), { scale: isMobile ? 0.45 : 0.36 });
  let offsets = [];
  const measure = () => { offsets = letters.map((l) => l.offsetLeft + l.offsetWidth / 2); };
  const dist = () => text.scrollWidth - innerWidth;
  let active = false, prog = 0;

  // corsa orizzontale (1) + uscita (EXIT): prima che il pin si sblocchi la scritta si comprime di nuovo
  // in un segnale e si spegne insieme a etichetta e didascalie, così quando la sezione sale verso la nav
  // non c'è più nessun testo da far passare là sotto
  const EXIT = 0.2;
  const tween = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#impulso', pin: '.impulse__pin', start: 'top top', end: () => `+=${Math.max(dist(), innerHeight * 1.5) * (1 + EXIT)}`,
      scrub: true, invalidateOnRefresh: true,
      onRefresh: measure,
      onToggle(self) { active = self.isActive; if (!active) arcs.clear(); },
      onUpdate(self) { prog = Math.min(1, self.progress * (1 + EXIT)); },
    },
  });
  tween.to(text, { x: () => -dist(), duration: 1 })
    .fromTo(text, { scaleY: 1, opacity: 1 }, { scaleY: 0.05, opacity: 0, duration: EXIT * 0.8, ease: 'power2.in', immediateRender: false }, 1)
    .fromTo('.impulse__head, .impulse__foot', { autoAlpha: 1 }, { autoAlpha: 0, y: -20, duration: EXIT * 0.6, ease: 'power1.in', immediateRender: false }, 1 + EXIT * 0.1)
    .set({}, {}, 1 + EXIT);
  measure();
  // l'ingresso: il testo arriva compresso come un segnale e si distende
  gsap.from(text, { scaleY: 0.05, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#impulso', start: 'top 70%', end: 'top top', scrub: true } });

  const W = () => innerWidth;
  gsap.ticker.add((time) => {
    if (!active) return;
    const x = gsap.getProperty(text, 'x');
    const amp = innerHeight * (isMobile ? 0.07 : 0.09);
    for (let i = 0; i < letters.length; i++) {
      const sx = offsets[i] + x;
      const u = sx / W();
      const env = Math.sin(Math.PI * clamp(u, 0, 1));
      // onda lunga (una lettera e la vicina restano quasi allineate) + piccolo tremolio elettrico
      const ph = sx / 560 - time * 2.2;
      const y = Math.sin(ph) * amp * env + (Math.random() - 0.5) * 3 * env;
      const r = Math.cos(ph) * 4 * env;
      letters[i].style.transform = `translate3d(0,${y.toFixed(1)}px,0) rotate(${r.toFixed(2)}deg)`;
    }
    volt.textContent = String(Math.round(400 + prog * 400 + Math.random() * 6)).padStart(3, '0');
    arcs.draw(time, 0.55 + prog * 0.45, { mode: 'span', cy: 0.5, rate: 70 });
  });
  return tween;
}

/* ------------------------------------------------------------------ 3 · campo energetico */
function setupField() {
  const steps = $$('.field__steps li');
  const phases = $$('.field__phase');
  const count = $('.field__count b');
  const bar = $('.field__bar i');
  const total = bike ? bike.count : 20000;
  $('.field__total').textContent = String(total);
  let lastPhase = -1;

  const apply = (p) => {
    const ph = p < 0.3 ? 0 : p < 0.55 ? 1 : p < 0.74 ? 2 : 3;
    if (ph !== lastPhase) {
      lastPhase = ph;
      steps.forEach((li, i) => { li.classList.toggle('is-on', i === ph); li.classList.toggle('is-done', i < ph); });
      phases.forEach((a, i) => a.classList.toggle('is-on', i === ph));
    }
    const locked = clamp((p - 0.38) / 0.3, 0, 1);
    count.textContent = String(Math.round(locked * total)).padStart(5, '0');
    bar.style.transform = `scaleX(${locked})`;
  };

  if (reducedMotion) { apply(0.76); return; }

  const fieldST = ScrollTrigger.create({
    trigger: '#campo', pin: '.field__pin', start: 'top top', end: () => `+=${innerHeight * 3.5}`, scrub: true,
    onUpdate(self) {
      if (bike) bike.S.fieldTarget = self.progress;
      apply(self.progress);
    },
  });
  // flash ultravioletto all'ingresso del campo (copre il passaggio dall'impulso)
  gsap.timeline({ scrollTrigger: { trigger: '#campo', start: 'top 75%', end: 'top 5%', scrub: true } })
    .to('.uv-flash', { opacity: 0.9, duration: 0.45, ease: 'power2.in' })
    .to('.uv-flash', { opacity: 0, duration: 0.55, ease: 'power2.out' });
  gsap.from('.field__copy', { y: 60, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#campo', start: 'top 60%', end: 'top 10%', scrub: true } });
  fadeBeforeUnpin(fieldST, '.field__copy > *, .field__readout');
}

/* ------------------------------------------------------------------ 4 · scheda: 046 + contatori + 019 */
function setupSpecs() {
  // 046 letter shuffle reveal: le lettere salgono in ordine casuale mentre la sezione è pinnata
  const sentence = $('.specs__sentence');
  const raw = sentence.textContent;
  sentence.innerHTML = raw.split(' ').map((w) => `<span class="word" aria-hidden="true">${[...w].map((c) => `<span class="letter"><span>${c}</span></span>`).join('')}</span>`).join(' ');
  const letters = $$('.letter', sentence);
  const order = letters.map((_, i) => i).sort(() => Math.random() - 0.5);
  const rank = new Array(letters.length);
  order.forEach((li, r) => { rank[li] = r; });

  if (reducedMotion) {
    letters.forEach((l) => l.classList.add('is-on'));
  } else {
    let lastN = -1;
    const introST = ScrollTrigger.create({
      trigger: '.specs__intro', pin: '.specs__intro-pin', start: 'top top', end: () => `+=${innerHeight * 1.6}`,
      onUpdate(self) {
        const n = Math.floor(clamp(self.progress / 0.8, 0, 1) * letters.length + 0.001);
        if (n === lastN) return;
        lastN = n;
        letters.forEach((l, i) => l.classList.toggle('is-on', rank[i] < n));
      },
    });
    // la frase si compone entro l'80 % del pin; nel tratto finale frase e testo d'apertura si spengono
    fadeBeforeUnpin(introST, '.specs__sentence, .specs__lead', 0.28);
    // parallasse multilivello: immagini e testo a velocità diverse (scroll) + puntatore
    $$('[data-depth]', $('.specs__intro')).forEach((el) => {
      const d = parseFloat(el.dataset.depth);
      gsap.fromTo(el, { yPercent: d }, { yPercent: -d, ease: 'none', scrollTrigger: { trigger: '.specs__intro', start: 'top bottom', end: () => `+=${innerHeight * 3.6}`, scrub: true } });
    });
    if (finePointer) {
      const els = $$('.specs__img');
      const to = els.map((el) => gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }));
      $('.specs__intro').addEventListener('pointermove', (e) => {
        const nx = e.clientX / innerWidth - 0.5;
        to[0](nx * -30); to[1](nx * 44);
      });
    }
  }

  // contatori che si caricano
  const fmt = (v, dec) => v.toFixed(dec).replace('.', ',');
  $$('.cell').forEach((cell, i) => {
    const b = $('b', cell);
    const end = parseFloat(b.dataset.count);
    const dec = parseInt(b.dataset.decimals || '0', 10);
    if (reducedMotion) { b.textContent = fmt(end, dec); cell.classList.add('is-charged'); return; }
    b.textContent = fmt(0, dec);
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: cell, start: 'top 88%', once: true,
      onEnter() {
        cell.classList.add('is-charged');
        gsap.to(o, {
          v: end, duration: 1.6, delay: (i % 2) * 0.12, ease: 'expo.out',
          onUpdate() { b.textContent = fmt(o.v, dec); },
          onComplete() { b.textContent = fmt(end, dec); gsap.fromTo(b, { opacity: 0.3 }, { opacity: 1, duration: 0.25, ease: 'steps(3)' }); },
        });
      },
    });
  });
  if (!reducedMotion) {
    const words = splitText($('.specs__title'), 'words');
    gsap.from(words, { yPercent: 115, rotate: 5, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: '.specs__title', start: 'top 85%' } });
    // le celle entrano a cascata come una batteria che si riempie, dal basso
    gsap.from('.cell', {
      y: 46, autoAlpha: 0, clipPath: 'inset(100% 0% 0% 0%)', duration: 0.9, stagger: 0.08, ease: 'expo.out',
      clearProps: 'clipPath', scrollTrigger: { trigger: '.cells', start: 'top 86%' },
    });
    gsap.from('.specs__foot > *', { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.specs__foot', start: 'top 92%' } });
    gsap.fromTo('.parts__window', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '.parts', start: 'top 80%' } });
  }

  // tilt e luce sulle celle (solo puntatore fine)
  if (finePointer && !reducedMotion) {
    $$('[data-tilt]').forEach((el) => {
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      gsap.set(el, { transformPerspective: 700 });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        rx((0.5 - ny) * 10); ry((nx - 0.5) * 12);
        el.style.setProperty('--mx', `${nx * 100}%`);
        el.style.setProperty('--my', `${ny * 100}%`);
      });
      el.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  // 019 elastic scroll list: colonna infinita che deriva da sola e si stira con la velocità dello scroll
  const track = $('.parts__track');
  const win = $('.parts__window');
  if (reducedMotion) return;
  const originals = $$('.part', track);
  originals.forEach((p) => { const c = p.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('img', c).forEach((im) => { im.alt = ''; }); track.appendChild(c); });
  let half = 0;
  const measure = () => { half = (track.scrollHeight + 14) / 2; };
  measure();
  window.addEventListener('resize', measure);
  $$('img', track).forEach((im) => im.addEventListener('load', measure, { once: true }));
  const yTo = gsap.quickTo(track, 'y', { duration: 1, ease: 'power4', modifiers: { y: (y) => `${gsap.utils.wrap(-half || -1, 0, parseFloat(y))}px` } });
  const scaleTo = gsap.quickTo(win, 'scaleY', { duration: 0.6, ease: 'power4' });
  let incr = 0, lastScroll = scrollY, visible = false, timer;
  ScrollTrigger.create({
    trigger: '.specs__body', start: 'top bottom', end: 'bottom top',
    onToggle(self) { visible = self.isActive; },
    onUpdate(self) {
      const s = self.scroll();
      incr -= (s - lastScroll) * 0.9;
      lastScroll = s;
      scaleTo(1 - clamp(self.getVelocity() / 9000, -0.18, 0.18));
      clearTimeout(timer);
      timer = setTimeout(() => scaleTo(1), 80);
    },
  });
  gsap.ticker.add((t, dt) => {
    if (!visible) { lastScroll = scrollY; return; }
    incr -= dt / 30;
    yTo(incr);
  });
}

/* ------------------------------------------------------------------ 5 · modalità di guida */
const MODE_COPY = {
  eco: { desc: 'Erogazione dolce, recupero al massimo. La città scorre in silenzio.', power: 45, regen: 80, resp: 180 },
  sport: { desc: 'Risposta diretta, anelli bianco-viola. Curva dopo curva.', power: 80, regen: 50, resp: 90 },
  volt: { desc: 'Tutta la carica, subito. Il campo non trattiene più niente.', power: 100, regen: 20, resp: 40 },
};
function setupModes() {
  const sec = $('#modalita');
  const btns = $$('.mode-switch button');
  const desc = $('.modes__desc');
  const vals = $$('.readout b');
  const state = { power: 80, regen: 50, resp: 90 };
  const render = () => {
    vals.forEach((b) => {
      const k = b.dataset.key;
      b.textContent = Math.round(state[k]);
      const v = k === 'resp' ? 1 - state[k] / 220 : state[k] / 100;
      b.parentElement.querySelector('.readout__bar i').style.setProperty('--v', v.toFixed(3));
    });
  };
  render();
  const set = (name, focus = false) => {
    sec.dataset.mode = name;
    btns.forEach((b) => {
      const on = b.dataset.mode === name;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    const c = MODE_COPY[name];
    desc.textContent = c.desc;
    gsap.to(state, { power: c.power, regen: c.regen, resp: c.resp, duration: reducedMotion ? 0 : 0.9, ease: 'power3.out', onUpdate: render });
    if (!reducedMotion) gsap.fromTo(desc, { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' });
    if (bike) bike.setMode(name);
  };
  btns.forEach((b, i) => {
    b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
    b.addEventListener('click', () => set(b.dataset.mode));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      set(btns[(i + d + btns.length) % btns.length].dataset.mode, true);
    });
  });

  // pin breve: il pannello resta mentre si gioca con la moto
  if (!reducedMotion) {
    const modesST = ScrollTrigger.create({ trigger: '#modalita', pin: '.modes__pin', start: 'top top', end: () => `+=${innerHeight * 0.8}` });
    fadeBeforeUnpin(modesST, '.modes__panel', 0.25);
    gsap.from('.modes__panel > :not(.modes__title)', { y: 40, opacity: 0, stagger: 0.07, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '#modalita', start: 'top 55%' } });
    gsap.from(splitText($('.modes__title'), 'words'), { yPercent: 115, rotate: 5, duration: 1, stagger: 0.06, ease: 'expo.out', scrollTrigger: { trigger: '#modalita', start: 'top 50%' } });
  }
  ScrollTrigger.create({ trigger: '#modalita', start: 'top 30%', end: 'bottom bottom', onToggle: (s) => sec.classList.toggle('is-live', s.isActive) });

  // rotazione col trascinamento (mouse e touch: touch-action pan-y lascia lo scroll verticale)
  const drag = $('.modes__drag');
  let down = false, lx = 0;
  drag.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; if (e.pointerType === 'mouse') drag.setPointerCapture(e.pointerId); });
  drag.addEventListener('pointermove', (e) => {
    if (!down || !bike) return;
    bike.dragBy((e.clientX - lx) * 0.0016);
    lx = e.clientX;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => drag.addEventListener(ev, () => { down = false; }));

  // hotspot proiettati dai punti 3D
  const spots = $$('.hotspot');
  spots.forEach((s) => s.addEventListener('click', () => {
    const open = s.getAttribute('aria-expanded') !== 'true';
    spots.forEach((o) => o.setAttribute('aria-expanded', 'false'));
    s.setAttribute('aria-expanded', String(open));
  }));
  const pin = $('.modes__pin');
  gsap.ticker.add(() => {
    if (!bike || !sec.classList.contains('is-live') || bike.S.view !== 'modes') return;
    const top = pin.getBoundingClientRect().top;
    spots.forEach((s, i) => {
      const p = bike.project(i);
      s.style.transform = `translate3d(${p.x.toFixed(1)}px,${(p.y - top).toFixed(1)}px,0)`;
    });
  });
}

/* ------------------------------------------------------------------ stage 3D: quando renderizzare */
function setupStageVisibility() {
  const canvas = $('#gl');
  if (!stage) return;
  let inField = false, inModes = false;
  const sync = () => {
    const on = inField || inModes;
    stage.setActive(on);
    canvas.style.visibility = on ? 'visible' : 'hidden';
    if (bike) { bike.S.view = inModes ? 'modes' : 'field'; bike.S.live = on; }
  };
  ScrollTrigger.create({ trigger: '#campo', start: 'top bottom', end: 'bottom top', onToggle: (s) => { inField = s.isActive; sync(); } });
  ScrollTrigger.create({ trigger: '#modalita', start: 'top bottom', end: 'bottom top', onToggle: (s) => { inModes = s.isActive; sync(); } });
  sync();
}

/* ------------------------------------------------------------------ 6 · finale */
function setupFinale() {
  if (reducedMotion) return;
  gsap.to('.finale__mask', {
    clipPath: 'circle(78% at 50% 56%)', ease: 'none',
    scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'top top', scrub: true },
  });
  gsap.fromTo('.finale__layer--bg', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.fromTo('.finale__layer--streaks', { yPercent: 12 }, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.fromTo('.finale__layer--copy', { yPercent: 18, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top 40%', end: 'top top', scrub: true } });
  ScrollTrigger.create({ trigger: '#finale', start: 'top 20%', once: true, onEnter: () => scramble($('.finale__title'), { duration: 1 }) });
  if (finePointer) {
    const layers = $$('.finale__layer');
    const tos = layers.map((el) => [gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }), gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' })]);
    $('#finale').addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      layers.forEach((el, i) => {
        const d = parseFloat(el.dataset.depth) || 1;
        const k = d === 3 ? -10 : d === 2 ? 22 : 10;
        tos[i][0](nx * k); tos[i][1](ny * k * 0.5);
      });
    });
  }
}

/* ------------------------------------------------------------------ guardia della nav (scorrimento libero) */
// nella scheda (colonna sticky compresa) e in chiusura i testi scorrono liberi: ogni blocco si spegne mentre
// il suo bordo alto si avvicina alla base della nav. Si misura il rettangolo reale a ogni fotogramma (vale anche
// per lo sticky e con la riduzione del movimento) e si agisce con filter: opacity(), che si somma all'opacità
// animata da GSAP senza toccarla
function setupNavGuard() {
  const sel = reducedMotion
    ? 'main :is(h1, h2, h3, p, li, .readout__row, figcaption, .btn, .mode-switch, .parts__window)'
    : '.specs__data > .kicker, .specs__title, .cell__label, .cell__value, .specs__foot, .parts__head, .finale__layer--copy > *';
  const items = $$(sel).filter((el) => !el.closest('.nav, .hotspot') && !(reducedMotion && el.parentElement.closest(sel)));
  // la finestra dei componenti è sticky a 30 px dalla nav: si spegne solo quando si sblocca
  if (!reducedMotion) items.push($('.parts__window'));
  const state = new Map();
  let navB = 0;
  const measureNav = () => {
    navB = Math.max(0, ...$$('.nav__logo, .nav__battery, .nav__chapters, .nav__actions').map((e) => e.getBoundingClientRect()).filter((r) => r.height).map((r) => r.bottom));
  };
  // tratto di dissolvenza: 84 px (22 per la colonna sticky); più corto per chi al caricamento è già vicino
  // alla nav (la hero con riduzione del movimento), così all'apertura è acceso. Si ricalcola a ogni refresh
  // di ScrollTrigger, quando l'impaginazione è quella definitiva
  const leads = new Map();
  const measure = () => {
    measureNav();
    leads.clear();
    items.forEach((el) => {
      const room = el.getBoundingClientRect().top + scrollY - navB - 10;
      const l = Math.min(el.matches('.parts__head, .parts__window') ? 22 : 84, room);
      if (l >= 12) leads.set(el, l);
      else { el.style.filter = ''; el.style.visibility = ''; state.delete(el); }
    });
  };
  measure();
  ScrollTrigger.addEventListener('refresh', measure);
  window.addEventListener('resize', measureNav);
  // prima tutte le letture, poi tutte le scritture: niente ricalcoli di stile intercalati (layout thrash)
  const todo = [];
  const tick = () => {
    const vh = innerHeight;
    todo.length = 0;
    for (const [el, lead] of leads) {
      const r = el.getBoundingClientRect();
      if (r.top > vh || r.bottom < -vh) continue;
      const a = Math.round(clamp((r.top - navB - 8) / lead, 0, 1) * 100) / 100;
      if (state.get(el) !== a) todo.push(el, a);
    }
    for (let i = 0; i < todo.length; i += 2) {
      const el = todo[i], a = todo[i + 1];
      state.set(el, a);
      el.style.filter = a < 1 ? `opacity(${a})` : '';
      el.style.visibility = a <= 0 ? 'hidden' : '';
    }
  };
  gsap.ticker.add(tick);
  tick();
}

/* ------------------------------------------------------------------ v2: kicker che si caricano a glifi */
function setupKickers() {
  if (reducedMotion) return;
  $$('main section:not(#hero) .kicker').forEach((k) => {
    const node = [...k.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const span = document.createElement('span');
    span.textContent = node.textContent;
    k.replaceChild(span, node);
    const dot = $('.kicker__dot', k);
    gsap.set(span, { autoAlpha: 0 });
    ScrollTrigger.create({
      trigger: k, start: 'top 90%', once: true,
      onEnter() {
        gsap.set(span, { autoAlpha: 1 });
        scramble(span, { duration: 0.85 });
        if (dot) gsap.from(dot, { scale: 0, rotate: 225, duration: 0.7, ease: 'back.out(3)' });
      },
    });
  });
}

/* ------------------------------------------------------------------ microinterazioni */
function setupCursor() {
  if (!finePointer || isMobile) return;
  root.classList.add('has-cursor');
  const c = document.createElement('div');
  c.className = 'vx-cursor';
  c.setAttribute('aria-hidden', 'true');
  c.innerHTML = '<div class="vx-cursor__ring"><span>Ruota</span></div><div class="vx-cursor__dot"></div>';
  document.body.appendChild(c);
  const ring = $('.vx-cursor__ring', c), dot = $('.vx-cursor__dot', c);
  const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
  gsap.set(c, { autoAlpha: 0 });
  window.addEventListener('pointermove', (e) => { gsap.set(c, { autoAlpha: 1 }); rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => gsap.set(c, { autoAlpha: 0 }));
  document.addEventListener('pointerover', (e) => {
    const t = e.target;
    c.classList.toggle('is-hover', !!t.closest('a, button'));
    c.classList.toggle('is-drag', !!t.closest('[data-cursor="drag"]'));
  });
}

function setupMagnetic() {
  if (!finePointer || reducedMotion) return;
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ------------------------------------------------------------------ dialog concept */
const DIALOG = {
  test: { kicker: 'Test ride', title: 'Il giro di prova è un concept.' },
  scheda: { kicker: 'Scheda tecnica', title: 'La scheda è un concept.' },
};
function setupDialog() {
  const dlg = $('#concept-dialog');
  let opener = null;
  $$('[data-dialog]').forEach((b) => b.addEventListener('click', () => {
    const d = DIALOG[b.dataset.dialog] || DIALOG.test;
    $('.dialog__kicker', dlg).textContent = d.kicker;
    $('#dialog-title').textContent = d.title;
    opener = b;
    dlg.showModal();
    track.duck(0.35);
    lenis && lenis.stop();
    $('[data-close]', dlg).focus();
  }));
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { track.unduck(); lenis && lenis.start(); if (opener) opener.focus(); });
}

/* ------------------------------------------------------------------ avvio */
async function start() {
  scrollTo(0, 0);
  const ld = createLoader();
  // pulsante musica nella nav, con i colori del brand (prima della CTA)
  const actions = $('.nav__actions');
  actions.prepend(soundButton(track, { mount: actions, label: 'Audio' }));
  let sceneMod = null;
  const gl = webglAvailable();
  if (gl) {
    try {
      sceneMod = await import('./scene.js');
      stage = createStage({ fov: 35, cameraPosition: [0, 0.8, 15], exposure: 1 });
      const count = isMobile ? 6600 : 20000;
      bike = sceneMod.createBikeScene(stage, { count, mobile: isMobile, reduced: reducedMotion });
      ld.sceneReady(`${count.toLocaleString('it-IT')} particelle · OK`);
    } catch (err) {
      console.warn('Scena 3D non disponibile', err);
      noWebGLFallback();
      stage = null; bike = null;
      ld.sceneReady('immagine statica');
    }
  } else {
    noWebGLFallback();
    ld.sceneReady('immagine statica');
  }

  // i font servono per misurare il testo orizzontale: si attendono (con un tetto) prima di creare i trigger
  await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);
  lenis = smoothScroll();
  if (lenis) lenis.stop();

  // trigger creati nell'ordine della pagina (i pin per primi, dall'alto)
  setupNav();
  setupHero();
  setupImpulse();
  setupField();
  setupSpecs();
  setupModes();
  setupFinale();
  setupStageVisibility();
  setupKickers();
  setupNavGuard();
  setupCursor();
  setupMagnetic();
  setupDialog();
  $$('.nav__chapters a, .nav__logo').forEach((a) => a.addEventListener('click', (e) => {
    if (lenis) return; // Lenis gestisce già le ancore
    e.preventDefault();
    goTo($(a.getAttribute('href')));
  }));

  ScrollTrigger.refresh();
  await ld.done();
  // porta d'ingresso: con musica o in silenzio (l'audio parte solo dal gesto); lo scroll resta fermo fino a qui
  await enterGate({ loader: $('.loader'), track });
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
  await exitLoader($('.loader'), { timeline: loaderExit(ld) });
  // dopo l'ingresso: versione HD del video (1920 / 1080×1440 all-intra) senza salti di tempo
  if (!reducedMotion && video.dataset.hdSrc) upgradeVideo(video, video.dataset.hdSrc, { delay: 600 });
}

start();
