'use client';
// Audio «velluto»: un accordo grave e caldo dietro un filtro che si apre e si chiude lentissimo, e il fruscio di una
// mano che passa sul tessuto, a ondate lunghe.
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
    // carezza: un fruscio che cresce e si spegne
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = white.current; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7; bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1500, t + 1.3); bp.frequency.linearRampToValueAtTime(600, t + 3.2);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 3.2);
    s.connect(bp).connect(g).connect(out); s.start(t); s.stop(t + 3.3);
  };
  const loop = () => { ping(); timer.current = window.setTimeout(loop, 7500 + Math.random() * 6500); };

  const build = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // accordo grave (fa minore con la nona) dietro un filtro che respira
    const vf = ctx.createBiquadFilter(); vf.type = 'lowpass'; vf.frequency.value = 520; vf.Q.value = 0.7; const vg = ctx.createGain(); vg.gain.value = 0.5;
    vf.connect(vg).connect(out);
    [[87.3, 0.34], [130.8, 0.24], [155.6, 0.18], [196, 0.14], [233.1, 0.08]].forEach(([f, v]) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(vf); o.start(); });
    const lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 240; lfo.connect(lg).connect(vf.frequency); lfo.start();
    // rumore per le carezze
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
      window.clearTimeout(timer.current); timer.current = window.setTimeout(loop, 2200);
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
