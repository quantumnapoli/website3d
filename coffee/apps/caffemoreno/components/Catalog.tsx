'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { LINES, PRODUCTS, SHOP, type Line } from '@/lib/data';

const lineOf = (l: Line) => LINES.find((x) => x.id === l)!;

export default function Catalog() {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const st = useRef<ScrollTrigger | null>(null);
  const [current, setCurrent] = useState<Line | null>(null);

  useEffect(() => {
    initMotion();
    const el = root.current!, vp = viewport.current!, tr = track.current!;
    const cards = [...tr.querySelectorAll<HTMLElement>('.card')];
    const bar = el.querySelector<HTMLElement>('.catalogo__bar i');
    const reduce = prefersReducedMotion();
    // setup in un task separato: la hydration resta breve (TBT)
    let ctx: gsap.Context | null = null;
    const timer = window.setTimeout(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 761px)', () => {
        if (reduce) {
          // niente pin: il carosello resta trascinabile e scorre in orizzontale
          vp.style.overflowX = 'auto';
          return;
        }
        const dist = () => Math.max(0, tr.scrollWidth - vp.clientWidth);
        const tween = gsap.to(tr, {
          x: () => -dist(),
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: () => '+=' + dist(),
            pin: true,
            scrub: 0.6,
            refreshPriority: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (bar) bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
              // la velocità inclina le card
              const v = gsap.utils.clamp(-14, 14, self.getVelocity() / -260);
              skewTo(v);
            },
          },
        });
        st.current = tween.scrollTrigger!;
        const skewers = cards.map((c) => gsap.quickTo(c, 'skewX', { duration: 0.5, ease: 'power3.out' }));
        const skewTo = (v: number) => skewers.forEach((q) => q(v));
        const reset = () => skewTo(0);
        ScrollTrigger.addEventListener('scrollEnd', reset);

        // trascinamento con mouse/penna: converte il drag in scroll verticale
        let down = false, sx = 0, sy = 0, moved = 0;
        const onDown = (e: PointerEvent) => {
          if (e.pointerType === 'touch' || e.button !== 0) return;
          down = true; moved = 0; sx = e.clientX; sy = window.scrollY;
          vp.setPointerCapture(e.pointerId);
        };
        const onMove = (e: PointerEvent) => {
          if (!down) return;
          const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
          const y = sy - dx * 1.4;
          const lenis = window.__lab?.lenis;
          if (lenis) lenis.scrollTo(y, { immediate: false, lerp: 0.2 } as never); else window.scrollTo(0, y);
        };
        const onUp = (e: PointerEvent) => { down = false; try { vp.releasePointerCapture(e.pointerId); } catch { /* */ } };
        const onClick = (e: MouseEvent) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } };
        vp.addEventListener('pointerdown', onDown);
        vp.addEventListener('pointermove', onMove);
        vp.addEventListener('pointerup', onUp);
        vp.addEventListener('pointercancel', onUp);
        vp.addEventListener('click', onClick, true);
        return () => {
          vp.removeEventListener('pointerdown', onDown);
          vp.removeEventListener('pointermove', onMove);
          vp.removeEventListener('pointerup', onUp);
          vp.removeEventListener('pointercancel', onUp);
          vp.removeEventListener('click', onClick, true);
          ScrollTrigger.removeEventListener('scrollEnd', reset);
          st.current = null;
        };
      });
      // ingresso delle card a raffica
      if (!reduce) {
        gsap.from(cards.slice(0, 5), {
          yPercent: 30, rotate: 4, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06,
          scrollTrigger: { trigger: el, start: 'top 75%', once: true },
        });
      }
    }, el); }, 0);
    // linea attiva in base alla card più vicina al centro
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setCurrent((en.target as HTMLElement).dataset.line as Line); });
    }, { root: null, rootMargin: '0px -45% 0px -45%', threshold: 0 });
    cards.forEach((c) => c.dataset.line && io.observe(c));
    return () => { clearTimeout(timer); io.disconnect(); ctx?.revert(); };
  }, []);

  const jump = (l: Line) => {
    const tr = track.current!, vp = viewport.current!;
    const card = tr.querySelector<HTMLElement>(`.card[data-line="${l}"]`);
    if (!card) return;
    const target = card.offsetLeft - parseFloat(getComputedStyle(tr).paddingLeft || '0');
    const s = st.current;
    if (s) {
      const dist = Math.max(1, tr.scrollWidth - vp.clientWidth);
      const y = s.start + (Math.min(target, dist) / dist) * (s.end - s.start);
      const lenis = window.__lab?.lenis;
      if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      vp.scrollTo({ left: card.offsetLeft - 16, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
    setCurrent(l);
  };

  return (
    <section id="catalogo" className="catalogo" data-section ref={root} aria-labelledby="catalogo-t">
      <div className="catalogo__pin">
        <div className="catalogo__head">
          <div>
            <span className="kicker" style={{ color: 'var(--red-hi)' }}>06 · Le miscele</span>
            <h2 id="catalogo-t" className="display" data-burst>Il catalogo <em>reale</em></h2>
          </div>
          <div className="chips" role="group" aria-label="Vai a una linea">
            {LINES.map((l) => (
              <button key={l.id} className="chip" aria-pressed={current === l.id} onClick={() => jump(l.id)}>{l.label}</button>
            ))}
          </div>
        </div>

        <div className="catalogo__viewport" ref={viewport} tabIndex={0} aria-label="Carosello dei prodotti: trascina o scorri">
          <div className="track" ref={track}>
            {PRODUCTS.map((p, i) => {
              const l = lineOf(p.line);
              return (
                <article className="card" key={p.id} data-tone={p.tone} data-line={p.line}>
                  <div className="card__stage">
                    <span className="card__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <span className="card__line kicker">{l.label}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/products/${p.img}.webp`} width={p.w} height={p.h} alt={`${p.name} — foto prodotto ufficiale Caffè Moreno`} loading="lazy" decoding="async" draggable={false} />
                  </div>
                  <div className="card__body">
                    <h3>{p.name}</h3>
                    <span className="card__fmt">{p.format}</span>
                    <p className="card__desc">{p.desc}</p>
                    <div className="card__cta">
                      {p.shop ? (
                        <a className="buy" href={p.shop} target="_blank" rel="noopener">Acquista sullo shop <span aria-hidden="true">↗</span><span className="sr-only">: {p.name}</span></a>
                      ) : (
                        <a href="#horeca">Per bar e Horeca <span aria-hidden="true">↘</span><span className="sr-only">: {p.name}</span></a>
                      )}
                      <a href={l.url} target="_blank" rel="noopener">Scheda {l.label} <span aria-hidden="true">↗</span></a>
                    </div>
                  </div>
                </article>
              );
            })}
            <div className="card card--end">
              <p className="display">Tutte le miscele, a casa.</p>
              <p>Capsule, cialde, macinato e grani sono in vendita sullo shop ufficiale Caffè Moreno.</p>
              <a className="btn btn--ink" href={SHOP} target="_blank" rel="noopener">Vai allo shop <span className="arrow">↗</span></a>
              <a className="btn" href="#horeca" style={{ borderColor: '#fff' }}>Sei un bar? <span className="arrow">↘</span></a>
            </div>
          </div>
        </div>
        <div className="catalogo__foot">
          <span>Foto e descrizioni: caffemoreno.it e caffemorenoshop.it. *I marchi Nespresso®, A Modo Mio®, Lavazza®, Espresso Point® non sono di proprietà di Caffè Moreno srl.</span>
          <span className="catalogo__bar" aria-hidden="true"><i /></span>
        </div>
      </div>
    </section>
  );
}
