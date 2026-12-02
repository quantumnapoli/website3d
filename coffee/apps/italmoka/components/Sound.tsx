'use client';
// Audio «fuoco di legna»: la brace che respira (rumore grave) e gli scoppiettii del legno, fitti e irregolari.
// Tutto sintetizzato con Web Audio: nessun file da scaricare. Parte solo dal pulsante (i browser bloccano l'audio
// automatico) e si sospende quando la scheda è nascosta.
import { useEffect, useRef, useState } from 'react';


export default function Sound() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const timer = useRef(0);

  const white = useRef<AudioBuffer | null>(null);
  const ping = () => {
    const ctx = ctxRef.current; const out = master.current;
    if (!ctx || !out || ctx.state !== 'running') return;
    // scoppiettio: da uno a tre schiocchi secchi, ognuno con il suo timbro
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * (0.02 + Math.random() * 0.07);
      const s = ctx.createBufferSource(); s.buffer = white.current;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1600 + Math.random() * 3400; bp.Q.value = 1.4;
      const g = ctx.createGain(); const v = 0.08 + Math.random() * 0.3;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.012 + Math.random() * 0.035);
      s.connect(bp).connect(g).connect(out); s.start(t, Math.random() * 1.5, 0.06);
    }
  };
  const loop = () => { ping(); timer.current = window.setTimeout(loop, 60 + Math.random() * 460); };

  const build = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // brace
    const len = ctx.sampleRate * 3; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const ng = ctx.createGain(); ng.gain.value = 1.0;
    noise.connect(lp).connect(ng).connect(out); noise.start();
    // il fuoco respira
    const lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 0.23; lg.gain.value = 0.3; lfo.connect(lg).connect(ng.gain); lfo.start();
    // rumore bianco per gli scoppiettii
    const wl = Math.floor(ctx.sampleRate * 2); const wb = ctx.createBuffer(1, wl, ctx.sampleRate); const w = wb.getChannelData(0);
    for (let i = 0; i < wl; i++) w[i] = Math.random() * 2 - 1;
    white.current = wb;
    ctxRef.current = ctx; master.current = out;
  };

  const toggle = () => {
    if (!ctxRef.current) build();
    const ctx = ctxRef.current!; const out = master.current!;
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
    if (!on) {
      ctx.resume(); out.gain.linearRampToValueAtTime(0.5, t + 1.8);
      window.clearTimeout(timer.current); timer.current = window.setTimeout(loop, 300);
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
