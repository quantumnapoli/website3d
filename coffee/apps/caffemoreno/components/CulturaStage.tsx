'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrubVideo, type ScrubVideoHandle } from '@lab/kit/react';
import { initMotion, gsap, prefersReducedMotion } from '@lab/kit/motion';

/** Il vortice CGI dentro una maschera circolare che si apre con lo scroll; il video è scrubbato. */
export default function CulturaStage() {
  const stage = useRef<HTMLDivElement>(null);
  const vid = useRef<ScrubVideoHandle>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = stage.current!;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '120% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    initMotion();
    const el = stage.current!;
    if (prefersReducedMotion()) { vid.current?.setProgress(0.6); return; }
    let ctx: gsap.Context | null = null;
    const timer = window.setTimeout(() => { ctx = gsap.context(() => {
      gsap.fromTo(el, { clipPath: 'circle(16% at 50% 50%)' }, {
        clipPath: 'circle(75% at 50% 50%)', ease: 'power2.inOut',
        scrollTrigger: { trigger: el, start: 'top 90%', end: 'center 45%', scrub: 0.4 },
      });
      gsap.from(el.querySelector('.cultura__quote p'), {
        yPercent: 40, autoAlpha: 0, ease: 'expo.out', duration: 1,
        scrollTrigger: { trigger: el, start: 'center 70%', toggleActions: 'play none none reverse' },
      });
      gsap.timeline({
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, onUpdate: (s) => vid.current?.setProgress(s.progress) },
      });
    }, el); }, 0);
    return () => { clearTimeout(timer); ctx?.revert(); };
  }, [near]);

  return (
    <div className="cultura__stage" ref={stage}>
      {near ? (
        <ScrubVideo ref={vid} src="/media/vortice.mp4" poster="/media/vortice-poster.webp" label="CGI: la camera attraversa un vortice di espresso" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/media/vortice-poster.webp" alt="" width={960} height={540} loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
      <span className="tag-cgi">CGI · rappresentazione</span>
      <div className="cultura__quote">
        <p>“La tradizione napoletana vuole una tostatura scura e lenta, capace di esaltare la corposità e l’intensità del caffè.”</p>
        <cite>Caffè Moreno · Catalogo, Linea Bar</cite>
      </div>
    </div>
  );
}
