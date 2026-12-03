// Aestetica — scheda espositore: livello sopra la homepage (nessun cambio pagina).
// Tutto il movimento usa solo transform/opacity/clip-path, così resta fluido anche su mobile.
//   Apertura : un cerchio viola esce dal punto del click, il logo "vola" dalla tessera alla scheda (FLIP), poi entra il contenuto.
//   Chiusura : il percorso inverso, il logo torna nella sua tessera e la homepage resta dove era.
//   Effetti GSAP dal catalogo docs/gsap: 006 (parole evidenziate), 037 (mazzo di carte), 013 (marquee), 044 (cerchio), 024 (lettere).
(() => {
  const { gsap, ScrollTrigger } = window;
  const A = window.AESTETICA, H = window.AESTETICA_HOME, DET = window.AESTETICA_DETTAGLI || {};
  if (!A || !H || !gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.querySelector('.sx');
  const scroller = root.querySelector('.sx__scroll');
  const pageEl = root.querySelector('.sx__page');
  const wash = document.querySelector('.sx-wash');
  const html = document.documentElement;

  const slugOf = (e) => e.link.split('/').filter(Boolean).pop();
  const list = A.exhibitors.map((e) => ({ ...e, slug: slugOf(e) }));
  const bySlug = new Map(list.map((e) => [e.slug, e]));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (s) => { const n = parseInt(s, 10); return Number.isFinite(n) ? n : null; };
  const where = (e) => [e.pad && `Pad. ${e.pad}`, e.stand && `Stand ${e.stand}`].filter(Boolean).join(' · ');
  const mark = (e, cls) => `<span class="${cls}">${e.logo ? `<img src="${esc(e.logo)}" alt="" decoding="async">` : `<span class="sx-card__txt">${esc(e.name)}</span>`}</span>`;
  const lerp = (a, b, k) => a + (b - a) * k;

  let cur = null;      // { e, origin, lenis, tick, ctx, tl }
  let tl = null;

  // ---------- contenuto ----------
  function words(text) {
    return text.split(/\s+/).filter(Boolean).map((w) => `<span class="sx-word" aria-hidden="true">${[...w].map((c) => `<span class="sx-ch">${esc(c)}</span>`).join('')}</span>`).join(' ');
  }

  function build(e) {
    const i = list.indexOf(e), n = list.length;
    const d = DET[e.slug];
    const samePad = list.filter((x) => x.pad === e.pad);
    const stands = samePad.map((x) => ({ x, n: num(x.stand) })).filter((o) => o.n != null);
    const me = num(e.stand);
    const prev = list[(i - 1 + n) % n], next = list[(i + 1) % n];
    const lo = stands.length ? Math.min(...stands.map((o) => o.n)) : 0;
    const hi = stands.length ? Math.max(...stands.map((o) => o.n)) : 1;
    const pos = me != null && hi > lo ? (me - lo) / (hi - lo) : 0.5;
    const near = me == null ? [] : stands.filter((o) => o.x !== e).sort((a, b) => Math.abs(a.n - me) - Math.abs(b.n - me)).slice(0, 4).map((o) => o.x);
    const reel = samePad.filter((x) => x !== e && x.logo).slice(0, 26);
    const years = d && d.years ? d.years : [];
    const yFrom = Math.min(2021, ...years.map(Number)), yTo = Math.max(2026, ...years.map(Number));
    const timeline = []; for (let y = yFrom; y <= yTo; y++) timeline.push(String(y));
    const mapsQ = d && d.addr ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.addr)}` : '';

    const pills = [e.pad && `Padiglione ${e.pad}`, e.stand && `Stand ${e.stand}`, d && d.city, years.length && `${years.length} ${years.length === 1 ? 'edizione' : 'edizioni'} in catalogo`].filter(Boolean);
    const ctas = [
      d && d.tel && `<a class="sx-cta sx-cta--grad" href="tel:${esc(d.tel)}">Chiama</a>`,
      d && d.web && `<a class="sx-cta" href="${esc(d.web)}" target="_blank" rel="noopener">Sito web ↗</a>`,
      d && `<button class="sx-cta" type="button" data-act="vcard">Salva contatto</button>`,
      `<button class="sx-cta" type="button" data-act="share">Condividi</button>`,
      `<a class="sx-cta${d ? '' : ' sx-cta--grad'}" href="${esc(e.link)}" target="_blank" rel="noopener">Scheda ufficiale ↗</a>`,
    ].filter(Boolean).join('');

    const facts = [
      ['Padiglione', e.pad || '—'], ['Stand', e.stand || '—'], ['Sede', "Mostra d'Oltremare, Napoli"],
      years.length ? ['Nel catalogo', years.join(' · ')] : ['Edizione', 'Aestetica 2026'],
    ].map(([k, v]) => `<div class="sx-fact"><span>${k}</span><strong>${esc(v)}</strong></div>`).join('');

    const sec = (cls, kicker, title, body) => `<section class="sx-sec ${cls}"><p class="kicker" data-rv>${kicker}</p><h2 data-rv>${title}</h2>${body}</section>`;

    return `
<header class="sx-bar">
  <button class="sx-bar__back" type="button" data-act="close"><span aria-hidden="true">←</span> Espositori</button>
  <span class="sx-bar__count" aria-label="Posizione nell'elenco">${i + 1} <i>/ ${n}</i></span>
  <span class="sx-bar__sp"></span>
  <button class="sx-bar__btn" type="button" data-act="prev" aria-label="Espositore precedente: ${esc(prev.name)}">←</button>
  <button class="sx-bar__btn" type="button" data-act="next" aria-label="Espositore successivo: ${esc(next.name)}">→</button>
  <button class="sx-bar__btn sx-bar__btn--x" type="button" data-act="close" aria-label="Chiudi la scheda">✕</button>
</header>
<section class="sx-hero">
  <span class="sx-hero__glow sx-hero__glow--a"></span><span class="sx-hero__glow sx-hero__glow--b"></span><span class="sx-hero__glow sx-hero__glow--c"></span>
  <div class="sx-hero__in">
    <div class="sx-card" data-card>${e.logo ? `<img src="${esc(e.logo)}" alt="Logo ${esc(e.name)}" decoding="async">` : `<span class="sx-card__txt">${esc(e.name)}</span>`}</div>
    <div class="sx-hero__copy">
      <p class="sx-kicker">Aestetica 2026${e.pad ? ` · Padiglione ${esc(e.pad)}` : ''}</p>
      <h1 class="sx-name" aria-label="${esc(e.name)}">${words(e.name)}</h1>
      <ul class="sx-pills">${pills.map((p) => `<li class="sx-pill">${esc(p)}</li>`).join('')}</ul>
      <div class="sx-ctas">${ctas}</div>
    </div>
  </div>
</section>
<div class="sx-facts" data-rv>${facts}</div>

${sec('sx-where', 'In fiera', e.pad ? `Padiglione ${esc(e.pad)}, stand ${esc(e.stand || '—')}` : 'Dove trovarci', `
  <div class="sx-ruler" data-rv>
    <span class="sx-ruler__line"><span class="sx-ruler__fill" data-pos="${pos}"></span></span>
    ${stands.map((o) => `<i class="sx-ruler__tick${o.x === e ? ' is-me' : ''}" style="left:${hi > lo ? ((o.n - lo) / (hi - lo)) * 100 : 50}%"></i>`).join('')}
    <span class="sx-ruler__pin" style="left:${pos * 100}%"><b>${esc(e.stand ? `Stand ${e.stand}` : e.name)}</b></span>
    <span class="sx-ruler__end sx-ruler__end--a">${stands.length ? lo : ''}</span><span class="sx-ruler__end sx-ruler__end--b">${stands.length ? hi : ''}</span>
  </div>
  <p class="sx-lead" data-rv>${samePad.length} ${samePad.length === 1 ? 'azienda espone' : 'aziende espongono'} nel padiglione ${esc(e.pad || '')}: la riga mostra la posizione dello stand tra tutti quelli del padiglione.</p>
  ${near.length ? `<ul class="sx-near">${near.map((x) => `<li data-rv><a href="index.html?e=${esc(x.slug)}" data-swap>${mark(x, 'sx-near__logo')}<span class="sx-near__n">${esc(x.name)}</span><span class="sx-near__s">${esc(where(x))}</span></a></li>`).join('')}</ul>` : ''}`)}

${d && d.story ? sec('sx-story', 'Chi è', 'La storia', `<div class="sx-story__t" data-story>${d.story.map((p) => `<p>${p.split(/\s+/).map((w) => `<span class="sx-sw">${esc(w)}</span>`).join(' ')}</p>`).join('')}</div><p class="note sx-src" data-rv>Testo ripreso dalla scheda ufficiale su aestetica.it.</p>`) : ''}

${d && d.brands && d.brands.length ? sec('sx-brands', 'Marchi', `${d.brands.length} ${d.brands.length === 1 ? 'marchio' : 'marchi'} in catalogo`, `<ul class="sx-deck">${d.brands.map((b) => `<li class="sx-bcard"><span class="sx-bcard__logo"><img src="${esc(b.logo)}" alt="" loading="lazy" decoding="async"></span><strong>${esc(b.name)}</strong><span>${esc(b.company)}</span></li>`).join('')}</ul>`) : ''}

${years.length ? sec('sx-years', 'Presenza', 'Le edizioni', `<ol class="sx-tl" data-rv><li class="sx-tl__line"><span></span></li>${timeline.map((y) => `<li class="sx-tl__y${years.includes(y) ? ' is-on' : ''}"><i></i><b>${y}</b><span>${years.includes(y) ? 'in catalogo' : '—'}</span></li>`).join('')}</ol>`) : ''}

${d ? sec('sx-contacts', 'Contatti', 'Parla con loro', `<ul class="sx-clist">
  ${d.tel ? `<li data-rv><span>Telefono</span><a href="tel:${esc(d.tel)}">${esc(d.tel)}</a></li>` : ''}
  ${d.web ? `<li data-rv><span>Sito web</span><a href="${esc(d.web)}" target="_blank" rel="noopener">${esc(d.web.replace(/^https?:\/\//, ''))}</a></li>` : ''}
  ${d.addr ? `<li data-rv><span>Sede</span><a href="${esc(mapsQ)}" target="_blank" rel="noopener">${esc(d.addr)}</a></li>` : ''}
  <li data-rv><span>Stand in fiera</span><strong>${esc(where(e))}</strong></li>
  <li data-rv><span>Scheda ufficiale</span><a href="${esc(e.link)}" target="_blank" rel="noopener">aestetica.it ↗</a></li>
</ul>`) : sec('sx-contacts', 'Contatti', 'Scheda completa', `<p class="sx-lead" data-rv>In questa versione dimostrativa la scheda completa (descrizione, marchi, contatti) è mostrata solo per un espositore. Per ${esc(e.name)} il dettaglio è sulla scheda ufficiale.</p><p data-rv><a class="sx-cta sx-cta--dark" href="${esc(e.link)}" target="_blank" rel="noopener">Apri la scheda ufficiale ↗</a></p>`)}

${reel.length ? `<section class="sx-reel" aria-label="Altre aziende dello stesso padiglione"><p class="kicker" data-rv>Stesso padiglione</p>
  <div class="sx-reel__row"><div class="sx-reel__in">${[0, 1].map(() => reel.map((x) => mark(x, 'sx-reel__logo')).join('')).join('')}</div></div></section>` : ''}

<nav class="sx-pager" aria-label="Altri espositori">
  ${[[prev, 'Precedente', 'prev'], [next, 'Successivo', 'next']].map(([x, l, k]) => `<a class="sx-pager__c sx-pager__c--${k}" href="index.html?e=${esc(x.slug)}" data-swap data-rv>${mark(x, 'sx-pager__logo')}<span><i>${l}</i><strong>${esc(x.name)}</strong></span></a>`).join('')}
</nav>
<footer class="sx-foot"><p>Dati ripresi da <a href="${esc(e.link)}" target="_blank" rel="noopener">aestetica.it</a>. Homepage dimostrativa non affiliata agli organizzatori di Aestetica.</p></footer>`;
  }

  // ---------- animazioni di contenuto ----------
  const q = (s, r = pageEl) => [...r.querySelectorAll(s)];

  function heroIn(withCard) {
    const h = gsap.timeline();
    const card = pageEl.querySelector('[data-card]');
    h.fromTo(q('.sx-bar'), { yPercent: -100 }, { yPercent: 0, duration: 0.7, ease: 'power3.out' }, 0)
      .fromTo(q('.sx-hero__glow'), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.6, stagger: 0.14, ease: 'power2.out' }, 0)
      .fromTo(q('.sx-kicker'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 0.05)
      .fromTo(q('.sx-ch'), { yPercent: 115 }, { yPercent: 0, duration: 0.95, stagger: 0.028, ease: 'power4.out' }, 0.1)
      .fromTo(q('.sx-pill'), { opacity: 0, y: 16, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.07, ease: 'back.out(1.6)' }, 0.45)
      .fromTo(q('.sx-cta'), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, 0.6)
      .fromTo(q('.sx-facts'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.8);
    if (withCard) h.fromTo(card, { opacity: 0, scale: 0.84, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0);
    return h;
  }

  function scrollFx() {
    const st = { scroller, start: 'top 86%' };
    // elementi che salgono al loro ingresso
    q('[data-rv]').forEach((n) => {
      if (n.classList.contains('sx-facts')) return;
      gsap.from(n, { y: 44, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { ...st, trigger: n, once: true } });
    });
    // il vetro della hero scorre più lento del contenuto
    gsap.to(q('.sx-hero__glow'), { yPercent: 22, ease: 'none', scrollTrigger: { scroller, trigger: '.sx-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(q('.sx-hero__in'), { yPercent: -8, opacity: 0.2, ease: 'none', scrollTrigger: { scroller, trigger: '.sx-hero', start: 'center top', end: 'bottom top', scrub: true } });
    // 006 · testo che si accende parola per parola
    const sw = q('.sx-sw');
    if (sw.length) gsap.fromTo(sw, { opacity: 0.16 }, { opacity: 1, stagger: 0.12, ease: 'none', scrollTrigger: { scroller, trigger: '[data-story]', start: 'top 78%', end: 'bottom 52%', scrub: true } });
    // righello dello stand
    const fill = pageEl.querySelector('.sx-ruler__fill');
    if (fill) {
      const pos = parseFloat(fill.dataset.pos) || 0;
      gsap.set(fill, { scaleX: 0, transformOrigin: '0 50%' });
      const pin = pageEl.querySelector('.sx-ruler__pin');
      gsap.set(pin, { scale: 0, transformOrigin: '50% 100%' });
      gsap.timeline({ scrollTrigger: { scroller, trigger: '.sx-ruler', start: 'top 82%', once: true } })
        .to(fill, { scaleX: Math.max(pos, 0.02), duration: 1.3, ease: 'power3.inOut' })
        .to(pin, { scale: 1, duration: 0.7, ease: 'back.out(2)' }, '-=0.35')
        .fromTo(q('.sx-ruler__tick'), { scaleY: 0 }, { scaleY: 1, duration: 0.5, stagger: { each: 0.012, from: 'start' }, ease: 'power2.out' }, 0);
    }
    // 037 · carte dei marchi che escono dal mazzo
    const cards = q('.sx-bcard');
    if (cards.length) {
      const first = cards[0].getBoundingClientRect();
      gsap.from(cards, {
        x: (i, t) => first.left - t.getBoundingClientRect().left, y: (i, t) => first.top - t.getBoundingClientRect().top,
        rotation: (i) => (i - (cards.length - 1) / 2) * 5, scale: 0.9, opacity: 0, duration: 1.05, stagger: 0.11, ease: 'power3.out',
        scrollTrigger: { ...st, trigger: '.sx-deck', once: true, start: 'top 82%' },
      });
    }
    // edizioni
    const line = pageEl.querySelector('.sx-tl__line span');
    if (line) {
      gsap.set(line, { scaleX: 0, transformOrigin: '0 50%' });
      gsap.timeline({ scrollTrigger: { scroller, trigger: '.sx-tl', start: 'top 82%', once: true } })
        .to(line, { scaleX: 1, duration: 1.4, ease: 'power3.inOut' })
        .fromTo(q('.sx-tl__y'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.12, ease: 'power3.out' }, 0.1)
        .fromTo(q('.sx-tl__y.is-on i'), { scale: 0 }, { scale: 1, duration: 0.5, stagger: 0.12, ease: 'back.out(3)' }, 0.4);
    }
    // 013 · fascia infinita con i loghi del padiglione
    const reelIn = pageEl.querySelector('.sx-reel__in');
    if (reelIn) gsap.to(reelIn, { xPercent: -50, duration: 70, ease: 'none', repeat: -1 });
  }

  // ---------- montaggio ----------
  function mount(e, animate) {
    if (cur.ctx) cur.ctx.revert();
    pageEl.innerHTML = build(e);
    scroller.scrollTop = 0;
    if (cur.lenis) cur.lenis.scrollTo(0, { immediate: true, force: true });
    cur.e = e;
    if (!reduced) cur.ctx = gsap.context(() => { scrollFx(); }, pageEl);
    document.title = `${e.name} · Aestetica 2026`;
  }

  function startLenis() {
    if (reduced || !window.Lenis || cur.lenis) return;
    cur.lenis = new window.Lenis({ wrapper: scroller, content: pageEl, lerp: 0.1 });
    cur.lenis.on('scroll', ScrollTrigger.update);
    cur.tick = (t) => cur.lenis.raf(t * 1000);
    gsap.ticker.add(cur.tick);
  }
  function stopLenis() {
    if (!cur || !cur.lenis) return;
    gsap.ticker.remove(cur.tick);
    cur.lenis.destroy();
    cur.lenis = null;
  }

  // ---------- volo del logo (FLIP con sola transform + clip-path) ----------
  function rectOf(node) {
    const r = node.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, r: parseFloat(getComputedStyle(node).borderRadius) || 12 };
  }
  const visible = (r) => r.w > 4 && r.h > 4 && r.y > -r.h * 0.2 && r.y < innerHeight - r.h * 0.8 && r.x > -r.w * 0.2 && r.x < innerWidth - r.w * 0.8;

  function makeFlyer(card, t) {
    const f = card.cloneNode(true);
    f.classList.add('fly'); f.removeAttribute('data-card');
    f.style.width = `${t.w}px`; f.style.height = `${t.h}px`;
    document.body.append(f);
    return f;
  }
  // stato del flyer che copre il rettangolo `r`: scala uniforme + ritaglio
  function fitState(r, t) {
    const s = Math.max(r.w / t.w, r.h / t.h);
    const ix = Math.max(0, (t.w - r.w / s) / 2), iy = Math.max(0, (t.h - r.h / s) / 2);
    return { x: r.x - ix * s, y: r.y - iy * s, s, ix, iy, r: r.r / s };
  }
  function flyTween(f, from, to, tline, at, dur) {
    const p = { k: 0 };
    const ex = gsap.parseEase('power3.inOut'), ey = gsap.parseEase('power2.inOut'), es = gsap.parseEase('expo.inOut');
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const arc = -Math.min(120, dist * 0.14);
    const apply = () => {
      const k = p.k;
      const x = lerp(from.x, to.x, ex(k)), y = lerp(from.y, to.y, ey(k)) + Math.sin(Math.PI * k) * arc;
      const s = lerp(from.s, to.s, es(k));
      f.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
      f.style.clipPath = `inset(${lerp(from.iy, to.iy, k)}px ${lerp(from.ix, to.ix, k)}px round ${lerp(from.r, to.r, k)}px)`;
    };
    apply();
    tline.to(p, { k: 1, duration: dur, ease: 'none', onUpdate: apply }, at);
  }
  function placeWash(cx, cy) {
    const d = 2 * Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 4;
    Object.assign(wash.style, { width: `${d}px`, height: `${d}px`, left: `${cx - d / 2}px`, top: `${cy - d / 2}px` });
  }

  // ---------- apri ----------
  function openSheet(slug, box, opts = {}) {
    const e = bySlug.get(slug);
    if (!e || cur) return;
    cur = { e, origin: box || null, lenis: null, tick: null, ctx: null };
    if (opts.push !== false) history.pushState({ sx: 1 }, '', `?e=${slug}`);
    if (H.lenis) H.lenis.stop();
    html.classList.add('sx-open');
    root.hidden = false;
    mount(e, true);
    scroller.focus({ preventScroll: true });
    const card = pageEl.querySelector('[data-card]');

    if (reduced) {
      root.style.visibility = 'visible'; html.classList.remove('sheet-boot');
      return;
    }
    startLenis();
    const oRect = box ? rectOf(box) : null;
    const fromO = oRect && visible(oRect);
    const cx = fromO ? oRect.x + oRect.w / 2 : innerWidth / 2, cy = fromO ? oRect.y + oRect.h / 2 : innerHeight * 0.4;
    placeWash(cx, cy);
    gsap.set(root, { opacity: 0 });
    gsap.set(wash, { autoAlpha: 1, scale: 0 });
    html.classList.remove('sheet-boot');
    tl = gsap.timeline({ onComplete: () => { tl = null; } });
    tl.to(wash, { scale: 1, duration: 0.9, ease: 'power3.inOut' }, 0)
      .to(root, { opacity: 1, duration: 0.45, ease: 'power1.out' }, fromO ? 0.5 : 0.35)
      .set(wash, { autoAlpha: 0 }, fromO ? 0.96 : 0.85);
    if (fromO) {
      const t = rectOf(card);
      const f = makeFlyer(card, t);
      card.style.visibility = 'hidden';
      box.style.opacity = '0';
      flyTween(f, fitState(oRect, t), fitState(t, t), tl, 0.1, 1.0);
      tl.add(() => { card.style.visibility = ''; f.remove(); }, 1.1);
      tl.add(heroIn(false), 0.8);
      gsap.set(card, { opacity: 1 });
    } else {
      tl.add(heroIn(true), 0.55);
    }
  }

  // ---------- chiudi ----------
  function restoreOrigin() {
    if (cur && cur.origin) { cur.origin.style.opacity = ''; }
  }
  function closeSheet() {
    if (!cur) return;
    if (tl) { tl.progress(1); tl = null; }
    const e = cur.e, c = cur;
    const finish = () => {
      stopLenis();
      if (c.ctx) c.ctx.revert();
      root.hidden = true; root.style.visibility = ''; pageEl.innerHTML = '';
      gsap.set(root, { clearProps: 'all' });
      gsap.set(wash, { autoAlpha: 0 });
      html.classList.remove('sx-open', 'sheet-boot');
      document.title = 'Aestetica 2026 · Homepage dimostrativa';
      if (H.lenis) H.lenis.start();
      cur = null; tl = null;
    };
    if (reduced) { restoreOrigin(); finish(); return; }

    // dove atterra il logo: la tessera da cui si è partiti, se è in vista, altrimenti la riga nel catalogo
    let target = c.origin && c.origin.isConnected && visible(rectOf(c.origin)) ? c.origin : null;
    if (!target) {
      restoreOrigin();
      target = H.catalogLogo(e.slug);
      c.origin = target;
    }
    const card = pageEl.querySelector('[data-card]');
    const tRect = target ? rectOf(target) : null;
    const cRaw = rectOf(card);
    // se la card è scrollata fuori vista, parte da una posizione centrata
    const cRect = visible(cRaw) ? cRaw : { ...cRaw, x: (innerWidth - cRaw.w) / 2, y: innerHeight * 0.22 };
    const cx = tRect ? tRect.x + tRect.w / 2 : innerWidth / 2, cy = tRect ? tRect.y + tRect.h / 2 : innerHeight / 2;
    placeWash(cx, cy);
    gsap.set(wash, { autoAlpha: 1, scale: 1 });
    const f = makeFlyer(card, cRaw);
    card.style.visibility = 'hidden';
    if (target) target.style.opacity = '0';
    tl = gsap.timeline({ onComplete: () => { f.remove(); if (target) target.style.opacity = ''; flash(target); finish(); } });
    tl.to(root, { opacity: 0, duration: 0.38, ease: 'power2.in' }, 0);
    if (tRect) {
      flyTween(f, fitState(cRect, cRaw), fitState(tRect, cRaw), tl, 0.05, 0.95);
      tl.to(wash, { scale: 0, duration: 0.95, ease: 'power3.inOut' }, 0.2);
    } else {
      tl.to(f, { opacity: 0, scale: 0.9, duration: 0.4 }, 0).to(wash, { scale: 0, duration: 0.8, ease: 'power3.inOut' }, 0.2);
    }
  }
  function flash(target) {
    const row = target && target.closest ? target.closest('.row') : null;
    if (!row) return;
    row.classList.add('is-back');
    setTimeout(() => row.classList.remove('is-back'), 1800);
  }

  // ---------- da un espositore all'altro ----------
  function swap(slug, opts = {}) {
    const e = bySlug.get(slug);
    if (!e || !cur || e === cur.e) return;
    if (tl) { tl.progress(1); tl = null; }
    restoreOrigin(); cur.origin = null;
    if (opts.push !== false) history.replaceState(history.state, '', `?e=${slug}`);
    const dir = opts.dir || 1;
    if (reduced) { mount(e); return; }
    tl = gsap.timeline({ onComplete: () => { tl = null; } });
    tl.to(pageEl, { opacity: 0, x: -60 * dir, duration: 0.32, ease: 'power2.in' })
      .add(() => { mount(e); gsap.set(pageEl, { x: 60 * dir, opacity: 0 }); })
      .to(pageEl, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out' })
      .add(heroIn(true), '<0.05');
  }

  // ---------- azioni ----------
  function vcard(e) {
    const d = DET[e.slug]; if (!d) return;
    const L = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${e.name}`, `ORG:${e.name}`];
    if (d.tel) L.push(`TEL;TYPE=WORK,VOICE:${d.tel}`);
    if (d.web) L.push(`URL:${d.web}`);
    if (d.addr) L.push(`ADR;TYPE=WORK:;;${d.addr};;;;`);
    L.push(`NOTE:Aestetica 2026 - ${where(e)}`, 'END:VCARD');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/vcard' }));
    a.download = `${e.slug}.vcf`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Contatto salvato');
  }
  async function share(e) {
    const url = `${location.origin}${location.pathname}?e=${e.slug}`;
    if (navigator.share) { try { await navigator.share({ title: `${e.name} · Aestetica 2026`, url }); } catch (_) { /* annullato */ } return; }
    try { await navigator.clipboard.writeText(url); toast('Link copiato'); } catch (_) { toast(url); }
  }
  let toastTimer;
  function toast(msg) {
    let t = root.querySelector('.sx-toast');
    if (!t) { t = document.createElement('div'); t.className = 'sx-toast'; t.setAttribute('role', 'status'); root.append(t); }
    t.textContent = msg;
    gsap.killTweensOf(t);
    gsap.fromTo(t, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => gsap.to(t, { autoAlpha: 0, y: 10, duration: 0.3 }), 2200);
  }
  function requestClose() {
    if (history.state && history.state.sx) history.back();
    else { history.replaceState(null, '', location.pathname); closeSheet(); }
  }
  function step(dir) {
    if (!cur) return;
    const i = list.indexOf(cur.e);
    swap(list[(i + dir + list.length) % list.length].slug, { dir });
  }

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (b) {
      const a = b.dataset.act;
      if (a === 'close') requestClose();
      else if (a === 'prev') step(-1);
      else if (a === 'next') step(1);
      else if (a === 'share') share(cur.e);
      else if (a === 'vcard') vcard(cur.e);
      return;
    }
    const s = ev.target.closest('a[data-swap]');
    if (s && !(ev.metaKey || ev.ctrlKey || ev.shiftKey)) {
      ev.preventDefault();
      const slug = new URL(s.href, location.href).searchParams.get('e');
      swap(slug, { dir: s.classList.contains('sx-pager__c--prev') ? -1 : 1 });
    }
  });

  // click sui link degli espositori nella homepage
  document.addEventListener('click', (ev) => {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = ev.target.closest('a[href*="?e="]');
    if (!a || root.contains(a) || cur) return;
    const slug = new URL(a.href, location.href).searchParams.get('e');
    if (!bySlug.has(slug)) return;
    ev.preventDefault();
    const box = a.querySelector('.row__logo') || a.querySelector('.tile__mark') || a;
    openSheet(slug, box);
  });

  addEventListener('keydown', (ev) => {
    if (!cur) return;
    if (ev.key === 'Escape') requestClose();
    else if (ev.key === 'ArrowRight') step(1);
    else if (ev.key === 'ArrowLeft') step(-1);
  });

  addEventListener('popstate', () => {
    const slug = new URLSearchParams(location.search).get('e');
    if (slug && bySlug.has(slug)) { if (!cur) openSheet(slug, null, { push: false }); else swap(slug, { push: false }); }
    else if (cur) closeSheet();
  });

  // apertura diretta da indirizzo (?e=slug)
  const boot = new URLSearchParams(location.search).get('e');
  if (boot && bySlug.has(boot)) openSheet(boot, null, { push: false });
  else html.classList.remove('sheet-boot');
})();
