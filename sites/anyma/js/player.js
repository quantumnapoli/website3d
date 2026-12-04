// Mini player in basso: i brani di Anyma su Spotify (iFrame API ufficiale) e la colonna sonora generativa del sito.
// Lo script di Spotify si carica solo quando l'utente apre il player o sceglie un brano: niente richieste esterne prima.
// Quando un brano Spotify suona, la colonna sonora generativa si abbassa a zero e riparte alla pausa.

// ID verificati su open.spotify.com (titoli e crediti come compaiono su Spotify).
export const TRACKS = [
  { id: '6mAIXsvt8eEIKSskw3YPth', t: 'Hypnotized', w: 'feat. Ellie Goulding' },
  { id: '4QR40LqFAbMdabh4AoZJGZ', t: 'Bad Angel', w: 'with LISA' },
  { id: '7pS1ts9rfwuSOMu2kZkBZ7', t: 'Voices In My Head', w: 'with Argy, Son of Son' },
  { id: '6YYg1yA4raAeDzixJfITnb', t: 'Out Of My Body', w: 'feat. EJAE' },
  { id: '1vH3BkNnHqOpWA4jsmDEH2', t: 'Beautiful', w: 'with Joji' },
  { id: '1D5ifTPFnQWDnSxSAfc1hc', t: 'Pictures Of You', w: 'Anyma' },
  { id: '1FXXClkbO59b2d7nKsUo3Y', t: 'Atmosphere', w: 'with Chris Avantgarde' },
  { id: '5IQCfDD1PwrArvdEFDLUZ2', t: 'Other Dimension', w: 'with Volkoder' },
  { id: '1omZLqRQ0nyXJwwYw94GPb', t: 'Angel In The Dark', w: 'with Massano, Nathan Nicholson' },
  { id: '1VAVEYZlzBp7d8UlWJvaDD', t: 'Hypnotized', w: 'John Summit Remix' },
];
export const ALBUMS = [
  { id: '5S4MqmLI8xaLzLBH0wgxEu', t: 'The End Of Genesys', kind: 'album' },
  { id: '3uI67VYBj1l3aq2q5Or0NH', t: 'Genesys', kind: 'album' },
];

const API = 'https://open.spotify.com/embed/iframe-api/v1';
const urlOf = (it) => `https://open.spotify.com/${it.kind || 'track'}/${it.id}`;
const uriOf = (it) => `spotify:${it.kind || 'track'}:${it.id}`;
const fmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let apiPromise = null;
function loadApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), 12000);
    window.onSpotifyIframeApiReady = (IFrameAPI) => { clearTimeout(timer); resolve(IFrameAPI); };
    const s = document.createElement('script');
    s.src = API; s.async = true;
    s.onerror = () => { clearTimeout(timer); reject(new Error('load')); };
    document.head.appendChild(s);
  });
  return apiPromise;
}

