// STRATUM — interfaccia: loader a strati, carota di profondità (navigazione), comandi della sezione interattiva,
// finale. Il DOM si aggiorna solo quando un valore cambia davvero.
import { WORLD, UNIT_NAMES, unitIndex, fracture } from './world.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/**
 * Loader: una colonna stratigrafica. Ogni strato è una tappa reale di ctx.load: compare (si deposita) quando la
 * tappa è finita, e il suo spessore è il peso della tappa. Nessuna attesa artificiale.
 */
export function createLoader(stages, { reduced = false } = {}) {
  const root = $('.loader'), col = $('[data-loader-column]'), pct = $('[data-loader-pct]'), stage = $('[data-loader-stage]');
  const items = stages.map((s, i) => {
    const li = document.createElement('li');
    li.style.setProperty('--w', s.weight);
    li.style.setProperty('--c', s.color);
    li.style.setProperty('--k', s.ink);
    li.innerHTML = `<span>${s.label}</span><span>${String(i + 1).padStart(2, '0')}</span>`;
    col.appendChild(li);
    return li;
  });
  let lastPct = -1;
  let enter;
  const entered = new Promise((r) => { enter = r; });
  return {
    /** Si risolve quando il loader ha iniziato ad aprirsi: da lì partono i moduli tardivi. */
    entered,
    progress(v, label) {
      const n = Math.round(v * 100);
      if (n !== lastPct) { lastPct = n; pct.textContent = n; }
      const i = stages.findIndex((s) => s.label === label);
      if (i >= 0) {
        for (let k = 0; k <= i; k++) items[k].classList.add('is-in');
        const next = stages[i + 1];
        stage.textContent = next ? `Si deposita: ${next.label}` : 'Stratificazione completa';
      } else if (label === 'ready') {
        items.forEach((li) => li.classList.add('is-in'));
        stage.textContent = 'Stratificazione completa';
      }
    },
    /** Uscita: la colonna svanisce e lo schermo si spacca lungo la stessa faglia che dividerà la montagna. */
    done() {
      return new Promise((resolve) => {
        const end = () => { root.classList.add('is-gone'); root.setAttribute('aria-hidden', 'true'); resolve(); };
        root.classList.add('is-out');
        document.documentElement.classList.add('is-entered');
        enter();
        if (reduced) { end(); return; }
        setTimeout(() => root.classList.add('is-open'), 200);
        setTimeout(end, 1300);
      });
    },
  };
}

