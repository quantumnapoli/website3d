'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger } from '@lab/kit/motion';
import { Flip } from 'gsap/Flip';
import { PRODUCTS, SCALE, url, type Product } from '@/lib/content';
import { whenEngaged } from '@/lib/engage';

const CATS = [
  { id: 'tutti', label: 'Tutti' },
  { id: 'grani', label: 'Grani 1 kg' },
  { id: 'cialde', label: 'Cialde ESE' },
  { id: 'capsule', label: 'Capsule' },
  { id: 'accessori', label: 'Accessori' },
] as const;
type Cat = (typeof CATS)[number]['id'];

const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p])) as Record<string, Product>;

export default function Catalog() {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  const [cat, setCat] = useState<Cat>('tutti');
  const flipState = useRef<Flip.FlipState | null>(null);

  useEffect(() => whenEngaged(() => {
    initMotion();
    gsap.registerPlugin(Flip);
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 900px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;
      // la luce torna calda: l'orlo superiore si apre come un petalo
      gsap.fromTo(q('.cat-skin'), { clipPath: 'ellipse(40% 0% at 50% 0%)' }, {
        clipPath: 'ellipse(120% 100% at 50% 0%)', ease: 'sine.inOut',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 20%', scrub: 0.6 },
      });
      // packshot ufficiali in compositing lungo la scala Arabica → Robusta
      q<HTMLElement>('.sc-bag').forEach((b, i) => {
        gsap.fromTo(b, { y: 120 + i * 18, rotate: (i % 2 ? 5 : -5), autoAlpha: 0 }, {
          y: 0, rotate: 0, autoAlpha: 1, ease: 'power2.out',
          scrollTrigger: { trigger: q('.scale')[0], start: 'top 85%', end: 'top 35%', scrub: 0.8 },
        });
        if (wide) gsap.to(b.querySelector('img'), { yPercent: -6 - (i % 3) * 3, ease: 'none', scrollTrigger: { trigger: q('.scale')[0], start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      gsap.fromTo(q('.sc-axis i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: q('.scale')[0], start: 'top 75%', end: 'top 40%', scrub: 0.5 } });
      ScrollTrigger.batch(q('.card'), {
        start: 'top 92%',
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.07, duration: 0.8, ease: 'power2.out', overwrite: true }),
      });
    });
    return () => mm.revert();
  }), []);

  // filtro con transizione Flip (le card scivolano al loro posto)
  const choose = (c: Cat) => {
    if (c === cat) return;
    if (grid.current) flipState.current = Flip.getState(grid.current.querySelectorAll('.card'));
    setCat(c);
  };
  useEffect(() => {
    const st = flipState.current;
    if (!st || !grid.current) return;
    flipState.current = null;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    Flip.from(st, {
      duration: reduce ? 0 : 0.6, ease: 'power2.inOut', absolute: true, nested: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: reduce ? 0 : 0.45 }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: reduce ? 0 : 0.3 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
  }, [cat]);

  const list = PRODUCTS.filter((p) => cat === 'tutti' || p.cat === cat);

  return (
    <section id="tazzina" ref={root} className="catalog" aria-labelledby="cat-title">
      <div className="cat-skin" aria-hidden="true" />
      <header className="cat-head">
        <p className="kicker">Capitolo V · Tazzina</p>
        <h2 id="cat-title">Le miscele che escono <em>da quello stabilimento</em>.</h2>
        <p className="lede">«Una selezione, non un catalogo»: poche miscele, ognuna con un profilo e un momento. Prodotti, formati e prezzi come pubblicati sullo shop ufficiale.</p>
      </header>

      <div className="scale" role="group" aria-labelledby="scale-title">
        <h3 id="scale-title" className="scale-title">La scala delle miscele bar <span>dalla dolcezza dell’Arabica al corpo della Robusta</span></h3>
        <div className="sc-axis" aria-hidden="true"><i /><span className="a">100% Arabica</span><span className="r">100% Robusta</span></div>
        <ul className="sc-bags">
          {SCALE.map((s) => {
            const p = byId[s.id];
            return (
              <li key={s.id} className="sc-bag" style={{ ['--x' as string]: (100 - s.arabica) / 100 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt={`Confezione ${p.name} 1 kg, packshot ufficiale`} width={p.w} height={p.h} loading="lazy" decoding="async" />
                <p className="sc-name">{s.name}</p>
                <p className="sc-blend"><span className="ar" style={{ ['--a' as string]: s.arabica / 100 }} aria-hidden="true" />{s.arabica}% Arabica · {100 - s.arabica}% Robusta</p>
              </li>
            );
          })}
        </ul>
        <p className="source">Composizioni: <a href={url('/miscele-caffe-napoletano/')} target="_blank" rel="noopener">brascafe.it — Miscele caffè napoletano ↗</a> · packshot: brascafe.it</p>
      </div>

      <div className="tabs" role="group" aria-label="Filtra il catalogo per formato">
        {CATS.map((c) => (
          <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => choose(c.id)}>{c.label}</button>
        ))}
      </div>

      <ul className="grid" ref={grid} aria-live="polite">
        {list.map((p) => (
          <li key={p.id} className={`card${p.cut ? '' : ' card-plate'}`} data-flip-id={p.id} style={{ ['--tone' as string]: p.tone }}>
            <div className="card-media">
              <span className="blob" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} alt={`${p.name} — ${p.kind}, foto ufficiale`} width={p.w} height={p.h} loading="lazy" decoding="async" />
              {p.out && <span className="badge">Esaurito</span>}
            </div>
            <div className="card-body">
              <p className="card-kind">{p.kind}</p>
              <h3>{p.name}</h3>
              {p.blend && <p className="card-blend">{p.blend}</p>}
              <p className="card-notes">{p.notes}</p>
              <p className="card-format">{p.format}</p>
              <div className="card-foot">
                <p className="price">{p.price}</p>
                <a href={url(p.href)} target="_blank" rel="noopener">{p.out ? 'Vedi la scheda' : 'Acquista'}<span className="sr-only"> {p.name} sullo shop ufficiale (nuova scheda)</span> <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="fineprint">Prezzi e disponibilità rilevati sullo shop ufficiale il 29/11/2026: fanno fede quelli su brascafe.it. * Marchi di terzi citati solo per indicare la compatibilità.</p>

      <div className="cat-cta">
        <p>Non sai quale scegliere? La torrefazione ha scritto una guida per metodo, intensità e aroma.</p>
        <div>
          <a className="btn btn-solid" href={url('/catalogo/')} target="_blank" rel="noopener">Apri lo shop ufficiale ↗</a>
          <a className="btn btn-line" href={url('/come-scegliere-il-caffe/')} target="_blank" rel="noopener">Come scegliere il caffè ↗</a>
        </div>
      </div>
    </section>
  );
}
