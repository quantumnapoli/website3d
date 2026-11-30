'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrubVideo, type ScrubVideoHandle } from '@lab/kit/react';
import { useGsap, gsap, ScrollTrigger, reveal } from '@/lib/useGsap';
import { BLENDS } from '@/lib/data';

const COLS = BLENDS.filter((b) => b.robusta !== undefined);

export default function Materia() {
  const root = useRef<HTMLElement>(null);
  const vid = useRef<ScrubVideoHandle>(null);
  const box = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  // il video (1,3 MB, all-intra) si monta solo quando la vetrina è vicina
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '1200px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGsap(root, ({ reduce }, el) => {
    const q = gsap.utils.selector(el);
    if (reduce) { vid.current?.setProgress(0.85); return; }
    // le colonne crescono dal pavimento come sculture minimali
    q('.col').forEach((c, i) => {
      const s = gsap.utils.selector(c);
      gsap.fromTo(s('.bar'), { clipPath: 'inset(100% 0% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out',
        scrollTrigger: { trigger: q('.cols')[0], start: `top ${82 - i * 4}%`, end: 'bottom 70%', scrub: 0.6 },
      });
    });
    reveal(q('.head > *'), q('.head')[0], 'top 80%');
    // vetrina: il video segue lo scroll (scrub), un dolly lento verso la tazzina
    const v = q('.vetrina')[0];
    ScrollTrigger.create({ trigger: v, start: 'top 85%', end: 'bottom 25%', scrub: true, onUpdate: (st) => vid.current?.setProgress(st.progress) });
    gsap.fromTo(v, { clipPath: 'inset(12% 18% 12% 18%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power1.out', scrollTrigger: { trigger: v, start: 'top 90%', end: 'top 35%', scrub: 0.5 } });
    reveal(q('.notes > div'), q('.notes')[0], 'top 80%');
  });

  return (
    <section id="materia" data-room="materia" className="materia" ref={root} aria-labelledby="h-materia">
      <div className="room-wrap">
        <div className="head">
          <div className="panel">
            <span className="room-n">Sala IV</span>
            <p className="eyebrow">La materia · Proporzioni</p>
            <h2 id="h-materia" className="display">Robusta e Arabica, in proporzione</h2>
          </div>
          <p className="lead">Ogni miscela è una composizione dichiarata. Tre colonne, tre ricette: la parte scura è Robusta, la parte chiara è Arabica.</p>
        </div>

        <div className="cols" role="list">
          {COLS.map((b) => (
            <figure className="col" role="listitem" key={b.key} style={{ margin: 0 }}>
              <div className="base"><div className="bar" aria-hidden="true">
                <div className="seg ar" style={{ height: `${b.arabica}%` }}><span>Arabica {b.arabica}%</span></div>
                <div className="seg ro" style={{ height: `${b.robusta}%` }}><span>Robusta {b.robusta}%</span></div>
                <div className="cap" style={{ background: b.color }} />
              </div></div>
              <figcaption className="label">
                <span className="pct">{b.robusta}/{b.arabica}</span>
                <b>{b.name}</b>
                {b.composition}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="studio">
          <figure className="vetrina" ref={box} style={{ margin: 0 }}>
            {near ? <ScrubVideo ref={vid} src="/media/cup.mp4" poster="/media/cup-poster.webp" label="Sequenza CGI: un filo di espresso riempie una tazzina bianca su un piedistallo di pietra e la crema si apre" /> : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/media/cup-poster.webp" alt="" width={1280} height={720} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
            <span className="cgi">CGI · rappresentazione</span>
          </figure>
          <div className="notes">
            <div>
              <span className="k">La torrefazione</span>
              <blockquote>«La magia di un’arte, quella della torrefazione, che per noi non conosce segreti.»</blockquote>
            </div>
            <div>
              <span className="k">Donatello · fiamma diretta</span>
              <p>Il decaffeinato Donatello nasce da una particolare tostatura a fiamma diretta e, grazie a particolari tecnologie, conserva le caratteristiche del classico espresso napoletano con solo lo 0,01% di caffeina.</p>
            </div>
            <div>
              <span className="k">In tazzina</span>
              <p>Un caffè cremoso, dal profumo intenso, persistente e vellutato. Nella vetrina, <i>Studio per una tazzina</i>: sequenza CGI di 6 secondi guidata dallo scroll.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
