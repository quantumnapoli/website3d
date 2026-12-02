'use client';
// Audio «porto all'alba»: la risacca (rumore che sale e scende come un'onda), la schiuma, la campana di una boa e,
// ogni quattro rintocchi, la sirena lontana di una nave.
// Tutto sintetizzato con Web Audio: nessun file da scaricare. Parte solo dal pulsante (i browser bloccano l'audio
// automatico) e si sospende quando la scheda è nascosta.
import { useEffect, useRef, useState } from 'react';


export default function Sound() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const timer = useRef(0);

  const beat = useRef(0);
  const ping = () => {
    const ctx = ctxRef.current; const out = master.current;
    if (!ctx || !out || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (++beat.current % 4 === 0) {
      // sirena lontana: due voci gravi dietro un filtro, attacco lento
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.5); g.gain.setValueAtTime(0.16, t + 2.1); g.gain.linearRampToValueAtTime(0, t + 3.1);
      f.connect(g).connect(out);
      [98, 123.5].forEach((hz) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(t); o.stop(t + 3.2); });
      return;
    }
    // campana della boa: fondamentale e una parziale non armonica
    [[660, 0.07], [1042, 0.03]].forEach(([hz, v]) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + 2.6); o.connect(g).connect(out); o.start(t); o.stop(t + 2.8); });
  };
  const loop = () => { ping(); timer.current = window.setTimeout(loop, 5500 + Math.random() * 5000); };

  const build = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // risacca
    const len = ctx.sampleRate * 4; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const ng = ctx.createGain(); ng.gain.value = 0.55;
    noise.connect(lp).connect(ng).connect(out); noise.start();
    const lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 0.4; lfo.connect(lg).connect(ng.gain); lfo.start();
    // schiuma: un soffio acuto che arriva con l'onda
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200; const fg = ctx.createGain(); fg.gain.value = 0.5;
    const fl = ctx.createGain(); fl.gain.value = 0.4; lfo.connect(fl).connect(fg.gain);
    noise.connect(hp).connect(fg).connect(out);
    ctxRef.current = ctx; master.current = out;
  };

  const toggle = () => {
    if (!ctxRef.current) build();
    const ctx = ctxRef.current!; const out = master.current!;
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
    if (!on) {
      ctx.resume(); out.gain.linearRampToValueAtTime(0.5, t + 1.8);
      window.clearTimeout(timer.current); timer.current = window.setTimeout(loop, 2400);
    } else {
      out.gain.linearRampToValueAtTime(0, t + 0.5);
      window.clearTimeout(timer.current); window.setTimeout(() => { if (ctxRef.current && master.current && master.current.gain.value < 0.01) ctxRef.current.suspend(); }, 700);
    }
    setOn(!on);
  };

  useEffect(() => {
    const vis = () => { const ctx = ctxRef.current; if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [on]);
  useEffect(() => () => { window.clearTimeout(timer.current); ctxRef.current?.close(); }, []);

  return (
    <button type="button" className="snd" aria-pressed={on} aria-label={on ? 'Disattiva l’audio d’ambiente' : 'Attiva l’audio d’ambiente'} onClick={toggle}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
        {on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
    </button>
  );
}
