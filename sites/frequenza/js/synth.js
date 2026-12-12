// FREQUENZA — sintetizzatore audiovisivo (interazione distintiva). Modulo caricato con import() quando la
// sua battuta si avvicina. Costruisce il pannello e collega i gesti al motore audio (js/audio.js):
//   · tastiera di due ottave: mouse, tocco (multi-tocco), tasti fisici A W S E D F T G Y H U J K O L P ;
//     (Z e X cambiano ottava), frecce + Spazio/Invio quando un tasto ha il focus
//   · otto pad: clic, tocco, tasti 1–8
//   · forma d'onda, frequenza (taglio del filtro), intensità (guadagno e saturazione): controlli nativi
//   · superficie XY: deforma la materia (X struttura, Y ampiezza)
//   · registratore a ciclo di quattro battute, quantizzato al sedicesimo, con sovraincisione
// La risposta visiva di ogni suono parte dal motore audio (onEvent) e arriva alla materia in main.js.
import { STEP, LOOP_STEPS } from './score.js';
import { WAVES, PADS } from './audio.js';

const NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const QW = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16 };
const QW_LABEL = ['A', 'W', 'S', 'E', 'D', 'F', 'T', 'G', 'Y', 'H', 'U', 'J', 'K', 'O', 'L', 'P', ';'];
const WAVE_NAME = { sine: 'Sinusoide', triangle: 'Triangolare', sawtooth: 'Dente di sega', square: 'Quadra' };
const WAVE_PATH = {
  sine: 'M1 9 C5 -3 9 -3 13 9 S21 21 25 9',
  triangle: 'M1 9 L7 2 L19 16 L25 9',
  sawtooth: 'M1 15 L13 3 L13 15 L25 3 L25 15',
  square: 'M1 15 L1 3 L13 3 L13 15 L25 15 L25 3',
};
// colore del tasto premuto: lo stesso giro di altezze usato dalla materia
const KEY_COLORS = ['#6a2bff', '#5a3bff', '#4a4cff', '#3b5cff', '#2b6bff', '#6050f5', '#9a40ea', '#d034e0', '#ff2bd6', '#cd2be4', '#9c2bf1', '#832bf8'];

const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; };

