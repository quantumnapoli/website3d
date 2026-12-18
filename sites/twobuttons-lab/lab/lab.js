// Two Buttons Lab: la parte comune a tutti gli esperimenti.
// - in basso a sinistra: numero dell'esperimento, frecce per passare al precedente e al successivo (anche coi tasti ← →);
// - un campo dove il visitatore scrive un nome o una frase, sceglie il carattere (Aa) e preme Crea:
//   l'esperimento si ricostruisce attorno a quel testo. Testo e carattere restano nell'indirizzo (?t=…&f=…),
//   così passano da un esperimento all'altro e si possono condividere.
// - textCanvas(): il testo disegnato in un canvas, già impaginato e centrato, pronto per diventare una texture;
// - textPoints(): i punti (px) che cadono dentro le lettere, per gli effetti a particelle.
import { EXPERIMENTS } from './experiments.js';

export const FONTS = {
  gatega: { key: 'gatega', family: 'Gatega', weight: 700, style: 'normal', upper: false, lh: 0.92, label: 'Gatega' },
  serif: { key: 'serif', family: 'PT Serif', weight: 400, style: 'italic', upper: false, lh: 1.0, label: 'PT Serif corsivo' },
  shoulders: { key: 'shoulders', family: 'Big Shoulders Display', weight: 900, style: 'normal', upper: true, lh: 0.86, label: 'Big Shoulders' },
};
const ORDER = ['gatega', 'serif', 'shoulders'];
const MAX_LEN = 28;

const fontCss = (f, px) => `${f.style} ${f.weight} ${px}px "${f.family}"`;

