import { t as tx } from './i18n.js';
import { playSample } from './samples.js';
// Two Buttons — musica sintetizzata con Web Audio: nessun file da scaricare, sette basi originali e un mixer vero.
//
// Ogni base è descritta da pochi dati (tempo, accordi, pattern a 16 passi per battuta, strumenti, arrangiamento)
// e la suona un sequencer che pianifica le note poco in anticipo (look-ahead di 120 ms), così il tempo resta esatto
// anche se la pagina è impegnata.
//
// Cinque canali, come le tracce separate di un banco: Drums, Bass, Keys, Lead, Texture. Ogni canale ha volume,
// mute, solo, misuratore e mandate a eco e riverbero. Sopra c'è il master: filtro DJ (a sinistra chiude gli acuti,
// a destra chiude i bassi), eco a tempo, spazio (riverbero), volume e limiter.
//
// I ricordi della hero hanno un loro deck: tenendo premuto Massimo suona il rock, Guglielmo la house. Mentre il
// ricordo è aperto la base si abbassa; lasciando, il deck del ricordo si ferma come un nastro e la base risale.

export const CHANNELS = [
  { id: 'drums', name: tx('Batteria') },
  { id: 'bass', name: tx('Basso') },
  { id: 'harm', name: tx('Tastiere') },
  { id: 'lead', name: 'Lead' },
  { id: 'tex', name: 'Texture' },
];
const CH = CHANNELS.map((c) => c.id);

// accordi: note MIDI (n), basso (b), durata in passi da 1/16 (s)
const C = (n, b, s = 16) => ({ n, b, s });

