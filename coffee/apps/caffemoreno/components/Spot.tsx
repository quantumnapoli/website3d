'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, prefersReducedMotion } from '@lab/kit/motion';

const SRC_HD = '/media/spot-moreno-1080.mp4';
const SRC_SD = '/media/spot-moreno-720.mp4';
const POSTER = '/media/spot-moreno-poster.webp';

/**
 * Lo spot ufficiale (caffemoreno.it): la cornice si apre da lama diagonale a schermo pieno con lo scroll.
 * Il video si carica solo vicino alla sezione, parte muto quando è in vista e si ferma quando esce.
 * Pausa e audio sono sempre a disposizione (WCAG 2.2.2); con reduced-motion non parte da solo.
 */
export default function Spot() {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [src, setSrc] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  // caricamento pigro: la sorgente si sceglie quando la sezione si avvicina
  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      const px = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
      setSrc(px > 1500 ? SRC_HD : SRC_SD);
      io.disconnect();
    }, { rootMargin: '100% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // in vista → play (se l'utente non l'ha messo in pausa), fuori vista → pausa
  useEffect(() => {
    const v = video.current;
    if (!v || !src) return;
    const reduce = prefersReducedMotion();
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.45) {
        if (!reduce && !userPaused.current) v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    }, { threshold: [0, 0.45] });
    io.observe(frame.current!);
    return () => io.disconnect();
  }, [src]);

  // regia: la cornice si apre, il titolo entra
  useEffect(() => {
    initMotion();
    if (prefersReducedMotion()) return;
    const el = root.current!;
    let ctx: gsap.Context | null = null;
    const timer = window.setTimeout(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desk: '(min-width: 761px)', mob: '(max-width: 760px)' }, (c) => {
        const mob = !!c.conditions?.mob;
        gsap.fromTo('.spot__frame', {
          clipPath: mob ? 'polygon(0 14%, 100% 0, 100% 86%, 0 100%)' : 'polygon(30% 0, 78% 0, 70% 100%, 22% 100%)',
        }, {
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', ease: 'power2.inOut',
          scrollTrigger: { trigger: '.spot__frame', start: 'top 92%', end: 'center 55%', scrub: 0.4 },
        });
        gsap.fromTo('.spot__frame video, .spot__frame .spot__poster', { scale: 1.18 }, {
          scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.spot__frame', start: 'top bottom', end: 'center 50%', scrub: true },
        });
      });
    }, el); }, 0);
    return () => { clearTimeout(timer); ctx?.revert(); };
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) { userPaused.current = false; v.play().catch(() => {}); }
    else { userPaused.current = true; v.pause(); }
  };
  const toggleAudio = () => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) { userPaused.current = false; v.play().catch(() => {}); }
  };

  return (
    <section id="spot" className="spot" data-section aria-labelledby="spot-t" ref={root}>
      <div className="spot__head">
        <span className="kicker" style={{ color: 'var(--red-hi)' }}>Video ufficiale</span>
        <h2 id="spot-t" className="display" data-burst data-velo>Lo spot <em>ufficiale</em></h2>
        <p data-rise>Trenta secondi, una cialda, una tazzina: il vero espresso napoletano raccontato da Caffè Moreno.</p>
      </div>

      <div className="spot__frame" ref={frame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="spot__poster" src={POSTER} width={1600} height={900} alt="" loading="lazy" decoding="async" />
        {src && (
          <video
            ref={video}
            src={src}
            poster={POSTER}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Spot ufficiale Caffè Moreno: una donna prepara un espresso con le cialde in cucina e lo beve in terrazza sul mare."
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
        )}
        <span className="tag-cgi spot__tag">Spot ufficiale · caffemoreno.it</span>
        <div className="spot__ctrl">
          <button type="button" className="spot__btn" onClick={toggle} disabled={!src} aria-label={playing ? 'Metti in pausa lo spot' : 'Riproduci lo spot'}>
            <span aria-hidden="true" className={playing ? 'spot__ic spot__ic--pause' : 'spot__ic spot__ic--play'} />
            {playing ? 'Pausa' : 'Play'}
          </button>
          <button type="button" className="spot__btn" onClick={toggleAudio} disabled={!src} aria-pressed={!muted}>
            {muted ? 'Attiva audio' : 'Disattiva audio'}
          </button>
        </div>
      </div>
      <p className="spot__src">Video: spot ufficiale pubblicato su caffemoreno.it</p>
    </section>
  );
}
