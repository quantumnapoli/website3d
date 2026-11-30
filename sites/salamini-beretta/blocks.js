// Blocchi aggiuntivi: gamma (carosello circolare), spiedino (zoom guidato sulla foto), luoghi (schema), fatti (numeri sulla vaschetta).
// Ognuno riceve il contesto del sito (gsap, ScrollTrigger, Lenis, scrubIn…) da main.js.
// Effetti dal catalogo docs/gsap: 016 circular_carousel_scroll (gamma), 010 horizontal_text_scroll (banda dei fatti).

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const scrollToY = (y, dur = 0.9) => {
  const l = window.__lenis;
  if (l) l.scrollTo(y, { duration: dur, easing: (t) => 1 - Math.pow(1 - t, 3) });
  else window.scrollTo({ top: y, behavior: 'smooth' });
};

/* ================================================================== GAMMA — carosello circolare (016) */
// Come l'effetto 016: ogni scheda sta in un "wrapper" ruotato attorno a un centro comune; lo scroll ruota l'anello
// e la scheda in cima è quella attiva. Qui l'anello è molto più grande dello schermo: se ne vede l'arco superiore.
export function setupGamma({ gsap, ScrollTrigger, PRODUCTS, scrubIn, isMobile, finePointer, reducedMotion }) {
  const sec = $('#gamma');
  if (!sec) return;
  const ring = $('.ring', sec);
  const n = PRODUCTS.length;
  const pad = (i) => String(i + 1).padStart(2, '0');

  const cards = PRODUCTS.map((p, i) => {
    const w = document.createElement('div');
    w.className = 'rw';
    // foto della confezione vera in primo piano; l'illustrazione sta sotto e compare al passaggio del mouse (iride dal cursore)
    w.innerHTML = `<article class="pcard${p.orig ? ' has-alt' : ''}" data-i="${i}"><div class="pcard__in">
        <img class="pimg pimg--base" src="${p.orig || p.img}" alt="" width="720" height="900" loading="lazy" decoding="async">
        ${p.orig ? `<img class="pimg pimg--alt" src="${p.img}" alt="" width="720" height="900" loading="lazy" decoding="async">` : ''}
        <span class="pcard__tag">${p.orig ? 'Confezione' : 'Illustrazione'}</span>
        <div class="pcard__top"><span class="pcard__n">${pad(i)}</span><span class="pcard__w">${p.short}</span></div>
        <div class="pcard__bot"><h3>${p.name}</h3><p>${p.format}</p></div>
      </div></article>`;
    ring.appendChild(w);
    return { w, el: w.firstElementChild, inner: w.querySelector('.pcard__in') };
  });

  const info = {
    box: $('.gamma__info', sec), name: $('.gamma__name', sec), format: $('.gamma__format', sec), text: $('.gamma__text', sec),
    tags: $('.gamma__tags', sec), link: $('.gamma__link', sec), count: $('.gamma__count', sec),
  };
  const G = { R: 800, step: 360 / n, cw: 300, ch: 375 };
  const st = { f: 0, fT: 0, near: -1, tx: 0, ty: 0, mx: 0, my: 0, on: false };
  const F = (p) => (n - 1) * clamp01((p - 0.06) / 0.88); // la prima e l'ultima scheda restano ferme un tratto

  const setInfo = (i, instant) => {
    const p = PRODUCTS[i];
    const apply = () => {
      info.name.textContent = p.name;
      info.format.textContent = p.format;
      info.text.textContent = p.text;
      info.tags.innerHTML = p.tags.map((t) => `<span>${t}</span>`).join('');
      info.link.href = p.url;
      info.link.setAttribute('aria-label', `${p.name}: pagina ufficiale (si apre in una nuova scheda)`);
      info.count.textContent = `${pad(i)} / ${pad(n - 1)}`;
    };
    if (instant || reducedMotion) { apply(); return; }
    gsap.killTweensOf(info.box);
    gsap.to(info.box, { opacity: 0, y: 10, duration: 0.14, ease: 'power1.in', onComplete: () => { apply(); gsap.to(info.box, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }); } });
  };

  const render = () => {
    ring.style.transform = `rotate(${-st.f * G.step}deg)`;
    const near = Math.min(n - 1, Math.max(0, Math.round(st.f)));
    for (let i = 0; i < n; i++) {
      const d = i - st.f, ad = Math.abs(d);
      const act = 1 - Math.min(1, ad);
      const c = cards[i];
      if (ad > 2.7) { if (c.el.style.visibility !== 'hidden') c.el.style.visibility = 'hidden'; continue; }
      if (c.el.style.visibility !== 'visible') c.el.style.visibility = 'visible';
      const s = 0.82 + 0.32 * act;
      c.el.style.opacity = (0.34 + 0.66 * clamp01(1 - (ad - 0.15) / 1.6)).toFixed(3);
      c.el.style.transform = `translate(-50%,-50%) translate(0,${(-G.R - act * 16).toFixed(1)}px) scale(${s.toFixed(3)})`;
      c.inner.style.transform = act > 0.6 && finePointer
        ? `perspective(900px) rotateY(${(st.tx * 9).toFixed(2)}deg) rotateX(${(-st.ty * 7).toFixed(2)}deg)`
        : '';
    }
    if (near !== st.near) {
      const first = st.near < 0;
      st.near = near;
      cards.forEach((c, i) => c.el.classList.toggle('is-active', i === near));
      setInfo(near, first);
    }
  };

  const layout = () => {
    const vw = innerWidth, vh = innerHeight, portrait = vw < vh * 0.9;
    const ch = portrait ? Math.min(vh * 0.34, vw * 0.62 * 1.25) : vh * 0.42;
    G.ch = ch; G.cw = ch * 0.8;
    G.R = portrait ? vh * 0.5 : vh * 0.95;
    const ay = portrait ? vh * 0.4 : vh * 0.4;
    ring.style.setProperty('--cw', G.cw + 'px');
    ring.style.setProperty('--ch', G.ch + 'px');
    ring.style.left = vw / 2 + 'px';
    ring.style.top = ay + G.R + 'px';
    cards.forEach((c, i) => { c.w.style.transform = `rotate(${i * G.step}deg)`; });
    render();
  };
  layout();
  addEventListener('resize', layout);

  const trig = ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { st.fT = F(self.progress); if (reducedMotion) { st.f = st.fT; render(); } },
    onToggle: (self) => { st.on = self.isActive; },
  });
  if (!reducedMotion) {
    gsap.ticker.add((t, dt) => {
      if (!st.on) return;
      const k = 1 - Math.exp(-(dt / 1000 || 0.016) * 9);
      st.f += (st.fT - st.f) * k;
      st.tx += (st.mx - st.tx) * 0.08; st.ty += (st.my - st.ty) * 0.08;
      render();
    });
    if (finePointer) {
      sec.addEventListener('pointermove', (e) => { st.mx = e.clientX / innerWidth * 2 - 1; st.my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    }
  }

  const yOf = (i) => trig.start + (0.06 + 0.88 * (i / (n - 1))) * (trig.end - trig.start);
  const goTo = (i, dur) => scrollToY(yOf(Math.min(n - 1, Math.max(0, i))), dur);
  $('.gamma__nav--prev', sec).addEventListener('click', () => goTo(st.near - 1));
  $('.gamma__nav--next', sec).addEventListener('click', () => goTo(st.near + 1));
  // confezione ↔ illustrazione: al passaggio del mouse (l'iride parte dal punto in cui entra il cursore); sul tocco, tocco sulla scheda attiva
  const showAlt = (c, i, on, e) => {
    if (!PRODUCTS[i].orig) return;
    if (e) {
      const r = c.inner.getBoundingClientRect();
      c.inner.style.setProperty('--mx', Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)).toFixed(1) + '%');
      c.inner.style.setProperty('--my', Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)).toFixed(1) + '%');
    }
    c.el.classList.toggle('is-alt', on);
    $('.pcard__tag', c.el).textContent = on ? 'Illustrazione' : 'Confezione';
  };
  cards.forEach((c, i) => {
    if (finePointer) {
      c.el.addEventListener('pointerenter', (e) => showAlt(c, i, true, e));
      c.el.addEventListener('pointerleave', (e) => showAlt(c, i, false, e));
    }
    c.el.addEventListener('click', () => {
      if (i !== st.near) { goTo(i); return; }
      if (!finePointer) showAlt(c, i, !c.el.classList.contains('is-alt'));
    });
  });

  // quando ci si ferma, la scheda più vicina si porta al centro
  let snapT = 0;
  addEventListener('scroll', () => {
    clearTimeout(snapT);
    if (!trig.isActive) return;
    snapT = setTimeout(() => {
      const p = trig.progress, f = F(p), k = Math.round(f);
      if (p > 0.03 && p < 0.97 && Math.abs(f - k) > 0.05) goTo(k, 0.55);
    }, 200);
  }, { passive: true });

  // il video dell'aperitivo scorre piano dietro all'anello
  const v = $('video[data-scrub]', sec);
  if (v) scrubIn(v, sec, { from: 0, to: 1 });

  gsap.from($$('.gamma__head > *, .gamma__nav, .gamma__count', sec), {
    opacity: 0, y: 30, stagger: 0.08, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: sec, start: 'top 45%', toggleActions: 'play none none reverse' },
  });
}

