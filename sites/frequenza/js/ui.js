// FREQUENZA — interfaccia: loader, titoli-equalizzatore, spettro di navigazione, letture, comandi del suono.
// Nessuna animazione CSS guidata dal layout: per frame si scrivono solo transform e un canvas 2D piccolo.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const LABELS = {
  geometry: 'materia', shaders: 'superficie', grains: 'grani', ring: 'sedici passi', post: 'luce', ui: 'strumenti', ready: 'segnale presente',
};

/** Loader: una linea piatta che prende ampiezza. La parte che oscilla è la frazione davvero caricata. */
export function createLoader(reduced) {
  const root = $('[data-loader]');
  const cv = $('[data-loader-wave]');
  const pct = $('[data-loader-pct]');
  const label = $('[data-loader-label]');
  if (!root || !cv) return { progress() {}, done() {} };
  const g = cv.getContext('2d');
  let p = 0, shown = 0, raf = 0, W = 0, H = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.width = Math.max(2, Math.round(cv.clientWidth * dpr)); H = cv.height = Math.max(2, Math.round(cv.clientHeight * dpr)); };
  size();
  window.addEventListener('resize', size);
  const draw = (now) => {
    const t = reduced ? 0 : now / 1000;
    shown += (p - shown) * 0.2;
    g.clearRect(0, 0, W, H);
    g.lineWidth = 1.5 * dpr; g.strokeStyle = '#c9ccd6'; g.lineJoin = 'round';
    g.beginPath();
    const mid = H / 2, A = H * 0.42;
    for (let x = 0; x <= W; x += 2 * dpr) {
      const u = x / W;
      // inviluppo: l'ampiezza esiste solo a sinistra del punto di carico, con bordi morbidi
      const e = Math.min(1, u / 0.05) * Math.max(0, Math.min(1, (shown - u) / 0.07));
      const y = mid + Math.sin(u * 46 - t * 5.2) * A * e * (0.55 + 0.45 * Math.sin(u * 9 + t * 1.7));
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    // tacca sul punto di carico
    g.fillStyle = '#ff2bd6';
    g.fillRect(Math.round(shown * W) - dpr, mid - 9 * dpr, 2 * dpr, 18 * dpr);
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  return {
    progress(v, lab) {
      p = v;
      if (pct) pct.textContent = String(Math.round(v * 100)).padStart(3, '0');
      if (label && lab) label.textContent = LABELS[lab] || lab;
    },
    done() {
      // nessuna attesa: la pagina è già interattiva, la linea svanisce mentre la sfera prende luce
      setTimeout(() => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); root.remove(); }, 1000);
    },
  };
}

/** Spezza i titoli [data-eq] in lettere: ognuna è una banda dell'equalizzatore (solo transform). */
export function splitTitles() {
  const titles = [];
  for (const el of $$('[data-eq]')) {
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    const hosts = $$('.ln', el).length ? $$('.ln', el) : [el];
    const chars = [];
    for (const host of hosts) {
      const words = host.textContent.trim().split(/\s+/);
      host.textContent = '';
      words.forEach((word, wi) => {
        const w = document.createElement('span');
        w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        for (const c of word) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); chars.push(s); }
        host.appendChild(w);
        if (wi < words.length - 1) host.appendChild(document.createTextNode(' '));
      });
    }
    el.setAttribute('aria-label', text);
    titles.push({ el, copy: el.closest('[data-copy]'), chars, last: new Float32Array(chars.length).fill(1) });
  }
  return titles;
}

