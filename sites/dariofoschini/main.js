(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Piccole cose che funzionano sempre ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  const clock = $('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 20000);
  }

  // Divide in parole mascherate (.w > span), conservando <em>, <br> e altri tag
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
        } else if (child.nodeType === 1 && child.tagName !== 'BR' && child.tagName !== 'IMG') walk(child);
      });
    };
    walk(el);
    el.dataset.split = '1';
    return $$('.w > span', el);
  };
  // Divide in lettere (span), spazi compresi
  const splitLetters = (el) => {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split('').map((c) => `<span aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    return $$('span', el);
  };

  /* ---------- Instagram: feed live se c'è il token, altrimenti immagini del sito ---------- */
  const gramCols = $$('[data-gram] .gram__col');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fillGram = (items) => {
    if (!gramCols.length || !items.length) return;
    const perCol = 5;
    gramCols.forEach((col, c) => {
      let html = '';
      for (let k = 0; k < perCol; k++) {
        const m = items[(c * 3 + k * 2) % items.length];
        html += `<a class="gram__item" href="${esc(m.link)}" target="_blank" rel="noopener">`
          + `<img src="${esc(m.image)}" alt="${esc(m.alt)}" loading="lazy" decoding="async">`
          + (m.caption ? `<span class="gram__cap">${esc(m.caption)}</span>` : '') + '</a>';
      }
      col.innerHTML = html;
    });
  };
  const tpl = $('#gram-fallback');
  const fallback = tpl ? $$('a', tpl.content).map((a) => ({ link: a.getAttribute('href'), image: a.dataset.src, alt: a.dataset.alt, caption: '' })) : [];
  fillGram(fallback);
  if (gramCols.length && location.protocol.startsWith('http')) {
    fetch('/api/instagram', { headers: { Accept: 'application/json' } })
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.items) || !data.items.length) return;
        const live = data.items
          .filter((m) => /^https:\/\//.test(m.link) && /^https:\/\//.test(m.image))
          .map((m) => ({ link: m.link, image: m.image, alt: (m.caption || 'Post Instagram di Dario Foschini').slice(0, 120), caption: (m.caption || '').slice(0, 140) }));
        if (live.length) { fillGram(live); if (window.ScrollTrigger) ScrollTrigger.refresh(); }
      })
      .catch(() => {});
  }

  /* ---------- Menu ---------- */
  const menuBtn = $('.nav__menu');
  const menu = $('#menu');
  let lenis = null;
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('span').textContent = open ? 'Chiudi' : 'Menu';
    document.documentElement.classList.toggle('menu-open', open);
    if (lenis) (open ? lenis.stop() : lenis.start());
    if (open) {
      menu.hidden = false;
      if (hasGsap && !reduce) {
        gsap.fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .8, ease: 'expo.inOut' });
        gsap.fromTo('.menu__item', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, stagger: .05, delay: .25, ease: 'expo.out' });
      } else menu.style.clipPath = 'none';
    } else if (hasGsap && !reduce) {
      gsap.to(menu, { clipPath: 'inset(0% 0% 100% 0%)', duration: .6, ease: 'expo.inOut', onComplete: () => { menu.hidden = true; } });
    } else menu.hidden = true;
  };
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
  }

  if (!hasGsap || reduce) {
    document.documentElement.classList.add('no-scrub');
    document.documentElement.classList.remove('is-loading');
    const ld = $('.loader');
    if (ld) ld.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Scroll fluido (Lenis) sincronizzato con ScrollTrigger ---------- */
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop(); // fermo durante il caricamento
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id.length > 1 && $(id);
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.4 }); else target.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- Menu: lettere che scorrono al passaggio (docs/gsap/041) ---------- */
  $$('[data-roll]').forEach((el) => {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    const row = (cls) => `<span class="roll__row ${cls}" aria-hidden="true">${text.split('').map((c) => `<span>${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span>`;
    el.innerHTML = row('') + row('roll__row--hidden');
    if (!fine) return;
    const vis = $$('.roll__row:not(.roll__row--hidden) span', el);
    const hid = $$('.roll__row--hidden span', el);
    el.closest('a').addEventListener('mouseenter', (e) => {
      if (gsap.isTweening(vis)) return;
      const b = el.getBoundingClientRect();
      const from = Math.max(0, Math.min(vis.length - 1, Math.floor((e.clientX - b.left) / b.width * vis.length)));
      const cfg = { yPercent: 100, ease: 'back.out(2)', duration: .6, stagger: { each: .023, from } };
      gsap.to(vis, cfg);
      gsap.to(hid, { ...cfg, onComplete: () => gsap.set([vis, hid], { clearProps: 'all' }) });
    });
  });

  /* ========== 1. Sezioni bloccate, in ordine dall'alto (spostano tutto ciò che segue) ========== */

  // INTRO: le parole sparse si ricompongono in un paragrafo (docs/gsap/004)
  const introText = $('.intro__text');
  if (introText) {
    introText.innerHTML = introText.textContent.trim().split(/\s+/).map((w) => '<span class="iw">' + w + '</span>').join(' ');
    const words = $$('.iw', introText);
    // il pin nasce subito (serve all'ordine delle sezioni sotto); le parole partono solo a font caricato
    const introPin = ScrollTrigger.create({ trigger: '.intro', start: 'top top', end: () => '+=' + window.innerHeight * 1.3, pin: '.intro__pin', invalidateOnRefresh: true });
    gsap.set(introText, { autoAlpha: 0 });
    const spread = [.42, .3, .5, .36, .46, .28, .4]; // scostamenti fissi: niente nuovi valori casuali a ogni refresh
    let built = null;
    const build = () => {
      if (built) { built.scrollTrigger.kill(); built.kill(); gsap.set(words, { clearProps: 'x,opacity' }); }
      // righe calcolate sul font definitivo
      const lines = [];
      let last = null;
      words.forEach((w) => { if (w.offsetTop !== last) { lines.push([]); last = w.offsetTop; } lines[lines.length - 1].push(w); });
      built = gsap.timeline({
        scrollTrigger: { trigger: '.intro', start: 'top 75%', end: () => introPin.start + window.innerHeight * .9, scrub: .6, invalidateOnRefresh: true }
      });
      lines.forEach((line, i) => {
        const dir = i % 2 ? 1 : -1;
        built.fromTo(line,
          { x: () => dir * window.innerWidth * spread[i % spread.length], opacity: .12 },
          { x: 0, opacity: 1, stagger: .08, ease: 'power2.out', duration: 1 }, 0);
      });
      gsap.set(introText, { autoAlpha: 1 });
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { build(); ScrollTrigger.refresh(); });
    let rw = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== rw) { rw = window.innerWidth; build(); } });
  }

  // METODO: tre pannelli che si inclinano in 3D mentre il successivo sale (docs/gsap/031)
  $$('.pillar').forEach((pillar) => {
    const wrap = $('.pillar__wrap', pillar);
    const card = $('.pillar__card', pillar);
    gsap.to(card, {
      rotationZ: gsap.utils.random(-5, 5), scale: .7, rotationX: 40, ease: 'power1.in',
      scrollTrigger: { pin: wrap, trigger: pillar, start: 'top top', end: () => '+=' + window.innerHeight, scrub: true, invalidateOnRefresh: true }
    });
    gsap.to(card, {
      autoAlpha: 0, ease: 'power1.in',
      scrollTrigger: { trigger: card, start: 'top -80%', end: () => '+=' + window.innerHeight * .2, scrub: true, invalidateOnRefresh: true }
    });
    gsap.from($$('.pillar__top h3, .pillar__num', pillar), { yPercent: 40, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: pillar, start: 'top 70%', once: true } });
  });
  const breath = $('.pillar__bg');
  if (breath) {
    ScrollTrigger.create({
      trigger: '.pillar--breath', start: 'top bottom', end: () => '+=' + window.innerHeight * 2.2,
      onToggle: (s) => { if (s.isActive) { breath.preload = 'auto'; breath.play().catch(() => {}); } else breath.pause(); }
    });
  }

  // LA MIA STORIA: frasi che salgono lettera per lettera (docs/gsap/009)
  const story = $('.story');
  if (story) {
    story.classList.add('js-story');
    const lines = $$('.story__line', story);
    // lettere raggruppate per parola, così su mobile la frase va a capo tra le parole
    const letters = lines.map((line) => {
      const text = line.textContent.trim();
      line.setAttribute('aria-label', text);
      line.innerHTML = text.split(' ')
        .map((word) => '<span class="sw" aria-hidden="true">' + word.split('').map((c) => '<span>' + c + '</span>').join('') + '</span>')
        .join(' ');
      return $$('.sw > span', line);
    });
    const counter = $('[data-story-n]', story);
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: story, start: 'top top', end: () => '+=' + window.innerHeight * 4, pin: '.story__pin', scrub: true,
        onUpdate: (s) => { counter.textContent = String(Math.min(lines.length, Math.floor(s.progress * lines.length) + 1)).padStart(2, '0'); }
      }
    });
    // valori fissi in vh e fromTo: con from() + invalidateOnRefresh le posizioni di partenza venivano registrate già spostate
    lines.forEach((line, i) => {
      if (!lines[i + 1]) return;
      tl.to(line, { yPercent: -50, y: '-50vh', ease: 'power4.in' })
        .to(letters[i], { yPercent: -50, y: '-50vh', stagger: -.02, ease: 'power2.in' }, '<')
        .fromTo(lines[i + 1], { yPercent: 50, y: '50vh' }, { yPercent: 0, y: 0, ease: 'power4.out' }, '<')
        .fromTo(letters[i + 1], { yPercent: 50, y: '50vh' }, { yPercent: 0, y: 0, stagger: -.02, ease: 'power2.out' }, '<');
    });
    gsap.from('.story__photo', { y: 60, rotate: 6, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: story, start: 'top 60%', once: true } });
  }

  /* ========== 2. Hero ========== */

  const wordA = $('.hero__word--a');
  const wordB = $('.hero__word--b');
  const lettersA = splitLetters(wordA);
  const lettersB = splitLetters(wordB);
  const heroUi = ['.hero__top > *', '.hero__bottom > *', '.hero__scroll'];

  // Il nome entra sempre per intero: la dimensione si calcola sulla larghezza reale di "FOSCHINI"
  const heroTitle = $('.hero__title');
  const fitHero = () => {
    const probe = document.createElement('span');
    probe.textContent = wordB.getAttribute('aria-label') || 'Foschini';
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;text-transform:uppercase;font-weight:500;letter-spacing:-.065em;font-size:100px;font-family:' + getComputedStyle(heroTitle).fontFamily;
    document.body.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    const gutter = parseFloat(getComputedStyle(wordB).paddingLeft) || 16;
    const avail = heroTitle.clientWidth - gutter * 2 - 6; // piccolo margine per l'ultima lettera
    const size = Math.min(360, Math.max(48, 100 * avail / w));
    heroTitle.style.setProperty('--hero-size', size.toFixed(2) + 'px');
  };
  fitHero();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitHero);
  let fitW = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== fitW) { fitW = window.innerWidth; fitHero(); } });

  // stato iniziale, prima che il caricamento si apra: niente lampi di contenuto
  gsap.set([wordA, wordB], { overflow: 'hidden', perspective: 900 });
  gsap.set([lettersA, lettersB], { yPercent: 115, rotationX: -88, transformOrigin: '50% 100% -0.3em', opacity: 0 });
  gsap.set('.hero__person', { opacity: 0, yPercent: 12, scale: 1.05, transformOrigin: '50% 100%' });
  gsap.set(heroUi, { y: 24, opacity: 0 });
  gsap.set('.hero__light', { opacity: 0 });

  // Entrata della hero: le lettere salgono ruotando in 3D dal centro e si stringono come un'espirazione,
  // poi Dario emerge dal basso davanti alla scritta
  const playIntro = () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to('.hero__light', { opacity: 1, duration: 2.4, ease: 'power2.out' }, 0)
      .to(lettersA, { yPercent: 0, rotationX: 0, opacity: 1, duration: 1.6, stagger: { each: .06, from: 'center' } }, .05)
      .to(lettersB, { yPercent: 0, rotationX: 0, opacity: 1, duration: 1.6, stagger: { each: .05, from: 'center' } }, .2)
      // spaziatura in px (GSAP leggeva "-.065em" come 0 e l'ultima lettera usciva dallo schermo)
      .fromTo([wordA, wordB],
        { letterSpacing: () => parseFloat(getComputedStyle(heroTitle).fontSize) * .12 + 'px' },
        { letterSpacing: () => parseFloat(getComputedStyle(heroTitle).fontSize) * -.065 + 'px', duration: 2.4, ease: 'expo.inOut',
          onComplete: () => gsap.set([wordA, wordB], { clearProps: 'letterSpacing' }) }, 0)
      .to('.hero__person', { opacity: 1, yPercent: 0, scale: 1, duration: 1.8 }, .7)
      .to(heroUi, { y: 0, opacity: 1, duration: 1.1, stagger: .07 }, 1.3);
    return tl;
  };

  // CARICAMENTO: un respiro mentre arrivano font e ritratto, poi il cerchio riempie lo schermo e si apre
  const loader = $('.loader');
  const countEl = $('[data-count]');
  const person = $('.hero__person');
  const waitImg = (img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }));
  const tasks = [document.fonts ? document.fonts.ready : Promise.resolve(), waitImg(person), new Promise((r) => setTimeout(r, 1800))];
  const prog = { v: 0, target: 0 };
  tasks.forEach((t) => Promise.resolve(t).then(() => { prog.target += 1 / tasks.length; }));
  const breathing = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 1.6, ease: 'sine.inOut' } })
    .to('.loader__fill', { scale: .62 }, 0)
    .to('.loader__ring', { scale: .94 }, 0)
    .to('.loader__in', { opacity: 0, duration: .4 }, 1.2)
    .to('.loader__out', { opacity: 1, duration: .4 }, 1.2);
  const counting = () => {
    prog.v += (prog.target - prog.v) * .08;
    countEl.textContent = String(Math.min(100, Math.round(prog.v * 100))).padStart(3, '0');
  };
  gsap.ticker.add(counting);
  const ready = Promise.race([Promise.all(tasks), new Promise((r) => setTimeout(r, 6000))]);
  // Audio del respiro, sintetizzato con Web Audio: forma e tempi esatti, sincronizzati col cerchio.
  // I browser lo fanno partire solo dopo un gesto, quindi a fine caricamento si sceglie se entrare con il suono.
  const INHALE = 2.5; // secondi di inspirazione, poi l'espirazione
  const EXHALE = 3.6;
  const playBreath = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    const t0 = ac.currentTime + .05;
    const out = ac.createDynamicsCompressor();
    out.threshold.value = -18; out.ratio.value = 3;
    const master = ac.createGain();
    master.gain.value = .9;
    out.connect(master).connect(ac.destination);

    // rumore "rosa" morbido come materia prima del respiro
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * .1848) * .2;
    }
    const noise = () => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; return s; };

    // inspirazione dal naso: più brillante, sale e si ferma
    const inSrc = noise();
    const inHp = ac.createBiquadFilter(); inHp.type = 'highpass'; inHp.frequency.value = 500;
    const inBp = ac.createBiquadFilter(); inBp.type = 'bandpass'; inBp.Q.value = .8;
    inBp.frequency.setValueAtTime(1100, t0);
    inBp.frequency.linearRampToValueAtTime(2300, t0 + INHALE);
    const inG = ac.createGain();
    inG.gain.setValueAtTime(0, t0);
    inG.gain.linearRampToValueAtTime(.35, t0 + .5);
    inG.gain.linearRampToValueAtTime(.6, t0 + INHALE * .8);
    inG.gain.linearRampToValueAtTime(0, t0 + INHALE);
    inSrc.connect(inHp).connect(inBp).connect(inG).connect(out);
    inSrc.start(t0); inSrc.stop(t0 + INHALE + .1);

    // espirazione dalla bocca: più calda, parte piena e si spegne lentamente
    const e0 = t0 + INHALE + .15;
    const exSrc = noise();
    const exLp = ac.createBiquadFilter(); exLp.type = 'lowpass';
    exLp.frequency.setValueAtTime(2200, e0);
    exLp.frequency.exponentialRampToValueAtTime(700, e0 + EXHALE);
    const exBp = ac.createBiquadFilter(); exBp.type = 'bandpass'; exBp.Q.value = .6; exBp.frequency.value = 850;
    const exG = ac.createGain();
    exG.gain.setValueAtTime(0, e0);
    exG.gain.linearRampToValueAtTime(.85, e0 + .35);
    exG.gain.exponentialRampToValueAtTime(.001, e0 + EXHALE);
    exSrc.connect(exLp).connect(exBp).connect(exG).connect(out);
    exSrc.start(e0); exSrc.stop(e0 + EXHALE + .1);

    // accordo basso che si gonfia con l'inspirazione e sfuma con l'espirazione
    const padG = ac.createGain();
    const padLp = ac.createBiquadFilter(); padLp.type = 'lowpass'; padLp.frequency.value = 900;
    padG.gain.setValueAtTime(0, t0);
    padG.gain.linearRampToValueAtTime(.045, t0 + INHALE);
    padG.gain.linearRampToValueAtTime(.03, e0 + 1);
    padG.gain.exponentialRampToValueAtTime(.0005, e0 + EXHALE + 1.5);
    padLp.connect(padG).connect(out);
    [[110, 'sine', 1], [164.81, 'sine', .7], [220.5, 'triangle', .35], [329.6, 'sine', .18]].forEach(([f, type, v]) => {
      const o = ac.createOscillator(); o.type = type; o.frequency.value = f;
      const g = ac.createGain(); g.gain.value = v;
      o.connect(g).connect(padLp);
      o.start(t0); o.stop(e0 + EXHALE + 1.6);
    });
    setTimeout(() => ac.close().catch(() => {}), (INHALE + EXHALE + 2.5) * 1000);
  };

  const finish = () => {
    loader.remove();
    document.documentElement.classList.remove('is-loading');
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
  };
  const coverScale = () => Math.hypot(window.innerWidth, window.innerHeight) / ($('.loader__fill').offsetWidth || 1) * 1.1;
  const hideLoaderUi = (tl) => tl.to(['.loader__top', '.loader__count', '.loader__note', '.loader__enter', '.loader__ring'], { opacity: 0, y: -16, duration: .5, ease: 'power2.in', stagger: .03 }, 0);

  // Entrata in silenzio: rapida
  const enterSilent = () => {
    breathing.pause();
    const tl = gsap.timeline({ onComplete: finish });
    hideLoaderUi(tl);
    tl.to('.loader__cue', { opacity: 0, duration: .3 }, 0)
      .to('.loader__fill', { scale: coverScale(), duration: .9, ease: 'expo.inOut' }, .05)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: .9, ease: 'expo.inOut' }, .7)
      .add(playIntro(), .85);
  };
  // Entrata con il suono: con l'inspirazione il cerchio riempie lo schermo, con l'espirazione la pagina si apre
  const enterSound = () => {
    breathing.pause();
    try { playBreath(); } catch (e) { /* senza audio si entra comunque */ }
    gsap.set('.loader__out', { opacity: 0 });
    gsap.set('.loader__in', { opacity: 1 });
    const tl = gsap.timeline({ onComplete: finish });
    hideLoaderUi(tl);
    tl.to('.loader__fill', { scale: coverScale(), duration: INHALE, ease: 'sine.inOut' }, 0)
      .to('.loader__in', { opacity: 0, duration: .3 }, INHALE - .35)
      .to('.loader__out', { opacity: 1, duration: .3 }, INHALE - .1)
      .to('.loader__cue', { opacity: 0, duration: .4 }, INHALE + .5)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.4, ease: 'power3.inOut' }, INHALE)
      .add(playIntro(), INHALE + .1);
  };

  ready.then(() => {
    prog.target = 1;
    gsap.delayedCall(.45, () => {
      gsap.ticker.remove(counting);
      countEl.textContent = '100';
      const enter = $('.loader__enter');
      if (!enter) { enterSilent(); return; }
      gsap.to(enter, { autoAlpha: 1, y: 0, duration: .8, ease: 'expo.out' });
      const go = (withSound) => {
        $$('button', enter).forEach((b) => { b.disabled = true; });
        (withSound ? enterSound : enterSilent)();
      };
      $('[data-enter="sound"]', enter).addEventListener('click', () => go(true), { once: true });
      $('[data-enter="silent"]', enter).addEventListener('click', () => go(false), { once: true });
      $('[data-enter="sound"]', enter).focus({ preventScroll: true });
    });
  });

  const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to(wordA, { xPercent: -18, ease: 'none', scrollTrigger: heroST });
  gsap.to(wordB, { xPercent: 18, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__figure', { yPercent: 8, scale: .94, ease: 'none', scrollTrigger: heroST });
  gsap.to(['.hero__top', '.hero__bottom', '.hero__scroll'], { opacity: 0, y: -30, ease: 'none', scrollTrigger: { ...heroST, end: '45% top' } });

  // Desktop: clic su Dario per farlo scendere e leggere tutto il nome; un altro clic lo riporta su.
  // Il clic conta solo sulla sagoma (pixel non trasparenti del ritratto).
  const heroFig = $('.hero__figure');
  const hint = $('.hero__hint');
  if (heroFig && hint) {
    const mmHero = gsap.matchMedia();
    mmHero.add('(min-width: 961px) and (hover: hover)', () => {
      let down = false;
      // mappa alfa del ritratto, per sapere se il puntatore è sulla persona
      let alpha = null, aw = 0, ah = 0;
      const buildAlpha = () => {
        try {
          aw = 120; ah = Math.round(aw * person.naturalHeight / person.naturalWidth);
          const c = document.createElement('canvas'); c.width = aw; c.height = ah;
          const cx = c.getContext('2d'); cx.drawImage(person, 0, 0, aw, ah);
          alpha = cx.getImageData(0, 0, aw, ah).data;
        } catch (e) { alpha = null; }
      };
      if (person.complete) buildAlpha(); else person.addEventListener('load', buildAlpha, { once: true });
      const onPerson = (e) => {
        const r = person.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
        if (!alpha) return true;
        const x = Math.floor((e.clientX - r.left) / r.width * aw), y = Math.floor((e.clientY - r.top) / r.height * ah);
        return alpha[(y * aw + x) * 4 + 3] > 40;
      };
      const hx = gsap.quickTo(hint, 'x', { duration: .35, ease: 'power3' });
      const hy = gsap.quickTo(hint, 'y', { duration: .35, ease: 'power3' });
      const setHint = () => { hint.textContent = down ? 'Riportami su ↑' : 'Leggi il nome ↓'; };
      setHint();
      let over = false;
      const move = (e) => {
        hx(e.clientX + 18); hy(e.clientY + 18);
        const now = onPerson(e) && !document.documentElement.classList.contains('is-loading');
        if (now !== over) {
          over = now;
          heroFig.style.cursor = now ? 'pointer' : '';
          gsap.to(hint, { autoAlpha: now ? 1 : 0, scale: now ? 1 : .6, duration: .3, ease: 'power3.out' });
        }
      };
      const toggle = (e) => {
        if (!onPerson(e)) return;
        down = !down;
        // quanto scendere: la testa si ferma appena sotto la seconda riga del nome
        const nameBottom = wordB.getBoundingClientRect().bottom;
        const rest = person.getBoundingClientRect().top - (gsap.getProperty(person, 'y') || 0);
        const target = down ? Math.max(0, nameBottom + 24 - rest) : 0;
        gsap.to(person, { y: target, duration: down ? 1.1 : 1.3, ease: down ? 'expo.inOut' : 'elastic.out(1, .6)' });
        gsap.fromTo(person, { rotation: 0 }, { rotation: down ? 3 : -3, duration: .25, yoyo: true, repeat: 1, ease: 'sine.inOut' });
        setHint();
      };
      const leave = () => { over = false; heroFig.style.cursor = ''; gsap.to(hint, { autoAlpha: 0, duration: .2 }); };
      const hero = $('.hero');
      heroFig.style.pointerEvents = 'auto';
      hero.addEventListener('pointermove', move);
      hero.addEventListener('pointerleave', leave);
      heroFig.addEventListener('click', toggle);
      return () => {
        hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave);
        heroFig.removeEventListener('click', toggle); heroFig.style.pointerEvents = ''; heroFig.style.cursor = '';
        gsap.set(person, { y: 0, rotation: 0 }); gsap.set(hint, { autoAlpha: 0 });
      };
    });
  }

  // Brina che sale come respiro nel freddo
  const cvs = $('.hero__frost');
  if (cvs) {
    const ctx = cvs.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, flakes = [], visible = true, lastW = 0;
    const spawn = (anyY) => ({
      x: Math.random() * w, y: anyY ? Math.random() * h : h + 10,
      r: (Math.random() * 1.4 + .3) * dpr, s: (Math.random() * .3 + .1) * dpr,
      drift: Math.random() * Math.PI * 2, a: Math.random() * .45 + .15
    });
    const resize = () => {
      if (cvs.offsetWidth === lastW && flakes.length) { h = cvs.height = cvs.offsetHeight * dpr; return; }
      lastW = cvs.offsetWidth;
      w = cvs.width = cvs.offsetWidth * dpr; h = cvs.height = cvs.offsetHeight * dpr;
      flakes = Array.from({ length: window.innerWidth < 700 ? 40 : 100 }, () => spawn(true));
    };
    resize();
    window.addEventListener('resize', resize);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(cvs);
    gsap.ticker.add(() => {
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#dcf0f5';
      for (const f of flakes) {
        f.y -= f.s; f.drift += .01; f.x += Math.sin(f.drift) * .22 * dpr;
        if (f.y < -10) Object.assign(f, spawn(false));
        ctx.globalAlpha = f.a * Math.min(1, f.y / (h * .4));
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  /* ========== 3. Il freddo: video guidato dallo scroll ========== */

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
      tl.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: .5, stagger: .04, ease: 'power3.out' }, from)
        .fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: .15 }, from);
      if (i < steps.length - 1) tl.to(words, { yPercent: -110, duration: .4, stagger: .02, ease: 'power2.in' }, to - .55);
    });
    let ready = false, visible = false;
    const markReady = () => { ready = true; ice.classList.add('is-loaded'); };
    if (video.readyState >= 2) markReady(); else video.addEventListener('loadeddata', markReady, { once: true });
    video.pause();
    ScrollTrigger.create({ trigger: ice, start: 'top bottom', end: 'bottom top', onToggle: (s) => { visible = s.isActive; } });
    gsap.ticker.add(() => {
      if (!visible || !ready || video.seeking || !video.duration) return;
      const target = state.t * (video.duration - .05);
      if (Math.abs(video.currentTime - target) > 1 / 30) video.currentTime = target;
    });
  }

  /* ========== 4. Servizi: immagine che segue il mouse (docs/gsap/030) ========== */

  const svc = $('.services');
  const follow = $('.svc__follow');
  if (svc && follow && fine) {
    const list = $('.svc', svc);
    const yTo = gsap.quickTo(follow, 'y', { duration: .5, ease: 'power4' });
    const xTo = gsap.quickTo(follow, 'x', { duration: .8, ease: 'power4' });
    gsap.set(follow, { yPercent: -50, xPercent: -50 });
    const move = (e) => {
      const b = svc.getBoundingClientRect();
      yTo(e.clientY - b.top);
      // l'immagine vive nella colonna libera a destra, con un leggero movimento orizzontale
      xTo(b.width - follow.offsetWidth / 2 - b.width * .03 + (e.clientX - b.left - b.width * .5) * .04);
    };
    list.addEventListener('mouseenter', (e) => { follow.classList.add('on'); move(e); });
    list.addEventListener('mouseleave', () => { follow.classList.remove('on'); follow.innerHTML = ''; });
    list.addEventListener('mousemove', move);
    $$('.svc__row', list).forEach((row) => {
      const src = $('.svc__img', row).getAttribute('src');
      row.addEventListener('mouseenter', () => {
        const div = document.createElement('div');
        const img = document.createElement('img');
        img.src = src; img.alt = '';
        div.appendChild(img); follow.appendChild(div);
        gsap.fromTo(div, { yPercent: -100 }, { yPercent: 0, duration: .7, ease: 'expo.inOut' });
        gsap.fromTo(img, { yPercent: 100 }, { yPercent: 0, duration: .7, ease: 'expo.inOut' });
        if (follow.children.length > 8) follow.children[0].remove();
      });
    });
  }
  gsap.from('.svc__row', { y: 50, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.svc', start: 'top 85%', once: true } });

  /* ========== 5. Titoli parola per parola e Chi sono ========== */

  $$('[data-words]').forEach((title) => {
    const words = splitWords(title);
    gsap.from(words, { yPercent: 110, duration: 1.1, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: title, start: 'top 88%', once: true } });
  });
  gsap.fromTo('.about__frame', { clipPath: 'inset(18% 12% 18% 12% round 6px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 6px)', ease: 'none',
    scrollTrigger: { trigger: '.about__media', start: 'top 90%', end: 'top 30%', scrub: true }
  });
  gsap.fromTo('.about__frame img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.about__creds > div', { y: 24, opacity: 0, duration: .8, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.about__creds', start: 'top 88%', once: true } });

  /* ========== 6. Fascia inclinata: scorre sempre, accelera con lo scroll (docs/gsap/013) ========== */

  const track = $('.band__track');
  if (track) {
    document.fonts.ready.then(() => {
      const half = $('.band__phrase', track).offsetWidth;
      const wrap = gsap.utils.wrap(-half, 0);
      const xTo = gsap.quickTo(track, 'x', { duration: .5, ease: 'power3', modifiers: { x: gsap.utils.unitize(wrap) } });
      let total = 0, visible = false;
      ScrollTrigger.create({ trigger: '.band', start: 'top bottom', end: 'bottom top', onToggle: (s) => { visible = s.isActive; } });
      gsap.ticker.add((time, dt) => {
        if (!visible) return;
        const v = lenis ? lenis.velocity : 0;
        total -= v * 1.2 + dt / 6;
        xTo(total);
      });
    });
  }

  /* ========== 7. Testimonianze: carte a ventaglio (docs/gsap/025) ========== */

  const deck = $('.voices__deck');
  if (deck) {
    const cards = $$('.vcard', deck);
    const inners = $$('.vcard__in', deck);
    const rnd = () => ({ xPercent: (Math.random() - .5) * 10, yPercent: (Math.random() - .5) * 10, rotation: (Math.random() - .5) * 20 });
    const mm = gsap.matchMedia();
    mm.add('(min-width: 961px) and (hover: hover)', () => {
      cards.forEach((c) => gsap.set(c, rnd()));
      gsap.from(inners, { y: 160, opacity: 0, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: deck, start: 'top 80%', once: true } });
      let current = 0;
      const reset = (i) => gsap.to(cards[i], { ...rnd(), scale: 1, duration: .8, ease: 'elastic.out(1, .75)' });
      const activate = (i) => {
        gsap.to(cards[i], { xPercent: 0, yPercent: 0, rotation: 0, scale: 1.1, duration: .8, ease: 'elastic.out(1, .75)' });
        inners.forEach((inner, k) => gsap.to(inner, { xPercent: k === i ? 0 : 80 / (k - i), duration: .8, ease: 'elastic.out(1, .75)' }));
        cards.forEach((c, k) => { c.style.zIndex = k === i ? 10 : ''; });
      };
      const move = (e) => {
        const first = cards[0].getBoundingClientRect().left;
        const lastC = cards[cards.length - 1].getBoundingClientRect().right;
        const portion = Math.ceil((e.clientX - first) / (lastC - first) * cards.length);
        if (portion !== current && portion > 0 && portion <= cards.length) {
          if (current) reset(current - 1);
          current = portion; activate(current - 1);
        }
      };
      const leave = () => {
        if (current) reset(current - 1);
        current = 0;
        gsap.to(inners, { xPercent: 0, duration: .8, ease: 'elastic.out(1, .75)' });
        cards.forEach((c) => { c.style.zIndex = ''; });
      };
      deck.addEventListener('mousemove', move);
      deck.addEventListener('mouseleave', leave);
      return () => { deck.removeEventListener('mousemove', move); deck.removeEventListener('mouseleave', leave); gsap.set([cards, inners], { clearProps: 'all' }); };
    });
    mm.add('(max-width: 960px), (hover: none)', () => {
      cards.forEach((c, i) => gsap.set(c, { rotation: [-2, 1.5, -1, 2][i % 4] }));
      return () => gsap.set(cards, { clearProps: 'all' });
    });
  }

  /* ========== 8. Instagram: colonne a velocità diverse (docs/gsap/034) ========== */

  if (gramCols.length) {
    const speeds = [-14, -34, -20, -42];
    gramCols.forEach((col, i) => {
      gsap.fromTo(col, { yPercent: i % 2 ? 0 : -6 }, {
        yPercent: speeds[i], ease: 'none',
        scrollTrigger: { trigger: '.gram__cols', start: 'top bottom', end: 'bottom top', scrub: .6 }
      });
    });
  }

  /* ========== 9. Contatti: spotlight (docs/gsap/044) ========== */

  const spot = $('.contact__spot');
  if (spot) {
    gsap.set(spot, { '--x': 50, '--y': 50, '--r': 0 });
    gsap.from($$('.contact__layer:not(.contact__layer--dup) .contact__big > span', spot), {
      yPercent: 60, opacity: 0, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: spot, start: 'top 85%', once: true }
    });
    const radius = () => Math.min(260, window.innerWidth * .17);
    if (fine) {
      const xTo = gsap.quickTo(spot, '--x', { duration: .4, ease: 'back.out(1.7)' });
      const yTo = gsap.quickTo(spot, '--y', { duration: .4, ease: 'back.out(1.7)' });
      spot.addEventListener('mouseenter', () => gsap.to(spot, { '--r': radius(), duration: .7, ease: 'expo.out' }));
      spot.addEventListener('mouseleave', () => gsap.to(spot, { '--r': 0, duration: .5, ease: 'expo.in' }));
      spot.addEventListener('mousemove', (e) => {
        const b = spot.getBoundingClientRect();
        xTo(gsap.utils.mapRange(b.left, b.right, 0, 100, e.clientX));
        yTo(gsap.utils.mapRange(b.top, b.bottom, 0, 100, e.clientY));
      });
    } else {
      // touch: il cerchio "respira" da solo e attraversa il testo
      const breathe = gsap.timeline({ repeat: -1, paused: true })
        .fromTo(spot, { '--x': 8 }, { '--x': 92, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .fromTo(spot, { '--y': 20 }, { '--y': 80, duration: 4.6, ease: 'sine.inOut', yoyo: true, repeat: 2 }, 0)
        .fromTo(spot, { '--r': 30 }, { '--r': () => radius() * .9, duration: 3.5, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
      ScrollTrigger.create({ trigger: spot, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? breathe.play() : breathe.pause()) });
    }
  }
  gsap.from('.contact__steps li', { y: 30, opacity: 0, duration: .9, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.contact__steps', start: 'top 90%', once: true } });

  /* ========== 10. Footer ========== */
  gsap.from('.footer__word', { yPercent: 40, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // le posizioni dipendono da font e immagini: ricalcola quando è tutto pronto
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
