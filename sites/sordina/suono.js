// Il rumore del mondo, tutto sintetizzato con WebAudio: nessun file, nessuna registrazione.
// Le voci sono una sorgente glottale passata in tre formanti che cambiano a ogni sillaba; il resto è rumore filtrato.
// Si accende solo dopo un gesto. `silenzio(s)` chiude il filtro e abbassa il volume, come fanno le cuffie.

const caso = (a, b) => a + Math.random() * (b - a);
const VOCALI = [[730, 1090, 2440], [530, 1840, 2480], [300, 2250, 3010], [570, 840, 2410], [320, 870, 2240], [640, 1190, 2390]];

function bianco(cx, durata) { const b = cx.createBuffer(1, durata * cx.sampleRate, cx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
/** Rumore bruno: pieno in basso, come un motore lontano. Le due estremità si raccordano. */
function bruno(cx, durata) {
  const n = durata * cx.sampleRate, x = cx.sampleRate * 0.4, b = cx.createBuffer(1, n, cx.sampleRate), d = b.getChannelData(0), t = new Float32Array(n + x); let v = 0;
  for (let i = 0; i < t.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; t[i] = v * 3.4; }
  for (let i = 0; i < n; i++) { const k = i < x ? i / x : 1; d[i] = t[i] * k + (i < x ? t[n + i] * (1 - k) : 0); } return b;
}
const filtro = (cx, tipo, f, Q = 0.7) => { const x = cx.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = Q; return x; };
const guadagno = (cx, v) => { const g = cx.createGain(); g.gain.value = v; return g; };

/** Una persona che parla per `durata` secondi, con pause. riso: sillabe corte e regolari. */
function voce(cx, uscita, { f0, forza, lato, durata, riso = false, densita = 0.72 }) {
  const o = cx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f0; const soffio = cx.createBufferSource(); soffio.buffer = cx._bianco; soffio.loop = true;
  const inv = guadagno(cx, 0), somma = guadagno(cx, 1), pan = cx.createStereoPanner(); pan.pan.value = lato;
  const F = [0, 1, 2].map((i) => { const b = filtro(cx, 'bandpass', 500 + i * 900, [7, 9, 11][i]); o.connect(b); const g = guadagno(cx, [1, 0.55, 0.28][i]); b.connect(g); g.connect(inv); return b; });
  const sc = filtro(cx, 'bandpass', caso(3200, 5200), 1.2), gs = guadagno(cx, 0); soffio.connect(sc); sc.connect(gs); gs.connect(somma); inv.connect(somma); somma.connect(pan); pan.connect(uscita);
  let t = caso(0.05, 0.9);
  while (t < durata - 0.6) {
    const frase = riso ? caso(0.9, 1.5) : caso(0.8, 2.4), fine = Math.min(t + frase, durata - 0.4); let k = 0; const tono = f0 * caso(0.92, 1.12);
    while (t < fine) {
      const s = riso ? 0.17 : caso(0.11, 0.24), v = VOCALI[riso ? 0 : Math.floor(Math.random() * 6)], p = riso ? tono * (1.75 - k * 0.09) : tono * (1.16 - 0.3 * (1 - (fine - t) / frase)) * caso(0.95, 1.06), a = forza * caso(0.55, 1) * (riso ? Math.max(0.2, 1 - k * 0.1) : 1);
      o.frequency.setTargetAtTime(p, t, 0.03); F.forEach((b, i) => b.frequency.setTargetAtTime(v[i] * (f0 > 160 ? 1.14 : 1), t, 0.025));
      inv.gain.setTargetAtTime(a, t, 0.018); inv.gain.setTargetAtTime(riso ? 0 : a * 0.18, t + s * (riso ? 0.42 : 0.72), 0.022);
      if (riso || Math.random() < 0.4) { gs.gain.setTargetAtTime(a * (riso ? 0.16 : 0.12), t + s * 0.8, 0.008); gs.gain.setTargetAtTime(0, t + s * 0.8 + 0.05, 0.015); }
      t += s; k++;
    }
    inv.gain.setTargetAtTime(0, t, 0.03); t += riso ? caso(0.8, 2.2) : caso(0.15, 1.4) / densita;
  }
  o.start(0); soffio.start(0); o.stop(durata); soffio.stop(durata);
}
/** Colpi brevi di rumore: passi, tasti, giunti della rotaia. */
function colpo(cx, uscita, t, { f, Q = 1.4, v, coda = 0.02, tipo = 'bandpass', lato = 0 }) {
  const s = cx.createBufferSource(); s.buffer = cx._bianco; const b = filtro(cx, tipo, f, Q), g = guadagno(cx, 0), p = cx.createStereoPanner(); p.pan.value = lato;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.004, coda); s.connect(b); b.connect(g); g.connect(p); p.connect(uscita); s.start(t, caso(0, 1)); s.stop(t + 0.01 + coda * 7);
}
/** Prepara fuori linea un giro che si ripete senza stacchi. */
async function giro(durata, disegna, { stanza = 0, taglio = 9000 } = {}) {
  const sr = 32000, cx = new OfflineAudioContext(2, durata * sr, sr); cx._bianco = bianco(cx, 2);
  const u = filtro(cx, 'lowpass', taglio), m = guadagno(cx, 1); u.connect(m); m.connect(cx.destination);
  if (stanza) { const ir = cx.createBuffer(2, 1.1 * sr, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); } const r = cx.createConvolver(); r.buffer = ir; const g = guadagno(cx, stanza); u.connect(r); r.connect(g); g.connect(cx.destination); }
  disegna(cx, u, durata); return cx.startRendering();
}
const RICETTE = {
  folla: () => giro(9, (c, u, d) => { for (let i = 0; i < 15; i++) voce(c, u, { f0: i % 2 ? caso(88, 135) : caso(170, 235), forza: 0.1, lato: caso(-0.95, 0.95), durata: d, densita: 0.9 }); }, { stanza: 0.9, taglio: 2600 }),
  vicini: () => giro(8, (c, u, d) => { voce(c, u, { f0: 118, forza: 0.3, lato: -0.6, durata: d }); voce(c, u, { f0: 205, forza: 0.26, lato: 0.55, durata: d }); voce(c, u, { f0: 96, forza: 0.24, lato: 0.2, durata: d }); }, { stanza: 0.35, taglio: 5200 }),
  passi: () => giro(6, (c, u, d) => { for (let k = 0; k < 7; k++) { const p = caso(0.46, 0.62), l = caso(-0.9, 0.9), f = caso(700, 1900), v = caso(0.1, 0.3); for (let t = caso(0.02, 0.4); t < d - 0.2; t += p * caso(0.97, 1.03)) colpo(c, u, t, { f, v, coda: 0.014, lato: l }); } }, { stanza: 0.3 }),
  tram: () => giro(10, (c, u, d) => { const s = c.createBufferSource(); s.buffer = bruno(c, d); const g = guadagno(c, 0.1); [[1, 0.7], [3, 0.95], [5, 0.12], [7.4, 0.6], [9, 0.12]].forEach(([t, v]) => g.gain.setTargetAtTime(v, t, 0.6)); const b = filtro(c, 'lowpass', 420); s.connect(b); b.connect(g); g.connect(u); s.start(0);
    [2.1, 2.42].forEach((t) => [1174, 2349, 3170, 4720].forEach((f, i) => { const o = c.createOscillator(), a = guadagno(c, 0); o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.075 / (i + 1), t + 0.004); a.gain.setTargetAtTime(0, t + 0.01, 0.32 / (i + 1)); o.connect(a); a.connect(u); o.start(t); o.stop(t + 2); })); }, { stanza: 0.4 }),
  rotaie: () => giro(6, (c, u, d) => { const s = c.createBufferSource(); s.buffer = bruno(c, d); const b = filtro(c, 'lowpass', 190), g = guadagno(c, 1.15); s.connect(b); b.connect(g); g.connect(u); s.start(0); const h = c.createBufferSource(); h.buffer = c._bianco; h.loop = true; const hb = filtro(c, 'bandpass', 900, 0.6), hg = guadagno(c, 0.17); h.connect(hb); hb.connect(hg); hg.connect(u); h.start(0); h.stop(d);
    for (let t = 0.2; t < d - 0.3; t += 1.2) [0, 0.13].forEach((x) => { colpo(c, u, t + x, { f: 210, Q: 0.8, v: 0.9, coda: 0.05 }); colpo(c, u, t + x, { f: 1500, Q: 2, v: 0.12, coda: 0.02 }); }); }, { stanza: 0.25 }),
  tasti: () => giro(7, (c, u, d) => { for (let k = 0; k < 4; k++) { const l = caso(-0.7, 0.7), v = caso(0.1, 0.2); let t = caso(0.02, 0.6); while (t < d - 0.2) { const n = Math.floor(caso(3, 14)); for (let i = 0; i < n && t < d - 0.2; i++) { colpo(c, u, t, { f: caso(2100, 3600), Q: 1.6, v: v * caso(0.6, 1), coda: 0.007, lato: l }); t += caso(0.07, 0.19); } t += caso(0.2, 1.1); } } }, { stanza: 0.2 }),
  carrello: () => giro(5, (c, u, d) => { for (let t = 0.02; t < d - 0.1; t += caso(0.035, 0.075)) { const v = 0.12 + 0.11 * Math.sin((t / d) * Math.PI * 2); colpo(c, u, t, { f: caso(900, 2600), Q: 5, v: v * caso(0.4, 1.4), coda: 0.02, lato: 0.4 }); } const s = c.createBufferSource(); s.buffer = bruno(c, d); const b = filtro(c, 'bandpass', 300, 0.8), g = guadagno(c, 0.4); s.connect(b); b.connect(g); g.connect(u); s.start(0); }, { stanza: 0.3 }),
  colleghi: () => giro(8, (c, u, d) => { voce(c, u, { f0: 112, forza: 0.34, lato: -0.35, durata: d, densita: 1 }); voce(c, u, { f0: 132, forza: 0.3, lato: -0.2, durata: d, densita: 0.8 }); }, { stanza: 0.3, taglio: 5000 }),
  risate: () => giro(7, (c, u, d) => { voce(c, u, { f0: 215, forza: 0.36, lato: -0.85, durata: d, riso: true }); voce(c, u, { f0: 125, forza: 0.3, lato: -0.75, durata: d, riso: true }); }, { stanza: 0.4, taglio: 6500 }),
  telefonata: () => giro(8, (c, u, d) => voce(c, u, { f0: 104, forza: 0.5, lato: 0.85, durata: d, densita: 1.2 }), { stanza: 0.25, taglio: 5600 }),
  motori: () => giro(8, (c, u, d) => { const s = c.createBufferSource(); s.buffer = bruno(c, d); const b = filtro(c, 'lowpass', 520), g = guadagno(c, 1.1); s.connect(b); b.connect(g); g.connect(u); s.start(0); [[92, 0.05], [184.5, 0.03], [277, 0.014]].forEach(([f, v]) => { const o = c.createOscillator(), a = guadagno(c, v); o.frequency.value = Math.round(f * d) / d; o.connect(a); a.connect(u); o.start(0); o.stop(d); }); const h = c.createBufferSource(); h.buffer = c._bianco; h.loop = true; const hb = filtro(c, 'bandpass', 2600, 0.5), hg = guadagno(c, 0.13); h.connect(hb); hb.connect(hg); hg.connect(u); h.start(0); h.stop(d); }),
  russa: () => giro(8, (c, u, d) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52; const b = filtro(c, 'bandpass', 420, 1.6), g = guadagno(c, 0), n = c.createBufferSource(); n.buffer = c._bianco; n.loop = true; const nb = filtro(c, 'bandpass', 900, 0.9), ng = guadagno(c, 0); const p = c.createStereoPanner(); p.pan.value = -0.7; o.connect(b); b.connect(g); g.connect(p); n.connect(nb); nb.connect(ng); ng.connect(p); p.connect(u);
    [0.3, 4.2].forEach((t) => { o.frequency.setValueAtTime(46, t); o.frequency.linearRampToValueAtTime(62, t + 1.3); g.gain.setTargetAtTime(0.75, t, 0.25); g.gain.setTargetAtTime(0, t + 1.3, 0.08); ng.gain.setTargetAtTime(0.1, t + 2, 0.2); ng.gain.setTargetAtTime(0, t + 2.7, 0.25); }); o.start(0); o.stop(d); n.start(0); n.stop(d); }, { stanza: 0.25 }),
};
// i giri si calcolano prima, senza far suonare niente: così al primo gesto il rumore è già lì
const giri = {}, prendi = (n) => (giri[n] ||= RICETTE[n]());
/** Prepara i luoghi uno alla volta, nei momenti morti. */
export async function anticipa(luoghi) { for (const l of luoghi) for (const n in LUOGHI[l]) if (!giri[n]) { await new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1500 }) : setTimeout(ok, 200))); try { await prendi(n); } catch { return; } } }
/** Quanto si sente ogni cosa, luogo per luogo. */
export const LUOGHI = {
  cima: { folla: 2.3, vicini: 1.15, passi: 1.5, tram: 0.8 },
  metro: { rotaie: 0.5, folla: 1.6, telefonata: 0.75, vicini: 0.8 },
  ufficio: { tasti: 2.4, carrello: 1.7, colleghi: 1.6, risate: 1.7, telefonata: 1.4 },
  aereo: { motori: 0.55, russa: 1.1, folla: 0.5 },
  calma: { folla: 1.8, passi: 1 },
  niente: {},
};

