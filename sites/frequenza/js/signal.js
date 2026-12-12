// FREQUENZA — segnale: un'unica interfaccia per la scena.
//   bands    { bass, mid, high, level }   0..1, lisciate
//   spectrum 64 valori su scala logaritmica (30 Hz – 16 kHz)
//   wave     128 campioni nel dominio del tempo (−1..1)
//   beat     inviluppi della partitura (cassa, clap, piatti…) e posizione nel giro di sedici passi
// Con l'audio spento i valori sono simulati dalla partitura (stesso orologio, stessi eventi, nessun suono).
// Con l'audio acceso arrivano dall'AnalyserNode (FFT a 2048 punti) e contengono anche ciò che suona il visitatore.
import { STEP, BAR, eventsAt, CHORDS, ROOTS, midiHz } from './score.js';

const N = 64, F0 = 30, F1 = 16000, LOGR = Math.log(F1 / F0);
export const binOf = (hz) => (N * Math.log(Math.max(F0, hz) / F0)) / LOGR;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function createSignal(clock) {
  const bands = { bass: 0, mid: 0, high: 0, level: 0 };
  const spectrum = new Float32Array(N);
  const wave = new Float32Array(128);
  const beat = { kick: 0, clap: 0, hat: 0, sub: 0, arp: 0, fill: 0, step: 0, stepF: 0, bar: 0, chord: 0, time: 0 };
  const target = new Float32Array(N);
  const raw = { bass: 0, mid: 0, high: 0, level: 0 };

  const S = {
    bands, spectrum, wave, beat,
    /** 'sim' = segnale simulato dalla partitura, 'fft' = analizzatore reale */
    source: 'sim',
    /** missaggio corrente (impostato a ogni frame dalla regia) */
    mix: { kick: 0.7, sub: 0.7, pad: 0.8, arp: 0.5, hat: 0.45, clap: 0, tone: 0, drive: 0, cutoff: 0.6, master: 1 },
    /** frequenze dei toni tenuti (Frequency, Resonance) */
    tone: [110, 165],
    analyser: null,
    live: false,
    levelDb: -60,
  };

  // ---- inviluppi della partitura -------------------------------------------------------------------------
  function envOf(n0, frac, key, tau) {
    let v = 0, found = 0;
    for (let i = 0; i < 16 && found < 2; i++) {
      const e = eventsAt(n0 - i)[key];
      if (e > 0) { v += e * Math.exp(-((i + frac) * STEP) / tau); found++; }
    }
    return v;
  }
  function lastNote(n0) {
    for (let i = 0; i < 8; i++) { const e = eventsAt(n0 - i); if (e.arp > 0) return e.arpNote; }
    return 69;
  }

  function bump(center, width, amp) {
    if (amp <= 0.001) return;
    const a = Math.max(0, Math.floor(center - width * 2.6)), b = Math.min(N - 1, Math.ceil(center + width * 2.6));
    for (let i = a; i <= b; i++) { const d = (i - center) / width; target[i] += amp * Math.exp(-d * d); }
  }

  // ---- analizzatore reale --------------------------------------------------------------------------------
  let fbuf = null, tbuf = null, ranges = null, dead = 0;
  S.attach = (analyser) => {
    S.analyser = analyser;
    fbuf = new Uint8Array(analyser.frequencyBinCount);
    tbuf = new Uint8Array(analyser.fftSize);
    const binHz = analyser.context.sampleRate / analyser.fftSize;
    ranges = [];
    for (let i = 0; i < N; i++) {
      const fa = F0 * Math.exp((LOGR * i) / N), fb = F0 * Math.exp((LOGR * (i + 1)) / N);
      const a = Math.max(1, Math.floor(fa / binHz));
      ranges.push([a, Math.min(fbuf.length - 1, Math.max(a + 1, Math.ceil(fb / binHz)))]);
    }
    dead = 0;
  };

  function readFFT() {
    const an = S.analyser;
    an.getByteFrequencyData(fbuf);
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const [a, b] = ranges[i];
      let m = 0;
      for (let k = a; k < b; k++) if (fbuf[k] > m) m = fbuf[k];
      sum += m;
      // la scala in dB comprime la dinamica: l'esponente la riapre; una leggera pendenza compensa gli acuti
      const v = m / 255;
      target[i] = Math.pow(v, 2.4) * (0.85 + 0.6 * (i / N));
    }
    if (sum === 0) return false;
    an.getByteTimeDomainData(tbuf);
    const stride = Math.floor(tbuf.length / wave.length);
    let rms = 0;
    for (let i = 0; i < wave.length; i++) { const s = (tbuf[i * stride] - 128) / 128; wave[i] = s; rms += s * s; }
    rms = Math.sqrt(rms / wave.length);
    const avg = (a, b) => { let s = 0; for (let i = a; i <= b; i++) s += target[i]; return s / (b - a + 1); };
    raw.bass = clamp01(avg(1, 13) * 1.9);
    raw.mid = clamp01(avg(18, 40) * 2.1);
    raw.high = clamp01(avg(44, 62) * 3.2);
    raw.level = clamp01(rms * 3.2);
    return true;
  }

  // ---- segnale simulato ----------------------------------------------------------------------------------
  function simulate(t, n0) {
    const M = S.mix;
    const kick = beat.kick * M.kick, sub = beat.sub * M.sub, clap = beat.clap * M.clap, hat = beat.hat * M.hat, arp = beat.arp * M.arp;
    const padSwell = 0.62 + 0.38 * Math.sin((t / (2 * BAR)) * Math.PI * 2 - 1.2);
    const pad = M.pad * padSwell;
    const tone = M.tone * (0.72 + 0.18 * Math.sin(t * 0.9));
    const toneLow = S.tone[0] < 180 ? tone : tone * 0.25;
    const toneMid = S.tone[0] < 180 ? tone * 0.35 : tone;
    const drive = M.drive;
    raw.bass = clamp01((kick + sub * 0.55 + toneLow * 0.55) * (1 + drive * 0.25));
    raw.mid = clamp01(pad * 0.42 + arp * 0.5 + clap * 0.6 + kick * 0.14 + toneMid * 0.6 + drive * 0.18 * (kick + sub));
    raw.high = clamp01(hat * 0.8 + clap * 0.35 + arp * 0.22 + tone * 0.1 + drive * 0.3 * (kick + hat * 0.5 + 0.25));
    raw.level = clamp01(raw.bass * 0.5 + raw.mid * 0.32 + raw.high * 0.2);

    target.fill(0);
    const ev = eventsAt(n0);
    bump(binOf(52), 2.6, kick * 0.95);
    bump(binOf(midiHz(ROOTS[ev.ch] + 12)), 1.5, sub * 0.75);
    const chord = CHORDS[ev.ch];
    for (let i = 0; i < chord.length; i++) { const hz = midiHz(chord[i]); bump(binOf(hz), 0.9, pad * 0.5); bump(binOf(hz * 2), 0.9, pad * 0.26); bump(binOf(hz * 3), 1, pad * 0.14); }
    const ahz = midiHz(lastNote(n0));
    bump(binOf(ahz), 0.8, arp * 0.8); bump(binOf(ahz * 3), 0.9, arp * 0.3);
    bump(40, 5, clap * 0.55);
    bump(binOf(S.tone[0]), 0.8, tone * 0.9); bump(binOf(S.tone[1]), 0.8, tone * 0.55); bump(binOf(S.tone[0] * 2), 0.9, tone * 0.2);
    for (let i = 44; i < N; i++) {
      const flick = 0.55 + 0.45 * Math.sin(i * 12.9898 + Math.floor(t * 30) * 78.233);
      target[i] += (hat * 0.7 + clap * 0.3) * flick * (0.5 + 0.5 * (i - 44) / 20) + drive * 0.22 * flick * (0.4 + kick);
    }
    if (drive > 0.05) for (let i = 8; i < 44; i++) target[i] += drive * 0.16 * (0.5 + 0.5 * Math.sin(i * 3.7 + t * 9)) * (0.3 + kick + sub * 0.5);
    for (let i = 0; i < N; i++) target[i] *= M.master;
    raw.bass *= M.master; raw.mid *= M.master; raw.high *= M.master; raw.level *= M.master;

    // forma d'onda sintetica coerente con le bande
    const w = wave.length;
    for (let i = 0; i < w; i++) {
      const x = i / w;
      wave[i] = raw.bass * 0.62 * Math.sin((x * 2 + t * 1.6) * 6.2832)
        + raw.mid * 0.3 * Math.sin((x * 9 - t * 3.1) * 6.2832)
        + raw.high * 0.2 * Math.sin((x * 37 + t * 11) * 6.2832) * Math.sin(x * 91 + t * 23);
    }
  }

  const follow = (cur, to, up, down, dt) => cur + (to - cur) * (1 - Math.exp(-(to > cur ? up : down) * dt));

  /** Aggiorna il segnale. dt in secondi reali. */
  S.update = (dt) => {
    const t = clock.now();
    const sf = t / STEP, n0 = Math.floor(sf), frac = sf - n0;
    const ev = eventsAt(n0);
    beat.time = t; beat.stepF = sf; beat.step = ((n0 % 16) + 16) % 16; beat.bar = Math.floor(n0 / 16); beat.chord = ev.ch;
    beat.kick = envOf(n0, frac, 'kick', 0.15);
    beat.clap = envOf(n0, frac, 'clap', 0.09);
    beat.hat = ev.hat * Math.exp(-(frac * STEP) / 0.045);
    beat.sub = envOf(n0, frac, 'sub', 0.2);
    beat.arp = ev.arp > 0 ? ev.arp * Math.exp(-(frac * STEP) / 0.1) : 0;
    // colpo di variazione ogni quattro battute: attacco breve, coda lunga (frammentazione dell'hero)
    let fill = 0;
    for (let i = 0; i < 64; i++) { if (eventsAt(n0 - i).fill) { const age = (i + frac) * STEP; fill = (1 - Math.exp(-age / 0.05)) * Math.exp(-age / 0.75); break; } }
    beat.fill = fill;

    let live = false;
    if (S.live && S.analyser) {
      const got = readFFT();
      dead = got ? 0 : dead + 1;
      if (!got) { raw.bass = raw.mid = raw.high = raw.level = 0; wave.fill(0); }
      // silenzio vero (volume a zero) resta "fft". Se invece la partitura sta suonando e l'analizzatore
      // restituisce zeri da più di un secondo (nessun dispositivo audio), si torna al segnale simulato.
      const M = S.mix;
      const expected = M.master * (M.kick + M.pad + M.tone + M.hat) > 0.2;
      live = !(dead > 60 && expected);
    }
    if (!live) simulate(t, n0);
    S.source = live ? 'fft' : 'sim';

    bands.bass = follow(bands.bass, raw.bass, 38, 7.5, dt);
    bands.mid = follow(bands.mid, raw.mid, 26, 6, dt);
    bands.high = follow(bands.high, raw.high, 40, 11, dt);
    bands.level = follow(bands.level, raw.level, 20, 4, dt);
    for (let i = 0; i < N; i++) spectrum[i] = follow(spectrum[i], Math.min(1.2, target[i]), 34, 9, dt);
    S.levelDb = bands.level > 0.0008 ? Math.max(-60, 20 * Math.log10(bands.level)) : -Infinity;
  };

  return S;
}
