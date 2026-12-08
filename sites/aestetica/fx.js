// Aestetica — effetti e transizioni aggiuntivi della homepage (solo GSAP + ScrollTrigger).
//   Cursore con etichetta ("Apri", "Vai")                → solo desktop; su touch resta il cursore del sistema
//   Transizione tra sezioni: la sezione entra come una card arrotondata che si allarga a tutto schermo (clip-path)
//   Brillantini che si accendono nell'hero e nella chiusura → effetto "glitter", sobrio
//   Badge circolare che ruota (032 svg_text_path)       → gira più veloce quando si scrolla
//   Nastro di seta disegnato dallo scroll nei numeri      → stroke-dashoffset in scrub
//   Servizi: 039 3d_card_mouse_follow + riflesso         → su touch il riflesso passa all'ingresso
//   Eventi: fascia viola che riempie la riga al passaggio (CSS) + 041 già in main.js
(() => {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = matchMedia('(max-width: 760px)').matches;
  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
  const GO = window.AESTETICA_GO || Promise.resolve();

  // ---------- cursore con etichetta ----------
  if (fine) {
    const c = el('div', 'cursor'); c.setAttribute('aria-hidden', 'true');
    const dot = el('span', 'cursor__dot'), ring = el('span', 'cursor__ring'), label = el('span', 'cursor__label');
    ring.append(label); c.append(ring, dot); document.body.append(c);
    document.documentElement.classList.add('has-cursor');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3.out' }), dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3.out' });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
    gsap.set([dot, ring], { xPercent: -50, yPercent: -50, x: innerWidth / 2, y: innerHeight / 2 });
    gsap.set(c, { opacity: 0 });
    addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); gsap.to(c, { opacity: 1, duration: 0.3, overwrite: 'auto' }); }, { passive: true });
    document.addEventListener('pointerleave', () => gsap.to(c, { opacity: 0, duration: 0.3 }));
    let last = null, offT = 0;
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('a, button, input, [data-act]');
      if (t === last) return;
      last = t;
      let txt = '';
      if (t && t.matches('.cl, .row__link, .tile a')) txt = 'Apri';
      else if (t && t.matches('a[target="_blank"]')) txt = 'Vai ↗';
      // piccolo ritardo in uscita: i loghi che si muovono sotto il puntatore non fanno lampeggiare l'etichetta
      clearTimeout(offT);
      const apply = () => {
        if (txt) label.textContent = txt;
        c.classList.toggle('is-text', !!txt);
        c.classList.toggle('is-link', !!t && !txt);
        c.classList.toggle('is-input', !!t && t.matches('input'));
      };
      if (!txt && c.classList.contains('is-text')) offT = setTimeout(apply, 160); else apply();
    });
    addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.8, duration: 0.15 }));
    addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.4, ease: 'back.out(3)' }));
  }

  // ---------- transizione tra sezioni: card arrotondata che si allarga ----------
  const ins = mobile ? 3 : 5, r = mobile ? 28 : 48;
  // la nuvola dei loghi è esclusa: un clip-path su una sezione pinnata con 32 tessere in movimento costringe a ridisegnare tutto a ogni frame
  ['.events', '.orbit', '.ticket', '.cta'].forEach((sel) => {
    const s = document.querySelector(sel);
    if (!s) return;
    gsap.fromTo(s, { clipPath: `inset(4% ${ins}% 0% ${ins}% round ${r}px)` }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 15%', scrub: 0.6 },
    });
  });

  // ---------- brillantini ----------
  const star = '<svg viewBox="0 0 24 24"><path d="M12 0C13 7 17 11 24 12C17 13 13 17 12 24C11 17 7 13 0 12C7 11 11 7 12 0Z"/></svg>';
  function sparkle(host, n) {
    if (!host) return [];
    const box = el('div', 'sparkles'); box.setAttribute('aria-hidden', 'true');
    host.append(box);
    return Array.from({ length: n }, () => {
      const s = el('span', 'spk'); s.innerHTML = star;
      const size = gsap.utils.random(8, 24);
      Object.assign(s.style, { left: `${gsap.utils.random(4, 96)}%`, top: `${gsap.utils.random(6, 94)}%`, width: `${size}px`, height: `${size}px` });
      box.append(s);
      gsap.timeline({ repeat: -1, repeatDelay: gsap.utils.random(0.6, 3.5), delay: gsap.utils.random(0, 4) })
        .fromTo(s, { scale: 0, rotation: -45, opacity: 0 }, { scale: 1, rotation: 45, opacity: 1, duration: 0.7, ease: 'power2.out' })
        .to(s, { scale: 0, rotation: 135, opacity: 0, duration: 0.9, ease: 'power2.in' });
      return s;
    });
  }
  const heroBg = document.querySelector('.hero__bg');
  GO.then(() => sparkle(heroBg, mobile ? 10 : 18));
  sparkle(document.querySelector('.cta'), mobile ? 8 : 14);
  sparkle(document.querySelector('.cloud__pin'), mobile ? 6 : 10);

  // ---------- badge circolare ----------
  const badge = document.querySelector('.badge');
  if (badge) {
    const spin = gsap.to(badge.querySelector('.badge__ring'), { rotation: 360, duration: 22, ease: 'none', repeat: -1 });
    const v = { k: 1 };
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => {
      const k = 1 + Math.min(Math.abs(self.getVelocity()) / 300, 8);
      gsap.to(v, { k, duration: 0.2, overwrite: true, onUpdate: () => spin.timeScale(v.k), onComplete: () => gsap.to(v, { k: 1, duration: 1.4, ease: 'power2.out', onUpdate: () => spin.timeScale(v.k) }) });
    } });
    GO.then(() => gsap.from(badge, { scale: 0, rotation: -120, opacity: 0, duration: 1.4, ease: 'back.out(1.6)', delay: 1.4 }));
  }

  // ---------- nastro di seta nei numeri ----------
  document.querySelectorAll('.silk path').forEach((p, i) => {
    const len = p.getTotalLength();
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(p, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.numbers', start: 'top 85%', end: 'bottom 30%', scrub: 1 + i * 0.5 } });
  });

  // ---------- servizi: carte che si inclinano verso il mouse, con riflesso ----------
  document.querySelectorAll('.services__grid li').forEach((card) => {
    const shine = el('span', 'shine'); shine.setAttribute('aria-hidden', 'true'); card.append(shine);
    if (fine) {
      gsap.set(card, { transformPerspective: 800 });
      const tx = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' }), ty = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      card.addEventListener('pointermove', (e) => {
        const b = card.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
        tx((px - 0.5) * 14); ty((0.5 - py) * 12);
        card.style.setProperty('--mx', `${px * 100}%`); card.style.setProperty('--my', `${py * 100}%`);
      });
      card.addEventListener('pointerleave', () => { tx(0); ty(0); });
    } else {
      gsap.fromTo(shine, { xPercent: -120, opacity: 1 }, { xPercent: 120, duration: 1.2, ease: 'power2.inOut', scrollTrigger: { trigger: card, start: 'top 80%', once: true } });
    }
  });

  // ---------- eventi: fascia viola che riempie la riga ----------
  document.querySelectorAll('.events__list a').forEach((a) => { const f = el('span', 'ev__fill'); f.setAttribute('aria-hidden', 'true'); a.prepend(f); });
})();
