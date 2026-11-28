(() => {
  const filters = document.querySelector('.filters');
  const products = [...document.querySelectorAll('.product')];
  const status = document.querySelector('#catalog-status');
  if (filters) filters.hidden = false;
  filters?.addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    filters.querySelectorAll('button').forEach(option => {
      option.setAttribute('aria-pressed', String(option === button));
    });
    const category = button.dataset.filter;
    products.forEach(product => {
      product.hidden = Boolean(category && product.dataset.category !== category);
    });
    const shown = products.filter(product => !product.hidden).length;
    status.textContent = shown === 1 ? '1 prodotto visibile' : `${shown} prodotti visibili`;
  });

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const media = gsap.matchMedia();
  media.add({
    standard: '(prefers-reduced-motion: no-preference)',
    mobile: '(max-width: 660px)'
  }, context => {
    if (!context.conditions.standard || navigator.connection?.saveData) return;

    const track = document.querySelector('.film-track');
    const video = document.querySelector('.hero-video[data-film]');
    if (!video) return;
    const controls = document.querySelector('.film-controls');
    const motion = controls.querySelector('.motion');
    const chapters = [...controls.querySelectorAll('[data-chapter]')];
    const meter = controls.querySelector('.film-meter span');
    const abort = new AbortController();
    const options = { signal: abort.signal };

    let duration = 0;
    let progress = 0;
    let stopped = false;
    let pending = 0;
    let chapter = -1;

    function seek() {
      if (!duration || stopped || video.seeking) return;
      const time = Math.min(duration - .041, progress * duration);
      if (Math.abs(video.currentTime - time) >= .039) video.currentTime = time;
    }

    function sync(value) {
      progress = value;
      meter.style.transform = `scaleX(${value})`;
      const active = Math.min(chapters.length - 1, Math.floor(value * chapters.length));
      if (active !== chapter) {
        chapters.forEach((button, index) => {
          button.setAttribute('aria-current', index === active ? 'step' : 'false');
        });
        chapter = active;
      }
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(seek);
    }

    function resetFilm() {
      cancelAnimationFrame(pending);
      track.classList.remove('has-film', 'has-video');
      controls.hidden = true;
      video.removeAttribute('src');
      video.load();
    }

    video.addEventListener('loadedmetadata', () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      duration = video.duration;
      track.classList.add('has-film');
      controls.hidden = false;
      ScrollTrigger.refresh();
      sync(scrub.progress);
    }, options);
    video.addEventListener('loadeddata', () => track.classList.add('has-video'), options);
    video.addEventListener('seeked', seek, options);
    video.addEventListener('error', () => {
      duration = 0;
      track.classList.remove('has-film', 'has-video');
      controls.hidden = true;
      ScrollTrigger.refresh();
    }, options);

    const scrub = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: self => sync(self.progress),
      onRefresh: self => sync(self.progress)
    });
    chapters.forEach((button, index) => {
      button.addEventListener('click', () => {
        const target = index === 0 ? 0 : index === chapters.length - 1 ? 1 : 0.5;
        window.scrollTo({ top: scrub.start + target * (scrub.end - scrub.start), behavior: 'smooth' });
      }, options);
    });
    motion.addEventListener('click', () => {
      stopped = !stopped;
      motion.setAttribute('aria-pressed', String(stopped));
      if (!stopped) seek();
    }, options);

    document.querySelectorAll('.story, .catalog, .commerce').forEach(section => {
      gsap.from(section.querySelectorAll('[data-reveal]'), {
        y: 12, opacity: .72, duration: .42, clearProps: 'opacity,transform',
        stagger: .06, scrollTrigger: { trigger: section, start: 'top 90%', once: true }
      });
    });

    document.querySelectorAll('[data-mask]').forEach(figure => {
      gsap.fromTo(figure.querySelector('img'), { clipPath: 'inset(8% 11% 8% 11%)', scale: 1.08 }, {
        clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'none',
        scrollTrigger: { trigger: figure, start: 'top 94%', end: 'center 53%', scrub: true }
      });
    });

    if (!context.conditions.mobile) {
      document.querySelectorAll('[data-drift]').forEach(frame => {
        gsap.fromTo(frame.querySelector('img'), { yPercent: -5 }, {
          yPercent: 5, ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    }

    video.src = context.conditions.mobile ? video.dataset.mobile : video.dataset.film;
    video.preload = 'metadata';
    video.load();

    return () => {
      abort.abort();
      motion.setAttribute('aria-pressed', 'false');
      resetFilm();
    };
  });
})();