/* ================================================================== SPIEDINO — zoom guidato sulla foto */
// La ricetta ufficiale "Aperitivo con Salamini Beretta": mezzo pomodorino ciliegino alla base, mezzo bocconcino di
// mozzarella, foglie di basilico, un Salamino in cima, uno stuzzicadenti che tiene insieme tutto.
// Coordinate in pixel sul fotogramma 1920×1080 (media/spiedino.jpg).
const SPIEDINO = [
  { x: 858, y: 780, s: 1.5 },   // pomodorino
  { x: 846, y: 563, s: 1.5 },   // mozzarella
  { x: 855, y: 543, s: 1.95 },  // basilico
  { x: 829, y: 364, s: 1.6 },   // salamino
  { x: 866, y: 150, s: 1.7 },   // stuzzicadenti
];

export function setupSpiedino({ gsap, ScrollTrigger, reducedMotion }) {
  const sec = $('#spiedino');
  if (!sec) return;
  const zoom = $('.sp__zoom', sec), steps = $$('.sp__steps li', sec), marks = $$('.sp__marks ellipse', sec);
  const bar = $('.sp__bar i', sec), head = $('.sp__head', sec), cta = $('.sp__cta', sec);
  const K = SPIEDINO.length, A = (k) => 0.12 + 0.16 * k, HOLD = 0.1;
  marks.forEach((m) => { m.setAttribute('pathLength', '1'); m.style.strokeDasharray = '1'; m.style.strokeDashoffset = '1'; });

  const place = (px, py, s) => {
    const vw = innerWidth, vh = innerHeight, c = Math.max(vw / 1920, vh / 1080);
    const ox = (vw - 1920 * c) / 2, oy = (vh - 1080 * c) / 2;
    const pvx = ox + px * c, pvy = oy + py * c;
    const portrait = vw < vh * 0.9;
    const tx = portrait ? vw * 0.5 : vw * 0.66, ty = portrait ? vh * 0.36 : vh * 0.5;
    let x = tx - pvx * s, y = ty - pvy * s;
    x = Math.min(0, Math.max(vw - vw * s, x)); y = Math.min(0, Math.max(vh - vh * s, y)); // mai oltre i bordi della foto
    zoom.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
  };
  const wide = { x: 960, y: 540, s: 1 };
  const frames = [{ p: 0, ...wide }, { p: 0.1, ...wide }];
  SPIEDINO.forEach((f, k) => { frames.push({ p: A(k), ...f }, { p: A(k) + HOLD, ...f }); });
  frames.push({ p: 0.98, ...wide }, { p: 1, ...wide });

  const update = (p) => {
    let i = 0;
    while (i < frames.length - 2 && p > frames[i + 1].p) i++;
    const a = frames[i], b = frames[i + 1], t = smooth(a.p, b.p, p);
    place(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.s, b.s, t));
    let active = -1;
    for (let k = 0; k < K; k++) if (p >= A(k) - 0.04 && p < A(k) + HOLD + 0.045) active = k;
    steps.forEach((li, k) => {
      const on = k === active;
      li.style.opacity = on ? '1' : '0';
      li.style.transform = `translateY(${on ? 0 : 16}px)`;
      li.style.pointerEvents = on ? 'auto' : 'none';
      li.toggleAttribute('inert', !on);
    });
    marks.forEach((m, k) => { m.style.strokeDashoffset = String(1 - smooth(A(k) - 0.03, A(k) + 0.06, p) * (1 - smooth(A(k) + HOLD, A(k) + HOLD + 0.04, p))); });
    head.style.opacity = String(1 - smooth(0.06, 0.12, p)); // il titolo lascia la scena e resta solo la foto con le didascalie
    cta.style.opacity = String(smooth(0.9, 0.96, p));
    cta.style.pointerEvents = p > 0.92 ? 'auto' : 'none';
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
  };
  update(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => update(s.progress) });
  addEventListener('resize', () => update(ScrollTrigger.getAll().find((t) => t.trigger === sec)?.progress || 0));
}

