'use client';
import { useEffect, useRef, useState } from 'react';
import type { SceneManager } from '@/scene/SceneManager';
import { COMPONENTS, DEFAULT_PARAMS, decodeParams, encodeParams, weight, type ArchParams } from '@/scene/architecture';
import { detectCapabilities } from '@/scene/capabilities';
import { audio } from '@/audio/AudioEngine';
import { bus } from '@/lib/bus';
import { StudioPanel } from './StudioPanel';
import { SoundToggle } from './SoundToggle';
import { OctagonFallback } from './OctagonFallback';

const name = (p: ArchParams) => {
  const on = COMPONENTS.filter((_, i) => p.on[i]);
  return on.length ? on.map((c) => c.name).join(' · ') : 'Silence';
};

/** Sound Architecture Studio: eight components compose an audiovisual architecture. */
export function StudioApp() {
  const shell = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SceneManager | null>(null);
  const [params, setParams] = useState<ArchParams>(DEFAULT_PARAMS);
  const [nogl, setNogl] = useState(false);
  const [status, setStatus] = useState('');
  const paramsRef = useRef(params);
  paramsRef.current = params;

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const fromUrl = decodeParams(q.get('a'), q.get('s'));
    const initial = fromUrl ?? DEFAULT_PARAMS;
    setParams(initial);
    const caps = detectCapabilities();
    if (!caps.webgl) { setNogl(true); return; }
    let dead = false;
    const engine = import('@/scene/SceneManager');
    bus.task('engine', engine);
    bus.task('scene', engine.then(({ SceneManager }) => {
      if (dead || !canvas.current) return;
      const sm = new SceneManager(canvas.current, { mode: 'studio', mobile: caps.mobile, reducedMotion: caps.reducedMotion });
      sm.setArchitecture(initial);
      scene.current = sm;
      return sm.ready;
    }));
    audio?.setSeed(initial.seed);
    return () => { dead = true; scene.current?.dispose(); scene.current = null; };
  }, []);

  const apply = (p: ArchParams, announce = '') => {
    setParams(p);
    scene.current?.setArchitecture(p);
    audio?.setSeed(p.seed);
    audio?.setLevels(p.on.map((_, i) => weight(p, i)));
    const { a, s } = encodeParams(p);
    window.history.replaceState(null, '', `/studio?a=${a}&s=${s}`);
    if (announce) setStatus(announce);
  };

  useEffect(() => {
    if (audio?.playing) audio.setLevels(params.on.map((_, i) => weight(params, i)));
  }, [params]);

  const reset = () => apply(DEFAULT_PARAMS, 'Architecture reset to the default configuration.');
  const reseed = () => apply({ ...params, seed: 1 + Math.floor(Math.random() * 9999) }, 'New seed generated.');

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: 'My Sound Architecture', url });
      else { await navigator.clipboard.writeText(url); setStatus('Link copied to the clipboard.'); }
    } catch { /* user cancelled */ }
  };

  const fullscreen = () => {
    const el = shell.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().catch(() => setStatus('Fullscreen is not available in this browser.'));
  };

  const poster = async () => {
    const sm = scene.current;
    if (!sm) return;
    const W = 1600, H = 2263; // ISO A proportions
    const shot = sm.capture(W, Math.round(W * 0.92));
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#08090B';
    g.fillRect(0, 0, W, H);
    g.drawImage(shot, 0, 230);
    const logo = new Image();
    logo.src = '/assets/official/go-logo-outlines.png';
    await logo.decode().catch(() => undefined);
    g.drawImage(logo, 96, 96, 320, 115);
    await document.fonts.ready;
    g.fillStyle = '#A4A6AA';
    g.font = '500 22px "IBM Plex Mono"';
    g.textAlign = 'right';
    g.fillText('SOUND ARCHITECTURE STUDIO', W - 96, 128);
    g.fillText(`SEED ${String(params.seed).padStart(4, '0')}`, W - 96, 162);
    g.textAlign = 'left';
    g.fillStyle = '#F1F0EC';
    g.font = '460 112px "Space Grotesk Variable"';
    const y0 = 230 + Math.round(W * 0.92) + 120;
    g.fillText('My Sound', 96, y0);
    g.fillText('Architecture.', 96, y0 + 108);
    g.font = '500 22px "IBM Plex Mono"';
    COMPONENTS.forEach((comp, i) => {
      const x = 96 + (i % 4) * 360, y = y0 + 200 + Math.floor(i / 4) * 84;
      g.fillStyle = params.on[i] ? '#F1F0EC' : '#5d6065';
      g.fillText(`${comp.n} ${comp.name.toUpperCase()}`, x, y);
      g.strokeStyle = '#3a3c40'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y + 24); g.lineTo(x + 300, y + 24); g.stroke();
      if (params.on[i]) { g.strokeStyle = '#F1F0EC'; g.beginPath(); g.moveTo(x, y + 24); g.lineTo(x + 300 * weight(params, i), y + 24); g.stroke(); }
    });
    g.fillStyle = '#A4A6AA';
    g.font = '400 18px "IBM Plex Mono"';
    g.fillText('GIUSEPPE OTTAVIANI — THE SOUND ARCHITECT', 96, H - 96);
    g.textAlign = 'right';
    g.fillText('Generated by a visitor. Not an official release.', W - 96, H - 96);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `sound-architecture-${params.seed}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setStatus('Poster exported as PNG.');
    }, 'image/png');
  };

  return (
    <div ref={shell} className="studio">
      <div className="studio__stage">
        <canvas ref={canvas} className="studio__canvas" aria-label="Interactive 3D architecture. Drag to orbit, scroll or pinch to zoom." />
        {nogl && <OctagonFallback />}
        <p className="studio__hint mono-s dim" aria-hidden>Drag to explore · scroll to zoom</p>
      </div>
      <aside className="studio__side" aria-label="Studio controls">
        <p className="mono"><span className="ch-n">06</span> / Sound Architecture Studio</p>
        <h1 className="studio__title">Compose a space.</h1>
        <p className="small dim">Eight components. Each one changes geometry, density, symmetry, material, light, depth, movement — and a layer of sound on a shared clock.</p>
        <StudioPanel params={params} onChange={(p) => apply(p)} />
        <div className="studio__seed mono">
          <span className="dim">Seed</span>
          <input aria-label="Seed" inputMode="numeric" value={params.seed} onChange={(e) => { const v = parseInt(e.target.value || '1', 10); if (v > 0 && v < 100000) apply({ ...params, seed: v }); }} />
          <button className="link" onClick={reseed}>New seed</button>
          <span className="dim studio__name">{name(params)}</span>
        </div>
        <div className="studio__actions">
          <SoundToggle onToggle={(on) => on && audio.setLevels(paramsRef.current.on.map((_, i) => weight(paramsRef.current, i)))} />
          <button className="btn btn--ghost" onClick={poster}>Export poster</button>
          <button className="btn btn--ghost" onClick={share}>Share</button>
          <button className="btn btn--ghost" onClick={fullscreen}>Fullscreen</button>
          <button className="btn btn--ghost" onClick={reset}>Reset</button>
        </div>
        <p className="note" style={{ marginTop: 18 }}><b>About the sound.</b> No stems from Giuseppe Ottaviani were provided: every layer is synthesised live in your browser from original, neutral demo material written for this Studio. It is not music by the artist.</p>
        <p className="sr-only" role="status" aria-live="polite">{status}</p>
        {status && <p className="mono-s dim" aria-hidden style={{ marginTop: 10 }}>{status}</p>}
      </aside>
    </div>
  );
}
