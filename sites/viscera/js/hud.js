// VISCERA — il mirino del microscopio: scala verticale degli ingrandimenti (navigazione), barra di scala
// che cambia unità con la profondità, lettura dell'ingrandimento, velo di leggibilità dietro i testi.
// Le letture sono quelle di uno strumento immaginario: accompagnano il racconto, non misurano nulla di reale.
// Si aggiornano solo quando il testo cambia e si muovono solo con transform: nessun ricalcolo di layout.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function niceLength(m) {
  const e = Math.floor(Math.log10(m));
  const f = m / Math.pow(10, e);
  const n = f >= 5 ? 5 : f >= 2 ? 2 : 1;
  return n * Math.pow(10, e);
}
function formatLength(m) {
  const units = [[1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm']];
  for (const [s, u] of units) if (m >= s * 0.999) return `${Math.round(m / s)} ${u}`;
  return `${Math.round(m / 1e-9)} nm`;
}
function formatMag(x) {
  const e = Math.floor(Math.log10(x));
  const r = Math.round(x / Math.pow(10, e - 1)) * Math.pow(10, e - 1);
  return `×${Math.round(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}`;
}

export function createHud() {
  const $ = (s) => document.querySelector(s);
  const buttons = [...document.querySelectorAll('[data-goto]')];
  const cursor = $('[data-scale-cursor]');
  const nav = $('[data-scale]');
  const bar = $('[data-bar]'), barLabel = $('[data-bar-label]');
  const mag = $('[data-mag]'), beatLabel = $('[data-beat-label]');
  const wounds = $('[data-wounds]'), healed = $('[data-healed]');
  const restartBtn = $('[data-restart]'), shareBtn = $('[data-share]');
  // la nota di concept sta in fondo al documento ed entra dopo p = 1: la chiusura le fa posto
  const foot = $('.concept-note'), endCopy = $('.copy--end');
  let footH = 0, maxScroll = 0, endGap = 0, lastPush = -1;
  const copies = [...document.querySelectorAll('[data-copy]')].map((el) => ({ el, k: parseFloat(el.dataset.veil ?? 0.55), rect: null }));
  // il titolo dell'hero si spezza in lettere: emergono dall'oscurità una dopo l'altra (solo opacità)
  const title = $('[data-title]');
  if (title) {
    const text = title.textContent.trim();
    title.setAttribute('aria-label', text);
    title.textContent = '';
    let i = 0;
    text.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span');
      w.className = 'w'; w.setAttribute('aria-hidden', 'true');
      for (const ch of word) { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; c.style.setProperty('--i', i++); w.appendChild(c); }
      title.appendChild(w);
      if (wi < arr.length - 1) title.appendChild(document.createTextNode(' '));
    });
  }

  let ctx = null;
  const last = { bar: '', mag: '', scale: -1, y: -1, wounds: '', healed: '' };
  let anchors = [];

  function goTo(id, local) {
    if (!ctx) { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); return; }
    const [a, b] = ctx.timeline.range(id);
    const p = a + (b - a) * local;
    if (reduced || !ctx.lenis) window.scrollTo(0, ctx.timeline.yFor(p));
    else ctx.lenis.scrollTo(ctx.timeline.yFor(p), { duration: 2.4, force: true, easing: (t) => 1 - Math.pow(1 - t, 3) });
  }
  buttons.forEach((b) => b.addEventListener('click', () => goTo(b.dataset.goto, parseFloat(b.dataset.at ?? 0.45))));

  if (restartBtn) restartBtn.addEventListener('click', () => {
    if (ctx && ctx.restart) ctx.restart();
    if (!ctx) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    else goTo('hero', 0);
  });
  // "Condividi" esiste solo dove il sistema offre davvero la condivisione
  if (shareBtn) {
    if (navigator.share) {
      shareBtn.hidden = false;
      shareBtn.addEventListener('click', () => {
        navigator.share({ title: document.title, text: 'VISCERA — The Future Is Alive', url: location.href }).catch(() => {});
      });
    } else shareBtn.remove();
  }

  function measure() {
    const W = window.innerWidth, H = window.innerHeight;
    for (const c of copies) {
      const r = c.el.getBoundingClientRect();
      c.rect = { x: (r.left + r.width / 2) / W, y: 1 - (r.top + r.height / 2) / H, rx: Math.max(0.14, (r.width * 0.95) / W), ry: Math.max(0.12, (r.height * 1.1) / H) };
    }
    if (ctx && foot && endCopy) {
      footH = foot.offsetHeight;
      maxScroll = document.documentElement.scrollHeight - H;
      endGap = parseFloat(getComputedStyle(endCopy).bottom) || 0;
      lastPush = -1;
    }
    if (ctx && nav) {
      const nr = nav.getBoundingClientRect();
      anchors = buttons.map((b) => {
        const r = b.getBoundingClientRect();
        const [s, e] = ctx.timeline.range(b.dataset.goto);
        return { p: (s + e) / 2, y: r.top + r.height / 2 - nr.top };
      });
      last.y = -1;
    }
  }

  function setActive(id) {
    buttons.forEach((b) => { if (b.dataset.goto === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }

  // k: forza del velo scuro (dipende dal blocco); vis: visibilità del blocco, 0..1 (serve alle scene che
  // tengono libera la zona del testo)
  const veilOut = { x: 0.5, y: 0.5, rx: 0.3, ry: 0.3, k: 0, vis: 0 };

  return {
    attach(c) {
      ctx = c;
      measure();
      let rt = 0;
      window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 120); });
      if (document.fonts) document.fonts.ready.then(measure);
      ctx.timeline.onBeat((b) => { setActive(b.id); if (beatLabel) beatLabel.textContent = b.name; });
      setActive(ctx.timeline.active.id);
      if (beatLabel) beatLabel.textContent = ctx.timeline.active.name;
    },
    fallback() {
      if (nav) nav.classList.add('is-static');
    },
    /** Velo dietro il blocco di testo più visibile. */
    veil() {
      let best = null, bv = 0;
      for (const c of copies) {
        const v = parseFloat(c.el.style.getPropertyValue('--v')) || 0;
        if (v > bv) { bv = v; best = c; }
      }
      veilOut.k = 0; veilOut.vis = 0;
      if (best && best.rect) { veilOut.x = best.rect.x; veilOut.y = best.rect.y; veilOut.rx = best.rect.rx; veilOut.ry = best.rect.ry; veilOut.k = best.k * bv; veilOut.vis = bv; }
      return veilOut;
    },
    update(p, t, organism, scenes) {
      if (!ctx) return;
      // barra di scala: lunghezza "tonda" (1-2-5) più vicina a un decimo del campo
      const field = Math.pow(10, ctx.dir.fieldLog(p));
      const W = ctx.stage.size.w;
      const L = niceLength((field * Math.min(120, W * 0.26)) / W);
      const px = (L / field) * W;
      const sc = Math.round(px) / 100;
      if (sc !== last.scale) { last.scale = sc; bar.style.transform = `scaleX(${sc})`; barLabel.style.transform = `translateX(${Math.round(px)}px)`; }
      const lt = formatLength(L);
      if (lt !== last.bar) { last.bar = lt; barLabel.textContent = lt; }
      const mt = formatMag(0.34 / field);
      if (mt !== last.mag) { last.mag = mt; mag.textContent = mt; }

      // cursore sulla scala degli ingrandimenti
      if (anchors.length) {
        let y;
        const n = anchors.length, gap = n > 1 ? anchors[1].y - anchors[0].y : 40;
        if (p <= anchors[0].p) y = anchors[0].y - gap * (1 - p / anchors[0].p);
        else if (p >= anchors[n - 1].p) y = anchors[n - 1].y + gap * ((p - anchors[n - 1].p) / (1 - anchors[n - 1].p));
        else {
          let i = 0; while (i < n - 2 && p > anchors[i + 1].p) i++;
          y = anchors[i].y + (anchors[i + 1].y - anchors[i].y) * ((p - anchors[i].p) / (anchors[i + 1].p - anchors[i].p));
        }
        y = Math.round(y * 2) / 2;
        if (y !== last.y) { last.y = y; cursor.style.transform = `translateY(${y}px)`; }
      }

      // negli ultimi pixel di scroll la nota di concept sale dal fondo: la chiusura sale con lei, con un
      // margine, invece di finire coperta (su telefono la nota è più alta dello spazio sotto i pulsanti)
      if (footH) {
        const vis = footH - (maxScroll - window.scrollY);
        const push = Math.max(0, Math.round(vis + 18 - endGap));
        if (push !== lastPush) { lastPush = push; endCopy.style.setProperty('--push', `${push}px`); }
      }

      // letture vive della membrana
      const m = scenes.membrane;
      if (m && wounds) {
        const w = String(m.debug.open), h = `${m.debug.healed}`;
        if (w !== last.wounds) { last.wounds = w; wounds.textContent = w; }
        if (h !== last.healed) { last.healed = h; healed.textContent = h; }
      }
    },
  };
}
