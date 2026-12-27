// Suoni della macchina, sintetizzati: niente file. Partono solo dopo un gesto e si spengono dal mirino.
let ac = null, uscita = null; export const suoni = { attivi: true };
function pronto() {
  if (!suoni.attivi) return null; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  if (!ac) { ac = new A(); uscita = ac.createDynamicsCompressor(); uscita.threshold.value = -14; const g = ac.createGain(); g.gain.value = 0.8; uscita.connect(g).connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume(); return ac;
}
let rumoreBuf = null;
function soffio(t, { f = 2400, q = 1.2, vol = 0.5, dura = 0.03, tipo = 'bandpass' }) {
  if (!rumoreBuf) { rumoreBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = rumoreBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rumoreBuf; b.type = tipo; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(b).connect(g).connect(uscita); s.start(t, Math.random() * 0.8, dura + 0.02);
}
function colpo(t, { da = 190, a = 70, vol = 0.5, dura = 0.05, tipo = 'sine' }) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(da, t); o.frequency.exponentialRampToValueAtTime(a, t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(uscita); o.start(t); o.stop(t + dura + 0.02);
}
/** Tendina che si apre, molla, tendina che si chiude dopo il tempo di posa scelto. */
export function otturatore(posa) {
  if (!pronto()) return; const t = ac.currentTime + 0.005;
  soffio(t, { f: 3400, q: 0.9, vol: 0.55, dura: 0.016 }); colpo(t, { da: 240, a: 90, vol: 0.55, dura: 0.045 }); soffio(t + 0.012, { f: 1500, q: 1.4, vol: 0.3, dura: 0.035 });
  const z = t + Math.max(0.055, posa); soffio(z, { f: 2600, q: 1, vol: 0.6, dura: 0.02 }); colpo(z, { da: 170, a: 60, vol: 0.7, dura: 0.06 }); soffio(z + 0.014, { f: 5200, q: 6, vol: 0.12, dura: 0.09 }); soffio(z + 0.03, { f: 900, q: 1.2, vol: 0.18, dura: 0.05 });
}
/** Leva di avanzamento: dentini e fine corsa. */
export function leva() { if (!pronto()) return; const t = ac.currentTime + 0.01; for (let i = 0; i < 11; i++) { const z = t + i * 0.024 + Math.sin(i * 1.7) * 0.004; soffio(z, { f: 2900 + (i % 3) * 260, q: 2.4, vol: 0.13 + i * 0.008, dura: 0.012 }); } soffio(t + 0.3, { f: 1500, q: 1, vol: 0.4, dura: 0.03 }); colpo(t + 0.3, { da: 160, a: 70, vol: 0.4, dura: 0.05 }); }
/** Uno scatto della ghiera. */
export function tacca() { if (!ac || !pronto()) return; soffio(ac.currentTime, { f: 3800, q: 3, vol: 0.1, dura: 0.01 }); }
export function goccia() { if (!ac || !pronto()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); const f = 520 + Math.random() * 380; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.07); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.055, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g).connect(uscita); o.start(t); o.stop(t + 0.14); }
export function interruttore() { if (!ac || !pronto()) return; const t = ac.currentTime; soffio(t, { f: 2100, q: 1.6, vol: 0.35, dura: 0.018 }); soffio(t + 0.045, { f: 1300, q: 1.6, vol: 0.28, dura: 0.02 }); }
export function sblocca() { pronto(); }
