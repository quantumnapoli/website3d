// Suono del viaggio, tutto sintetizzato (Web Audio, nessun file): vento, un tappeto armonico che cambia per atto,
// note di celesta rade, campanelle. Parte solo dopo il click sulla porta.
const CHORDS = [
  [146.83, 220.0, 293.66, 329.63], // I   · Re minore (add9): il buio, l'attesa
  [174.61, 261.63, 349.23, 440.0], // II  · Fa: la luce viaggia
  [116.54, 233.08, 293.66, 440.0], // III · Si♭ maj7: lo studio, il calore
  [130.81, 261.63, 329.63, 392.0], // IV  · Do: il villaggio
  [110.0, 220.0, 261.63, 329.63], // V   · La minore: la notte sul mondo
  [146.83, 233.08, 293.66, 349.23], // Ep  · Si♭/Re: il ritorno
];
const SCALE = [587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51];

export function createSound() {
  let ac = null, master, wind, windFilter, windGain, padBus, rushGain, rushFilter;
  let pads = [];
  let on = false, currentChord = -1, nextNote = 0, act = 0, t = 0;

  const env = (g, at, peak, a, d) => { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d); };

  function noiseBuffer() {
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return b;
  }

  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp).connect(ac.destination);
    // eco lungo per celesta e campane
    const delay = ac.createDelay(2); delay.delayTime.value = 0.42;
    const fb = ac.createGain(); fb.gain.value = 0.38;
    const dl = ac.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600;
    delay.connect(dl).connect(fb).connect(delay);
    const wet = ac.createGain(); wet.gain.value = 0.35; delay.connect(wet).connect(master);
    master.fx = delay;
    // vento
    const nb = noiseBuffer();
    wind = ac.createBufferSource(); wind.buffer = nb; wind.loop = true;
    windFilter = ac.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 420; windFilter.Q.value = 0.8;
    windGain = ac.createGain(); windGain.gain.value = 0.25;
    wind.connect(windFilter).connect(windGain).connect(master);
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.09;
    const lfoG = ac.createGain(); lfoG.gain.value = 260; lfo.connect(lfoG).connect(windFilter.frequency); lfo.start();
    wind.start();
    // fruscio del volo
    const rush = ac.createBufferSource(); rush.buffer = nb; rush.loop = true; rush.playbackRate.value = 1.6;
    rushFilter = ac.createBiquadFilter(); rushFilter.type = 'highpass'; rushFilter.frequency.value = 900;
    rushGain = ac.createGain(); rushGain.gain.value = 0;
    rush.connect(rushFilter).connect(rushGain).connect(master); rush.start();
    // tappeto armonico
    padBus = ac.createBiquadFilter(); padBus.type = 'lowpass'; padBus.frequency.value = 1100; padBus.Q.value = 0.3;
    const padG = ac.createGain(); padG.gain.value = 0.16;
    padBus.connect(padG).connect(master);
    master.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.8);
  }

  function setChord(i) {
    if (!ac || i === currentChord) return;
    currentChord = i;
    const now = ac.currentTime;
    pads.forEach((p) => { p.g.gain.setTargetAtTime(0.0001, now, 1.2); p.o.forEach((o) => o.stop(now + 6)); });
    pads = CHORDS[i].map((f, k) => {
      const g = ac.createGain(); g.gain.value = 0.0001;
      const o1 = ac.createOscillator(); o1.type = k === 0 ? 'sine' : 'triangle'; o1.frequency.value = f; o1.detune.value = -6;
      const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f; o2.detune.value = 7;
      o1.connect(g); o2.connect(g); g.connect(padBus);
      o1.start(); o2.start();
      g.gain.setTargetAtTime(k === 0 ? 0.32 : 0.16, now + 0.2, 1.6);
      return { g, o: [o1, o2] };
    });
  }

  function tone(freq, { at = 0, vol = 0.18, dur = 2.6, type = 'sine', partial = 2.76 } = {}) {
    if (!ac || !on) return;
    const now = ac.currentTime + at;
    const g = ac.createGain();
    const o = ac.createOscillator(); o.type = type; o.frequency.value = freq;
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * partial;
    const g2 = ac.createGain(); g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2).connect(g);
    g.connect(master); g.connect(master.fx);
    env(g, now, vol, 0.005, dur);
    o.start(now); o2.start(now); o.stop(now + dur + 0.1); o2.stop(now + dur + 0.1);
  }

  return {
    get on() { return on; },
    set(v) {
      on = !!v;
      if (on) start();
      if (ac) master.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.6);
    },
    update(a, lt, time, rush = 0) {
      act = a; t = lt;
      if (!ac || !on) return;
      setChord(a);
      const w = a === 0 ? 0.35 - (lt > 0.6 ? 0.2 : 0) : a === 1 ? 0.18 : a === 2 ? 0.05 : a === 4 ? 0.12 : 0.22;
      windGain.gain.setTargetAtTime(w, ac.currentTime, 0.8);
      rushGain.gain.setTargetAtTime(rush * 0.12, ac.currentTime, 0.4);
      padBus.frequency.setTargetAtTime(a === 2 ? 1600 : a === 3 ? 1800 : 1000, ac.currentTime, 1.5);
      // celesta rada: più fitta al villaggio e nel volo
      if (time > nextNote) {
        const density = a === 0 && lt < 0.5 ? 0 : a === 3 || a === 4 ? 0.9 : 0.5;
        nextNote = time + (1.6 + Math.random() * 2.4) / Math.max(0.3, density);
        if (density > 0) {
          const pc = (f) => ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12;
          const chordPc = CHORDS[a].map(pc);
          const pool = SCALE.filter((f) => chordPc.includes(pc(f)));
          const f = (pool.length ? pool : SCALE)[(Math.random() * (pool.length || SCALE.length)) | 0];
          tone(f, { vol: 0.07, dur: 3.2 });
        }
      }
    },
    bell(mul = 1) { tone(880 * mul, { vol: 0.2, dur: 3.5, partial: 2.4 }); tone(1320 * mul, { at: 0.01, vol: 0.06, dur: 2, partial: 3.1 }); },
    shimmer() { [0, 0.07, 0.14, 0.21, 0.28, 0.35].forEach((at, i) => tone(SCALE[(i * 2) % SCALE.length] * 1, { at, vol: 0.08, dur: 2.4 })); },
    chime(n = 1) { [0, 0.12, 0.24].forEach((at, i) => tone(SCALE[(n * 2 + i * 2) % SCALE.length], { at, vol: 0.1, dur: 2.2 })); },
    whoosh() {
      if (!ac || !on) return;
      const now = ac.currentTime;
      rushGain.gain.cancelScheduledValues(now);
      rushGain.gain.setValueAtTime(0.0001, now); rushGain.gain.exponentialRampToValueAtTime(0.22, now + 0.4); rushGain.gain.exponentialRampToValueAtTime(0.02, now + 2);
    },
  };
}
