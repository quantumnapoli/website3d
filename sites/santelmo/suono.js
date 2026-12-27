// Suoni dei colpi: due file decodificati una volta sola, al massimo sei voci insieme.
// Suonano solo se il visitatore ha l'audio acceso (window.w3dAudio.on).
const MAX = 6;
let ctx = null, uscita = null, colpo = null, scoppio = null;
const voci = [];

export async function preparaSuoni() {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) return;
  const carica = (u) => fetch(u).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, ko) => new OAC(1, 1, 44100).decodeAudioData(b, ok, ko)));
  try { [colpo, scoppio] = await Promise.all([carica('media/sfx-lancio.mp3'), carica('media/sfx-scoppio.mp3')]); } catch { /* il sito resta muto, non rotto */ }
}

function suona(buf, da, dur, vol, ritardo, pan, taglio, rate) {
  if (!buf || !window.w3dAudio || !window.w3dAudio.on || document.hidden) return;
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    uscita = ctx.createDynamicsCompressor(); uscita.threshold.value = -16; uscita.ratio.value = 6;
    uscita.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (voci.length >= MAX) { const v = voci.shift(); try { v.stop(); } catch { /* già ferma */ } }
  const t = ctx.currentTime + ritardo;
  const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = taglio;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0.0001, t + dur * 0.7, dur * 0.12);
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  s.connect(f); f.connect(g);
  if (p) { p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p); p.connect(uscita); } else g.connect(uscita);
  s.start(t, da, dur + 0.2);
  voci.push(s);
  s.onended = () => { const i = voci.indexOf(s); if (i >= 0) voci.splice(i, 1); };
}

// d = distanza 0 (vicino) .. 1 (lontano); il suono arriva dopo la luce
export const suonoLancio = (pan = 0, d = 0.5) =>
  setTimeout(() => suona(colpo, 0.09, 0.4, 0.34 * (1 - d * 0.5), 0.02 + d * 0.12, pan, 2600 - d * 1400, 0.9 + Math.random() * 0.25), 90);
export const suonoScoppio = (pan = 0, d = 0.5, forza = 1) =>
  suona(scoppio, 2.07, 3.4, 0.62 * forza * (1 - d * 0.55), 0.06 + d * 0.3, pan, 9000 - d * 6500, 0.86 + Math.random() * 0.26);
export const suonoCrepita = (pan = 0, d = 0.5) =>
  suona(scoppio, 2.5, 3, 0.4 * (1 - d * 0.5), 0.1, pan, 7000, 1.25);
