// Aestetica — homepage solo GSAP (niente 3D, niente video).
// Effetti dal catalogo docs/gsap, riscritti qui:
//   024 opposing_marquee  → muro degli espositori nell'hero e chiusura
//   046 letter_shuffle    → ingresso del nome
//   006 paragraph_highlight → manifesto
//   043 fan_card_scroll   → card degli sponsor
//   011 horizontal_scroll + 038 indicatore (in scaleX) → settori espositivi
//   013 infinite_marquee  → marchi dietro la CTA finale
(() => {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const { exhibitors, brands, sponsors, areas } = window.AESTETICA;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 760px)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // ---------- smooth scroll ----------
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(t) : t.scrollIntoView();
  }));

  // ---------- costruzione del DOM dai dati ----------
  // marchio: logo se presente, altrimenti wordmark tipografico (4 stili, così il muro non è monotono)
  function mark(item, i, cls = 'mark') {
    const n = el('span', `${cls} ${cls}--${i % 4}`);
    if (item.logo) { const img = el('img'); img.src = item.logo; img.alt = item.name; n.append(img); } else n.textContent = item.name;
    return n;
  }

  // muro dell'hero: righe di espositori, ognuna sfalsata
  const wall = document.querySelector('.wall');
  const rows = mobile ? 7 : 6;
  for (let r = 0; r < rows; r++) {
    const row = el('div', 'wall__row');
    const inner = el('div', 'wall__inner');
    const start = (r * 5) % brands.length;
    const list = brands.slice(start).concat(brands.slice(0, start)).map((name) => ({ name }));
    // due copie identiche → loop senza salti a -50%
    for (let k = 0; k < 2; k++) list.forEach((ex, i) => { inner.append(mark(ex, i + r), el('span', 'wall__sep', '✦')); });
    row.append(inner);
    wall.append(row);
  }

  // sponsor
  document.querySelectorAll('.fan').forEach((fan) => {
    sponsors[fan.dataset.tier].forEach((sp, i) => {
      const card = el('div', 'fan__card');
      card.append(mark(sp, i, 'logo'));
      card.append(el('span', 'fan__ph', 'logo'));
      fan.append(card);
    });
  });

  // espositori (pannelli orizzontali)
  const track = document.querySelector('.sectors__track');
  exhibitors.forEach((e, i) => {
    const panel = el('article', 'panel');
    const head = el('header', 'panel__head');
    head.append(el('span', 'panel__num', String(i + 1).padStart(2, '0')), el('span', 'panel__hall', e.stand));
    const title = el('h3', 'panel__title');
    if (e.logo) { const img = el('img'); img.src = e.logo; img.alt = e.name; title.append(img); } else title.textContent = e.name;
    panel.append(head, title, el('p', 'panel__note', e.note));
    track.append(panel);
  });

  // aree tematiche
  const areasEl = document.querySelector('.areas');
  areas.forEach((a, i) => {
    const li = el('li', 'area');
    li.append(el('span', 'area__num', String(i + 1).padStart(2, '0')), el('span', 'area__name', a));
    areasEl.append(li);
  });

  // marquee di chiusura
  const ctaRow = document.querySelector('.cta__row');
  for (let k = 0; k < 2; k++) brands.forEach((name, i) => ctaRow.append(mark({ name }, i), el('span', 'wall__sep', '✦')));

  // utilità: parole avvolte in span per i reveal
  function splitWords(node) {
    const words = node.textContent.trim().split(/\s+/);
    node.textContent = '';
    return words.map((w, i) => {
      const outer = el('span', 'w');
      const inner = el('span', 'w__in', w);
      outer.append(inner);
      node.append(outer);
      if (i < words.length - 1) node.append(' ');
      return inner;
    });
  }

  if (reduced) { document.documentElement.classList.add('is-static'); return; }

  // ---------- 024 · muro degli espositori (loop + spinta della velocità di scroll) ----------
  const loops = [...wall.querySelectorAll('.wall__inner')].map((inner, i) => {
    const dir = i % 2 ? 1 : -1;
    const tw = gsap.fromTo(inner, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 60 + i * 9, ease: 'none', repeat: -1 });
    return tw;
  });
  const ctaLoop = gsap.to(ctaRow, { xPercent: -50, duration: 50, ease: 'none', repeat: -1 });
  // la velocità dello scroll accelera i marquee, poi torna a regime
  let boost = { v: 1 };
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const v = Math.min(Math.abs(self.getVelocity()) / 400, 6);
      gsap.to(boost, { v: 1 + v, duration: 0.2, overwrite: true, onUpdate: apply,
        onComplete: () => gsap.to(boost, { v: 1, duration: 1.2, ease: 'power2.out', onUpdate: apply }) });
    },
  });
  function apply() { loops.forEach((l) => l.timeScale(boost.v)); ctaLoop.timeScale(boost.v); }

  // ---------- 046 · ingresso del nome, lettere in ordine casuale ----------
  const shuffle = document.querySelector('.shuffle');
  const letters = [...shuffle.textContent].map((ch) => {
    const box = el('span', 'l');
    const inner = el('span', 'l__in', ch);
    box.append(inner);
    return { box, inner };
  });
  shuffle.setAttribute('aria-label', shuffle.textContent);
  shuffle.textContent = '';
  letters.forEach(({ box }) => { box.setAttribute('aria-hidden', 'true'); shuffle.append(box); });
  const order = gsap.utils.shuffle(letters.map((l) => l.inner));

  const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
  intro
    .from('.wall__row', { autoAlpha: 0, duration: 1.6, stagger: 0.08, ease: 'power2.out' }, 0)
    .from(order, { yPercent: 115, duration: 1.1, stagger: 0.07 }, 0.15)
    .from('.hero__kicker, .hero__meta', { autoAlpha: 0, y: 16, duration: 0.9, stagger: 0.1 }, 0.7)
    .from('.nav', { autoAlpha: 0, y: -12, duration: 0.8 }, 0.9)
    .from('.hero__hint', { autoAlpha: 0, duration: 0.8 }, 1.3);

  // uscita dall'hero: il nome si allontana, il muro sale e si accende
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
    .to('.hero__copy', { yPercent: -30, autoAlpha: 0, ease: 'none' }, 0)
    .to('.wall', { yPercent: -18, ease: 'none' }, 0)
    .to('.hero__veil', { autoAlpha: 0.35, ease: 'none' }, 0)
    .to('.hero__hint', { autoAlpha: 0, duration: 0.2 }, 0);

  // ---------- 006 · manifesto che si accende parola per parola ----------
  const words = splitWords(document.querySelector('[data-highlight]'));
  gsap.set(words, { opacity: 0.14 });
  gsap.to(words, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top top', end: 'bottom bottom', scrub: true, pin: '.manifesto__pin', pinSpacing: false },
  });

  // ---------- numeri ----------
  document.querySelectorAll('[data-count]').forEach((n) => {
    const end = +n.dataset.count;
    const o = { v: 0 };
    const fmt = (v) => (n.dataset.format === 'it' ? Math.round(v).toLocaleString('it-IT') : Math.round(v)) + (n.dataset.plus !== undefined && v >= end ? '+' : '');
    gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', onUpdate: () => { n.textContent = fmt(o.v); },
      scrollTrigger: { trigger: n, start: 'top 85%', once: true } });
  });
  gsap.from('.numbers__list li', { y: 40, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.numbers__list', start: 'top 85%' } });

  // ---------- titoli: parole che salgono ----------
  document.querySelectorAll('.split').forEach((h) => {
    gsap.from(splitWords(h), { yPercent: 110, duration: 1, stagger: 0.06, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });

  // ---------- 043 · sponsor a ventaglio ----------
  document.querySelectorAll('.fan').forEach((fan) => {
    const cards = [...fan.children];
    const mid = (cards.length - 1) / 2;
    gsap.from(cards, {
      x: (i) => (mobile ? 0 : (mid - i) * 120) + '%',
      rotation: (i) => (i - mid) * (mobile ? 4 : 8),
      y: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: fan, start: 'top 82%' },
    });
  });

  // ---------- 011 · settori in orizzontale + indicatore 038 (in scaleX) ----------
  const panels = gsap.utils.toArray('.panel');
  const dist = () => track.scrollWidth - window.innerWidth;
  const hTl = gsap.timeline({
    scrollTrigger: { trigger: '.sectors', start: 'top top', end: () => '+=' + dist(), pin: '.sectors__pin', scrub: 0.8, invalidateOnRefresh: true },
  });
  hTl.to(track, { x: () => -dist(), ease: 'none' }, 0).fromTo('.progress i', { scaleX: 0.02 }, { scaleX: 1, ease: 'none' }, 0);
  panels.forEach((p) => {
    gsap.from(p.querySelectorAll('.panel__title, .panel__note'), {
      y: 30, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: p, containerAnimation: hTl, start: 'left 85%' },
    });
  });

  // indice e visita
  gsap.from('.area', { y: 40, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.areas', start: 'top 85%' } });
  gsap.from('.visit__facts > div', { y: 30, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.visit__facts', start: 'top 85%' } });

  // nav: sfondo pieno dopo l'hero
  ScrollTrigger.create({ trigger: '.manifesto', start: 'top 60px', onToggle: (s) => document.querySelector('.nav').classList.toggle('is-solid', s.isActive || s.progress > 0), end: 'max' });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
