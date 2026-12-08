// Catena di clip in piano sequenza, scrubbate dallo scroll come un'unica ripresa.
// Un solo video riceve seek alla volta, al massimo uno per frame e mai mentre sta già cercando.
import { isMobile } from './gl.js';

const gsap = window.gsap;

export function videoChain(videos, { weights } = {}) {
  videos.forEach((v) => {
    if (isMobile && v.dataset.mobile) v.src = v.dataset.mobile;
    v.muted = true; v.playsInline = true;
    v.pause();
  });
  const dur = videos.map(() => 8);
  const ready = videos.map(() => false);
  videos.forEach((v, i) => {
    const meta = () => { if (v.duration && isFinite(v.duration)) dur[i] = v.duration; ready[i] = true; };
    if (v.readyState >= 1) meta(); else v.addEventListener('loadedmetadata', meta, { once: true });
    v.addEventListener('error', () => { v.dataset.failed = '1'; });
  });

  // shown: la clip che si vede davvero. Cambia solo quando la nuova ha un fotogramma pronto: mai un nero tra due clip
  const state = { p: 0, index: 0, local: 0, target: 0, shown: 0 };
  const hasFrame = (v) => v.readyState >= 2 && !v.seeking;

  function locate(p) {
    const w = weights || dur;
    const total = w.reduce((a, b) => a + b, 0);
    let acc = 0;
    for (let i = 0; i < videos.length; i++) {
      const span = w[i] / total;
      if (p <= acc + span || i === videos.length - 1) {
        const lp = Math.min(1, Math.max(0, (p - acc) / span));
        return { i, lp };
      }
      acc += span;
    }
    return { i: 0, lp: 0 };
  }

  function set(p) {
    state.p = p;
    const { i, lp } = locate(p);
    if (i !== state.index) {
      const old = videos[state.index];
      // la clip lasciata va sul suo fotogramma di confine (tornando indietro non si vede un salto),
      // ma solo se è lontana: un seek in più mentre è ancora sullo schermo produrrebbe un lampo
      const edge = i > state.index ? Math.max(0, dur[state.index] - 0.06) : 0;
      if (old.readyState >= 1 && Math.abs(old.currentTime - edge) > 0.5) old.currentTime = edge;
      state.index = i;
      videos[i].classList.add('is-on');
      // la clip successiva si prepara mentre si guarda questa
      if (videos[i + 1]) videos[i + 1].preload = 'auto';
    }
    state.local = lp;
    state.target = lp * Math.max(0.1, dur[i] - 0.06);
  }

  gsap.ticker.add(() => {
    const v = videos[state.index];
    // passaggio di consegne: la clip precedente si spegne solo quando la nuova ha il suo fotogramma
    if (state.shown !== state.index && v && (hasFrame(v) || v.dataset.failed)) {
      videos.forEach((x, k) => { if (k !== state.index) x.classList.remove('is-on'); });
      state.shown = state.index;
    }
    if (!v || v.dataset.failed || v.seeking || v.readyState < 1) return;
    if (Math.abs(v.currentTime - state.target) > 1 / 60) v.currentTime = state.target;
  });

  return {
    videos, state, set,
    get current() { return videos[state.index]; },
    durations: dur,
    total: () => dur.reduce((a, b) => a + b, 0),
    preloadFirst() { videos[0].preload = 'auto'; },
  };
}
