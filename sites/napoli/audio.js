// SSC Napoli — paesaggio sonoro procedurale (Web Audio API).
// Nessun file audio: mare, vento, folla e tappeto armonico sono sintetizzati e seguono lo scroll.
// L'audio parte solo dopo un gesto (pulsante nel nav) e si sospende quando la scheda non è visibile.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

export function paesaggioSonoro(P) {
  let ctx = null, on = false, L = null, analyser = null;
  let yPrima = window.scrollY, vel = 0;
  const prima = { g: 0, E: 0, passo: -1, s: 0 };
  let primoGiro = true;                               // appena acceso: registra lo stato, non suona inneschi arretrati

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const sr = ctx.sampleRate;
    const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const filtro = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const lfo = (hz, depth, param) => { const o = ctx.createOscillator(); o.frequency.value = hz; const g = gain(depth); o.connect(g).connect(param); o.start(); return o; };

    const master = gain(0);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.3;
    analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
    master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);

    // rumore rosa (filtro di Paul Kellet), 4 secondi in stereo
    const buf = ctx.createBuffer(2, sr * 4, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
    }
    const rumore = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 3.5); return s; };

    // riverbero: risposta all'impulso generata (coda di 3 secondi, da stadio)
    const ir = ctx.createBuffer(2, sr * 3, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); }
    const rev = ctx.createConvolver(); rev.buffer = ir;
    const revOut = gain(0.55); rev.connect(revOut).connect(master);

    // mare: rumore sotto un passa-basso, con due onde lente sfasate
    const mareLp = filtro('lowpass', 350, 0.5), mareOnda = gain(0.6), mare = gain(0);
    rumore().connect(mareLp).connect(mareOnda).connect(mare).connect(master);
    lfo(0.11, 0.32, mareOnda.gain); lfo(0.071, 0.2, mareOnda.gain);

    // fumo: rombo basso mentre la camera attraversa la colonna azzurra
    const fumo = gain(0);
    rumore().connect(filtro('bandpass', 170, 0.6)).connect(fumo).connect(master);

    // scia: soffio legato alla velocità dello scroll
    const sciaBp = filtro('bandpass', 700, 0.9), scia = gain(0);
    rumore().connect(sciaBp).connect(scia); scia.connect(master); scia.connect(rev);

    // folla: cinque fasce di rumore con respiro indipendente, come voci lontane sugli spalti
    const folla = gain(0), follaLp = filtro('lowpass', 2300, 0.5);
    const sorgFolla = rumore();
    [300, 500, 760, 1120, 1650].forEach((f, i) => {
      const bp = filtro('bandpass', f, 2.1), g = gain(0.55);
      sorgFolla.connect(bp).connect(g).connect(follaLp);
      lfo(0.13 + i * 0.07 + Math.random() * 0.05, 0.3, g.gain);
      lfo(0.05 + Math.random() * 0.06, f * 0.07, bp.frequency);
    });
    follaLp.connect(folla); folla.connect(master);
    const follaRev = gain(0.35); folla.connect(follaRev).connect(rev);

    // tappeto: accordo aperto di re maggiore, oscillatori leggermente scordati sotto un passa-basso che respira
    const droneLp = filtro('lowpass', 320, 0.8), drone = gain(0);
    [[73.42, 'sawtooth', 0.2], [110, 'triangle', 0.34], [146.83, 'sawtooth', 0.14], [185, 'triangle', 0.2], [220, 'triangle', 0.12]].forEach(([f, type, v], i) => {
      [-5, 6].forEach((cent) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = cent + i; const g = gain(v * 0.5); o.connect(g).connect(droneLp); o.start(); });
    });
    droneLp.connect(drone); drone.connect(master);
    const droneRev = gain(0.5); drone.connect(droneRev).connect(rev);
    lfo(0.06, 60, droneLp.frequency);

    L = { master, rev, mare, mareLp, fumo, scia, sciaBp, folla, drone, droneLp, rumore, gain, filtro };
    return true;
  }

  /* --- suoni singoli --- */
  const colpo = () => {                     // il pallone si apre: tonfo sordo + schiocco
    const t = ctx.currentTime, o = ctx.createOscillator(), g = L.gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.28);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g); g.connect(L.master); g.connect(L.rev); o.start(t); o.stop(t + 0.8);
    const n = L.rumore(), ng = L.gain(0);
    ng.gain.setValueAtTime(0.35, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    n.connect(L.filtro('highpass', 1800)).connect(ng).connect(L.master); n.stop(t + 0.12);
  };
  const soffio = (durata = 1.1, da = 260, a = 3200, vol = 0.5) => {   // attraversamento: la maschera, il cerchio azzurro
    const t = ctx.currentTime, n = L.rumore(), bp = L.filtro('bandpass', da, 1.1), g = L.gain(0);
    bp.frequency.setValueAtTime(da, t); bp.frequency.exponentialRampToValueAtTime(a, t + durata);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + durata * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    n.connect(bp).connect(g); g.connect(L.master); g.connect(L.rev); n.stop(t + durata + 0.1);
  };
  const NOTE = [587.33, 739.99, 880, 1174.66, 1479.98, 1760];        // pentatonica di re maggiore
  const brillio = (passo) => {              // un anno si compone: grani acuti, un gradino più su a ogni scudetto
    const t = ctx.currentTime, tutte = passo >= 4;
    const scelte = tutte ? NOTE : [NOTE[passo % 6], NOTE[(passo + 2) % 6], NOTE[(passo + 4) % 6]];
    scelte.forEach((f, i) => {
      const o = ctx.createOscillator(), g = L.gain(0), t0 = t + i * (tutte ? 0.09 : 0.07);
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(tutte ? 0.07 : 0.085, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
      o.connect(g); g.connect(L.rev); const d = L.gain(0.35); g.connect(d).connect(L.master); o.start(t0); o.stop(t0 + 1.7);
    });
  };

  /* --- ogni fotogramma: lo scroll decide il missaggio --- */
  function update(dt) {
    if (!on || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, to = (param, v, k = 0.18) => param.setTargetAtTime(v, t, k);
    const g = P.golfo, s = P.stadio, b = P.pallone, m = P.palmares, f = P.saluto;
    const y = window.scrollY;
    vel = lerp(vel, clamp(Math.abs(y - yPrima) / Math.max(dt, 0.008) / 2600), 0.18); yPrima = y;

    const E = sstep(b, 0.44, 0.6) * (1 - sstep(b, 0.76, 0.9));
    const S = m * 5.6, passo = Math.min(4, Math.floor(S)), fr = S - passo;
    const cresce = m > 0.004 && m < 0.9995 ? sstep(fr, 0.55, 0.9) : 0;
    const sipario = m >= 0.9995 && f < 0.02;            // rosa e cento anni: resta solo il tappeto

    // mare: ovattato dietro la parete azzurra, si apre attraversando le lettere, sparisce nel fumo
    const aperto = sstep(g, 0.02, 0.22);
    to(L.mareLp.frequency, lerp(320, 2600, aperto), 0.12);
    to(L.mare.gain, s < 0.002 ? lerp(0.5, 0.95, aperto) * (1 - sstep(g, 0.8, 0.95)) : 0, 0.25);
    to(L.fumo.gain, sstep(g, 0.78, 0.93) * (1 - sstep(s, 0.08, 0.3)) * 0.9, 0.2);

    // folla: sale quando il fumo si dirada, si abbassa sul pallone, torna a ogni scudetto
    let folla = 0;
    if (f > 0.02) folla = 0.32 * sstep(f, 0.05, 0.5);
    else if (!sipario && s > 0.002) folla = sstep(s, 0.1, 0.45) * (1 - 0.62 * sstep(b, 0.08, 0.25)) * (1 - 0.45 * sstep(m, 0, 0.1)) + E * 0.5 + cresce * 0.4;
    to(L.folla.gain, folla * 0.8, 0.35);

    // tappeto: sempre presente, più luminoso dove la scena ha più energia
    const energia = Math.max(aperto * 0.25, sstep(s, 0.3, 0.9) * 0.35, E, m > 0.004 && !sipario ? 0.45 + cresce * 0.55 : 0, f * 0.7, sipario ? 0.12 : 0);
    to(L.droneLp.frequency, 260 + energia * 1900, 0.4);
    to(L.drone.gain, 0.26 + energia * 0.2, 0.5);

    // scia dello scroll
    to(L.scia.gain, vel * 0.5, 0.08);
    to(L.sciaBp.frequency, 500 + vel * 2400, 0.1);

    // inneschi
    const formato = m > 0.004 && m < 0.9995 && fr > 0.88 ? passo : -1;
    if (!primoGiro) {
      if (prima.g < 0.1 && g >= 0.1) soffio(1.2, 240, 3400, 0.55);               // dentro la P
      if (prima.s < 0.9 && s >= 0.9) soffio(0.9, 400, 2600, 0.4);                // il cerchio azzurro
      if (prima.E < 0.04 && E >= 0.04 && b < 0.62) colpo();                      // il pallone si apre
      if (formato !== prima.passo && formato >= 0) brillio(formato);             // un anno si compone
    }
    primoGiro = false;
    prima.g = g; prima.s = s; prima.E = E; prima.passo = formato;
  }

  async function toggle() {
    if (!ctx && !build()) return false;
    on = !on;
    const t = ctx.currentTime;
    if (on) {
      await ctx.resume();
      primoGiro = true;
      L.master.gain.cancelScheduledValues(t); L.master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.4);
    } else {
      L.master.gain.cancelScheduledValues(t); L.master.gain.setTargetAtTime(0, t, 0.12);
      setTimeout(() => { if (!on && ctx.state === 'running') ctx.suspend(); }, 700);
    }
    return on;
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  // livello d'uscita (RMS, 0-1): serve ai test, che non possono ascoltare
  const livello = () => {
    if (!analyser) return 0;
    const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d);
    let q = 0, picco = 0; for (let i = 0; i < d.length; i++) { q += d[i] * d[i]; picco = Math.max(picco, Math.abs(d[i])); }
    return { rms: Math.sqrt(q / d.length), picco };
  };

  return { toggle, update, livello, attivo: () => on };
}