export function createUI({ timeline, signal, reduced }) {
  const titles = splitTitles();
  const beats = timeline.beats;
  const idx = Object.fromEntries(beats.map((b, i) => [b.id, i]));

  // ---- titoli: ogni lettera segue un tratto dello spettro ----
  function updateTitles() {
    const sp = signal.spectrum;
    for (const t of titles) {
      if (!t.copy || !t.copy.classList.contains('is-on')) continue;
      const n = t.chars.length;
      for (let i = 0; i < n; i++) {
        const v = sp[Math.min(63, 4 + Math.round((i / Math.max(1, n - 1)) * 46))];
        const s = 1 + Math.min(1, v) * (reduced ? 0.1 : 0.4);
        if (Math.abs(s - t.last[i]) > 0.004) { t.last[i] = s; t.chars[i].style.transform = `scaleY(${s.toFixed(3)})`; }
      }
    }
  }

  // ---- spettro di navigazione ----
  const cv = $('[data-spectrum]');
  const g = cv ? cv.getContext('2d') : null;
  let W = 0, H = 0, dpr = 1;
  const size = () => { if (!cv) return; dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.width = Math.max(2, Math.round(cv.clientWidth * dpr)); H = cv.height = Math.max(2, Math.round(cv.clientHeight * dpr)); };
  size();
  window.addEventListener('resize', size);
  const bandButtons = $$('.spectrum__bands [data-goto]');
  const bandIds = bandButtons.map((b) => b.dataset.goto);
  let activeBand = -1;

  function drawSpectrum() {
    if (!g) return;
    const sp = signal.spectrum, n = 64, bw = W / n, gap = Math.max(1, Math.round(1.5 * dpr));
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const v = Math.min(1, sp[i]);
      const h = Math.max(dpr, v * (H - 4 * dpr));
      const band = Math.floor((i / n) * 5);
      const on = band === activeBand;
      g.fillStyle = on ? 'rgba(201,204,214,0.5)' : 'rgba(201,204,214,0.17)';
      g.fillRect(Math.round(i * bw) + gap, H - h, Math.max(1, Math.round(bw) - gap * 2), h);
      if (on && v > 0.04) { g.fillStyle = '#ff2bd6'; g.fillRect(Math.round(i * bw) + gap, H - h, Math.max(1, Math.round(bw) - gap * 2), Math.max(dpr, 2 * dpr)); }
    }
  }

  // ---- letture ----
  const reads = Object.fromEntries($$('[data-read]').map((el) => [el.dataset.read, { el, last: '' }]));
  const setText = (o, s) => { if (o && o.last !== s) { o.last = s; o.el.textContent = s; } };
  const top = { hz: { el: $('[data-top-hz]'), last: '' }, src: { el: $('[data-top-src]'), last: '' }, ch: { el: $('[data-frame-ch]'), last: '' }, name: { el: $('[data-frame-name]'), last: '' } };
  const meter = $$('.tgl__meter i');
  const meterLast = [0, 0, 0, 0];

  // ---- navigazione ----
  const targetOf = (id) => {
    const b = beats[idx[id]];
    if (!b) return 0;
    if (id === 'hero') return 0;
    const f = id === 'synth' ? 0.32 : id === 'silence' ? 0.2 : 0.4;
    return b.start + (b.end - b.start) * f;
  };
  const go = (id) => timeline.scrollTo(targetOf(id), { lenis: timeline.lenis, immediate: reduced });
  for (const b of $$('[data-goto]')) b.addEventListener('click', () => go(b.dataset.goto));
  const brand = $('.brand');
  if (brand) brand.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); go('hero'); }, true);
  const restart = $('[data-restart]');
  if (restart) restart.addEventListener('click', () => go('hero'));
  const share = $('[data-share]');
  if (share && navigator.share) {
    share.hidden = false;
    share.addEventListener('click', () => { navigator.share({ title: document.title, text: 'FREQUENZA — See What You Hear', url: location.href }).catch(() => {}); });
  }

  function setBeat(b) {
    const i = bandIds.indexOf(b.id);
    activeBand = i;
    bandButtons.forEach((el, k) => { if (k === i) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
    setText(top.ch, `CH ${String(idx[b.id]).padStart(2, '0')}`);
    setText(top.name, b.name);
  }
  timeline.onBeat(setBeat);
  setBeat(timeline.active);

  let tick = 0;
  return {
    go, targetOf, reads, setText,
    /** per frame: titoli; a frame alterni: spettro, misuratore, letture */
    update(state) {
      updateTitles();
      if ((tick++ & 1) === 0) return;
      drawSpectrum();
      const b = signal.bands, lv = [b.bass, b.mid, b.high, b.level];
      for (let i = 0; i < meter.length; i++) {
        const v = 0.14 + 0.86 * Math.min(1, lv[i] * 1.3);
        if (Math.abs(v - meterLast[i]) > 0.02) { meterLast[i] = v; meter[i].style.transform = `scaleY(${v.toFixed(2)})`; }
      }
      setText(top.hz, state.hz);
      setText(top.src, signal.source === 'fft' ? 'segnale reale · FFT 2048' : 'segnale simulato');
      document.body.dataset.end = state.end ? '1' : '0';
    },
  };
}

/** Comandi del suono: i due pulsanti dell'hero e l'interruttore sempre raggiungibile in alto. */
export function bindSound({ audio, onChange }) {
  const toggle = $('[data-sound]'), label = $('[data-sound-label]');
  const gate = $('[data-gate]'), note = $('[data-gate-note]');
  const paint = () => {
    if (toggle) toggle.setAttribute('aria-pressed', audio.on ? 'true' : 'false');
    if (label) label.textContent = audio.on ? 'Suono acceso' : 'Suono spento';
    if (onChange) onChange(audio.on);
  };
  // spento di proposito dall'interruttore: il sintetizzatore non lo riaccende da solo
  let userOff = false;
  const choose = () => { if (gate) gate.hidden = true; if (note) note.textContent = 'Scorri: cinque dimensioni del suono, poi tocca a te.'; };
  const on = async () => { choose(); userOff = false; await audio.start(); paint(); };
  const off = async () => { choose(); await audio.stop(); paint(); };
  if (toggle) toggle.addEventListener('click', async () => { choose(); userOff = audio.on; await audio.toggle(); paint(); });
  const bOn = $('[data-sound-on]'), bOff = $('[data-sound-off]');
  if (bOn) bOn.addEventListener('click', () => { on(); });
  if (bOff) bOff.addEventListener('click', () => { off(); });
  return { paint, on, off, choose, muted: () => userOff };
}
