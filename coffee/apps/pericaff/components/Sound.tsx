'use client';
// Audio «cabina di proiezione»: il proiettore che gira (24 scatti al secondo, uno più forte e uno più debole), il
// silenzio della sala e, ogni tanto, il tonfo sordo di una giunta che passa nel corridoio del film.
// Tutto sintetizzato con Web Audio: nessun file da scaricare. Parte solo dal pulsante (i browser bloccano l'audio
// automatico) e si sospende quando la scheda è nascosta.
import { useEffect, useRef, useState } from 'react';


export default function Sound() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const timer = useRef(0);

  const ping = () => {
    const ctx = ctxRef.current; const out = master.current;
    if (!ctx || !out || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.14);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.2);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.22);
  };
  const loop = () => { ping(); timer.current = window.setTimeout(loop, 6500 + Math.random() * 7000); };

  const build = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // silenzio della sala
    const len = ctx.sampleRate * 3; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    const ng = ctx.createGain(); ng.gain.value = 0.35;
    noise.connect(lp).connect(ng).connect(out); noise.start();
    // proiettore: un secondo di nastro con 24 scatti, in ciclo
    const sr = ctx.sampleRate; const pb = ctx.createBuffer(1, sr, sr); const p = pb.getChannelData(0);
    for (let f = 0; f < 24; f++) { const s0 = Math.floor((f / 24) * sr); for (let i = 0; i < 240; i++) p[s0 + i] = (Math.random() * 2 - 1) * Math.exp(-i / 40) * (f % 2 ? 0.6 : 1); }
    const proj = ctx.createBufferSource(); proj.buffer = pb; proj.loop = true;
    const pf = ctx.createBiquadFilter(); pf.type = 'bandpass'; pf.frequency.value = 2300; pf.Q.value = 0.8; const pg = ctx.createGain(); pg.gain.value = 0.55;
    proj.connect(pf).connect(pg).connect(out); proj.start();
    // motore del proiettore
    const mo = ctx.createOscillator(); const mg = ctx.createGain(); mo.type = 'triangle'; mo.frequency.value = 72; mg.gain.value = 0.07; mo.connect(mg).connect(out); mo.start();
    ctxRef.current = ctx; master.current = out;
  };

  const toggle = () => {
    if (!ctxRef.current) build();
    const ctx = ctxRef.current!; const out = master.current!;
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
    if (!on) {
      ctx.resume(); out.gain.linearRampToValueAtTime(0.5, t + 1.8);
      window.clearTimeout(timer.current); timer.current = window.setTimeout(loop, 2500);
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