export function createPlayer({ score } = {}) {
  const deck = document.querySelector('[data-deck]');
  if (!deck) return null;
  const $ = (s) => deck.querySelector(s);
  const panel = $('#deck-panel');
  const toggle = $('[data-deck-toggle]');
  const nowT = $('[data-now]');
  const nowW = $('[data-now-w]');
  const list = $('[data-deck-list]');
  const note = $('[data-spotify-note]');
  const slot = $('[data-spotify]');
  const bar = $('[data-deck-progress]');
  const time = $('[data-deck-time]');
  const snd = $('[data-sound]');

  let controller = null, failed = false, current = null, playing = false, pending = null;
  const all = [...TRACKS, ...ALBUMS];
  const find = (id) => all.find((x) => x.id === id);

  /* ---------- binario dei brani: schede in orizzontale (brani, poi album) ---------- */
  TRACKS.forEach((it, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" data-song="${it.id}"><span class="top"><span class="n mono">${String(i + 1).padStart(2, '0')}</span>`
      + `<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></span><span class="t">${it.t}</span><span class="w mono">${it.w}</span></button>`;
    list.appendChild(li);
  });
  ALBUMS.forEach((it) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="is-album" data-song="${it.id}"><span class="top"><span class="n mono">Album</span>`
      + `<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></span><span class="t">${it.t}</span><span class="w mono">Anyma</span></button>`;
    list.appendChild(li);
  });

  // frecce, indicatore di posizione, rotella verticale → orizzontale, trascinamento col mouse
  const meter = $('[data-deck-meter]');
  const arrows = [...deck.querySelectorAll('[data-rail]')];
  const railMeter = () => {
    const max = list.scrollWidth - list.clientWidth;
    const w = list.clientWidth / list.scrollWidth;
    const x = max > 0 ? list.scrollLeft / max : 0;
    meter.style.width = `${(w * 100).toFixed(2)}%`;
    meter.style.transform = `translateX(${(x * (1 / w - 1) * 100).toFixed(2)}%)`;
    arrows[0].disabled = list.scrollLeft < 4;
    arrows[1].disabled = list.scrollLeft > max - 4;
  };
  list.addEventListener('scroll', railMeter, { passive: true });
  arrows.forEach((b) => b.addEventListener('click', () => {
    list.scrollBy({ left: Number(b.dataset.rail) * list.clientWidth * 0.8, behavior: 'smooth' });
  }));
  list.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    list.scrollLeft += e.deltaY;
  }, { passive: false });
  let drag = null;
  list.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: list.scrollLeft, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; list.classList.add('is-drag'); }
    if (drag.moved) list.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) return;
    // il clic che chiude il trascinamento non deve far partire un brano
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', stop, true), 0);
    list.classList.remove('is-drag');
    // riaggancia la scheda più vicina
    const w = list.querySelector('li').offsetWidth + 8;
    list.scrollTo({ left: Math.round(list.scrollLeft / w) * w, behavior: 'smooth' });
  });
  const reveal = (smooth) => {
    const b = list.querySelector('.is-current');
    if (!b) return;
    const li = b.parentElement;
    const left = li.offsetLeft - (list.clientWidth - li.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'instant' });
  };

  /* ---------- stato visivo ---------- */
  const paint = () => {
    document.querySelectorAll('[data-song]').forEach((b) => {
      const on = current && b.dataset.song === current.id;
      b.classList.toggle('is-current', !!on);
      b.classList.toggle('is-playing', !!on && playing);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    deck.classList.toggle('is-playing', playing);
    if (current) {
      nowT.textContent = current.t;
      nowW.textContent = current.kind === 'album' ? 'Album' : current.w;
    }
  };

  const showNote = (html) => { note.innerHTML = html; note.hidden = false; };
  const fail = () => {
    failed = true;
    slot.hidden = true;
    deck.classList.add('is-failed');
    const it = current || TRACKS[0];
    showNote(`The Spotify player didn't load. <a href="${urlOf(it)}" target="_blank" rel="noopener">Listen to “${it.t}” on Spotify</a>`);
  };

  /* ---------- Spotify ---------- */
  function mount(it) {
    return loadApi().then((IFrameAPI) => new Promise((resolve) => {
      const host = document.createElement('div');
      slot.innerHTML = ''; slot.appendChild(host);
      IFrameAPI.createController(host, { uri: uriOf(it), width: '100%', height: 152 }, (c) => {
        controller = c;
        c.addListener('ready', () => {
          deck.classList.add('is-ready');
          if (pending) {
            const p = pending; pending = null;
            if (p !== it) c.loadUri(uriOf(p));
            setTimeout(() => c.play(), p !== it ? 350 : 0);
          }
        });
        c.addListener('playback_update', (e) => {
          const d = e.data || {};
          playing = !d.isPaused && d.duration > 0;
          if (bar) bar.style.transform = `scaleX(${d.duration ? Math.min(1, d.position / d.duration) : 0})`;
          if (time) time.textContent = d.duration ? `${fmt(d.position)} / ${fmt(d.duration)}` : '';
          score?.duck(playing);
          paint();
        });
        resolve(c);
      });
    })).catch(fail);
  }

  function select(id, autoplay = true) {
    const it = find(id);
    if (!it) return;
    current = it;
    paint();
    if (isOpen()) reveal(true);
    if (failed) { fail(); return; }
    if (!controller) {
      if (autoplay) pending = it;
      if (!slot.dataset.mounting) { slot.dataset.mounting = '1'; mount(it); }
      return;
    }
    controller.loadUri(uriOf(it));
    if (autoplay) setTimeout(() => controller && controller.play(), 350);
  }

  /* ---------- apertura del pannello ---------- */
  const isOpen = () => deck.classList.contains('is-open');
  function open(focus = true) {
    if (isOpen()) return;
    panel.hidden = false;
    requestAnimationFrame(() => deck.classList.add('is-open'));
    toggle.setAttribute('aria-expanded', 'true');
    if (!controller && !failed && !slot.dataset.mounting) { slot.dataset.mounting = '1'; mount(current || TRACKS[0]); }
    if (!current) { current = TRACKS[0]; paint(); }
    requestAnimationFrame(() => { reveal(false); railMeter(); });
    if (focus) setTimeout(() => (list.querySelector('.is-current') || list.querySelector('button'))?.focus({ preventScroll: true }), 60);
  }
  function close() {
    if (!isOpen()) return;
    deck.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!isOpen()) panel.hidden = true; }, 640);
    toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => (isOpen() ? close() : open()));
  $('[data-deck-close]').addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) close(); });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !deck.contains(e.target) && !e.target.closest('[data-song]')) close(); });

  // ogni [data-song] della pagina (anche la lista della scena Listen) apre il player e suona quel brano
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-song]');
    if (!b) return;
    e.preventDefault();
    const inside = deck.contains(b);
    if (!inside) open(false);
    if (current && current.id === b.dataset.song && controller) { controller.togglePlay(); return; }
    select(b.dataset.song);
  });

  /* ---------- colonna sonora generativa ---------- */
  const KEY = 'anyma-sound', VKEY = 'anyma-vol';
  let pref = null, vols = null;
  try { pref = localStorage.getItem(KEY); vols = JSON.parse(localStorage.getItem(VKEY) || 'null'); } catch (_) { /* archiviazione non disponibile */ }
  if (score) {
    const mix = $('[data-mix]');
    const modes = [...mix.querySelectorAll('[data-mode]')];
    const sliders = [...mix.querySelectorAll('[data-vol]')];
    const LABEL = { all: 'Sound on', fx: 'FX only', off: 'Sound off' };
    if (vols) Object.keys(vols).forEach((k) => score.setVolume(k, Number(vols[k])));
    score.setMode(pref === 'off' ? 'off' : pref === 'fx' ? 'fx' : 'all');
    const save = () => {
      const s = score.state();
      try {
        localStorage.setItem(KEY, s.mode === 'all' ? 'on' : s.mode);
        localStorage.setItem(VKEY, JSON.stringify({ music: s.music, fx: s.fx }));
      } catch (_) { /* niente */ }
    };
    const paintSnd = (s) => {
      snd.dataset.mode = s.mode;
      snd.classList.toggle('is-live', s.playing);
      snd.querySelector('[data-sound-label]').textContent = LABEL[s.mode];
      modes.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === s.mode)));
      sliders.forEach((r) => {
        const v = Math.round(s[r.dataset.vol] * 100);
        if (document.activeElement !== r) r.value = String(v);
        r.style.setProperty('--v', `${v}%`);
        mix.querySelector(`[data-vol-out="${r.dataset.vol}"]`).textContent = String(v);
        // la riga della musica si spegne in "solo effetti", entrambe in "spento" (restano usabili: muoverle riaccende)
        r.closest('.mix__row').classList.toggle('is-idle', s.mode === 'off' || (r.dataset.vol === 'music' && s.mode === 'fx'));
      });
    };
    score.on(paintSnd);
    paintSnd(score.state());

    // pannello: si apre dal tasto del suono, si chiude con Esc, con un clic fuori o ritoccando il tasto
    const openMix = (v) => {
      if (v === !mix.hidden) return;
      if (v) {
        mix.hidden = false;
        requestAnimationFrame(() => mix.classList.add('is-open'));
        if (isOpen()) { deck.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!isOpen()) panel.hidden = true; }, 640); }
      } else {
        mix.classList.remove('is-open');
        setTimeout(() => { if (!mix.classList.contains('is-open')) mix.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420);
      }
      snd.setAttribute('aria-expanded', String(v));
    };
    snd.addEventListener('click', () => { score.start(); openMix(mix.hidden); });
    toggle.addEventListener('click', () => openMix(false));
    document.addEventListener('pointerdown', (e) => {
      if (!mix.hidden && !e.target.closest('[data-mix], [data-sound]')) openMix(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mix.hidden) { openMix(false); snd.focus(); }
    });
    modes.forEach((b) => b.addEventListener('click', () => {
      score.setMode(b.dataset.mode);
      score.start();
      save();
    }));
    // frecce sinistra/destra tra le modalità, come un gruppo di radio
    mix.querySelector('.mix__modes').addEventListener('keydown', (e) => {
      if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
      e.preventDefault();
      const i = modes.indexOf(document.activeElement);
      const n = modes[(i + (/Right|Down/.test(e.key) ? 1 : -1) + modes.length) % modes.length];
      n.focus(); n.click();
    });
    let lastPrev = 0;
    sliders.forEach((r) => {
      r.addEventListener('input', () => {
        const k = r.dataset.vol, v = Number(r.value) / 100;
        score.setVolume(k, v);
        // muovere un cursore riaccende quello che regola
        const m = score.state().mode;
        if (v > 0 && k === 'music' && m !== 'all') score.setMode('all');
        if (v > 0 && k === 'fx' && m === 'off') score.setMode('fx');
        score.start();
        // anteprima dell'effetto mentre si regola il suo volume
        const now = performance.now();
        if (k === 'fx' && now - lastPrev > 120) { lastPrev = now; score.sfx('note', Math.round(v * 7)); }
      });
      r.addEventListener('change', save);
    });
    // i browser concedono l'audio solo dopo un gesto: il primo clic, tocco o tasto avvia la musica
    const arm = (e) => {
      if (e.target.closest && e.target.closest('[data-sound], [data-mix], [data-gate]')) return;
      if (e.type === 'keydown' && /^m$/i.test(e.key)) return;
      ['pointerdown', 'keydown', 'touchend'].forEach((n) => window.removeEventListener(n, arm, true));
      score.start();
    };
    ['pointerdown', 'keydown', 'touchend'].forEach((n) => window.addEventListener(n, arm, true));
    document.addEventListener('keydown', (e) => {
      // M: musica + effetti → solo effetti → spento
      if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !/input|textarea/i.test(e.target.tagName)) {
        const next = { all: 'fx', fx: 'off', off: 'all' }[score.state().mode];
        score.setMode(next); score.start(); save();
      }
    });
  } else {
    snd.hidden = true;
  }

  return { open, close, select, get playing() { return playing; } };
}
