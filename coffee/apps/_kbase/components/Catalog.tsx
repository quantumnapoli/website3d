'use client';
import { useRef, useState, type KeyboardEvent } from 'react';
import { gsap } from '@lab/kit/motion';
import { BAR, CASA, CIALDE, LINKS, type Product } from './data';

const TABS: { id: string; label: string; items: Product[]; href: string; note: string }[] = [
  { id: 'bar', label: 'Linea Bar · grani', items: BAR.filter((p) => p.line === 'bar'), href: LINKS.bar, note: 'Per i professionisti dell’espresso: Arabica e Robusta tostati secondo la tradizione napoletana.' },
  { id: 'cialde', label: 'Cialde & capsule', items: CIALDE, href: LINKS.bar, note: 'Le quattro Origini (Linea Bar) e i formati monodose della Linea Casa.' },
  { id: 'casa', label: 'Linea Casa', items: CASA, href: LINKS.casa, note: 'La ricetta storica di Vittorio Wurzburger, macinata per la moka e per la casa.' },
  { id: 'altro', label: 'Per il bar · solubili & accessori', items: BAR.filter((p) => p.line === 'altro'), href: LINKS.bar, note: 'Creme, solubili, zucchero e la Kenon Art Collection 2026.' },
];

/** raggruppa miscele consecutive che sul sito ufficiale condividono la stessa foto */
function groups(items: Product[]): Product[][] {
  const out: Product[][] = [];
  items.forEach((p) => {
    const last = out[out.length - 1];
    if (last && last[0].img === p.img) last.push(p);
    else out.push([p]);
  });
  return out;
}

export default function Catalog() {
  const [tab, setTab] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const select = (i: number, focus = false) => {
    if (i === tab) return;
    setTab(i);
    if (focus) (tabsRef.current?.querySelectorAll('button')[i] as HTMLElement | undefined)?.focus();
    requestAnimationFrame(() => {
      const cards = gridRef.current?.querySelectorAll('.card');
      if (cards && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        gsap.fromTo(cards, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, ease: 'power3.out' });
    });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') select((tab + 1) % TABS.length, true);
    if (e.key === 'ArrowLeft') select((tab - 1 + TABS.length) % TABS.length, true);
  };
  const t = TABS[tab];

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Linee di prodotto" ref={tabsRef} onKeyDown={onKey}>
        {TABS.map((x, i) => (
          <button
            key={x.id}
            id={`tab-${x.id}`}
            role="tab"
            type="button"
            className="tab"
            aria-selected={i === tab}
            aria-controls={`panel-${x.id}`}
            tabIndex={i === tab ? 0 : -1}
            onClick={() => select(i)}
          >
            {x.label}
            <span className="c">{String(x.items.length).padStart(2, '0')}</span>
          </button>
        ))}
      </div>
      <div id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} ref={gridRef}>
        <p className="coll__note" style={{ marginTop: 0, marginBottom: 28 }}>{t.note}</p>
        <div className="grid">
          {groups(t.items).map((g) => {
            const p = g[0];
            const poster = p.img.includes('/o-') || p.img.includes('art-collection');
            const plate = (
              <div className={`card__plate${poster ? ' card__plate--poster' : ''}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt={g.length > 1 ? `Confezione Linea Bar — foto ufficiale Caffè Kenon (${g.map((x) => x.name).join(', ')})` : `${p.name} — foto ufficiale Caffè Kenon`} width={p.w} height={p.h} loading="lazy" decoding="async" />
              </div>
            );
            if (g.length === 1)
              return (
                <article key={p.name} className="card">
                  {plate}
                  <div className="card__body">
                    <div className="card__top">
                      <h3>{p.name}</h3>
                      {p.tag && <span className="card__tag">{p.tag}</span>}
                    </div>
                    <p>{p.desc}</p>
                    <div className="card__fmt">{p.format}</div>
                  </div>
                </article>
              );
            return (
              <article key={p.name} className="card card--group">
                {plate}
                <div className="card__body">
                  <div className="card__fmt" style={{ borderTop: 0, paddingTop: 0, marginBottom: 6 }}>Stessa confezione · {g.length} miscele · {p.format}</div>
                  <ul className="blends">
                    {g.map((x) => (
                      <li key={x.name}>
                        <h3>{x.name}</h3>
                        <p>{x.desc}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
        <p className="coll__note">
          Descrizioni e formati come pubblicati su kenon.it · foto prodotto ufficiali · nessun prezzo è pubblicato dal brand.{' '}
          <a className="src" href={t.href} target="_blank" rel="noopener">Scheda completa su kenon.it ↗</a>
        </p>
      </div>
    </>
  );
}
