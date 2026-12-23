// Un solo file (chicchi che cadono) usato in tre modi: la manciata versata, il rotolio nel tamburo, gli schiocchi del crack.
let ctx = null, buf = null, rotolio = null, gRot = null;
export async function preparaSuoni() {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return;
  try { const b = await (await fetch('media/sfx-chicchi.mp3')).arrayBuffer(); buf = await new Promise((ok, ko) => new O(1, 1, 44100).decodeAudioData(b, ok, ko)); } catch { /* il sito resta muto, non rotto */ }
}
const acceso = () => buf && window.w3dAudio && window.w3dAudio.on && !document.hidden;
function apri() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
function pezzo(da, dur, vol, rate, tipo, hz) {
  if (!acceso()) return; apri(); const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
  const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = hz; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.16);
  s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t, da, dur * rate + 0.05);
}
export const suonaVersa = () => pezzo(0.6, 1.7, 0.4, 1, 'lowpass', 7000);
let ultimo = 0;
export function suonaCrack(quanti, secondo) { const ora = performance.now(); if (ora - ultimo < 45) return; ultimo = ora; for (let i = 0; i < Math.min(2, Math.ceil(quanti)); i++) pezzo(1 + Math.random() * 4, secondo ? 0.035 : 0.06, secondo ? 0.35 : 0.6, secondo ? 2.1 : 1.35 + Math.random() * 0.4, 'highpass', secondo ? 2600 : 900); }
export function suonaTamburo(si) {
  if (si && !rotolio && acceso()) { apri(); rotolio = ctx.createBufferSource(); rotolio.buffer = buf; rotolio.loop = true; rotolio.loopStart = 1.5; rotolio.loopEnd = Math.min(5.5, buf.duration - 1); rotolio.playbackRate.value = 0.72;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; gRot = ctx.createGain(); gRot.gain.setValueAtTime(0.0001, ctx.currentTime); gRot.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.5); rotolio.connect(f); f.connect(gRot); gRot.connect(ctx.destination); rotolio.start(0, 1.5); }
  if (!si && rotolio) { const r = rotolio, g = gRot; rotolio = null; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25); r.stop(ctx.currentTime + 1.4); }
}