export class Suono {
  constructor() { this.acceso = false; this.strati = {}; this.luogo = 'niente'; this.s = 0; }
  /** Da chiamare dentro un gesto. */
  accendi() {
    if (this.acceso) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.acceso = true;
    if (!this.cx) {
      const c = this.cx = new AC(); this.fuori = guadagno(c, 0); this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
      this.f1 = filtro(c, 'lowpass', 16000); this.f2 = filtro(c, 'lowpass', 16000); this.vol = guadagno(c, 0); this.f1.connect(this.f2); this.f2.connect(this.vol); this.vol.connect(this.comp); this.comp.connect(this.fuori); this.fuori.connect(c.destination);
      // l'onda e la sua contraria: la seconda è la prima, capovolta e ritardata. A ritardo zero la somma è davvero zero.
      this.banco = guadagno(c, 0); this.banco.connect(this.comp); const n = c.createBufferSource(); n.buffer = this._ronzio(c); n.loop = true; const d0 = c.createDelay(0.05), meno = guadagno(c, -1); this.ritardo = c.createDelay(0.05); d0.delayTime.value = this.ritardo.delayTime.value = 0.01; n.connect(d0); d0.connect(this.banco); n.connect(meno); meno.connect(this.ritardo); this.ritardo.connect(this.banco); n.start();
    }
    this.cx.resume?.(); this.fuori.gain.setTargetAtTime(0.85, this.cx.currentTime, 0.12); this._prepara();
  }
  spegni() { if (!this.acceso) return; this.acceso = false; this.fuori.gain.setTargetAtTime(0, this.cx.currentTime, 0.08); setTimeout(() => { if (!this.acceso) this.cx.suspend?.(); }, 500); }
  _ronzio(c) { const d = 2, b = c.createBuffer(1, d * c.sampleRate, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) { const t = (i / c.sampleRate) * Math.PI * 2; x[i] = 0.42 * Math.sin(t * 110) + 0.2 * Math.sin(t * 220 + 1) + 0.12 * Math.sin(t * 330 + 2.1) + 0.05 * Math.sin(t * 550); } return b; }
  /** Un giro si prepara solo quando il luogo lo chiede. */
  _prepara() {
    if (!this.acceso) return; const m = LUOGHI[this.luogo] || {}, t = this.cx.currentTime;
    for (const n in m) if (!this.strati[n]) { const S = this.strati[n] = { g: guadagno(this.cx, 0) }; S.g.connect(this.f1); prendi(n).then((b) => { const s = this.cx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(S.g); s.start(); S.pronto = true; this._livelli(); }); }
    this._livelli(t);
  }
  _livelli() { const t = this.cx.currentTime, m = LUOGHI[this.luogo] || {}; for (const n in this.strati) this.strati[n].g.gain.setTargetAtTime((m[n] || 0) * (this.chi?.[n] ?? 1), t, 0.18); }
  dove(luogo, chi = null) { const k = luogo + JSON.stringify(chi); if (k === this._k) return; this._k = k; this.luogo = luogo; this.chi = chi; if (this.acceso) this._prepara(); }
  /** 0 = tutto il rumore, 1 = silenzio. Il filtro scende, poi il volume va a zero davvero. */
  silenzio(s) { if (!this.acceso || Math.abs(s - this.s) < 0.002 && s !== 1 && s !== 0) return; this.s = s; const t = this.cx.currentTime, f = 16000 * Math.pow(0.011, Math.min(1, s * 1.15)); this.f1.frequency.setTargetAtTime(f, t, 0.03); this.f2.frequency.setTargetAtTime(Math.min(16000, f * 1.6), t, 0.03); this.vol.gain.setTargetAtTime(0.95 * Math.pow(1 - s, 1.25), t, 0.04); }
  /** Il banco delle onde: quanto si sente e di quanti secondi è spostata l'onda delle cuffie. */
  onde(quanto, secondi) { if (!this.acceso) return; const t = this.cx.currentTime; this.banco.gain.setTargetAtTime(quanto, t, 0.06); this.ritardo.delayTime.setTargetAtTime(0.01 + secondi, t, 0.015); }
}
