'use client';
// Un solo ricalcolo dei ScrollTrigger quando i font sono pronti. Il refresh automatico su "load" è disattivato:
// tutte le immagini hanno dimensioni esplicite e la sequenza si monta dopo il load, quindi il layout non cambia.
import { useEffect } from 'react';
import { ScrollTrigger, initMotion } from '@lab/kit/motion';

export default function Refresh() {
  useEffect(() => {
    initMotion();
    ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
    let done = false;
    const r = () => { if (!done) { done = true; ScrollTrigger.refresh(); } };
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(r);
    return () => { done = true; };
  }, []);
  return null;
}
