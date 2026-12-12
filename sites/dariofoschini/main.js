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
  const gramItem = (m) => `<a class="gram__item" href="${esc(m.link)}" target="_blank" rel="noopener">`
    + `<img src="${esc(m.image)}" alt="${esc(m.alt)}" loading="lazy" decoding="async">`
    + (m.caption ? `<span class="gram__cap">${esc(m.caption)}</span>` : '') + '</a>';
  let gramReal = null;
  // post reali (feed o foto di Dario): ognuno una volta sola, in ordine, distribuiti sulle colonne visibili
  const fillGramReal = (items) => {
    const n = window.innerWidth <= 960 ? 2 : 4;
    gramCols.forEach((col) => { col.innerHTML = ''; });
    items.slice(0, 12).forEach((m, i) => { gramCols[i % n].insertAdjacentHTML('beforeend', gramItem(m)); });
    $('[data-gram]').classList.add('is-real');
  };
  const fillGram = (items, real) => {
    if (!gramCols.length || !items.length) return;
    if (real) { gramReal = items; fillGramReal(items); return; }
    const perCol = 5;
    gramCols.forEach((col, c) => {
      let html = '';
      for (let k = 0; k < perCol; k++) html += gramItem(items[(c * 3 + k * 2) % items.length]);
      col.innerHTML = html;
    });
  };
  // al cambio desktop/mobile ridistribuisce i post reali sul numero giusto di colonne
  let gramMobile = window.innerWidth <= 960;
  window.addEventListener('resize', () => {
    const m = window.innerWidth <= 960;
    if (gramReal && m !== gramMobile) { fillGramReal(gramReal); if (window.ScrollTrigger) ScrollTrigger.refresh(); }
    gramMobile = m;
  });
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
        if (!live.length) return;
        // le immagini stanno sui server di Meta: si caricano solo dopo il consenso
        withConsent(() => { fillGram(live, true); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
      })
      .catch(() => {});
  }

  /* ---------- Consenso: serve solo per i contenuti di terze parti (feed Instagram dal vivo) ---------- */
  const CONSENT_KEY = 'df-consent';
  const CONSENT_MS = 365 * 24 * 3600 * 1000; // la scelta vale 12 mesi
  const consentEl = $('#consent');
  const prefsBtn = $('[data-consent-open]');
  const readConsent = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
      return v && Date.now() - v.ts < CONSENT_MS ? v.thirdParty : null; // null = nessuna scelta (o scaduta)
    } catch (e) { return null; }
  };
  const saveConsent = (yes) => { try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ thirdParty: yes, ts: Date.now() })); } catch (e) { /* senza storage: la scelta vale per questa visita */ } };
  let pendingLive = null;
  const closeBanner = () => {
    if (!consentEl) return;
    consentEl.classList.remove('is-in');
    document.documentElement.classList.remove('consent-open');
    setTimeout(() => { consentEl.hidden = true; }, 500);
  };
  const openBanner = () => {
    if (!consentEl) return;
    consentEl.hidden = false;
    document.documentElement.classList.add('consent-open');
    requestAnimationFrame(() => requestAnimationFrame(() => consentEl.classList.add('is-in')));
  };
  const decide = (yes) => {
    saveConsent(yes);
    closeBanner();
    if (yes && pendingLive) { pendingLive(); }
    if (!yes && gramReal) { // revoca: tornano le immagini del sito, senza richieste a Meta
      gramReal = null; $('[data-gram]').classList.remove('is-real');
      fillGram(fallback);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
  };
  $$('[data-consent]').forEach((b) => b.addEventListener('click', () => decide(b.dataset.consent === 'yes')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && consentEl && !consentEl.hidden) decide(false); });
  if (prefsBtn) prefsBtn.addEventListener('click', openBanner);
  // il banner compare a caricamento finito, mai sopra il respiro iniziale
  const afterLoading = (cb) => {
    const root = document.documentElement;
    if (!root.classList.contains('is-loading')) { setTimeout(cb, 800); return; }
    const mo = new MutationObserver(() => { if (!root.classList.contains('is-loading')) { mo.disconnect(); setTimeout(cb, 1200); } });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  };
  function withConsent(loadLive) {
    pendingLive = loadLive;
    if (prefsBtn) prefsBtn.hidden = false; // il link "Preferenze" ha senso solo se c'è qualcosa da autorizzare
    const c = readConsent();
    if (c === true) loadLive();
    else if (c === null) afterLoading(openBanner);
    // c === false: resta il feed con le immagini del sito
  }

  /* ---------- Pulsanti fissi: spariscono quando si è già nella sezione contatti ---------- */
  const fab = $('.fab');
  if (fab && 'IntersectionObserver' in window) {
    const inView = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) inView.add(en.target); else inView.delete(en.target); });
      fab.classList.toggle('is-away', inView.size > 0);
    }, { rootMargin: '0px 0px -25% 0px' });
    ['#faq', '#contatti'].forEach((sel) => { const el = $(sel); if (el) io.observe(el); });
  }

  /* ---------- Domande frequenti: fisarmonica (una sola aperta) ---------- */
  $$('.faq__item').forEach((item) => {
    const btn = $('button', item);
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      $$('.faq__item').forEach((o) => { o.classList.toggle('is-open', false); $('button', o).setAttribute('aria-expanded', 'false'); });
      if (willOpen) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
      // l'altezza cambia: ricalcola i punti degli effetti più in basso
      if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 700);
    });
  });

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

  // INTRO: il testo è già al suo posto, grigio; scorrendo le parole diventano bianche una dopo l'altra
  const introText = $('.intro__text');
  if (introText) {
    introText.innerHTML = introText.textContent.trim().split(/\s+/).map((w) => '<span class="iw">' + w + '</span>').join(' ');
    const words = $$('.iw', introText);
    const introPin = ScrollTrigger.create({ trigger: '.intro', start: 'top top', end: () => '+=' + window.innerHeight * 1.3, pin: '.intro__pin', invalidateOnRefresh: true });
    gsap.timeline({
      scrollTrigger: { trigger: '.intro', start: 'top 70%', end: () => introPin.start + window.innerHeight, scrub: .4, invalidateOnRefresh: true }
    }).to(words, { color: '#eeede9', duration: .5, stagger: .12, ease: 'none' });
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

  // LA MIA STORIA: le frasi cambiano intere (docs/gsap/009, versione a frase intera):
  // quella attuale sale e sfuma, la successiva arriva dal basso
  const story = $('.story');
  if (story) {
    story.classList.add('js-story');
    const lines = $$('.story__line', story);
    const counter = $('[data-story-n]', story);
    gsap.set(lines.slice(1), { yPercent: 60, opacity: 0 });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: story, start: 'top top', end: () => '+=' + window.innerHeight * 3.5, pin: '.story__pin', scrub: .6,
        onUpdate: (s) => { counter.textContent = String(Math.min(lines.length, Math.floor(s.progress * lines.length) + 1)).padStart(2, '0'); }
      }
    });
    lines.forEach((line, i) => {
      if (!lines[i + 1]) return;
      tl.to(line, { yPercent: -60, opacity: 0, duration: 1, ease: 'power2.in' }, '+=.6')
        .to(lines[i + 1], { yPercent: 0, opacity: 1, duration: 1, ease: 'power2.out' }, '-=.35');
    });
    tl.to({}, { duration: .6 }); // l'ultima frase resta un momento prima di sbloccare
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
  gsap.set([lettersA, lettersB], { opacity: 0 });
  gsap.set('.hero__person', { opacity: 0 });
  gsap.set(heroUi, { opacity: 0 });
  gsap.set('.hero__light', { opacity: 0 });

  // Entrata della hero: solo dissolvenze. Prima le lettere di "DARIO FOSCHINI", una dopo l'altra, senza movimento;
  // il nome resta da solo qualche istante per essere letto, poi compare la foto, infine il resto.
  const playIntro = () => {
    const letters = lettersA.concat(lettersB);
    const nameEnd = .15 + letters.length * .07 + 1.1;
    const tl = gsap.timeline();
    tl.to('.hero__light', { opacity: 1, duration: 2.4, ease: 'power2.out' }, 0)
      .to(letters, { opacity: 1, duration: 1.1, ease: 'power1.out', stagger: .07 }, .15)
      .to('.hero__person', { opacity: 1, duration: 1.3, ease: 'power2.out' }, .5) // la foto arriva dopo mezzo secondo
      .to(heroUi, { opacity: 1, duration: 1.2, ease: 'power2.out', stagger: .08 }, Math.min(nameEnd, 1.6));
    return tl;
  };

  // CARICAMENTO: prima si sceglie se entrare con il suono (i browser vogliono un gesto per l'audio),
  // poi un respiro guidato: Inspira → Espira → Inspira (il cerchio riempie lo schermo) → Espira (la pagina si apre)
  const loader = $('.loader');
  const countEl = $('[data-count]');
  const person = $('.hero__person');
  const wordEl = $('.loader__word');
  const phaseEl = $('[data-phase]');
  const waitImg = (img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }));
  const assets = Promise.race([
    Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), waitImg(person)]),
    new Promise((r) => setTimeout(r, 6000))
  ]);

  const IN = 3, OUT = 3.5, IN2 = 3, OUT2 = 2.8; // durate delle fasi, in secondi

  /* --- suono del respiro, sintetizzato con Web Audio --- */
  let ac = null, bus = null, loaderBus = null, noiseBuf = null;
  const audioInit = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    bus = ac.createGain(); bus.gain.value = .9;
    bus.connect(comp).connect(ac.destination);
    loaderBus = ac.createGain(); loaderBus.connect(bus);
    const len = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { // rumore rosa
      const w = Math.random() * 2 - 1;
      b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * .1848) * .2;
    }
    return true;
  };
  const noise = () => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; };
  // inspirazione dal naso: brillante, cresce e si ferma
  const inhaleSound = (at, dur, dest) => {
    const src = noise();
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .8;
    bp.frequency.setValueAtTime(1000, at); bp.frequency.linearRampToValueAtTime(2300, at + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(.3, at + dur * .2);
    g.gain.linearRampToValueAtTime(.6, at + dur * .85);
    g.gain.linearRampToValueAtTime(0, at + dur);
    src.connect(hp).connect(bp).connect(g).connect(dest || loaderBus);
    src.start(at); src.stop(at + dur + .1);
  };
  // espirazione dalla bocca: calda, parte piena e si spegne lentamente
  const exhaleSound = (at, dur, dest) => {
    const src = noise();
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, at); lp.frequency.exponentialRampToValueAtTime(650, at + dur);
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .6; bp.frequency.value = 850;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(.85, at + .35);
    g.gain.exponentialRampToValueAtTime(.001, at + dur);
    src.connect(lp).connect(bp).connect(g).connect(dest || loaderBus);
    src.start(at); src.stop(at + dur + .1);
  };
  // accordo basso che respira con le fasi
  const padSound = (at, swells, end) => {
    const g = ac.createGain();
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0, at);
    swells.forEach(([t, v]) => g.gain.linearRampToValueAtTime(v, at + t));
    g.gain.exponentialRampToValueAtTime(.0005, at + end);
    lp.connect(g).connect(loaderBus);
    [[110, 'sine', 1], [164.81, 'sine', .7], [220.5, 'triangle', .35], [329.6, 'sine', .18]].forEach(([f, type, v]) => {
      const o = ac.createOscillator(); o.type = type; o.frequency.value = f;
      const og = ac.createGain(); og.gain.value = v;
      o.connect(og).connect(lp);
      o.start(at); o.stop(at + end + .1);
    });
  };
  // ferma solo i suoni del caricamento (il respiro di fondo continua)
  const stopLoaderAudio = () => {
    if (!ac || !loaderBus) return;
    loaderBus.gain.cancelScheduledValues(ac.currentTime);
    loaderBus.gain.setValueAtTime(loaderBus.gain.value, ac.currentTime);
    loaderBus.gain.linearRampToValueAtTime(0, ac.currentTime + .4);
  };

  /* --- respiro di fondo: lento, continuo, si può togliere dal pulsante nella barra in alto --- */
  const AMB_IN = 4, AMB_OUT = 5.2, AMB_REST = 1.4, AMB_VOL = .22;
  const soundBtn = $('.nav__sound');
  let amb = null, ambOn = false, ambTimer = null, nextT = 0;
  const ambSchedule = (horizon) => {
    if (!ac || !amb) return;
    if (nextT < ac.currentTime + .1) nextT = ac.currentTime + .2;
    const until = Math.max(ac.currentTime + 8, horizon || 0);
    while (nextT < until) {
      inhaleSound(nextT, AMB_IN, amb);
      exhaleSound(nextT + AMB_IN + .2, AMB_OUT, amb);
      nextT += AMB_IN + .2 + AMB_OUT + AMB_REST;
    }
  };
  const setSoundUi = (on) => {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.classList.toggle('is-on', on);
    $('[data-sound-label]', soundBtn).textContent = on ? 'Respiro on' : 'Respiro off';
  };
  const ambientOn = (delay) => {
    if (!ac && !audioInit()) return;
    if (ac.state === 'suspended') ac.resume();
    if (!amb) { amb = ac.createGain(); amb.gain.value = 0; amb.connect(bus); }
    const now = ac.currentTime, startAt = now + (delay || 0);
    amb.gain.cancelScheduledValues(now);
    amb.gain.setValueAtTime(amb.gain.value, now);
    amb.gain.setValueAtTime(amb.gain.value, startAt);
    amb.gain.linearRampToValueAtTime(AMB_VOL, startAt + 2.5);
    nextT = Math.max(nextT, startAt);
    ambSchedule(startAt + 20); // i primi due cicli subito, poi si programma man mano
    clearInterval(ambTimer); ambTimer = setInterval(() => ambSchedule(), 2000);
    ambOn = true; setSoundUi(true);
  };
  const ambientOff = () => {
    ambOn = false; setSoundUi(false);
    clearInterval(ambTimer); ambTimer = null;
    if (!ac || !amb) return;
    const now = ac.currentTime;
    amb.gain.cancelScheduledValues(now);
    amb.gain.setValueAtTime(amb.gain.value, now);
    amb.gain.linearRampToValueAtTime(0, now + .8);
    setTimeout(() => { if (!ambOn && ac) ac.suspend(); }, 1000);
  };
  if (soundBtn) soundBtn.addEventListener('click', () => (ambOn ? ambientOff() : ambientOn(0)));
  // scheda nascosta: pausa; di nuovo visibile: riprende
  document.addEventListener('visibilitychange', () => {
    if (!ac || !ambOn) return;
    if (document.hidden) ac.suspend(); else ac.resume();
  });

  /* --- regia --- */
  const finish = () => {
    loader.remove();
    document.documentElement.classList.remove('is-loading');
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
  };
  const coverScale = () => Math.hypot(window.innerWidth, window.innerHeight) / ($('.loader__fill').offsetWidth || 1) * 1.1;
  let introDone = false;
  const runIntro = () => { if (!introDone) { introDone = true; playIntro(); } };

  // prima della scelta: il cerchio respira piano
  const idle = gsap.timeline({ repeat: -1, yoyo: true }).to('.loader__fill', { scale: .56, duration: 2.4, ease: 'sine.inOut' });
  const cnt = { v: 0 };
  const showCount = () => { countEl.textContent = String(Math.round(cnt.v)).padStart(3, '0'); };
  // cambio parola: quella vecchia sale e sparisce, la nuova arriva dal basso
  const word = (tl, text, phase, at) => {
    tl.to(wordEl, { yPercent: -40, opacity: 0, duration: .3, ease: 'power2.in' }, at)
      .call(() => { wordEl.textContent = text; if (phase) phaseEl.textContent = phase; }, null, at + .3)
      .fromTo(wordEl, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .55, ease: 'power3.out' }, at + .31);
  };

  let main = null;
  const start = (withSound) => {
    if (main) return;
    idle.kill();
    const t1 = .2, t2 = t1 + IN + .1, t3 = t2 + OUT + .1, t4 = t3 + IN2 + .1;
    if (withSound && audioInit()) {
      const a = ac.currentTime + .05;
      inhaleSound(a + t1, IN);
      exhaleSound(a + t2, OUT);
      inhaleSound(a + t3, IN2);
      exhaleSound(a + t4, OUT2 + 1.2);
      padSound(a, [[t1 + IN, .045], [t2 + OUT, .025], [t3 + IN2, .05], [t4 + 1, .03]], t4 + OUT2 + 2);
      ambientOn(t4 + OUT2 + .8); // finito il respiro guidato, parte quello di fondo
    }
    main = gsap.timeline({ onComplete: finish });
    main.to('.loader__enter', { autoAlpha: 0, y: 10, duration: .4, ease: 'power2.in' }, 0)
      .to(['.loader__phase', '.loader__skip'], { autoAlpha: 1, duration: .5 }, .3);
    // 1. Inspira
    word(main, 'Inspira', '1 / 2', t1 - .3);
    main.to('.loader__fill', { scale: .94, duration: IN, ease: 'sine.inOut' }, t1)
      .to('.loader__ring', { scale: 1.06, duration: IN, ease: 'sine.inOut' }, t1)
      .to(cnt, { v: 34, duration: IN, ease: 'none', onUpdate: showCount }, t1);
    // 2. Espira
    word(main, 'Espira', null, t2 - .3);
    main.to('.loader__fill', { scale: .45, duration: OUT, ease: 'sine.inOut' }, t2)
      .to('.loader__ring', { scale: .94, duration: OUT, ease: 'sine.inOut' }, t2)
      .to(cnt, { v: 67, duration: OUT, ease: 'none', onUpdate: showCount }, t2);
    // 3. Inspira: il cerchio riempie lo schermo (aspetta che font e ritratto siano pronti)
    word(main, 'Inspira', '2 / 2', t3 - .3);
    main.to('.loader__fill', { scale: () => coverScale(), duration: IN2, ease: 'power2.inOut' }, t3)
      .to('.loader__ring', { scale: 1.3, opacity: 0, duration: IN2 * .6, ease: 'sine.in' }, t3)
      .to(cnt, { v: 100, duration: IN2 * .8, ease: 'none', onUpdate: showCount }, t3)
      .to(['.loader__top', '.loader__count', '.loader__phase', '.loader__skip'], { opacity: 0, y: -14, duration: .5, ease: 'power2.in', stagger: .04 }, t3 + IN2 - .7);
    // 4. Espira: la pagina si apre e il nome si stringe con l'espirazione
    word(main, 'Espira', null, t4 - .3);
    main.to(wordEl, { opacity: 0, duration: .5 }, t4 + .9)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.6, ease: 'power3.inOut' }, t4 + .3)
      .call(runIntro, null, t4 + .35);
    // se il caricamento non è finito, il respiro aspetta prima di riempire lo schermo
    main.addPause(t3 - .35, () => { assets.then(() => main.resume()); });
  };

  // "Salta": entra subito
  const skip = () => {
    if (main) main.kill();
    idle.kill();
    stopLoaderAudio();
    if (ambOn) ambientOn(.6);
    gsap.timeline({ onComplete: finish })
      .to(['.loader__top', '.loader__count', '.loader__phase', '.loader__skip', '.loader__enter', '.loader__word', '.loader__ring'], { opacity: 0, duration: .3 }, 0)
      .to('.loader__fill', { scale: coverScale(), duration: .7, ease: 'expo.inOut' }, 0)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: .8, ease: 'expo.inOut' }, .5)
      .call(runIntro, null, .6);
  };

  // il contatore conta il caricamento vero finché non si sceglie; poi segue il respiro
  assets.then(() => { if (!main) { cnt.v = 0; showCount(); } });
  $('[data-enter="sound"]').addEventListener('click', () => start(true), { once: true });
  $('[data-enter="silent"]').addEventListener('click', () => start(false), { once: true });
  $('.loader__skip').addEventListener('click', skip, { once: true });
  gsap.to('.loader__enter', { autoAlpha: 1, y: 0, duration: .8, delay: .4, ease: 'expo.out' });
  gsap.fromTo(wordEl, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, delay: .2, ease: 'power3.out' });

  const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to(wordA, { xPercent: -18, ease: 'none', scrollTrigger: heroST });
  gsap.to(wordB, { xPercent: 18, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero__figure', { yPercent: 8, scale: .94, ease: 'none', scrollTrigger: heroST });
  gsap.to(['.hero__top', '.hero__bottom', '.hero__scroll'], { opacity: 0, y: -30, ease: 'none', scrollTrigger: { ...heroST, end: '45% top' } });

  // Desktop: Dario si prende e si trascina dove vuoi (con un po' d'inerzia); doppio clic per rimetterlo a posto.
  // Si afferra solo sulla sagoma (pixel non trasparenti del ritratto).
  const heroFig = $('.hero__figure');
  const hint = $('.hero__hint');
  if (heroFig && hint) {
    const mmHero = gsap.matchMedia();
    mmHero.add('(min-width: 961px) and (hover: hover)', () => {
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
        const x = Math.min(aw - 1, Math.floor((e.clientX - r.left) / r.width * aw));
        const y = Math.min(ah - 1, Math.floor((e.clientY - r.top) / r.height * ah));
        return alpha[(y * aw + x) * 4 + 3] > 40;
      };

      const hero = $('.hero');
      const hx = gsap.quickTo(hint, 'x', { duration: .3, ease: 'power3' });
      const hy = gsap.quickTo(hint, 'y', { duration: .3, ease: 'power3' });
      let over = false, dragging = false, moved = false;
      let sx = 0, sy = 0, ox = 0, oy = 0, lx = 0, ly = 0, lt = 0, vx = 0, vy = 0;
      const label = () => { hint.textContent = dragging ? 'Lasciami dove vuoi' : (moved ? 'Doppio clic: torno a posto' : 'Trascinami ✥'); };
      label();
      const showHint = (on) => { if (on !== over) { over = on; gsap.to(hint, { autoAlpha: on ? 1 : 0, scale: on ? 1 : .6, duration: .3, ease: 'power3.out' }); } };
      // limiti: Dario resta almeno in parte dentro la hero
      const bounds = () => {
        const h = hero.getBoundingClientRect(), f = heroFig.getBoundingClientRect();
        return { minX: -h.width / 2, maxX: h.width / 2, minY: -f.height * .55, maxY: f.height * .7 };
      };

      const down = (e) => {
        if (e.button !== 0 || !onPerson(e) || document.documentElement.classList.contains('is-loading')) return;
        e.preventDefault();
        dragging = true;
        heroFig.setPointerCapture(e.pointerId);
        sx = e.clientX; sy = e.clientY; lx = sx; ly = sy; lt = performance.now(); vx = vy = 0;
        ox = gsap.getProperty(person, 'x'); oy = gsap.getProperty(person, 'y');
        gsap.killTweensOf(person, 'x,y,rotation');
        gsap.to(person, { scale: 1.03, duration: .3, ease: 'power3.out' });
        heroFig.style.cursor = 'grabbing';
        label();
      };
      const move = (e) => {
        hx(e.clientX + 18); hy(e.clientY + 18);
        if (dragging) {
          const now = performance.now(), dt = Math.max(1, now - lt);
          vx = (e.clientX - lx) / dt * 1000; vy = (e.clientY - ly) / dt * 1000;
          lx = e.clientX; ly = e.clientY; lt = now;
          const b = bounds();
          gsap.to(person, {
            x: gsap.utils.clamp(b.minX, b.maxX, ox + e.clientX - sx),
            y: gsap.utils.clamp(b.minY, b.maxY, oy + e.clientY - sy),
            rotation: gsap.utils.clamp(-10, 10, vx * .006),
            duration: .25, ease: 'power3.out', overwrite: 'auto'
          });
          if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 4) moved = true;
          return;
        }
        const on = onPerson(e) && !document.documentElement.classList.contains('is-loading');
        heroFig.style.cursor = on ? 'grab' : '';
        showHint(on);
      };
      const up = (e) => {
        if (!dragging) return;
        dragging = false;
        try { heroFig.releasePointerCapture(e.pointerId); } catch (err) { /* già rilasciato */ }
        // inerzia: continua un po' nella direzione del lancio, poi si ferma
        const b = bounds();
        gsap.to(person, {
          x: gsap.utils.clamp(b.minX, b.maxX, gsap.getProperty(person, 'x') + vx * .12),
          y: gsap.utils.clamp(b.minY, b.maxY, gsap.getProperty(person, 'y') + vy * .12),
          rotation: 0, scale: 1, duration: .9, ease: 'power3.out', overwrite: 'auto'
        });
        heroFig.style.cursor = 'grab';
        label();
      };
      const reset = (e) => {
        if (!onPerson(e)) return;
        moved = false; label();
        gsap.to(person, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.3, ease: 'elastic.out(1, .6)', overwrite: 'auto' });
      };
      const leave = () => { if (!dragging) { showHint(false); heroFig.style.cursor = ''; } };

      heroFig.style.pointerEvents = 'auto';
      heroFig.style.touchAction = 'none';
      heroFig.addEventListener('pointerdown', down);
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      heroFig.addEventListener('dblclick', reset);
      hero.addEventListener('pointerleave', leave);
      return () => {
        heroFig.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        heroFig.removeEventListener('dblclick', reset); hero.removeEventListener('pointerleave', leave);
        heroFig.style.pointerEvents = ''; heroFig.style.cursor = ''; heroFig.style.touchAction = '';
        gsap.set(person, { x: 0, y: 0, rotation: 0 }); gsap.set(hint, { autoAlpha: 0 });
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
  gsap.from('.faq__item', { y: 40, opacity: 0, duration: 1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.faq__list', start: 'top 85%', once: true } });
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
    // con i post reali (griglia a altezza naturale) lo spostamento è più leggero, così non restano vuoti
    const real = () => $('[data-gram]').classList.contains('is-real');
    const speeds = [-14, -34, -20, -42];
    gramCols.forEach((col, i) => {
      gsap.fromTo(col, { yPercent: () => (real() ? 0 : (i % 2 ? 0 : -6)) }, {
        yPercent: () => (real() ? [-3, -9, -5, -11][i] : speeds[i]), ease: 'none',
        scrollTrigger: { trigger: '.gram__cols', start: 'top bottom', end: 'bottom top', scrub: .6, invalidateOnRefresh: true }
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
