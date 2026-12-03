// Aestetica — pagina del singolo espositore (espositore.html?e=<slug>).
// I contenuti arrivano da data.js (elenco) e dettagli.js (testi della scheda ufficiale).
// Effetti: lettere del nome che salgono, 006 paragraph_highlight sulla storia,
// 037 card_deck_reveal sui marchi, 013 infinite_marquee sugli altri espositori del padiglione.
(() => {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const { exhibitors } = window.AESTETICA;
  const details = window.AESTETICA_DETTAGLI || {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const img = (src, alt) => { const i = el('img'); i.src = src; i.alt = alt; i.decoding = 'async'; return i; };
  const slugOf = (e) => e.link.split('/').filter(Boolean).pop();
  const page = (e) => `espositore.html?e=${slugOf(e)}`;
  const $ = (s) => document.querySelector(s);

  const slug = new URLSearchParams(location.search).get('e');
  const idx = exhibitors.findIndex((e) => slugOf(e) === slug);
  const ex = exhibitors[idx >= 0 ? idx : 0];
  const d = details[slugOf(ex)] || {};
  document.title = `${ex.name} — Aestetica 2026`;

  // ---------- intestazione ----------
  const card = $('.ex-hero__card');
  if (ex.logo) card.append(img(ex.logo, ex.name)); else { card.classList.add('is-text'); card.textContent = ex.name; }
  $('.crumbs__here').textContent = ex.name;
  const nameEl = $('.ex-hero__name');
  nameEl.textContent = ex.name;
  const where = $('.ex-hero__where');
  if (ex.pad) where.append(el('li', null, `Padiglione ${ex.pad}`));
  if (ex.stand) where.append(el('li', null, `Stand ${ex.stand}`));
  if (d.city) where.append(el('li', null, d.city));
  if (d.years && d.years.length) $('.ex-hero__years').textContent = `Partecipazione Aestetica: ${d.years.join(', ')}`;
  const ctas = $('.ex-hero__ctas');
  const btn = (href, text, cls, ext) => { const a = el('a', cls, text); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'noopener'; } ctas.append(a); };
  if (d.tel) btn(`tel:${d.tel.replace(/\s+/g, '')}`, 'Chiama ora', 'btn');
  if (d.web) btn(d.web.replace(/(%20|\s)+$/, ''), 'Sito web ↗', 'btn btn--ghost-light', true);
  Object.entries(d.social || {}).forEach(([k, u]) => btn(u, k[0].toUpperCase() + k.slice(1) + ' ↗', 'btn btn--ghost-light', true));
  document.querySelector('.ex-official').href = ex.link;

  // ---------- in fiera ----------
  $('[data-pad]').textContent = ex.pad || '—';
  $('[data-stand]').textContent = ex.stand || '—';
  const pads = $('.ex-spot__pads');
  ['1', '2', '3'].forEach((p) => {
    const li = el('li', `pad${p === ex.pad ? ' is-here' : ''}`);
    li.append(el('span', 'pad__n', p), el('span', 'pad__c', `${exhibitors.filter((e) => e.pad === p).length} aziende`));
    if (p === ex.pad) { li.append(el('span', 'pad__you', 'Qui')); li.setAttribute('aria-current', 'location'); }
    pads.append(li);
  });

  // ---------- storia ----------
  if (d.story && d.story.length) {
    const sec = $('.ex-story'); sec.hidden = false;
    $('#ex-story-title').textContent = `La storia di ${ex.name}`;
    const box = $('.ex-story__text');
    d.story.forEach((t, i) => box.append(el('p', i === 0 && t.length < 320 ? 'ex-story__lead' : null, t)));
  }

  // ---------- marchi ----------
  if (d.brands && d.brands.length) {
    $('.ex-brands').hidden = false;
    $('#ex-brands-title').textContent = `I marchi di ${ex.name}`;
    const grid = $('.ex-brands__grid');
    d.brands.forEach((b) => {
      const li = el('li', 'brand');
      const m = el('div', 'brand__logo');
      if (b.logo) m.append(img(b.logo, b.name)); else m.append(el('span', 'brand__mono', b.name));
      li.append(m, el('h3', 'brand__name', b.name));
      if (b.company) li.append(el('p', 'brand__co', b.company));
      grid.append(li);
    });
  }

  // ---------- sede ----------
  if (d.addr || d.city) {
    $('.ex-place').hidden = false;
    $('#ex-place-title').textContent = `Dove si trova ${ex.name}`;
    $('.ex-place__city').textContent = d.city || '';
    $('.ex-place__addr').textContent = d.addr || '';
    const q = encodeURIComponent(d.addr || d.city);
    $('.ex-place__maps').href = `https://www.google.com/maps/search/?api=1&query=${q}`;
    const f = el('iframe');
    f.title = `Mappa: ${d.addr || d.city}`; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    f.src = `https://maps.google.com/maps?q=${q}&t=m&z=14&output=embed`;
    $('.ex-place__map').append(f);
  }

  // ---------- altri espositori dello stesso padiglione ----------
  const same = exhibitors.filter((e) => e.pad === ex.pad && e !== ex && e.logo);
  const moreTitle = $('#ex-more-title');
  const row = $('.ex-more__row');
  if (same.length) {
    moreTitle.textContent = `Nello stesso padiglione · ${same.length} aziende`;
    for (let k = 0; k < 2; k++) same.forEach((e) => {
      const a = el('a', 'ex-more__item'); a.href = page(e); a.title = e.name; a.dataset.name = e.name;
      if (k) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); }
      a.append(img(e.logo, k ? '' : e.name)); row.append(a);
    });
  } else $('.ex-more').hidden = true;

  // ---------- precedente / successivo (ordine alfabetico del catalogo) ----------
  const i0 = exhibitors.indexOf(ex);
  const prev = exhibitors[(i0 - 1 + exhibitors.length) % exhibitors.length];
  const next = exhibitors[(i0 + 1) % exhibitors.length];
  const pager = $('.ex-pager');
  [[prev, 'Precedente', 'prev'], [next, 'Successivo', 'next']].forEach(([e, label, cls]) => {
    const a = el('a', `pager pager--${cls}`); a.href = page(e); a.dataset.name = e.name; if (e.logo) a.dataset.logo = e.logo;
    a.append(el('span', 'pager__label', `${cls === 'prev' ? '←' : ''} ${label} ${cls === 'next' ? '→' : ''}`.trim()), el('span', 'pager__name', e.name));
    pager.append(a);
    if (cls === 'prev') { const all = el('a', 'pager pager--all'); all.href = 'index.html#catalogo'; all.append(el('span', 'pager__label', 'Catalogo'), el('span', 'pager__name', 'Tutti gli espositori')); pager.append(all); }
  });

  const T = window.AestTransition;
  if (reduced) { document.documentElement.classList.add('is-static'); if (T) T.arrive(card, () => {}); return; }

  // ---------- smooth scroll ----------
  if (window.Lenis) {
    const lenis = new window.Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // ---------- ingresso: card del logo che si gira, lettere del nome che salgono ----------
  // lettere raggruppate per parola, così il nome va a capo solo tra le parole
  const letters = [];
  nameEl.textContent = ''; nameEl.setAttribute('aria-label', ex.name);
  ex.name.split(/\s+/).forEach((word, wi, arr) => {
    const w = el('span', 'nw'); w.setAttribute('aria-hidden', 'true');
    [...word].forEach((ch) => { const o = el('span', 'w'); const n = el('span', 'w__in', ch); o.append(n); w.append(o); letters.push(n); });
    nameEl.append(w);
    if (wi < arr.length - 1) nameEl.append(' ');
  });
  // ingresso: se si arriva con la transizione la card è già in posa, altrimenti si gira da sola
  const intro = (came) => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (!came) tl.fromTo('.ex-hero__card', { rotationY: -70, rotationX: 12, autoAlpha: 0, scale: 0.85 }, { rotationY: 0, rotationX: 0, autoAlpha: 1, scale: 1, duration: 1.6 }, 0);
    tl.from(letters, { yPercent: 110, duration: 1.1, stagger: Math.min(0.04, 0.9 / letters.length) }, 0.15)
      .from('.crumbs, .ex-hero .kicker', { autoAlpha: 0, y: 12, duration: 0.8 }, 0.3)
      .from('.ex-hero__where li, .ex-hero__years, .ex-hero__ctas > *', { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.06 }, 0.6);
  };
  if (T) T.arrive(card, intro); else intro(false);

  // la card del logo segue il puntatore (su touch resta ferma)
  if (matchMedia('(hover: hover)').matches) {
    const hero = $('.ex-hero');
    const rx = gsap.quickTo('.ex-hero__card', 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo('.ex-hero__card', 'rotationY', { duration: 0.6, ease: 'power3.out' });
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 16); rx(-((e.clientY - r.top) / r.height - 0.5) * 12); });
    hero.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
  gsap.to('.ex-hero__logo', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.ex-hero', start: 'top top', end: 'bottom top', scrub: true } });

  // ---------- in fiera: numeri che salgono, padiglione evidenziato ----------
  gsap.from('.ex-spot__big strong', { yPercent: 60, autoAlpha: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.ex-spot', start: 'top 75%' } });
  gsap.from('.pad', { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.ex-spot__pads', start: 'top 85%' } });
  gsap.from('.pad.is-here .pad__you', { scale: 0, duration: 0.7, ease: 'back.out(2.4)', delay: 0.5, scrollTrigger: { trigger: '.ex-spot__pads', start: 'top 85%' } });

  // ---------- 006 · la storia si accende parola per parola ----------
  const story = $('.ex-story');
  if (!story.hidden) {
    const words = [];
    story.querySelectorAll('.ex-story__text p').forEach((p) => {
      const ws = p.textContent.trim().split(/\s+/); p.textContent = '';
      ws.forEach((w, i) => { const s = el('span', 'hw', w); p.append(s); if (i < ws.length - 1) p.append(' '); words.push(s); });
    });
    gsap.fromTo(words, { opacity: 0.16 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.ex-story__text', start: 'top 80%', end: 'bottom 55%', scrub: true } });
  }

  // ---------- 037 · i marchi escono dal mazzo ----------
  const grid = $('.ex-brands__grid');
  if (!$('.ex-brands').hidden) {
    const cards = [...grid.children];
    gsap.from(cards, {
      x: (i, c) => grid.clientWidth / 2 - (c.offsetLeft + c.offsetWidth / 2),
      y: (i, c) => grid.clientHeight / 2 - (c.offsetTop + c.offsetHeight / 2),
      rotation: (i) => (i % 2 ? 1 : -1) * (5 + (i % 3) * 3), autoAlpha: (i) => (i < 4 ? 1 : 0),
      duration: 1.3, stagger: 0.07, ease: 'expo.out',
      scrollTrigger: { trigger: grid, start: 'top 78%' },
    });
  }

  // ---------- sede ----------
  gsap.from('.ex-place__map', { clipPath: 'inset(0 0 0 100%)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '.ex-place', start: 'top 75%' } });

  // ---------- 013 · marquee dello stesso padiglione ----------
  if (same.length) {
    const loop = gsap.to(row, { xPercent: -50, duration: Math.max(30, same.length * 1.6), ease: 'none', repeat: -1 });
    row.addEventListener('pointerenter', () => gsap.to(loop, { timeScale: 0.15, duration: 0.5 }));
    row.addEventListener('pointerleave', () => gsap.to(loop, { timeScale: 1, duration: 0.5 }));
  }
  gsap.from('.pager', { y: 40, autoAlpha: 0, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.ex-pager', start: 'top 90%' } });

  let rt;
  document.querySelectorAll('img').forEach((i) => { if (!i.complete) i.addEventListener('load', () => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 150); }, { once: true }); });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
