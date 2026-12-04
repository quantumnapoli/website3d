// Media ufficiali di anyma.com: il video della Sphere (stream HLS del sito, per la cupola), i video della home
// (finestra con il player YouTube) e i flyer del tour (finestra a tutto schermo). Niente viene caricato prima
// che l'utente lo chieda.
import { POSTERS } from './posters.js';

// stream ufficiale della pagina /spherelasvegas ("Consiousness 01", 28 s, 1920×1080 e 640×360). Il CDN di Squarespace
// lo serve con CORS aperto: si può usare come texture WebGL.
export const SPHERE_STREAM = 'https://video.squarespace-cdn.com/content/v1/668f83b1434d1b695f80dde1/4e0612f8-0a64-4f13-8b9e-d545fb0e3582/playlist.m3u8';

// la galleria video della home di anyma.com, nello stesso ordine e con gli stessi titoli
export const VIDEOS = [
  { id: 'xVlzwNXA72Y', title: 'First Time [Live from Quantum Genesys, Egypt]', by: 'Anyma, Kevin De Vries' },
  { id: 'QN2BgUsFq7A', title: 'Neo-Consciousness [Live at Sphere Las Vegas]', by: 'Anyma, Chris Avantgarde' },
  { id: 'vjbO4bOoQ8E', title: 'Quantum [Live from [UNVRS] Ibiza]', by: 'Anyma, Chris Avantgarde' },
  { id: 'tIkEPMzrq38', title: "The End Of Genesys (New Year's Eve Intro) [Live at Sphere Las Vegas]", by: 'Anyma, Y do I' },
  { id: 'P460sQ0prRQ', title: 'Human Now (feat. Luke Steele) [Official Music Video]', by: 'Anyma' },
  { id: 'Z92JGegBYm0', title: 'Hypnotized (feat. Ellie Goulding) [Official Video]', by: 'Anyma' },
  { id: 'mLTzMdf6RFA', title: 'Eusexua (Anyma Remix) [Live at Sphere Las Vegas]', by: 'FKA twigs' },
  { id: 'ecvCRrVvFYY', title: 'Voices In My Head [Live at Sphere Las Vegas]', by: 'Anyma, Argy, Son of Son' },
  { id: 'dKUiZedD8ew', title: 'Hypnotized (feat. Ellie Goulding) (John Summit Remix) [Official Audio]', by: 'Anyma' },
];

const $ = (s, r = document) => r.querySelector(s);
const PHONE = window.matchMedia('(pointer: coarse)').matches;

/* ---------------- video della Sphere per la cupola ---------------- */
let hlsP = null;
const loadHls = () => hlsP || (hlsP = new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = 'vendor/hls.light.min.js';
  s.onload = () => res(window.Hls);
  s.onerror = rej;
  document.head.appendChild(s);
}));

export function sphereVideo() {
  let video = null, hls = null, ready = null;
  function get() {
    if (ready) return ready;
    video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.loop = true;
    video.preload = 'auto';
    video.muted = true;
    // Safari con ManagedMediaSource lo richiede (niente AirPlay per una texture WebGL)
    video.disableRemotePlayback = true;
    ready = (async () => {
      // hls.js dove c'è Media Source (Chrome, Firefox, Edge, Safari su Mac, iPad e iOS 17.1+): parte in meno di un
      // secondo, mentre l'HLS nativo che Chrome ha appena aggiunto ne impiega anche dieci. Nativo solo come ripiego.
      const Hls = (window.MediaSource || window.ManagedMediaSource) ? await loadHls().catch(() => null) : null;
      if (!Hls || !Hls.isSupported()) {
        if (!video.canPlayType('application/vnd.apple.mpegurl')) throw new Error('HLS non supportato');
        video.src = SPHERE_STREAM;
      } else {
        hls = new Hls({ maxBufferLength: 30, capLevelToPlayerSize: false, startLevel: PHONE ? 0 : -1 });
        hls.loadSource(SPHERE_STREAM);
        hls.attachMedia(video);
        // sul telefono la versione 640×360 basta: lo schermo LED la ricampiona comunque a ~700 colonne
        if (PHONE) hls.on(Hls.Events.MANIFEST_PARSED, () => { hls.autoLevelCapping = 0; });
      }
      return video;
    })();
    return ready;
  }
  return { get, get video() { return video; } };
}

/* ---------------- finestre: blocco dello scroll e fuoco ---------------- */
function modal(el, { lenis, onClose } = {}) {
  let back = null;
  // lenis può essere una funzione: le finestre nascono prima del motore 3D (e funzionano anche senza WebGL)
  const L = () => (typeof lenis === 'function' ? lenis() : lenis);
  const open = () => {
    back = document.activeElement;
    el.hidden = false;
    document.documentElement.classList.add('is-modal');
    if (L()) L().stop();
    requestAnimationFrame(() => el.classList.add('is-open'));
  };
  const close = () => {
    if (el.hidden) return;
    el.classList.remove('is-open');
    document.documentElement.classList.remove('is-modal');
    if (L() && !document.documentElement.classList.contains('is-cine')) L().start();
    setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; }, 420);
    if (onClose) onClose();
    if (back && back.focus) back.focus({ preventScroll: true });
  };
  // il Tab resta dentro la finestra
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...el.querySelectorAll('button, a[href], iframe, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  el.addEventListener('pointerdown', (e) => { if (e.target === el) close(); });
  return { open, close, get isOpen() { return !el.hidden && el.classList.contains('is-open'); } };
}

