// Scroll controller della collezione immersiva.
// Timeline normalizzata 0 → 1 legata allo scroll nativo: ogni stato della scena è funzione di p,
// quindi è deterministico e reversibile. Le "battute" (beat) sono le <section data-beat data-len="80">
// dentro la traccia: la loro lunghezza in vh definisce quanto spazio di scroll occupa ogni momento.
import { gsap, ScrollTrigger, reducedMotion } from '../core.js';

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Progresso locale 0..1 di p nell'intervallo [a, b], con easing opzionale. */
export const seg = (p, a, b, ease = smooth) => ease(clamp01((p - a) / (b - a)));
/** Inviluppo: sale tra a e b, resta a 1, scende tra c e d. */
export const env = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d));

export function createTimeline({
  track = document.querySelector('[data-track]'),
  damping = 10,
} = {}) {
  const beats = [...track.querySelectorAll('[data-beat]')].map((el) => ({
    el, id: el.id, name: el.dataset.beat, len: parseFloat(el.dataset.len) || 100, start: 0, end: 1,
  }));
  const total = beats.reduce((s, b) => s + b.len, 0);
  beats.forEach((b) => { b.el.style.height = `${b.len}vh`; });
  // data-len è la distanza di scroll della battuta; la traccia aggiunge l'ultima schermata (100vh)
  // così p = 1 coincide con la fine dell'ultima battuta
  track.style.paddingBottom = '100vh';
  let cum = 0;
  beats.forEach((b) => {
    b.start = cum / total;
    b.end = (cum + b.len) / total;
    cum += b.len;
  });
  beats[beats.length - 1].end = 1;

  const state = {
    p: 0, raw: 0, velocity: 0, beats, total, active: beats[0], index: 0,
    listeners: new Set(), beatListeners: new Set(),
  };

  const st = ScrollTrigger.create({
    trigger: track, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { state.raw = self.progress; },
  });
  state.trigger = st;

  const copies = [...track.querySelectorAll('[data-copy]')].map((el) => {
    const beat = beats.find((b) => b.el.contains(el));
    return {
      el, beat,
      a: parseFloat(el.dataset.in ?? 0.08), b: parseFloat(el.dataset.out ?? 0.9),
      w: parseFloat(el.dataset.fade ?? 0.12), last: -1, on: false,
    };
  });

  state.local = (id) => {
    const b = typeof id === 'string' ? beats.find((x) => x.id === id) : id;
    return b ? clamp01((state.p - b.start) / (b.end - b.start)) : 0;
  };
  state.range = (id) => { const b = beats.find((x) => x.id === id); return b ? [b.start, b.end] : [0, 1]; };
  state.on = (fn) => { state.listeners.add(fn); return () => state.listeners.delete(fn); };
  state.onBeat = (fn) => { state.beatListeners.add(fn); return () => state.beatListeners.delete(fn); };

  function updateCopies() {
    for (const c of copies) {
      const b = c.beat;
      const span = b.end - b.start;
      const local = (state.p - b.start) / span;
      const v = smooth((local - (c.a - c.w)) / c.w) * (1 - smooth((local - c.b) / c.w));
      const ph = Math.max(-1, Math.min(1, (local - (c.a + c.b) / 2) / Math.max(0.001, (c.b - c.a) / 2 + c.w)));
      const q = Math.round(v * 1000) / 1000;
      if (q !== c.last) {
        c.last = q;
        c.el.style.setProperty('--v', q);
        c.el.style.setProperty('--ph', ph.toFixed(3));
        c.el.style.visibility = q <= 0.001 ? 'hidden' : 'visible';
      }
      const on = v > 0.5;
      if (on !== c.on) { c.on = on; c.el.classList.toggle('is-on', on); }
    }
  }

  function updateActive() {
    let idx = 0;
    for (let i = 0; i < beats.length; i++) if (state.p >= beats[i].start - 1e-4) idx = i;
    if (idx !== state.index) {
      state.index = idx;
      state.active = beats[idx];
      document.body.dataset.beat = beats[idx].id;
      state.beatListeners.forEach((fn) => fn(beats[idx], idx));
    }
  }

  /** Avanza la timeline: p insegue il valore grezzo dello scroll con un'inerzia breve. */
  state.tick = (dt) => {
    const prev = state.p;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * damping);
    state.p += (state.raw - state.p) * k;
    if (Math.abs(state.raw - state.p) < 1e-5) state.p = state.raw;
    state.velocity = dt > 0 ? (state.p - prev) / dt : 0;
    updateActive();
    updateCopies();
    state.listeners.forEach((fn) => fn(state.p));
  };

  /** Porta la pagina a un progresso preciso (test, screenshot, salti dal menu). */
  state.scrollTo = (p, { immediate = false, lenis = null } = {}) => {
    const y = st.start + (st.end - st.start) * clamp01(p);
    if (lenis) lenis.scrollTo(y, { immediate, force: true });
    else window.scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' });
  };
  state.seek = (p) => {
    state.scrollTo(p, { immediate: true, lenis: state.lenis });
    ScrollTrigger.update();
    state.raw = clamp01(p); state.p = state.raw;
    updateActive(); updateCopies();
    state.listeners.forEach((fn) => fn(state.p));
  };
  state.yFor = (p) => st.start + (st.end - st.start) * clamp01(p);

  document.body.dataset.beat = beats[0].id;
  updateCopies();
  return state;
}

