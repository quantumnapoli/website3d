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
  gsap.from('.hero__title span', { yPercent: 60, opacity: 0, duration: 1.1, stagger: .14, ease: 'power3.out', delay: .1 });
  gsap.from(['.hero .eyebrow', '.hero__lead', '.hero__actions'], { y: 24, opacity: 0, duration: .9, stagger: .1, ease: 'power2.out', delay: .45 });
  gsap.from('.hero__breath', { scale: .6, opacity: 0, duration: 1.6, ease: 'power2.out' });

  // Hero: il cerchio si allontana con lo scroll
  gsap.to('.hero__breath', {
    yPercent: 25, opacity: .25, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });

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