/* ---------------- video della home: player YouTube ---------------- */
export function filmWindow({ score, lenis, sfx }) {
  const el = $('[data-film]');
  const frame = $('[data-film-frame]', el);
  const now = $('[data-film-now]', el);
  const list = $('[data-film-list]', el);
  let cur = -1;
  VIDEOS.forEach((v, i) => {
    const li = document.createElement('li');
    // miniature piccole: il titolo compare al passaggio (e resta per i lettori di schermo)
    li.innerHTML = `<button type="button" data-film-i="${i}"><img src="media/videos/${v.id}.jpg" alt="" width="480" height="360" loading="lazy"><span class="t"></span></button>`;
    li.querySelector('.t').textContent = v.title;
    li.querySelector('button').setAttribute('aria-label', `Play ${v.by} – ${v.title}`);
    list.appendChild(li);
  });
  // da computer il video parte a tutto schermo (API Fullscreen sulla finestra, con le miniature dentro);
  // su telefono la finestra occupa già tutta la vista
  const FINE = window.matchMedia('(pointer: fine)').matches;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const goFull = () => {
    if (!FINE || fsEl()) return;
    const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen();
    if (r && r.catch) r.catch(() => {});
  };
  const leaveFull = () => {
    if (fsEl() !== el) return;
    const r = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen();
    if (r && r.catch) r.catch(() => {});
  };
  let wasFull = false;
  // Esc a tutto schermo lo gestisce il browser (esce dal tutto schermo): con lui si chiude anche la finestra
  const onFs = () => {
    if (fsEl() === el) wasFull = true;
    else if (wasFull) { wasFull = false; if (!el.hidden && el.classList.contains('is-open')) m.close(); }
  };
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('webkitfullscreenchange', onFs);
  const m = modal(el, {
    lenis,
    onClose: () => {
      wasFull = false;
      leaveFull();
      frame.innerHTML = '';
      cur = -1;
      if (score) score.duck(false);
      if (sfx) sfx('close');
    },
  });
  function play(i) {
    cur = i;
    const v = VIDEOS[i];
    frame.innerHTML = '';
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`;
    f.title = `${v.by} – ${v.title}`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    frame.appendChild(f);
    now.innerHTML = '';
    const t = document.createElement('span'); t.className = 't'; t.textContent = v.title;
    const w = document.createElement('span'); w.className = 'w mono'; w.textContent = v.by;
    now.append(t, w);
    list.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('is-current', k === i); if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const cb = list.children[i];
    if (cb) cb.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-film-i]');
    if (b) { play(Number(b.dataset.filmI)); if (sfx) sfx('select'); }
  });
  $('[data-film-close]', el).addEventListener('click', () => m.close());
  return {
    open(i = 0) {
      // la musica del sito si fa da parte, come con il player Spotify
      if (score) score.duck(true);
      m.open();
      goFull();
      play(i);
      setTimeout(() => $('[data-film-close]', el).focus({ preventScroll: true }), 60);
    },
    close: m.close,
    get isOpen() { return m.isOpen; },
    get current() { return cur; },
  };
}

/* ---------------- flyer a tutto schermo ---------------- */
export function posterWindow({ lenis, sfx, onStep }) {
  const el = $('[data-pbox]');
  const img = $('[data-pbox-img]', el);
  const fig = $('.pbox__fig', el);
  const tix = $('[data-pbox-tix]', el);
  const sold = $('[data-pbox-s]', el);
  let cur = 0;
  const m = modal(el, { lenis, onClose: () => { if (sfx) sfx('close'); } });
  function show(i, dir = 0) {
    const N = POSTERS.length;
    cur = ((i % N) + N) % N;
    const p = POSTERS[cur];
    fig.style.setProperty('--dir', dir);
    fig.classList.remove('is-in');
    void fig.offsetWidth;
    img.src = `media/flyers/${p.slug}.jpg`;
    img.alt = `ÆDEN tour poster: ${p.city}, ${p.date}`;
    $('[data-pbox-n]', el).textContent = `${String(cur + 1).padStart(2, '0')} / ${N}`;
    $('[data-pbox-c]', el).textContent = p.city;
    $('[data-pbox-d]', el).textContent = p.date;
    tix.hidden = !p.href;
    sold.hidden = !!p.href;
    if (p.href) { tix.href = p.href; tix.setAttribute('aria-label', `Tickets, ${p.city}`); }
    fig.classList.add('is-in');
    // precarica il vicino
    const nx = POSTERS[(cur + (dir < 0 ? -1 : 1) + N) % N];
    new Image().src = `media/flyers/${nx.slug}.jpg`;
    if (onStep) onStep(cur);
  }
  el.querySelectorAll('[data-pbox-step]').forEach((b) => b.addEventListener('click', () => { const d = Number(b.dataset.pboxStep); show(cur + d, d); if (sfx) sfx('select'); }));
  $('[data-pbox-close]', el).addEventListener('click', () => m.close());
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { show(cur + 1, 1); if (sfx) sfx('select'); }
    if (e.key === 'ArrowLeft') { show(cur - 1, -1); if (sfx) sfx('select'); }
  });
  // scorrimento col dito
  let sx = null;
  el.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 50) { const d = dx < 0 ? 1 : -1; show(cur + d, d); if (sfx) sfx('select'); }
  }, { passive: true });
  return {
    open(i) { show(i); m.open(); if (sfx) sfx('open'); setTimeout(() => $('[data-pbox-close]', el).focus({ preventScroll: true }), 60); },
    close: m.close,
    get isOpen() { return m.isOpen; },
  };
}