export function createSynth({ audio, clock, signal, sound, xy, root }) {
  const lp = audio.loop;
  const S = { open: false, tab: 'keys', octave: 0, naturals: 15 };
  const down = new Map();      // sorgente (codice tasto o id del puntatore) → midi
  const recOpen = new Map();   // midi → evento in registrazione

  root.hidden = false;
  root.innerHTML = `
    <div class="syn">
      <div class="syn__head">
        <p class="syn__name">FRQ—01<span>sintetizzatore audiovisivo</span></p>
        <div class="syn__tabs" role="group" aria-label="Sezioni del sintetizzatore">
          <button type="button" class="syn-b" data-tab="keys" aria-pressed="true">Tasti</button>
          <button type="button" class="syn-b" data-tab="pads" aria-pressed="false">Pad</button>
          <button type="button" class="syn-b" data-tab="sound" aria-pressed="false">Suono</button>
        </div>
        <canvas class="syn__scope" data-scope aria-hidden="true"></canvas>
        <div class="syn__loop" role="group" aria-label="Registratore a ciclo, quattro battute">
          <button type="button" class="syn-b syn-b--rec" data-rec aria-pressed="false" aria-label="Registra nel ciclo"><i aria-hidden="true"></i>Rec</button>
          <button type="button" class="syn-b" data-play aria-pressed="true" aria-label="Riproduci il ciclo">Ciclo</button>
          <button type="button" class="syn-b" data-clear aria-label="Cancella il ciclo">Canc.</button>
        </div>
        <canvas class="syn__steps" data-steps aria-hidden="true"></canvas>
        <p class="syn__count" data-count role="status">00 eventi</p>
      </div>
      <div class="syn__body">
        <div class="syn__pane syn__pane--sound" data-pane="sound">
          <fieldset class="syn-wave">
            <legend>Forma d'onda</legend>
            ${WAVES.map((w) => `<label><input type="radio" name="frq-wave" value="${w}"${w === audio.wave ? ' checked' : ''}><span><svg viewBox="0 0 26 18" aria-hidden="true"><path d="${WAVE_PATH[w]}"/></svg><b>${WAVE_NAME[w]}</b></span></label>`).join('')}
          </fieldset>
          <label class="syn-range"><span>Frequenza <output data-out-cut></output></span><input type="range" min="0" max="1" step="0.01" value="${audio.cutoff}" data-cutoff></label>
          <label class="syn-range"><span>Intensità <output data-out-int></output></span><input type="range" min="0" max="1" step="0.01" value="${audio.intensity}" data-intensity></label>
          <div class="syn-xy" data-xy tabindex="0" role="group" aria-label="Superficie XY: deforma la materia. Trascina, oppure usa le frecce. Orizzontale struttura, verticale ampiezza.">
            <i class="syn-xy__dot" aria-hidden="true"></i>
            <span class="syn-xy__lx" aria-hidden="true">struttura →</span><span class="syn-xy__ly" aria-hidden="true">ampiezza →</span>
          </div>
        </div>
        <div class="syn__pane syn__pane--keys" data-pane="keys">
          <div class="syn-oct">
            <button type="button" class="syn-b" data-oct="-1" aria-label="Ottava più bassa (tasto Z)">Ottava −</button>
            <output data-oct-out>Do 3 – Do 5</output>
            <button type="button" class="syn-b" data-oct="1" aria-label="Ottava più alta (tasto X)">Ottava +</button>
          </div>
          <div class="syn-keys" data-keys role="group" aria-label="Tastiera: frecce per spostarsi, Spazio per suonare"></div>
        </div>
        <div class="syn__pane syn__pane--pads" data-pane="pads" role="group" aria-label="Pad">
          ${PADS.map((n, i) => `<button type="button" class="syn-pad" data-pad="${i}" aria-label="${n}, tasto ${i + 1}"><kbd aria-hidden="true">${i + 1}</kbd><span>${n}</span></button>`).join('')}
        </div>
      </div>
    </div>`;

  const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
  const keysEl = q('[data-keys]');
  const keyEls = new Map();
  const padEls = qa('[data-pad]');
  const countEl = q('[data-count]');

  // ---- primo gesto: accende l'audio (se il visitatore non l'ha spento di proposito dall'interruttore) ----
  const ensure = () => { if (!audio.on && !sound.muted()) return sound.on(); return Promise.resolve(); };
  const isTabbed = () => window.matchMedia('(max-width: 1240px), (max-height: 520px), (pointer: coarse)').matches;

  // ---- note ----
  const base = () => 48 + S.octave * 12;
  function light(midi, on) {
    const k = keyEls.get(midi);
    if (k) k.classList.toggle('is-down', on);
  }
  function record(kind, value) {
    if (!lp.rec || lp.events.length >= 256) return null;
    const qn = Math.round(clock.now() / STEP);
    const step = ((qn % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
    let ev = lp.events.find((e) => e.step === step && e.kind === kind && (kind === 'pad' ? e.pad === value : e.midi === value));
    if (!ev) {
      ev = kind === 'pad' ? { step, kind, pad: value, born: qn } : { step, kind, midi: value, len: 1, wave: audio.wave, born: qn };
      lp.events.push(ev);
      paintCount();
    }
    ev.t0 = clock.now();
    return ev;
  }
  async function press(src, midi) {
    if (down.has(src)) return;
    down.set(src, midi);
    light(midi, true);
    if (!audio.on) {
      await ensure();
      // l'audio è partito dopo il gesto: la prima nota suona breve, poi il tasto risponde come sempre
      const ev = record('note', midi);
      if (ev) recOpen.set(midi, ev);
      audio.noteOn(midi, down.get(src) === midi && audio.on ? {} : { len: 2 });
      return;
    }
    const ev = record('note', midi);
    if (ev) recOpen.set(midi, ev);
    audio.noteOn(midi);
  }
  function release(src) {
    const midi = down.get(src);
    if (midi === undefined) return;
    down.delete(src);
    // lo stesso tasto può essere tenuto da due sorgenti (tastiera e puntatore): si rilascia con l'ultima
    for (const m of down.values()) if (m === midi) return;
    light(midi, false);
    audio.noteOff(midi);
    const ev = recOpen.get(midi);
    if (ev) { ev.len = Math.max(1, Math.min(16, Math.round((clock.now() - ev.t0) / STEP))); recOpen.delete(midi); }
  }
  function releaseAll() { for (const src of [...down.keys()]) release(src); }
  async function hit(i) {
    const b = padEls[i];
    if (b) { b.classList.add('is-hit'); setTimeout(() => b.classList.remove('is-hit'), 140); }
    if (!audio.on) await ensure();
    record('pad', i);
    audio.pad(i);
  }

  // ---- tastiera: due righe, diesis sopra e naturali sotto (come i tasti fisici A–; e W–P) ----
  function buildKeys() {
    const w = keysEl.clientWidth || root.clientWidth;
    // due ottave quando c'è spazio; sul telefono quanti tasti da almeno 44 px entrano nella larghezza
    S.naturals = !isTabbed() || w >= 600 ? 15 : Math.max(5, Math.min(8, Math.floor(w / 44)));
    keysEl.textContent = '';
    keyEls.clear();
    keysEl.style.setProperty('--cols', S.naturals * 2);
    const b0 = base();
    for (let i = 0; i < S.naturals; i++) {
      const oct = Math.floor(i / 7), d = i % 7;
      const add = (semi, row, col) => {
        const midi = b0 + oct * 12 + semi, off = midi - b0;
        const name = `${NAMES[semi % 12]} ${Math.floor(midi / 12) - 1}`;
        const k = el('button', `syn-key syn-key--${row === 1 ? 'sharp' : 'nat'}`);
        k.type = 'button'; k.dataset.midi = midi; k.tabIndex = keyEls.size === 0 ? 0 : -1;
        k.style.gridRow = row; k.style.gridColumn = `${col} / span 2`;
        k.style.setProperty('--kc', KEY_COLORS[semi % 12]);
        const lab = off >= 0 && off < QW_LABEL.length ? QW_LABEL[off] : '';
        k.setAttribute('aria-label', lab ? `${name}, tasto ${lab}` : name);
        k.innerHTML = `<kbd aria-hidden="true">${lab}</kbd><span aria-hidden="true">${NAMES[semi % 12]}</span>`;
        keysEl.appendChild(k);
        keyEls.set(midi, k);
      };
      add(NATURAL[d], 2, i * 2 + 1);
      if (i < S.naturals - 1 && d !== 2 && d !== 6) add(NATURAL[d] + 1, 1, i * 2 + 2);
    }
    const lo = b0, hi = b0 + Math.floor((S.naturals - 1) / 7) * 12 + NATURAL[(S.naturals - 1) % 7];
    q('[data-oct-out]').textContent = `${NAMES[lo % 12]} ${Math.floor(lo / 12) - 1} – ${NAMES[hi % 12]} ${Math.floor(hi / 12) - 1}`;
  }
  function setOctave(o) {
    const n = Math.max(-2, Math.min(2, o));
    if (n === S.octave) return;
    releaseAll(); S.octave = n; buildKeys();
  }

  keysEl.addEventListener('pointerdown', (e) => {
    const k = e.target.closest('.syn-key');
    if (!k) return;
    e.preventDefault();
    if (k.hasPointerCapture && e.pointerType !== 'mouse') { try { k.releasePointerCapture(e.pointerId); } catch (err) { /* non catturato */ } }
    press(`p${e.pointerId}`, +k.dataset.midi);
  });
  // glissando col mouse o col dito: entrando in un altro tasto a puntatore premuto, la nota cambia
  keysEl.addEventListener('pointerover', (e) => {
    const src = `p${e.pointerId}`;
    if (!down.has(src)) return;
    const k = e.target.closest('.syn-key');
    if (!k || +k.dataset.midi === down.get(src)) return;
    release(src); press(src, +k.dataset.midi);
  });
  const up = (e) => release(`p${e.pointerId}`);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  keysEl.addEventListener('contextmenu', (e) => e.preventDefault());
  // focus: frecce per muoversi tra i tasti, Spazio/Invio per suonare
  keysEl.addEventListener('keydown', (e) => {
    const k = e.target.closest('.syn-key');
    if (!k) return;
    const list = [...keyEls.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const i = list.indexOf(k);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const n = list[Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)))];
      list.forEach((x) => { x.tabIndex = -1; }); n.tabIndex = 0; n.focus();
    } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press('focus', +k.dataset.midi); }
  });
  keysEl.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release('focus'); });
  keysEl.addEventListener('focusout', () => release('focus'));

  // tasti fisici
  window.addEventListener('keydown', (e) => {
    if (!S.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.code in QW) { e.preventDefault(); press(e.code, base() + QW[e.code]); }
    else if (/^Digit[1-8]$/.test(e.code)) { e.preventDefault(); hit(+e.code.slice(5) - 1); }
    else if (e.code === 'KeyZ') setOctave(S.octave - 1);
    else if (e.code === 'KeyX') setOctave(S.octave + 1);
  });
  window.addEventListener('keyup', (e) => { if (e.code in QW) release(e.code); });
  window.addEventListener('blur', releaseAll);

  // ---- pad ----
  for (const b of padEls) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(+b.dataset.pad); });
    b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(+b.dataset.pad); } });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---- suono ----
  const outCut = q('[data-out-cut]'), outInt = q('[data-out-int]');
  const paintSound = () => {
    const hz = 180 * Math.pow(60, audio.cutoff);
    outCut.textContent = hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${Math.round(hz)} Hz`;
    outInt.textContent = `${Math.round(audio.intensity * 100)} %`;
  };
  paintSound();
  for (const r of qa('input[name="frq-wave"]')) r.addEventListener('change', () => { if (r.checked) { audio.setWave(r.value); ensure(); } });
  q('[data-cutoff]').addEventListener('input', (e) => { audio.setCutoff(+e.target.value); paintSound(); });
  q('[data-intensity]').addEventListener('input', (e) => { audio.setIntensity(+e.target.value); paintSound(); });

  // ---- superficie XY ----
  const xyEl = q('[data-xy]'), dot = q('.syn-xy__dot');
  const paintXY = () => {
    dot.style.transform = `translate3d(${(xy.x * xyEl.clientWidth).toFixed(1)}px, ${((1 - xy.y) * xyEl.clientHeight).toFixed(1)}px, 0)`;
    xyEl.setAttribute('aria-valuetext', `struttura ${Math.round(xy.x * 100)} %, ampiezza ${Math.round(xy.y * 100)} %`);
  };
  const setXY = (e) => { const r = xyEl.getBoundingClientRect(); xy.x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); xy.y = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)); paintXY(); };
  let xyDown = false;
  xyEl.addEventListener('pointerdown', (e) => { e.preventDefault(); xyDown = true; try { xyEl.setPointerCapture(e.pointerId); } catch (err) { /* puntatore sintetico */ } setXY(e); ensure(); });
  xyEl.addEventListener('pointermove', (e) => { if (xyDown) setXY(e); });
  const xyUp = () => { xyDown = false; };
  xyEl.addEventListener('pointerup', xyUp); xyEl.addEventListener('pointercancel', xyUp);
  xyEl.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key];
    if (!d) return;
    e.preventDefault();
    xy.x = Math.max(0, Math.min(1, xy.x + d[0])); xy.y = Math.max(0, Math.min(1, xy.y + d[1])); paintXY();
  });
  paintXY();

  // ---- registratore a ciclo ----
  const recB = q('[data-rec]'), playB = q('[data-play]'), clearB = q('[data-clear]');
  function paintCount() { countEl.textContent = `${String(lp.events.length).padStart(2, '0')} ${lp.events.length === 1 ? 'evento' : 'eventi'}`; }
  const paintLoop = () => { recB.setAttribute('aria-pressed', lp.rec ? 'true' : 'false'); playB.setAttribute('aria-pressed', lp.playing ? 'true' : 'false'); paintCount(); };
  recB.addEventListener('click', () => { lp.rec = !lp.rec; if (lp.rec) lp.playing = true; paintLoop(); ensure(); });
  playB.addEventListener('click', () => { lp.playing = !lp.playing; paintLoop(); ensure(); });
  clearB.addEventListener('click', () => { lp.events.length = 0; recOpen.clear(); paintLoop(); });
  paintLoop();

  // ---- schede (telefono) ----
  const tabs = qa('[data-tab]');
  const setTab = (t) => { S.tab = t; root.dataset.tab = t; tabs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === t ? 'true' : 'false')); if (t === 'keys') buildKeys(); if (t === 'sound') paintXY(); };
  tabs.forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  root.dataset.tab = S.tab;
  for (const b of qa('[data-oct]')) b.addEventListener('click', () => setOctave(S.octave + +b.dataset.oct));

  // ---- strumenti: oscilloscopio e striscia dei 64 passi ----
  const scope = q('[data-scope]'), steps = q('[data-steps]');
  const gs = scope.getContext('2d'), gt = steps.getContext('2d');
  let dpr = 1;
  const fit = (c) => { const w = Math.max(2, Math.round(c.clientWidth * dpr)), h = Math.max(2, Math.round(c.clientHeight * dpr)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };
  function drawInstruments() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    fit(scope); fit(steps);
    // oscilloscopio: la forma d'onda del segnale (reale con l'audio acceso)
    let W = scope.width, H = scope.height;
    gs.clearRect(0, 0, W, H);
    gs.strokeStyle = '#c9ccd6'; gs.lineWidth = 1.25 * dpr; gs.beginPath();
    const wv = signal.wave, n = wv.length;
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * W, y = H / 2 - Math.max(-1, Math.min(1, wv[i] * 1.6)) * (H / 2 - 2 * dpr); if (i === 0) gs.moveTo(x, y); else gs.lineTo(x, y); }
    gs.stroke();
    // striscia dei passi: quattro battute, sedici sedicesimi ciascuna
    W = steps.width; H = steps.height;
    gt.clearRect(0, 0, W, H);
    const cw = W / LOOP_STEPS, pos = ((clock.now() / STEP) % LOOP_STEPS + LOOP_STEPS) % LOOP_STEPS;
    for (let i = 0; i < LOOP_STEPS; i++) {
      gt.fillStyle = i % 16 === 0 ? 'rgba(201,204,214,0.6)' : i % 4 === 0 ? 'rgba(201,204,214,0.32)' : 'rgba(201,204,214,0.14)';
      gt.fillRect(Math.round(i * cw), H - (i % 16 === 0 ? H : i % 4 === 0 ? H * 0.5 : H * 0.28), Math.max(1, dpr), H);
    }
    for (const e of lp.events) {
      gt.fillStyle = e.kind === 'pad' ? '#ff2bd6' : '#b9a4ff';
      const len = e.kind === 'pad' ? 1 : e.len;
      gt.fillRect(Math.round(e.step * cw) + dpr, e.kind === 'pad' ? H * 0.55 : H * 0.12, Math.max(2 * dpr, Math.round(len * cw) - 2 * dpr), H * 0.3);
    }
    gt.fillStyle = lp.rec ? '#ff2bd6' : '#f4f5f9';
    gt.fillRect(Math.round(pos * cw), 0, Math.max(2, 2 * dpr), H);
  }

  let frame = 0;
  const api = {
    /** Apre o chiude il pannello secondo la battuta dello scroll. */
    setOpen(open) {
      if (open !== S.open) {
        S.open = open;
        root.classList.toggle('is-open', open);
        root.inert = !open;
        if (open) { buildKeys(); paintXY(); } else releaseAll();
      }
      if (open && (frame++ & 1) === 0) drawInstruments();
    },
    /** Evento sonoro (dal vivo o dal ciclo): accende per un attimo il tasto o il pad corrispondente. */
    flash(ev) {
      if (!ev.fromLoop) return;
      const k = ev.kind === 'pad' ? padEls[ev.pad] : keyEls.get(ev.midi);
      if (!k) return;
      const cls = ev.kind === 'pad' ? 'is-hit' : 'is-down';
      k.classList.add(cls); setTimeout(() => { if (ev.kind === 'pad' || ![...down.values()].includes(ev.midi)) k.classList.remove(cls); }, 150);
    },
    /** Quanti eventi registrati cadono su un passo (per l'anello attorno alla materia). */
    stepLevel(step) { let n = 0; for (const e of lp.events) if (e.step === step) n++; return Math.min(2, n); },
    debug: () => ({ ready: true, open: S.open, tab: S.tab, octave: S.octave, naturals: S.naturals, keys: keyEls.size, down: down.size, wave: audio.wave, xy: { ...xy } }),
  };
  root.inert = true;
  window.addEventListener('resize', () => { if (S.open) { releaseAll(); buildKeys(); paintXY(); } });
  return api;
}