const fmtDepth = (m) => String(Math.round(m)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export function createUI({ timeline, state, actions, reduced }) {
  const beats = timeline.beats;
  const n = beats.length;

  // ------------------------------------------------------------ salti (carota, marchio, ricomincia)
  const jumpFrac = { superficie: 0, sezione: 0.32, sedimenti: 0.56, basalti: 0.5, cristalli: 0.5, faglie: 0.5, magma: 0.5, camera: 0.3 };
  function jumpTo(p) {
    const lenis = timeline.lenis;
    const y = timeline.yFor(p);
    if (lenis && !reduced) {
      const dist = Math.abs(p - timeline.p);
      lenis.scrollTo(y, { duration: 1.1 + dist * 4.5, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), force: true });
    } else window.scrollTo({ top: y, behavior: 'auto' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-jump]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    const fixed = a.getAttribute('data-jump');
    if (fixed !== '' && fixed !== null && !Number.isNaN(parseFloat(fixed))) { jumpTo(parseFloat(fixed)); return; }
    const id = (a.getAttribute('href') || '').slice(1);
    const b = beats.find((x) => x.id === id);
    if (b) jumpTo(b.start + (b.end - b.start) * (jumpFrac[id] ?? 0.5));
  }, true);

  // ------------------------------------------------------------ carota di profondità
  const segs = $$('.core__seg');
  const bit = $('[data-core-bit]'), depthEl = $('[data-depth]'), colEl = $('.core__col');
  let colH = colEl.getBoundingClientRect().height;
  window.addEventListener('resize', () => { colH = colEl.getBoundingClientRect().height; lastBit = -1; });
  let lastBit = -1, lastDepth = -1;
  const setCurrent = (i) => segs.forEach((s, k) => { s.classList.toggle('is-current', k === i); if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
  setCurrent(0);
  timeline.onBeat((b, i) => setCurrent(i));

  // ------------------------------------------------------------ sezione interattiva
  const lab = $('[data-lab]'), range = $('#cut'), out = $('[data-cut-out]');
  const wavesBtn = $('[data-waves]'), wavesLabel = $('[data-waves-label]'), hypoBtn = $('[data-hypo]'), tip = $('[data-tip]');
  const hypoMark = $('[data-hypo-mark]'), section = $('#sezione');
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (!coarse && tip) tip.textContent = 'Clicca la sezione per spostare l’ipocentro · trascina per ruotare';
  else if (tip) tip.textContent = 'Tocca la sezione per spostare l’ipocentro · trascina di lato per ruotare';

  function describeCut() {
    const t = state.lab.cutT;
    if (t <= 0.001) { out.textContent = 'Nessuno strato rimosso'; return; }
    const y = actions.cutY();
    const removed = Math.max(0, Math.round((state.lab.topY - y) * 60 / 10) * 10);
    const z = WORLD.SHAFT_Z - 4;
    const name = UNIT_NAMES[unitIndex(fracture(z) - 5, y, z)];
    out.textContent = `−${fmtDepth(removed)} m simulati · affiora: ${name}`;
  }
  range.addEventListener('input', () => { state.lab.cutT = range.value / 100; describeCut(); });
  wavesBtn.addEventListener('click', () => actions.setWaves(!state.lab.waves));
  function syncWaves() {
    wavesBtn.setAttribute('aria-pressed', String(state.lab.waves));
    wavesLabel.textContent = state.lab.waves ? 'Spegni le onde sismiche' : 'Accendi le onde sismiche';
    lab.classList.toggle('is-waves', state.lab.waves);
  }
  hypoBtn.addEventListener('click', () => actions.nextHypo());
  $$('[data-orbit]').forEach((b) => b.addEventListener('click', () => actions.orbit(parseFloat(b.dataset.orbit) * 0.16, 0)));

  // puntatore sulla sezione: trascinare ruota la vista, un tocco (o un clic) sceglie l'ipocentro
  let drag = null;
  const isControl = (el) => !!(el.closest && el.closest('.lab, .core, .top, button, a, input, .concept-note'));
  window.addEventListener('pointerdown', (e) => {
    if (!actions.labLive() || isControl(e.target) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, id: e.pointerId, touch: e.pointerType !== 'mouse' };
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true;
    if (drag.moved) actions.orbit(-dx * 0.0042, drag.touch ? 0 : dy * 0.002);
    drag.lx = e.clientX; drag.ly = e.clientY;
  }, { passive: true });
  const endDrag = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!cancel && !drag.moved && actions.labLive()) actions.pickHypo(e.clientX, e.clientY);
    drag = null;
  };
  window.addEventListener('pointerup', (e) => endDrag(e, false), { passive: true });
  window.addEventListener('pointercancel', (e) => endDrag(e, true), { passive: true });

  // ------------------------------------------------------------ finale
  const restart = $('[data-restart]');
  if (restart) restart.addEventListener('click', () => jumpTo(0));
  const share = $('[data-share]');
  const canCopy = !!(navigator.clipboard && navigator.clipboard.writeText);
  // il tasto compare solo se può fare qualcosa: foglio di condivisione del sistema, altrimenti copia del link
  if (share && (navigator.share || canCopy)) {
    share.hidden = false;
    const label = share.textContent;
    let back = 0;
    const say = (text) => { share.textContent = text; clearTimeout(back); back = setTimeout(() => { share.textContent = label; }, 2200); };
    const copy = () => {
      if (!canCopy) { say('Copia il link dalla barra'); return; }
      navigator.clipboard.writeText(location.href).then(() => say('Link copiato'), () => say('Copia il link dalla barra'));
    };
    share.addEventListener('click', () => {
      if (!navigator.share) { copy(); return; }
      navigator.share({ title: document.title, text: 'There is another world beneath your feet.', url: location.href })
        .catch((err) => { if (!err || err.name !== 'AbortError') copy(); });
    });
  }

  let live = false, markOn = false, lastMark = '';
  return {
    syncWaves, describeCut, jumpTo,
    setCut(t) { state.lab.cutT = t; range.value = Math.round(t * 100); describeCut(); },
    /** Chiamata a ogni fotogramma: scrive nel DOM solo ciò che è cambiato. */
    update({ p, depth, labK, hypo }) {
      // posizione della punta lungo la carota: indice della battuta + frazione locale
      const i = timeline.index, b = beats[i];
      const local = Math.min(1, Math.max(0, (p - b.start) / (b.end - b.start)));
      const y = Math.round(((i + local) / n) * colH * 2) / 2;
      if (y !== lastBit) { lastBit = y; bit.style.transform = `translateY(${y}px)`; }
      const d = Math.round(depth / 10) * 10;
      if (d !== lastDepth) { lastDepth = d; depthEl.textContent = d > 0 ? `−${fmtDepth(d)}` : '0'; }
      const nowLive = labK > 0.5;
      if (nowLive !== live) { live = nowLive; section.classList.toggle('is-live', live); }
      const on = labK > 0.3 && hypo && hypo.visible;
      if (on !== markOn) { markOn = on; hypoMark.classList.toggle('is-on', on); }
      if (on) {
        const tr = `translate(${Math.round(hypo.x)}px, ${Math.round(hypo.y)}px)`;
        if (tr !== lastMark) { lastMark = tr; hypoMark.style.transform = tr; }
      }
    },
  };
}

/** Senza WebGL restano la pagina editoriale e la navigazione nativa: si collega solo "Ricomincia". */
export function fallbackUI() {
  const restart = $('[data-restart]');
  if (restart) restart.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}