/* ------------------------------------------------------------------ */
/* Le basi                                                             */
/* ------------------------------------------------------------------ */
// mood: soft, hard o rock (lo stesso nome dei tre caratteri dei suoni del sito)
// kit: timbro della batteria. drums: battute che si alternano; X forte, x normale, - leggero, . niente
// k cassa, s rullante, c clap, h charleston chiuso, o aperto, m rim, x crash
// arr: per ogni canale, quali blocchi da 4 battute suonano (ciclo di 8 blocchi = 32 battute)
// lvl: posizione dei fader alla partenza (0..1, 0,75 = guadagno pieno)
export const TRACKS = [
  {
    id: 'drift', name: 'Drift', genre: 'Ambient', mood: 'soft', bpm: 72, swing: 0, kit: 'soft',
    key: 57, scale: [0, 2, 3, 5, 7, 8, 10],
    prog: [C([57, 60, 64, 67, 71], 33, 32), C([53, 57, 60, 64], 29, 32), C([55, 59, 60, 64], 36, 32), C([55, 59, 62, 64], 31, 32)],
    drums: [{ k: 'x.........-.....', h: '..-...-...-...-.' }],
    bass: { inst: 'sub', pat: 'X.......-.......', len: 7 },
    harm: { inst: 'pad', pat: 'X...............', len: 15, every: 'chord' },
    lead: { inst: 'bell', pat: 'x.....x...x.....', lo: 69, hi: 88, rest: 0.35 },
    tex: 'wind',
    arr: { drums: [0, 0, 1, 1, 1, 1, 0, 1], lead: [0, 1, 1, 0, 1, 1, 1, 0] },
    lvl: { drums: 0.5, bass: 0.72, harm: 0.8, lead: 0.6, tex: 0.66 },
    send: { drums: [0.1, 0.3], bass: [0, 0.1], harm: [0.2, 0.6], lead: [0.5, 0.6], tex: [0, 0.4] },
  },
  {
    id: 'paper', name: 'Paper Rooms', genre: 'Lo-fi', mood: 'soft', bpm: 80, swing: 0.2, kit: 'lofi',
    key: 60, scale: [0, 2, 4, 5, 7, 9, 11],
    prog: [C([53, 57, 60, 64], 41), C([52, 55, 59, 62], 40), C([50, 53, 57, 60, 64], 38), C([55, 60, 62, 65], 43)],
    drums: [
      { k: 'X......x..X.....', s: '....X.......X...', h: 'x-x-x-x-x-x-x-x-' },
      { k: 'X......x..X..x..', s: '....X.......X..-', h: 'x-x-x-x-x-x-x-xx' },
    ],
    bass: { inst: 'sub', pat: 'X......x..x.....', len: 3 },
    harm: { inst: 'keys', pat: 'X.....x.......x.', len: 5 },
    lead: { inst: 'pluck', pat: 'x...x.x.....x...', lo: 67, hi: 84, rest: 0.3 },
    tex: 'vinyl',
    arr: { lead: [0, 0, 1, 1, 0, 1, 1, 1] },
    lvl: { drums: 0.66, bass: 0.72, harm: 0.74, lead: 0.56, tex: 0.7 },
    send: { drums: [0.05, 0.15], bass: [0, 0], harm: [0.15, 0.35], lead: [0.45, 0.4], tex: [0, 0] },
  },
  {
    id: 'neon', name: 'Neon Line', genre: 'Synthwave', mood: 'soft', bpm: 100, swing: 0, kit: 'gated',
    key: 62, scale: [0, 2, 3, 5, 7, 8, 10],
    prog: [C([50, 53, 57], 38), C([50, 53, 58], 34), C([48, 53, 57], 41), C([48, 52, 55], 36)],
    drums: [{ k: 'X.......X.......', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' }, { k: 'X.......X.x.....', s: '....X.......X...', h: 'x.x.x.x.x.x.x.xx' }],
    bass: { inst: 'synth', pat: 'x.x.x.x.x.x.x.x.', len: 1, oct: true },
    harm: { inst: 'pad', pat: 'X...............', len: 15, bright: 1 },
    lead: { inst: 'arp', pat: 'xxxxxxxxxxxxxxxx', lo: 62, hi: 86, arp: true },
    tex: 'tape',
    arr: { drums: [0, 1, 1, 1, 1, 1, 1, 1], lead: [1, 1, 0, 1, 1, 1, 0, 1] },
    lvl: { drums: 0.62, bass: 0.7, harm: 0.66, lead: 0.5, tex: 0.5 },
    send: { drums: [0.05, 0.35], bass: [0, 0.05], harm: [0.2, 0.5], lead: [0.55, 0.35], tex: [0, 0] },
  },
  {
    id: 'night', name: 'Night Shift', genre: 'Deep house', mood: 'hard', bpm: 122, swing: 0.06, kit: 'house',
    key: 65, scale: [0, 2, 3, 5, 7, 8, 10],
    prog: [C([56, 60, 63, 67], 41), C([56, 60, 61, 65], 37), C([55, 58, 63, 67], 39), C([55, 58, 60, 63], 36)],
    drums: [
      { k: 'X...X...X...X...', c: '....X.......X...', o: '..x...x...x...x.', h: '-.-.-.-.-.-.-.-.' },
      { k: 'X...X...X...X...', c: '....X.......X..-', o: '..x...x...x...x.', h: '-.-.-.-.-.---.-.' },
    ],
    bass: { inst: 'house', pat: '..X..x.X..X...x.', len: 1 },
    harm: { inst: 'stab', pat: '..X.....X..x....', len: 1 },
    lead: { inst: 'pluck', pat: 'x..x..x.x..x..x.', lo: 72, hi: 89, rest: 0.25 },
    tex: 'air', riser: true,
    arr: { lead: [0, 1, 1, 1, 0, 1, 1, 1], harm: [1, 1, 1, 1, 1, 1, 1, 1] },
    lvl: { drums: 0.74, bass: 0.74, harm: 0.64, lead: 0.5, tex: 0.5 },
    send: { drums: [0, 0.12], bass: [0, 0], harm: [0.5, 0.35], lead: [0.55, 0.3], tex: [0, 0.3] },
  },
  {
    id: 'pulse', name: 'Pulse', genre: 'Techno', mood: 'hard', bpm: 128, swing: 0, kit: 'techno',
    key: 64, scale: [0, 1, 3, 5, 7, 8, 10],
    prog: [C([52, 55, 59], 28, 64), C([50, 55, 59], 31, 32), C([52, 55, 60], 33, 32)],
    drums: [
      { k: 'X...X...X...X...', o: '..x...x...x...x.', h: '-x-x-x-x-x-x-x-x', m: '...x..x....x..x.' },
      { k: 'X...X...X...X...', o: '..x...x...x...x.', h: '-x-x-x-x-x-x-x-x', c: '....x.......x...', m: '...x..x....x....' },
    ],
    bass: { inst: 'acid', pat: 'xX.xx.xXx.x.Xx.x', len: 1, acid: [0, 12, 0, 3, 0, 15, 7, 0, 12, 0, 10, 0, 0, 7, 12, 3] },
    harm: { inst: 'stab', pat: '......x.........', len: 1 },
    lead: { inst: 'bell', pat: 'x.......x..x....', lo: 76, hi: 91, rest: 0.4 },
    tex: 'riser', riser: true,
    arr: { harm: [0, 1, 1, 0, 1, 1, 1, 1], lead: [0, 0, 1, 1, 0, 0, 1, 1] },
    lvl: { drums: 0.78, bass: 0.7, harm: 0.56, lead: 0.42, tex: 0.5 },
    send: { drums: [0, 0.08], bass: [0.15, 0.05], harm: [0.6, 0.4], lead: [0.6, 0.5], tex: [0, 0.3] },
  },
  {
    id: 'static', name: 'Static', genre: 'Garage rock', mood: 'rock', bpm: 140, swing: 0, kit: 'rock',
    key: 64, scale: [0, 3, 5, 7, 10],
    prog: [C([40, 47, 52], 28, 8), C([43, 50, 55], 31, 4), C([45, 52, 57], 33, 4), C([40, 47, 52], 28, 8), C([48, 55, 60], 36, 4), C([50, 57, 62], 38, 4)],
    drums: [
      { k: 'X.....x.X.x.....', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
      { k: 'X.....x.X.x...x.', s: '....X.......X.x.', h: 'x.x.x.x.x.x.x.x.' },
    ],
    bass: { inst: 'rock', pat: 'x.x.x.x.x.x.x.x.', len: 1 },
    harm: { inst: 'power', pat: 'X.x.x.x.X.x.x.x.', len: 1 },
    lead: { inst: 'gtr', pat: 'x.....x...x.x...', lo: 64, hi: 83, rest: 0.25 },
    tex: 'amp', crash: true,
    arr: { lead: [0, 0, 1, 1, 0, 1, 1, 1] },
    lvl: { drums: 0.78, bass: 0.72, harm: 0.7, lead: 0.58, tex: 0.4 },
    send: { drums: [0, 0.2], bass: [0, 0], harm: [0.05, 0.2], lead: [0.35, 0.35], tex: [0, 0] },
  },
  {
    id: 'burn', name: 'Slow Burn', genre: 'Stoner rock', mood: 'rock', bpm: 92, swing: 0.08, kit: 'rock',
    key: 62, scale: [0, 3, 5, 7, 10],
    prog: [C([38, 45, 50], 26, 16), C([41, 48, 53], 29, 8), C([43, 50, 55], 31, 8), C([38, 45, 50], 26, 16), C([36, 43, 48], 24, 8), C([41, 48, 53], 29, 8)],
    drums: [
      { k: 'X.......X.x.....', s: '........X.......', h: 'x.x.x.x.x.x.x.x.' },
      { k: 'X.......X.x...x.', s: '........X.....x.', h: 'x.x.x.x.x.x.x.xx' },
    ],
    bass: { inst: 'rock', pat: 'X.......X.x.....', len: 6 },
    harm: { inst: 'power', pat: 'X.......X.......', len: 7 },
    lead: { inst: 'gtr', pat: 'x.....x...x.x...', lo: 62, hi: 81, rest: 0.3 },
    tex: 'amp', crash: true,
    arr: { lead: [0, 1, 1, 1, 0, 1, 1, 1] },
    lvl: { drums: 0.76, bass: 0.74, harm: 0.72, lead: 0.58, tex: 0.42 },
    send: { drums: [0, 0.3], bass: [0, 0], harm: [0.05, 0.3], lead: [0.4, 0.45], tex: [0, 0] },
  },
];
export const MEMORY = ['static', 'night']; // Massimo, Guglielmo
const byId = (id) => TRACKS.find((t) => t.id === id) || TRACKS[0];

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const VEL = { X: 1, x: 0.7, '-': 0.35 };

// numeri pseudocasuali ripetibili: la stessa frase torna uguale, come un motivo
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
}
const hashStr = (str) => [...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

/* ------------------------------------------------------------------ */
/* Motore                                                              */
/* ------------------------------------------------------------------ */
export function createMusic({ sfx, isMobile = false }) {
  const KEY = '2buttons-music';
  const pref = (() => { try { return { on: true, track: 'drift', vol: 0.62, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { on: true, track: 'drift', vol: 0.62 }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ on: pref.on, track: pref.track, vol: pref.vol })); } catch { /* niente storage */ } };

  let ctx = null, E = null; // E: nodi del master
  let base = null, deckB = null, mem = null, timer = 0;
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f(api.state()));
  // stato del banco (sopravvive al cambio di base): fader, mute, solo, effetti master
  const desk = {
    fader: Object.fromEntries(CH.map((c) => [c, 0.75])),
    mute: Object.fromEntries(CH.map((c) => [c, false])),
    solo: Object.fromEntries(CH.map((c) => [c, false])),
    filter: 0, echo: 0.5, space: 0.5, vol: pref.vol,
    low: 0, high: 0, // equalizzatore del master (loft): bassi e alti, -1..1 = -12..+12 dB
    cross: 0, volA: 0.8, volB: 0.8, // console del loft: crossfader (0 = deck A, 1 = deck B) e fader dei due canali
    // per ogni deck della console: guadagno, equalizzatore a tre bande, filtro (-1 passa-basso … +1 passa-alto)
    // e pitch (-1..1 = -16..+16 %). Restano anche quando si cambia disco.
    decks: [0, 1].map(() => ({ gain: 0, hi: 0, mid: 0, lo: 0, filter: 0, rate: 0 })),
    fx: { echo: false, wash: false }, // pad degli effetti al centro del mixer (agganciati)
  };
  const PITCH = 0.16;
  const rateOf = (d) => (d && d.slot != null ? 1 + desk.decks[d.slot].rate * PITCH : 1);
  const bpmOf = (d) => d.track.bpm * rateOf(d);

  /* ---------- nodi di servizio ---------- */
  const curves = {};
  function curve(kind) {
    if (curves[kind]) return curves[kind];
    const n = 2048, c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      c[i] = kind === 'hard' ? Math.tanh(x * 14) * 0.8 : kind === 'warm' ? Math.tanh(x * 3) : Math.tanh(x * 2) * 1.1;
    }
    return (curves[kind] = c);
  }
  let noiseBuf = null, crackBuf = null;
  function noiseSrc(loop = false) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = loop;
    if (!loop) s.loopStart = 0;
    return s;
  }
  function impulse(sec = 3.2, decay = 2.4) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const pan = (p) => { if (!ctx.createStereoPanner) return gain(1); const s = ctx.createStereoPanner(); s.pan.value = p; return s; };

  function init() {
    if (E) return true;
    const b = sfx.bus && sfx.bus();
    if (!b) return false;
    ctx = b.ctx;
    E = {};
    // master: somma → filtro DJ (passa-basso e passa-alto in serie) → volume → limiter → uscita del sito
    E.mix = gain(1);
    E.lp = filt('lowpass', 20000, 0.9); E.hp = filt('highpass', 10, 0.9);
    E.vol = gain(0);
    E.lim = ctx.createDynamicsCompressor();
    E.lim.threshold.value = -9; E.lim.knee.value = 4; E.lim.ratio.value = 12; E.lim.attack.value = 0.003; E.lim.release.value = 0.18;
    E.an = ctx.createAnalyser(); E.an.fftSize = isMobile ? 512 : 1024; E.an.smoothingTimeConstant = 0.78;
    // equalizzatore a due bande (bassi e alti) prima del filtro DJ
    E.lo = filt('lowshelf', 180, 0.7); E.hi = filt('highshelf', 4200, 0.7);
    E.gate = gain(1);
    E.mix.connect(E.lo).connect(E.hi).connect(E.lp).connect(E.hp).connect(E.gate).connect(E.vol).connect(E.lim).connect(E.an).connect(b.out);
    // campionatore della console: entra dopo il filtro, sente solo volume e limiter
    E.samp = gain(0.9); E.samp.connect(E.vol);
    // riverbero (spazio), unico per tutti
    E.verb = ctx.createConvolver(); E.verb.buffer = impulse();
    E.verbIn = gain(1); E.verbRet = gain(0.5);
    E.verbIn.connect(E.verb).connect(E.verbRet).connect(E.mix);
    applyMaster(true);
    return true;
  }

  // eco a tempo (puntato di croma), con ritorno filtrato
  function makeEcho(bpm) {
    const inp = gain(1), d = ctx.createDelay(2), fb = gain(0.38), lp = filt('lowpass', 2600), ret = gain(0.5);
    d.delayTime.value = (60 / bpm) * 0.75;
    inp.connect(d); d.connect(lp).connect(fb).connect(d); d.connect(ret);
    return { inp, d, fb, ret };
  }

  // canali di un deck: in → livello → fader → mute/solo → misuratore → uscita; mandate post-fader a eco e spazio
  function makeStrips(dest, echo, track) {
    const strips = {};
    CH.forEach((id) => {
      const s = { id };
      s.in = gain(1); s.fader = gain(1); s.ms = gain(1);
      s.an = ctx.createAnalyser(); s.an.fftSize = 256; s.buf = new Float32Array(256);
      s.eSend = gain(track.send[id][0]); s.vSend = gain(track.send[id][1]);
      s.in.connect(s.fader).connect(s.ms).connect(s.an).connect(dest);
      s.ms.connect(s.eSend).connect(echo.inp); s.ms.connect(s.vSend).connect(E.verbIn);
      strips[id] = s;
    });
    return strips;
  }

  /* ---------- strumenti ---------- */
  // ogni voce si crea, suona e si spegne da sola: il garbage collector pulisce i nodi fermati
  function envGain(t, a, peak, dur, rel) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(0, t + Math.max(a, dur), rel / 4);
    return g;
  }
  const stopAt = (nodes, t0, t1) => nodes.forEach((n) => { n.start(t0); n.stop(t1); });

  const KIT = {
    soft: { k: [95, 42, 0.06, 0.4, 0, 0], s: 'brush', h: [7000, 0.03, 0.12] },
    lofi: { k: [115, 46, 0.05, 0.32, 0.06, 0], s: 'lofi', h: [6500, 0.035, 0.18] },
    gated: { k: [130, 44, 0.04, 0.38, 0.12, 0], s: 'gated', h: [8000, 0.03, 0.16] },
    house: { k: [150, 47, 0.035, 0.42, 0.25, 0], s: 'clap', h: [8500, 0.035, 0.2] },
    techno: { k: [170, 41, 0.05, 0.62, 0.3, 1], s: 'clap', h: [9000, 0.03, 0.22] },
    rock: { k: [120, 52, 0.03, 0.3, 0.55, 0], s: 'rock', h: [6000, 0.06, 0.24] },
  };
  function kick(dst, t, v, kit) {
    const [f0, f1, pd, dec, click, drive] = KIT[kit].k;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + pd * 3);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.95 * v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.01, dec / 4);
    let node = o.connect(g);
    if (drive) { const ws = ctx.createWaveShaper(); ws.curve = curve('warm'); node = node.connect(ws); const tg = gain(0.8); node = node.connect(tg); }
    node.connect(dst);
    o.start(t); o.stop(t + dec * 1.6 + 0.05);
    if (click) {
      const n = noiseSrc(); const hp = filt('highpass', kit === 'rock' ? 2500 : 4000); const cg = envGain(t, 0.001, click * v * 0.5, 0.004, 0.012);
      n.connect(hp).connect(cg).connect(dst); n.start(t); n.stop(t + 0.05);
    }
  }
  function snare(dst, t, v, kit, verb) {
    const type = KIT[kit].s;
    if (type === 'clap') return clap(dst, t, v);
    const n = noiseSrc();
    const cfg = { brush: ['lowpass', 4200, 0.6, 0.012, 0.2, 0.22], lofi: ['bandpass', 2300, 0.7, 0.002, 0.07, 0.42], gated: ['highpass', 1400, 0.5, 0.002, 0.24, 0.5], rock: ['highpass', 1100, 0.6, 0.001, 0.12, 0.62] }[type];
    const f = filt(cfg[0], cfg[1], cfg[2]);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cfg[5] * v, t + cfg[3]);
    if (type === 'gated') { g.gain.setValueAtTime(cfg[5] * v * 0.8, t + 0.2); g.gain.linearRampToValueAtTime(0, t + 0.23); }
    else g.gain.setTargetAtTime(0, t + cfg[3] + cfg[4] * 0.3, cfg[4] / 3);
    n.connect(f).connect(g).connect(dst);
    if (verb && type !== 'brush') { const vg = gain(type === 'gated' ? 0.7 : 0.25); g.connect(vg).connect(verb); }
    n.start(t); n.stop(t + 0.5);
    if (type !== 'brush') {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(type === 'rock' ? 200 : 190, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
      const og = envGain(t, 0.001, (type === 'rock' ? 0.45 : 0.28) * v, 0.01, 0.09);
      o.connect(og).connect(dst); o.start(t); o.stop(t + 0.3);
    }
  }
  function clap(dst, t, v) {
    const n = noiseSrc(); const bp = filt('bandpass', 1250, 1.1);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    [0, 0.011, 0.022].forEach((d) => { g.gain.setValueAtTime(0.55 * v, t + d); g.gain.setTargetAtTime(0, t + d + 0.001, 0.003); });
    g.gain.setValueAtTime(0.5 * v, t + 0.033); g.gain.setTargetAtTime(0, t + 0.034, 0.05);
    n.connect(bp).connect(g).connect(dst); n.start(t); n.stop(t + 0.4);
  }
  function hat(dst, t, v, kit, open) {
    const [f, dc, pk] = KIT[kit].h;
    const n = noiseSrc(); const hp = filt('highpass', f); const bp = filt('bandpass', f * 1.3, 0.8);
    const dur = open ? dc * 7 : dc;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk * v, t + 0.001); g.gain.setTargetAtTime(0, t + 0.002, dur / 3);
    n.connect(hp).connect(bp).connect(g).connect(dst); n.start(t); n.stop(t + dur * 2 + 0.05);
  }
  function rim(dst, t, v) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1750;
    const g = envGain(t, 0.001, 0.2 * v, 0.004, 0.025); o.connect(g).connect(dst); o.start(t); o.stop(t + 0.08);
  }
  function crash(dst, t, v, verb) {
    const n = noiseSrc(true); const hp = filt('highpass', 4200); const bp = filt('bandpass', 7500, 0.4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.01, 0.45);
    n.connect(hp).connect(bp).connect(g).connect(dst); if (verb) g.connect(gain(0.3)).connect(verb);
    n.start(t); n.stop(t + 2.6);
  }

  function bass(dst, t, m, dur, v, inst, slideFrom) {
    const f = mtof(m), nodes = [];
    if (inst === 'sub') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2;
      const g = envGain(t, 0.02, 0.55 * v, dur, 0.18), g2 = gain(0.12);
      o.connect(g); o2.connect(g2).connect(g); g.connect(dst); stopAt([o, o2], t, t + dur + 0.4);
      return;
    }
    const o = ctx.createOscillator(); o.type = 'sawtooth'; nodes.push(o);
    if (slideFrom) { o.frequency.setValueAtTime(mtof(slideFrom), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); } else o.frequency.value = f;
    let lp, peak = 0.32 * v, rel = 0.08;
    if (inst === 'house') {
      const sq = ctx.createOscillator(); sq.type = 'square'; sq.frequency.value = f / 2; const sg = gain(0.5); sq.connect(sg); nodes.push(sq);
      lp = filt('lowpass', 200, 5); lp.frequency.setValueAtTime(1500 * v + 300, t); lp.frequency.setTargetAtTime(220, t + 0.005, 0.05);
      sg.connect(lp); peak = 0.42 * v;
    } else if (inst === 'synth') {
      lp = filt('lowpass', 500, 2.5); lp.frequency.setValueAtTime(1600, t); lp.frequency.setTargetAtTime(420, t + 0.004, 0.06); peak = 0.3 * v;
    } else if (inst === 'acid') {
      lp = filt('lowpass', 260, 14); const acc = v > 0.9 ? 1 : 0.45;
      lp.frequency.setValueAtTime(300 + 2600 * acc, t); lp.frequency.setTargetAtTime(260, t + 0.005, 0.07 + acc * 0.06);
      peak = 0.22 * (0.7 + acc * 0.5); rel = 0.05;
    } else { // rock: plettro e saturazione
      const sq = ctx.createOscillator(); sq.type = 'square'; sq.frequency.value = f; const sg = gain(0.35); sq.connect(sg); nodes.push(sq);
      const ws = ctx.createWaveShaper(); ws.curve = curve('warm');
      lp = filt('lowpass', 1100, 0.8); sg.connect(ws);
      o.connect(ws); ws.connect(lp); peak = 0.3 * v;
      const g = envGain(t, 0.004, peak, dur, 0.06); lp.connect(g).connect(dst);
      stopAt(nodes, t, t + dur + 0.3);
      return;
    }
    o.connect(lp);
    const g = envGain(t, 0.004, peak, dur, rel); lp.connect(g).connect(dst);
    stopAt(nodes, t, t + dur + 0.4);
  }

  function harm(dst, t, notes, dur, v, inst, opt = {}) {
    if (inst === 'pad') {
      const lp = filt('lowpass', opt.bright ? 2200 : 1200, 0.6);
      lp.frequency.setValueAtTime(lp.frequency.value * 0.5, t); lp.frequency.linearRampToValueAtTime(lp.frequency.value, t + dur * 0.6);
      const g = envGain(t, Math.min(1.2, dur * 0.3), 0.06 * v, dur, 1.6);
      lp.connect(g).connect(dst);
      const os = [];
      notes.forEach((m) => [-7, 7].forEach((det) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; o.connect(lp); os.push(o);
      }));
      stopAt(os, t, t + dur + 3);
      return;
    }
    if (inst === 'keys') {
      // piano elettrico: portante e modulante (FM), accordo arpeggiato appena, oscillazione del nastro
      notes.forEach((m, k) => {
        const tt = t + k * 0.014, f = mtof(m);
        const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = f; car.detune.value = Math.sin(tt * 1.7) * 9;
        const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = f;
        const mg = ctx.createGain(); mg.gain.setValueAtTime(f * 1.2, tt); mg.gain.setTargetAtTime(f * 0.15, tt, 0.12);
        mod.connect(mg).connect(car.frequency);
        const g = envGain(tt, 0.004, 0.07 * v, dur, 0.5); g.gain.setTargetAtTime(0.035 * v, tt + 0.01, 0.4);
        car.connect(g).connect(dst); stopAt([car, mod], tt, tt + dur + 1);
      });
      return;
    }
    if (inst === 'stab') {
      const lp = filt('lowpass', 600, 3); lp.frequency.setValueAtTime(3600, t); lp.frequency.setTargetAtTime(500, t + 0.004, 0.06);
      const g = envGain(t, 0.003, 0.09 * v, Math.min(dur, 0.12), 0.1); lp.connect(g).connect(dst);
      const os = notes.map((m) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.connect(lp); return o; });
      stopAt(os, t, t + 0.6);
      return;
    }
    // power chord: due seghe per nota, distorsione forte, cassa da chitarra (passa-alto e passa-basso)
    const open = v > 0.9;
    const pre = gain(0.9), ws = ctx.createWaveShaper(); ws.curve = curve('hard');
    const hp = filt('highpass', 90), pk = filt('peaking', 700, 1); pk.gain.value = open ? 2 : -4;
    const lp = filt('lowpass', open ? 3400 : 1200, 0.9);
    const len = open ? dur : Math.min(dur, 0.1);
    const g = envGain(t, 0.003, (open ? 0.13 : 0.1) * v, len, open ? 0.2 : 0.05);
    pre.connect(ws).connect(hp).connect(pk).connect(lp).connect(g).connect(dst);
    const os = [];
    notes.forEach((m) => [-9, 9].forEach((det) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; o.connect(pre); os.push(o); }));
    stopAt(os, t, t + len + 0.6);
  }

  function lead(dst, t, m, dur, v, inst) {
    const f = mtof(m);
    if (inst === 'bell') {
      const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = f;
      const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = f * 3.5;
      const mg = ctx.createGain(); mg.gain.setValueAtTime(f * 2, t); mg.gain.setTargetAtTime(0, t, 0.4);
      mod.connect(mg).connect(car.frequency);
      const g = envGain(t, 0.002, 0.07 * v, 0.01, 1.6); car.connect(g).connect(dst); stopAt([car, mod], t, t + 2.4);
      return;
    }
    if (inst === 'gtr') {
      const os = [-6, 6].map((det) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = det; return o; });
      const bend = Math.random() < 0.35;
      os.forEach((o) => { if (bend) { o.frequency.setValueAtTime(f * 0.8909, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); } else o.frequency.value = f; });
      const vib = ctx.createOscillator(); vib.frequency.value = 5.6; const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(22, t + Math.max(0.15, dur));
      vib.connect(vg); os.forEach((o) => vg.connect(o.detune));
      const pre = gain(1), ws = ctx.createWaveShaper(); ws.curve = curve('hard'); const lp = filt('lowpass', 2900, 0.9), hp = filt('highpass', 180);
      const g = envGain(t, 0.004, 0.085 * v, dur, 0.18);
      os.forEach((o) => o.connect(pre)); pre.connect(ws).connect(hp).connect(lp).connect(g).connect(dst);
      stopAt([...os, vib], t, t + dur + 0.8);
      return;
    }
    const o = ctx.createOscillator(); o.type = inst === 'arp' ? 'square' : 'triangle'; o.frequency.value = f;
    const lp = filt('lowpass', 900, inst === 'arp' ? 2 : 1); lp.frequency.setValueAtTime(inst === 'arp' ? 2600 : 4200, t); lp.frequency.setTargetAtTime(inst === 'arp' ? 900 : 700, t + 0.004, 0.07);
    const g = envGain(t, 0.002, (inst === 'arp' ? 0.045 : 0.08) * v, inst === 'arp' ? 0.03 : 0.02, inst === 'arp' ? 0.08 : 0.3);
    o.connect(lp).connect(g).connect(dst); stopAt([o], t, t + 1.4);
  }

  // texture continua: vento, vinile, nastro, aria, ronzio dell'amplificatore
  function texture(dst, kind) {
    const nodes = [], out = gain(1);
    out.connect(dst);
    const t = ctx.currentTime;
    if (kind === 'wind' || kind === 'air') {
      const n = noiseSrc(true); const bp = filt(kind === 'air' ? 'highpass' : 'bandpass', kind === 'air' ? 5200 : 650, 0.8);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = gain(kind === 'air' ? 1500 : 420); lfo.connect(lg).connect(bp.frequency);
      const g = gain(kind === 'air' ? 0.05 : 0.09); n.connect(bp).connect(g).connect(out); nodes.push(n, lfo);
    } else if (kind === 'vinyl') {
      if (!crackBuf) {
        const len = ctx.sampleRate * 3; crackBuf = ctx.createBuffer(1, len, ctx.sampleRate); const d = crackBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() < 0.0011 ? (Math.random() * 2 - 1) * (0.4 + Math.random() * 0.6) : (Math.random() * 2 - 1) * 0.014;
      }
      const s = ctx.createBufferSource(); s.buffer = crackBuf; s.loop = true;
      const hp = filt('highpass', 700); const g = gain(0.45); s.connect(hp).connect(g).connect(out); nodes.push(s);
    } else if (kind === 'tape') {
      const n = noiseSrc(true); const lp = filt('lowpass', 7000); const hp = filt('highpass', 1800); const g = gain(0.025);
      n.connect(hp).connect(lp).connect(g).connect(out); nodes.push(n);
    } else if (kind === 'amp') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 60; const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 120;
      const g = gain(0.03), g2 = gain(0.012); o.connect(g).connect(out); o2.connect(g2).connect(out);
      const n = noiseSrc(true); const hp = filt('highpass', 3000); const ng = gain(0.018); n.connect(hp).connect(ng).connect(out);
      nodes.push(o, o2, n);
    } else if (kind === 'riser') {
      const n = noiseSrc(true); const hp = filt('highpass', 6000); const g = gain(0.012); n.connect(hp).connect(g).connect(out); nodes.push(n);
    }
    nodes.forEach((n) => n.start(t));
    return { stop(at) { nodes.forEach((n) => { try { n.stop(at); } catch { /* già fermo */ } }); } };
  }
  function riser(dst, t, dur) {
    const n = noiseSrc(true); const bp = filt('bandpass', 300, 2);
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(7000, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    n.connect(bp).connect(g).connect(dst); n.start(t); n.stop(t + dur + 0.05);
  }

  /* ---------- deck: una base che suona ---------- */
  function makeDeck(track, { main = false, startBar = 0, slot = null } = {}) {
    const d = { track, main, slot, step: startBar * 16, next: 0, out: gain(0), beatCbs: [], stepCbs: [] };
    d.lp = filt('lowpass', 20000, 0.7);
    // canale della console: guadagno → bassi, medi, alti → filtro passa-basso e passa-alto → nastro → mano sul disco
    d.trim = gain(1);
    d.eqLo = filt('lowshelf', 120, 0.7); d.eqMid = filt('peaking', 1000, 0.8); d.eqHi = filt('highshelf', 6000, 0.7);
    d.fLp = filt('lowpass', 20000, 0.8); d.fHp = filt('highpass', 10, 0.8);
    d.hold = gain(1);
    // d.xf: livello del deck nella console (crossfader e fader di canale); il valore giusto lo mette applyDecks()
    d.xf = gain(1);
    d.out.connect(d.trim).connect(d.eqLo).connect(d.eqMid).connect(d.eqHi).connect(d.fLp).connect(d.fHp).connect(d.lp).connect(d.hold).connect(d.xf).connect(E.mix);
    d.echo = makeEcho(track.bpm * rateOf(d)); d.echo.ret.connect(d.xf);
    d.strips = makeStrips(d.out, d.echo, track);
    d.tex = track.tex ? texture(d.strips.tex.in, track.tex) : null;
    d.lastLead = track.lead ? Math.round((track.lead.lo + track.lead.hi) / 2) : 72;
    d.lastBass = 0;
    d.chordAt = (stepAbs) => {
      const tot = track.prog.reduce((a, c) => a + c.s, 0);
      let p = ((stepAbs % tot) + tot) % tot;
      for (let i = 0; i < track.prog.length; i++) { const c = track.prog[i]; if (p < c.s) return { c, start: p === 0, i }; p -= c.s; }
      return { c: track.prog[0], start: false, i: 0 };
    };
    return d;
  }

  const dur16 = (bpm) => 60 / bpm / 4;
  function on(track, ch, bar) {
    const a = track.arr && track.arr[ch];
    return !a || !!a[Math.floor(bar / 4) % a.length];
  }

  function schedule(d, stepAbs, t) {
    const tr = d.track, sd = dur16(bpmOf(d)), s = stepAbs % 16, bar = Math.floor(stepAbs / 16);
    const tt = t + (s % 2 ? tr.swing * sd : 0);
    const S = d.strips, verb = E.verbIn;
    const { c: ch, start } = d.chordAt(stepAbs);
    // batteria
    if (on(tr, 'drums', bar)) {
      const pat = tr.drums[bar % tr.drums.length];
      const fill = tr.kit !== 'soft' && bar % 8 === 7 && s >= 12;
      for (const k in pat) {
        const v = VEL[pat[k][s]];
        if (!v) continue;
        if (k === 'k') kick(S.drums.in, tt, v, tr.kit);
        else if (k === 's' && !fill) snare(S.drums.in, tt, v, tr.kit, verb);
        else if (k === 'c' && !fill) clap(S.drums.in, tt, v);
        else if (k === 'h') hat(S.drums.in, tt, v, tr.kit, false);
        else if (k === 'o') hat(S.drums.in, tt, v, tr.kit, true);
        else if (k === 'm') rim(S.drums.in, tt, v);
      }
      if (fill) snare(S.drums.in, tt, 0.4 + (s - 12) * 0.18, tr.kit === 'house' || tr.kit === 'techno' ? 'lofi' : tr.kit, verb);
      if (tr.crash && s === 0 && bar % 4 === 0) crash(S.drums.in, tt, 0.9, verb);
    }
    // basso
    if (tr.bass && on(tr, 'bass', bar)) {
      const v = VEL[tr.bass.pat[s]];
      if (v) {
        let m = ch.b;
        if (tr.bass.oct && s % 4 === 2) m += 12;
        let slide = 0;
        if (tr.bass.acid) { m = ch.b + 12 + tr.bass.acid[s]; if (d.lastBass && Math.random() < 0.2) slide = d.lastBass; }
        bass(S.bass.in, tt, m, sd * (tr.bass.len || 1) * 0.95, v, tr.bass.inst, slide);
        d.lastBass = m;
      }
    }
    // armonia
    if (tr.harm && on(tr, 'harm', bar)) {
      const h = tr.harm;
      const hit = h.every === 'chord' ? start : VEL[h.pat[s]];
      if (hit) harm(S.harm.in, tt, ch.n, h.every === 'chord' ? sd * ch.s : sd * (h.len || 1), h.every === 'chord' ? 1 : VEL[h.pat[s]], h.inst, { bright: h.bright });
    }
    // melodia: motivo generato e ripetuto ogni 4 battute; sui tempi forti preferisce le note dell'accordo
    if (tr.lead && on(tr, 'lead', bar) && tr.lead.pat[s] !== '.') {
      const L = tr.lead;
      if (L.arp) {
        const pool = [];
        for (let o = 0; o < 3; o++) ch.n.forEach((m) => { const x = m + 12 * o; if (x >= L.lo && x <= L.hi) pool.push(x); });
        pool.sort((a, b) => a - b);
        const k = s % (pool.length * 2 - 2 || 1);
        const idx = k < pool.length ? k : pool.length * 2 - 2 - k;
        lead(S.lead.in, tt, pool[idx] || L.lo, sd * 0.9, s % 4 === 0 ? 1 : 0.7, L.inst);
      } else {
        const r = rng(hashStr(tr.id) + (bar % 4) * 977 + s * 131 + d.chordAt(stepAbs).i * 7919);
        if (r() >= (L.rest || 0)) {
          const strong = s % 4 === 0;
          const cand = [];
          for (let m = L.lo; m <= L.hi; m++) {
            const pc = ((m - tr.key) % 12 + 12) % 12;
            const inChord = ch.n.some((x) => (x - m) % 12 === 0);
            if (strong ? inChord : tr.scale.includes(pc)) cand.push(m);
          }
          cand.sort((a, b) => Math.abs(a - d.lastLead) - Math.abs(b - d.lastLead));
          const m = cand[Math.min(cand.length - 1, Math.floor(r() * Math.min(4, cand.length)))] || L.lo;
          d.lastLead = m;
          lead(S.lead.in, tt, m, sd * (tr.lead.inst === 'gtr' ? 3 : 1.5), strong ? 1 : 0.75, L.inst);
        }
      }
    }
    // salita di rumore prima del cambio di blocco
    if (tr.riser && s === 0 && bar % 8 === 7) riser(S.tex.in, tt, sd * 16);
    // avvisi per la grafica: ogni passo e ogni movimento, al momento giusto
    const delay = Math.max(0, (t - ctx.currentTime) * 1000);
    if (d.stepCbs.length) setTimeout(() => d.stepCbs.forEach((f) => f(s, bar)), delay);
    if (s % 4 === 0 && d.beatCbs.length) setTimeout(() => d.beatCbs.forEach((f) => f(s / 4 + (bar % 4) * 4, sd * 4, bar)), delay);
  }

  function loop() {
    if (!ctx) return;
    const horizon = ctx.currentTime + 0.12;
    [base, deckB, mem].forEach((d) => {
      if (!d || d.stopped) return;
      while (d.next < horizon) {
        schedule(d, d.step, d.next);
        d.next += dur16(bpmOf(d)); d.step++;
      }
    });
  }
  function ensureLoop() { if (!timer) timer = setInterval(loop, 25); }

  function startDeck(d, fade) {
    const t = ctx.currentTime;
    d.next = t + 0.06;
    d.out.gain.cancelScheduledValues(t); d.out.gain.setValueAtTime(0.0001, t);
    d.out.gain.exponentialRampToValueAtTime(1, t + Math.max(0.05, fade));
    ensureLoop(); loop();
  }
  function stopDeck(d, fade = 0.8, tape = false) {
    if (!d || d.stopped) return;
    const t = ctx.currentTime;
    d.out.gain.cancelScheduledValues(t); d.out.gain.setValueAtTime(Math.max(0.0001, d.out.gain.value), t);
    d.out.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    if (tape) { d.lp.frequency.setValueAtTime(12000, t); d.lp.frequency.exponentialRampToValueAtTime(140, t + fade); }
    // le note già pianificate si spengono con il deck; il sequencer si ferma subito dopo
    setTimeout(() => {
      d.stopped = true;
      d.tex && d.tex.stop(ctx.currentTime);
      try { d.out.disconnect(); d.echo.ret.disconnect(); } catch { /* già scollegato */ }
    }, fade * 1000 + 80);
    d.stopped = 'stopping';
  }

  /* ---------- banco: fader, mute, solo, master ---------- */
  const faderGain = (v) => (v <= 0.001 ? 0 : (v / 0.75) ** 2);
  function applyStrips(d, smooth = 0.05) {
    if (!d) return;
    const anySolo = CH.some((c) => desk.solo[c]);
    const t = ctx.currentTime;
    CH.forEach((c) => {
      const s = d.strips[c];
      s.fader.gain.setTargetAtTime(faderGain(desk.fader[c]), t, smooth);
      s.ms.gain.setTargetAtTime(desk.mute[c] || (anySolo && !desk.solo[c]) ? 0 : 1, t, 0.02);
    });
  }
  function applyMaster(now = false) {
    if (!E) return;
    const t = ctx.currentTime, k = now ? 0.001 : 0.04;
    const f = desk.filter; // -1..1
    E.lp.frequency.setTargetAtTime(f < 0 ? 20000 * Math.pow(0.006, -f) : 20000, t, k);
    E.hp.frequency.setTargetAtTime(f > 0 ? 10 * Math.pow(600, f) : 10, t, k);
    E.lp.Q.value = E.hp.Q.value = 0.9 + Math.abs(f) * 5;
    const space = desk.fx.wash ? 1 : desk.space, echo = desk.fx.echo ? 0.92 : desk.echo;
    E.verbRet.gain.setTargetAtTime(space * 1.1 + (desk.fx.wash ? 0.6 : 0), t, k);
    E.lo.gain.setTargetAtTime(desk.low * 12, t, k);
    E.hi.gain.setTargetAtTime(desk.high * 12, t, k);
    [base, deckB].forEach((d) => {
      if (!d || d.stopped) return;
      d.echo.ret.gain.setTargetAtTime(echo, t, k); d.echo.fb.gain.setTargetAtTime(0.2 + echo * (desk.fx.echo ? 0.5 : 0.4), t, k);
      if (desk.fx.echo !== d.echoFx) { d.echoFx = desk.fx.echo; CH.forEach((c) => d.strips[c].eSend.gain.setTargetAtTime(d.track.send[c][0] + (desk.fx.echo ? 0.45 : 0), t, k)); }
    });
    E.vol.gain.setTargetAtTime(pref.on ? desk.vol ** 2 * 1.3 : 0, t, now ? 0.001 : 0.08);
  }

  // console: dissolvenza incrociata a potenza costante e fader di canale. Il riverbero condiviso segue il deck.
  const faderCurve = (v) => (v <= 0.001 ? 0 : (v / 0.8) ** 2);
  function applyDecks(now = false) {
    if (!E) return;
    const t = ctx.currentTime, k = now ? 0.001 : 0.03;
    const a = Math.cos(desk.cross * Math.PI / 2), b = Math.sin(desk.cross * Math.PI / 2);
    [[base, a * faderCurve(desk.volA)], [deckB, b * faderCurve(desk.volB)]].forEach(([d, g]) => {
      if (!d || d.stopped) return;
      d.xf.gain.setTargetAtTime(g, t, k);
      CH.forEach((c) => d.strips[c].vSend.gain.setTargetAtTime(d.track.send[c][1] * g, t, k));
    });
  }
  // equalizzatore, guadagno, filtro e pitch di un deck della console
  const kill = (v) => (v >= 0 ? v * 9 : v * 26); // a sinistra si spegne la banda (kill), a destra +9 dB
  function applyDeckEq(k, now = false) {
    const d = k ? deckB : base;
    if (!E || !d || d.stopped) return;
    const P = desk.decks[k], t = ctx.currentTime, q = now ? 0.001 : 0.03;
    d.trim.gain.setTargetAtTime(10 ** ((P.gain * 9) / 20), t, q);
    d.eqLo.gain.setTargetAtTime(kill(P.lo), t, q); d.eqMid.gain.setTargetAtTime(kill(P.mid), t, q); d.eqHi.gain.setTargetAtTime(kill(P.hi), t, q);
    const f = P.filter;
    d.fLp.frequency.setTargetAtTime(f < 0 ? 20000 * Math.pow(0.008, -f) : 20000, t, q);
    d.fHp.frequency.setTargetAtTime(f > 0 ? 10 * Math.pow(500, f) : 10, t, q);
    d.fLp.Q.value = d.fHp.Q.value = 0.8 + Math.abs(f) * 4;
    d.echo.d.delayTime.setTargetAtTime((60 / bpmOf(d)) * 0.75, t, 0.05);
  }
  const deckInfo = (d, id) => ({ track: d && !d.stopped ? d.track.id : id, playing: !!(d && !d.stopped) });

  /* ---------- API ---------- */
  let duck = 1, deckBId = 'paper';
  const api = {
    TRACKS, CHANNELS, MEMORY, desk,
    state: () => ({ track: pref.track, playing: !!(base && !base.stopped), on: pref.on, ready: !!E }),
    // la console: due deck (A = la base del loft, B = il secondo giradischi)
    decks: () => [deckInfo(base, pref.track), deckInfo(deckB, deckBId)],
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    ready: () => init(),
    // suona una base (dissolvenza incrociata con quella che c'era)
    play(id = pref.track, { fade = 1.2, motor = true } = {}) {
      if (!init()) return false;
      const tr = byId(id);
      pref.track = tr.id; pref.on = true; save();
      if (motor) CH.forEach((c) => { desk.fader[c] = tr.lvl[c]; });
      const old = base;
      base = makeDeck(tr, { main: true, slot: 0 });
      applyStrips(base, 0.001); applyMaster(); applyDecks(true); applyDeckEq(0, true);
      startDeck(base, fade);
      if (duck < 1) { base.out.gain.cancelScheduledValues(ctx.currentTime); base.out.gain.setTargetAtTime(duck, ctx.currentTime + 0.1, 0.2); }
      if (old) stopDeck(old, Math.min(1.2, fade + 0.2));
      emit();
      return true;
    },
    stop(fade = 0.9) {
      if (base) { stopDeck(base, fade, true); base = null; }
      pref.on = false; save(); emit();
    },
    toggle() { if (base && !base.stopped) api.stop(); else api.play(); },
    // deck A: ferma solo il piatto, il master resta acceso (il bottone Stop della console)
    stopA(fade = 0.8) { if (base) { stopDeck(base, fade, true); base = null; emit(); } },
    // deck B: un altro disco, a livello pieno nel suo canale
    playB(id, { fade = 0.5 } = {}) {
      if (!init()) return false;
      const tr = byId(id); deckBId = tr.id;
      const old = deckB;
      deckB = makeDeck(tr, { slot: 1 });
      CH.forEach((c) => { deckB.strips[c].fader.gain.value = faderGain(tr.lvl[c]); });
      applyMaster(); applyDecks(true); applyDeckEq(1, true);
      startDeck(deckB, fade);
      if (old) stopDeck(old, Math.min(1, fade + 0.2));
      emit();
      return true;
    },
    stopB(fade = 0.8) { if (deckB) { stopDeck(deckB, fade, true); deckB = null; emit(); } },
    setCross(v) { desk.cross = Math.max(0, Math.min(1, v)); applyDecks(); },
    setDeckVol(i, v) { desk[i ? 'volB' : 'volA'] = Math.max(0, Math.min(1, v)); applyDecks(); },
    // misura di un deck intero (0..1), per i LED della console
    deckLevel(i) {
      const d = i ? deckB : base;
      if (!d || d.stopped) return 0;
      let m = 0;
      CH.forEach((c) => {
        const s = d.strips[c]; s.an.getFloatTimeDomainData(s.buf);
        let sum = 0; for (let n = 0; n < s.buf.length; n += 2) sum += s.buf[n] * s.buf[n];
        m = Math.max(m, Math.sqrt(sum / (s.buf.length / 2)));
      });
      return Math.min(1, m * 4.2);
    },
    deckBpm: (i) => { const d = i ? deckB : base; return d && !d.stopped ? bpmOf(d) : byId(i ? deckBId : pref.track).bpm * (1 + desk.decks[i].rate * PITCH); },
    PITCH,
    // un comando del canale di un deck (gain, hi, mid, lo, filter, rate)
    setDeck(k, key, v) { desk.decks[k][key] = Math.max(-1, Math.min(1, v)); applyDeckEq(k); },
    // posizione nel pezzo: battuta e passo (per i display)
    deckPos(i) { const d = i ? deckB : base; return d && !d.stopped ? { bar: Math.floor(d.step / 16), step: d.step % 16 } : null; },
    // SYNC: il deck k prende il tempo dell'altro (o il doppio, o la metà) e si mette in fase con lui
    sync(k) {
      const d = k ? deckB : base, o = k ? base : deckB;
      if (!E || !d || d.stopped || !o || o.stopped) return false;
      const target = bpmOf(o);
      let best = 1, m = 1;
      for (const mult of [1, 2, 0.5]) { const r = (target * mult) / d.track.bpm; if (Math.abs(r - 1) < Math.abs(best - 1)) { best = r; m = mult; } }
      desk.decks[k].rate = Math.max(-1, Math.min(1, (best - 1) / PITCH));
      applyDeckEq(k);
      d.step = Math.round(o.step * m); d.next = o.next;
      return true;
    },
    // CUE: il disco torna all'inizio, sul primo battere
    cue(k) { const d = k ? deckB : base; if (!E || !d || d.stopped) return false; d.step = 0; crash(d.strips.drums.in, Math.max(ctx.currentTime, d.next), 0.7, E.verbIn); return true; },
    // la mano sul disco: il deck si zittisce e si sente lo scratch, più acuto quanto più veloce si muove
    scratch(k, speed) {
      const d = k ? deckB : base;
      if (!init()) return;
      const t = ctx.currentTime;
      if (!api._scr) {
        const n = noiseSrc(true), bp = filt('bandpass', 900, 3), g = gain(0), o = ctx.createOscillator(), og = gain(0);
        o.type = 'sawtooth'; o.frequency.value = 120;
        n.connect(bp).connect(g).connect(E.samp); o.connect(og).connect(bp);
        n.start(); o.start();
        api._scr = { bp, g, o, og };
      }
      const S = api._scr, a = Math.min(1, Math.abs(speed) / 9);
      S.bp.frequency.setTargetAtTime(380 + a * 3200, t, 0.01);
      S.o.frequency.setTargetAtTime(70 + a * 420, t, 0.01);
      S.g.gain.setTargetAtTime(0.5 * a, t, 0.012); S.og.gain.setTargetAtTime(0.35 * a, t, 0.012);
      if (d && !d.stopped) d.hold.gain.setTargetAtTime(0.06, t, 0.01);
    },
    scratchEnd(k) {
      const d = k ? deckB : base;
      if (!E) return;
      const t = ctx.currentTime;
      if (api._scr) { api._scr.g.gain.setTargetAtTime(0, t, 0.02); api._scr.og.gain.setTargetAtTime(0, t, 0.02); }
      if (d && !d.stopped) d.hold.gain.setTargetAtTime(1, t, 0.03);
    },
    // pad del campionatore: suoni brevi sintetizzati, sopra la musica
    sample(name) {
      if (!init()) return false;
      const t = ctx.currentTime + 0.005, dst = E.samp;
      // prima il campione registrato (horn, scratch, laser, clap, riser, siren, rewind, crash), poi il sintetizzato
      const PAD = { horn: 0.55, scratch: 0.6, laser: 0.45, clap: 0.7, riser: 0.5, siren: 0.4, rewind: 0.55, crash: 0.5 };
      if (PAD[name] && playSample(name, dst, { t, gain: PAD[name], jitter: 0.02 })) return true;
      const env = (a, pk, hold, rel) => envGain(t, a, pk, hold, rel);
      const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); return o; };
      if (name === 'horn') {
        // tromba da stadio: tre colpi di dente di sega in quinta, con la caduta finale
        [0, 0.16, 0.32].forEach((d, i) => {
          const len = i === 2 ? 0.6 : 0.12;
          [0, 7, 12].forEach((iv) => {
            const o = ctx.createOscillator(); o.type = 'sawtooth'; const f = 440 * 2 ** (iv / 12);
            o.frequency.setValueAtTime(f, t + d); if (i === 2) o.frequency.exponentialRampToValueAtTime(f * 0.82, t + d + len);
            const g = envGain(t + d, 0.008, 0.07, len, 0.05), lp = filt('lowpass', 2600, 1);
            o.connect(lp).connect(g).connect(dst); o.start(t + d); o.stop(t + d + len + 0.1);
          });
        });
      } else if (name === 'laser') {
        const o = osc('square', 2400); o.frequency.exponentialRampToValueAtTime(90, t + 0.32);
        const g = env(0.002, 0.16, 0.25, 0.06); o.connect(filt('lowpass', 5000)).connect(g).connect(dst); o.start(t); o.stop(t + 0.4);
      } else if (name === 'scratch') {
        // "wikka": due spinte avanti e indietro del disco
        const n = noiseSrc(true), bp = filt('bandpass', 600, 4), g = ctx.createGain(); g.gain.value = 0;
        [[0, 0.08, 3200], [0.1, 0.07, 900], [0.19, 0.1, 2800]].forEach(([d, l, f]) => {
          bp.frequency.setValueAtTime(f * 0.3, t + d); bp.frequency.exponentialRampToValueAtTime(f, t + d + l * 0.5); bp.frequency.exponentialRampToValueAtTime(f * 0.4, t + d + l);
          g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.6, t + d + 0.01); g.gain.linearRampToValueAtTime(0, t + d + l);
        });
        n.connect(bp).connect(g).connect(dst); n.start(t); n.stop(t + 0.4);
      } else if (name === 'clap') { clap(dst, t, 1.2); clap(dst, t + 0.09, 0.8); }
      else if (name === 'riser') riser(dst, t, 1.6);
      else if (name === 'siren') {
        const o = osc('triangle', 700), lfo = osc('sine', 3.2), lg = gain(260);
        lfo.connect(lg).connect(o.frequency);
        const g = env(0.05, 0.12, 1.3, 0.25); o.connect(g).connect(dst); o.start(t); lfo.start(t); o.stop(t + 1.7); lfo.stop(t + 1.7);
      } else if (name === 'rewind') {
        const n = noiseSrc(true), bp = filt('bandpass', 4000, 2), g = env(0.02, 0.45, 0.6, 0.1);
        bp.frequency.setValueAtTime(5000, t); bp.frequency.exponentialRampToValueAtTime(200, t + 0.7);
        const o = osc('sawtooth', 900); o.frequency.exponentialRampToValueAtTime(60, t + 0.7); const og = env(0.02, 0.12, 0.6, 0.1);
        n.connect(bp).connect(g).connect(dst); o.connect(filt('lowpass', 1800)).connect(og).connect(dst);
        n.start(t); o.start(t); n.stop(t + 0.85); o.stop(t + 0.85);
      } else if (name === 'crash') crash(dst, t, 1.4, E.verbIn);
      return true;
    },
    // pad degli effetti: eco e spazio si agganciano; sweep e roll durano una o due battute del deck che suona
    fx(name, on) {
      if (!init()) return false;
      const t = ctx.currentTime, beat = 60 / (base && !base.stopped ? bpmOf(base) : deckB && !deckB.stopped ? bpmOf(deckB) : 120);
      if (name === 'echo' || name === 'wash') { desk.fx[name] = on ?? !desk.fx[name]; applyMaster(); return desk.fx[name]; }
      if (name === 'sweep') {
        // il passa-alto sale per due battute, poi lascia andare tutto con un crash
        const L = beat * 8;
        E.hp.frequency.cancelScheduledValues(t); E.hp.frequency.setValueAtTime(Math.max(10, E.hp.frequency.value), t);
        E.hp.frequency.exponentialRampToValueAtTime(2200, t + L); E.hp.frequency.setValueAtTime(10, t + L + 0.01);
        riser(E.samp, t, L); crash(E.samp, t + L, 1.2, E.verbIn);
        setTimeout(() => applyMaster(), (L + 0.1) * 1000);
        return L;
      }
      if (name === 'roll') {
        // gate a sedicesimi per una battuta: il pezzo "balbetta" a tempo
        const s16 = beat / 4, L = beat * 4;
        E.gate.gain.cancelScheduledValues(t);
        for (let i = 0; i < 16; i++) { E.gate.gain.setValueAtTime(1, t + i * s16); E.gate.gain.setValueAtTime(0.04, t + i * s16 + s16 * 0.55); }
        E.gate.gain.setValueAtTime(1, t + L);
        return L;
      }
      return false;
    },
    // dopo l'intro: riparte la base scelta l'ultima volta (lenta, da lontano)
    autostart() { if (pref.on && !base) sfx.onReady(() => { if (!base && pref.on) api.play(pref.track, { fade: 4 }); }); },
    setFader(c, v) { desk.fader[c] = Math.max(0, Math.min(1, v)); applyStrips(base); },
    setMute(c, b) { desk.mute[c] = b; applyStrips(base); emit(); },
    setSolo(c, b) { desk.solo[c] = b; applyStrips(base); emit(); },
    setFx(k, v) { desk[k] = v; if (k === 'vol') { pref.vol = v; save(); } applyMaster(); },
    // misure per la grafica
    level(c) {
      const s = base && !base.stopped && base.strips[c];
      if (!s) return 0;
      s.an.getFloatTimeDomainData(s.buf);
      let sum = 0; for (let i = 0; i < s.buf.length; i += 2) sum += s.buf[i] * s.buf[i];
      return Math.min(1, Math.sqrt(sum / (s.buf.length / 2)) * 4.2);
    },
    analyser: () => (E ? E.an : null),
    energy() {
      if (!E) return 0;
      if (!api._fb) api._fb = new Uint8Array(E.an.frequencyBinCount);
      E.an.getByteFrequencyData(api._fb);
      let s = 0; const n = 6; for (let i = 1; i <= n; i++) s += api._fb[i];
      return s / n / 255;
    },
    bpm: () => (base ? base.track.bpm : byId(pref.track).bpm),
    onStep(f) { const d = base; if (d) d.stepCbs.push(f); return () => { if (d) d.stepCbs = d.stepCbs.filter((x) => x !== f); }; },
    // i ricordi: un deck a parte, già nel pieno del pezzo; la base si abbassa
    memory(i, onBeat) {
      if (!init() || !sfx.isOn()) return { stop() {}, bpm: 0 };
      const tr = byId(MEMORY[i]);
      if (mem) stopDeck(mem, 0.2);
      const d = mem = makeDeck(tr, { startBar: 4 });
      CH.forEach((c) => { d.strips[c].fader.gain.value = faderGain(tr.lvl[c]); });
      d.echo.ret.gain.value = 0.45;
      if (onBeat) d.beatCbs.push(onBeat);
      startDeck(d, 0.08);
      crash(d.strips.drums.in, ctx.currentTime + 0.05, 1, E.verbIn);
      duck = 0.12;
      if (base && !base.stopped) base.out.gain.setTargetAtTime(duck, ctx.currentTime, 0.15);
      return {
        bpm: tr.bpm,
        stop() {
          stopDeck(d, 0.75, true);
          if (mem === d) mem = null;
          duck = 1;
          if (base && !base.stopped) base.out.gain.setTargetAtTime(1, ctx.currentTime + 0.4, 0.5);
        },
      };
    },
    // sound.js spegne o riaccende tutto: niente sequencer a vuoto quando il suono è spento
    power(onNow) {
      if (!onNow) { if (base) { stopDeck(base, 0.3); base = null; } if (deckB) { stopDeck(deckB, 0.3); deckB = null; } emit(); }
      else if (pref.on && !base) api.play(pref.track, { fade: 1.5, motor: false });
    },
  };
  return api;
}
