// Aestetica — homepage solo GSAP (niente 3D, niente video).
// Effetti dal catalogo docs/gsap, riscritti qui:
//   024 opposing_marquee  → muro dei loghi degli espositori nell'hero
//   006 paragraph_highlight → manifesto
//   011 horizontal_scroll + 038 indicatore (in scaleX) → padiglioni
//   041 letter_hover_stagger → eventi (al tocco: le lettere girano all'ingresso)
//   037 card_deck_reveal  → servizi che escono dal mazzo
//   007 rotating_circle + 040 dual_rotating_circles → orbita ellittica di sponsor e partner
//   044 spotlight_reveal  → foto di Milano che si apre a cerchio
//   010 horizontal_text_scroll → fascia ticket
//   013 infinite_marquee  → loghi dietro la CTA finale
(() => {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const { exhibitors, orbit } = window.AESTETICA;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 760px)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const img = (src, alt, cls) => { const i = el('img', cls); i.src = src; i.alt = alt; i.loading = 'lazy'; i.decoding = 'async'; return i; };
  const withLogo = exhibitors.filter((e) => e.logo);
  const wallLogos = withLogo.filter((e) => !e.boxed);
  const page = (e) => `index.html?e=${e.link.split('/').filter(Boolean).pop()}`;   // aperto da scheda.js sopra la homepage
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
      const a = el('a'); a.href = page(e); a.title = `${e.name} · ${where(e)}`; a.dataset.name = e.name;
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
    const a = el('a', 'row__link'); a.href = page(e); a.dataset.name = e.name;
    const logo = el('span', 'row__logo'); logo.dataset.ptBox = '';
    if (e.logo) logo.append(img(e.logo, '')); else logo.textContent = e.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase();
    a.append(logo, el('span', 'row__name', e.name), el('span', 'row__stand', where(e)), el('span', 'row__go', '→'));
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

  // ---------- orbita di sponsor e partner (costruzione) ----------
  const stage = document.querySelector('.orbit__stage');
  const rings = { inner: stage.querySelector('.orbit__ring--inner'), outer: stage.querySelector('.orbit__ring--outer') };
  const orbs = [];
  const srList = document.querySelector('.orbit__list');
  orbit.forEach((o) => {
    const ring = o.ring === 'inner' ? 'inner' : 'outer';
    const n = el('div', `orb orb--${ring}${o.wide ? ' orb--wide' : ''}${o.dark ? ' orb--dark' : ''}`);
    n.append(img(o.logo, ''));
    stage.append(n);
    const li = el('li', null, `${o.tier}: ${o.name}`); srList.append(li);
    orbs.push({ n, o, ring });
  });
  ['inner', 'outer'].forEach((r) => { const list = orbs.filter((x) => x.ring === r); list.forEach((x, i) => { x.a0 = (i / list.length) * Math.PI * 2; }); });
  const tierEl = stage.querySelector('.orbit__tier');
  const nameEl = stage.querySelector('.orbit__name');
  let geo = {};
  const measure = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    geo = { outer: { rx: Math.min(w * (w < 600 ? 0.38 : 0.46), 640), ry: Math.min(h * 0.4, 250) } };
    geo.inner = { rx: geo.outer.rx * 0.56, ry: geo.outer.ry * 0.5 };
    Object.entries(rings).forEach(([k, r]) => gsap.set(r, { width: geo[k].rx * 2, height: geo[k].ry * 2 }));
  };
  let front = null;
  const placeOrbit = (rot) => {
    let best = null;
    orbs.forEach((x) => {
      const t = x.a0 + (x.ring === 'inner' ? rot : -rot * 0.7);
      const g = geo[x.ring];
      const depth = (Math.sin(t) + 1) / 2;   // 1 = davanti (in basso), 0 = dietro
      const base = x.ring === 'inner' ? 1.15 : 0.78;
      gsap.set(x.n, { x: Math.cos(t) * g.rx, y: Math.sin(t) * g.ry, scale: base * (0.5 + 0.5 * depth), opacity: 0.25 + 0.75 * depth, zIndex: Math.round(depth * 100) });
      const score = depth + (x.ring === 'inner' ? 0.04 : 0);
      if (!best || score > best.s) best = { s: score, x };
    });
    if (best && best.x !== front) {
      if (front) front.n.classList.remove('is-front');
      front = best.x; front.n.classList.add('is-front');
      tierEl.textContent = front.o.tier; nameEl.textContent = front.o.name;
      if (!reduced) gsap.fromTo([tierEl, nameEl], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.05, ease: 'power3.out', overwrite: true });
    }
  };
  measure(); placeOrbit(0.35);
  window.addEventListener('resize', () => { measure(); });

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

  // API per scheda.js: la homepage resta montata sotto la scheda, quindi scroll, filtri e animazioni non si perdono
  window.AESTETICA_HOME = {
    get lenis() { return lenis; },
    scrollTo(y) { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); window.scrollTo(0, y); },
    // logo dell'azienda nel catalogo, portato in vista (anche se la lista era limitata a 24 righe)
    catalogLogo(slug) {
      const link = [...listEl.querySelectorAll('.row__link')].find((a) => a.getAttribute('href').endsWith(`e=${slug}`));
      if (!link) return null;
      if (link.parentElement.hidden) { expanded = true; applyFilter(false); ScrollTrigger.refresh(); }
      const logo = link.querySelector('.row__logo');
      this.scrollTo(logo.getBoundingClientRect().top + window.scrollY - innerHeight * 0.45);
      return logo;
    },
  };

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

  // ---------- hero: aloni viola che respirano, anelli, riflesso sul logo, parallasse ----------
  const vm = Math.max(innerWidth, innerHeight) / 100;
  gsap.utils.toArray('.glow').forEach((g, i) => {
    gsap.to(g, { x: `random(${-9 * vm}, ${9 * vm})`, y: `random(${-6 * vm}, ${6 * vm})`, scale: 'random(0.85, 1.2)', duration: 'random(8, 13)', ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true });
  });
  gsap.to('.hero__rings', { rotation: 360, duration: 180, ease: 'none', repeat: -1 });
  const logoEl = document.querySelector('.hero__logo');
  gsap.fromTo(logoEl, { backgroundPositionX: '0px' }, { backgroundPositionX: () => `${-2 * logoEl.offsetWidth}px`, duration: 9, ease: 'none', repeat: -1 });
  if (matchMedia('(hover: hover)').matches) {
    const heroEl = document.querySelector('.hero');
    const mv = { rx: gsap.quickTo('.hero__rings', 'x', { duration: 1.4, ease: 'power3.out' }), ry: gsap.quickTo('.hero__rings', 'y', { duration: 1.4, ease: 'power3.out' }),
      cx: gsap.quickTo('.hero__copy', 'x', { duration: 1, ease: 'power3.out' }), cy: gsap.quickTo('.hero__copy', 'y', { duration: 1, ease: 'power3.out' }) };
    heroEl.addEventListener('pointermove', (e) => {
      const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
      mv.rx(px * -50); mv.ry(py * -36); mv.cx(px * 14); mv.cy(py * 10);
    });
  }

  // ---------- ingresso: aloni, muro, logo che si rivela, titolo, pulsanti, numeri ----------
  const tagWords = splitWords(document.querySelector('.hero__tag'));
  const totalEl = document.querySelector('.hero__stats [data-count-total]');
  const cnt = { v: 0 };
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .from('.hero__bg', { autoAlpha: 0, duration: 1.8, ease: 'power2.out' }, 0)
    .from('.glow', { scale: 0.4, duration: 2.6, stagger: 0.12, ease: 'expo.out' }, 0)
    .from('.wall__row', { autoAlpha: 0, duration: 1.6, stagger: 0.1, ease: 'power2.out' }, 0.1)
    .from('.hero__chip', { autoAlpha: 0, y: 18, duration: 0.9 }, 0.3)
    .fromTo(logoEl, { clipPath: 'inset(0 100% 0 0)', scale: 1.08 }, { clipPath: 'inset(0 0% 0 0)', scale: 1, duration: 1.5, ease: 'expo.inOut' }, 0.35)
    .from(tagWords, { yPercent: 110, duration: 1, stagger: 0.035 }, 1.0)
    .from('.hero__ctas .btn', { autoAlpha: 0, y: 22, scale: 0.94, duration: 0.9, stagger: 0.1 }, 1.35)
    .from('.hero__stats li', { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.1 }, 1.5)
    .to(cnt, { v: exhibitors.length, duration: 1.6, ease: 'power2.out', onUpdate: () => { totalEl.textContent = Math.round(cnt.v); } }, 1.5)
    .from('.nav', { autoAlpha: 0, y: -12, duration: 0.8 }, 1.3)
    .from('.hero__hint', { autoAlpha: 0, duration: 0.8 }, 1.8);

  // uscita dall'hero: il testo sale e svanisce, il muro e gli anelli scorrono più piano
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
    .to('.hero__copy', { yPercent: -22, autoAlpha: 0, ease: 'none' }, 0)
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

  // ---------- foto della fiera: tendina + parallasse ----------
  gsap.utils.toArray('.about__media').forEach((f, i) => {
    gsap.fromTo(f, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', delay: i * 0.15, scrollTrigger: { trigger: f, start: 'top 85%' } });
    gsap.fromTo(f.querySelector('img'), { yPercent: -8, scale: 1.15 }, { yPercent: 8, scale: 1.15, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.from('.values li', { y: 30, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.values', start: 'top 88%' } });
  gsap.from('.pillars li', { y: 40, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.pillars', start: 'top 88%' } });

  // ---------- 041 · eventi: lettere che ruotano (hover; al tocco all'ingresso) ----------
  const touch = matchMedia('(hover: none)').matches;
  document.querySelectorAll('[data-letters]').forEach((t) => {
    const text = t.textContent; t.textContent = ''; t.setAttribute('aria-label', text);
    const tops = [], bots = [];
    [...text].forEach((ch) => {
      const c = ch === ' ' ? '\u00a0' : ch;
      const l = el('span', 'l'); l.setAttribute('aria-hidden', 'true');
      const a1 = el('span', 'l__a', c), b1 = el('span', 'l__b', c);
      l.append(a1, b1); t.append(l); tops.push(a1); bots.push(b1);
    });
    const tl = gsap.timeline({ paused: true })
      .to(tops, { yPercent: -100, duration: 0.5, stagger: 0.018, ease: 'power3.inOut' }, 0)
      .to(bots, { yPercent: -100, duration: 0.5, stagger: 0.018, ease: 'power3.inOut' }, 0);
    const link = t.closest('a');
    if (touch) ScrollTrigger.create({ trigger: link, start: 'top 75%', once: true, onEnter: () => tl.play() });
    else { link.addEventListener('mouseenter', () => tl.play()); link.addEventListener('mouseleave', () => tl.reverse()); link.addEventListener('focus', () => tl.play()); link.addEventListener('blur', () => tl.reverse()); }
  });
  gsap.from('.events__list li', { y: 50, autoAlpha: 0, stagger: 0.08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.events__list', start: 'top 85%' } });

  // ---------- 037 · servizi: le carte escono dal mazzo ----------
  const grid = document.querySelector('.services__grid');
  const cards = [...grid.children];
  gsap.from(cards, {
    x: (i, c) => grid.clientWidth / 2 - (c.offsetLeft + c.offsetWidth / 2),
    y: (i, c) => grid.clientHeight / 2 - (c.offsetTop + c.offsetHeight / 2),
    rotation: (i) => (i % 2 ? 1 : -1) * (4 + (i % 4) * 3), scale: 0.86,
    ease: 'power2.out', stagger: 0.04,
    scrollTrigger: { trigger: grid, start: 'top 80%', end: 'center 55%', scrub: 0.8, invalidateOnRefresh: true },
  });

  // ---------- orbita di sponsor e partner: pinnata, gira con lo scroll ----------
  const spin = { scroll: 0, drift: 0 };
  ScrollTrigger.create({
    trigger: '.orbit', start: 'top top', end: () => '+=' + window.innerHeight * 1.6, pin: '.orbit__pin', scrub: true,
    onUpdate: (self) => { spin.scroll = self.progress * Math.PI * 2; },
  });
  let orbitOn = false;
  ScrollTrigger.create({ trigger: '.orbit', start: 'top bottom', end: 'bottom top', onToggle: (s) => { orbitOn = s.isActive; } });
  gsap.ticker.add((t, dt) => { if (!orbitOn) return; spin.drift += dt * 0.00012; placeOrbit(0.35 + spin.scroll + spin.drift); });
  gsap.from('.orb', { autoAlpha: 0, scale: 0, duration: 1, stagger: 0.04, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.orbit', start: 'top 70%' } });

  // ---------- 044 · Milano: la foto si apre a cerchio ----------
  gsap.fromTo('.milano__media', { clipPath: 'circle(14% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: '.milano', start: 'top 85%', end: 'center 55%', scrub: true } });
  gsap.fromTo('.milano__media img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.milano', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ---------- 010 · fascia ticket ----------
  gsap.fromTo('.ticket__run', { xPercent: 0 }, { xPercent: -45, ease: 'none', scrollTrigger: { trigger: '.ticket', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ---------- capitolo Cosmoprof ----------
  gsap.timeline({ scrollTrigger: { trigger: '.chapter', start: 'top 75%' } })
    .from('.chapter__logos img', { y: 30, autoAlpha: 0, stagger: 0.15, duration: 1, ease: 'power3.out' })
    .from('.chapter__logos span', { scale: 0, autoAlpha: 0, duration: 0.6, ease: 'back.out(2)' }, 0.3);

  // nav: sfondo pieno dopo l'hero
  const navEl = document.querySelector('.nav');
  ScrollTrigger.create({ trigger: '.manifesto', start: 'top 60px', onEnter: () => navEl.classList.add('is-solid'), onLeaveBack: () => navEl.classList.remove('is-solid') });

  // i loghi arrivano in differita e cambiano le altezze: ricalcola i trigger (con debounce)
  let rt;
  const refreshSoon = () => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 150); };
  document.querySelectorAll('img').forEach((i) => { if (!i.complete) i.addEventListener('load', refreshSoon, { once: true }); });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  // il ritorno da una scheda parte quando la pagina è pronta (layout e trigger calcolati)
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
