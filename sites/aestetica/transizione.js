// Transizione tra homepage e scheda espositore (e tra una scheda e l'altra).
// Uscita: dal riquadro cliccato si aprono due tende (azzurra e nera), il logo vola al centro su una card,
// il nome sale; poi si cambia pagina. Arrivo: la stessa card riparte dalla posizione salvata e si posa
// sul logo della scheda (FLIP), mentre la tenda nera si ritira verso l'alto.
// Il passaggio di stato usa sessionStorage; con prefers-reduced-motion si naviga e basta.
(() => {
  const KEY = 'aestetica:pt';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  let busy = false;

  // inset() che corrisponde a un rettangolo dello schermo
  const insetOf = (r, rad = 12) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round ${rad}px)`;
  const FULL = 'inset(0px 0px 0px 0px round 0px)';

  function build(logo, name) {
    const o = el('div', 'pt'); o.setAttribute('aria-hidden', 'true');
    const blue = el('div', 'pt__blue'); const ink = el('div', 'pt__ink');
    const card = el('div', 'pt__card');
    if (logo) { const i = el('img'); i.src = logo; i.alt = ''; card.append(i); } else { card.classList.add('is-text'); card.textContent = name; }
    const label = el('p', 'pt__name'); const span = el('span', null, name); label.append(span);
    o.append(blue, ink, card, label);
    document.body.append(o);
    return { o, blue, ink, card, label, span };
  }

  // posizione della card al centro dello schermo durante il passaggio
  function centerRect() {
    const w = Math.min(420, innerWidth * 0.62), h = w * 0.75;
    return { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2 - innerHeight * 0.06, width: w, height: h };
  }

  function go(url, src) {
    if (busy) return;
    if (reduced || !window.gsap) { location.href = url; return; }
    busy = true;
    const { gsap } = window;
    const r = src.rect;
    const parts = build(src.logo, src.name);
    const end = centerRect();
    gsap.set(parts.card, { left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 10 });
    gsap.set([parts.blue, parts.ink], { clipPath: insetOf(r) });
    gsap.set(parts.span, { yPercent: 110 });
    sessionStorage.setItem(KEY, JSON.stringify({ url, logo: src.logo, name: src.name, rect: end, t: Date.now() }));
    gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: () => { location.href = url; } })
      .to(parts.blue, { clipPath: FULL, duration: 0.8 }, 0)
      .to(parts.ink, { clipPath: FULL, duration: 0.8 }, 0.12)
      .to(parts.card, { left: end.left, top: end.top, width: end.width, height: end.height, borderRadius: 24, duration: 1, ease: 'expo.inOut' }, 0.05)
      .fromTo(parts.card, { rotationY: 0, rotationX: 0 }, { keyframes: [{ rotationY: -18, rotationX: 8, duration: 0.5 }, { rotationY: 0, rotationX: 0, duration: 0.5 }], ease: 'power2.inOut' }, 0.05)
      .to(parts.span, { yPercent: 0, duration: 0.7, ease: 'expo.out' }, 0.6);
    // rete di sicurezza: se la timeline non arriva in fondo, si naviga comunque
    setTimeout(() => { location.href = url; }, 2200);
  }

  // all'arrivo: la card salvata si posa sul logo della scheda
  function arrive(targetCard, onDone) {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    document.documentElement.classList.remove('pt-arriving');
    let st = null;
    try { st = raw && JSON.parse(raw); } catch (e) { st = null; }
    if (!st || Date.now() - st.t > 10000 || reduced || !window.gsap) { onDone(false); return; }
    const { gsap } = window;
    const parts = build(st.logo, st.name);
    gsap.set([parts.blue], { clipPath: FULL, autoAlpha: 0 });
    gsap.set(parts.ink, { clipPath: FULL });
    gsap.set(parts.card, { left: st.rect.left, top: st.rect.top, width: st.rect.width, height: st.rect.height, borderRadius: 24 });
    gsap.set(targetCard, { autoAlpha: 0 });
    const t = targetCard.getBoundingClientRect();
    gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: () => { gsap.set(targetCard, { autoAlpha: 1 }); parts.o.remove(); } })
      .to(parts.span, { yPercent: -110, duration: 0.6, ease: 'expo.in' }, 0)
      .to(parts.card, { left: t.left, top: t.top, width: t.width, height: t.height, borderRadius: 28, duration: 1.1 }, 0.1)
      .to(parts.ink, { clipPath: 'inset(0px 0px 100% 0px round 0px)', duration: 1, ease: 'expo.inOut' }, 0.35)
      .add(() => onDone(true), 0.55);
  }

  // tornando indietro con la cache del browser, la tenda non deve restare chiusa
  addEventListener('pageshow', (e) => {
    if (e.persisted) { document.querySelectorAll('.pt').forEach((n) => n.remove()); busy = false; document.documentElement.classList.remove('pt-arriving'); }
  });

  // intercetta i link alle schede: serve un elemento con il logo dentro (o il nome)
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[href*="espositore.html?e="]');
    if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || a.target === '_blank') return;
    ev.preventDefault();
    const box = a.querySelector('[data-pt-box]') || a;
    const im = a.querySelector('img');
    const r = box.getBoundingClientRect();
    go(a.href, { rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }, logo: im ? im.getAttribute('src') : (a.dataset.logo || null), name: a.dataset.name || a.title || a.textContent.trim() });
  });

  window.AestTransition = { go, arrive };
})();
