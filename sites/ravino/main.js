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

  // cambio di immagine con una tenda di colore che attraversa la foto
  function wipeSwap(wipe, from, to, dir, color) {
    const o = dir > 0 ? 'left' : 'right';
    const e = dir > 0 ? 'right' : 'left';
    gsap.timeline()
      .set(wipe, { background: color, transformOrigin: `${o} center` })
      .fromTo(wipe, { scaleX: 0 }, { scaleX: 1, duration: D.m * 0.8, ease: 'InOut' })
      .add(() => { if (from) { from.classList.remove('is-on'); gsap.set(from, { clipPath: 'inset(100% 0% 0% 0%)' }); } to.classList.add('is-on'); gsap.set(to, { clipPath: 'inset(0% 0% 0% 0%)' }); })
      .fromTo(to.firstElementChild, { scale: 1.25, xPercent: 8 * dir }, { scale: 1, xPercent: 0, duration: D.l, ease: 'Out' })
      .set(wipe, { transformOrigin: `${e} center` }, '<')
      .to(wipe, { scaleX: 0, duration: D.m * 0.8, ease: 'InOut' }, '<');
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

  /* ---------- colore dei capitoli: lo sfondo si trasforma con lo scroll ---------- */
  const PAL = { dark: '#15372c', sky: '#c6dbe0', salvia: '#cfdacb', sabbia: '#ece2cf', cipria: '#ecd7d1', glicine: '#dcd7e8', burro: '#f0e6c2', cream: '#f3f1e9' };
  const INK = { dark: '#13211c', light: '#f3f1e9' };
  // [sezione, frazione dello scroll interno (0 = quando la sezione arriva), colore, testo]
  // tutti pastello della stessa gradazione: il cambio si sente ma non stacca
  const STOPS = [
    ['.hero-area', 0, 'dark', 'light'],
    ['.intro', 0, 'sky', 'dark'],
    ['.reasons', 0.02, 'salvia', 'dark'],
    ['.reasons', 0.3, 'sky', 'dark'],
    ['.reasons', 0.56, 'cipria', 'dark'],
    ['.quote', 0, 'dark', 'light'],
    ['.hscroll', 0, 'cream', 'dark'],
    ['.hscroll', 0.24, 'burro', 'dark'],
    ['.hscroll', 0.66, 'sabbia', 'dark'],
    ['.units', 0, 'sky', 'dark'],
    ['.space', 0, 'cream', 'dark'],
    ['.garden-area', 0, 'salvia', 'dark'],
    ['.other', 0, 'glicine', 'dark'],
  ];
  function initPaint() {
    const root = document.documentElement.style;
    let pts = [];
    const measure = () => {
      const vh = window.innerHeight;
      pts = STOPS.map(([sel, at, col, ink]) => {
        const el = $(sel);
        const top = el.getBoundingClientRect().top + window.scrollY;
        const full = at ? top + at * (el.offsetHeight - vh) : top - 0.1 * vh;
        return { full, from: full - (at ? 0.3 : 0.55) * vh, col: PAL[col], ink: INK[ink] };
      });
    };
    const paint = (y) => {
      let k = 0;
      while (k < pts.length - 1 && y >= pts[k + 1].from) k++;
      const a = pts[k];
      const b = pts[k + 1];
      let col = a.col;
      let ink = a.ink;
      // dentro la finestra di passaggio: due colori fusi
      if (k > 0 && y < a.full) {
        const prev = pts[k - 1];
        const t = gsap.utils.clamp(0, 1, (y - a.from) / (a.full - a.from));
        col = gsap.utils.interpolate(prev.col, a.col, t);
        ink = gsap.utils.interpolate(prev.ink, a.ink, t);
      }
      if (b === undefined || y < b.from) {
        root.setProperty('--paint', col);
        root.setProperty('--ink', ink);
      }
    };
    ScrollTrigger.addEventListener('refresh', () => { measure(); paint(window.scrollY); });
    measure();
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => paint(window.scrollY) });
    paint(window.scrollY);
  }

  /* ---------- tema del chrome fisso (header, capitolo) ---------- */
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

  /* ---------- indicatore di capitolo ---------- */
  function initChapters() {
    const n = $('[data-chap-n]');
    const t = $('[data-chap-t]');
    const f = $('[data-chap-fill]');
    const secs = $$('[data-chap]');
    let cur = -1;
    const show = (i) => {
      if (i === cur) return;
      const dir = i > cur ? 1 : -1;
      cur = i;
      n.textContent = String(i + 1).padStart(2, '0');
      gsap.timeline()
        .to(t, { yPercent: -110 * dir, duration: D.s, ease: 'In', overwrite: true })
        .add(() => { t.textContent = secs[i].dataset.chap; })
        .fromTo(t, { yPercent: 110 * dir }, { yPercent: 0, duration: D.m, ease: 'Out' });
    };
    secs.forEach((s, i) => ScrollTrigger.create({
      trigger: s, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => { if (self.isActive) show(i); },
    }));
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { f.style.transform = `scaleX(${s.progress})`; } });
    gsap.to('.chap', { opacity: 0, scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'center bottom', scrub: true } });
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
      const ch = $$('.hero__logo .d1').flatMap((el) => splitChars(el));
      gsap.timeline({ scrollTrigger: { trigger: area, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
        // le lettere del nome si disperdono come foglie (effetto "word scatter")
        .to(ch, { yPercent: () => gsap.utils.random(-160, 60), xPercent: () => gsap.utils.random(-60, 60), rotate: () => gsap.utils.random(-35, 35), opacity: 0, ease: 'In', duration: 0.32, stagger: { each: 0.012, from: 'random' } }, 0.02)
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

  /* ---------- 2. MARQUEE "TRE RAGIONI" + pannelli che si aprono ---------- */
  function initIntro() {
    const rows = $$('.mq__row');
    rows.forEach((r, i) => {
      const dist = () => r.scrollWidth - window.innerWidth;
      gsap.fromTo(r, { x: () => (i ? -dist() : 0) }, {
        x: () => (i ? 0 : -dist() * 0.75), ease: 'none',
        scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: 0.4, invalidateOnRefresh: true },
      });
    });
    // il pannello sale stretto e con gli angoli tondi, poi si allarga a tutto schermo
    $$('.panel').forEach((p) => {
      gsap.fromTo(p, { clipPath: `inset(0% ${isDesk() ? 7 : 4}% 0% ${isDesk() ? 7 : 4}% round ${isDesk() ? 60 : 30}px)` }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: p, start: 'top bottom', end: 'top 15%', scrub: 0.4 },
      });
    });
  }

  /* ---------- 3. TRE RAGIONI ----------
     Le foto cambiano legate allo scroll (scrub): tornando indietro si torna indietro, senza
     animazioni a tempo che si accavallano. I tre tastini portano al centro di ogni ragione. */
  function initReasons() {
    const sec = $('.reasons');
    const titles = $$('.reasons__t');
    const imgs = $$('.reasons__img');
    const txs = $$('.reasons__tx');
    const btns = $$('[data-rsn]');
    const media = $('.reasons__media');
    const AT = [0.08, 0.41, 0.72];            // punto dello scroll in cui ogni ragione è a fuoco
    const which = (p) => (p < 0.25 ? 0 : p < 0.57 ? 1 : 2);
    let idx = 0;
    let shown = false;

    titles.forEach((t) => A.h(t, 'initial'));
    txs.forEach((t) => A.p($$('p', t), 'initial'));
    const setIdx = (n, first) => {
      if (n === idx && !first) return;
      if (!first) {
        A.h(titles[idx], 'hide', 0);
        A.p($$('p', txs[idx]), 'hide', 0);
        const pt = titles[idx];
        const px = txs[idx];
        gsap.delayedCall(D.s + 0.05, () => { if (pt !== titles[idx]) pt.classList.remove('is-on'); if (px !== txs[idx]) px.classList.remove('is-on'); });
      }
      idx = n;
      titles[n].classList.add('is-on');
      txs[n].classList.add('is-on');
      A.h(titles[n], 'reveal', first ? 0 : D.s * 0.7);
      A.p($$('p', txs[n]), 'reveal', first ? 0.2 : D.s);
      btns.forEach((b, k) => b.classList.toggle('is-on', k === n));
    };

    imgs.forEach((im, k) => gsap.set(im, { zIndex: k + 1, clipPath: k ? 'circle(0% at 50% 50%)' : 'circle(80% at 50% 50%)' }));
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true,
        onUpdate: (s) => { if (shown) setIdx(which(s.progress)); },
      },
    });
    [[1, 0.18], [2, 0.5]].forEach(([k, at]) => {
      tl.fromTo(imgs[k], { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(80% at 50% 50%)', ease: 'InOut', duration: 0.14 }, at)
        .fromTo(imgs[k].firstElementChild, { scale: 1.35 }, { scale: 1, ease: 'none', duration: 0.14 }, at)
        .fromTo(imgs[k - 1].firstElementChild, { scale: 1 }, { scale: 1.12, ease: 'none', duration: 0.14 }, at);
    });
    // in fondo la finestra ovale si allarga a tutto schermo
    tl.fromTo(media, { width: () => (isDesk() ? 400 : 250) * (window.innerWidth / (isDesk() ? 1440 : 390)), height: () => window.innerHeight * (isDesk() ? 0.62 : 0.34), top: isDesk() ? '57%' : '45%', borderRadius: '50%' },
      { width: () => window.innerWidth, height: () => window.innerHeight, top: '50%', borderRadius: '0%', ease: 'InOut', duration: 0.2 }, 0.8)
      .to(['.reasons__titles', '.reasons__texts', '.rsn'], { opacity: 0, duration: 0.06 }, 0.8)
      .to({}, { duration: 0 }, 1);

    ScrollTrigger.create({
      trigger: sec, start: 'top 75%', once: true,
      onEnter: () => {
        shown = true;
        const st = tl.scrollTrigger;
        setIdx(which(st ? st.progress : 0), true);
      },
    });
    btns.forEach((b, k) => b.addEventListener('click', () => {
      const top = sec.getBoundingClientRect().top + window.scrollY;
      lenis.scrollTo(top + AT[k] * (sec.offsetHeight - window.innerHeight), { duration: 1.4 });
    }));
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

  /* ---------- 4. CITAZIONE: le parole si accendono una a una (paragraph highlight) ---------- */
  function initQuote() {
    const q = $('[data-words]');
    const words = q.textContent.trim().split(/\s+/);
    q.setAttribute('aria-label', q.textContent.trim());
    q.innerHTML = words.map((w) => `<span class="qw" aria-hidden="true">${w}</span>`).join(' ');
    gsap.to($$('.qw', q), { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.quote', start: 'top 55%', end: 'bottom 75%', scrub: 0.5 } });
    gsap.from('.quote__ico', { opacity: 0, y: 30, rotate: -20, duration: D.l, ease: 'Out', scrollTrigger: { trigger: '.quote__s', start: 'top 90%', once: true } });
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
    // rotta: la linea si riempie con lo scroll, il simbolo viaggia e le tappe si accendono al passaggio
    const drawRoute = (tween) => {
      const fill = $('.route__fill');
      const boat = $('.route__boat');
      const track = $('.route__track');
      const stops = $$('.route__stops li');
      const xs = stops.map((li) => parseFloat(li.style.getPropertyValue('--x')) / 100);
      const vert = !tween;
      const o = { p: 0 };
      const draw = () => {
        const p = o.p;
        if (vert) gsap.set(fill, { scaleY: p }); else gsap.set(fill, { scaleX: p });
        if (vert) gsap.set(boat, { y: p * track.offsetHeight, x: 0 }); else gsap.set(boat, { x: p * track.offsetWidth, y: 0 });
        stops.forEach((li, k) => li.classList.toggle('is-on', p >= xs[k] - 0.01));
      };
      gsap.to(o, {
        p: 1, ease: 'none', onUpdate: draw,
        scrollTrigger: { trigger: '.route', containerAnimation: tween || undefined, start: tween ? 'left 90%' : 'top 80%', end: tween ? 'right 60%' : 'bottom 45%', scrub: 0.4 },
      });
      draw();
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
    const wipe = document.createElement('div');
    wipe.className = 'units__wipe';
    $('.units__media', root).appendChild(wipe);
    const COLS = [PAL.cipria, PAL.burro, PAL.salvia, PAL.glicine, PAL.sabbia];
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
      wipeSwap(wipe, imgs[i], imgs[n], dir, COLS[n]);
      i = n;
      cur.textContent = String(n + 1).padStart(2, '0');
      gsap.to(fill, { scaleX: (n + 1) / N, duration: D.m, ease: 'InOut' });
      gsap.delayedCall(D.l * 1.4, () => { busy = false; });
    }
    $('[data-next]', root).addEventListener('click', () => go(i + 1, 1));
    $('[data-prev]', root).addEventListener('click', () => go(i - 1, -1));
    // swipe orizzontale: conta solo un gesto nato e finito sulla foto, più orizzontale che verticale.
    // Se il browser prende il gesto per scrollare (pointercancel) lo stato si azzera: niente cambi fantasma.
    const media = $('.units__media', root);
    let g = null;
    media.addEventListener('pointerdown', (e) => { if (e.isPrimary) g = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    const reset = () => { g = null; };
    media.addEventListener('pointercancel', reset);
    media.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') reset(); });
    media.addEventListener('pointerup', (e) => {
      if (!g || e.pointerId !== g.id) return reset();
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      reset();
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') go(i + 1, 1);
      if (e.key === 'ArrowLeft') go(i - 1, -1);
    });
  }

  /* ---------- 9. PISCINE ----------
     Le foto si alternano con un taglio obliquo che attraversa lo schermo, legato allo scroll.
     La sezione è lunga abbastanza da mostrare tutte e quattro le foto prima che arrivi il capitolo dopo. */
  function initAmen() {
    const area = $('.amen-area');
    const imgs = $$('.amen__img');
    const tabs = $$('.amen__tabs li');
    let idx = 0;
    A.p($('.amen__b .h6'), 'initial');
    A.p($('.amen__b .lab'), 'initial');
    ScrollTrigger.create({ trigger: area, start: 'top 60%', once: true, onEnter: () => { A.p($('.amen__b .lab'), 'reveal', 0); A.p($('.amen__b .h6'), 'reveal', 0.15); } });

    const cutAt = (a) => `polygon(${a}% 0%, 100% 0%, 100% 100%, ${a + 24}% 100%)`;
    imgs.forEach((im, k) => { im.classList.add('is-on'); gsap.set(im, { zIndex: k + 1, clipPath: cutAt(k ? 100 : -24) }); });
    const HOLD = 0.6;
    const CUT = 1;
    const END = 1.8;
    const TOTAL = HOLD + (imgs.length - 1) * (CUT + HOLD) + END;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: area, start: 'top top', end: 'bottom bottom', scrub: 0.6,
        onUpdate: (s) => {
          const T = s.progress * TOTAL;
          const n = Math.max(0, Math.min(imgs.length - 1, Math.floor((T - HOLD - CUT / 2) / (CUT + HOLD)) + 1));
          if (n === idx) return;
          tabs[idx].classList.remove('is-on');
          tabs[n].classList.add('is-on');
          idx = n;
        },
      },
    });
    let t = HOLD;
    imgs.slice(1).forEach((im, k) => {
      const o = { a: 100 };
      tl.to(o, { a: -24, ease: 'InOut', duration: CUT, onUpdate: () => gsap.set(im, { clipPath: cutAt(o.a) }) }, t)
        .fromTo(im.firstElementChild, { xPercent: 14, scale: 1.12 }, { xPercent: 0, scale: 1, ease: 'InOut', duration: CUT }, t)
        .fromTo(imgs[k].firstElementChild, { xPercent: 0 }, { xPercent: -10, ease: 'InOut', duration: CUT }, t);
      t += CUT + HOLD;
    });
    tl.fromTo('.amen__cms', { scale: 1 }, { scale: 1.25, ease: 'In', duration: END }, t)
      .fromTo('.amen', { opacity: 1 }, { opacity: 0, ease: 'In', duration: END }, t);
  }

  /* ---------- 11. GIARDINI: un cerchio si apre nel colore e diventa il parco ---------- */
  function initGarden() {
    const area = $('.garden-area');
    const w = $('.garden__w');
    const img = $('.garden__img');
    const h = $('[data-gtx="h"]');
    const p = $('[data-gtx="p"]');
    A.h(h, 'initial');
    A.p(p, 'initial');
    const r0 = isDesk() ? 9 : 22;
    gsap.timeline({ scrollTrigger: { trigger: area, start: 'top bottom', end: '48% bottom', scrub: true } })
      .fromTo(w, { clipPath: `circle(${r0}% at 50% 58%)` }, { clipPath: `circle(${r0 + 6}% at 50% 52%)`, ease: 'none', duration: 0.35 })
      .to(w, { clipPath: 'circle(80% at 50% 50%)', ease: 'InOut', duration: 0.65 })
      .fromTo(img, { scale: 1.5, rotate: -6 }, { scale: 1, rotate: 0, ease: 'InOut', duration: 1 }, 0)
      .fromTo('.garden__fit', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'Out', duration: 0.4 }, 0.6);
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

  /* ---------- 12. I LUOGHI: foto e testo del luogo ----------
     Con il mouse la scheda (foto + testo) segue il cursore; su touch la voce
     si apre e mostra la foto del luogo sotto il titolo. */
  function initTips() {
    const items = $$('.other__i');
    const tip = $('.tip');
    const tImg = $('.tip__img img');
    const tTx = $('.tip__t');
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let open = null;
    const toggle = (li, v) => {
      const more = $('.other__more', li);
      $('.other__b', li).setAttribute('aria-expanded', String(v));
      gsap.to(more, { height: v ? 'auto' : 0, duration: D.m, ease: 'InOut', onComplete: () => ScrollTrigger.refresh() });
      if (v) gsap.fromTo($('img', more), { scale: 1.2 }, { scale: 1, duration: D.l, ease: 'Out' });
    };
    items.forEach((li) => {
      $('.other__b', li).addEventListener('click', () => {
        if (hover) return; // su desktop basta passarci sopra
        if (open && open !== li) toggle(open, false);
        const v = open !== li;
        toggle(li, v);
        open = v ? li : null;
        // la voce aperta non deve finire sotto il logo dell'intestazione
        if (v) gsap.delayedCall(D.m + 0.05, () => { if (li.getBoundingClientRect().top < 90) lenis.scrollTo(li, { offset: -96, duration: 0.8 }); });
      });
    });
    if (!hover || !tip) return;
    items.forEach((li) => { new Image().src = li.dataset.img; }); // foto pronte al primo passaggio
    const xTo = gsap.quickTo(tip, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(tip, 'y', { duration: 0.5, ease: 'power3' });
    // la scheda resta sempre dentro lo schermo
    const place = (e) => [
      Math.min(e.clientX + 22, window.innerWidth - tip.offsetWidth - 16),
      Math.min(e.clientY + 22, window.innerHeight - tip.offsetHeight - 16),
    ];
    items.forEach((li) => {
      const btn = $('.other__b', li);
      btn.addEventListener('mouseenter', (e) => {
        tImg.src = li.dataset.img;
        tTx.textContent = li.dataset.tip;
        const [x, y] = place(e);
        gsap.set(tip, { x, y });
        gsap.to(tip, { opacity: 1, scale: 1, duration: 0.4, ease: 'Out', overwrite: true });
        gsap.fromTo(tImg, { scale: 1.25 }, { scale: 1, duration: 0.9, ease: 'Out' });
      });
      btn.addEventListener('mouseleave', () => gsap.to(tip, { opacity: 0, scale: 0.9, duration: 0.3, ease: 'In', overwrite: true }));
      btn.addEventListener('mousemove', (e) => { const [x, y] = place(e); xTo(x); yTo(y); });
    });
    // con lo scroll il cursore resta fermo ma la voce scorre via: la scheda si chiude
    lenis.on('scroll', () => { if (gsap.getProperty(tip, 'opacity') > 0) gsap.to(tip, { opacity: 0, scale: 0.9, duration: 0.25, overwrite: true }); });
  }

  /* ---------- 13-14. CTA che si chiude sul footer ---------- */
  function initFooter() {
    const foot = $('.foot');
    const clip = $('[data-footer-clip]');
    const ft = { h: $$('[data-ft="h"]'), p: $$('[data-ft="p"]'), ctn: $$('[data-ft="ctn"]') };
    A.h(ft.h, 'initial'); A.p(ft.p, 'initial'); A.ctn(ft.ctn, 'initial');
    const target = isDesk() ? 'inset(10% 24% 10% 24% round 24px)' : 'inset(8% 16% 8% 16% round 18px)';
    gsap.timeline({
      scrollTrigger: {
        trigger: foot, start: 'top 30%', end: 'bottom bottom', scrub: 0.5,
        onEnter: () => { A.h(ft.h, 'reveal', 0.1); A.p(ft.p, 'reveal', 0.1); A.ctn(ft.ctn, 'reveal', 0.1); },
        onLeaveBack: () => { A.h(ft.h, 'hide', 0); A.p(ft.p, 'hide', 0); A.ctn(ft.ctn, 'hide', 0); },
      },
    })
      .fromTo(clip, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: target, ease: 'none' }, 0)
      .fromTo(clip, { y: 0, rotate: 0 }, { y: () => -window.innerHeight * (isDesk() ? 0.62 : 0.7), rotate: -4, ease: 'In' }, 0)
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
      .fromTo(bg, { clipPath: 'circle(0% at 100% 0%)' }, { clipPath: 'circle(150% at 100% 0%)', duration: D.l, ease: 'InOut' })
      .fromTo(links, { yPercent: 110, rotate: 4, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: D.m, stagger: 0.06, ease: 'Out' }, '-=0.5')
      .fromTo('.menu__foot', { opacity: 0 }, { opacity: 1, duration: D.s }, '<');
    const set = (v) => {
      open = v;
      btn.setAttribute('aria-expanded', String(v));
      menu.setAttribute('aria-hidden', String(!v));
      document.body.classList.toggle('menu-open', v);
      $('.hdr').classList.toggle('is-menu', v);
      if (v) { lock(); tl.timeScale(1).play(); } else { unlock(); tl.timeScale(1.6).reverse(); ScrollTrigger.refresh(); }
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
    gsap.set(heroImg, { scale: desk ? 1.3 : 1.25, transformOrigin: 'center center' });
    const parts = { a: $$('[data-r="a"]', pre), h: $$('[data-r="h"]', pre), p: $$('[data-r="p"]', pre), ctn: $$('[data-r="ctn"]', pre) };
    Object.entries(parts).forEach(([k, els]) => A[k](els, 'initial'));
    await (document.fonts ? document.fonts.ready : Promise.resolve());
    A.a(parts.a, 'reveal', 0.1);
    A.h(parts.h, 'reveal', 0.1);
    A.p(parts.p, 'reveal', 0.3);
    A.ctn(parts.ctn, 'reveal', 0.6);
    pre.classList.add('is-decor');
    const bar = $('.pre__progress i', pre);
    const load = gsap.fromTo(bar, { yPercent: -100 }, { yPercent: 0, duration: 3.2, ease: 'load' });
    await Promise.all([waitImg(heroImg), load.then()]);
    // i testi si ritirano, le persiane colorate salgono una dopo l'altra e poi si riaprono sull'hero
    A.a(parts.a, 'hide', 0); A.h(parts.h, 'hide', 0); A.p(parts.p, 'hide', 0); A.ctn(parts.ctn, 'hide', 0);
    gsap.to('.pre__progress, .pre__top', { opacity: 0, duration: D.s });
    const bands = $$('.pre__bands i', pre);
    return new Promise((res) => {
      gsap.timeline({ delay: 0.3, onComplete: () => { pre.remove(); unlock(); res(); } })
        .to(bands, { scaleY: 1, duration: D.m, stagger: 0.07, ease: 'InOut' })
        .set('.pre__bg, .pre__ctn', { autoAlpha: 0 })
        .set(bands, { transformOrigin: 'top' })
        .to(bands, { scaleY: 0, duration: D.l, stagger: { each: 0.08, from: 'end' }, ease: 'diveIn' }, '+=0.12')
        .to(heroImg, { scale: 1, duration: D.l * 1.6, ease: 'Out' }, '<')
        .fromTo('.hero__s .d1, .hero__s .script', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: D.l, stagger: 0.1, ease: 'Out' }, '<0.25')
        .fromTo(['.hero__tabs', '.hero__b', '.hdr', '.chap'], { opacity: 0 }, { opacity: 1, duration: D.l, ease: 'Out' }, '<0.3');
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
    initChapters();
    initPaint();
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
