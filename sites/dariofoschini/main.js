(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || !window.ScrollTrigger || reduce) {
    document.documentElement.classList.add('no-scrub');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Hero: entrata
  const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
  intro
    .from('.hero__glow', { scale: .5, opacity: 0, duration: 1.8 }, 0)
    .from('.hero__word-line', { xPercent: 18, opacity: 0, duration: 1.8 }, 0)
    .from('.hero__person', { y: 120, opacity: 0, duration: 1.4 }, .15)
    .from('.hero__rings', { scale: .4, opacity: 0, duration: 1.6 }, .2)
    .from('.hero__title .line > span', { yPercent: 105, duration: 1.1, stagger: .12 }, .35)
    .from(['.hero__roles', '.hero__lead', '.hero__actions'], { y: 24, opacity: 0, duration: .9, stagger: .1 }, .6)
    .from('.hero__float--badge', { x: 40, opacity: 0, duration: .9 }, 1)
    .from('.hero__float--polaroid', { y: 60, rotate: -20, opacity: 0, duration: 1 }, 1.1);

  // Hero: parallax allo scroll (profondità a strati)
  const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero__word', { xPercent: -22, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__person', { yPercent: 10, scale: 1.04, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__rings', { scale: 1.5, opacity: 0, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__text', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { ...heroST, end: '70% top' } });
  gsap.to('.hero__float--polaroid', { y: -160, rotate: 6, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__float--badge', { y: -90, ease: 'none', scrollTrigger: heroST });

  // Hero: parallax col puntatore (solo dispositivi con mouse)
  if (window.matchMedia('(pointer: fine)').matches) {
    const layers = [
      ['.hero__word', 18], ['.hero__rings', -14], ['.hero__figure', -8],
      ['.hero__float--badge', -26], ['.hero__float--polaroid', 30]
    ].map(([sel, d]) => ({ x: gsap.quickTo(sel, 'x', { duration: .9, ease: 'power3' }), y: gsap.quickTo(sel, 'y', { duration: .9, ease: 'power3' }), d }));
    document.querySelector('.hero').addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - .5, ny = e.clientY / window.innerHeight - .5;
      layers.forEach((l) => { l.x(nx * l.d); l.y(ny * l.d * .6); });
    });
  }

  // Hero: cristalli di brina che salgono come respiro nel freddo
  const cvs = document.querySelector('.hero__frost');
  if (cvs) {
    const ctx = cvs.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, flakes = [], visible = true;
    const count = () => (window.innerWidth < 700 ? 45 : 110);
    const spawn = (anyY) => ({
      x: Math.random() * w, y: anyY ? Math.random() * h : h + 10,
      r: (Math.random() * 1.6 + .4) * dpr, s: (Math.random() * .35 + .12) * dpr,
      drift: Math.random() * Math.PI * 2, a: Math.random() * .5 + .2
    });
    const resize = () => {
      w = cvs.width = cvs.offsetWidth * dpr; h = cvs.height = cvs.offsetHeight * dpr;
      flakes = Array.from({ length: count() }, () => spawn(true));
    };
    resize();
    window.addEventListener('resize', resize);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(cvs);
    gsap.ticker.add(() => {
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y -= f.s; f.drift += .01; f.x += Math.sin(f.drift) * .25 * dpr;
        if (f.y < -10) Object.assign(f, spawn(false));
        ctx.globalAlpha = f.a * Math.min(1, f.y / (h * .35));
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fillStyle = '#d9eef5'; ctx.fill();
      }
    });
  }

  // Reveal generico
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 36, opacity: 0, duration: .9, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // Foto: leggero parallax della polaroid
  gsap.to(['.about__polaroid', '.about__photos figcaption'], {
    y: -40, rotate: 7, ease: 'none',
    scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  // Metodo: sezione pinned con i tre pilastri (solo desktop)
  const mm = gsap.matchMedia();
  mm.add('(min-width: 961px)', () => {
    const method = document.querySelector('.method');
    method.classList.add('js-pin');
    const pillars = gsap.utils.toArray('.pillar');
    gsap.set(pillars, { autoAlpha: 0, y: 50 });
    gsap.set(pillars[0], { autoAlpha: 1, y: 0 });

    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.method__pin', start: 'top top', end: '+=180%', pin: true, scrub: .6, refreshPriority: 1 }
    });
    tl.to('.method__progress span', { scaleX: 1 / 3, duration: 1, ease: 'none' })
      .to(pillars[0], { autoAlpha: 0, y: -50, duration: .5 })
      .to(pillars[1], { autoAlpha: 1, y: 0, duration: .5 }, '<.2')
      .to('.method__progress span', { scaleX: 2 / 3, duration: 1, ease: 'none' })
      .to(pillars[1], { autoAlpha: 0, y: -50, duration: .5 })
      .to(pillars[2], { autoAlpha: 1, y: 0, duration: .5 }, '<.2')
      .to('.method__progress span', { scaleX: 1, duration: 1, ease: 'none' });

    return () => { method.classList.remove('js-pin'); gsap.set(pillars, { clearProps: 'all' }); };
  });

  // Metodo: il video del respiro gira solo quando è a schermo
  const breath = document.querySelector('.method__video');
  if (breath) {
    ScrollTrigger.create({
      trigger: '.method', start: 'top 90%', end: 'bottom top',
      onToggle: (self) => {
        if (self.isActive) { breath.preload = 'auto'; breath.play().catch(() => {}); } else breath.pause();
      }
    });
  }

  // Il freddo: il video del bagno nel ghiaccio segue lo scroll
  const ice = document.querySelector('.ice');
  const video = ice && ice.querySelector('.ice__video');
  if (ice && video) {
    const steps = gsap.utils.toArray('.ice__step');
    const temp = ice.querySelector('.ice__temp-n');
    const state = { t: 0, deg: 18 };

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: ice, start: 'top top', end: 'bottom bottom', scrub: .5 }
    });
    // il video occupa tutta la timeline (durata 10 unità)
    tl.to(state, { t: 1, duration: 10 }, 0)
      .to(state, { deg: 2, duration: 8, onUpdate: () => { temp.textContent = Math.round(state.deg); } }, 1)
      .to('.ice__bar span', { scaleX: 1, duration: 10 }, 0);
    // didascalie: entrano e escono a turno, l'ultima resta
    const slots = [[0, 2.2], [2.4, 4.8], [5, 7.4], [7.6, 10]];
    steps.forEach((el, i) => {
      const [from, to] = slots[i];
      tl.fromTo(el, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'power2.out' }, from);
      if (i < steps.length - 1) tl.to(el, { autoAlpha: 0, y: -40, duration: .5, ease: 'power2.in' }, to - .5);
    });

    let ready = false;
    const markReady = () => { ready = true; ice.classList.add('is-loaded'); };
    if (video.readyState >= 2) markReady(); else video.addEventListener('loadeddata', markReady, { once: true });
    video.pause();

    // un seek alla volta, al massimo uno per frame, solo quando la sezione è visibile
    let visible = false;
    ScrollTrigger.create({ trigger: ice, start: 'top bottom', end: 'bottom top', onToggle: (self) => { visible = self.isActive; } });
    gsap.ticker.add(() => {
      if (!visible || !ready || video.seeking || !video.duration) return;
      const target = state.t * (video.duration - .05);
      if (Math.abs(video.currentTime - target) > 1 / 30) video.currentTime = target;
    });
  }

  // le posizioni dipendono da immagini e font: ricalcola quando è tutto caricato
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
