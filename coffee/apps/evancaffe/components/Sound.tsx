'use client';
// Audio «sala macchine»: il ronzio di rete dell'impianto (50 Hz con le sue armoniche), la ventola e, a intervalli
// regolari, uno sfiato pneumatico seguito dallo scatto di un relè.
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
    const t = ctx.currentTime;
    // sfiato pneumatico
    const s = ctx.createBufferSource(); s.buffer = white.current;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2800;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.42);
    s.connect(hp).connect(g).connect(out); s.start(t, Math.random(), 0.5);
    // scatto del relè
    const o = ctx.createOscillator(); const og = ctx.createGain(); o.type = 'square'; o.frequency.value = 880;
    og.gain.setValueAtTime(0, t + 0.55); og.gain.linearRampToValueAtTime(0.07, t + 0.552); og.gain.exponentialRampToValueAtTime(0.0005, t + 0.58);
    o.connect(og).connect(out); o.start(t + 0.55); o.stop(t + 0.6);
  };
  const loop = () => { ping(); timer.current = window.setTimeout(loop, 3600 + Math.random() * 900); };

  const build = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // ronzio di rete: fondamentale a 50 Hz filtrata e due armoniche
    const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 50;
    const hl = ctx.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 220; const hg = ctx.createGain(); hg.gain.value = 0.3;
    hum.connect(hl).connect(hg).connect(out); hum.start();
    [[100, 0.11], [150.4, 0.06], [200, 0.03]].forEach(([f, v]) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(out); o.start(); });
    // ventola
    const wl = Math.floor(ctx.sampleRate * 2); const wb = ctx.createBuffer(1, wl, ctx.sampleRate); const w = wb.getChannelData(0);
    for (let i = 0; i < wl; i++) w[i] = Math.random() * 2 - 1;
    white.current = wb;
    const fan = ctx.createBufferSource(); fan.buffer = wb; fan.loop = true;
    const fb = ctx.createBiquadFilter(); fb.type = 'bandpass'; fb.frequency.value = 900; fb.Q.value = 0.6; const fg = ctx.createGain(); fg.gain.value = 0.05;
    fan.connect(fb).connect(fg).connect(out); fan.start();
    ctxRef.current = ctx; master.current = out;
  };

  const toggle = () => {
    if (!ctxRef.current) build();
    const ctx = ctxRef.current!; const out = master.current!;
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
    if (!on) {
      ctx.resume(); out.gain.linearRampToValueAtTime(0.5, t + 1.8);
      window.clearTimeout(timer.current); timer.current = window.setTimeout(loop, 1200);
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
