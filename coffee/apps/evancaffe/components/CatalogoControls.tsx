'use client';
// Interruttori del catalogo (formato × sistema): filtrano le schede renderizzate dal server agendo sul DOM,
// con riordino GSAP Flip, contatore a scatti e pulsante "mostra tutte" su mobile.
import { useEffect, useMemo, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { Flip } from 'gsap/Flip';
import { defer } from '@/lib/schedule';
import { FORMATI, SISTEMI, type Formato, type Sistema } from '@/lib/catalog';

type Item = { id: string; f: Formato; s: Sistema[] };
const LIMIT = 8;

export default function CatalogoControls({ items }: { items: Item[] }) {
  const [fmt, setFmt] = useState<Formato | 'tutti'>('tutti');
  const [sys, setSys] = useState<Sistema | 'tutti'>('tutti');
  const [open, setOpen] = useState(false);
  const countEl = useRef<HTMLElement>(null);
  const first = useRef(true);

  const visible = useMemo(() => items.filter((c) => (fmt === 'tutti' || c.f === fmt) && (sys === 'tutti' || c.s.includes(sys))), [items, fmt, sys]);
  const counts = useMemo(() => {
    const byF: Record<string, number> = { tutti: 0 };
    const byS: Record<string, number> = { tutti: 0 };
    items.forEach((c) => {
      if (sys === 'tutti' || c.s.includes(sys)) { byF.tutti++; byF[c.f] = (byF[c.f] || 0) + 1; }
      if (fmt === 'tutti' || c.f === fmt) { byS.tutti++; c.s.forEach((s) => (byS[s] = (byS[s] || 0) + 1)); }
    });
    return { byF, byS };
  }, [items, fmt, sys]);

  // applica filtro al DOM (schede server-side)
  useEffect(() => {
    const list = document.getElementById('cat-cards');
    if (!list) return;
    const cards = [...list.querySelectorAll<HTMLElement>('.card')];
    const rank = new Map(visible.map((v, i) => [v.id, i]));
    const animate = !first.current && !prefersReducedMotion();
    const state = animate ? Flip.getState(cards) : null;
    cards.forEach((c) => {
      const r = rank.get(c.dataset.id!);
      c.hidden = r === undefined;
      if (r !== undefined && r >= LIMIT && !open) c.dataset.over = 'true'; else delete c.dataset.over;
    });
    list.dataset.collapsed = open ? 'false' : 'true';
    const more = document.getElementById('cat-more');
    if (more) {
      more.hidden = open || visible.length <= LIMIT;
      const n = more.querySelector('[data-n]'); if (n) n.textContent = String(visible.length);
    }
    if (state) {
      Flip.from(state, {
        duration: 0.45, ease: 'back.out(1.4)', stagger: 0.015, absolute: false,
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 24, clipPath: 'inset(0 0 100% 0)' }, { autoAlpha: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.4, ease: 'steps(6)', stagger: 0.02 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    } else if (!first.current) ScrollTrigger.refresh();
    const el = countEl.current;
    if (el && !first.current) {
      const from = Number(el.dataset.v || visible.length);
      const o = { v: from };
      gsap.to(o, { v: visible.length, duration: 0.4, ease: `steps(${Math.max(1, Math.abs(visible.length - from))})`, onUpdate: () => { el.textContent = String(Math.round(o.v)).padStart(2, '0'); } });
    }
    if (el) el.dataset.v = String(visible.length);
    first.current = false;
  }, [visible, open]);

  // pulsante "mostra tutte" (server-side) e ingresso schede
  useEffect(() => {
    initMotion();
    gsap.registerPlugin(Flip);
    const more = document.getElementById('cat-more');
    const onMore = () => setOpen(true);
    more?.addEventListener('click', onMore);
    const mm = gsap.matchMedia();
    const cancel = defer(5, () => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const root = document.getElementById('catalogo')!;
        const q = gsap.utils.selector(root);
        gsap.from(q('.cat-head .title .row > span'), { yPercent: 110, duration: 0.7, ease: 'steps(6)', stagger: 0.08, scrollTrigger: { trigger: q('.cat-head')[0], start: 'top 80%' } });
        const cards = q('.card') as HTMLElement[];
        gsap.set(cards, { y: 50, autoAlpha: 0 });
        const io = new IntersectionObserver((entries) => {
          const els = entries.filter((e) => e.isIntersecting).map((e) => e.target);
          if (!els.length) return;
          els.forEach((e) => io.unobserve(e));
          gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'back.out(1.6)', stagger: 0.06, overwrite: true });
        }, { rootMargin: '0px 0px -6% 0px' });
        cards.forEach((c) => io.observe(c));
        return () => io.disconnect();
      });
    });
    return () => { cancel(); mm.revert(); more?.removeEventListener('click', onMore); };
  }, []);

  return (
    <div className="filters" role="group" aria-label="Filtra il catalogo">
      <div className="f-row" role="group" aria-label="Formato">
        <span className="label">Formato</span>
        {FORMATI.map((f) => (
          <button key={f.id} type="button" className="chip" aria-pressed={fmt === f.id} onClick={() => setFmt(f.id)}>
            <span className="lamp" aria-hidden="true" />{f.label} <span className="c">{String(counts.byF[f.id] || 0).padStart(2, '0')}</span>
          </button>
        ))}
      </div>
      <div className="f-row" role="group" aria-label="Sistema di compatibilità">
        <span className="label">Sistema</span>
        {SISTEMI.map((s) => {
          const off = !counts.byS[s.id] && sys !== s.id;
          return (
            <button key={s.id} type="button" className="chip" aria-pressed={sys === s.id} onClick={() => setSys(s.id)} disabled={off} style={off ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}>
              <span className="lamp" aria-hidden="true" />{s.label} <span className="c">{String(counts.byS[s.id] || 0).padStart(2, '0')}</span>
            </button>
          );
        })}
      </div>
      <p className="f-count" aria-live="polite"><b ref={countEl}>{String(visible.length).padStart(2, '0')}</b> schede su {items.length}</p>
    </div>
  );
}
