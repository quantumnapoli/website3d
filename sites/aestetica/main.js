// Aestetica — homepage solo GSAP (niente 3D, niente video).
// Effetti dal catalogo docs/gsap, riscritti qui:
//   024 opposing_marquee  → muro dei loghi degli espositori nell'hero
//   006 paragraph_highlight → manifesto
//   043 fan_card_scroll   → card degli sponsor
//   011 horizontal_scroll + 038 indicatore (in scaleX) → padiglioni
//   013 infinite_marquee  → loghi dietro la CTA finale
(() => {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const { exhibitors, sponsors, partners } = window.AESTETICA;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 760px)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const img = (src, alt, cls) => { const i = el('img', cls); i.src = src; i.alt = alt; i.loading = 'lazy'; i.decoding = 'async'; return i; };
  const withLogo = exhibitors.filter((e) => e.logo);
  const wallLogos = withLogo.filter((e) => !e.boxed);
  const where = (e) => [e.pad && `Pad. ${e.pad}`, e.stand && `Stand ${e.stand}`].filter(Boolean).join(' · ');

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

  // logo dell'espositore, o il nome in tipografia se il logo manca
  function mark(e, cls = 'mark') {
    const n = el('span', cls);
    if (e.logo) n.append(img(e.logo, e.name)); else { n.classList.add(`${cls}--text`); n.textContent = e.name; }
    return n;
  }

  document.querySelectorAll('[data-count-total]').forEach((n) => { n.textContent = exhibitors.length; });

  // ---------- muro dei loghi nell'hero ----------
  const wall = document.querySelector('.wall');
  const rows = mobile ? 7 : 5;
  const pool = wallLogos.length >= 12 ? wallLogos : withLogo.concat(exhibitors.filter((e) => !e.logo)).slice(0, 40);
  const perRow = Math.max(8, Math.ceil(pool.length / rows));
  for (let r = 0; r < rows; r++) {
    const row = el('div', 'wall__row');
    const inner = el('div', 'wall__inner');
    const start = (r * perRow) % pool.length;
    const list = pool.slice(start).concat(pool.slice(0, start)).slice(0, perRow);
    for (let k = 0; k < 2; k++) list.forEach((e) => inner.append(mark(e, 'wl')));
    row.append(inner);
    wall.append(row);
  }

  // ---------- padiglioni (pannelli orizzontali con la griglia dei loghi) ----------
  const track = document.querySelector('.sectors__track');
  ['1', '2', '3'].forEach((pad) => {
    const list = exhibitors.filter((e) => e.pad === pad).sort((a, b) => (b.logo ? 1 : 0) - (a.logo ? 1 : 0));
    if (!list.length) return;
    const panel = el('article', 'panel');
    const head = el('header', 'panel__head');
    const title = el('h3', 'panel__title', `Padiglione ${pad}`);
    head.append(title, el('span', 'panel__count', `${list.length} aziende`));
    const grid = el('ul', 'panel__grid');
    list.forEach((e) => {
      const li = el('li', 'tile');
      const a = el('a'); a.href = e.link; a.target = '_blank'; a.rel = 'noopener'; a.title = `${e.name} · ${where(e)}`;
      a.append(mark(e, 'tile__mark'));
      li.append(a);
      grid.append(li);
    });
    panel.append(head, grid);
    track.append(panel);
  });

  // ---------- catalogo con ricerca e filtri ----------
  const filters = document.querySelector('.filters');
  const listEl = document.querySelector('.index__list');
  const countEl = document.querySelector('.index__count');
  const search = document.querySelector('.search input');
  let currentPad = 'all';
  let expanded = false;
  const LIMIT = 24;
  const more = el('button', 'btn btn--ghost index__more'); more.type = 'button';
  listEl.after(more);
  more.addEventListener('click', () => { expanded = true; applyFilter(false); });
  [['all', 'Tutti'], ['1', 'Padiglione 1'], ['2', 'Padiglione 2'], ['3', 'Padiglione 3']].forEach(([id, label], i) => {
    const b = el('button', 'chip', label);
    b.type = 'button'; b.dataset.pad = id; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    filters.append(b);
  });
  exhibitors.forEach((e) => {
    const li = el('li', 'row');
    li.dataset.pad = e.pad || '';
    li.dataset.q = e.name.toLowerCase();
    const a = el('a', 'row__link'); a.href = e.link; a.target = '_blank'; a.rel = 'noopener';
    const logo = el('span', 'row__logo');
    if (e.logo) logo.append(img(e.logo, '')); else logo.textContent = e.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase();
    a.append(logo, el('span', 'row__name', e.name), el('span', 'row__stand', where(e)), el('span', 'row__go', '↗'));
    li.append(a);
    listEl.append(li);
  });
  function applyFilter(animate) {
    const q = search.value.trim().toLowerCase();
    const rowsAll = [...listEl.children];
    const show = rowsAll.filter((r) => (currentPad === 'all' || r.dataset.pad === currentPad) && (!q || r.dataset.q.includes(q)));
    const visible = expanded || q ? show : show.slice(0, LIMIT);
    rowsAll.forEach((r) => { r.hidden = !visible.includes(r); });
    more.hidden = visible.length === show.length;
    more.textContent = `Mostra tutte le ${show.length} aziende`;
    countEl.textContent = `${show.length} ${show.length === 1 ? 'azienda' : 'aziende'}`;
    if (animate && !reduced) gsap.fromTo(show.slice(0, 30), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.015, ease: 'power3.out', overwrite: true });
    ScrollTrigger.refresh();
  }
  filters.addEventListener('click', (ev) => {
    const b = ev.target.closest('.chip');
    if (!b) return;
    filters.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    currentPad = b.dataset.pad;
    expanded = false;
    applyFilter(true);
  });
  search.addEventListener('input', () => applyFilter(false));
  applyFilter(false);

  // ---------- sponsor e partner ----------
  document.querySelectorAll('.fan').forEach((fan) => {
    sponsors[fan.dataset.tier].forEach((sp) => {
      const card = el('div', 'fan__card');
      card.append(img(sp.logo, sp.name, 'fan__logo'));
      fan.append(card);
    });
  });
  const pl = document.querySelector('.partners__list');
  partners.forEach((p) => { const li = el('li'); li.append(img(p.logo, p.name)); pl.append(li); });

  // ---------- marquee di chiusura ----------
  const ctaRow = document.querySelector('.cta__row');
  const ctaList = pool.slice(0, 18);
  for (let k = 0; k < 2; k++) ctaList.forEach((e) => ctaRow.append(mark(e, 'wl')));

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

  // ---------- 024 · muro dei loghi: loop + spinta della velocità di scroll ----------
  const loops = [...wall.querySelectorAll('.wall__inner')].map((inner, i) => {
    const dir = i % 2 ? 1 : -1;
    return gsap.fromTo(inner, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 70 + i * 10, ease: 'none', repeat: -1 });
  });
  const ctaLoop = gsap.to(ctaRow, { xPercent: -50, duration: 60, ease: 'none', repeat: -1 });
  const boost = { v: 1 };
  const apply = () => { loops.forEach((l) => l.timeScale(boost.v)); ctaLoop.timeScale(boost.v); };
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const v = Math.min(Math.abs(self.getVelocity()) / 400, 6);
      gsap.to(boost, { v: 1 + v, duration: 0.2, overwrite: true, onUpdate: apply,
        onComplete: () => gsap.to(boost, { v: 1, duration: 1.2, ease: 'power2.out', onUpdate: apply }) });
    },
  });

  // ---------- ingresso: il logo si rivela, il muro si accende riga per riga ----------
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .from('.wall__row', { autoAlpha: 0, duration: 1.6, stagger: 0.1, ease: 'power2.out' }, 0)
    .fromTo('.hero__logo', { clipPath: 'inset(0 100% 0 0)', scale: 1.06 }, { clipPath: 'inset(0 0% 0 0)', scale: 1, duration: 1.6, ease: 'expo.inOut' }, 0.2)
    .from('.hero__meta', { autoAlpha: 0, y: 16, duration: 0.9 }, 1.2)
    .from('.nav', { autoAlpha: 0, y: -12, duration: 0.8 }, 1.3)
    .from('.hero__hint', { autoAlpha: 0, duration: 0.8 }, 1.6);

  // uscita dall'hero: il logo si allontana, il muro sale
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
    gsap.from(splitWords(h), { yPercent: 110, duration: 1, stagger: 0.05, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });

  // ---------- 011 · padiglioni in orizzontale + indicatore 038 (in scaleX) ----------
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const hTl = gsap.timeline({
    scrollTrigger: { trigger: '.sectors', start: 'top top', end: () => '+=' + dist(), pin: '.sectors__pin', scrub: 0.8, invalidateOnRefresh: true },
  });
  hTl.to(track, { x: () => -dist(), ease: 'none' }, 0).fromTo('.progress i', { scaleX: 0.02 }, { scaleX: 1, ease: 'none' }, 0);
  gsap.utils.toArray('.panel').forEach((p) => {
    gsap.from(p.querySelectorAll('.tile'), {
      y: 24, autoAlpha: 0, stagger: { each: 0.012, from: 'random' }, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: p, containerAnimation: hTl, start: 'left 90%' },
    });
  });

  // ---------- 043 · sponsor a ventaglio, partner in sequenza ----------
  gsap.from('.fan__card', {
    xPercent: (i) => (mobile ? 0 : (i ? -60 : 60)), rotation: (i) => (i ? 6 : -6), y: 60, autoAlpha: 0,
    duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.sponsor__grid', start: 'top 82%' },
  });
  gsap.from('.partners__list li, .partners--inst img', { y: 24, autoAlpha: 0, stagger: 0.07, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.partners', start: 'top 88%' } });

  // ---------- capitolo Cosmoprof ----------
  gsap.timeline({ scrollTrigger: { trigger: '.chapter', start: 'top 75%' } })
    .from('.chapter__logos img', { y: 30, autoAlpha: 0, stagger: 0.15, duration: 1, ease: 'power3.out' })
    .from('.chapter__logos span', { scale: 0, autoAlpha: 0, duration: 0.6, ease: 'back.out(2)' }, 0.3);

  // nav: sfondo pieno dopo l'hero
  ScrollTrigger.create({ trigger: '.manifesto', start: 'top 60px', end: 'max', onToggle: (s) => document.querySelector('.nav').classList.toggle('is-solid', s.isActive) });

  // i loghi arrivano in differita e cambiano le altezze: ricalcola i trigger (con debounce)
  let rt;
  const refreshSoon = () => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 150); };
  document.querySelectorAll('img').forEach((i) => { if (!i.complete) i.addEventListener('load', refreshSoon, { once: true }); });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