/** Spezza un titolo in caratteri o parole con indice CSS (--i) per reveal cinetici a soglia.
 *  Gli elementi inline (em, strong, span) restano: ogni parola viene avvolta nello stesso tag. */
export function kineticSplit(root = document) {
  root.querySelectorAll('[data-kinetic]').forEach((el) => {
    const mode = el.dataset.kinetic || 'chars';
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    const parts = [];
    el.childNodes.forEach((n) => {
      if (n.nodeType === 3) parts.push({ text: n.textContent, tag: null });
      else if (n.nodeType === 1) parts.push({ text: n.textContent, tag: n.tagName.toLowerCase(), cls: n.className });
    });
    el.setAttribute('aria-label', text);
    el.textContent = '';
    let i = 0, first = true, gap = false;
    parts.forEach((part) => {
      const words = part.text.split(/(\s+)/);
      words.forEach((word) => {
        if (!word) return;
        if (/^\s+$/.test(word)) { gap = !first; return; }
        // lo spazio si aggiunge solo dove c'era davvero: la punteggiatura resta attaccata alla parola precedente
        // punteggiatura attaccata al corsivo precedente: resta nella stessa parola (niente virgola a inizio riga)
        if (!gap && !first && /^[,.;:!?…)»]/.test(word) && el.lastElementChild) {
          [...word].forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'k-c'; c.textContent = ch; c.style.setProperty('--i', i++);
            el.lastElementChild.appendChild(c);
          });
          return;
        }
        if (gap) el.appendChild(document.createTextNode(' '));
        gap = false;
        first = false;
        const w = document.createElement('span');
        w.className = 'k-w';
        w.setAttribute('aria-hidden', 'true');
        const host = part.tag ? Object.assign(document.createElement(part.tag), { className: part.cls || '' }) : w;
        if (part.tag) w.appendChild(host);
        if (mode === 'words') {
          const c = document.createElement('span');
          c.className = 'k-c'; c.textContent = word; c.style.setProperty('--i', i++);
          host.appendChild(c);
        } else {
          [...word].forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'k-c'; c.textContent = ch; c.style.setProperty('--i', i++);
            host.appendChild(c);
          });
        }
        el.appendChild(w);
      });
    });
    el.style.setProperty('--n', i);
  });
}

/** Barra di avanzamento e indice della battuta (HUD): aggiornati solo quando cambiano. */
export function progressHUD(timeline, { bar = '[data-progress]', label = '[data-beat-label]', index = '[data-beat-index]' } = {}) {
  const barEl = document.querySelector(bar);
  const labelEl = document.querySelector(label);
  const indexEl = document.querySelector(index);
  const n = timeline.beats.length;
  let last = -1;
  timeline.on((p) => {
    const q = Math.round(p * 500) / 500;
    if (q !== last && barEl) { last = q; barEl.style.transform = `scaleX(${q})`; }
  });
  const set = (b, i) => {
    if (labelEl) labelEl.textContent = b.name;
    if (indexEl) indexEl.textContent = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  };
  set(timeline.beats[0], 0);
  timeline.onBeat(set);
}

