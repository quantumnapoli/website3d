'use client';
// Audio «piantagione all'alba»: vento tra le foglie (rumore filtrato che respira) e, ogni tanto, il richiamo di un
// uccello (due o tre note che salgono). Tutto sintetizzato con Web Audio: nessun file da scaricare.
// Parte solo dal pulsante (i browser bloccano l'audio automatico) e si sospende quando la scheda è nascosta.
import { useEffect, useRef, useState } from 'react';


export default function Sound() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const timer = useRef(0);

  const ping = () => {
    const ctx = ctxRef.current; const out = master.current;
    if (!ctx || !out || ctx.state !== 'running') return;
    // richiamo: due o tre cinguettii brevi, ognuno un glissando verso l'alto
    const n = 2 + Math.floor(Math.random() * 2); const base = 2200 + Math.random() * 1400;
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * 0.17;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.09);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.13);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.15);
    }
  };
  const loop = () => { ping(); timer.current = window.setTimeout(loop, 5200 + Math.random() * 6200); };

  const build = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // vento tra le foglie
    const len = ctx.sampleRate * 3; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const ng = ctx.createGain(); ng.gain.value = 0.7;
    noise.connect(lp).connect(ng).connect(out); noise.start();
    // il vento respira: un LFO lentissimo apre e chiude il filtro
    const lfo = ctx.createOscillator(); const lg = ctx.createGain();
    lfo.frequency.value = 0.11; lg.gain.value = 420; lfo.connect(lg).connect(lp.frequency); lfo.start();
    ctxRef.current = ctx; master.current = out;
  };

  const toggle = () => {
    if (!ctxRef.current) build();
    const ctx = ctxRef.current!; const out = master.current!;
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
    if (!on) {
      ctx.resume(); out.gain.linearRampToValueAtTime(0.5, t + 1.8);
      window.clearTimeout(timer.current); timer.current = window.setTimeout(loop, 1400);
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
