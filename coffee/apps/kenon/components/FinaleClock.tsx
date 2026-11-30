'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';

/** Epilogo: l'orologio del prologo torna e le lancette si riavvolgono, fino al buio.
 *  La sequenza viene montata solo quando la sezione si avvicina (non compete con l'hero al caricamento). */
export default function FinaleClock() {
  const box = useRef<HTMLDivElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '200% 0px' });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    initMotion();
    const fin = document.getElementById('finale');
    if (!fin) return;
    if (prefersReducedMotion()) { seq.current?.setProgress(0.75); return; }
    // entrando nell'epilogo il tempo scorre all'indietro: dalle lancette in moto al quadrante che emerge dal buio
    const st = ScrollTrigger.create({
      trigger: fin, start: 'top bottom', end: 'bottom bottom', scrub: true,
      onUpdate: (self) => seq.current?.setProgress(1 - self.progress),
      onRefresh: (self) => seq.current?.setProgress(1 - self.progress),
    });
    ScrollTrigger.refresh();
    return () => st.kill();
  }, [near]);

  return (
    <div ref={box} className="fin__bg" aria-hidden="true">
      {near && <ScrollSequence ref={seq} className="fin__seq" base="/seq/clock" fit="cover" initial={1} />}
    </div>
  );
}
