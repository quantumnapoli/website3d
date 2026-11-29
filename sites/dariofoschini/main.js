(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // Nav: sfondo pieno dopo il primo scroll
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  // Menu mobile (funziona anche senza animazioni)
  const burger = $('.nav__burger');
  const menu = $('#menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
    document.documentElement.classList.toggle('menu-open', open);
    if (open) {
      menu.hidden = false;
      if (hasGsap && !reduce) {
        gsap.fromTo(menu, { clipPath: 'circle(0% at calc(100% - 44px) 40px)' }, { clipPath: 'circle(150% at calc(100% - 44px) 40px)', duration: .7, ease: 'power3.inOut' });
        gsap.fromTo('.menu__list a', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .6, stagger: .06, delay: .2, ease: 'power3.out' });
      } else menu.style.clipPath = 'none';
    } else if (hasGsap && !reduce) {
      gsap.to(menu, { clipPath: 'circle(0% at calc(100% - 44px) 40px)', duration: .5, ease: 'power3.inOut', onComplete: () => { menu.hidden = true; } });
    } else menu.hidden = true;
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
  }

  // Instagram: se la funzione /api/instagram ha un token, sostituisce la griglia con gli ultimi post
  const instaGrid = $('[data-insta]');
  if (instaGrid && location.protocol.startsWith('http')) {
    fetch('/api/instagram', { headers: { Accept: 'application/json' } })
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.items) || !data.items.length) return;
        const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const label = { VIDEO: 'Video', CAROUSEL_ALBUM: 'Album' };
        instaGrid.innerHTML = data.items.slice(0, 6).map((m) => {
          const url = /^https:\/\//.test(m.link) ? m.link : 'https://www.instagram.com/dario.foschini/';
          const img = /^https:\/\//.test(m.image) ? m.image : '';
          const cap = esc(m.caption || '');
          return `<a class="insta__item" href="${esc(url)}" target="_blank" rel="noopener">`
            + `<img src="${esc(img)}" alt="${cap ? cap.slice(0, 120) : 'Post Instagram di Dario Foschini'}" loading="lazy" decoding="async">`
            + (label[m.type] ? `<span class="insta__type">${label[m.type]}</span>` : '')
            + (cap ? `<span class="insta__cap">${cap}</span>` : '') + '</a>';
        }).join('');
        instaGrid.classList.add('is-live');
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      })
      .catch(() => {});
  }

  if (!hasGsap || reduce) {
    document.documentElement.classList.add('no-scrub');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const fine = window.matchMedia('(pointer: fine)').matches;
  const mobile = () => window.innerWidth <= 960;

  // Divide un elemento in parole mascherate, conservando <em>, <span>, <br>
  const splitWords = (el) => {
    if (el.dataset.split) return $$('.w > span', el);
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') walk(child);
      });
    };
    walk(el);
    el.dataset.split = '1';
    return $$('.w > span', el);
  };

  /* ---------- 1. Sezioni bloccate (create per prime: spostano tutto ciò che segue) ---------- */

  // Metodo: tre pilastri che si alternano
  const method = $('.method');
  const pillars = $$('.pillar');
  method.classList.add('js-pin');
  gsap.set(pillars, { autoAlpha: 0, y: 50 });
  gsap.set(pillars[0], { autoAlpha: 1, y: 0 });
  gsap.timeline({
    scrollTrigger: { trigger: '.method__pin', start: 'top top', end: () => '+=' + window.innerHeight * (mobile() ? 1.4 : 1.8), pin: true, scrub: .6, invalidateOnRefresh: true }
  })
    .to('.method__progress span', { scaleX: 1 / 3, duration: 1, ease: 'none' })
    .to(pillars[0], { autoAlpha: 0, y: -50, duration: .5 })
    .to(pillars[1], { autoAlpha: 1, y: 0, duration: .5 }, '<.2')
    .to('.method__progress span', { scaleX: 2 / 3, duration: 1, ease: 'none' })
    .to(pillars[1], { autoAlpha: 0, y: -50, duration: .5 })
    .to(pillars[2], { autoAlpha: 1, y: 0, duration: .5 }, '<.2')
    .to('.method__progress span', { scaleX: 1, duration: 1, ease: 'none' });

  // Manifesto: le frasi escono e entrano parola per parola (docs/gsap/006)
  const manifesto = $('.manifesto');
  if (manifesto) {
    manifesto.classList.add('js-manifesto');
    const paras = $$('.manifesto__p', manifesto).map(splitWords);
    const dots = $$('.manifesto__dots span', manifesto);
    paras.slice(1).forEach((words) => gsap.set(words, { yPercent: -100 }));
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.manifesto__pin', start: 'top top', end: () => '+=' + window.innerHeight * 2.2, pin: true, scrub: true, invalidateOnRefresh: true }
    });
    tl.to(dots[0], { '--p': 1, duration: 1.4, ease: 'none' }, 0);
    paras.forEach((words, i) => {
      if (!paras[i + 1]) return;
      tl.to(words, { yPercent: 100, stagger: .05, duration: .6, ease: 'power4.in' }, '>');
      tl.to(paras[i + 1], { yPercent: 0, stagger: .05, duration: .6, ease: 'power4.out' }, '>-.1');
      tl.to(dots[i + 1], { '--p': 1, duration: 1.2, ease: 'none' }, '<');
    });
    gsap.fromTo('.manifesto__media img', { scale: 1.12, rotate: -2 }, {
      scale: 1, rotate: 2, ease: 'none',
      scrollTrigger: { trigger: '.manifesto__pin', start: 'top bottom', end: () => '+=' + window.innerHeight * 3.2, scrub: true, invalidateOnRefresh: true }
    });
  }

  /* ---------- 2. Hero ---------- */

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

  const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero__word', { xPercent: -22, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__person', { yPercent: 10, scale: 1.04, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__rings', { scale: 1.5, opacity: 0, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__text', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { ...heroST, end: '70% top' } });
  gsap.to('.hero__float--polaroid', { y: -160, rotate: 6, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__float--badge', { y: -90, ease: 'none', scrollTrigger: heroST });

  if (fine) {
    const layers = [
      ['.hero__word', 18], ['.hero__rings', -14], ['.hero__figure', -8],
      ['.hero__float--badge', -26], ['.hero__float--polaroid', 30]
    ].map(([sel, d]) => ({ x: gsap.quickTo(sel, 'x', { duration: .9, ease: 'power3' }), y: gsap.quickTo(sel, 'y', { duration: .9, ease: 'power3' }), d }));
    $('.hero').addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - .5, ny = e.clientY / window.innerHeight - .5;
      layers.forEach((l) => { l.x(nx * l.d); l.y(ny * l.d * .6); });
    });
  }

  // Brina che sale come respiro nel freddo
  const cvs = $('.hero__frost');
  if (cvs) {
    const ctx = cvs.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, flakes = [], visible = true;
    const count = () => (window.innerWidth < 700 ? 40 : 110);
    const spawn = (anyY) => ({
      x: Math.random() * w, y: anyY ? Math.random() * h : h + 10,
      r: (Math.random() * 1.6 + .4) * dpr, s: (Math.random() * .35 + .12) * dpr,
      drift: Math.random() * Math.PI * 2, a: Math.random() * .5 + .2
    });
    let lastW = 0;
    const resize = () => {
      // su mobile la barra dell'indirizzo cambia l'altezza: rigenera solo se cambia la larghezza
      if (cvs.offsetWidth === lastW && flakes.length) { h = cvs.height = cvs.offsetHeight * dpr; return; }
      lastW = cvs.offsetWidth;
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

  /* ---------- 3. Metodo: video del respiro solo quando è a schermo ---------- */

  const breath = $('.method__video');
  if (breath) {
    ScrollTrigger.create({
      trigger: '.method', start: 'top 90%', end: 'bottom top',
      onToggle: (self) => { if (self.isActive) { breath.preload = 'auto'; breath.play().catch(() => {}); } else breath.pause(); }
    });
  }

  /* ---------- 4. Il freddo: video guidato dallo scroll ---------- */

  const ice = $('.ice');
  const video = ice && $('.ice__video', ice);
  if (ice && video) {
    const steps = $$('.ice__step', ice);
    const temp = $('.ice__temp-n', ice);
    const state = { t: 0, deg: 18 };
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: ice, start: 'top top', end: 'bottom bottom', scrub: .5 } });
    tl.to(state, { t: 1, duration: 10 }, 0)
      .to(state, { deg: 2, duration: 8, onUpdate: () => { temp.textContent = Math.round(state.deg); } }, 1)
      .to('.ice__bar span', { scaleX: 1, duration: 10 }, 0)
      .fromTo('.ice__media', { scale: 1.08 }, { scale: 1, duration: 10 }, 0);
    const slots = [[0, 2.2], [2.4, 4.8], [5, 7.4], [7.6, 10]];
    steps.forEach((el, i) => {
      const [from, to] = slots[i];
      const words = splitWords(el);
      tl.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: .5, stagger: .05, ease: 'power3.out' }, from)
        .fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: .2 }, from);
      if (i < steps.length - 1) tl.to(words, { yPercent: -110, duration: .4, stagger: .03, ease: 'power2.in' }, to - .55);
    });

    let ready = false;
    const markReady = () => { ready = true; ice.classList.add('is-loaded'); };
    if (video.readyState >= 2) markReady(); else video.addEventListener('loadeddata', markReady, { once: true });
    video.pause();
    let visible = false;
    ScrollTrigger.create({ trigger: ice, start: 'top bottom', end: 'bottom top', onToggle: (self) => { visible = self.isActive; } });
    gsap.ticker.add(() => {
      if (!visible || !ready || video.seeking || !video.duration) return;
      const target = state.t * (video.duration - .05);
      if (Math.abs(video.currentTime - target) > 1 / 30) video.currentTime = target;
    });
  }

  /* ---------- 5. Servizi ---------- */

  const cards = $$('.card');
  const mm = gsap.matchMedia();
  // Desktop: le schede si inclinano seguendo il mouse (docs/gsap/039)
  mm.add('(min-width: 961px) and (pointer: fine)', () => {
    const offs = cards.map((card) => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
      const move = (e) => {
        const b = card.getBoundingClientRect();
        ry(((e.clientX - b.left) / b.width - .5) * 10);
        rx(-((e.clientY - b.top) / b.height - .5) * 8);
      };
      const leave = () => { rx(0); ry(0); };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      return () => { card.removeEventListener('pointermove', move); card.removeEventListener('pointerleave', leave); };
    });
    return () => { offs.forEach((f) => f()); gsap.set(cards, { clearProps: 'transform' }); };
  });
  // Mobile: mazzo di carte impilate (docs/gsap/018)
  mm.add('(max-width: 960px)', () => {
    const place = () => cards.forEach((card) => {
      card.style.top = Math.min(76, window.innerHeight - card.offsetHeight - 16) + 'px';
    });
    place();
    window.addEventListener('resize', place);
    const tweens = cards.slice(0, -1).map((card, i) => gsap.to(card, {
      scale: .9, rotation: i % 2 ? 2 : -2, '--dim': .5, ease: 'none',
      scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 30%', scrub: true }
    }));
    return () => { window.removeEventListener('resize', place); tweens.forEach((t) => t.scrollTrigger.kill()); cards.forEach((c) => { c.style.top = ''; }); gsap.set(cards, { clearProps: 'all' }); };
  });

  /* ---------- 6. Doppia fascia in direzioni opposte (docs/gsap/024) ---------- */

  const rowA = $('.marquee__row--a p');
  const rowB = $('.marquee__row--b p');
  if (rowA && rowB) {
    document.fonts.ready.then(() => {
      gsap.to(rowA, { x: () => -rowA.scrollWidth / 2, ease: 'none', duration: 28, repeat: -1 });
      gsap.fromTo(rowB, { x: () => -rowB.scrollWidth / 2 }, { x: 0, ease: 'none', duration: 28, repeat: -1 });
    });
    gsap.fromTo('.marquee__row--a', { xPercent: 4 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: .4 } });
    gsap.fromTo('.marquee__row--b', { xPercent: -8 }, { xPercent: 4, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: .4 } });
  }

  /* ---------- 6b. Testimonianze e Instagram ---------- */

  gsap.from('.voice', { y: 60, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.voices__track', start: 'top 85%', once: true } });
  mm.add('(min-width: 961px)', () => {
    // colonne a velocità diverse (docs/gsap/034)
    const t = gsap.fromTo('.voice:nth-child(2n)', { yPercent: 22 }, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.voices__track', start: 'top bottom', end: 'bottom top', scrub: true } });
    return () => t.scrollTrigger.kill();
  });
  gsap.from('.insta__item', { scale: .86, opacity: 0, duration: .9, stagger: { each: .08, from: 'start' }, ease: 'power3.out', scrollTrigger: { trigger: '.insta__grid', start: 'top 85%', once: true } });

  /* ---------- 7. Titoli parola per parola (docs/gsap/005) e reveal ---------- */

  $$('.section-title, .method__head h2').forEach((title) => {
    const words = splitWords(title);
    gsap.from(words, { yPercent: 110, duration: 1, stagger: .06, ease: 'power4.out', scrollTrigger: { trigger: title, start: 'top 85%', once: true } });
  });
  $$('[data-reveal]').forEach((el) => {
    if (el.classList.contains('section-title')) return;
    gsap.from(el, { y: 36, opacity: 0, duration: .9, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  gsap.to(['.about__polaroid', '.about__photos figcaption'], {
    y: -40, rotate: 7, ease: 'none',
    scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true }
  });
  gsap.fromTo('.steps__bg', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- 8. Contatti: spotlight sul titolo (docs/gsap/044) ---------- */

  const spot = $('.spot');
  if (spot) {
    const xTo = gsap.quickTo(spot, '--x', { duration: .45, ease: 'back.out(1.6)' });
    const yTo = gsap.quickTo(spot, '--y', { duration: .45, ease: 'back.out(1.6)' });
    const unit = (v) => v;
    gsap.set(spot, { '--x': 50, '--y': 50, '--r': 0 });
    if (fine) {
      const section = $('.contact');
      section.addEventListener('pointerenter', () => gsap.to(spot, { '--r': 110, duration: .6, ease: 'power3.out' }));
      section.addEventListener('pointerleave', () => gsap.to(spot, { '--r': 0, duration: .5, ease: 'power3.in' }));
      section.addEventListener('pointermove', (e) => {
        const b = spot.getBoundingClientRect();
        xTo(unit(gsap.utils.clamp(-20, 120, (e.clientX - b.left) / b.width * 100)));
        yTo(unit(gsap.utils.clamp(-50, 150, (e.clientY - b.top) / b.height * 100)));
      });
    } else {
      // touch: il cerchio "respira" da solo e attraversa il titolo
      const breathe = gsap.timeline({ repeat: -1, paused: true })
        .fromTo(spot, { '--x': 0 }, { '--x': 100, duration: 8, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .fromTo(spot, { '--r': 20 }, { '--r': 90, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
      ScrollTrigger.create({ trigger: spot, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? breathe.play() : breathe.pause()) });
    }
  }

  // le posizioni dipendono da immagini e font: ricalcola quando è tutto caricato
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
