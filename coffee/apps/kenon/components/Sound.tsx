'use client';
// Audio «stanza dell'orologio»: un ticchettio regolare (tic acuto, tac grave) su un bordone caldo e, ogni tanto,
// un rintocco lontano. Tutto sintetizzato con Web Audio: nessun file da scaricare.
// Parte solo dal pulsante (i browser bloccano l'audio automatico) e si sospende quando la scheda è nascosta.
import { useEffect, useRef, useState } from 'react';

const NOTES = [196, 246.9, 293.7];

export default function Sound() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const timer = useRef(0);

  const beat = useRef(0);
  const tick = () => {
    const ctx = ctxRef.current; const out = master.current;
    if (!ctx || !out || ctx.state !== 'running') return;
    const t = ctx.currentTime; const even = beat.current++ % 2 === 0;
    const o = ctx.createOscillator(); const g = ctx.createGain(); const bp = ctx.createBiquadFilter();
    o.type = 'square'; o.frequency.value = even ? 2100 : 1500; bp.type = 'bandpass'; bp.frequency.value = even ? 2600 : 1800; bp.Q.value = 6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(even ? 0.11 : 0.08, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.07);
    o.connect(bp).connect(g).connect(out); o.start(t); o.stop(t + 0.09);
    // ogni 16 battiti un rintocco lontano
    if (beat.current % 16 === 0) {
      const c = ctx.createOscillator(); const cg = ctx.createGain();
      c.type = 'sine'; c.frequency.value = NOTES[Math.floor(Math.random() * NOTES.length)];
      cg.gain.setValueAtTime(0, t); cg.gain.linearRampToValueAtTime(0.1, t + 0.02); cg.gain.exponentialRampToValueAtTime(0.0008, t + 5);
      c.connect(cg).connect(out); c.start(t); c.stop(t + 5.2);
    }
  };
  const loop = () => { tick(); timer.current = window.setTimeout(loop, 1000); };

  const build = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // silenzio della stanza
    const len = ctx.sampleRate * 3; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
    const ng = ctx.createGain(); ng.gain.value = 0.35;
    noise.connect(lp).connect(ng).connect(out); noise.start();
    // bordone caldo, appena scordato
    [[98, 0.14], [146.8, 0.07], [196.6, 0.04]].forEach(([f, v]) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(out); o.start();
    });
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
