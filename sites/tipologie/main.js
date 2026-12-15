// Tipologie: comparsa delle schede, video che girano solo quando sono visibili, filtri, binario della catena.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [...document.querySelectorAll('.ty')];

  // Comparsa delle schede e della sezione catena
  const reveal = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }, { threshold: 0.18 });
  items.forEach((el) => reveal.observe(el));
  const chain = document.querySelector('.chain');
  if (chain) reveal.observe(chain);

  // Video: caricati e avviati solo in vista, fermi fuori vista (con movimento ridotto restano sul poster)
  const vids = [...document.querySelectorAll('video[data-src]')];
  if (!reduce) {
    const play = new IntersectionObserver((es) => {
      for (const e of es) {
        const v = e.target;
        if (e.isIntersecting) {
          if (!v.src) { v.src = v.dataset.src; v.load(); }
          v.play().catch(() => {});
        } else v.pause();
      }
    }, { threshold: 0.35 });
    vids.forEach((v) => play.observe(v));
  }

  // Filtri per ingrediente
  const chips = [...document.querySelectorAll('.chip')];
  const empty = document.querySelector('.empty');
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((o) => { const on = o === c; o.classList.toggle('is-on', on); o.setAttribute('aria-pressed', on); });
    const f = c.dataset.f;
    let shown = 0;
    items.forEach((el) => {
      const ok = f === 'tutte' || el.dataset.tags.split(' ').includes(f);
      el.hidden = !ok;
      if (ok) { shown++; el.classList.add('in'); }
    });
    empty.hidden = shown > 0;
  }));

  // Binario della catena: si riempie seguendo lo scroll della sezione
  const rail = [...document.querySelectorAll('.rail__f i')];
  if (chain && rail.length) {
    let ticking = false;
    const upd = () => {
      ticking = false;
      const r = chain.getBoundingClientRect();
      const h = innerHeight;
      const p = reduce ? 1 : Math.min(1, Math.max(0, (h * 0.85 - r.top) / (r.height * 0.75)));
      const seg = p * rail.length;
      rail.forEach((el, i) => el.style.setProperty('--p', Math.min(1, Math.max(0, seg - i)).toFixed(3)));
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd);
    upd();
  }
})();
