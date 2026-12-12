// KINETICA — interfaccia da catalogo: loader a barre, pianta della galleria, numeri di sala, cursore.
// Nessuna dipendenza dalla scena: riceve la timeline e scrive solo classi, attributi e proprietà CSS
// (le animazioni sono transform e opacity nel foglio di stile).

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Loader: 36 barre; ognuna va a posto quando il caricamento reale supera la sua frazione. */
export function createLoader() {
  const bars = $$('[data-loader-bars] i');
  const pct = $('[data-loader-pct]');
  const lab = $('[data-loader-label]');
  let shown = 0;
  return {
    progress(v, label) {
      const n = Math.round(v * bars.length);
      for (let i = shown; i < n; i++) bars[i].classList.add('is-set');
      if (n > shown) {
        bars.forEach((b, i) => b.classList.toggle('is-last', i === n - 1 && n < bars.length));
        shown = n;
        if (pct) pct.textContent = String(n).padStart(2, '0');
      }
      if (lab && label && label !== 'ready') lab.textContent = label;
    },
    done() { /* l'uscita è una transizione CSS su html.is-ready: nessuna attesa aggiunta */ },
  };
}

/** Pianta della galleria: salto alle sale, sala corrente in rosso, foglio a tutto schermo sui telefoni. */
export function createPlan(timeline, { names }) {
  const plan = $('[data-plan]');
  const toggle = $('[data-plan-toggle]');
  const rects = $$('.plan__rooms rect');
  const listBtns = $$('.plan__list button');
  const hits = $$('.plan__hit');
  const no = [$('[data-plan-no]'), $('[data-plan-no2]')];
  const name = $('[data-plan-name]');
  const beats = timeline.beats;

  const setOpen = (v) => {
    plan.classList.toggle('is-open', v);
    toggle.setAttribute('aria-expanded', String(v));
    if (timeline.lenis) { if (v) timeline.lenis.stop(); else timeline.lenis.start(); }
  };
  toggle.addEventListener('click', () => setOpen(!plan.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && plan.classList.contains('is-open')) { setOpen(false); toggle.focus(); } });

  /** Porta la timeline poco dentro la battuta: lì la didascalia è già leggibile e la sala è inquadrata. */
  const go = (i) => {
    const b = beats[i];
    const inside = i === 0 ? 0 : [0, 0.14, 0.14, 0.14, 0.14, 0.14, 0.24, 0.36][i];
    setOpen(false);
    timeline.scrollTo(b.start + (b.end - b.start) * inside, { lenis: timeline.lenis });
  };
  $$('[data-go]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); go(Number(el.dataset.go)); }));

  const set = (i) => {
    rects.forEach((r, k) => r.classList.toggle('is-current', k === i));
    listBtns.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    hits.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const n = String(i).padStart(2, '0');
    no.forEach((el) => { if (el) el.textContent = n; });
    if (name) name.textContent = names[i];
  };
  set(0);
  timeline.onBeat((b, i) => set(i));
  return { go, set };
}

/**
 * Numeri di sala: nel passaggio sono segnaletica gigante, entrando nella sala rimpiccioliscono e si
 * appoggiano alla didascalia (--k da 0 a 1). Il titolo dell'ingresso scorre riga per riga (--s).
 */
export function createCaptions(timeline) {
  const rooms = $$('.room').map((el) => ({ el, beat: timeline.beats.find((b) => b.el.contains(el)), last: -1 }));
  const hero = $('.copy--hero');
  let lastS = -1;
  timeline.on((p) => {
    for (const r of rooms) {
      const b = r.beat;
      const local = (p - b.start) / (b.end - b.start);
      if (local < -0.1 || local > 1.1) continue;
      const k = Math.round(smooth((local - 0.07) / 0.13) * 500) / 500;
      if (k !== r.last) { r.last = k; r.el.style.setProperty('--k', k); }
    }
    const hb = timeline.beats[0];
    const s = Math.round(Math.max(0, Math.min(1, (p - hb.start) / ((hb.end - hb.start) * 0.26))) * 500) / 500;
    if (s !== lastS && hero) { lastS = s; hero.style.setProperty('--s', s); }
  });
}

/** Scrive nelle didascalie i conteggi veri della scena (dipendono dal livello di qualità). */
export function fillCounts(counts) {
  for (const [k, v] of Object.entries(counts)) $$(`[data-count="${k}"]`).forEach((el) => { el.textContent = v; });
}

/** Cursore: un quadrato che ruota in proporzione al movimento e resta fermo quando ci si ferma. */
export function createCursor(reduced) {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  let x = 0, y = 0, rot = 0, tx = 0, ty = 0, live = false;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const dx = e.clientX - tx, dy = e.clientY - ty;
    tx = e.clientX; ty = e.clientY;
    if (!live) { live = true; x = tx; y = ty; el.classList.add('is-live'); }
    if (!reduced) rot += (dx + dy) * 0.6;
    el.classList.toggle('is-over', !!(e.target.closest && e.target.closest('button, a, input, label')));
  }, { passive: true });
  document.addEventListener('pointerleave', () => { live = false; el.classList.remove('is-live'); });
  const tick = () => {
    x += (tx - x) * 0.35; y += (ty - y) * 0.35;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
  };
  window.gsap.ticker.add(tick);
}

/**
 * Atelier su desktop: quando la finestra è bassa i parametri non stanno tutti nel pannello. Allora l'elenco
 * scorre (anche con la rotella: l'attributo data-lenis-prevent toglie l'evento allo scroll della pagina solo
 * finché c'è qualcosa da scorrere) e una barra in fondo dice quanti parametri restano sotto.
 */
export function createPanelHint() {
  const panel = $('[data-panel]'), fields = $('[data-fields]'), more = $('[data-more]'), label = $('[data-more-label]');
  if (!panel || !fields || !more) return null;
  const items = $$('.field', fields);
  const sync = () => {
    const over = fields.scrollHeight - fields.clientHeight > 4;
    const end = fields.scrollTop + fields.clientHeight >= fields.scrollHeight - 4;
    const box = fields.getBoundingClientRect();
    // nascosti: i parametri il cui bordo inferiore cade sotto la parte visibile dell'elenco
    const hidden = items.filter((el) => el.getBoundingClientRect().bottom > box.bottom + 6).length;
    panel.classList.toggle('is-more', over && !end && hidden > 0);
    fields.toggleAttribute('data-lenis-prevent', over);
    if (label && hidden > 0) label.textContent = hidden === 1 ? 'Ancora 1 parametro' : `Ancora ${hidden} parametri`;
  };
  fields.addEventListener('scroll', sync, { passive: true });
  more.addEventListener('click', () => fields.scrollBy({ top: fields.clientHeight * 0.8, behavior: 'smooth' }));
  if (window.ResizeObserver) new ResizeObserver(sync).observe(fields);
  window.addEventListener('resize', sync);
  sync();
  return { sync };
}

/** Chiusura: "Ricomincia" riporta all'ingresso; "Condividi" compare solo dove la Web Share API esiste. */
export function createEnding(timeline) {
  const restart = $('[data-restart]');
  if (restart) restart.addEventListener('click', () => timeline.scrollTo(0, { lenis: timeline.lenis }));
  const share = $('[data-share]');
  if (share && navigator.share) {
    share.hidden = false;
    share.addEventListener('click', () => {
      navigator.share({ title: document.title, text: 'KINETICA — una galleria impossibile di sculture generate dal codice.', url: location.href }).catch(() => {});
    });
  }
}
