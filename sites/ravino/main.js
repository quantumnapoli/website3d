/* =========================================================
   Villa Ravino — regia dello scroll
   GSAP + ScrollTrigger + CustomEase + Lenis (vendor locali)
   ========================================================= */
(() => {
  'use strict';

  const BP = 992;
  const isDesk = () => window.innerWidth >= BP;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const D = { s: 0.4, m: 0.8, l: 1.2 };
  const STAG = 0.08;
  const DELAY = 0.2;

  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create('InOut', '0.75,0,0.25,1');
  CustomEase.create('Out', '0.25,1,0.5,1');
  CustomEase.create('In', '0.5,0,0.75,0');
  CustomEase.create('Ease', '0.25,0.1,0.25,1');
  CustomEase.create('diveIn', '0.6,0,0,1');
  CustomEase.create('horScroll', '0.25,0,0.75,1');
  CustomEase.create('load', 'M0,0 C0.13,0.34 0.24,0.44 0.4,0.54 0.52,0.58 0.61,0.72 0.71,0.83 0.8,0.91 1,1 1,1');

  history.scrollRestoration = 'manual';

  /* ---------- smooth scroll ---------- */
  const lenis = new Lenis({
    duration: 1.2,
    smoothWheel: !reduce,
    touchMultiplier: 1.6,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const lock = () => { lenis.stop(); document.documentElement.classList.add('is-locked'); };
  const unlock = () => { lenis.start(); document.documentElement.classList.remove('is-locked'); };

  /* ---------- split del testo (senza plugin) ---------- */
  function splitChars(el) {
    if (el._chars) return el._chars;
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.textContent = '';
    const chars = [];
    words.forEach((w, i) => {
      const ws = document.createElement('span');
      ws.className = 'sw';
      ws.setAttribute('aria-hidden', 'true');
      [...w].forEach((ch) => {
        const c = document.createElement('span');
        c.className = 'sc';
        c.textContent = ch;
        ws.appendChild(c);
        chars.push(c);
      });
      el.appendChild(ws);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el._chars = chars;
    return chars;
  }

  // righe mascherate: misura le parole e le raggruppa per riga
  function splitLines(el) {
    if (el._lines) return el._lines;
    const html = el.innerHTML;
    const parts = html.split(/<br\s*\/?>/i);
    el.innerHTML = '';
    const words = [];
    parts.forEach((part, pi) => {
      const tmp = document.createElement('div');
      tmp.innerHTML = part;
      const txt = tmp.textContent.trim();
      if (txt) {
        txt.split(/\s+/).forEach((w) => {
          const s = document.createElement('span');
          s.textContent = w;
          s.style.display = 'inline-block';
          el.appendChild(s);
          el.appendChild(document.createTextNode(' '));
          words.push(s);
        });
      }
      if (pi < parts.length - 1) {
        const br = document.createElement('br');
        el.appendChild(br);
        words.push(br);
      }
    });
    const rows = [];
    let top = null;
    let row = null;
    words.forEach((w) => {
      if (w.tagName === 'BR') { row = null; top = null; return; }
      const t = w.offsetTop;
      if (row === null || Math.abs(t - top) > 3) { row = []; rows.push(row); top = t; }
      row.push(w.textContent);
    });
    el.innerHTML = '';
    const lines = rows.map((r) => {
      const m = document.createElement('span');
      m.className = 'sl-m';
      const l = document.createElement('span');
      l.className = 'sl';
      l.textContent = r.join(' ');
      m.appendChild(l);
      el.appendChild(m);
      return l;
    });
    el._lines = lines;
    return lines;
  }

  /* ---------- animazioni di testo (reveal / hide / initial) ---------- */
  const A = {
    a(els, mode, delay) { // lettere che ruotano entrando da destra
      gsap.utils.toArray(els).forEach((el, i) => {
        const ch = splitChars(el);
        if (mode === 'initial') return gsap.set(ch, { opacity: 0, rotateX: -90, x: '-10rem', transformOrigin: 'center top' });
        if (mode === 'reveal') return gsap.fromTo(ch, { opacity: 0, rotateX: 90, x: '10rem', transformOrigin: 'center bottom' }, { opacity: 1, rotateX: 0, x: 0, duration: D.l, delay: (delay ?? DELAY) + i * STAG, stagger: STAG * 0.6, ease: 'Out', overwrite: true });
        gsap.to(ch, { opacity: 0, rotateX: -90, x: '-10rem', transformOrigin: 'center top', duration: D.s, delay: delay ?? 0, stagger: STAG * 0.3, ease: 'In', overwrite: true });
      });
    },
    h(els, mode, delay) { // titoli: lettere che si girano sull'asse Y
      gsap.utils.toArray(els).forEach((el, i) => {
        const ch = splitChars(el);
        if (mode === 'initial') return gsap.set(ch, { opacity: 0, yPercent: 50, rotateY: 90 });
        if (mode === 'reveal') return gsap.fromTo(ch, { opacity: 0, yPercent: 50, rotateY: 90 }, { opacity: 1, yPercent: 0, rotateY: 0, duration: D.l, delay: (delay ?? DELAY) + i * STAG, stagger: STAG * 0.5, ease: 'Out', overwrite: true });
        gsap.to(ch, { opacity: 0, yPercent: -50, rotateY: -90, duration: D.s, delay: delay ?? 0, stagger: STAG * 0.25, ease: 'In', overwrite: true });
      });
    },
    p(els, mode, delay) { // paragrafi: righe che salgono da una maschera
      gsap.utils.toArray(els).forEach((el, i) => {
        const ln = splitLines(el);
        if (mode === 'initial') return gsap.set(ln, { yPercent: 110 });
        if (mode === 'reveal') return gsap.fromTo(ln, { yPercent: 110 }, { yPercent: 0, duration: D.l, delay: (delay ?? DELAY) + i * STAG, stagger: STAG, ease: 'Out', overwrite: true });
        gsap.to(ln, { yPercent: -110, duration: D.s, delay: delay ?? 0, stagger: STAG * 0.5, ease: 'In', overwrite: true });
      });
    },
    ctn(els, mode, delay) {
      const y = isDesk() ? '34rem' : '20rem';
      if (mode === 'initial') return gsap.set(els, { opacity: 0, y });
      if (mode === 'reveal') return gsap.fromTo(els, { opacity: 0, y }, { opacity: 1, y: 0, duration: D.l, delay: delay ?? DELAY, stagger: STAG, ease: 'Out', overwrite: true });
      gsap.to(els, { opacity: 0, duration: D.s, delay: delay ?? 0, ease: 'In', overwrite: true });
    },
    line(els, mode, delay) {
      if (mode === 'initial') return gsap.set(els, { clipPath: 'inset(0% 0% 100% 0%)' });
      if (mode === 'reveal') return gsap.fromTo(els, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: D.l, delay: delay ?? DELAY, stagger: STAG, ease: 'Out', overwrite: true });
      gsap.to(els, { clipPath: 'inset(100% 0% 0% 0%)', duration: D.s, delay: delay ?? 0, ease: 'In', overwrite: true });
    },
  };

  // cambio di immagine "a lama": il nuovo fotogramma entra con un poligono inclinato
  function slideSwap(from, to, dir = 1) {
    const fi = from && from.firstElementChild;
    const ti = to.firstElementChild;
    if (from) {
      gsap.fromTo(from, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' }, {
        clipPath: dir > 0 ? 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)' : 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)',
        duration: D.l, ease: 'InOut', overwrite: true,
        onComplete: () => from.classList.remove('is-on'),
      });
      gsap.to(fi, { scale: 1.5, xPercent: -25 * dir, duration: D.l, ease: 'InOut', overwrite: true });
    }
    to.classList.add('is-on');
    gsap.fromTo(to, {
      clipPath: dir > 0 ? 'polygon(100% 0%, 100% 0%, 101% 100%, 125% 100%)' : 'polygon(-25% 0%, -1% 0%, 0% 100%, 0% 100%)',
    }, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: D.l, ease: 'InOut', overwrite: true });
    gsap.fromTo(ti, { scale: 1.5, xPercent: 25 * dir }, { scale: 1, xPercent: 0, duration: D.l, ease: 'InOut', overwrite: true });
  }

  /* ---------- reveal allo scroll ---------- */
  function initScrollReveals(scope = document) {
    $$('[data-r]', scope).forEach((el) => {
      if (el.closest('[data-pre]') || el.closest('.hscroll')) return;
      const type = el.dataset.r;
      A[type](el, 'initial');
      ScrollTrigger.create({
        trigger: el,
        start: 'top 92%',
        once: true,
        onEnter: () => A[type](el, 'reveal'),
      });
    });
  }

  /* ---------- tema del chrome fisso (header, barra, scroll) ---------- */
  function initTheme() {
    const chrome = $$('[data-theme]');
    $$('[data-bg]').forEach((sec) => {
      const light = sec.dataset.bg === 'light';
      chrome.forEach((el) => {
        const r = el.getBoundingClientRect();
        const y = r.top + r.height / 2;
        ScrollTrigger.create({
          trigger: sec,
          start: () => `top top+=${y}`,
          end: () => `bottom top+=${y}`,
          onToggle: (self) => { if (self.isActive) el.classList.toggle('on-light', light); },
        });
      });
    });
  }

  /* ---------- barra di avanzamento ---------- */
  function initScrollBar() {
    const n = $('[data-sbar-n]');
    const f = $('[data-sbar-fill]');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (s) => {
        const p = s.progress;
        f.style.transform = `scaleY(${p})`;
        n.textContent = String(Math.round(p * 100)).padStart(2, '0');
      },
    });
    gsap.to('.sdown', { opacity: 0, scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'center bottom', scrub: true } });
  }

  /* ---------- 1. HERO ---------- */
  function initHero() {
    const area = $('.hero-area');
    const s = $('.hero__s');
    const bg = $('.hero__bg');
    const b = $('.hero__b');
    const mm = gsap.matchMedia();
    mm.add(`(min-width: ${BP}px)`, () => {
      const H = bg.offsetHeight;
      const vh = window.innerHeight;
      gsap.timeline({ scrollTrigger: { trigger: area, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
        .fromTo(s, { y: 0 }, { y: () => -(1.25 * bg.offsetHeight - window.innerHeight), ease: 'Ease', duration: 0.6 })
        .fromTo(bg, { y: 0 }, { y: () => -(bg.offsetHeight - window.innerHeight), ease: 'Ease', duration: 0.6 }, '<')
        .to(b, { opacity: 0, duration: 0.15 }, 0.35)
        .fromTo(bg, { scale: 1, transformOrigin: '50% 75%' }, { scale: 2, ease: 'In', duration: 0.6 }, '-=0.2');
      return () => {};
    });
    mm.add(`(max-width: ${BP - 1}px)`, () => {
      gsap.timeline({ scrollTrigger: { trigger: area, start: 'top top', end: 'bottom bottom', scrub: true } })
        .to([s, b], { yPercent: -30, opacity: 0, ease: 'none', duration: 0.3 })
        .fromTo(bg, { scale: 1, transformOrigin: '50% 75%' }, { scale: 1.8, ease: 'In', duration: 0.6 }, 0);
    });
  }

  /* ---------- 2. ARCO: spaziatura delle parole che si apre ---------- */
  function initIntro() {
    const t = $('[data-arc-text]');
    gsap.fromTo(t, { attr: { 'word-spacing': 0 } }, {
      attr: { 'word-spacing': isDesk() ? 60 : 30 },
      ease: 'none',
      scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }

  /* ---------- 3. TRE RAGIONI ---------- */
  function initReasons() {
    const sec = $('.reasons');
    const titles = $$('.reasons__t');
    const imgs = $$('.reasons__img');
    const txs = $$('.reasons__tx');
    const cur = $('[data-pag-cur]');
    const fill = $('[data-pag-fill]');
    const media = $('.reasons__media');
    const N = titles.length;
    let idx = 0;

    titles.forEach((t, i) => A.h(t, i ? 'initial' : 'initial'));
    txs.forEach((t) => A.p($$('p', t), 'initial'));
    let firstShown = false;
    ScrollTrigger.create({
      trigger: sec, start: 'top 75%', once: true,
      onEnter: () => { firstShown = true; A.h(titles[0], 'reveal', 0); A.p($$('p', txs[0]), 'reveal', 0.2); },
    });

    function go(n) {
      if (n === idx) return;
      const dir = n > idx ? 1 : -1;
      A.h(titles[idx], 'hide', 0);
      A.p($$('p', txs[idx]), 'hide', 0);
      const prevT = titles[idx];
      const prevX = txs[idx];
      gsap.delayedCall(D.s + 0.05, () => { prevT.classList.remove('is-on'); prevX.classList.remove('is-on'); });
      titles[n].classList.add('is-on');
      txs[n].classList.add('is-on');
      A.h(titles[n], 'reveal', D.s * 0.7);
      A.p($$('p', txs[n]), 'reveal', D.s);
      slideSwap(imgs[idx], imgs[n], dir);
      idx = n;
      cur.textContent = String(n + 1).padStart(2, '0');
      gsap.to(fill, { scaleX: (n + 1) / N, duration: D.m, ease: 'InOut' });
    }

    // la parte finale dello scroll fa crescere la finestra a tutto schermo
    const grow = gsap.timeline({ paused: true })
      .to(media, { width: () => window.innerWidth, height: () => window.innerHeight, ease: 'InOut', duration: 1 }, 0)
      .to(['.reasons__titles', '.reasons__texts', '.reasons .pag'], { opacity: 0, duration: 0.3 }, 0);

    ScrollTrigger.create({
      trigger: sec, start: 'top top', end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (s) => {
        const p = s.progress;
        const n = Math.min(N - 1, Math.floor((p / 0.78) * N));
        if (firstShown) go(n);
        const g = gsap.utils.clamp(0, 1, (p - 0.8) / 0.2);
        grow.progress(g);
      },
    });
  }

  /* ---------- parallax generici ---------- */
  function initParallax() {
    $$('[data-px="img"]').forEach((img) => {
      const w = img.closest('[data-pw]') || img.parentElement;
      gsap.fromTo(img, { yPercent: -12 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
    });
    $$('[data-px-ctn]').forEach((el) => {
      const up = el.dataset.pxCtn === 'up';
      gsap.fromTo(el, { yPercent: up ? 10 : -10 }, { yPercent: up ? -10 : 10, ease: 'none', scrollTrigger: { trigger: el, start: 'top 125%', end: 'bottom -25%', scrub: 0.5 } });
    });
  }

  /* ---------- 4. CITAZIONE ---------- */
  function initQuote() {
    gsap.from('.quote__ico', { opacity: 0, y: 30, duration: D.l, ease: 'Out', scrollTrigger: { trigger: '.quote__s', start: 'top 90%', once: true } });
  }

  /* ---------- 5. CONCEPT + ORIZZONTALE ---------- */
  function initHScroll() {
    const sec = $('.hscroll');
    const track = $('.hscroll__track');
    const lines = $$('.hs-line');
    const reveal = (tween) => {
      $$('[data-r]', sec).forEach((el) => {
        const type = el.dataset.r;
        A[type](el, 'initial');
        ScrollTrigger.create({
          trigger: el,
          containerAnimation: tween || undefined,
          start: tween ? 'left 88%' : 'top 90%',
          once: true,
          onEnter: () => A[type](el, 'reveal'),
        });
      });
    };
    const drawRoute = (tween) => {
      const path = $('.route__line');
      const len = path.getTotalLength();
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      const stops = $$('.route__stops li');
      gsap.set(stops, { opacity: 0, y: 14 });
      ScrollTrigger.create({
        trigger: '.route', containerAnimation: tween || undefined,
        start: tween ? 'left 75%' : 'top 85%', once: true,
        onEnter: () => {
          gsap.to(path, { strokeDashoffset: 0, duration: 2.6, ease: 'Ease' });
          gsap.to(stops, { opacity: 1, y: 0, duration: D.l, stagger: 0.22, ease: 'Out' });
        },
      });
    };
    const revealImg = (tween) => {
      const img = $('.hs-intro__img');
      gsap.fromTo(img, { clipPath: 'inset(0% 100% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: D.l * 2, ease: 'Out', delay: tween ? D.m : 0,
        scrollTrigger: { trigger: img, containerAnimation: tween || undefined, start: tween ? 'left right' : 'top 85%', once: true },
      });
      gsap.fromTo($('img', img), { scale: 1.3 }, {
        scale: 1, duration: D.l * 2, ease: 'Out', delay: tween ? D.m : 0,
        scrollTrigger: { trigger: img, containerAnimation: tween || undefined, start: tween ? 'left right' : 'top 85%', once: true },
      });
    };

    const mm = gsap.matchMedia();
    mm.add(`(min-width: ${BP}px)`, () => {
      const dist = () => track.scrollWidth - window.innerWidth;
      sec.style.height = `${track.scrollWidth}px`;
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'horScroll',
        scrollTrigger: { trigger: sec, start: '2.5% top', end: '97.5% bottom', scrub: 0.25, invalidateOnRefresh: true },
      });
      gsap.fromTo(lines, { xPercent: gsap.utils.wrap([-5, 25, -15]) }, {
        xPercent: gsap.utils.wrap([5, -25, 25]), ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.25 },
      });
      // la prima schermata (concept) entra scalando, come un respiro
      gsap.fromTo('.hs-info', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 70%', end: 'top top', scrub: 0.5 } });
      reveal(tween);
      drawRoute(tween);
      revealImg(tween);
      return () => { sec.style.height = ''; };
    });
    mm.add(`(max-width: ${BP - 1}px)`, () => {
      reveal(null);
      drawRoute(null);
      revealImg(null);
    });
  }

  /* ---------- 6. LUOGO ---------- */
  function initLoc() {
    gsap.from('.loc__img', { scale: 1.18, ease: 'Ease', scrollTrigger: { trigger: '.loc', start: 'top bottom', end: 'bottom bottom', scrub: 0.25 } });
    gsap.fromTo('.loc__haze', { yPercent: 0, opacity: 1 }, { yPercent: -60, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.loc', start: 'top 60%', end: 'top -20%', scrub: 0.4 } });
  }

  /* ---------- 7. SLIDER UNITÀ ---------- */
  function initUnits() {
    const root = $('[data-slider]');
    const imgs = $$('.units__img', root);
    const names = $$('.units__n', root);
    const cur = $('[data-u-cur]', root);
    const fill = $('[data-u-fill]', root);
    const N = imgs.length;
    let i = 0;
    let busy = false;
    gsap.set(fill, { scaleX: 1 / N });
    names.forEach((n, k) => k && A.h(n, 'initial'));
    A.h(names[0], 'initial');
    ScrollTrigger.create({ trigger: root, start: 'top 70%', once: true, onEnter: () => A.h(names[0], 'reveal', 0.1) });

    function go(n, dir) {
      if (busy) return;
      busy = true;
      n = (n + N) % N;
      A.h(names[i], 'hide', 0);
      const old = names[i];
      gsap.delayedCall(D.s + 0.05, () => old.classList.remove('is-on'));
      names[n].classList.add('is-on');
      A.h(names[n], 'reveal', D.s * 0.6);
      slideSwap(imgs[i], imgs[n], dir);
      i = n;
      cur.textContent = String(n + 1).padStart(2, '0');
      gsap.to(fill, { scaleX: (n + 1) / N, duration: D.m, ease: 'InOut' });
      gsap.delayedCall(D.l * 0.8, () => { busy = false; });
    }
    $('[data-next]', root).addEventListener('click', () => go(i + 1, 1));
    $('[data-prev]', root).addEventListener('click', () => go(i - 1, -1));
    // swipe su touch e trascinamento col mouse
    let sx = null;
    const media = $('.units__media', root);
    media.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    window.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') go(i + 1, 1);
      if (e.key === 'ArrowLeft') go(i - 1, -1);
    });
  }

  /* ---------- 9. PISCINE ---------- */
  function initAmen() {
    const area = $('.amen-area');
    const imgs = $$('.amen__img');
    const tabs = $$('.amen__tabs li');
    let idx = 0;
    A.p($('.amen__b .h6'), 'initial');
    A.p($('.amen__b .lab'), 'initial');
    ScrollTrigger.create({ trigger: area, start: 'top 60%', once: true, onEnter: () => { A.p($('.amen__b .lab'), 'reveal', 0); A.p($('.amen__b .h6'), 'reveal', 0.15); } });
    ScrollTrigger.create({
      trigger: area, start: 'top top', end: 'bottom bottom',
      onUpdate: (s) => {
        const n = Math.min(imgs.length - 1, Math.floor((s.progress / 0.62) * imgs.length));
        if (n === idx) return;
        const dir = n > idx ? 1 : -1;
        const from = imgs[idx];
        const to = imgs[n];
        to.classList.add('is-on');
        gsap.set(to, { zIndex: 2 });
        gsap.set(from, { zIndex: 1 });
        gsap.fromTo(to, { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: D.l, ease: 'InOut', overwrite: true, onComplete: () => { from.classList.remove('is-on'); } });
        gsap.fromTo(to.firstElementChild, { scale: 1.3, yPercent: 10 * dir }, { scale: 1, yPercent: 0, duration: D.l, ease: 'InOut', overwrite: true });
        tabs[idx].classList.remove('is-on');
        tabs[n].classList.add('is-on');
        idx = n;
      },
    });
    gsap.timeline({ scrollTrigger: { trigger: area, start: '55% top', end: 'bottom bottom', scrub: true } })
      .fromTo('.amen__cms', { scale: 1 }, { scale: 2, ease: 'In' })
      .fromTo('.amen', { opacity: 1 }, { opacity: 0, ease: 'In' }, '<');
  }

  /* ---------- 11. GIARDINI: due finestre che si fondono ---------- */
  function initGarden() {
    const area = $('.garden-area');
    const intro = $('.garden__intro');
    const L = $('.garden__l');
    const R = $('.garden__r');
    const w = $('.garden__w');
    const img = $('.garden__img');
    const poly = (x1, y1, x2, y2) => `polygon(0% 0%, 0% 100%, ${x1}% 100%, ${x1}% ${y1}%, ${x2}% ${y1}%, ${x2}% ${y2}%, ${x1}% ${y2}%, ${x1}% 100%, 100% 100%, 100% 0%)`;
    const h = $('[data-gtx="h"]');
    const p = $('[data-gtx="p"]');
    A.h(h, 'initial');
    A.p(p, 'initial');
    const mm = gsap.matchMedia();
    mm.add(`(min-width: ${BP}px)`, () => {
      gsap.set(L, { right: '50%' });
      gsap.set(R, { left: '50%' });
      gsap.timeline({ scrollTrigger: { trigger: area, start: 'top bottom', end: '45% bottom', scrub: true } })
        .fromTo(L, { clipPath: poly(16, 34, 94, 96) }, { clipPath: poly(16, 14, 94, 86), ease: 'none', duration: 0.5 })
        .fromTo(R, { clipPath: poly(6, 4, 84, 66) }, { clipPath: poly(6, 14, 84, 86), ease: 'none', duration: 0.5 }, '<')
        .to(L, { clipPath: poly(16, 14, 100, 86), ease: 'none', duration: 0.1 })
        .to(R, { clipPath: poly(0, 14, 84, 86), ease: 'none', duration: 0.1 }, '<')
        .fromTo(intro, { scale: 1 }, { scale: 2.1, ease: 'InOut', duration: 0.4 })
        .fromTo(w, { scale: 0.8, transformOrigin: 'center top' }, { scale: 1, ease: 'InOut', duration: 0.4 }, '<');
      return () => { gsap.set([L, R], { clearProps: 'all' }); };
    });
    mm.add(`(max-width: ${BP - 1}px)`, () => {
      gsap.set(intro, { display: 'none' });
      gsap.fromTo(w, { clipPath: 'inset(12% 10% 12% 10%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: area, start: 'top bottom', end: '35% bottom', scrub: true } });
      return () => gsap.set(intro, { clearProps: 'display' });
    });
    ScrollTrigger.create({
      trigger: area, start: '42% bottom',
      onEnter: () => { A.h(h, 'reveal', 0); A.p(p, 'reveal', D.s); },
      onLeaveBack: () => { A.h(h, 'hide', 0); A.p(p, 'hide', 0); },
    });
    gsap.to(img, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: area, start: '55% bottom', end: 'bottom top', scrub: true } });
  }

  function fitText() {
    $$('[data-fit]').forEach((el) => {
      el.style.fontSize = '100px';
      el.style.width = 'max-content';
      const W = el.parentElement.clientWidth * 0.985;
      const r = el.offsetWidth;
      el.style.width = '';
      el.style.fontSize = `${100 * (W / r)}px`;
    });
  }

  /* ---------- 12. TOOLTIP che seguono il cursore ---------- */
  function initTips() {
    const tip = $('.tip');
    if (!tip || !window.matchMedia('(hover: hover)').matches) return;
    const xTo = gsap.quickTo(tip, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(tip, 'y', { duration: 0.5, ease: 'power3' });
    $$('[data-tip]').forEach((li) => {
      li.addEventListener('mouseenter', (e) => { tip.textContent = li.dataset.tip; gsap.set(tip, { x: e.clientX + 18, y: e.clientY + 18 }); gsap.to(tip, { opacity: 1, scale: 1, duration: 0.4, ease: 'Out' }); });
      li.addEventListener('mouseleave', () => gsap.to(tip, { opacity: 0, scale: 0.9, duration: 0.3, ease: 'In' }));
      li.addEventListener('mousemove', (e) => { xTo(e.clientX + 18); yTo(e.clientY + 18); });
    });
    // con lo scroll il cursore resta fermo ma la voce scorre via: il tooltip si chiude
    lenis.on('scroll', () => { if (gsap.getProperty(tip, 'opacity') > 0) gsap.to(tip, { opacity: 0, scale: 0.9, duration: 0.25, overwrite: true }); });
  }

  /* ---------- 13-14. CTA che si chiude sul footer ---------- */
  function initFooter() {
    const foot = $('.foot');
    const clip = $('[data-footer-clip]');
    const ft = { h: $$('[data-ft="h"]'), p: $$('[data-ft="p"]'), ctn: $$('[data-ft="ctn"]') };
    A.h(ft.h, 'initial'); A.p(ft.p, 'initial'); A.ctn(ft.ctn, 'initial');
    const target = isDesk() ? 'inset(8% 22% 8% 22%)' : 'inset(6% 18% 6% 18%)';
    gsap.timeline({
      scrollTrigger: {
        trigger: foot, start: 'top 30%', end: 'bottom bottom', scrub: 0.5,
        onEnter: () => { A.h(ft.h, 'reveal', 0.1); A.p(ft.p, 'reveal', 0.1); A.ctn(ft.ctn, 'reveal', 0.1); },
        onLeaveBack: () => { A.h(ft.h, 'hide', 0); A.p(ft.p, 'hide', 0); A.ctn(ft.ctn, 'hide', 0); },
      },
    })
      .fromTo(clip, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: target, ease: 'none' }, 0)
      .fromTo(clip, { y: 0 }, { y: () => -window.innerHeight * 0.62, ease: 'In' }, 0)
      .fromTo('.foot__s', { opacity: 0, scale: 0.75 }, { opacity: 1, scale: 1, ease: 'none' }, 0);
    gsap.fromTo('.cta__img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'top top', scrub: true } });
  }

  /* ---------- menu a tutto schermo ---------- */
  function initMenu() {
    const btn = $('[data-menu-btn]');
    const menu = $('#menu');
    const bg = $('.menu__bg', menu);
    const links = $$('.menu__list a', menu);
    let open = false;
    const tl = gsap.timeline({ paused: true })
      .set(menu, { visibility: 'visible' })
      .fromTo(bg, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: D.m, ease: 'InOut' })
      .fromTo(links, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: D.m, stagger: 0.05, ease: 'Out' }, '-=0.3')
      .fromTo('.menu__foot', { opacity: 0 }, { opacity: 1, duration: D.s }, '<');
    const set = (v) => {
      open = v;
      btn.setAttribute('aria-expanded', String(v));
      menu.setAttribute('aria-hidden', String(!v));
      document.body.classList.toggle('menu-open', v);
      $('.hdr').classList.toggle('is-menu', v);
      if (v) { lock(); $('.hdr').classList.remove('on-light'); tl.timeScale(1).play(); } else { unlock(); tl.timeScale(1.6).reverse(); ScrollTrigger.refresh(); }
    };
    btn.addEventListener('click', () => set(!open));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) set(false); });
    links.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const t = $(a.getAttribute('href'));
      set(false);
      gsap.delayedCall(0.3, () => lenis.scrollTo(t, { duration: 1.6 }));
    }));
  }

  /* ---------- ancore interne ---------- */
  function initAnchors() {
    $$('a[href^="#"]:not([data-menu-link])').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const t = id === '#top' ? 0 : $(id);
      if (t === null) return;
      e.preventDefault();
      lenis.scrollTo(t, { duration: 1.8 });
    }));
  }

  /* ---------- magnetismo ---------- */
  function initMagnetic() {
    if (!window.matchMedia('(hover: hover)').matches) return;
    $$('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.3);
        yTo((e.clientY - r.top - r.height / 2) * 0.3);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- PRELOADER ---------- */
  function waitImg(img) {
    return new Promise((res) => {
      if (!img || (img.complete && img.naturalWidth)) return res();
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
    });
  }

  async function preloader() {
    const pre = $('[data-pre]');
    const heroImg = $('.hero__img');
    if (reduce) { pre.remove(); unlock(); return; }
    lock();
    window.scrollTo(0, 0);
    const desk = isDesk();
    const w0 = desk ? '24vw' : '44vw';
    const w1 = desk ? '36vw' : '60vw';
    gsap.set(heroImg, { scale: desk ? 0.75 : 1.15, transformOrigin: 'center top' });
    const parts = { a: $$('[data-r="a"]', pre), h: $$('[data-r="h"]', pre), p: $$('[data-r="p"]', pre), ctn: $$('[data-r="ctn"]', pre) };
    Object.entries(parts).forEach(([k, els]) => A[k](els, 'initial'));
    await (document.fonts ? document.fonts.ready : Promise.resolve());
    gsap.set(pre, { '--arch-w': w0, '--arch-y': '104vh' });
    A.a(parts.a, 'reveal', 0.1);
    A.h(parts.h, 'reveal', 0.1);
    A.p(parts.p, 'reveal', 0.3);
    A.ctn(parts.ctn, 'reveal', 0.6);
    pre.classList.add('is-decor');
    const bar = $('.pre__progress i', pre);
    const load = gsap.fromTo(bar, { yPercent: -100 }, { yPercent: 0, duration: 3.2, ease: 'load' });
    await Promise.all([waitImg(heroImg), load.then()]);
    // i testi si ritirano, l'arco sale e si apre sull'hero
    A.a(parts.a, 'hide', 0); A.h(parts.h, 'hide', 0); A.p(parts.p, 'hide', 0); A.ctn(parts.ctn, 'hide', 0);
    gsap.to('.pre__progress, .pre__top', { opacity: 0, duration: D.s });
    return new Promise((res) => {
      gsap.timeline({ delay: 0.25, onComplete: () => { pre.remove(); unlock(); res(); } })
        .to(pre, { '--arch-w': w1, '--arch-y': '15vh', duration: D.l * 1.25, ease: 'InOut' })
        .to(pre, { '--arch-w': '125vw', '--arch-y': '-100vh', duration: D.l * 2, ease: 'diveIn' }, '<90%')
        .to(heroImg, { scale: 1, duration: D.l * 1.25, ease: 'InOut' }, '<')
        .fromTo('.hero__s .d1, .hero__s .script', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: D.l, stagger: 0.08, ease: 'Out' }, '<0.15')
        .fromTo(['.hero__tabs', '.hero__b', '.hdr', '.sbar', '.sdown'], { opacity: 0 }, { opacity: 1, duration: D.l, ease: 'Out' }, '<0.3');
    });
  }

  /* ---------- avvio ---------- */
  function init() {
    document.documentElement.classList.add('is-ready');
    fitText();
    initHero();
    initIntro();
    initReasons();
    initParallax();
    initQuote();
    initHScroll();
    initLoc();
    initUnits();
    initAmen();
    initGarden();
    initTips();
    initFooter();
    initScrollReveals();
    initTheme();
    initScrollBar();
    initMenu();
    initAnchors();
    initMagnetic();
    ScrollTrigger.refresh();
  }

  let rz;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { fitText(); ScrollTrigger.refresh(); }, 120);
  });

  // le righe dei paragrafi si misurano a font caricati
  const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  lock();
  fontsReady.then(() => { init(); preloader(); });
})();