export function initLab({ id, dark = false, font = 'gatega', hint = '' } = {}) {
  const exp = EXPERIMENTS.find((e) => e.n === id) || EXPERIMENTS[0];
  const i = EXPERIMENTS.indexOf(exp);
  const prev = EXPERIMENTS[(i - 1 + EXPERIMENTS.length) % EXPERIMENTS.length];
  const next = EXPERIMENTS[(i + 1) % EXPERIMENTS.length];
  if (dark) document.documentElement.classList.add('lab-dark');

  const qs = new URLSearchParams(location.search);
  const typed = (qs.get('t') || '').trim().slice(0, MAX_LEN);
  const state = {
    text: typed || (exp.text === 'logo' ? 'Two Buttons' : exp.text),
    isLogo: !typed && exp.text === 'logo',
    fontKey: FONTS[qs.get('f')] ? qs.get('f') : font,
  };
  const listeners = [];

  const query = () => {
    const q = new URLSearchParams();
    if (state.typed) q.set('t', state.text);
    if (state.fontKey !== font || qs.get('f')) q.set('f', state.fontKey);
    const s = q.toString();
    return s ? `?${s}` : '';
  };

  /* ---- interfaccia ---- */
  const nav = document.createElement('nav');
  nav.className = 'lab';
  nav.setAttribute('aria-label', 'Esperimenti del Lab');
  nav.innerHTML = `
    <div class="lab__row">
      <span class="lab__n" aria-hidden="true">${exp.n}</span>
      <span class="lab__meta"><span class="lab__name">${exp.name}</span><span class="lab__of">${exp.n} / ${String(EXPERIMENTS.length).padStart(2, '0')}</span></span>
      <span class="lab__arrows">
        <a class="lab__arrow js-prev" aria-label="Esperimento precedente: ${prev.name}">&larr;</a>
        <a class="lab__arrow js-next" aria-label="Esperimento successivo: ${next.name}">&rarr;</a>
      </span>
    </div>
    <form class="lab__write" autocomplete="off">
      <label class="sr-only" for="lab-text">Scrivi un nome o una frase</label>
      <input class="lab__input" id="lab-text" maxlength="${MAX_LEN}" placeholder="Scrivi un nome…" enterkeyhint="go">
      <button class="lab__font" type="button" aria-label="Cambia carattere">Aa</button>
      <button class="lab__go" type="submit">Crea</button>
    </form>`;
  document.body.appendChild(nav);
  const brand = document.createElement('p');
  brand.className = 'lab-brand';
  brand.textContent = 'Two Buttons Lab';
  document.body.appendChild(brand);
  if (hint) {
    const h = document.createElement('p');
    h.className = 'lab-hint';
    h.textContent = hint;
    document.body.appendChild(h);
  }
  // titolo per chi usa lo screen reader
  let title = document.querySelector('.js-lab-title');
  if (!title) {
    title = document.createElement('h1');
    title.className = 'sr-only js-lab-title';
    document.body.prepend(title);
  }

  const input = nav.querySelector('.lab__input');
  const fontBtn = nav.querySelector('.lab__font');
  const setFontBtn = () => { fontBtn.dataset.f = state.fontKey; fontBtn.title = FONTS[state.fontKey].label; };
  const refreshLinks = () => {
    const q = query();
    nav.querySelector('.js-prev').href = `../${prev.slug}/${q}`;
    nav.querySelector('.js-next').href = `../${next.slug}/${q}`;
    title.textContent = state.text;
    history.replaceState(null, '', location.pathname + q);
  };
  if (typed) { input.value = typed; state.typed = true; }
  setFontBtn();
  refreshLinks();

  // i gesti sull'interfaccia non devono arrivare all'esperimento
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'touchstart', 'wheel']) {
    nav.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  }

  const emit = () => { refreshLinks(); listeners.forEach((fn) => fn(lab)); };
  nav.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value.trim().slice(0, MAX_LEN);
    if (!v) { input.focus(); return; }
    state.text = v; state.isLogo = false; state.typed = true;
    input.blur();
    ready().then(emit);
  });
  fontBtn.addEventListener('click', () => {
    state.fontKey = ORDER[(ORDER.indexOf(state.fontKey) + 1) % ORDER.length];
    setFontBtn();
    // cambiando carattere il logo lascia il posto al testo scritto in quel carattere
    if (state.isLogo) { state.isLogo = false; state.typed = true; }
    ready().then(emit);
  });
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowLeft') location.href = nav.querySelector('.js-prev').href;
    if (e.key === 'ArrowRight') location.href = nav.querySelector('.js-next').href;
  });

  // i caratteri vanno caricati prima di disegnarli nel canvas
  const ready = () => {
    const f = FONTS[state.fontKey];
    const sample = state.text || 'Aa';
    return Promise.race([
      document.fonts ? document.fonts.load(fontCss(f, 100), sample).then(() => document.fonts.ready) : Promise.resolve(),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  };

  /* ---- testo in un canvas ---- */
  // maxW/maxH in px CSS; cx/cy centro in px CSS (di default il centro dello schermo).
  // Restituisce { canvas, rect: {left, top, width, height} (px CSS), scale, size, lines }.
  function textCanvas({
    maxW = window.innerWidth * (window.innerWidth < 760 ? 0.86 : 0.74),
    maxH = window.innerHeight * 0.5,
    maxSize = Infinity,
    color = '#060607',
    cx = window.innerWidth / 2, cy = window.innerHeight / 2,
    scale = Math.min(3, (window.devicePixelRatio || 1) * 1.5),
    pad = 0.12, // margine attorno al testo, in frazioni della dimensione del carattere
  } = {}) {
    const f = FONTS[state.fontKey];
    const raw = f.upper ? state.text.toUpperCase() : state.text;
    const lines = splitLines(raw);
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    ctx.font = fontCss(f, 100);
    const m = lines.map((l) => ctx.measureText(l));
    const widest = Math.max(...m.map((x) => x.width), 1);
    const asc = Math.max(...m.map((x) => x.actualBoundingBoxAscent || 72));
    const desc = Math.max(...m.map((x) => x.actualBoundingBoxDescent || 20));
    const lh = 100 * f.lh;
    const h100 = asc + desc + lh * (lines.length - 1);
    const size = Math.min(maxSize, maxW / widest * 100, maxH / h100 * 100);
    const k = size / 100;
    const padPx = size * pad;
    const w = widest * k + padPx * 2, h = h100 * k + padPx * 2;
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    g.font = fontCss(f, size);
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    lines.forEach((l, j) => g.fillText(l, w / 2, padPx + asc * k + j * lh * k));
    return { canvas: c, rect: { left: cx - w / 2, top: cy - h / 2, width: w, height: h }, scale, size, lines };
  }

  // punti dentro le lettere (px CSS, coordinate dello schermo): [x0, y0, x1, y1, …]
  function textPoints(info, { step = 6, threshold = 128, jitter = 0.5 } = {}) {
    const { canvas, rect, scale } = info;
    const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const out = [];
    const s = step * scale;
    for (let y = s / 2; y < canvas.height; y += s) {
      for (let x = s / 2; x < canvas.width; x += s) {
        const jx = x + (Math.random() - 0.5) * s * jitter, jy = y + (Math.random() - 0.5) * s * jitter;
        const ix = Math.min(canvas.width - 1, Math.max(0, jx | 0)), iy = Math.min(canvas.height - 1, Math.max(0, jy | 0));
        if (d[(iy * canvas.width + ix) * 4 + 3] >= threshold) out.push(rect.left + jx / scale, rect.top + jy / scale);
      }
    }
    return new Float32Array(out);
  }

  const lab = {
    exp,
    get text() { return state.text; },
    get isLogo() { return state.isLogo; },
    get font() { return FONTS[state.fontKey]; },
    cssFont: (px) => fontCss(FONTS[state.fontKey], px),
    ready,
    onChange(fn) { listeners.push(fn); },
    textCanvas,
    textPoints,
  };
  return lab;
}

// una riga fino a 12 caratteri; oltre, due o tre righe di lunghezza simile spezzando sugli spazi
function splitLines(t) {
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length < 2 || t.length <= 12) return [t];
  const n = t.length > 22 && words.length > 2 ? 3 : 2;
  const target = t.length / n;
  const lines = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cur && cand.length > target * 1.15 && lines.length < n - 1) { lines.push(cur); cur = w; } else cur = cand;
  }
  lines.push(cur);
  return lines;
}
