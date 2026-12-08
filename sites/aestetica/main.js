// Aestetica — homepage solo GSAP (niente 3D; un video nell'hero, scrubbato dallo scroll).
// Effetti dal catalogo docs/gsap, riscritti qui:
//   hero               → il logo è una finestra sulle foto della fiera: con lo scroll si vola dentro le lettere
//                         (maschera "a buco" scalata in transform), poi Nails / Make-up / Hair sulle foto
//   006 paragraph_highlight → manifesto
//   nuvola di marchi    → espositori: loghi sparsi in profondità che con lo scroll si compongono in griglia
//   041 letter_hover_stagger → eventi (al tocco: le lettere girano all'ingresso)
//   037 card_deck_reveal  → servizi che escono dal mazzo
//   007 rotating_circle + 040 dual_rotating_circles → orbita ellittica di sponsor e partner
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
  // versione dimostrativa: ogni azienda apre la stessa scheda completa (Lakshmi), le altre sono segnaposto
  const MAIN = 'lakshmi';
  const slugOf = (e) => e.link.split('/').filter(Boolean).pop();
  const page = () => `index.html?e=${MAIN}`;   // aperta da scheda.js sopra la homepage
  const GO = window.AESTETICA_GO || Promise.resolve();
  const loading = document.documentElement.classList.contains('is-loading');
  const where = (e) => [e.pad && `Pad. ${e.pad}`, e.stand && `Stand ${e.stand}`].filter(Boolean).join(' · ');

  // ---------- smooth scroll ----------
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    if (loading) { lenis.stop(); GO.then(() => lenis.start()); }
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

  const pool = wallLogos.length >= 12 ? wallLogos : withLogo.concat(exhibitors.filter((e) => !e.logo)).slice(0, 40);   // loghi della fascia finale

  // ---------- espositori: nuvola di marchi (costruzione) ----------
  const cloudGrid = document.querySelector('.cloud__grid');
  const cloudN = mobile ? 20 : 32;
  const cloudPick = withLogo.filter((e) => !e.boxed).concat(withLogo.filter((e) => e.boxed));
  const step = Math.max(1, Math.floor(cloudPick.length / cloudN));
  const cloudList = cloudPick.filter((_, i) => i % step === 0).slice(0, cloudN);
  cloudList.forEach((e) => {
    const li = el('li');
    const a = el('a', 'cl'); a.href = page(e); a.setAttribute('aria-label', `${e.name}, ${where(e)}`); a.dataset.name = e.name;
    const box = el('span', 'cl__in'); const im = img(e.logo, ''); im.loading = 'eager'; box.append(im);
    a.append(box); li.append(a); cloudGrid.append(li);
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
    const a = el('a', 'row__link'); a.href = page(e); a.dataset.name = e.name; a.dataset.slug = slugOf(e);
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
      const link = [...listEl.querySelectorAll('.row__link')].find((a) => a.dataset.slug === slug);
      if (!link) return null;
      if (link.parentElement.hidden) { expanded = true; applyFilter(false); ScrollTrigger.refresh(); }
      const logo = link.querySelector('.row__logo');
      this.scrollTo(logo.getBoundingClientRect().top + window.scrollY - innerHeight * 0.45);
      return logo;
    },
  };

  if (reduced) { document.documentElement.classList.add('is-static'); return; }

  // ---------- fascia finale: loop + spinta della velocità di scroll ----------
  const loops = [];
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

  // ---------- hero: aloni viola che respirano e anelli (dentro il velo con il logo "bucato") ----------
  const vm = Math.max(innerWidth, innerHeight) / 100;
  gsap.utils.toArray('.glow').forEach((g) => {
    gsap.to(g, { x: `random(${-9 * vm}, ${9 * vm})`, y: `random(${-6 * vm}, ${6 * vm})`, scale: 'random(0.85, 1.2)', duration: 'random(8, 13)', ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true });
  });
  gsap.to('.hero__rings', { rotation: 360, duration: 180, ease: 'none', repeat: -1 });
  const heroEl = document.querySelector('.hero');
  const shade = document.querySelector('.hero__shade');
  const media = document.querySelector('.hero__media');
  // video unico (Nails → Make-up → Hair, piano sequenza) scrubbato dallo scroll; versione leggera su mobile
  const vid = document.querySelector('.hero__vid');
  vid.src = mobile ? vid.dataset.srcM : vid.dataset.src;
  vid.load();
  const vDur = () => (vid.duration && isFinite(vid.duration) ? vid.duration : 10);
  let vWant = 0, vBusy = false;
  const seek = (t) => {
    vWant = t;
    if (vBusy || vid.readyState < 1) return;
    if (Math.abs(vid.currentTime - t) < 0.02) return;
    vBusy = true;
    vid.currentTime = t;
  };
  vid.addEventListener('seeked', () => { vBusy = false; if (Math.abs(vid.currentTime - vWant) > 0.02) seek(vWant); });
  vid.addEventListener('loadedmetadata', () => seek(vWant));
  // iOS: un play/pausa muto sblocca il seek
  GO.then(() => { const pr = vid.play(); if (pr && pr.then) pr.then(() => { vid.pause(); seek(vWant); }).catch(() => {}); });
  // il video dentro le lettere respira piano (Ken Burns) e segue il puntatore
  const kb = gsap.fromTo(vid, { scale: 1.12 }, { scale: 1.02, duration: 9, ease: 'sine.inOut', repeat: -1, yoyo: true });
  if (matchMedia('(hover: hover)').matches) {
    const mv = { rx: gsap.quickTo('.hero__rings', 'x', { duration: 1.4, ease: 'power3.out' }), ry: gsap.quickTo('.hero__rings', 'y', { duration: 1.4, ease: 'power3.out' }),
      mx: gsap.quickTo(vid, 'xPercent', { duration: 1.2, ease: 'power3.out' }), my: gsap.quickTo(vid, 'yPercent', { duration: 1.2, ease: 'power3.out' }) };
    heroEl.addEventListener('pointermove', (e) => {
      const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
      mv.rx(px * -50); mv.ry(py * -36); mv.mx(px * -6); mv.my(py * -6);
    });
  }

  // zoom nel logo: si ingrandisce la sola maschera (dimensione e posizione), non il livello.
  // Scalare il livello mascherato fino a 48× faceva ridisegnare Chrome a tasselli tornando su.
  const zoom = { z: 1 };
  const setZoom = (z) => {
    if (z <= 1.0001) { shade.style.removeProperty('-webkit-mask-size'); shade.style.removeProperty('mask-size'); shade.style.removeProperty('-webkit-mask-position'); shade.style.removeProperty('mask-position'); return; }
    const t = document.querySelector('.hero__title'), hw = t.offsetWidth, hh = t.offsetHeight;
    const ph = shade.offsetHeight, l0 = (shade.offsetWidth - hw) / 2, t0 = (ph - hh) / 2;
    const size = `${hw * z}px ${hh * z}px, 100% 100%`, pos = `${zoomAt.x - (zoomAt.x - l0) * z}px ${zoomAt.y - (zoomAt.y - t0) * z}px, 0 0`;
    shade.style.setProperty('-webkit-mask-size', size); shade.style.setProperty('mask-size', size);
    shade.style.setProperty('-webkit-mask-position', pos); shade.style.setProperty('mask-position', pos);
  };
  // punto di zoom: un pixel pieno di una lettera vicino al centro del logo, così si vola "dentro" la lettera
  let zoomAt = { x: innerWidth / 2, y: innerHeight / 2 };
  const probe = new Image();
  probe.src = 'media/brand/aestetica-29.webp';
  const findZoom = () => {
    if (!probe.naturalWidth) return;
    const cw = 350, ch = Math.round((cw * probe.naturalHeight) / probe.naturalWidth);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); g.drawImage(probe, 0, 0, cw, ch);
    const d = g.getImageData(0, 0, cw, ch).data;
    const a = (x, y) => (x < 0 || y < 0 || x >= cw || y >= ch ? 0 : d[(y * cw + x) * 4 + 3]);
    let best = null;
    for (let y = 2; y < ch - 2; y++) for (let x = 2; x < cw - 2; x++) {
      if (a(x, y) < 220 || a(x - 2, y) < 220 || a(x + 2, y) < 220 || a(x, y - 2) < 220 || a(x, y + 2) < 220) continue;
      const dd = (x - cw * 0.5) ** 2 + (y - ch * 0.5) ** 2;
      if (!best || dd < best.d) best = { x, y, d: dd };
    }
    if (!best) return;
    const hw = document.querySelector('.hero__title').offsetWidth;
    const k = hw / cw;
    zoomAt = { x: innerWidth / 2 + (best.x - cw / 2) * k, y: heroEl.querySelector('.hero__pin').offsetHeight / 2 + (best.y - ch / 2) * k };
    setZoom(zoom.z);
  };
  probe.decode ? probe.decode().then(findZoom).catch(() => {}) : (probe.onload = findZoom);
  addEventListener('resize', findZoom);

  // ---------- ingresso: velo, foto, titolo, pulsanti, numeri ----------
  const tagWords = splitWords(document.querySelector('.hero__tag'));
  const totalEl = document.querySelector('.hero__stats [data-count-total]');
  const cnt = { v: 0 };
  const intro = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } })
    .from(media, { scale: 1.3, duration: 2.4, ease: 'expo.out' }, 0)
    // dopo il loading il logo "esce": il viola si chiude dal fuori verso il logo (lo zoom dello scroll, al contrario)
    .fromTo(zoom, { z: 7 }, { z: 1, duration: 2.1, ease: 'expo.inOut', onUpdate: () => setZoom(zoom.z) }, 0)
    .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0)
    .from('.glow', { scale: 0.4, duration: 2.6, stagger: 0.12, ease: 'expo.out' }, 0)
    .from('.hero__chip', { autoAlpha: 0, y: 18, duration: 0.9 }, 0.3)
    .from(tagWords, { yPercent: 110, duration: 1, stagger: 0.035 }, 0.6)
    .from('.hero__ctas .btn', { autoAlpha: 0, y: 22, scale: 0.94, duration: 0.9, stagger: 0.1 }, 0.95)
    .from('.hero__stats li', { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.1 }, 1.1)
    .to(cnt, { v: exhibitors.length, duration: 1.6, ease: 'power2.out', onUpdate: () => { totalEl.textContent = Math.round(cnt.v); } }, 1.1)
    .from('.nav', { autoAlpha: 0, y: -12, duration: 0.8 }, 0.9)
    .from('.hero__hint', { autoAlpha: 0, duration: 0.8 }, 1.5);
  GO.then(() => intro.play());   // parte quando il loading si apre in due

  // ---------- con lo scroll: si vola dentro il logo, poi Nails / Make-up / Hair ----------
  const wordsEls = gsap.utils.toArray('.hero__words li').map((li) => {
    const t = li.textContent; li.textContent = '';
    [...t].forEach((ch) => { const sp = el('span', 'wc', ch); li.append(sp); });
    return li;
  });
  const zoomTo = mobile ? 70 : 48;
  const htl = gsap.timeline({
    scrollTrigger: { trigger: heroEl, start: 'top top', end: () => '+=' + innerHeight * (mobile ? 4 : 5), pin: '.hero__pin', scrub: 0.8, invalidateOnRefresh: true,
      onToggle: (self) => { if (self.isActive) kb.pause(); else if (self.progress === 0) kb.play(); } },
    defaults: { ease: 'none' },
  });
  htl.to('.hero__copy', { opacity: 0, y: -40, duration: 0.5, ease: 'power2.in' }, 0)
    .to(['.hero__hint', '.badge'], { opacity: 0, duration: 0.3 }, 0)
    .fromTo(zoom, { z: 1 }, { z: zoomTo, duration: 1.6, ease: 'power3.in', onUpdate: () => setZoom(zoom.z), immediateRender: false }, 0)
    .to('.hero__shade .glow, .hero__rings', { opacity: 0, duration: 0.6 }, 0.4)
    .to(shade, { opacity: 0, duration: 0.35 }, 1.25)
    .fromTo(media, { scale: 1.18 }, { scale: 1, duration: 1.6, ease: 'power2.out' }, 0)
    .to('.hero__tint', { opacity: 1, duration: 0.4 }, 1.35);
  const showWord = (i, at) => {
    const li = wordsEls[i];
    htl.set(li, { opacity: 1 }, at)
      .fromTo(li.children, { yPercent: 70, opacity: 0, filter: 'blur(14px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.45, stagger: 0.03, ease: 'power3.out' }, at);
    if (i < wordsEls.length - 1) htl.to(li.children, { yPercent: -60, opacity: 0, filter: 'blur(10px)', duration: 0.3, stagger: 0.015, ease: 'power2.in' }, at + 0.8);
  };
  // il video scorre da 1.0 a 5.0 della timeline; fasi del video: unghie 0-3,3 s, make-up 3,3-6 s, capelli 6-10 s
  const V0 = 1.0, V1 = 5.0, vAt = (sec) => V0 + (sec / 10) * (V1 - V0);
  // il fotogramma si ricava dal tempo della timeline (non da un tween proprio, che un refresh di ScrollTrigger può riportare a 0)
  const syncVid = () => seek(gsap.utils.clamp(0, 1, (htl.time() - V0) / (V1 - V0)) * (vDur() - 0.05));
  htl.eventCallback('onUpdate', syncVid);
  ScrollTrigger.addEventListener('refresh', syncVid);
  showWord(0, vAt(0.5));
  showWord(1, vAt(3.4));
  showWord(2, vAt(6.2));
  htl.to({}, { duration: 0.4 }, V1);   // pausa sull'ultima parola prima di uscire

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
    // parole che salgono e passano dal fuori fuoco al nitido
    gsap.from(splitWords(h), { yPercent: 110, opacity: 0, filter: 'blur(10px)', duration: 1.1, stagger: 0.06, ease: 'power4.out', clearProps: 'filter', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });

  // ---------- espositori: la nuvola si compone in griglia con lo scroll ----------
  const cls = gsap.utils.toArray('.cl');
  const rnd = gsap.utils.random;
  const cloudTl = gsap.timeline({
    scrollTrigger: { trigger: '.cloud', start: 'top top', end: () => '+=' + innerHeight * (mobile ? 1.3 : 1.8), pin: '.cloud__pin', scrub: 1, invalidateOnRefresh: true },
  });
  // valori casuali estratti UNA volta: con invalidateOnRefresh, valori calcolati al volo cambiavano a ogni refresh
  // di ScrollTrigger e le tessere saltavano in posizioni nuove proprio entrando nella sezione
  const seed = cls.map(() => ({ d: rnd(0, 0.015 * cls.length), x: rnd(-0.55, 0.55), y: rnd(-0.55, 0.55), s: rnd(0.35, 1.7), r: rnd(-35, 35), o: rnd(0.15, 0.75) }));
  cloudTl.fromTo(cls, {
    x: (i) => seed[i].x * innerWidth, y: (i) => seed[i].y * innerHeight,
    scale: (i) => seed[i].s, rotation: (i) => seed[i].r, opacity: (i) => seed[i].o,
  }, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, ease: 'power2.inOut', stagger: (i) => seed[i].d, duration: 1 }, 0)
    .fromTo('.cloud__head', { scale: 1.25, y: () => innerHeight * 0.18 }, { scale: 1, y: 0, ease: 'power2.inOut', duration: 1 }, 0)
    .fromTo('.cloud__cta', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.95)
    .to('.cloud__glow--a', { xPercent: 30, yPercent: 20, duration: 1.3, ease: 'none' }, 0)
    .to('.cloud__glow--b', { xPercent: -30, yPercent: -20, duration: 1.3, ease: 'none' }, 0);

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
    // lettere raggruppate per parola: il titolo va a capo solo tra una parola e l'altra
    text.split(' ').forEach((word, wi) => {
      if (wi) t.append(' ');
      const wd = el('span', 'lw'); wd.setAttribute('aria-hidden', 'true');
      [...word].forEach((ch) => {
        const l = el('span', 'l');
        const a1 = el('span', 'l__a', ch), b1 = el('span', 'l__b', ch);
        l.append(a1, b1); wd.append(l); tops.push(a1); bots.push(b1);
      });
      t.append(wd);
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

  // ---------- 010 · fascia ticket ----------
  gsap.fromTo('.ticket__run', { xPercent: 0 }, { xPercent: -45, ease: 'none', scrollTrigger: { trigger: '.ticket', start: 'top bottom', end: 'bottom top', scrub: true } });

  // nav: sfondo pieno dopo l'hero
  const navEl = document.querySelector('.nav');
  ScrollTrigger.create({ trigger: '.manifesto', start: 'top 60px', onEnter: () => navEl.classList.add('is-solid'), onLeaveBack: () => navEl.classList.remove('is-solid') });

  // i loghi arrivano in differita e cambiano le altezze: ricalcola i trigger (con debounce)
  let rt;
  // solo se l'altezza della pagina è cambiata davvero: un refresh a metà scroll fa scattare le sezioni pinnate
  let lastH = document.documentElement.scrollHeight;
  const refreshSoon = () => { clearTimeout(rt); rt = setTimeout(() => {
    const h = document.documentElement.scrollHeight;
    if (h !== lastH) { lastH = h; ScrollTrigger.refresh(); }
  }, 150); };
  ScrollTrigger.addEventListener('refresh', () => { lastH = document.documentElement.scrollHeight; });
  document.querySelectorAll('img').forEach((i) => { if (!i.complete) i.addEventListener('load', refreshSoon, { once: true }); });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  // il ritorno da una scheda parte quando la pagina è pronta (layout e trigger calcolati)
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();

// ---------- interazioni extra della prima pagina ----------
(() => {
  const { gsap } = window;
  if (!gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = document.querySelector('.hero');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // barra di avanzamento dello scroll, in scaleX
  const bar = document.createElement('i'); bar.className = 'scrollbar'; document.body.append(bar);
  const setBar = gsap.quickSetter(bar, 'scaleX');
  const upd = () => setBar(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  addEventListener('scroll', upd, { passive: true }); upd();
  if (!hero) return;
  // luce viola che segue il puntatore (o il dito) nella hero
  const spot = document.createElement('span'); spot.className = 'hero__spot'; spot.setAttribute('aria-hidden', 'true');
  hero.querySelector('.hero__bg').append(spot);
  const sx = gsap.quickTo(spot, 'x', { duration: 0.8, ease: 'power3.out' }), sy = gsap.quickTo(spot, 'y', { duration: 0.8, ease: 'power3.out' });
  sx(innerWidth / 2); sy(innerHeight / 2);
  hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); sx(e.clientX - r.left); sy(e.clientY - r.top); });
  // pulsanti magnetici
  if (fine) document.querySelectorAll('.hero__ctas .btn, .nav__cta, .cloud__cta').forEach((b) => {
    const mx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' }), my = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.35); my((e.clientY - r.top - r.height / 2) * 0.35); });
    b.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
  // al tocco: un'onda viola parte dal dito
  hero.addEventListener('pointerdown', (e) => {
    const r = hero.getBoundingClientRect();
    const w = document.createElement('span'); w.className = 'hero__ripple'; w.setAttribute('aria-hidden', 'true');
    w.style.left = `${e.clientX - r.left}px`; w.style.top = `${e.clientY - r.top}px`;
    hero.querySelector('.hero__bg').append(w);
    gsap.fromTo(w, { scale: 0, opacity: 0.7 }, { scale: 1, opacity: 0, duration: 1.2, ease: 'power3.out', onComplete: () => w.remove() });
  });
})();
