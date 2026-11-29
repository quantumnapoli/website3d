(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || !window.ScrollTrigger || reduce) return;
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
  gsap.to('.about__polaroid', {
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
      scrollTrigger: { trigger: '.method__pin', start: 'top top', end: '+=180%', pin: true, scrub: .6 }
    });
    tl.to('.method__progress span', { width: '33.3%', duration: 1, ease: 'none' })
      .to(pillars[0], { autoAlpha: 0, y: -50, duration: .5 })
      .to(pillars[1], { autoAlpha: 1, y: 0, duration: .5 }, '<.2')
      .to('.method__progress span', { width: '66.6%', duration: 1, ease: 'none' })
      .to(pillars[1], { autoAlpha: 0, y: -50, duration: .5 })
      .to(pillars[2], { autoAlpha: 1, y: 0, duration: .5 }, '<.2')
      .to('.method__progress span', { width: '100%', duration: 1, ease: 'none' });

    return () => { method.classList.remove('js-pin'); gsap.set(pillars, { clearProps: 'all' }); };
  });
})();
