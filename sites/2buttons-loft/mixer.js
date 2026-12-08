import { t as tx } from './i18n.js';
// 2Buttons — il mixer: il bottone del suono (e la console del loft) si apre in un banco vero.
// Nel loft il master ha anche l'equalizzatore: alti e bassi.
// Sinistra: le sette basi (soft, hard, rock). Destra: cinque canali con fader motorizzati, mute, solo e misuratori,
// il master con filtro, eco, spazio e volume. Sopra: lo spettro e i 16 passi del sequencer. Sotto: il carattere dei
// suoni di tutto il sito (soft, hard, rock), che cambia anche un poco il suo aspetto (html[data-mood]).
// Tutto accessibile da tastiera: fader e manopole sono slider ARIA (frecce, Pagina su/giù, Home/Fine).

const MOOD_TEXT = {
  soft: tx('Suoni rotondi e ariosi. Il sito respira.'),
  hard: tx('Quadri, secchi, digitali. Spigoli più netti.'),
  rock: tx('Saturi e caldi, un po’ rumorosi.'),
};

export function setupMixer({ gsap, sfx, music, btn, reducedMotion = false, isMobile = false, onMood }) {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = $('#mixer');
  if (!root || !btn || !music) return null;
  const panel = $('.mixer__in', root);
  const list = $('.js-mx-bases', root), strips = $('.js-mx-strips', root), seg = $('.js-mx-mood', root);
  const playBtn = $('.js-mx-play', root), playT = $('.js-mx-play-t', root), power = $('.js-mx-power', root);
  const nameEl = $('.js-mx-name', root), metaEl = $('.js-mx-meta', root), moodT = $('.js-mx-mood-t', root);
  const stepsEl = $('.js-mx-steps', root), cv = $('.js-mx-scope', root), g2 = cv.getContext('2d');
  const pillBars = $$('.sound__bars i', btn);
  let isOpen = false, raf = 0;

  /* ---------- basi ---------- */
  const moodName = { soft: 'Soft', hard: 'Hard', rock: 'Rock' };
  music.TRACKS.forEach((t, k) => {
    const li = document.createElement('li');
    const who = music.MEMORY.indexOf(t.id);
    li.innerHTML = `<button type="button" class="mxb" data-id="${t.id}" aria-pressed="false">
      <span class="mxb__n">${String(k + 1).padStart(2, '0')}</span>
      <span class="mxb__tx"><span class="mxb__t">${t.name}</span><span class="mxb__g">${t.genre} · ${t.bpm} BPM${who >= 0 ? ` · ${who ? 'Guglielmo' : 'Massimo'}` : ''}</span></span>
      <span class="mxb__m" data-mood="${t.mood}">${moodName[t.mood]}</span>
      <span class="mxb__eq" aria-hidden="true"><i></i><i></i><i></i></span>
    </button>`;
    list.append(li);
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.mxb');
    if (!b) return;
    sfx.unlock();
    if (!sfx.isOn()) sfx.setEnabled(true);
    const st = music.state();
    if (st.playing && st.track === b.dataset.id) { music.stop(); return; }
    if (music.play(b.dataset.id, { fade: 0.9 })) motor();
  });
  playBtn.addEventListener('click', () => {
    sfx.unlock();
    if (!sfx.isOn()) sfx.setEnabled(true);
    const was = music.state().playing;
    music.toggle();
    if (!was) motor();
  });

  /* ---------- slider generico (fader verticali e manopole) ---------- */
  function slider(el, { min = 0, max = 1, get, set, text, drag = 'abs', track, def }) {
    const paint = () => {
      const v = get();
      el.setAttribute('aria-valuenow', String(Math.round(((v - min) / (max - min)) * 100)));
      el.setAttribute('aria-valuetext', text(v));
      el.style.setProperty('--v', String((v - min) / (max - min)));
    };
    const put = (v) => { set(Math.max(min, Math.min(max, v))); paint(); };
    let y0 = 0, v0 = 0;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-drag');
      y0 = e.clientY; v0 = get();
      if (drag === 'abs') { const r = (track || el).getBoundingClientRect(); put(min + (1 - (e.clientY - r.top) / r.height) * (max - min)); v0 = get(); y0 = e.clientY; }
    });
    el.addEventListener('pointermove', (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      const r = (track || el).getBoundingClientRect();
      const span = drag === 'abs' ? r.height : 160;
      put(v0 + ((y0 - e.clientY) / span) * (max - min));
    });
    const up = (e) => { if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); el.classList.remove('is-drag'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('dblclick', () => { if (def !== undefined) put(def); });
    el.addEventListener('keydown', (e) => {
      const st = (max - min) / 50, big = (max - min) / 10;
      const k = { ArrowUp: st, ArrowRight: st, ArrowDown: -st, ArrowLeft: -st, PageUp: big, PageDown: -big }[e.key];
      if (k) { e.preventDefault(); put(get() + k); }
      else if (e.key === 'Home') { e.preventDefault(); put(min); }
      else if (e.key === 'End') { e.preventDefault(); put(max); }
    });
    paint();
    return { paint };
  }
  const db = (v) => (v <= 0.001 ? '−∞ dB' : `${(20 * Math.log10((v / 0.75) ** 2)).toFixed(1)} dB`);

  /* ---------- canali ---------- */
  const fx = document.createElement('div');
  fx.className = 'mixer__fx';
  const eqText = (v) => (Math.abs(v) < 0.02 ? '0 dB' : `${v > 0 ? '+' : '−'}${Math.abs(v * 12).toFixed(1)} dB`);
  const KNOBS = [
    { k: 'high', n: tx('Alti'), min: -1, max: 1, def: 0, text: eqText },
    { k: 'low', n: tx('Bassi'), min: -1, max: 1, def: 0, text: eqText },
    { k: 'filter', n: tx('Filtro'), min: -1, max: 1, def: 0, text: (v) => (Math.abs(v) < 0.02 ? tx('Aperto') : v < 0 ? tx('Passa-basso {n}%', { n: Math.round(-v * 100) }) : tx('Passa-alto {n}%', { n: Math.round(v * 100) })) },
    { k: 'echo', n: tx('Eco'), min: 0, max: 1, def: 0.5, text: (v) => `${Math.round(v * 100)}%` },
    { k: 'space', n: tx('Spazio'), min: 0, max: 1, def: 0.5, text: (v) => `${Math.round(v * 100)}%` },
  ];
  const knobs = KNOBS.map((o) => {
    const el = document.createElement('div');
    el.className = `knob${o.min < 0 ? ' knob--bi' : ''}`;
    el.setAttribute('role', 'slider'); el.tabIndex = 0;
    el.setAttribute('aria-label', o.n); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100');
    el.innerHTML = `<span class="knob__d" aria-hidden="true"><i></i></span><span class="knob__n">${o.n}</span>`;
    fx.append(el);
    return slider(el, { min: o.min, max: o.max, def: o.def, drag: 'rel', get: () => music.desk[o.k], set: (v) => music.setFx(o.k, v), text: o.text });
  });
  strips.before(fx);

  const faders = {};
  const makeStrip = (id, name, master) => {
    const s = document.createElement('div');
    s.className = `strip${master ? ' strip--master' : ''}`;
    s.dataset.ch = id;
    s.innerHTML = `${master ? '<div class="strip__btns strip__btns--empty" aria-hidden="true"></div>' : `<div class="strip__btns">
        <button type="button" class="strip__b strip__b--m" aria-pressed="false" aria-label="${tx('Muto {x}', { x: name })}">M</button>
        <button type="button" class="strip__b strip__b--s" aria-pressed="false" aria-label="${tx('Solo {x}', { x: name })}">S</button></div>`}
      <div class="fader" role="slider" tabindex="0" aria-label="${tx('Livello {x}', { x: name })}" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100">
        <span class="fader__ticks" aria-hidden="true"></span>
        <span class="fader__track" aria-hidden="true"><i></i></span>
        <span class="fader__vu" aria-hidden="true"><i></i><b></b></span>
        <span class="fader__cap" aria-hidden="true"></span>
      </div>
      <p class="strip__n">${name}</p>`;
    strips.append(s);
    const el = $('.fader', s);
    const vu = $('.fader__vu i', s), pk = $('.fader__vu b', s);
    const get = master ? () => music.desk.vol : () => music.desk.fader[id];
    const set = master ? (v) => music.setFx('vol', v) : (v) => music.setFader(id, v);
    // valore mostrato: durante il movimento motorizzato il cappuccio corre e l'audio lo segue
    faders[id] = { el, vu, pk, peak: 0, lvl: 0, ui: slider(el, { get, set, text: master ? (v) => `${Math.round(v * 100)}%` : db, track: $('.fader__track', s), def: master ? 0.62 : 0.75 }) };
    if (!master) {
      const m = $('.strip__b--m', s), so = $('.strip__b--s', s);
      m.addEventListener('click', () => { music.setMute(id, !music.desk.mute[id]); paintButtons(); });
      so.addEventListener('click', () => { music.setSolo(id, !music.desk.solo[id]); paintButtons(); });
    }
  };
  music.CHANNELS.forEach((c) => makeStrip(c.id, c.name, false));
  makeStrip('master', 'Master', true);
  function paintButtons() {
    const anySolo = music.CHANNELS.some((c) => music.desk.solo[c.id]);
    music.CHANNELS.forEach((c) => {
      const s = strips.querySelector(`[data-ch="${c.id}"]`);
      $('.strip__b--m', s).setAttribute('aria-pressed', String(music.desk.mute[c.id]));
      $('.strip__b--s', s).setAttribute('aria-pressed', String(music.desk.solo[c.id]));
      s.classList.toggle('is-off', music.desk.mute[c.id] || (anySolo && !music.desk.solo[c.id]));
    });
  }

  // fader motorizzati: alla nuova base ogni cappuccio corre alla sua posizione, uno dopo l'altro
  function motor(fromZero = false) {
    music.CHANNELS.forEach((c, k) => {
      const f = faders[c.id], goal = music.desk.fader[c.id];
      const o = { v: fromZero ? 0 : Number(f.el.style.getPropertyValue('--v')) || 0 };
      gsap.to(o, { v: goal, duration: reducedMotion ? 0 : 0.7, delay: reducedMotion ? 0 : k * 0.05, ease: 'power3.inOut', overwrite: true,
        onUpdate: () => f.el.style.setProperty('--v', String(o.v)), onComplete: () => f.ui.paint() });
    });
  }

  /* ---------- carattere dei suoni (soft, hard, rock) ---------- */
  sfx.moods().forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mixer__opt'; b.dataset.mood = m;
    b.setAttribute('role', 'radio');
    b.textContent = moodName[m];
    seg.append(b);
  });
  const setMood = (m, user) => {
    sfx.setMood(m);
    document.documentElement.dataset.sound = m; // nel loft data-mood è il mood rosso o blu della stanza
    $$('.mixer__opt', seg).forEach((b) => { const on = b.dataset.mood === m; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    moodT.textContent = MOOD_TEXT[m];
    if (user) { sfx.click(); setTimeout(() => sfx.note(4, 0.05, 0, document.documentElement.dataset.theme || 'blue'), 90); }
    if (onMood) onMood(m, user);
  };
  seg.addEventListener('click', (e) => { const b = e.target.closest('.mixer__opt'); if (b) { sfx.unlock(); setMood(b.dataset.mood, true); } });
  seg.addEventListener('keydown', (e) => {
    const ms = sfx.moods(), i = ms.indexOf(sfx.getMood());
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const m = ms[(i + d + ms.length) % ms.length];
    setMood(m, true);
    $(`.mixer__opt[data-mood="${m}"]`, seg).focus();
  });
  setMood(sfx.getMood(), false);

  /* ---------- accensione ---------- */
  power.addEventListener('click', () => { sfx.setEnabled(!sfx.isOn()); });
  sfx.onPower((on) => { music.power(on); paint(); });

  /* ---------- stato ---------- */
  let unStep = null;
  const cells = [];
  for (let k = 0; k < 16; k++) { const li = document.createElement('li'); stepsEl.append(li); cells.push(li); }
  function paintSteps() {
    const t = music.TRACKS.find((x) => x.id === music.state().track);
    const k = (t && t.drums[0].k) || '';
    cells.forEach((c, i) => c.classList.toggle('is-k', !!k[i] && k[i] !== '.'));
  }
  function paint() {
    const st = music.state(), t = music.TRACKS.find((x) => x.id === st.track);
    $$('.mxb', list).forEach((b) => {
      const on = b.dataset.id === st.track;
      b.setAttribute('aria-pressed', String(on && st.playing));
      b.classList.toggle('is-cur', on);
      b.classList.toggle('is-play', on && st.playing);
    });
    nameEl.textContent = t.name;
    metaEl.textContent = `${t.genre} · ${t.bpm} BPM${st.playing ? '' : tx(' · in pausa')}`;
    playBtn.setAttribute('aria-pressed', String(st.playing));
    playT.textContent = st.playing ? 'Stop' : 'Play';
    root.classList.toggle('is-playing', st.playing);
    power.setAttribute('aria-pressed', String(sfx.isOn()));
    power.textContent = sfx.isOn() ? tx('Suono attivo') : tx('Suono spento');
    root.classList.toggle('is-mute', !sfx.isOn());
    paintButtons();
    paintSteps();
    if (unStep) unStep();
    unStep = st.playing ? music.onStep((s) => { if (!isOpen) return; cells.forEach((c, i) => c.classList.toggle('is-now', i === s)); }) : null;
  }
  music.onChange(paint);
  paint();

  /* ---------- disegno: spettro, misuratori, barre del bottone ---------- */
  let bins = null, dpr = 1;
  const size = () => { dpr = Math.min(2, window.devicePixelRatio || 1); const r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); };
  function draw() {
    raf = requestAnimationFrame(draw);
    const an = music.analyser();
    const W = cv.width, H = cv.height;
    g2.clearRect(0, 0, W, H);
    const acc = getComputedStyle(root).getPropertyValue('--mx-acc').trim() || '#3461ff';
    if (an) {
      if (!bins || bins.length !== an.frequencyBinCount) bins = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(bins);
      // barre a specchio dal centro, scala logaritmica
      const n = isMobile ? 48 : 96, bw = W / n;
      g2.fillStyle = acc;
      for (let i = 0; i < n; i++) {
        const f0 = Math.floor(Math.pow(bins.length * 0.75, i / n)), f1 = Math.max(f0 + 1, Math.floor(Math.pow(bins.length * 0.75, (i + 1) / n)));
        let v = 0; for (let j = f0; j < f1; j++) v = Math.max(v, bins[j]);
        const h = (v / 255) ** 1.4 * H * 0.92;
        g2.globalAlpha = 0.35 + (v / 255) * 0.65;
        g2.fillRect(i * bw + 1 * dpr, (H - h) / 2, Math.max(1, bw - 2 * dpr), Math.max(1 * dpr, h));
      }
      g2.globalAlpha = 1;
      // forma d'onda sottile sopra
      if (!draw.td || draw.td.length !== an.fftSize) draw.td = new Uint8Array(an.fftSize);
      an.getByteTimeDomainData(draw.td);
      g2.strokeStyle = 'rgba(243,242,238,.85)'; g2.lineWidth = 1 * dpr; g2.beginPath();
      for (let i = 0; i < draw.td.length; i += 4) { const x = (i / draw.td.length) * W, y = (draw.td[i] / 255) * H; if (i) g2.lineTo(x, y); else g2.moveTo(x, y); }
      g2.stroke();
    }
    meters();
  }
  function meters() {
    let mx = 0;
    music.CHANNELS.forEach((c) => {
      const f = faders[c.id], l = music.level(c.id);
      f.lvl += (l - f.lvl) * (l > f.lvl ? 0.6 : 0.12);
      f.peak = Math.max(f.lvl, f.peak - 0.008);
      f.vu.style.transform = `scaleY(${f.lvl.toFixed(3)})`;
      f.pk.style.bottom = `${(f.peak * 100).toFixed(1)}%`;
      mx = Math.max(mx, f.lvl);
    });
    const m = faders.master; const l = mx * (music.desk.vol / 0.62);
    m.lvl += (Math.min(1, l) - m.lvl) * 0.3; m.peak = Math.max(m.lvl, m.peak - 0.008);
    m.vu.style.transform = `scaleY(${m.lvl.toFixed(3)})`; m.pk.style.bottom = `${(m.peak * 100).toFixed(1)}%`;
  }
  // le quattro barre del bottone in alto seguono i canali veri mentre suona
  const pl = [0, 0, 0, 0];
  function pill() {
    const st = music.state();
    const live = st.playing && sfx.isOn() && sfx.isRunning();
    btn.classList.toggle('is-live', live);
    if (!live) { if (pillBars[0] && pillBars[0].style.transform) pillBars.forEach((b) => { b.style.transform = ''; }); return; }
    ['drums', 'bass', 'harm', 'lead'].forEach((c, k) => {
      const l = Math.min(1, music.level(c) * 1.3);
      pl[k] += (l - pl[k]) * (l > pl[k] ? 0.5 : 0.15);
      if (pillBars[k]) pillBars[k].style.transform = `scaleY(${(0.25 + pl[k] * 0.75).toFixed(3)})`;
    });
  }
  gsap.ticker.add(pill);

  /* ---------- apertura: il bottone si allarga nel banco ---------- */
  function clipFromBtn() {
    const b = btn.getBoundingClientRect(), p = panel.getBoundingClientRect();
    return `inset(${Math.max(0, b.top - p.top)}px ${Math.max(0, p.right - b.right)}px ${Math.max(0, p.bottom - b.bottom)}px ${Math.max(0, b.left - p.left)}px round ${b.height / 2}px)`;
  }
  const parts = () => [$('.mixer__head', root), $('.mixer__scope', root), ...$$('.mxb', list), fx, ...$$('.strip', strips), $('.mixer__foot', root)];
  function open() {
    if (isOpen) return;
    isOpen = true;
    root.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    btn.classList.add('is-open');
    size();
    paint();
    gsap.killTweensOf(panel);
    if (reducedMotion) gsap.fromTo(panel, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
    else {
      gsap.set(panel, { autoAlpha: 1 });
      gsap.fromTo(panel, { clipPath: clipFromBtn() }, { clipPath: 'inset(0px 0px 0px 0px round 18px)', duration: 0.75, ease: 'expo.inOut', clearProps: 'clipPath' });
      gsap.fromTo(parts(), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.018, delay: 0.3, overwrite: true });
      motor(true);
    }
    sfx.whoosh(0.5, -0.2, 0.05, 0.5);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
    window.addEventListener('resize', size);
    setTimeout(() => { if (isOpen) ($('.mxb.is-cur', list) || playBtn).focus({ preventScroll: true }); }, reducedMotion ? 0 : 350);
  }
  function close(back = true) {
    if (!isOpen) return;
    isOpen = false;
    btn.setAttribute('aria-expanded', 'false');
    btn.classList.remove('is-open');
    window.removeEventListener('resize', size);
    const done = () => { root.hidden = true; cancelAnimationFrame(raf); gsap.set(panel, { clearProps: 'clipPath' }); };
    if (back && root.contains(document.activeElement)) btn.focus({ preventScroll: true });
    if (reducedMotion) { gsap.to(panel, { autoAlpha: 0, duration: 0.15, onComplete: done }); return; }
    gsap.to(parts(), { autoAlpha: 0, duration: 0.2, overwrite: true });
    gsap.to(panel, { clipPath: clipFromBtn(), duration: 0.55, ease: 'expo.inOut', delay: 0.08, onComplete: () => { gsap.set(panel, { autoAlpha: 0 }); done(); } });
    sfx.whoosh(-0.2, 0.5, 0.04, 0.4);
  }
  $('.js-mx-close', root).addEventListener('click', () => close());
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen) { e.stopPropagation(); close(); } }, true);
  // un tocco fuori dal banco lo richiude
  window.addEventListener('pointerdown', (e) => { if (isOpen && !panel.contains(e.target) && !btn.contains(e.target)) close(false); }, true);

  return { open, close, toggle: () => (isOpen ? close() : open()), isOpen: () => isOpen };
}