/* ================================================================== LUOGHI — schema Barzanò · Garbagnate · Trezzo */
export function setupLuoghi({ gsap, ScrollTrigger }) {
  const sec = $('#luoghi');
  if (!sec) return;
  const route = $('.map__route', sec), nodes = $$('.node', sec), places = $$('.place', sec);
  const len = route.getTotalLength();
  route.style.strokeDasharray = String(len);
  route.style.strokeDashoffset = String(len);
  // il tracciato va da Barzanò a Garbagnate (primo tratto) e poi a Trezzo: i nodi si accendono quando il tratto li raggiunge
  const at = [0.02, 0.18, 0.84];
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.fromTo(route, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.82 }, 0.02);
  nodes.forEach((nd, i) => tl.fromTo(nd, { scale: 0.55, opacity: 0.4, transformOrigin: '50% 50%', svgOrigin: nd.dataset.o }, { scale: 1, opacity: 1, svgOrigin: nd.dataset.o, duration: 0.07, ease: 'back.out(2)' }, at[i] - 0.02));
  // i tre nomi ci sono fin dall'inizio, spenti: il tracciato li accende uno dopo l'altro
  places.forEach((pl, i) => tl.fromTo(pl, { opacity: 0.22, y: 14 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power3.out' }, at[i]));
  tl.fromTo('.luoghi__head > *', { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.1, ease: 'power3.out' }, 0);
  tl.to({}, { duration: 0.1 }, 0.95); // sosta finale: tutto resta visibile
}

// DISATTIVATO: il blocco "La vaschetta" è stato tolto su richiesta del committente (30/11/2026). Per riattivarlo servono la
// sezione #fatti in index.html (stats + .band), il suo CSS (.fatti, .stats, .band) e la chiamata in main.js.
/* ================================================================== FATTI — numeri sulla vaschetta + banda scorrevole (010) */
export function setupFatti({ gsap, ScrollTrigger, reducedMotion }) {
  const sec = $('#fatti');
  if (!sec) return;
  $$('.stats b[data-count]', sec).forEach((b) => {
    const to = parseFloat(b.dataset.count), pre = b.dataset.prefix || '', suf = b.dataset.suffix || '', o = { v: 0 };
    b.textContent = pre + '0' + suf;
    gsap.to(o, {
      v: to, duration: 1.6, ease: 'power2.out',
      onUpdate: () => { b.textContent = pre + Math.round(o.v) + suf; },
      scrollTrigger: { trigger: b, start: 'top 85%', once: true },
    });
  });
  gsap.from($$('.stats li, .fatti__badge, .fatti__head > *', sec), {
    opacity: 0, y: 40, stagger: 0.1, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: sec, start: 'top 70%', once: true },
  });
  if (!reducedMotion) {
    gsap.fromTo('.band__track', { xPercent: 0 }, {
      xPercent: -50, ease: 'none',
      scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
}
