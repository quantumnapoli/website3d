'use client';
import { useEffect, useRef, useState } from 'react';
import { audio } from '@/audio/AudioEngine';

/** SOUND OFF / ON with eight real level bars from the analyser. */
export function SoundToggle({ onToggle }: { onToggle?: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  const [supported, setSupported] = useState(true);
  const bars = useRef<HTMLSpanElement[]>([]);

  useEffect(() => {
    if (!audio) { setSupported(false); return; }
    setOn(audio.playing);
    const off = audio.subscribe((v) => { setOn(v); onToggle?.(v); });
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const { bands } = audio.levels(8);
      bars.current.forEach((b, i) => b && (b.style.transform = `scaleY(${0.12 + Math.min(1, bands[i] * 1.6) * 0.88})`));
    };
    tick();
    return () => { cancelAnimationFrame(raf); off(); };
  }, [onToggle]);

  if (!supported) return null;
  return (
    <button className="sound" aria-pressed={on} onClick={() => audio.toggle()} aria-label={on ? 'Turn sound off' : 'Turn sound on (original demo material)'}>
      <span className="sound__bars" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => <span key={i} ref={(el) => { if (el) bars.current[i] = el; }} />)}
      </span>
      <span className="mono">Sound {on ? 'On' : 'Off'}</span>
    </button>
  );
}
