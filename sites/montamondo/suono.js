// Montamondo: il «tac» dei pezzi. Tutto sintetizzato in WebAudio, solo dopo un gesto, sempre zittibile.
let ax = null, uscita = null, rumore = null, acceso = true, ultimo = 0;
try { acceso = localStorage.getItem('montamondo-suono') !== 'no'; } catch { /* navigazione privata */ }

// parziali [Hz, durata s, volume], colpo basso [Hz, durata, volume], schiocco [Hz del filtro, Q, durata, volume]
const MATERIE = {
  ferro: { p: [[1870, .1, .16], [3140, .07, .1], [4680, .04, .06]], b: [196, .05, .34], s: [3600, 1.2, .012, .5] },
  pietra: { p: [[520, .035, .14]], b: [128, .07, .62], s: [1100, .7, .03, .62] },
  acciaio: { p: [[1290, .13, .15], [2170, .09, .11], [3890, .05, .05]], b: [164, .06, .42], s: [2700, 1, .014, .5] },
  marmo: { p: [[2380, .05, .13], [3620, .03, .08]], b: [232, .045, .44], s: [2200, .9, .016, .5] },
  ceramica: { p: [[2890, .17, .11], [4310, .12, .08], [6090, .07, .04]], b: [250, .03, .24], s: [4800, 1.6, .008, .4] },
  omino: { p: [[900, .025, .1]], b: [310, .035, .4], s: [1900, 1, .014, .42] },
  no: { p: [], b: [150, .06, .4], s: [500, .8, .03, .3] },
};

/** Va chiamata dentro un gesto (pointerdown, keydown). */
export function sblocca() {
  if (ax) { if (ax.state === 'suspended') ax.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ax = new C(); const k = ax.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; uscita = ax.createGain(); uscita.gain.value = .55; uscita.connect(k).connect(ax.destination);
  rumore = ax.createBuffer(1, ax.sampleRate * .1, ax.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
addEventListener('pointerdown', sblocca, { passive: true }); addEventListener('pointerup', sblocca, { passive: true }); addEventListener('keydown', sblocca);

/** alto 0..1: più in alto è il pezzo, più il suono sale. giu: si sta smontando (più scuro e più piano). */
export function tac(materia = 'ferro', alto = 0, giu = false) {
  if (acceso && !document.hidden) navigator.userActivation?.hasBeenActive && navigator.vibrate?.(giu ? 5 : 9);
  if (!ax || !acceso || ax.state !== 'running') return; const t = ax.currentTime + .004; if (t - ultimo < .04) return; ultimo = t;
  const m = MATERIE[materia], su = (1 + alto * .32) * (giu ? .8 : 1) * (1 + (Math.random() - .5) * .05), vol = (giu ? .55 : 1) * (.85 + Math.random() * .3);
  const voce = (nodo, v, dur) => { const g = ax.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + .0012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); nodo.connect(g).connect(uscita); };
  m.p.forEach(([f, d, v]) => { const o = ax.createOscillator(); o.frequency.value = f * su; voce(o, v, d); o.start(t); o.stop(t + d + .02); });
  { const [f, d, v] = m.b, o = ax.createOscillator(); o.frequency.setValueAtTime(f * 1.7 * su, t); o.frequency.exponentialRampToValueAtTime(f * su, t + .012); voce(o, v, d); o.start(t); o.stop(t + d + .02); }
  { const [f, q, d, v] = m.s, s = ax.createBufferSource(), b = ax.createBiquadFilter(); s.buffer = rumore; b.type = 'bandpass'; b.frequency.value = f * su; b.Q.value = q; s.connect(b); voce(b, v, d); s.start(t, Math.random() * .05, d + .02); }
}
/** Lo scatto dell'interruttore della luce. */
export function clic() { tac('acciaio', .1); setTimeout(() => tac('no'), 55); }

const bottoni = document.querySelectorAll('.suono');
const scrivi = () => bottoni.forEach((b) => { b.setAttribute('aria-pressed', acceso); b.textContent = acceso ? 'Suono acceso' : 'Suono spento'; });
bottoni.forEach((b) => b.addEventListener('click', () => { acceso = !acceso; try { localStorage.setItem('montamondo-suono', acceso ? 'si' : 'no'); } catch { /* */ } scrivi(); if (acceso) { sblocca(); setTimeout(() => tac('ferro', .5), 60); } }));
scrivi();
