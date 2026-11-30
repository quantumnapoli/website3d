'use client';
import { useEffect, useState } from 'react';

// Un solo segnale condiviso: tutte le sale passano a "pronto" nello stesso task (un unico render React).
let done = false;
const subs = new Set<(v: boolean) => void>();
let scheduled = false;
function schedule(delay: number) {
  if (scheduled) return;
  scheduled = true;
  const fire = () => window.setTimeout(() => { done = true; subs.forEach((f) => f(true)); }, delay);
  if (document.readyState === 'complete') fire(); else window.addEventListener('load', fire, { once: true });
}

/** true dopo l'evento load (+ un attimo): le immagini sotto la piega non competono con il primo paint. */
export function useAfterLoad(delay = 250) {
  const [ok, setOk] = useState(done);
  useEffect(() => {
    if (done) { setOk(true); return; }
    subs.add(setOk);
    schedule(delay);
    return () => { subs.delete(setOk); };
  }, [delay]);
  return ok;
}
