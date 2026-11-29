'use client';
import { useEffect, useRef, useState } from 'react';
import { useAfterLoad } from '@/lib/useAfterLoad';
import { useGsap, gsap, ScrollTrigger, reveal } from '@/lib/useGsap';
import { GROUPS, ITEMS, SYSTEMS, SHOP, type Item } from '@/lib/data';

export default function Collezione() {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  const [g, setG] = useState<Item['group'] | 'all'>('all');
  const first = useRef(true);
  const ready = useAfterLoad();
  const list = g === 'all' ? ITEMS : ITEMS.filter((i) => i.group === g);

  useGsap(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    reveal(q('.head > *'), q('.head')[0], 'top 80%');
    // allestimento: le opere entrano a gruppi (classi CSS, nessun calcolo di trasformazioni per elemento)
    const works = q('.works')[0] as HTMLElement;
    works.classList.add('pre');
    const io = new IntersectionObserver((en) => {
      let k = 0;
      en.forEach((x) => { if (x.isIntersecting) { const e = x.target as HTMLElement; e.style.transitionDelay = `${(k++) * 0.1}s`; e.classList.add('in'); io.unobserve(e); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    q('.work-card').forEach((c) => io.observe(c));
    reveal(q('.systems li'), q('.systems')[0], 'top 80%');
    return () => { io.disconnect(); works.classList.remove('pre'); };
  });

  // cambio di sala del catalogo: riallestimento lento
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const cards = grid.current?.querySelectorAll('.work-card');
    if (cards && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cards.forEach((c) => c.classList.add('in'));
      gsap.fromTo(cards, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power2.out', stagger: 0.05, overwrite: true });
    }
    ScrollTrigger.refresh();
  }, [g]);

  return (
    <section id="collezione" data-room="collezione" className="collezione" ref={root} aria-labelledby="h-collezione">
      <div className="room-wrap">
        <div className="head">
          <div className="panel">
            <span className="room-n">Sala V</span>
            <p className="eyebrow">Inventario della collezione</p>
            <h2 id="h-collezione" className="display">Cialde, capsule, grani</h2>
          </div>
          <p className="aside">
            Una selezione dal catalogo dello shop ufficiale, con le fotografie di prodotto originali. Nomi, formati e prezzi
            sono quelli pubblicati su caffeopera.com al 29/11/2026: per disponibilità e prezzi aggiornati fa fede lo shop.
          </p>
        </div>

        <ul className="filters" aria-label="Filtra il catalogo">
          {GROUPS.map((x) => (
            <li key={x.key}>
              <button type="button" aria-pressed={g === x.key} onClick={() => setG(x.key)}>{x.label}</button>
            </li>
          ))}
        </ul>

        <ul className="works" ref={grid} aria-live="polite">
          {list.map((it) => (
            <li className="work-card" key={it.inv}>
              <a className="pic" href={it.href} target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ready ? it.img : undefined} alt="" width={640} height={800} loading="lazy" decoding="async" />
              </a>
              <div className="label">
                <span className="inv">Inv. {it.inv} · {it.technique}</span>
                <b>{it.title}</b>
                <span className="sr-only">{it.alt}.</span>
                <span className="meta">
                  <span className="price">{it.price}</span>
                  <a className="link" href={it.href} target="_blank" rel="noopener">Nello shop ↗<span className="sr-only">: {it.title}</span></a>
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="cta-row">
          <a className="btn solid" href={SHOP} target="_blank" rel="noopener">Visita lo shop ufficiale <span className="arrow" aria-hidden="true">↗</span></a>
          <span className="caption">Spedizione in 24/48 h, gratuita da 29 € di spesa.</span>
        </div>

        <div className="systems">
          <h3 className="display">Il nostro caffè nei vari sistemi</h3>
          <ul>
            {SYSTEMS.map((s) => (
              <li key={s.name}><a href={s.href} target="_blank" rel="noopener">{s.name}<span aria-hidden="true">↗</span></a></li>
            ))}
          </ul>
          <p className="disc">
            * Nespresso®, Nescafé Dolce Gusto®, A Modo Mio®, Espresso Point®, Bialetti®, Uno System®, Lavazza Firma®, Fior Fiore Coop®, Lui®, Essse®,
            Mitaca® sono marchi dei rispettivi titolari, non di proprietà di FRABAR SRL né di aziende collegate: le capsule Caffè OPERA sono compatibili.
          </p>
        </div>
      </div>
    </section>
  );
}
